import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': 'http://localhost:5000',
      '/admin': 'http://localhost:5000', // admin dashboard served by the backend (/admin, /admin.js, /admin.css)
    },
  },
})
