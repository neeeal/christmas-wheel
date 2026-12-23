export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  css: ['~/assets/main.css'],
  app: { head: {
    title: 'Merry Christmas Spin the Wheel',
    meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
    link: [{ rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Great+Vibes&family=Merriweather:wght@400;700&family=Mountains+of+Christmas:wght@700&family=Playfair+Display:wght@500;700&family=Quicksand:wght@500;700&display=swap' }]
  } },
  vite: {
    plugins: [{
      name: 'nuxt:external-unctx-helper',
      enforce: 'pre',
      applyToEnvironment: (environment) => environment.name === 'ssr',
      resolveId(id) {
        if (/[\\/]unctx[\\/]dist[\\/]index\.mjs$/.test(id)) {
          return { id, external: 'absolute' }
        }
      }
    }]
  }
})
