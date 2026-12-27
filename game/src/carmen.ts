import type { Batch } from './chunk'
import { brick, plain, stone, type Front, type Win } from './fronts'
import { colour as tone, type P2 } from './granvia'
import { bowl, figure, gable, pyramid, tiled, turned, type House } from './parts'

/**
 * The church of El Carmen beside Jardín de Floridablanca, and the museum next to it. Its outline comes from the land registry, the rest was
 * measured on photographs from Wikimedia Commons: 20.6 metres wide, almost 19 to the ledge and about 30 to the vanes. See FACTS.md.
 */
const ROSY = brick('#d3ab93'), CREAM = '#ece5d3', GOLD = stone('#cba77a'), CARVE = '#bd9868', LEDGE = 18.7, HALF = 10.4, BELL = 24.6
/** Both sides of the front: pale brick between white pillars. from: where the wall starts on the ground. */
function side(g: Front, a: number, b: number, clock: boolean) {
  const m = (a + b) / 2, list: Win[] = [{ m, w: 1.6, y: 6.6, h: 2.3, grille: true, trim: CREAM, wide: 0.22, frame: '#3a332c' }]
  g.storey(a, b, 1.3, HALF, ROSY, list); g.wall(a, b, 0, 1.3, GOLD); g.box(a, b, 1.2, 1.36, 0, 0.12, CARVE)
  g.wall(a, b, HALF, LEDGE, ROSY)
  g.oval(m, 2.9, 0.98, 1.3, 0.1, CREAM, g.body, 22); g.oval(m, 2.9, 0.72, 1.02, 0.14, '#2a2725', g.body, 20); for (let k = -2; k <= 2; k++) g.box(m + k * 0.26 - 0.02, m + k * 0.26 + 0.02, 2.9 - Math.sqrt(1 - (k * 0.26 / 0.72) ** 2) * 1, 2.9 + Math.sqrt(1 - (k * 0.26 / 0.72) ** 2) * 1, 0.14, 0.18, '#46423d', g.fine)
  for (const [p, q] of [[a, a + 0.95], [b - 0.95, b]]) { g.box(p, q, 1.3, LEDGE - 0.6, 0, 0.17, CREAM); g.box(p - 0.04, q + 0.04, LEDGE - 0.75, LEDGE - 0.35, 0, 0.24, CARVE, g.mid) }
  g.box(m - 0.42, m + 0.42, HALF + 0.3, LEDGE - (clock ? 3 : 0.6), 0, 0.14, CREAM)
  g.box(a, b, HALF, HALF + 0.34, -0.02, 0.3, CREAM); g.box(a, b, HALF - 0.16, HALF, -0.02, 0.2, CREAM, g.mid)
  if (clock) { g.oval(m, 16.2, 0.92, 0.92, 0.2, '#30353c', g.body, 24, 0); g.oval(m, 16.2, 0.8, 0.8, 0.23, '#f3f1ea', g.body, 24); for (let i = 0; i < 12; i++) { const t = (i / 12) * 6.2832; g.oval(m + Math.sin(t) * 0.62, 16.2 + Math.cos(t) * 0.62, 0.07, 0.09, 0.25, '#30353c', g.fine, 6) } g.plate([[m - 0.03, 16.2], [m + 0.03, 16.2], [m + 0.36, 16.58], [m + 0.3, 16.62]], 0.26, '#30353c', g.mid); g.plate([[m - 0.04, 16.24], [m - 0.04, 16.16], [m - 0.46, 16.42], [m - 0.44, 16.48]], 0.26, '#30353c', g.mid) }
  g.box(a - 0.1, b + 0.1, LEDGE - 0.35, LEDGE, -0.02, 0.4, CARVE); g.box(a - 0.1, b + 0.1, LEDGE, LEDGE + 0.28, -0.02, 0.75, CARVE)
}
function church(g: Front) {
  const E = g.long, a = 6.75, b = E - 6.75, m = E / 2, top = 20.2
  side(g, 0, a, false); side(g, b, E, true)
  // The middle: golden stone with a door between double columns, a window between two saints, the Virgin in a wreath and a curved top
  g.storey(a, b, 0, 8.1, GOLD, [{ m, w: 3.1, y: 0, h: 5.9, arch: 1.55, door: '#8fb0cc', set: 0.6 }])
  g.ring(m, 3.1, 4.35, 1.55, 0.5, 0.16, CARVE, 0.16, g.body); for (const s of [-1, 1]) g.box(m + s * 1.8 - 0.25, m + s * 1.8 + 0.25, 0, 4.4, 0, 0.16, '#c4a072')
  for (const s of [-1, 1]) {
    g.box(m + s * 2.95 - 0.78, m + s * 2.95 + 0.78, 0, 1.5, 0, 0.75, '#b8946a'); g.box(m + s * 2.95 - 0.84, m + s * 2.95 + 0.84, 1.5, 1.66, 0, 0.82, CARVE)
    for (const k of [-0.42, 0.42]) { g.column(m + s * 2.95 + k, 0.42, 1.66, 6.6, 0.27, '#c9a87c', 0.88); g.box(m + s * 2.95 + k - 0.33, m + s * 2.95 + k + 0.33, 6.6, 6.95, 0.1, 0.76, CARVE, g.mid) }
  }
  g.box(a, b, 6.95, 7.35, -0.02, 0.62, '#c4a072'); g.box(a, b, 7.35, 7.95, -0.02, 0.45, CARVE); for (let i = 0; i < 17; i++) g.box(a + 0.25 + i * 0.41, a + 0.42 + i * 0.41, 7.45, 7.85, 0.45, 0.5, '#d2b387', g.fine); g.box(a - 0.1, b + 0.1, 7.95, 8.25, -0.02, 0.85, CARVE)
  g.storey(a, b, 8.1, LEDGE, GOLD, [{ m, w: 1.75, y: 10.1, h: 3.5, arch: 0.55, grille: true, frame: '#5d6a78', set: 0.35 }])
  for (const s of [-1, 1]) { // pilasters beside the window, and the saints in their niches
    g.box(m + s * 1.35 - 0.24, m + s * 1.35 + 0.24, 9.2, 14, 0, 0.3, '#c4a072'); g.box(m + s * 1.35 - 0.3, m + s * 1.35 + 0.3, 13.6, 14, 0, 0.4, CARVE, g.mid)
    const n = m + s * 2.95; g.box(n - 0.75, n + 0.75, 8.9, 9.5, 0, 0.42, CARVE); g.plate([[n - 0.5, 9.5], [n + 0.5, 9.5], [n + 0.5, 11.4], ...g.bow(n, 1, 11.4, 0.5).reverse(), [n - 0.5, 11.4]], 0.03, '#6d5638'); g.ring(n, 1, 11.4, 0.5, 0.16, 0.22, CARVE, 0.2, g.body)
    for (const k of [-1, 1]) g.box(n + k * 0.66 - 0.1, n + k * 0.66 + 0.1, 9.5, 12.2, 0, 0.26, CARVE, g.mid); g.box(n - 0.95, n + 0.95, 12.2, 12.42, 0, 0.4, CARVE); g.plate([[n - 0.95, 12.42], [n + 0.95, 12.42], [n, 13]], 0.36, CARVE, g.body, 0.36)
    figure(g, n, 9.55, 1.85, 0.2, '#d6bf97')
  }
  g.box(m - 1.8, m + 1.8, 14, 14.25, 0, 0.5, CARVE); { const o = g.bow(m, 3.6, 14.25, 0.85, 10), i = g.bow(m, 3, 14.25, 0.6, 10); for (let k = 0; k < 10; k++) g.plate([i[k], i[k + 1], o[k + 1], o[k]], 0.5, CARVE, g.body, 0.5); g.plate([...i].reverse(), 0.1, '#c4a072') }
  // The curved top rises between the towers
  const wave = (k: number, y: number): P2 => { const t = Math.abs(k); return [m + k * (b - a) / 2, y + (t > 0.72 ? (1 - t) / 0.28 * 0.28 : t > 0.4 ? 0.28 + ((0.72 - t) / 0.32) ** 1.4 * 1.05 : 1.33 + (1 - (t / 0.4) ** 2) * 0.42)] }, ks = Array.from({ length: 21 }, (_, i) => -1 + i / 10)
  const up = ks.map(k => wave(k, LEDGE)); g.board([[a, LEDGE - 0.4], [b, LEDGE - 0.4], ...[...up].reverse()], 0, GOLD.c, 0.7, 17)
  for (let i = 0; i < 20; i++) for (const [y, h, d] of [[-0.42, 0.42, 0.4], [0, 0.28, 0.75]]) g.plate([[up[i][0], up[i][1] + y], [up[i + 1][0], up[i + 1][1] + y], [up[i + 1][0], up[i + 1][1] + y + h], [up[i][0], up[i][1] + y + h]], d, CARVE, g.body, d + (y ? 0 : 0.7))
  g.oval(m, 16.95, 1.12, 1.3, 0.2, CARVE, g.body, 20, 0.12); g.oval(m, 16.95, 0.8, 1.02, 0.24, '#b28d5f', g.mid, 18); figure(g, m, 16.1, 1.6, 0.3, '#d6bf97'); for (const s of [-1, 1]) { g.oval(m + s * 1.65, 16.85, 0.55, 0.34, 0.18, CARVE, g.mid, 12, 0.25); g.oval(m + s * 0.6, 15.65, 0.42, 0.24, 0.18, CARVE, g.mid, 10, 0.2) }
  g.box(m - 0.4, m + 0.4, top + 0.5, top + 0.95, -0.55, 0.25, CARVE); g.box(m - 0.11, m + 0.11, top + 0.95, top + 3.3, -0.26, -0.04, '#8a6a48'); g.box(m - 0.82, m + 0.82, top + 2.35, top + 2.57, -0.26, -0.04, '#8a6a48')
  for (const s of [-1, 1]) g.vase(m + s * 2.3, top - 0.35, 0.26, -0.2, CARVE)
}
/** One side of a bell tower, above the ledge. */
const bells = (g: Front) => {
  const E = g.long, m = E / 2
  g.box(0, E, LEDGE, LEDGE + 0.3, -0.02, 0.4, CARVE, g.mid); g.storey(0, E, LEDGE - 0.2, BELL, plain('#d2ab93'), [{ m, w: 1.45, y: LEDGE + 1.7, h: 3, arch: 0.72, dark: true, trim: '#dcbca6', wide: 0.24, deep: 0.08 }])
  for (const s of [-1, 1]) { const q = m + s * (E / 2 - 1.25); g.box(q - 0.5, q + 0.5, LEDGE + 0.3, BELL - 0.1, 0, 0.16, CREAM) }
  g.box(0, E, LEDGE + 1.35, LEDGE + 1.55, -0.02, 0.2, CREAM, g.mid)
  g.column(m, -0.4, LEDGE + 2.5, LEDGE + 3.4, 0.46, '#4d4a42', 0.62); g.box(m - 0.62, m + 0.62, LEDGE + 3.45, LEDGE + 3.68, -0.5, -0.3, '#5d2e26')
  g.box(0, E, BELL - 0.5, BELL - 0.2, -0.02, 0.18, CREAM); g.box(-0.2, E + 0.2, BELL - 0.2, BELL + 0.35, -0.02, 0.35, CREAM); g.box(-0.4, E + 0.4, BELL + 0.35, BELL + 0.7, -0.02, 0.62, CREAM)
}
/** Plain walls towards the streets on both sides. */
const flank = (H: number) => (g: Front) => {
  const E = g.long, n = Math.max(1, Math.floor(E / 5.5)); g.wall(0, E, 0, 1.3, GOLD); g.box(0, E, 1.2, 1.36, 0, 0.1, CARVE)
  g.storey(0, E, 1.3, H - 0.5, ROSY, Array.from({ length: n }, (_, i): Win => ({ m: ((i + 0.5) * E) / n, w: 1.3, y: H * 0.52, h: 2, grille: true, trim: CREAM, wide: 0.2, frame: '#3a332c' })))
  for (let i = 0; i <= n; i++) { const s = Math.min(E - 0.4, Math.max(0.4, (i * E) / n)); g.box(s - 0.4, s + 0.4, 1.3, H - 0.5, 0, 0.14, CREAM) }
  g.box(0, E, H - 0.5, H, -0.02, 0.35, CREAM)
}
function museum(g: Front) { // brick with a gable, a wide wooden gate and a balcony above it
  const E = g.long, m = E / 2, B = brick('#c79f83'), W = '#e3dac6', H = 10.8
  g.storey(0, E, 0, H, B, [{ m: m + 0.2, w: 3.5, y: 0, h: 4.4, door: '#7c4a30', trim: W, wide: 0.45, deep: 0.1, set: 0.25 }, { m: m + 0.2, w: 1.5, y: 5.6, h: 3.3, trim: W, wide: 0.28, frame: '#4b3527', rail: 0.7, long: 2.6 }])
  for (const s of [m - 2.4, m + 2.75]) g.panel(s - 0.45, s + 0.45, 5.9, 8.7, 0.06, '#a5322f', 0, g.mid)
  g.box(0, E, H - 0.3, H, -0.02, 0.35, '#b08c70'); g.board([[0, H], [E, H], [m, H + 2.7]], 0, B.c, 0.5, 20)
  g.plate(g.bow(m, 2.7, H + 0.35, 1.05, 10).reverse(), 0.04, '#3a332c', g.body); for (const s of [-0.62, 0.62]) g.box(m + s - 0.12, m + s + 0.12, H + 0.3, H + 1.3, 0.04, 0.12, B.c, g.mid); g.ring(m, 2.7, H + 0.35, 1.05, 0.24, 0.1, '#b08c70', 0.1)
  for (const s of [-1, 1]) g.plate([[m, H + 2.7], [m, H + 3], [m + s * (E / 2 + 0.35), H + 0.12], [m + s * (E / 2 + 0.35), H - 0.16]], 0.4, '#a98468', g.body, 0.9)
}
/** Lanterns on the towers, tiles, and the blue dome with white ribs behind them. */
function roofs(t: Batch) {
  for (const p of [[[-117.65, 479.2], [-124.3, 479.8], [-123.6, 486.2], [-117, 485.6]], [[-132, 480.7], [-138.1, 481.4], [-137.5, 487.6], [-131.4, 486.9]]] as P2[][]) {
    const x = p.reduce((n, q) => n + q[0], 0) / 4, z = p.reduce((n, q) => n + q[1], 0) / 4, y = BELL + 0.7, s = 0.29
    pyramid(t, p, y, 0.1, 0.5, '#d9cfba'); turned(t, x, z, [[2.65, y], [2.65, y + 0.55], [2.3, y + 0.65]], CREAM, 8, s)
    turned(t, x, z, [[2.15, y + 0.5], [2.1, y + 1.95], [2.35, y + 2], [2.35, y + 2.2], [1.7, y + 2.35], [1.5, y + 2.4], [1.46, y + 3.7], [1.72, y + 3.78], [1.72, y + 3.95]], CREAM, 8, s)
    turned(t, x, z, [[1.95, y + 3.92], [0.12, y + 4.75]], '#b9694a', 8, s, 19); turned(t, x, z, [[0.12, y + 4.7], [0.24, y + 4.95], [0.05, y + 5.2], [0.03, y + 6.4]], '#3e4144', 6)
    for (let i = 0; i < 8; i += 1) { const a = s + ((i + 0.5) / 8) * 6.2832, c = Math.cos(a), d = Math.sin(a); for (const [r, y0, w, h] of [[2.0, y + 0.85, 0.36, 0.75], [1.4, y + 2.6, 0.26, 0.75]]) t.quad([[x + c * r - d * w, y0, z + d * r + c * w], [x + c * r + d * w, y0, z + d * r - c * w], [x + c * r + d * w, y0 + h, z + d * r - c * w], [x + c * r - d * w, y0 + h, z + d * r + c * w]], [c, 0, d], DARK, 0, true) }
    turned(t, x + 0.55, z, [[0.02, y + 5.85], [0.02, y + 5.9]], '#3e4144', 4)
  }
  gable(t, [[-131.1, 487], [-122.2, 486.1], [-118.6, 516.6], [-129.2, 517.7]], 14, 2.4, '#bd7a5a', 2)
  tiled(t, [-137.4, 10.3, 487.6], [-134, 10.3, 517.6], [-130.4, 12.6, 517.4], [-132.9, 12.6, 487], '#bd7a5a'); tiled(t, [-114.2, 10.3, 516.1], [-117.5, 10.3, 485.6], [-121.8, 12.6, 486.1], [-118.3, 12.6, 516.6], '#bd7a5a')
  gable(t, [[-109.95, 479.15], [-107.3, 503.6], [-115.3, 504.4], [-117.55, 479.9]], 10.8, 2.7, '#bd7a5a', 0, '#c79f83')
  const x = -123.6, z = 511
  turned(t, x, z, [[4.6, 13.5], [4.6, 17.3], [4.95, 17.4], [4.95, 17.75]], '#d6b098', 16); turned(t, x, z, bowl(4.7, 4.3, 17.75, 7), '#4e6f96', 24, 0, 19); turned(t, x, z, [[0.9, 21.7], [0.85, 23], [1.1, 23.05], [0.1, 23.9], [0.05, 25]], CREAM, 8)
  for (let i = 0; i < 8; i++) turned(t, x + Math.cos((i / 8) * 6.2832) * 4.62, z + Math.sin((i / 8) * 6.2832) * 4.62, [[0.28, 13.5], [0.28, 17.4]], CREAM, 6)
}
const DARK = tone('#4a4038')

export const SOUTH: House[] = [
  { name: 'El Carmen', s: -1, at: [-127, 499], far: 26, fit: true, bare: true, h: (h, x, z) => (z < 488 ? LEDGE : x > -117 ? 10.8 : h > 12 ? 14 : 10.3), side: '#cfa78e',
    fronts: [[[[-117.65, 479.2], [-124.3, 479.8], [-132, 480.7], [-138.1, 481.4]], church], [[[-138.1, 481.4], [-137.5, 487.6]], flank(LEDGE)], [[[-137.5, 487.6], [-135.2, 506.4], [-133.9, 517.6]], flank(10.3)]],
    loose: f => { for (const p of [[[-117.65, 479.2], [-124.3, 479.8]], [[-124.3, 479.8], [-123.6, 486.2]], [[-123.6, 486.2], [-117, 485.6]], [[-117, 485.6], [-117.65, 479.2]], [[-132, 480.7], [-138.1, 481.4]], [[-138.1, 481.4], [-137.5, 487.6]], [[-137.5, 487.6], [-131.4, 486.9]], [[-131.4, 486.9], [-132, 480.7]]] as P2[][]) bells(f(p, BELL)); museum(f([[-109.95, 479.15], [-117.5, 479.9]], 10.8)) },
    roof: roofs },
]
