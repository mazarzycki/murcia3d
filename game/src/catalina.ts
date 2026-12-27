import type { Batch } from './chunk'
import { brick, plain, stone, type Front, type Win } from './fronts'
import { colour as tone, type P2 } from './granvia'
import { at, shopOf, shops, tiled, turned, type House } from './parts'
import { blossom, slope, striped } from './flores'
import { L } from './textures'

/**
 * The houses around Plaza de Santa Catalina: the Museo Ramón Gaya, the church of Santa Catalina and their neighbours. Outlines come from the
 * land registry, everything else was measured and described by eye on photographs. No photograph is used in the game. See FACTS.md.
 */
const IRON = '#27292b'

// ---------------------------------------------------------------- Museo Ramón Gaya: yellow with white flat pillars, windows with brown shutters

const LEMON = plain('#f0dfa8'), WHITE = '#efebe2', SHUT = '#4b3a33', M = [4.25, 8.75, 12.15], ROOF = 15.35
/** Cream base with joints, and the ledge above it. */
function museumBase(g: Front, a: number, b: number, list: Win[]) {
  g.storey(a, b, 0, M[0] - 0.35, plain('#ece4cd'), list); g.box(a, b, 0, 0.7, -0.02, 0.07, '#d6ccb4', g.body, L.stone)
  const free = [a, ...list.flatMap(w => [w.m - w.w / 2 - 0.3, w.m + w.w / 2 + 0.3]), b]; for (let i = 0; i < free.length; i += 2) for (const y of [1.45, 2.15, 2.85]) g.panel(free[i], free[i + 1], y, y + 0.035, 0.008, '#c3b99f', L.plain, g.mid)
  g.box(a, b, M[0] - 0.4, M[0] - 0.22, -0.02, 0.12, WHITE); g.box(a, b, M[0] - 0.22, M[0], -0.02, 0.28, WHITE)
}
const pilaster = (g: Front, m: number, w = 0.52) => { for (const [y0, y1] of [[M[0], M[1] - 0.3], [M[1] + 0.05, M[2] - 0.3], [M[2] + 0.05, ROOF - 0.5]]) { g.box(m - w / 2, m + w / 2, y0, y1, 0, 0.09, WHITE, g.body); g.box(m - w / 2 - 0.06, m + w / 2 + 0.06, y1 - 0.24, y1 - 0.1, 0, 0.14, WHITE, g.mid); g.box(m - w / 2 - 0.05, m + w / 2 + 0.05, y0, y0 + 0.22, 0, 0.13, WHITE, g.mid) } }
const ledges = (g: Front, a: number, b: number) => { for (const y of [M[1], M[2]]) { g.box(a, b, y - 0.3, y - 0.12, -0.02, 0.1, WHITE); g.box(a, b, y - 0.12, y + 0.05, -0.02, 0.26, WHITE) } g.box(a, b, ROOF - 0.5, ROOF - 0.2, -0.02, 0.2, WHITE); g.box(a, b, ROOF - 0.2, ROOF, -0.1, 0.62, '#57483d') }
function museum(g: Front) {
  const E = g.long, axes = at(3, 0.5, E - 0.5)
  museumBase(g, 0, E, axes.map((m, i): Win => (i === 1 ? { m, w: 1.75, y: 0.02, h: 3, set: 0.45, frame: '#3a302a', clear: true, trim: WHITE, wide: 0.22, deep: 0.12, many: 2 } : { m, w: 1.6, y: 0.75, h: 2.2, set: 0.35, frame: '#3a302a', clear: true, trim: WHITE, wide: 0.2, deep: 0.1 })))
  for (const [f, h, reach, long] of [[0, 3.05, 0.95, 2.7], [1, 2.35, 0.8, 2.3], [2, 2, 0.6, 2]] as const) g.storey(0, E, M[f], f < 2 ? M[f + 1] : ROOF, LEMON, axes.map((m, i): Win => ({ m, w: 1.25, y: M[f] + 0.12, h, set: 0.28, frame: '#3d312b', leaf: SHUT, open: (i + f) % 3 === 0, trim: WHITE, wide: 0.2, deep: 0.06, rail: reach, long, bars: IRON, slab: '#3b3c3e' })))
  for (const m of [0.32, 0.98, ...[0, 1].map(i => (axes[i] + axes[i + 1]) / 2), E - 0.98, E - 0.32]) pilaster(g, m); ledges(g, 0, E)
  g.box(E * 0.19 - 0.4, E * 0.19 + 0.4, 1.7, 2.3, 0, 0.04, '#c5422e', g.mid) // the plate beside the door
}
/** Towards Calle Marquesa: two large round openings with deep sides, one above the other, and a window behind iron. */
function museumWest(g: Front) {
  const E = g.long, m = E - 3.7
  museumBase(g, 0, E, [{ m: 3.2, w: 1.5, y: 0.02, h: 2.9, set: 0.35, door: '#54453a', trim: WHITE }, { m: 7.6, w: 1.2, y: 0.9, h: 1.9, set: 0.3, frame: '#3a302a', grille: true, trim: WHITE }]); g.wall(0, E, M[0], ROOF, LEMON)
  for (const [y, r] of [[M[0] + 1.9, 1.35], [M[1] + 1.95, 1.05]]) { g.oval(m, y, r + 0.12, r * 1.12 + 0.12, 0.012, '#e3d096', g.mid, 24); g.oval(m, y, r, r * 1.12, 0.018, '#cbb882', g.body, 24); g.oval(m + 0.12, y - 0.1, r * 0.72, r * 0.84, 0.024, '#a8986e', g.mid, 22); g.oval(m + 0.2, y - 0.16, r * 0.56, r * 0.68, 0.03, '#2c2b2a', g.body, 20); for (let k = -2; k < 3; k++) g.panel(m + 0.2 + k * r * 0.2 - 0.02, m + 0.2 + k * r * 0.2 + 0.02, y - 0.16 - r * 0.5, y - 0.16 + r * 0.5, 0.036, '#6b6c6a', L.plain, g.fine) }
  for (const s of [0.4, 1.1, E - 6.1, E - 5.4, E - 1, E - 0.32]) pilaster(g, s); ledges(g, 0, E)
  g.storey(3, 5, M[0] + 0.9, M[0] + 3.4, LEMON, [{ m: 4, w: 1.5, y: M[0] + 1.1, h: 2, set: 0.3, frame: '#2b2c2e', grille: true, clear: true }], 0.004); for (const s of [7.2, 8.7, 10.2]) { g.panel(s - 0.32, s + 0.32, M[1] + 1.2, M[1] + 2.1, 0.012, '#d2bf88', L.plain, g.mid); g.plate([[s - 0.32, M[1] + 2.1], [s + 0.32, M[1] + 2.1], ...g.bow(s, 0.64, M[1] + 2.1, 0.32, 6).reverse()], 0.012, '#d2bf88', g.mid) }
}
/** Towards Calle Santa Isabel. */
function museumEast(g: Front) {
  const E = g.long, axes = at(3, 0.8, E - 0.6); museumBase(g, 0, E, axes.map((m): Win => ({ m, w: 1.3, y: 0.95, h: 1.9, set: 0.3, frame: '#3a302a', grille: true, trim: WHITE })))
  for (const f of [0, 1, 2]) g.storey(0, E, M[f], f < 2 ? M[f + 1] : ROOF, LEMON, axes.map((m): Win => ({ m, w: 1.15, y: M[f] + (f ? 0.5 : 0.12), h: f === 0 ? 2.9 : 1.9, set: 0.28, frame: '#3d312b', leaf: SHUT, trim: WHITE, ...(f === 0 ? { rail: 0.8, long: 2.2, bars: IRON, slab: '#3b3c3e' } : {}) }))); for (const m of [0.32, 0.98, E - 0.32]) pilaster(g, m); ledges(g, 0, E)
}

// ---------------------------------------------------------------- the church of Santa Catalina

const OCHRE = plain('#f0ae58'), O2 = '#f3b864', TRIM = '#dcb473', SAND = '#dfc48c'
/** The outline of a pointed arch from left to right. */
const point = (m: number, w: number, y: number, rise: number, n = 7): P2[] => {
  const c = (rise * rise - (w * w) / 4) / w, r = c + w / 2, top = Math.atan2(rise, c), left = Array.from({ length: n + 1 }, (_, i): P2 => { const a = (top * i) / n; return [m + c - Math.cos(a) * r, y + Math.sin(a) * r] })
  return [...left, ...left.slice(0, -1).reverse().map(([x, h]): P2 => [2 * m - x, h])]
}
/** A band around a pointed arch, down to the ground. */
function pointed(g: Front, m: number, w: number, y: number, rise: number, wide: number, d: number, c: string, foot: number, deep: number, dots?: string) {
  const p = point(m, w, y, rise), q = point(m, w + wide * 2, y, rise + wide * 1.25)
  for (let i = 0; i + 1 < p.length; i++) { g.plate([p[i], p[i + 1], q[i + 1], q[i]], d, c, g.body, deep); if (dots) g.oval((p[i][0] + q[i + 1][0]) / 2, (p[i][1] + q[i + 1][1]) / 2, wide * 0.3, wide * 0.3, d + 0.008, dots, g.fine, 7, 0.3) }
  for (const k of [-1, 1]) { const a = m + (k * w) / 2, b = a + k * wide; g.box(Math.min(a, b), Math.max(a, b), foot, y, d - deep, d, c) }
}
/** The gable: a slope to the middle, level over the sides, with small crests of stone. */
function churchFront(g: Front) {
  const E = g.long, W = 9.5, m = W / 2, SIDE = 11.35, TOP = 12.7, A = 2.62, H = 6.9
  g.wall(0, W, 0, SIDE - 0.3, OCHRE); g.plate([[m - A, SIDE - 0.3], [m + A, SIDE - 0.3], [m + A, SIDE + 0.15], [m, TOP], [m - A, SIDE + 0.15]], 0, OCHRE.c, g.body)
  g.box(0, W, 0, 1.15, -0.02, 0.16, SAND, g.body, L.stone); g.box(0, W, 1.15, 1.28, -0.02, 0.22, SAND, g.mid)
  // Buttresses with a sloped grey stone half way up
  for (const s of [0.42, m - A - 0.28, m + A + 0.28, W - 0.42]) { g.box(s - 0.36, s + 0.36, 0, 7.35, 0, 0.62, O2); g.box(s - 0.44, s + 0.44, 0, 1.25, 0, 0.72, SAND, g.body, L.stone); g.plate([[s - 0.42, 7.35], [s + 0.42, 7.35], [s + 0.42, 7.62], [s - 0.42, 7.62]], 0.68, '#b9b4a8', g.body, 0.68); g.box(s - 0.3, s + 0.3, 7.6, SIDE - 0.4, 0, 0.36, O2); g.plate([[s - 0.38, 7.6], [s + 0.38, 7.6], [s + 0.3, 8.15], [s - 0.3, 8.15]], 0.5, '#c7c1b4', g.mid, 0.4) }
  for (const [a, b] of [[0, W]]) { g.box(a, b, 7, 7.18, -0.02, 0.16, TRIM); g.box(m - A, m + A, 7.5, 7.64, -0.02, 0.2, TRIM) }
  // Cornices in steps that follow the gable, and crests on top
  const band = (p: P2, q: P2, o: number, h: number, d: number, c: string) => { const v: P2[] = [[p[0], p[1] + o], [q[0], q[1] + o], [q[0], q[1] + o + h], [p[0], p[1] + o + h]]; g.board(v, d, c, d + 0.55) }
  for (const [o, h, d, c] of [[-0.55, 0.2, 0.42, TRIM], [-0.35, 0.18, 0.55, '#b98f4e'], [-0.17, 0.22, 0.72, SAND]] as const) for (const [p, q] of [[[-0.05, SIDE], [m - A, SIDE]], [[m - A, SIDE + 0.15], [m, TOP + 0.15]], [[m, TOP + 0.15], [m + A, SIDE + 0.15]], [[m + A, SIDE], [W + 0.05, SIDE]]] as [P2, P2][]) band(p, q, o, h, d, c)
  for (let i = 0; i < 17; i++) { const s = 0.3 + (i * (W - 0.6)) / 16, u = Math.abs(s - m), y = u > A ? SIDE + 0.05 : TOP + 0.2 - (u / A) * (TOP - SIDE - 0.15 + 0.15); g.plate([[s - 0.2, y], [s + 0.2, y], [s + 0.12, y + 0.24], [s, y + 0.36], [s - 0.12, y + 0.24]], 0.5, SAND, g.body, 0.2) }
  // Blind windows high on the sides, narrow coloured ones below
  for (const k of [-1, 1]) { const x = m + k * 3.75; g.panel(x - 0.36, x + 0.36, 8.3, 10, 0.02, '#c98a3a', L.plain, g.mid); pointed(g, x, 0.72, 9.6, 0.5, 0.1, 0.09, TRIM, 8.3, 0.08); g.plate([[x - 0.27, 2.9], [x + 0.27, 2.9], ...point(x, 0.54, 4.9, 0.6, 5).reverse()], 0.02, '#55707f', g.body); for (let i = 0; i < 6; i++) g.oval(x, 3.2 + i * 0.36, 0.13, 0.15, 0.028, ['#b85038', '#d8c25a', '#4f8a8c'][i % 3], g.fine, 8); pointed(g, x, 0.54, 4.9, 0.6, 0.16, 0.12, SAND, 2.75, 0.1) }
  // Rose window with a ring of beads
  const ry = 9.55; for (const [r, d, c] of [[1.55, 0.06, SAND], [1.4, 0.14, TRIM], [1.22, 0.1, '#efdcae'], [1.08, 0.12, '#bb5b38'], [0.94, 0.08, '#dcc08a']] as const) g.oval(m, ry, r, r, d, c, g.body, 28); g.oval(m, ry, 0.82, 0.82, 0.145, '#7fb0d6', g.body, 24); for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.2832; g.oval(m + Math.cos(a) * 1.47, ry + Math.sin(a) * 1.47, 0.055, 0.055, 0.17, '#f3e6c4', g.fine, 6) }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832, p = (r: number, t: number): P2 => [m + Math.cos(a + t) * r, ry + Math.sin(a + t) * r]; g.plate([p(0.12, -0.5), p(0.5, -0.17), p(0.76, 0), p(0.5, 0.17)], 0.16, i % 2 ? '#4f86bd' : '#5f97cb', g.mid) } g.oval(m, ry, 0.13, 0.13, 0.175, '#e9d9a4', g.mid, 10)
  // The portal: arches in steps with a painted red band, a dark door with golden lines
  const y = 4.1; g.panel(m - 1.35, m + 1.35, 0, y, 0.03, '#4d3426', L.plain, g.body); g.plate([[m - 1.35, y], [m + 1.35, y], ...point(m, 2.7, y, 2, 8).reverse()], 0.03, '#4a3226', g.body)
  pointed(g, m, 2.7, y, 2, 0.2, 0.16, SAND, 0, 0.14); pointed(g, m, 3.1, y, 2.25, 0.4, 0.28, '#b5502f', y, 0.16, '#e9c07a'); for (const k of [-1, 1]) g.box(m + k * 1.75 - 0.2, m + k * 1.75 + 0.2, 1.2, y, 0.1, 0.28, '#e0892e'); pointed(g, m, 3.9, y, 2.75, 0.3, 0.46, SAND, y - 0.2, 0.42); for (const k of [-1, 1]) { g.box(m + k * 2.1 - 0.17, m + k * 2.1 + 0.17, 1.2, y, 0, 0.42, O2); g.box(m + k * 1.85 - 0.46, m + k * 1.85 + 0.46, y - 0.18, y + 0.05, 0, 0.52, SAND, g.mid); g.box(m + k * 1.85 - 0.5, m + k * 1.85 + 0.5, 0, 1.25, 0, 0.55, SAND, g.body, L.stone) }
  g.panel(m - 1.35, m + 1.35, y - 0.12, y + 0.06, 0.05, '#2f211a', L.plain, g.mid); for (const k of [-1, 1]) for (const [a, b, u, v] of [[0.15, 1.2, 3.7, 3.74], [0.15, 1.2, 0.5, 0.54], [0.15, 0.19, 0.5, 3.74], [1.16, 1.2, 0.5, 3.74], [0.4, 0.95, 2.9, 2.94], [0.4, 0.95, 1.4, 1.44], [0.4, 0.44, 1.4, 2.94], [0.91, 0.95, 1.4, 2.94], [0.6, 0.75, 1.9, 2.4]]) g.panel(m + Math.min(k * a, k * b), m + Math.max(k * a, k * b), u, v, 0.045, '#c9a34a', L.plain, g.fine)
  g.oval(m, y + 0.95, 0.42, 0.42, 0.045, '#d9b34e', g.mid, 16); g.oval(m, y + 0.95, 0.33, 0.33, 0.05, '#4a3226', g.mid, 16); g.panel(m - 0.03, m + 0.03, y + 0.45, y + 1.5, 0.055, '#d9b34e', L.plain, g.mid); g.panel(m - 0.4, m + 0.4, y + 0.92, y + 0.98, 0.055, '#d9b34e', L.plain, g.mid)
  // The low wing on the right, with a plaque of stone
  g.wall(W, E, 0, H, OCHRE); g.plate([[W, H], [E, H], [E, H + 0.3], [W + 1.4, H + 1.9], [W, H + 1.9]], 0, OCHRE.c, g.body); g.box(W, E, 0, 1.15, -0.02, 0.12, SAND, g.body, L.stone); g.box(W + 0.45, E, 5.25, 5.4, -0.02, 0.12, '#c08336', g.mid); g.box(W + 0.75, W + 2.5, 3.6, 5, 0, 0.05, '#d9d2c2', g.body); for (let i = 0; i < 5; i++) g.panel(W + 0.95 + (i % 2) * 0.1, W + 2.3 - (i % 2) * 0.1, 4.75 - i * 0.23, 4.8 - i * 0.23, 0.056, '#9a9284', L.plain, g.fine)
}
/** The long side towards Calle Santa Catalina. */
function churchSide(g: Front) { const E = g.long; g.storey(0, E, 0, 6.9, OCHRE, at(5, 1.5, E - 1.5).map((m): Win => ({ m, w: 0.95, y: 2.7, h: 1.5, set: 0.35, frame: '#4a3a30', grille: true, clear: true }))); g.box(0, E, 0, 1.1, -0.02, 0.1, SAND, g.body, L.stone); g.box(0, E, 5.25, 5.4, -0.02, 0.1, '#c08336', g.mid); g.box(0, E, 6.75, 6.95, -0.02, 0.22, '#b98f4e') }
const BELFRY: P2[] = [[-358, -144.75], [-356.95, -140.3], [-352.3, -141.45], [-353.4, -145.9]], NAVE: P2[] = [[-357, -140.3], [-353.9, -127.8], [-322.8, -135.4], [-325.8, -147.3]]
const CHURCH: House = {
  name: 'church of Santa Catalina', s: -1, at: [-343, -141.5], far: 12.5, h: () => 6.9, side: '#e2a458', bare: true, fronts: [[[NAVE[0], NAVE[1]], churchFront], [[NAVE[1], NAVE[2]], churchSide]],
  loose: f => BELFRY.forEach((p, i) => { // the tower on the left
    const g = f([p, BELFRY[(i + 1) % 4]], 17), E = g.long, m = E / 2; g.storey(0, E, i ? 6.5 : 0, 12.2, OCHRE, i ? [] : [{ m, w: 0.6, y: 5, h: 1.1, set: 0.3, frame: '#3a302a', clear: true }]); g.storey(0, E, 12.2, 16.6, OCHRE, [{ m, w: 1.25, y: 12.7, h: 2.7, arch: 0.62, dark: true, rail: 0.4, long: 1.9, bars: IRON, slab: '#b98f4e' }]); g.box(0, E, 12, 12.2, -0.02, 0.18, TRIM); if (!i) g.box(0, E, 0, 1.15, -0.02, 0.12, SAND, g.body, L.stone)
    g.column(m, -0.6, 13.6, 14.3, 0.36, '#5b5344', 0.5); g.box(0, E, 16.2, 16.45, -0.02, 0.24, TRIM); g.box(0, E, 16.45, 16.7, -0.1, 0.5, '#b98f4e')
  }),
  roof: (t: Batch) => {
    const c = '#b8704e', mix = (p: P2, q: P2, k: number): P2 => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], up = ([x, z]: P2, y: number) => [x, y, z], [A, B, C, D] = NAVE, k = 0.37, a0 = mix(mix(A, B, k), mix(D, C, k), 0.012), d0 = mix(D, C, k)
    tiled(t, up(mix(B, C, 0.01), 7), up(C, 7), up(d0, 12.3), up(a0, 12.3), c); tiled(t, up(D, 9.7), up(mix(A, D, 0.01), 9.7), up(a0, 12.3), up(d0, 12.3), c); for (const e of [0.12, 0.3, 0.48]) { const p = mix(mix(B, C, e), mix(a0, d0, e), 0.3), n = tone('#33302d'); t.quad([[p[0] - 0.8, 8.72, p[1] + 0.4], [p[0] + 0.8, 8.72, p[1]], [p[0] + 0.7, 9.05, p[1] - 0.7], [p[0] - 0.9, 9.05, p[1] - 0.3]], [0, 1, 0], n, L.plain, true) }
    const m: P2 = [BELFRY.reduce((n, p) => n + p[0], 0) / 4, BELFRY.reduce((n, p) => n + p[1], 0) / 4], out = BELFRY.map(([x, z]): P2 => [m[0] + (x - m[0]) * 1.24, m[1] + (z - m[1]) * 1.24]); out.forEach((p, i) => tiled(t, up(p, 16.7), up(out[(i + 1) % 4], 16.7), up(m, 18.9), up(m, 18.9), '#b06a48')); turned(t, m[0], m[1], [[0.42, 18.5], [0.42, 19], [0.3, 19.1], [0.34, 19.6], [0.18, 19.75], [0.26, 20], [0.05, 20.5], [0.03, 21.3]], '#e6e2d8', 8)
  },
}

// ---------------------------------------------------------------- the neighbours

/** Brown brick blocks behind the tower: bands of windows towards the square, pillars with tiles towards Calle Platería. */
const RED = '#a4583c'
function ribbons(g: Front) {
  const E = g.long, P = brick(RED); shops(g, 0, E, 3.9, [shopOf(20, 3), shopOf(4, 8), shopOf(26, 2)], stone('#cdbfa6'), '#cdbfa6'); g.wall(0, E, 3.9, 25.8, P)
  for (let f = 0; f < 7; f++) { const y = 4.3 + f * 3.05; g.box(0.3, E - 0.3, y + 1.35, y + 3.05, 0, 0.75, P.c, g.body, L.brickwork); g.glass(0.4, E - 0.4, y, y + 1.35, 0.4, '#d6d3cb', Math.round(E / 1.7)); g.flat(0.3, E - 0.3, y + 1.35, 0, 0.75, '#7a4633', true) } g.box(0, E, 25.4, 25.8, -0.02, 0.8, P.c, g.body, L.brickwork)
}
function pillars(g: Front) {
  const E = g.long, P = brick(RED), n = Math.max(2, Math.round(E / 1.75)), w = E / n; g.wall(0, E, 3.9, 25.8, P); shops(g, 0, E, 3.6, [shopOf(17, 4), shopOf(26, 8), shopOf(3, 5)].slice(0, Math.max(1, Math.round(E / 5))), stone('#6b4a3c')); g.panel(0, E, 3.6, 4.15, 0.05, '#7f96a6'); for (let s = 0.15; s < E; s += 0.42) g.oval(s, 3.87, 0.15, 0.15, 0.06, '#e8e4d8', g.fine, 8)
  for (let i = 0; i < n; i++) for (let f = 0; f < 7; f++) { const y = 4.4 + f * 3.02, m = (i + 0.5) * w; g.glass(m - 0.5, m + 0.5, y + 0.55, y + 2, -0.02 + 0.03, '#c9c6bd'); g.panel(m - 0.5, m + 0.5, y + 2.1, y + 2.75, 0.02, '#8ea3b0', L.plain, g.mid); for (const o of [-0.25, 0.25]) g.oval(m + o, y + 2.42, 0.2, 0.2, 0.03, '#ece8dc', g.fine, 8) } for (let i = 0; i <= n; i++) { const s = Math.min(E - 0.16, Math.max(0.16, i * w)); g.box(s - 0.2, s + 0.2, 4.15, 25, 0, 0.26, P.c, g.body, L.brickwork) } g.box(0, E, 25, 25.8, -0.02, 0.34, P.c, g.body, L.brickwork)
}

/** The white house with the bay in the middle and a striped awning over the café. */
function aromas(g: Front) {
  const E = g.long, P = plain('#ece5d3'), m = E / 2, ax = [m - 3.35, m + 3.35], Y = [4, 7.45, 10.75, 13.6], S = '#ded4bd'
  shops(g, 0, E, 3.75, [shopOf(0, 6), shopOf(0, 6), shopOf(14, 3)], stone('#d9d0bd'), S); striped(g, m - 2, E - 0.4, 3.1, 1.5, '#7b2f3c', '#efe8d8', 0.05)
  for (let f = 0; f < 3; f++) { g.storey(0, E, f ? Y[f] : 3.75, Y[f + 1], P, [...ax.map((s): Win => ({ m: s, w: 1.2, y: Y[f] + 0.1, h: 2.45, set: 0.25, frame: '#6a4334', trim: S, hood: 'flat', rail: 0.75, long: 2, bars: '#4b4e50', slab: S, ...(f === 0 ? { cloth: '#b59a74' } : {}) })), ...(f === 2 ? [{ m, w: 1.3, y: Y[2] + 0.3, h: 2.2, set: 0.25, frame: '#6a4334', trim: S, hood: 'flat' } as Win] : [])]); for (let y = Y[f] + 0.55; y < Y[f + 1] - 0.2; y += 0.55) for (const [a, b] of [[0, ax[0] - 0.8], [ax[1] + 0.8, E]]) g.panel(a, b, y, y + 0.025, 0.006, '#cfc6b0', L.plain, g.fine) }
  for (let f = 0; f < 2; f++) { const y = Y[f] - 0.1, W = 1.65; g.box(m - W, m + W, y, y + 0.95, 0, 0.85, S); g.box(m - W - 0.06, m + W + 0.06, y + 0.9, y + 1.02, 0, 0.95, S, g.mid); g.box(m - W, m + W, y + 2.75, y + 3.35, 0, 0.9, S); g.panel(m - W, m + W, y + 0.95, y + 2.75, 0.1, '#4a3a33'); for (let i = 0; i < 5; i++) { const s = m - W + 0.08 + (i * (W * 2 - 0.16)) / 4; g.box(s - 0.08, s + 0.08, y + 0.95, y + 2.75, 0.68, 0.86, S) } g.glass(m - W, m + W, y + 0.95, y + 2.75, 0.75, '#6a4334', 4); for (const k of [-1, 1]) g.end(m + k * W, y + 0.95, y + 2.75, 0.1, 0.8, '#6d5a50', k as 1 | -1); for (const o of [-1.05, 0, 1.05]) g.oval(m + o, y + 0.48, o ? 0.2 : 0.42, 0.24, 0.86, '#3d3a38', g.mid, 14) }
  g.box(m - 1.75, m + 1.75, Y[2] - 0.15, Y[2] + 0.1, 0, 0.95, S); g.rail(m - 1.7, m + 1.7, Y[2] + 0.1, Y[2] + 0.85, 0.85, { k: 3, c: S }, 0); g.box(m - 1.75, m + 1.75, Y[2] + 0.85, Y[2] + 0.97, 0.7, 0.95, S, g.mid); blossom(g, m - 1.4, m + 1.4, Y[2] + 1, 0.6, ['#5f9a3c', '#74ad49', '#4c8433'], 14, 0.3, 0.13)
  g.box(0, E, Y[3] - 0.1, Y[3] + 0.15, -0.02, 0.28, S); for (let s = 0.3; s < E; s += 0.75) g.box(s - 0.08, s + 0.08, Y[3] - 0.35, Y[3] - 0.1, 0, 0.24, S, g.fine); g.box(0, E, Y[3] + 0.15, Y[3] + 0.35, -0.1, 0.5, '#efe8d6'); g.parapet(0, E, Y[3] + 0.35, 0.55, '#e6dec9')
}

/** The big house of yellow brick with brown shutters and stone brackets below the roof. */
const SANDY = '#d8b886', ST = '#d8c79c', OAK = '#8a5836', B = [4.7, 9, 12.9, 15.1]
function bank(shop: boolean) {
  return (g: Front) => {
    const E = g.long, P = brick(SANDY), small = E < 5, n = small ? 1 : Math.max(2, Math.round(E / (shop ? 4.2 : 4.05))), axes = at(n, small ? 0 : 0.5, small ? E : E - 0.5)
    const base = shop ? stone('#dccda6') : P; g.storey(0, E, 0, B[0], base, axes.map((m, i): Win => (small || (shop && i % 2) ? { m, w: small ? 1.7 : 1.5, y: 0.02, h: 3, set: 0.35, frame: '#2d2f31', clear: true, trim: ST, wide: 0.2 } : { m, w: 1.35, y: 1, h: 2.2, arch: 0.22, set: 0.3, frame: '#2d2f31', grille: true, trim: shop ? ST : undefined })))
    g.box(0, E, 0, 0.85, -0.02, 0.1, '#c9b98f', g.body, L.stone); for (const y of [1.6, 2.35, 3.1]) if (shop) g.panel(0, E, y, y + 0.03, 0.006, '#b8a87f', L.plain, g.fine); g.box(0, E, B[0] - 0.32, B[0] - 0.12, -0.02, 0.14, ST); g.box(0, E, B[0] - 0.12, B[0] + 0.06, -0.02, 0.26, ST)
    if (!shop) for (const s of [0.55, ...axes.slice(0, -1).map((m, i) => (m + axes[i + 1]) / 2), E - 0.55]) g.box(s - 0.5, s + 0.5, 0.85, B[0] - 0.35, 0, 0.1, ST, g.body, L.stone)
    for (const f of [0, 1]) { const y = B[f], h = f ? 2.35 : 2.75; g.storey(0, E, y + 0.06, B[f + 1], P, axes.map((m, i): Win => (shop || small ? { m, w: 1.3, y: y + 0.2, h, arch: f ? 0 : 0.16, set: 0.25, frame: '#6a4430', leaf: OAK, open: !small && (i + f) % 2 === 0, rail: 0.75, long: small ? 2.1 : 2.4, bars: IRON, slab: '#4a4b4c' } : { m, w: 1.05, y: y + 0.55, h: h - 0.5, arch: f ? 0 : 0.14, set: 0.28, frame: OAK, sill: true, bars: IRON })))
      for (const m of axes) { const t = y + 0.2 + h; if (f) { g.box(m - 1.05, m + 1.05, t + 0.35, t + 0.55, 0, 0.34, ST); for (const k of [-1, 1]) g.box(m + k * 0.85 - 0.11, m + k * 0.85 + 0.11, t - 0.1, t + 0.35, 0, 0.26, ST, g.mid) } else { g.box(m - 0.95, m + 0.95, t + 0.12, t + 0.3, 0, 0.12, ST, g.mid); for (const k of [-1, 1]) g.box(m + k * 0.85 - 0.12, m + k * 0.85 + 0.12, t - 0.12, t + 0.2, 0, 0.12, ST, g.mid) } } g.box(0, E, B[f + 1] - 0.2, B[f + 1], -0.02, 0.12, ST, g.mid) }
    g.storey(0, E, B[2], B[3], P, axes.flatMap((m): Win[] => (small ? [{ m, w: 0.85, y: B[2] + 0.45, h: 1.1, set: 0.25, frame: OAK, leaf: OAK, open: true }] : [-0.55, 0.55].map(o => ({ m: m + o, w: 0.7, y: B[2] + 0.45, h: 1.1, set: 0.25, frame: OAK, leaf: OAK, open: false })))))
    g.panel(0, E, B[3] - 0.5, B[3] - 0.12, 0.03, '#b5876b', L.plain, g.mid); for (let s = 0.35; s < E; s += 0.95) { g.box(s - 0.14, s + 0.14, B[3] - 0.45, B[3] - 0.05, 0, 0.75, ST, g.mid); g.oval(s, B[3] - 0.5, 0.13, 0.13, 0.4, ST, g.fine, 7) } g.box(0, E, B[3] - 0.08, B[3] + 0.12, -0.1, 1, ST); g.box(0, E, B[3] + 0.12, B[3] + 0.24, -0.1, 1.08, '#c9ad7a'); g.quoins(0, B[0] + 0.1, B[3] - 0.6, 1, SANDY, 0.5); g.quoins(E, B[0] + 0.1, B[3] - 0.6, -1, SANDY, 0.5)
  }
}

/** The narrow corner house of rosy brick with yellow frames and geraniums. */
const GER = ['#cf2a3a', '#e0404a', '#c41c3f', '#4d8040', '#3f7034']
function corner(n: number, shop: boolean) {
  return (g: Front) => {
    const E = g.long, P = brick('#a3786c'), Y = '#ecc478', axes = at(n, 0.4, E - 0.4), F = [3.8, 7.15, 10.5, 12.95]
    g.storey(0, E, 0, F[0], plain('#ece4cf'), shop ? axes.map((m): Win => ({ m, w: 1.9, y: 0.02, h: 2.85, set: 0.4, frame: '#26282a', clear: true, many: 2 })) : axes.map((m, i): Win => (i ? { m, w: 1.1, y: 0.02, h: 2.7, set: 0.3, door: '#6b3c26' } : { m, w: 1.9, y: 0.02, h: 2.85, set: 0.4, frame: '#26282a', clear: true, many: 2 }))); for (const y of [0.9, 1.6, 2.3, 3]) for (const [a, b] of [[0, 0.4], [E - 0.4, E]]) g.panel(a, b, y, y + 0.03, 0.006, '#cfc5ab', L.plain, g.fine)
    for (const f of [0, 1]) { g.storey(0, E, F[f], F[f + 1], P, axes.map((m): Win => ({ m, w: 1.1, y: F[f] + 0.12, h: 2.45, set: 0.25, frame: '#efece4', trim: Y, wide: 0.24, deep: 0.05, rail: 0.65, long: 1.9, bars: IRON, slab: '#4a4b4c' }))); for (const m of axes) if (f || n > 2) { g.box(m - 0.8, m + 0.8, F[f] + 0.95, F[f] + 1.15, 0.66, 0.86, f ? '#a4553a' : '#3b3d38', g.mid); blossom(g, m - 0.75, m + 0.75, F[f] + 1.28, 0.76, GER, 16, 0.22, 0.09) } }
    g.storey(0, E, F[2], F[3], P, axes.map((m): Win => ({ m, w: 0.95, y: F[2] + 0.75, h: 0.95, set: 0.2, frame: '#efece4', trim: Y, wide: 0.24, deep: 0.05 }))); g.box(0, E, F[0] - 0.1, F[0] + 0.14, -0.02, 0.08, '#f0e6cc'); g.box(0, E, F[1] - 0.1, F[1] + 0.1, -0.02, 0.07, Y, g.mid); g.panel(0, E, F[3] - 0.42, F[3], 0.03, Y, L.plain, g.body); g.box(0, E, F[3], F[3] + 0.2, -0.1, 0.7, '#4a3528')
  }
}

export const CATALINA: House[] = [
  { name: 'Museo Ramón Gaya', s: 80, at: [-376, -152], far: 12, h: () => ROOF, side: '#e6d5a0', bare: true, fronts: [[[[-380.4, -143.2], [-366.3, -146.2]], museum], [[[-385.1, -160], [-380.4, -143.2]], museumWest], [[[-366.3, -146.2], [-365.6, -159.7]], museumEast]],
    roof: (t, c) => slope(t, [c(-385.1, -160), c(-380.4, -143.2), c(-366.3, -146.2), c(-365.6, -159.7)], ROOF, 0.6, 5, 1.7, '#a8694c') },
  { name: 'brick flats beside the tower', s: -1, at: [-355.5, -153], far: 8.4, h: h => (h > 20 ? 25.8 : h), side: '#a8705a', fronts: [[[[-360.8, -158.2], [-358, -144.75]], ribbons], [[[-345.5, -163], [-360.8, -158.2]], pillars]] },
  CHURCH,
  { name: 'white house with a bay', s: 136, at: [-412, -127], far: 14, h: h => (h > 12 ? 13.9 : h), side: '#ddd6c4', bare: true, fronts: [[[[-403.3, -121.1], [-403, -131.9]], aromas]] },
  { name: 'yellow brick house', s: 238, at: [-404, -152], far: 20, h: h => (h > 12 ? B[3] : h), side: '#cdb58a', bare: true, fronts: [[[[-402.9, -135.8], [-388.9, -140.7]], bank(true)], [[[-388.9, -140.7], [-387.5, -143.5]], bank(true)], [[[-387.5, -143.5], [-395.2, -167.7]], bank(false)], [[[-403, -131.9], [-402.9, -135.8]], g => g.wall(0, g.long, 0, B[3], brick(SANDY))]],
    roof: (t, c) => slope(t, [c(-402.9, -135.8), c(-388.9, -140.7), c(-387.5, -143.5), c(-395.2, -167.7)], B[3] + 0.24, 1.05, 4.5, 1.8, '#b5744f') },
  { name: 'rosy brick corner', s: 110, at: [-355, -107.5], far: 9, h: h => (h > 12 ? 13 : h), side: '#b98d80', bare: true, fronts: [[[[-349.5, -112.6], [-362, -112.2]], corner(4, true)], [[[-362.8, -111.8], [-363.2, -104.8]], corner(2, false)], [[[-346.7, -103.5], [-348, -109.7], [-348.8, -111.9]], corner(3, true)], [[[-348.8, -111.9], [-349.5, -112.6]], corner(0, true)], [[[-362, -112.2], [-362.8, -111.8]], corner(0, true)]],
    roof: (t, c) => slope(t, [c(-346.7, -103.5), c(-348.8, -111.9), c(-349.5, -112.6), c(-362, -112.2), c(-362.8, -111.8), c(-363.2, -104.8)], 13.2, 0.75, 1.1, 0.4, '#c98a5c') },
]
