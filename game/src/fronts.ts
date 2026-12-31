import * as THREE from 'three'
import type { Batch } from './chunk'
import type { Collision } from './collision'
import { colour, Draw, Row, under, type P2 } from './granvia'
import { doorAt, type Door, type Recess } from './recess'
import { L } from './textures'

/** Tools to draw old houses piece by piece: walls with real openings, arches, shutters, balconies, stone frames, gables and glazed bays. */
export type Paint = { c: string; m?: 'brick' | 'stone' }
/** The brick picture is dark, so its colour has to be lighter. */
const pale = (c: string) => '#' + new THREE.Color(c).lerp(new THREE.Color('#ffdfbe'), 0.17).getHexString()
export const brick = (c: string): Paint => ({ c: pale(c), m: 'brick' }), stone = (c: string): Paint => ({ c, m: 'stone' }), plain = (c: string): Paint => ({ c })
const sheet = (p: Paint) => (p.m === 'brick' ? L.brickwork : p.m ? L.stone : L.plain)
export interface Hole { a: number; b: number; y0: number; y1: number }
export interface Win {
  /** Middle and width, lower edge and height. */
  m: number; w: number; y: number; h: number
  /** Height of the round part at the top. */
  arch?: number
  /** How far the glass is set back, its frame, and how many panes stand side by side. */
  set?: number; frame?: string; many?: number
  /** Wooden shutters: closed, or open beside the window. A cloth hangs over the rail. */
  leaf?: string; open?: boolean; cloth?: string
  /** Frame around it: colour, width and depth. */
  trim?: string; wide?: number; deep?: number
  hood?: 'flat' | 'gable' | 'round'; sill?: boolean
  /** Balcony: reach in front of the wall, or 0 for a rail in the opening. */
  rail?: number; bars?: string; slab?: string; long?: number
  grille?: boolean
  /** No roller blinds: halls, churches and palaces. */
  clear?: boolean
  /** A solid door instead of glass. */
  door?: string
  /** An open way in: only dark. */
  dark?: boolean
}
export interface Lit { ax: number; az: number; bx: number; bz: number; id: number; u: number; front: number }

/** Shops of one house: windows drawn, what was asked for (x, z, shop, and the way out of the door), and the shops it got so that no name is close to the same name. */
export interface Shops { lit: Lit[]; asked: [x: number, z: number, wish: number, nx: number, nz: number][]; got?: number[]; /** Entrances and shops that lie back, filled while the front is drawn. */ back?: Recess[]; /** Its doors, without the shops. */ doors?: Door[] }

export class Front extends Draw {
  constructor(p: P2[], body: Batch, mid: Batch, fine: Batch, rails: Batch, dice: () => number, readonly shopping: Shops, readonly H = 0, private readonly stairs?: Pick<Collision, 'addTread'>) { super(new Row(p, p.map(() => false)), body, mid, fine, rails, dice); this.path = p; this.cell = Math.floor(dice() * 400) }
  private path: P2[]
  /** The wall at street level lies back here, so you can step in. floor: height of the ground inside. */
  recess(a: number, b: number, deep: number, floor = 0) {
    this.shopping.back?.push({ path: this.path, from: Math.max(0, a), to: Math.min(this.long, b), deep })
    if (this.stairs && floor > 0.05) for (const [s, t, i] of this.row.pieces(a, b))
      this.stairs.addTread([...this.row.point(s, 0, i), ...this.row.point(t, 0, i), ...this.row.point(t, -deep, i), ...this.row.point(s, -deep, i)], floor)
  }
  private feet: Parameters<Draw['box']>[] = []
  private ways: { a: number; b: number; y: number; d: number }[] = []
  /** The stone base of a wall waits for `finish`, because it has to stop at each door and shop. */
  override box(...o: Parameters<Draw['box']>) {
    const [a, b, y0, y1, , d1] = o
    if (y0 < 0.1 && y1 >= 0.4 && y1 <= 1.6 && b - a > 1.2 && d1 > 0) this.feet.push(o)
    else super.box(...o)
  }
  /** Call this when the front is drawn. */
  finish() {
    for (const [a, b, y0, y1, d0, d1, ...how] of this.feet) {
      let s = a
      for (const w of this.ways.filter(w => w.a > a - 0.2 && w.b < b + 0.2 && w.y + 0.5 < y1 && w.d < d1).sort((p, q) => p.a - q.a)) {
        if (w.a - s > 0.05) super.box(s, w.a, y0, y1, d0, d1, ...how)
        s = Math.max(s, w.b)
      }
      if (b - s > 0.05) super.box(s, b, y0, y1, d0, d1, ...how)
    }
    this.feet = []; this.ways = []
  }
  /** How long the front is. */
  get long() { return this.row.length }

  /** In the collision pass register the top instead of cutting the riser as a hip-high wall. */
  step(a: number, b: number, base: number, top: number, depth: number, colour: string, back = 0) {
    if (!this.stairs) return this.box(a, b, base, top, back, depth, colour, this.body, L.stone)
    for (const [s, t, i] of this.row.pieces(a, b)) {
      this.stairs.addTread([...this.row.point(s, depth, i), ...this.row.point(t, depth, i),
        ...this.row.point(t, back, i), ...this.row.point(s, back, i)], top)
    }
  }

  wall(a: number, b: number, y0: number, y1: number, p: Paint, holes: Hole[] = [], d = 0) {
    const cuts = [...new Set([a, b, ...holes.flatMap(h => [h.a, h.b])])].filter(s => s >= a - 1e-6 && s <= b + 1e-6).sort((x, y) => x - y)
    for (let i = 0; i + 1 < cuts.length; i++) {
      const s0 = cuts[i], s1 = cuts[i + 1], m = (s0 + s1) / 2
      let y = y0
      for (const h of holes.filter(q => q.a < m && q.b > m).sort((q, r) => q.y0 - r.y0)) { if (h.y0 > y) this.panel(s0, s1, y, Math.min(y1, h.y0), d, p.c, sheet(p)); y = Math.max(y, h.y1) }
      if (y < y1) this.panel(s0, s1, y, y1, d, p.c, sheet(p))
    }
  }
  /** Any flat shape on the wall, with its edges if it is thick. */
  plate(pts: P2[], d: number, c: string, t = this.body, thick = 0, layer: number = L.plain, dim = 1) {
    const mid = pts.reduce((n, q) => n + q[0], 0) / pts.length, i = this.row.wall(mid), k = colour(c), n = this.row.normal(mid, i), at = t.count
    for (const [s, y] of pts) { const p = this.row.point(s, d, i); t.vert(p[0], y, p[1], n[0], 0, n[1], k, 0.1, 0.1, layer, dim) }
    const v = pts.map(q => new THREE.Vector2(q[0], q[1]))
    for (const [x, y, z] of THREE.ShapeUtils.triangulateShape(v, [])) { const up = (v[y].x - v[x].x) * (v[z].y - v[x].y) - (v[z].x - v[x].x) * (v[y].y - v[x].y) > 0; t.idx.push(at + x, at + (up ? y : z), at + (up ? z : y)) }
    if (thick <= 0) return
    const turn = Math.sign(THREE.ShapeUtils.area(v)) || 1
    for (let j = 0; j < pts.length; j++) {
      const p = pts[j], q = pts[(j + 1) % pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1])
      if (l < 0.01) continue
      const ns = ((q[1] - p[1]) / l) * turn, ny = (-(q[0] - p[0]) / l) * turn, N = [n[1] * ns, ny, -n[0] * ns] // along the wall and up
      const [A, B, C, D] = [this.row.point(p[0], d, i), this.row.point(q[0], d, i), this.row.point(q[0], d - thick, i), this.row.point(p[0], d - thick, i)], e = t.count, kk = ny < -0.3 ? colour(under(c)) : k
      for (const [r, y] of [[A, p[1]], [B, q[1]], [C, q[1]], [D, p[1]]] as const) t.vert(r[0], y, r[1], N[0], N[1], N[2], kk, 0.1, 0.1, layer, dim)
      t.idx.push(e, e + 1, e + 2, e, e + 2, e + 3, e, e + 2, e + 1, e, e + 3, e + 2)
    }
  }
  /** The same, for what stands free: also seen from behind. */
  board(pts: P2[], d: number, c: string, thick: number, layer: number = L.plain) {
    this.plate(pts, d, c, this.body, thick, layer)
    const mid = pts.reduce((n, q) => n + q[0], 0) / pts.length, i = this.row.wall(mid), k = colour(c), n = this.row.normal(mid, i), t = this.body, at = t.count, v = pts.map(q => new THREE.Vector2(q[0], q[1]))
    for (const [s, y] of pts) { const p = this.row.point(s, d - thick, i); t.vert(p[0], y, p[1], -n[0], 0, -n[1], k, 0.1, 0.1, layer) }
    for (const [x, y, z] of THREE.ShapeUtils.triangulateShape(v, [])) { const up = (v[y].x - v[x].x) * (v[z].y - v[x].y) - (v[z].x - v[x].x) * (v[y].y - v[x].y) > 0; t.idx.push(at + x, at + (up ? z : y), at + (up ? y : z)) }
  }
  oval(m: number, y: number, rs: number, ry: number, d: number, c: string, t = this.mid, n = 12, rough = 0) { this.plate(Array.from({ length: n }, (_, j) => { const a = (j / n) * Math.PI * 2, k = rough && j % 2 ? 1 - rough : 1; return [m + Math.cos(a) * rs * k, y + Math.sin(a) * ry * k] as P2 }), d, c, t) }
  /** The bow of an arch from left to right, w wide and rise high. */
  bow(m: number, w: number, y: number, rise: number, n = 8): P2[] { return Array.from({ length: n + 1 }, (_, j) => { const a = Math.PI - (j / n) * Math.PI; return [m + (Math.cos(a) * w) / 2, y + Math.sin(a) * rise] as P2 }) }
  /** A band that follows an arch. */
  ring(m: number, w: number, y: number, rise: number, wide: number, d: number, c: string, deep = 0.08, t = this.mid) {
    const p = this.bow(m, w, y, rise), q = this.bow(m, w + wide * 2, y, rise + wide)
    for (let j = 0; j + 1 < p.length; j++) this.plate([p[j], p[j + 1], q[j + 1], q[j]], d, c, t, deep)
  }

  /** Draws the windows and returns the holes they need in the wall. p: the wall around them. */
  open(list: Win[], p: Paint, d = 0): Hole[] {
    return list.map(o => {
      const { m, w, y, h } = o, x0 = m - w / 2, x1 = m + w / 2, top = y + h, set = o.set ?? 0.22, trim = o.trim ?? '#e8e1d2', frame = o.frame ?? '#e8e6e0', rise = o.arch ?? 0, spring = top - rise, wide = o.wide ?? 0.14, deep = o.deep ?? 0.06
      const side = o.trim ?? p.c
      if (o.dark) this.panel(x0, x1, y, top, d - 1.4, '#2c2622', L.plain, this.body, 0.6)
      else if (o.door) {
        this.panel(x0, x1, y, top, d - set, o.door)
        for (let s = x0 + w / 4; s < x1 - 0.05; s += w / 4) this.panel(s - 0.018, s + 0.018, y, top, d - set + 0.012, '#2a211b', L.plain, this.fine)
        for (const q of [0.2, 0.55, 0.9]) this.panel(x0, x1, y + h * q, y + h * q + 0.04, d - set + 0.014, '#2a211b', L.plain, this.fine)
      } else this.glass(x0, x1, y, top, d - set, frame, o.many ?? (w > 1.9 ? 2 : 1), o.clear)
      const back = o.dark ? 1.4 : set
      if (y < 0.45 && h > 1.9 && (o.door || o.dark)) this.shopping.doors?.push(doorAt(this.row, x0, x1))
      if (y < 0.45 && h > 1.9) this.ways.push({ a: x0 - (o.trim ? wide : 0), b: x1 + (o.trim ? wide : 0), y, d: d - back })
      if (back - d >= 0.5 && y < 0.5 && h > 1.9) this.recess(x0, x1, back - d, y) // tall enough to walk in
      this.end(x0, y, spring, d - back, d, side, 1, this.mid, L.plain, 0.84); this.end(x1, y, spring, d - back, d, side, -1, this.mid, L.plain, 0.84)
      this.flat(x0, x1, y, d - back, d, side)
      if (rise) { // the wall fills the corners beside the arch
        const b = this.bow(m, w, spring, rise)
        this.plate([...b.slice(0, 5).reverse(), [x0, spring], [x0, top]].filter((q, j, l) => !j || Math.hypot(q[0] - l[j - 1][0], q[1] - l[j - 1][1]) > 0.004) as P2[], d, p.c, this.body, 0, sheet(p))
        this.plate([...b.slice(4), [x1, spring], [x1, top]].filter((q, j, l) => !j || Math.hypot(q[0] - l[j - 1][0], q[1] - l[j - 1][1]) > 0.004) as P2[], d, p.c, this.body, 0, sheet(p))
        const i = this.row.wall(m), n = this.row.normal(m, i), k = colour(side), t = this.mid
        for (let j = 0; j + 1 < b.length; j++) { const A = this.row.point(b[j][0], d, i), B = this.row.point(b[j + 1][0], d, i), a = this.row.point(b[j][0], d - back, i), c = this.row.point(b[j + 1][0], d - back, i), mx = (b[j][0] + b[j + 1][0]) / 2 - m, my = (b[j][1] + b[j + 1][1]) / 2 - spring, l = Math.hypot(mx, my) || 1, e = t.count
          for (const [r, yy] of [[A, b[j][1]], [B, b[j + 1][1]], [c, b[j + 1][1]], [a, b[j][1]]] as const) t.vert(r[0], yy, r[1], (-n[1] * mx) / l, -my / l, (n[0] * mx) / l, k, 0.1, 0.1, L.plain, 0.74)
          t.idx.push(e, e + 1, e + 2, e, e + 2, e + 3, e, e + 2, e + 1, e, e + 3, e + 2) }
      } else this.flat(x0, x1, top, d - back, d, side, true, this.mid, L.plain, 0.7)
      if (o.trim) {
        const e = wide, y0 = o.rail === undefined && !o.door && !o.dark ? y - e : y, f = d + deep
        this.box(x0 - e, x0, y0, spring, d, f, trim, this.body); this.box(x1, x1 + e, y0, spring, d, f, trim, this.body)
        if (rise) this.ring(m, w, spring, rise, e, f, trim, deep, this.body); else this.box(x0 - e, x1 + e, top, top + e, d, f, trim, this.body)
        if (y0 < y || o.sill) this.box(x0 - e - 0.06, x1 + e + 0.06, y - e, y, d, f + 0.07, trim, this.mid)
      }
      const cap = top + (o.trim ? wide : 0), W = w / 2 + (o.trim ? wide : 0) + 0.14
      if (o.hood) {
        this.box(m - W, m + W, cap + 0.12, cap + 0.26, d, d + 0.3, trim)
        if (o.hood === 'gable') this.plate([[m - W, cap + 0.26], [m + W, cap + 0.26], [m, cap + 0.26 + W * 0.42]], d + 0.24, trim, this.body, 0.24)
        if (o.hood === 'round') this.plate([[m + W, cap + 0.26], ...this.bow(m, W * 2, cap + 0.26, W * 0.42).reverse()].filter((q, j, l) => !j || Math.hypot(q[0] - l[j - 1][0], q[1] - l[j - 1][1]) > 0.004) as P2[], d + 0.24, trim, this.body, 0.24)
      }
      if (o.leaf) {
        const slats = (a: number, b: number, q: number) => { this.panel(a, b, y + 0.02, spring - 0.02, q, o.leaf!, L.plain, this.body); this.end(a, y, spring, q - 0.05, q, o.leaf!, -1); this.end(b, y, spring, q - 0.05, q, o.leaf!, 1); for (let v = y + 0.16; v < spring - 0.14; v += 0.13) this.panel(a + 0.07, b - 0.07, v, v + 0.035, q + 0.008, '#25302c', L.plain, this.fine, 0.8); this.panel((a + b) / 2 - 0.012, (a + b) / 2 + 0.012, y + 0.04, spring - 0.04, q + 0.012, '#25302c', L.plain, this.fine) }
        if (o.open) { slats(x0 - w / 2 + 0.03, x0 + 0.02, d + 0.1); slats(x1 - 0.02, x1 + w / 2 - 0.03, d + 0.1) } else { slats(x0 + 0.02, m - 0.012, d - set + 0.1); slats(m + 0.012, x1 - 0.02, d - set + 0.1) }
      }
      const bars = o.bars ?? '#2a2b2d'
      if (o.grille) { this.rail(x0 - 0.06, x1 + 0.06, y - 0.06, top + 0.06, d + 0.16, { k: 0, c: bars }, d); for (let v = y + 0.3; v < top; v += 0.34) this.panel(x0 - 0.06, x1 + 0.06, v, v + 0.03, d + 0.165, bars, L.plain, this.fine) }
      if (o.rail !== undefined) {
        const l = (o.long ?? w + 0.7) / 2, R = d + Math.max(0.05, o.rail), slab = o.slab ?? trim
        if (o.rail > 0.1) { this.box(m - l, m + l, y - 0.15, y, d, R, slab); for (const s of [m - l + 0.22, m + l - 0.22]) this.box(s - 0.07, s + 0.07, y - 0.42, y - 0.15, d, d + o.rail * 0.6, slab, this.mid) }
        this.rail(o.rail > 0.1 ? m - l : x0, o.rail > 0.1 ? m + l : x1, y, y + 1.02, R - 0.03, { k: 0, c: bars }, d)
        if (o.cloth) this.drape(x0 - 0.05, x1 + 0.05, top - 0.1, y + 0.75, d + 0.03, R + 0.02, o.cloth)
      } else if (o.cloth) this.drape(x0, x1, top - 0.05, y + h * 0.35, d + 0.02, d + 0.45, o.cloth)
      return { a: x0, b: x1, y0: y, y1: top }
    })
  }
  /** Cloth that hangs from the top of a window over the rail. */
  drape(a: number, b: number, y1: number, y0: number, d0: number, d1: number, c: string) {
    const t = this.mid, k = colour(c)
    for (const [f, e, i] of this.row.pieces(a, b)) {
      const p = this.row.point(f, d1, i), q = this.row.point(e, d1, i), r = this.row.point(e, d0, i), s = this.row.point(f, d0, i), n = this.row.normal(f, i)
      t.quad([[p[0], y0, p[1]], [q[0], y0, q[1]], [r[0], y1, r[1]], [s[0], y1, s[1]]], [n[0] * 0.8, 0.6, n[1] * 0.8], k, L.plain, true)
    }
    this.panel(a, b, y0 - 0.35, y0, d1, c, L.plain, t)
  }
  /** One storey: a wall with its windows. */
  storey(a: number, b: number, y0: number, y1: number, p: Paint, list: Win[] = [], d = 0, more: Hole[] = []) { this.wall(a, b, y0, y1, p, [...this.open(list, p, d), ...more], d) }

  /** A bay of glass that stands out from the wall, floors given by their heights. */
  bay(a: number, b: number, ys: number[], d: number, o: { c: string; glass?: string; n?: number; low?: number; arch?: boolean; rail?: string; foot?: boolean; head?: number }, J = 0) {
    const D = J + d, n = o.n ?? 3, post = 0.13, low = o.low ?? 0.75, y0 = ys[0], y9 = ys[ys.length - 1]
    this.flat(a, b, y0, J, D, under(o.c), true, this.body, L.plain, 0.8)
    if (o.foot) { this.box(a + 0.15, b - 0.15, y0 - 0.22, y0, J, D - 0.12, o.c); this.box(a + 0.4, b - 0.4, y0 - 0.42, y0 - 0.22, J, D - 0.35, o.c) }
    this.flat(a, b, y9, J, D, o.c, false, this.body)
    for (let f = 0; f + 1 < ys.length; f++) {
      const y = ys[f], z = ys[f + 1], w = (b - a - post) / n, g0 = y + low, g1 = z - 0.32, rise = o.arch ? (w - post) / 2 : 0
      this.panel(a, b, y, g0, D, o.c); this.panel(a, b, g1, z, D, o.c); this.box(a - 0.04, b + 0.04, z - 0.14, z + 0.02, J, D + 0.07, o.c); this.box(a - 0.02, b + 0.02, g0 - 0.06, g0, J, D + 0.04, o.c, this.mid)
      for (let j = 0; j <= n; j++) this.box(a + j * w, a + j * w + post, g0, g1, D - 0.1, D + 0.01, o.c, this.body)
      for (let j = 0; j < n; j++) {
        const x0 = a + j * w + post, x1 = a + (j + 1) * w, m = (x0 + x1) / 2
        this.glass(x0, x1, g0, g1, D - 0.08, o.glass ?? o.c)
        this.panel(x0 + 0.1, x1 - 0.1, y + 0.14, g0 - 0.12, D + 0.02, under(o.c), L.plain, this.fine)
        if (rise) { const q = this.bow(m, x1 - x0, g1 - rise, rise); this.plate([...q.slice(0, 5).reverse(), [x0, g1]] as P2[], D, o.c); this.plate([...q.slice(4), [x1, g1]] as P2[], D, o.c) }
      }
      for (const [s, k] of [[a, -1], [b, 1]] as const) { this.end(s, y, g0, J, D, o.c, k, this.body); this.end(s, g0, g1, J, D, '#6f7d85', k, this.body); this.end(s, g1, z, J, D, o.c, k, this.body); this.end(s, g0, g1, J + d * 0.42, J + d * 0.58, o.c, k, this.mid) }
      if (o.rail) this.rail(a, b, g0 - 0.05, g0 + 0.6, D + 0.06, { k: 0, c: o.rail }, J)
    }
  }
  /** Stones at a corner, long and short in turn. s: the corner, way: into the wall. */
  quoins(s: number, y0: number, y1: number, way: 1 | -1, c: string, high = 0.45, d = 0) { for (let y = y0, j = 0; y < y1 - 0.1; y += high, j++) { const w = j % 2 ? 0.42 : 0.68; this.box(Math.min(s, s + way * w), Math.max(s, s + way * w), y + 0.02, Math.min(y1, y + high - 0.02), d, d + 0.07, c, this.body, L.stone) } }
  /** Ledge along the wall. */
  ledge(a: number, b: number, y: number, h: number, d: number, c: string, J = 0) { this.box(a, b, y, y + h, J - 0.02, J + d, c) }
  /** The top of a house: a cornice with small blocks below it. */
  cornice(a: number, b: number, y: number, d: number, c: string, blocks = 0, J = 0) {
    this.box(a, b, y, y + 0.22, J - 0.1, J + d, c); this.box(a, b, y - 0.24, y, J - 0.05, J + d * 0.5, c)
    if (blocks) for (let s = a + blocks / 2; s < b - 0.1; s += blocks) this.box(s - 0.09, s + 0.09, y - 0.2, y, J, J + d * 0.86, c, this.mid)
  }
  /** Low wall on the roof with a back side, or a row of small columns between posts. */
  parapet(a: number, b: number, y: number, h: number, c: string, kind: 'wall' | 'columns' | 'rail' = 'wall', posts = 0, J = 0, cap = c) {
    if (kind === 'wall') { this.box(a, b, y, y + h, J - 0.25, J, c); this.panel(b, b, 0, 0, 0, c); this.back(a, b, y, y + h, J - 0.25, c); this.box(a, b, y + h, y + h + 0.1, J - 0.32, J + 0.07, cap) }
    else if (kind === 'columns') { this.box(a, b, y, y + 0.16, J - 0.22, J + 0.04, c); this.box(a, b, y + h - 0.12, y + h, J - 0.24, J + 0.06, c); this.back(a, b, y + h - 0.12, y + h, J - 0.24, c); this.rail(a, b, y + 0.16, y + h - 0.12, J - 0.08, { k: 3, c }) }
    else this.rail(a, b, y, y + h, J - 0.1, { k: 0, c: '#3a3c3e' })
    if (posts) { const n = Math.max(1, Math.round((b - a) / posts)); for (let j = 0; j <= n; j++) { const s = a + 0.2 + ((b - a - 0.4) * j) / n; this.box(s - 0.2, s + 0.2, y, y + h + 0.1, J - 0.3, J + 0.07, cap); this.back(s - 0.2, s + 0.2, y, y + h + 0.1, J - 0.3, cap); this.box(s - 0.25, s + 0.25, y + h + 0.1, y + h + 0.2, J - 0.35, J + 0.12, cap, this.mid) } }
  }
  /** The same wall seen from behind. */
  back(a: number, b: number, y0: number, y1: number, d: number, c: string, t = this.body) {
    const k = colour(c)
    for (const [f, e, i] of this.row.pieces(a, b)) { const p = this.row.point(f, d, i), q = this.row.point(e, d, i), n = this.row.normal((f + e) / 2, i); t.quad([[q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]]], [-n[0], 0, -n[1]], k, L.plain) }
  }
  /** Ground floor with a shop window, 8 awning, 9 glass, 11 café. */
  shop(a: number, b: number, y1: number, wish: number, front = 9, d = 0, c = '#cfc8ba') {
    this.ways.push({ a, b, y: 0, d })
    const { asked, got, lit } = this.shopping, id = got?.[asked.length] ?? wish, middle = this.row.point((a + b) / 2, d, this.row.wall((a + b) / 2))
    const way = this.row.normal((a + b) / 2, this.row.wall((a + b) / 2)); asked.push([middle[0], middle[1], wish, way[0], way[1]])
    const k = colour(c), u = ((this.cell++ * 5) % 16) + 0.001
    for (const [f, e, i] of this.row.pieces(a, b)) {
      const p = this.row.point(f, d, i), q = this.row.point(e, d, i), n = this.row.normal(f, i), t = this.body, at = t.count, v0 = u + ((f - a) / (b - a)) * 0.998, v1 = u + ((e - a) / (b - a)) * 0.998, l = front + (id + 0.5) / 1000
      t.vert(p[0], 0, p[1], n[0], 0, n[1], k, v0, 0, l, 0.85); t.vert(q[0], 0, q[1], n[0], 0, n[1], k, v1, 0, l, 0.85); t.vert(q[0], y1, q[1], n[0], 0, n[1], k, v1, 1, l); t.vert(p[0], y1, p[1], n[0], 0, n[1], k, v0, 1, l)
      t.idx.push(at, at + 1, at + 2, at, at + 2, at + 3)
      if (e - f > 1) lit.push({ ax: p[0], az: p[1], bx: q[0], bz: q[1], id, u, front })
    }
    if (front === 8 || front === 11) this.awning(a + 0.15, b - 0.15, y1 * 0.7, 1.15, front === 11 ? '#7b3b2c' : '#3d5a4c', d)
  }
  awning(a: number, b: number, y: number, out: number, c: string, d = 0) { this.drape(a, b, y, y - 0.42, d, d + out, c) }
  /** A lantern on a curved arm, as on many old walls here. */
  lantern(s: number, y: number, d = 0) {
    const t = this.mid, c = '#2b2b2c'
    this.box(s - 0.03, s + 0.03, y, y + 0.9, d, d + 0.05, c, t); this.box(s - 0.025, s + 0.025, y + 0.78, y + 0.84, d, d + 0.72, c, t); this.box(s - 0.025, s + 0.025, y + 0.4, y + 0.46, d, d + 0.4, c, t)
    this.box(s - 0.12, s + 0.12, y + 0.88, y + 1.28, d + 0.6, d + 0.84, '#e9e0c4', t, L.plain + 0.3); // lit at night, see textures.ts
    this.box(s - 0.17, s + 0.17, y + 1.28, y + 1.36, d + 0.55, d + 0.89, c, t); this.box(s - 0.08, s + 0.08, y + 1.36, y + 1.48, d + 0.64, d + 0.8, c, t); this.box(s - 0.13, s + 0.13, y + 0.83, y + 0.89, d + 0.59, d + 0.85, c, t)
  }
  vase(s: number, y: number, r: number, d: number, c: string) { this.box(s - r * 0.7, s + r * 0.7, y, y + r * 0.8, d - r * 0.7, d + r * 0.7, c); this.column(s, d, y + r * 0.8, y + r * 1.5, r * 0.4, c, 1.9); this.column(s, d, y + r * 1.5, y + r * 2.6, r * 0.8, c, 0.5); this.column(s, d, y + r * 2.6, y + r * 3.2, r * 0.36, c, 0.2) }
}

/** Slopes of clay tiles along a closed row of walls: up to a ridge, and down again to a yard. */
export function tileRing(t: Batch, p: P2[], y: number, out: number, deep: number, rise: number, c: string, back = true) {
  const m: P2 = [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2], row = new Row([m, ...p.slice(1), p[0], m], new Array(p.length + 2).fill(false)), k = colour(c)
  const strip = (d0: number, y0: number, d1: number, y1: number, layer: number, flip = false) => {
    for (const [f, e, i] of row.pieces(0, row.length)) {
      const q = [row.point(f, d0, i), row.point(e, d0, i), row.point(e, d1, i), row.point(f, d1, i)], n = row.normal((f + e) / 2, i), l = Math.hypot(d1 - d0, y1 - y0), s = flip ? -1 : 1, up = Math.abs(d0 - d1) / l, side = ((y1 - y0) / l) * Math.sign(d0 - d1), at = t.count, v = [0, 0, l, l]
      q.forEach((r, j) => t.vert(r[0], j < 2 ? y0 : y1, r[1], n[0] * side * s, up * s, n[1] * side * s, k, ((j === 0 || j === 3 ? f : e) + (j > 1 ? (j === 2 ? 1 : -1) * 0 : 0)) / 1.9, v[j] / 2.4, layer, flip ? 0.6 : 1))
      if (d0 > d1 !== flip) t.idx.push(at, at + 1, at + 2, at, at + 2, at + 3); else t.idx.push(at, at + 2, at + 1, at, at + 3, at + 2)
    }
  }
  strip(out, y, -deep, y + rise, L.tiles)
  if (back) strip(-deep * 2, y + 0.1, -deep, y + rise, L.tiles)
  strip(out, y - 0.02, -0.1, y - 0.02, L.plain, true)
  const edge = new Draw(row, t, t, t, t, () => 0.5)
  edge.panel(0, row.length, y - 0.14, y + 0.02, out, '#a8745a')
}
