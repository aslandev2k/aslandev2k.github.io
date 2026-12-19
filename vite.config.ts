import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  build: isSsrBuild
    ? {}
    : {
        rolldownOptions: {
          input: {
            main: resolve(import.meta.dirname, 'index.html'),
            demos: resolve(import.meta.dirname, 'demos/index.html'),
            'product-go': resolve(import.meta.dirname, 'demos/product-go/index.html'),
            'speedrun-english': resolve(import.meta.dirname, 'demos/speedrun-english/index.html'),
          },
        },
      },
  test: { environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}'] },
}))
