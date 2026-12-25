import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
globalThis.document = { createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, style: {} }) }
globalThis.window = globalThis; globalThis.self = globalThis
const T = new URL('../game/node_modules/three/', import.meta.url).pathname
export const THREE = await import(pathToFileURL(T + 'build/three.module.js'))
const { FBXLoader } = await import(pathToFileURL(T + 'examples/jsm/loaders/FBXLoader.js'))
export const load = f => { const b = readFileSync(f); const w = console.warn; console.warn = () => {}; try { return new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), '') } finally { console.warn = w } }
