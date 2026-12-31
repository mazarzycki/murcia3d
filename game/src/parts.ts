import type { Batch } from './chunk'
import { Front, type Paint, type Win } from './fronts'
import { colour as tone, under, type P2 } from './granvia'
import { L } from './textures'

/** What the real houses of the old town share: how one is described, rows of shops and floors of flats. */
export interface House {
  name: string
  /** Its number in the map, and a place in it. */
  s: number; at: P2; far?: number
  /** Heights in the land registry are floors of 3.1 m. These are the real ones. */
  h?: (old: number, x: number, z: number) => number
  /** Neighbouring parts of this house got other heights, so what they cover of each other is worked out again. */
  fit?: boolean
  /** How far a wall of the map may be from the line of a front that replaces it: more for deep portals. Then the short walls at their sides go too. */
  near?: number
  /** Walls towards yards and neighbours. */
  side: string
  /** Corners from left to right, as you stand in front of it, and how to draw what is between them. */
  fronts: [P2[], (g: Front) => void][]
  /** Ground-floor outline below a covered walk. Use the same snapped fronts as the model. */
  footprint?: (ring: number[], lines: P2[][]) => number[]
  roof?: (t: Batch, corner: (x: number, z: number) => P2) => void
  /** What stands free of the walls. The lines are not moved to the corners in the map. */
  loose?: (front: (p: P2[], high?: number) => Front, t: Batch) => void
  /** Leave the chimneys and aerials of ordinary houses away. */
  bare?: boolean
}
export const IRON = '#2b2c2e', GREEN = '#3f8f7e', WOOD = '#8a5233', BROWN = '#4f4238', WHITE = '#efece4'
export const shopOf = (kind: number, name: number) => kind * 12 + name
export const at = (n: number, a: number, b: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n)

/** Shops in a row with pillars between them and a ledge above. */
export function shops(g: Front, a: number, b: number, h: number, ids: number[], pillar: Paint | null, ledge?: string, front = 9, d = 0) {
  const n = ids.length, w = (b - a) / n
  ids.forEach((id, i) => g.shop(a + i * w, a + (i + 1) * w, h, id, front, d))
  if (pillar) for (let i = 0; i <= n; i++) { const s = Math.min(b - 0.22, Math.max(a + 0.22, a + i * w)); g.box(s - 0.22, s + 0.22, 0, h, d, d + 0.14, pillar.c, g.body, pillar.m === 'stone' ? 17 : 0) }
  if (ledge) g.box(a, b, h - 0.12, h + 0.14, d - 0.02, d + 0.24, ledge)
}
export const WIDE: Record<string, number> = { w: 2.7, W: 3.3, b: 3.2, B: 4.2, g: 3.5, s: 2, '.': 1.1, n: 1.9 }
/** Floors of a block of flats: w window, W wide window, b balcony, B wide balcony, g glazed bay, s small window, n narrow window, . wall. */
export function flats(g: Front, a: number, b: number, y0: number, y1: number, floors: number, cols: string, p: Paint, o: { trim?: string; bars?: string; frame?: string; glazed?: string; slab?: string; reach?: number; cloth?: string[]; band?: string; leaf?: string } = {}) {
  const high = (y1 - y0) / floors, all = [...cols].reduce((n, c) => n + WIDE[c], 0), trim = o.trim ?? '#e6dcc8'
  for (let f = 0; f < floors; f++) {
    const y = y0 + f * high, list: Win[] = []
    let s = a
    for (const c of cols) {
      const w = (WIDE[c] / all) * (b - a), m = s + w / 2, cloth = o.cloth && g.dice() < 0.35 ? o.cloth[Math.floor(g.dice() * o.cloth.length)] : undefined
      if (c === 'w') list.push({ m, w: 1.25, y: y + 0.95, h: high - 1.55, trim, frame: o.frame, sill: true, leaf: o.leaf })
      else if (c === 'W') list.push({ m, w: Math.min(2.2, w - 0.6), y: y + 0.95, h: high - 1.55, trim, frame: o.frame, sill: true, many: 2 })
      else if (c === 'n') list.push({ m, w: 0.85, y: y + 0.2, h: high - 0.8, trim, frame: o.frame, rail: 0, bars: o.bars, leaf: o.leaf })
      else if (c === 's') list.push({ m, w: 0.8, y: y + 1.2, h: Math.min(0.95, high - 1.5), trim, frame: o.frame })
      else if (c === 'b' || c === 'B') list.push({ m, w: c === 'B' ? 2.4 : 1.5, y: y + 0.08, h: high - 0.75, trim, frame: o.frame, rail: o.reach ?? 0.85, long: Math.min(w - 0.35, c === 'B' ? 3.7 : 2.6), bars: o.bars, slab: o.slab, cloth, many: c === 'B' ? 3 : 2, leaf: o.leaf })
      s += w
    }
    g.storey(a, b, y, y + high, p, list)
    if (o.band) g.box(a, b, y - 0.09, y + 0.09, -0.02, 0.06, o.band, g.mid)
  }
  let s = a
  for (const c of cols) { // bays run through all floors
    const w = (WIDE[c] / all) * (b - a)
    if (c === 'g') g.bay(s + 0.25, s + w - 0.25, Array.from({ length: floors + 1 }, (_, f) => y0 + f * high), 0.8, { c: p.c, glass: o.glazed ?? '#5a4335', n: 3, low: 0.95 })
    s += w
  }
}

/** One slope of clay tiles: two corners at the eaves from left to right, seen from outside, and two at the top. */
export function tiled(t: Batch, a: number[], b: number[], c: number[], d: number[], colour: string) {
  const k = tone(colour), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, ex = (b[0] - a[0]) / l, ez = (b[2] - a[2]) / l
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [(c[0] + d[0]) / 2 - (a[0] + b[0]) / 2, (c[1] + d[1]) / 2 - (a[1] + b[1]) / 2, (c[2] + d[2]) / 2 - (a[2] + b[2]) / 2]
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  const m = (Math.hypot(...n) || 1) * (n[1] < 0 ? -1 : 1), up = n[1] >= 0, at = t.count
  n = n.map(q => q / m)
  for (const p of [a, b, c, d]) { const s = (p[0] - a[0]) * ex + (p[2] - a[2]) * ez, h = Math.hypot(p[0] - a[0] - ex * s, p[2] - a[2] - ez * s, p[1] - a[1]); t.vert(p[0], p[1], p[2], n[0], n[1], n[2], k, s / 1.9, h / 2.4, L.tiles) }
  if (up) t.idx.push(at, at + 1, at + 2, at, at + 2, at + 3); else t.idx.push(at, at + 2, at + 1, at, at + 3, at + 2)
}
/** A roof with two slopes over four corners. The ridge runs from the middle of a-d to the middle of b-c. hip: how far it stops before the ends; without it the ends are walls. */
export function gable(t: Batch, [a, b, c, d]: P2[], y: number, rise: number, colour: string, hip = 0, wall = '#cdae8c') {
  const p: P2 = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], q: P2 = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2], l = Math.hypot(q[0] - p[0], q[1] - p[1]), h = hip / l
  const r = [p[0] + (q[0] - p[0]) * h, y + rise, p[1] + (q[1] - p[1]) * h], s = [q[0] - (q[0] - p[0]) * h, y + rise, q[1] - (q[1] - p[1]) * h], low = (o: P2) => [o[0], y, o[1]]
  tiled(t, low(a), low(b), s, r, colour); tiled(t, low(c), low(d), r, s, colour)
  if (hip) { tiled(t, low(b), low(c), s, s, colour); tiled(t, low(d), low(a), r, r, colour); return }
  const k = tone(wall)
  for (const [e, f, top] of [[low(b), low(c), s], [low(d), low(a), r]]) { const l = Math.hypot(f[0] - e[0], f[2] - e[2]) || 1, at = t.count; for (const o of [e, f, top]) t.vert(o[0], o[1], o[2], (f[2] - e[2]) / l, 0, (e[0] - f[0]) / l, k, 0.1, 0.1, L.plain); t.idx.push(at, at + 1, at + 2, at, at + 2, at + 1) }
}
/** Four slopes that meet over the middle. */
export function pyramid(t: Batch, p: P2[], y: number, out: number, rise: number, colour: string) {
  const m: P2 = [p.reduce((n, q) => n + q[0], 0) / p.length, p.reduce((n, q) => n + q[1], 0) / p.length], wide = p.map(q => { const l = Math.hypot(q[0] - m[0], q[1] - m[1]) || 1, k = 1 + (out * 1.41) / l; return [m[0] + (q[0] - m[0]) * k, y, m[1] + (q[1] - m[1]) * k] }), top = [m[0], y + rise, m[1]]
  wide.forEach((a, i) => tiled(t, a, wide[(i + 1) % wide.length], top, top, colour))
  const c = tone('#8a6a50'), at = t.count // seen from below
  for (const q of wide) t.vert(q[0], y - 0.02, q[2], 0, -1, 0, c, 0.1, 0.1, 0, 0.7)
  for (let i = 1; i + 1 < wide.length; i++) t.idx.push(at, at + i, at + i + 1, at, at + i + 1, at + i)
  return m
}
/** A round shape around an upright line: pairs of radius and height from bottom to top. */
export function turned(t: Batch, x: number, z: number, line: P2[], colour: string, n = 12, start = 0, layer: number = L.plain) {
  const k = tone(colour)
  for (let j = 0; j + 1 < line.length; j++) {
    const [r0, y0] = line[j], [r1, y1] = line[j + 1], l = Math.hypot(r1 - r0, y1 - y0)
    if (l < 1e-4) continue
    const out = (y1 - y0) / l, up = (r0 - r1) / l
    for (let i = 0; i < n; i++) {
      const a = start + (i / n) * 6.28319, b = start + ((i + 1) / n) * 6.28319, at = t.count
      for (const [q, r, y, v] of [[b, r0, y0, 0], [a, r0, y0, 0], [a, r1, y1, 1], [b, r1, y1, 1]]) { const s = n > 9 ? q : (a + b) / 2; t.vert(x + Math.cos(q) * r, y, z + Math.sin(q) * r, Math.cos(s) * out, up, Math.sin(s) * out, k, layer ? (q * Math.max(r0, r1)) / 1.9 : 0.1, layer ? (v * l) / 2.4 + j * 0.37 : 0.1, layer) }
      t.idx.push(at, at + 1, at + 2, at, at + 2, at + 3)
    }
  }
}
/** The outline of half a ball for turned(): radius, height, lower edge. */
export const bowl = (r: number, h: number, y: number, n = 6, end = 0.96): P2[] => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * 1.5708 * end; return [Math.cos(a) * r, y + Math.sin(a) * h] })

/** A standing figure of stone: robe, chest, head and one raised arm. */
export function figure(g: Front, m: number, y: number, h: number, d: number, c: string, arm: 0 | 1 | -1 = 0) {
  const w = h * 0.15
  g.column(m, d, y, y + h * 0.5, w * 1.05, c, 0.85); g.column(m, d, y + h * 0.5, y + h * 0.8, w * 0.9, c, 1.12); g.column(m, d, y + h * 0.8, y + h * 0.85, w * 0.42, c); g.column(m, d, y + h * 0.84, y + h * 0.93, w * 0.42, c, 1.2); g.column(m, d, y + h * 0.93, y + h, w * 0.5, c, 0.45)
  for (const k of [-1, 1]) if (k !== arm) g.box(m + k * w * 1.15 - w * 0.25, m + k * w * 1.15 + w * 0.25, y + h * 0.42, y + h * 0.78, d - w * 0.2, d + w * 0.45, c)
  if (arm) { g.box(m + arm * w * 1.3 - w * 0.25, m + arm * w * 1.3 + w * 0.25, y + h * 0.7, y + h * 0.95, d - w * 0.2, d + w * 0.4, c); g.plate([[m + arm * w * 1.7, y + h * 0.98], [m + arm * w * 1.7, y + h * 1.06], [m - arm * w * 0.9, y + h * 1.24], [m - arm * w * 0.9, y + h * 1.12]], d - w * 0.6, '#a08a6c', g.body, w * 0.45) }
}

/** A balcony with a round front, w wide. deep: how far the rounded stone below it hangs down. */
export function belly(g: Front, m: number, w: number, y: number, reach: number, o: { c: string; bars?: string; high?: number; deep?: number; n?: number; thick?: number }) {
  const n = o.n ?? 8, i = g.row.wall(m), k = tone(o.c), dark = tone(under(o.c)), iron = tone(o.bars ?? IRON), high = o.high ?? 1, deep = o.deep ?? 0.28, thick = o.thick ?? 0.13
  const line = Array.from({ length: n + 1 }, (_, j): P2 => { const a = Math.PI - (j / n) * Math.PI; return [m + (Math.cos(a) * w) / 2, reach * Math.pow(Math.sin(a), 0.62)] }), N = g.row.normal(m, i), along: P2 = [N[1], -N[0]]
  const at = (p: P2, f = 1, out = 1) => g.row.point(m + (p[0] - m) * f, p[1] * out, i), mid = g.row.point(m, 0, i), b = g.body, top = b.count
  b.vert(mid[0], y, mid[1], 0, 1, 0, k, 0.1, 0.1, L.plain); for (const p of line) { const q = at(p); b.vert(q[0], y, q[1], 0, 1, 0, k, 0.1, 0.1, L.plain) }
  let u = 0
  for (let j = 0; j < n; j++) {
    b.idx.push(top, top + j + 1, top + j + 2, top, top + j + 2, top + j + 1)
    const p = line[j], q = line[j + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), ns = -(q[1] - p[1]) / l, nd = (q[0] - p[0]) / l, nx = along[0] * ns + N[0] * nd, nz = along[1] * ns + N[1] * nd
    const [A, B, C, D] = [at(p), at(q), at(q, 0.42, 0.2), at(p, 0.42, 0.2)], e = b.count
    for (const [r, v] of [[A, y - thick], [B, y - thick], [B, y], [A, y]] as const) b.vert(r[0], v, r[1], nx, 0, nz, k, 0.1, 0.1, L.plain)
    for (const [r, v] of [[D, y - thick - deep], [C, y - thick - deep], [B, y - thick], [A, y - thick]] as const) b.vert(r[0], v, r[1], nx * 0.6, -0.8, nz * 0.6, dark, 0.1, 0.1, L.plain, 0.9)
    for (const f of [e, e + 4]) b.idx.push(f, f + 1, f + 2, f, f + 2, f + 3)
    const [E, F] = [at(p, 0.97, 0.95), at(q, 0.97, 0.95)], t = g.rails, h = t.count
    for (const [r, v, s, z] of [[E, y, u, 0], [F, y, u + l, 0], [F, y + high, u + l, 1], [E, y + high, u, 1]] as const) t.vert(r[0], v, r[1], nx, 0, nz, iron, s, z, 0)
    t.idx.push(h, h + 1, h + 2, h, h + 2, h + 3); u += l
  }
}
/** Capital letters from straight strokes, s: left edge, one is 5 wide and 7 high. */
export function letters(g: Front, text: string, s: number, y: number, u: number, d: number, c: string, tight = false) {
  const F: Record<string, number[][]> = { C: [[0, 0.8, 1, 6.2], [0.6, 6, 4.6, 7], [0.6, 0, 4.6, 1]], S: [[0, 4, 1, 6.4], [0.6, 6, 4.6, 7], [0.6, 3, 4.4, 4], [4, 0.6, 5, 3], [0.2, 0, 4.4, 1]], I: [[2, 0, 3, 7]], N: [[0, 0, 1, 7], [4, 0, 5, 7], [1, 4.2, 2.2, 6.2], [1.9, 2.6, 3.1, 4.6], [2.8, 0.9, 4, 3]], T: [[0, 6, 5, 7], [2, 0, 3, 6]], E: [[0, 0, 1, 7], [1, 0, 4.4, 1], [1, 3, 3.8, 4], [1, 6, 4.4, 7]], A: [[0, 0, 1, 6], [4, 0, 5, 6], [0.6, 6, 4.4, 7], [1, 2.6, 4, 3.5]], R: [[0, 0, 1, 7], [1, 6, 4.2, 7], [4, 4, 5, 6.4], [1, 3, 4.2, 4], [3.6, 0, 4.7, 3]], O: [[0, 0.8, 1, 6.2], [4, 0.8, 5, 6.2], [0.6, 6, 4.4, 7], [0.6, 0, 4.4, 1]], L: [[0, 0, 1, 7], [1, 0, 4.4, 1]], H: [[0, 0, 1, 7], [4, 0, 5, 7], [1, 3, 4, 4]], U: [[0, 0.8, 1, 7], [4, 0.8, 5, 7], [0.6, 0, 4.4, 1]], P: [[0, 0, 1, 7], [1, 6, 4.2, 7], [4, 3.9, 5, 6.4], [1, 3.3, 4.2, 4.2]], D: [[0, 0, 1, 7], [1, 6, 4, 7], [1, 0, 4, 1], [4, 0.8, 5, 6.2]], B: [[0, 0, 1, 7], [1, 6, 4, 7], [1, 3, 4, 4], [1, 0, 4, 1], [3.9, 3.8, 4.9, 6.4], [4, 0.6, 5, 3.2]], V: [[0, 3.2, 1, 7], [4, 3.2, 5, 7], [0.7, 1.4, 1.8, 3.6], [3.2, 1.4, 4.3, 3.6], [1.6, 0, 3.4, 1.7]], J: [[3.6, 0.8, 4.6, 7], [0.6, 0, 4, 1], [0, 0.6, 1, 2.2]], Z: [[0, 6, 4.8, 7], [0, 0, 4.8, 1], [3.4, 4.4, 4.8, 6], [2.3, 3.3, 3.8, 4.7], [1.1, 2.2, 2.6, 3.6], [0, 1, 1.5, 2.5]], G: [[0, 0.8, 1, 6.2], [0.6, 6, 4.6, 7], [0.6, 0, 4.4, 1], [4, 0.6, 5, 3.4], [2.7, 2.6, 4.4, 3.5]], F: [[0, 0, 1, 7], [1, 3, 3.8, 4], [1, 6, 4.4, 7]], M: [[0, 0, 1, 7], [4.6, 0, 5.6, 7], [1, 5, 2.3, 6.6], [3.3, 5, 4.6, 6.6], [2.2, 3.8, 3.4, 5.4]] }
  for (const ch of text) { const thin = tight && ch === 'I'; if (thin) s -= 2 * u; for (const [a, b, p, q] of F[ch] ?? []) g.panel(s + a * u, s + p * u, y + b * u, y + q * u, d, c, 0, g.mid); s += (ch === ' ' ? 3.4 : ch === 'M' ? 7.1 : thin ? 4.5 : 6.5) * u } // tight: no gaps around the I
}
