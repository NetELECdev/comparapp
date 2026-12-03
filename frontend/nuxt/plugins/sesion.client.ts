/**
 * plugins/sesion.client.ts (solo navegador)
 * Mantiene viva la sesión: renueva el token al abrir la app, al volver a
 * primer plano (en el celular los timers se pausan en segundo plano) y unos
 * minutos antes de que venza. Ver composables/useSesion.ts.
 */
import { renovarSesion, tokenGuardado, vencimientoToken, MARGEN_RENOVACION_SEG } from '~/composables/useSesion'

export default defineNuxtPlugin(async () => {
  let timer: ReturnType<typeof setTimeout> | null = null

  function programar() {
    if (timer) clearTimeout(timer)
    timer = null
    const exp = vencimientoToken(tokenGuardado())
    // Sin sesión todavía (ej. va a loguearse en esta pestaña): volver a mirar
    // en 5 min; no hace ninguna llamada mientras no haya token.
    if (!exp) {
      timer = setTimeout(revisar, 5 * 60 * 1000)
      return
    }
    // Despertar un poco antes del margen; mínimo 30 s, máximo 1 h
    const seg = exp - Date.now() / 1000 - MARGEN_RENOVACION_SEG + 10
    timer = setTimeout(revisar, Math.min(Math.max(seg, 30), 3600) * 1000)
  }

  async function revisar() {
    await renovarSesion()
    programar()
  }

  // Al abrir la app esperamos la renovación (solo hay red si el token está por
  // vencer) para que las primeras llamadas de la página ya salgan con token vigente.
  await Promise.race([renovarSesion(), new Promise((r) => setTimeout(r, 4000))])
  programar()

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') revisar()
  })
  window.addEventListener('online', revisar)
  // Login o logout en otra pestaña
  window.addEventListener('storage', (e) => {
    if (e.key === 'comparapp_user') programar()
  })
})
