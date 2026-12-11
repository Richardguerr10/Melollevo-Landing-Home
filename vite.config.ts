import { fileURLToPath, URL } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// En desarrollo /api se redirige al backend (por defecto el stack local de
// Melollevo en :93) para que las cookies de sesión sean del mismo origen.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const proxyTarget = env.VITE_DEV_PROXY_TARGET || 'http://localhost:93'

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      host: '0.0.0.0',
      port: 5174,
      proxy: {
        '/api': { target: proxyTarget, changeOrigin: true, ws: true },
        '/connection': { target: proxyTarget, changeOrigin: true, ws: true },
      },
    },
    // La landing se publica en /home/ (el logo del front principal enlaza ahí).
    base: env.VITE_PUBLIC_URL || '/home/',
  }
})
