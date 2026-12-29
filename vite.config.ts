import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { host: true }, // telefondan aynı Wi-Fi üzerinden test için
  // Firebase SDK tek başına ~450 KB (gzip ~150 KB); bu boyut beklenen.
  build: { chunkSizeWarningLimit: 700 },
})
