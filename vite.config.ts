import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Heavy map vendor — split out so the main bundle stays lean
          if (id.includes('leaflet') || id.includes('react-leaflet')) {
            return 'map-vendor';
          }
          // Core React ecosystem
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'react-vendor';
          }
          // Animation library
          if (id.includes('framer-motion')) {
            return 'motion-vendor';
          }
          // State / query
          if (id.includes('zustand') || id.includes('@tanstack')) {
            return 'state-vendor';
          }
          // Static venue data — large module-scope objects pulled in by useDynamicPlans
          // Keeps the critical path (App.tsx → splash → MainFeedScreen.home) leaner
          if (id.includes('/data/seedVenues') || id.includes('/data/curated/')) {
            return 'venues-data';
          }
        },
      },
    },
  },
})
