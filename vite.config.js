import process from 'node:process'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { apiProxyPlugin } from './vite.api-proxy.js'

// https://vite.dev/config/
// Keep this an object export: vitest.config.js merges it with mergeConfig.
export default defineConfig({
  // Public path the app is served from. `/` everywhere except the GitHub Pages
  // demo, which sets PAGES_BASE=/<repository>/ (see .github/workflows).
  base: process.env.PAGES_BASE || '/',
  plugins: [react(), tailwindcss(), apiProxyPlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
