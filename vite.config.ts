import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    exclude: ['@xenova/transformers', '@vladmandic/face-api'],
  },
  worker: {
    format: 'es',
  },
})
