// Criterio único de "producto sin foto propia".
// Un producto necesita foto si no tiene imagen_prod o si usa una imagen
// genérica (la de su categoría o el avatar por defecto).

// Archivos genéricos del bucket product-images (mismo listado que icon_map
// en get_categorias del backend) y el avatar por defecto del frontend.
const ARCHIVOS_GENERICOS = new Set([
  'almacen1.jpg',
  'bebidas.jpg',
  'carniceria.jpg',
  'limpieza.jpg',
  'verduleria.jpg',
  'ferreteria.jpg',
  'lacteos.jpg',
  'servicios1.jpg',
  'higiene-personal.jpg',
  'avatar_default.png',
])

export function esImagenGenerica(url?: string | null): boolean {
  const limpia = (url || '').trim()
  if (!limpia) return false
  let archivo = limpia.split('?')[0].split('/').pop() || ''
  try { archivo = decodeURIComponent(archivo) } catch { /* nombre con % suelto: se usa tal cual */ }
  archivo = archivo.toLowerCase()
  return ARCHIVOS_GENERICOS.has(archivo)
}

export function necesitaFoto(p: { imagen_prod?: string | null }): boolean {
  const url = (p.imagen_prod || '').trim()
  return !url || esImagenGenerica(url)
}
