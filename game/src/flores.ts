import type { Batch } from './chunk'
import { brick, plain, stone, type Front, type Win } from './fronts'
import { colour as tint, type P2 } from './granvia'
import { at, bowl, flats, shopOf, shops, tiled, turned, type House } from './parts'
import { SAN_PEDRO } from './sanpedro'
import { L } from './textures'

/**
 * The houses around Plaza de las Flores: the yellow one with the white bay of glass at the corner of Calle Ruipérez, the narrow white one with
 * tiles and iron grilles, the big brick one with brown shutters, La Unión y el Fénix towards Plaza de Santa Catalina and their neighbours.
 * Outlines come from the land registry, everything else was measured and described by eye on photographs. No photograph is used in the game.
 * See FACTS.md for what is known and what is a guess.
 */
const IRON = '#26282a', WHITE = '#f0ece4'

/** Flowers or leaves on a balcony. */
export function blossom(g: Front, a: number, b: number, y: number, d: number, hues: string[], n: number, tall = 0.3, size = 0.1) {
  for (let i = 0; i < n; i++) g.oval(a + g.dice() * (b - a), y + (g.dice() - 0.5) * tall, size * (0.7 + g.dice() * 0.6), size * (0.6 + g.dice() * 0.5), d + g.dice() * 0.09, hues[Math.floor(g.dice() * hues.length)], g.mid, 6, 0.22)
}
const PINK = ['#d6246e', '#e0357f', '#c41c5f', '#e85a98', '#3f7034'], RED = ['#cf2a2a', '#e0403a', '#3f7034', '#4d8040', '#b8202a'], FERN = ['#5f9a3c', '#74ad49', '#4c8433', '#86bb58']
/** An awning with stripes. */
export function striped(g: Front, a: number, b: number, y: number, out: number, one: string, two: string, d = 0, wide = 0.22) {
  const n = Math.max(1, Math.round((b - a) / wide)), w = (b - a) / n
  for (let i = 0; i < n; i++) g.drape(a + i * w, a + (i + 1) * w, y, y - 0.42, d, d + out, i % 2 ? two : one)
}
/** A strip of tiles: blue drawings on white, or many colours. */
function azulejo(g: Front, a: number, b: number, y0: number, y1: number, d: number, up: boolean, colours = ['#39486b', '#4a5a80']) {
  g.panel(a, b, y0, y1, d, '#e9e8e2', L.plain, g.mid)
  const long = up ? y1 - y0 : b - a, high = up ? b - a : y1 - y0, n = Math.max(1, Math.round(long / high)), w = long / n
  for (let i = 0; i < n; i++) { const p = (i + 0.5) * w, s = up ? (a + b) / 2 : a + p, y = up ? y0 + p : (y0 + y1) / 2; g.oval(s, y, w * 0.42, w * 0.42, d + 0.006, colours[i % colours.length], g.fine, 8, 0.45); g.oval(s, y, w * 0.13, w * 0.13, d + 0.01, '#e9e8e2', g.fine, 6) }
  if (up) for (const s of [a, b - 0.03]) g.panel(s, s + 0.03, y0, y1, d + 0.008, colours[0], L.plain, g.mid); else for (const y of [y0, y1 - 0.025]) g.panel(a, b, y, y + 0.025, d + 0.008, colours[0], L.plain, g.mid)
}

/** Slopes of tiles along a row of walls, from left to right, with clean corners. */
export function slope(t: Batch, line: P2[], y: number, out: number, deep: number, rise: number, c: string) {
  const n = line.slice(1).map((q, i): P2 => { const p = line[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l] })
  const o = (i: number, d: number, h: number) => { const a = n[Math.max(0, i - 1)], b = n[Math.min(n.length - 1, i)], k = 1 / Math.max(0.4, 1 + a[0] * b[0] + a[1] * b[1]); return [line[i][0] + (a[0] + b[0]) * k * d, y + h, line[i][1] + (a[1] + b[1]) * k * d] }
  for (let i = 0; i + 1 < line.length; i++) { tiled(t, o(i, out, 0), o(i + 1, out, 0), o(i + 1, -deep, rise), o(i, -deep, rise), c); tiled(t, o(i + 1, -deep * 2, 0.1), o(i, -deep * 2, 0.1), o(i, -deep, rise), o(i + 1, -deep, rise), c) }
}

// ---------------------------------------------------------------- number 9: yellow, with a white bay of glass over two floors

const YOLK = plain('#f3b632'), SHADE = '#d8d3c9', PANE = '#8496a5'
/** White stucco that hangs around the top of a window like a curtain. */
const stucco = (g: Front, m: number, y: number, w = 0.98) => {
  g.box(m - w, m + w, y, y + 0.34, 0, 0.09, WHITE); for (const k of [-1, 1]) { const a = m + k * (w - 0.24), b = m + k * w; g.box(Math.min(a, b), Math.max(a, b), y - 0.95, y, 0, 0.09, WHITE, g.mid); g.box(Math.min(a, b) + 0.03, Math.max(a, b) - 0.03, y - 1.14, y - 0.95, 0, 0.12, WHITE, g.mid) }
  for (const o of [-0.5, -0.25, 0, 0.25, 0.5]) g.oval(m + o, y + 0.18, 0.1, 0.07, 0.1, SHADE, g.fine, 7, 0.3); g.box(m - w - 0.05, m + w + 0.05, y + 0.34, y + 0.42, 0, 0.14, WHITE, g.mid)
}
/** Doors behind black iron with a drawing of curls. */
const irons = (g: Front, m: number, y: number, h: number, w = 1.2) => {
  g.panel(m - w / 2, m + w / 2, y, y + h, 0.02, '#25312f', L.plain, g.body); g.panel(m - w / 2 + 0.12, m + w / 2 - 0.12, y + 0.9, y + h - 0.16, 0.026, '#8d9aa0', L.plain, g.mid)
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { g.oval(m + k * w * 0.19, y + 1.05 + i * (h - 1.35) / 4, 0.13, 0.17, 0.034, '#25312f', g.fine, 9, 0.35); g.oval(m + k * w * 0.19, y + 1.05 + i * (h - 1.35) / 4, 0.08, 0.1, 0.038, '#8d9aa0', g.fine, 8) }
  g.panel(m - 0.04, m + 0.04, y, y + h, 0.04, '#1c2523', L.plain, g.mid); for (const q of [0.45, 0.85]) g.panel(m - w / 2, m + w / 2, y + q, y + q + 0.05, 0.04, '#1c2523', L.plain, g.fine)
}
function yellowHouse(g: Front) {
  const E = g.long, G = 3.9, Y = [3.9, 7.3, 10.75, 14.2], a0 = 1.57, m1 = 2.95, b0 = 4.35, b1 = 8.95, m2 = 10.15, post = 0.78
  // Ground floor: white piers, large panes and the dark gate of the house
  g.storey(0, E, 0, G, plain('#ece8e0')); for (const [a, b, id] of [[a0 + 0.25, 4.1, shopOf(2, 4)], [4.55, 6.85, shopOf(27, 1)], [7.2, 9.35, shopOf(27, 7)]]) g.shop(a, b, 3.5, id, 9, 0.015)
  g.panel(9.75, 11.2, 0, 3.3, 0.02, '#1d2624'); for (let i = 0; i < 5; i++) for (const k of [0, 1]) g.oval(10.1 + k * 0.72, 0.75 + i * 0.52, 0.2, 0.2, 0.03, '#5d6d6b', g.mid, 9, 0.4); g.panel(10.45, 10.5, 0, 3.3, 0.035, '#0f1514', L.plain, g.mid); g.box(0, E, 3.52, G, -0.02, 0.24, '#232a29')
  // First floor: four doors behind iron, with ferns in the boxes
  const doors = [m1, 5.6, 7.7, m2]; g.storey(0, E, Y[0], Y[1], YOLK)
  for (const m of doors) { irons(g, m, Y[0] + 0.15, 2.6); if (m === m1 || m === m2) stucco(g, m, Y[0] + 2.75, 0.9); g.box(m - 0.85, m + 0.85, Y[0] + 0.02, Y[0] + 0.15, 0, 0.5, '#59564f'); g.rail(m - 0.85, m + 0.85, Y[0] + 0.15, Y[0] + 1.12, 0.48, { k: 0, c: IRON }, 0); blossom(g, m - 0.8, m + 0.8, Y[0] + 1.15, 0.5, FERN, 46, 0.42, 0.09) }
  g.box(a0, b0 - 0.15, Y[1] - 0.2, Y[1] - 0.02, -0.02, 0.1, WHITE); g.box(b1 + 0.15, E, Y[1] - 0.2, Y[1] - 0.02, -0.02, 0.1, WHITE)
  // The two floors above
  g.storey(0, E, Y[1], Y[3], YOLK, [m1, m2].flatMap(m => [Y[1], Y[2]].map((y): Win => ({ m, w: 1.08, y: y + 0.12, h: 2.42, frame: PANE, many: 2, set: 0.16, rail: 0.62, long: 1.95, bars: IRON, slab: '#8a877f', cloth: undefined }))))
  for (const m of [m1, m2]) for (const [f, y] of [Y[1], Y[2]].entries()) { stucco(g, m, y + 2.62); blossom(g, m - 0.98, m + 0.98, y + (f ? 1.12 : 0.95), 0.66, f ? RED : PINK, f ? 26 : 120, f ? 0.2 : 0.85, f ? 0.08 : 0.095); if (f) { g.box(m - 0.95, m + 0.95, y + 0.86, y + 1.02, 0.64, 0.8, '#8a4a34', g.mid); g.box(m - 0.95, m + 0.95, y + 0.16, y + 0.34, 0.64, 0.8, '#8a4a34', g.mid); blossom(g, m - 0.95, m + 0.95, y + 0.4, 0.74, RED, 16, 0.14, 0.08) } }
  // The bay: slender columns, garlands, black rails below the panes, and a crown of palm leaves
  const D = 0.92, w = (b1 - b0 - 0.16) / 4; g.bay(b0, b1, [Y[1], Y[2], Y[3]], D, { c: WHITE, glass: PANE, n: 4, low: 0.98 })
  for (const y of [Y[1], Y[2]]) {
    for (let i = 0; i <= 4; i++) { const s = b0 + 0.08 + i * w; g.box(s - 0.12, s + 0.12, y + 0.04, y + 1, D, D + 0.08, WHITE, g.mid); g.column(s, D + 0.05, y + 1, y + 2.55, 0.075, WHITE, 0.9); g.box(s - 0.11, s + 0.11, y + 1, y + 1.12, D, D + 0.14, SHADE, g.mid); g.box(s - 0.12, s + 0.12, y + 2.55, y + 2.72, D, D + 0.16, WHITE, g.mid); g.box(s - 0.09, s + 0.09, y + 2.72, y + 3.2, D, D + 0.1, WHITE, g.mid); g.oval(s, y + 2.92, 0.06, 0.12, D + 0.11, SHADE, g.fine, 7) }
    for (let i = 0; i < 4; i++) { const m = b0 + 0.08 + (i + 0.5) * w; g.panel(m - w / 2 + 0.14, m + w / 2 - 0.14, y + 0.12, y + 0.9, D + 0.025, '#2b3338', L.plain, g.body); g.rail(m - w / 2 + 0.14, m + w / 2 - 0.14, y + 0.12, y + 0.9, D + 0.05, { k: 0, c: '#aab2b4' }); for (const k of [-1, 1]) g.plate([[m + k * (w / 2 - 0.1), y + 2.42], [m + k * (w / 2 - 0.1), y + 2.86], [m + k * 0.22, y + 2.86]].slice(0, 3) as P2[], D + 0.004, WHITE, g.body); for (let q = -3; q < 4; q++) g.oval(m + q * 0.085, y + 3 - (9 - q * q) * 0.011, 0.055, 0.05, D + 0.03, q ? SHADE : WHITE, g.fine, 7, 0.3) }
    g.box(b0 - 0.08, b1 + 0.08, y + 3.24, y + 3.38, 0, D + 0.16, WHITE); g.box(b0 - 0.04, b1 + 0.04, y + 0.94, y + 1.02, 0, D + 0.1, WHITE, g.mid)
  }
  for (const m of [b0 + 0.4, 5.95, 7.35, b1 - 0.4]) { g.box(m - 0.13, m + 0.13, Y[1] - 0.22, Y[1], 0, D - 0.06, WHITE, g.mid); g.box(m - 0.13, m + 0.13, Y[1] - 0.5, Y[1] - 0.22, 0, D * 0.6, WHITE, g.mid); g.box(m - 0.12, m + 0.12, Y[1] - 0.78, Y[1] - 0.5, 0, D * 0.3, WHITE, g.mid) }
  g.box(b0 - 0.14, b1 + 0.14, Y[3], Y[3] + 0.2, -0.05, D + 0.26, WHITE); g.board([[b0, Y[3] + 0.2], [b1, Y[3] + 0.2], [b1, Y[3] + 0.42], [b0, Y[3] + 0.42]], D + 0.12, WHITE, 0.14)
  for (let i = 0, n = 13; i < n; i++) { const m = b0 + 0.2 + (i * (b1 - b0 - 0.4)) / (n - 1), y = Y[3] + 0.42, h = i % 2 ? 0.34 : 0.52; g.board([[m - 0.05, y], [m + 0.05, y], [m + 0.15, y + h * 0.55], [m, y + h], [m - 0.15, y + h * 0.55]], D + 0.1, WHITE, 0.1) }
  // White strips at both ends, a cornice, and plants on the roof terrace between yellow posts
  g.box(0, a0 - 0.02, G, Y[3], 0, 0.08, WHITE); g.box(E - post, E, G, Y[3], 0, 0.08, WHITE)
  for (const [a, b] of [[0, b0 - 0.1], [b1 + 0.1, E]]) { g.box(a, b, Y[3] - 0.3, Y[3], -0.02, 0.16, WHITE); g.box(a, b, Y[3], Y[3] + 0.22, -0.1, 0.45, WHITE); g.parapet(a, b, Y[3] + 0.22, 0.95, '#f3b632', 'rail', 1.7); blossom(g, a + 0.4, b - 0.3, Y[3] + 0.75, -0.35, FERN, 26, 0.8, 0.16) }
}
/** Its side in Calle Ruipérez. */
function yellowSide(g: Front) {
  const E = g.long, Y = [3.9, 7.3, 10.75, 14.2], ms = at(3, 0.9, E - 0.6)
  g.storey(0, E, 0, 3.9, plain('#ece8e0'), [{ m: ms[1], w: 1.3, y: 0, h: 2.7, door: '#3a322c' }]); g.shop(0.4, ms[1] - 1.2, 3.4, shopOf(26, 4), 9, 0.015); g.shop(ms[1] + 1.2, E - 0.3, 3.4, shopOf(2, 9), 9, 0.015); g.box(0, E, 3.52, 3.9, -0.02, 0.16, '#232a29')
  for (let f = 0; f < 3; f++) { g.storey(0, E, Y[f], Y[f + 1], YOLK, ms.map((m): Win => ({ m, w: 1.08, y: Y[f] + 0.12, h: 2.35, frame: f ? PANE : '#2a3331', many: 2, rail: 0.5, long: 1.8, bars: IRON, slab: '#8a877f' }))); for (const m of ms) stucco(g, m, Y[f] + 2.56, 0.9) }
  g.box(0, 0.6, 3.9, 14.2, 0, 0.08, WHITE); g.box(E - 0.6, E, 3.9, 14.2, 0, 0.08, WHITE); g.box(0, E, 13.9, 14.2, -0.02, 0.16, WHITE); g.box(0, E, 14.2, 14.42, -0.1, 0.45, WHITE); g.parapet(0, E, 14.42, 0.95, '#f3b632', 'rail', 2.2)
}

// ---------------------------------------------------------------- its neighbours in the north

/** Pale ochre with two brown doors on each floor and a blue awning. */
function ochreSlim(g: Front) {
  const E = g.long, P = plain('#e9bf7a'), S = '#dcb577', ms = [E * 0.26, E * 0.74], G = 4, high = 3.36
  g.wall(0, E, 0, G, stone('#cdbfa8')); g.shop(0.35, E - 0.35, 3.55, shopOf(21, 2), 9, 0.015); g.awning(0.1, E - 0.1, 3.95, 1.5, '#1f96d2')
  for (let f = 0; f < 3; f++) {
    const y = G + f * high
    g.storey(0, E, y, y + high, P, ms.map((m): Win => ({ m, w: 1.12, y: y + 0.12, h: 2.62, frame: '#8a4a2a', many: 2, set: 0.2, rail: 0.32, long: 1.6, bars: IRON, slab: S })))
    for (const m of ms) { const k = [0.62, 0.8, 0.45][(f + (m > 2 ? 1 : 0)) % 3]; g.panel(m - 0.55, m + 0.55, y + 2.74 - k, y + 2.74, -0.13, '#9a6a48', L.plain, g.mid); g.box(m - 0.66, m + 0.66, y + 2.84, y + 3.12, 0, 0.05, S, g.mid); for (let o = -3; o < 4; o++) g.oval(m + o * 0.13, y + 2.98, 0.05, 0.07, 0.055, '#c79f63', g.fine, 6); for (const s of [-1, 1]) { g.box(m + s * 0.72 - 0.09, m + s * 0.72 + 0.09, y + 2.55, y + 3.14, 0, 0.12, S, g.mid); g.box(m + s * 0.72 - 0.06, m + s * 0.72 + 0.06, y + 2.42, y + 2.55, 0, 0.08, S, g.mid) } }
  }
  const T = G + 3 * high; g.box(0, E, T - 0.02, T + 0.14, -0.02, 0.2, S); g.box(0, E, T + 0.14, T + 0.34, -0.1, 0.5, S); g.parapet(0, E, T + 0.34, 0.8, '#e9bf7a', 'rail', 4); blossom(g, 0.3, E - 0.3, T + 0.85, -0.4, [...FERN, '#8a5a3a', '#a86a4a'], 46, 0.6, 0.15); g.drape(0.1, E - 0.1, T + 3.1, T + 2.75, -2.4, -0.1, '#2b3a78')
}
/** The brick house with the pharmacy: balconies with blue undersides, stone strips from window to window, eaves of tiles. */
const pharmacy = (main: boolean) => (g: Front) => {
  const E = g.long, P = brick('#d58a5e'), S = '#dfc79c', G = 4.25, high = 3.15, ms = main ? [E * 0.27, E * 0.75] : [E * 0.26, E * 0.72], T = G + 4 * high
  g.wall(0, E, 0, G, stone('#d8c6a4')); if (main) { g.shop(0.5, E - 0.6, 3.3, shopOf(5, 0), 9, 0.015); g.awning(0.4, E - 0.5, 3.5, 0.7, '#b9b0a2') } else { g.shop(0.5, E * 0.45, 3.3, shopOf(5, 0), 9, 0.015); g.panel(E * 0.55, E * 0.55 + 1.3, 0, 2.7, 0.015, '#5a4233') }
  g.box(0, E, G - 0.35, G - 0.05, -0.02, 0.2, S); g.box(0, E, G - 0.05, G + 0.16, -0.02, 0.1, S, g.mid)
  for (let f = 0; f < 4; f++) {
    const y = G + f * high, low = f === 0
    g.storey(0, E, y, y + high, P, ms.map((m): Win => ({ m, w: low ? 1.35 : 1.15, y: y + (low ? 0.55 : 0.1), h: low ? 1.95 : 2.4, frame: '#6b4532', many: 2, set: 0.22, trim: S, wide: 0.18, deep: 0.1, rail: low ? 0.08 : 0.72, long: low ? 1.4 : 2.25, bars: IRON, slab: '#3f95bf' })))
    for (const m of ms) { g.panel(m - 0.56, m + 0.56, y + (low ? 2.5 : 2.5) - 0.9 + ((f + (m > 4 ? 1 : 0)) % 2) * 0.35, y + 2.5, -0.15, '#b08350', L.plain, g.mid); if (f < 3) for (const k of [-1, 1]) g.box(m + k * 0.68 - 0.13, m + k * 0.68 + 0.13, y + 2.66, y + high - 0.16, 0, 0.1, S, g.mid); if (!low && (f + (m > 4 ? 1 : 0)) % 2) blossom(g, m - 1, m + 1, y + 0.85, 0.74, f === 1 ? RED : FERN, 34, 0.35, 0.1) }
  }
  if (main) g.quoins(E, G + 0.1, T - 0.3, -1, '#cf8054', 0.3); else g.quoins(0, G + 0.1, T - 0.3, 1, '#cf8054', 0.3)
  g.box(0, E, T - 0.3, T - 0.1, -0.02, 0.16, S); g.box(0, E, T - 0.1, T + 0.04, -0.1, 0.55, '#c9b088'); g.box(0, E, T + 0.04, T + 0.16, -0.1, 0.62, '#b5653f')
}
/** The yellow corner on the other side of Calle Ruipérez: pilasters with reliefs. */
const cornerHouse = (n: number) => (g: Front) => {
  const E = g.long, P = plain('#e9b64e'), W = '#efe6d2', G = 3.9, high = 3.06, ms = at(n, 0.7, E - 0.7), T = G + 3 * high
  g.wall(0, E, 0, G, plain('#d9cbb0')); shops(g, 0.3, E - 0.3, 3.5, Array.from({ length: Math.max(1, Math.round(E / 4)) }, (_, i) => shopOf([16, 11, 8][i % 3], [4, 6, 1][i % 3])), null, undefined, 9, 0.015); g.box(0, E, G - 0.3, G, -0.02, 0.18, W)
  for (let f = 0; f < 3; f++) g.storey(0, E, G + f * high, G + (f + 1) * high, P, ms.map((m): Win => ({ m, w: 1.05, y: G + f * high + 0.12, h: 2.35, frame: '#3c2c24', many: 2, trim: W, wide: 0.13, rail: 0.5, long: 1.85, bars: IRON, slab: W, leaf: (f + Math.round(m)) % 3 === 0 ? '#5a4030' : undefined })))
  for (const s of [0, E - 0.55]) { g.box(s, s + 0.55, G, T, 0, 0.12, W); for (let f = 0; f < 3; f++) { g.oval(s + 0.27, G + (f + 0.82) * high, 0.15, 0.24, 0.13, '#d8cbb0', g.mid, 9, 0.25); g.panel(s + 0.12, s + 0.43, G + f * high + 0.25, G + f * high + 2, 0.126, '#dfd4bc', L.plain, g.mid) } }
  g.box(0, E, T - 0.25, T, -0.02, 0.2, W); g.box(0, E, T, T + 0.24, -0.1, 0.5, W); g.parapet(0, E, T + 0.24, 0.95, '#e9b64e', 'rail', 2.1)
}
/** White, with tall dark doors and black balconies. */
function whiteHouse(g: Front) {
  const E = g.long, G = 4; shops(g, 0, E, 3.7, Array.from({ length: Math.max(1, Math.round(E / 4.2)) }, (_, i) => shopOf([18, 27][i % 2], [6, 5][i % 2])), plain('#d9d0c4'), '#e6ddd2')
  for (let f = 0; f < 3; f++) { const y = G + f * 3.35, ms = at(E > 5 ? 3 : 1, 0.4, E - 0.4); g.storey(0, E, y - (f ? 0 : 0.3), y + 3.35, plain('#ece2da'), ms.map((m): Win => ({ m, w: 1.15, y: y + 0.12, h: 2.55, frame: '#23262a', many: 2, trim: '#dfd3c8', wide: 0.12, rail: 0.55, long: 2, bars: '#1f2124', slab: '#d6cabd' }))); g.box(0, E, y + 3.2, y + 3.4, -0.02, 0.1, '#dfd3c8', g.mid) }
  g.cornice(0, E, 14.05, 0.55, '#e4d9cd', 0.6); g.parapet(0, E, 14.27, 0.8, '#ece2da', 'rail', 2.6)
}

// ---------------------------------------------------------------- west side

/** Number 6: tan brick, tall brown doors with shutters, dark balconies, and a frieze of bricks below the tiles. */
const brickBig = (front: boolean) => (g: Front) => {
  const E = g.long, P = brick('#c4a07a'), S = '#d8bd92', G = 4.3, high = 3.1, T = G + 4 * high, B = '#9a5230', F = front ? 14.17 : E
  const axes = front ? [1.42, 4.32, 7.09, 9.7, 11.62, 13.06, 15.2] : at(Math.round(E / 3), 0.5, E - 0.5), pair = (m: number) => front && (m === 11.62 || m === 13.06)
  // Ground floor: brick piers between dark panes, and the carved gate
  g.wall(0, E, 0, G, brick('#b8946f'))
  if (front) { for (const [a, b, id] of [[0.45, 2.75, shopOf(4, 4)], [3.4, 5.6, shopOf(12, 7)], [6.2, 8.1, shopOf(16, 9)], [10.75, 13.7, shopOf(17, 6)]]) g.shop(a, b, 3.3, id, 9, 0.015); g.storey(8.6, 10.4, 0, G, brick('#b8946f'), [{ m: 9.5, w: 1.45, y: 0, h: 2.9, set: 0.25, door: '#6b412a', trim: S }], 0.02); for (const q of [0.6, 1.4, 2.2]) for (const k of [-1, 1]) g.oval(9.5 + k * 0.35, q, 0.22, 0.26, -0.2, '#835235', g.mid, 8); striped(g, 5.7, 14.1, 3.75, 1.3, '#a02f3a', '#e6dcc6') }
  else for (let i = 0, n = Math.round(E / 4.4); i < n; i++) { const w = E / n; if (i % 3 === 1) g.panel(i * w + w / 2 - 0.7, i * w + w / 2 + 0.7, 0, 2.7, 0.015, '#6b412a'); else g.shop(i * w + 0.5, (i + 1) * w - 0.5, 3.3, shopOf([7, 25, 15, 3][i % 4], (i * 5) % 12), 9, 0.015) }
  g.box(0, E, G - 0.22, G, -0.02, 0.14, S); g.box(0, E, G - 0.42, G - 0.36, -0.02, 0.06, '#7d624a', g.mid)
  for (let f = 0; f < 4; f++) {
    const y = G + f * high
    g.storey(0, E, y, y + high, P, axes.map((m): Win => { const shut = g.dice() < 0.32; return { m, w: 1.12, y: y + 0.1, h: 2.38, frame: B, many: 2, set: shut ? 0.24 : 0.2, leaf: m > 14.2 && front ? undefined : B, open: !shut && !(pair(m)), rail: pair(m) ? undefined : 0.55, long: 2.05, bars: '#2d2723', slab: '#6d5442' } }))
    for (const m of axes) { g.box(m - 0.72, m + 0.72, y + 2.5, y + 2.86, 0, 0.03, '#cfab84', g.mid, L.brickwork); if (!pair(m) && g.dice() < 0.3) blossom(g, m - 0.9, m + 0.9, y + 0.9, 0.5, RED, 14, 0.5, 0.1) }
    if (front) { g.box(10.75, 13.95, y - 0.05, y + 0.1, 0, 0.55, '#6d5442'); g.rail(10.75, 13.95, y + 0.1, y + 1.1, 0.53, { k: 0, c: '#2d2723' }, 0) }
  }
  // Flat strips of brick between the windows, two by two
  const between = axes.slice(1).map((m, i) => (axes[i] + m) / 2).filter((_, i) => !(front && (i === 4 || i === 5)))
  for (const s of [...between, 0.22, F - 0.22]) for (const k of [-0.2, 0.2]) g.box(Math.max(0, s + k - 0.13), Math.min(E, s + k + 0.13), G + 0.05, T - 0.75, 0, 0.07, '#c9a57e', g.body, L.brickwork)
  // Frieze: a row of small crosses, blocks, and the eaves
  g.box(0, E, T - 0.72, T - 0.62, -0.02, 0.1, '#cda982', g.mid, L.brickwork); for (let s = 0.2; s < E - 0.1; s += 0.34) { g.oval(s, T - 0.38, 0.13, 0.13, 0.03, '#8f6f52', g.fine, 4); g.box(s - 0.06, s + 0.06, T - 0.2, T - 0.04, 0, 0.2, '#cda982', g.fine) }
  g.box(0, E, T - 0.04, T + 0.1, -0.1, 0.42, '#dcc59b'); g.box(0, E, T + 0.1, T + 0.22, -0.1, 0.5, '#b5683f')
}
/** Narrow, from the 1960s: wide panes in grey frames between bands of dark marble, and a wooden pergola on top. */
function glassHouse(g: Front) {
  const E = g.long, W = '#dfe2e1', D = '#4c5650', G = 4.2, high = 3.5, T = G + 3 * high
  g.wall(0, E, 0, G, stone('#5a625c')); g.shop(0.5, E - 0.5, 3.4, shopOf(13, 6), 9, 0.015); g.box(0, E, G - 0.5, G - 0.05, -0.02, 0.2, '#c9cdca')
  for (let f = 0; f < 3; f++) {
    const y = G + f * high; g.panel(0, E, y, y + high, 0, D, L.stone); g.glass(0.55, E - 0.35, y + 1.05, y + high - 0.75, 0.14, W, 3); g.panel(0.55, E - 0.35, y + 0.2, y + 0.95, 0.12, f === 1 ? '#aeb8b6' : D, f === 1 ? L.plain : L.stone); g.panel(0.55, E - 0.35, y + high - 0.7, y + high - 0.2, 0.13, '#98a3a4', L.plain, g.mid)
    for (let i = 0; i <= 3; i++) { const s = 0.5 + ((E - 0.9) * i) / 3; g.box(s, s + 0.07, y + 0.1, y + high - 0.12, 0, 0.22, W, g.mid) } for (const q of [0.95, 1.7, high - 0.75, high - 0.2]) g.box(0.5, E - 0.3, y + q, y + q + 0.07, 0, 0.2, W, g.mid); g.box(0, E, y + high - 0.1, y + high + 0.12, -0.02, 0.4, '#eceeed')
  }
  g.box(0, E, T + 0.12, T + 0.3, -0.1, 0.45, '#eceeed'); g.parapet(0, E, T + 0.3, 0.85, W, 'rail'); for (const s of [0.4, E / 2, E - 0.4]) g.box(s - 0.2, s + 0.2, T + 0.3, T + 2.4, -0.7, -0.3, '#a8583f', g.body, L.brickwork); for (let i = 0; i < 8; i++) { const s = 0.3 + (i * (E - 0.6)) / 7; g.box(s - 0.06, s + 0.06, T + 2.45, T + 2.6, -3, 0.35, '#6b4a34', g.mid) } g.box(0.1, E - 0.1, T + 2.35, T + 2.47, -0.6, -0.4, '#6b4a34')
}
/** Plain flats: the rosy house behind the empty plot, and the tall ones in Calle San Juan. */
const rosyFlats = (cols: string, floors: number, c = '#cd9680') => (g: Front) => {
  const E = g.long, H = g.H, P = plain(c), W = '#f0ebe3', G = 4; g.wall(0, E, 0, G, plain('#c9b8a4')); if (E > 7) shops(g, 0.2, E - 0.2, 3.6, Array.from({ length: Math.max(1, Math.round(E / 4.6)) }, (_, i) => shopOf([22, 14, 11, 0][i % 4], (i * 4 + 3) % 12)), null, undefined, 9, 0.015)
  g.box(0, E, G - 0.2, G + 0.1, -0.02, 0.2, W); flats(g, 0, E, G, H - 0.1, floors, cols, P, { trim: W, frame: '#f4f2ee', slab: W, bars: '#c9d0d0', reach: 0.7 }); g.box(0, E, H - 0.1, H + 0.15, -0.05, 0.4, W); g.parapet(0, E, H + 0.15, 0.85, W, 'rail')
}

// ---------------------------------------------------------------- east side

/** La Unión y el Fénix: cream stone with flat pillars, a cornice that bends with them, and a middle part that rises to a dome. */
const fenix = (middle: [number, number] | null) => (g: Front) => {
  const E = g.long, P = plain('#eee6d4'), S = '#e2d2ae', G = 4.3, high = 2.98, T = 19.2, n = Math.max(2, Math.round(E / 3.35)), ms = at(n, 0.2, E - 0.2), w = E / n
  shops(g, 0, E, G - 0.3, Array.from({ length: n }, (_, i) => shopOf([11, 2, 14, 17, 9, 24, 3, 12][i % 8], (i * 5 + 1) % 12)), stone('#cdbd9c'), S); g.box(0, E, G - 0.32, G, -0.02, 0.36, S)
  for (let f = 0; f < 5; f++) g.storey(0, E, G + f * high, G + (f + 1) * high, P, ms.map((m): Win => ({ m, w: 1.3, y: G + f * high + 0.75, h: 1.72, frame: '#4a5c6c', many: 2, set: 0.24, trim: S, wide: 0.1, rail: 0.04, bars: '#2b2d30' })))
  for (let i = 0; i <= n; i++) { const s = Math.min(E - 0.34, Math.max(0.34, i * w)); g.box(s - 0.34, s + 0.34, G, T - 0.9, 0, 0.22, S); for (let y = G + 0.5; y < T - 1; y += 0.62) g.panel(s - 0.34, s + 0.34, y, y + 0.03, 0.226, '#c9b88f', L.plain, g.fine); g.box(s - 0.44, s + 0.44, T - 0.95, T - 0.6, 0, 0.5, S) }
  g.box(0, E, T - 0.62, T - 0.4, -0.02, 0.4, S); g.box(0, E, T - 0.4, T - 0.1, -0.05, 0.75, '#e9dcbf'); g.box(0, E, T - 0.1, T + 0.05, -0.1, 0.88, S); g.parapet(0, E, T + 0.05, 0.75, '#e9dcbf', 'wall', w, -0.15)
  if (!middle) return
  const [a, b] = middle, m = (a + b) / 2, U = 22.4, top = plain('#ece2cc')
  g.storey(a, b, T, U, top, [m - 4.4, m, m + 4.4].map((s, i): Win => ({ m: s, w: i === 1 ? 1.7 : 1.2, y: T + 1.1, h: i === 1 ? 1.5 : 1.1, frame: '#dfe0dc', many: 2, trim: S, wide: 0.14 })), -0.9)
  for (const s of [a + 0.3, m - 2.1, m + 2.1, b - 0.3]) { g.box(s - 0.4, s + 0.4, T, U + 0.1, -0.9, -0.5, S); g.box(s - 0.52, s + 0.52, U + 0.1, U + 0.4, -0.95, -0.25, S); g.box(s - 0.2, s + 0.2, U + 0.4, U + 0.95, -0.75, -0.4, S, g.mid) }
  g.box(a, b, U - 0.1, U + 0.15, -1, -0.4, S); g.board([[m - 1.9, U + 0.1], [m + 1.9, U + 0.1], ...g.bow(m, 2.7, U + 0.55, 0.75).reverse()], -0.72, '#ece2cc', 0.3); g.oval(m, U + 0.42, 0.55, 0.42, -0.7, S, g.mid, 14, 0.16); for (let i = -3; i < 4; i++) g.oval(m + i * 0.22, T + 2.95 + (9 - i * i) * 0.018, 0.13, 0.2, -0.72, S, g.fine, 8)
}
/** Its dome of grey scales, with a bronze bird that opens its wings. */
function fenixRoof(t: Batch) {
  const x = -382.2, z = -106.7, a = Math.PI / 8, G = '#a9adab', B = '#5d5f57'
  turned(t, x, z, [[3.25, 22.3], [3.25, 23.3], [3.45, 23.35], [3.45, 23.6]], '#e2d2ae', 8, a); turned(t, x, z, bowl(3.2, 2.5, 23.6, 6, 0.95), G, 8, a, L.tiles); turned(t, x, z, [[0.55, 26], [0.6, 26.25], [0.35, 26.5], [0.42, 26.8], [0.1, 26.9]], '#8f938f', 10)
  const k = (p: number[][], n: number[]) => t.quad(p, n, tint(B), L.plain, true)
  turned(t, x, z, [[0.16, 26.8], [0.34, 27.2], [0.3, 27.7], [0.13, 28.05], [0.17, 28.25], [0.02, 28.45]], B, 8)
  for (const s of [-1, 1]) for (const [i, [x0, y0, x1, y1, lo]] of ([[0.15, 27.9, 0.95, 28.3, 0.75], [0.95, 28.3, 1.75, 28.95, 0.62], [1.75, 28.95, 2.35, 29.75, 0.2]] as const).entries()) k([[x + s * x0, y0 - 0.8 + i * 0.05, z], [x + s * x1, y1 - lo, z + 0.12], [x + s * x1, y1, z + 0.05], [x + s * x0, y0, z]], [0, 0.3, -0.95])
}
/** White brick with brown shutters, balconies with red undersides and a little tiled frieze over each door. */
function whiteBrick(g: Front) {
  const E = g.long, P = brick('#efe8dc'), G = 4, high = 3.04, T = G + 5 * high, ms = [1.17, 3.27, 5.45]
  g.wall(0, E, 0, G, stone('#cfc6b6')); g.shop(0.3, 2.9, 3.4, shopOf(7, 5), 9, 0.015); g.panel(3.05, 3.95, 0, 2.6, 0.015, '#5d3a2a'); g.shop(4.1, E - 0.25, 3.4, shopOf(16, 2), 9, 0.015); striped(g, 0.2, 2.7, 3.7, 1.1, '#a02f3a', '#e6dcc6'); striped(g, 4.1, E - 0.1, 3.7, 1.1, '#a02f3a', '#e6dcc6')
  for (let f = 0; f < 5; f++) { const y = G + f * high; g.storey(0, E, y, y + high, P, ms.map((m, i): Win => ({ m, w: 1.12, y: y + 0.1, h: 2.25, frame: '#7a3f2a', many: 2, leaf: i === 1 ? undefined : '#7a3f2a', open: true, rail: i === 1 ? 0.06 : 0.72, long: 2.1, bars: '#2a2624', slab: '#8f2f2c' }))); for (const m of ms) azulejo(g, m - 0.75, m + 0.75, y + 2.52, y + 2.78, 0.02, false, ['#7d5a44', '#51708a']) }
  g.box(0, E, T - 0.05, T + 0.2, -0.1, 0.5, '#e4dac8'); g.parapet(0, E, T + 0.2, 0.9, '#efe8dc', 'rail', 3.2); blossom(g, 0.4, E - 0.4, T + 0.8, -0.35, FERN, 30, 0.6, 0.16)
}
/** The narrow white house with blue tiles, crowned iron grilles, a brown bay over two floors and deep wooden eaves. */
function tileHouse(g: Front) {
  const E = g.long, P = plain('#f1efea'), G = 3.95, high = 3.12, T = G + 3 * high, m = E / 2, B = '#6b2c1f', I = '#1d2230', D = 0.82, a = m - 1.42, b = m + 1.42
  g.wall(0, E, 0, G, stone('#7a6750')); g.shop(1.75, E - 1.75, 3.3, shopOf(17, 1), 9, 0.015); for (const s of [0.95, E - 0.95]) { g.panel(s - 0.5, s + 0.5, 0, 2.75, 0.015, '#241c18'); g.panel(s - 0.38, s + 0.38, 0.2, 2.6, 0.025, '#4d5458', L.plain, g.mid) } for (let y = 0.6; y < 3.6; y += 0.6) g.panel(0, E, y, y + 0.03, 0.008, '#5f4f3d', L.plain, g.fine); striped(g, 0.1, E - 0.1, 3.7, 1, '#a02f3a', '#e6dcc6')
  for (let f = 0; f < 3; f++) {
    const y = G + f * high, last = f === 2
    g.storey(0, E, y, y + high, P, [...[0.86, E - 0.86].map((s): Win => ({ m: s, w: 0.8, y: y + (last ? 1 : 0.75), h: last ? 0.95 : 1.4, frame: '#4a2a20', set: 0.18, leaf: last ? undefined : '#5a3024' })), ...(last ? [{ m, w: 1.25, y: y + 0.12, h: 2.2, frame: '#4a2a20', set: 0.2, leaf: '#6b3526', rail: 0.8, long: 2.6, bars: I, slab: '#3a2e2a' } as Win] : [])])
    for (const s of [0.86, E - 0.86]) { // a basket of iron, with a crown above and curls at both ends
      const y0 = y + (last ? 0.86 : 0.55), y1 = y0 + (last ? 1.15 : 1.75), w = 0.53
      g.rail(s - w, s + w, y0, y1, 0.2, { k: 0, c: I }, 0); for (const q of [y0, y0 + (y1 - y0) * 0.33, y1 - 0.05]) g.box(s - w, s + w, q, q + 0.05, 0.17, 0.22, I, g.mid)
      for (const k of [-1, 1]) for (const [o, v, r] of [[0.15, y1 + 0.14, 0.09], [0.36, y1 + 0.1, 0.075], [0.15, y0 - 0.1, 0.085], [0.36, y0 - 0.08, 0.07], [0.62, y0 + 0.1, 0.06], [0.62, y1 - 0.1, 0.06]]) { g.oval(s + k * o, v, r, r, 0.2, I, g.mid, 9); g.oval(s + k * o, v, r * 0.5, r * 0.5, 0.206, '#e8e6e0', g.fine, 7) } g.oval(s, y1 + 0.3, 0.1, 0.13, 0.2, I, g.mid, 7); g.box(s - 0.13, s + 0.13, y1 + 0.18, y1 + 0.23, 0.18, 0.22, I, g.mid)
    }
    azulejo(g, 0, E, y + high - 0.13, y + high + 0.13, 0.02, false)
  }
  azulejo(g, 0, 0.26, G, T, 0.024, true); azulejo(g, E - 0.26, E, G, T, 0.024, true)
  // The bay: three round arches on each floor, blue glass in the tops
  g.bay(a, b, [G + 0.05, G + high, G + high * 2], D, { c: B, glass: B, n: 3, low: 0.95, arch: true, foot: true })
  for (let f = 0; f < 2; f++) { const y = G + f * high, w = (b - a - 0.13) / 3; for (let i = 0; i < 3; i++) { const s = a + 0.13 + i * w + (w - 0.13) / 2, r = (w - 0.13) / 2; g.panel(s - r + 0.02, s + r - 0.02, y + 0.16, y + 0.86, D + 0.012, '#d9d6cf', L.plain, g.mid); g.rail(s - r + 0.02, s + r - 0.02, y + 0.16, y + 0.86, D + 0.03, { k: 0, c: I }); g.oval(s, y + 0.52, 0.17, 0.2, D + 0.04, I, g.fine, 9, 0.35); g.plate([...g.bow(s, r * 2, y + high - 0.32 - r, r), [s + r, y + high - 0.62 - r], [s - r, y + high - 0.62 - r]].filter((q, j, l) => !j || Math.hypot(q[0] - l[j - 1][0], q[1] - l[j - 1][1]) > 0.004) as P2[], D - 0.05, '#4f90ab', g.mid) } }
  azulejo(g, a - 0.02, b + 0.02, G + high - 0.3, G + high - 0.02, D + 0.075, false, ['#a8452f', '#3f5f8a']); g.box(a - 0.1, b + 0.1, G + high * 2 - 0.02, G + high * 2 + 0.08, 0, D + 0.24, '#33231d')
  // The door to the upper balcony below a broken gable
  g.box(m - 0.95, m + 0.95, T - 0.72, T - 0.6, 0, 0.18, P.c); for (const k of [-1, 1]) { const p: P2[] = [[m + k * 0.95, T - 0.6], [m + k * 0.95, T - 0.5], [m + k * 0.3, T - 0.3], [m + k * 0.3, T - 0.5]]; g.plate(k > 0 ? p : p.reverse(), 0.18, '#e6e3dc', g.mid, 0.18); g.box(m + k * 0.86 - 0.12, m + k * 0.86 + 0.12, T - 1.2, T - 0.72, 0, 0.1, '#e6e3dc', g.mid) } g.oval(m, T - 0.42, 0.13, 0.13, 0.12, '#e6e3dc', g.mid, 10); blossom(g, m - 1.1, m + 1.1, G + high * 2 + 1, 0.72, ['#8fae3a', '#b9b43a', '#5f8a34', '#d1c04a'], 34, 0.6, 0.14)
  // Deep eaves: dark beams with white tiles between them
  const O = 1.05; g.box(0, E, T + 0.02, T + 0.14, 0, O, '#2c201c'); for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) { const s = 0.15 + (i * (E - 0.3)) / 12; g.flat(s + 0.1, s + (E - 0.3) / 12 - 0.1, T + 0.012, 0.1 + j * 0.32, 0.29 + j * 0.32, '#cfd2d2', true, g.mid) }
  for (let s = 0.1; s < E; s += 0.3) g.box(s - 0.08, s + 0.08, T + 0.14, T + 0.26, 0, O + 0.12, '#4a342c', g.mid)
  // A small white gable on the roof
  g.box(m - 1.15, m + 1.15, T + 0.3, T + 2.05, -1.9, -0.8, '#f1efea'); g.box(m - 1.3, m + 1.3, T + 2.05, T + 2.2, -1.9, -0.65, '#e6e3dc'); g.board([[m - 1.3, T + 2.2], [m + 1.3, T + 2.2], [m, T + 2.85]], -0.68, '#f1efea', 0.9); g.oval(m, T + 1.25, 0.6, 0.45, -0.79, '#4d6796', g.mid, 16); g.oval(m, T + 1.25, 0.48, 0.34, -0.785, '#e9e8e2', g.mid, 16); g.board([[m - 0.08, T + 2.8], [m + 0.08, T + 2.8], [m, T + 3.3]], -0.7, '#e6e3dc', 0.14)
}
/** Ochre with white shutters and black balconies, and a pergola on the roof. */
const ochreHouse = (main: boolean) => (g: Front) => {
  const E = g.long, P = plain('#e2a36c'), S = '#e8d3ab', G = 4.15, high = 3.1, T = G + 3 * high, ms = main ? [2.75, 5.2, 7.65, 9.9] : [1.9, 5]
  g.wall(0, E, 0, G, stone('#c9a77c')); for (const [a, b, id] of main ? [[0.4, 3.3, shopOf(16, 6)], [3.9, 6.9, shopOf(17, 3)], [7.5, 9.8, shopOf(11, 5)]] : [[0.5, 3.3, shopOf(6, 2)], [3.9, 6.6, shopOf(10, 4)]]) g.shop(a, b, 3.4, id, 9, 0.015); if (main) striped(g, 0.3, 10, 3.75, 1.2, '#a02f3a', '#e6dcc6'); g.box(0, E, G - 0.2, G, -0.02, 0.16, S)
  for (let f = 0; f < 3; f++) { const y = G + f * high; g.storey(0, E, y, y + high, P, ms.map((m, i): Win => ({ m, w: 1.15, y: y + 0.12, h: 2.3, frame: '#eeece6', many: 2, leaf: (i + f) % 3 === 2 ? undefined : '#eeece6', open: (i + f) % 3 === 0, rail: 0.78, long: 1.95, bars: '#1f2022', slab: S }))); for (const [i, m] of ms.entries()) if (f === 0 || (i + f) % 3 === 1) blossom(g, m - 0.95, m + 0.95, y + (f ? 1 : 0.75), 0.8, f ? RED : [...PINK, ...RED], f ? 22 : 44, f ? 0.25 : 0.7, 0.12) }
  if (main) g.box(0, 1.35, G, T, 0, 0.05, '#d9ae6e', g.body, L.stone)
  g.box(0, E, T - 0.05, T + 0.12, -0.02, 0.35, S); g.box(0, E, T + 0.12, T + 0.34, -0.1, 0.72, S); g.parapet(0, E, T + 0.34, 0.75, P.c, 'wall', 0, -0.05, S); for (let i = 0, n = Math.round(E / 0.8); i <= n; i++) { const s = 0.2 + (i * (E - 0.4)) / n; g.box(s - 0.06, s + 0.06, T + 2.75, T + 2.92, -2.6, 0.25, '#3c4568', g.mid) } g.box(0.1, E - 0.1, T + 2.6, T + 2.76, -0.5, -0.36, '#3c4568'); for (const s of [0.4, E / 2, E - 0.4]) g.box(s - 0.08, s + 0.08, T + 0.4, T + 2.6, -0.5, -0.36, '#3c4568'); blossom(g, 0.5, E - 0.5, T + 1.35, -0.3, FERN, 40, 0.5, 0.15)
}
/** The rich one at the corner of Calle San Juan: ochre brick, yellow stucco, tall white shutters and a red cornice. */
const redCornice = (main: boolean) => (g: Front) => {
  const E = g.long, P = brick('#d6a066'), Y = '#e8cc88', R = '#b0432e', G = 4.4, high = 3.12, T = G + 3 * high, F = main ? E : E - 0.82, ms = at(main ? 4 : 3, 0.8, F - 0.8)
  shops(g, 0, F, 3.9, main ? [shopOf(17, 8), shopOf(16, 11), shopOf(18, 1)] : [shopOf(11, 0), shopOf(15, 5)], plain('#b0553a'), R); if (main) striped(g, 0.4, F - 0.4, 3.8, 1.2, '#a02f3a', '#e6dcc6'); else g.wall(F, E, 0, G, plain('#b0553a')); g.box(0, E, G - 0.35, G, -0.02, 0.24, R)
  for (let f = 0; f < 3; f++) {
    const y = G + f * high; g.storey(0, E, y, y + high, P, ms.map((m, i): Win => ({ m, w: 1.12, y: y + 0.12, h: 2.42, frame: '#f1eee6', many: 2, leaf: (i + f) % 2 ? '#f1eee6' : undefined, trim: Y, wide: 0.2, deep: 0.09, rail: 0.5, long: 1.95, bars: '#232426', slab: '#c9b27a' })))
    for (const m of ms) { g.box(m - 0.84, m + 0.84, y + 2.72, y + 2.86, 0, 0.24, Y); g.oval(m, y + 2.62, 0.17, 0.2, 0.12, Y, g.mid, 9, 0.2); for (const k of [-1, 1]) { g.oval(m + k * 0.45, y + 2.64, 0.17, 0.09, 0.11, '#d9b96e', g.fine, 8, 0.2); g.box(m + k * 0.74 - 0.1, m + k * 0.74 + 0.1, y + 2.3, y + 2.72, 0, 0.18, Y, g.mid) } } if (f) g.box(0, E, y - 0.08, y + 0.08, -0.02, 0.08, Y, g.mid)
  }
  g.quoins(main ? 0 : F, G, T, main ? 1 : -1, Y); g.box(0, E, T, T + 0.5, -0.02, 0.1, R); for (let s = 0.4; s < E - 0.2; s += 0.62) { g.box(s - 0.11, s + 0.11, T + 0.08, T + 0.5, 0, 0.55, Y, g.mid); g.oval(s + 0.31, T + 0.27, 0.12, 0.12, 0.11, Y, g.fine, 8, 0.3) } g.box(0, E, T + 0.5, T + 0.72, -0.1, 0.85, R); g.box(0, E, T + 0.72, T + 0.86, -0.1, 1, '#c25a40')
}

export const FLORES: House[] = [
  SAN_PEDRO,
  { name: 'yellow house, number 9', s: 42, at: [-424, -113], far: 14, h: h => (h > 15 && h < 18 ? 14.2 : h > 18 ? 17.2 : h), fit: true, side: '#e0ab3c', bare: true, fronts: [[[[-428.51, -106.03], [-427.12, -106.75], [-417.09, -109.85]], yellowHouse], [[[-433.14, -116.85], [-428.51, -106.03]], yellowSide]] },
  { name: 'ochre house with a blue awning', s: 241, at: [-416, -114], far: 12, h: h => (h < 18 ? 14.08 : h < 21 ? 17 : h), fit: true, side: '#dcb77c', bare: true, fronts: [[[[-417.09, -109.86], [-414.89, -110.52], [-414.84, -110.36], [-412.3, -110.86]], ochreSlim]] },
  { name: 'brick house with the pharmacy', s: 89, at: [-408, -117], far: 12, h: h => (h > 15 ? 16.85 : h), side: '#cfa284', fronts: [[[[-412.28, -110.73], [-403.87, -112.87]], pharmacy(true)], [[[-403.87, -112.87], [-403.27, -121.04]], pharmacy(false)]], roof: (t, c) => slope(t, [c(-412.28, -110.73), c(-403.87, -112.87), c(-403.27, -121.04)], 17, 0.6, 1.9, 0.75, '#b86a48') },
  { name: 'yellow corner of Calle Ruipérez', s: 156, at: [-436, -107], far: 12, h: h => (h < 15 ? 13.1 : 13.1), side: '#e0b25a', bare: true, fronts: [[[[-436.03, -101.33], [-432.12, -102.52]], cornerHouse(1)], [[[-432.12, -102.52], [-434.61, -108.75], [-437.24, -114.3]], cornerHouse(4)]] },
  { name: 'white house in Calle Jiménez Baeza', s: 139, at: [-442, -103], far: 12, h: h => (h > 15 && h < 18 ? 14.05 : h), fit: true, side: '#e2d9d0', bare: true, fronts: [[[[-444.01, -98.75], [-436.03, -101.33]], whiteHouse], [[[-445.6, -101.39], [-444.01, -98.75]], whiteHouse]] },
  { name: 'brick house, number 6', s: 207, at: [-441, -84], far: 16, h: h => (h > 15 ? 16.7 : h), side: '#c9ad8c', fronts: [[[[-425.73, -82.54], [-431.56, -95.45], [-431.69, -96.42], [-431.45, -97.48]], brickBig(true)], [[[-431.45, -97.48], [-459.86, -87.61]], brickBig(false)]], roof: (t, c) => slope(t, [c(-425.73, -82.54), c(-431.56, -95.45), c(-431.69, -96.42), c(-431.45, -97.48), c(-459.86, -87.61)], 16.92, 0.5, 3.2, 1.05, '#b9693f') },
  { name: 'narrow house of glass', s: 144, at: [-427, -79], far: 8, h: () => 14.7, side: '#a9a597', bare: true, fronts: [[[[-423.33, -77.26], [-425.73, -82.54]], glassHouse]] },
  { name: 'rosy house behind the plot', s: 82, at: [-436, -62], far: 16, side: '#cf9e8a', fronts: [[[[-441.46, -54.07], [-426.29, -62.17]], rosyFlats('wbwwbw', 4)], [[[-426.29, -62.17], [-427.8, -64.93]], rosyFlats('w', 4)], [[[-427.8, -64.93], [-429.86, -68.72]], rosyFlats('ww', 5)], [[[-429.86, -68.72], [-433.8, -66.65]], rosyFlats('ww', 5)], [[[-446.85, -61.49], [-443.93, -55.27], [-441.46, -54.07]], rosyFlats('bwb', 4)]] },
  { name: 'La Unión y el Fénix', s: 155, at: [-381, -103], far: 16, h: h => (h < 6 || h > 18 && h < 21 ? 19.2 : h > 21 && h < 24 ? 19.2 : 22.6), side: '#e6dcc6', bare: true,
    fronts: [[[[-392.33, -109.23], [-393.35, -108.12], [-392.44, -106.83], [-392.46, -105.23], [-393.53, -99.57]], fenix(null)], [[[-368.27, -106.54], [-372.14, -110.39], [-375.67, -110.18], [-378.91, -109.99], [-378.95, -110.55], [-380.34, -110.47], [-384.05, -110.26], [-385.36, -110.18], [-385.31, -109.64], [-389.09, -109.42], [-392.33, -109.23]], fenix([9, 21.2])], [[[-368.35, -94.62], [-368.27, -106.54]], fenix(null)]], roof: fenixRoof },
  { name: 'flats behind Calle San Juan', s: 157, at: [-376, -87], far: 9, side: '#cdbfae', h: h => (h > 30 ? 28.4 : h), fronts: [[[[-380.69, -77.98], [-369.22, -80.38]], rosyFlats('bwwb', 6, '#dcc9ae')], [[[-369.22, -80.38], [-368.35, -94.62]], rosyFlats('wbwbw', 6, '#dcc9ae')]] },
  { name: 'white brick with red balconies', s: 201, at: [-389, -97], far: 8, h: h => (h > 18 ? 19.2 : h), side: '#e2dacc', bare: true, fronts: [[[[-393.53, -99.57], [-393.98, -97.28], [-393.4, -95.5], [-392.64, -93.09]], whiteBrick]] },
  { name: 'white house with blue tiles', s: 71, at: [-387, -91], far: 8, h: h => (h > 12 && h < 15 ? 13.3 : h), side: '#e6e3dc', bare: true, fronts: [[[[-392.64, -93.09], [-390.82, -87.32]], tileHouse]], roof: (t, c) => { const a = c(-392.64, -93.09), b = c(-390.82, -87.32), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: P2 = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], o = (p: P2, d: number, y: number) => [p[0] + n[0] * d, y, p[1] + n[1] * d]; tiled(t, o(a, 1.25, 13.52), o(b, 1.25, 13.52), o(b, -1.6, 14.5), o(a, -1.6, 14.5), '#5a4038'); tiled(t, o(b, -3.4, 13.4), o(a, -3.4, 13.4), o(a, -1.6, 14.5), o(b, -1.6, 14.5), '#5a4038') } },
  { name: 'ochre house with white shutters', s: 147, at: [-386, -82], far: 7, h: h => (h > 15 && h < 18 ? 13.45 : h > 18 ? 16.4 : h), fit: true, side: '#dba87c', bare: true, fronts: [[[[-390.82, -87.32], [-387.72, -77.53], [-387.61, -76.53]], ochreHouse(true)], [[[-387.61, -76.53], [-383.4, -77.41], [-380.69, -77.98]], ochreHouse(false)]] },
  { name: 'red cornice at Calle San Juan', s: 166, at: [-386, -67], far: 9, h: h => (h > 12 && h < 15 ? 13.76 : h > 15 ? 14.2 : h), side: '#cf9f74', bare: true, fronts: [[[[-391.59, -70.85], [-388.36, -59.83]], redCornice(true)], [[[-381.23, -73.54], [-391.15, -71.54], [-391.59, -70.85]], redCornice(false)]], roof: (t, c) => slope(t, [c(-381.23, -73.54), c(-391.15, -71.54), c(-391.59, -70.85), c(-388.36, -59.83)], 14.62, 0.95, 2.8, 1, '#b9693f') },
]
