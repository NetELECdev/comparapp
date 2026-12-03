"""
Escaneo por código de barras: "¿dónde me conviene comprar esto?".
Ruta: backend/app/routers/escaneo_router.py

GET /api/v1/products/by-ean/{ean}?lat=&lng=
  Todos los comercios que tienen ese EAN, con precio efectivo (oferta
  vigente incluida), antigüedad del precio y distancia al usuario, más un
  veredicto: el más barato, el más cercano y cuánto se ahorra.
  Si nadie lo tiene, busca el nombre en Open Food Facts para mostrar qué
  producto es. Cada llamada cuenta como un escaneo (search_history, 'ean').
"""
import math
from datetime import datetime, timezone
from typing import Optional, List, Dict

import requests
from fastapi import APIRouter, Depends, Header, HTTPException, Query

from database_manager import DatabaseManager
from ean_utils import normalizar_ean, variantes_ean, digito_verificador_ok
from routers.products_images_router import get_db, set_user_from_token

router = APIRouter()

# Cache simple de Open Food Facts en memoria del proceso (ean -> (ts, dato)).
_OFF_CACHE: Dict[str, tuple] = {}
_OFF_TTL_S = 24 * 3600


def distancia_km(lat1, lng1, lat2, lng2) -> Optional[float]:
    """Haversine, en km con un decimal. None si falta alguna coordenada."""
    if None in (lat1, lng1, lat2, lng2):
        return None
    r = 6371
    d_lat = math.radians(lat2 - lat1)
    d_lng = math.radians(lng2 - lng1)
    a = (math.sin(d_lat / 2) ** 2
         + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(d_lng / 2) ** 2)
    return round(r * 2 * math.asin(math.sqrt(a)), 1)


def _dias_desde(fecha_iso: Optional[str]) -> Optional[int]:
    if not fecha_iso:
        return None
    try:
        f = datetime.fromisoformat(fecha_iso.replace("Z", "+00:00"))
        if f.tzinfo is None:
            f = f.replace(tzinfo=timezone.utc)
        return max(0, (datetime.now(timezone.utc) - f).days)
    except Exception:
        return None


def buscar_open_food_facts(ean: str) -> Optional[dict]:
    """Nombre, marca, cantidad e imagen desde Open Food Facts (o None)."""
    ahora = datetime.now().timestamp()
    cache = _OFF_CACHE.get(ean)
    if cache and ahora - cache[0] < _OFF_TTL_S:
        return cache[1]
    dato = None
    try:
        resp = requests.get(
            f"https://world.openfoodfacts.org/api/v2/product/{ean}.json",
            params={"fields": "product_name,product_name_es,brands,quantity,image_front_url,image_url"},
            headers={"User-Agent": "ComparApp/1.0"},
            timeout=6,
        )
        data = resp.json() if resp.status_code == 200 else {}
        if data.get("status") == 1:
            p = data.get("product") or {}
            nombre = (p.get("product_name_es") or p.get("product_name") or "").strip()
            if nombre:
                dato = {
                    "nombre": nombre,
                    "marca": (p.get("brands") or "").split(",")[0].strip() or None,
                    "cantidad": (p.get("quantity") or "").strip() or None,
                    "imagen": p.get("image_front_url") or p.get("image_url"),
                }
    except Exception as e:
        print(f"Open Food Facts no respondió para {ean}: {e}")
        return None  # no cacheamos errores de red
    _OFF_CACHE[ean] = (ahora, dato)
    return dato


def _ofertas_vigentes(db: DatabaseManager, ids: List[str]) -> Dict[str, dict]:
    if not ids:
        return {}
    ahora = datetime.now(timezone.utc).isoformat()
    try:
        res = db.supabase.table("ofertas")\
            .select("id_prod, precio_oferta, precio_normal, descuento_pct, fecha_inicio, fecha_fin, condicion_oferta")\
            .in_("id_prod", ids).eq("activa", True).gte("fecha_fin", ahora).execute()
    except Exception as e:
        print(f"Error leyendo ofertas: {e}")
        return {}
    out: Dict[str, dict] = {}
    for o in res.data or []:
        ini = o.get("fecha_inicio")
        if ini and ini > ahora:
            continue  # todavía no empezó
        previa = out.get(o["id_prod"])
        if previa is None or float(o["precio_oferta"]) < float(previa["precio_oferta"]):
            out[o["id_prod"]] = o
    return out


@router.get("/api/v1/products/by-ean/{ean}", tags=["Escaneo"])
def productos_por_ean(
    ean: str,
    lat: Optional[float] = Query(None, ge=-90, le=90),
    lng: Optional[float] = Query(None, ge=-180, le=180),
    authorization: Optional[str] = Header(None),
    db: DatabaseManager = Depends(get_db),
):
    canon = normalizar_ean(ean)
    if not canon:
        raise HTTPException(status_code=400, detail="No es un código de barras (8, 12, 13 o 14 dígitos).")
    set_user_from_token(db, authorization)

    res = db.supabase.table("producto")\
        .select("id_prod, nombre_prod, marca_prod, precio_prod, fecha_prod, comercio_prod, imagen_prod, cantidad_prod, unidad_prod, cate_prod")\
        .in_("ean_prod", variantes_ean(canon)).eq("activo_prod", True).execute()
    productos = res.data or []

    # Comercios: ubicación para la distancia (match por nombre, como el resto de la app)
    comercios: Dict[str, dict] = {}
    nombres = sorted({p["comercio_prod"] for p in productos if p.get("comercio_prod")})
    if nombres:
        try:
            cres = db.supabase.table("comercio")\
                .select("id_comer, nombre_comer, direccion_comer, logo_comer, ubicacion_comer")\
                .in_("nombre_comer", nombres).execute()
            for c in cres.data or []:
                coords = db._parse_wkb_point(c.get("ubicacion_comer") or "") if c.get("ubicacion_comer") else {}
                comercios[c["nombre_comer"]] = {
                    "id": c.get("id_comer"),
                    "direccion": c.get("direccion_comer"),
                    "logo": c.get("logo_comer"),
                    "lat": coords.get("lat"),
                    "lng": coords.get("lng"),
                }
        except Exception as e:
            print(f"Error leyendo comercios: {e}")

    ofertas = _ofertas_vigentes(db, [p["id_prod"] for p in productos])

    filas = []
    for p in productos:
        com = comercios.get(p.get("comercio_prod"), {})
        precio = float(p.get("precio_prod") or 0)
        oferta = ofertas.get(p["id_prod"])
        efectivo = float(oferta["precio_oferta"]) if oferta else precio
        filas.append({
            "id_prod": p["id_prod"],
            "nombre": p.get("nombre_prod"),
            "marca": p.get("marca_prod"),
            "imagen": p.get("imagen_prod"),
            "comercio": p.get("comercio_prod"),
            "id_comercio": com.get("id"),
            "direccion": com.get("direccion"),
            "logo_comercio": com.get("logo"),
            "precio": precio,
            "precio_efectivo": efectivo,
            "oferta": {
                "precio": float(oferta["precio_oferta"]),
                "descuento_pct": oferta.get("descuento_pct"),
                "hasta": oferta.get("fecha_fin"),
                "condicion": oferta.get("condicion_oferta"),
            } if oferta else None,
            "fecha": p.get("fecha_prod"),
            "dias": _dias_desde(p.get("fecha_prod")),
            "distancia_km": distancia_km(lat, lng, com.get("lat"), com.get("lng")),
        })

    # Orden: precio efectivo y, a igual precio, el más cercano
    filas.sort(key=lambda f: (f["precio_efectivo"], f["distancia_km"] if f["distancia_km"] is not None else 1e9))

    veredicto = None
    if filas:
        barato = filas[0]
        con_dist = [f for f in filas if f["distancia_km"] is not None]
        cercano = min(con_dist, key=lambda f: f["distancia_km"]) if con_dist else None
        caro = max(f["precio_efectivo"] for f in filas)
        veredicto = {
            "mas_barato": barato["id_prod"],
            "mas_cercano": cercano["id_prod"] if cercano else None,
            "ahorro": round(caro - barato["precio_efectivo"], 2),
            "ahorro_vs_cercano": round(cercano["precio_efectivo"] - barato["precio_efectivo"], 2) if cercano else None,
            "comercios": len({f["comercio"] for f in filas}),
        }

    # Qué producto es: el de la base, o Open Food Facts si nadie lo tiene
    producto = None
    fuente = None
    if filas:
        f0 = next((f for f in filas if f["imagen"]), filas[0])
        producto = {"nombre": filas[0]["nombre"], "marca": filas[0]["marca"], "imagen": f0["imagen"]}
        fuente = "comparapp"
    else:
        off = buscar_open_food_facts(canon)
        if off:
            producto = off
            fuente = "openfoodfacts"

    db.registrar_escaneo(ean=canon, comercios_count=len({f["comercio"] for f in filas}))

    return {
        "ean": canon,
        "codigo_valido": digito_verificador_ok(canon),
        "producto": producto,
        "fuente": fuente,
        "con_ubicacion": lat is not None and lng is not None,
        "veredicto": veredicto,
        "resultados": filas,
    }
