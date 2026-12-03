// composables/useApi.ts
import { renovarSesion } from './useSesion'

export const useApi = () => {
  const config = useRuntimeConfig()
  const apiUrl = config.public.apiBase || 'http://localhost:8000/api/v1'

  const api = async <T = any>(
    endpoint: string,
    options: any = {}
  ): Promise<T> => {
    // Token de comparapp_user (guardado por login.vue / auth/callback.vue),
    // renovado antes si está por vencer (ver useSesion.ts)
    const token = typeof window !== 'undefined' ? await renovarSesion() : ''

    const path = endpoint.startsWith('/') ? endpoint : '/' + endpoint
    const url = `${apiUrl}${path}`

    const conToken = (t: string) => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...options.headers
      }
      if (t) headers['Authorization'] = `Bearer ${t}`
      return $fetch<T>(url, { ...options, headers })
    }

    try {
      return await conToken(token)
    } catch (err: any) {
      // 401 con sesión: el token pudo vencer igual (reloj del celular atrasado,
      // app suspendida). Forzamos una renovación y reintentamos una sola vez.
      const status = err?.status ?? err?.statusCode ?? err?.response?.status
      if (status === 401 && token) {
        const nuevo = await renovarSesion(true)
        if (nuevo && nuevo !== token) return await conToken(nuevo)
      }
      throw err
    }
  }

  return { api, apiUrl }
}
