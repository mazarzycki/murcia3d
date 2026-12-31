import { STREET, THINGS, type Collision, type Vec } from './collision'
import type { Navigation, Route } from './navigation'
import { alongRedonda } from './places'

/** along: on a pavement or footpath. corner: around a street corner. cross: over the roadway. */
export interface Link { n: number; d: number; kind: 'along' | 'corner' | 'cross' }
interface Point extends Vec { to: Link[] }
/** A metre on the roadway counts as much as this many on the pavement. */
const CROSS = 1.6

/** Streets continue out of town for traffic. A pavement ends a step before the map wall. */
function lastFooting(world: Collision, inside: Vec, outside: Vec) {
  while (Math.hypot(inside.x - outside.x, inside.z - outside.z) > 0.02) {
    const mid = { x: (inside.x + outside.x) / 2, z: (inside.z + outside.z) / 2 }
    if (world.atEdge(mid, 0.4)) outside = mid
    else inside = mid
  }
  return inside
}

/** Where people can walk: a pavement on each side of every street that has room for one, footpaths, corners and crossings. */
export class Sidewalks {
  points: Point[] = []
  /** Stretches along streets and paths, to place people on. */
  stretches: { a: number; b: number }[] = []

  constructor(net: Navigation, private world: Collision) {
    const N = net.nodes, round = new Map<number, { p: number; angle: number; edge: number }[]>()
    const add = (p: Vec) => this.points.push({ x: p.x, z: p.z, to: [] }) - 1
    // At bends the two paths can meet right against a wall. Move their
    // common endpoint by the same amount, before measuring or linking them.
    const stand = (p: Vec, radius: number) => {
      const q = { ...p }, shift = world.push(q, radius, STREET | THINGS)
      if ((!shift.x && !shift.z) || world.overWater(q.x, q.z) || world.clear(p, q, 0, STREET | THINGS) < 1) return p
      return q
    }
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
        // A projecting corner can fall between the four-metre samples. Trace
        // the whole line and the walker's outer shoulder past building walls.
        const clear = (o: number) => world.clear(spot(from, o), spot(d - to, o), 1.5) === 1
        for (const s of [-1, 1]) {
          let pinched = false, best: number | undefined
          for (const gap of [1.25, 0.9, 0.6, 0.35, 0, -0.4]) {
            if (gap <= 0 && !pinched) break // only use the kerb to get past a corner
            const o = (t.w / 2 + gap) * s
            if (!fits(o, -0.1)) continue
            pinched = true
            if (!clear(o)) continue
            best = o // prefer a clear shoulder, but keep a narrow path if the centre is open
            if (clear(o + s * 0.35)) break
          }
          // Rows of trees stand just where people would walk. Pass beside them where there is room.
          if (best !== undefined) {
            const open = (o: number) => [0, -0.35, 0.35].every(k => world.clear(spot(from, o + k), spot(d - to, o + k), 0.5) === 1)
            const posts = (o: number) => { let n = 0; for (let at = from; at < d - to; at += 0.4) { const p = spot(at, o); if (!world.isFree(p.x, p.z, 0.35)) n++ } return n }
            if (!open(best)) {
              const first = best
              let fewest = posts(first)
              for (const gap of [1.6, 1.95, 0.9, 0.6]) {
                if (!fewest) break
                const o = (t.w / 2 + gap) * s
                // Not to the other side of a railing
                if ([from, d - to].some(at => world.clear(spot(at, first), spot(at, o), 0.5) < 1)) continue
                if (!fits(o, -0.1) || !clear(o) || !clear(o + s * 0.35)) continue
                if (world.clear(spot(from, o), spot(d - to, o), 0.5) < 1) continue // something stands right on it
                const n = open(o) ? 0 : posts(o)
                if (n < fewest) { fewest = n; best = o }
              }
            }
            rows.push(best)
          }
        }
        // Narrow old streets have no pavement at all: people keep close to the walls.
        if (!rows.length && t.w < 6.3) for (const s of [-1, 1]) {
          const o = (t.w / 2 - 0.3) * s
          if (!fits(o, 0)) continue
          if (clear(o)) rows.push(o)
          else if (fits(o - 0.1 * s, 0) && clear(o - 0.1 * s)) rows.push(o - 0.1 * s)
        }
        // Where the walls are crooked, the middle of the street is left. Only in the west: elsewhere everybody would get another way.
        if (!rows.length && t.w < 6.3 && Math.max(a.x, b.x) < -455) { const o = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6].find(v => fits(v, 0) && clear(v)); if (o !== undefined) rows.push(o) }
      }
      for (const o of rows) {
        let start = spot(from, o), end = spot(d - to, o)
        const cutStart = world.atEdge(start, 0.4), cutEnd = world.atEdge(end, 0.4)
        if (cutStart && cutEnd) {
          const middle = spot((from + d - to) / 2, o)
          if (world.atEdge(middle, 0.4)) continue
          start = lastFooting(world, middle, start)
        } else if (cutStart) start = lastFooting(world, end, start)
        if (cutEnd) end = lastFooting(world, start, end)
        // Off the roadway leave another 20 cm for projecting stonework.
        const radius = t.road ? 0.36 : 0.55
        start = stand(start, radius)
        end = stand(end, radius)
        const len = Math.hypot(start.x - end.x, start.z - end.z)
        if ((cutStart || cutEnd) && len < 0.4) continue
        const p = add(start), q = add(end)
        this.join(p, q, Math.max(0.1, len), 'along')
        this.stretches.push({ a: p, b: q })
        for (const [n, k] of [[e.a, p], [e.b, q]] as const) {
          if (k === p ? cutStart : cutEnd) continue // no junction outside the playable city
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

  private squares?: Map<string, [number, number, number, number][]>
  /** Do people walk closer than `gap` metres to this place? */
  near(x: number, z: number, gap: number) {
    const W = 6
    if (!this.squares) {
      const lines = (this.squares = new Map())
      this.points.forEach((p, i) => {
        for (const l of p.to) {
          if (l.n < i) continue
          const q = this.points[l.n], n = Math.max(1, Math.ceil(l.d / 3)), seen = new Set<string>()
          for (let k = 0; k <= n; k++) {
            const key = `${Math.floor((p.x + ((q.x - p.x) * k) / n) / W)},${Math.floor((p.z + ((q.z - p.z) * k) / n) / W)}`
            if (seen.has(key)) continue
            seen.add(key)
            const list = lines.get(key)
            if (list) list.push([p.x, p.z, q.x, q.z])
            else lines.set(key, [[p.x, p.z, q.x, q.z]])
          }
        }
      })
    }
    const cx = Math.floor(x / W), cz = Math.floor(z / W)
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [ax, az, bx, bz] of this.squares.get(`${cx + a},${cz + b}`) ?? []) {
      const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < gap) return true
    }
    return false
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
  /** The closest place on any pavement, footpath or crossing: between which points, and how far from the first one. */
  private onto(p: Vec) {
    let best = Infinity, hit: { a: number; b: number; x: number; z: number; from: number; left: number; k: number } | null = null
    this.points.forEach((q, a) => {
      if (Math.abs(q.x - p.x) > 90 && Math.abs(q.z - p.z) > 90) return
      for (const l of q.to) {
        if (l.n < a) continue
        const o = this.points[l.n], dx = o.x - q.x, dz = o.z - q.z, t = Math.max(0, Math.min(1, ((p.x - q.x) * dx + (p.z - q.z) * dz) / (dx * dx + dz * dz || 1))), x = q.x + dx * t, z = q.z + dz * t, d = Math.hypot(x - p.x, z - p.z)
        if (d < best) { best = d; const long = Math.hypot(dx, dz); hit = { a, b: l.n, x, z, from: long * t, left: long * (1 - t), k: l.kind === 'cross' ? CROSS : 1 } }
      }
    })
    return hit as { a: number; b: number; x: number; z: number; from: number; left: number; k: number } | null
  }
  /** The best way for somebody on foot, on pavements and over crossings, however far. Null if there is none. */
  walk(from: Vec, to: Vec): Route | null {
    const s = this.onto(from), g = this.onto(to), P = this.points
    if (!s || !g) return null
    const far = (n: number) => Math.hypot(P[n].x - g.x, P[n].z - g.z), cost = new Map<number, number>(), back = new Map<number, number>(), done = new Set<number>(), heap: [number, number][] = []
    const put = (f: number, n: number) => { let i = heap.push([f, n]) - 1; while (i && heap[(i - 1) >> 1][0] > heap[i][0]) { const p = (i - 1) >> 1; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p } }
    const take = () => {
      const top = heap[0], last = heap.pop()!
      if (heap.length) { heap[0] = last; for (let i = 0; ;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m } }
      return top
    }
    let way: Vec[] | null = null, best = Infinity, end = -1
    if (s.a === g.a && s.b === g.b) { best = Math.abs(s.from - g.from) * s.k; way = [] }
    for (const [n, c] of [[s.a, s.from], [s.b, s.left]]) { cost.set(n, c * s.k); put(c * s.k + far(n), n) }
    while (heap.length) {
      const [f, n] = take()
      if (f >= best) break
      if (done.has(n)) continue
      done.add(n)
      const c = cost.get(n)!
      for (const [e, d] of [[g.a, g.from], [g.b, g.left]]) if (n === e && c + d * g.k < best) { best = c + d * g.k; end = n }
      for (const l of P[n].to) { const q = c + l.d * (l.kind === 'cross' ? CROSS : 1); if (q < (cost.get(l.n) ?? Infinity)) { cost.set(l.n, q); back.set(l.n, n); put(q + far(l.n), l.n) } }
    }
    if (end >= 0) { way = []; for (let n: number | undefined = end; n !== undefined; n = back.get(n)) way.unshift({ x: P[n].x, z: P[n].z }) }
    if (!way) return null
    const points = [{ x: s.x, z: s.z }, ...way, { x: g.x, z: g.z }]
    if (Math.hypot(to.x - g.x, to.z - g.z) > 0.8 && this.world.clear(g, to, 0.5) === 1) points.push({ x: to.x, z: to.z })
    let metres = Math.hypot(from.x - s.x, from.z - s.z)
    for (let i = 1; i < points.length; i++) metres += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z)
    return { points, metres }
  }
}
