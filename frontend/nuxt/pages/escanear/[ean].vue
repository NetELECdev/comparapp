<template>
  <div class="escaneo-page">
    <main class="escaneo-main">
      <header class="escaneo-header">
        <button class="back-btn" @click="volver" aria-label="Volver">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
        </button>
        <div class="escaneo-header-txt">
          <h1 class="page-title">Escaneo</h1>
          <p class="escaneo-codigo precio-mono">{{ ean }}</p>
        </div>
        <button class="escaneo-otro" @click="escanerAbierto = true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>
          </svg>
          Otro
        </button>
      </header>

      <!-- Cargando -->
      <div v-if="cargando" class="escaneo-cargando">
        <span class="escaneo-laser" aria-hidden="true" />
        <p>Buscando dónde está más barato…</p>
      </div>

      <div v-else-if="error" class="escaneo-vacio">
        <p>{{ error }}</p>
        <button class="btn-accion" @click="cargar">Reintentar</button>
      </div>

      <template v-else-if="datos">
        <!-- Qué producto es -->
        <section v-if="datos.producto" class="escaneo-producto">
          <div class="escaneo-foto">
            <img v-if="datos.producto.imagen" :src="datos.producto.imagen" :alt="datos.producto.nombre" loading="lazy" />
            <span v-else class="escaneo-foto-vacia" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/></svg>
            </span>
          </div>
          <div class="escaneo-producto-txt">
            <h2 class="escaneo-nombre titulo-display">{{ datos.producto.nombre }}</h2>
            <p class="escaneo-marca">
              {{ [datos.producto.marca, (datos.producto as any).cantidad].filter(Boolean).join(' · ') }}
            </p>
            <p v-if="datos.fuente === 'openfoodfacts'" class="escaneo-fuente">Datos de Open Food Facts</p>
          </div>
        </section>

        <!-- Veredicto -->
        <section v-if="mejor" class="veredicto">
          <p class="veredicto-eyebrow">{{ datos.resultados.length > 1 ? 'Te conviene' : 'Lo encontramos en' }}</p>
          <h2 class="veredicto-titulo titulo-display">
            <template v-if="datos.resultados.length > 1">Compralo en <em>{{ mejor.comercio }}</em></template>
            <template v-else><em>{{ mejor.comercio }}</em></template>
          </h2>
          <p class="veredicto-precio precio-mono"><span class="veredicto-signo">$</span>{{ fmt(mejor.precio_efectivo) }}</p>
          <p class="veredicto-detalle">
            <span v-if="mejor.distancia_km != null">a {{ km(mejor.distancia_km) }}</span>
            <span v-if="datos.veredicto && datos.veredicto.ahorro > 0">
              · <strong class="veredicto-ahorro">${{ fmt(datos.veredicto.ahorro) }} menos</strong> que el más caro
            </span>
            <span v-if="mejor.oferta"> · en oferta</span>
          </p>
          <p v-if="cercanoDistinto" class="veredicto-alterna">
            El más cercano es <strong>{{ cercanoDistinto.comercio }}</strong>, a {{ km(cercanoDistinto.distancia_km!) }},
            ${{ fmt(cercanoDistinto.precio_efectivo - mejor.precio_efectivo) }} más caro.
          </p>
          <p v-if="datos.resultados.length === 1" class="veredicto-alterna">
            Todavía ningún otro comercio cargó este código.
          </p>
          <p v-if="mejor.dias != null && mejor.dias > 30" class="veredicto-viejo">
            Ojo: este precio se cargó {{ hace(mejor.dias) }}.
          </p>
          <button v-if="!datos.con_ubicacion" class="veredicto-ubicacion" @click="pedirUbicacion">
            {{ ubicacionEstado === 'buscando' ? 'Buscando tu ubicación…' : 'Ver distancias con mi ubicación' }}
          </button>
        </section>

        <!-- Todos los comercios -->
        <section v-if="datos.resultados.length > 1" class="escaneo-lista" aria-label="Precios por comercio">
          <h3 class="carousel-title">Por <em>comercio</em></h3>
          <NuxtLink
            v-for="r in datos.resultados"
            :key="r.id_prod"
            :to="`/productos/${r.id_prod}`"
            class="fila"
            :class="{ 'fila--mejor': r.id_prod === mejor?.id_prod }"
          >
            <div class="fila-txt">
              <span class="fila-comercio">{{ r.comercio }}</span>
              <span class="fila-meta">
                <span v-if="r.distancia_km != null">{{ km(r.distancia_km) }}</span>
                <span v-if="r.dias != null" :class="{ 'fila-vieja': r.dias > 30 }">{{ hace(r.dias) }}</span>
              </span>
            </div>
            <div class="fila-precio">
              <span v-if="r.oferta" class="fila-oferta">oferta</span>
              <span class="precio-mono">${{ fmt(r.precio_efectivo) }}</span>
              <span v-if="r.oferta" class="fila-tachado precio-mono">${{ fmt(r.precio) }}</span>
            </div>
          </NuxtLink>
        </section>

        <!-- Nadie lo tiene -->
        <section v-if="!datos.resultados.length" class="escaneo-vacio">
          <h2 class="titulo-display">Todavía nadie cargó <em>este precio</em></h2>
          <p v-if="!datos.producto">No conocemos este código. Probá buscándolo por nombre.</p>
          <p v-else>Ningún comercio del barrio tiene este producto con su código. Buscalo por nombre: quizás está cargado sin código.</p>
          <p v-if="!datos.codigo_valido" class="veredicto-viejo">El código leído parece incompleto; probá escanear de nuevo.</p>
          <div class="escaneo-vacio-acciones">
            <NuxtLink
              class="btn-accion"
              :to="datos.producto ? `/productos?q=${encodeURIComponent(primeraPalabras(datos.producto.nombre))}` : '/productos'"
            >Buscar por nombre</NuxtLink>
            <button class="btn-secundario" @click="escanerAbierto = true">Escanear otro</button>
          </div>
        </section>
      </template>
    </main>

    <EscanerBarras
      :abierto="escanerAbierto"
      @detectado="onOtroCodigo"
      @cerrar="escanerAbierto = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRuntimeConfig, navigateTo } from '#app'
import EscanerBarras from '~/components/EscanerBarras.vue'

useTema()
useBackground()
const { volver } = useVolver('/dashboard')

interface Resultado {
  id_prod: string
  nombre: string
  marca?: string
  imagen?: string
  comercio: string
  direccion?: string
  precio: number
  precio_efectivo: number
  oferta: { precio: number; descuento_pct?: number; hasta?: string } | null
  fecha?: string
  dias: number | null
  distancia_km: number | null
}
interface RespuestaEan {
  ean: string
  codigo_valido: boolean
  producto: { nombre: string; marca?: string; imagen?: string; cantidad?: string } | null
  fuente: 'comparapp' | 'openfoodfacts' | null
  con_ubicacion: boolean
  veredicto: { mas_barato: string; mas_cercano: string | null; ahorro: number; comercios: number } | null
  resultados: Resultado[]
}

const route = useRoute()
const config = useRuntimeConfig()
const ean = computed(() => String(route.params.ean || ''))

const datos = ref<RespuestaEan | null>(null)
const cargando = ref(true)
const error = ref('')
const escanerAbierto = ref(false)
const ubicacionEstado = ref<'' | 'buscando' | 'error'>('')

const mejor = computed(() =>
  datos.value?.resultados.find(r => r.id_prod === datos.value?.veredicto?.mas_barato) || null)
const cercanoDistinto = computed(() => {
  const v = datos.value?.veredicto
  if (!v?.mas_cercano || v.mas_cercano === v.mas_barato) return null
  const c = datos.value!.resultados.find(r => r.id_prod === v.mas_cercano)
  return c && c.distancia_km != null ? c : null
})

function ubicacionGuardada(): { lat: number; lng: number } | null {
  try {
    const u = JSON.parse(localStorage.getItem('comparapp_user_location') || 'null')
    return u && typeof u.lat === 'number' && typeof u.lng === 'number' ? u : null
  } catch { return null }
}

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    const u = ubicacionGuardada()
    let token = ''
    try { token = JSON.parse(localStorage.getItem('comparapp_user') || 'null')?.access_token || '' } catch {}
    datos.value = await $fetch<RespuestaEan>(`${config.public.apiBase}/products/by-ean/${encodeURIComponent(ean.value)}`, {
      params: u ? { lat: u.lat, lng: u.lng } : {},
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
  } catch (e: any) {
    error.value = e?.statusCode === 400 && e?.data?.detail
      ? e.data.detail
      : 'No pudimos buscar este código. Revisá tu conexión y probá de nuevo.'
  } finally {
    cargando.value = false
  }
}

function pedirUbicacion() {
  if (!('geolocation' in navigator)) { ubicacionEstado.value = 'error'; return }
  ubicacionEstado.value = 'buscando'
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      try {
        localStorage.setItem('comparapp_user_location', JSON.stringify({ lat: pos.coords.latitude, lng: pos.coords.longitude }))
      } catch {}
      ubicacionEstado.value = ''
      cargar()
    },
    () => { ubicacionEstado.value = 'error' },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 }
  )
}

function onOtroCodigo(nuevo: string) {
  escanerAbierto.value = false
  navigateTo(`/escanear/${encodeURIComponent(nuevo)}`, { replace: true })
}

const fmt = (n: number) => Number(n).toLocaleString('es-AR', { maximumFractionDigits: 2 })
const km = (d: number) => d < 1 ? `${Math.round(d * 1000)} m` : `${d.toLocaleString('es-AR', { maximumFractionDigits: 1 })} km`
function hace(dias: number) {
  if (dias <= 0) return 'hoy'
  if (dias === 1) return 'ayer'
  if (dias < 30) return `hace ${dias} días`
  const meses = Math.round(dias / 30)
  return meses <= 1 ? 'hace un mes' : `hace ${meses} meses`
}
const primeraPalabras = (s: string) => s.split(/\s+/).slice(0, 2).join(' ')

watch(ean, () => cargar())
onMounted(cargar)
</script>

<style scoped>
.escaneo-page {
  min-height: 100vh;
  color: var(--text-primary);
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  -webkit-font-smoothing: antialiased;
}
.escaneo-main {
  max-width: 600px;
  margin: 0 auto;
  padding: 1.25rem 1.25rem 7rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.escaneo-header { display: flex; align-items: center; gap: 0.875rem; }
.escaneo-header-txt { flex: 1; min-width: 0; }
.back-btn {
  width: 40px; height: 40px; border-radius: 50%; flex-shrink: 0;
  background: var(--bg-card); border: 1px solid var(--border-subtle);
  color: var(--text-secondary); display: flex; align-items: center; justify-content: center;
  cursor: pointer;
}
.page-title { font-size: 1.5rem; margin: 0; line-height: 1.2; }
.escaneo-codigo { margin: 2px 0 0; font-size: 12px; color: var(--text-secondary); letter-spacing: 0.04em; }
.escaneo-otro {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 8px 14px; border-radius: 999px;
  background: var(--bg-card); border: 1px solid var(--border-subtle);
  color: var(--text-primary); font-size: 13px; font-weight: 600; cursor: pointer;
}

/* Cargando: el mismo láser del buscador del inicio */
.escaneo-cargando {
  display: flex; flex-direction: column; align-items: center; gap: 14px;
  padding: 4rem 1rem; color: var(--text-secondary); font-size: 14px;
}
.escaneo-laser {
  width: 120px; height: 2px; border-radius: 2px;
  background: var(--accion); box-shadow: 0 0 10px var(--accion);
  animation: laser-ancho 1.4s var(--ease-entrada, ease-in-out) infinite alternate;
}
@keyframes laser-ancho { from { transform: scaleX(0.3); } to { transform: scaleX(1); } }

/* Producto */
.escaneo-producto {
  display: flex; gap: 14px; align-items: center;
  padding: 14px; border-radius: var(--radius-lg);
  background: var(--bg-card); border: 1px solid var(--border-subtle); box-shadow: var(--shadow-card);
}
.escaneo-foto {
  width: 72px; height: 72px; flex-shrink: 0; border-radius: 14px; overflow: hidden;
  background: #fff; display: flex; align-items: center; justify-content: center;
}
.escaneo-foto img { width: 100%; height: 100%; object-fit: contain; }
.escaneo-foto-vacia { color: var(--text-muted); }
.escaneo-producto-txt { min-width: 0; }
.escaneo-nombre { margin: 0; font-size: 18px; line-height: 1.2; }
.escaneo-marca { margin: 4px 0 0; font-size: 13px; color: var(--text-secondary); }
.escaneo-fuente { margin: 6px 0 0; font-size: 11px; color: var(--text-muted); }

/* Veredicto */
.veredicto {
  padding: 20px 20px 18px;
  border-radius: var(--radius-lg);
  background: var(--bg-card);
  border: 1px solid color-mix(in srgb, var(--barato) 45%, var(--border-subtle));
  box-shadow: var(--shadow-card);
}
.veredicto-eyebrow {
  margin: 0; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase;
  color: var(--barato);
}
.veredicto-titulo { margin: 6px 0 0; font-size: 24px; line-height: 1.15; }
.veredicto-precio { margin: 10px 0 0; font-size: 34px; font-weight: 500; line-height: 1; color: var(--barato); }
.veredicto-signo { font-size: 0.55em; margin-right: 2px; vertical-align: 0.45em; }
.veredicto-detalle { margin: 10px 0 0; font-size: 14px; color: var(--text-secondary); }
.veredicto-ahorro { color: var(--barato); font-weight: 700; }
.veredicto-alterna { margin: 10px 0 0; padding-top: 10px; border-top: 1px solid var(--border-subtle); font-size: 13px; color: var(--text-secondary); }
.veredicto-viejo { margin: 8px 0 0; font-size: 12px; color: var(--accent-amber, var(--text-secondary)); }
.veredicto-ubicacion {
  margin-top: 12px; padding: 0; border: 0; background: none; cursor: pointer;
  font-size: 13px; font-weight: 600; color: var(--accion-texto); text-decoration: underline; text-underline-offset: 3px;
}

/* Lista por comercio */
.escaneo-lista { display: flex; flex-direction: column; gap: 8px; }
.escaneo-lista .carousel-title { margin: 6px 0 2px; }
.fila {
  display: flex; align-items: center; gap: 12px;
  padding: 12px 14px; border-radius: var(--radius-md);
  background: var(--bg-card); border: 1px solid var(--border-subtle);
  color: var(--text-primary); text-decoration: none;
}
.fila--mejor { border-color: color-mix(in srgb, var(--barato) 45%, var(--border-subtle)); }
.fila-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.fila-comercio { font-weight: 600; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fila-meta { display: flex; gap: 10px; font-size: 12px; color: var(--text-secondary); }
.fila-vieja { color: var(--accent-amber, var(--text-muted)); }
.fila-precio { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; font-size: 16px; }
.fila--mejor .fila-precio > .precio-mono:not(.fila-tachado) { color: var(--barato); }
.fila-oferta { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--oferta); }
.fila-tachado { font-size: 11px; color: var(--text-muted); text-decoration: line-through; }

/* Sin resultados */
.escaneo-vacio {
  display: flex; flex-direction: column; gap: 10px;
  padding: 20px; border-radius: var(--radius-lg);
  background: var(--bg-card); border: 1px solid var(--border-subtle);
}
.escaneo-vacio h2 { margin: 0; font-size: 21px; }
.escaneo-vacio p { margin: 0; font-size: 14px; color: var(--text-secondary); }
.escaneo-vacio-acciones { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 4px; }
.btn-accion, .btn-secundario {
  display: inline-flex; align-items: center; justify-content: center;
  padding: 10px 16px; border-radius: 999px; font-size: 14px; font-weight: 700;
  cursor: pointer; text-decoration: none; border: 1px solid transparent;
}
.btn-accion { background: var(--accion); color: var(--accion-sobre); }
.btn-secundario { background: transparent; border-color: var(--border-subtle); color: var(--text-primary); }

@media (prefers-reduced-motion: reduce) {
  .escaneo-laser { animation: none; }
}
</style>
