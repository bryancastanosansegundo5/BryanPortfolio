import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: { alias: { '@shared': resolve(__dirname, 'src/shared') } },
  define: { __VERSION__: JSON.stringify('1.19.13') },
  build: { outDir: resolve(__dirname, '../../public/demos/checkagent'), emptyOutDir: true }
})
