/**
 * composables/useSesion.ts
 * Renovación automática del token de sesión.
 *
 * El access_token de Supabase vence a la hora. Antes la app no lo renovaba,
 * así que la sesión "se cortaba sola" cada hora (sobre todo en la PWA).
 * Ahora, junto al access_token, comparapp_user guarda el refresh_token, y con
 * él se pide un token nuevo directo a Supabase Auth (no pasa por Render, así
 * que funciona aunque el backend esté dormido).
 *
 * Quién la usa:
 *  - plugins/sesion.client.ts → renueva al abrir la app, al volver a primer
 *    plano y un rato antes de que venza. Como reescribe comparapp_user, todas
 *    las páginas que leen el token de localStorage reciben el nuevo sin cambios.
 *  - composables/useApi.ts → antes de cada llamada y, si igual llega un 401,
 *    fuerza una renovación y reintenta una vez.
 */
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './useSupabaseAuth'

const CLAVE = 'comparapp_user'
// Se renueva cuando faltan menos de 5 minutos para que venza
export const MARGEN_RENOVACION_SEG = 5 * 60

function leerUsuario(): any | null {
  try {
    const s = localStorage.getItem(CLAVE)
    return s ? JSON.parse(s) : null
  } catch {
    return null
  }
}

export function tokenGuardado(): string {
  if (typeof window === 'undefined') return ''
  return leerUsuario()?.access_token || ''
}

/** Segundos (epoch) en que vence el JWT, o null si no se puede leer. */
export function vencimientoToken(token: string): number | null {
  try {
    let b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    b64 += '='.repeat((4 - (b64.length % 4)) % 4)
    const exp = JSON.parse(atob(b64)).exp
    return typeof exp === 'number' ? exp : null
  } catch {
    return null
  }
}

let enCurso: Promise<string> | null = null

/**
 * Devuelve un access_token vigente, renovándolo si está por vencer
 * (o siempre, con forzar=true). Si no se puede renovar (no hay refresh_token,
 * sin internet, refresh revocado) devuelve el token guardado tal cual, y el
 * manejo de 401 que ya tiene cada pantalla se encarga de mandar al login.
 * Varias llamadas simultáneas comparten una sola renovación.
 */
export function renovarSesion(forzar = false): Promise<string> {
  if (typeof window === 'undefined') return Promise.resolve('')
  if (enCurso) return enCurso

  enCurso = (async () => {
    const u = leerUsuario()
    if (!u?.access_token) return ''

    const exp = vencimientoToken(u.access_token)
    const ahora = Date.now() / 1000
    if (!forzar && exp && exp - ahora > MARGEN_RENOVACION_SEG) return u.access_token
    if (!u.refresh_token) return u.access_token

    try {
      const ctrl = new AbortController()
      const corte = setTimeout(() => ctrl.abort(), 8000)
      const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: u.refresh_token }),
        signal: ctrl.signal
      }).finally(() => clearTimeout(corte))
      if (!res.ok) return u.access_token
      const data = await res.json()
      if (!data?.access_token) return u.access_token

      // Mientras tanto pudo cerrarse la sesión o entrar otra persona (otra pestaña):
      // solo se guarda si sigue siendo el mismo usuario.
      const actual = leerUsuario()
      if (!actual || actual.id !== u.id) return actual?.access_token || ''
      actual.access_token = data.access_token
      if (data.refresh_token) actual.refresh_token = data.refresh_token
      localStorage.setItem(CLAVE, JSON.stringify(actual))
      return data.access_token as string
    } catch {
      return u.access_token
    }
  })().finally(() => {
    enCurso = null
  })

  return enCurso
}
