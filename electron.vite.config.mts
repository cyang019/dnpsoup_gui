import { readFileSync } from 'fs'
import { createRequire } from 'module'
import { dirname, resolve } from 'path'
import { fileURLToPath } from 'url'
import type { Plugin } from 'vite'
import { defineConfig } from 'electron-vite'
import vue from '@vitejs/plugin-vue'

const root = dirname(fileURLToPath(import.meta.url))

// Plotly 1.x's bundle only works as a classic script (it reads `this` as
// window), so index.html loads it as one and components use window.Plotly.
function plotlyClassicScript (): Plugin {
  const source = () => readFileSync(createRequire(import.meta.url).resolve('plotly.js-dist'))
  return {
    name: 'plotly-classic-script',
    configureServer (server) {
      server.middlewares.use('/plotly.js', (_request, response) => {
        response.setHeader('Content-Type', 'text/javascript')
        response.end(source())
      })
    },
    generateBundle () {
      this.emitFile({ type: 'asset', fileName: 'plotly.js', source: source() })
    }
  }
}

export default defineConfig({
  main: {
    build: {
      rollupOptions: { input: resolve(root, 'src/main/index.ts') }
    }
  },
  preload: {
    build: {
      // A sandboxed preload script must be CommonJS.
      rollupOptions: {
        input: resolve(root, 'src/preload/index.ts'),
        output: { format: 'cjs', entryFileNames: '[name].js' }
      }
    }
  },
  renderer: {
    root: resolve(root, 'src/renderer'),
    build: {
      rollupOptions: { input: resolve(root, 'src/renderer/index.html') }
    },
    plugins: [vue(), plotlyClassicScript()]
  }
})
