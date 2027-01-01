import { brick, plain, type Front, type Win } from './fronts'
import type { P2 } from './granvia'
import { figure, gable, pyramid, tiled, type House } from './parts'

/**
 * The church of La Merced, begun in 1705. Its carved front was made from 1711 to 1713. The outline comes from the land registry, the two slopes of its roof
 * and the piers on both sides from the official aerial photograph, the front from photographs. Heights were estimated on photographs. See FACTS.md.
 */
/** Metres along the front from its left end, and metres behind it. The front is not square to the church. */
const at = (s: number, t: number): P2 => [111.97 + 0.1445 * s + 0.943 * t, -416.25 + 0.9895 * s - 0.333 * t]
const LOW = 8.6, NAVE = 13.4, RIDGE = 16.6, S0 = 4.5, S1 = 16.4, BACK = 37.5, MID = 10.45, TOWER = 20.4
const BRICK = brick('#b9805f'), PLASTER = plain('#ecd6ba'), PINK = plain('#e6bda4'), STONE = '#d3bf9b', OLD = '#b8a17b', DARK = '#3a2c22', GREY = '#aaa59c', TILE = '#c69768', WOOD = '#4c3423', PALE = '#e3d6bd'
const SIDES = [-1, 1] as const

function front(g: Front) {
  const E = g.long, m = MID
  g.storey(0, E, 0, LOW, PLASTER, [{ m, w: 2.5, y: 0.02, h: 4.5, arch: 1.25, door: WOOD, set: 0.42, trim: STONE, wide: 0.42, deep: 0.2 }, ...SIDES.map((k): Win => ({ m: m + k * 5, w: 1.15, y: 6, h: 1.9, frame: DARK, grille: true, trim: STONE, wide: 0.3, deep: 0.16, hood: 'gable' }))])
  for (let y = 0.5; y < 3; y += 0.46) for (let i = 0; i < 6; i++) g.box(m - 1.02 + i * 0.41 - 0.035, m - 1.02 + i * 0.41 + 0.035, y, y + 0.07, -0.42, -0.37, '#9a8455', g.fine) // studs on the door
  g.storey(0, S1 + 0.6, LOW, NAVE, PLASTER, [{ m, w: 1.5, y: 11.1, h: 1.7, arch: 0.75, frame: DARK, clear: true, trim: STONE, wide: 0.24, deep: 0.1 }])
  for (const [a, b] of [[0, m - 3.9], [m + 3.9, E]]) g.box(a, b, 0, 1.25, 0, 0.09, GREY)
  // Edges and bands of brick around the plaster
  for (const s of [0.45, 4.15, 16.65]) g.box(s - 0.45, s + 0.45, 1.25, NAVE, 0, 0.1, BRICK.c, g.body, 20)
  g.box(E - 0.9, E, 1.25, LOW, 0, 0.1, BRICK.c, g.body, 20); for (const y of [4.9, LOW - 0.25]) { g.box(0.9, m - 3.9, y, y + 0.34, 0, 0.07, BRICK.c, g.body, 20); g.box(m + 3.9, E - 0.9, y, y + 0.34, 0, 0.07, BRICK.c, g.body, 20) }
  g.cornice(S0 - 0.6, S1 + 0.9, NAVE, 0.55, STONE, 0.7); g.cornice(S1 + 0.6, E, LOW + 0.1, 0.35, STONE)
  // The wide gable, and the shoulder that hides the roof of the chapels
  const c = (S0 + S1) / 2, w = (S1 - S0) / 2 + 0.55; g.board([[c - w, NAVE + 0.22], [c + w, NAVE + 0.22], [c, RIDGE + 0.75]], 0, PLASTER.c, 0.4); for (const k of SIDES) g.board([[c + k * (w + 0.25), NAVE + 0.22], [c + k * (w + 0.25), NAVE + 0.5], [c, RIDGE + 1.15], [c, RIDGE + 0.75]], 0.22, STONE, 0.7)
  g.oval(c, NAVE + 1.5, 0.5, 0.5, 0.04, DARK); g.ring(c, 1, NAVE + 1.5, 0.5, 0.16, 0.08, STONE, 0.08); g.box(c - 0.06, c + 0.06, RIDGE + 1.1, RIDGE + 2.5, -0.2, -0.08, '#2c2c2d'); g.box(c - 0.4, c + 0.4, RIDGE + 1.9, RIDGE + 2.02, -0.2, -0.08, '#2c2c2d')
  g.board([[S1 + 0.6, LOW + 0.3], [E, LOW + 0.3], [E - 0.4, LOW + 1], [E - 1.5, LOW + 1.5], [S1 + 1.5, LOW + 2.6], [S1 + 0.6, LOW + 3.4]], 0, PLASTER.c, 0.35)
  // The stone front of the door, two storeys with saints between its columns
  g.box(m - 3.7, m - 1.7, 0, 1.15, 0, 0.9, STONE); g.box(m + 1.7, m + 3.7, 0, 1.15, 0, 0.9, STONE); g.wall(m - 3.5, m - 1.7, 1.15, 5, { c: STONE, m: 'stone' }, [], 0.2); g.wall(m + 1.7, m + 3.5, 1.15, 5, { c: STONE, m: 'stone' }, [], 0.2); for (const s of [m - 3.5, m + 3.5]) g.end(s, 1.15, 5, 0, 0.2, STONE, s < m ? -1 : 1, g.body)
  for (const k of SIDES) {
    for (const o of [1.98, 3.4]) { const s = m + k * o; g.box(s - 0.27, s + 0.27, 1.15, 1.4, 0.25, 0.85, PALE); g.column(s, 0.54, 1.4, 2.5, 0.21, OLD, 1); g.column(s, 0.54, 2.5, 4.5, 0.21, STONE, 0.86); g.column(s, 0.54, 4.5, 4.78, 0.19, PALE, 1.4); g.box(s - 0.28, s + 0.28, 4.78, 4.96, 0.2, 0.84, PALE) }
    const n = m + k * 2.69; g.plate([[n - 0.36, 1.9], [n + 0.36, 1.9], ...g.bow(n, 0.72, 3.9, 0.36, 8).reverse()], 0.215, OLD, g.mid); g.box(n - 0.34, n + 0.34, 1.7, 1.9, 0.2, 0.62, PALE, g.mid); figure(g, n, 1.9, 1.75, 0.42, PALE, k); g.box(n - 0.4, n + 0.4, 4.35, 4.5, 0.2, 0.45, PALE, g.mid)
  }
  g.box(m - 3.75, m + 3.75, 4.96, 5.2, 0, 0.92, STONE); g.box(m - 3.65, m + 3.65, 5.2, 5.6, 0, 0.72, OLD); for (let i = 0; i < 9; i++) g.oval(m - 3 + i * 0.75, 5.4, 0.2, 0.1, 0.73, STONE, g.fine, 8); g.box(m - 3.95, m + 3.95, 5.6, 5.86, 0, 1.05, STONE)
  g.plate([[m - 0.45, 5.55], [m + 0.45, 5.55], [m + 0.45, 4.95], [m, 4.55], [m - 0.45, 4.95]], 0.98, PALE, g.body, 0.3) // the shield of the order over the door
  g.box(m - 1.95, m + 1.95, 5.86, 6.2, 0, 0.7, STONE); g.wall(m - 1.9, m + 1.9, 6.2, 8.9, { c: STONE, m: 'stone' }, [], 0.18); for (const s of [m - 1.9, m + 1.9]) g.end(s, 6.2, 8.9, 0, 0.18, STONE, s < m ? -1 : 1, g.body)
  g.plate([[m - 0.58, 6.35], [m + 0.58, 6.35], ...g.bow(m, 1.16, 7.95, 0.58, 10).reverse()], 0.2, '#8f7a58', g.mid); g.ring(m, 1.16, 7.95, 0.58, 0.14, 0.3, PALE, 0.1); figure(g, m, 6.35, 1.75, 0.42, PALE); g.box(m + 0.1, m + 0.34, 7.3, 7.75, 0.42, 0.62, PALE, g.mid)
  for (const k of SIDES) { for (const o of [0.98, 1.62]) { const s = m + k * o; g.box(s - 0.2, s + 0.2, 6.2, 6.4, 0.2, 0.62, PALE); g.column(s, 0.42, 6.4, 8.4, 0.15, STONE, 0.86); g.box(s - 0.21, s + 0.21, 8.4, 8.62, 0.18, 0.64, PALE) }
    figure(g, m + k * 2.75, 6.02, 1.45, 0.5, PALE); g.box(m + k * 2.75 - 0.3, m + k * 2.75 + 0.3, 5.86, 6.02, 0.1, 0.85, STONE); g.plate([[m + k * 1.95, 6.2], [m + k * 2.5, 6.2], [m + k * 2.25, 6.9], [m + k * 2.3, 7.5], [m + k * 1.95, 8]], 0.16, STONE, g.body, 0.16) }
  g.box(m - 2.05, m + 2.05, 8.62, 9.05, 0, 0.72, STONE); g.plate([[m - 2.1, 9.05], [m + 2.1, 9.05], [m, 10.15]], 0.66, STONE, g.body, 0.66); g.oval(m, 9.45, 0.34, 0.26, 0.68, PALE, g.mid); for (const k of SIDES) g.vase(m + k * 1.85, 9.05, 0.2, 0.35, PALE)
}
/** The side towards the lane: pink plaster with grooves between piers of brick. */
function side(g: Front) {
  const E = g.long, n = 4, p = (E - 1) / n
  g.storey(0, E, 0, LOW, PINK, Array.from({ length: n }, (_, i): Win => ({ m: 0.5 + (i + 0.5) * p, w: 0.9, y: 5.4, h: 1.3, frame: DARK, grille: true, trim: PLASTER.c, wide: 0.12, deep: 0.05 })))
  for (let y = 1.5; y < LOW - 0.4; y += 0.55) g.box(0, E, y, y + 0.035, 0, 0.012, '#c79a82', g.fine)
  g.box(0, E, 0, 1.1, 0, 0.09, GREY)
  for (let i = 0; i <= n; i++) { const s = 0.5 + i * p; g.box(s - 0.48, s + 0.48, 0, 4.6, 0, 0.34, BRICK.c, g.body, 20); g.box(s - 0.48, s + 0.48, 4.6, LOW, 0, 0.2, BRICK.c, g.body, 20); g.drape(s - 0.52, s + 0.52, 4.85, 4.6, 0.18, 0.42, TILE) }
  g.cornice(0, E, LOW - 0.1, 0.3, STONE)
}
/** One side of the bell tower. */
function bells(g: Front) {
  const E = g.long, m = E / 2; g.storey(0, E, NAVE - 5, 15, BRICK, []); g.storey(0, E, 15, TOWER, BRICK, [{ m, w: 1.5, y: 15.6, h: 3.3, arch: 0.75, dark: true, trim: STONE, wide: 0.16 }])
  g.box(0, E, 14.8, 15.05, 0, 0.22, STONE); g.column(m, -0.55, 17.2, 17.9, 0.42, '#5d5344', 0.55); g.box(m - 0.75, m + 0.75, 17.95, 18.08, -0.6, -0.5, WOOD, g.mid); g.box(m - 0.7, m + 0.7, 15.6, 16.35, -0.1, -0.06, '#2c2c2d', g.fine); g.cornice(0, E, TOWER - 0.1, 0.4, STONE, 0.6)
}

export const MERCED_CHURCH: House[] = [
  { name: 'Iglesia de la Merced', s: -1, at: [142, -414], far: 17, h: (h, x) => (x < 139.9 && h > 12.5 ? LOW : x > 149 && x < 160 ? 9.6 : 9.8), side: '#e2c3a8', bare: true, fit: true,
    fronts: [[[[111.97, -416.25], [114.96, -395.78]], front], [[[114.96, -395.78], [128.46, -401.17], [132.96, -402.76]], side]],
    loose: f => {
      // The nave above the chapels, with the piers that lean against it
      for (const k of SIDES) {
        const s = k < 0 ? S0 : S1, g = f(k < 0 ? [at(s, BACK), at(s, 0.3)] : [at(s, 0.3), at(s, BACK)], NAVE), E = g.long, n = 6, p = E / n
        g.storey(0, E, LOW, NAVE, PINK, Array.from({ length: n }, (_, i): Win => ({ m: (i + 0.5) * p, w: 1.1, y: 11, h: 1.5, arch: 0.3, frame: DARK, clear: true }))); g.cornice(0, E, NAVE, 0.35, STONE)
        for (let i = 1; i < n; i++) { const o = i * p, out = k < 0 ? 3.9 : 3.5; for (const e of SIDES) g.end(o + e * 0.4, LOW, 9.9, 0, out, BRICK.c, e, g.body, 20); g.panel(o - 0.4, o + 0.4, LOW, 9.9, out, BRICK.c, 20); g.box(o - 0.4, o + 0.4, 9.9, 11.3, 0, out * 0.55, BRICK.c, g.body, 20); g.drape(o - 0.48, o + 0.48, 10.3, 9.9, out * 0.55, out + 0.08, TILE); g.drape(o - 0.48, o + 0.48, 12, 11.3, 0, out * 0.55 + 0.06, TILE) }
      }
      const w = 4.55, c: P2[] = [at(0.05, 0.06), at(w, 0.06), at(w, w), at(0.05, w)]; for (let i = 0; i < 4; i++) bells(f([c[i], c[(i + 1) % 4]], TOWER))
    },
    roof: t => {
      gable(t, [at(S1 + 0.4, 0.2), at(S1 + 0.4, BACK), at(S0 - 0.4, BACK), at(S0 - 0.4, 0.2)], NAVE + 0.2, RIDGE - NAVE, TILE, 0, PLASTER.c); const w = 4.55; pyramid(t, [at(0, 0), at(w, 0), at(w, w), at(0, w)], TOWER + 0.1, 0.45, 2, TILE)
      const low = (s: number, v: number, y: number) => { const [x, z] = at(s, v); return [x, y, z] }; tiled(t, low(20.3, 0.5, LOW + 0.05), low(20.3, BACK, LOW + 0.05), low(S1, BACK, LOW + 1.15), low(S1, 0.5, LOW + 1.15), TILE); tiled(t, low(0.3, BACK, LOW + 0.05), low(0.3, 4.6, LOW + 0.05), low(S0, 4.6, LOW + 1.15), low(S0, BACK, LOW + 1.15), TILE)
    } },
]
