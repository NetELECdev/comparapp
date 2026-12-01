/**
 * composables/useVueloComparar.ts
 * Al agregar un producto para comparar, su foto "vuela" en arco hasta el
 * boton central "Comparar" del menu inferior y el contador sube.
 * (Idea tomada de Bruma: la taza que vuela al pedido.)
 *
 * Uso:
 *   const { volar, refrescarCantidad, cantidadComparar } = useVueloComparar()
 *   volar(imgElement)   // despues de guardar en localStorage
 */

const STORAGE_KEY = 'comparapp_comparacion'

// Estado global compartido (menu inferior + paginas)
const cantidadComparar = ref(0)
const pulso = ref(0) // cambia en cada llegada: el menu lo usa para rebotar

function leerCantidad(): number {
  if (!import.meta.client) return 0
  try {
    const lista = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(lista) ? lista.length : 0
  } catch {
    return 0
  }
}

function prefiereMenosMovimiento(): boolean {
  return import.meta.client && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// Punto de una curva cuadratica (inicio, control, fin)
function bezier(t: number, a: number, c: number, b: number) {
  const u = 1 - t
  return u * u * a + 2 * u * t * c + t * t * b
}

// Aceleracion suave: arranca lento, llega rapido (como algo que cae en la bolsa)
function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

export function useVueloComparar() {
  function refrescarCantidad() {
    cantidadComparar.value = leerCantidad()
  }

  function llegar() {
    refrescarCantidad()
    pulso.value++
  }

  /**
   * Hace volar una copia de `origen` (normalmente la <img> del producto)
   * hasta el elemento marcado con data-destino-vuelo.
   */
  function volar(origen: HTMLElement | null | undefined) {
    if (!import.meta.client) return
    const destino = document.querySelector<HTMLElement>('[data-destino-vuelo]')

    // Sin origen, sin destino visible o con "reducir movimiento": solo sube el contador
    if (!origen || !destino || prefiereMenosMovimiento() || typeof origen.animate !== 'function') {
      llegar()
      return
    }

    const r0 = origen.getBoundingClientRect()
    const r1 = destino.getBoundingClientRect()
    const tam = Math.min(Math.max(r0.width, 40), 72)

    // Clon fijo encima de todo
    const clon = document.createElement('div')
    clon.setAttribute('aria-hidden', 'true')
    clon.className = 'vuelo-comparar'
    const src = origen instanceof HTMLImageElement ? origen.currentSrc || origen.src : ''
    if (src) clon.style.backgroundImage = `url("${src}")`
    Object.assign(clon.style, {
      width: `${tam}px`,
      height: `${tam}px`,
      left: '0px',
      top: '0px',
    })
    document.body.appendChild(clon)

    // Centros
    const x0 = r0.left + r0.width / 2 - tam / 2
    const y0 = r0.top + r0.height / 2 - tam / 2
    const x1 = r1.left + r1.width / 2 - tam / 2
    const y1 = r1.top + r1.height / 2 - tam / 2
    // Punto de control: arriba del tramo, para que haga arco
    const cx = (x0 + x1) / 2
    const cy = Math.min(y0, y1) - 140

    const pasos = 24
    const frames: Keyframe[] = []
    for (let i = 0; i <= pasos; i++) {
      const t = easeInOutCubic(i / pasos)
      const x = bezier(t, x0, cx, x1)
      const y = bezier(t, y0, cy, y1)
      const escala = 1 - 0.7 * t
      const giro = -14 * t
      frames.push({
        transform: `translate(${x}px, ${y}px) scale(${escala}) rotate(${giro}deg)`,
        opacity: i === pasos ? 0.4 : 1,
      })
    }

    const DURACION = 650
    const anim = clon.animate(frames, { duration: DURACION, easing: 'linear', fill: 'forwards' })
    let terminado = false
    const terminar = () => {
      if (terminado) return
      terminado = true
      clon.remove()
      llegar()
    }
    anim.onfinish = terminar
    anim.oncancel = terminar
    // Respaldo: si la pestaña queda en segundo plano la animacion se pausa;
    // el contador igual tiene que subir.
    setTimeout(terminar, DURACION + 250)
  }

  return { cantidadComparar, pulso, volar, refrescarCantidad }
}
