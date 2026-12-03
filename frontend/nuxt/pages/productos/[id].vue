<template>
  <div class="producto-detalle-page">
    <main class="page-content">
      <!-- HEADER -->
      <header class="page-header animate-fade-in-up">
        <div class="header-left">
          <button class="back-btn" @click="volver" aria-label="Volver">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="m15 18-6-6 6-6"/>
            </svg>
          </button>
          <div>
            <h1 class="page-title">Detalle</h1>
            <p class="page-subtitle">{{ producto?.nombre_prod || 'Producto' }}</p>
          </div>
        </div>
      </header>

      <!-- LOADING -->
      <div v-if="loading" class="loading-state animate-fade-in-up">
        <div class="loading-spinner" />
        <p>Cargando producto...</p>
      </div>

      <!-- DETALLE DEL PRODUCTO -->
      <div v-else-if="producto" class="detalle-card animate-fade-in-up stagger-1">
        <!-- Imagen -->
        <div class="detalle-img">
          <img
            ref="imgDetalleRef"
            :src="producto.imagen_prod || '/images/avatar_default.png'"
            :alt="producto.nombre_prod"
            @error="onImageError"
          />
        </div>

        <!-- Info principal -->
        <div class="detalle-info">
          <span v-if="producto.cate_prod" class="detalle-categoria">{{ producto.cate_prod }}</span>
          <h2 class="detalle-nombre">{{ producto.nombre_prod }}</h2>
          <p class="detalle-marca">{{ producto.marca_prod }}</p>

          <div class="detalle-precio-wrap">
            <template v-if="ofertaDetalle">
              <NumeroOdometro class="detalle-precio detalle-precio--oferta" signo="$" :valor="ofertaDetalle.precio_oferta" />
              <span class="detalle-precio-tachado">${{ formatPrice(producto.precio_prod) }}</span>
            </template>
            <NumeroOdometro v-else class="detalle-precio" signo="$" :valor="producto.precio_prod" />
            <span class="detalle-unidad">x {{ tamanoTexto(producto) || `${producto.cantidad_prod} ${producto.unidad_prod}` }}</span>
            <span v-if="precioUnidadActual" class="detalle-por-unidad">{{ formatoPorUnidad(precioUnidadActual) }}</span>
            <!-- Badge variacion 30d -->
            <span
              v-if="historial?.variacion_30d !== null && historial?.variacion_30d !== undefined"
              class="variacion-badge"
              :class="historial.variacion_30d > 0 ? 'sube' : historial.variacion_30d < 0 ? 'baja' : 'igual'"
            >
              <svg v-if="historial.variacion_30d > 0" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
              <svg v-else-if="historial.variacion_30d < 0" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M12 5v14M5 12l7 7 7-7"/></svg>
              {{ Math.abs(historial.variacion_30d) }}% vs 30d
            </span>
          </div>

          <p v-if="ofertaDetalle" class="detalle-oferta">
            🔥 Oferta {{ producto.comercio_prod }} −{{ pctOferta(producto) }}% · válida hasta el {{ finOferta(ofertaDetalle) }}<span v-if="ofertaDetalle.condicion_oferta"> · {{ ofertaDetalle.condicion_oferta }}</span>
          </p>

          <p class="detalle-comercio">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20 7h-9"/><path d="M14 17H5"/>
              <circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>
            </svg>
            {{ producto.comercio_prod }}
          </p>

          <p v-if="descripcionVisible" class="detalle-descripcion">
            {{ descripcionVisible }}
          </p>
        </div>

        <!-- COMPARACION POR PROVEEDOR (mismo nombre) -->
        <div v-if="mismoNombreLoading" class="same-name-loading">
          <div class="loading-spinner-sm" />
          <span>Buscando comparacion...</span>
        </div>

        <div v-else-if="mismoNombre && mismoNombre.sin_datos_recientes && (mismoNombre.count_total_sin_filtro || 0) > 1" class="same-name-sin-datos">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>
          </svg>
          <p>Sin precios actualizados en los últimos {{ mismoNombre.limite_dias || 7 }} días para comparar.</p>
          <NuxtLink :to="`/productos/${producto.id_prod}/historial`" class="ver-historico-link">
            Ver histórico completo ({{ mismoNombre.count_total_sin_filtro }} registros)
          </NuxtLink>
        </div>

        <div v-else-if="mismoNombre && mismoNombre.results && mismoNombre.results.length > 1" class="same-name-section">
          <div class="same-name-header">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 6h18"/><path d="M7 12h10"/><path d="M10 18h4"/>
            </svg>
            <span>Comparación por comercio</span>
            <span class="same-name-count">{{ mismoNombre.results.length }} opciones</span>
          </div>
          <p class="same-name-vigencia">Precios actualizados en los últimos {{ mismoNombre.limite_dias || 7 }} días</p>

          <div class="same-name-stats" v-if="mismoNombre.stats">
            <span class="sns-item sns-min">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12l7 7 7-7"/></svg>
              Más barato: ${{ formatPrice(mismoNombre.stats.min) }}
            </span>
            <span class="sns-item sns-max">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 19V5M5 12l7-7 7 7"/></svg>
              Más caro: ${{ formatPrice(mismoNombre.stats.max) }}
            </span>
            <span class="sns-item sns-avg" v-if="mismoNombre.stats.avg">
              Prom: ${{ formatPrice(mismoNombre.stats.avg) }}
            </span>
            <span class="sns-item sns-diff" v-if="mismoNombre.stats.diff_pct > 0">
              Dif: {{ mismoNombre.stats.diff_pct }}%
            </span>
          </div>

          <div class="same-name-list">
            <div
              v-for="p in mismoNombre.results"
              :key="p.id_prod"
              class="same-name-item"
              :class="{ 'es-mejor': p.es_mejor_precio, 'es-peor': p.es_peor_precio, 'es-actual': p.id_prod === producto.id_prod }"
              @click="p.id_prod !== producto.id_prod && irADetalle(p.id_prod)"
            >
              <div class="sni-info">
                <span class="sni-comercio">{{ p.comercio_prod }}</span>
                <span v-if="p.es_mejor_precio" class="sni-badge mejor">Más barato</span>
                <span v-if="p.id_prod === producto.id_prod" class="sni-badge actual">Actual</span>
              </div>
              <div class="sni-precio-wrap">
                <span class="sni-precio">${{ formatPrice(precioEfectivo(p)) }}</span>
                <span v-if="ofertaDe(p)" class="sni-oferta">oferta</span>
                <span v-if="p.pct_vs_min > 0" class="sni-pct">+{{ p.pct_vs_min }}%</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Un solo comercio: una línea simple en vez de cajas vacías -->
        <p v-else class="solo-comercio">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 9 4.5 4h15L21 9"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/>
          </svg>
          <span>
            Solo lo encontramos en <strong>{{ producto.comercio_prod }}</strong><template v-if="producto.fecha_prod"> · precio del {{ formatFechaNumerica(producto.fecha_prod) }}</template><template v-if="precioUnidadActual"> · {{ formatoPorUnidad(precioUnidadActual) }}</template>
          </span>
        </p>
        <!-- FIN COMPARACION POR PROVEEDOR -->

        <!-- HISTORIAL DE PRECIOS -->
        <div v-if="hayHistorial" class="historial-section">
          <div class="historial-header-row">
            <div class="historial-header">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
                <path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>
              </svg>
              <span>Historial de precios</span>
            </div>
            <NuxtLink
              :to="`/productos/${route.params.id}/historial`"
              class="historial-link-btn"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 3v5h5"/>
                <path d="M3.05 13A9 9 0 1 0 6 5.3L3 8"/>
                <path d="M12 7v5l4 2"/>
              </svg>
              Ver completo
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="m9 18 6-6-6-6"/>
              </svg>
            </NuxtLink>
          </div>

          <!-- Loading historial -->
          <div v-if="loadingHistorial" class="historial-loading">
            <div class="loading-spinner-sm" />
            <span>Cargando historial...</span>
          </div>

          <!-- Sin historial -->
          <div v-else-if="!historial || historial.total_cambios === 0" class="historial-empty">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>
            </svg>
            Sin historial registrado aun
          </div>

          <!-- Con historial -->
          <template v-else>
            <!-- Stats rapidas -->
            <div class="historial-stats">
              <div class="hstat-item">
                <span class="hstat-label">{{ ofertaDetalle ? 'Hoy (oferta)' : 'Actual' }}</span>
                <span class="hstat-value precio-actual" :class="{ 'precio-oferta-hoy': ofertaDetalle }">${{ formatPrice(precioHoy) }}</span>
              </div>
              <div v-if="historial.precio_7d !== null && historial.precio_7d !== undefined" class="hstat-item">
                <span class="hstat-label">Hace 7d</span>
                <span class="hstat-value" :class="getVariacionClass(historial.variacion_7d)">
                  ${{ formatPrice(historial.precio_7d) }}
                  <small v-if="historial.variacion_7d !== null && historial.variacion_7d !== undefined">
                    ({{ historial.variacion_7d > 0 ? '+' : '' }}{{ historial.variacion_7d }}%)
                  </small>
                </span>
              </div>
              <div v-if="historial.precio_30d !== null && historial.precio_30d !== undefined" class="hstat-item">
                <span class="hstat-label">Hace 30d</span>
                <span class="hstat-value" :class="getVariacionClass(historial.variacion_30d)">
                  ${{ formatPrice(historial.precio_30d) }}
                  <small v-if="historial.variacion_30d !== null && historial.variacion_30d !== undefined">
                    ({{ historial.variacion_30d > 0 ? '+' : '' }}{{ historial.variacion_30d }}%)
                  </small>
                </span>
              </div>
            </div>

            <!-- Stats: Mercado actual vs Histórico de este producto -->
            <div class="stats-grid">
              <div v-if="hayComercios" class="stat-card stat-mercado-min">
                <span class="stat-card-label">Mín. mercado</span>
                <span class="stat-card-value">${{ formatPrice(preciosMercado.min) }}</span>
                <span v-if="preciosMercado.count > 1" class="stat-card-meta">{{ preciosMercado.count }} comercios</span>
              </div>
              <div v-if="hayComercios" class="stat-card stat-mercado-max">
                <span class="stat-card-label">Máx. mercado</span>
                <span class="stat-card-value">${{ formatPrice(preciosMercado.max) }}</span>
                <span v-if="preciosMercado.count > 1" class="stat-card-meta">{{ preciosMercado.count }} comercios</span>
              </div>
              <div class="stat-card stat-hist-min">
                <span class="stat-card-label">Mín. histórico</span>
                <span class="stat-card-value">${{ formatPrice(preciosHistorial.min) }}</span>
                <span class="stat-card-meta">Este producto</span>
              </div>
              <div class="stat-card stat-hist-max">
                <span class="stat-card-label">Máx. histórico</span>
                <span class="stat-card-value">${{ formatPrice(preciosHistorial.max) }}</span>
                <span class="stat-card-meta">Este producto</span>
              </div>
            </div>
            <div class="historial-minmax">
              <span class="minmax-cambios">{{ historial.total_cambios }} cambios registrados</span>
            </div>

            <!-- Grafico SVG de evolucion -->
            <div class="grafico-wrap" v-if="historial.serie && historial.serie.length >= 2">
              <svg
                class="grafico-svg"
                :viewBox="`0 0 ${CHART_W} ${CHART_H}`"
                preserveAspectRatio="xMidYMid meet"
                xmlns="http://www.w3.org/2000/svg"
              >
                <!-- Defs -->
                <defs>
                  <linearGradient id="grad-historial" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" :style="{ stopColor: colorLinea }" stop-opacity="0.2"/>
                    <stop offset="100%" :style="{ stopColor: colorLinea }" stop-opacity="0"/>
                  </linearGradient>
                </defs>

                <!-- Guías horizontales -->
                <g>
                  <line
                    v-for="(g, gi) in guiasHorizontales"
                    :key="'g' + gi"
                    :x1="PAD_X"
                    :y1="g.y"
                    :x2="CHART_W - PAD_X"
                    :y2="g.y"
                    style="stroke: var(--border-subtle)"
                    stroke-width="1"
                    stroke-dasharray="3 4"
                  />
                </g>

                <!-- Area rellena -->
                <path :d="areaPath" fill="url(#grad-historial)" />

                <!-- Linea principal -->
                <path
                  :d="linePath"
                  fill="none"
                  :style="{ stroke: colorLinea }"
                  stroke-width="1.75"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />

                <!-- Punto mínimo (verde) -->
                <g v-if="puntoMin">
                  <circle :cx="puntoMin.x" :cy="puntoMin.y" r="4" style="fill: var(--barato)" />
                  <circle :cx="puntoMin.x" :cy="puntoMin.y" r="7" style="fill: var(--barato)" fill-opacity="0.15" />
                </g>

                <!-- Punto máximo (rojo) -->
                <g v-if="puntoMax">
                  <circle :cx="puntoMax.x" :cy="puntoMax.y" r="4" style="fill: var(--caro)" />
                  <circle :cx="puntoMax.x" :cy="puntoMax.y" r="7" style="fill: var(--caro)" fill-opacity="0.15" />
                </g>

                <!-- Punto actual (dorado) — encima de todo -->
                <circle :cx="puntoActual.x" :cy="puntoActual.y" r="10" style="fill: var(--accion)" fill-opacity="0.12" />
                <circle :cx="puntoActual.x" :cy="puntoActual.y" r="4.5" style="fill: var(--accion)" />
                <circle :cx="puntoActual.x" :cy="puntoActual.y" r="2" fill="#fff" fill-opacity="0.8" />
              </svg>

              <!-- Leyenda de puntos -->
              <div class="grafico-leyenda">
                <span v-if="puntoMin" class="gl-item gl-min">
                  <svg width="7" height="7" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" style="fill: var(--barato)"/></svg>
                  Mín · {{ formatFechaCorta(puntoMin.fecha) }}
                </span>
                <span v-if="puntoMax" class="gl-item gl-max">
                  <svg width="7" height="7" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" style="fill: var(--caro)"/></svg>
                  Máx · {{ formatFechaCorta(puntoMax.fecha) }}
                </span>
                <span class="gl-item gl-actual">
                  <svg width="7" height="7" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" style="fill: var(--accion)"/></svg>
                  Hoy
                </span>
              </div>

              <!-- Etiquetas de fecha eje X -->
              <div class="grafico-fechas">
                <span>{{ formatFechaCorta(historial.serie[0].fecha) }}</span>
                <span>{{ formatFechaCorta(historial.serie[Math.floor(historial.serie.length / 2)].fecha) }}</span>
                <span>Hoy</span>
              </div>
            </div>
          </template>
        </div>
        <!-- FIN HISTORIAL -->

        <!-- SIMILARES: otros del mismo tipo, del más barato al más caro por kg/L -->
        <section ref="similaresRef" class="similares-section" aria-label="Productos similares">
          <div class="similares-header">
            <h3 class="similares-titulo titulo-display">Similares <em>{{ baseSimilares ? `por ${baseSimilares}` : 'por precio' }}</em></h3>
            <NuxtLink v-if="palabraClave" :to="`/productos?q=${encodeURIComponent(palabraClave)}`" class="similares-ver-todos">Ver todos</NuxtLink>
          </div>

          <div v-if="loadingSimilares" class="historial-loading">
            <div class="loading-spinner-sm" />
            <span>Buscando similares...</span>
          </div>
          <p v-else-if="similares.length <= 1" class="similares-vacio">Todavía no encontramos productos parecidos para comparar.</p>
          <ol v-else class="similares-lista">
            <li
              v-for="s in similares"
              :key="s.id_prod"
              class="similar-item"
              :class="`es-${s.rol}`"
              @click="s.rol !== 'este' && irADetalle(s.id_prod)"
            >
              <div class="similar-info">
                <span class="similar-etiquetas">
                  <span class="similar-rol">{{ s.rol === 'mejor' ? 'Más barato' : s.rol === 'este' ? 'Este producto' : 'Más caro' }}</span>
                  <!-- La oferta lleva su propia etiqueta: no es lo mismo que "más barato" -->
                  <span v-if="s.enOferta" class="similar-oferta">Oferta {{ s.comercio_prod }} −{{ s.pctOferta }}%</span>
                </span>
                <span class="similar-nombre">{{ s.nombre_prod }}</span>
                <span class="similar-meta">{{ s.comercio_prod }}</span>
              </div>
              <div class="similar-precios">
                <!-- Arriba: el precio tal como lo vende el comercio -->
                <s v-if="s.enOferta && s.precioNormal" class="similar-tachado">${{ formatPrice(s.precioNormal) }}</s>
                <span class="similar-precio" :class="{ 'es-oferta': s.enOferta }">${{ formatPrice(s.precio) }}<small v-if="s.tamano"> x {{ s.tamano }}</small></span>
                <!-- Abajo: precio por kg/L para comparar -->
                <span class="similar-unidad">{{ s.porUnidad ? formatoPorUnidad(s.porUnidad) : 'sin tamaño' }}</span>
              </div>
            </li>
          </ol>
        </section>

        <!-- Acciones -->
        <div class="detalle-acciones">
          <div class="quantity-selector">
            <button class="qty-btn qty-minus" :disabled="cantidad <= 1" @click="cantidad--">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14"/></svg>
            </button>
            <span class="qty-value">{{ cantidad }}</span>
            <button class="qty-btn qty-plus" @click="cantidad++">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <path d="M5 12h14"/><path d="M12 5v14"/>
              </svg>
            </button>
          </div>

          <button class="compare-btn-detalle" @click="irASimilares">
            <span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 6h18"/><path d="M7 12h10"/><path d="M10 18h4"/>
              </svg>
              Comparar
            </span>
          </button>

          <button
            class="add-list-btn-detalle"
            title="Agregar a una lista de compras"
            @click="abrirSelectorLista"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/>
              <rect x="9" y="3" width="6" height="4" rx="2"/>
              <path d="M9 12h6"/><path d="M9 16h4"/>
            </svg>
            Agregar a lista
          </button>
        </div>

        <!-- Alerta de precio: "Avisame si baja" -->
        <div class="alerta-detalle">
          <!-- Ya hay una alerta activa para este producto -->
          <div v-if="miAlerta && !editandoAlerta" class="alerta-activa">
            <span class="alerta-activa-texto">
              🔔 Te avisamos si baja a <strong>${{ formatPrice(miAlerta.precio_objetivo) }}</strong> o menos
            </span>
            <span class="alerta-activa-acciones">
              <button class="alerta-link" @click="abrirFormAlerta">Cambiar</button>
              <button class="alerta-link alerta-link--quitar" :disabled="guardandoAlerta" @click="quitarAlerta">Quitar</button>
            </span>
          </div>

          <!-- Formulario para elegir el precio -->
          <form v-else-if="editandoAlerta" class="alerta-form-detalle" @submit.prevent="guardarAlerta">
            <label class="alerta-form-label" for="precio-alerta">Avisame cuando cueste</label>
            <div class="alerta-form-fila">
              <span class="alerta-form-signo">$</span>
              <input
                id="precio-alerta"
                v-model.number="precioAlerta"
                type="number"
                inputmode="decimal"
                min="1"
                step="any"
                class="alerta-form-input"
              />
              <span class="alerta-form-sufijo">o menos</span>
            </div>
            <div class="alerta-form-botones">
              <button type="submit" class="alerta-btn-guardar" :disabled="guardandoAlerta">
                {{ guardandoAlerta ? 'Guardando...' : 'Guardar alerta' }}
              </button>
              <button type="button" class="alerta-btn-cancelar" @click="editandoAlerta = false">Cancelar</button>
            </div>
          </form>

          <!-- Botón inicial -->
          <button v-else class="alerta-btn-abrir" @click="abrirFormAlerta">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>
            </svg>
            Avisame si baja
          </button>

          <p v-if="alertaMensaje" class="alerta-mensaje" :class="`alerta-mensaje--${alertaMensaje.tipo}`">
            {{ alertaMensaje.texto }}
            <NuxtLink v-if="alertaMensaje.tipo === 'ok'" to="/alertas" class="alerta-link">Ver mis alertas</NuxtLink>
          </p>
        </div>

        <!-- Aviso de precio desactualizado -->
        <p v-if="precioDesactualizado" class="precio-desactualizado-aviso">
          ⚠️ Precio sin actualizar hace {{ diasDesdeActualizacion }} días. Puede haber cambiado en el comercio; si lo agregás a una lista, se marca como precio viejo.
          <NuxtLink :to="`/productos/${producto.id_prod}/historial`" class="ver-historico-link">Ver histórico de precios</NuxtLink>
        </p>
      </div>

      <!-- ERROR -->
      <div v-else class="empty-state animate-fade-in-up">
        <div class="empty-icon-wrap">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
          </svg>
        </div>
        <h3>Producto no encontrado</h3>
        <p>El producto que buscas no existe o fue eliminado</p>
        <button class="back-btn-text" @click="navigateTo('/productos')">Volver al listado</button>
      </div>
    </main>

    <!-- MODAL: Elegir lista -->
    <Teleport to="body">
      <div v-if="mostrarSelectorLista" class="modal-overlay" @click.self="mostrarSelectorLista = false">
        <div class="modal-card selector-lista-card">
          <h3 class="modal-title">Agregar a una lista</h3>

          <div v-if="loadingListas" class="selector-lista-loading">
            <div class="loading-spinner" />
            <span>Cargando tus listas...</span>
          </div>

          <div v-else-if="misListas.length === 0" class="selector-lista-empty">
            <p>Todavía no tenés listas creadas.</p>
            <button class="modal-btn-confirm" @click="crearYAgregar">Crear lista nueva</button>
          </div>

          <div v-else class="selector-lista-items">
            <button
              v-for="lista in misListas"
              :key="lista.id_lista"
              class="selector-lista-item"
              :disabled="agregandoA === lista.id_lista"
              @click="agregarAListaSeleccionada(lista.id_lista)"
            >
              <span class="selector-lista-nombre">{{ lista.nombre_lista }}</span>
              <span v-if="agregandoA === lista.id_lista" class="selector-lista-loading-mini">...</span>
              <svg v-else width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M5 12h14"/><path d="M12 5v14"/>
              </svg>
            </button>

            <button class="selector-lista-item selector-lista-nueva" @click="crearYAgregar">
              <span class="selector-lista-nombre">+ Crear lista nueva</span>
            </button>
          </div>

          <p v-if="mensajeListaError" class="selector-lista-error">{{ mensajeListaError }}</p>

          <div class="modal-actions">
            <button class="modal-btn-cancel" @click="mostrarSelectorLista = false">Cerrar</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter, navigateTo, useRuntimeConfig } from '#app'

// ─── Interfaces ───────────────────────────────────────────────

interface Producto {
  id_prod: string
  nombre_prod: string
  marca_prod: string
  precio_prod: string
  cate_prod: string
  imagen_prod: string | null
  comercio_prod: string
  activo_prod: boolean
  describe_prod?: string
  cantidad_prod?: number
  unidad_prod?: string
  fecha_prod?: string
}

interface PuntoHistorial { precio: number; fecha: string }

interface Historial {
  id_prod: string
  precio_actual: number
  precio_7d: number | null
  precio_30d: number | null
  variacion_7d: number | null
  variacion_30d: number | null
  precio_minimo: number | null
  precio_maximo: number | null
  total_cambios: number
  serie: PuntoHistorial[]
}

interface SameNameResponse {
  nombre: string
  count: number
  count_total_sin_filtro?: number
  sin_datos_recientes?: boolean
  limite_dias?: number
  stats: {
    min: number
    max: number
    avg: number
    diff_max_min: number
    diff_pct: number
  }
  results: Array<{
    id_prod: string
    nombre_prod: string
    precio_prod: number
    comercio_prod: string
    es_mejor_precio: boolean
    es_peor_precio: boolean
    pct_vs_min: number
  }>
}

// ─── Estado ───────────────────────────────────────────────────

const route = useRoute()
const router = useRouter()
const config = useRuntimeConfig()

// Vuelve al origen real (dashboard, búsqueda con resultados, categoría, etc.)
// en vez de un destino fijo — así no se pierde el contexto del usuario.
function volver() {
  if (window.history.length > 2) {
    router.back()
  } else {
    navigateTo('/productos')
  }
}

const loading = ref(true)
const loadingHistorial = ref(false)
const mismoNombreLoading = ref(false)
const producto = ref<Producto | null>(null)
const historial = ref<Historial | null>(null)
const mismoNombre = ref<SameNameResponse | null>(null)
const cantidad = ref(1)

// ─── Limitación temporal: agregar a lista solo si el precio es reciente ────
const LIMITE_DIAS_PRECIO = 7

const diasDesdeActualizacion = computed(() => {
  if (!producto.value?.fecha_prod) return null
  const fecha = new Date(producto.value.fecha_prod)
  const ahora = new Date()
  const ms = ahora.getTime() - fecha.getTime()
  return Math.floor(ms / (1000 * 60 * 60 * 24))
})

const precioDesactualizado = computed(() => {
  const dias = diasDesdeActualizacion.value
  return dias !== null && dias > LIMITE_DIAS_PRECIO
})

// ─── Selector de lista ──────────────────────────────────────────
interface Lista { id_lista: string; nombre_lista: string }
const mostrarSelectorLista = ref(false)
const misListas = ref<Lista[]>([])
const loadingListas = ref(false)
const agregandoA = ref<string | null>(null)
const mensajeListaError = ref('')

function getToken() {
  try {
    const stored = localStorage.getItem('comparapp_user')
    return stored ? JSON.parse(stored).access_token || '' : ''
  } catch { return '' }
}

async function abrirSelectorLista() {
  mostrarSelectorLista.value = true
  mensajeListaError.value = ''
  loadingListas.value = true
  try {
    const token = getToken()
    const res = await api<{ count: number; results: Lista[] }>('/listas', {
      headers: { Authorization: `Bearer ${token}` }
    })
    misListas.value = res.results || []
  } catch (err) {
    console.error('Error cargando listas:', err)
    mensajeListaError.value = 'No se pudieron cargar tus listas'
  } finally {
    loadingListas.value = false
  }
}

async function agregarAListaSeleccionada(listaId: string) {
  if (!producto.value) return
  agregandoA.value = listaId
  mensajeListaError.value = ''
  try {
    const token = getToken()
    await api(`/listas/${listaId}/items`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: {
        id_prod: producto.value.id_prod,
        nombre_item: producto.value.nombre_prod,
        cantidad: cantidad.value,
        unidad: producto.value.unidad_prod || '',
        marca: producto.value.marca_prod || '',
        precio_referencia: parseFloat(producto.value.precio_prod),
      }
    })
    mostrarSelectorLista.value = false
  } catch (err) {
    console.error('Error agregando a lista:', err)
    mensajeListaError.value = 'No se pudo agregar el producto a la lista'
  } finally {
    agregandoA.value = null
  }
}

async function crearYAgregar() {
  if (!producto.value) return
  const nombre = prompt('Nombre de la nueva lista:')
  if (!nombre || !nombre.trim()) return
  mensajeListaError.value = ''
  try {
    const token = getToken()
    const res = await api<{ data: Lista }>('/listas', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: { nombre_lista: nombre.trim() }
    })
    if (res?.data?.id_lista) {
      await agregarAListaSeleccionada(res.data.id_lista)
    }
  } catch (err) {
    console.error('Error creando lista:', err)
    mensajeListaError.value = 'No se pudo crear la lista'
  }
}

// ─── Alerta de precio ("Avisame si baja") ──────────────────────
// Una alerta vale para este producto en este comercio. El backend la marca
// como cumplida cuando el precio se actualiza a precio_objetivo o menos.
interface AlertaPrecio { id: string; id_prod: string; precio_objetivo: number; notificada: boolean }

const miAlerta = ref<AlertaPrecio | null>(null)
const editandoAlerta = ref(false)
const precioAlerta = ref<number | null>(null)
const guardandoAlerta = ref(false)
const alertaMensaje = ref<{ texto: string; tipo: 'ok' | 'error' } | null>(null)

async function cargarMiAlerta(idProd: string) {
  const token = getToken()
  if (!token) return
  try {
    const res = await api<{ results: AlertaPrecio[] }>('/alertas', {
      headers: { Authorization: `Bearer ${token}` }
    })
    miAlerta.value = (res.results || []).find(a => a.id_prod === idProd) || null
  } catch (err) {
    console.error('No se pudieron cargar las alertas:', err)
  }
}

function abrirFormAlerta() {
  if (!producto.value) return
  if (!getToken()) { navigateTo('/login'); return }
  alertaMensaje.value = null
  const actual = parseFloat(producto.value.precio_prod) || 0
  // Sugerimos 10% menos que el precio actual (o el objetivo que ya tenía)
  precioAlerta.value = miAlerta.value
    ? Number(miAlerta.value.precio_objetivo)
    : Math.max(1, Math.round(actual * 0.9))
  editandoAlerta.value = true
}

async function guardarAlerta() {
  if (!producto.value) return
  const objetivo = Number(precioAlerta.value)
  const actual = parseFloat(producto.value.precio_prod) || 0
  if (!objetivo || objetivo <= 0) {
    alertaMensaje.value = { texto: 'Poné un precio mayor a $0.', tipo: 'error' }
    return
  }
  if (actual && objetivo >= actual) {
    alertaMensaje.value = { texto: `Tiene que ser menos que el precio actual ($${formatPrice(actual)}).`, tipo: 'error' }
    return
  }
  guardandoAlerta.value = true
  alertaMensaje.value = null
  try {
    const res = await api<{ data: AlertaPrecio }>('/alertas', {
      method: 'POST',
      headers: { Authorization: `Bearer ${getToken()}` },
      body: { id_prod: producto.value.id_prod, precio_objetivo: objetivo }
    })
    miAlerta.value = res.data
    editandoAlerta.value = false
    alertaMensaje.value = { texto: 'Listo, te avisamos si baja.', tipo: 'ok' }
  } catch (err: any) {
    console.error('Error guardando alerta:', err)
    if (err?.status === 401 || err?.statusCode === 401) { navigateTo('/login'); return }
    alertaMensaje.value = { texto: 'No se pudo guardar la alerta. Probá de nuevo.', tipo: 'error' }
  } finally {
    guardandoAlerta.value = false
  }
}

async function quitarAlerta() {
  if (!miAlerta.value) return
  guardandoAlerta.value = true
  alertaMensaje.value = null
  try {
    await api(`/alertas/${miAlerta.value.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getToken()}` }
    })
    miAlerta.value = null
  } catch (err) {
    console.error('Error quitando alerta:', err)
    alertaMensaje.value = { texto: 'No se pudo quitar la alerta.', tipo: 'error' }
  } finally {
    guardandoAlerta.value = false
  }
}

// ─── API helper con prefix correcto ────────────────────────────
async function api<T>(endpoint: string, opts?: any): Promise<T> {
  // apiBase ya incluye /api/v1 (ver runtimeConfig) — no duplicar el prefijo
  const base = config.public.apiBase || ''
  const fullUrl = `${base}${endpoint}`
  const res = await $fetch<T>(fullUrl, opts)
  return res
}

// ─── Gráfico SVG ─────────────────────────────────────────────

const CHART_W = 300
const CHART_H = 110
const PAD_X = 8
const PAD_Y = 14

const colorLinea = computed(() => {
  if (!historial.value?.variacion_30d) return 'var(--accion)'
  return historial.value.variacion_30d > 0 ? 'var(--caro)' : 'var(--barato)'
})

const puntosGrafico = computed((): Array<{x: number, y: number, precio: number, fecha: string}> => {
  const serie = historial.value?.serie
  if (!serie || serie.length < 2) return []

  const precios = serie.map(p => p.precio)
  const minP = Math.min(...precios)
  const maxP = Math.max(...precios)
  const rangoP = maxP - minP || 1

  return serie.map((p, i) => ({
    x: PAD_X + (i / (serie.length - 1)) * (CHART_W - PAD_X * 2),
    y: CHART_H - PAD_Y - ((p.precio - minP) / rangoP) * (CHART_H - PAD_Y * 2),
    precio: p.precio,
    fecha: p.fecha,
  }))
})

const linePath = computed((): string => {
  const pts = puntosGrafico.value
  if (pts.length < 2) return ''
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
})

const areaPath = computed((): string => {
  const pts = puntosGrafico.value
  if (pts.length < 2) return ''
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  const last = pts[pts.length - 1]
  const first = pts[0]
  return `${line} L ${last.x.toFixed(1)} ${CHART_H} L ${first.x.toFixed(1)} ${CHART_H} Z`
})

const puntoActual = computed(() => {
  const pts = puntosGrafico.value
  return pts.length > 0 ? pts[pts.length - 1] : { x: CHART_W - PAD_X, y: PAD_Y, precio: 0, fecha: '' }
})

// Punto mínimo y máximo del gráfico
const puntoMin = computed(() => {
  const pts = puntosGrafico.value
  if (pts.length === 0) return null
  return pts.reduce((min, p) => p.precio < min.precio ? p : min, pts[0])
})

const puntoMax = computed(() => {
  const pts = puntosGrafico.value
  if (pts.length === 0) return null
  return pts.reduce((max, p) => p.precio > max.precio ? p : max, pts[0])
})

// Guías horizontales (3 líneas: min, mid, max del rango)
const guiasHorizontales = computed((): Array<{y: number, label: string}> => {
  const serie = historial.value?.serie
  if (!serie || serie.length < 2) return []
  const precios = serie.map(p => p.precio)
  const minP = Math.min(...precios)
  const maxP = Math.max(...precios)
  const midP = (minP + maxP) / 2
  const rangoP = maxP - minP || 1
  const toY = (p: number) => CHART_H - PAD_Y - ((p - minP) / rangoP) * (CHART_H - PAD_Y * 2)
  return [
    { y: toY(maxP), label: `$${formatPrice(maxP)}` },
    { y: toY(midP), label: `$${formatPrice(midP)}` },
    { y: toY(minP), label: `$${formatPrice(minP)}` },
  ]
})

// ─── Precios del mercado actual (todos los comercios con mismo nombre) ───
const preciosMercado = computed(() => {
  if (!mismoNombre.value?.results || mismoNombre.value.results.length === 0) {
    return { min: null, max: null, count: 0 }
  }
  const precios = mismoNombre.value.results.map(p => precioEfectivo(p))
  return {
    min: Math.min(...precios),
    max: Math.max(...precios),
    count: precios.length
  }
})

// ─── Precios históricos de ESTE producto (del historial) ───
const preciosHistorial = computed(() => {
  if (!historial.value?.serie || historial.value.serie.length === 0) {
    return { min: null, max: null }
  }
  const precios = historial.value.serie.map(s => Number(s.precio))
  return {
    min: Math.min(...precios),
    max: Math.max(...precios)
  }
})

// ─── Helpers ──────────────────────────────────────────────────

function formatPrice(price: string | number | null | undefined): string {
  if (price === null || price === undefined) return '0'
  return Number(price).toLocaleString('es-AR')
}

function onImageError(e: Event) {
  (e.target as HTMLImageElement).src = '/images/avatar_default.png'
}

function getVariacionClass(v: number | null): string {
  if (v === null || v === undefined) return ''
  if (v > 0) return 'precio-sube'
  if (v < 0) return 'precio-baja'
  return ''
}

function formatFechaCorta(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
  } catch { return '' }
}

async function irADetalle(id: string) {
  await navigateTo(`/productos/${id}`)
}

const imgDetalleRef = ref<HTMLImageElement | null>(null)

// ─── Oferta vigente ───────────────────────────────────────────
const { ofertaDe, precioEfectivo, pctOferta, finOferta, cargarOfertas } = useOfertas()
const ofertaDetalle = computed(() => ofertaDe(producto.value))

// Precio que se paga hoy (con oferta si hay) y su precio por kg/L/m
const { porUnidad, formatoPorUnidad, tamanoBase, tamanoTexto } = usePrecioUnidad()
const precioHoy = computed(() =>
  ofertaDetalle.value ? Number(ofertaDetalle.value.precio_oferta) : Number(producto.value?.precio_prod || 0)
)
const precioUnidadActual = computed(() => producto.value ? porUnidad(producto.value, precioHoy.value) : null)

// Notas internas de carga ("Cargado desde flyer…") no se muestran
const descripcionVisible = computed(() => {
  const d = (producto.value?.describe_prod || '').trim()
  return d && !/^cargado desde/i.test(d) ? d : ''
})

// ¿Hay datos para comparar?
const hayComercios = computed(() => (mismoNombre.value?.results?.length || 0) > 1)
const hayHistorial = computed(() => {
  const serie = historial.value?.serie || []
  return new Set(serie.map(p => Number(p.precio))).size >= 2
})

function formatFechaNumerica(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })
  } catch { return '' }
}

// ─── Similares (mismo tipo de producto, ordenados por precio/kg) ──────
interface Similar {
  id_prod: string
  nombre_prod: string
  comercio_prod: string
  precio: number
  enOferta: boolean
  precioNormal: number
  pctOferta: number
  porUnidad: ReturnType<typeof porUnidad>
  tamano: string
  rol?: 'mejor' | 'este' | 'caro'
}
const similares = ref<Similar[]>([])
const loadingSimilares = ref(false)
const similaresRef = ref<HTMLElement | null>(null)

// Primera palabra con sentido del nombre: "Yerba", "Aceite", "Leche"…
const palabraClave = computed(() => {
  const palabras = (producto.value?.nombre_prod || '')
    .split(/\s+/)
    .map(w => w.replace(/[^\p{L}]/gu, ''))
    .filter(w => w.length >= 3)
  return palabras[0] || ''
})
const baseSimilares = computed(() => (producto.value ? tamanoBase(producto.value)?.base : null) || null)

async function cargarSimilares() {
  if (!producto.value || !palabraClave.value) return
  loadingSimilares.value = true
  try {
    const res = await api<{ results: any[] }>(`/products/search?q=${encodeURIComponent(palabraClave.value)}&limit=60`)
    const base = baseSimilares.value
    const lista: Similar[] = (res.results || [])
      .filter(p => p.activo_prod !== false)
      .map(p => {
        const precio = precioEfectivo(p)
        return {
          id_prod: p.id_prod,
          nombre_prod: p.nombre_prod,
          comercio_prod: p.comercio_prod,
          precio,
          enOferta: !!ofertaDe(p),
          precioNormal: Number(p.precio_prod),
          pctOferta: ofertaDe(p) ? pctOferta(p) : 0,
          porUnidad: porUnidad(p, precio),
          tamano: tamanoTexto(p),
        }
      })
      // misma unidad base que este producto (no mezclar kg con litros)
      .filter(s => !base || !s.porUnidad || s.porUnidad.base === base)
    if (!lista.some(s => s.id_prod === producto.value!.id_prod)) {
      lista.push({
        id_prod: producto.value.id_prod,
        nombre_prod: producto.value.nombre_prod,
        comercio_prod: producto.value.comercio_prod,
        precio: precioHoy.value,
        enOferta: !!ofertaDetalle.value,
        precioNormal: Number(producto.value.precio_prod),
        pctOferta: ofertaDetalle.value ? pctOferta(producto.value) : 0,
        porUnidad: precioUnidadActual.value,
        tamano: tamanoTexto(producto.value),
      })
    }
    // primero los que tienen precio por kg (de menor a mayor), al final los que no
    lista.sort((a, b) => {
      if (a.porUnidad && b.porUnidad) return a.porUnidad.valor - b.porUnidad.valor
      if (a.porUnidad) return -1
      if (b.porUnidad) return 1
      return a.precio - b.precio
    })
    // Como máximo 3: el más barato, este producto y el siguiente más caro
    const iEste = lista.findIndex(s => s.id_prod === producto.value!.id_prod)
    const elegidos: Similar[] = []
    if (iEste > 0) elegidos.push({ ...lista[0], rol: 'mejor' })
    elegidos.push({ ...lista[iEste], rol: 'este' })
    const siguiente = lista[iEste + 1]
    if (siguiente && (!lista[iEste].porUnidad || siguiente.porUnidad)) elegidos.push({ ...siguiente, rol: 'caro' })
    similares.value = elegidos
  } catch (err) {
    console.error('Sin similares:', err)
    similares.value = []
  } finally {
    loadingSimilares.value = false
  }
}

function irASimilares() {
  similaresRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

// ─── Carga de datos ───────────────────────────────────────────

onMounted(async () => {
  cargarOfertas()
  const id = route.params.id as string
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  if (!uuidRegex.test(id)) { loading.value = false; return }

  try {
    producto.value = await api<Producto>(`/products/${id}`)
  } catch (err) {
    console.error('Error cargando producto:', err)
    producto.value = null
  } finally {
    loading.value = false
  }

  // Cargar historial en paralelo (no bloquea el render del producto)
  if (producto.value) {
    loadingHistorial.value = true
    try {
      historial.value = await api<Historial>(`/historial/${id}?dias=90`)
    } catch (err) {
      console.error('Sin historial:', err)
      historial.value = null
    } finally {
      loadingHistorial.value = false
    }

    // Similares por precio/kg (no bloquea)
    cargarSimilares()

    // ¿Ya tiene una alerta para este producto? (no bloquea)
    cargarMiAlerta(id)

    // Cargar comparacion por proveedor (mismo nombre)
    mismoNombreLoading.value = true
    try {
      mismoNombre.value = await api<SameNameResponse>(`/products/${id}/same-name`)
    } catch (err) {
      console.error('Sin comparacion por proveedor:', err)
      mismoNombre.value = null
    } finally {
      mismoNombreLoading.value = false
    }
  }
})
</script>

<style scoped>
/* Usa variables de tokens.css — sin fondos duplicados */
.producto-detalle-page {
  position: relative;
  min-height: 100vh;
  color: var(--text-primary);
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  -webkit-font-smoothing: antialiased;
  overflow-x: hidden;
}

.page-content {
  position: relative;
  z-index: 1;
  padding: 1.5rem;
  max-width: 600px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  padding-bottom: 2.5rem;
  box-sizing: border-box;
  width: 100%;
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

.stagger-1 { animation-delay: 0.1s; }

/* ─── HEADER ─── */
.page-header { display: flex; align-items: center; padding: 0.5rem 0; }
.header-left { display: flex; align-items: center; gap: 0.875rem; }
.back-btn {
  width: 40px; height: 40px; border-radius: 50%;
  background: var(--bg-card); border: 1px solid var(--border-subtle);
  color: var(--text-secondary); display: flex; align-items: center;
  justify-content: center; cursor: pointer; transition: all 0.25s ease; flex-shrink: 0;
}
.back-btn:hover { background: var(--bg-card-hover); border-color: var(--border-glow); color: var(--text-primary); transform: scale(1.05); }
.page-title { font-size: 1.5rem; font-weight: 700; margin: 0; line-height: 1.2; letter-spacing: -0.02em; }
.page-subtitle { color: var(--text-secondary); font-size: 0.85rem; margin: 0.15rem 0 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 250px; }

/* ─── LOADING ─── */
.loading-state { display: flex; flex-direction: column; align-items: center; gap: 0.875rem; padding: 4rem 1rem; color: var(--text-muted); font-size: 0.9rem; }
.loading-spinner { width: 32px; height: 32px; border: 2px solid var(--border-subtle); border-top-color: var(--accent-gold); border-radius: 50%; animation: spin 0.8s linear infinite; }

/* ─── DETALLE CARD ─── */
.detalle-card {
  display: flex; flex-direction: column; gap: 1.25rem;
  background: var(--bg-card);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xl);
  padding: 1.5rem; position: relative; overflow: hidden;
  min-width: 0;
  box-sizing: border-box;
}
.detalle-card::before {
  content: ''; position: absolute; top: 0; left: 0; right: 0; height: 1px;
  background: linear-gradient(90deg, transparent, var(--surface-2), transparent);
}

/* ─── IMAGEN ─── */
.detalle-img {
  width: 100%;
  max-width: 280px;
  max-height: 240px;
  aspect-ratio: 1;
  border-radius: var(--radius-lg);
  overflow: hidden; background: var(--bg-input);
  display: flex; align-items: center; justify-content: center;
  margin: 0 auto;
}
.detalle-img img { width: 100%; height: 100%; object-fit: contain; padding: 1rem; }

/* ─── INFO ─── */
.detalle-info { display: flex; flex-direction: column; gap: 0.375rem; min-width: 0; }
.detalle-categoria {
  display: inline-flex; align-self: flex-start; padding: 0.25rem 0.75rem;
  background: var(--accent-gold-dim); border: 1px solid color-mix(in srgb, var(--accion-texto) 20%, transparent);
  border-radius: 999px; color: var(--accent-gold);
  font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em;
}
.detalle-nombre { font-size: 1.6rem; font-weight: 700; margin: 0.25rem 0 0; line-height: 1.2; letter-spacing: -0.01em; }
.detalle-marca { color: var(--text-secondary); font-size: 0.9rem; margin: 0; }
.detalle-precio-wrap { display: flex; align-items: baseline; gap: 0.75rem; margin-top: 0.5rem; flex-wrap: wrap; }
.detalle-precio { color: var(--text-primary); font-size: 2rem; font-weight: 500; letter-spacing: -0.02em; }
.detalle-precio--oferta { color: var(--oferta); }
.detalle-precio-tachado { font-size: 1rem; color: var(--text-muted); text-decoration: line-through; }
.detalle-oferta { margin: 0.35rem 0 0; font-size: 0.85rem; font-weight: 600; color: var(--accent-rose); }
.sni-oferta { font-size: 0.65rem; font-weight: 700; color: var(--accent-rose); text-transform: uppercase; margin-left: 0.35rem; }
.detalle-unidad { color: var(--text-muted); font-size: 0.8rem; }
.detalle-comercio { display: flex; align-items: center; gap: 0.375rem; color: var(--text-secondary); font-size: 0.85rem; margin: 0.5rem 0 0; }
.detalle-proveedor svg { color: var(--accent-violet); }
.detalle-descripcion { color: var(--text-secondary); font-size: 0.9rem; line-height: 1.5; margin: 0.75rem 0 0; padding-top: 0.75rem; border-top: 1px solid var(--border-subtle); }

/* ─── BADGE VARIACIÓN ─── */
.variacion-badge {
  display: inline-flex; align-items: center; gap: 0.25rem;
  padding: 0.2rem 0.55rem; border-radius: 999px;
  font-size: 0.72rem; font-weight: 700;
}
.variacion-badge.sube { background: color-mix(in srgb, var(--caro) 12%, transparent); border: 1px solid color-mix(in srgb, var(--caro) 25%, transparent); color: var(--caro); }
.variacion-badge.baja { background: color-mix(in srgb, var(--barato) 12%, transparent); border: 1px solid color-mix(in srgb, var(--barato) 25%, transparent); color: var(--barato); }
.variacion-badge.igual { background: var(--bg-input); border: 1px solid var(--border-subtle); color: var(--text-muted); }

/* ─── SAME NAME SECTION (Comparacion por proveedor) ─── */
.same-name-loading {
  display: flex; align-items: center; gap: 0.5rem;
  color: var(--text-muted); font-size: 0.82rem;
  padding: 1rem;
  background: var(--surface-2);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
}

.same-name-section {
  display: flex; flex-direction: column; gap: 0.75rem;
  padding: 1rem;
  background: var(--surface-2);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
}

.same-name-header {
  display: flex; align-items: center; gap: 0.5rem;
  font-size: 0.82rem; font-weight: 600; color: var(--text-secondary);
}

.same-name-header svg { color: var(--accent-violet); }

.same-name-count {
  margin-left: auto;
  font-size: 0.7rem;
  color: var(--text-muted);
  background: color-mix(in srgb, var(--accion-texto) 10%, transparent);
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
}

.same-name-stats {
  display: flex; gap: 0.75rem; flex-wrap: wrap;
}

.sns-item {
  display: flex; align-items: center; gap: 0.25rem;
  font-size: 0.75rem; font-weight: 600;
}

.sns-min { color: var(--barato); }
.sns-max { color: var(--caro); }
.sns-avg { color: var(--text-secondary); }
.sns-diff {
  color: var(--text-secondary);
  background: color-mix(in srgb, var(--accion-texto) 10%, transparent);
  padding: 0.1rem 0.4rem;
  border-radius: 999px;
}

.same-name-list {
  display: flex; flex-direction: column; gap: 0.375rem;
}

.same-name-item {
  display: flex; align-items: center; justify-content: space-between;
  padding: 0.625rem 0.875rem;
  background: var(--bg-card);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all 0.2s ease;
}

.same-name-item:hover {
  background: var(--bg-card-hover);
  border-color: var(--border-glow);
  transform: translateY(-1px);
}

.same-name-item.es-mejor {
  border-color: color-mix(in srgb, var(--barato) 30%, transparent);
  background: linear-gradient(135deg, color-mix(in srgb, var(--barato) 5%, transparent), var(--bg-card));
}

.same-name-item.es-peor {
  border-color: color-mix(in srgb, var(--caro) 20%, transparent);
}

.same-name-item.es-actual {
  border-color: color-mix(in srgb, var(--accion-texto) 30%, transparent);
  background: linear-gradient(135deg, color-mix(in srgb, var(--accion-texto) 5%, transparent), var(--bg-card));
}

.sni-info {
  display: flex; align-items: center; gap: 0.5rem;
}

.sni-proveedor {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text-primary);
}

.sni-comercio { font-size: 13px; font-weight: 600; color: var(--text-primary); min-width: 110px; flex-shrink: 0; }
.sni-badge {
  display: inline-flex; align-items: center; gap: 0.2rem;
  padding: 0.1rem 0.4rem;
  border-radius: 999px;
  font-size: 0.65rem; font-weight: 700;
}

.sni-badge.mejor {
  background: color-mix(in srgb, var(--barato) 15%, transparent);
  border: 1px solid color-mix(in srgb, var(--barato) 30%, transparent);
  color: var(--barato);
}

.sni-badge.actual {
  background: color-mix(in srgb, var(--accion-texto) 15%, transparent);
  border: 1px solid color-mix(in srgb, var(--accion-texto) 30%, transparent);
  color: var(--accent-gold);
}

.sni-precio-wrap {
  display: flex; align-items: center; gap: 0.5rem;
}

.sni-precio {
  font-size: 0.95rem;
  font-weight: 500;
  color: var(--text-primary);
}

.sni-pct {
  font-size: 0.7rem;
  color: var(--caro);
  font-weight: 600;
}

/* ─── HISTORIAL SECTION ─── */
.historial-section {
  display: flex; flex-direction: column; gap: 0.875rem;
  padding: 1rem; background: rgba(255,255,255,0.02);
  border: 1px solid var(--border-subtle); border-radius: var(--radius-lg);
}

/* Header row con boton de historial completo */
.historial-header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
.historial-header {
  display: flex; align-items: center; gap: 0.5rem;
  font-size: 0.82rem; font-weight: 600; color: var(--text-secondary);
}

/* Boton ver historial completo */
.historial-link-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.35rem 0.75rem;
  background: color-mix(in srgb, var(--accion-texto) 8%, transparent);
  border: 1px solid color-mix(in srgb, var(--accion-texto) 20%, transparent);
  border-radius: 999px;
  color: var(--accent-gold);
  font-size: 0.72rem;
  font-weight: 600;
  text-decoration: none;
  transition: all 0.25s ease;
  flex-shrink: 0;
}
.historial-link-btn:hover {
  background: color-mix(in srgb, var(--accion-texto) 15%, transparent);
  border-color: color-mix(in srgb, var(--accion-texto) 35%, transparent);
  transform: translateY(-1px);
}

.historial-loading { display: flex; align-items: center; gap: 0.5rem; color: var(--text-muted); font-size: 0.82rem; }
.loading-spinner-sm { width: 16px; height: 16px; border: 1.5px solid var(--border-subtle); border-top-color: var(--accent-gold); border-radius: 50%; animation: spin 0.8s linear infinite; }
.historial-empty { color: var(--text-muted); font-size: 0.82rem; display: flex; align-items: center; gap: 0.4rem; }

/* Stats */
.historial-stats { display: flex; gap: 0.75rem; flex-wrap: wrap; }
.hstat-item { display: flex; flex-direction: column; gap: 0.2rem; flex: 1; min-width: 70px; }
.hstat-label { font-size: 0.68rem; color: var(--text-muted); font-weight: 500; text-transform: uppercase; letter-spacing: 0.04em; }
.hstat-value { font-size: 0.88rem; font-weight: 600; color: var(--text-primary); }
.hstat-value small { font-size: 0.7rem; font-weight: 500; }
.precio-actual { color: var(--text-primary); }
.precio-sube { color: var(--accent-rose); }
.precio-baja { color: var(--accent-emerald); }

/* Min / Max */
.historial-minmax { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; font-size: 0.75rem; }
.minmax-item { display: flex; align-items: center; gap: 0.25rem; font-weight: 600; }
.minmax-min { color: var(--accent-emerald); }
.minmax-max { color: var(--accent-rose); }
.minmax-sep { color: var(--text-muted); }
.minmax-cambios { color: var(--text-muted); }

/* Grafico */
.grafico-wrap { display: flex; flex-direction: column; gap: 0.3rem; width: 100%; min-width: 0; }
.grafico-svg { width: 100%; height: auto; min-height: 90px; max-height: 130px; border-radius: 8px; overflow: visible; display: block; }
.grafico-fechas {
  display: flex; justify-content: space-between;
  font-size: 0.65rem; color: var(--text-muted); padding: 0 2px;
}
.grafico-leyenda {
  display: flex; gap: 0.875rem; flex-wrap: wrap;
  padding: 0 2px;
}
.gl-item {
  display: flex; align-items: center; gap: 0.3rem;
  font-size: 0.68rem; font-weight: 500;
}
.gl-min { color: var(--barato); }
.gl-max { color: var(--caro); }
.gl-actual { color: var(--accent-gold); }

/* ─── ACCIONES ─── */
.detalle-acciones {
  display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap;
  margin-top: 0.5rem; padding-top: 1rem; border-top: 1px solid var(--border-subtle);
}
.quantity-selector {
  display: flex; align-items: center;
  background: var(--bg-input); border: 1px solid var(--border-subtle);
  border-radius: 10px; overflow: hidden;
}
.qty-btn { width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; background: transparent; border: none; color: var(--text-secondary); cursor: pointer; transition: all 0.2s ease; }
.qty-btn:hover:not(:disabled) { background: var(--bg-card-hover); color: var(--text-primary); }
.qty-btn:disabled { opacity: 0.3; cursor: not-allowed; }
.qty-minus { border-right: 1px solid var(--border-subtle); }
.qty-plus  { border-left:  1px solid var(--border-subtle); }
.qty-value { min-width: 36px; text-align: center; color: var(--text-primary); font-size: 0.95rem; font-weight: 600; padding: 0 0.25rem; }

.compare-btn-detalle {
  flex: 1; min-width: 130px; display: flex; align-items: center; justify-content: center; gap: 0.5rem;
  padding: 0.75rem 1.25rem;
  background: linear-gradient(135deg, color-mix(in srgb, var(--accion-texto) 20%, transparent), color-mix(in srgb, var(--accion-texto) 10%, transparent));
  border: 1px solid color-mix(in srgb, var(--accion-texto) 30%, transparent); border-radius: var(--radius-md);
  color: #c4b5fd; font-size: 0.9rem; font-weight: 600; cursor: pointer; transition: all 0.25s ease;
}
.compare-btn-detalle:hover:not(:disabled) { background: linear-gradient(135deg, color-mix(in srgb, var(--accion-texto) 30%, transparent), color-mix(in srgb, var(--accion-texto) 20%, transparent)); border-color: color-mix(in srgb, var(--accion-texto) 50%, transparent); color: #ddd6fe; transform: translateY(-2px); }
.compare-btn-detalle.added { background: linear-gradient(135deg, color-mix(in srgb, var(--barato) 15%, transparent), color-mix(in srgb, var(--barato) 10%, transparent)); border-color: color-mix(in srgb, var(--barato) 30%, transparent); color: #6ee7b7; }
.compare-btn-detalle:disabled { cursor: default; }

.add-list-btn-detalle {
  flex: 1; min-width: 150px; display: flex; align-items: center; justify-content: center; gap: 0.5rem;
  padding: 0.75rem 1.25rem;
  background: linear-gradient(135deg, color-mix(in srgb, var(--accion-texto) 22%, transparent), color-mix(in srgb, var(--accion-texto) 12%, transparent));
  border: 1px solid color-mix(in srgb, var(--accion-texto) 35%, transparent); border-radius: var(--radius-md);
  color: var(--accent-gold); font-size: 0.9rem; font-weight: 600; cursor: pointer; transition: all 0.25s ease;
}
.add-list-btn-detalle:hover:not(:disabled) {
  background: linear-gradient(135deg, color-mix(in srgb, var(--accion-texto) 32%, transparent), color-mix(in srgb, var(--accion-texto) 18%, transparent));
  border-color: color-mix(in srgb, var(--accion-texto) 55%, transparent); transform: translateY(-2px);
}
.add-list-btn-detalle:disabled {
  opacity: 0.4; cursor: not-allowed; transform: none;
}

/* ─── ALERTA DE PRECIO ─── */
.alerta-detalle { margin-top: 0.75rem; display: flex; flex-direction: column; gap: 0.5rem; }
.alerta-btn-abrir {
  width: 100%; display: flex; align-items: center; justify-content: center; gap: 0.5rem;
  padding: 0.7rem 1.25rem;
  background: color-mix(in srgb, var(--accent-amber) 10%, transparent);
  border: 1px dashed color-mix(in srgb, var(--accent-amber) 40%, transparent); border-radius: var(--radius-md);
  color: var(--accent-amber); font-size: 0.9rem; font-weight: 600; cursor: pointer; transition: all 0.2s ease;
}
.alerta-btn-abrir:hover { background: color-mix(in srgb, var(--accent-amber) 18%, transparent); border-style: solid; }
.alerta-activa {
  display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap;
  padding: 0.65rem 0.9rem;
  background: color-mix(in srgb, var(--accent-amber) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--accent-amber) 30%, transparent); border-radius: var(--radius-md);
  color: var(--text-primary); font-size: 0.85rem;
}
.alerta-activa strong { color: var(--accent-amber); }
.alerta-activa-acciones { display: flex; gap: 0.75rem; }
.alerta-link {
  background: none; border: none; padding: 0; cursor: pointer;
  color: var(--accent-gold); font-size: 0.82rem; font-weight: 600; text-decoration: underline;
}
.alerta-link--quitar { color: var(--text-secondary); }
.alerta-link:disabled { opacity: 0.5; cursor: default; }
.alerta-form-detalle {
  display: flex; flex-direction: column; gap: 0.6rem;
  padding: 0.85rem 0.9rem;
  background: var(--bg-input); border: 1px solid color-mix(in srgb, var(--accent-amber) 35%, transparent);
  border-radius: var(--radius-md);
}
.alerta-form-label { font-size: 0.8rem; color: var(--text-secondary); font-weight: 600; }
.alerta-form-fila { display: flex; align-items: center; gap: 0.4rem; }
.alerta-form-signo, .alerta-form-sufijo { color: var(--text-secondary); font-size: 0.9rem; }
.alerta-form-input {
  width: 8rem; padding: 0.5rem 0.6rem;
  background: transparent; border: 1px solid var(--border-subtle); border-radius: var(--radius-sm);
  color: var(--text-primary); font-size: 1rem; font-weight: 700;
}
.alerta-form-input:focus { outline: none; border-color: var(--accent-amber); }
.alerta-form-botones { display: flex; gap: 0.5rem; }
.alerta-btn-guardar {
  flex: 1; padding: 0.6rem 1rem; border-radius: var(--radius-sm); cursor: pointer;
  background: var(--accent-amber); border: none; color: #1a1306; font-weight: 700; font-size: 0.85rem;
}
.alerta-btn-guardar:disabled { opacity: 0.6; cursor: default; }
.alerta-btn-cancelar {
  padding: 0.6rem 1rem; border-radius: var(--radius-sm); cursor: pointer;
  background: transparent; border: 1px solid var(--border-subtle); color: var(--text-secondary); font-size: 0.85rem;
}
.alerta-mensaje { font-size: 0.8rem; margin: 0; display: flex; gap: 0.5rem; flex-wrap: wrap; }
.alerta-mensaje--ok { color: var(--barato); }
.alerta-mensaje--error { color: var(--caro); }

.precio-desactualizado-aviso {
  width: 100%;
  margin-top: 0.5rem;
  padding: 0.625rem 0.875rem;
  background: color-mix(in srgb, var(--accent-amber) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--accent-amber) 25%, transparent);
  border-radius: var(--radius-sm);
  color: var(--accent-amber);
  font-size: 0.78rem;
  line-height: 1.4;
}
.ver-historico-link {
  display: inline-block; margin-top: 0.25rem;
  color: var(--accent-gold); text-decoration: underline; font-weight: 600;
}

/* ─── MODAL SELECTOR DE LISTA ─── */
.selector-lista-card { max-width: 380px; }
.selector-lista-loading {
  display: flex; align-items: center; gap: 0.625rem;
  padding: 1.5rem 0; color: var(--text-secondary); font-size: 0.85rem;
}
.selector-lista-empty {
  display: flex; flex-direction: column; gap: 0.875rem; align-items: center;
  padding: 1.25rem 0; color: var(--text-secondary); font-size: 0.85rem; text-align: center;
}
.selector-lista-items {
  display: flex; flex-direction: column; gap: 0.5rem;
  max-height: 320px; overflow-y: auto;
}
.selector-lista-item {
  display: flex; align-items: center; justify-content: space-between;
  width: 100%; padding: 0.75rem 1rem;
  background: var(--bg-card); border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md); color: var(--text-primary);
  font-size: 0.9rem; font-weight: 500; cursor: pointer; transition: all 0.2s ease;
}
.selector-lista-item:hover:not(:disabled) { background: var(--bg-card-hover); border-color: var(--border-glow); }
.selector-lista-item:disabled { opacity: 0.6; cursor: wait; }
.selector-lista-item svg { color: var(--text-muted); flex-shrink: 0; }
.selector-lista-nueva {
  border-style: dashed; color: var(--accent-gold); justify-content: center;
}
.selector-lista-loading-mini { font-size: 0.8rem; color: var(--text-muted); }
.selector-lista-error {
  margin-top: 0.5rem; color: var(--caro); font-size: 0.8rem; text-align: center;
}

/* ─── EMPTY STATE ─── */
.empty-state { display: flex; flex-direction: column; align-items: center; gap: 0.75rem; padding: 4rem 1rem; text-align: center; }
.empty-icon-wrap { width: 64px; height: 64px; border-radius: var(--radius-lg); background: var(--bg-card); border: 1px solid var(--border-subtle); display: flex; align-items: center; justify-content: center; color: var(--text-muted); }
.empty-state h3 { color: var(--text-primary); font-size: 1.1rem; font-weight: 600; margin: 0; }
.empty-state p  { color: var(--text-secondary); font-size: 0.85rem; margin: 0; }
.back-btn-text { margin-top: 0.75rem; padding: 0.625rem 1.25rem; background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); color: var(--text-secondary); font-size: 0.85rem; font-weight: 500; cursor: pointer; transition: all 0.25s ease; }
.back-btn-text:hover { background: var(--bg-card-hover); border-color: var(--border-glow); color: var(--text-primary); }

/* ─── STATS GRID (Mercado vs Histórico) ─── */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.625rem;
}

.stat-card {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.875rem 1rem;
  background: var(--bg-card);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  transition: all 0.25s ease;
}

.stat-card:hover {
  border-color: var(--border-glow);
  transform: translateY(-2px);
}

.stat-mercado-min {
  border-color: color-mix(in srgb, var(--barato) 20%, transparent);
  background: linear-gradient(135deg, color-mix(in srgb, var(--barato) 6%, transparent), var(--bg-card));
}
.stat-mercado-min:hover { border-color: color-mix(in srgb, var(--barato) 40%, transparent); }

.stat-mercado-max {
  border-color: color-mix(in srgb, var(--caro) 20%, transparent);
  background: linear-gradient(135deg, color-mix(in srgb, var(--caro) 6%, transparent), var(--bg-card));
}
.stat-mercado-max:hover { border-color: color-mix(in srgb, var(--caro) 40%, transparent); }

.stat-hist-min {
  border-color: color-mix(in srgb, var(--accent-blue) 20%, transparent);
  background: linear-gradient(135deg, color-mix(in srgb, var(--accent-blue) 6%, transparent), var(--bg-card));
}
.stat-hist-min:hover { border-color: color-mix(in srgb, var(--accent-blue) 40%, transparent); }

.stat-hist-max {
  border-color: color-mix(in srgb, var(--accion-texto) 20%, transparent);
  background: linear-gradient(135deg, color-mix(in srgb, var(--accion-texto) 6%, transparent), var(--bg-card));
}
.stat-hist-max:hover { border-color: color-mix(in srgb, var(--accion-texto) 40%, transparent); }

.stat-card-label {
  font-size: 0.68rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
}

.stat-card-value {
  font-size: 1.1rem;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.stat-mercado-min .stat-card-value { color: var(--barato); }
.stat-mercado-max .stat-card-value { color: var(--caro); }
.stat-hist-min .stat-card-value { color: #60a5fa; }
.stat-hist-max .stat-card-value { color: var(--accent-gold); }

.stat-card-meta {
  font-size: 0.7rem;
  color: var(--text-muted);
}

@media (max-width: 480px) {
  .stats-grid { gap: 0.5rem; }
  .stat-card { padding: 0.75rem; }
  .stat-card-value { font-size: 1rem; }
}

@media (max-width: 480px) {
  .page-content { padding: 1rem; }
  .detalle-card { padding: 1.25rem; }
  .detalle-precio { font-size: 1.6rem; }
  .page-subtitle { max-width: 200px; }
  .historial-stats { gap: 0.5rem; }
  .historial-header-row { flex-wrap: wrap; }
  .historial-link-btn { font-size: 0.68rem; padding: 0.3rem 0.6rem; }
  .same-name-stats { gap: 0.5rem; }
  .detalle-img { max-width: 200px; max-height: 180px; }
}

@media (max-width: 360px) {
  .detalle-precio { font-size: 1.35rem; }
  .detalle-precio-wrap { gap: 0.5rem; }
  .variacion-badge { font-size: 0.65rem; padding: 0.15rem 0.45rem; }
}
/* ─── MODAL BASE ─── */
.modal-overlay {
  position: fixed; inset: 0; z-index: 999;
  background: rgba(0,0,0,0.6); backdrop-filter: blur(8px);
  display: flex; align-items: center; justify-content: center; padding: 1.5rem;
}
.modal-card {
  background: var(--bg-card);
  backdrop-filter: blur(20px);
  border: 1px solid var(--border-glow);
  border-radius: 20px; padding: 1.5rem; width: 100%; max-width: 360px;
  display: flex; flex-direction: column; gap: 1rem;
}
.modal-title { color: var(--text-primary); font-size: 1.05rem; font-weight: 700; margin: 0; }
.modal-actions { display: flex; gap: 0.75rem; margin-top: 0.25rem; }
.modal-btn-cancel {
  flex: 1; padding: 0.75rem; border-radius: 12px;
  background: var(--bg-card); border: 1px solid var(--border-subtle);
  color: var(--text-secondary); font-size: 0.9rem; cursor: pointer;
}
.modal-btn-confirm {
  flex: 1; padding: 0.75rem; border-radius: 12px;
  background: var(--accent-gold-dim); border: 1px solid var(--border-glow);
  color: var(--accent-gold); font-size: 0.9rem; font-weight: 600; cursor: pointer; transition: all 0.2s;
}
.modal-btn-confirm:hover { background: var(--bg-card-hover); }

/* ══ Opción A: "Comparar" es la acción principal (lima sólido) ══ */
.compare-btn-detalle {
  background: var(--accion);
  border-color: transparent;
  color: var(--accion-sobre);
  font-weight: 700;
}
.compare-btn-detalle:hover:not(:disabled) {
  background: var(--accion);
  border-color: transparent;
  color: var(--accion-sobre);
  filter: brightness(1.05);
}
.compare-btn-detalle.added {
  background: var(--barato-dim);
  border-color: color-mix(in srgb, var(--barato) 35%, transparent);
  color: var(--barato);
}

/* ══ Detalle rediseñado (dic 2026) ══ */
.detalle-por-unidad {
  font-family: var(--font-precio);
  font-size: 0.8rem;
  color: var(--text-secondary);
  background: var(--surface-2);
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
}

/* Un solo comercio: una línea simple */
.solo-comercio {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  margin: 0;
  padding: 0.75rem 0.9rem;
  border-radius: var(--radius-md);
  background: var(--surface-2);
  color: var(--text-secondary);
  font-size: 0.85rem;
  line-height: 1.45;
}
.solo-comercio svg { flex-shrink: 0; margin-top: 2px; }
.solo-comercio strong { color: var(--text-primary); font-weight: 600; }

.precio-oferta-hoy { color: var(--oferta) !important; }

/* Similares por precio/kg */
.similares-section {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  scroll-margin-top: 1rem;
}
.similares-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem;
}
.similares-titulo { margin: 0; font-size: 1.15rem; font-weight: 700; color: var(--text-primary); }
.similares-ver-todos {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--accion-texto);
  text-decoration: none;
}
.similares-vacio { margin: 0; font-size: 0.85rem; color: var(--text-muted); }
.similares-lista {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}
.similar-item {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.6rem 0.75rem;
  border-radius: var(--radius-md);
  background: var(--surface-2);
  border: 1px solid transparent;
  cursor: pointer;
  transition: transform var(--dur-rapida) var(--ease-rebote), border-color 0.2s ease;
}
.similar-item:hover { border-color: var(--border-subtle); }
.similar-item:active { transform: scale(0.985); }
.similar-item.es-este {
  cursor: default;
  border-color: var(--border-focus);
  background: color-mix(in srgb, var(--accion) 8%, var(--surface-2));
}
.similar-item.es-mejor .similar-unidad { color: var(--barato); font-weight: 600; }
.similar-pos {
  width: 1.5rem;
  flex-shrink: 0;
  font-family: var(--font-precio);
  font-size: 0.8rem;
  color: var(--text-muted);
  text-align: center;
}
.similar-info { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.similar-nombre {
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.similar-meta { font-size: 0.72rem; color: var(--text-muted); }
.similar-precios { display: flex; flex-direction: column; align-items: flex-end; flex-shrink: 0; }
/* Arriba y grande: el precio del comercio; abajo y chico: por kg */
.similar-precio {
  font-family: var(--font-precio);
  font-size: 1rem;
  color: var(--text-primary);
}
.similar-precio small { font-size: 0.72rem; color: var(--text-secondary); }
.similar-unidad {
  font-family: var(--font-precio);
  font-size: 0.75rem;
  color: var(--text-muted);
}
.similar-rol {
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--text-muted);
}
.similar-item.es-mejor .similar-rol { color: var(--barato); }
.similar-item.es-caro .similar-rol { color: var(--caro); }
.similar-precio.es-oferta { color: var(--oferta); }

/* Oferta vs. más barato: etiquetas distintas */
.similar-etiquetas { display: flex; flex-wrap: wrap; align-items: center; gap: 0.35rem; }
.similar-oferta {
  font-size: 0.62rem;
  font-weight: 700;
  padding: 0.05rem 0.45rem;
  border-radius: 999px;
  color: var(--oferta);
  background: var(--oferta-dim);
  line-height: 1.3;
}
.similar-tachado {
  font-family: var(--font-precio);
  font-size: 0.7rem;
  color: var(--text-muted);
}
</style>