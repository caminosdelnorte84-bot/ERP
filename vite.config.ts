import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

import { cloudflare } from "@cloudflare/vite-plugin";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), cloudflare()],
  server: {
    port: 2026,
    watch: {
      // RegExp (no glob): casa contra la ruta absoluta del evento en Windows/POSIX.
      // El glob relativo '.wrangler/**' no casaba y Vite seguía viendo las
      // escrituras del trace-store de Miniflare -> full-reload en loop.
      ignored: [/.wrangler[\\/]/],
    },
  },
})
