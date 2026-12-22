export default defineNuxtConfig({
  modules: [
    '@momo-framework/nuxt',
    '@momo-framework/charts/nuxt',
    '@momo-framework/maps/nuxt',
    '@momo-framework/markdown/nuxt',
    '@momo-framework/media/nuxt',
    '@momo-framework/phone/nuxt',
    '@momo-framework/qrcode/nuxt',
  ],
  telemetry: false,
  compatibilityDate: '2026-12-01',
})
