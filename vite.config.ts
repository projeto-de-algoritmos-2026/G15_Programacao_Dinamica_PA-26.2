import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Site de projeto no GitHub Pages; a base se aplica aos recursos estáticos, às importações dinâmicas e aos workers.
  base: '/G15_Programacao_Dinamica_PA-26.2/',
  plugins: [react()],
})
