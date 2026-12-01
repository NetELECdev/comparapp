<template>
  <div class="ofertas-page">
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
            <h1 class="page-title">🔥 <em>Ofertas</em></h1>
            <p class="page-subtitle">{{ ofertas.length }} ofertas vigentes</p>
          </div>
        </div>
      </header>

      <!-- FILTROS -->
      <div class="filters animate-fade-in-up stagger-1">
        <button 
          v-for="cat in categorias" 
          :key="cat"
          class="filter-chip"
          :class="{ active: categoriaActiva === cat }"
          @click="categoriaActiva = cat === 'Todas' ? null : cat"
        >
          {{ cat }}
        </button>
      </div>

      <!-- LISTA DE OFERTAS -->
      <div v-if="loading" class="loading-state animate-fade-in-up">
        <div class="loading-spinner" />
        <p>Cargando ofertas...</p>
      </div>

      <div v-else-if="ofertasFiltradas.length > 0" class="ofertas-grid animate-fade-in-up stagger-2">
        <div 
          v-for="(oferta, index) in ofertasFiltradas" 
          :key="oferta.id_prod"
          v-revelar="index"
          v-tilt="5"
          class="oferta-card"
          :class="'stagger-' + Math.min(index + 3, 8)"
        >
          <!-- Badge de descuento -->
          <div class="descuento-badge" v-if="oferta.descuento_pct > 0">
            -{{ oferta.descuento_pct }}%
          </div>

          <!-- Imagen -->
          <div class="oferta-img" @click="navigateTo(`/productos?q=${encodeURIComponent(oferta.producto?.nombre_prod || '')}`)">
            <img :src="oferta.producto?.imagen_prod || '/images/avatar_default.png'" :alt="oferta.producto?.nombre_prod || ''" />
          </div>

          <!-- Info -->
          <div class="oferta-info">
            <span class="oferta-categoria">{{ oferta.producto?.cate_prod }}</span>
            <h3 class="oferta-nombre">{{ oferta.producto?.nombre_prod }}</h3>
            <p class="oferta-comercio" v-if="oferta.producto?.comercio_prod">
              🏪 {{ oferta.producto.comercio_prod }}
            </p>

            <!-- Precios -->
            <div class="oferta-precios">
              <span class="precio-normal">${{ formatPrice(oferta.precio_normal) }}</span>
              <span class="precio-oferta">${{ formatPrice(oferta.precio_oferta) }}</span>
            </div>

            <!-- Fecha fin -->
            <p class="oferta-vence" v-if="oferta.fecha_fin">
              Válido hasta {{ new Date(oferta.fecha_fin).toLocaleDateString('es-AR') }}
            </p>
          </div>

          <!-- Acciones -->
          <div class="oferta-actions">
            <button class="ver-btn" @click="navigateTo(`/productos?q=${encodeURIComponent(oferta.producto?.nombre_prod || '')}`)">
              Ver producto
            </button>
          </div>
        </div>
      </div>

      <!-- EMPTY STATE -->
      <div v-else class="empty-state animate-fade-in-up">
        <div class="empty-icon-wrap">🔥</div>
        <h3>No hay ofertas vigentes</h3>
        <p>Volvé más tarde para ver nuevas promociones</p>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { navigateTo, useRuntimeConfig } from '#app'

const config = useRuntimeConfig()
const loading = ref(true)
const ofertas = ref([])
const categoriaActiva = ref(null)

const categorias = computed(() => {
  const cats = ['Todas', ...new Set(ofertas.value.map(o => o.cate_prod || o.producto?.cate_prod).filter(Boolean))]
  return cats
})

const ofertasFiltradas = computed(() => {
  if (!categoriaActiva.value) return ofertas.value
  return ofertas.value.filter(o => (o.cate_prod || o.producto?.cate_prod) === categoriaActiva.value)
})

onMounted(async () => {
  try {
    const res = await $fetch(`${config.public.apiBase}/ofertas`)
    ofertas.value = res.results || []
  } catch (err) {
    console.error('Error cargando ofertas:', err)
  } finally {
    loading.value = false
  }
})

function formatPrice(price) {
  return Number(price)?.toLocaleString('es-AR') || '0'
}

function calcularDescuento(normal, oferta) {
  const n = Number(normal) || 0
  const o = Number(oferta) || 0
  if (n > 0 && o > 0 && o < n) {
    return Math.round((n - o) / n * 100)
  }
  return 0
}
</script>

<style scoped>
/* Sin tokens locales — usa las variables globales del tema (--bg-card, --text-primary, etc.) */
.ofertas-page {
  --accent-fire: var(--oferta);
  position: relative;
  min-height: 100vh;
  color: var(--text-primary);
  font-family: 'Inter', sans-serif;
}

.page-content {
  position: relative; z-index: 2;
  padding: 1.5rem; max-width: 600px; margin: 0 auto;
  display: flex; flex-direction: column; gap: 1.25rem;
  padding-bottom: 2.5rem;
}

/* Header */
.page-header {
  display: flex; align-items: center; gap: 0.875rem;
  padding: 0.5rem 0;
}

.back-btn {
  width: 40px; height: 40px; border-radius: 50%;
  background: var(--surface-2); border: 1px solid var(--border-subtle);
  color: var(--text-secondary); display: flex; align-items: center; justify-content: center;
  cursor: pointer; transition: all 0.25s;
}

.back-btn:hover {
  background: var(--surface-2); border-color: color-mix(in srgb, var(--accion-texto) 25%, transparent);
  color: var(--text-primary); transform: scale(1.05);
}

.page-title { font-size: 1.5rem; font-weight: 700; margin: 0; }
.page-subtitle { color: var(--text-secondary); font-size: 0.85rem; margin: 0.15rem 0 0; }

/* Filtros */
.filters {
  display: flex; gap: 0.5rem; flex-wrap: wrap;
}

.filter-chip {
  padding: 0.4rem 0.875rem; border-radius: 999px;
  border: 1px solid var(--border-subtle);
  background: var(--surface-2);
  color: var(--text-secondary); font-size: 0.8rem;
  cursor: pointer; transition: all 0.25s;
}

.filter-chip:hover, .filter-chip.active {
  background: color-mix(in srgb, var(--oferta) 15%, transparent);
  border-color: color-mix(in srgb, var(--oferta) 30%, transparent);
  color: var(--accent-fire);
}

/* Grid */
.ofertas-grid {
  display: flex; flex-direction: column; gap: 0.875rem;
}

.oferta-card {
  position: relative;
  display: flex; gap: 1rem;
  padding: 1rem;
  background: var(--bg-card);
  backdrop-filter: blur(20px);
  border: 1px solid var(--border-subtle);
  border-radius: 16px;
  transition: all 0.3s;
  overflow: hidden;
}

.oferta-card:hover {
  background: var(--surface-2);
  border-color: color-mix(in srgb, var(--oferta) 20%, transparent);
  transform: translateY(-2px);
}

/* Badge descuento */
.descuento-badge {
  position: absolute; top: 0.75rem; right: 0.75rem;
  padding: 0.25rem 0.625rem;
  background: linear-gradient(135deg, var(--caro), #dc2626);
  color: white; font-size: 0.8rem; font-weight: 700;
  border-radius: 8px;
  box-shadow: 0 4px 12px color-mix(in srgb, var(--caro) 30%, transparent);
}

/* Imagen */
.oferta-img {
  width: 80px; height: 80px;
  border-radius: 12px; overflow: hidden;
  background: var(--surface-2);
  flex-shrink: 0; cursor: pointer;
}

.oferta-img img {
  width: 100%; height: 100%; object-fit: cover;
}

/* Info */
.oferta-info {
  flex: 1; min-width: 0;
  display: flex; flex-direction: column; gap: 0.2rem;
}

.oferta-categoria {
  display: inline-flex; align-self: flex-start;
  padding: 0.15rem 0.5rem;
  background: color-mix(in srgb, var(--oferta) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--oferta) 20%, transparent);
  border-radius: 999px;
  color: var(--accent-fire); font-size: 0.7rem; font-weight: 600;
}

.oferta-nombre {
  font-size: 0.95rem; font-weight: 600; margin: 0;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}

.oferta-marca { color: var(--text-secondary); font-size: 0.8rem; margin: 0; }
.oferta-comercio { color: var(--text-muted); font-size: 0.75rem; margin: 0; }

/* Precios */
.oferta-precios {
  display: flex; align-items: baseline; gap: 0.75rem; margin-top: 0.25rem;
}

.precio-normal {
  color: var(--text-muted); font-size: 0.85rem;
  text-decoration: line-through;
}

.precio-oferta {
  color: var(--oferta); font-size: 1.25rem; font-weight: 500;
}

/* Acciones */
.oferta-actions {
  display: flex; flex-direction: column; gap: 0.5rem;
  align-items: flex-end; justify-content: center;
}

.ver-btn {
  padding: 0.5rem 1rem;
  background: linear-gradient(135deg, color-mix(in srgb, var(--oferta) 20%, transparent), color-mix(in srgb, var(--oferta) 10%, transparent));
  border: 1px solid color-mix(in srgb, var(--oferta) 30%, transparent);
  border-radius: 10px;
  color: var(--accent-fire); font-size: 0.8rem; font-weight: 600;
  cursor: pointer; transition: all 0.25s;
}

.ver-btn:hover {
  background: linear-gradient(135deg, color-mix(in srgb, var(--oferta) 30%, transparent), color-mix(in srgb, var(--oferta) 20%, transparent));
  transform: translateY(-1px);
}

/* Loading & Empty */
.loading-state, .empty-state {
  display: flex; flex-direction: column; align-items: center;
  gap: 0.75rem; padding: 4rem 1rem; text-align: center;
}

.loading-spinner {
  width: 32px; height: 32px;
  border: 2px solid var(--border-subtle);
  border-top-color: var(--accent-fire); border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.empty-icon-wrap {
  font-size: 3rem;
}

@keyframes spin { to { transform: rotate(360deg); } }

/* Animaciones */
@keyframes fadeInUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.animate-fade-in-up {
  opacity: 0; animation: fadeInUp 0.5s ease-out forwards;
}

.stagger-1 { animation-delay: 0.05s; }
.stagger-2 { animation-delay: 0.1s; }
.stagger-3 { animation-delay: 0.15s; }
.stagger-4 { animation-delay: 0.2s; }
.stagger-5 { animation-delay: 0.25s; }
.stagger-6 { animation-delay: 0.3s; }
.stagger-7 { animation-delay: 0.35s; }
.stagger-8 { animation-delay: 0.4s; }

/* ══ Opción A "Góndola de noche" ══ */
/* La tarjeta se acomoda en el celular: el botón va abajo a lo ancho */
.oferta-card { flex-wrap: wrap; align-items: flex-start; }
.oferta-info { padding-right: 4.5rem; }
.oferta-actions { width: 100%; flex-direction: row; }
.ver-btn {
  width: 100%;
  background: var(--accion);
  border: none;
  color: var(--accion-sobre);
  font-weight: 700;
}
.ver-btn:hover { background: var(--accion); filter: brightness(1.05); }

/* Descuento = oferta (ámbar), no rojo */
.descuento-badge {
  background: color-mix(in srgb, var(--oferta) 18%, var(--bg-card));
  color: var(--oferta);
  border: 1px solid color-mix(in srgb, var(--oferta) 35%, transparent);
  box-shadow: none;
  font-family: var(--font-precio);
  font-weight: 500;
}

.oferta-comercio { font-size: 0.78rem; color: var(--text-secondary); margin: 0; }
.oferta-vence { font-size: 0.75rem; color: var(--text-muted); margin: 0.25rem 0 0; }
</style>