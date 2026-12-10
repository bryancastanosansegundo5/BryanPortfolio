import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: { alias: { '@shared': resolve(import.meta.dirname, 'src/shared') } },
  define: { __VERSION__: JSON.stringify('demo web') },
  build: { outDir: resolve(import.meta.dirname, '../../public/demos/publicador'), emptyOutDir: true }
})
