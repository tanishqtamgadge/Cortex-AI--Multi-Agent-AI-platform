import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Production builds are served from /welcome/ inside the existing CortexAI Vercel app.
export default defineConfig({
  base: '/welcome/',
  plugins: [react()],
  server: { port: 5174, strictPort: true },
  preview: { port: 4174, strictPort: true },
  build: { target: 'es2022', sourcemap: false, cssCodeSplit: true },
})
