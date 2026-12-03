"""
Router de imagenes de productos con fallback Pillow.
Ruta: backend/app/routers/products_images_router.py
"""
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends, Header
from typing import Optional
from io import BytesIO
import uuid
import requests
import re

from database_manager import DatabaseManager
from supabase_config import SupabaseConfig

router = APIRouter()


# ---------------------------------------------------
# Dependencias (autonomas para evitar import circular)
# ---------------------------------------------------

def get_db() -> DatabaseManager:
    return DatabaseManager()


def set_user_from_token(db: DatabaseManager, authorization: Optional[str]):
    """Extrae el token Bearer y establece el usuario actual en db."""
    if authorization and authorization.startswith("Bearer "):
        token = authorization.replace("Bearer ", "")
        try:
            user = db.supabase.auth.get_user(token)
            if user and user.user:
                user_data = {
                    "id": user.user.id,
                    "user_metadata": user.user.user_metadata or {}
                }
                try:
                    user_res = db.supabase.table("users")\
                        .select("id_user, rol_user, id_comer, es_comercio_user, comercio_verificado_user, activo_user")\
                        .eq("id_user", user.user.id)\
                        .execute()
                    if not user_res.data and user.user.email:
                        user_res = db.supabase.table("users")\
                            .select("id_user, rol_user, id_comer, es_comercio_user, comercio_verificado_user, activo_user")\
                            .eq("email_user", user.user.email)\
                            .execute()
                    if user_res.data and len(user_res.data) > 0:
                        row = user_res.data[0]
                        if row.get("activo_user") is False:
                            return
                        user_data["id"] = row.get("id_user", user.user.id)
                        user_data["rol_user"] = row.get("rol_user", "usuario")
                        user_data["id_comer"] = row.get("id_comer")
                        user_data["es_comercio_user"] = row.get("es_comercio_user", False)
                        user_data["comercio_verificado_user"] = row.get("comercio_verificado_user", False)
                except Exception:
                    pass
                db.set_current_user(user_data)
        except Exception:
            pass


# ---------------------------------------------------
# Optimizacion de imagen con fallback ImportError
# ---------------------------------------------------

def _optimize_image(file_bytes: bytes) -> bytes:
    """
    Optimiza: EXIF transpose, aplana transparencia, thumbnail 800x800, JPEG 82%.
    Si Pillow no esta instalado (tu maquina local sin espacio), sube tal cual.
    """
    try:
        from PIL import Image, ImageOps
        img = Image.open(BytesIO(file_bytes))
        img = ImageOps.exif_transpose(img)
        if img.mode in ("RGBA", "P", "LA"):
            fondo = Image.new("RGB", img.size, (255, 255, 255))
            rgba = img.convert("RGBA")
            fondo.paste(rgba, mask=rgba.split()[-1])
            img = fondo
        else:
            img = img.convert("RGB")
        img.thumbnail((800, 800), Image.LANCZOS)
        buf = BytesIO()
        img.save(buf, format="JPEG", quality=82, optimize=True)
        return buf.getvalue()
    except ImportError:
        # Pillow no esta instalado (desarrollo local) — sube tal cual
        return file_bytes
    except Exception as e:
        print(f"⚠️ No se pudo optimizar la imagen, se sube el original: {e}")
        return file_bytes


# ---------------------------------------------------
# Endpoints
# ---------------------------------------------------

@router.post("/api/v1/products/{product_id}/imagen")
async def upload_product_image(
    product_id: str,
    file: UploadFile = File(...),
    authorization: Optional[str] = Header(None),
    db: DatabaseManager = Depends(get_db)
):
    """
    Sube imagen para un producto. Optimiza con Pillow si esta disponible.
    Guarda en Storage y propaga la URL a productos con mismo EAN/nombre.
    """
    set_user_from_token(db, authorization)
    if not db.current_user:
        raise HTTPException(status_code=401, detail="No autenticado")

    rol = db.get_user_role()
    if rol not in ("admin", "comercio"):
        raise HTTPException(status_code=403, detail="Permisos insuficientes")
    if rol == "comercio" and not db.current_user.get("comercio_verificado_user"):
        raise HTTPException(status_code=403, detail="Tu comercio todavia no esta verificado")

    ext = (file.filename or "").split(".")[-1].lower()
    if ext not in ("jpg", "jpeg", "png", "webp"):
        raise HTTPException(status_code=400, detail="Formato no soportado (usar jpg, png o webp)")

    try:
        contenido = await file.read()
        contenido_optimizado = _optimize_image(contenido)

        # Si se optimizo, siempre queda como JPEG
        if contenido_optimizado is not contenido:
            nombre_archivo = f"productos/{uuid.uuid4()}.jpg"
            content_type = "image/jpeg"
        else:
            nombre_archivo = f"productos/{uuid.uuid4()}.{ext}"
            content_type = file.content_type or "image/jpeg"

        db.supabase.storage.from_("product-images").upload(
            nombre_archivo,
            contenido_optimizado,
            {"content-type": content_type}
        )
        url_publica = db.supabase.storage.from_("product-images").get_public_url(nombre_archivo)

        # Propagar a productos con mismo EAN o nombre
        base = db.supabase.table("producto")\
            .select("id_prod, nombre_prod, ean_prod")\
            .eq("id_prod", product_id).limit(1).execute()
        if not base.data:
            raise HTTPException(status_code=404, detail="Producto no encontrado")

        prod = base.data[0]
        ean = (prod.get("ean_prod") or "").strip()
        nombre = prod.get("nombre_prod") or ""

        if ean and re.fullmatch(r"\d{12,13}", ean):
            db.supabase.table("producto").update({"imagen_prod": url_publica})\
                .eq("ean_prod", ean).eq("activo_prod", True).execute()
        else:
            db.supabase.table("producto").update({"imagen_prod": url_publica})\
                .ilike("nombre_prod", nombre).eq("activo_prod", True).execute()

        return {
            "message": "Imagen subida correctamente",
            "url": url_publica,
            "optimizada": contenido_optimizado is not contenido
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al subir imagen: {str(e)}")


@router.delete("/api/v1/products/{product_id}/imagen")
def delete_product_image(
    product_id: str,
    authorization: Optional[str] = Header(None),
    db: DatabaseManager = Depends(get_db)
):
    """Limpia imagen_prod del producto (no borra el archivo de Storage)."""
    set_user_from_token(db, authorization)
    if not db.current_user:
        raise HTTPException(status_code=401, detail="No autenticado")

    rol = db.get_user_role()
    if rol not in ("admin", "comercio"):
        raise HTTPException(status_code=403, detail="Permisos insuficientes")
    if rol == "comercio" and not db.current_user.get("comercio_verificado_user"):
        raise HTTPException(status_code=403, detail="Tu comercio todavia no esta verificado")

    try:
        db.supabase.table("producto").update({"imagen_prod": None})\
            .eq("id_prod", product_id).execute()
        return {"message": "Imagen eliminada del producto"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/api/v1/products/{product_id}/imagen/openfoodfacts")
def get_openfoodfacts_image(
    product_id: str,
    db: DatabaseManager = Depends(get_db)
):
    """Busca imagen del producto en Open Food Facts por EAN."""
    try:
        prod = db.supabase.table("producto")\
            .select("ean_prod, nombre_prod")\
            .eq("id_prod", product_id).limit(1).execute()
        if not prod.data:
            raise HTTPException(status_code=404, detail="Producto no encontrado")

        ean = (prod.data[0].get("ean_prod") or "").strip()
        if not ean or not re.fullmatch(r"\d{12,13}", ean):
            return {"encontrada": False, "motivo": "EAN no valido o no disponible"}

        url = f"https://world.openfoodfacts.org/api/v0/product/{ean}.json"
        resp = requests.get(url, timeout=10)
        data = resp.json()

        if data.get("status") != 1:
            return {"encontrada": False, "motivo": "Producto no encontrado en OFF"}

        image_url = data.get("product", {}).get("image_url") or data.get("product", {}).get("image_front_url")
        if not image_url:
            return {"encontrada": False, "motivo": "El producto existe pero no tiene imagen"}

        return {
            "encontrada": True,
            "ean": ean,
            "nombre": data.get("product", {}).get("product_name"),
            "image_url": image_url
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/api/v1/products/{product_id}/imagen/status")
def get_image_status(
    product_id: str,
    db: DatabaseManager = Depends(get_db)
):
    """Devuelve si el producto tiene imagen y su URL."""
    try:
        prod = db.supabase.table("producto")\
            .select("imagen_prod, nombre_prod, ean_prod")\
            .eq("id_prod", product_id).limit(1).execute()
        if not prod.data:
            raise HTTPException(status_code=404, detail="Producto no encontrado")

        data = prod.data[0]
        return {
            "tiene_imagen": bool(data.get("imagen_prod")),
            "imagen_prod": data.get("imagen_prod"),
            "nombre_prod": data.get("nombre_prod"),
            "ean_prod": data.get("ean_prod")
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ---------------------------------------------------
# Banco de imagenes: buscar fotos ya guardadas en el bucket
# ---------------------------------------------------
# Fuentes:
#   1) archivos de la raiz del bucket product-images (nombres descriptivos,
#      ej. LAVANDINA-ODEX-2L.jpg)
#   2) fotos que ya usan otros productos activos (incluye las subidas desde la
#      app a productos/<uuid>.jpg, que no tienen nombre descriptivo)
# Se cachea en memoria unos minutos para no listar el bucket en cada tecla.

import time
import unicodedata
from urllib.parse import unquote
from fastapi import Query

_BANCO_TTL = 600  # segundos
_banco_cache = {"ts": 0.0, "archivos": [], "productos": []}

# Mismas fotos genericas de categoria que frontend/nuxt/utils/imagenProducto.ts
_ARCHIVOS_GENERICOS = {
    "almacen1.jpg", "bebidas.jpg", "carniceria.jpg", "limpieza.jpg",
    "verduleria.jpg", "ferreteria.jpg", "lacteos.jpg", "servicios1.jpg",
    "higiene-personal.jpg", "avatar_default.png",
}
_EXT_IMAGEN = (".jpg", ".jpeg", ".png", ".webp")


def _tokens(texto: str) -> list:
    """Palabras normalizadas: sin acentos, minusculas, separa camelCase y guiones."""
    texto = re.sub(r"([a-z])([A-Z])", r"\1 \2", texto or "")
    texto = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode().lower()
    return [w for w in re.split(r"[^a-z0-9]+", texto) if len(w) >= 2]


def _es_generica(url: str) -> bool:
    archivo = unquote((url or "").split("?")[0].rsplit("/", 1)[-1]).lower()
    return archivo in _ARCHIVOS_GENERICOS


def _cargar_banco(db: DatabaseManager) -> dict:
    if time.time() - _banco_cache["ts"] < _BANCO_TTL and _banco_cache["archivos"]:
        return _banco_cache

    bucket = db.supabase.storage.from_("product-images")

    archivos = []
    offset = 0
    while True:
        lote = bucket.list("", {"limit": 1000, "offset": offset})
        for o in lote:
            nombre = o.get("name") or ""
            if not o.get("id") or not nombre.lower().endswith(_EXT_IMAGEN):
                continue  # carpetas o archivos que no son imagen
            if nombre.lower() in _ARCHIVOS_GENERICOS or nombre.lower().startswith("comparapp"):
                continue  # fotos de categoria y fondos de la app
            archivos.append({
                "url": bucket.get_public_url(nombre),
                "nombre": nombre.rsplit(".", 1)[0].replace("-", " ").replace("_", " "),
                "tokens": _tokens(nombre.rsplit(".", 1)[0]),
            })
        if len(lote) < 1000:
            break
        offset += 1000

    productos = []
    vistos = set()
    offset = 0
    while True:
        lote = (
            db.supabase.table("producto")
            .select("nombre_prod, imagen_prod")
            .eq("activo_prod", True)
            .not_.is_("imagen_prod", "null")
            .range(offset, offset + 999).execute().data
        ) or []
        for p in lote:
            url = (p.get("imagen_prod") or "").strip()
            if not url or url in vistos or _es_generica(url):
                continue
            vistos.add(url)
            productos.append({
                "url": url,
                "nombre": p.get("nombre_prod") or "",
                "tokens": _tokens(p.get("nombre_prod") or ""),
            })
        if len(lote) < 1000:
            break
        offset += 1000

    _banco_cache.update({"ts": time.time(), "archivos": archivos, "productos": productos})
    return _banco_cache


def _puntaje(consulta: list, tokens: list) -> int:
    """
    Suma por cada palabra de la consulta: 2 si aparece igual en el candidato,
    1 si una es el comienzo de la otra (pure/pureza, tomates/tomate).
    """
    total = 0
    for q in consulta:
        if q in tokens:
            total += 2
        elif any(t.startswith(q) or (len(t) >= 4 and q.startswith(t)) for t in tokens):
            total += 1
    return total


@router.get("/api/v1/imagenes/banco")
def buscar_en_banco(
    q: str = Query(..., min_length=2, description="Texto a buscar (ej. nombre del producto)"),
    limit: int = Query(40, ge=1, le=100),
    authorization: Optional[str] = Header(None),
    db: DatabaseManager = Depends(get_db)
):
    """
    Busca fotos ya guardadas en el bucket product-images para reutilizarlas
    sin volver a subir el archivo. Disponible para admin y comercios verificados.
    """
    set_user_from_token(db, authorization)
    if not db.current_user:
        raise HTTPException(status_code=401, detail="No autenticado")
    rol = db.get_user_role()
    if rol not in ("admin", "comercio"):
        raise HTTPException(status_code=403, detail="Permisos insuficientes")
    if rol == "comercio" and not db.current_user.get("comercio_verificado_user"):
        raise HTTPException(status_code=403, detail="Tu comercio todavia no esta verificado")

    # Sin numeros sueltos ni palabras vacias, para que "de" o "500" no traigan todo
    vacias = {"de", "del", "la", "el", "los", "las", "con", "sin", "en", "y", "x", "para", "por"}
    consulta = [w for w in _tokens(q) if not w.isdigit() and w not in vacias] or _tokens(q)
    if not consulta:
        return {"count": 0, "results": []}

    try:
        banco = _cargar_banco(db)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error leyendo el banco de imagenes: {str(e)}")

    resultados = {}
    for origen, items in (("bucket", banco["archivos"]), ("producto", banco["productos"])):
        for it in items:
            pts = _puntaje(consulta, it["tokens"])
            if pts == 0:
                continue
            previo = resultados.get(it["url"])
            if previo and previo["puntaje"] >= pts:
                continue
            resultados[it["url"]] = {
                "url": it["url"], "nombre": it["nombre"], "origen": origen, "puntaje": pts,
            }

    # Ante el mismo puntaje, primero los archivos del bucket y despues las fotos en uso
    orden = sorted(resultados.values(), key=lambda r: (-r["puntaje"], r["origen"] != "bucket", r["nombre"].lower()))
    return {"count": len(orden), "results": orden[:limit]}


@router.get("/api/v1/imagenes/flyers")
def flyers_de_productos(
    ids: str = Query(..., description="id_prod separados por coma"),
    authorization: Optional[str] = Header(None),
    db: DatabaseManager = Depends(get_db)
):
    """
    Para productos cargados desde un flyer (ingesta), devuelve la foto del flyer
    y el texto que se leyo, para saber cual es el producto real al buscarle foto.
    Respuesta: { id_prod: [ { imagen_url, texto, creado_en } ] }
    """
    set_user_from_token(db, authorization)
    if not db.current_user:
        raise HTTPException(status_code=401, detail="No autenticado")
    rol = db.get_user_role()
    if rol not in ("admin", "comercio"):
        raise HTTPException(status_code=403, detail="Permisos insuficientes")
    if rol == "comercio" and not db.current_user.get("comercio_verificado_user"):
        raise HTTPException(status_code=403, detail="Tu comercio todavia no esta verificado")

    patron_uuid = re.compile(r"^[0-9a-fA-F-]{36}$")
    lista = [i.strip() for i in ids.split(",") if patron_uuid.match(i.strip())][:300]
    if not lista:
        return {}

    try:
        resultado = {}
        for i in range(0, len(lista), 100):
            filas = (
                db.supabase.table("ingesta_propuestas")
                .select("id_prod_sugerido, imagen_url, texto_original, creado_en")
                .in_("id_prod_sugerido", lista[i:i + 100])
                .not_.is_("imagen_url", "null")
                .order("creado_en", desc=True)
                .execute().data
            ) or []
            for f in filas:
                lst = resultado.setdefault(f["id_prod_sugerido"], [])
                if any(x["imagen_url"] == f["imagen_url"] for x in lst):
                    continue
                lst.append({
                    "imagen_url": f["imagen_url"],
                    "texto": f.get("texto_original") or "",
                    "creado_en": f.get("creado_en"),
                })
        return resultado
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error buscando flyers: {str(e)}")
