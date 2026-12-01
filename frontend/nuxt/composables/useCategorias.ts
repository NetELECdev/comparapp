/**
 * composables/useCategorias.ts
 * Categorías (nombre, color, ícono) cargadas una sola vez y compartidas.
 * colorDe('Almacen') devuelve el color de esa categoría para el acento de las tarjetas.
 */

interface Categoria {
  id_cate: string | number
  nombre_cate: string
  color?: string | null
  icono_cate?: string | null
}

// Respaldo si una categoría no tiene color en la base
const PALETA_RESPALDO = ['#8783E0', '#F59E0B', '#38BDF8', '#F472B6', '#34D399', '#FB923C', '#A78BFA']

let pendiente: Promise<void> | null = null

function normalizar(s: string) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase()
}

export function useCategorias() {
  const config = useRuntimeConfig()
  const lista = useState<Categoria[]>('categorias_cache', () => [])

  async function cargarCategorias() {
    if (import.meta.server || lista.value.length) return
    if (pendiente) return pendiente
    pendiente = (async () => {
      try {
        lista.value = (await $fetch<Categoria[]>(`${config.public.apiBase}/categorias`)) || []
      } catch (e) {
        console.error('No se pudieron cargar las categorías:', e)
      } finally {
        pendiente = null
      }
    })()
    return pendiente
  }

  const porNombre = computed(() => {
    const m = new Map<string, Categoria>()
    for (const c of lista.value) m.set(normalizar(c.nombre_cate || ''), c)
    return m
  })

  function colorDe(nombre?: string | null): string {
    if (!nombre) return 'var(--text-muted)'
    const c = porNombre.value.get(normalizar(nombre))
    if (c?.color) return c.color
    // Color estable según el nombre
    let h = 0
    for (const ch of normalizar(nombre)) h = (h * 31 + ch.charCodeAt(0)) >>> 0
    return PALETA_RESPALDO[h % PALETA_RESPALDO.length]
  }

  return { categorias: lista, cargarCategorias, colorDe }
}
