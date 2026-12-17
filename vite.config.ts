import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  // The Talus demo's chunk is mostly three.js. It is lazy-loaded on /talus only.
  build: { chunkSizeWarningLimit: 650 },
})
