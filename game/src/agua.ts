import * as THREE from 'three'
import type { Batch } from './chunk'
import type { City } from './city'
import type { Front } from './fronts'
import { colour as tone, type P2 } from './granvia'
import { letters, turned, type House } from './parts'
import { L } from './textures'

/**
 * Museo de la Ciencia y el Agua, in the old water tanks of the city: a low square block with leaning walls, painted all around. The outline was
 * measured on the official aerial photograph, because the land registry does not have it in our map; heights and windows come from photographs.
 * The picture on the walls is our own: water, hills and plants in similar colours, not a copy of the real one. See FACTS.md.
 */
const N: P2 = [-418.7, 339.9], W: P2 = [-459.8, 382.1], S: P2 = [-430.4, 411.1], E: P2 = [-389.9, 368], H = 3.8, LEAN = 0.5, RIM = 3.1
const STONE = '#b9b2a8', DARK = '#1d2126'
/** The same corners at the foot of the walls, where they stand further out. */
const FOOT: P2[] = (() => { const p = [N, W, S, E], m: P2 = [(N[0] + S[0]) / 2, (N[1] + S[1]) / 2]; return p.map((q): P2 => { const l = Math.hypot(q[0] - m[0], q[1] - m[1]), k = 1 + (LEAN * 1.38) / l; return [m[0] + (q[0] - m[0]) * k, m[1] + (q[1] - m[1]) * k] }) })()

/** A flat shape on the leaning wall. s runs along the top edge; the wall gets longer towards the ground, so that the corners meet. */
function lean(g: Front, pts: P2[], c: string, off = 0, t: Batch = g.body) {
  const E = g.long, k = tone(c), n = g.row.normal(E / 2, 0), at = t.count, v = pts.map(q => new THREE.Vector2(q[0], q[1]))
  for (const [s, y] of pts) { const o = LEAN * (1 - y / H), a = -o + (s * (E + 2 * o)) / E, [x, z] = g.row.point(a, o + off, 0); t.vert(x, y, z, n[0] * 0.99, 0.13, n[1] * 0.99, k, 0.1, 0.1, L.plain) }
  for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(v, [])) { const up = (v[b].x - v[a].x) * (v[d].y - v[a].y) - (v[d].x - v[a].x) * (v[b].y - v[a].y) > 0; t.idx.push(at + a, at + (up ? b : d), at + (up ? d : b)) }
}
const mix = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()
/** From the ground up: deep colour, plants, meadow, hills, sky. Once for the water and once for the land. */
const WATER = ['#2c4a86', '#3a6cb4', '#4f92cf', '#4f8a72', '#7fb3dc'], LAND = ['#1f4a3c', '#2f6b4a', '#5f9a4c', '#3d6f6a', '#86a9c9']
/** The painted wall. green: how much land there is at the left and right end. doors: openings without paint. */
function mural(g: Front, green: [number, number], doors: [number, number][], seed: number) {
  const E = g.long, line = (i: number, s: number) => [0, 0.55, 1.15, 1.8, 2.45, RIM][i] + (i && i < 5 ? Math.sin(s * (0.31 + i * 0.07) + seed + i * 2.1) * 0.24 + Math.sin(s * 0.83 + i * 1.3 + seed) * 0.1 : 0)
  const cuts = [...new Set([...Array.from({ length: Math.ceil(E / 0.9) + 1 }, (_, i) => Math.min(E, i * 0.9)), ...doors.flat()])].sort((a, b) => a - b)
  for (let j = 0; j + 1 < cuts.length; j++) {
    const a = cuts[j], b = cuts[j + 1]; if (b - a < 1e-3) continue
    const m = (a + b) / 2, k = green[0] + (green[1] - green[0]) * (m / E), low = doors.some(d => m > d[0] && m < d[1]) ? 2.7 : 0
    for (let i = 0; i < 5; i++) { const q = [line(i, a), line(i, b), line(i + 1, b), line(i + 1, a)].map(y => Math.max(low, y)); if (Math.max(q[2], q[3]) - low > 0.01) lean(g, [[a, q[0]], [b, q[1]], [b, q[2]], [a, q[3]]], mix(WATER[i], LAND[i], Math.min(1, Math.max(0, k + Math.sin(s2(i, seed)) * 0.08)))) }
  }
  const free = (s: number, r: number) => s > r && s < E - r && !doors.some(d => s > d[0] - r && s < d[1] + r)
  for (let i = 0; i < E / 1.7; i++) { // leaves on the land, fish in the water, and a few clouds
    const s = 0.9 + i * 1.7 + Math.sin(i * 5.3 + seed) * 0.5, k = green[0] + (green[1] - green[0]) * (s / E), y = 0.35 + ((i * 37) % 10) * 0.05; if (!free(s, 0.8)) continue
    if (k > 0.45) for (let n = -2; n <= 2; n++) { const a = n * 0.42, r = 0.95 - Math.abs(n) * 0.12, x = s + Math.sin(a) * r, h = y + Math.cos(a) * r, w = 0.09; lean(g, [[s, y - 0.05], [s + Math.sin(a) * r * 0.5 + Math.cos(a) * w, y + Math.cos(a) * r * 0.5 - Math.sin(a) * w], [x, h], [s + Math.sin(a) * r * 0.5 - Math.cos(a) * w, y + Math.cos(a) * r * 0.5 + Math.sin(a) * w]], i % 3 ? '#8cc07a' : '#16382f', 0.012, g.mid) }
    else { const h = y + 0.4, d = i % 2 ? 1 : -1; lean(g, [[s - 0.3, h], [s, h - 0.11], [s + 0.3, h], [s, h + 0.11]], i % 3 ? '#a8cfe8' : '#e5b455', 0.012, g.mid); lean(g, [[s - d * 0.24, h], [s - d * 0.46, h - 0.11], [s - d * 0.46, h + 0.11]], i % 3 ? '#a8cfe8' : '#e5b455', 0.012, g.mid) }
    if (i % 5 === 2) lean(g, [[s - 0.5, 2.72], [s + 0.55, 2.72], [s + 0.3, 2.9], [s, 2.96], [s - 0.25, 2.88]], '#dfe8ef', 0.012, g.mid)
  }
  // The edge of the roof, of pale concrete
  lean(g, [[0, RIM], [E, RIM], [E, H], [0, H]], STONE); g.box(0.1, E - 0.1, RIM - 0.02, RIM + 0.1, 0.02, 0.22, '#a69f95', g.mid)
}
const s2 = (i: number, seed: number) => i * 1.9 + seed * 3.1
/** Narrow windows, wider at the foot. */
function slits(g: Front, spots: number[]) { for (const m of spots) { lean(g, [[m - 0.48, 0.75], [m + 0.48, 0.75], [m + 0.36, 2.62], [m - 0.36, 2.62]], DARK, 0.02); lean(g, [[m - 0.06, 0.85], [m + 0.4, 0.85], [m + 0.3, 2.54], [m - 0.04, 2.54]], '#4b5b66', 0.026, g.mid); lean(g, [[m - 0.55, 0.66], [m + 0.55, 0.66], [m + 0.5, 0.75], [m - 0.5, 0.75]], '#8d8880', 0.03, g.mid) } }
const DOORS = [24.2, 28.2], WIDE = 2.9
/** The side on the square, with two glass doors under glass roofs. */
function plaza(g: Front) {
  const E = g.long, open = DOORS.map((m): [number, number] => [m - WIDE / 2, m + WIDE / 2])
  mural(g, [1, 0.15], open, 0.7); slits(g, [3, 6, 9, 12, 15, 18, 21, 31.6, 34.6, 37.6, 40.6, 43.6, 46.6, 49.6, 52.6, 55.6].filter(s => s < E - 1.5))
  for (const [a, b] of open) {
    const m = (a + b) / 2; g.end(a, 0, 2.7, 0.06, 0.5, '#2c5a44', 1, g.body); g.end(b, 0, 2.7, 0.06, 0.5, '#2c5a44', -1, g.body); g.flat(a, b, 2.7, 0.06, 0.3, '#2c5a44', true, g.body); g.glass(a, b, 0.05, 2.7, 0.08, '#2b2d30', 4, true); g.box(a, b, 0, 0.06, 0.08, 0.5, '#8d8880', g.mid)
    for (const s of [m - 0.09, m + 0.09]) g.box(s - 0.025, s + 0.025, 0.5, 2.1, 0.09, 0.16, '#c9cdd0', g.fine)
    g.drape(a - 0.2, b + 0.2, 3.35, 2.85, 0.2, 1.5, '#b9d3d6'); g.box(a - 0.2, b + 0.2, 2.8, 2.88, 1.44, 1.52, '#8f9598', g.mid); for (let i = 0; i < 4; i++) { const s = a + ((i + 0.5) * (b - a)) / 4; g.box(s - 0.02, s + 0.02, 2.95, 3.5, 0.9, 0.94, '#8f9598', g.fine) }
  }
  // The name on a plate beside the doors, and the panel with the opening hours without words
  const u = 0.03; g.box(14.4, 19.5, 3.22, 3.62, 0.1, 0.24, '#5a2f52'); letters(g, 'MUSEO DE LA CIENCIA', 14.62, 3.32, u, 0.245, '#f1eee6', true)
  g.box(25.95, 26.45, 0, 2, 0.5, 0.64, '#b9b4ab'); g.panel(26.02, 26.38, 1.1, 1.75, 0.645, '#31479a', L.plain, g.mid)
}
const side = (green: [number, number], seed: number, n: number) => (g: Front) => { mural(g, green, [], seed); slits(g, Array.from({ length: n }, (_, i) => ((i + 0.5) * g.long) / n)) }
/** What lies on the flat roof: a pale strip, five rows of solar panels and round skylights. */
function top(t: Batch) {
  const on = (u: number, v: number): P2 => [N[0] + (W[0] - N[0]) * u + (E[0] - N[0]) * v, N[1] + (W[1] - N[1]) * u + (E[1] - N[1]) * v], quad = (p: number[][], c: string, n: number[]) => { const at = t.count; for (const q of p) t.vert(q[0], q[1], q[2], n[0], n[1], n[2], tone(c), 0.1, 0.1, L.plain); t.idx.push(at, at + 1, at + 2, at, at + 2, at + 3, at, at + 2, at + 1, at, at + 3, at + 2) }
  quad([[0.28, 0.03], [0.62, 0.03], [0.62, 0.97], [0.28, 0.97]].map(([u, v]) => { const [x, z] = on(u, v); return [x, H + 0.03, z] }), '#dcdcd8', [0, 1, 0])
  for (let i = 0; i < 5; i++) { const x = -442 + i * 4.2, z = 367.5 + i * 4.25; quad([[x, H + 0.15, z + 0.9], [x + 16.4, H + 0.15, z], [x + 16.4, H + 1.05, z - 0.95], [x, H + 1.05, z - 0.05]], '#27314a', [0.04, 0.72, 0.69]) }
  for (const u of [0.16, 0.8]) for (let i = 0; i < 6; i++) { const [x, z] = on(u, 0.16 + i * 0.125); turned(t, x, z, [[0.75, H], [0.75, H + 0.3], [0.5, H + 0.6], [0.05, H + 0.75]], '#d9dad6', 8) }
}
export const AGUA: House[] = [
  { name: 'Museo de la Ciencia y el Agua', s: 1961, at: [-425, 375], far: 16, h: () => H, side: STONE, bare: true, fronts: [[[N, W], plaza], [[W, S], side([0, 0.25], 2.2, 13)], [[S, E], side([0.3, 0.8], 4.1, 12)], [[E, N], side([0.8, 1], 5.5, 8)]], roof: top },
]
/** The building is not in the map. Its walls lean, so they stand further out on the ground than at the top. */
export function addAgua(city: City) { if (!city.sample) city.buildings.push({ h: H, s: 1961, r: [[...N, ...W, ...S, ...E]], e: [-1, -1, -1, -1], foot: [FOOT.flat()] }) }
