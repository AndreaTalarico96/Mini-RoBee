import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },
  css: ['~/assets/css/main.css'],
  vite: {
    plugins: [tailwindcss()],
  },
  app: {
    head: {
      title: 'mini RoBee – dashboard',
      htmlAttrs: { lang: 'it' },
      meta: [
        { name: 'description', content: 'Dashboard di telemetria per un robot simulato in ROS2, comandabile da un agente LLM.' },
      ],
    },
  },
  runtimeConfig: {
    public: {
      // Vuoto = modalità demo (dati simulati nel browser).
      // Esempio live: ws://localhost:8000/ws
      telemetryWsUrl: '',
    },
  },
})
