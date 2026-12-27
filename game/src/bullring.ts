import * as THREE from 'three'
import { Carver, type P2, type P3 } from './carver'
import type { City } from './city'
import type { Collision, Vec } from './collision'
import { bars, disc, hole, oculus, picture, plaster, plate, shade, wall, type Gap } from './masonry'
import { dark } from './textures'

/**
 * Plaza de Toros de la Condomina, by Justo Millán, opened in 1887: a ring of 72 bays with a projecting main front, stone rows and two iron
 * galleries. Place and outline come from the land registry, the roof, the rows and the fence from the official aerial photograph, the
 * walls and the galleries from photographs. See FACTS.md. The main gate stands open: you can walk into the empty ring.
 */
const CX = 522.1, CZ = -170, FRONT = -0.503, BAYS = 72, STEP = (Math.PI * 2) / BAYS, HALF = STEP / 2
/** Middle of a bay of the wall; the main front stands out to F. */
const W = 50.5, F = 55.05, SIDE = 6.44, GATE = 2.15, DOOR = 1.85
/** Ring of the arena, wall in front of the rows, foot and top of the rows, galleries. */
const FENCE = 26.5, INNER = 29.3, ROWS = 15, R0 = 29.6, DEEP = 0.853, RISE = 0.433, Y0 = 1.9, DECK = 42.5
/** Rows that are open above the way in. */
const CUT = 6, CEIL = 4.2
export const BULLRING = 'Plaza de Toros'
const spot = (a: number, r: number): Vec => ({ x: CX + Math.sin(FRONT + a) * r, z: CZ + Math.cos(FRONT + a) * r })
/** In front of the main gate, between the fence and the door. */
export const ringGate = spot(0, 58.5)
/** Middle of the arena. */
export const ringMiddle = { x: CX, z: CZ }
const WALL = '#ecd6a8', BAND = '#dcb66e', LEDGE = '#cfa75f', PLINTH = '#c6a06c', BRICK = ['#b97c5a', '#a86d4e', '#c48a68'], RED = '#96343d', DOORS = '#93493f', BAR = '#2e2622', DARK = '#1f1a18', IRON = '#dba636', WOOD = '#6e5136'

/** Takes the flat block out of the map: the ring stays a wall that you cannot pass, with a way in. Only in the real city. */
export function addBullring(city: City) {
  if (city.sample) return false
  const mine = (b: City['buildings'][number]) => { const r = b.r[0]; let x0 = 1e9, x1 = -1e9; for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]) } return x1 - x0 > 95 && x0 > 465 && x1 < 580 && r[1] < -110 && r[1] > -230 }
  if (!city.buildings.some(mine)) return false
  city.buildings = city.buildings.filter(b => !mine(b))
  const p: P2[] = [], put = (v: Vec) => p.push([v.x, v.z]), at = (u: number, r: number) => { const c = Math.cos(FRONT), s = Math.sin(FRONT); put({ x: CX + u * c + r * s, z: CZ - u * s + r * c }) }
  at(GATE, INNER); at(GATE, F - 0.5); at(DOOR, F - 0.5); at(DOOR + 0.1, F + 0.3); at(SIDE + 0.32, F + 0.3); at(SIDE + 0.32, 50)
  for (let k = 2; k <= BAYS - 2; k++) put(spot((k - 0.5) * STEP, 50.85))
  put(spot(-1.5 * STEP, 50.85)); at(-SIDE - 0.32, 50); at(-SIDE - 0.32, F + 0.3); at(-DOOR - 0.1, F + 0.3); at(-DOOR, F - 0.5); at(-GATE, F - 0.5); at(-GATE, INNER)
  const g = Math.asin(GATE / INNER)
  for (let k = 1; k < 48; k++) put(spot(-g - ((Math.PI * 2 - g * 2) * k) / 48, INNER))
  city.buildings.push({ h: 14, s: -2, r: [p.flat()], e: Array(p.length).fill(-1) })
  const m = spot(0, 66)
  city.places.push({ n: BULLRING, x: Math.round(m.x), z: Math.round(m.z), k: 1 })
  return true
}

/** One bay of the round wall. x runs to the right, z out of the wall. */
function bay(c: Carver, f: Carver, door: boolean) {
  const w = Math.tan(HALF) * W + 0.01, z = W, p = 0.56
  const triple = (y: number, h: number, slope: number): Gap[] => [-1.12, 0, 1.12].map(m => ({ a: m - 0.4, b: m + 0.4, y, side: BRICK[0], deep: 0.4, top: slope ? (m ? [[m - 0.4, y + h - (m < 0 ? slope : 0.05)], [m + 0.4, y + h - (m > 0 ? slope : 0.05)]] : [[-0.4, y + h - 0.02], [0, y + h + 0.05], [0.4, y + h - 0.02]]) : [[m - 0.4, y + h], [m + 0.4, y + h]] }) as Gap)
  const low = door ? hole(0, 2.5, 0, 3.95, { rise: 0.42, deep: 0.32 }) : hole(0, 2.5, 3, 1.05, { rise: 0.4, deep: 0.3 }), mid = triple(9.95, 1.7, 0), top = triple(12.65, 1.4, 0.32)
  c.colour = WALL; wall(c, -w, w, 0, 15.2, z, [low, ...mid, ...top])
  c.colour = door ? DOORS : DARK; if (door) wall(c, -1.25, 1.25, 0, 3.95, z - 0.3); else wall(c, -1.25, 1.25, 3, 4.05, z - 0.28)
  // Plinth, bands and ledges
  c.colour = PLINTH; for (const [a, b] of door ? [[-w, -1.25], [1.25, w]] : [[-w, w]]) { c.box(a, b, 0, 0.92, z - 0.05, z + 0.08) }
  c.colour = BAND; c.box(-w, w, 5.35, 6, z - 0.02, z + 0.09); c.box(-0.17, 0.17, 4.35, 5.35, z - 0.02, z + 0.08); c.colour = LEDGE; c.box(-w, w, 6, 6.12, z - 0.02, z + 0.2); c.box(-w, w, 9.02, 9.32, z - 0.02, z + 0.16)
  f.colour = LEDGE; for (const y of [7.02, 9.72, 12.02, 12.36]) f.box(-w, w, y, y + 0.09, z - 0.02, z + 0.07); f.box(-1.75, 1.75, 11.83, 11.92, z, z + 0.05)
  oculus(f, 0, 7.62, 0.5, 0.34, z, BRICK); f.colour = '#5b5450'; for (const q of [-0.25, 0, 0.25]) { const h = Math.sqrt(0.25 - q * q); f.quad([q - 0.02, 7.62 - h, z + 0.02], [q + 0.02, 7.62 - h, z + 0.02], [q + 0.02, 7.62 + h, z + 0.02], [q - 0.02, 7.62 + h, z + 0.02]) }
  // Brick between the windows, bars, leaves of the door
  for (const [y, h] of [[9.95, 1.7], [12.65, 1.35]]) for (const m of [-0.56, 0.56]) for (let j = 0; j < 8; j++) { f.colour = BRICK[(j * 2 + (m > 0 ? 1 : 0)) % 3]; f.quad([m - 0.15, y + (h * j) / 8, z + 0.015], [m + 0.15, y + (h * j) / 8, z + 0.015], [m + 0.15, y + (h * (j + 1)) / 8 - 0.02, z + 0.015], [m - 0.15, y + (h * (j + 1)) / 8 - 0.02, z + 0.015]) }
  for (const m of [-1.12, 0, 1.12]) bars(f, m - 0.4, m + 0.4, 9.95, () => 11.65, z - 0.16, 0.13, BAR)
  if (door) { f.colour = '#6d342d'; for (const x of [-1.2, 0, 1.17]) f.box(x - 0.03, x + 0.03, 0, 3.6, z - 0.31, z - 0.25); for (const y of [0.1, 1.2, 2.3]) f.box(-1.22, 1.22, y, y + 0.07, z - 0.31, z - 0.26); f.colour = '#39231f'; for (let y = 2.5; y < 3.3; y += 0.12) for (const x of [-0.62, 0.62]) f.quad([x - 0.5, y, z - 0.285], [x + 0.5, y, z - 0.285], [x + 0.5, y + 0.06, z - 0.285], [x - 0.5, y + 0.06, z - 0.285]) }
  else bars(f, -1.25, 1.25, 3, x => 4.05 - Math.abs(x) * 0.32, z - 0.12, 0.14, BAR)
  // Cornice with small blocks, below the edge of the roof
  c.colour = LEDGE; c.box(-w, w, 14.86, 15.2, z - 0.02, z + 0.3); f.colour = BAND; for (let i = 0; i < 8; i++) { const x = -1.6 + i * 0.457; f.box(x - 0.13, x + 0.13, 14.42 + (i % 2) * 0.14, 14.86, z, z + 0.17) }
  // Half of the pillar on each side: the neighbours draw the other half
  for (const s of [-1, 1]) {
    const e = s * w, i = s * (w - p), a = Math.min(e, i), b = Math.max(e, i)
    c.colour = BAND; c.box(a, b, 0.92, 14.86, z - 0.02, z + 0.3); c.colour = PLINTH; c.box(a - 0.05, b + 0.05, 0, 0.98, z - 0.02, z + 0.38)
    f.colour = LEDGE; for (const [y, h] of [[5.3, 0.86], [8.98, 0.38]]) f.box(a - 0.07, b + 0.07, y, y + h, z, z + 0.39)
    for (const y of [12.3, 14.3]) plate(f, s > 0 ? [[i - 0.04, y], [e, y - 0.42], [e, y + 0.12], [i - 0.04, y + 0.12]] : [[e, y - 0.42], [i + 0.04, y], [i + 0.04, y + 0.12], [e, y + 0.12]], z + 0.35, 0.05)
  }
}

/** The main front: three bays, with the open gate in the middle, and one bay on each side. */
function portada(c: Carver, f: Carver, glow: Carver) {
  const z = F, S = SIDE, H = 18.1, cols: [number, number, number][] = [[-4.35, 2, 1], [0, 3, 0], [4.35, 2, 2]]
  const windows = (m: number, n: number, y: number, h: number, bent: boolean): Gap[] => { const step = n === 3 ? 1.24 : 1.18; return Array.from({ length: n }, (_, i) => { const x = m + (i - (n - 1) / 2) * step, l = n === 2 ? (i ? 0.02 : 0.28) : i === 0 ? 0.28 : 0.02, r = n === 2 ? (i ? 0.28 : 0.02) : i === 2 ? 0.28 : 0.02; return { a: x - 0.42, b: x + 0.42, y, side: BRICK[0], deep: 0.4, top: bent ? [[x - 0.42, y + h - l], [x + 0.42, y + h - r]] : [[x - 0.42, y + h], [x + 0.42, y + h]] } }) }
  const face = (a: number, b: number, zz: number, list: [number, number, number][], low: Gap[]) => {
    const up = list.flatMap(([m, n]) => [...windows(m, n, 9.95, 1.75, false), ...windows(m, n, 13.1, 1.6, true)])
    c.colour = WALL; wall(c, a, b, 0, H, zz, [...low, ...up])
    c.colour = DARK; for (const g of up) c.quad([g.a, g.y, zz - 0.4], [g.b, g.y, zz - 0.4], [g.b, g.y + 1.8, zz - 0.4], [g.a, g.y + 1.8, zz - 0.4])
    c.colour = BAND; c.box(a, b, 5.35, 6, zz - 0.02, zz + 0.09); c.colour = LEDGE; c.box(a, b, 6, 6.12, zz - 0.02, zz + 0.2); c.box(a, b, 9.02, 9.32, zz - 0.02, zz + 0.16)
    for (const y of [7.02, 9.72, 12.15, 12.55]) f.box(a, b, y, y + 0.09, zz - 0.02, zz + 0.07)
    c.box(a, b, 15.55, 15.75, zz - 0.02, zz + 0.12); c.colour = BAND; c.box(a, b, 16.62, 16.86, zz - 0.02, zz + 0.34)
    f.colour = BAND; for (let x = a + 0.35; x < b - 0.2; x += 0.42) f.box(x - 0.12, x + 0.12, 16.12, 16.62, zz, zz + 0.24)
    for (let x = a + 0.3, i = 0; x < b - 0.2; x += 0.3, i++) f.box(x - 0.09, x + 0.09, 17.05 + (i % 2) * 0.22, 17.25 + (i % 2) * 0.22, zz, zz + 0.08)
    c.colour = LEDGE; c.box(a, b, 17.72, 17.9, zz - 0.32, zz + 0.16); f.colour = BAND; for (let x = a + 0.4; x < b - 0.2; x += 0.95) f.box(x - 0.2, x + 0.2, 17.9, 18.16, zz - 0.28, zz + 0.1)
    for (const g of up) if (g.y < 12) bars(f, g.a, g.b, g.y, () => g.y + 1.75, zz - 0.16, 0.13, BAR)
    for (const [m, n] of list) { const step = n === 3 ? 1.24 : 1.18; for (let i = 0; i < n - 1; i++) { const x = m + (i - (n - 2) / 2) * step; for (const y of [9.95, 13.1]) for (let j = 0; j < 8; j++) { f.colour = BRICK[(j * 2 + i) % 3]; f.quad([x - 0.19, y + j * 0.2, zz + 0.015], [x + 0.19, y + j * 0.2, zz + 0.015], [x + 0.19, y + j * 0.2 + 0.18, zz + 0.015], [x - 0.19, y + j * 0.2 + 0.18, zz + 0.015]) } } }
  }
  const pillar = (a: number, b: number, zz: number) => {
    c.colour = BAND; c.box(a, b, 0.92, 17.9, zz - 0.02, zz + 0.34); c.colour = PLINTH; c.box(a - 0.05, b + 0.05, 0, 0.98, zz - 0.02, zz + 0.42)
    f.colour = LEDGE; for (const [y, h] of [[5.3, 0.86], [8.98, 0.38], [17.6, 0.34]]) f.box(a - 0.07, b + 0.07, y, y + h, zz, zz + 0.43)
    const m = (a + b) / 2; for (const y of [12.6, 16.1]) plate(f, [[a - 0.04, y], [m, y - 0.36], [b + 0.04, y], [b + 0.04, y + 0.12], [a - 0.04, y + 0.12]], zz + 0.39, 0.05)
  }
  const tip = (x: number, zz: number) => { c.colour = BAND; c.box(x - 0.55, x + 0.55, 17.9, 18.45, zz - 0.72, zz + 0.38); c.colour = LEDGE; c.box(x - 0.62, x + 0.62, 18.45, 18.6, zz - 0.79, zz + 0.45); c.colour = BAND; const o = [[-0.42, 18.6, 0.42, 18.95], [-0.24, 18.95, 0.24, 19.2]]; for (const [a, y, b, y1] of o) c.box(x + a, x + b, y, y1, zz - 0.17 + a, zz - 0.17 + b); c.lathe(x, 19.2, zz - 0.17, [[0.2, 0], [0.2, 0.12], [0.07, 0.4], [0, 0.42]], 8) }
  // Front
  const main = hole(0, DOOR * 2, 0, 5, { rise: 0.62, deep: 0.5 }), small = [-4.35, 4.35].map(m => hole(m, 1.75, 0, 3.75, { rise: 0.3, deep: 0.35 }))
  face(-S, S, z, cols, [main, ...small])
  for (const m of [-4.35, 4.35]) { c.colour = RED; wall(c, m - 0.875, m + 0.875, 0, 3.75, z - 0.34); f.colour = '#5e161e'; for (let x = m - 0.8; x < m + 0.85; x += 0.2) f.box(x - 0.02, x + 0.02, 0, 3.4, z - 0.34, z - 0.29); f.box(m - 0.875, m + 0.875, 2.35, 2.45, z - 0.34, z - 0.27); oculus(f, m, 7.62, 0.55, 0.36, z, BRICK) }
  for (const [a, b] of [[-S, -S + 0.95], [-2.7, -1.98 - 0.02], [2, 2.7], [S - 0.95, S]]) pillar(a, b, z)
  for (const x of [-S + 0.5, -2.35, 2.35, S - 0.5]) tip(x, z)
  c.colour = PLINTH; for (const [a, b] of [[-S, -5.25], [-3.45, -DOOR], [DOOR, 3.45], [5.25, S]]) c.box(a, b, 0, 0.92, z - 0.05, z + 0.08)
  // The pink field with the name above the gate
  c.colour = '#d9a184'; plate(c, [[-1.95, 5.15], [-1.85, 4.45], [0, 5.1], [1.85, 4.45], [1.95, 5.15], [1.95, 7.55], [0, 8.5], [-1.95, 7.55]], z + 0.25, 0.26); f.colour = LEDGE
  for (const s of [-1, 1]) plate(f, s < 0 ? [[-2, 7.55], [0, 8.52], [0, 8.7], [-2, 7.73]] : [[0, 8.52], [2, 7.55], [2, 7.73], [0, 8.7]], z + 0.33, 0.1)
  f.colour = BAND; f.box(-0.17, 0.17, 4.95, 5.4, z, z + 0.31)
  // Lanterns on curved arms
  for (const x of [-2.35, 2.35]) { f.colour = '#231f1e'; f.bar([[x, 5.2, z + 0.34], [x, 5.55, z + 0.7], [x, 5.4, z + 1.05], [x, 5.1, z + 1.05]], () => 0.03, 5); f.bar([[x, 4.6, z + 0.34], [x, 5.1, z + 0.5], [x, 5.5, z + 0.66]], () => 0.022, 4); f.box(x - 0.17, x + 0.17, 5, 5.07, z + 0.88, z + 1.22); f.lathe(x, 5.07, z + 1.05, [[0.17, 0], [0.05, 0.2], [0, 0.24]], 6); f.box(x - 0.1, x + 0.1, 4.42, 4.47, z + 0.95, z + 1.15); glow.colour = '#ffffff'; glow.lathe(x, 4.47, z + 1.05, [[0.09, 0], [0.15, 0.53]], 6) }
  // The two sides
  for (const s of [-1, 1]) c.place(s * S, 0, z, (s * Math.PI) / 2, () => {
    const l = z - 50, d = s > 0 ? 1 : -1, g = () => { const m = (d * l) / 2, a = Math.min(0, d * l), b = Math.max(0, d * l); face(a, b, 0, [[m, 3, 0]], [hole(m, 1.7, 0, 3.7, { rise: 0.3, deep: 0.35 })]); c.colour = RED; wall(c, m - 0.85, m + 0.85, 0, 3.7, -0.34); oculus(f, m, 7.62, 0.5, 0.34, 0, BRICK); pillar(d > 0 ? 0 : -0.95, d > 0 ? 0.95 : 0, 0); tip(d * 4.3, 0) }
    f.place(s * S, 0, z, (s * Math.PI) / 2, g)
  })
  // Hipped roof behind the wall on top
  c.colour = '#8b7a5e'; const q = 17.3, a: P3 = [-S + 0.35, q, z - 0.35], b: P3 = [S - 0.35, q, z - 0.35], r: P3 = [S - 0.35, q, 46], l: P3 = [-S + 0.35, q, 46], t: P3 = [0, 18.9, 50.6]
  c.quad(a, b, t, t); c.quad(b, r, t, t); c.quad(l, a, t, t); c.quad(r, l, t, t)
}

/** From the main gate to the ring: a passage below the rows, open to the sky for the last metres. */
function passage(c: Carver, f: Carver, glow: Carver) {
  const end = R0 + CUT * DEEP, z1 = F - 0.45
  for (const s of [-1, 1]) {
    const x = s * GATE, top = (r: number) => (r > end ? CEIL : Y0 + Math.max(0, r - R0) * (RISE / DEEP) + 0.75)
    for (let r = INNER; r < z1 - 0.01; ) {
      const q = Math.min(z1, r < end ? Math.min(end, r + 1.3) : r + 4), lo = 1.15
      const strip = (y0: (v: number) => number, y1: (v: number) => number, k: string) => { c.colour = k; c.quad([x, y0(r), r], [x, y0(q), q], [x, y1(q), q], [x, y1(r), r]) }
      strip(() => 0, () => lo, '#a9634f'); strip(() => lo, () => lo + 0.08, '#e9dfc8'); strip(() => lo + 0.08, top, '#e6d9bd')
      if (r < end - 0.01) { c.colour = '#eee9dc'; c.quad([x, top(r), r], [x, top(q), q], [x + s * 0.28, top(q), q], [x + s * 0.28, top(r), r]); c.quad([x + s * 0.28, top(r) - 1.3, r], [x + s * 0.28, top(q) - 1.3, q], [x + s * 0.28, top(q), q], [x + s * 0.28, top(r), r]) }
      r = q
    }
    c.colour = '#eee9dc'; c.box(Math.min(x, x + s * 0.55), Math.max(x, x + s * 0.55), 0, 2.75, INNER - 0.5, INNER + 0.05); c.box(Math.min(x - s * 0.06, x + s * 0.61), Math.max(x - s * 0.06, x + s * 0.61), 2.75, 2.87, INNER - 0.56, INNER + 0.11)
    c.quad([s * DOOR, 0, z1], [s * GATE, 0, z1], [s * GATE, 5, z1], [s * DOOR, 5, z1])
    // The two leaves of the gate stand open against the walls
    c.colour = RED; c.box(Math.min(x - s * 0.04, x - s * 0.12), Math.max(x - s * 0.04, x - s * 0.12), 0.05, 4.1, z1 - 1.95, z1 - 0.1); f.colour = '#5e161e'; for (let u = z1 - 1.85; u < z1 - 0.1; u += 0.28) f.box(Math.min(x - s * 0.12, x - s * 0.15), Math.max(x - s * 0.12, x - s * 0.15), 2.6, 4.1, u, u + 0.05)
    for (const u of [38, 43, 48]) { f.colour = '#2b2725'; f.box(Math.min(x, x - s * 0.1), Math.max(x, x - s * 0.1), 3.05, 3.5, u - 0.1, u + 0.1); glow.colour = '#ffffff'; glow.box(Math.min(x - s * 0.1, x - s * 0.24), Math.max(x - s * 0.1, x - s * 0.24), 3.1, 3.45, u - 0.08, u + 0.08) }
  }
  c.colour = '#f2ebdb'; c.quad([GATE, CEIL, z1], [-GATE, CEIL, z1], [-GATE, CEIL, end], [GATE, CEIL, end]); c.colour = '#e6d9bd'
  c.quad([GATE, CEIL, end], [-GATE, CEIL, end], [-GATE, Y0 + CUT * RISE + 0.9, end], [GATE, Y0 + CUT * RISE + 0.9, end]); c.quad([-DOOR, CEIL, z1], [DOOR, CEIL, z1], [DOOR, 5, z1], [-DOOR, 5, z1])
  c.colour = '#a89a80'; c.quad([-GATE, 0.02, F + 0.1], [GATE, 0.02, F + 0.1], [GATE, 0.02, INNER - 0.4], [-GATE, 0.02, INNER - 0.4])
}

/** Which rows have red seats: the side in the shade, and blocks of the others. The rest are whitewashed stone. */
const seats = (k: number, row: number) => (k > 60 || k < 12 ? true : k > 27 && k < 34 ? true : row < 3)
const AISLES = [3, 9, 15, 21, 27, 33, 39, 45, 51, 57, 63, 69]

/** Everything inside the ring. */
function interior(c: Carver, f: Carver, glow: Carver) {
  const p = (a: number, r: number, y: number): P3 => [Math.sin(a) * r, y, Math.cos(a) * r], ring = (r: number, y0: number, y1: number, n = BAYS, a0 = 0, arc = Math.PI * 2, r1 = r) => { for (let i = 0; i < n; i++) { const a = a0 + (arc * i) / n, b = a0 + (arc * (i + 1)) / n; c.quad(p(b, r, y0), p(a, r, y0), p(a, r1, y1), p(b, r1, y1)) } }
  // Sand with its two circles, and the lane behind the red fence
  c.colour = '#c89a5c'; disc(c, 0, FENCE, 0.03, 64); c.colour = '#f3ead6'; for (const r of [16.6, 19.6]) disc(c, r - 0.08, r + 0.08, 0.045, 96); c.colour = '#b7a68a'; disc(c, FENCE, INNER + 0.4, 0.035, 72)
  // The fence: open where the gate is, and three narrow gaps with shields
  const away = (a: number) => Math.min(...GAPS.map(([g]) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g)))))
  for (const [a0, a1] of FENCES) {
    const n = Math.max(2, Math.round((a1 - a0) / (STEP / 1.5))), k = (i: number) => a0 + ((a1 - a0) * i) / n
    for (let i = 0; i < n; i++) {
      const a = k(i), b = k(i + 1)
      for (const [r, s] of [[FENCE - 0.05, 1], [FENCE + 0.05, -1]]) { c.colour = i % 2 ? '#8a2430' : '#82202b'; const q = [p(s > 0 ? b : a, r, 0), p(s > 0 ? a : b, r, 0), p(s > 0 ? a : b, r, 1.42), p(s > 0 ? b : a, r, 1.42)]; c.quad(q[0], q[1], q[2], q[3]) }
      c.colour = '#5f1620'; c.quad(p(a, FENCE - 0.1, 1.44), p(a, FENCE + 0.1, 1.44), p(b, FENCE + 0.1, 1.44), p(b, FENCE - 0.1, 1.44))
      if (away((a + b) / 2) > 0.09) { c.colour = '#efe6d0'; c.quad(p(b, FENCE - 0.33, 0), p(a, FENCE - 0.33, 0), p(a, FENCE - 0.33, 0.4), p(b, FENCE - 0.33, 0.4)); c.quad(p(a, FENCE - 0.33, 0.4), p(a, FENCE - 0.05, 0.4), p(b, FENCE - 0.05, 0.4), p(b, FENCE - 0.33, 0.4)) }
    }
    for (const a of [a0, a1]) c.place(0, 0, 0, a, () => { c.colour = '#efe9da'; c.box(-0.09, 0.09, 0, 1.62, FENCE - 0.12, FENCE + 0.12) })
  }
  for (const [g, w] of GAPS) if (w < 1) c.place(0, 0, 0, g, () => { c.colour = '#8a2430'; c.box(-0.95, 0.95, 0, 1.42, FENCE - 0.95, FENCE - 0.85); c.colour = '#efe9da'; for (const x of [-0.95, 0.95]) c.box(x - 0.06, x + 0.06, 0, 1.55, FENCE - 0.97, FENCE - 0.83) })
  // Wall in front of the rows, with the yellow stripe and a rail
  const g0 = Math.asin((GATE + 0.3) / INNER), arc = Math.PI * 2 - g0 * 2
  c.colour = '#cfc3a8'; ring(INNER, 0, 0.6, BAYS, g0, arc); c.colour = '#7d1f2a'; ring(INNER, 0.6, 1.9, BAYS, g0, arc)
  for (const [y0, y1, k] of [[1.95, 2.1, '#8a2430'], [2.1, 2.38, '#e2a92c'], [2.38, 2.53, '#8a2430']] as const) { c.colour = k; ring(INNER + 0.02, y0, y1, BAYS, g0, arc) }
  for (let i = 0; i <= 48; i++) f.place(0, 0, 0, g0 + (arc * i) / 48, () => { f.colour = '#5f1620'; f.box(-0.035, 0.035, 1.9, 3, INNER + 0.05, INNER + 0.12) }); f.colour = '#4a4644'; for (const y of [2.72, 2.98]) for (let i = 0; i < 96; i++) { const a = g0 + (arc * i) / 96, b = g0 + (arc * (i + 1)) / 96; f.quad(p(b, INNER + 0.08, y), p(a, INNER + 0.08, y), p(a, INNER + 0.08, y + 0.03), p(b, INNER + 0.08, y + 0.03)) }
  c.place(0, 0, 0, Math.PI, () => { c.colour = '#5f1620'; c.box(-1.7, 1.7, 0, 2.5, INNER - 0.09, INNER + 0.01); c.colour = '#efe9da'; for (const x of [-1.95, 1.95]) c.box(x - 0.28, x + 0.28, 0, 3, INNER - 0.25, INNER + 0.2) })
  // Rows of stone
  const open = (r: number) => (r < R0 + CUT * DEEP + 0.01 ? Math.asin((GATE + 0.28) / r) : 0)
  for (let i = 0; i < ROWS; i++) {
    const r = R0 + i * DEEP, q = r + DEEP, y = Y0 + i * RISE, a0 = i < CUT ? open(r) : 0, b0 = i < CUT ? open(q) : 0
    for (let k = 0; k < BAYS; k++) {
      const t = (a: number, j: number) => a + ((Math.PI * 2 - a * 2) * j) / BAYS, a = t(a0, k), b = t(a0, k + 1), d = t(b0, k), e = t(b0, k + 1)
      c.colour = '#bdb5a4'; c.quad(p(b, r, i ? y - RISE : 1.8), p(a, r, i ? y - RISE : 1.8), p(a, r, y), p(b, r, y), 0.55); c.colour = k % 2 ? '#e6e1d5' : '#e2dccf'; c.quad(p(a, r, y), p(d, q, y), p(e, q, y), p(b, r, y))
      if (!seats(k, i) || AISLES.some(s => Math.abs(s - k - 0.5) < 0.3)) continue
      const n = Math.floor(((b - a) * r) / 0.52) // plastic seats, half a metre wide
      for (let j = 0; j < n; j++) { if (AISLES.includes(k) && j < 1.4 || AISLES.includes(k + 1) && j > n - 2.2) continue; const m = a + ((b - a) * (j + 0.5)) / n, h = 0.21 / r, z0 = r + 0.2, z1 = r + 0.6; f.colour = (j * 7 + k + i) % 9 ? '#c8424b' : '#b83a44'; f.quad(p(m - h, z0, y + 0.13), p(m - h, z1, y + 0.1), p(m + h, z1, y + 0.1), p(m + h, z0, y + 0.13)); f.quad(p(m + h, z1, y + 0.1), p(m - h, z1, y + 0.1), p(m - h, z1 + 0.07, y + 0.42), p(m + h, z1 + 0.07, y + 0.42)); f.quad(p(m + h, z0, y), p(m - h, z0, y), p(m - h, z0, y + 0.13), p(m + h, z0, y + 0.13)) }
    }
  }
  for (const s of AISLES) c.place(0, 0, 0, s * STEP, () => {
    for (let i = 1; i < ROWS; i++) { const r = R0 + i * DEEP, y = Y0 + (i - 0.5) * RISE; c.colour = '#cfc7b4'; c.box(-0.55, 0.55, y - RISE / 2, y, r - 0.42, r) }
    if (s % 12 !== 3) return // the way up from below: a white box with a dark opening and a rail
    const r = R0 + 6 * DEEP, y = Y0 + 5 * RISE + 0.02; c.colour = '#efece3'; for (const x of [-1, 0.8]) c.box(x, x + 0.2, y - 0.4, y + 2.3, r, r + 2.6); c.box(-1, 1, y + 2.3, y + 2.5, r, r + 2.8); c.colour = DARK; c.quad([0.8, y, r + 0.15], [-0.8, y, r + 0.15], [-0.8, y + 2.3, r + 0.15], [0.8, y + 2.3, r + 0.15])
    f.colour = '#7a2a30'; f.bar([[-0.9, y + 3.35, r], [0.9, y + 3.35, r]], () => 0.025, 5); for (const x of [-0.9, 0, 0.9]) f.bar([[x, y + 2.5, r], [x, y + 3.35, r]], () => 0.02, 4)
  })
  // Both galleries: floors with wooden rows, iron columns, lattice rails, arches, and the green board at the edge of the roof
  const y1 = Y0 + ROWS * RISE, y2 = 11.65, L = 14.75
  for (const [y, rows] of [[y1, 3], [y2, 3]]) { c.colour = '#8a7250'; ring(DECK, y - 0.25, y); disc(c, DECK, 44.7, y); for (let i = 0; i < rows; i++) { const r = 44.7 + i * 1.75, h = y + (i + 1) * 0.45; c.colour = WOOD; ring(r, h - 0.45, h); disc(c, r, r + 1.75, h) } }
  c.colour = '#7b5c3c'; for (let k = 0; k < BAYS; k++) { const a = k * STEP, b = a + STEP; c.quad(p(a, DECK - 0.2, 11.32), p(b, DECK - 0.2, 11.32), p(b, 50.3, 11.32), p(a, 50.3, 11.32)) } c.colour = '#b88a3c'; ring(DECK - 0.2, 11.32, 11.68)
  for (let k = 0; k < BAYS; k++) c.place(0, 0, 0, (k + 0.5) * STEP, () => {
    const w = Math.tan(HALF) * DECK, z = DECK + 0.02
    f.place(0, 0, 0, (k + 0.5) * STEP, () => {
      for (const [a, b] of [[y1, 11.32], [y2, L]]) { c.colour = IRON; c.lathe(-w, a, z, [[0.13, 0], [0.13, 0.1], [0.075, 0.2], [0.065, b - a - 0.55]], 6); c.colour = '#aeb0a8'; c.lathe(-w, b - 0.55, z, [[0.07, 0], [0.16, 0.22], [0.17, 0.28]], 6); c.colour = IRON; c.box(-w - 0.09, -w + 0.09, b - 0.28, b, z - 0.1, z + 0.1); f.colour = '#b4832c'; for (const s of [-1, 1]) f.quad([-w + s * 0.08, b - 0.02, z], [-w + s * 0.08, b - 0.55, z], [-w + s * 0.55, b - 0.02, z], [-w + s * 0.55, b - 0.02, z]) }
      // Rail of the upper gallery: crossed laths, or a green cloth on every other bay
      f.colour = '#e9e5da'; f.box(-w - 0.07, -w + 0.07, y2, y2 + 1.12, z - 0.12, z - 0.02); f.colour = '#9a5238'; f.box(-w, w, y2 + 1, y2 + 1.07, z - 0.1, z - 0.03); f.box(-w, w, y2 + 0.05, y2 + 0.1, z - 0.1, z - 0.03)
      if (k % 2) for (let i = 0; i < 6; i++) { const a = -w + (i * w) / 3, b = a + w / 3; for (const [u, v] of [[a, b], [b, a]]) f.quad([u - 0.022, y2 + 0.1, z - 0.06], [u + 0.022, y2 + 0.1, z - 0.06], [v + 0.022, y2 + 1, z - 0.06], [v - 0.022, y2 + 1, z - 0.06]) }
      else { c.colour = '#2c7657'; c.quad([w - 0.15, y2 - 0.1, z - 0.13], [-w + 0.15, y2 - 0.1, z - 0.13], [-w + 0.15, y2 + 1.05, z - 0.13], [w - 0.15, y2 + 1.05, z - 0.13]) }
      for (let i = 0; i < 9; i++) { const x = -w + ((i + 0.5) * w) / 4.5; f.colour = '#4a4644'; f.quad([x - 0.012, y1, z - 0.05], [x + 0.012, y1, z - 0.05], [x + 0.012, y1 + 0.9, z - 0.05], [x - 0.012, y1 + 0.9, z - 0.05]) } f.quad([-w, y1 + 0.9, z - 0.05], [w, y1 + 0.9, z - 0.05], [w, y1 + 0.94, z - 0.05], [-w, y1 + 0.94, z - 0.05])
      // Flat iron arch between the columns
      const bow = (x: number, o: number) => L - 0.42 + o + 0.62 * Math.sqrt(Math.max(0, 1 - (x / w) ** 2)); f.colour = '#c4932f'
      for (let i = 0; i < 8; i++) { const a = -w + (i * w) / 4, b = a + w / 4; for (const [o, h] of [[0, 0.07], [0.24, 0.06]]) f.quad([a, bow(a, o), z], [b, bow(b, o), z], [b, bow(b, o) + h, z], [a, bow(a, o) + h, z]); const m = (a + b) / 2; f.quad([a, bow(a, 0.03), z], [a + 0.05, bow(a, 0.03), z], [m, bow(m, 0.28), z], [m - 0.05, bow(m, 0.28), z]); f.quad([m, bow(m, 0.28), z], [m + 0.05, bow(m, 0.28), z], [b, bow(b, 0.03), z], [b - 0.05, bow(b, 0.03), z]) }
      if (k % 4 === 1) { f.colour = '#3a3a3c'; f.box(-0.3, 0.3, 15.2, 15.5, DECK - 0.75, DECK - 0.45); glow.colour = '#ffffff'; glow.quad([0.26, 15.2, DECK - 0.76], [-0.26, 15.2, DECK - 0.76], [-0.26, 15.46, DECK - 0.77], [0.26, 15.46, DECK - 0.77]) }
      if (k > 33 && k < 38) { f.colour = '#a5202c'; for (let y = y2 + 0.1; y < L - 0.7; y += 0.2) f.quad([w - 0.2, y, z + 1.2], [-w + 0.2, y, z + 1.2], [-w + 0.2, y + 0.16, z + 1.25], [w - 0.2, y + 0.16, z + 1.25]) } // red shutters of the box of honour
    })
  })
  c.colour = '#7e8c48'; ring(DECK - 0.35, 15.45, 17.3, BAYS, 0, Math.PI * 2, DECK - 0.55); c.colour = '#5f6b34'; ring(DECK - 0.33, 15.33, 15.45)
  c.place(0, 0, 0, Math.PI - 0.35, () => { c.colour = '#f1f0ea'; c.box(-0.75, 0.75, 13, 14.5, DECK - 0.42, DECK - 0.3); c.colour = '#222'; c.box(-0.03, 0.03, 13.75, 14.3, DECK - 0.45, DECK - 0.42); c.box(-0.4, 0, 13.72, 13.78, DECK - 0.45, DECK - 0.42) })
}

/** Gaps in the fence of the ring: angle from the main gate and half width. */
const GAPS: [number, number][] = [[0, 2.35], [Math.PI / 2, 0.5], [Math.PI, 0.5], [-Math.PI / 2, 0.5]]
const FENCES: [number, number][] = [[Math.asin(2.35 / FENCE), Math.PI / 2 - 0.5 / FENCE], [Math.PI / 2 + 0.5 / FENCE, Math.PI - 0.5 / FENCE], [Math.PI + 0.5 / FENCE, Math.PI * 1.5 - 0.5 / FENCE], [Math.PI * 1.5 + 0.5 / FENCE, Math.PI * 2 - Math.asin(2.35 / FENCE)]]
/** What you cannot walk through inside the ring. */
export function closeRing(world: Collision) {
  for (const [a, b] of FENCES) world.addRail(Array.from({ length: 13 }, (_, i) => spot(a + ((b - a) * i) / 12, FENCE)).flatMap(p => [p.x, p.z]), 1.4)
  for (const [a, w] of GAPS) if (w < 1) world.addRail([-0.95, 0.95].map(x => spot(a + x / (FENCE - 0.9), FENCE - 0.9)).flatMap(p => [p.x, p.z]), 1.4)
}

export class Bullring {
  readonly group = new THREE.Group()
  private inside: THREE.Mesh[] = []
  private close: THREE.Mesh[] = []
  /** From outside only darkness shows behind the windows, unless you are close enough for the galleries. */
  private veil: THREE.Mesh
  private lamps = new THREE.MeshBasicMaterial({ color: '#e6e2d6', toneMapped: false })
  constructor(world: Collision) {
    closeRing(world)
    const c = new Carver(), f = new Carver(), g = new Carver(), ic = new Carver(), jf = new Carver(); for (const m of [c, f, g, ic, jf]) m.blocks = 0
    for (let k = 2; k <= BAYS - 2; k++) { c.at(CX, CZ, FRONT + k * STEP); f.at(CX, CZ, FRONT + k * STEP); bay(c, f, k % 2 === 1) }
    // Roof: sheets with a rib on every bay, dark boards below
    for (let k = 0; k < BAYS; k++) { c.at(CX, CZ, FRONT + k * STEP); const w = Math.tan(HALF), o = 51.55, i = DECK - 0.5; c.colour = k % 3 ? '#a08d6b' : '#a7946f'; c.quad([-w * o, 15.2, o], [w * o, 15.2, o], [w * i, 17.35, i], [-w * i, 17.35, i]); c.colour = '#54432f'; c.quad([w * (o - 0.1), 15.08, o - 0.1], [-w * (o - 0.1), 15.08, o - 0.1], [-w * i, 17.1, i], [w * i, 17.1, i]); c.colour = '#4b4238'; c.quad([-w * o, 15.05, o], [w * o, 15.05, o], [w * o, 15.22, o], [-w * o, 15.22, o]); c.colour = '#c4b58f'; c.quad([-0.07 + w * o, 15.24, o], [0.07 + w * o, 15.24, o], [0.07 + w * i, 17.39, i], [-0.07 + w * i, 17.39, i]) }
    for (const m of [c, f, g, ic, jf]) m.at(CX, CZ, FRONT)
    portada(c, f, g); passage(c, f, g); interior(ic, jf, g)
    const mat = plaster(0.2), soft = plaster(0.24), mesh = (m: Carver, k: THREE.Material, shadow = true) => { const o = new THREE.Mesh(m.geometry(), k); o.castShadow = o.receiveShadow = shadow; o.matrixAutoUpdate = false; this.group.add(o); return o }
    mesh(c, mat); this.close.push(mesh(f, mat)); this.close[0].castShadow = false; this.inside.push(mesh(ic, soft), mesh(jf, soft)); this.inside[1].castShadow = false; mesh(g, this.lamps, false)
    this.veil = new THREE.Mesh(new THREE.CylinderGeometry(49.4, 49.4, 7.2, 72, 1, true).translate(CX, 11.6, CZ), new THREE.MeshBasicMaterial({ color: '#17120f', side: THREE.DoubleSide })); this.group.add(this.veil)
    this.group.add(shade(new THREE.CylinderGeometry(49.9, 49.9, 15, 72, 1, true).translate(CX, 7.6, CZ)))
    const sign = picture(512, 256, q => { q.fillStyle = '#8a2a2c'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '700 66px "Yeseva One", Georgia, serif'; q.fillText('PLAZA DE TOROS', 256, 118, 480); q.font = '600 46px "Yeseva One", Georgia, serif'; q.fillText('1887        1987', 256, 196, 400) }).t
    const name = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 1.85).rotateY(FRONT), new THREE.MeshLambertMaterial({ map: sign, transparent: true, depthWrite: false })), n = spot(0, F + 0.262); name.position.set(n.x, 6.55, n.z); this.group.add(name); this.close.push(name)
  }
  draw(eye: Vec & { y: number }) {
    const d = Math.hypot(eye.x - CX, eye.z - CZ)
    this.group.visible = d < 1100
    if (!this.group.visible) return
    for (const m of this.close) m.visible = d < 190
    this.inside[0].visible = d < 72 || (eye.y > 13 && d < 700); this.inside[1].visible = d < 72 || (eye.y > 13 && d < 200); this.veil.visible = !this.inside[0].visible
    this.lamps.color.set('#cfc9ba').lerp(new THREE.Color('#ffd9a0'), dark.night.value)
  }
}
/** Height of the ceiling above someone in the way in, or null. */
export function ringCeiling(p: Vec) {
  const dx = p.x - CX, dz = p.z - CZ, c = Math.cos(FRONT), s = Math.sin(FRONT), u = dx * c - dz * s, v = dx * s + dz * c
  return Math.abs(u) < GATE + 0.3 && v > R0 + CUT * DEEP && v < F ? CEIL : null
}
