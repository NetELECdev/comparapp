<template>
  <div
    class="product-row"
    :class="{
      'mejor-precio': esMejor,
      'peor-precio': esCaro
    }"
    :style="{ '--cat': colorDe(product.cate_prod) }"
    @click="$emit('click')"
  >
    <div class="row-img">
      <img ref="imgRef" :src="product.imagen_prod || '/images/avatar_default.png'" :alt="product.nombre_prod" @error="onImageError" />
    </div>

    <div class="row-info">
      <span v-if="product.cate_prod" class="row-categoria"><i class="row-cat-punto" aria-hidden="true" />{{ product.cate_prod }}</span>
      <h3 class="row-nombre">{{ product.nombre_prod }}</h3>
      <p class="row-marca">{{ product.marca_prod }} · {{ product.comercio_prod }}</p>

      <!-- Precio: protagonista, en mono con el $ separado -->
      <div class="row-precio-linea">
        <template v-if="oferta">
          <span class="row-precio row-precio--oferta precio-mono"><span class="signo">$</span>{{ formatPrice(oferta.precio_oferta) }}</span>
          <span class="row-precio-tachado precio-mono">${{ formatPrice(product.precio_prod) }}</span>
        </template>
        <span v-else class="row-precio precio-mono"><span class="signo">$</span>{{ formatPrice(product.precio_prod) }}</span>
        <span v-if="product.precio_por_unidad" class="row-precio-unidad precio-mono">
          ${{ formatPrice(product.precio_por_unidad) }}/{{ product.unidad_base_precio }}
        </span>
      </div>

      <!-- Etiquetas: el color dice algo (verde barato, rojo caro, ámbar oferta) -->
      <div class="row-etiquetas">
        <span v-if="esMejor" class="pill pill-barato">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M12 5v14M5 12l7 7 7-7"/></svg>
          Más barato
        </span>
        <span v-else-if="esMasCaroQueMin" class="pill pill-caro">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
          +{{ comparacion!.pctVsMin }}%
        </span>
        <span v-if="oferta" class="pill pill-oferta" :title="oferta.condicion_oferta || ''">
          -{{ pctOferta(product) }}% · hasta {{ finOferta(oferta) }}
        </span>
        <span v-if="product.cantidad_prod" class="row-meta">{{ product.cantidad_prod }} {{ product.unidad_prod }}</span>
        <span v-if="totalComercios > 1" class="row-meta">{{ totalComercios }} comercios</span>
        <span v-else-if="totalComercios === 1" class="row-meta">Único</span>
        <span v-if="distancia !== null && distancia !== undefined" class="row-meta row-distancia">📍 {{ formatoDistancia(distancia) }}</span>
        <span v-if="product.fecha_prod" class="row-meta row-fecha">{{ formatDate(product.fecha_prod) }}</span>
      </div>
    </div>

    <div class="row-actions">
      <button class="compare-btn" @click.stop="agregar" title="Agregar para comparar" aria-label="Agregar para comparar">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
          <path d="M12 5v14"/><path d="M5 12h14"/>
        </svg>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
interface ComparacionData {
  esMasBarato: boolean
  esMasCaro: boolean
  pctVsMin: number
  totalCompetidores: number
}

import { computed, onMounted, ref } from 'vue'

const props = defineProps<{
  product: any
  comparacion?: ComparacionData
  distancia?: number | null
}>()

function formatoDistancia(km: number) {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1).replace('.', ',')} km`
}

// Foto que vuela al boton "Comparar" del menu inferior
const imgRef = ref<HTMLImageElement | null>(null)
const { volar } = useVueloComparar()
function agregar() {
  // El padre guarda en localStorage de forma sincronica al recibir el evento,
  // asi que cuando termina el vuelo el contador ya lee el valor nuevo.
  emit('compare', { ...props.product, cantidad: 1 })
  volar(imgRef.value)
}

// Oferta vigente del producto (se cargan una vez y se comparten)
const { ofertaDe, pctOferta, finOferta, cargarOfertas } = useOfertas()
onMounted(() => { cargarOfertas() })
const oferta = computed(() => ofertaDe(props.product))

// Color de la categoría para el acento de la tarjeta
const { colorDe, cargarCategorias } = useCategorias()
onMounted(() => { cargarCategorias() })

// Estado de comparación (para el color de borde y las etiquetas)
const totalComercios = computed<number>(() =>
  props.comparacion?.totalCompetidores ?? props.product.total_competidores ?? 0
)
const esMejor = computed(() => !!props.comparacion?.esMasBarato && (props.comparacion?.totalCompetidores ?? 0) > 1)
const esMasCaroQueMin = computed(() =>
  !!props.comparacion && !props.comparacion.esMasBarato &&
  props.comparacion.totalCompetidores > 1 && props.comparacion.pctVsMin > 0
)
const esCaro = computed(() => !!props.comparacion?.esMasCaro && !esMejor.value && (props.comparacion?.totalCompetidores ?? 0) > 1)

const emit = defineEmits(['compare', 'click'])

function formatPrice(price: string | number): string {
  if (price === null || price === undefined) return '0'
  return Number(price)?.toLocaleString('es-AR') || '0'
}

function formatDate(fecha: string | undefined): string {
  if (!fecha) return ''
  const d = new Date(fecha)
  const hoy = new Date()
  const diffMs = hoy.getTime() - d.getTime()
  const diffDias = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  
  if (diffDias === 0) return 'Hoy'
  if (diffDias === 1) return 'Ayer'
  if (diffDias < 7) return `Hace ${diffDias} días`
  if (diffDias < 30) return `Hace ${Math.floor(diffDias / 7)} semanas`
  
  return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
}

function onImageError(e: Event) {
  (e.target as HTMLImageElement).src = '/images/avatar_default.png'
}
</script>

<style scoped>
/* Opción A "Góndola de noche": una sola superficie neutra; el color tiene significado */
.product-row {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: 0.875rem;
  padding: 0.75rem 0.75rem 0.75rem 0.75rem;
  background: var(--bg-card);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  transition:
    background-color 0.25s ease,
    border-color 0.25s ease,
    transform var(--dur-media) var(--ease-rebote);
  cursor: pointer;
}

.product-row:hover {
  background: var(--bg-card-hover);
  transform: translateY(-1px);
}

.product-row:active {
  transform: scale(0.985);
  transition-duration: 0.25s, 0.25s, 0.08s;
}

/* Acento de la categoría: franja a la izquierda y un brillo suave */
.product-row::before {
  content: '';
  position: absolute;
  left: 0; top: 10px; bottom: 10px;
  width: 4px;
  border-radius: 0 4px 4px 0;
  background: var(--cat);
}
.product-row::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(120% 90% at 0% 50%, color-mix(in srgb, var(--cat) 12%, transparent), transparent 55%);
}
.product-row > * { position: relative; z-index: 1; }

.row-cat-punto {
  display: inline-block;
  width: 7px; height: 7px;
  border-radius: 50%;
  background: var(--cat);
  margin-right: 5px;
  vertical-align: 1px;
}

/* Borde de color solo cuando significa algo */
.product-row.mejor-precio { border-color: color-mix(in srgb, var(--barato) 40%, transparent); }
.product-row.peor-precio  { border-color: color-mix(in srgb, var(--caro) 30%, transparent); }

.row-img {
  width: 60px;
  height: 60px;
  border-radius: 14px;
  overflow: hidden;
  background: #fff;
  flex-shrink: 0;
}

.row-img img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.row-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.row-categoria {
  font-size: 0.65rem;
  color: color-mix(in srgb, var(--cat) 70%, var(--text-secondary));
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.row-nombre {
  font-size: 1.02rem;
  font-weight: 650;
  color: var(--text-primary);
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.row-marca {
  font-size: 0.76rem;
  color: var(--text-secondary);
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.row-precio-linea {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  margin-top: 0.3rem;
  flex-wrap: wrap;
}

.row-precio {
  font-size: 1.2rem;
  font-weight: 500;
  color: var(--text-primary);
  line-height: 1.1;
}

.row-precio--oferta { color: var(--oferta); }
.row-precio--oferta .signo { color: var(--oferta); opacity: 0.8; }

.row-precio-tachado {
  font-size: 0.78rem;
  color: var(--text-muted);
  text-decoration: line-through;
}

.row-precio-unidad {
  font-size: 0.72rem;
  color: var(--text-secondary);
}

.row-etiquetas {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin-top: 0.35rem;
  flex-wrap: wrap;
}

.pill {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.12rem 0.5rem;
  border-radius: 999px;
  font-size: 0.66rem;
  font-weight: 700;
}
.pill-barato { color: var(--barato); background: var(--barato-dim); }
/* "Más caro" con borde (los botones van rellenos), así no se confunde con la acción */
.pill-caro   { color: var(--caro);   background: var(--caro-dim); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--caro) 45%, transparent); }
.pill-oferta { color: var(--oferta); background: var(--oferta-dim); }

.row-meta {
  font-size: 0.7rem;
  color: var(--text-muted);
}

.row-fecha { margin-left: auto; }

.row-actions {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

/* Botón de acción: el único lugar con lima */
.compare-btn {
  width: 38px;
  height: 38px;
  border-radius: 12px;
  background: var(--surface-2);
  border: 1px solid var(--border-subtle);
  color: var(--accion-texto);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform var(--dur-rapida) var(--ease-rebote), background-color 0.2s ease;
}

.compare-btn:hover {
  background: var(--accion);
  color: var(--accion-sobre);
}

.compare-btn:active {
  transform: scale(0.88);
  transition-duration: 0.08s;
}
</style>
