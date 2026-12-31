import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Sends /api/... calls from the React app (port 5173) to the Express server (port 5000)
    proxy: { '/api': 'http://localhost:5000' },
  },
})
