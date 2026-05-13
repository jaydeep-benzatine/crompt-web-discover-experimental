import { defineConfig } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] })
  ],
  server: {
    proxy: {
      '/categories': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
      },
      '/stories': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
      },
      '/search': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
      },
    },
  },
})
