<template>
  <div class="productos-page">
    <DynamicBackground />

    <main class="page-content">
      <!-- HEADER -->
      <header class="page-header animate-fade-in-up">
        <div class="header-left">
          <button class="back-btn" @click="navigateTo('/dashboard')" aria-label="Volver">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="m15 18-6-6 6-6"/>
            </svg>
          </button>
          <div>
            <h1 class="page-title">{{ categoriaActiva || 'Productos' }}</h1>
            <p class="page-subtitle">
              {{ categoriaActiva ? `Categoría: ${categoriaActiva}` : 'Explorá y compará precios' }}
            </p>
          </div>
        </div>
      </header>

      <!-- Chip de filtro de categoría activo -->
      <div v-if="categoriaActiva" class="categoria-chip animate-fade-in-up">
        <span>Filtrando por: <strong>{{ categoriaActiva }}</strong></span>
        <button class="categoria-chip-clear" @click="categoriaActiva = ''; cargarTodosLosProductos()" aria-label="Quitar filtro">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
          </svg>
        </button>
      </div>

      <!-- Chip de filtro de comercio activo -->
      <div v-if="comercioActivo" class="categoria-chip animate-fade-in-up">
        <span>Comercio: <strong>{{ comercioActivo }}</strong></span>
        <button class="categoria-chip-clear" @click="seleccionarComercio(comercioActivo)" aria-label="Quitar filtro de comercio">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
          </svg>
        </button>
      </div>

      <!-- BARRA DE BÚSQUEDA -->
      <div class="search-wrapper animate-fade-in-up stagger-1">
        <div class="search-bar" :class="{ 'search-focused': searchFocused, 'search-has-value': searchQueryTrim.length > 0 }">
          <svg class="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"/>
            <path d="m21 21-4.3-4.3"/>
          </svg>
          <input
            ref="searchInputRef"
            v-model="searchQuery"
            type="text"
            placeholder="Buscar producto..."
            class="search-input"
            @focus="onSearchFocus"
            @blur="onSearchBlur"
            @keydown.enter.prevent="applySearch"
            @keydown.esc="closeSuggestions"
            autocomplete="off"
          />
          <button v-if="searchQuery" class="search-clear" @click="clearSearch" aria-label="Limpiar búsqueda">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 6 6 18"/>
              <path d="m6 6 12 12"/>
            </svg>
          </button>
          <button class="search-scan" @click="escanerAbierto = true" aria-label="Escanear código de barras">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>
            </svg>
          </button>
        </div>

        <!-- SELECTOR DE COMERCIO -->
        <div class="comercio-filter">
          <button
            class="comercio-filter-btn"
            :class="{ active: !!comercioActivo }"
            @click="comercioMenuOpen = !comercioMenuOpen"
            aria-label="Filtrar por comercio"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>
            </svg>
            <span>{{ comercioActivo || 'Comercio' }}</span>
          </button>

          <div v-if="comercioMenuOpen" class="comercio-dropdown-overlay" @click="comercioMenuOpen = false" />
          <div v-if="comercioMenuOpen" class="comercio-dropdown" role="listbox" aria-label="Comercios">
            <button
              class="comercio-dropdown-item"
              :class="{ active: !comercioActivo }"
              @click="seleccionarComercio('')"
            >
              Todos los comercios
            </button>
            <button
              v-for="c in comercios"
              :key="c.id_comer"
              class="comercio-dropdown-item"
              :class="{ active: comercioActivo === c.nombre_comer }"
              @click="seleccionarComercio(c.nombre_comer)"
            >
              {{ c.nombre_comer }}
            </button>
            <p v-if="comercios.length === 0" class="comercio-dropdown-empty">No hay comercios disponibles</p>
          </div>
        </div>
      </div>

      <!-- Aviso cuando un código escaneado no da resultados -->
      <div v-if="escanerMsg" class="scan-msg animate-fade-in-up">
        <span>{{ escanerMsg }}</span>
        <button class="scan-msg-close" @click="escanerMsg = ''" aria-label="Cerrar aviso">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
          </svg>
        </button>
      </div>

      <!-- RESULTADOS -->
      <div class="results-header animate-fade-in-up stagger-2">
        <div class="results-count">
          <span v-if="searchQueryTrim.length >= minChars">
            {{ productos.length }} resultado{{ productos.length !== 1 ? 's' : '' }} para "{{ searchQuery }}"
          </span>
          <span v-else-if="searchQueryTrim.length > 0">
            Escribí al menos {{ minChars }} caracteres...
          </span>
          <span v-else>
            {{ productos.length }} productos disponibles
          </span>
        </div>
        <div v-if="gruposConCompetencia > 0" class="competencia-badge">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M3 6h18"/><path d="M7 12h10"/><path d="M10 18h4"/>
          </svg>
          {{ gruposConCompetencia }} con comparación
        </div>
      </div>

      <!-- BARRA DE ORDENAMIENTO -->
      <div class="sort-bar animate-fade-in-up stagger-2">
        <div class="sort-label">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m3 16 4 4 4-4"/>
            <path d="M7 20V4"/>
            <path d="M11 4h10"/>
            <path d="M11 8h7"/>
            <path d="M11 12h4"/>
          </svg>
          Ordenar por
        </div>
        <div class="sort-chips">
          <button
            v-for="opt in sortOptions"
            :key="opt.value"
            class="sort-chip"
            :class="{ active: criterios.includes(opt.value) }"
            :aria-pressed="criterios.includes(opt.value)"
            @click="alternarCriterio(opt.value)"
          >
            <span v-if="criterios.length > 1 && criterios.includes(opt.value)" class="sort-chip-orden">{{ criterios.indexOf(opt.value) + 1 }}</span>
            {{ opt.label }}
          </button>
        </div>
        <p class="sort-ayuda">
          <template v-if="ubicacionEstado === 'buscando'">Buscando tu ubicación…</template>
          <template v-else-if="ubicacionEstado === 'error'">No pudimos obtener tu ubicación: activala para ordenar por cercanía.</template>
          <template v-else-if="criterios.length > 1">Ordenado por {{ etiquetaCriterio(criterios[0]) }} y, si empatan, por {{ etiquetaCriterio(criterios[1]) }}.</template>
          <template v-else>Tocá un segundo criterio para desempatar (por ejemplo, Precio y después Cercanía).</template>
        </p>
      </div>

      <!-- LISTA DE PRODUCTOS -->
      <div v-if="loading" class="loading-state animate-fade-in-up">
        <div class="loading-spinner" />
        <p>Cargando productos...</p>
      </div>

      <!-- GRUPOS POR NOMBRE (búsqueda activa) -->
      <template v-else-if="searchQueryTrim.length >= minChars && productosAgrupadosPorNombre && Object.keys(productosAgrupadosPorNombre).length > 0">
        <div
          v-for="(grupo, nombre) in productosAgrupadosPorNombre"
          :key="nombre"
          class="nombre-grupo animate-fade-in-up"
          :class="{ 'tiene-competencia': grupo.length > 1 }"
        >
          <div v-if="grupo.length > 1" class="grupo-header">
            <span class="grupo-nombre">{{ nombre }}</span>
            <div class="grupo-stats">
              <span class="grupo-stat stat-min">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12l7 7 7-7"/></svg>
                Mín: ${{ formatPrice(grupoStats[nombre]?.min) }}
              </span>
              <span class="grupo-stat stat-max">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
                Máx: ${{ formatPrice(grupoStats[nombre]?.max) }}
              </span>
              <span class="grupo-stat stat-diff" v-if="grupoStats[nombre]?.diff > 0">
                Dif: {{ grupoStats[nombre]?.diffPct }}%
              </span>
            </div>
          </div>

          <div class="grupo-items">
            <ProductRow
              v-for="producto in grupo"
              :key="producto.id_prod"
              v-revelar
              :distancia="distanciaDe(producto)"
              :product="producto"
              :comparacion="grupo.length > 1 ? {
                esMasBarato: producto.es_mas_barato,
                esMasCaro: producto.es_mas_caro,
                pctVsMin: producto.pct_vs_min,
                totalCompetidores: producto.total_competidores
              } : undefined"
              @compare="agregarAComparacion"
              @click="irADetalle(producto.id_prod)"
            />
          </div>
        </div>
      </template>

      <!-- Lista normal (sin búsqueda o sin resultados agrupados) -->
      <div v-else-if="productosOrdenados.length > 0" class="productos-lista animate-fade-in-up stagger-3">
        <ProductRow
          v-for="(producto, index) in productosOrdenados"
          :key="producto.id_prod"
          v-revelar="index"
          :distancia="distanciaDe(producto)"
          :product="producto"
          :class="'stagger-' + Math.min(index + 4, 8)"
          @compare="agregarAComparacion"
          @click="irADetalle(producto.id_prod)"
        />
      </div>

      <div v-else class="empty-state animate-fade-in-up">
        <div class="empty-icon-wrap">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
          </svg>
        </div>
        <h3>No se encontraron productos</h3>
        <p v-if="searchQueryTrim.length >= minChars">Intentá con otro término de búsqueda</p>
        <p v-else>No hay productos disponibles</p>
        <button v-if="searchQueryTrim.length >= minChars" class="back-btn-text" @click="clearSearch">Ver todos los productos</button>
      </div>
    </main>

        <EscanerBarras
      :abierto="escanerAbierto"
      titulo="Escaneá un producto"
      @detectado="onEanEscaneado"
      @cerrar="escanerAbierto = false"
    />

    <!-- BARRA DE COMPARACIÓN FLOTANTE -->
    <Transition name="slide-up">
      <div v-if="comparacion.length > 0" class="compare-float">
        <div class="compare-info">
          <span class="compare-count">{{ comparacion.length }} para comparar</span>
        </div>
        <div class="compare-actions">
          <button class="compare-clear" @click="limpiarComparacion" aria-label="Quitar selección">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 6 6 18"/>
              <path d="m6 6 12 12"/>
            </svg>
          </button>
          <button class="compare-btn-float" @click="irAComparar">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 6h18"/>
              <path d="M7 12h10"/>
              <path d="M10 18h4"/>
            </svg>
            Comparar
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { useRoute, useRuntimeConfig, navigateTo } from '#app'
import ProductRow from '~/components/ProductRow.vue'
import EscanerBarras from '~/components/EscanerBarras.vue'

// ─── Interfaces ───
interface Producto {
  id_prod: string
  nombre_prod: string
  marca_prod: string
  precio_prod: number | string
  cate_prod: string
  imagen_prod: string | null
  comercio_prod: string
  fecha_prod?: string
  activo_prod: boolean
  describe_prod?: string
  pct_vs_min?: number
  es_mas_barato?: boolean
  es_mas_caro?: boolean
  total_competidores?: number
  precio_min_grupo?: number
  precio_max_grupo?: number
  cantidad_prod?: number
  unidad_prod?: string
  precio_por_unidad?: number | null
  unidad_base_precio?: string | null
}

interface ComparacionItem extends Producto {
  cantidad: number
}

interface Comercio {
  id_comer: string
  nombre_comer: string
  lat?: number | null
  lng?: number | null
}

// ─── Config ───
const config = useRuntimeConfig()
const route = useRoute()
// Precio efectivo = precio de oferta vigente si es mas barato que el normal
const { precioEfectivo, cargarOfertas } = useOfertas()

// ─── Estado ───
const loading = ref(true)
const productos = ref<Producto[]>([])
const comparacion = ref<ComparacionItem[]>([])
// Orden combinable: criterio principal y, si empatan, uno secundario
const criterios = ref<string[]>(['nombre'])
// "Nombre" de entrada no cuenta como elección: el primer toque lo reemplaza
const ordenPorDefecto = ref(true)
const searchQuery = ref('')
const searchQueryTrim = computed(() => searchQuery.value.trim())
const searchFocused = ref(false)
const searchInputRef = ref<HTMLInputElement>()
// Escáner de código de barras
const escanerAbierto = ref(false)
const escanerMsg = ref('')  // mensaje cuando un EAN escaneado no da resultados

// Categoría activa (llega por query param desde el dashboard, ej: ?categoria=Lacteos)
const categoriaActiva = ref('')

// Filtro por comercio
const comercios = ref<Comercio[]>([])
const comercioActivo = ref('')
const comercioMenuOpen = ref(false)

// ─── Constantes ───
const DEBOUNCE_MS = 450
const minChars = 3

// ─── Opciones de ordenamiento ───
const sortOptions = [
  { label: 'Nombre', value: 'nombre' },
  { label: 'Precio ↓', value: 'precio_asc' },
  { label: 'Precio ↑', value: 'precio_desc' },
  { label: 'Fecha', value: 'fecha' },
  { label: 'Comercio', value: 'comercio' },
  { label: 'Categoría', value: 'categoria' },
  { label: 'Marca', value: 'marca' },
  { label: '📍 Cercanía', value: 'cercania' },
]

function etiquetaCriterio(v: string) {
  const o = sortOptions.find(x => x.value === v)
  return (o?.label || v).replace('📍 ', '').toLowerCase()
}

// Tocar un chip: lo agrega como siguiente criterio (máximo 2); tocarlo de nuevo lo saca
function alternarCriterio(valor: string) {
  if (ordenPorDefecto.value) {
    ordenPorDefecto.value = false
    if (valor !== 'nombre') {
      criterios.value = [valor]
      if (valor === 'cercania') asegurarUbicacion()
      return
    }
  }
  const actual = [...criterios.value]
  const i = actual.indexOf(valor)
  if (i >= 0) {
    actual.splice(i, 1)
  } else {
    // Precio ↓ y Precio ↑ son excluyentes
    const opuesto = valor === 'precio_asc' ? 'precio_desc' : valor === 'precio_desc' ? 'precio_asc' : ''
    const j = opuesto ? actual.indexOf(opuesto) : -1
    if (j >= 0) actual.splice(j, 1, valor)
    else if (actual.length >= 2) actual.splice(1, 1, valor)
    else actual.push(valor)
  }
  if (!actual.length) {
    actual.push('nombre')
    ordenPorDefecto.value = true
  }
  criterios.value = actual
  if (criterios.value.includes('cercania')) asegurarUbicacion()
}

// ─── Cercanía (distancia al comercio con Haversine) ───
const ubicacion = ref<{ lat: number; lng: number } | null>(null)
const ubicacionEstado = ref<'' | 'buscando' | 'error'>('')

function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function asegurarUbicacion() {
  if (ubicacion.value) return
  try {
    const guardada = JSON.parse(localStorage.getItem('comparapp_user_location') || 'null')
    if (guardada && typeof guardada.lat === 'number' && typeof guardada.lng === 'number') {
      ubicacion.value = guardada
      return
    }
  } catch {}
  if (!('geolocation' in navigator)) { ubicacionEstado.value = 'error'; return }
  ubicacionEstado.value = 'buscando'
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      ubicacion.value = { lat: pos.coords.latitude, lng: pos.coords.longitude }
      try { localStorage.setItem('comparapp_user_location', JSON.stringify(ubicacion.value)) } catch {}
      ubicacionEstado.value = ''
    },
    () => { ubicacionEstado.value = 'error' },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 }
  )
}

const coordsPorComercio = computed(() => {
  const m = new Map<string, { lat: number; lng: number }>()
  for (const c of comercios.value) {
    if (c.lat !== null && c.lat !== undefined && c.lng !== null && c.lng !== undefined) {
      m.set(c.nombre_comer, { lat: Number(c.lat), lng: Number(c.lng) })
    }
  }
  return m
})

// km hasta el comercio del producto, o null si falta la ubicación de alguno
function distanciaDe(p: Producto): number | null {
  if (!ubicacion.value) return null
  const c = coordsPorComercio.value.get(p.comercio_prod)
  if (!c) return null
  return haversine(ubicacion.value.lat, ubicacion.value.lng, c.lat, c.lng)
}

function fechaMs(p: Producto) {
  return p.fecha_prod ? new Date(p.fecha_prod).getTime() : 0
}

function compararPor(criterio: string, a: Producto, b: Producto): number {
  switch (criterio) {
    case 'nombre': return a.nombre_prod.localeCompare(b.nombre_prod, 'es')
    case 'precio_asc': return precioEfectivo(a) - precioEfectivo(b)
    case 'precio_desc': return precioEfectivo(b) - precioEfectivo(a)
    case 'fecha': return fechaMs(b) - fechaMs(a)  // más reciente primero
    case 'comercio': return (a.comercio_prod || '').localeCompare(b.comercio_prod || '', 'es')
    case 'categoria': return (a.cate_prod || '').localeCompare(b.cate_prod || '', 'es')
    case 'marca': return (a.marca_prod || '').localeCompare(b.marca_prod || '', 'es')
    case 'cercania': return (distanciaDe(a) ?? Infinity) - (distanciaDe(b) ?? Infinity)
    default: return 0
  }
}

function compararCombinado(a: Producto, b: Producto): number {
  for (const c of criterios.value) {
    const r = compararPor(c, a, b)
    if (r !== 0 && !Number.isNaN(r)) return r
  }
  return a.nombre_prod.localeCompare(b.nombre_prod, 'es')
}

// ─── API helper con prefix correcto ───
async function api<T>(endpoint: string, opts?: any): Promise<T> {
  // apiBase ya incluye /api/v1 (ver runtimeConfig) — no duplicar el prefijo
  const base = config.public.apiBase || ''
  const fullUrl = `${base}${endpoint}`
  const res = await $fetch<T>(fullUrl, opts)
  return res
}

// ─── Computed ───
const productosAgrupadosPorNombre = computed(() => {
  if (searchQuery.value.length < minChars || productos.value.length === 0) return null

  const grupos: Record<string, Producto[]> = {}
  // Recorre la lista ya ordenada: los grupos aparecen en el orden elegido
  for (const p of productosOrdenados.value) {
    const key = p.nombre_prod
    if (!grupos[key]) grupos[key] = []
    grupos[key].push({ ...p })
  }

  // Recalcula mejor/peor precio con el precio efectivo (oferta incluida);
  // el orden dentro del grupo es el elegido por el usuario
  for (const key in grupos) {
    const g = grupos[key]
    if (g.length > 1) {
      const precios = g.map(p => precioEfectivo(p))
      const min = Math.min(...precios)
      const max = Math.max(...precios)
      for (const p of g as any[]) {
        const pe = precioEfectivo(p)
        p.es_mas_barato = pe === min
        p.es_mas_caro = pe === max && max > min
        p.pct_vs_min = min > 0 ? Math.round(((pe - min) / min) * 100) : 0
      }
    }
  }

  return grupos
})

const grupoStats = computed(() => {
  const stats: Record<string, { min: number; max: number; diff: number; diffPct: number }> = {}
  if (!productosAgrupadosPorNombre.value) return stats

  for (const [nombre, grupo] of Object.entries(productosAgrupadosPorNombre.value)) {
    if (grupo.length > 1) {
      const precios = grupo.map(p => precioEfectivo(p))
      const min = Math.min(...precios)
      const max = Math.max(...precios)
      stats[nombre] = {
        min,
        max,
        diff: max - min,
        diffPct: min > 0 ? Math.round(((max - min) / min) * 100) : 0
      }
    }
  }
  return stats
})

const gruposConCompetencia = computed(() => {
  let count = 0
  for (const grupo of Object.values(grupoStats.value)) {
    if (grupo.diff > 0) count++
  }
  return count
})

const productosOrdenados = computed(() => {
  // Depende de la ubicación para "Cercanía"
  void ubicacion.value
  return [...productos.value].sort(compararCombinado)
})

// ─── Debounce para búsqueda ───
let debounceTimer: ReturnType<typeof setTimeout>

watch(searchQuery, (newVal) => {
  clearTimeout(debounceTimer)
  const trimmed = newVal.trim()
  if (trimmed.length >= minChars) {
    debounceTimer = setTimeout(() => {
      // Guard: verify query hasn't changed by the time timer fires
      if (searchQuery.value.trim() === trimmed) {
        fetchSearchResults(trimmed)
      }
    }, DEBOUNCE_MS)
  } else {
    // Texto muy corto o vacío — volver a la categoría activa o a todos los productos
    if (categoriaActiva.value) {
      cargarPorCategoria(categoriaActiva.value)
    } else {
      cargarTodosLosProductos()
    }
  }
})

// ─── Métodos ───
async function cargarComercios() {
  try {
    const res = await api<{ count: number; results: Comercio[] }>('/comercios')
    comercios.value = res.results || []
  } catch (err) {
    console.error('Error cargando comercios:', err)
  }
}

function seleccionarComercio(nombreComer: string) {
  comercioActivo.value = comercioActivo.value === nombreComer ? '' : nombreComer
  comercioMenuOpen.value = false
  // Re-disparar la carga vigente según el modo actual (búsqueda / categoría / todos)
  if (searchQueryTrim.value.length >= minChars) {
    fetchSearchResults(searchQueryTrim.value)
  } else if (categoriaActiva.value) {
    cargarPorCategoria(categoriaActiva.value)
  } else {
    cargarTodosLosProductos()
  }
}

async function fetchSearchResults(query: string) {
  loading.value = true
  try {
    let endpoint = `/products/search?q=${encodeURIComponent(query)}&limit=50`
    if (comercioActivo.value) {
      endpoint += `&comercio=${encodeURIComponent(comercioActivo.value)}`
    }
    const res = await api<{ count: number; query: string; results: Producto[] }>(endpoint)
    console.log('Resultados búsqueda:', res)
    productos.value = res.results || []
  } catch (err) {
    console.error('Error buscando:', err)
    productos.value = []
  } finally {
    loading.value = false
  }
}

async function cargarTodosLosProductos() {
  loading.value = true
  try {
    let endpoint = '/products?limit=100'
    if (comercioActivo.value) {
      endpoint += `&comercio=${encodeURIComponent(comercioActivo.value)}`
    }
    const res = await api<{ count: number; results: Producto[] }>(endpoint)
    productos.value = res.results || []
  } catch (err) {
    console.error('Error cargando productos:', err)
  } finally {
    loading.value = false
  }
}

// Normaliza texto: minúsculas + sin tildes, para comparar categorías sin errores de formato
function normalizarTexto(s: string): string {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

// Carga todos y filtra client-side por categoría — el backend no tiene filtro propio aún
async function cargarPorCategoria(categoria: string) {
  loading.value = true
  try {
    let endpoint = '/products?limit=200'
    if (comercioActivo.value) {
      endpoint += `&comercio=${encodeURIComponent(comercioActivo.value)}`
    }
    const res = await api<{ count: number; results: Producto[] }>(endpoint)
    const todos = res.results || []
    const catNorm = normalizarTexto(categoria)
    productos.value = todos.filter(p => {
      const prodCat = normalizarTexto(p.cate_prod || '')
      return prodCat === catNorm || prodCat.includes(catNorm) || catNorm.includes(prodCat)
    })
  } catch (err) {
    console.error('Error cargando productos por categoría:', err)
    productos.value = []
  } finally {
    loading.value = false
  }
}

// Recibe el EAN leído por el escáner: lo carga en la búsqueda (el watch
// dispara fetchSearchResults solo) y avisa si no hay resultados.
// El código escaneado abre la pantalla de veredicto (/escanear/[ean]):
// dónde está más barato, a qué distancia y, si nadie lo tiene, qué producto es.
function onEanEscaneado(ean: string) {
  escanerAbierto.value = false
  escanerMsg.value = ''
  navigateTo(`/escanear/${encodeURIComponent(ean)}`)
}

function applySearch() {

  if (searchQuery.value.length >= minChars) {
    fetchSearchResults(searchQuery.value)
  }
  searchFocused.value = false
  searchInputRef.value?.blur()
}

function onSearchFocus() {
  searchFocused.value = true
}

function onSearchBlur() {
  setTimeout(() => {
    searchFocused.value = false
  }, 200)
}

function closeSuggestions() {
  searchFocused.value = false
  searchInputRef.value?.blur()
}

function clearSearch() {
  searchQuery.value = ''
  productos.value = []
  if (categoriaActiva.value) {
    cargarPorCategoria(categoriaActiva.value)
  } else {
    cargarTodosLosProductos()
  }
}

function formatPrice(price: string | number | null | undefined): string {
  if (price === null || price === undefined) return '0'
  return Number(price).toLocaleString('es-AR')
}

async function irADetalle(id: string) {
  await navigateTo(`/productos/${id}`)
}

// ─── Comparación ───
const agregarAComparacion = (producto: ComparacionItem) => {
  const existente = comparacion.value.find(p => p.id_prod === producto.id_prod)
  if (existente) {
    existente.cantidad = producto.cantidad
  } else {
    comparacion.value.push(producto)
  }
  localStorage.setItem('comparapp_comparacion', JSON.stringify(comparacion.value))
}

const limpiarComparacion = () => {
  comparacion.value = []
  localStorage.removeItem('comparapp_comparacion')
}

const irAComparar = () => {
  const historial = JSON.parse(localStorage.getItem('comparapp_historial') || '[]')
  const nuevaComparacion = {
    id: Date.now().toString(),
    fecha: new Date().toISOString(),
    productos: comparacion.value,
    totalProductos: comparacion.value.reduce((sum, p) => sum + p.cantidad, 0)
  }
  historial.unshift(nuevaComparacion)
  if (historial.length > 20) historial.pop()
  localStorage.setItem('comparapp_historial', JSON.stringify(historial))
  navigateTo('/comparaciones')
}

// ─── Lifecycle ───
onMounted(async () => {
  const storedComp = localStorage.getItem('comparapp_comparacion')
  if (storedComp) {
    try { comparacion.value = JSON.parse(storedComp) } catch {}
  }

  // Leer query params que llegan desde el dashboard (categorías, búsqueda directa)
  const qCategoria = route.query.categoria as string | undefined
  const qBusqueda = route.query.q as string | undefined

  // Si se llegó desde el buscador del inicio (?buscar=1), dejar el cursor
  // en el buscador para seguir escribiendo sin otro click.
  if (route.query.buscar) {
    await nextTick()
    const input = searchInputRef.value
    if (input) {
      input.focus()
      const fin = input.value.length
      input.setSelectionRange(fin, fin)
    }
    // Sacar ?buscar de la URL para que recargar no vuelva a robar el foco.
    const { buscar, ...resto } = route.query
    navigateTo({ path: route.path, query: resto }, { replace: true })
  }

  cargarComercios()
  cargarOfertas()

  if (qCategoria) {
    categoriaActiva.value = qCategoria
    await cargarPorCategoria(qCategoria)
  } else if (qBusqueda) {
    searchQuery.value = qBusqueda
    await fetchSearchResults(qBusqueda)
  } else {
    await cargarTodosLosProductos()
  }
})
</script>

<style scoped>
/* Sin tokens locales — usa las variables globales del tema (--bg-card, --text-primary, etc.) */
.productos-page {
  position: relative;
  min-height: 100vh;
  color: var(--text-primary);
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  -webkit-font-smoothing: antialiased;
  overflow-x: hidden;
}

.page-content {
  position: relative;
  z-index: 2;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  max-width: 600px;
  width: 100%;
  margin: 0 auto;
  padding-bottom: 6rem;
  box-sizing: border-box;
}

@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.animate-fade-in-up {
  opacity: 0;
  animation: fadeInUp 0.5s ease-out forwards;
}

.stagger-1 { animation-delay: 0.05s; }
.stagger-2 { animation-delay: 0.1s; }
.stagger-3 { animation-delay: 0.15s; }
.stagger-4 { animation-delay: 0.2s; }
.stagger-5 { animation-delay: 0.25s; }
.stagger-6 { animation-delay: 0.3s; }
.stagger-7 { animation-delay: 0.35s; }
.stagger-8 { animation-delay: 0.4s; }

.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.5rem 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 0.875rem;
}

.back-btn {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--surface-2);
  border: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.25s ease;
  flex-shrink: 0;
}

.back-btn:hover {
  background: var(--surface-2);
  border-color: var(--border-glow);
  color: var(--text-primary);
  transform: scale(1.05);
}

.page-title {
  font-size: 1.5rem;
  font-weight: 700;
  margin: 0;
  line-height: 1.2;
  letter-spacing: -0.02em;
}

.page-subtitle {
  color: var(--text-secondary);
  font-size: 0.85rem;
  margin: 0.15rem 0 0;
}

.categoria-chip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  background: var(--accent-gold-dim);
  border: 1px solid var(--border-glow);
  border-radius: var(--radius-md);
  font-size: 13px;
  color: var(--text-primary);
}
.categoria-chip strong { color: var(--accent-gold); }
.categoria-chip-clear {
  width: 24px; height: 24px;
  border-radius: 50%;
  background: var(--bg-card-hover);
  border: none;
  color: var(--text-secondary);
  display: flex; align-items: center; justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}
.categoria-chip-clear:hover { color: var(--text-primary); }

.search-wrapper {
  position: relative;
  z-index: 50;
  display: flex;
  gap: 0.5rem;
  align-items: flex-start;
}

.search-wrapper .search-bar {
  flex: 1;
  min-width: 0;
}

.comercio-filter {
  position: relative;
  flex-shrink: 0;
}

.comercio-filter-btn {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  height: 100%;
  padding: 0.875rem 0.9rem;
  background: var(--bg-card);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border: 1px solid var(--border-subtle);
  border-radius: 14px;
  color: var(--text-muted);
  font-size: 0.85rem;
  font-family: inherit;
  cursor: pointer;
  max-width: 130px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: border-color 0.2s ease, color 0.2s ease;
}

.comercio-filter-btn span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.comercio-filter-btn.active {
  border-color: var(--border-glow);
  color: var(--text-primary);
}

.comercio-dropdown-overlay {
  position: fixed;
  inset: 0;
  z-index: 55;
}

.comercio-dropdown {
  position: absolute;
  top: calc(100% + 0.4rem);
  right: 0;
  min-width: 220px;
  max-width: 280px;
  max-height: 320px;
  overflow-y: auto;
  background: var(--bg-card);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border: 1px solid var(--border-subtle);
  border-radius: 14px;
  padding: 0.4rem;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  z-index: 60;
  box-shadow: var(--shadow-modal);
  overscroll-behavior: contain;
}

.comercio-dropdown-item {
  /* Sin esto, en una lista con scroll los botones se achican y los textos se pisan */
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  line-height: 1.3;
  min-height: 2.5rem;
  text-align: left;
  padding: 0.6rem 0.75rem;
  border-radius: 10px;
  background: transparent;
  border: none;
  color: var(--text-primary);
  font-size: 0.88rem;
  font-family: inherit;
  cursor: pointer;
  white-space: normal;
}

.comercio-dropdown-item:hover {
  background: var(--surface-2);
}

.comercio-dropdown-item.active {
  background: var(--accion-dim);
  color: var(--text-primary);
  font-weight: 600;
}
.comercio-dropdown-item.active::before {
  content: '';
  flex-shrink: 0;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--accion);
}

.comercio-dropdown-empty {
  padding: 0.6rem 0.75rem;
  color: var(--text-muted);
  font-size: 0.85rem;
  margin: 0;
}

.search-bar {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.875rem 1rem;
  background: var(--bg-card);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  transition: all 0.3s ease;
}

.search-bar.search-focused {
  border-color: var(--border-glow);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accion-texto) 8%, transparent), var(--shadow-glow);
  background: var(--surface-2);
}

.search-bar.search-has-value {
  background: var(--surface-2);
}

.search-icon {
  color: var(--text-muted);
  flex-shrink: 0;
  transition: color 0.25s ease;
}

.search-bar.search-focused .search-icon {
  color: var(--accent-gold);
}

.search-input {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  color: var(--text-primary);
  font-size: 0.95rem;
  font-family: inherit;
  padding: 0;
  min-width: 0;
}

.search-input::placeholder {
  color: var(--text-muted);
}

.search-clear {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--surface-2);
  border: 1px solid var(--border-subtle);
  color: var(--text-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
  flex-shrink: 0;
}

.search-clear:hover {
  background: color-mix(in srgb, var(--caro) 10%, transparent);
  border-color: color-mix(in srgb, var(--caro) 30%, transparent);
  color: var(--caro);
}

.results-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.results-count {
  color: var(--text-muted);
  font-size: 0.8rem;
  font-weight: 500;
}

.competencia-badge {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  color: var(--accent-gold);
  font-size: 0.75rem;
  font-weight: 600;
  background: color-mix(in srgb, var(--accion-texto) 10%, transparent);
  padding: 0.25rem 0.75rem;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--accion-texto) 20%, transparent);
}

.sort-bar {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  padding: 0.875rem 1rem;
  background: var(--bg-card);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
}

.sort-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--text-muted);
  font-size: 0.78rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.sort-chips {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.sort-chip {
  padding: 0.4rem 0.875rem;
  border-radius: 999px;
  border: 1px solid var(--border-subtle);
  background: var(--surface-2);
  color: var(--text-secondary);
  font-size: 0.8rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.25s ease;
}

.sort-chip:hover {
  background: var(--surface-2);
  border-color: var(--border-glow);
  color: var(--text-primary);
}

/* Opción A: el chip elegido se rellena con el lima de acción */
.sort-chip.active {
  background: var(--accion);
  border-color: transparent;
  color: var(--accion-sobre);
  font-weight: 600;
  box-shadow: none;
}

.nombre-grupo {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  overflow: hidden;
  margin-bottom: 0.75rem;
  transition: all 0.3s ease;
}

.nombre-grupo.tiene-competencia {
  border-color: color-mix(in srgb, var(--accion-texto) 20%, transparent);
  box-shadow: 0 0 20px color-mix(in srgb, var(--accion-texto) 5%, transparent);
}

.grupo-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 1rem;
  background: linear-gradient(135deg, color-mix(in srgb, var(--accion-texto) 8%, transparent), color-mix(in srgb, var(--accion-texto) 2%, transparent));
  border-bottom: 1px solid color-mix(in srgb, var(--accion-texto) 10%, transparent);
  flex-wrap: wrap;
  gap: 0.5rem;
}

.grupo-nombre {
  color: var(--accent-gold);
  font-size: 0.9rem;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.grupo-stats {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.grupo-stat {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.75rem;
  font-weight: 600;
}

.stat-min { color: var(--barato); }
.stat-max { color: var(--caro); }
.stat-diff { 
  color: var(--accent-gold); 
  background: color-mix(in srgb, var(--accion-texto) 10%, transparent);
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
}

.grupo-items {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.875rem;
  padding: 4rem 1rem;
  color: var(--text-muted);
  font-size: 0.9rem;
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 2px solid var(--border-subtle);
  border-top-color: var(--accent-gold);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.productos-lista {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: 4rem 1rem;
  text-align: center;
}

.empty-icon-wrap {
  width: 64px;
  height: 64px;
  border-radius: var(--radius-lg);
  background: var(--bg-card);
  border: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
}

.empty-state h3 {
  color: var(--text-primary);
  font-size: 1.1rem;
  font-weight: 600;
  margin: 0;
}

.empty-state p {
  color: var(--text-secondary);
  font-size: 0.85rem;
  margin: 0;
}

.back-btn-text {
  margin-top: 0.5rem;
  padding: 0.625rem 1.25rem;
  background: var(--surface-2);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  font-size: 0.85rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.25s ease;
}

.back-btn-text:hover {
  background: var(--surface-2);
  border-color: var(--border-glow);
  color: var(--text-primary);
}

.compare-float {
  position: fixed;
  bottom: 1.25rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.875rem 1.125rem;
  width: calc(100% - 3rem);
  max-width: 560px;
  background: linear-gradient(135deg, color-mix(in srgb, var(--accion-texto) 18%, transparent), color-mix(in srgb, var(--accion-texto) 8%, transparent));
  backdrop-filter: blur(24px) saturate(180%);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  border: 1px solid color-mix(in srgb, var(--accion-texto) 25%, transparent);
  border-radius: var(--radius-xl);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4), 0 0 24px color-mix(in srgb, var(--accion-texto) 10%, transparent);
}

.compare-info {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.compare-count {
  color: var(--text-secondary);
  font-size: 0.85rem;
  font-weight: 500;
}

.compare-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.compare-clear {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--surface-2);
  border: 1px solid var(--border-subtle);
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.25s ease;
}

.compare-clear:hover {
  background: color-mix(in srgb, var(--caro) 10%, transparent);
  border-color: color-mix(in srgb, var(--caro) 30%, transparent);
  color: var(--caro);
}

.compare-btn-float {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1rem;
  background: linear-gradient(135deg, color-mix(in srgb, var(--accion-texto) 20%, transparent), color-mix(in srgb, var(--accion-texto) 10%, transparent));
  border: 1px solid color-mix(in srgb, var(--accion-texto) 30%, transparent);
  border-radius: var(--radius-md);
  color: #c4b5fd;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.25s ease;
}

.compare-btn-float:hover {
  background: linear-gradient(135deg, color-mix(in srgb, var(--accion-texto) 30%, transparent), color-mix(in srgb, var(--accion-texto) 15%, transparent));
  border-color: color-mix(in srgb, var(--accion-texto) 50%, transparent);
  color: #ddd6fe;
  transform: translateY(-1px);
}

.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.slide-up-enter-from,
.slide-up-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(20px);
}

.search-scan {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--accion-texto) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--accion-texto) 25%, transparent);
  color: var(--accent-gold);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
  flex-shrink: 0;
}

.search-scan:hover {
  background: color-mix(in srgb, var(--accion-texto) 18%, transparent);
  border-color: color-mix(in srgb, var(--accion-texto) 40%, transparent);
}

.scan-msg {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  background: color-mix(in srgb, var(--caro) 8%, transparent);
  border: 1px solid color-mix(in srgb, var(--caro) 25%, transparent);
  border-radius: var(--radius-md);
  font-size: 0.82rem;
  color: var(--text-primary);
}
.scan-msg-close {
  width: 24px; height: 24px;
  border-radius: 50%;
  background: var(--surface-2);
  border: none;
  color: var(--text-secondary);
  display: flex; align-items: center; justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}
.scan-msg-close:hover { color: var(--text-primary); }

@media (max-width: 480px) {
  .page-content { padding: 1rem; gap: 1rem; }
  .page-title { font-size: 1.25rem; }
  .sort-chips { gap: 0.375rem; }
  .sort-chip { padding: 0.35rem 0.625rem; font-size: 0.75rem; }
  .results-count { font-size: 0.75rem; }
  .grupo-header { padding: 0.6rem 0.75rem; }
  .grupo-nombre { font-size: 0.82rem; }
  .grupo-stats { gap: 0.5rem; }
  .grupo-stat { font-size: 0.7rem; }
}

@media (min-width: 640px) {
  .page-content {
    max-width: 640px;
    padding: 2rem;
  }
}

/* Orden combinable */
.sort-chip { display: inline-flex; align-items: center; gap: 0.3rem; }
.sort-chip-orden {
  display: inline-grid;
  place-items: center;
  width: 1.1rem;
  height: 1.1rem;
  border-radius: 50%;
  font-size: 0.65rem;
  font-weight: 800;
  background: var(--accion-sobre);
  color: var(--accion);
}
.sort-ayuda {
  margin: 0.6rem 0 0;
  font-size: 0.72rem;
  color: var(--text-muted);
}

/* El menú inferior es fijo: dejar lugar para que no tape la última tarjeta */
.page-content { padding-bottom: calc(7.5rem + env(safe-area-inset-bottom, 0px)); }
/* La barra "N para comparar" va encima del menú inferior, no detrás */
.compare-float { bottom: calc(6rem + env(safe-area-inset-bottom, 0px)); }
</style>