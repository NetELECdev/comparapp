<template>
  <section id="fotos-pendientes" class="img-pend">
    <header class="ip-header">
      <div class="ip-title">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>
        </svg>
        <span>Fotos pendientes</span>
        <span v-if="pendientes.length" class="ip-count">{{ pendientes.length }}</span>
      </div>
      <p class="ip-sub">
        Estos productos todavía no tienen foto propia (no tienen imagen o usan la genérica de su categoría).
        Subí la foto real de cada uno; se aplica también al mismo producto en otros comercios.
      </p>
    </header>

      <div class="ip-progreso">
        <div class="ip-progreso-texto">
          <span><strong>{{ totalConImagen }}</strong> de <strong>{{ totalProductos }}</strong> con foto</span>
          <span>faltan <strong>{{ pendientes.length }}</strong></span>
        </div>
        <div class="ip-progreso-barra">
          <div class="ip-progreso-relleno" :style="{ width: porcentaje + '%' }"></div>
        </div>
      </div>


    <!-- Nada pendiente -->
    <div v-if="!pendientes.length" class="ip-empty">
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
      </svg>
      <p>¡Todos tus productos tienen foto! No queda nada pendiente.</p>
    </div>

    <!-- Grilla de pendientes -->
    <div v-else class="ip-grid">
      <article v-for="p in pendientesVisibles" :key="p.id_prod" class="ip-card">
        <div class="ip-thumb">
          <img :src="thumb(p)" :alt="p.nombre_prod" />
          <div v-if="subiendoId === p.id_prod" class="ip-thumb-overlay">
            <span class="ip-spinner" />
          </div>
        </div>
        <div class="ip-info">
          <span class="ip-name">{{ p.nombre_prod }}</span>
          <span v-if="detalle(p)" class="ip-detalle">{{ detalle(p) }}</span>
          <span v-if="p.precio_prod" class="ip-precio">${{ formatoPrecio(p.precio_prod) }}</span>
          <span v-if="p.comercio_prod" class="ip-cat">{{ p.comercio_prod }}</span>
          <span v-if="origen(p)" class="ip-cat">{{ origen(p) }}</span>
          <span v-if="descripcion(p)" class="ip-desc">{{ descripcion(p) }}</span>
          <span v-if="flyers[p.id_prod]?.[0]?.texto" class="ip-leido">Se leyó: “{{ flyers[p.id_prod][0].texto }}”</span>
          <span v-if="p.ean_prod" class="ip-cat ip-ean">Código {{ p.ean_prod }}</span>
          <span v-if="p.cate_prod" class="ip-cat">{{ p.cate_prod }}</span>
          <button
            v-if="flyers[p.id_prod]?.length"
            type="button"
            class="ip-flyer-btn"
            @click="flyerProducto = p"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
            Ver flyer
          </button>
        </div>
        <label class="ip-upload" :class="{ disabled: subiendoId === p.id_prod }">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            :disabled="subiendoId !== null"
            @change="(e) => onArchivo(e, p)"
          />
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
          </svg>
          {{ subiendoId === p.id_prod ? 'Guardando...' : 'Subir foto' }}
        </label>
        <button
          type="button"
          class="ip-banco-btn"
          :disabled="subiendoId !== null"
          @click="abrirBanco(p)"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
          </svg>
          Elegir del banco
        </button>
        <button
          type="button"
          class="ip-banco-btn"
          :disabled="subiendoId !== null"
          @click="abrirLink(p)"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
          </svg>
          Pegar link
        </button>
      </article>
    </div>

    <button
      v-if="pendientes.length > visibles"
      class="ip-mostrar-mas"
      @click="mostrarMas"
    >
      Mostrar más ({{ pendientes.length - visibles }} restantes)
    </button>

    <!-- Banco de imágenes: elegir una foto que ya está en el bucket -->
    <Teleport to="body">
      <div v-if="bancoProducto" class="ip-banco-overlay" @click.self="cerrarBanco">
        <div class="ip-banco" role="dialog" aria-modal="true" aria-labelledby="ip-banco-titulo">
          <header class="ip-banco-head">
            <div class="ip-banco-actual">
              <img :src="thumb(bancoProducto)" alt="" />
              <div>
                <h3 id="ip-banco-titulo">Elegir del banco</h3>
                <p><strong>{{ bancoProducto.nombre_prod }}</strong></p>
                <p>{{ bancoProducto.imagen_prod ? 'Foto actual: la genérica de su categoría' : 'Todavía no tiene foto' }}</p>
              </div>
            </div>
            <button type="button" class="ip-banco-cerrar" aria-label="Cerrar" @click="cerrarBanco">✕</button>
          </header>

          <div class="ip-banco-buscar">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/></svg>
            <input
              ref="bancoInput"
              v-model="bancoQuery"
              type="text"
              placeholder="Buscá por nombre, marca o tipo..."
              @input="buscarBancoDiferido"
            />
          </div>

          <p class="ip-banco-ayuda">
            1. Buscá y tocá la foto que querés. 2. Apretá <strong>Usar esta foto</strong>.
            Reemplaza la foto de este producto (y del mismo producto en otros comercios). No se sube nada nuevo.
          </p>

          <div class="ip-banco-cuerpo">
            <div v-if="bancoCargando" class="ip-banco-estado"><span class="ip-spinner" /></div>
            <p v-else-if="bancoError" class="ip-error">{{ bancoError }}</p>
            <p v-else-if="bancoQuery.trim().length < 2" class="ip-banco-estado">Escribí al menos 2 letras.</p>
            <p v-else-if="!bancoResultados.length" class="ip-banco-estado">
              No encontramos fotos para "{{ bancoQuery }}". Probá con otra palabra (por ejemplo, solo la marca o el tipo de producto).
            </p>
            <div v-else class="ip-banco-grid">
              <button
                v-for="r in bancoResultados"
                :key="r.url"
                type="button"
                class="ip-banco-item"
                :class="{ elegida: bancoElegida === r.url }"
                :aria-pressed="bancoElegida === r.url"
                :title="r.nombre"
                @click="bancoElegida = r.url"
              >
                <img :src="r.url" :alt="r.nombre" loading="lazy" />
                <span class="ip-banco-nombre">{{ r.nombre }}</span>
                <span class="ip-banco-origen">{{ r.origen === 'bucket' ? 'Archivo del banco' : 'Foto de otro producto' }}</span>
              </button>
            </div>
          </div>

          <footer class="ip-banco-pie">
            <button type="button" class="ip-banco-cancelar" @click="cerrarBanco">Cancelar</button>
            <button
              type="button"
              class="ip-banco-usar"
              :disabled="!bancoElegida || subiendoId !== null"
              @click="elegirDelBanco(bancoElegida!)"
            >
              Usar esta foto
            </button>
          </footer>
        </div>
      </div>
    </Teleport>

    <!-- Pegar link de Supabase Storage -->
    <Teleport to="body">
      <div v-if="linkProducto" class="ip-banco-overlay" @click.self="cerrarLink">
        <div class="ip-banco ip-link" role="dialog" aria-modal="true" aria-labelledby="ip-link-titulo">
          <header class="ip-banco-head">
            <div class="ip-banco-actual">
              <img :src="thumb(linkProducto)" alt="" />
              <div>
                <h3 id="ip-link-titulo">Pegar link de la foto</h3>
                <p><strong>{{ linkProducto.nombre_prod }}</strong></p>
                <p>{{ linkProducto.imagen_prod ? 'Foto actual: la genérica de su categoría' : 'Todavía no tiene foto' }}</p>
              </div>
            </div>
            <button type="button" class="ip-banco-cerrar" aria-label="Cerrar" @click="cerrarLink">✕</button>
          </header>

          <div class="ip-banco-buscar">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
            <input
              ref="linkInput"
              v-model="linkTexto"
              type="text"
              inputmode="url"
              placeholder="Pegá el link de Supabase o el nombre (ej. Pollo.jpg)"
            />
          </div>
          <p class="ip-banco-ayuda">
            Sirve el link de la foto en el panel de Supabase (Storage → product-images → abrir la foto), su link público, o solo el nombre del archivo.
          </p>

          <div class="ip-banco-cuerpo">
            <p v-if="!linkTexto.trim()" class="ip-banco-estado">La vista previa aparece acá.</p>
            <p v-else-if="linkResultado.error" class="ip-error">{{ linkResultado.error }}</p>
            <div v-else class="ip-link-preview">
              <img
                v-show="linkEstado !== 'error'"
                :key="linkResultado.url"
                :src="linkResultado.url"
                alt="Vista previa"
                @load="linkEstado = 'ok'"
                @error="linkEstado = 'error'"
              />
              <p v-if="linkEstado === 'error'" class="ip-error">
                No se encontró una foto con ese link. Revisá el nombre (mayúsculas y extensión, ej. .jpg o .png).
              </p>
              <p v-else-if="linkEstado === 'cargando'" class="ip-banco-estado">Cargando vista previa...</p>
            </div>
          </div>

          <footer class="ip-banco-pie">
            <button type="button" class="ip-banco-cancelar" @click="cerrarLink">Cancelar</button>
            <button
              type="button"
              class="ip-banco-usar"
              :disabled="!linkResultado.url || linkEstado !== 'ok' || subiendoId !== null"
              @click="usarLink"
            >
              Usar esta foto
            </button>
          </footer>
        </div>
      </div>
    </Teleport>

    <!-- Flyer del que se cargó el producto -->
    <Teleport to="body">
      <div v-if="flyerProducto" class="ip-banco-overlay" @click.self="flyerProducto = null">
        <div class="ip-banco" role="dialog" aria-modal="true" aria-labelledby="ip-flyer-titulo">
          <header class="ip-banco-head">
            <div>
              <h3 id="ip-flyer-titulo">Flyer de {{ flyerProducto.nombre_prod }}</h3>
              <p>{{ [detalle(flyerProducto), flyerProducto.comercio_prod].filter(Boolean).join(' · ') }}</p>
            </div>
            <button type="button" class="ip-banco-cerrar" aria-label="Cerrar" @click="flyerProducto = null">✕</button>
          </header>
          <div class="ip-banco-cuerpo">
            <figure v-for="f in flyers[flyerProducto.id_prod] || []" :key="f.imagen_url" class="ip-flyer">
              <p class="ip-flyer-texto">Se leyó: <strong>{{ f.texto || 'sin texto' }}</strong></p>
              <a :href="f.imagen_url" target="_blank" rel="noopener">
                <img :src="f.imagen_url" alt="Flyer" loading="lazy" />
              </a>
              <figcaption>Tocá la imagen para verla en grande.</figcaption>
            </figure>
          </div>
          <footer class="ip-banco-pie">
            <button type="button" class="ip-banco-cancelar" @click="flyerProducto = null">Cerrar</button>
            <button type="button" class="ip-banco-usar" @click="abrirBancoDesdeFlyer">Buscar foto en el banco</button>
          </footer>
        </div>
      </div>
    </Teleport>

    <p v-if="errorMsg" class="ip-error">{{ errorMsg }}</p>
    <p v-if="okMsg" class="ip-ok">{{ okMsg }}</p>
  </section>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, watch } from 'vue'
import { useRuntimeConfig } from '#app'
import { necesitaFoto, linkAUrlPublica } from '~/utils/imagenProducto'
import { SUPABASE_URL } from '~/composables/useSupabaseAuth'

interface Producto {
  id_prod: string
  nombre_prod: string
  cate_prod: string
  imagen_prod: string | null
  [key: string]: any
}

const props = defineProps<{
  productos: Producto[]
  imagenPorCategoria?: Record<string, string>
}>()

const emit = defineEmits<{
  (e: 'actualizado'): void
}>()

const config = useRuntimeConfig()
const API = config.public.apiBase

const subiendoId = ref<string | null>(null)
const errorMsg = ref('')
const okMsg = ref('')

const totalConImagen = computed(() =>
  (props.productos || []).filter(p => !necesitaFoto(p)).length
)
const totalProductos = computed(() => (props.productos || []).length)
const porcentaje = computed(() =>
  totalProductos.value ? Math.round(totalConImagen.value * 100 / totalProductos.value) : 0
)

// Solo los productos SIN foto propia
const pendientes = computed(() =>
  (props.productos || []).filter(p => necesitaFoto(p))
)

// Paginación: mostrar de a 24
const visibles = ref(24)
const pendientesVisibles = computed(() => pendientes.value.slice(0, visibles.value))
function mostrarMas() { visibles.value += 24 }

function getToken(): string {
  try {
    const stored = localStorage.getItem('comparapp_user')
    return stored ? (JSON.parse(stored).access_token || '') : ''
  } catch {
    return ''
  }
}

// Placeholder de categoría mientras no tiene foto (mismo criterio que la grilla)
function thumb(p: Producto): string {
  if (p.imagen_prod) return p.imagen_prod
  const map = props.imagenPorCategoria || {}
  return map[(p.cate_prod || '').toLowerCase().trim()] || '/images/avatar_default.png'
}

// Guarda la URL en el producto y la propaga al mismo producto en otros comercios
async function asignarUrl(p: Producto, url: string, token: string) {
  await $fetch(`${API}/products/${p.id_prod}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}` },
    body: { imagen_prod: url },
  })
  try {
    await $fetch(`${API}/products/${p.id_prod}/imagen`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: { imagen_prod: url },
    })
  } catch (e) {
    // Si la propagación falla, la foto igual quedó guardada en este producto.
    console.error('No se pudo propagar la imagen a otros comercios:', e)
  }
  okMsg.value = `Foto agregada a "${p.nombre_prod}"`
  setTimeout(() => (okMsg.value = ''), 2500)
  emit('actualizado')
}

async function onArchivo(e: Event, p: Producto) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  subiendoId.value = p.id_prod
  errorMsg.value = ''
  okMsg.value = ''
  try {
    const token = getToken()
    // Subir la imagen al bucket (queda en product-images/productos/)
    const fd = new FormData()
    fd.append('file', file)
    const up = await $fetch<{ url: string }>(`${API}/upload-imagen-producto`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    })
    await asignarUrl(p, up.url, token)
  } catch (err: any) {
    errorMsg.value = err?.data?.detail || 'No se pudo subir la imagen. Probá de nuevo.'
  } finally {
    subiendoId.value = null
    input.value = ''
  }
}

// ─── Banco de imágenes (fotos que ya están en el bucket) ───
interface ResultadoBanco { url: string; nombre: string; origen: 'bucket' | 'producto' }

const bancoProducto = ref<Producto | null>(null)
const bancoQuery = ref('')
const bancoResultados = ref<ResultadoBanco[]>([])
const bancoCargando = ref(false)
const bancoElegida = ref<string | null>(null)
const bancoError = ref('')
const bancoInput = ref<HTMLInputElement | null>(null)
let bancoTimer: ReturnType<typeof setTimeout> | null = null
let bancoPedido = 0

function abrirBanco(p: Producto) {
  bancoProducto.value = p
  bancoQuery.value = [p.nombre_prod, p.marca_prod].filter(Boolean).join(' ')
  bancoResultados.value = []
  bancoElegida.value = null
  errorMsg.value = ''
  buscarBanco()
  nextTick(() => bancoInput.value?.focus())
}

function cerrarBanco() {
  bancoProducto.value = null
  if (bancoTimer) clearTimeout(bancoTimer)
}

function buscarBancoDiferido() {
  if (bancoTimer) clearTimeout(bancoTimer)
  bancoTimer = setTimeout(buscarBanco, 300)
}

async function buscarBanco() {
  const q = bancoQuery.value.trim()
  bancoError.value = ''
  if (q.length < 2) { bancoResultados.value = []; return }
  const pedido = ++bancoPedido
  bancoCargando.value = true
  try {
    const res = await $fetch<{ count: number; results: ResultadoBanco[] }>(`${API}/imagenes/banco`, {
      headers: { Authorization: `Bearer ${getToken()}` },
      query: { q, limit: 40 },
    })
    if (pedido === bancoPedido) {
      bancoResultados.value = res.results || []
      bancoElegida.value = null
    }
  } catch (err: any) {
    if (pedido === bancoPedido) {
      bancoResultados.value = []
      bancoError.value = err?.data?.detail || 'No se pudo buscar en el banco de imágenes.'
    }
  } finally {
    if (pedido === bancoPedido) bancoCargando.value = false
  }
}

// ─── Datos para reconocer el producto ───
const UNIDADES: Record<string, string> = {
  mililitro: 'ml', mililitros: 'ml', ml: 'ml', cc: 'cc',
  litro: 'L', litros: 'L', l: 'L',
  gramo: 'g', gramos: 'g', g: 'g', gr: 'g', grs: 'g',
  kilogramo: 'kg', kilogramos: 'kg', kg: 'kg',
  metro: 'm', metros: 'm', m: 'm',
  unidad: 'u', unidades: 'u', u: 'u',
  paquete: 'paquete', paquetes: 'paquete', pack: 'pack', docena: 'docena',
}

// "Kilsen · 473 ml" (marca y presentación; se omite "1 Unidad")
function detalle(p: Producto): string {
  const cant = Number(p.cantidad_prod)
  const uni = UNIDADES[(p.unidad_prod || '').toLowerCase().trim()] ?? (p.unidad_prod || '')
  const presentacion = cant && !(uni === 'u' && cant === 1)
    ? `${Number.isInteger(cant) ? cant : cant.toLocaleString('es-AR')} ${uni}`.trim()
    : ''
  return [p.marca_prod, presentacion].filter(Boolean).join(' · ')
}

// "Cargado el 24/11/2026 · desde flyer"
function origen(p: Producto): string {
  const partes: string[] = []
  if (p.fecha_prod) {
    const f = new Date(p.fecha_prod)
    if (!isNaN(f.getTime())) partes.push(`Cargado el ${f.toLocaleDateString('es-AR')}`)
  }
  if (/flyer/i.test(p.describe_prod || '')) partes.push('desde flyer')
  return partes.join(' · ')
}

// La descripción solo si es propia (no el texto automático "Cargado desde flyer")
function descripcion(p: Producto): string {
  const d = (p.describe_prod || '').trim()
  return d && !/^cargado desde flyer/i.test(d) ? d : ''
}

function formatoPrecio(v: any): string {
  const n = Number(v)
  return Number.isFinite(n) ? n.toLocaleString('es-AR', { maximumFractionDigits: 2 }) : String(v)
}

// ─── Flyer de origen (productos cargados desde un flyer) ───
interface Flyer { imagen_url: string; texto: string; creado_en?: string }
const flyers = ref<Record<string, Flyer[]>>({})
const flyerProducto = ref<Producto | null>(null)

async function cargarFlyers() {
  const ids = pendientes.value.map(p => p.id_prod).filter(id => !(id in flyers.value))
  if (!ids.length) return
  try {
    const res = await $fetch<Record<string, Flyer[]>>(`${API}/imagenes/flyers`, {
      headers: { Authorization: `Bearer ${getToken()}` },
      query: { ids: ids.join(',') },
    })
    const nuevos: Record<string, Flyer[]> = {}
    for (const id of ids) nuevos[id] = res?.[id] || []
    flyers.value = { ...flyers.value, ...nuevos }
  } catch (e) {
    // Sin flyers igual se puede trabajar: solo no aparece el botón "Ver flyer"
    console.error('No se pudieron traer los flyers:', e)
  }
}

watch(() => pendientes.value.map(p => p.id_prod).join(','), () => { if (import.meta.client) cargarFlyers() }, { immediate: true })

function abrirBancoDesdeFlyer() {
  const p = flyerProducto.value
  flyerProducto.value = null
  if (p) abrirBanco(p)
}

// ─── Pegar link de Supabase Storage ───
const linkProducto = ref<Producto | null>(null)
const linkTexto = ref('')
const linkEstado = ref<'cargando' | 'ok' | 'error'>('cargando')
const linkInput = ref<HTMLInputElement | null>(null)
const linkResultado = computed(() => linkAUrlPublica(linkTexto.value, SUPABASE_URL))

// Cada link nuevo vuelve a esperar a que cargue la vista previa
watch(() => linkResultado.value.url, () => { linkEstado.value = 'cargando' })

function abrirLink(p: Producto) {
  linkProducto.value = p
  linkTexto.value = ''
  linkEstado.value = 'cargando'
  errorMsg.value = ''
  nextTick(() => linkInput.value?.focus())
}

function cerrarLink() {
  linkProducto.value = null
}

async function usarLink() {
  const p = linkProducto.value
  const url = linkResultado.value.url
  if (!p || !url || linkEstado.value !== 'ok') return
  cerrarLink()
  subiendoId.value = p.id_prod
  errorMsg.value = ''
  okMsg.value = ''
  try {
    await asignarUrl(p, url, getToken())
  } catch (err: any) {
    errorMsg.value = err?.data?.detail || 'No se pudo asignar la imagen. Probá de nuevo.'
  } finally {
    subiendoId.value = null
  }
}

async function elegirDelBanco(url: string) {
  const p = bancoProducto.value
  if (!p) return
  cerrarBanco()
  subiendoId.value = p.id_prod
  errorMsg.value = ''
  okMsg.value = ''
  try {
    await asignarUrl(p, url, getToken())
  } catch (err: any) {
    errorMsg.value = err?.data?.detail || 'No se pudo asignar la imagen. Probá de nuevo.'
  } finally {
    subiendoId.value = null
  }
}
</script>

<style scoped>
.img-pend {
  background: var(--bg-card, rgba(255, 255, 255, 0.04));
  border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.1));
  border-radius: 16px;
  padding: 1.25rem;
  color: var(--text-primary, #f4f4f5);
}
.ip-progreso { margin: 0 0 1rem; }
.ip-progreso-texto {
  display: flex; justify-content: space-between;
  font-size: 0.82rem; color: var(--text-secondary, #a1a1aa); margin-bottom: 0.4rem;
}
.ip-progreso-texto strong { color: var(--text-primary, #f4f4f5); }
.ip-progreso-barra {
  height: 8px; border-radius: 999px;
  background: var(--bg-input, rgba(255,255,255,0.08)); overflow: hidden;
}
.ip-progreso-relleno {
  height: 100%; border-radius: 999px;
  background: var(--accent-gold, #e8c4a0); transition: width 0.4s ease;
}
.ip-header { margin-bottom: 1rem; }
.ip-title {
  display: flex; align-items: center; gap: 0.5rem;
  font-weight: 700; font-size: 1.05rem;
}
.ip-title svg { color: var(--accent-gold, #e8c4a0); }
.ip-count {
  display: inline-flex; align-items: center; justify-content: center;
  min-width: 22px; height: 22px; padding: 0 7px;
  background: rgba(251, 191, 36, 0.15); border: 1px solid rgba(251, 191, 36, 0.3);
  color: #fbbf24; border-radius: 999px; font-size: 0.78rem; font-weight: 700;
}
.ip-sub {
  margin: 0.35rem 0 0;
  font-size: 0.82rem;
  color: var(--text-secondary, #a1a1aa);
  line-height: 1.45;
}

.ip-empty {
  display: flex; flex-direction: column; align-items: center; gap: 0.6rem;
  padding: 2rem 1rem; text-align: center;
  color: var(--text-secondary, #a1a1aa);
}
.ip-empty svg { color: #4ade80; }

.ip-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 0.75rem;
}
.ip-card {
  display: flex; flex-direction: column;
  background: var(--bg-input, rgba(255, 255, 255, 0.03));
  border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.08));
  border-radius: 12px;
  overflow: hidden;
}
.ip-thumb {
  position: relative;
  aspect-ratio: 1 / 1;
  background: rgba(255, 255, 255, 0.03);
}
.ip-thumb img { width: 100%; height: 100%; object-fit: cover; opacity: 0.85; }
.ip-thumb-overlay {
  position: absolute; inset: 0;
  display: flex; align-items: center; justify-content: center;
  background: rgba(0, 0, 0, 0.5);
}
.ip-spinner {
  width: 24px; height: 24px; border-radius: 50%;
  border: 3px solid rgba(255, 255, 255, 0.25);
  border-top-color: var(--accent-gold, #e8c4a0);
  animation: ip-spin 0.8s linear infinite;
}
@keyframes ip-spin { to { transform: rotate(360deg); } }

.ip-info { padding: 0.6rem 0.7rem 0.4rem; display: flex; flex-direction: column; gap: 0.15rem; min-width: 0; }
.ip-name {
  font-size: 0.85rem; font-weight: 600; line-height: 1.25;
  color: var(--text-primary, #f4f4f5);
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.ip-cat { font-size: 0.72rem; color: var(--text-muted, #71717a); }
.ip-detalle { font-size: 0.76rem; font-weight: 600; color: var(--text-secondary, #a1a1aa); }
.ip-precio {
  font-family: var(--font-precio, inherit); font-variant-numeric: tabular-nums;
  font-size: 0.8rem; font-weight: 700; color: var(--text-primary, #f4f4f5);
}
.ip-ean { font-variant-numeric: tabular-nums; }
.ip-desc {
  font-size: 0.72rem; color: var(--text-secondary, #a1a1aa); line-height: 1.3;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.ip-leido {
  margin-top: 0.15rem; font-size: 0.72rem; line-height: 1.3; font-style: italic;
  color: var(--text-secondary, #a1a1aa);
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
}
.ip-flyer-btn {
  display: inline-flex; align-items: center; gap: 0.3rem; align-self: flex-start;
  margin-top: 0.3rem; padding: 0.2rem 0.5rem; border-radius: 999px; cursor: pointer;
  background: transparent; border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.15));
  color: var(--text-secondary, #a1a1aa); font-size: 0.72rem; font-weight: 600;
}
.ip-flyer-btn:hover { border-color: var(--accent-gold, #e8c4a0); color: var(--text-primary, #f4f4f5); }
.ip-flyer { margin: 0 0 1rem; }
.ip-flyer-texto { margin: 0 0 0.5rem; font-size: 0.85rem; color: var(--text-secondary, #a1a1aa); }
.ip-flyer-texto strong { color: var(--text-primary, #f4f4f5); }
.ip-flyer img { width: 100%; border-radius: 10px; background: #fff; display: block; }
.ip-flyer figcaption { margin-top: 0.35rem; font-size: 0.72rem; color: var(--text-muted, #71717a); text-align: center; }

.ip-upload {
  display: flex; align-items: center; justify-content: center; gap: 0.4rem;
  margin: 0.5rem 0.7rem 0.7rem;
  padding: 0.5rem; border-radius: 8px;
  background: rgba(232, 196, 160, 0.1);
  border: 1px solid rgba(232, 196, 160, 0.3);
  color: var(--accent-gold, #e8c4a0);
  font-size: 0.8rem; font-weight: 600; cursor: pointer;
  transition: background 0.2s, border-color 0.2s;
}
.ip-upload:hover:not(.disabled) { background: rgba(232, 196, 160, 0.18); }
.ip-upload.disabled { opacity: 0.6; cursor: wait; }

.ip-banco-btn {
  display: flex; align-items: center; justify-content: center; gap: 0.4rem;
  margin: -0.3rem 0.7rem 0.7rem;
  padding: 0.5rem; border-radius: 8px;
  background: transparent;
  border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.15));
  color: var(--text-secondary, #a1a1aa);
  font-size: 0.8rem; font-weight: 600; cursor: pointer;
  transition: border-color 0.2s, color 0.2s;
}
.ip-banco-btn:hover:not(:disabled) { border-color: var(--accent-gold, #e8c4a0); color: var(--text-primary, #f4f4f5); }
.ip-banco-btn:disabled { opacity: 0.6; cursor: wait; }

.ip-banco-overlay {
  position: fixed; inset: 0; z-index: 1000;
  display: flex; align-items: center; justify-content: center;
  padding: 1rem; background: rgba(0, 0, 0, 0.6);
}
.ip-banco {
  width: 100%; max-width: 640px; max-height: 85vh;
  display: flex; flex-direction: column;
  background: var(--bg-deep, #18181b); color: var(--text-primary, #f4f4f5);
  border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.1));
  border-radius: 16px; overflow: hidden;
}
.ip-banco-head {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem;
  padding: 1rem 1.1rem 0.6rem;
}
.ip-banco-actual { display: flex; align-items: center; gap: 0.75rem; min-width: 0; }
.ip-banco-actual img {
  width: 52px; height: 52px; border-radius: 8px; object-fit: cover; flex-shrink: 0;
  border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.12));
}
.ip-banco-ayuda {
  margin: 0 1.1rem 0.75rem; font-size: 0.78rem; line-height: 1.45;
  color: var(--text-secondary, #a1a1aa);
}
.ip-banco-item.elegida {
  border-color: var(--accion, #e8c4a0);
  box-shadow: 0 0 0 2px var(--accion, #e8c4a0);
}
.ip-link { max-width: 480px; }
.ip-link-preview { display: flex; flex-direction: column; align-items: center; gap: 0.5rem; }
.ip-link-preview img {
  width: 100%; max-width: 260px; aspect-ratio: 1 / 1; object-fit: contain;
  background: #fff; border-radius: 10px;
  border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.12));
}
.ip-banco-pie {
  display: flex; justify-content: flex-end; gap: 0.6rem;
  padding: 0.75rem 1.1rem;
  border-top: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.1));
}
.ip-banco-cancelar {
  padding: 0.6rem 1rem; border-radius: 10px; cursor: pointer;
  background: transparent; color: var(--text-secondary, #a1a1aa);
  border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.15));
  font-size: 0.85rem; font-weight: 600;
}
.ip-banco-usar {
  padding: 0.6rem 1.1rem; border-radius: 10px; cursor: pointer; border: none;
  background: var(--accion, #e8c4a0); color: var(--accion-sobre, #18181b);
  font-size: 0.85rem; font-weight: 700;
}
.ip-banco-usar:disabled { opacity: 0.45; cursor: not-allowed; }
.ip-banco-head h3 { margin: 0; font-size: 1.05rem; font-weight: 700; }
.ip-banco-head p { margin: 0.15rem 0 0; font-size: 0.8rem; color: var(--text-secondary, #a1a1aa); }
.ip-banco-cerrar {
  background: none; border: none; cursor: pointer; font-size: 1rem;
  color: var(--text-secondary, #a1a1aa); padding: 0.25rem;
}
.ip-banco-buscar {
  display: flex; align-items: center; gap: 0.5rem;
  margin: 0 1.1rem 0.75rem; padding: 0.6rem 0.8rem; border-radius: 10px;
  background: var(--bg-input, rgba(255, 255, 255, 0.06));
  border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.12));
}
.ip-banco-buscar svg { color: var(--text-muted, #71717a); flex-shrink: 0; }
.ip-banco-buscar input {
  flex: 1; min-width: 0; background: none; border: none; outline: none;
  color: var(--text-primary, #f4f4f5); font-size: 0.9rem;
}
.ip-banco-cuerpo { overflow-y: auto; padding: 0 1.1rem 1.1rem; }
.ip-banco-estado {
  display: flex; justify-content: center; padding: 2rem 0.5rem; margin: 0;
  text-align: center; font-size: 0.85rem; color: var(--text-secondary, #a1a1aa);
}
.ip-banco-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 0.6rem;
}
.ip-banco-item {
  display: flex; flex-direction: column; text-align: left; padding: 0; cursor: pointer;
  background: var(--bg-card, rgba(255, 255, 255, 0.04));
  border: 1px solid var(--border-subtle, rgba(255, 255, 255, 0.1));
  border-radius: 10px; overflow: hidden; color: inherit;
  transition: border-color 0.2s, transform 0.15s;
}
.ip-banco-item:hover:not(:disabled) { border-color: var(--accent-gold, #e8c4a0); transform: translateY(-1px); }
.ip-banco-item img { width: 100%; aspect-ratio: 1 / 1; object-fit: contain; background: #fff; }
.ip-banco-nombre {
  padding: 0.4rem 0.5rem 0; font-size: 0.75rem; font-weight: 600; line-height: 1.25;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.ip-banco-origen { padding: 0.15rem 0.5rem 0.45rem; font-size: 0.68rem; color: var(--text-muted, #71717a); }

.ip-error { color: #fb7185; font-size: 0.85rem; margin: 0.75rem 0 0; }
.ip-ok { color: #4ade80; font-size: 0.85rem; margin: 0.75rem 0 0; }

.ip-mostrar-mas {
  display: block; width: 100%; margin-top: 1rem; padding: 0.7rem;
  border-radius: 10px; cursor: pointer;
  background: var(--bg-input, rgba(255,255,255,0.05));
  border: 1px solid var(--border-subtle, rgba(255,255,255,0.15));
  color: var(--text-primary, #f4f4f5); font-size: 0.88rem; font-weight: 600;
}
.ip-mostrar-mas:hover { background: rgba(255,255,255,0.1); }
</style>