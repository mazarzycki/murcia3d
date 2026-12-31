import type { Batch } from './chunk'
import { brick, plain, stone, type Front, type Win } from './fronts'
import type { P2 } from './granvia'
import { bowl, figure, gable, letters, tiled, turned, type House } from './parts'
import { cross } from './sanjuan'
import { L } from './textures'

/**
 * Plaza de San Agustín: the Museo Salzillo with the church of Nuestro Padre Jesús, and the church of San Andrés beside it. Outlines come from
 * the land registry, dome and roofs from the official aerial photograph; heights were measured on photographs. See FACTS.md.
 */
const SKY = plain('#a3d4f2'), GOLD = '#c8a676', GOLD2 = '#b08d5f', FOOT = '#cdb698', PEACH = '#dfbd95', TILE = '#a87d5c', IRON = '#26282a', GREEN = '#2f5548', GREY = '#c3c1c4'
type K = 1 | -1
const SIDES: K[] = [-1, 1], EAVE = 8.45, TALL = 13.3, BOX = 12.2

/** Windows as they are here: below with an iron crown over the bars, above plain ones. */
const low = (m: number, h = 2.2): Win => ({ m, w: 1.35, y: 1.35, h, set: 0.3, frame: '#23302c', clear: true, grille: true, bars: IRON }), high = (m: number): Win => ({ m, w: 1.3, y: 6.7, h: 1.2, set: 0.25, frame: '#23302c', clear: true, grille: true, bars: IRON })
function crown(g: Front, m: number, y: number) {
  g.ring(m - 0.36, 0.5, y, 0.3, 0.04, 0.17, IRON, 0.03, g.fine); g.ring(m + 0.36, 0.5, y, 0.3, 0.04, 0.17, IRON, 0.03, g.fine)
  g.box(m - 0.025, m + 0.025, y, y + 0.72, 0.14, 0.17, IRON, g.mid); g.oval(m, y + 0.46, 0.17, 0.12, 0.175, IRON, g.fine, 8)
}
/** Clay tiles over the edge of the roof, on curled irons. */
function eave(g: Front, a: number, b: number, y: number, skip: [number, number][] = [], irons = 2.45) {
  const parts: [number, number][] = []; let s = a
  for (const [p, q] of skip) { parts.push([s, p]); s = q }
  parts.push([s, b])
  for (const [p, q] of parts) {
    g.box(p, q, y - 0.1, y, -0.05, 0.7, '#6b4d38', g.body); g.box(p, q, y, y + 0.1, -0.05, 0.78, TILE, g.body)
    for (let v = p + 0.25; v < q - 0.1; v += 0.95) g.box(v - 0.05, v + 0.05, y - 0.22, y - 0.1, 0, 0.6, '#54392a', g.fine)
    const n = Math.max(1, Math.round((q - p) / irons)); for (let i = 0; i < n; i++) { const m = p + ((i + 0.5) * (q - p)) / n; g.box(m - 0.022, m + 0.022, y - 1.15, y - 0.1, 0.02, 0.06, IRON, g.mid); g.box(m - 0.022, m + 0.022, y - 0.5, y - 0.45, 0.02, 0.4, IRON, g.fine); g.box(m - 0.022, m + 0.022, y - 0.5, y - 0.1, 0.36, 0.41, IRON, g.fine) }
  }
}
/** A half shell in a round hood, w wide. */
function shell(g: Front, m: number, w: number, y: number, rise: number, d: number, deep: number) {
  g.plate([[m + w / 2, y], ...g.bow(m, w, y, rise, 12).reverse()] as P2[], d, GOLD, g.body, deep, L.stone); g.ring(m, w - 0.36, y, rise - 0.17, 0.17, d + 0.12, GOLD2, 0.12, g.body)
  const p = g.bow(m, w - 0.42, y + 0.03, rise - 0.24, 9); for (let i = 0; i + 1 < p.length; i++) g.plate([[m, y + 0.03], p[i + 1], p[i]], d + 0.02, i % 2 ? '#a58358' : '#c3a175', g.mid)
}

/** The portal of the church: pairs of columns under shells, the Virgin in a niche above the door. */
function jesus(g: Front) {
  const m = 10.25, D = 0.32
  g.storey(8.2, 12.3, 0, 5, stone(GOLD), [{ m, w: 2.35, y: 0, h: 4.45, arch: 1.17, set: 0.35, door: GREEN, trim: GOLD2, wide: 0.24, deep: 0.08 }], D)
  for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) if (0.35 + i * 0.42 < 3.6 || Math.abs(j - 2.5) < 2) g.panel(m - 0.98 + j * 0.39, m - 0.9 + j * 0.39, 0.35 + i * 0.42, 0.43 + i * 0.42, D - 0.335, '#15211d', L.plain, g.fine)
  g.panel(m - 0.015, m + 0.015, 0, 4.4, D - 0.325, '#15211d', L.plain, g.mid)
  for (const k of SIDES) {
    const c = m + k * 3.08, a = c - 1.14, b = c + 1.14
    g.wall(a, b, 0, 5, stone(GOLD), [], 0.18); g.box(a, b, 0, 0.3, 0, 0.8, FOOT, g.body, L.stone); g.box(a + 0.03, b - 0.03, 0.3, 1.25, 0, 0.72, FOOT, g.body, L.stone); g.box(a - 0.04, b + 0.04, 1.25, 1.42, 0, 0.82, GOLD, g.body)
    for (const o of [-0.62, 0.62]) { const s = c + o; g.box(s - 0.3, s + 0.3, 1.42, 1.56, 0.2, 0.76, GOLD, g.mid); g.column(s, 0.48, 1.56, 4.62, 0.235, GOLD); g.column(s, 0.48, 4.62, 4.9, 0.2, GOLD2, 1.5); g.box(s - 0.32, s + 0.32, 4.88, 5, 0.18, 0.8, GOLD, g.mid); for (let i = 0; i < 3; i++) { const q = ((i + 0.5) / 3) * Math.PI; g.box(s + Math.cos(q) * 0.225 - 0.012, s + Math.cos(q) * 0.225 + 0.012, 1.7, 4.55, 0.48 + Math.sin(q) * 0.2, 0.48 + Math.sin(q) * 0.225 + 0.012, '#927347', g.fine) } }
    g.box(a, b, 5, 5.55, 0, 0.78, GOLD, g.body, L.stone); g.box(a - 0.14, b + 0.14, 5.55, 5.75, 0, 0.98, GOLD2); shell(g, c, 2.36, 5.75, 1.12, 0.72, 0.72); g.box(c - 0.3, c + 0.3, 6.84, 7, 0.1, 0.7, GOLD2, g.mid); g.oval(c - 0.28, 7.05, 0.17, 0.17, 0.62, GOLD, g.mid, 8); g.oval(c + 0.28, 7.05, 0.17, 0.17, 0.62, GOLD, g.mid, 8); g.oval(c, 7.12, 0.16, 0.2, 0.64, GOLD2, g.mid, 8)
  }
  g.box(8.35, 12.15, 5, 5.55, 0, 0.42, GOLD, g.body, L.stone); g.panel(8.65, 11.85, 5.1, 5.45, 0.43, '#c9ccce'); letters(g, 'IGLESIA DE JESUS', 8.83, 5.175, 0.0305, 0.437, '#2b2f33', true); g.box(8.35, 12.15, 5.55, 5.75, 0, 0.6, GOLD2)
  // Niche with the Virgin behind glass, a shell on top and an iron cross
  g.storey(m - 1.75, m + 1.75, 5.75, 9.2, stone(GOLD), [{ m, w: 1.4, y: 6.45, h: 2.15, arch: 0.7, set: 0.42, dark: false, frame: '#7e8f98', clear: true, trim: GOLD2, wide: 0.16 }], 0.3)
  for (const k of SIDES) { g.end(m + k * 1.75, EAVE, 9.2, -0.6, 0.3, GOLD, k, g.body, L.stone); g.end(m + k * 1.75, 5.75, EAVE, 0, 0.3, GOLD, k, g.body, L.stone); g.box(m + k * 1.42 - 0.2, m + k * 1.42 + 0.2, 5.95, 9, 0.3, 0.46, GOLD, g.body, L.stone); g.box(m + k * 1.42 - 0.26, m + k * 1.42 + 0.26, 8.75, 9, 0.3, 0.54, GOLD2, g.mid) }
  g.back(m - 1.75, m + 1.75, EAVE, 9.2, -0.6, GOLD); g.flat(m - 1.75, m + 1.75, 9.2, -0.6, 0.3, GOLD); figure(g, m, 6.55, 1.55, 0.02, '#e8dccb', 1); g.box(m - 0.45, m + 0.45, 6.45, 6.6, -0.1, 0.2, '#7f6a86', g.mid)
  g.box(m - 2, m + 2, 9.2, 9.45, -0.6, 0.72, GOLD2); shell(g, m, 3, 9.45, 1.25, 0.5, 1); for (const k of SIDES) { g.oval(m + k * 0.3, 10.75, 0.2, 0.18, 0.4, GOLD, g.mid, 8); g.vase(m + k * 1.72, 9.45, 0.17, 0.2, GOLD2) }
  g.box(m - 0.14, m + 0.14, 10.65, 10.95, 0.1, 0.4, GOLD2, g.mid); g.box(m - 0.025, m + 0.025, 10.95, 12.1, 0.22, 0.27, IRON, g.mid); g.box(m - 0.3, m + 0.3, 11.6, 11.65, 0.22, 0.27, IRON, g.mid)
}
/** The portal of the museum, made in the same spirit in the 20th century, with a balcony on top. */
function museum(g: Front) {
  const m = 27.25, a = 25.08, b = 29.45
  g.storey(a, b, 0, 5.2, stone(GOLD), [{ m, w: 1.7, y: 0, h: 3.65, set: 0.35, frame: '#1f2b28', many: 2, clear: true, trim: '#cfb084', wide: 0.42, deep: 0.1 }], 0.2)
  g.panel(m - 0.85, m + 0.85, 2.95, 3, -0.13, '#1f2b28', L.plain, g.mid)
  for (const k of SIDES) { const s = m + k * 1.78; g.box(s - 0.4, s + 0.4, 0, 1.12, 0, 0.74, FOOT, g.body, L.stone); g.box(s - 0.44, s + 0.44, 1.12, 1.26, 0, 0.8, GOLD); g.column(s, 0.48, 1.26, 4.4, 0.225, GOLD); g.column(s, 0.48, 4.4, 4.68, 0.2, GOLD2, 1.5); g.box(s - 0.34, s + 0.34, 4.66, 5.35, 0.2, 0.78, GOLD, g.body, L.stone); for (let i = 0; i < 3; i++) { const q = ((i + 0.5) / 3) * Math.PI; g.box(s + Math.cos(q) * 0.215 - 0.012, s + Math.cos(q) * 0.215 + 0.012, 1.4, 4.35, 0.48 + Math.sin(q) * 0.19, 0.48 + Math.sin(q) * 0.215 + 0.012, '#927347', g.fine) } }
  g.box(a + 0.6, b - 0.6, 4.7, 5.35, 0, 0.42, GOLD, g.body, L.stone); g.panel(m - 1.4, m + 1.4, 4.85, 5.2, 0.43, '#c9ccce'); letters(g, 'MUSEO SALZILLO', m - 1.22, 4.925, 0.03, 0.437, '#2b2f33', true)
  g.box(a - 0.1, b + 0.1, 5.35, 5.48, 0, 0.86, GOLD2); g.box(a - 0.2, b + 0.2, 5.48, 5.62, 0, 0.98, '#8c7a62'); g.rail(a - 0.15, b + 0.15, 5.62, 6.68, 0.93, { k: 0, c: IRON }, 0)
}
/** The blue front on the square: the church in the south, the museum in the north. */
function front(g: Front) {
  const E = g.long, doors = { m: 27.25, w: 1.35, y: 5.62, h: 2.35, set: 0.2, door: GREEN }, list = [low(2.1), high(2.1), low(19), high(19), low(23.95), high(23.95), low(31), high(31), doors]
  const side = [7.95, 12.55].map((m): Win => ({ m, w: 0.85, y: 7.2, h: 0.95, set: 0.3, frame: '#23302c', clear: true }))
  g.storey(0, E, 0, EAVE, SKY, [...list, ...side], 0, [{ a: 8.2, b: 12.3, y0: 0, y1: 5 }, { a: 25.08, b: 29.45, y0: 0, y1: 5.2 }])
  for (const [a, b] of [[0, 5.95], [14.55, 25], [29.55, E]]) { g.box(a, b, 0, 0.95, 0, 0.1, FOOT, g.body, L.stone); g.box(a, b, 0.95, 1.06, 0, 0.16, FOOT) }
  for (const m of [2.1, 19, 23.95, 31]) crown(g, m, 3.62)
  // Signs of stone and clay between the windows
  g.box(17.75, 18.6, 4.85, 5.7, 0, 0.05, '#bb7a56', g.mid); g.oval(18.17, 5.27, 0.33, 0.33, 0.06, '#a2603f', g.mid, 14); g.box(21, 22, 3.55, 4.15, 0, 0.05, '#cbb08a', g.mid); g.box(21.1, 21.85, 1.95, 2.5, 0, 0.05, '#9aa0a4', g.mid); g.box(2.8, 3.6, 4.6, 5.25, 0, 0.05, '#d9d4ca', g.mid)
  // Banner on two poles, without the sign of the museum
  for (const y of [3.9, 6.05]) g.box(22.42, 22.47, y, y + 0.04, 0, 0.85, IRON, g.mid)
  for (const k of SIDES) g.plate([[22.445 + 0.01 * k, 3.95], [22.445 + 0.03 * k, 3.95], [22.445 + 0.03 * k, 6.05], [22.445 + 0.01 * k, 6.05]], 0.8, '#3d2f55', g.mid, 0.7)
  jesus(g); museum(g); eave(g, 0, E, EAVE, [[8.45, 12.05]])
}

/** The side street: the end of the blue house, then the tall wing with the stone front of the Palacio Riquelme. */
function corner(g: Front) {
  const E = g.long; g.storey(0, E, 0, EAVE, SKY, [low(3, 2.5), low(6.9, 2.5), high(3), high(6.9)]); g.box(0, E, 0, 0.95, 0, 0.1, FOOT, g.body, L.stone); g.box(0, E, 0.95, 1.06, 0, 0.16, FOOT)
  letters(g, 'MUSEO', 1.55, 4.75, 0.062, 0.09, '#b98d3e'); letters(g, 'SALZILLO', 5, 4.75, 0.062, 0.09, '#b98d3e'); eave(g, 0, E, EAVE)
}
const OLD = '#c2a583', OLD2 = '#a58666'
/** The wild men, dressed in leaves, each with a club. */
function wild(g: Front, s: number, y: number, k: K) {
  for (const o of [-0.17, 0.17]) g.column(s + o, 0.42, y, y + 1.25, 0.15, OLD, 1.1); g.column(s, 0.42, y + 1.2, y + 2.35, 0.33, OLD2, 1.12); g.column(s, 0.44, y + 2.35, y + 2.52, 0.14, OLD); g.oval(s, y + 2.7, 0.26, 0.31, 0.66, OLD2, g.mid, 9, 0.12); g.box(s - 0.17, s + 0.17, y + 2.5, y + 2.92, 0.3, 0.64, OLD, g.mid)
  g.box(s + k * 0.45 - 0.09, s + k * 0.45 + 0.09, y + 1.5, y + 2.3, 0.3, 0.52, OLD, g.mid); g.column(s + k * 0.55, 0.42, y + 1.1, y + 3.7, 0.08, OLD2, 1.9); for (let i = 0; i < 7; i++) g.oval(s + (i % 2 ? 0.14 : -0.12), y + 1.3 + i * 0.15, 0.15, 0.09, 0.79, i % 3 ? OLD : '#b3946f', g.fine, 6, 0.2)
}
function riquelme(g: Front) {
  const E = g.long, S = 4.7, m = 10.6
  g.wall(0, S, 0, TALL, SKY); g.box(0, S, 0, 0.95, 0, 0.1, FOOT, g.body, L.stone); g.box(0, S, 0.95, 1.06, 0, 0.16, FOOT)
  g.storey(S, E, 0, TALL - 0.45, stone(OLD), [
    { m, w: 2, y: 0, h: 4.25, arch: 1, set: 0.35, door: GREEN, trim: '#d0b795', wide: 0.5, deep: 0.08 },
    ...[-0.62, 0, 0.62].map((o): Win => ({ m: m + o, w: 0.52, y: 8.35, h: 2.75, arch: 0.26, set: 0.35, frame: '#3a4a48', clear: true })),
    { m: 16, w: 1, y: 7.4, h: 2.1, set: 0.3, frame: '#3a4a48', many: 2, clear: true, trim: OLD2, wide: 0.17, deep: 0.12, hood: 'gable', sill: true },
    { m: 16, w: 0.95, y: 2.2, h: 1.9, set: 0.3, frame: '#3a4a48', clear: true, trim: OLD2, wide: 0.17, deep: 0.12, hood: 'round', sill: true }])
  g.wall(S, E, TALL - 0.45, TALL, SKY)
  // Rows of cut stone, dark and light
  for (let y = 0.62, j = 0; y < TALL - 0.6; y += 0.62, j++) { g.panel(S, m - 2.75, y, y + 0.03, 0.006, '#94775a', L.plain, g.fine); g.panel(m + 2.75, 14.9, y, y + 0.03, 0.006, '#94775a', L.plain, g.fine); g.panel(17.1, E, y, y + 0.03, 0.006, '#94775a', L.plain, g.fine); if (j % 3 === 1) g.panel(S + 0.5 + (j % 4) * 0.4, S + 1.3 + (j % 4) * 0.4, y + 0.03, y + 0.62, 0.004, '#b39677', L.stone, g.mid); if (j % 3 === 0) g.panel(13.5, 14.4, y + 0.03, y + 0.62, 0.004, '#cbb092', L.stone, g.mid) }
  // Door between twisted columns
  for (const k of SIDES) { const s = m + k * 2.2; g.box(s - 0.45, s + 0.45, 0, 1.15, 0, 0.72, OLD2, g.body, L.stone); g.box(s - 0.5, s + 0.5, 1.15, 1.32, 0, 0.8, OLD); for (let i = 0; i < 8; i++) g.column(s, 0.4, 1.32 + i * 0.44, 1.76 + i * 0.44, i % 2 ? 0.24 : 0.29, i % 2 ? OLD2 : OLD, i % 2 ? 1.2 : 0.83); g.column(s, 0.4, 4.84, 5.2, 0.24, OLD2, 1.5); g.box(s - 0.42, s + 0.42, 5.2, 5.85, 0, 0.8, OLD, g.body, L.stone); g.box(s - 0.55, s + 0.55, 5.85, 6.15, 0, 0.95, OLD2) }
  g.box(m - 1.8, m + 1.8, 5.2, 5.85, 0, 0.5, OLD, g.body, L.stone); g.box(m - 1.8, m + 1.8, 5.85, 6.15, 0, 0.66, OLD2)
  // Coat of arms in a wreath, held by the wild men; a plain shield, no real arms
  g.oval(m, 7.2, 0.95, 1, 0.3, OLD2, g.body, 18, 0.1); g.oval(m, 7.2, 0.68, 0.74, 0.36, OLD, g.body, 16); g.oval(m, 7.15, 0.38, 0.5, 0.42, OLD2, g.mid, 10); for (const k of SIDES) { g.oval(m + k * 1.2, 7, 0.32, 0.62, 0.26, OLD, g.mid, 9, 0.15); wild(g, m + k * 2.1, 6.15, k) }
  g.box(m - 1.45, m + 1.45, 8.12, 8.35, 0, 0.42, OLD2); for (const k of SIDES) { const s = m + k * 1.18; g.box(s - 0.24, s + 0.24, 8.35, 11.1, 0, 0.2, OLD, g.body, L.stone); g.column(s, 0.28, 8.5, 10.85, 0.13, OLD2); g.box(s - 0.3, s + 0.3, 11.1, 11.75, 0, 0.42, OLD) }
  g.box(m - 1.0, m + 1.0, 11.15, 11.55, 0, 0.2, OLD, g.body, L.stone); g.box(m - 1.55, m + 1.55, 11.55, 11.78, 0, 0.46, OLD2); g.oval(m, 12.2, 0.32, 0.42, 0.22, OLD2, g.mid, 10, 0.15)
  for (const o of [-0.31, 0.31]) g.column(m + o, 0.02, 8.35, 10.85, 0.05, OLD)
  g.box(E - 0.55, E, 7.3, 8.9, 0, 0.32, OLD2, g.mid); g.oval(E - 0.28, 8.2, 0.24, 0.5, 0.4, OLD, g.mid, 9, 0.18)
  eave(g, 0, E, TALL, [], 40)
}
/** The low end of the museum in the side street. */
const last = (g: Front) => { const E = g.long; g.wall(0, E, 0, EAVE, SKY); g.box(0, E, 0, 0.95, 0, 0.1, FOOT, g.body, L.stone); g.glass(0.8, E - 0.6, 5.9, 7.2, 0.02, '#4b5054', 4, true); g.box(0, E, EAVE - 0.3, EAVE, -0.05, 0.5, '#7d8386') }

/** The new room on the roof: grey, with a long window and two bells. */
function room(g: Front) {
  const E = g.long; g.wall(0, E, EAVE, BOX, plain(GREY), [{ a: 0.7, b: E - 0.6, y0: 9.1, y1: 11.45 }]); g.glass(0.7, E - 0.6, 9.1, 11.45, -0.35, '#3f3437', 5, true)
  g.flat(0.7, E - 0.6, 11.45, -0.35, 0, '#8f8d90', true, g.body); g.flat(0.7, E - 0.6, 9.1, -0.35, 0, GREY, false, g.body); g.end(0.7, 9.1, 11.45, -0.35, 0, GREY, 1, g.body); g.end(E - 0.6, 9.1, 11.45, -0.35, 0, GREY, -1, g.body)
  for (let i = 1; i < 5; i++) { const s = 0.7 + ((E - 1.3) * i) / 5; g.box(s - 0.05, s + 0.05, 9.1, 11.45, -0.35, -0.15, '#3f3437') }
  const a = E * 0.56, y = BOX; for (const s of [a, a + 1.5, a + 3]) { g.box(s - 0.13, s + 0.13, y, y + 1.75, -0.6, -0.1, GREY); g.back(s - 0.13, s + 0.13, y, y + 1.75, -0.6, GREY) } g.box(a - 0.13, a + 3.13, y + 1.75, y + 2, -0.6, -0.1, GREY); g.back(a - 0.13, a + 3.13, y + 1.75, y + 2, -0.6, GREY); g.flat(a, a + 3, y + 1.75, -0.6, -0.1, '#8f8d90', true)
  for (const s of [a + 0.75, a + 2.25]) { g.box(s - 0.45, s + 0.45, y + 1.35, y + 1.45, -0.4, -0.3, '#4a3a2c', g.mid); g.column(s, -0.35, y + 0.6, y + 1.3, 0.34, '#4f5a50', 0.5) }
}

const DOME: P2 = [-869.4, -295.4], around = ([x, z]: P2, i: number, n: number, r: number): P2 => { const a = (i / n) * Math.PI * 2 + 0.2; return [x + Math.cos(a) * r, z + Math.sin(a) * r] }
const up = ([x, z]: P2, y: number) => [x, y, z]
/** A round or many-sided roof between two circles. */
const cone = (t: Batch, c: P2, n: number, r0: number, y0: number, r1: number, y1: number, k: string | ((i: number) => string)) => { for (let i = 0; i < n; i++) tiled(t, up(around(c, i + 1, n, r0), y0), up(around(c, i, n, r0), y0), up(around(c, i, n, r1), y1), up(around(c, i + 1, n, r1), y1), typeof k === 'string' ? k : k(i)) }
const N0: P2 = [-862.41, -324.39], N1: P2 = [-871.72, -322.34], N2: P2 = [-890.8, -317.19], S0: P2 = [-854.96, -287.88]

// ---------------------------------------------------------------- San Andrés

const SAND = '#e4c8a8', SAND2 = '#bf9c7a', RED = '#b9705c', OLDBRICK = brick('#b0714f')
const A0: P2 = [-848.21, -262.24], A1: P2 = [-854.37, -287.94], Q = (s: number, t: number): P2 => [A0[0] - 0.2331 * s - 0.9725 * t, A0[1] - 0.9725 * s + 0.2331 * t]
const TOP = 17.3, B = 0.45
function andres(g: Front) {
  const E = g.long, m = E / 2 + 0.3, a = 7.57, b = 19.5, p = stone(SAND)
  const win = (o: number, hood: 'gable' | 'round'): Win => ({ m: m + o, w: 1.5, y: 8.75, h: 2.3, arch: hood === 'round' ? 0.25 : undefined, set: 0.35, frame: '#5a2f2a', many: 2, clear: true, trim: SAND2, wide: 0.24, deep: 0.12, hood, rail: 0.5, slab: SAND2, long: 2.6 })
  const small = (s: number): Win[] => [{ m: s, w: 1.15, y: 0, h: 2.6, set: 0.3, door: '#4a2b25', trim: SAND2 }, { m: s, w: 1.2, y: 3.4, h: 1.9, set: 0.3, frame: '#3a2c28', clear: true, grille: true, trim: SAND2 }]
  g.storey(0, a, 0, TOP - 1, p, [win(-9.5, 'round'), ...small(m - 9.7)]); g.storey(b, E, 0, TOP - 1, p, [win(9.3, 'round'), ...small(m + 9.4)])
  g.storey(a, b, 0, TOP - 1, p, [win(-4.3, 'gable'), win(4.3, 'gable'), { m, w: 3.2, y: 0, h: 5.5, set: 0.5, door: '#4a2b25', trim: SAND2, wide: 0.4, deep: 0.12 }], -B)
  g.end(a, 0, TOP, -B, 0, SAND, 1, g.body, L.stone); g.end(b, 0, TOP, -B, 0, SAND, -1, g.body, L.stone)
  const all: [number, number, number][] = [[0, a, 0], [a, b, -B], [b, E, 0]]
  for (const [s, e, d] of all) {
    g.box(s, e, 0, 1.15, d, d + 0.14, SAND2, g.body, L.stone); g.box(s, e, 7.75, 8.0, d - 0.02, d + 0.16, SAND2)
    g.box(s, e, TOP - 1, TOP - 0.6, d - 0.05, d + 0.12, SAND, g.body, L.stone); g.box(s, e, TOP - 0.6, TOP - 0.3, d - 0.05, d + 0.36, SAND2); g.box(s, e, TOP - 0.3, TOP, d - 0.5, d + 0.68, SAND); g.back(s, e, 11, TOP, d - 0.5, SAND); for (let v = s + 0.3; v < e - 0.1; v += 0.85) g.box(v - 0.11, v + 0.11, TOP - 0.6, TOP - 0.42, d, d + 0.5, SAND2, g.fine)
    for (let y = 1.7, j = 0; y < TOP - 1.2; y += 0.66, j++) { if (Math.abs(y - 7.9) < 0.3) continue; const cut = d < 0 ? [[s, m - 5.6], [m + 5.6, e]] : [[s, s + 1.6], [e - 1.6, e]]; for (const [u, v] of cut) g.panel(u, v, y, y + 0.03, d + 0.006, '#a98867', L.plain, g.fine) }
  }
  // The portal: two old columns of red marble, a curved cornice, the saint in a niche, a round window
  for (const k of SIDES) {
    const s = m + k * 2.65; g.box(s - 0.5, s + 0.5, 0, 1.35, -B, 0.35, SAND2, g.body, L.stone); g.box(s - 0.55, s + 0.55, 1.35, 1.5, -B, 0.42, SAND); g.box(s - 0.42, s + 0.42, 1.5, 6.4, -B, -0.22, SAND, g.body, L.stone); g.column(s, 0, 1.5, 5.75, 0.29, RED); g.column(s, 0, 5.75, 6.3, 0.27, SAND2, 1.45); g.box(s - 0.5, s + 0.5, 6.3, 7.1, -B, 0.36, SAND, g.body, L.stone); g.box(s - 0.72, s + 0.72, 7.1, 7.4, -B, 0.6, SAND2)
    g.column(m + k * 1.15, -0.1, 8.9, 11.4, 0.16, RED); g.box(m + k * 1.15 - 0.24, m + k * 1.15 + 0.24, 8.3, 8.9, -B, 0.12, SAND2, g.mid); g.box(m + k * 1.15 - 0.26, m + k * 1.15 + 0.26, 11.4, 11.75, -B, 0.16, SAND2, g.mid); g.oval(m + k * 1.7, 9.3, 0.3, 0.8, -B + 0.14, SAND2, g.mid, 10, 0.12); g.oval(m + k * 0.8, 12.45, 0.4, 0.28, -B + 0.3, SAND2, g.mid, 10, 0.1)
  }
  g.box(m - 2.15, m + 2.15, 6.3, 7.1, -B, 0.05, SAND, g.body, L.stone); g.ring(m, 3.7, 7.1, 0.75, 0.28, 0.32, SAND2, 0.75, g.body); g.oval(m, 7.15, 0.6, 0.62, 0.12, SAND2, g.mid, 12, 0.12); g.oval(m, 7.15, 0.34, 0.4, 0.18, SAND, g.mid, 10)
  g.wall(m - 1.45, m + 1.45, 8, 11.75, p, [], -B + 0.1); { const w = 1.05, y = 10.4; g.plate([[m - w / 2, 8.9], [m + w / 2, 8.9], [m + w / 2, y], ...g.bow(m, w, y, 0.52).reverse()] as P2[], -B + 0.11, '#8b7158', g.body); g.ring(m, w, y, 0.52, 0.14, -B + 0.2, SAND2); figure(g, m, 8.95, 1.75, -0.12, '#e6d6bf', 0) }
  g.box(m - 1.6, m + 1.6, 11.75, 12, -B, 0.2, SAND2); g.oval(m, 13.8, 1.12, 1.12, -B + 0.16, SAND2, g.body, 20); g.oval(m, 13.8, 0.75, 0.75, -B + 0.18, '#2c3436', g.body, 16); for (let i = 0; i < 3; i++) { const o = -0.35 + i * 0.35; g.box(m + o - 0.025, m + o + 0.025, 13.15, 14.45, -B + 0.18, -B + 0.2, SAND2, g.fine); g.box(m - 0.65, m + 0.65, 13.8 + o - 0.025, 13.8 + o + 0.025, -B + 0.18, -B + 0.2, SAND2, g.fine) }
  // The gable on top, with its scrolls
  const y = TOP, sw = (k: K): P2[] => Array.from({ length: 9 }, (_, i): P2 => { const u = i / 8; return [m + k * (4.2 - 2.3 * u), y + 0.6 + 2 * u * u] }), right = sw(1), left = sw(-1).reverse()
  g.board([[m - 4.2, y], [m + 4.2, y], ...right, ...left], -0.1, SAND, 0.45, L.stone); g.board([[m - 1.9, y + 2.6], [m + 1.9, y + 2.6], [m + 1.9, y + 4.4], [m - 1.9, y + 4.4]], -0.1, SAND, 0.45, L.stone)
  g.board([[m - 2.2, y + 4.4], [m + 2.2, y + 4.4], [m + 2.2, y + 4.65], [m, y + 5.6], [m - 2.2, y + 4.65]], 0.12, SAND2, 0.85); for (const k of SIDES) { g.box(m + k * 1.45 - 0.22, m + k * 1.45 + 0.22, y + 0.4, y + 4.4, -0.1, 0.02, RED, g.mid); g.vase(m + k * 4.6, y, 0.34, -0.2, SAND2) }
  g.oval(m, y + 2.6, 0.72, 0.92, 0, SAND2, g.mid, 14, 0.1); g.oval(m, y + 2.6, 0.42, 0.56, 0.05, SAND, g.mid, 12); g.box(m - 0.03, m + 0.03, y + 5.5, y + 7, -0.3, -0.24, IRON, g.mid); g.box(m - 0.42, m + 0.42, y + 6.35, y + 6.41, -0.3, -0.24, IRON, g.mid)
  // Two bells hang in an iron frame, beside the front
  const c = 3.9; for (const s of [c - 1.35, c + 1.35]) for (const d of [-3.2, -1.7]) g.box(s - 0.07, s + 0.07, y - 3, d < -3 ? y + 5.2 : y + 2.6, d - 0.07, d + 0.07, IRON); for (const h of [0.7, 2.5]) { for (const d of [-3.2, -1.7]) g.box(c - 1.35, c + 1.35, y + h, y + h + 0.12, d - 0.05, d + 0.05, IRON); for (const s of [c - 1.35, c + 1.35]) g.box(s - 0.05, s + 0.05, y + h, y + h + 0.12, -3.2, -1.7, IRON) } g.column(c, -2.45, y + 1.3, y + 2.3, 0.5, '#4f5a50', 0.5)
}
const wide = 5.6, far = 20.9, NAVE = 38, WALL = 14.9

export const SALZILLO: House[] = [
  { name: 'Museo Salzillo', s: 243, at: [-874, -304], far: 24, h: h => (h > 9 ? BOX : EAVE), side: '#c1d8e9', bare: true, fit: true, near: 0.9,
    fronts: [[[S0, N0], front], [[N0, N1], corner], [[N1, N2], riquelme], [[N2, [-897.79, -315.06]], last]],
    footprint: ring => { // the land registry has one step for the whole portal of the museum, but between the columns you reach the door
      const on = (s: number, d: number) => [S0[0] - 0.19993 * s + 0.97981 * d, S0[1] - 0.97981 * s - 0.19993 * d], i = ring.findIndex((v, k) => k % 2 === 0 && Math.hypot(v + 859.27, ring[k + 1] + 312.6) < 0.1)
      return i < 0 ? ring : [...ring.slice(0, i + 2), ...on(25.9, 0.72), ...on(25.9, 0.22), ...on(28.6, 0.22), ...on(28.6, 0.7), ...ring.slice(i + 2)]
    },
    loose: f => {
      room(f([[-861.92, -308.85], [-864.13, -319.5]], BOX + 2))
      for (const [p, q] of [[[-867.98, -307.64], [-861.92, -308.85]], [[-864.13, -319.5], [-870.6, -317.98]]] as [P2, P2][]) { const g = f([p, q], BOX), E = g.long; g.wall(0, E, EAVE, BOX, plain(GREY)); if (p[1] < -315) { g.oval(E * 0.72, 10.6, 0.62, 0.62, 0.02, '#2f4a4c', g.mid, 18); g.oval(E * 0.72, 10.6, 0.5, 0.5, 0.03, '#46686a', g.mid, 18) } }
      // The tall wing behind its stone front, above the room on the roof
      for (const [p, q] of [[N2, [-889.6, -311.7]], [[-889.6, -311.7], [-870.3, -316.4]], [[-870.3, -316.4], N1]] as [P2, P2][]) { const g = f([p, q], TALL); g.wall(0, g.long, EAVE, TALL, SKY); g.box(0, g.long, TALL - 0.1, TALL + 0.1, -0.05, 0.35, TILE) }
      // Two rings of walls below the dome
      const n = 18
      for (let i = 0; i < n; i++) { const g = f([around(DOME, i + 1, n, 8.3), around(DOME, i, n, 8.3)], 11.5), E = g.long; g.wall(0, E, EAVE, 11.5, SKY); g.box(0, E, 11.2, 11.5, -0.05, 0.22, PEACH) }
      for (let i = 0; i < n; i++) {
        const g = f([around(DOME, i + 1, n, 6.95), around(DOME, i, n, 6.95)], 15.6), E = g.long
        g.storey(0, E, 11.4, 15.6, SKY, i % 2 === 0 && i % 6 !== 4 ? [{ m: E / 2, w: 1.15, y: 13, h: 1.75, arch: 0.3, set: 0.3, door: '#4d6a55', trim: PEACH, wide: 0.24 }] : []); g.box(0, E, 12.5, 12.78, 0, 0.08, PEACH, g.mid); g.box(0, E, 15.4, 15.6, -0.05, 0.3, PEACH)
      }
    },
    roof: (t: Batch) => {
      const ridge = (a: P2, b: P2, c: P2, d: P2, y: number, z: number, k = TILE) => tiled(t, up(a, y), up(b, y), up(c, z), up(d, z), k)
      // Clay tiles along the two streets, over the tall wing and around the dome
      ridge([S0[0] + 0.75, S0[1] - 0.1], [N0[0] + 0.55, N0[1] - 0.8], [-864.4, -320.6], [-857.6, -287.3], EAVE + 0.1, EAVE + 0.95); ridge([N0[0] + 0.55, N0[1] - 0.8], [N1[0] - 0.2, N1[1] - 0.76], [-870.9, -319.1], [-864.4, -320.6], EAVE + 0.1, EAVE + 0.95)
      gable(t, [[-871.45, -323.05], [-891.05, -317.75], [-889.4, -311.2], [-870, -315.9]], TALL + 0.1, 1.5, TILE, 0, SKY.c)
      cone(t, DOME, 24, 9.9, EAVE + 0.05, 8.3, EAVE + 1.5, '#b98a68'); cone(t, DOME, 24, 8.6, 11.5, 6.95, 12.2, TILE)
      // The dome: blue and white glazed tiles in slanted rows
      const n = 36, line = bowl(7.45, 3.75, 15.62, 9, 0.93); for (let i = 0; i < n; i++) for (let j = 0; j + 1 < line.length; j++) { const p = (r: number, y: number, k: number) => up(around(DOME, k, n, r), y); tiled(t, p(...line[j], i + 1), p(...line[j], i), p(...line[j + 1], i), p(...line[j + 1], i + 1), (i + j) % 2 ? '#e4e9ef' : '#50659c') }
      turned(t, DOME[0], DOME[1], [[7.2, 15.5], [7.5, 15.64]], '#a8745a', 24); turned(t, DOME[0], DOME[1], [[0.95, 19.2], [0.62, 19.45], [0.55, 20.35], [0.75, 20.45], [0.5, 20.65], [0.02, 20.75]], '#a59a86', 8)
    } },
  { name: 'San Andrés', s: -1, at: [-876, -276], far: 14, h: () => 11, side: brick('#a9714f').c, bare: true, near: 0.9,
    fronts: [[[A0, A1], andres]],
    loose: f => {
      // The nave stands higher than the chapels beside it
      for (const [p, q] of [[Q(far, 0.6), Q(far, NAVE)], [Q(wide, NAVE), Q(wide, 0.6)], [Q(far, NAVE), Q(wide, NAVE)]] as [P2, P2][]) { const g = f([p, q], WALL), E = g.long; g.storey(0, E, 10.8, WALL, OLDBRICK, E > 20 ? [6, 13, 20, 27].map((m): Win => ({ m, w: 1.3, y: 12, h: 1.5, arch: 0.3, set: 0.3, frame: '#3a2c28', clear: true, trim: SAND2 })) : []); g.box(0, E, WALL - 0.3, WALL, -0.05, 0.28, SAND2) }
      for (const [s, d] of [[0, 1], [26.4, -1]] as const) { const p = Q(s, 0.02), q = Q(s, 1.1), g = f(d > 0 ? [q, p] : [p, q], TOP); g.wall(0, g.long, 0, TOP, stone(SAND)) }
      for (const [c, r, y] of [[[-895.2, -264.6], 7, 14.2], [[-890.9, -295.2], 7.1, 13.4]] as [P2, number, number][]) for (let i = 0; i < 8; i++) { const g = f([around(c, i + 1, 8, r), around(c, i, 8, r)], y), E = g.long; g.storey(0, E, 10.8, y, OLDBRICK, [{ m: E / 2, w: 1.1, y: 11.6, h: 1.1, set: 0.25, frame: '#3a2c28', clear: true, trim: SAND2 }]); g.box(0, E, y - 0.25, y, -0.05, 0.3, SAND2) }
    },
    roof: (t: Batch) => {
      gable(t, [Q(far + 0.5, 0.6), Q(far + 0.5, NAVE + 0.3), Q(wide - 0.5, NAVE + 0.3), Q(wide - 0.5, 0.6)], WALL, 2.1, TILE, 0, '#b0714f')
      for (const [c, r, y, h] of [[[-895.2, -264.6], 7.4, 14.2, 2.8], [[-890.9, -295.2], 7.5, 13.4, 2.9]] as [P2, number, number, number][]) { cone(t, c, 8, r, y, 0.35, y + h, i => (i % 2 ? TILE : '#b0855f')); turned(t, c[0], c[1], [[0.4, y + h - 0.15], [0.3, y + h + 0.4], [0.05, y + h + 0.6], [0.035, y + h + 1.7]], '#8d8373', 8); cross(t, c, y + h + 1.35, 0.3) }
    } },
]
