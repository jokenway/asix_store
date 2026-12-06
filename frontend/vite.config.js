/* global process */
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Semua request ke /api diteruskan ke backend Spring Boot (port 8081),
// jadi browser tidak perlu berurusan dengan CORS saat development.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.VITE_BACKEND_URL || 'http://localhost:8081',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
