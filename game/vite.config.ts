import { defineConfig } from 'vite'
// Relative paths, so the same build works on GitHub Pages, a subfolder or any static host.
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 1000 } })
