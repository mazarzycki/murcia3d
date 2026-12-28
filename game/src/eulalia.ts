import type { Batch } from './chunk'
import { brick, plain, stone, type Front, type Win } from './fronts'
import { colour as tone, type P2 } from './granvia'
import { at, bowl, figure, flats, gable, shopOf, shops, tiled, turned, type House } from './parts'
import { slope } from './flores'
import { L } from './textures'

/**
 * Plaza de Santa Eulalia: the church with its stone front between brick wings, the brick tower, the small chapel of San José and the houses around
 * the square. Outlines come from the land registry, roofs from the official aerial photograph, the rest was described by eye on photographs.
 * The visitor centre of the city wall is in eulaliasquare.ts. See FACTS.md.
 */
const BR = brick('#dcb092'), ST = stone('#efdab4'), S = '#ead5ae', S2 = '#dac399', D = '#c3a97f', DARK = '#2a221d', IRON = '#27292b'
type K = 1 | -1

/** Stone in the middle, 11 m wide, with a gable that swings; brick wings beside it. */
function church(g: Front) {
  const E = g.long, m = 9.15, A = 5.5, H = 13.9, both = (f: (k: K) => void) => { f(-1); f(1) }, sp = (k: number, a: number, b: number): [number, number] => (k > 0 ? [m + a, m + b] : [m - b, m - a])
  // Wings: brick, a window with a small balcony, an oval window, and a top that swings up to the middle
  both(k => {
    const [a, b] = k > 0 ? [m + A, E] : [0, m - A], x = m + k * (A + 1.95); g.storey(a, b, 0, 10.4, BR, [{ m: x, w: 0.95, y: 6.1, h: 1.7, set: 0.3, frame: '#5a3a2c', clear: true, trim: S, wide: 0.13, rail: 0.35, long: 1.6, bars: IRON, slab: S2 }]); g.box(a, b, 0, 1.05, -0.02, 0.14, S2, g.body, L.stone)
    g.oval(x, 2.95, 0.62, 0.86, 0.05, '#e6d6b4', g.body, 20); g.oval(x, 2.95, 0.44, 0.66, 0.06, DARK, g.body, 18); for (let i = -1; i < 2; i++) g.panel(x + i * 0.2 - 0.012, x + i * 0.2 + 0.012, 2.35, 3.55, 0.07, '#5b5048', L.plain, g.fine)
    const n = 8, far = k > 0 ? E : 0, r = Array.from({ length: n + 1 }, (_, i): P2 => { const u = i / n; return [m + k * A + (far - m - k * A) * u, 10.4 + 2.3 * Math.sqrt(Math.max(0, 1 - u * u * 0.98)) - 0.3] }), p = [[m + k * A, 10.4], ...r, [far, 10.4]] as P2[]; g.board(k > 0 ? p.reverse() : p, 0, BR.c, 0.5, L.brickwork)
    for (let i = 0; i < n; i++) { const [p0, p1] = [r[i], r[i + 1]], q: P2[] = [[p0[0], p0[1] - 0.05], [p1[0], p1[1] - 0.05], [p1[0], p1[1] + 0.2], [p0[0], p0[1] + 0.2]]; g.board(k > 0 ? q : [q[1], q[0], q[3], q[2]], 0.22, S, 0.85) }
  })
  // The stone middle with blocks at its edges
  g.storey(m - A, m + A, 0, H, ST, [{ m, w: 1.55, y: 11.3, h: 2.35, set: 0.35, frame: '#4a4440', clear: true, many: 2, trim: S, wide: 0.24, deep: 0.14 }], 0.3); both(k => g.end(m + k * A, 0, H, -0.2, 0.3, S, k, g.body, L.stone))
  for (let y = 1.2; y < H; y += 0.62) g.panel(m - A, m + A, y, y + 0.022, 0.306, '#c0a679', L.plain, g.fine); both(k => { for (let i = 0; i < 19; i++) { const [p, q] = sp(k, A - (i % 2 ? 0.62 : 0.95), A + 0.03); g.box(p, q, 1 + i * 0.68, 1.62 + i * 0.68, 0.25, 0.38, i % 3 ? S : '#d3ba8c', g.mid) } }); g.box(m - A - 0.1, m + A + 0.1, 0, 1, 0.1, 0.5, S2, g.body, L.stone)
  g.box(m - A - 0.25, m + A + 0.25, H - 0.12, H + 0.1, -0.2, 0.62, S); both(k => { const [p, q] = sp(k, A - 1.4, A + 0.35); g.box(p, q, H + 0.1, H + 0.24, -0.3, 0.75, S) })
  // The gable: hollow curves on the sides, a round arch over the middle, small urns
  const line = [...Array.from({ length: 7 }, (_, i): P2 => { const u = i / 6; return [m - A + u * 3, H + 0.15 + 2.1 * (1 - Math.cos(u * 1.5708)) ] }), ...g.bow(m, 5, H + 2.3, 1.75, 12)], all = [...line, ...line.slice(0, 7).reverse().map(([x, y]): P2 => [2 * m - x, y])]
  g.board([[m + A, H], ...[...all].reverse(), [m - A, H]].filter((q, j, l) => !j || Math.hypot(q[0] - l[j - 1][0], q[1] - l[j - 1][1]) > 0.01) as P2[], 0.3, S, 0.75, L.stone); for (let i = 0; i + 1 < all.length; i++) { const [p, q] = [all[i], all[i + 1]], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); if (l < 0.02) continue; const u = -dy / l, v = dx / l; g.board([[p[0], p[1]], [q[0], q[1]], [q[0] + u * 0.24, q[1] + v * 0.24], [p[0] + u * 0.24, p[1] + v * 0.24]], 0.62, S2, 1.2) }
  for (const [o, y] of [[A - 0.4, H + 0.24], [2.55, H + 2.55]]) both(k => { g.vase(m + k * o, y, 0.24, 0.2, S2) }); g.vase(m, H + 4.25, 0.26, 0.2, S2)
  // Above the window: a round hood, a cross with two figures
  g.box(m - 1.15, m + 1.15, 11, 11.22, 0.3, 0.62, S); g.ring(m, 1.9, 13.95, 0.42, 0.2, 0.62, S, 0.32); g.box(m - 1.25, m + 1.25, 13.78, 13.95, 0.3, 0.7, S); g.box(m - 0.07, m + 0.07, 14.9, 16.5, 0.3, 0.46, S2, g.mid); g.box(m - 0.45, m + 0.45, 15.9, 16.05, 0.3, 0.46, S2, g.mid); both(k => figure(g, m + k * 0.55, 14.55, 0.95, 0.42, S2, 0)); g.oval(m, 14.72, 0.6, 0.3, 0.42, S2, g.mid, 12, 0.2)
  // Portal: a round arch between double pillars with leaves, broken gables, and the saint in the clouds
  const y = 4.15; g.panel(m - 1.55, m + 1.55, 0, y, 0.32, '#5a3a28', L.plain, g.body); g.plate([[m - 1.55, y], [m + 1.55, y], ...g.bow(m, 3.1, y, 1.55, 14).reverse()], 0.32, '#5a3a28', g.body); g.panel(m + 0.25, m + 1.5, 0, y - 0.1, 0.33, '#1f1815', L.plain, g.body); for (let i = 0; i < 4; i++) for (const o of [-1.2, -0.6]) g.panel(m + o - 0.2, m + o + 0.2, 0.25 + i * 0.95, 0.95 + i * 0.95, 0.34, '#74492f', L.plain, g.mid); g.panel(m - 1.5, m + 1.5, y - 0.1, y + 0.05, 0.345, '#3d281d', L.plain, g.mid); for (let i = 1; i < 6; i++) { const a = (i / 6) * 3.1416; g.plate([[m, y + 0.05], [m + Math.cos(a - 0.02) * 1.5, y + Math.sin(a - 0.02) * 1.5], [m + Math.cos(a + 0.02) * 1.5, y + Math.sin(a + 0.02) * 1.5]], 0.345, '#3d281d', g.mid) }
  g.ring(m, 3.1, y, 1.55, 0.26, 0.62, S, 0.32); g.ring(m, 3.62, y, 1.81, 0.2, 0.74, S2, 0.4); both(k => { const [p, q] = sp(k, 1.55, 2.02); g.box(p, q, 0, y, 0.2, 0.62, S); g.box(p - 0.05, q + 0.05, y - 0.16, y + 0.06, 0.2, 0.78, S2, g.mid); g.box(p - 0.05, q + 0.05, 0, 0.6, 0.2, 0.74, S2, g.mid) }); g.oval(m, y + 1.72, 0.2, 0.32, 0.86, S2, g.mid, 10)
  both(k => {
    for (const [a, b, d] of [[2.2, 2.95, 0.75], [3.1, 3.85, 0.98]]) { const [p, q] = sp(k, a, b); g.box(p - 0.08, q + 0.08, 0, 0.75, 0.2, d + 0.12, S2, g.body, L.stone); g.box(p, q, 0.75, 7.1, 0.2, d, S, g.body, L.stone); for (const o of [0.2, 0.55]) g.panel(p + o * (q - p) - 0.07, p + o * (q - p) + 0.13, 1.2, 6.8, d + 0.006, '#cdb488', L.plain, g.mid); g.box(p - 0.05, q + 0.05, 7.1, 7.22, 0.2, d + 0.08, S2, g.mid); g.box(p, q, 7.22, 8, 0.2, d + 0.04, S2, g.body); for (let i = 0; i < 9; i++) g.oval(p + 0.08 + ((i % 3) * (q - p - 0.16)) / 2, 7.38 + Math.floor(i / 3) * 0.23, 0.13, 0.15, d + 0.06, i % 2 ? '#e6d2a8' : D, g.mid, 7, 0.3); g.box(p - 0.1, q + 0.1, 8, 8.14, 0.2, d + 0.16, S, g.mid) }
    const [p, q] = sp(k, 2.1, 4); g.box(p, q, 8.14, 8.75, 0.2, 0.95, S, g.body, L.stone); g.box(p - 0.1, q + 0.1, 8.75, 8.95, 0.2, 1.2, S2); g.box(p - 0.25, q + 0.25, 8.95, 9.15, 0.2, 1.42, S); for (let s = p; s < q; s += 0.24) g.box(s, s + 0.12, 8.62, 8.75, 0.2, 1.1, D, g.fine)
    const t: P2[] = [[m + k * 4.25, 9.15], [m + k * 1.9, 10.55], [m + k * 1.9, 9.15]]; g.plate(k > 0 ? t : t.reverse(), 0.95, S, g.body, 0.75); const e: P2[] = [[m + k * 4.35, 9.12], [m + k * 4.35, 9.38], [m + k * 1.8, 10.9], [m + k * 1.8, 10.62]]; g.board(k > 0 ? e : [e[1], e[0], e[3], e[2]], 1.35, S2, 1.1); g.vase(m + k * 3.05, 10.3, 0.26, 0.75, S2)
  })
  g.box(m - 1.9, m + 1.9, 5.95, 6.1, 0.3, 0.7, S, g.mid); for (const [o, yy, rs, ry, d] of [[0, 8.2, 0.42, 1.2, 0.62], [0.12, 9.5, 0.2, 0.25, 0.7], [-0.5, 8.6, 0.34, 0.16, 0.6], [0.5, 9, 0.36, 0.15, 0.6], [-0.35, 7.05, 0.42, 0.4, 0.56], [0.4, 6.9, 0.46, 0.38, 0.55], [0, 6.75, 0.5, 0.42, 0.6], [-0.75, 7.5, 0.26, 0.28, 0.52], [0.78, 7.7, 0.26, 0.28, 0.52], [0.05, 7.6, 0.55, 0.3, 0.58]] as const) { g.oval(m + o, yy, rs, ry, d, S2, g.body, 12, 0.14); g.oval(m + o + 0.06, yy + 0.05, rs * 0.65, ry * 0.65, d + 0.05, '#e8d6ae', g.mid, 10, 0.12) }
}
/** Four corners of the tower; the first side looks to the square. */
const T4: P2[] = [[304.2, -168.1], [307, -163.7], [311.6, -166.8], [308.4, -171.2]]
const tower = (first: boolean) => (g: Front) => {
  const E = g.long, m = E / 2, C = '#e6cfa8'; g.storey(0, E, 0, 8.3, BR, first ? [{ m: m + 0.1, w: 0.5, y: 5, h: 0.5, set: 0.25, frame: DARK, clear: true, trim: C }] : []); g.box(0, E, 0, 1.3, -0.02, 0.2, S2, g.body, L.stone); g.box(0, E, 8.05, 8.3, -0.02, 0.24, C); g.storey(0, E, 8.3, 14.2, BR, [{ m, w: 0.85, y: 10, h: 1.55, set: 0.3, frame: '#5a3a2c', clear: true, trim: C, rail: 0.35, long: 1.5, bars: IRON, slab: S2 }])
  for (const s of [0.4, E - 0.4, 1.35, E - 1.35]) { const w = s < 1 || s > E - 1 ? 0.4 : 0.22; g.box(s - w, s + w, 1.3, 8.05, 0, 0.12, C, g.body); g.box(s - w, s + w, 8.4, 13.7, 0, 0.12, C, g.body); g.box(s - w - 0.05, s + w + 0.05, 13.4, 13.7, 0, 0.2, C, g.mid) }
  g.box(0, E, 13.8, 14, -0.02, 0.32, C); g.box(0, E, 14, 14.35, -0.1, 0.62, S); g.box(0, E, 14.35, 14.5, -0.1, 0.8, C)
  g.storey(0.25, E - 0.25, 14.5, 19.6, plain('#dcb48e'), [{ m, w: 1.4, y: 15.4, h: 3, arch: 0.7, dark: true, rail: 0.3, long: 1.9, bars: IRON, slab: S2 }], -0.2); g.ring(m, 1.4, 17.7, 0.7, 0.2, -0.12, C, 0.08); for (const s of [0.75, E - 0.75]) { g.box(s - 0.32, s + 0.32, 14.5, 19.2, -0.2, -0.05, C, g.body); g.box(s - 0.4, s + 0.4, 18.9, 19.2, -0.2, 0.04, C, g.mid) }
  g.column(m, -0.75, 16.3, 17.1, 0.5, '#5b5344', 0.5); g.box(m - 0.65, m + 0.65, 17.1, 17.28, -0.85, -0.65, '#4a3a2c', g.mid); g.box(0.1, E - 0.1, 19.2, 19.45, -0.2, 0.16, C); g.box(0, E, 19.45, 19.8, -0.2, 0.45, S)
}
/** The chapel of San José: pale blue walls with white corners, a white gate, a window and a niche. */
function chapel(g: Front) {
  const E = g.long, m = E * 0.52, W = '#f3f1ea', P = plain('#d3dbe2'); g.storey(0, E, 0, 8.6, P, [{ m, w: 1.75, y: 0.02, h: 2.9, arch: 0.87, set: 0.3, door: '#7f9fb8', trim: W, wide: 0.24, deep: 0.1 }, { m, w: 1.15, y: 5.3, h: 1.9, set: 0.3, frame: '#4a5560', grille: true, trim: W, wide: 0.22, deep: 0.1 }, { m: E - 1.6, w: 0.45, y: 3.1, h: 0.5, set: 0.2, frame: DARK, clear: true, trim: '#d8b25a', wide: 0.08 }]); for (let i = 0; i < 4; i++) for (const o of [-0.45, 0.45]) g.panel(m + o - 0.28, m + o + 0.28, 0.2 + i * 0.55, 0.65 + i * 0.55, -0.29, '#a9c4d6', L.plain, g.mid)
  for (const [s, k] of [[0, 1], [E, -1]] as [number, K][]) g.quoins(s, 0.6, 8.3, k, W, 0.5); g.box(0, E, 0, 0.6, -0.02, 0.06, '#c9ccce', g.body, L.stone); g.box(m - 1, m + 1, 7.4, 7.55, 0, 0.24, W); g.plate([[m - 1, 7.55], [m + 1, 7.55], ...g.bow(m, 2, 7.55, 0.42, 8).reverse()], 0.16, W, g.mid, 0.14); g.box(m - 0.9, m + 0.9, 4.98, 5.1, 0, 0.26, W, g.mid)
  g.plate([[m - 0.32, 3.45], [m + 0.32, 3.45], ...g.bow(m, 0.64, 4.2, 0.32, 8).reverse()], 0.02, '#a9b2b8', g.mid); g.ring(m, 0.64, 4.2, 0.32, 0.12, 0.08, W); for (const k of [-1, 1]) g.box(m + k * 0.38 - 0.06, m + k * 0.38 + 0.06, 3.45, 4.2, 0, 0.08, W, g.mid); figure(g, m, 3.46, 0.85, 0.16, '#f0ece0', 0); g.box(0, E, 8.4, 8.62, -0.02, 0.3, W); g.box(0, E, 8.62, 8.72, -0.1, 0.42, '#8d6a50')
}
const side = (H: number) => (g: Front) => { const E = g.long; g.wall(0, E, 0, H, BR); g.box(0, E, 0, 1, -0.02, 0.12, S2, g.body, L.stone); for (let s = 0.6; s < E; s += Math.max(3, E / Math.round(E / 5))) g.box(s - 0.45, s + 0.45, 0, H - 1.4, 0, 0.7, BR.c, g.body, L.brickwork); g.box(0, E, H - 0.25, H, -0.02, 0.32, S) }
const DOMED: P2 = [333, -169.6]

// ---------------------------------------------------------------- houses around the square

/** White rounded bays and red brick over the south side of the square. */
const bays = (g: Front) => { const E = g.long, n = Math.max(1, Math.round(E / 9.5)), RED = brick('#b4604a'), W = plain('#ecebe4'); shops(g, 0, E, 3.6, Array.from({ length: Math.max(2, Math.round(E / 4.8)) }, (_, i) => shopOf([15, 4, 22, 9, 13][i % 5], 2 + i * 3)), stone('#d9cdb4'), '#e6dcc6'); for (let i = 0; i < n; i++) { const a = (i * E) / n, w = E / n; flats(g, a, a + w * 0.3, 3.6, 25, 7, 'w', RED, { trim: '#efece4', frame: '#efece4' }); for (let f = 0; f < 7; f++) { const y = 3.6 + f * 3.057; g.storey(a + w * 0.3, a + w, y, y + 3.057, W, [0.42, 0.62, 0.84].map(o => ({ m: a + w * o, w: w * 0.14, y: y + 0.55, h: 1.9, set: 0.15, frame: '#3f7a5c', rail: 0, bars: '#3f7a5c', trim: '#ecebe4', wide: 0.05, deep: 0.02 })), 0.75) } g.end(a + w * 0.3, 3.6, 25, 0, 0.75, '#ecebe4', -1, g.body); g.end(a + w, 3.6, 25, 0, 0.75, '#ecebe4', 1, g.body); g.flat(a + w * 0.3, a + w, 3.6, 0, 0.75, '#c9c6bc', true, g.body); g.flat(a + w * 0.3, a + w, 25, 0, 0.75, '#ecebe4', false, g.body) } }
/** Cream house with green shutters, golden pillars and a gallery below the roof. */
function gallery(g: Front) {
  const E = g.long, n = Math.max(3, Math.round(E / 3.3)), axes = at(n, 0.2, E - 0.2), P = plain('#ece2cc'), Y = '#d9a945', GR = '#33503f'; g.storey(0, E, 0, 4, P, axes.map((m, i): Win => (i % 2 ? { m, w: 1.5, y: 0.02, h: 2.9, set: 0.35, frame: '#33302c', clear: true, trim: Y, wide: 0.2 } : { m, w: 2, y: 0.02, h: 2.8, set: 0.3, frame: '#7d8286', many: 2 }))); g.box(0, E, 0, 1, -0.02, 0.06, '#8f979d')
  g.storey(0, E, 4, 7.7, P, axes.map((m): Win => ({ m, w: 1.35, y: 4.15, h: 2.65, set: 0.3, frame: GR, leaf: GR, open: false, trim: Y, wide: 0.2 }))); g.box(0, E, 3.85, 4.1, -0.02, 0.85, Y); g.rail(0.05, E - 0.05, 4.1, 5.05, 0.8, { k: 0, c: IRON }, 0); g.storey(0, E, 7.7, 11.2, P, axes.map((m): Win => ({ m, w: 1.35, y: 8.1, h: 2.3, set: 0.3, frame: GR, leaf: GR, open: false, rail: 0.5, long: 1.9, bars: IRON, slab: Y })))
  for (const m of axes) { g.box(m - 1.05, m + 1.05, 7.05, 7.22, 0, 0.36, Y); for (const k of [-1, 1]) g.box(m + k * 0.85 - 0.1, m + k * 0.85 + 0.1, 6.75, 7.05, 0, 0.26, Y, g.mid) } for (let i = 0; i <= n; i++) { const s = Math.min(E - 0.3, Math.max(0.3, (i * E) / n)); g.box(s - 0.28, s + 0.28, 0, 10.4, 0, 0.1, '#f6f1e4', g.body); g.box(s - 0.36, s + 0.36, 10.4, 11.1, 0, 0.2, Y, g.mid); for (const o of [-0.25, 0.25]) g.oval(s + o, 10.95, 0.14, 0.14, 0.22, '#c4943a', g.fine, 8) }
  g.box(0, E, 11.1, 11.35, -0.02, 0.35, Y); g.box(0, E, 11.35, 11.6, -0.1, 0.6, Y); g.panel(0, E, 11.6, 13.3, -0.35, GR); for (let i = 0; i <= n; i++) { const s = Math.min(E - 0.3, Math.max(0.3, (i * E) / n)); g.box(s - 0.3, s + 0.3, 11.6, 12.1, -0.3, 0.1, '#f6f1e4', g.mid); g.box(s - 0.09, s + 0.09, 12.1, 13.3, -0.2, 0, '#2c3a33', g.mid) } g.box(0, E, 13.3, 13.5, -0.5, 0.7, Y)
}
/** Narrow houses with stucco and iron balconies. */
const stucco = (wall: string, trim: string, n: number, H: number) => (g: Front) => { const E = g.long, P = plain(wall), h = (H - 4.2) / 3; shops(g, 0, E, 3.9, Array.from({ length: Math.max(1, Math.round(E / 5)) }, (_, i) => shopOf([21, 6, 13][i % 3], 4 + i)), stone('#ddd2bb'), '#ddd2bb'); g.wall(0, E, 3.9, 4.2, P); for (let f = 0; f < 3; f++) { g.storey(0, E, 4.2 + f * h, 4.2 + (f + 1) * h, P, at(n, 0.2, E - 0.2).map((m): Win => ({ m, w: 1.15, y: 4.3 + f * h, h: 2.45, set: 0.25, frame: '#a5673a', trim, wide: 0.18, rail: f ? 0.55 : 0.7, long: 1.9, bars: '#5b5f62', slab: '#efece4', hood: 'flat', ...(f === 1 ? { cloth: '#7a5238' } : {}) }))); for (let y = 4.2 + f * h; y < 4.2 + (f + 1) * h; y += 0.6) g.panel(0, E, y, y + 0.02, 0.005, '#c3bcae', L.plain, g.fine) } g.box(0, E, H - 0.2, H + 0.12, -0.1, 0.6, trim) }
/** Brown brick with a wooden ceiling below its balconies. */
const balconies = (c: string, floors: number, H: number, cols: string, ids: number[]) => (g: Front) => { const E = g.long, P = brick(c); shops(g, 0, E, 3.7, ids.slice(0, Math.max(1, Math.round(E / 4.6))), P, '#dcc6a0'); flats(g, 0, E, 3.7, H - 0.3, floors, cols.repeat(Math.max(1, Math.round(E / (cols.length * 3.1)))), P, { trim: '#e6d3b0', bars: '#2f3133', frame: '#5b4334', slab: '#e6cfa4', reach: 0.8 }); g.box(0, E, H - 0.3, H, -0.1, 0.65, '#c08a5c') }
/** White walls over brown brick, and a dark bay with red edges at the corner. */
const modern = (tip: boolean) => (g: Front) => { const E = g.long, n = Math.max(2, Math.round(E / 2.6)); g.storey(0, E, 0, 5.4, brick('#c89a72'), at(Math.max(2, Math.round(E / 4.4)), 0.3, E - 0.3).map((m): Win => ({ m, w: 2.6, y: 0.02, h: 2.9, set: 0.25, frame: '#3b3f43', many: 2, clear: true }))); g.storey(0, E, 5.4, 19.2, plain('#ebe8e0'), at(n, tip ? 3.4 : 0.2, E - 0.2).flatMap((m, i): Win[] => [0, 1, 2, 3].map(f => ({ m, w: (i + f) % 3 ? 0.75 : 1.5, y: 6.3 + f * 3.3, h: (i + f) % 3 ? 1.7 : 1.3, set: 0.2, frame: '#2f3337' })))); if (tip) { g.box(0, 3, 7, 18.4, 0, 0.9, '#3a4147'); for (let f = 0; f < 4; f++) g.glass(0.1, 2.9, 7.3 + f * 2.8, 9.6 + f * 2.8, 0.92, '#262a2e', 2); for (const s of [0, 2.9]) g.box(s, s + 0.1, 7, 18.4, 0.85, 1, '#c23a34', g.mid) } g.box(0, E, 19, 19.35, -0.2, 0.7, '#d9d2c2') }

const N: P2[] = [[307.8, -164], [309.6, -161.3], [317.5, -148.6]]
export const EULALIA: House[] = [
  { name: 'church of Santa Eulalia', s: -1, at: [324, -161], far: 28, h: (_, x, z) => (z > -153 ? 8.6 : x > 341 ? 9 : 10.3), side: '#c4987c', bare: true,
    fronts: [[N, church], [[[317.5, -148.6], [320.2, -138.7]], chapel], [[[320.2, -138.7], [340.5, -145.6]], g => { const E = g.long; g.wall(0, E, 0, 8.6, plain('#d3dbe2')); g.box(0, E, 8.4, 8.65, -0.02, 0.3, '#f3f1ea') }], [[[325.7, -177.5], [321.8, -178.2], [309.9, -169.8]], side(10.3)], [[[338.1, -181.2], [331.7, -182], [325.7, -177.5]], side(10.3)]],
    loose: f => {
      T4.forEach((p, i) => tower(i === 0)(f([p, T4[(i + 1) % 4]], 19.8)))
      const p = (i: number, r: number): P2 => [DOMED[0] + Math.cos((i * Math.PI) / 4) * r, DOMED[1] + Math.sin((i * Math.PI) / 4) * r]; for (let i = 0; i < 8; i++) { const g = f([p(i + 1, 5.9), p(i, 5.9)], 15), E = g.long; g.storey(0, E, 9.8, 14.6, BR, [{ m: E / 2, w: 1.1, y: 11.6, h: 1.8, arch: 0.4, set: 0.25, frame: '#4a4642', clear: true, trim: S }]); g.box(0, E, 14.4, 14.75, -0.05, 0.4, S) }

    },
    roof: (t: Batch) => {
      const up = ([x, z]: P2, y: number) => [x, y, z], CLAY = '#b97a58'
      gable(t, [[330.6, -162.9], [317.4, -149.2], [309.7, -161.4], [323.6, -172.3]], 10.32, 3.4, CLAY, 0, '#c4987c'); gable(t, [[341.6, -146], [320, -138.4], [317.1, -148.4], [336.8, -155.4]], 8.75, 2.1, '#c0906a', 3)
      gable(t, [[355, -166.6], [338, -154.8], [333.4, -161], [350, -172.4]], 9.05, 2, CLAY, 2); tiled(t, up([309.6, -170.2], 9.6), up([325, -180], 9.6), up([329, -174], 11.4), up([314, -163], 11.4), '#b0705a')
      // A dome of pale lead with ribs, and a small lantern
      const line = bowl(6.15, 4.3, 14.75, 7, 0.96); turned(t, DOMED[0], DOMED[1], line, '#a9b2a2', 8, 0); for (let i = 0; i < 8; i++) { const b = (i / 8) * 6.28319, k = tone('#d3d8cd'), q = (o: P2, e: number) => [DOMED[0] + Math.cos(b) * (o[0] + 0.06) - Math.sin(b) * e, o[1] + 0.06, DOMED[1] + Math.sin(b) * (o[0] + 0.06) + Math.cos(b) * e]; for (let j = 0; j + 1 < line.length; j++) t.quad([q(line[j], 0.13), q(line[j], -0.13), q(line[j + 1], -0.13), q(line[j + 1], 0.13)], [Math.cos(b) * 0.7, 0.7, Math.sin(b) * 0.7], k, L.plain, true) }
      turned(t, DOMED[0], DOMED[1], [[0.8, 18.8], [0.7, 19], [0.7, 20.4], [0.95, 20.5], [0.5, 21.2], [0.1, 21.6], [0.05, 22.6]], '#dcd3bf', 8)
      const m: P2 = [T4.reduce((n, p) => n + p[0], 0) / 4, T4.reduce((n, p) => n + p[1], 0) / 4], out = T4.map(([x, z]): P2 => [m[0] + (x - m[0]) * 1.16, m[1] + (z - m[1]) * 1.16]); out.forEach((p, i) => tiled(t, up(p, 19.8), up(out[(i + 1) % 4], 19.8), up(m, 22), up(m, 22), '#8f8a76')); turned(t, m[0], m[1], [[0.3, 21.8], [0.22, 22.4], [0.34, 22.6], [0.1, 22.9], [0.4, 23.2], [0.4, 23.45], [0.08, 23.8], [0.04, 25.6]], '#4d5450', 9)
      for (const [a, b, y] of [[0.42, 0.04, 25], [0.03, 0.5, 25.2]]) t.quad([[m[0] - a, y - b, m[1]], [m[0] + a, y - b, m[1]], [m[0] + a, y + b, m[1]], [m[0] - a, y + b, m[1]]], [0, 0, 1], tone('#2f3331'), L.plain, true); t.quad([[m[0] - 0.1, 24.3, m[1]], [m[0] + 0.75, 24.35, m[1]], [m[0] + 0.6, 24.6, m[1]], [m[0] - 0.1, 24.5, m[1]]], [0, 0, 1], tone('#2f3331'), L.plain, true)
    } },
  { name: 'white bays', s: 183, at: [340, -119], far: 16, h: h => (h > 20 ? 25 : h), side: '#d3cdbf', fronts: [[[[346.5, -132.2], [331.5, -123.9], [329.3, -122.2]], bays], [[[328.7, -120.8], [332.3, -109.3]], bays]] },
  { name: 'gallery with green shutters', s: 214, at: [276, -186], far: 16, h: h => (h > 15 ? 13.5 : h), side: '#ddd2ba', bare: true, fronts: [[[[276.5, -171.6], [289.5, -182.8]], gallery]] },
  { name: 'stucco house', s: 118, at: [266, -173], far: 16, h: h => (h > 15 ? 14.6 : h), side: '#d6cfbf', fronts: [[[[260.8, -159.4], [276.5, -171.6]], stucco('#eceae4', '#d9b45a', 4, 14.6)]] },
  { name: 'white and brown corner', s: 171, at: [300, -130], far: 14, h: () => 19.2, side: '#dcd8ce', bare: true, fronts: [[[[308.3, -122.4], [298.4, -144.1]], modern(true)], [[[298.4, -144.1], [296.3, -144.7], [293.5, -142.7]], modern(false)]] },
  { name: 'ochre brick balconies', s: 80, at: [287, -128], far: 14, h: h => (h > 18 && h < 24 ? 19.6 : h), side: '#d6c4a4', fronts: [[[[293.5, -142.7], [291.2, -140.7], [271.7, -125.1]], balconies('#cfa478', 5, 19.6, 'bwb', [shopOf(9, 1), shopOf(10, 2), shopOf(4, 5), shopOf(22, 7), shopOf(6, 9), shopOf(25, 1)])]] },
  { name: 'brick over the pharmacy', s: 9, at: [326, -197], far: 14, h: h => (h > 11 ? 14.2 : h), side: '#b98a6c', fronts: [[[[316.3, -194], [323, -183.1], [331.7, -188.1], [336.9, -190.7]], balconies('#a8745c', 3, 14.2, 'bbwb', [shopOf(14, 1), shopOf(24, 2), shopOf(24, 2), shopOf(20, 5), shopOf(21, 3)])], [[[309.3, -199.2], [316.3, -194]], balconies('#a8745c', 3, 14.2, 'bb', [shopOf(14, 1), shopOf(21, 8)])]],
    roof: (t, c) => slope(t, [c(309.3, -199.2), c(316.3, -194), c(323, -183.1), c(331.7, -188.1), c(336.9, -190.7)], 14.2, 0.7, 4, 1.4, '#a8694c') },
]
