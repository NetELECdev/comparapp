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

// ─── Pegar link del storage ───────────────────────────────────
// Convierte lo que se pegue a la URL pública de un archivo del bucket
// product-images. Acepta:
//   - URL pública:  https://<ref>.supabase.co/storage/v1/object/public/product-images/Pollo.jpg
//   - URL firmada:  https://<ref>.supabase.co/storage/v1/object/sign/product-images/Pollo.jpg?token=...
//   - Link del dashboard: https://supabase.com/dashboard/project/<ref>/storage/buckets/product-images?preview=Pollo.jpg
//     (también .../storage/files/buckets/product-images?path=productos&preview=x.jpg)
//   - Solo la ruta del archivo: Pollo.jpg  o  productos/abc.jpg
// Devuelve { url } o { error } con un texto para mostrar.

export const BUCKET_IMAGENES = 'product-images'

export function linkAUrlPublica(texto: string, supabaseUrl: string): { url?: string; error?: string } {
  const limpio = (texto || '').trim()
  if (!limpio) return { error: 'Pegá un link o el nombre del archivo.' }

  const base = supabaseUrl.replace(/\/+$/, '')
  const armar = (ruta: string) => {
    const r = ruta.replace(/^\/+/, '')
    if (!r || r.endsWith('/')) return { error: 'El link apunta a una carpeta, no a una foto. Elegí el archivo.' }
    // Decodificar y volver a codificar cada tramo para no duplicar los %20
    const partes = r.split('/').map((p) => {
      let d = p
      try { d = decodeURIComponent(p) } catch { /* se usa tal cual */ }
      return encodeURIComponent(d)
    })
    return { url: `${base}/storage/v1/object/public/${BUCKET_IMAGENES}/${partes.join('/')}` }
  }

  // Sin esquema: es una ruta dentro del bucket
  if (!/^https?:\/\//i.test(limpio)) {
    return armar(limpio.replace(new RegExp(`^${BUCKET_IMAGENES}/`), ''))
  }

  let u: URL
  try { u = new URL(limpio) } catch { return { error: 'El link no es válido.' } }

  // URL de la API de storage (pública, firmada o autenticada)
  const api = u.pathname.match(/\/storage\/v1\/object\/(?:public|sign|authenticated)\/([^/]+)\/(.+)$/)
  if (api) {
    if (api[1] !== BUCKET_IMAGENES) return { error: `La foto tiene que estar en el bucket ${BUCKET_IMAGENES}.` }
    return armar(api[2])
  }

  // Link del dashboard de Supabase
  const dash = u.pathname.match(/\/storage\/(?:files\/)?buckets\/([^/?#]+)(?:\/(.*))?$/)
  if (dash) {
    let bucket = dash[1]
    try { bucket = decodeURIComponent(bucket) } catch { /* tal cual */ }
    if (bucket !== BUCKET_IMAGENES) return { error: `La foto tiene que estar en el bucket ${BUCKET_IMAGENES}.` }
    const preview = u.searchParams.get('preview') || ''
    if (!preview) return { error: 'Ese link es del bucket, no de una foto. En Supabase abrí la foto (que se vea la vista previa) y copiá el link de nuevo.' }
    const carpeta = u.searchParams.get('path') || (dash[2] || '')
    const ruta = preview.includes('/') || !carpeta ? preview : `${carpeta.replace(/\/+$/, '')}/${preview}`
    return armar(ruta)
  }

  return { error: 'No reconozco ese link. Pegá el link público de la foto en product-images o solo el nombre del archivo.' }
}
