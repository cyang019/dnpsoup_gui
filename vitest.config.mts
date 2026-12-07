import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  test: {
    include: ['tests/**/*.test.ts'],
    // Main-process tests need Node; renderer tests opt into jsdom per file.
    environment: 'node'
  }
})
