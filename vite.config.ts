import './src/sources.ts' // Reject invalid source mappings before bundling.
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Only the local Vite server needs a target. Embedded builds always use same-origin URLs.
const target = new URL(process.env.ZOT_DEV_TARGET || 'http://127.0.0.1:5000')
if (!['http:', 'https:'].includes(target.protocol) || target.username || target.password ||
    target.pathname !== '/' || target.search || target.hash) {
  throw new Error('ZOT_DEV_TARGET must be an HTTP(S) origin without credentials or a path')
}
const proxy = {
  '^/v2/(_catalog|_zot/ext/(mgmt|search))(\\?|$)': {
    target: target.origin,
    changeOrigin: true,
  },
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    outDir: 'build',
    assetsDir: 'zot-glaze-ui-assets',
    license: { fileName: 'THIRD-PARTY.md' },
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules\/(react|react-dom|scheduler)\//, priority: 10 },
            { name: 'base-ui', test: /node_modules\/@base-ui\// },
          ],
        },
      },
    },
  },
  server: { host: '127.0.0.1', port: 5180, strictPort: true, proxy },
  preview: { host: '127.0.0.1', port: 4180, strictPort: true, proxy },
})
