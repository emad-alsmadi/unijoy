import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import postcss from 'postcss'

export default defineConfig({
  plugins: [react()],
  css: {
    postcss: postcss([
      require('tailwindcss'),
      require('autoprefixer'),
    ]),
  },
  resolve: {
    alias: {
      '@': '/src',
    },
  },
})