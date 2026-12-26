import * as THREE from 'three'
import { Carver, carvedStone, gothic, type P2, type P3 } from './carver'
import { seeded, type Building, type City } from './city'

/**
 * The outside of the Cathedral of Murcia. The outline is the one of the land registry, the roofs, the three blue domes and the buttresses stand
 * where the official aerial photograph (PNOA) shows them. The west front and the tower were measured on photographs: the front against its
 * width in the land registry (36 m), the tower against its known height (93 m, 98 m with the vane). No photograph is used in the game.
 * In this frame x runs from the west front to the east end, z to the south, and the middle of the front is 0.
 */
const O = { x: -51.22, z: -7.97, a: 0.3686 }
/** Where the player looks at the front from, for the door light: metres in front of it. */
export const inFront = (d: number): [number, number] => [O.x - Math.cos(O.a) * d, O.z + Math.sin(O.a) * d]
const toLocal = (x: number, z: number): P2 => { const dx = x - O.x, dz = z - O.z, c = Math.cos(O.a), s = Math.sin(O.a); return [dx * c - dz * s, dx * s + dz * c] }
const toWorld = (x: number, z: number): P2 => [O.x + x * Math.cos(O.a) + z * Math.sin(O.a), O.z - x * Math.sin(O.a) + z * Math.cos(O.a)]
export const isCathedral = (b: Pick<Building, 's' | 'r'>) => b.s === -1 && b.r[0].length > 100 && Math.hypot(b.r[0][0] + 29.5, b.r[0][1] + 51.7) < 6

const STONE = '#ebdfc3', TRIM = '#f1e8d3', OLD = '#d8c6a2', GOLD = '#e6d3a8', MARBLE = '#bab5ab', DARKM = '#b3aa9c', PINK = '#b0948a', WOOD = '#6f6b55', GLASS = '#4b525a', DEEP = '#4d453a', TILE = '#b08a68', BLUE = '#5b76a4', RIB = '#e9ecee', IRON = '#5a564c'
const TOWER = { x: 61.7, z: -34.5 }

/** Moves both meshes to the same place. */
const both = (m: Carver, f: Carver, x: number, y: number, z: number, a: number, draw: () => void) => m.place(x, y, z, a, () => f.place(x, y, z, a, draw))

// ---------------------------------------------------------------- figures and ornaments

/** A saint, facing -x. Some have a halo, a staff or a raised arm. */
function saint(c: Carver, x: number, y: number, z: number, h: number, turn = 0, kind = 0) {
  c.place(x, y, z, turn, () => {
    const s = (v: number) => v * h, side = kind % 2 ? 1 : -1
    c.lathe(0, 0, 0, [[s(0.2), 0], [s(0.205), s(0.03)], [s(0.17), s(0.2)], [s(0.145), s(0.42)], [s(0.16), s(0.58)], [s(0.175), s(0.7)], [s(0.13), s(0.79)], [s(0.05), s(0.83)], [s(0.045), s(0.87)]], 9, 0, Math.PI * 2, 0.78)
    for (const [a, b] of [[-0.12, -0.05], [-0.04, 0.02], [0.05, 0.06], [0.12, 0.13]]) c.bar([[s(-0.15), 0, s(a)], [s(-0.125), s(0.3), s((a + b) / 2)], [s(-0.12), s(0.6), s(b)]], k => s(0.028 - k * 0.014), 4) // folds
    c.bar([[s(-0.05), s(0.72), s(-0.17)], [s(-0.13), s(0.5), s(0)], [s(-0.1), s(0.34), s(0.17)]], () => s(0.035), 4) // the cloak across the body
    c.ball(s(-0.015), s(0.925), 0, s(0.062), s(0.078), s(0.06), 7, 5)
    c.ball(s(0.02), s(0.945), 0, s(0.066), s(0.07), s(0.068), 6, 4) // hair
    const up = kind % 3 === 1
    c.bar([[0, s(0.75), s(side * 0.16)], [s(-0.08), s(up ? 0.68 : 0.58), s(side * 0.23)], [s(-0.19), s(up ? 0.86 : 0.6), s(side * 0.17)]], k => s(0.05 - k * 0.02), 5)
    c.bar([[0, s(0.75), s(-side * 0.16)], [s(-0.09), s(0.56), s(-side * 0.2)], [s(-0.19), s(0.58), s(-side * 0.04)]], k => s(0.05 - k * 0.02), 5)
    if (kind % 3 === 0) c.bar([[s(-0.2), 0, s(side * 0.2)], [s(-0.2), s(1.08), s(side * 0.18)]], () => s(0.013), 4)
    if (kind === 1) { const r: P3[] = Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return [s(0.03), s(1.0) + Math.sin(a) * s(0.1), Math.cos(a) * s(0.1)] }); c.bar(r, () => s(0.008), 4) }
  })
}
/** An angel sitting on a cornice in a wide cloak, with wings, leaning to one side. */
function resting(c: Carver, x: number, y: number, z: number, h: number, side: number) {
  c.place(x, y, z, side * 0.25, () => {
    const p = (a: number, b: number, d: number): P3 => [a * h, b * h, d * h * side]
    // Cloak: wide folds over the knees that fall over the edge.
    c.bar([p(0.06, 0.06, 0.02), p(-0.02, 0.2, 0.06), p(-0.14, 0.27, 0.22), p(-0.12, 0.15, 0.42), p(-0.1, 0.02, 0.56)], k => h * (0.15 - k * 0.07), 8)
    c.bar([p(0.02, 0.1, -0.12), p(-0.14, 0.2, 0.02), p(-0.2, 0.2, 0.18), p(-0.2, 0.02, 0.3), p(-0.2, -0.14, 0.34)], k => h * (0.11 - k * 0.04), 7)
    for (const d of [0.1, 0.24, 0.38]) c.bar([p(-0.12, 0.3, d - 0.1), p(-0.24, 0.17, d), p(-0.22, -0.02, d + 0.05)], k => h * (0.035 - k * 0.015), 4)
    // Body, head, arms and wings.
    c.lathe(0.01 * h, 0.12 * h, -0.06 * h * side, ([[0.13, 0], [0.12, 0.14], [0.145, 0.32], [0.11, 0.42], [0.045, 0.47], [0.04, 0.52]] as P2[]).map(([r, v]) => [r * h, v * h]), 8, 0, Math.PI * 2, 0.8)
    c.ball(-0.02 * h, 0.71 * h, -0.07 * h * side, 0.065 * h, 0.08 * h, 0.062 * h, 8, 6); c.ball(0.015 * h, 0.735 * h, -0.07 * h * side, 0.07 * h, 0.075 * h, 0.072 * h, 7, 5)
    c.bar([p(0, 0.5, -0.19), p(-0.06, 0.32, -0.3), p(-0.03, 0.08, -0.34)], k => h * (0.05 - k * 0.02), 6)
    c.bar([p(0, 0.5, 0.08), p(-0.13, 0.44, 0.2), p(-0.24, 0.56, 0.26)], k => h * (0.05 - k * 0.022), 6)
    for (const s of [-1, 1]) for (const [u, v, w] of [[0.2, 0.86, 0.07], [0.32, 0.72, 0.065], [0.38, 0.54, 0.055]]) c.bar([p(0.1, 0.46, -0.06 + s * 0.05), p(0.17, (0.5 + v) / 2 + 0.06, -0.06 + s * u * 0.7), p(0.14, v, -0.06 + s * u)], k => h * w * (1 - k * 0.75), 5)
  })
}
/** Carved scrolls and leaves around a middle axis, on a wall facing -x. */
function ornament(c: Carver, x: number, y: number, z: number, w: number, h: number, seed: number, rows = Math.max(1, Math.round(h / Math.max(0.7, w * 0.4))), rough = c.coarse) {
  const r = seeded(seed), size = Math.min(w / 2, h / rows / 1.25)
  for (let k = 0; k < rows; k++) {
    const cy = y + ((k + 0.5) / rows) * h, wide = w / 2 * (0.75 + 0.25 * Math.sin(((k + 0.5) / rows) * Math.PI))
    const turn = r() < 0.5 ? 1 : -1, out = 0.1 + size * 0.1
    for (const s of [-1, 1]) {
      const p: P3[] = Array.from({ length: rough ? 7 : 12 }, (_, i) => { const t = i / (rough ? 6 : 11), a = t * 7.2, q = size * 0.62 * (1 - t) ** 0.8; return [x - out * (0.35 + 0.65 * Math.sin(t * Math.PI)), cy + turn * Math.sin(a) * q, z + s * (wide * 0.52 + Math.cos(a) * q * Math.min(1.25, wide / size * 0.8))] })
      c.bar(p, t => size * (0.105 - t * 0.055), rough ? 3 : 4)
      for (let i = 0; i < (rough ? 1 : 3); i++) { const a = r() * 6.3; c.ball(x - 0.04, cy + Math.sin(a) * size * 0.62, z + s * (wide * 0.5 + Math.cos(a) * wide * 0.42), out * 0.7, size * (0.13 + r() * 0.13), size * (0.1 + r() * 0.12), rough ? 4 : 5, rough ? 2 : 3) }
    }
    c.ball(x - 0.05, cy, z, out, size * 0.34, size * 0.22, rough ? 5 : 6, rough ? 2 : 4)
  }
}
/** Many figures in a cloud, like the Virgin above the door and in the shell. */
function glory(c: Carver, x: number, y: number, z: number, w: number, h: number, seed: number) {
  const r = seeded(seed), my = y + h * 0.36
  for (let i = 0; i < 40; i++) { const a = r() * 6.3, d = Math.sqrt(r()), s = 0.12 + r() * 0.2; c.ball(x + 0.12, my + Math.sin(a) * d * h * 0.36, z + Math.cos(a) * d * w * 0.46, 0.2 + s * 0.5, s, s * 1.5, 6, 4) } // clouds
  for (let i = 0; i < 9; i++) { // heads of small angels with two wings
    const a = (i / 9) * 6.283 + 0.4, q = 0.8 + (i % 3) * 0.1, cy = my + Math.sin(a) * h * 0.33 * q, cz = z + Math.cos(a) * w * 0.42 * q
    c.ball(x - 0.22, cy, cz, 0.13, 0.15, 0.13, 7, 5)
    for (const s of [-1, 1]) for (const v of [0.12, -0.02]) c.bar([[x - 0.15, cy - 0.08, cz + s * 0.08], [x - 0.2, cy + v, cz + s * 0.24], [x - 0.12, cy + v - 0.1, cz + s * 0.38]], k => 0.07 - k * 0.045, 4)
  }
  for (let i = 0; i < 21; i++) { const a = -0.45 + (i / 20) * 4.04, l = h * 0.34 * (i % 2 ? 0.74 : 1); c.bar([[x + 0.05, y + h * 0.68 + Math.sin(a) * 0.3, z + Math.cos(a) * 0.3], [x, y + h * 0.68 + Math.sin(a) * l, z + Math.cos(a) * Math.min(l, w * 0.5)]], k => 0.06 - k * 0.045, 4) }
  saint(c, x - 0.45, y + h * 0.3, z, h * 0.58, 0, 1)
}
const urn = (c: Carver, x: number, y: number, z: number, h: number) => c.lathe(x, y, z, ([[0.2, 0], [0.2, 0.08], [0.09, 0.14], [0.1, 0.22], [0.27, 0.42], [0.25, 0.55], [0.1, 0.63], [0.13, 0.7], [0.03, 0.88], [0.07, 0.93], [0, 1]] as P2[]).map(([r, v]) => [r * h, v * h]), 8)
/** Rail, foot and balusters from one point to another. */
function balustrade(m: Carver, f: Carver, a: P2, b: P2, y: number, h: number, wide = 0.42) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 0.52))
  for (const c of [m, f]) c.place(a[0], y, a[1], ang, () => {
    if (c === m) { c.box(-wide / 2, wide / 2, 0, h * 0.16, 0, l); c.box(-wide / 2 - 0.05, wide / 2 + 0.05, h * 0.84, h, 0, l, true) }
    else for (let i = 0; i < n; i++) c.lathe(0, h * 0.16, ((i + 0.5) / n) * l, ([[0.11, 0], [0.06, 0.13], [0.14, 0.38], [0.13, 0.5], [0.055, 0.8], [0.11, 1]] as P2[]).map(([r, v]) => [r, v * h * 0.68]), c.coarse ? 4 : 6)
  })
}

// ---------------------------------------------------------------- the west front

/** The plan of the wall: distance from the middle and depth. Between the doors the front moves forwards and backwards. */
const PLAN: P2[] = [
  ...[0, 1, 2, 3, 4, 5].map((u): P2 => [u, 2.7 - (u / 5) ** 2 * 1.2]),
  [5, 0.55], [6.55, 0.55], [6.55, 1.5], [7.9, 1.5], [7.9, 0.55], [9.4, 0.55],
  ...[0, 1, 2, 3, 4, 5].map((i): P2 => [9.4 + i * 1.1, 1.2 + Math.sin((i / 5) * Math.PI) * 0.45]),
  [14.9, 0.65], [18.1, 0.65],
]
/** The same without the niches, moved forward over the columns. */
const LEDGE: P2[] = [
  ...[0, 1, 2, 3, 4, 5].map((u): P2 => [u, 2.45 - (u / 5) ** 2 * 1.2]), [5, -0.35], [9.45, -0.35],
  ...[0, 1, 2, 3, 4, 5].map((i): P2 => [9.45 + i * 1.09, 0.95 + Math.sin((i / 5) * Math.PI) * 0.45]), [14.9, -0.2], [18.2, -0.2],
]
/** A part of a plan from u0 to u1 (negative is left), as a path for `run`. */
function part(plan: P2[], u0: number, u1: number): P2[] {
  const all = [...plan.slice(1).reverse().map(([u, x]): P2 => [-u, x]), ...plan], out: P2[] = [], at = (u: number) => { for (let i = 0; i + 1 < all.length; i++) if (u >= all[i][0] && u <= all[i + 1][0] && all[i + 1][0] > all[i][0]) return all[i][1] + ((all[i + 1][1] - all[i][1]) * (u - all[i][0])) / (all[i + 1][0] - all[i][0]); return all[0][1] }
  out.push([at(u0 + 1e-6), u0])
  for (const [u, x] of all) if (u > u0 + 1e-4 && u < u1 - 1e-4) out.push([x, u])
  out.push([at(u1 - 1e-6), u1])
  return out
}
/** Fluted column with base and Corinthian capital. */
function column(m: Carver, f: Carver, x: number, z: number, y0: number, y1: number, r: number, smooth = false, colour = TRIM) {
  const h = y1 - y0, c = m.colour
  m.colour = colour
  m.lathe(x, y0, z, [[r * 1.42, 0], [r * 1.42, 0.12], [r * 1.3, 0.2], [r * 1.12, 0.26], [r * 1.26, 0.36], [r * 1.05, 0.48]], 12)
  const cap = r * 2.5, top = h - cap, N = smooth ? 12 : 32, rows: P2[] = [[r, 0.48], [r * 1.0, h * 0.35], [r * 0.87, top]], s = m.pos.length / 3
  for (const [q, v] of rows) for (let j = 0; j <= N; j++) { const a = (j / N) * Math.PI * 2, k = smooth || j % 2 === 0 ? q : q * 0.93, cs = Math.cos(a), sn = Math.sin(a); m.v(x + cs * k, y0 + v, z - sn * k, cs, 0, -sn, smooth || j % 2 === 0 ? 1.04 : 0.8) }
  for (let i = 0; i < 2; i++) for (let j = 0; j < N; j++) { const q = s + i * (N + 1) + j; m.idx.push(q, q + 1, q + N + 2, q, q + N + 2, q + N + 1) }
  m.lathe(x, y0 + top, z, [[r * 0.98, 0], [r * 0.9, cap * 0.06], [r * 0.95, cap * 0.4], [r * 1.35, cap * 0.86]], 10)
  m.box(x - r * 1.42, x + r * 1.42, y1 - cap * 0.14, y1, z - r * 1.42, z + r * 1.42, true)
  f.colour = colour
  for (const [lay, out, tall] of [[0.06, 1.12, 0.42], [0.36, 1.3, 0.42]]) for (let j = 0; j < 8; j++) { const a = ((j + (lay > 0.2 ? 0.5 : 0)) / 8) * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a), y = y0 + top + cap * lay; f.bar([[x + cs * r * 0.95, y, z + sn * r * 0.95], [x + cs * r * out * 0.96, y + cap * tall * 0.75, z + sn * r * out * 0.96], [x + cs * r * out * 1.2, y + cap * tall * 0.86, z + sn * r * out * 1.2]], k => r * (0.27 - k * 0.12), 4) }
  for (let j = 0; j < 4; j++) { const a = (j / 4 + 0.125) * Math.PI * 2; f.ball(x + Math.cos(a) * r * 1.45, y1 - cap * 0.24, z + Math.sin(a) * r * 1.45, r * 0.26, r * 0.26, r * 0.26, 6, 4) }
  m.colour = c
}
const ARCHITRAVE = (y: number, h: number): P2[] => [[-2.2, y], [0.1, y], [0.1, y + h * 0.13], [0.16, y + h * 0.14], [0.16, y + h * 0.28], [0.26, y + h * 0.3], [0.1, y + h * 0.33], [0.1, y + h * 0.6], [0.28, y + h * 0.64], [0.4, y + h * 0.7], [0.45, y + h * 0.76], [0.98, y + h * 0.78], [1.0, y + h * 0.9], [1.14, y + h], [0, y + h * 1.03]]
/** Small brackets below a cornice. */
function brackets(f: Carver, path: P2[], y: number, h: number, out: number, step = 0.62) {
  for (let i = 0; i + 1 < path.length; i++) {
    const [ax, az] = path[i], [bx, bz] = path[i + 1], l = Math.hypot(bx - ax, bz - az), n = Math.floor(l / step)
    if (n < 1) continue
    f.place(ax, 0, az, Math.atan2(bx - ax, bz - az), () => { for (let k = 0; k < n; k++) { const s = ((k + 0.5) / n) * l; f.box(-out, 0, y, y + h, s - step * 0.24, s + step * 0.24, true) } })
  }
}
const arc = (cz: number, cy: number, rz: number, ry: number, a0: number, a1: number, n: number): P2[] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cz + Math.cos(a) * rz, cy + Math.sin(a) * ry] })
const flip = (l: P2[]): P2[] => l.map(([z, y]): P2 => [-z, y]).reverse()

function front(m: Carver, f: Carver) {
  const doors = (h: number, wide: number): [number, number][] => { const o: [number, number][] = [[-18.1, -12.3 - wide], [-12.3 + wide, -h], [h, 12.3 - wide], [12.3 + wide, 18.1]]; return o }
  // ---- first storey
  m.colour = STONE
  // Deep between the columns, where little light comes, the wall is darker.
  const wall = (plan: P2[], end: number, y0: number, y1: number) => { for (const [a, b, d] of [[-end, -9.39, 0.96], [-9.39, -7.91, 0.86], [-7.91, -6.54, 0.7], [-6.54, -5.01, 0.86], [-5.01, 5.01, 0.97], [5.01, 6.54, 0.86], [6.54, 7.91, 0.7], [7.91, 9.39, 0.86], [9.39, end, 0.96]]) if (b - a > 0.1) { m.dim = d; m.run(part(plan, a, b), [[0, y0], [0, y1]]) } m.dim = 1 }
  wall(PLAN, 18.1, 3.6, 13.7)
  m.blocks = 0.2
  m.colour = DARKM
  for (const [a, b] of doors(2.6, 2.1)) m.run(part(PLAN, a, b), [[0.42, 0], [0.42, 0.7], [0.3, 0.8], [0.3, 3.45], [0.42, 3.55], [0.42, 3.8], [0.1, 4], [0, 4.02]])
  m.blocks = 1
  for (const s of [-1, 1]) {
    m.colour = STONE
    m.quad([0.65, 0, s * 18.1], [7, 0, s * 18.1], [7, 16, s * 18.1], [0.65, 16, s * 18.1])
    for (const [u, w] of [[5.95, 0.72], [8.55, 0.72], [15.95, 0.75]]) { // pedestals of dark marble under the columns
      m.blocks = 0.2; m.colour = DARKM
      const x = u > 10 ? 0.05 : -0.1
      m.box(x - w, x + w, 0, 0.75, s * u - w - 0.08, s * u + w + 0.08); m.box(x - w + 0.1, x + w, 0.75, 3.5, s * u - w + 0.05, s * u + w - 0.05); m.box(x - w, x + w, 3.5, 4.02, s * u - w - 0.04, s * u + w + 0.04, true)
      m.blocks = 1
      f.colour = MARBLE; ornament(f, x - w + 0.1, 1, s * u, 1.05, 2.3, Math.round(u * 7), 2)
      column(m, f, x - 0.02, s * u, 4.02, 13.72, 0.5)
    }
    // The flat pillars at the ends are covered with carved leaves, and quieter ones stand behind the columns.
    m.colour = TRIM
    m.box(0.25, 0.7, 4, 13.7, s * 17.4 - 0.62, s * 17.4 + 0.62); m.box(0.95, 1.4, 4, 13.7, s * 9.85 - 0.4, s * 9.85 + 0.4)
    m.box(0.9, 1.6, 4, 13.7, s * 4.75 - 0.35, s * 4.75 + 0.35)
    f.colour = STONE; ornament(f, 0.25, 4.6, s * 17.4, 0.95, 8.4, 21, 9)
    ornament(f, 1.5, 4.8, s * 7.22, 0.95, 8.2, 22, 8)
    // Saints one above the other in the narrow niches.
    f.colour = TRIM
    for (const [y, k] of [[4.5, 2], [9, 5]]) { f.box(0.95, 1.5, y - 0.35, y, s * 7.22 - 0.45, s * 7.22 + 0.45, true); saint(f, 1.05, y, s * 7.22, 2.9, 0, k + (s > 0 ? 1 : 0)) }
    sideDoor(m, f, s * 12.3, s)
  }
  mainDoor(m, f)
  // ---- the big cornice between the storeys, with small brackets
  m.colour = TRIM
  const ledge = part(LEDGE, -18.2, 18.2)
  m.run([[5, -18.2], ...ledge, [5, 18.2]], ARCHITRAVE(13.7, 2.35))
  f.colour = STONE; brackets(f, ledge, 15.08, 0.42, 0.88)
  for (const s of [-1, 1]) for (const [u, w, x] of [[7.22, 4, -0.45], [12.2, 4.6, 0.55], [16.5, 2.8, -0.3]]) ornament(f, x, 14.42, s * u, w, 0.72, 31 + u, 1)
  // ---- second storey, only over the middle
  m.colour = STONE
  const upper = PLAN.filter(([u]) => u <= 9.4)
  wall(upper, 9.4, 16, 26.2)
  for (const s of [-1, 1]) m.quad([s < 0 ? 5.5 : 0.55, 16, s * 9.4], [s < 0 ? 0.55 : 5.5, 16, s * 9.4], [s < 0 ? 0.55 : 5.5, 26.2, s * 9.4], [s < 0 ? 5.5 : 0.55, 26.2, s * 9.4])
  const low = LEDGE.filter(([u]) => u <= 9.46)
  m.colour = TRIM
  for (const [a, b] of [[-9.4, -5], [5, 9.4]]) m.run([[2.5, a], [0.0, a], [0.0, b], [2.5, b]], [[0.35, 16.1], [0.35, 16.5], [0.22, 16.6], [0.22, 18.7], [0.36, 18.85], [0.36, 19.15], [0, 19.2]])
  for (const s of [-1, 1]) {
    for (const u of [5.95, 8.55]) column(m, f, 0.05, s * u, 19.2, 26.15, 0.43)
    m.colour = TRIM
    m.box(0.6, 1.5, 16.1, 26.1, s * 9.75 - 0.35, s * 9.75 + 0.35)
    m.lathe(1.2, 16.2, s * 10.1, [[0.42, 0], [0.42, 2.7], [0.5, 2.8], [0.5, 3], [0.36, 3.1], [0.33, 9.2], [0.5, 9.9]], 10)
    f.colour = STONE; ornament(f, -0.2, 17, s * 7.22, 3.2, 1.3, 51, 1)
    m.colour = STONE; m.box(0.45, 1.5, 19.2, 20.4, s * 7.22 - 0.62, s * 7.22 + 0.62); m.box(0.35, 1.5, 20.4, 20.75, s * 7.22 - 0.72, s * 7.22 + 0.72, true)
    f.colour = TRIM; saint(f, 0.85, 20.75, s * 7.22, 3.7, 0, s > 0 ? 3 : 6)
    saint(f, 0.9, 16.2, s * 4.25, 3.5, s * 0.5, s > 0 ? 1 : 4)
    f.colour = STONE; ornament(f, 1.55, 20.4, s * 4.2, 1.3, 5, 61, 4)
  }
  window2(m, f)
  m.colour = TRIM
  const top = part(low, -9.45, 9.45)
  m.run([[5.5, -9.45], ...top, [5.5, 9.45]], ARCHITRAVE(26.15, 2.05))
  f.colour = STONE; brackets(f, top, 27.35, 0.36, 0.86)
  for (const s of [-1, 1]) ornament(f, -0.45, 26.78, s * 7.22, 3.9, 0.6, 71, 1)
  crown(m, f)
  // ---- the lower side parts: balustrade, saints on pedestals, scrolls that lead up to the middle
  for (const s of [-1, 1]) {
    m.colour = TRIM; f.colour = TRIM
    balustrade(m, f, s < 0 ? [0.55, -14.95] : [0.55, 9.9], s < 0 ? [0.55, -9.9] : [0.55, 14.95], 16.1, 1.75)
    for (const [u, k] of [[15.75, 0], [17.5, 5]]) {
      m.box(-0.5, 0.9, 16.1, 16.5, s * u - 0.72, s * u + 0.72); m.box(-0.36, 0.76, 16.5, 17.75, s * u - 0.58, s * u + 0.58); m.box(-0.5, 0.9, 17.75, 18.1, s * u - 0.72, s * u + 0.72, true)
      saint(f, 0.2, 18.1, s * u, 3.2, s * 0.15, k + (s > 0 ? 2 : 0))
    }
    const wing: P2[] = [[9.4, 16.1], [14.9, 16.1], [14.7, 16.7], [13.6, 17.2], [12.8, 17.9], [12.6, 18.7], [13.1, 19.3], [13.7, 19.6], [13.75, 20.1], [13.1, 20.25], [12, 20.3], [11, 20.7], [10.2, 21.4], [9.4, 22.4]], w = s > 0 ? wing : flip(wing)
    m.colour = STONE; m.face(w, 1.7, 1.1)
    const edge: P2[] = [[9.4, 22.4], [10.2, 21.4], [11, 20.7], [12, 20.3], [13.1, 20.25], [13.8, 20.15]]
    m.colour = TRIM; m.hood(s > 0 ? edge : flip(edge), 1.7, [[0, -0.35], [0.25, -0.25], [0.4, 0], [0.4, 0.18], [-1.2, 0.2]])
    f.colour = TRIM
    for (const [r, t] of [[0.95, 0.12], [0.62, 0.08], [0.3, 0.12]]) f.bar(Array.from({ length: 21 }, (_, i): P3 => [1.62, 18.35 + Math.sin((i / 20) * Math.PI * 2) * r, s * 11.35 + Math.cos((i / 20) * Math.PI * 2) * r]), () => t, 5)
    resting(f, 1.3, 20.7, s * 10.9, 2.8, s)
  }
}
/** The door in the middle, framed by grey and red marble, with the Virgin above it. */
function mainDoor(m: Carver, f: Carver) {
  const X = 2.55
  m.blocks = 0
  m.colour = WOOD; m.box(X - 0.05, X + 0.3, 0, 7.5, -1.7, 1.7)
  f.colour = IRON
  for (const z of [-1.7, 0, 1.7]) f.box(X - 0.12, X, 0, 7.5, z - 0.05, z + 0.05)
  for (let y = 0.5; y < 7.4; y += 0.55) for (const z of [-1.35, -0.95, -0.4, 0.4, 0.95, 1.35]) f.ball(X - 0.06, y, z, 0.07, 0.06, 0.06, 5, 3)
  m.colour = MARBLE
  for (const s of [-1, 1]) {
    m.box(X - 0.75, X + 0.2, 0, 8.6, s * 2.05 - 0.36, s * 2.05 + 0.36); m.box(X - 1.05, X + 0.2, 0, 3.4, s * 2.95 - 0.45, s * 2.95 + 0.45)
    m.colour = DARKM; m.box(X - 1.9, X + 0.2, 0, 3.3, s * 3.75 - 0.6, s * 3.75 + 0.6); m.box(X - 2.0, X + 0.2, 3.3, 3.6, s * 3.75 - 0.7, s * 3.75 + 0.7, true)
    column(m, f, X - 1.3, s * 3.75, 3.6, 9.35, 0.33, true, PINK)
    m.colour = MARBLE
    m.box(X - 1.2, X + 0.2, 3.4, 9.3, s * 2.9 - 0.3, s * 2.9 + 0.3)
    m.run(s < 0 ? [[X + 0.3, -4.35], [X - 1.7, -4.35], [X - 1.7, -3.1], [X - 0.8, -3.1], [X - 0.8, -1.7]] : [[X - 0.8, 1.7], [X - 0.8, 3.1], [X - 1.7, 3.1], [X - 1.7, 4.35], [X + 0.3, 4.35]], [[0.05, 9.3], [0.1, 9.75], [0.3, 9.95], [0.42, 10.2], [0.42, 10.4], [0, 10.5]])
    f.colour = TRIM; resting(f, X - 1.35, 10.45, s * 3.75, 2.9, s)
    m.box(X - 0.95, X + 0.2, 10.4, 15.2, s * 2.25 - 0.32, s * 2.25 + 0.32); m.box(X - 0.75, X + 0.2, 10.4, 14.4, s * 2.9 - 0.3, s * 2.9 + 0.3)
    f.colour = MARBLE; ornament(f, X - 0.95, 10.9, s * 2.25, 0.6, 3.8, 81, 4)
  }
  m.colour = MARBLE; m.box(X - 0.55, X + 0.25, 7.5, 8.6, -2.1, 2.1, true)
  m.hood([[-2.4, 8.6], [-1.5, 8.75], [-0.9, 9.6], [0, 10.15], [0.9, 9.6], [1.5, 8.75], [2.4, 8.6]], X - 0.1, [[0.6, -0.25], [0.95, 0], [0.95, 0.25], [0, 0.35]])
  m.colour = DARKM; m.box(X - 0.12, X + 0.2, 8.6, 15.3, -2, 2)
  m.colour = GLASS; m.lathe(X - 0.2, 9.2, 0, [[0.45, -0.55], [0.45, 0.55]], 10, 0, Math.PI * 2, 0.3)
  f.colour = STONE; glory(f, X - 0.35, 10.7, 0, 2.7, 4.6, 91)
  f.colour = TRIM; ornament(f, X - 0.6, 8.3, 0, 2.9, 1.8, 92, 1)
  // The cornice rises in a small arch over the Virgin.
  m.colour = TRIM; m.hood(arc(0, 15.6, 2.3, 1.35, Math.PI, 0, 12), 2.2, [[0, -0.5], [0.5, -0.35], [1.15, -0.05], [1.2, 0.2], [0, 0.35]])
  m.colour = STONE; m.face([...arc(0, 15.6, 2.3, 1.35, Math.PI, 0, 12)].reverse(), 1.95, 0.6)
  m.blocks = 1
}
function sideDoor(m: Carver, f: Carver, z: number, s: number) {
  const X = 1.55
  m.blocks = 0
  m.colour = WOOD; m.box(X - 0.05, X + 0.4, 0, 6, z - 1.27, z + 1.27)
  f.colour = IRON; f.box(X - 0.12, X, 0, 6, z - 0.04, z + 0.04)
  for (let y = 0.5; y < 5.9; y += 0.55) for (const o of [-1, -0.6, -0.25, 0.25, 0.6, 1]) f.ball(X - 0.06, y, z + o, 0.06, 0.055, 0.055, 5, 3)
  m.colour = MARBLE
  for (const o of [-1, 1]) {
    m.box(X - 0.4, X + 0.4, 0, 6.3, z + o * 1.5 - 0.23, z + o * 1.5 + 0.23); m.box(X - 1.05, X + 0.4, 0, 1.5, z + o * 2 - 0.3, z + o * 2 + 0.3)
    column(m, f, X - 0.72, z + o * 2, 1.5, 6.3, 0.19, true, MARBLE)
    m.box(X - 0.3, X + 0.4, 7.15, 10.1, z + o * 1.0 - 0.2, z + o * 1.0 + 0.2)
    f.colour = STONE; urn(f, X - 0.6, 7.15, z + o * 1.95, 1.7)
    f.bar([[X - 0.3, 7.3, z + o * 1.75], [X - 0.35, 7.7, z + o * 1.35], [X - 0.35, 8.5, z + o * 1.32], [X - 0.3, 9, z + o * 1.55]], () => 0.12, 5)
  }
  m.box(X - 0.4, X + 0.4, 6, 6.35, z - 1.7, z + 1.7, true)
  m.run([[X + 0.4, z - 2.35], [X - 0.85, z - 2.35], [X - 0.85, z + 2.35], [X + 0.4, z + 2.35]], [[0.05, 6.3], [0.08, 6.7], [0.3, 6.85], [0.36, 7.1], [0, 7.18]])
  m.quad([X - 0.85, 6.3, z - 2.35], [X + 0.4, 6.3, z - 2.35], [X + 0.4, 6.3, z + 2.35], [X - 0.85, 6.3, z + 2.35], 0.7)
  m.arch(X - 0.02, 7.2, z, 0.72, 2.7, 0.12, 0.35, DEEP)
  f.colour = TRIM; f.box(X - 0.45, X, 7.18, 7.6, z - 0.5, z + 0.5); saint(f, X - 0.2, 7.6, z, 2.2, 0, s > 0 ? 2 : 7)
  m.colour = MARBLE; m.face([...arc(z, 10.1, 1.45, 0.75, 0, Math.PI, 8)], X - 0.35, 0.8); m.hood(arc(z, 10.1, 1.45, 0.75, Math.PI, 0, 8), X - 0.35, [[0, -0.1], [0.3, 0], [0.32, 0.18], [-0.4, 0.22]])
  m.colour = TRIM; m.arch(X, 11.05, z, 0.66, 2.35, 0.26, 0.24, GLASS)
  grid(f, X - 0.06, z, 0.62, 11.05, 13.1, 0.24)
  f.colour = STONE; for (const o of [-1, 1]) ornament(f, X - 0.05, 11, z + o * 1.35, 0.7, 2.4, 41, 3)
  m.blocks = 1
}
/** Studs and the gap in the middle of a wooden door. */
function studs(f: Carver, x: number, half: number, high: number, step = 0.6) {
  f.colour = IRON; f.box(x - 0.05, x, 0, high, -0.05, 0.05)
  for (let y = 0.5; y < high; y += step) for (let z = step / 2; z < half * (y > high * 0.72 ? 0.6 : 0.95); z += step) for (const s of [-1, 1]) f.ball(x - 0.03, y, s * z, 0.07, 0.07, 0.07, 5, 3)
}
/** Iron bars in front of a window. */
function grid(f: Carver, x: number, z: number, half: number, y0: number, y1: number, step: number) {
  f.colour = IRON
  for (let o = -half + step / 2; o < half; o += step) f.box(x - 0.04, x, y0, y1, z + o - 0.02, z + o + 0.02)
  for (let y = y0 + step; y < y1; y += step * 1.8) f.box(x - 0.04, x, y - 0.02, y + 0.02, z - half, z + half)
}
/** The large window of the second storey. */
function window2(m: Carver, f: Carver) {
  const X = 2.45
  m.colour = TRIM; m.arch(X, 17, 0, 1.3, 5.7, 0.35, 0.35, GLASS)
  grid(f, X - 0.06, 0, 1.25, 17, 22, 0.26)
  for (const s of [-1, 1]) {
    m.box(X - 0.95, X, 16.1, 17.9, s * 2.3 - 0.62, s * 2.3 + 0.62)
    for (const o of [2.0, 2.62]) column(m, f, X - 0.6, s * o, 17.9, 22.6, 0.17, true)
    f.colour = TRIM; resting(f, X - 0.9, 23.6, s * 1.9, 1.7, s)
  }
  m.run([[X + 0.2, -3], [X - 0.75, -3], [X - 0.75, -1.65], [X - 0.4, -1.65], [X - 0.4, 1.65], [X - 0.75, 1.65], [X - 0.75, 3], [X + 0.2, 3]], [[0.05, 22.6], [0.05, 23], [0.3, 23.2], [0.36, 23.45], [0, 23.55]])
  m.hood(arc(0, 22.7, 1.75, 1.3, Math.PI, 0, 10), X - 0.1, [[0, -0.2], [0.55, -0.05], [0.65, 0.2], [0, 0.3]])
  f.colour = STONE; glory(f, X - 0.4, 23.5, 0, 3.4, 2.4, 95); ornament(f, X - 0.3, 23.6, 0, 6.2, 2, 96, 1)
}
/** Above the second storey: the great shell, the curved top and half arches at the sides. */
function crown(m: Carver, f: Carver) {
  const Y = 28.2, R = 4.7, X = 0.75
  // The shell is hollow: a quarter of a ball with flutes.
  m.colour = STONE; m.blocks = 0
  const N = 32, K = 7, s = m.pos.length / 3, A = new THREE.Vector3()
  for (let k = 0; k <= K; k++) for (let j = 0; j <= N; j++) {
    const t = (k / K) * Math.PI * 0.5, a = (j / N) * Math.PI, w = 1 + 0.03 * Math.cos(j * Math.PI) * (1 - k / K), p = Math.cos(t) * R * w
    A.set(-Math.sin(t), -Math.cos(t) * Math.sin(a), -Math.cos(t) * Math.cos(a)).normalize()
    m.v(X + 0.15 + Math.sin(t) * 2.9, Y + Math.sin(a) * p, Math.cos(a) * p, A.x, A.y, A.z, (j % 2 ? 0.86 : 1) * (0.94 - 0.16 * (1 - Math.sin(a)) * 0))
    if (k < K && j < N) { const q = s + k * (N + 1) + j; m.idx.push(q, q + N + 2, q + N + 1, q, q + 1, q + N + 2) }
  }
  m.blocks = 1
  m.colour = TRIM; m.hood(arc(0, Y, R, R, Math.PI, 0, 28), X, [[-0.3, -0.02], [0.45, 0], [0.5, 0.12], [0.38, 0.2], [0.38, 0.4], [0.5, 0.48], [0.45, 0.65], [0, 0.72]])
  m.colour = STONE
  const side: P2[] = [[5.42, Y], [7, Y + 0.2], [7, 30.5], [6.2, 30.7], [5.55, 31.3], [5.05, 32.4], [4.85, 33.7], [4.95, 34.7], [5.3, 35.3]], top = arc(0, 34.35, 5.55, 2.35, 0.42, Math.PI - 0.42, 16)
  const inner = arc(0, Y, R + 0.6, R + 0.6, Math.PI, 0, 24)
  m.face([...side, ...top, ...flip(side), ...inner], X, 2.6)
  m.colour = TRIM
  const edge: P2[] = [[-6.2, 35.05], [-5.75, 35.2], ...top.slice().reverse(), [5.75, 35.2], [6.2, 35.05]]
  m.hood(edge, X, [[0, -0.75], [0.15, -0.6], [0.2, -0.3], [0.55, -0.15], [0.62, 0.05], [1.0, 0.12], [1.05, 0.38], [-2.7, 0.5]])
  for (const q of [1, -1]) {
    const l: P2[] = side.slice(2)
    m.hood(q > 0 ? l.slice().reverse() : l.map(([z, y]): P2 => [-z, y]), X, [[0, -0.32], [0.22, -0.22], [0.3, 0], [0, 0.05]])
  }
  f.colour = TRIM
  f.bar(Array.from({ length: 25 }, (_, i): P3 => [X - 0.2, 34.25 + Math.sin((i / 24) * Math.PI * 2) * 1.45, Math.cos((i / 24) * Math.PI * 2) * 1.05]), () => 0.17, 6)
  m.colour = TRIM; m.place(X - 0.08, 34.25, 0, 0, () => m.ball(0, 0, 0, 0.18, 1.35, 0.95, 14, 8))
  f.colour = STONE; ornament(f, X - 0.25, 33.2, 0, 1.5, 2.1, 101, 2)
  for (const q of [-1, 1]) { f.place(X - 0.25, 33.1, q * 2.6, 0, () => resting(f, 0, 0, 0, 2.5, q)); ornament(f, X - 0.05, 32.9, q * 3.5, 1.8, 1.2, 102, 1) }
  f.colour = TRIM; glory(f, X + 2.2, 28.7, 0, 3.6, 4.1, 103)
  // The iron cross.
  m.colour = IRON; m.box(X + 0.6, X + 0.7, 36.9, 39, -0.05, 0.05); m.box(X + 0.6, X + 0.7, 38.2, 38.3, -0.6, 0.6, true)
  for (const q of [-1, 1]) {
    const curve = arc(5.3, 28.3, 4.35, 2.95, 0, Math.PI / 2, 10), body: P2[] = [[5.3, 28.2], [9.65, 28.2], ...curve.slice(1)]
    m.colour = STONE; m.face(q > 0 ? body : flip(body), -0.3, 3.4)
    m.colour = TRIM; m.hood(q > 0 ? curve.slice().reverse() : curve.map(([z, y]): P2 => [-z, y]), -0.3, [[0, -0.45], [0.2, -0.35], [0.3, -0.1], [0.75, 0], [0.8, 0.24], [-3.4, 0.32]])
    f.colour = STONE; ornament(f, -0.3, 28.5, q * 6.9, 2.6, 1.5, 111, 1)
    f.colour = TRIM; resting(f, 0.4, 30.9, q * 7.1, 3, -q); resting(f, 1.2, 30.7, q * 8.1, 2.2, q); urn(f, 1.4, 28.3, q * 10, 2.6); urn(f, 1.6, 31.1, q * 6.2, 2.2)
  }
}

/** The low parts beside the front, each with a round corner, a saint and a blue dome behind. */
function wings(m: Carver, f: Carver) {
  for (const s of [-1, 1]) {
    const z = s * (s < 0 ? 22.1 : 21.4), end = s < 0 ? -27 : 24
    m.colour = STONE
    const wall: P2[] = s < 0 ? [[2, -27.2], [0.55, -27], [0.55, -18.1]] : [[0.55, 18.1], [0.55, 24], [3, 24.4]]
    m.run(wall, [[0.25, 0], [0.25, 1], [0.05, 1.15], [0, 1.2], [0, 8.6]])
    m.lathe(0.5, 0, z, [[1.75, 0], [1.75, 1], [1.5, 1.2], [1.5, 8.6]], 18, Math.PI / 2, Math.PI)
    m.colour = TRIM
    m.run(wall, [[0.08, 8.6], [0.1, 9.1], [0.35, 9.35], [0.55, 9.5], [0.6, 9.8], [0, 9.9]])
    m.lathe(0.5, 0, z, [[1.58, 8.6], [1.6, 9.1], [1.85, 9.35], [2.05, 9.5], [2.1, 9.8], [0, 9.92]], 18, Math.PI / 2, Math.PI)
    for (const u of s < 0 ? [-18.55, -20.6, -24.7] : [18.55, 23.6]) { m.box(0.3, 0.6, 1.2, 8.6, u - 0.3, u + 0.3); f.colour = TRIM; ornament(f, 0.3, 7.7, u, 0.6, 0.8, 5, 1) }
    f.colour = TRIM
    balustrade(m, f, s < 0 ? [0.6, z + 1.6] : [0.6, 18.4], s < 0 ? [0.6, -18.4] : [0.6, z - 1.6], 9.9, 1.35)
    balustrade(m, f, s < 0 ? [0.6, end] : [0.6, z + 1.6], s < 0 ? [0.6, z - 1.6] : [0.6, end], 9.9, 1.35)
    m.lathe(0.2, 9.9, z, [[1.15, 0], [1.15, 0.25], [0.95, 0.35], [0.95, 1.3], [1.15, 1.45], [1.15, 1.65], [0, 1.7]], 14)
    saint(f, 0.2, 11.6, z, 3, 0, s < 0 ? 4 : 7)
    m.colour = STONE; m.arch(-0.98, 3.7, z, 0.62, 3, 0.16, 0.12, DEEP); f.box(-1.35, -0.9, 3.3, 3.7, z - 0.6, z + 0.6, true); saint(f, -1.08, 3.7, z, 2.5, 0, 1)
    f.colour = STONE; ornament(f, -1.02, 6.9, z, 1.9, 1, 7, 1)
    const w = s < 0 ? -19.6 : 19.6
    m.colour = TRIM; m.arch(0.5, 3.6, w, 0.42, 1.9, 0.2, 0.16, GLASS); grid(f, 0.44, w, 0.4, 3.6, 5.3, 0.2); m.box(0.2, 0.6, 5.7, 5.9, w - 0.85, w + 0.85, true)
    // Eight-sided room with a dome of blue and white tiles.
    const x = 5.2, c = s * (s < 0 ? 21.8 : 20.6), r = 4.1
    m.colour = STONE; m.lathe(x, 8, c, [[r, 0], [r, 7.2]], 8, Math.PI / 8, Math.PI * 2, 1, true)
    m.colour = TRIM; m.lathe(x, 15.2, c, [[r + 0.05, 0], [r + 0.15, 0.3], [r + 0.5, 0.6], [r + 0.55, 0.9], [r, 1]], 8, Math.PI / 8, Math.PI * 2, 1, true)
    m.arch(x - r * 0.924, 10.6, c, 0.65, 3, 0.22, 0.12, GLASS); grid(f, x - r * 0.924 - 0.06, c, 0.62, 10.6, 13.2, 0.24)
    tiledDome(m, x, 16.1, c, r + 0.1, 2.7)
    m.colour = TRIM; m.lathe(x, 18.7, c, [[0.35, 0], [0.4, 0.2], [0.18, 0.4], [0.3, 0.8], [0.1, 1.1], [0.16, 1.4], [0, 2.1]], 8)
  }
}
/** Rows of blue glazed tiles with white ribs on the eight edges. */
function tiledDome(m: Carver, x: number, y: number, z: number, r: number, h: number) {
  const N = 9, at = (k: number) => [Math.cos((k / N) * Math.PI * 0.5) * r, Math.sin((k / N) * Math.PI * 0.5) * h]
  for (let k = 0; k < N; k++) for (let e = 0; e < 8; e++) for (let c = 0; c < 6; c++) {
    const a = Math.PI / 8 + (e / 8) * Math.PI * 2, b = a + Math.PI / 4, [r0, h0] = at(k), [r1, h1] = at(k + 1), p = (q: number, t: number, v: number): P3 => [x + (Math.cos(a) * (1 - t) + Math.cos(b) * t) * q, y + v, z - (Math.sin(a) * (1 - t) + Math.sin(b) * t) * q]
    m.colour = (c + k) % 2 ? BLUE : '#6c86b3'; m.dim = 0.92 + ((k * 7 + e * 3 + c * 5) % 5) * 0.035
    m.quad(p(r0, c / 6, h0), p(r0, (c + 1) / 6, h0), p(r1, (c + 1) / 6, h1), p(r1, c / 6, h1))
  }
  m.dim = 1; m.colour = RIB
  for (let e = 0; e < 8; e++) { const a = Math.PI / 8 + (e / 8) * Math.PI * 2; m.bar(Array.from({ length: N + 1 }, (_, k): P3 => { const [q, v] = at(k); return [x + Math.cos(a) * q, y + v, z - Math.sin(a) * q] }), () => Math.min(0.2, r * 0.028 + 0.05), 5) }
  m.colour = TRIM
}

// ---------------------------------------------------------------- the body behind the front

/** A tiled roof with two slopes. The ridge runs along x, or along z if turned. */
function gable(m: Carver, x0: number, x1: number, z0: number, z1: number, y: number, h: number, along: 'x' | 'z', over = 0.4) {
  m.colour = TILE; m.blocks = 2
  if (along === 'x') { const c = (z0 + z1) / 2; m.quad([x0, y, z1 + over], [x1, y, z1 + over], [x1, y + h, c], [x0, y + h, c]); m.quad([x1, y, z0 - over], [x0, y, z0 - over], [x0, y + h, c], [x1, y + h, c]) }
  else { const c = (x0 + x1) / 2; m.quad([x1 + over, y, z1], [x1 + over, y, z0], [c, y + h, z0], [c, y + h, z1]); m.quad([x0 - over, y, z0], [x0 - over, y, z1], [c, y + h, z1], [c, y + h, z0]) }
  m.blocks = 1
}
/** Tiles that fall from one edge to the other. */
function lean(m: Carver, a: P2, b: P2, y0: number, c: P2, d: P2, y1: number) { m.colour = TILE; m.blocks = 2; m.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [c[0], y1, c[1]], [d[0], y1, d[1]]); m.blocks = 1 }
const CORNICE = (y: number, k = 1): P2[] => [[-0.6, y], [0.05 * k, y], [0.1 * k, y + 0.3 * k], [0.35 * k, y + 0.5 * k], [0.55 * k, y + 0.65 * k], [0.6 * k, y + 0.95 * k], [0, y + 1.0 * k]]
/** A block with walls, a cornice and no roof. Corners from the north-west, seen from above. */
const around = (x0: number, x1: number, z0: number, z1: number): P2[] => [[x0, z0], [x0, z1], [x1, z1], [x1, z0]]
function pinnacle(m: Carver, x: number, z: number, y: number, h: number, w = 0.55) { m.box(x - w, x + w, y, y + h * 0.35, z - w, z + w); m.lathe(x, y + h * 0.35, z, [[w * 1.5, 0], [w * 1.2, 0.15], [0.12, h * 0.55], [0.22, h * 0.6], [0, h * 0.65]], 4, Math.PI / 4, Math.PI * 2, 1, true) }

function body(m: Carver, f: Carver, ring: P2[]) {
  const W = 12.4, N0 = -7.9, N1 = 6.3
  // ---- chapels: the real outline, with pillars, small windows and a parapet
  const own = (x: number, z: number) => x < 3.5 && z > -27.5 && z < 24.6 || x > 34 && x < 48.4 && z > 19 || z < -30 && x > 35 && x < 53 || Math.abs(x - TOWER.x) < 10 && Math.abs(z - TOWER.z) < 9.7 || x > 77 && z > 2
  ring.forEach(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length], l = Math.hypot(bx - ax, bz - az)
    if (l < 0.05 || own((ax + bx) / 2, (az + bz) / 2)) return
    const p: P2[] = [[ax, az], [bx, bz]]
    m.colour = OLD; m.run(p, [[0.22, 0], [0.22, 1.1], [0, 1.3], [0, W - 1]])
    m.colour = TRIM; m.run(p, [[0.06, 5.9], [0.2, 6], [0.2, 6.25], [0, 6.35]]); m.run(p, CORNICE(W - 1))
    m.run(p, [[0.1, W], [0.1, W + 0.9], [-0.4, W + 0.9]])
    if (l > 5) both(m, f, ax, 0, az, Math.atan2(bx - ax, bz - az), () => {
      const n = Math.max(1, Math.round(l / 6.2))
      for (let k = 0; k <= n; k++) { const s = Math.min(l - 0.5, Math.max(0.5, (k / n) * l)); m.colour = STONE; m.box(-0.55, 0.1, 0, W - 0.7, s - 0.5, s + 0.5); m.box(-0.75, 0.1, 0, 1.5, s - 0.7, s + 0.7); if (n > 1 || k) pinnacle(m, -0.1, s, W + 0.4, 3.2, 0.4) }
      for (let k = 0; k < n; k++) { const s = ((k + 0.5) / n) * l; m.colour = TRIM; m.arch(0, 7.4, s, 0.55, 2.7, 0.24, 0.2, GLASS); grid(f, -0.06, s, 0.52, 7.4, 9.7, 0.22) }
    })
  })
  m.colour = STONE; m.run([[3.6, -27.2], [3.6, 24.4]], [[0, 8], [0, W]]); m.colour = TILE; m.blocks = 2
  // The flat part of the roof stays inside the pieces that stand out of it.
  m.floor(ring.map(([x, z]): P2 => { const d = Math.hypot(x - 79.4, z - 12); return d < 13 && x > 70 ? [79.4 + (x - 79.4) * Math.min(1, 7.8 / d), 12 + (z - 12) * Math.min(1, 7.8 / d)] : [Math.max(3.6, x), x > 33 && x < 49 ? Math.min(20, Math.max(-32.5, z)) : Math.max(-32.5, z)] }), W + 0.02); m.blocks = 1
  // ---- roofs between the front and the nave, and the great blue dome
  for (const s of [-1, 1]) { lean(m, s < 0 ? [15.5, -17.5] : [3.5, 16.8], s < 0 ? [3.5, -17.5] : [15.5, 16.8], 13, s < 0 ? [3.5, -8.4] : [15.5, 7.4], s < 0 ? [15.5, -8.4] : [3.5, 7.4], 16.4) }
  m.colour = STONE; m.run([...around(3.5, 15.5, -17.5, 16.8)], [[0, W], [0, 13]], true)
  m.run(around(4, 15.5, -8.4, 7.4), [[0, W], [0, 16.6]], true); m.colour = TILE; m.blocks = 2; m.floor(around(4, 15.5, -8.4, 7.4), 16.6); m.blocks = 1
  // It stands close behind the front, so from the square you cannot see it.
  const D = 9.7, R = 6.2
  m.colour = STONE; m.lathe(D, 16.6, -0.7, [[R, 0], [R, 4.6]], 8, Math.PI / 8, Math.PI * 2, 1, true)
  m.colour = TRIM; m.lathe(D, 21.2, -0.7, [[R, 0], [R + 0.1, 0.3], [R + 0.4, 0.55], [R + 0.45, 0.85], [R - 0.1, 0.95]], 8, Math.PI / 8, Math.PI * 2, 1, true)
  tiledDome(m, D, 22.1, -0.7, R, 4.3)
  m.lathe(D, 26.3, -0.7, [[0.6, 0], [0.7, 0.3], [0.3, 0.6], [0.5, 1.2], [0.15, 1.7], [0.25, 2], [0, 2.8]], 8)
  // ---- the high nave, the crossing arms and the choir
  const high = 23.2
  m.colour = STONE
  m.run(around(15.5, 33.8, N0, N1), [[0, W], [0, high]], true); m.run(around(33.8, 46.6, -23, 20.6), [[0, 0], [0, high]], true)
  const apse: P2[] = arc(60.2, -0.8, 7.1, 7.1, Math.PI / 2, -Math.PI / 2, 7).map(([x, z]): P2 => [x, z]), choir: P2[] = [[46.6, N0], [46.6, N1], ...apse]
  m.run(choir, [[0, W], [0, high]], true)
  m.colour = TRIM
  for (const p of [around(15.5, 33.8, N0, N1), around(33.8, 46.6, -23, 20.6), choir]) m.run(p, [...CORNICE(high - 0.9), [0.1, high + 0.1], [0.1, high + 0.8], [-0.3, high + 0.8]], true)
  gable(m, 15.5, 60.2, N0, N1, high + 0.1, 3.7, 'x', 0); gable(m, 33.8, 46.6, -23, 20.6, high + 0.1, 3.7, 'z', 0)
  m.colour = TILE; m.blocks = 2
  for (let i = 0; i + 1 < apse.length; i++) m.quad([apse[i][0], high + 0.1, apse[i][1]], [apse[i + 1][0], high + 0.1, apse[i + 1][1]], [60.2, high + 3.8, -0.8], [60.2, high + 3.8, -0.8])
  m.blocks = 1; m.colour = STONE
  for (const [z, s] of [[-23, -1], [20.6, 1]]) m.quad([s > 0 ? 33.8 : 46.6, high, z], [s > 0 ? 46.6 : 33.8, high, z], [40.2, high + 3.8, z], [40.2, high + 3.8, z])
  // Pointed windows high in the nave and the choir.
  for (const x of [19.6, 26.2, 31.6, 51.2, 57.2]) for (const s of [-1, 1]) m.place(x, 0, s < 0 ? N0 : N1, s < 0 ? -Math.PI / 2 : Math.PI / 2, () => { m.colour = TRIM; m.arch(0, 18, 0, 0.8, 4, 0.22, 0.16, GLASS, true) })
  // ---- aisles, buttresses and flying arches
  for (const s of [-1, 1]) {
    const i = s < 0 ? N0 : N1, o = s < 0 ? -14.6 : 13.4
    for (const [a, b] of [[15.5, 33.8], [46.6, 60.2]]) {
      m.colour = STONE; m.run(s < 0 ? [[b, o], [a, o]] : [[a, o], [b, o]], [[0, W], [0, 15]].map(([q, y]): P2 => [q, y]))
      lean(m, s < 0 ? [b, o - 0.3] : [a, o + 0.3], s < 0 ? [a, o - 0.3] : [b, o + 0.3], 15, s < 0 ? [a, i] : [b, i], s < 0 ? [b, i] : [a, i], 17.4)
    }
    for (const x of [16.3, 22.9, 29.4, 48.4, 54.6]) flying(m, x, o, i, s)
    for (const [a, b] of [[16.9, 22.3], [23.5, 28.8]]) lean(m, s < 0 ? [b, -20.6] : [a, 20.4], s < 0 ? [a, -20.6] : [b, 20.4], W + 0.3, s < 0 ? [a, -14.7] : [b, 13.5], s < 0 ? [b, -14.7] : [a, 13.5], W + 2)
  }
  // ---- the ring of chapels behind the choir
  const N = 7
  for (let k = 0; k < N; k++) {
    const a0 = Math.PI / 2 - (k / N) * Math.PI, a1 = Math.PI / 2 - ((k + 1) / N) * Math.PI, p = (r: number, a: number): P2 => [60.2 + Math.cos(a) * r, -0.8 + Math.sin(a) * r]
    m.colour = STONE; m.run([p(14, a0), p(14, a1)], [[0, W], [0, 14.7]]); lean(m, p(14.3, a0), p(14.3, a1), 14.7, p(7, a1), p(7, a0), 17.2)
    if (k) m.place(60.2, 0, -0.8, -a0, () => { m.colour = STONE; m.box(12.6, 14.6, W, 19, -0.5, 0.5); pinnacle(m, 13.9, 0, 19, 3.4); m.colour = STONE; for (let i = 0; i < 6; i++) { const t0 = i / 6, t1 = (i + 1) / 6, y = (t: number) => 16.4 + Math.sin(t * Math.PI * 0.5) * 3.6, x = (t: number) => 12.7 - t * 5.7; m.quad([x(t0), y(t0), 0.35], [x(t0), y(t0) + 1.1, 0.35], [x(t1), y(t1) + 1.1, 0.35], [x(t1), y(t1), 0.35]); m.quad([x(t1), y(t1), -0.35], [x(t1), y(t1) + 1.1, -0.35], [x(t0), y(t0) + 1.1, -0.35], [x(t0), y(t0), -0.35]); m.quad([x(t0), y(t0) + 1.1, -0.35], [x(t1), y(t1) + 1.1, -0.35], [x(t1), y(t1) + 1.1, 0.35], [x(t0), y(t0) + 1.1, 0.35]) } })
    m.place(...((): [number, number, number, number] => { const a = (a0 + a1) / 2; return [60.2 + Math.cos(a) * 7.0, 0, -0.8 + Math.sin(a) * 7.0, -a + Math.PI] })(), () => { m.colour = TRIM; m.arch(0, 18, 0, 0.75, 4, 0.2, 0.16, GLASS, true) })
  }
  // The small oval chapel of the Junterones on the south side.
  m.colour = STONE; m.lathe(25.3, W, 22.3, [[3.1, 0], [3.1, 1.6]], 16, 0, Math.PI * 2, 1.4); m.colour = TILE; m.lathe(25.3, W + 1.6, 22.3, [[3.4, 0], [2.7, 0.9], [1.1, 1.6], [0, 1.8]], 16, 0, Math.PI * 2, 1.4)
  south(m, f); north(m, f); velez(m, f)
}
/** A pillar on the outer wall and an arch that holds the nave. */
function flying(m: Carver, x: number, outer: number, inner: number, s: number) {
  m.colour = STONE; m.box(x - 0.6, x + 0.6, 12.4, 19.4, Math.min(outer, outer + s * 2.2), Math.max(outer, outer + s * 2.2)); pinnacle(m, x, outer + s * 1.1, 19.4, 3.8)
  const l = Math.abs(outer - inner)
  for (let i = 0; i < 7; i++) {
    const t0 = i / 7, t1 = (i + 1) / 7, y = (t: number) => 16.8 + Math.sin(t * Math.PI * 0.5) * 3.6, z = (t: number) => outer - s * t * l, q = (t: number, d: number, o: number): P3 => [x + o, y(t) + d, z(t)]
    m.quad(q(t0, 0, -0.35), q(t1, 0, -0.35), q(t1, 1.2, -0.35), q(t0, 1.2, -0.35)); m.quad(q(t1, 0, 0.35), q(t0, 0, 0.35), q(t0, 1.2, 0.35), q(t1, 1.2, 0.35)); m.quad(q(t0, 1.2, -0.35), q(t1, 1.2, -0.35), q(t1, 1.2, 0.35), q(t0, 1.2, 0.35))
  }
}
/** The Gothic door of the Apostles in the south. */
function south(m: Carver, f: Carver) {
  both(m, f, 40.6, 0, 20.7, Math.PI / 2, () => {
    for (const s of [-1, 1]) {
      m.colour = STONE; m.box(-3.6, 0.2, 0, 20, s * 5.4 - 1.5, s * 5.4 + 1.5); m.colour = TRIM; m.run([[0.2, s * 5.4 - 1.5], [-3.6, s * 5.4 - 1.5], [-3.6, s * 5.4 + 1.5], [0.2, s * 5.4 + 1.5]], CORNICE(20)); m.colour = STONE
      for (const z of [-0.9, 0.9]) pinnacle(m, -2.8, s * 5.4 + z, 21, 4.4)
      f.colour = TRIM; for (const [z, k] of [[3.05, 0], [3.55, 1]]) saint(f, -0.5 - k * 0.5, 2.4, s * z, 2.1, -s * 0.6, k + 2)
      m.colour = OLD; m.box(-1.5, 0, 0, 2.3, s * 3.3 - 0.75, s * 3.3 + 0.75)
    }
    m.colour = OLD; m.box(-0.35, 0.1, 0, 15, -3.95, 3.95)
    for (let i = 0; i < 5; i++) { m.colour = i % 2 ? STONE : TRIM; m.arch(-0.4, 0, 0, 1.6 + i * 0.44, 7.2 + i * 0.95, 0.44, 0.15 + i * 0.28, i ? null : WOOD, true) }
    studs(f, -0.43, 1.6, 6.9)
    f.colour = TRIM; for (let i = 0; i < 14; i++) { const [u, v] = gothic((i + 0.5) / 14); saint(f, -0.95, 5.2 + v * 2.9, u * 2.9, 0.85, 0, i) }
    m.colour = MARBLE; m.box(-0.75, -0.2, 11.6, 13.8, -0.95, 0.95); f.colour = TRIM; ornament(f, -0.75, 11.7, 0, 1.7, 2, 9, 1)
    m.colour = TRIM; m.run([[0, -3.95], [-0.35, -3.95], [-0.35, 3.95], [0, 3.95]], CORNICE(15)); m.arch(-0.02, 16.4, 0, 1.3, 5.2, 0.35, 0.3, GLASS, true); grid(f, -0.1, 0, 1.2, 16.4, 20, 0.4)
  })
}
/** The Renaissance door of the Chains in the north, towards the Plaza de la Cruz. */
function north(m: Carver, f: Carver) {
  m.colour = OLD; m.run([[52.4, -23], [52.4, -33], [36.1, -33], [36.1, -23]], [[0.2, 0], [0.2, 1.2], [0, 1.4], [0, 15]])
  m.colour = TRIM; m.run([[52.4, -23], [52.4, -33], [36.1, -33], [36.1, -23]], [...CORNICE(15), [0.1, 16], [0.1, 16.9], [-0.4, 16.9]]); gable(m, 36.1, 52.4, -33, -23, 16, 2.4, 'x', 0)
  both(m, f, 43.6, 0, -33, -Math.PI / 2, () => {
    m.colour = STONE; m.box(-0.9, 0.1, 0, 9.2, -4.6, 4.6)
    m.colour = TRIM; m.arch(-0.9, 0, 0, 1.75, 6, 0.4, 0.2, WOOD); studs(f, -0.93, 1.75, 5.8)
    for (const s of [-1, 1]) {
      for (const z of [2.7, 4.1]) { m.colour = STONE; m.box(-1.9, -0.8, 0, 2, s * z - 0.45, s * z + 0.45); column(m, f, -1.4, s * z, 2, 8.6, 0.32) }
      f.colour = TRIM; saint(f, -1.15, 2.6, s * 3.4, 2, 0, 3); saint(f, -1.15, 5.6, s * 3.4, 1.9, 0, 5)
      for (const z of [2.7]) column(m, f, -0.9, s * z, 10.4, 14.4, 0.26)
      urn(f, -1.2, 10.4, s * 4.2, 2.4); ornament(f, -0.35, 11, s * 3.6, 1.2, 2.6, 14, 2)
    }
    m.colour = TRIM; m.run([[0, -4.7], [-1.75, -4.7], [-1.75, 4.7], [0, 4.7]], ARCHITRAVE(8.6, 1.75)); m.colour = STONE; m.box(-0.4, 0.1, 10.3, 14.4, -3.1, 3.1)
    m.colour = TRIM; m.arch(-0.42, 10.7, 0, 1.2, 3.3, 0.3, 0.2, DEEP); f.colour = TRIM; glory(f, -0.7, 10.8, 0, 1.9, 3, 17)
    m.run([[0, -3.2], [-1.15, -3.2], [-1.15, 3.2], [0, 3.2]], CORNICE(14.4)); m.colour = STONE; m.face([[-3.4, 15.4], [3.4, 15.4], [0, 17.3]], -0.9, 1)
    m.colour = TRIM; m.hood([[-3.8, 15.3], [0, 17.45], [3.8, 15.3]], -0.9, [[0, -0.2], [0.4, 0], [0.45, 0.25], [-0.9, 0.3]]); f.colour = TRIM; ornament(f, -0.95, 15.5, 0, 2.4, 1.2, 18, 1)
  })
}
/** The chapel of the Vélez family: ten sides, with the famous stone chain around it. */
function velez(m: Carver, f: Carver) {
  const x = 79.4, z = 12, r = 8.8, H = 18.6, corner = (k: number): P2 => { const a = -0.4 - (k / 10) * Math.PI * 2; return [x + Math.cos(a) * r, z - Math.sin(a) * r] }
  const ring = Array.from({ length: 10 }, (_, k) => corner(k)).reverse()
  m.colour = STONE; m.run(ring, [[0.35, 0], [0.35, 1.3], [0, 1.6], [0, H - 1]], true)
  m.colour = TRIM; m.run(ring, [...CORNICE(H - 1, 1.1), [0.1, H + 0.2], [0.1, H + 1], [-0.4, H + 1]], true)
  m.run(ring, [[0.05, 11.2], [0.3, 11.35], [0.3, 11.7], [0, 11.8]], true)
  m.colour = TILE; m.blocks = 2; m.lathe(x, H + 0.2, z, [[r, 0], [0, 2.6]], 10, -0.4, Math.PI * 2, 1, true); m.blocks = 1
  // Where it meets the chapels.
  m.colour = OLD; m.box(77.2, 79, 0, 13.4, 19.8, 21.8); m.box(84.6, 86.6, 0, 13.4, 3.6, 6.2)
  for (let k = 0; k < 10; k++) {
    const [ax, az] = ring[k], [bx, bz] = ring[(k + 1) % 10], l = Math.hypot(bx - ax, bz - az), out = Math.atan2(az - z, ax - x)
    m.colour = STONE; m.place(ax, 0, az, -out, () => { m.lathe(0, 0, 0, [[0.75, 0], [0.75, 1.4], [0.5, 1.7], [0.5, H + 0.8]], 8); m.colour = TRIM; m.lathe(0, H + 0.8, 0, [[0.7, 0], [0.6, 0.3], [0.14, 2.6], [0.25, 2.8], [0, 3.2]], 6) })
    m.place(ax, 0, az, Math.atan2(bx - ax, bz - az), () => {
      if (k % 2 === 0) { m.colour = TRIM; m.arch(0, 12.3, l / 2, 0.7, 4.2, 0.24, 0.2, GLASS, true) }
      m.colour = STONE; m.box(-0.35, 0, 13, 15.6, l / 2 - (k % 2 ? 0.95 : 0), l / 2 + (k % 2 ? 0.95 : 0))
    })
    f.place(ax, 0, az, Math.atan2(bx - ax, bz - az), () => {
      if (k % 2) { f.colour = TRIM; ornament(f, -0.35, 13.1, l / 2, 1.7, 2.3, 23, 1); for (const s of [-1, 1]) saint(f, -0.4, 12.4, l / 2 + s * 1.4, 2.5, 0, 2) }
      // Links of the chain, one lying flat and one standing up.
      const n = Math.floor(l / 0.72)
      f.colour = STONE
      for (let i = 0; i < n; i++) { const s = ((i + 0.5) / n) * l; f.bar(Array.from({ length: 11 }, (_, j): P3 => { const a = (j / 10) * Math.PI * 2, u = Math.cos(a) * 0.46, v = Math.sin(a) * 0.24; return i % 2 ? [-0.24 + v, 9.6, s + u] : [-0.24, 9.6 + v, s + u] }), () => 0.09, 5) }
    })
  }
}

// ---------------------------------------------------------------- the tower

/** Five bodies, 93 m to the top of the lantern. Four small rooms with pyramids stand at the corners below the bells. */
function tower(m: Carver, f: Carver) {
  const four = (draw: (i: number) => void) => { for (let i = 0; i < 4; i++) for (const c of [m]) c.place(0, 0, 0, (i * Math.PI) / 2, () => f.place(0, 0, 0, (i * Math.PI) / 2, () => draw(i))) }
  const block = (r: number, y0: number, y1: number, colour: string) => { m.colour = colour; m.run(around(-r, r, -r, r), [[0, y0], [0, y1]], true) }
  const ledge = (r: number, y: number, k: number) => { m.colour = OLD; m.run(around(-r, r, -r, r), CORNICE(y, k), true); m.floor([[-r, -r], [-r, r], [r, r], [r, -r]], y + k) }
  block(9.2, 0, 28.4, OLD); m.colour = OLD; m.run(around(-9.2, 9.2, -9.2, 9.2), [[0.5, 0], [0.5, 1.6], [0.15, 1.9], [0, 2]], true); ledge(9.3, 28.2, 1.5)
  m.run(around(-9.2, 9.2, -9.2, 9.2), [[0.05, 13.6], [0.35, 13.9], [0.4, 14.3], [0, 14.4]], true)
  block(8.85, 29.7, 46.2, GOLD); ledge(8.9, 45.9, 1.5)
  four(i => {
    // First body: pillars covered with carvings, and a window with a round top.
    for (const s of [-1, 1]) for (const z of [8.3, 5.6]) { m.colour = OLD; m.box(-9.5, -9.1, 2, 13.6, s * z - 0.55, s * z + 0.55); m.box(-9.5, -9.1, 14.4, 28.2, s * z - 0.55, s * z + 0.55); f.colour = OLD; ornament(f, -9.5, 2.8, s * z, 0.8, 10, 201, 9); ornament(f, -9.5, 15.2, s * z, 0.8, 12, 202, 10) }
    m.colour = TRIM; m.arch(-9.22, 16.6, 0, 1.5, 6, 0.4, 0.3, GLASS); m.box(-9.6, -9.1, 16.6, 22, -0.12, 0.12); m.box(-10, -9.1, 23, 23.5, -2.6, 2.6, true); m.colour = OLD; m.face(arc(0, 23.5, 2.4, 1.3, 0, Math.PI, 8), -9.7, 0.6)
    m.colour = TRIM; m.arch(-9.22, 5.2, 0, 0.9, 4, 0.35, 0.25, GLASS); f.colour = OLD; ornament(f, -9.25, 24.9, 0, 5, 2.4, 203, 1); ornament(f, -9.25, 10.6, 0, 5.4, 2.2, 204, 1)
    // Second body: flat pillars in pairs, small niches, and on the west side the clock above a double window.
    for (const s of [-1, 1]) {
      for (const z of [8.1, 5.3]) { m.colour = TRIM; m.box(-9.15, -8.8, 29.7, 44.4, s * z - 0.5, s * z + 0.5); m.box(-9.3, -8.8, 44.4, 45.9, s * z - 0.65, s * z + 0.65); m.box(-9.3, -8.8, 29.7, 31.2, s * z - 0.65, s * z + 0.65); f.colour = TRIM; ornament(f, -9.3, 44.5, s * z, 1.1, 1.2, 205, 1) }
      m.colour = TRIM; m.arch(-8.87, 36.4, s * 6.7, 0.42, 3.2, 0.14, 0.12, OLD); m.arch(-8.87, 40.9, s * 6.7, 0.24, 1.1, 0.14, 0.12, DEEP)
    }
    m.colour = TRIM
    for (const s of [-1, 1]) { m.arch(-8.88, 32.2, s * 0.78, 0.56, 5, 0.16, 0.16, DEEP); m.box(-9.25, -8.8, 31.2, 38.4, s * 1.85 - 0.26, s * 1.85 + 0.26) }
    m.box(-9.6, -8.8, 38.4, 39, -2.5, 2.5, true); m.box(-9.7, -8.8, 31, 31.35, -2.2, 2.2, true); f.colour = TRIM; balustrade(m, f, [-9.45, -2], [-9.45, 2], 31.35, 1.1, 0.24)
    if (i === 0) {
      m.colour = TRIM; m.box(-9.15, -8.8, 39, 41.4, -2, 2); f.colour = TRIM; ornament(f, -9.2, 39.1, 0, 5, 3.4, 207, 2)
      m.colour = '#f4f3ee'; m.blocks = 0; m.place(-9.3, 43.3, 0, 0, () => m.ball(0, 0, 0, 0.1, 1.25, 1.25, 24, 8)); m.blocks = 1
      f.colour = TRIM; f.bar(Array.from({ length: 25 }, (_, j): P3 => [-9.3, 43.3 + Math.sin((j / 24) * Math.PI * 2) * 1.42, Math.cos((j / 24) * Math.PI * 2) * 1.42]), () => 0.2, 6)
      f.colour = '#2b2a2a'; f.bar([[-9.46, 43.3, 0], [-9.46, 43.75, 0.6]], () => 0.06, 4); f.bar([[-9.46, 43.3, 0], [-9.46, 43.05, 0.95]], () => 0.045, 4)
      for (let h = 0; h < 12; h++) { const a = (h / 12) * Math.PI * 2; f.ball(-9.42, 43.3 + Math.sin(a) * 1.02, Math.cos(a) * 1.02, 0.03, 0.09, 0.09, 5, 3) }
    } else { m.colour = TRIM; m.face(arc(0, 39, 2.4, 1.4, 0, Math.PI, 8), -9.4, 0.5); f.colour = TRIM; ornament(f, -9.45, 39.2, 0, 3.4, 1.2, 208, 1) }
  })
  // Third body: a terrace with a balustrade between the four corner rooms.
  block(6.9, 47.4, 58, GOLD); ledge(7.1, 56.9, 1.1)
  m.colour = TRIM; m.run(around(-8.7, 8.7, -8.7, 8.7), [[0, 47.4], [0, 49.2], [0.12, 49.3], [0.12, 49.6], [-0.4, 49.6]], true)
  four(() => {
    f.colour = TRIM; balustrade(m, f, [-8.55, -4], [-8.55, 4], 49.6, 1.6, 0.36)
    m.colour = TRIM; m.arch(-6.95, 49.8, 0, 0.8, 3, 0.3, 0.2, DEEP); m.box(-7.35, -6.9, 53.2, 53.6, -1.5, 1.5, true)
    for (const z of [-2.9, 2.9]) m.box(-7.15, -6.9, 49.6, 56.9, z - 0.4, z + 0.4)
    m.place(-6.35, 0, 6.35, 0, () => f.place(-6.35, 0, 6.35, 0, () => {
      const r = 2.45
      m.colour = GOLD; for (const [a, b] of [[-r, -1.05], [1.05, r]]) for (const [c, d] of [[-r, -1.05], [1.05, r]]) m.box(a, b, 49.6, 57, c, d)
      m.box(-r, r, 54.7, 57, -r, r, true)
      for (let i = 0; i < 4; i++) m.place(0, 0, 0, (i * Math.PI) / 2, () => { m.colour = TRIM; m.arch(-r - 0.02, 49.6, 0, 1.05, 5.4, 0.18, 0.1, null); for (const z of [-2, 2]) m.box(-r - 0.2, -r, 49.6, 57, z - 0.3, z + 0.3) })
      f.colour = TRIM; for (const [a, b] of [[[-r + 0.2, -1.05], [-r + 0.2, 1.05]], [[1.05, r - 0.2], [-1.05, r - 0.2]], [[-1.05, r - 0.2], [1.05, r - 0.2]]] as [P2, P2][]) balustrade(m, f, a, b, 49.6, 1.4, 0.26)
      m.colour = TRIM; m.run(around(-r, r, -r, r), CORNICE(57, 0.9), true)
      // Stepped pyramid with a saint on top.
      m.colour = GOLD; for (let k = 0; k < 9; k++) { const a = 2.2 * (1 - k / 9.6), y = 57.9 + k * 0.72; m.run(around(-a, a, -a, a), [[0.06, y], [0.06, y + 0.12], [0, y + 0.16], [-0.23, y + 0.72]], true) }
      m.colour = TRIM; m.box(-0.36, 0.36, 64.2, 65, -0.36, 0.36, true); saint(f, 0, 65, 0, 3, 0, 3)
      for (const a of [-1, 1]) for (const b of [-1, 1]) urn(f, a * 2.2, 57.9, b * 2.2, 1.7)
    }))
  })
  // Fourth body: the bells.
  const B = 6.2
  for (const [a, b] of [[-B, -4.9], [4.9, B]]) for (const [c, d] of [[-B, -4.9], [4.9, B]]) { m.colour = GOLD; m.box(a, b, 58, 71, c, d) }
  m.colour = GOLD; m.box(-B + 0.05, B - 0.05, 58, 59.6, -B + 0.05, B - 0.05); m.box(-B, B, 68.6, 71, -B, B, true)
  m.colour = DEEP; m.box(-2.6, 2.6, 58, 69, -2.6, 2.6)
  four(() => {
    m.colour = GOLD
    for (const s of [-1, 1]) { m.box(-B, -B + 1.2, 59.6, 68.6, s * 2.25 - 0.75, s * 2.25 + 0.75); m.box(-B, -B + 1.2, 63.9, 64.9, s * 3.95 - 1, s * 3.95 + 1, true); m.box(-B, -B + 1.2, 67.6, 68.6, s * 3.95 - 1, s * 3.95 + 1, true) }
    m.box(-B, -B + 1.2, 67.7, 68.6, -1.5, 1.5, true)
    m.colour = TRIM
    m.arch(-B - 0.02, 59.6, 0, 1.45, 8.1, 0.24, 0.16, null)
    for (const s of [-1, 1]) { m.arch(-B - 0.02, 59.6, s * 3.95, 0.9, 4.2, 0.16, 0.12, null); m.arch(-B - 0.02, 64.9, s * 3.95, 0.72, 2.6, 0.16, 0.12, null); for (const z of [5.5, 2.4]) { m.box(-B - 0.32, -B, 58, 69.8, s * z - 0.42, s * z + 0.42); m.box(-B - 0.45, -B, 69.8, 71, s * z - 0.55, s * z + 0.55) } }
    f.colour = TRIM; balustrade(m, f, [-B + 0.2, -1.4], [-B + 0.2, 1.4], 59.6, 1, 0.24)
    // Dark bronze bells under wooden yokes.
    for (const [z, y, r] of [[0, 61.4, 1.05], [-3.95, 60.7, 0.6], [3.95, 60.7, 0.6], [-3.95, 65.3, 0.42], [3.95, 65.3, 0.42]]) {
      m.colour = '#6d6a55'; m.lathe(-B + 0.8, y, z, [[r, 0], [r * 0.92, r * 0.18], [r * 0.68, r * 0.7], [r * 0.56, r * 1.25], [r * 0.42, r * 1.5], [0, r * 1.55]], 14)
      m.colour = '#7a3f31'; m.box(-B + 0.6, -B + 1, y + r * 1.5, y + r * 2.9, z - r * 0.62, z + r * 0.62, true)
    }
  })
  ledge(B + 0.1, 71, 1.3)
  f.colour = TRIM; for (let i = 0; i < 4; i++) { const p: P2[] = [[-B, -B], [-B, B], [B, B], [B, -B]]; balustrade(m, f, p[i], p[(i + 1) % 4], 72.3, 1.6, 0.36); const [x, z] = p[i]; m.colour = TRIM; m.box(x - 0.45, x + 0.45, 72.3, 74.2, z - 0.45, z + 0.45) }
  // Fifth body: eight sides, the ribbed dome of stone with round holes, and the lantern.
  const e = Math.PI / 8
  m.colour = GOLD; m.lathe(0, 72.3, 0, [[5.35, 0], [5.35, 6.3]], 8, e, Math.PI * 2, 1, true)
  m.colour = TRIM; m.lathe(0, 78.6, 0, [[5.4, 0], [5.5, 0.25], [5.95, 0.5], [6, 0.8], [5.3, 0.95]], 8, e, Math.PI * 2, 1, true)
  for (let i = 0; i < 8; i++) m.place(0, 0, 0, (i * Math.PI) / 4, () => {
    const d = 5.35 * Math.cos(e)
    m.colour = TRIM; m.arch(-d - 0.02, 73.4, 0, 0.6, 1.5, 0.16, 0.14, DEEP); m.place(-d - 0.05, 76.8, 0, 0, () => { m.colour = DEEP; m.blocks = 0; m.ball(0, 0, 0, 0.08, 0.58, 0.32, 10, 6); m.blocks = 1 })
    f.place(0, 0, 0, (i * Math.PI) / 4, () => { f.colour = TRIM; f.bar(Array.from({ length: 13 }, (_, j): P3 => [-d - 0.06, 76.8 + Math.sin((j / 12) * Math.PI * 2) * 0.68, Math.cos((j / 12) * Math.PI * 2) * 0.42]), () => 0.1, 5) })
    m.place(0, 0, 0, e, () => { m.colour = TRIM; m.lathe(-5.35, 72.3, 0, [[0.5, 0], [0.42, 0.6], [0.4, 5.6], [0.52, 6.3]], 8) })
  })
  const shell = Array.from({ length: 11 }, (_, k): P2 => { const t = (k / 10) * Math.PI * 0.5; return [Math.cos(t) ** 0.9 * 4.55 + 0.75, 79.5 + Math.sin(t) * 6.9] })
  m.colour = STONE; m.lathe(0, 0, 0, shell, 8, e, Math.PI * 2, 1, true)
  for (let i = 0; i < 8; i++) {
    const a = e + (i * Math.PI) / 4
    m.colour = TRIM; m.bar(shell.map(([r, y]): P3 => [Math.cos(a) * r, y, Math.sin(a) * r]), k => 0.26 - k * 0.12, 5)
    m.place(0, 0, 0, (i * Math.PI) / 4, () => { m.blocks = 0; const x = -(shell[3][0] + shell[4][0]) / 2 * Math.cos(e) - 0.03, y = (shell[3][1] + shell[4][1]) / 2; m.colour = '#3a322a'; m.ball(x, y, 0, 0.32, 0.66, 0.74, 14, 8); m.colour = TRIM; m.bar(Array.from({ length: 15 }, (_, j): P3 => { const t = (j / 14) * Math.PI * 2; return [x - 0.12 + Math.sin(t) * 0.36, y + Math.sin(t) * 0.8, Math.cos(t) * 0.86] }), () => 0.13, 5); m.blocks = 1 })
  }
  m.colour = TRIM; m.lathe(0, 86.2, 0, [[1.5, 0], [1.35, 0.4], [0.95, 1.1], [1.15, 1.3], [1.15, 1.5], [0, 1.55]], 12)
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; m.lathe(Math.cos(a) * 0.85, 87.7, Math.sin(a) * 0.85, [[0.18, 0], [0.13, 0.15], [0.12, 2.3], [0.2, 2.5]], 6) }
  m.colour = GOLD; m.lathe(0, 87.7, 0, [[0.42, 0], [0.42, 2.5]], 8); m.colour = TRIM; m.lathe(0, 90.2, 0, [[1.15, 0], [1.3, 0.2], [1.3, 0.4], [0.9, 0.55], [0.75, 1.1], [0.35, 1.7], [0.45, 1.9], [0.12, 2.3], [0, 2.4]], 12)
  m.colour = '#b8943f'; m.ball(0, 93.1, 0, 0.42, 0.42, 0.42, 10, 6)
  m.colour = IRON; m.bar([[0, 93.3, 0], [0, 98, 0]], () => 0.05, 5); m.box(-0.03, 0.03, 95.2, 95.7, -0.1, 1.5); m.box(-0.05, 0.05, 96.9, 97, -0.55, 0.55)
}

/** `body` can be seen from everywhere, `detail` only from the streets around it. */
export function buildCathedral(city: City): { mesh: THREE.Mesh; reach?: number }[] {
  const b = city.buildings.find(isCathedral)
  if (!b) return []
  const m = new Carver().at(O.x, O.z, O.a), f = new Carver().at(O.x, O.z, O.a), r = b.r[0], ring: P2[] = []
  for (let i = 0; i < r.length; i += 2) ring.push(toLocal(r[i], r[i + 1]))
  f.blocks = 0
  front(m, f); wings(m, f); body(m, f, ring)
  m.place(TOWER.x, 0, TOWER.z, 0, () => f.place(TOWER.x, 0, TOWER.z, 0, () => { f.coarse = true; tower(m, f); f.coarse = false }))
  const mat = carvedStone()
  return [m, f].map((c, i) => {
    const mesh = new THREE.Mesh(c.geometry(), mat)
    mesh.matrixAutoUpdate = false; mesh.castShadow = true; mesh.receiveShadow = true
    return i ? { mesh, reach: 205 } : { mesh }
  })
}
/** Feet of the columns and pillars that stand in front of the wall: x, z and radius, so that nobody walks through them. */
export const FEET: [number, number, number][] = [[-0.1, 5.95, 0.85], [-0.1, 8.55, 0.85], [0.05, 15.95, 0.85], [0.6, 3.75, 0.75], [0.3, 7.2, 0.7]].flatMap(([x, z, r]) => [-1, 1].map((s): [number, number, number] => [...toWorld(x, z * s), r]))
