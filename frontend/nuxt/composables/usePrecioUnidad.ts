/**
 * composables/usePrecioUnidad.ts
 * Precio normalizado por kg, litro o metro, para comparar productos de distinto tamaño.
 *
 * Usa cantidad_prod + unidad_prod. Si la unidad es "Unidad" (o no se entiende),
 * intenta leer el tamaño del nombre ("Yerba 500g", "Aceite x 1,5 l").
 *
 *   const { porUnidad } = usePrecioUnidad()
 *   porUnidad(producto, precio)  // → { valor: 3998, base: 'kg' } | null
 */

export type BaseUnidad = 'kg' | 'L' | 'm'

export interface PrecioUnidad {
  valor: number
  base: BaseUnidad
}

interface ProductoTamano {
  nombre_prod?: string | null
  cantidad_prod?: number | string | null
  unidad_prod?: string | null
}

// unidad escrita → [base, factor para pasar a la base]
function convertir(unidad: string): [BaseUnidad, number] | null {
  const u = unidad
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/\./g, '').trim()
  if (/^(g|gr|grs|gramo|gramos)$/.test(u)) return ['kg', 1 / 1000]
  if (/^(kg|kgs|kilo|kilos|kilogramo|kilogramos)$/.test(u)) return ['kg', 1]
  if (/^(ml|cc|cm3|mililitro|mililitros)$/.test(u)) return ['L', 1 / 1000]
  if (/^(l|lt|lts|litro|litros)$/.test(u)) return ['L', 1]
  if (/^(cm|centimetro|centimetros)$/.test(u)) return ['m', 1 / 100]
  if (/^(m|mt|mts|metro|metros)$/.test(u)) return ['m', 1]
  return null
}

const TAMANO_EN_NOMBRE = /(\d+(?:[.,]\d+)?)\s*(kg|kgs|kilos?|grs?|gramos?|g|ml|cc|lts?|litros?|l)\b/i

// Tamaños fuera de este rango son errores de carga (ej. "500500 Grs" → 500 kg)
function razonable(cantidadBase: number, base: BaseUnidad) {
  if (base === 'm') return cantidadBase > 0 && cantidadBase <= 1000
  return cantidadBase >= 0.005 && cantidadBase <= 30
}

/** Tamaño del producto en su unidad base (kg, L o m), o null si no se sabe. */
export function tamanoBase(p: ProductoTamano): { cantidad: number; base: BaseUnidad } | null {
  const cant = Number(p.cantidad_prod)
  const conv = p.unidad_prod ? convertir(p.unidad_prod) : null
  if (conv && cant > 0) {
    const c = cant * conv[1]
    return razonable(c, conv[0]) ? { cantidad: c, base: conv[0] } : null
  }

  // "1 Unidad" u otra unidad: buscar el tamaño en el nombre
  const m = (p.nombre_prod || '').match(TAMANO_EN_NOMBRE)
  if (m) {
    const n = Number(m[1].replace(',', '.'))
    const c = convertir(m[2])
    if (c && n > 0 && razonable(n * c[1], c[0])) return { cantidad: n * c[1], base: c[0] }
  }
  return null
}

/** Tamaño corto para mostrar: "500 g", "1 kg", "1,5 L", "750 ml". '' si no se sabe. */
export function tamanoTexto(p: ProductoTamano): string {
  const t = tamanoBase(p)
  if (!t) return ''
  const num = (n: number) => Number(n.toFixed(2)).toLocaleString('es-AR')
  if (t.base === 'kg') return t.cantidad < 1 ? `${num(t.cantidad * 1000)} g` : `${num(t.cantidad)} kg`
  if (t.base === 'L') return t.cantidad < 1 ? `${num(t.cantidad * 1000)} ml` : `${num(t.cantidad)} L`
  return t.cantidad < 1 ? `${num(t.cantidad * 100)} cm` : `${num(t.cantidad)} m`
}

export function usePrecioUnidad() {
  function porUnidad(p: ProductoTamano, precio: number | string | null | undefined): PrecioUnidad | null {
    const pr = Number(precio)
    if (!pr || pr <= 0) return null
    const t = tamanoBase(p)
    if (!t || t.cantidad <= 0) return null
    return { valor: Math.round(pr / t.cantidad), base: t.base }
  }

  function formatoPorUnidad(pu: PrecioUnidad | null): string {
    if (!pu) return ''
    return `$${pu.valor.toLocaleString('es-AR')}/${pu.base}`
  }

  return { porUnidad, formatoPorUnidad, tamanoBase, tamanoTexto }
}
