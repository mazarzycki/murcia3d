import type { Batch } from './chunk'
import { brick, plain, stone, type Front, type Win } from './fronts'
import { colour as tone, type P2 } from './granvia'
import { bowl, figure, gable, tiled, turned, type House } from './parts'
import { L } from './textures'

/**
 * The church of San Pedro, between Plaza de las Flores and Plaza de San Pedro: a front of pale stone in the west, brick walls with chapels,
 * a transept with gables, a dome of dark blue tiles with a red and white lantern, and a brick tower at the south-western corner.
 * The outline comes from the land registry, the roofs from the official aerial photograph, the rest was measured and described on photographs.
 */
const X0 = -421.1, Z0 = -49.6, UX = 0.9175, UZ = -0.3977
/** Metres from the middle of the front along the church (u, to the east) and across it (v, to the south). */
const C = (u: number, v: number): P2 => [X0 + UX * u - UZ * v, Z0 + UZ * u + UX * v]
const LOW = 7.3, NAVE = 11.4, CROSS = 11.7, DRUM = 17.5
const BR = brick('#dbbd9c'), PLASTER = plain('#e6c48e'), ST = stone('#ecd6a4'), S = '#ead3a0', D = '#cfb582', PALE = '#e6cf9f', DARK = '#2b2622'
/** Middle of the dome, and where the arms of the cross end. */
const U = 23.2, W0 = 17.9, W1 = 28.5, EAST = 29.15

/** The front towards Plaza de San Pedro: two orders of flat pillars, steps of moulding around the gate, wings that swing up to the middle. */
function west(g: Front) {
  const E = g.long, m = E / 2, both = (f: (k: 1 | -1) => void) => { f(-1); f(1) }, span = (k: number, a: number, b: number): [number, number] => (k > 0 ? [m + a, m + b] : [m - b, m - a]), T = 9
  const pillar = (k: number, a: number, b: number, y0: number, y1: number, d: number) => { const [p, q] = span(k, a, b); g.box(p, q, y0, y0 + 0.5, 0, d + 0.08, D, g.mid); g.box(p, q, y0, y1, 0, d, S, g.body, L.stone); g.panel(p + 0.12, q - 0.12, y0 + 0.8, y1 - 1.2, d + 0.006, PALE, L.plain, g.mid); g.box(p - 0.08, q + 0.08, y1 - 0.7, y1 - 0.5, 0, d + 0.12, D, g.mid); g.box(p - 0.14, q + 0.14, y1 - 0.12, y1, 0, d + 0.2, S, g.mid) }
  g.storey(0, E, 0, T, ST, [{ m, w: 2.9, y: 0.02, h: 5, arch: 1.45, set: 0.5, door: '#4b3426', trim: S, wide: 0.3, deep: 0.14 }, ...[-1, 1].map((k): Win => ({ m: m + k * 5.55, w: 1.15, y: 6.1, h: 1.35, set: 0.3, frame: '#4a3426', trim: S, wide: 0.24, deep: 0.1, rail: 0.35, long: 1.7, bars: '#2a2a2b', slab: S, clear: true }))])
  g.box(0, E, 0, 0.75, -0.02, 0.12, D, g.body, L.stone)
  both(k => { pillar(k, m - 0.95, m - 0.1, 0.75, T - 0.9, 0.2); pillar(k, 3.35, 4.05, 0.75, T - 0.9, 0.22); pillar(k, 2.35, 3.05, 0.75, T - 0.9, 0.3) })
  // Mouldings in steps above the arch, a shield with a shell, tablets and oval windows
  for (const [i, o] of [0, 0.34].entries()) both(k => { const c = i ? D : S; for (const [a, b, y0, y1] of [[1.85, 2.05, 3.6, 5.6], [1.6, 2.05, 5.6, 5.8], [1.6, 1.8, 5.6, 6.3], [1.25, 1.8, 6.3, 6.5], [1.25, 1.45, 6.3, 6.95], [0.7, 1.45, 6.95, 7.15]]) { const [p, q] = span(k, Math.max(0.3, a - o), Math.max(0.5, b - o)); g.box(p, q, y0 - o * 0.4, y1 - o * 0.4, 0, 0.16 - i * 0.05, c, g.mid) } })
  g.oval(m, 7.35, 0.52, 0.72, 0.3, '#c2a16c', g.body, 14, 0.12); g.oval(m, 7.35, 0.34, 0.5, 0.36, D, g.mid, 12); g.oval(m, 8.1, 0.3, 0.2, 0.34, '#b5935d', g.mid, 9, 0.2); g.oval(m, 6.45, 0.2, 0.3, 0.26, '#b5935d', g.mid, 8, 0.25)
  both(k => { const x = m + k * 5.55; g.box(x - 1.35, x + 1.35, 3.75, 5.2, 0, 0.09, S, g.mid); g.box(x - 1.55, x + 1.55, 4.05, 4.9, 0, 0.07, S, g.mid); g.panel(x - 1.08, x + 1.08, 3.95, 5, 0.1, '#e9e6df', L.plain, g.mid); for (let i = 0; i < 5; i++) g.panel(x - 0.8 + (i % 2) * 0.15, x + 0.8 - (i % 2) * 0.15, 4.76 - i * 0.18, 4.82 - i * 0.18, 0.105, '#8d8a84', L.plain, g.fine); g.oval(x, 2.75, 0.75, 0.5, 0.07, S, g.mid, 18); g.oval(x, 2.75, 0.56, 0.34, 0.085, DARK, g.mid, 16); for (let i = -2; i < 3; i++) g.panel(x + i * 0.17 - 0.012, x + i * 0.17 + 0.012, 2.48, 3.02, 0.095, '#6d6a62', L.plain, g.fine) })
  // The great cornice bends out over the pillars
  g.box(0, E, T - 0.9, T - 0.65, -0.02, 0.24, S); g.box(0, E, T - 0.65, T - 0.35, -0.02, 0.14, PALE); for (let s = 0.2; s < E; s += 0.3) g.box(s - 0.07, s + 0.07, T - 0.35, T - 0.2, 0, 0.36, S, g.fine); g.box(0, E, T - 0.2, T, -0.3, 0.62, S); for (const k of [-1, 1]) { const [p, q] = span(k, 2.25, 4.2); g.box(p, q, T - 0.62, T + 0.02, 0, 0.82, S) }
  // Upper part: wall with pillars and a barred window, pediment and cross; wings beside it
  const A = 4.3, V = 13.2
  g.storey(m - A, m + A, T, V, ST, [{ m, w: 1.95, y: T + 0.75, h: 2.85, set: 0.35, frame: DARK, many: 2, grille: true, bars: '#1f1f20', trim: S, wide: 0.24, deep: 0.12, clear: true }], -0.05); g.back(m - A, m + A, T, V, -0.7, D)
  both(k => { for (const [a, b] of [[3.35, 4], [2.3, 2.9]]) { const [p, q] = span(k, a, b); g.box(p, q, T, T + 0.5, -0.05, 0.16, D, g.mid); g.box(p, q, T + 0.5, V - 0.5, -0.05, 0.1, S, g.body, L.stone); g.box(p - 0.07, q + 0.07, V - 0.75, V - 0.5, -0.05, 0.22, D, g.mid) } const x = m + k * 1.5; g.box(x - 0.24, x + 0.24, T + 3.1, T + 3.35, 0, 0.42, S, g.mid); g.oval(x, T + 3.55, 0.16, 0.22, 0.36, D, g.mid, 8)
    // the wing: a slope that swings
    const N = 7, r = Array.from({ length: N + 1 }, (_, i): P2 => { const u = i / N; return [m + k * (A + u * 3.1), T + 3.1 * (1 - Math.sin(u * 1.5708)) ** 1.15 + 0.05] }), low: P2[] = [[m + k * (A + 3.1), T], [m + k * A, T]]; g.board(k > 0 ? [...r, ...low].reverse() : [...r, ...low], -0.1, S, 0.55, L.stone)
    for (let i = 0; i < N; i++) { const [a, b] = [r[i], r[i + 1]], q: P2[] = [[a[0], a[1]], [b[0], b[1]], [b[0], b[1] + 0.2], [a[0], a[1] + 0.2]]; g.board(k > 0 ? q : [q[1], q[0], q[3], q[2]], 0.02, D, 0.75) }
    const [p, q] = span(k, m - 1.1, m - 0.25); g.box(p, q, T, T + 0.75, -0.75, 0.05, S); g.back(p, q, T, T + 0.75, -0.75, S); g.box(p - 0.08, q + 0.08, T + 0.75, T + 0.9, -0.8, 0.12, D); figure(g, (p + q) / 2, T + 0.9, 1.75, -0.35, D, k > 0 ? 1 : 0) })
  both(k => { const p: P2[] = [[m, V + 0.95], [m + k * 0.95, V + 0.62], [m + k * 0.95, V + 0.2], [m, V + 0.2]]; g.plate(k > 0 ? p.reverse() : p, 0.05, D, g.mid) }) // the bent moulding over the window
  g.box(m - A - 0.15, m + A + 0.15, V - 0.5, V - 0.28, -0.7, 0.2, S); for (let s = m - A; s < m + A; s += 0.3) g.box(s - 0.07, s + 0.07, V - 0.28, V - 0.14, 0, 0.3, S, g.fine); g.box(m - A - 0.35, m + A + 0.35, V - 0.14, V + 0.06, -0.85, 0.52, S)
  g.board([[m - A - 0.2, V + 0.06], [m + A + 0.2, V + 0.06], [m, V + 1.95]], 0.02, S, 0.7, L.stone); both(k => { const p: P2[] = [[m + k * (A + 0.35), V + 0.06], [m + k * (A + 0.35), V + 0.3], [m, V + 2.25], [m, V + 1.98]]; g.board(k > 0 ? p : [p[1], p[0], p[3], p[2]], 0.48, D, 1.2) })
  g.box(m - 0.45, m + 0.45, V + 2, V + 2.75, -0.6, 0.15, S); g.box(m - 0.05, m + 0.05, V + 2.75, V + 4.1, -0.27, -0.17, '#26364a'); g.box(m - 0.42, m + 0.42, V + 3.5, V + 3.6, -0.27, -0.17, '#26364a'); for (const [a, b] of [[-0.42, 3.55], [0.42, 3.55], [0, 4.1]]) g.oval(m + a, V + b, 0.09, 0.09, -0.16, '#26364a', g.mid, 8)
}

/** The wall towards Plaza de las Flores, from the east: the end of the transept with its gable, low chapels, and the side gate with Saint Peter. */
function north(g: Front) {
  const E = g.long, a = 9.85, m = a / 2 + 0.05, gate = 21.3
  const Y = '#e3bf86'
  g.storey(0, a, 0, CROSS, BR, [{ m, w: 1.75, y: CROSS - 3, h: 2.3, arch: 0.4, set: 0.3, frame: '#1f2022', many: 3, clear: true, trim: Y, wide: 0.24, deep: 0.06 }])
  for (const [y0, y1] of [[5.6, 7.1], [3.4, 4.6]]) g.panel(m - 1.5, m + 1.5, y0, y1, 0.012, PLASTER.c, L.plain, g.mid)
  // Moulding that rises over the window, and the gable
  const line = (s0: number, y0: number, s1: number, y1: number, d: number, c: string, h = 0.24) => g.plate([[s0, y0], [s1, y1], [s1, y1 + h], [s0, y0 + h]], d, c, g.body, d)
  for (const [d, c, o] of [[0.22, Y, 0], [0.4, PALE, 0.24]] as const) { line(0, CROSS + o, m - 1.6, CROSS + o, d, c); line(m - 1.6, CROSS + o, m - 0.7, CROSS + 0.34 + o, d, c); line(m - 0.7, CROSS + 0.34 + o, m + 0.7, CROSS + 0.34 + o, d, c); line(m + 0.7, CROSS + 0.34 + o, m + 1.6, CROSS + o, d, c); line(m + 1.6, CROSS + o, a, CROSS + o, d, c) }
  g.board([[0, CROSS], [a, CROSS], [m, CROSS + 2.95]], 0, PLASTER.c, 0.35); for (const [p, q] of [[0, m], [a, m]] as const) { const r: P2[] = [[p, CROSS + 0.2], [q, CROSS + 3.05], [q, CROSS + 3.34], [p, CROSS + 0.48]]; g.board(p < q ? r : [r[1], r[0], r[3], r[2]], 0.45, PALE, 0.85) }
  // Chapels: brick, a foot of stone, and the eaves
  g.storey(a, E, 0, LOW, BR, [{ m: gate, w: 2.3, y: 0.3, h: 4, arch: 1.15, set: 0.45, door: '#7c8a97' }, { m: 13.2, w: 0.9, y: 3.7, h: 1.1, set: 0.3, frame: '#1f2022', grille: true, clear: true, trim: Y }]); g.box(a, gate - 2.1, 0, 1.15, -0.02, 0.12, '#dcc7a0', g.body, L.stone); g.box(gate + 2.1, E, 0, 1.15, -0.02, 0.12, '#dcc7a0', g.body, L.stone); g.box(0, a, 0, 1.15, -0.02, 0.12, '#dcc7a0', g.body, L.stone)
  g.box(a, E, LOW - 0.22, LOW + 0.04, -0.02, 0.3, Y); g.quoins(E, 0, LOW - 0.3, -1, '#e9e0cb', 0.55); g.quoins(0, 0, CROSS - 0.2, 1, BR.c, 0.6)
  g.panel(16.2, 17.4, 4.6, 5.9, 0.012, PLASTER.c, L.plain, g.mid); g.panel(24.6, 25.4, 4.4, 5.8, 0.012, PLASTER.c, L.plain, g.mid)
  // Side gate: pillars with sunk fields, a frieze, pointed stones, and the saint in his niche
  const M = '#d9ab6b', N = '#c99a5c'
  g.panel(gate - 2.1, gate + 2.1, 4.9, LOW - 0.24, 0.02, '#efc68d'); for (const k of [-1, 1]) for (let i = 0; i < 6; i++) g.panel(Math.min(gate + k * 2.05, gate + k * (i % 2 ? 2.3 : 2.55)), Math.max(gate + k * 2.05, gate + k * (i % 2 ? 2.3 : 2.55)), 4.9 + i * 0.36, 5.22 + i * 0.36, 0.022, '#efc68d', L.plain, g.mid)
  for (const k of [-1, 1]) {
    const x = gate + k * 1.62; g.box(x - 0.36, x + 0.36, 0, 4.3, 0, 0.26, M, g.body, L.stone); g.panel(x - 0.2, x + 0.2, 2.6, 4, 0.266, N, L.plain, g.mid); g.oval(x, 1.85, 0.18, 0.5, 0.266, N, g.mid, 14); g.panel(x - 0.2, x + 0.2, 0.5, 1.15, 0.266, N, L.plain, g.mid); g.box(x - 0.42, x + 0.42, 4.12, 4.32, 0, 0.34, N, g.mid); g.box(x - 0.42, x + 0.42, 0, 0.3, 0, 0.32, N, g.mid)
    for (let i = 0; i < 3; i++) g.panel(gate + k * 1.6 - 0.12 + i * 0.1, gate + k * 1.6 - 0.07 + i * 0.1, 4.45, 4.75, 0.29, N, L.plain, g.fine); g.box(x - 0.2, x + 0.2, 5.12, 5.55, 0, 0.36, '#d8cdb8', g.mid); g.column(x, 0.2, 5.55, 5.85, 0.17, '#d8cdb8', 0.5); g.column(x, 0.2, 5.85, 6.1, 0.12, '#d8cdb8', 0.6)
  }
  g.box(gate - 2.05, gate + 2.05, 4.32, 4.88, 0, 0.27, M, g.body, L.stone); g.box(gate - 2.3, gate + 2.3, 4.88, 5.1, 0, 0.52, N); g.ring(gate, 2.3, 3.15, 1.15, 0.3, 0.12, M, 0.12); g.box(gate - 0.1, gate + 0.1, 4.44, 4.76, 0, 0.31, N, g.mid)
  g.box(gate - 0.62, gate + 0.62, 5.1, 6.85, 0, 0.16, M); g.panel(gate - 0.36, gate + 0.36, 5.25, 6.25, 0.166, '#8a6a4a', L.plain, g.mid); g.oval(gate, 6.25, 0.36, 0.32, 0.166, '#8a6a4a', g.mid, 14); g.box(gate - 0.78, gate + 0.78, 6.85, 7.02, 0, 0.32, N, g.mid); figure(g, gate, 5.12, 1.35, 0.3, '#ece7dc', 1)
  for (let q = 0; q < 6; q++) for (let k = -2; k < 3; k++) if (k) g.oval(gate + k * 0.42, 0.8 + q * 0.55, 0.03, 0.03, -0.42, '#4c545c', g.fine, 5); g.panel(gate - 0.03, gate + 0.03, 0.3, 4.2, -0.43, '#5f6b76', L.plain, g.mid)
  for (const [i, d] of [0.55, 0.3].entries()) g.box(gate - 1.7 + i * 0.1, gate + 1.7 - i * 0.1, i * 0.15, (i + 1) * 0.15, -0.5, d, '#cfc8ba', g.body, L.stone)
}
/** The end behind the altar: smooth plaster with a gable. */
function east(g: Front) {
  const E = g.long, m = E / 2; g.storey(0, E, 0, CROSS, PLASTER, [{ m: m - 2.6, w: 0.75, y: 4.6, h: 1.9, arch: 0.37, set: 0.3, frame: DARK, clear: true }]); g.box(0, E, 0, 1.1, -0.02, 0.1, '#cfae84', g.body, L.stone); g.panel(m + 0.6, m + 3.2, 2.9, 7.4, 0.012, '#b9604c', L.plain, g.mid)
  g.board([[0, CROSS], [E, CROSS], [m, CROSS + 2.75]], 0, PLASTER.c, 0.35, L.plain); g.box(0, E, CROSS - 0.05, CROSS + 0.2, -0.02, 0.2, PALE); for (const [p, q] of [[0, m], [E, m]] as const) { const r: P2[] = [[p, CROSS + 0.1], [q, CROSS + 2.8], [q, CROSS + 3.08], [p, CROSS + 0.38]]; g.board(p < q ? r : [r[1], r[0], r[3], r[2]], 0.35, PALE, 0.8) }
}
const tall = (y0: number, y1: number, p = BR) => (g: Front) => { g.wall(0, g.long, y0, y1, p); g.box(0, g.long, y1 - 0.2, y1 + 0.04, -0.02, 0.26, '#e3bf86') }
/** Wall of the nave above the chapels: buttresses and windows between them. */
function nave(g: Front) {
  const E = g.long, n = 4, w = E / n
  g.storey(0, E, LOW, NAVE, BR, Array.from({ length: n }, (_, i): Win => ({ m: (i + 0.5) * w, w: 1.35, y: 9.15, h: 1.5, arch: 0.28, set: 0.3, frame: '#5b6a72', many: 2, clear: true, trim: '#e3bf86', wide: 0.24, deep: 0.07 }))); g.box(0, E, NAVE - 0.2, NAVE + 0.04, -0.02, 0.32, '#e3bf86')
  for (let i = 1; i < n; i++) { const s = i * w; g.box(s - 0.36, s + 0.36, LOW, 9.4, 0, 2.2, BR.c, g.body, L.brickwork); g.box(s - 0.36, s + 0.36, 9.4, 10.3, 0, 1.1, BR.c, g.body, L.brickwork); g.box(s - 0.42, s + 0.42, 10.3, 10.45, 0, 1.2, '#b9805f', g.mid); g.box(s - 0.42, s + 0.42, 9.4, 9.52, 1.05, 2.28, '#b9805f', g.mid) }
}
/** One side of the tower: bare brick, small arches, and the bells. */
function side(g: Front) {
  const E = g.long, m = E / 2, Y = '#ead6b4'
  g.storey(0, E, 0, 16.4, BR, [{ m: m + 0.4, w: 0.45, y: 12, h: 0.9, set: 0.3, frame: DARK, clear: true }]); g.box(0, E, 16.3, 16.6, -0.02, 0.24, '#c08d6e')
  g.storey(0, E, 16.4, 19.6, BR, [m - 1.05, m + 1.05].map((s): Win => ({ m: s, w: 0.95, y: 17, h: 1.7, arch: 0.47, dark: true }))); for (const s of [m - 1.05, m + 1.05]) g.ring(s, 0.95, 18.23, 0.47, 0.2, 0.05, '#c08d6e', 0.05)
  g.box(0, E, 19.45, 19.75, -0.02, 0.3, Y); g.box(0, E, 19.75, 19.95, -0.02, 0.16, Y, g.mid)
  g.storey(0, E, 19.75, 24, plain(Y), [{ m, w: 1.15, y: 20.5, h: 2.5, arch: 0.57, dark: true }]); for (const k of [-1, 1]) g.panel(m + k * 1.32 - 0.42, m + k * 1.32 + 0.42, 20.4, 23.3, 0.012, BR.c, L.brickwork, g.mid); g.ring(m, 1.15, 22.43, 0.57, 0.22, 0.06, Y, 0.06)
  g.column(m, -0.55, 21.3, 21.9, 0.4, '#5b5344', 0.55); g.box(m - 0.6, m + 0.6, 21.95, 22.1, -0.65, -0.45, '#4a3a2c', g.mid); g.box(0, E, 23.75, 24, -0.02, 0.24, Y); g.box(0, E, 24, 24.22, -0.1, 0.6, '#f0dfbf'); g.box(0, E, 24.22, 24.32, -0.1, 0.7, '#c98a66')
}
const TOWER: P2[] = [[-415.1, -40.4], [-410.97, -37.87], [-408.46, -41.9], [-412.6, -44.4]]

function loose(f: (p: P2[], high?: number) => Front) {
  nave(f([C(W0, -5.2), C(0.7, -5.2)], NAVE)); nave(f([C(0.7, 5.4), C(W0, 5.4)], NAVE))
  tall(LOW, CROSS)(f([C(W0, -7.9), C(W0, -5.1)])); tall(LOW, CROSS)(f([C(W0, 5.3), C(W0, 8.1)])); tall(LOW, CROSS)(f([C(W1, 8.1), C(W1, 5.2)])); tall(LOW, CROSS)(f([C(EAST, -5.75), C(W1 - 0.6, -5.75)])); tall(LOW, CROSS)(f([C(W1, 5.9), C(EAST, 5.9)]))
  { const g = f([C(W0, 8.1), C(W1, 8.1)]), E = g.long; g.wall(0, E, LOW, CROSS, BR); g.board([[0, CROSS], [E, CROSS], [E / 2, CROSS + 2.95]], 0, BR.c, 0.35, L.brickwork); g.box(0, E, CROSS - 0.1, CROSS + 0.14, -0.02, 0.3, PALE) }
  TOWER.forEach((p, i) => side(f([p, TOWER[(i + 1) % 4]])))
  // The drum has eight sides, each with a small window between flat pillars
  const [x, z] = C(U, 0), at = (a: number, r: number): P2 => [x + Math.cos(a) * r, z + Math.sin(a) * r]
  for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, g = f([at(a + Math.PI / 4, 5.05), at(a, 5.05)]), E = g.long; g.storey(0, E, CROSS - 1.5, DRUM - 0.5, BR, [{ m: E / 2, w: 0.85, y: DRUM - 2.35, h: 1.15, set: 0.25, frame: '#4f6169', clear: true, trim: '#e3bf86', wide: 0.2 }]); for (const s of [0, E - 0.62]) g.box(s, s + 0.62, CROSS - 1.5, DRUM - 0.5, 0, 0.1, '#d8b193', g.mid, L.brickwork); g.box(0, E, DRUM - 0.5, DRUM - 0.3, -0.02, 0.22, PALE); g.box(0, E, DRUM - 0.3, DRUM, -0.1, 0.5, '#e3bf86') }
}
function roofs(t: Batch) {
  const CLAY = '#c4805c', lift = ([x, z]: P2, y: number) => [x, y, z]
  gable(t, [C(18, -5.55), C(0.75, -5.55), C(0.75, 5.75), C(18, 5.75)], NAVE + 0.04, 2.35, CLAY, 0, BR.c)
  gable(t, [C(W1 + 0.25, 7.8), C(W1 + 0.25, -7.6), C(W0 - 0.25, -7.6), C(W0 - 0.25, 7.8)], CROSS + 0.04, 2.95, CLAY, 0, PLASTER.c); gable(t, [C(EAST - 0.4, -5.95), C(U, -5.95), C(U, 6.15), C(EAST - 0.4, 6.15)], CROSS + 0.04, 2.75, CLAY, 0, PLASTER.c)
  tiled(t, lift(C(W0, -8.5), LOW + 0.05), lift(C(0.4, -8.5), LOW + 0.05), lift(C(0.4, -5.2), 8.75), lift(C(W0, -5.2), 8.75), CLAY); tiled(t, lift(C(0.4, 8.5), LOW + 0.05), lift(C(W0, 8.5), LOW + 0.05), lift(C(W0, 5.4), 8.75), lift(C(0.4, 5.4), 8.75), CLAY)
  // Dome of dark blue tiles with pale ribs, a lantern with red niches, and a weathercock
  const [x, z] = C(U, 0), H = 4.15, R = 5.25
  turned(t, x, z, bowl(R, H, DRUM, 8, 0.95), '#566a92', 8, 0, L.tiles)
  for (let i = 0; i < 8; i++) { const b = (i / 8) * 6.28319, k = tone(i % 2 ? '#cfc7ae' : '#d9b65e'), p = bowl(R + 0.07, H + 0.07, DRUM, 8, 0.95); for (let j = 0; j + 1 < p.length; j++) { const s = 0.12, q = (o: P2, e: number) => [x + Math.cos(b) * o[0] - Math.sin(b) * e, o[1], z + Math.sin(b) * o[0] + Math.cos(b) * e]; t.quad([q(p[j], s), q(p[j], -s), q(p[j + 1], -s), q(p[j + 1], s)], [Math.cos(b) * 0.7, 0.7, Math.sin(b) * 0.7], k, L.plain, true) } }
  const top = DRUM + H - 0.1, a = Math.PI / 8
  turned(t, x, z, [[1.5, top - 0.15], [1.5, top + 0.1], [1.3, top + 0.16], [1.2, top + 0.5]], '#efe2c6', 8, a); turned(t, x, z, [[1.05, top + 0.5], [1.05, top + 2.55]], '#efe2c6', 8, a); turned(t, x, z, [[1.15, top + 2.5], [1.4, top + 2.7], [1.4, top + 2.85], [1.2, top + 2.9]], '#efe2c6', 8, a)
  for (let i = 0; i < 8; i++) { const b = (i / 8) * 6.28319, c = Math.cos(b), s = Math.sin(b), d = 1.05 * Math.cos(a) + 0.02, k = tone('#b8483f'), q = (e: number, y: number) => [x + c * d - s * e, y, z + s * d + c * e]; t.quad([q(0.24, top + 0.7), q(-0.24, top + 0.7), q(-0.24, top + 2.05), q(0.24, top + 2.05)], [c, 0, s], k, L.plain, true); t.quad([q(0.24, top + 2.05), q(-0.24, top + 2.05), q(-0.12, top + 2.28), q(0.12, top + 2.28)], [c, 0, s], k, L.plain, true) }
  turned(t, x, z, [[1.3, top + 2.9], [0.75, top + 3.45], [0.12, top + 3.8]], '#566a92', 8, a, L.tiles); turned(t, x, z, [[0.06, top + 3.8], [0.06, top + 4.15], [0.24, top + 4.3], [0.24, top + 4.5], [0.05, top + 4.65], [0.035, top + 5.9]], '#2b2c30', 8)
  { const y = top + 5.75, k = tone('#23262b'); for (const p of [[[-0.55, 0], [0.45, 0], [0.45, 0.07], [-0.55, 0.07]], [[-0.3, 0.1], [0.2, 0.1], [0.32, 0.5], [-0.42, 0.52]], [[0.2, 0.3], [0.42, 0.5], [0.4, 0.68], [0.24, 0.6]]]) t.quad(p.map(([u, v]) => [x + u * 0.8, y + v, z + u * 0.6]), [0.6, 0, -0.8], k, L.plain, true) }
  // The tower ends in a low roof with a stone point
  const m: P2 = [TOWER.reduce((n, p) => n + p[0], 0) / 4, TOWER.reduce((n, p) => n + p[1], 0) / 4], out = TOWER.map(([p, q]): P2 => [m[0] + (p - m[0]) * 1.26, m[1] + (q - m[1]) * 1.26])
  out.forEach((p, i) => tiled(t, lift(p, 24.3), lift(out[(i + 1) % 4], 24.3), [m[0], 25.75, m[1]], [m[0], 25.75, m[1]], '#cd7c56')); turned(t, m[0], m[1], [[0.42, 25.4], [0.42, 26], [0.6, 26.1], [0.3, 26.35], [0.2, 26.7], [0.34, 26.95], [0.05, 28.1]], '#b8b2a4', 8)
}

export const SAN_PEDRO: House = {
  name: 'Iglesia de San Pedro', s: -1, at: [-405, -57], far: 7, h: () => LOW, side: '#cfab8f', bare: true,
  fronts: [[[[-424.31, -57.2], [-417.92, -42.05]], west], [[[-398.76, -67.92], [-414.02, -61.26], [-414.47, -61.8], [-424.31, -57.2]], north], [[[-391.78, -55.66], [-396.77, -66.31]], east], [[[-396.77, -66.31], [-397.78, -65.95], [-398.76, -67.92]], g => { g.wall(0, g.long, 0, CROSS, BR); g.box(0, g.long, 0, 1.15, -0.02, 0.1, '#dcc7a0', g.body, L.stone); g.box(0, g.long, CROSS - 0.05, CROSS + 0.2, -0.02, 0.2, PALE) }]],
  roof: roofs, loose: f => loose(f),
}
