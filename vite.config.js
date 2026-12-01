import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { tanstackRouter } from '@tanstack/router-plugin/vite'

export default defineConfig({
  base: '/Figma-ADMIN/',
  plugins: [
    tanstackRouter({ target: 'react', disableTypes: true, generatedRouteTree: './src/routeTree.gen.js' }),
    react(),
  ],
})