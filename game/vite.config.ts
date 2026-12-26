import { statSync } from 'node:fs'
import { defineConfig } from 'vite'
// The loading bar needs the size of the map: the server packs the file and only tells the packed size.
const size = (file: string) => { try { return statSync(new URL(file, import.meta.url)).size } catch { return 1e7 } }
// Relative paths, so the same build works on GitHub Pages, a subfolder or any static host.
export default defineConfig({ base: './', define: { MAP_SIZE: size('./public/world/city.json') }, build: { target: 'es2022', chunkSizeWarningLimit: 1000 } })
