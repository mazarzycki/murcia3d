import type { Collision, Vec } from './collision'
import type { Navigation } from './navigation'
import { alongRedonda } from './places'

/** along: on a pavement or footpath. corner: around a street corner. cross: over the roadway. */
export interface Link { n: number; d: number; kind: 'along' | 'corner' | 'cross' }
interface Point extends Vec { to: Link[] }

/** Where people can walk: a pavement on each side of every street that has room for one, footpaths, corners and crossings. */
export class Sidewalks {
  points: Point[] = []
  /** Stretches along streets and paths, to place people on. */
  stretches: { a: number; b: number }[] = []

  constructor(net: Navigation, private world: Collision) {
    const N = net.nodes, round = new Map<number, { p: number; angle: number; edge: number }[]>()
    const add = (p: Vec) => this.points.push({ x: p.x, z: p.z, to: [] }) - 1
    const back = (n: number, dx: number, dz: number, road: boolean) => { // how far to stay away from the middle of a junction
      let half = 0
      for (const t of N[n].to) {
        if (!t.road) continue
        const o = N[t.n], c = ((o.x - N[n].x) * dx + (o.z - N[n].z) * dz) / (t.d || 1)
        if (road && Math.abs(c) > 0.85) continue // the same street, going on
        half = Math.max(half, t.w / 2 + 0.9)
      }
      return half
    }
    net.edges.forEach((e, i) => {
      const a = N[e.a], b = N[e.b], t = a.to.find(o => o.n === e.b)!, d = t.d
      if (d < 0.05) return
      const dx = (b.x - a.x) / d, dz = (b.z - a.z) / d
      let from = back(e.a, dx, dz, t.road), to = back(e.b, -dx, -dz, t.road)
      if (from + to > d * 0.9) { const k = (d * 0.9) / (from + to); from *= k; to *= k }
      const spot = (at: number, o: number) => ({ x: a.x + dx * at - dz * o, z: a.z + dz * at + dx * o })
      const fits = (o: number, near: number) => { // no wall in between, and not on another roadway
        let bad = 0
        const n = Math.max(1, Math.ceil((d - from - to) / 4))
        for (let k = 0; k <= n; k++) {
          const at = from + ((d - from - to) * k) / n, p = spot(at, o)
          if (t.road && alongRedonda(p.x, p.z)) return false
          if (this.world.clear(spot(at, 0), spot(at, o + Math.sign(o) * 0.3), 0.5) < 1 || !this.world.isFree(p.x, p.z, 0.25)) return false
          if (t.road && Math.abs(o) > t.w / 2 && net.onRoad(p.x, p.z, near)) bad++
        }
        return bad <= n * 0.12
      }
      const rows: number[] = []
      if (!t.road) rows.push(0)
      else {
        for (const s of [-1, 1]) { const o = [1.25, 0.9, 0.6, 0.35].map(v => (t.w / 2 + v) * s).find(v => fits(v, -0.1)); if (o !== undefined) rows.push(o) }
        // Narrow old streets have no pavement at all: people keep close to the walls.
        if (!rows.length && t.w < 6.3) for (const s of [-1, 1]) { const o = (t.w / 2 - 0.3) * s; if (fits(o, 0)) rows.push(o) }
      }
      for (const o of rows) {
        const p = add(spot(from, o)), q = add(spot(d - to, o)), len = Math.max(0.1, d - from - to)
        this.join(p, q, len, 'along')
        this.stretches.push({ a: p, b: q })
        for (const [n, k] of [[e.a, p], [e.b, q]] as const) {
          const list = round.get(n) ?? []
          list.push({ p: k, angle: Math.atan2(this.points[k].z - N[n].z, this.points[k].x - N[n].x), edge: i })
          round.set(n, list)
        }
      }
    })
    // Around each junction neighbours are joined: two sides of one street by a crossing, two streets by a corner.
    for (const [n, list] of round) {
      if (list.length < 2) continue
      list.sort((p, q) => p.angle - q.angle)
      const arms = N[n].to.length, meets = arms > 2 || N[n].to.some(t => !t.road) // a bend is no place to cross
      for (let i = 0; i < (list.length === 2 ? 1 : list.length); i++) {
        const p = list[i], q = list[(i + 1) % list.length], A = this.points[p.p], B = this.points[q.p], d = Math.hypot(A.x - B.x, A.z - B.z)
        let road = 0
        const steps = Math.max(2, Math.ceil(d / 0.8))
        for (let k = 1; k < steps; k++) if (net.onRoad(A.x + ((B.x - A.x) * k) / steps, A.z + ((B.z - A.z) * k) / steps, -0.25)) road += d / steps
        if (this.world.clear(A, B, 0.5) < 1) continue
        if (road > 1.2) { if (meets && d < 20) this.join(p.p, q.p, d, 'cross') } else this.join(p.p, q.p, Math.max(0.05, d), 'corner')
      }
    }
    this.keepLargest()
  }
  private join(a: number, b: number, d: number, kind: Link['kind']) { this.points[a].to.push({ n: b, d, kind }); this.points[b].to.push({ n: a, d, kind }) }
  private keepLargest() {
    const group = new Int32Array(this.points.length).fill(-1), sizes: number[] = []
    for (let s = 0; s < group.length; s++) {
      if (group[s] >= 0) continue
      const todo = [s], id = sizes.push(0) - 1
      group[s] = id
      while (todo.length) for (const t of this.points[todo.pop()!].to) { if (group[t.n] < 0) { group[t.n] = id; todo.push(t.n) } sizes[id] += t.d }
    }
    // Every part that is long enough for a walk may have people.
    this.stretches = this.stretches.filter(e => sizes[group[e.a]] > 160)
  }

  private closest(p: Vec) {
    let best = -1, d = Infinity
    this.points.forEach((q, i) => { if (!q.to.length) return; const e = Math.hypot(q.x - p.x, q.z - p.z); if (e < d) { d = e; best = i } })
    return best
  }
  /** A way over pavements and crossings, shorter than `limit` metres. */
  route(from: Vec, to: Vec, limit = 400): Vec[] | null {
    const s = this.closest(from), g = this.closest(to)
    if (s < 0 || g < 0) return null
    const cost = new Map([[s, 0]]), prev = new Map<number, number>(), open = new Set([s])
    while (open.size) {
      let n = -1, f = Infinity
      for (const o of open) { const c = cost.get(o)! + Math.hypot(this.points[o].x - this.points[g].x, this.points[o].z - this.points[g].z); if (c < f) { f = c; n = o } }
      if (n === g) { const way: Vec[] = []; for (let k: number | undefined = g; k !== undefined; k = prev.get(k)) way.unshift({ x: this.points[k].x, z: this.points[k].z }); return way }
      open.delete(n)
      for (const t of this.points[n].to) {
        const c = cost.get(n)! + t.d * (t.kind === 'cross' ? 2 : 1)
        if (c < limit && c < (cost.get(t.n) ?? Infinity)) { cost.set(t.n, c); prev.set(t.n, n); open.add(t.n) }
      }
    }
    return null
  }
}
