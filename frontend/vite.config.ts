import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // Forces Vite to look for exactly ONE copy of react and react-dom
    dedupe: ['react', 'react-dom'],
  },
})
