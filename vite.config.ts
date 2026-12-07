import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // GitHub Pages project site; applies to assets, dynamic imports and workers.
  base: '/G15_Programacao_Dinamica_PA-26.2/',
  plugins: [react()],
})
