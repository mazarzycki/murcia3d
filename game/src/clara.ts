import type { Batch } from './chunk'
import { brick, plain, stone, type Front, type Win } from './fronts'
import { colour as tone, type P2 } from './granvia'
import { at, bowl, figure, gable, tiled, turned, type House } from './parts'
import { L } from './textures'

/**
 * Santa Clara la Real: the tall front of the church with its wooden lattices, where the nuns could look out without being seen, the portal of pale
 * stone, the dome with blue tiles, the gate with the nun, and the wings of the convent around the courtyard. Outline from the land registry, roofs
 * from the official aerial photograph, the rest was measured and described by eye on photographs. See FACTS.md.
 */
const BR = brick('#d3b79b'), CREAM = plain('#ecdcc6'), EGG = plain('#f0d9ae'), GOLD = '#e0ab4c', ST = '#dccdb0', SHADE = '#c4b392', LATTICE = '#4a2c24', DARK = '#2b1f1b'
/** The church front from left to right. */
export const CLARA_FRONT: P2[] = [[-155.4, -454.85], [-141.45, -455.1]]
const DEPTH = 4.6

/** A wooden lattice in an opening. */
function lattice(g: Front, a: number, b: number, y0: number, y1: number, d = -0.12, open = false) {
  g.panel(a, b, y0, y1, d - 0.05, open ? '#6d4a3e' : DARK, L.plain, g.body); const n = Math.max(3, Math.round((b - a) / 0.17)), m = Math.max(3, Math.round((y1 - y0) / 0.17))
  for (let i = 1; i < n; i++) { const s = a + ((b - a) * i) / n; g.panel(s - 0.032, s + 0.032, y0, y1, d, LATTICE, L.plain, g.mid) } for (let i = 1; i < m; i++) { const y = y0 + ((y1 - y0) * i) / m; g.panel(a, b, y - 0.032, y + 0.032, d + 0.004, '#573529', L.plain, g.mid) }
  g.box(a, b, y0, y0 + 0.09, d - 0.05, d + 0.06, LATTICE, g.mid); g.box(a, b, y1 - 0.09, y1, d - 0.05, d + 0.06, LATTICE, g.mid); for (const s of [a, b - 0.09]) g.box(s, s + 0.09, y0, y1, d - 0.05, d + 0.06, LATTICE, g.mid)
}
/** Openings in a cream wall, each with its lattice. */
function lookouts(g: Front, a: number, b: number, y0: number, y1: number, list: [number, number][], h0: number, h1: number) {
  g.wall(a, b, y0, y1, CREAM, list.map(([p, q]) => ({ a: p, b: q, y0: h0, y1: h1 }))); for (const [p, q] of list) { lattice(g, p, q, h0, h1); g.end(p, h0, h1, -0.18, 0, CREAM.c, 1); g.end(q, h0, h1, -0.18, 0, CREAM.c, -1); g.flat(p, q, h1, -0.18, 0, CREAM.c, true); g.flat(p, q, h0, -0.18, 0, CREAM.c) }
}
const moulding = (g: Front, a: number, b: number, y: number, deep = 0.45) => { g.box(a, b, y, y + 0.18, -0.02, deep * 0.45, CREAM.c); g.box(a, b, y + 0.18, y + 0.36, -0.02, deep * 0.75, GOLD); g.box(a, b, y + 0.36, y + 0.5, -0.02, deep, '#efe3cc') }
const ROWS: [number, number][] = [[0.7, 2.5], [3.35, 5.25], [6, 7.95], [8.65, 10.55], [11.4, 13.2]], BASE = 9.1, MID = 14.75, EAVE = 19.4
function front(g: Front) {
  const E = g.long, m = E / 2 + 0.02
  // Brick, with flat pillars, below; side windows and ovals with yellow frames
  g.storey(0, E, 0, BASE, BR, [1.72, E - 1.72].flatMap((s): Win[] => [{ m: s, w: 1.2, y: 3.75, h: 1.05, set: 0.3, frame: DARK, clear: true, trim: GOLD, wide: 0.13, deep: 0.05 }]))
  for (const [a, b] of [[0, 1.1], [2.5, 3.6], [E - 3.6, E - 2.5], [E - 1.1, E]]) g.box(a, b, 0, BASE, 0, 0.14, BR.c, g.body, L.brickwork); g.box(0, E, 0, 0.55, -0.02, 0.22, '#cbbda3', g.body, L.stone)
  for (const s of [1.72, E - 1.72]) { g.oval(s, 1.45, 0.66, 0.76, 0.05, GOLD, g.body, 20); g.oval(s, 1.45, 0.5, 0.6, 0.06, DARK, g.body, 18); for (let k = -1; k < 2; k++) { g.panel(s + k * 0.24 - 0.015, s + k * 0.24 + 0.015, 0.95, 1.95, 0.07, '#6a5348', L.plain, g.fine); g.panel(s - 0.45, s + 0.45, 1.44 + k * 0.26, 1.47 + k * 0.26, 0.07, '#6a5348', L.plain, g.fine) } lattice(g, s - 0.55, s + 0.55, 3.8, 4.75, -0.05) }
  for (const s of [3.05, E - 3.05]) g.lantern(s, 2.7, 0.14)
  // The portal of pale stone: door, carved frieze, the saint in her niche between two busts, two windows behind iron
  g.panel(m - 2.95, m + 2.95, 0, 8.75, 0.05, ST, L.stone, g.body); for (const k of [-1, 1]) { const x = m + k * 2.95; g.end(x, 0, 8.75, 0, 0.05, ST, k as 1 | -1) }
  for (let y = 0.9; y < 8.6; y += 0.62) g.panel(m - 2.95, m + 2.95, y, y + 0.02, 0.056, '#b8a988', L.plain, g.fine)
  g.panel(m - 1.05, m + 1.05, 0, 2.7, 0.07, '#5d3626', L.plain, g.body); for (const k of [-1, 1]) for (let i = 0; i < 4; i++) for (const o of [0.3, 0.76]) { g.panel(m + k * o - 0.18, m + k * o + 0.18, 0.18 + i * 0.63, 0.68 + i * 0.63, 0.08, '#74472f', L.plain, g.mid); g.oval(m + k * o, 0.43 + i * 0.63, 0.045, 0.045, 0.09, '#c9a35a', g.fine, 6) }
  for (const k of [-1, 1]) { g.box(m + k * 1.28 - 0.22, m + k * 1.28 + 0.22, 0, 2.75, 0, 0.3, '#e6dac0'); for (const [o, w] of [[1.78, 0.2], [2.28, 0.2]]) { g.box(m + k * o - w, m + k * o + w, 0, 2.8, 0, 0.26, '#e2d5ba'); g.box(m + k * o - w - 0.07, m + k * o + w + 0.07, 0, 0.5, 0, 0.34, SHADE, g.mid); g.box(m + k * o - w - 0.06, m + k * o + w + 0.06, 2.6, 2.8, 0, 0.36, '#e6dac0', g.mid) } }
  g.box(m - 1.5, m + 1.5, 2.72, 2.95, 0, 0.34, '#e6dac0'); g.box(m - 2.6, m + 2.6, 2.95, 3.6, 0, 0.24, '#e2d5ba'); for (let i = 0; i < 17; i++) { const s = m - 2.45 + i * 0.306; g.oval(s, 3.28, 0.12, 0.2, 0.255, i % 2 ? SHADE : '#cdbd9c', g.mid, 9, 0.25); if (i % 4 === 2) g.oval(s, 3.28, 0.07, 0.1, 0.27, '#a89672', g.fine, 7) } g.box(m - 2.85, m + 2.85, 3.6, 3.76, 0, 0.42, '#e6dac0'); g.box(m - 2.95, m + 2.95, 3.76, 3.92, 0, 0.58, ST)
  for (let s = m - 2.8; s < m + 2.8; s += 0.24) g.box(s, s + 0.11, 3.5, 3.6, 0, 0.36, SHADE, g.fine)
  g.box(m - 1.05, m + 1.05, 3.92, 4.3, 0, 0.36, '#e2d5ba'); for (const k of [-1, 1]) { g.column(m + k * 0.82, 0.24, 4.3, 5.9, 0.12, '#e6dac0', 0.9); g.box(m + k * 0.82 - 0.2, m + k * 0.82 + 0.2, 5.85, 6.05, 0, 0.42, ST, g.mid); g.box(m + k * 0.82 - 0.19, m + k * 0.82 + 0.19, 4.2, 4.38, 0, 0.42, ST, g.mid) }
  g.panel(m - 0.55, m + 0.55, 4.3, 5.6, 0.062, '#a48f6c', L.plain, g.body); g.plate([[m - 0.55, 5.6], [m + 0.55, 5.6], ...g.bow(m, 1.1, 5.6, 0.52, 10).reverse()], 0.062, '#a48f6c', g.body); for (let i = 0; i < 7; i++) { const a = 0.3 + i * 0.42; g.plate([[m, 5.6], [m + Math.cos(a - 0.12) * 0.5, 5.6 + Math.sin(a - 0.12) * 0.47], [m + Math.cos(a + 0.12) * 0.5, 5.6 + Math.sin(a + 0.12) * 0.47]], 0.075, '#d8c8a8', g.mid) } g.ring(m, 1.1, 5.6, 0.52, 0.12, 0.16, '#e6dac0'); figure(g, m, 4.34, 1.42, 0.26, '#e9e0cc', 1)
  g.box(m - 1.12, m + 1.12, 6.05, 6.35, 0, 0.3, '#e2d5ba'); g.box(m - 1.22, m + 1.22, 6.35, 6.5, 0, 0.46, ST); for (const k of [-1, 1]) { const p: P2[] = [[m + k * 1.2, 6.5], [m + k * 0.35, 6.5], [m + k * 0.45, 6.95], [m + k * 0.8, 6.85]]; g.plate(k > 0 ? p : p.reverse(), 0.34, '#e2d5ba', g.mid, 0.3) } g.oval(m, 6.95, 0.42, 0.5, 0.3, '#d8c8a8', g.mid, 12, 0.12); g.oval(m, 7.02, 0.24, 0.3, 0.32, SHADE, g.mid, 10); g.box(m - 0.09, m + 0.09, 7.4, 8.05, 0.1, 0.26, '#e2d5ba', g.mid); g.oval(m, 8.15, 0.16, 0.18, 0.26, '#d8c8a8', g.mid, 8)
  for (const k of [-1, 1]) { const x = m + k * 1.78; g.box(x - 0.24, x + 0.24, 3.92, 4.45, 0, 0.4, '#e2d5ba', g.mid); g.column(x, 0.22, 4.45, 5, 0.2, '#e6dac0', 1.05); g.oval(x, 5.2, 0.16, 0.2, 0.36, '#e6dac0', g.mid, 9); g.column(x, 0.22, 5.02, 5.38, 0.13, '#e6dac0', 1)
    const w = m + k * 2.05; g.box(w - 0.68, w + 0.68, 6.45, 8.3, 0.03, 0.1, '#e6dac0', g.mid); g.panel(w - 0.5, w + 0.5, 6.65, 8.1, 0.105, DARK, L.plain, g.body); for (let i = 1; i < 6; i++) { g.panel(w - 0.5 + i * 0.167 - 0.015, w - 0.5 + i * 0.167 + 0.015, 6.65, 8.1, 0.115, '#5a4a42', L.plain, g.fine); g.panel(w - 0.5, w + 0.5, 6.65 + i * 0.24 - 0.012, 6.65 + i * 0.24 + 0.012, 0.115, '#5a4a42', L.plain, g.fine) } }
  // Two rows of lookouts, a cornice, and the row with the towers
  moulding(g, -0.1, E + 0.1, BASE - 0.05, 0.42); g.box(0, E, BASE + 0.45, BASE + 0.75, -0.02, 0.05, '#e5d6bd'); lookouts(g, 0, E, BASE + 0.45, 12.25, ROWS, 9.85, 11.95); lookouts(g, 0, E, 12.25, MID, ROWS, 12.45, 14.45); g.box(0, E, 12.18, 12.3, -0.02, 0.04, '#f2e7d2', g.mid); moulding(g, -0.12, E + 0.12, MID, 0.5)
  const T = MID + 0.5, [l, r] = [3.35, E - 3.35]
  lookouts(g, 0, l, T, EAVE, [ROWS[0]], 17.25, 18.95); lookouts(g, r, E, T, EAVE, [ROWS[4]], 17.25, 18.95); for (const [p, q] of [ROWS[0], ROWS[4]]) { g.box(p - 0.2, q + 0.2, T + 0.1, 17.1, 0, 0.18, LATTICE, g.mid); lattice(g, p - 0.2, q + 0.2, T + 0.1, 17.1, 0.24) }
  const top = 17.55; g.wall(l, r, T, top, CREAM, [], -0.02); g.back(l, r, T, top, -0.35, CREAM.c); for (const [p, q] of [[l + 0.05, l + 2.2], [r - 2.2, r - 0.05]]) { lattice(g, p, q, T + 0.15, 16.95, 0.12, true); g.box(p, q, T + 0.02, T + 0.15, 0, 0.16, LATTICE, g.mid) }
  // The gable in the middle: an arch with the monstrance and the arms
  const w = 1.55; g.board([[m - w, top], [m + w, top], ...g.bow(m, w * 2, top, 1.05, 14).reverse()], 0.05, CREAM.c, 0.4); g.ring(m, w * 2, top, 1.05, 0.22, 0.24, GOLD, 0.62, g.body); g.ring(m, w * 2 + 0.44, top, 1.27, 0.09, 0.3, '#efe3cc', 0.7, g.body); g.box(l, m - w, top - 0.12, top + 0.12, -0.4, 0.22, GOLD); g.box(m + w, r, top - 0.12, top + 0.12, -0.4, 0.22, GOLD); g.box(m - w, m + w, T, top, -0.02, 0.05, CREAM.c, g.body)
  g.box(m - 0.75, m + 0.75, T + 0.05, T + 2, 0.05, 0.1, '#d9c9b0', g.mid); g.panel(m - 0.66, m + 0.66, T + 0.14, T + 1.91, 0.11, '#f3e8d6', L.plain, g.mid); g.oval(m, T + 0.9, 0.44, 0.52, 0.12, '#8f8a86', g.mid, 16); g.oval(m, T + 0.9, 0.35, 0.43, 0.126, '#3b3a3c', g.mid, 16); for (const [o, y, c] of [[-0.14, 1.05, '#d8d0c0'], [0.14, 0.76, '#d8d0c0'], [0.13, 1.06, '#8a4a3a'], [-0.13, 0.76, '#8a4a3a']] as const) g.oval(m + o, T + y, 0.12, 0.14, 0.132, c, g.fine, 9); for (let i = -2; i < 3; i++) g.oval(m + i * 0.15, T + 1.55 + (i % 2 ? 0 : 0.05), 0.06, 0.08, 0.12, '#6b6460', g.fine, 7)
  g.oval(m, T + 2.95, 0.24, 0.24, 0.07, '#4a4b4e', g.mid, 14, 0.3); g.oval(m, T + 2.95, 0.12, 0.12, 0.08, '#e9e0cc', g.mid, 12); g.panel(m - 0.03, m + 0.03, T + 2.3, T + 2.75, 0.07, '#4a4b4e', L.plain, g.mid); g.oval(m, T + 2.3, 0.18, 0.06, 0.07, '#4a4b4e', g.mid, 10)
  for (const [a, b] of [[0, l], [r, E]]) { g.box(a - 0.12, b + 0.12, EAVE - 0.3, EAVE - 0.05, -0.02, 0.3, GOLD); g.box(a - 0.35, b + 0.35, EAVE - 0.05, EAVE + 0.12, -0.05, 0.6, '#e0913a') }
}
/** The narrow sides and the back of the tall part. */
const flank = (y0: number) => (g: Front) => {
  const E = g.long, w: [number, number][] = [[0.8, 2.3], [2.9, 4.1]].filter(([, b]) => b < E) as [number, number][]; g.wall(0, E, y0, BASE, BR); moulding(g, 0, E, BASE - 0.05, 0.42); lookouts(g, 0, E, BASE + 0.45, 12.25, w, 9.85, 11.95); lookouts(g, 0, E, 12.25, MID, w, 12.45, 14.45); moulding(g, 0, E, MID, 0.5)
}
const towerSide = (g: Front) => { const E = g.long; lookouts(g, 0, E, MID + 0.5, EAVE, [[0.7, E - 0.7]], 17.25, 18.95); g.box(0.5, E - 0.5, MID + 0.6, 17.1, 0, 0.18, LATTICE, g.mid); lattice(g, 0.5, E - 0.5, MID + 0.6, 17.1, 0.24); g.box(-0.1, E + 0.1, EAVE - 0.3, EAVE - 0.05, -0.02, 0.3, GOLD); g.box(-0.3, E + 0.3, EAVE - 0.05, EAVE + 0.12, -0.05, 0.6, '#e0913a') }

// ---------------------------------------------------------------- the church behind it, and the convent

/** Metres along the church to the north (v) from its front, and to the east (u). */
const C = (u: number, v: number): P2 => [-155.4 + u * 0.99984 + v * -0.05, -455.1 - u * 0.018 - v * 0.9987]
const NAVE = 10.4, DOME: P2 = [-149.4, -477.4]
/** The low wall towards the avenue: brick with buttresses that carry small roofs. */
function chapels(g: Front) {
  const E = g.long, n = 6, w = E / n; g.storey(0, E, 0, 6.8, BR, Array.from({ length: n }, (_, i): Win => ({ m: (i + 0.5) * w, w: 0.8, y: 4.4, h: 1, set: 0.3, frame: DARK, clear: true, trim: GOLD, wide: 0.12 }))); g.box(0, E, 0, 0.9, -0.02, 0.12, '#cbbda3', g.body, L.stone); g.box(0, E, 6.65, 6.85, -0.02, 0.3, ST)
  for (let i = 0; i <= n; i++) { const s = Math.min(E - 0.5, Math.max(0.5, i * w)); g.box(s - 0.45, s + 0.45, 0, 5.6, 0, 0.7, BR.c, g.body, L.brickwork); g.plate([[s - 0.55, 5.6], [s + 0.55, 5.6], [s + 0.5, 6], [s - 0.5, 6]], 0.8, '#b98a64', g.body, 0.8) }
}
/** The wall of the nave above it. */
function nave(g: Front) {
  const E = g.long, n = 5, w = E / n; g.storey(0, E, 6, NAVE, BR, Array.from({ length: n }, (_, i): Win => ({ m: (i + 0.5) * w, w: 1.05, y: 7.7, h: 1.4, set: 0.3, frame: '#4a4642', clear: true, trim: GOLD, wide: 0.14 }))); g.box(0, E, NAVE - 0.35, NAVE, -0.02, 0.3, ST); for (let i = 0; i <= n; i++) { const s = Math.min(E - 0.5, Math.max(0.5, i * w)); g.box(s - 0.42, s + 0.42, 6, 9.3, 0, 0.6, BR.c, g.body, L.brickwork) }
}
/** Cream walls of the convent. */
const cream = (axes: number, H: number) => (g: Front) => { const E = g.long; g.storey(0, E, 0, H, EGG, at(axes, 1, E - 1).flatMap((m, i): Win[] => [{ m, w: 0.9, y: 1.2, h: 1.1, set: 0.3, frame: DARK, grille: true, clear: true }, ...(H > 6 ? [{ m: m + (i % 2 ? 0.3 : 0), w: 0.9, y: 4.6, h: 1.2, set: 0.3, frame: DARK, clear: true, ...(i % 2 ? {} : { rail: 0.35, bars: '#33302e' }) } as Win] : [])])); g.box(0, E, 0, 0.6, -0.02, 0.05, '#d8c39c', g.body, L.stone); g.box(0, E, H - 0.12, H + 0.06, -0.1, 0.45, '#b98a64') }
/** The old house beside the small garden: two storeys, balconies and a round arch. */
function houseEast(g: Front) {
  const E = g.long; g.storey(0, E, 0, 7.1, EGG, [{ m: E - 1.6, w: 1.7, y: 0.02, h: 2, arch: 0.85, set: 0.4, frame: DARK, grille: true, clear: true }, { m: 2.3, w: 0.8, y: 1.3, h: 0.7, set: 0.3, frame: DARK, clear: true }, { m: 1.9, w: 1, y: 3.3, h: 1.9, set: 0.35, frame: '#4a3a30', rail: 0.4, long: 1.6, bars: '#33302e', slab: '#d8c39c' }, { m: 4.4, w: 0.7, y: 3.9, h: 0.9, set: 0.3, frame: DARK, clear: true }, { m: 6.7, w: 1, y: 3.3, h: 1.9, set: 0.35, frame: '#4a3a30', rail: 0.4, long: 1.6, bars: '#33302e', slab: '#d8c39c' }, { m: 5.5, w: 0.7, y: 5.6, h: 0.8, set: 0.3, frame: DARK, clear: true }, { m: E - 0.9, w: 0.9, y: 5.4, h: 1, set: 0.3, frame: DARK, clear: true }])
  g.lantern(E - 3.4, 2.2); g.box(0, E, 7, 7.2, -0.1, 0.5, '#b98a64')
}
function houseSouth(g: Front) { const E = g.long; g.storey(0, E, 0, 7.1, EGG, [{ m: 3.4, w: 1.15, y: 0.02, h: 2.3, set: 0.35, door: '#5b3a28' }, { m: 6.8, w: 1, y: 1.2, h: 1.1, set: 0.3, frame: DARK, grille: true }, { m: 3.4, w: 1, y: 3.6, h: 1.6, set: 0.3, frame: '#4a3a30', grille: true, trim: '#e6cf9f' }, { m: 7.6, w: 0.9, y: 4.2, h: 1, set: 0.3, frame: DARK }, { m: 1.2, w: 0.8, y: 4.3, h: 0.9, set: 0.3, frame: DARK }]); g.box(0, E, 0, 0.5, -0.02, 0.05, '#d8c39c', g.body, L.stone); g.box(0, E, 7, 7.2, -0.1, 0.5, '#b98a64') }
/** The entrance of the museum: pale brick with grey grilles, half hidden by ivy. */
function museum(g: Front) {
  const E = g.long, IVY = ['#4f7a35', '#5f8c3f', '#3d6429', '#74a04c']; g.storey(0, E, 0, 6.4, BR, at(6, 0.6, E - 0.6).map((m, i): Win => (i === 3 ? { m, w: 2.1, y: 0.02, h: 2.7, set: 0.5, frame: '#5d6468', clear: true, many: 2, trim: ST } : { m, w: 1.7, y: 1, h: 2.3, set: 0.3, frame: '#5d6468', clear: true, grille: true, bars: '#7d868b' }))); g.box(0, E, 0, 0.6, -0.02, 0.1, '#cbbda3', g.body, L.stone); g.box(0, E, 6.3, 6.5, -0.1, 0.45, '#b98a64')
  for (let i = 0; i < 620; i++) { const s = g.dice() * E, hang = 1.4 + Math.sin(s * 0.8) * 0.8 + Math.sin(s * 2.1) * 0.5, y = 6.3 - g.dice() ** 1.4 * hang * 1.7; g.oval(s, y, 0.16 + g.dice() * 0.12, 0.13 + g.dice() * 0.1, 0.05 + g.dice() * 0.12, IVY[Math.floor(g.dice() * 4)], i % 3 ? g.mid : g.body, 6, 0.3) }
}

/** The gate to the small garden: a curved top, the nun in her niche, the arms of the convent, and an open door. */
export const GATE: [P2, P2] = [[-140.9, -444.7], [-137.9, -448.2]], DOOR = 0.82, WALLS: P2[][] = [[[-154.8, -442.2], [-140.9, -444.7]], [[-137.9, -448.2], [-139.5, -451.6], [-141.3, -455.2]]]
function gate(g: Front, front: boolean) {
  const E = g.long, m = E / 2, H = 4.35, P = plain('#e0c6a2'), hole = [{ a: m - DOOR, b: m + DOOR, y0: 0, y1: 2.75 }]; g.wall(0, E, 0, H, P, hole)
  const curve = (k: 1 | -1): P2[] => [[m + k * E / 2, H], [m + k * (E / 2 - 0.25), H + 0.1], [m + k * 1.45, H + 0.55], [m + k * 1.2, H + 1.15], [m + k * 1.12, H + 1.55]], top = g.bow(m, 1.9, H + 1.62, 0.72, 10), line = [...curve(-1), ...top, ...curve(1).reverse()]
  g.plate([[0, H], [E, H], ...line.slice(1, -1).reverse()], 0, P.c, g.body); for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]]; if (b[0] - a[0] > 0.01) g.plate([[a[0], a[1] - 0.05], [b[0], b[1] - 0.05], [b[0], b[1] + 0.14], [a[0], a[1] + 0.14]], 0.16, '#cfae84', g.body, 1.95) }
  for (const k of [-1, 1] as const) { const x = m + k * DOOR; g.end(x, 0, 2.75, -1.7, 0, '#c9ab80', (-k) as 1 | -1, g.body); if (front) g.end(m + k * E / 2, 0, H, -1.7, 0, P.c, k, g.body) } g.flat(m - DOOR, m + DOOR, 2.75, -1.7, 0, '#a88a64', true, g.body); g.box(m - DOOR - 0.05, m + DOOR + 0.05, 2.6, 2.78, -0.3, 0.02, '#5b3626', g.mid)
  if (!front) return
  for (const k of [-1, 1]) { const x = m + k * (DOOR - 0.04); g.box(Math.min(x, x - k * 0.05), Math.max(x, x - k * 0.05), 0.05, 2.6, -0.95, -0.1, '#6a3f2a', g.mid) } g.box(0, E, 0, 0.35, -0.02, 0.05, '#c9ab80', g.body)
  g.panel(m - 0.42, m + 0.42, H - 0.2, H + 1.05, 0.012, '#c2a27a', L.plain, g.mid); g.plate([[m - 0.42, H + 1.05], [m + 0.42, H + 1.05], ...g.bow(m, 0.84, H + 1.05, 0.42, 8).reverse()], 0.012, '#c2a27a', g.mid); g.box(m - 0.55, m + 0.55, H - 0.35, H - 0.2, 0, 0.3, '#cfae84', g.mid); figure(g, m, H - 0.18, 1.15, 0.16, '#e6d2b4', 0)
  g.oval(m, H - 0.95, 0.42, 0.55, 0.08, '#b98f6a', g.mid, 12, 0.1); g.oval(m, H - 0.95, 0.3, 0.4, 0.12, '#d3aa82', g.mid, 12); g.panel(m - 0.02, m + 0.02, H - 1.3, H - 0.6, 0.13, '#a87c58', L.plain, g.fine); g.panel(m - 0.26, m + 0.26, H - 0.97, H - 0.93, 0.13, '#a87c58', L.plain, g.fine); g.oval(m, H - 0.36, 0.3, 0.14, 0.12, '#c79c72', g.mid, 9, 0.3); g.box(0.25, 0.8, 2.9, 3.15, 0, 0.03, '#31467a', g.mid)
}
/** A plain wall that is seen from both sides, with a rail on top if it is low. */
function yard(f: (p: P2[], high?: number) => Front, p: P2[], h: number, rail: boolean) { for (const q of [p, [...p].reverse()]) { const g = f(q, h), E = g.long; g.box(0, E, 0, h, -0.16, 0.16, '#e0c6a2'); g.box(0, E, h, h + 0.12, -0.2, 0.22, '#cfae84'); if (rail && q === p) { g.rail(0, E, h + 0.12, h + 1.25, 0, { k: 0, c: '#2a2b2d' }); for (const y of [0.2, 1.15]) g.box(0, E, h + y, h + y + 0.05, -0.03, 0.03, '#2a2b2d', g.mid) } } }

function loose(f: (p: P2[], high?: number) => Front) {
  { const [a, b] = GATE, l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: P2 = [((b[1] - a[1]) / l) * 1.7, (-(b[0] - a[0]) / l) * 1.7]; gate(f([a, b], 7), true); gate(f([[b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], 7), false) }
  yard(f, WALLS[0], 0.95, true); for (let i = 0; i + 1 < WALLS[1].length; i++) yard(f, WALLS[1].slice(i, i + 2), 3, false)
  front(f(CLARA_FRONT, EAVE)); flank(0)(f([CLARA_FRONT[1], C(13.95, DEPTH)], MID)); flank(6)(f([C(0, DEPTH), CLARA_FRONT[0]], MID)); { const g = f([C(13.95, DEPTH), C(0, DEPTH)], MID); g.wall(0, g.long, NAVE - 1, MID, CREAM); moulding(g, 0, g.long, MID, 0.4) }
  for (const u of [0, 10.6]) { const [a, b, c, d] = [C(u, 0), C(u + 3.35, 0), C(u + 3.35, 3.35), C(u, 3.35)]; towerSide(f([b, c], EAVE)); towerSide(f([c, d], EAVE)); towerSide(f([d, a], EAVE)) }
  // Nave above the low wings, and the drum below the dome
  { const g = f([C(12.6, DEPTH), C(12.6, 44)], NAVE); nave(g) } { const g = f([C(0.2, 44), C(0.2, DEPTH)], NAVE); g.storey(0, g.long, 6, NAVE, CREAM, at(4, 1, g.long - 1).map((m): Win => ({ m, w: 0.9, y: 8, h: 1, set: 0.25, frame: DARK, clear: true }))); g.box(0, g.long, NAVE - 0.3, NAVE, -0.02, 0.3, ST) } { const g = f([C(12.6, 44), C(0.2, 44)], NAVE); g.wall(0, g.long, 0, NAVE + 2, CREAM) }
  const p = (i: number, r: number): P2 => [DOME[0] + Math.cos((i * Math.PI) / 6) * r, DOME[1] + Math.sin((i * Math.PI) / 6) * r]; for (let i = 0; i < 12; i++) { const g = f([p(i + 1, 4.95), p(i, 4.95)], 14); g.storey(0, g.long, NAVE - 0.4, 13.1, CREAM, i % 3 ? [] : [{ m: g.long / 2, w: 0.8, y: 11.4, h: 1.1, set: 0.2, frame: '#4a4642', clear: true, trim: GOLD }]); g.box(0, g.long, 12.95, 13.2, -0.05, 0.3, GOLD) }
}
function roofs(t: Batch) {
  const CLAY = '#b08a66', up = ([x, z]: P2, y: number) => [x, y, z]
  gable(t, [C(13, 44.4), C(13, DEPTH - 0.2), C(-0.2, DEPTH - 0.2), C(-0.2, 44.4)].map(q => q) as P2[], NAVE + 0.02, 2.5, CLAY, 0, CREAM.c)
  tiled(t, up(C(0, -0.1), MID + 0.55), up(C(13.95, -0.1), MID + 0.55), up(C(13.95, DEPTH + 0.3), MID + 1.5), up(C(0, DEPTH + 0.3), MID + 1.5), CLAY)
  for (const u of [0, 10.6]) { const c = [C(u - 0.6, -0.6), C(u + 3.95, -0.6), C(u + 3.95, 3.95), C(u - 0.6, 3.95)], m = C(u + 1.67, 1.67); c.forEach((q, i) => tiled(t, up(q, EAVE + 0.1), up(c[(i + 1) % 4], EAVE + 0.1), up(m, 20.5), up(m, 20.5), '#a97d58')); turned(t, m[0], m[1], [[0.16, 20.4], [0.1, 20.8], [0.16, 20.95], [0.05, 21.1], [0.035, 22.5]], '#3b3a38', 8); const k = tone('#3b3a38'); for (const [a, b, y] of [[0.42, 0.035, 22], [0.22, 0.03, 21.5]]) t.quad([[m[0] - a, y - b, m[1]], [m[0] + a, y - b, m[1]], [m[0] + a, y + b, m[1]], [m[0] - a, y + b, m[1]]], [0, 0, 1], k, L.plain, true) }
  // Twelve sides of blue and violet tiles
  const line = bowl(5.35, 3.5, 13.2, 7, 0.95); for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, b = a + Math.PI / 6, k = i % 2 ? '#6c74a6' : '#7f7fae'; for (let j = 0; j + 1 < line.length; j++) { const q = (r: number, y: number, e: number) => [DOME[0] + Math.cos(e) * r, y, DOME[1] + Math.sin(e) * r]; tiled(t, q(...line[j], b), q(...line[j], a), q(...line[j + 1], a), q(...line[j + 1], b), k) } }
  turned(t, DOME[0], DOME[1], [[0.55, 16.5], [0.5, 17.3], [0.62, 17.4], [0.2, 17.9], [0.05, 18.1], [0.035, 19.3]], '#e6dac0', 10)
  // Roofs of the convent around the courtyard, and the old house beside the garden
  gable(t, [[-188, -457], [-188, -507.5], [-194.6, -507.6], [-193.8, -457]], 6.9, 1.6, CLAY, 2.5); gable(t, [[-165.2, -492], [-165.4, -507.6], [-194.6, -507.6], [-188, -492]].reverse() as P2[], 6.95, 1.9, '#a8835f', 3); gable(t, [[-164.6, -445.8], [-164.6, -457], [-193.6, -457], [-193.4, -445.6]], 6.5, 2, CLAY, 4); gable(t, [[-155, -452], [-154.4, -441.8], [-165.6, -440], [-164.4, -452.6]], 7.2, 1.5, CLAY, 3)
}

export const CLARA: House[] = [
  { name: 'Santa Clara la Real', s: 5, at: [-168, -473], far: 40, h: (h, x, z) => (z > -451 && x > -166 ? 7.1 : x < -166 && z > -458 ? 6.4 : h > 9 ? 9.6 : h > 6 ? 7 : 6.8), side: '#e0c79c', bare: true, fit: true,
    fronts: [[[[-154.8, -442], [-155.5, -451.5]], houseEast], [[[-165.3, -440.4], [-162, -440.7], [-154.8, -442]], houseSouth], [[[-193.1, -446], [-165.4, -446.2]], museum], [[[-141.6, -459.3], [-143.4, -486.2]], chapels], [[[-155.5, -455], [-145.2, -455.2]], () => {}], [[[-194.2, -507.2], [-193.3, -446]], cream(12, 6.8)], [[[-157.1, -507.6], [-194.2, -507.2]], cream(8, 9.6)]],
    loose, roof: roofs },
  { name: 'terrace beside Santa Clara', s: 78, at: [-139, -476], far: 6, h: () => 3.3, side: '#d9cbb4', bare: true, fronts: [[[[-135.1, -471.5], [-137.1, -482.5]], g => { const E = g.long; g.storey(0, E, 0, 3.3, stone('#d9cbb4'), at(4, 0.2, E - 0.2).map((m): Win => ({ m, w: 2.1, y: 0.02, h: 2.6, set: 0.2, frame: '#3a3d40', many: 2, clear: true }))); g.awning(0.2, E - 0.2, 2.9, 1.6, '#b04038') }]] },
]
