import type { City } from './city'
import type { Vec } from './collision'

export interface Route { points: Vec[]; metres: number }
/** car = cars may drive this way. road = it is a car street. one = one-way street. */
export interface Edge { n: number; d: number; car: boolean; road: boolean; one: boolean; w: number; ring: boolean }
interface Edge2 { ax: number; az: number; bx: number; bz: number; half: number; road: boolean }
interface Node extends Vec { to: Edge[] }

/** The street network. Cars follow one-way streets, people on foot do not have to. */
export class Navigation {
  nodes: Node[] = []
  edges: { a: number; b: number; there: boolean; back: boolean }[] = []
  /** The biggest network where every point can be reached from every other. */
  main: Record<'car' | 'foot', Set<number>>

  constructor(city: City) {
    const ids = new Map<string, number>()
    const id = (x: number, z: number) => {
      const key = `${x},${z}`
      let n = ids.get(key)
      if (n === undefined) { ids.set(key, (n = this.nodes.length)); this.nodes.push({ x, z, to: [] }) }
      return n
    }
    for (const r of city.roads) for (let i = 0; i + 3 < r.p.length; i += 2) {
      const a = id(r.p[i], r.p[i + 1]), b = id(r.p[i + 2], r.p[i + 3]), car = !!r.c
      if (a === b) continue
      const d = Math.hypot(this.nodes[a].x - this.nodes[b].x, this.nodes[a].z - this.nodes[b].z)
      const there = car && r.o !== -1, back = car && r.o !== 1, more = { d, road: car, one: !!r.o, w: r.w, ring: !!r.j }
      this.nodes[a].to.push({ n: b, car: there, ...more })
      this.nodes[b].to.push({ n: a, car: back, ...more })
      this.edges.push({ a, b, there, back })
    }
    this.main = { car: this.largest(true), foot: this.largest(false) }
  }

  private largest(cars: boolean) {
    const from: number[][] = this.nodes.map(() => [])
    this.nodes.forEach((n, i) => n.to.forEach(e => { if (!cars || e.car) from[e.n].push(i) }))
    const spread = (s: number, next: (n: number) => number[]) => {
      const seen = new Set([s]), todo = [s]
      while (todo.length) for (const n of next(todo.pop()!)) if (!seen.has(n)) { seen.add(n); todo.push(n) }
      return seen
    }
    let best = new Set<number>()
    const tried = new Set<number>()
    for (let s = 0; s < this.nodes.length; s++) {
      if (tried.has(s) || (cars && !this.nodes[s].to.some(e => e.car))) continue
      const ahead = spread(s, n => this.nodes[n].to.filter(e => !cars || e.car).map(e => e.n)), behind = spread(s, n => from[n])
      const both = new Set([...ahead].filter(n => behind.has(n)))
      both.forEach(n => tried.add(n))
      if (both.size > best.size) best = both
    }
    return best
  }

  private cells = new Map<string, Edge2[]>()
  /** Is this point on the roadway of any car street (or within `margin` of it)? For paths, only their middle counts. */
  onStreet(x: number, z: number, margin = 0.35, onlyCars = false) {
    if (!this.cells.size) for (const e of this.edges) {
      const a = this.nodes[e.a], b = this.nodes[e.b], t = a.to.find(o => o.n === e.b)!, half = t.road ? t.w / 2 : Math.min(0.6, t.w / 4), n = Math.ceil(t.d / 8)
      const line = { ax: a.x, az: a.z, bx: b.x, bz: b.z, half, road: t.road }, seen = new Set<string>()
      for (let i = 0; i <= n; i++) for (const ox of [-15, 0, 15]) for (const oz of [-15, 0, 15]) {
        const key = `${Math.floor((a.x + ((b.x - a.x) * i) / n + ox) / 15)},${Math.floor((a.z + ((b.z - a.z) * i) / n + oz) / 15)}`
        if (seen.has(key)) continue
        seen.add(key)
        const l = this.cells.get(key)
        if (l) l.push(line)
        else this.cells.set(key, [line])
      }
    }
    return (this.cells.get(`${Math.floor(x / 15)},${Math.floor(z / 15)}`) ?? []).some(e => {
      if (onlyCars && !e.road) return false
      const dx = e.bx - e.ax, dz = e.bz - e.az, t = Math.max(0, Math.min(1, ((x - e.ax) * dx + (z - e.az) * dz) / (dx * dx + dz * dz || 1)))
      return Math.hypot(x - e.ax - dx * t, z - e.az - dz * t) < e.half + (e.road ? margin : 0)
    })
  }

  /** Is this point on the asphalt? */
  onRoad(x: number, z: number, margin = 0) { return this.onStreet(x, z, margin, true) }

  /** Junctions: how many different car streets meet at a point. */
  arms(n: number) { return this.nodes[n].to.filter(e => e.road).length }

  private wide = new Map<number, number>()
  /** How far from its middle a junction begins: half of the widest street, and a little. */
  reach(n: number) {
    let r = this.wide.get(n)
    if (r === undefined) this.wide.set(n, (r = Math.max(...this.nodes[n].to.filter(e => e.road).map(e => e.w), 4) / 2 + 2.3))
    return r
  }
  /** The next junction on the way. Streets are drawn in short pieces, so it can be a few pieces ahead.
   *  dist = metres to its middle, line = metres to where a driver waits, out = the street behind it. */
  ahead(a: number, way: (Edge | null)[], left: number): { n: number; dist: number; line: number; from: number; into: Edge; out: Edge | null } | null {
    let dist = left, from = a
    for (let i = 0; i < way.length; i++) {
      const e = way[i]
      if (!e) return null
      if (i) dist += e.d
      if (dist > 45) return null
      if (this.arms(e.n) >= 3) return { n: e.n, dist, line: dist - (this.arms(from) >= 3 ? Math.min(this.reach(e.n), e.d * 0.45) : this.reach(e.n)), from, into: e, out: way[i + 1] ?? null }
      from = e.n
    }
    return null
  }

  /** Use connected streets for routing, but any mapped street for placing scenery. */
  spot(p: Vec, cars: boolean, scope: 'main' | 'all' = 'main'): Vec & { heading: number; w: number } {
    const c = this.closest(p, cars, scope)
    if (!c) return { ...p, heading: 0, w: 5 }
    const [a, b] = c.there ? [this.nodes[c.a], this.nodes[c.b]] : [this.nodes[c.b], this.nodes[c.a]]
    return { x: c.x, z: c.z, heading: Math.atan2(b.x - a.x, b.z - a.z), w: this.nodes[c.a].to.find(e => e.n === c.b)?.w ?? 5 }
  }

  private closest(p: Vec, cars: boolean, scope: 'main' | 'all' = 'main') {
    const net = this.main[cars ? 'car' : 'foot']
    let best = Infinity, hit = { a: 0, b: 0, x: 0, z: 0, there: true, back: true }
    for (const e of this.edges) {
      if (cars && !e.there && !e.back) continue
      if (scope === 'main' && (!net.has(e.a) || !net.has(e.b))) continue
      const a = this.nodes[e.a], b = this.nodes[e.b], dx = b.x - a.x, dz = b.z - a.z
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)))
      const x = a.x + dx * t, z = a.z + dz * t, d = Math.hypot(x - p.x, z - p.z)
      if (d < best) { best = d; hit = { a: e.a, b: e.b, x, z, there: !cars || e.there, back: !cars || e.back } }
    }
    return best < Infinity ? hit : null
  }

  route(from: Vec, to: Vec, cars: boolean): Route | null {
    const s = this.closest(from, cars), g = this.closest(to, cars)
    if (!s || !g) return null
    const N = this.nodes, len = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.z - b.z)
    let points: Vec[] = [s, g].map(({ x, z }) => ({ x, z }))
    const onward = len(N[s.a], g) >= len(N[s.a], s)
    const same = s.a === g.a && s.b === g.b && (onward ? s.there : s.back)
    if (!same) {
      const cost = new Map<number, number>()
      if (s.back) cost.set(s.a, len(s, N[s.a]))
      if (s.there) cost.set(s.b, len(s, N[s.b]))
      const back = new Map<number, number>(), done = new Set<number>()
      const heap: [number, number][] = []
      const put = (f: number, n: number) => {
        let i = heap.push([f, n]) - 1
        while (i && heap[(i - 1) >> 1][0] > heap[i][0]) { const p = (i - 1) >> 1; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p }
      }
      const take = () => {
        const top = heap[0], last = heap.pop()!
        if (heap.length) {
          heap[0] = last
          for (let i = 0; ;) {
            let m = i
            for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c
            if (m === i) break
            ;[heap[m], heap[i]] = [heap[i], heap[m]]
            i = m
          }
        }
        return top[1]
      }
      for (const [n, c] of cost) put(c + len(N[n], g), n)
      let end = -1, best = Infinity
      while (heap.length) {
        if (heap[0][0] >= best) break
        const n = take()
        if (done.has(n)) continue
        done.add(n)
        const c = cost.get(n)!
        if ((n === g.a && g.there) || (n === g.b && g.back)) { const total = c + len(N[n], g); if (total < best) { best = total; end = n } }
        for (const e of N[n].to) {
          if ((cars && !e.car) || c + e.d >= (cost.get(e.n) ?? Infinity)) continue
          cost.set(e.n, c + e.d)
          back.set(e.n, n)
          put(c + e.d + len(N[e.n], g), e.n)
        }
      }
      if (end < 0) return null
      const middle: Vec[] = []
      for (let n: number | undefined = end; n !== undefined; n = back.get(n)) middle.unshift({ x: N[n].x, z: N[n].z })
      points = [points[0], ...middle, points[1]]
    }
    let metres = len(from, points[0]) + len(points.at(-1)!, to)
    for (let i = 1; i < points.length; i++) metres += len(points[i - 1], points[i])
    return { points, metres }
  }
}
