export default defineNuxtConfig({
  compatibilityDate: '2024-04-03',
  modules: ['@vite-pwa/nuxt'],
  routeRules: {
    '/': { redirect: '/intro' }
  },
  app: {
    head: {
      title: 'ComparApp - Compara y Ahorra',
      htmlAttrs: { lang: 'es' },
      // Aplica el tema guardado ANTES de que cargue Vue (evita destello y desfasaje SSG).
      // Misma logica que useTema.inicializar(): guardado -> sistema -> dark
      script: [
        {
          innerHTML: "(function(){try{var t=localStorage.getItem('comparapp_tema');if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}document.documentElement.setAttribute('data-tema',t)}catch(e){document.documentElement.setAttribute('data-tema','dark')}})();"
        }
      ],
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        // OG por defecto (las páginas de comercio lo pisan con su propio contenido)
        { property: 'og:site_name', content: 'ComparApp' },
        { property: 'og:type', content: 'website' },
        { property: 'og:title', content: 'ComparApp - Compara y Ahorra' },
        { property: 'og:description', content: 'Compará precios de tus comercios y ahorrá en cada compra.' },
        { property: 'og:image', content: 'https://compar-app.netlify.app/images/capp3D_elec.png' },
        { name: 'twitter:card', content: 'summary_large_image' }
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=DM+Mono:wght@400;500&family=Fraunces:ital,opsz,wght@0,9..144,500..800;1,9..144,500..800&display=swap' }
      ]
    }
  },
  css: [
    '~/assets/css/glass.css',
    '~/assets/css/tokens.css',
    '~/assets/css/components.css'
  ],
  runtimeConfig: {
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE ?? 'http://localhost:8000/api/v1'
    }
  },
  nitro: {
    preset: 'static',
    prerender: {
      crawlLinks: false,
      routes: ['/'],
      ignore: ['/terms', '/components']
    },
    devProxy: {
      '/api/': {
        target: 'http://localhost:8000/api/v1',
        changeOrigin: true,
        prependPath: true
      }
    }
  },
  // En el build de producción, trae la lista de comercios y agrega una ruta
  // /c/{id_comer} por cada uno, para que cada página de comercio se prerenderice
  // con su propio OG (tarjeta linda al compartir en WhatsApp/Facebook).
  // Requiere que NUXT_PUBLIC_API_BASE apunte al backend de Render en Netlify.
  hooks: {
    async 'nitro:config'(nitroConfig) {
      if (nitroConfig.dev) return
      try {
        const apiBase = process.env.NUXT_PUBLIC_API_BASE ?? 'http://localhost:8000/api/v1'
        const res = await fetch(`${apiBase}/comercios`)
        const data = await res.json()
        const rutas = (data.results || [])
          .filter((c) => c && c.id_comer)
          .map((c) => `/c/${c.id_comer}`)
        nitroConfig.prerender = nitroConfig.prerender || {}
        nitroConfig.prerender.routes = [...(nitroConfig.prerender.routes || []), ...rutas]
        console.log(`[prerender] ${rutas.length} páginas de comercio agregadas`)
      } catch (e) {
        console.warn('[prerender] no se pudieron traer los comercios:', e?.message || e)
      }
    }
  },
  pwa: {
    registerType: 'autoUpdate',
    manifest: {
      name: 'ComparApp - Compara y Ahorra',
      short_name: 'ComparApp',
      description: 'Compará precios de tus comercios locales y ahorrá en cada compra.',
      lang: 'es-AR',
      theme_color: '#2B2885',
      background_color: '#0D0E12',
      display: 'standalone',
      orientation: 'portrait',
      id: '/dashboard',
      start_url: '/intro',
      icons: [
        { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/pwa-maskable-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
        { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },

      ]
    },
    workbox: {
      navigateFallback: undefined,
      globPatterns: ['**/*.{js,css,html,png,svg,ico,woff2}']
    },
    client: {
      installPrompt: true
    },
    devOptions: {
      enabled: true,
      type: 'module'
    }
  },
  devtools: { enabled: true }
})

