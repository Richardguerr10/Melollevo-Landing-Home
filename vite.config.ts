import { copyFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, URL } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

// S3 (alojamiento de sitio web estático) no tiene un objeto para /home/vehicles/<código>:
// responde su "documento de error". Copiar index.html como 404.html permite usar
// 404.html como ese documento y que el enrutador de la app resuelva la ruta.
const spaFallback = (): Plugin => ({
  name: 'mll-spa-404',
  apply: 'build',
  writeBundle(options) {
    const dir = options.dir
    if (!dir) return
    const index = join(dir, 'index.html')
    if (existsSync(index)) copyFileSync(index, join(dir, '404.html'))
  },
})

// En desarrollo /api se redirige al backend (por defecto el stack local de
// Melollevo en :93) para que las cookies de sesión sean del mismo origen.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const proxyTarget = env.VITE_DEV_PROXY_TARGET || 'http://localhost:93'
  // El formulario de Contáctanos lo atiende un servicio Go aparte (Melollevo_Go).
  // Con el stack de Docker, el nginx del front (93) ya lo envía a mll-go, cuyo puerto
  // no se publica. Solo si corres `go run ./cmd/mll api` usa http://localhost:8090.
  const contactTarget = env.VITE_CONTACT_API_TARGET || proxyTarget

  return {
    plugins: [react(), tailwindcss(), spaFallback()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      host: '0.0.0.0',
      port: 5174,
      // El orden importa: la regla más específica va antes que /api.
      proxy: {
        '/api/contact-messages': { target: contactTarget, changeOrigin: true },
        // Detalle, vistas, "me gusta" y preguntas: también los atiende el servicio Go.
        '/api/landing': { target: contactTarget, changeOrigin: true },
        '/api': { target: proxyTarget, changeOrigin: true, ws: true },
        '/connection': { target: proxyTarget, changeOrigin: true, ws: true },
      },
    },
    // La landing se publica en /home/ (el logo del front principal enlaza ahí).
    base: env.VITE_PUBLIC_URL || '/home/',
  }
})
