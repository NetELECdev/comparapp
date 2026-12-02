"""
Normalización de códigos de barras (GTIN / EAN).

Un mismo producto puede llegar con distinto largo según quién lo lea o lo
cargue: el escáner lee EAN-13 o EAN-8, un Excel puede traer el UPC-A de
12 dígitos sin el 0 inicial, y una caja o un proveedor puede usar
GTIN-14. La forma canónica que guardamos y comparamos es:

  - EAN-8   -> se deja tal cual (8 dígitos)
  - UPC-A   -> 12 dígitos, se completa con un 0 a la izquierda (13 dígitos)
  - EAN-13  -> tal cual
  - GTIN-14 -> si empieza con 0 se le saca (13 dígitos); si no, queda en 14
"""
import re
from typing import List, Optional

_SOLO_DIGITOS = re.compile(r"\d+")
LARGOS_VALIDOS = (8, 12, 13, 14)


def digito_verificador_ok(codigo: str) -> bool:
    """Verifica el dígito de control GTIN (sirve para 8, 12, 13 y 14 dígitos)."""
    if not codigo or not codigo.isdigit() or len(codigo) not in LARGOS_VALIDOS:
        return False
    cuerpo = [int(c) for c in codigo[:-1]][::-1]
    suma = sum(d * (3 if i % 2 == 0 else 1) for i, d in enumerate(cuerpo))
    return (10 - suma % 10) % 10 == int(codigo[-1])


def normalizar_ean(texto: Optional[str]) -> Optional[str]:
    """
    Devuelve el EAN en forma canónica, o None si el texto no es un código de
    barras (no son solo dígitos, o el largo no es 8, 12, 13 ni 14).
    No exige dígito verificador: hay códigos internos de comercio que no lo
    cumplen y no queremos dejar de encontrarlos.
    """
    if texto is None:
        return None
    s = str(texto).strip().replace(" ", "").replace("-", "")
    if not s or "e+" in s.lower() or not _SOLO_DIGITOS.fullmatch(s):
        return None
    if len(s) not in LARGOS_VALIDOS:
        return None
    if len(s) == 12:
        return "0" + s
    if len(s) == 14 and s.startswith("0"):
        return s[1:]
    return s


def variantes_ean(texto: Optional[str]) -> List[str]:
    """
    Todas las formas en que ese código puede estar guardado en la base, para
    buscar con `in.(...)`. Cubre datos viejos cargados con 12 o 14 dígitos.
    """
    canon = normalizar_ean(texto)
    if not canon:
        return []
    vs = {canon}
    if len(canon) == 13:
        vs.add("0" + canon)            # GTIN-14 con 0 adelante
        if canon.startswith("0"):
            vs.add(canon[1:])          # UPC-A guardado sin el 0
    return sorted(vs)
