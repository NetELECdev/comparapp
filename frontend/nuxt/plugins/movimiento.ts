/**
 * plugins/movimiento.ts (se registra también en el servidor para el SSG; la lógica corre solo en el navegador)
 * Directivas de movimiento inspiradas en Bruma:
 *
 *   v-revelar        → la tarjeta entra (sube y aparece) cuando llega a la pantalla.
 *   v-revelar="i"    → con un retraso escalonado según el índice i.
 *   v-tilt           → se inclina un poco hacia el mouse (solo con mouse, no en el celular).
 *
 * Con "reducir movimiento" no se oculta nada ni se inclina.
 */

const menosMovimiento = () => typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches
const conMouse = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches

let observador: IntersectionObserver | null = null

function mostrar(el: HTMLElement) {
  const indice = Number(el.dataset.revelarIndice || 0)
  el.style.transitionDelay = `${(indice % 8) * 55}ms`
  el.classList.add('revelar-visible')
  el.classList.remove('revelar-oculto')
  // Al terminar se quitan las clases para que vuelvan las transiciones propias (hover, etc.)
  window.setTimeout(() => {
    el.classList.remove('revelar-visible')
    el.style.transitionDelay = ''
  }, 1000 + (indice % 8) * 55)
}

function getObservador() {
  if (observador) return observador
  observador = new IntersectionObserver((entradas) => {
    for (const e of entradas) {
      if (e.isIntersecting) {
        observador!.unobserve(e.target)
        mostrar(e.target as HTMLElement)
      }
    }
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 })
  return observador
}

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.directive('revelar', {
    getSSRProps: () => ({}),
    mounted(el: HTMLElement, binding) {
      if (menosMovimiento() || typeof IntersectionObserver === 'undefined') return
      el.dataset.revelarIndice = String(binding.value ?? 0)
      // Lo que ya está a la vista al cargar no se oculta (evita el parpadeo)
      const r = el.getBoundingClientRect()
      if (r.top < window.innerHeight && r.bottom > 0 && r.right > 0 && r.left < window.innerWidth) {
        // Igual entra escalonado, pero sin esconderlo antes de pintar
        return
      }
      el.classList.add('revelar-oculto')
      getObservador().observe(el)
    },
    unmounted(el: HTMLElement) {
      observador?.unobserve(el)
    },
  })

  nuxtApp.vueApp.directive('tilt', {
    getSSRProps: () => ({}),
    mounted(el: HTMLElement, binding) {
      if (menosMovimiento() || !conMouse()) return
      const max = Number(binding.value ?? 6) // grados
      el.classList.add('tilt-activo')
      const mover = (ev: PointerEvent) => {
        const r = el.getBoundingClientRect()
        const x = (ev.clientX - r.left) / r.width - 0.5
        const y = (ev.clientY - r.top) / r.height - 0.5
        el.style.transform = `perspective(700px) rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg) translateY(-2px)`
      }
      const salir = () => { el.style.transform = '' }
      el.addEventListener('pointermove', mover)
      el.addEventListener('pointerleave', salir)
      ;(el as any)._tilt = { mover, salir }
    },
    unmounted(el: HTMLElement) {
      const t = (el as any)._tilt
      if (!t) return
      el.removeEventListener('pointermove', t.mover)
      el.removeEventListener('pointerleave', t.salir)
    },
  })
})
