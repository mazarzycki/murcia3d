import * as THREE from 'three'
import type { City } from './city'
import type { Collision } from './collision'
import { plain, type Front, type Hole, type Win } from './fronts'
import { cyl } from './gardens'
import type { P2 } from './granvia'
import { belly, letters, type House } from './parts'
import { box, join, tinted } from './shapes'
import { L } from './textures'

/**
 * The old convent of La Merced, today the Faculty of Law: the front of 1927 on Calle Santo Cristo, and the cloister of the 17th century behind it, which you
 * can walk into. Outlines come from the land registry, the fronts from photographs. Heights, the seven arches on each side and the way from the door to the
 * cloister are deduced or guessed, see FACTS.md.
 */
/** Metres east of the main door, and metres north of it. */
export const merced = (e: number, n: number): P2 => [109.91 + 0.9892 * e - 0.1466 * n, -430.17 - 0.1466 * e - 0.9892 * n]
/** The courtyard, and the walls of the galleries around it. */
const Y = { w: 10.5, e: 33.98, s: -1.15, n: 22.72 }, G = { w: 6.1, e: 38.42, s: -6.62, n: 27.07 }, MID: P2 = [(Y.w + Y.e) / 2, (Y.s + Y.n) / 2]
const WAY = 1.35, LOW = 4.2, ARCHES = 7, THICK = 0.45, WALL = 0.85
const ONE = 4.95, TWO = 9.9, THREE_UP = 14.2, TOWER = 18.8
const PINK = plain('#e9b19d'), WHITE = '#f0eadf', MARBLE = '#a8a6a2', DOOR = '#6a4128', BROWN = '#5b4334', IRON = '#292a2c', BEIGE = plain('#e6d3b0'), CREAM = plain('#eadcc0'), COLUMN = '#e3ded2', EDGE = '#d9c8a6', CEIL = '#e9dfcb'
const SIDES = [-1, 1] as const

// ---------------------------------------------------------------- the street

/** A curl of plaster above a window. */
const crest = (g: Front, m: number, y: number, w: number, d = 0.1) => { g.plate([[m - w, y], [m + w, y], [m + w * 0.9, y + 0.16], [m + w * 0.45, y + 0.2], [m + w * 0.24, y + 0.46], [m, y + 0.56], [m - w * 0.24, y + 0.46], [m - w * 0.45, y + 0.2], [m - w * 0.9, y + 0.16]], d, WHITE, g.body, d); g.oval(m, y + 0.26, 0.13, 0.16, d + 0.02, '#d9cfbf', g.fine, 10) }
/** Flat frames around arched windows: thick ones would cost far too many triangles here. */
const rims = (g: Front, list: Win[], c = WHITE, wide = 0.12): Win[] => { for (const { m, w, y, h, arch = 0 } of list) { const s = y + h - arch; for (const k of SIDES) g.panel(Math.min(m + k * w / 2, m + k * (w / 2 + wide)), Math.max(m + k * w / 2, m + k * (w / 2 + wide)), y, s, 0.03, c, L.plain, g.mid); g.ring(m, w, s, arch, wide, 0.03, c, 0); g.box(m - w / 2 - wide, m + w / 2 + wide, y - 0.12, y, 0, 0.1, c, g.mid) } return list }
/** The three floors between two points, a group of windows at each of ms. */
function floors(g: Front, a: number, b: number, ms: number[], holes: Hole[] = [], grand = true) {
  const top = (m: number): Win[] => (grand ? [-0.78, 0, 0.78] : [-0.42, 0.42]).map(o => ({ m: m + o, w: 0.56, y: 10.95, h: 1.75, arch: 0.28, frame: BROWN }))
  g.storey(a, b, 0, ONE, PINK, ms.map(m => ({ m, w: 1.45, y: 1.55, h: 2.55, frame: BROWN, grille: true, bars: IRON, trim: WHITE, wide: 0.2, deep: 0.08, many: 2 })), 0, holes)
  g.storey(a, b, ONE, TWO, PINK, ms.map(m => ({ m, w: 1.4, y: 6, h: 2.5, frame: BROWN, trim: WHITE, wide: 0.24, deep: 0.1, many: 2, sill: true })))
  g.storey(a, b, TWO, THREE_UP, PINK, rims(g, ms.flatMap(top), WHITE, 0.1))
  for (const m of ms) { crest(g, m, 4.3, 0.95); crest(g, m, 8.74, 0.98, 0.14); const w = grand ? 1.3 : 0.95; g.box(m - w, m + w, 10.66, 10.8, 0, 0.16, WHITE, g.mid); g.ring(m, w * 1.7, 12.72, 0.42, 0.12, 0.05, WHITE, 0); for (const s of SIDES) g.box(m + s * 0.98 - 0.1, m + s * 0.98 + 0.1, 5.35, 5.78, 0, 0.14, WHITE, g.mid) }
  g.box(a, b, ONE - 0.12, ONE + 0.16, 0, 0.13, WHITE); g.box(a, b, TWO + 0.02, TWO + 0.2, 0, 0.11, WHITE)
}
function street(g: Front) {
  const E = g.long, c0 = 24.6, c1 = 29.6, m = 27.13, at = (n: number, a: number, b: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n)
  floors(g, 0, c0, at(7, 0.3, c0 - 0.1)); floors(g, c1, E, at(3, c1 + 0.2, E - 0.5))
  for (const [a, b] of [[0, m - 2.1], [m + 2.1, E]]) for (const [y0, y1, d] of [[0, 0.3, 0.16], [0.3, 1.2, 0.1], [1.2, 1.34, 0.15]]) g.box(a, b, y0, y1, 0, d, MARBLE)
  // The middle: open door in a frame of grey marble, a bowed balcony, and the arms in a big curved gable
  g.wall(c0, c1, 0, ONE, PINK, [{ a: m - WAY, b: m + WAY, y0: 0, y1: LOW }])
  for (const s of SIDES) { g.box(m + s * 1.72 - 0.37, m + s * 1.72 + 0.37, 0, 0.9, 0, 0.42, MARBLE); g.box(m + s * 1.72 - 0.31, m + s * 1.72 + 0.31, 0.9, 3.96, 0, 0.32, '#b4b2ad'); g.box(m + s * 1.72 - 0.38, m + s * 1.72 + 0.38, 3.96, LOW, 0, 0.42, MARBLE); g.box(m + s * 1.72 - 0.16, m + s * 1.72 + 0.16, 1.2, 3.7, 0.32, 0.37, '#9c9a96', g.mid) }
  g.box(m - 2.1, m + 2.1, LOW, 4.86, 0, 0.36, '#b4b2ad'); g.box(m - 2.24, m + 2.24, 4.86, 5.06, 0, 0.5, MARBLE); letters(g, 'UNIVERSIDAD', m - 1.47, 4.38, 0.042, 0.372, '#3d3a36', true)
  g.storey(c0, c1, ONE, TWO, PINK, [{ m, w: 1.5, y: 5.34, h: 3.2, arch: 0.3, frame: BROWN, clear: true, many: 2, trim: WHITE, wide: 0.34, deep: 0.16 }])
  belly(g, m, 3.7, 5.34, 1.15, { c: '#c9c3b8', bars: IRON, deep: 0.42 }); crest(g, m, 8.92, 1.35, 0.2); for (const s of SIDES) { g.column(m + s * 1.34, 0.22, 5.34, 8.6, 0.13, WHITE, 0.9); g.box(m + s * 1.34 - 0.2, m + s * 1.34 + 0.2, 8.6, 8.86, 0, 0.4, WHITE) }
  g.storey(c0, c1, TWO, THREE_UP, PINK, [{ m, w: 1.15, y: 10.9, h: 2, arch: 0.57, frame: BROWN, trim: WHITE, wide: 0.24, deep: 0.1, sill: true }]); for (const s of SIDES) g.oval(m + s * 1.55, 11.9, 0.3, 0.5, 0.05, WHITE)
  for (const s of [c0 + 0.1, c1 - 0.1]) { g.box(s - 0.3, s + 0.3, 1.34, THREE_UP, 0, 0.14, WHITE); g.box(s - 0.4, s + 0.4, 13.3, 13.65, 0, 0.26, WHITE) }
  g.cornice(0, E, 13.95, 0.55, WHITE, 0.9)
  for (const [a, b] of [[0, m - 4.3], [m + 4.3, E]]) g.parapet(a, b, THREE_UP, 1, WHITE, 'columns', 3.5)
  const half: P2[] = [[4.3, THREE_UP], [4.3, 15.1], [3.7, 15.25], [3.2, 15.7], [3, 16.5], [2.6, 17.1], [1.9, 17.4], [1.5, 17.9], [0.8, 18.5]], line = (k: number, o: number): P2[] => half.map(([x, y]) => [m + k * (x + (y > 15 ? o : 0)), y + (y > 15 ? o : 0)])
  g.board([...line(1, 0), [m, 18.65], ...line(-1, 0).reverse()], 0, PINK.c, 0.5)
  for (const k of SIDES) { const p = line(k, 0.02), q = line(k, 0.34); p.push([m, 18.67]); q.push([m, 19.03]); for (let i = 1; i + 1 < p.length; i++) g.board([p[i], p[i + 1], q[i + 1], q[i]], 0.16, WHITE, 0.78); g.vase(m + k * 4.9, 15.2, 0.36, -0.1, WHITE) }
  g.board([[m - 0.3, 18.9], [m + 0.3, 18.9], [m + 0.12, 19.9], [m - 0.12, 19.9]], 0.05, WHITE, 0.3)
  // The arms: a shield between curls, with a crown
  g.plate([[m - 0.85, 16.9], [m + 0.85, 16.9], [m + 0.85, 15.6], [m + 0.5, 14.95], [m, 14.7], [m - 0.5, 14.95], [m - 0.85, 15.6]], 0.24, WHITE, g.body, 0.24); g.box(m - 0.03, m + 0.03, 14.9, 16.8, 0.24, 0.28, '#cfc5b4', g.fine); g.box(m - 0.76, m + 0.76, 15.95, 16.01, 0.24, 0.28, '#cfc5b4', g.fine)
  for (const s of SIDES) { g.oval(m + s * 1.2, 16.45, 0.42, 0.36, 0.14, WHITE); g.oval(m + s * 1.16, 15.4, 0.34, 0.5, 0.12, WHITE); g.oval(m + s * 0.45, 15.5, 0.2, 0.26, 0.27, '#d8cebd', g.fine) }
  g.box(m - 0.7, m + 0.7, 16.9, 17.06, 0, 0.3, WHITE); for (let i = -2; i < 3; i++) g.plate([[m + i * 0.3 - 0.13, 17.06], [m + i * 0.3 + 0.13, 17.06], [m + i * 0.3, 17.5 - Math.abs(i) * 0.06]], 0.26, WHITE, g.body, 0.16)
}
const obelisk = (g: Front, s: number, y: number, d: number) => { g.box(s - 0.3, s + 0.3, y, y + 0.55, d - 0.3, d + 0.3, WHITE); g.back(s - 0.3, s + 0.3, y, y + 0.55, d - 0.3, WHITE); g.column(s, d, y + 0.55, y + 2.1, 0.24, WHITE, 0.14) }
/** One side of the tower at the corner. */
const tower = (cols: number) => (g: Front) => {
  const E = g.long, ms = Array.from({ length: cols }, (_, i) => (E * (i + 0.5)) / cols)
  floors(g, 0, E, ms, [], false)
  g.storey(0, E, THREE_UP, TOWER, PINK, rims(g, ms.flatMap(m => [-0.55, 0.55].map((o): Win => ({ m: m + o, w: 0.75, y: 15.4, h: 2, arch: 0.37, frame: BROWN })))))
  g.box(0, E, THREE_UP - 0.1, THREE_UP + 0.2, 0, 0.22, WHITE); for (const m of ms) { g.box(m - 1.2, m + 1.2, 15.08, 15.24, 0, 0.16, WHITE, g.mid); g.oval(m, 17.9, 0.34, 0.24, 0.05, BROWN) }
  for (const [y0, y1, d] of [[0, 0.3, 0.16], [0.3, 1.2, 0.1], [1.2, 1.34, 0.15]]) g.box(0, E, y0, y1, 0, d, MARBLE)
  g.quoins(0, 1.34, TOWER - 0.3, 1, WHITE); g.quoins(E, 1.34, TOWER - 0.3, -1, WHITE); g.cornice(0, E, TOWER - 0.25, 0.75, WHITE, 0.8); for (const s of [0.1, E - 0.1]) obelisk(g, s, TOWER, 0)
  for (let i = 1; i < cols; i++) obelisk(g, (E * i) / cols, TOWER, -0.1)
}
/** The long side towards the north is plain, with narrow windows at the stairs. */
function north(g: Front) {
  const E = g.long, n = 11, p = E / n, stair = [3, 8], ms = Array.from({ length: n }, (_, i) => i), wide = ms.filter(i => !stair.includes(i)).map(i => (i + 0.5) * p), slim = stair.flatMap(i => [-0.7, 0, 0.7].map(o => (i + 0.5) * p + o))
  const row = (y: number, h: number, grille = false): Win[] => wide.map(m => ({ m, w: 1.25, y, h, grille, bars: IRON, frame: BROWN, trim: WHITE, wide: 0.15, deep: 0.06 }))
  g.storey(0, E, 0, ONE, PINK, row(1.6, 2.1, true)); g.storey(0, E, ONE, 13, PINK, [...row(6.1, 2.2), ...rims(g, wide.map((m): Win => ({ m, w: 1.25, y: 10.7, h: 1.7, arch: 0.62, frame: BROWN }))), ...slim.map((m): Win => ({ m, w: 0.34, y: 6, h: 5.8, arch: 0.17, frame: BROWN, clear: true }))]); g.wall(0, E, 13, THREE_UP, PINK)
  g.box(0, E, 0, 1.1, 0, 0.1, MARBLE); g.box(0, E, ONE - 0.1, ONE + 0.12, 0, 0.1, WHITE); g.cornice(0, E, 13.95, 0.45, WHITE, 1.1); g.parapet(0, E, THREE_UP, 0.9, PINK.c, 'wall', 7, 0, WHITE)
}

/** The wings towards the campus, without a photograph: the same pink with plain windows and a door. */
function campus(g: Front) {
  const E = g.long, n = Math.max(1, Math.round(E / 3.4)), p = E / n, door = n > 6 ? Math.floor(n / 2) : -1, top = g.H, row = (y: number, h: number, skip = -1): Win[] => Array.from({ length: n }, (_, i) => i).filter(i => i !== skip).map(i => ({ m: (i + 0.5) * p, w: 1.25, y, h, grille: y < 3, bars: IRON, frame: BROWN, trim: WHITE, wide: 0.13, deep: 0.05 }))
  g.storey(0, E, 0, 4.4, PINK, [...row(1.5, 2, door), ...(door < 0 ? [] : [{ m: (door + 0.5) * p, w: 1.9, y: 0.02, h: 3, door: DOOR, set: 0.3, trim: WHITE, wide: 0.24, deep: 0.12 }])])
  const k = Math.round((top - 4.4) / 3.3), h = (top - 4.4) / k; for (let f = 0; f < k; f++) g.storey(0, E, 4.4 + f * h, 4.4 + (f + 1) * h, PINK, row(5.4 + f * h, h - 1.5))
  g.box(0, E, 0, 0.9, 0, 0.08, MARBLE); g.box(0, E, 4.3, 4.5, 0, 0.1, WHITE); g.cornice(0, E, top - 0.25, 0.4, WHITE)
}

// ---------------------------------------------------------------- the cloister

/** One side of the courtyard: seven arches on marble columns, twice, and a balustrade. */
function arcade(g: Front) {
  const E = g.long, p = E / ARCHES, a = p / 2 - 0.24, N = 5
  const arches = (y0: number, y1: number, spring: number) => {
    const bow = (j: number, k: 1 | -1): P2[] => Array.from({ length: N + 1 }, (_, i) => { const t = (i / N) * 1.5708; return [j * p + k * (p / 2 - Math.cos(t) * a), spring + Math.sin(t) * a] })
    for (let j = 0; j <= ARCHES; j++) {
      const l: P2[] = j ? bow(j, -1).reverse() : [[-THICK, spring]], r: P2[] = j < ARCHES ? bow(j, 1) : [[E + THICK, spring]]
      g.board([...l, ...r, [r[r.length - 1][0], y1], [l[0][0], y1]], 0, CREAM.c, THICK)
      const shift = j ? (j < ARCHES ? [0] : [0, -0.5]) : [0, 0.5] // more columns at the corners
      for (const o of shift) { const s = j * p + o; g.box(s - 0.25, s + 0.25, spring - 0.24, spring, -THICK - 0.03, 0.05, COLUMN, g.mid); g.back(s - 0.25, s + 0.25, spring - 0.24, spring, -THICK - 0.03, COLUMN, g.mid); g.column(s, -THICK / 2, y0, spring - 0.24, 0.165, COLUMN, 0.86); g.box(s - 0.22, s + 0.22, y0, y0 + 0.2, -THICK / 2 - 0.22, -THICK / 2 + 0.22, COLUMN, g.mid) }
      if (j && j < ARCHES) g.plate([[j * p - 0.24, spring + 1.3], [j * p + 0.24, spring + 1.3], [j * p + 0.24, spring + 0.95], [j * p, spring + 0.66], [j * p - 0.24, spring + 0.95]], 0.06, '#d3c4a4', g.mid, 0.06)
    }
    for (let j = 0; j < ARCHES; j++) { const u = g.bow((j + 0.5) * p, a * 2, spring, a, N * 2), v = g.bow((j + 0.5) * p, a * 2 + 0.34, spring, a + 0.17, N * 2); for (let i = 0; i < N * 2; i++) g.plate([u[i], u[i + 1], v[i + 1], v[i]], 0.03, EDGE, g.mid) }
  }
  arches(0, ONE - 0.2, 3); arches(ONE, TWO - 0.3, ONE + 2.8)
  for (const [y, h, d] of [[ONE - 0.2, 0.25, 0.12], [TWO - 0.3, 0.12, 0.12], [TWO - 0.18, 0.2, 0.3]]) { g.box(0, E, y, y + h, -THICK, d, EDGE); g.back(0, E, y, y + h, -THICK, EDGE) }
  for (let j = 0; j < ARCHES; j++) if (j !== 3) { const x0 = j * p - 0.02, x1 = x0 + p + 0.04; // a little over each other, so no light shines through
    g.box(x0, x1, 0, WALL - 0.1, -THICK + 0.07, -0.07, CREAM.c); g.back(x0, x1, 0, WALL - 0.1, -THICK + 0.07, CREAM.c); g.box(x0, x1, WALL - 0.1, WALL, -THICK, 0, COLUMN); g.back(x0, x1, WALL - 0.1, WALL, -THICK, COLUMN) }
  g.rail(0, E, ONE + 0.05, ONE + 1, -THICK / 2, { k: 0, c: IRON }); g.parapet(0, E, TWO, 1, '#ddd2ba', 'columns', p)
  for (let j = 1; j < ARCHES; j++) { g.box(j * p - 0.09, j * p + 0.09, TWO - 0.62, TWO - 0.44, 0, 0.55, COLUMN, g.mid); g.box(j * p - 0.13, j * p + 0.13, TWO - 0.67, TWO - 0.37, 0.5, 0.72, COLUMN, g.mid) } // 24 spouts for the rain
}
/** The wall at the back of a gallery, with its ceilings. from, to: what the arches stand in front of. */
const gallery = (deep: number, o: { way?: number; up?: boolean; doors?: number[]; trim?: number }) => (g: Front) => {
  const E = g.long, p = (Y.n - Y.s) / ARCHES, k = Math.floor((E - 1) / p), s0 = (E - (k - 1) * p) / 2, ms = Array.from({ length: k }, (_, i) => s0 + i * p).filter(m => o.way === undefined || Math.abs(m - o.way) > 2.6)
  const hole: Hole[] = o.way === undefined ? [] : [{ a: o.way - WAY, b: o.way + WAY, y0: 0, y1: LOW }]
  g.storey(0, E, 0, ONE, BEIGE, rims(g, ms.map((m, i): Win => (o.doors?.includes(i) ? { m, w: 1.5, y: 0, h: 3.1, arch: 0.75, door: DOOR } : { m, w: 1.4, y: 1.05, h: 2.3, arch: 0.7, frame: DOOR, many: 2, clear: true })), EDGE, 0.16), 0, hole)
  g.storey(0, E, ONE, TWO, BEIGE, ms.map(m => ({ m, w: 1.3, y: ONE + 0.9, h: 2.3, arch: 0.65, frame: DOOR, many: 2, clear: true })))
  for (const [a, b] of hole.length ? [[0, hole[0].a], [hole[0].b, E]] : [[0, E]]) g.box(a, b, 0, 0.3, 0, 0.04, '#b9a98c')
  for (const y of [ONE - 0.2, TWO - 0.3]) g.flat(o.trim ?? 0, E - (o.trim ?? 0), y, 0, deep, CEIL, true, g.body)
  for (let i = 0; i + 1 < k; i += 2) { const s = s0 + (i + 0.5) * p; if (!hole.length || Math.abs(s - o.way!) > 1.8) g.lantern(s, 2.3) }
  if (o.up) { g.storey(0, E, TWO, THREE_UP, BEIGE, rims(g, ms.map(m => ({ m, w: 1.15, y: TWO + 1.1, h: 2, arch: 0.57, frame: BROWN })), EDGE)); g.cornice(0, E, 13.95, 0.4, EDGE, 0) }
}
/** The way from the street to the cloister. */
function passage(f: (p: P2[], high?: number) => Front) {
  for (const k of [1, -1] as const) {
    const g = f(k > 0 ? [merced(0, WAY), merced(G.w, WAY)] : [merced(G.w, -WAY), merced(0, -WAY)]), E = g.long, x = (s: number) => (k > 0 ? s : E - s), span = (a: number, b: number): [number, number] => (k > 0 ? [a, b] : [E - b, E - a])
    g.wall(0, E, 0, LOW, BEIGE); g.box(0.02, E - 0.02, 0.01, 1.5, 0, 0.03, '#b7ab97', g.mid); if (k > 0) g.flat(0, E, LOW, 0, WAY * 2, CEIL, true, g.body)
    { const [a, b] = span(0.35, 1.66); g.box(a, b, 0.02, 3.5, 0.03, 0.13, DOOR); for (const y of [0.35, 1.4, 2.45]) for (const o of [0.12, 0.72]) g.box(a + o, a + o + 0.46, y, y + 0.85, 0.13, 0.16, '#7d5032', g.mid) } // the leaves of the door stand open
    if (k > 0) { g.box(2.5, 4, 1.9, 2.9, 0.03, 0.07, '#e5e0d4', g.mid); for (let i = 0; i < 6; i++) g.panel(2.66, 3.84 - (i % 3) * 0.14, 2.7 - i * 0.13, 2.74 - i * 0.13, 0.074, '#8d857a', L.plain, g.fine) } // the plate about 1935, its words cannot be read here
    g.lantern(x(4.9), 2.5, 0.02)
  }
}
/** The smaller storey on top of the tower. */
function lookout(f: (p: P2[], high?: number) => Front) {
  const c: P2[] = [merced(2.4, 34.6), merced(2.4, 28.7), merced(9.2, 28.7), merced(9.2, 34.6)]
  for (let i = 0; i < 4; i++) { const g = f([c[i], c[(i + 1) % 4]], 22.2), E = g.long, ms = E > 6.5 ? [1.3, E / 2, E - 1.3] : [1.4, E - 1.4]; g.storey(0, E, TOWER, 22.2, PINK, rims(g, ms.map(m => ({ m, w: 0.8, y: 19.6, h: 1.7, arch: 0.4, frame: BROWN })))); g.cornice(0, E, 22.05, 0.45, WHITE); g.parapet(0, E, 22.25, 0.8, WHITE, 'columns'); obelisk(g, 0.15, 22.3, -0.15); if (!i) g.flat(0, E, 22.25, -6.8, 0, '#b08d78', false, g.body) }
}

const corner = (e: number, n: number): P2 => merced(e, n)
export const MERCED: House[] = [
  { name: 'Universidad, Campus de la Merced', s: 93, at: [130, -447], far: 37, h: (h, x) => (h < 5 ? h : h < 8 ? (x < 150 ? TWO : h) : h < 15 ? THREE_UP : x < 118 ? TOWER : 17.4), side: PINK.c, bare: true, fit: true, near: 0.5,
    fronts: [
      [[[105.93, -457], [109.55, -432.58], [110.27, -427.75], [111.97, -416.25]], street], [[[104.6, -465.99], [105.93, -457]], tower(2)], [[[116.11, -467.66], [104.6, -465.99]], tower(3)], [[[154.2, -473.18], [142.21, -471.44], [116.11, -467.66]], north],
      [[[166.07, -437.18], [160.81, -474.14]], campus], [[[166.91, -431.29], [166.07, -437.18]], campus], [[[161.42, -430.83], [166.91, -431.29]], campus],
      [[corner(Y.e, Y.s), corner(Y.w, Y.s)], arcade], [[corner(Y.w, Y.s), corner(Y.w, Y.n)], arcade], [[corner(Y.w, Y.n), corner(Y.e, Y.n)], arcade], [[corner(Y.e, Y.n), corner(Y.e, Y.s)], arcade],
      [[[116.26, -428.69], [115.58, -433.41], [111.99, -457.89]], gallery(4.5, { way: 2.4, up: true, doors: [3, 6] })], [[[117.42, -458.68], [143.5, -462.49]], gallery(4.5, { up: true, doors: [2, 5] })], [[[143.95, -462.56], [148.09, -434.27]], gallery(4.5, { up: true, doors: [1, 6] })],
    ],
    loose: f => {
      passage(f); lookout(f)
      // The gallery beside the church, and the corners that the other walls leave open
      gallery(5.6, { doors: [0, 4, 8] })(f([corner(G.e, G.s + 0.1), corner(G.w, G.s + 0.1)], TWO))
      for (const [a, b] of [[corner(G.w, G.s), corner(G.w, -2.4)], [corner(G.w, 27.1), corner(11.6, 27.1)], [corner(37.9, 27.1), corner(G.e, 27.1)], [corner(38.45, -1.6), corner(38.45, G.s)]] as [P2, P2][]) { const g = f([a, b], TWO), E = g.long; g.wall(0, E, 0, TWO, BEIGE); for (const y of [ONE - 0.2, TWO - 0.3]) g.flat(0, E, y, 0, 4.6, CEIL, true, g.body) }
    } },
]

// ---------------------------------------------------------------- what you walk on, and the garden

/** One of the four lawns: its corner towards the well is cut off. */
const LAWNS: P2[][] = SIDES.flatMap(a => SIDES.map(b => { const x = (o: number) => MID[0] + a * o, y = (o: number) => MID[1] + b * o, e = (Y.e - Y.w) / 2 - 1.7, n = (Y.n - Y.s) / 2 - 1.7; return [[x(1.5), y(n)], [x(e), y(n)], [x(e), y(1.5)], [x(4), y(1.5)], [x(1.5), y(4)]] as P2[] }))
const WELL = merced(...MID), CYPRESSES: P2[] = SIDES.flatMap(a => SIDES.map(b => [MID[0] + a * 4.6, MID[1] + b * 4.6] as P2))
/** Where the trees of the map stand now: two corners of the lawns have one, one has two. */
const SHADE: P2[] = [[MID[0] - 7.9, MID[1] + 7.9], [MID[0] + 7.9, MID[1] + 7.9], [MID[0] + 7.9, MID[1] - 7.9], [MID[0] - 7.9, MID[1] - 7.9], [MID[0] + 7.9, MID[1] + 3.4]]

/** The way in from the street, and the paths of the courtyard. Before the houses are looked for. */
export function addMerced(city: City) {
  if (city.sample) return
  const near = (b: City['buildings'][0], h: number, x: number, z: number) => b.s === 93 && b.h === h && Math.hypot(b.r[0][0] - x, b.r[0][1] - z) < 0.5
  const middle = city.buildings.find(b => near(b, 13.4, 109.55, -432.58)), cloister = city.buildings.find(b => near(b, 7.2, 111.99, -457.89))
  if (!middle || !cloister) return
  const [a, b, c, d] = Array.from({ length: 4 }, (_, i): P2 => [middle.r[0][i * 2], middle.r[0][i * 2 + 1]]) // north-west, south-west, south-east, north-east
  middle.foot = [[a, merced(0, WAY), merced(G.w, WAY), d].flat(), [merced(0, -WAY), b, c, merced(G.w, -WAY)].flat()]
  cloister.foot = [[merced(G.w, G.s + 0.1), merced(38.62, G.s + 0.1), merced(38.62, -1.6), merced(38.9, -1.6), merced(38.9, G.s - 0.2), merced(G.w, G.s - 0.2)].flat()]
  const own = city.surfaces.find(s => s.k === 'park' && s.r[0].length === 8 && Math.hypot(s.r[0][0] - 117.71, s.r[0][1] + 452.75) < 1)
  if (own) { own.k = 'pave'; own.m = 'sand'; const beds = LAWNS.map(l => l.map(p => merced(...p)).flat()); own.r = [own.r[0], ...beds]; for (const r of beds) city.surfaces.push({ k: 'park', r: [r] }) }
  // People walk around the cloister and past the well
  const at = (e: number, n: number) => merced(e, n).map(v => Math.round(v * 10) / 10), W = (G.w + Y.w) / 2, E = (G.e + Y.e) / 2, N = (G.n + Y.n) / 2, S = (G.s + Y.s) / 2, M = MID[1], way = (...p: P2[]) => city.roads.push({ n: '', w: 2.4, c: 0, o: 0, j: 0, p: p.flatMap(q => at(...q)) })
  const street = city.roads.find(r => r.c === 1 && r.n === 'Calle Santo Cristo' && r.p.some((v, i) => i % 2 === 0 && Math.abs(v - 103.9) < 0.3 && Math.abs(r.p[i + 1] + 428) < 0.3))
  if (street) { const i = street.p.findIndex((v, k) => k % 2 === 0 && Math.abs(v - 103.9) < 0.3); city.roads.push({ n: '', w: 2.4, c: 0, o: 0, j: 0, p: [street.p[i], street.p[i + 1], ...at(-1.5, 0), ...at(W, 0)] }) }
  way([W, 0], [W, M], [W, N], [E, N], [E, M], [E, S], [W, S], [W, 0]); way([W, M], [MID[0] - 2.9, M], [MID[0], M + 2.9], [MID[0] + 2.9, M], [E, M]); way([MID[0] - 2.9, M], [MID[0], M - 2.9], [MID[0] + 2.9, M])
  const inside = (x: number, z: number) => { const e = (x - 109.91) * 0.9892 - (z + 430.17) * 0.1466, n = -(x - 109.91) * 0.1466 - (z + 430.17) * 0.9892; return e > Y.w && e < Y.e && n > Y.s && n < Y.n }
  let k = 0; for (let i = 0; i < city.trees.length; i += 2) if (inside(city.trees[i], city.trees[i + 1]) && k < SHADE.length) [city.trees[i], city.trees[i + 1]] = at(...SHADE[k++])
}
export function plantMerced(city: City) { const own = (city.planted ??= []); for (const [i, p] of CYPRESSES.entries()) own.push(...merced(...p), 3, 0.78, 1.25 + (i % 3) * 0.1, 0) }

/** The hedges around the lawns, and the well. */
export class Cloister {
  readonly group = new THREE.Group()
  constructor(world: Collision) {
    const hard: THREE.BufferGeometry[] = [], put = (g: THREE.BufferGeometry, e: number, n: number, a = 0) => { const q = g.index ? g.toNonIndexed() : g; if (q.getAttribute('uv')) q.deleteAttribute('uv'); const [x, z] = merced(e, n); hard.push(q.applyMatrix4(new THREE.Matrix4().makeRotationY(a + 0.1471).setPosition(x, 0, z))) }
    for (const l of LAWNS) l.forEach((p, i) => {
      const q = l[(i + 1) % l.length], long = Math.hypot(q[0] - p[0], q[1] - p[1]), m: P2 = [(MID[0] * 0 + l.reduce((s, o) => s + o[0], 0) / l.length), l.reduce((s, o) => s + o[1], 0) / l.length], nx = -(q[1] - p[1]) / long, ny = (q[0] - p[0]) / long, in1 = (m[0] - p[0]) * nx + (m[1] - p[1]) * ny > 0 ? 0.3 : -0.3, c: P2 = [(p[0] + q[0]) / 2 + nx * in1, (p[1] + q[1]) / 2 + ny * in1], a = Math.atan2(q[1] - p[1], q[0] - p[0])
      put(box(long - 0.1, 0.5, 0.5, 0, 0.25, 0, '#4a6b33'), ...c, a); put(box(long - 0.22, 0.05, 0.38, 0, 0.52, 0, '#5d8040'), ...c, a)
      const u: P2 = [((q[0] - p[0]) / long) * (long / 2), ((q[1] - p[1]) / long) * (long / 2)], v: P2 = [nx * 0.25, ny * 0.25]; world.addRoom(([[-1, -1], [1, -1], [1, 1], [-1, 1]] as P2[]).flatMap(([s, t]) => merced(c[0] + u[0] * s + v[0] * t, c[1] + u[1] * s + v[1] * t)), 0.5)
    })
    const S = '#cfc4ad', D = '#b9ad96', I = '#2a2b2d'
    put(cyl(1.5, 1.5, 0.16, 0, 0, 0, D, 8), ...MID); put(tinted(new THREE.LatheGeometry([[0.98, 0.16], [0.98, 0.3], [0.86, 0.36], [0.86, 0.9], [1, 0.95], [1, 1.1], [0.66, 1.1], [0.66, 0.6], [0, 0.6]].map(([x, y]) => new THREE.Vector2(x, y)), 16), S), ...MID); put(tinted(new THREE.CircleGeometry(0.66, 16).rotateX(-Math.PI / 2).translate(0, 0.62, 0), '#20262a'), ...MID)
    for (const s of SIDES) put(cyl(0.035, 0.035, 1.6, s * 0.82, 1.1, 0, I, 6), ...MID)
    put(tinted(new THREE.TorusGeometry(0.82, 0.03, 5, 14, Math.PI).translate(0, 2.7, 0), I), ...MID); put(tinted(new THREE.TorusGeometry(0.17, 0.035, 5, 12).translate(0, 3.18, 0), I), ...MID); put(cyl(0.012, 0.012, 1.3, 0, 1.9, 0, '#8a7a5c', 4), ...MID); put(cyl(0.12, 0.09, 0.24, 0, 1.66, 0, '#6c6f70', 8), ...MID)
    world.addPost(...WELL, 1.1)
    // The low walls between the columns: one way in on each side
    const p = (Y.n - Y.s) / ARCHES, q = (Y.e - Y.w) / ARCHES, wall = (a: P2, b: P2) => world.addRoom([a, [b[0], a[1]], b, [a[0], b[1]]].map(o => merced(...(o as P2))).flat(), WALL)
    for (const [e0, e1] of [[Y.w - THICK, Y.w], [Y.e, Y.e + THICK]]) { wall([e0, Y.s - THICK], [e1, Y.s + 3 * p + 0.2]); wall([e0, Y.n - 3 * p - 0.2], [e1, Y.n + THICK]) }
    for (const [n0, n1] of [[Y.s - THICK, Y.s], [Y.n, Y.n + THICK]]) { wall([Y.w, n0], [Y.w + 3 * q + 0.2, n1]); wall([Y.e - 3 * q - 0.2, n0], [Y.e, n1]) }
    const m = new THREE.Mesh(join(hard), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m)
  }
  draw(eye: THREE.Vector3) { this.group.visible = Math.hypot(eye.x - WELL[0], eye.z - WELL[1]) < 200 }
}
