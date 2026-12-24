import type { City } from './city'
import type { Vec } from './collision'

export interface Route { points: Vec[]; metres: number }
interface Node extends Vec { to: { n: number; d: number; car: boolean }[] }

/** Finds the shortest way along the streets. One-way signs are ignored for now. */
export class Navigation {
  private nodes: Node[] = []
  private edges: { a: number; b: number; car: boolean }[] = []
  private main: Record<'car' | 'foot', Set<number>>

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
      this.nodes[a].to.push({ n: b, d, car })
      this.nodes[b].to.push({ n: a, d, car })
      this.edges.push({ a, b, car })
    }
    this.main = { car: this.largest(true), foot: this.largest(false) }
  }

  /** The biggest connected network, so a route never starts in a cut-off yard. */
  private largest(cars: boolean) {
    const seen = new Set<number>()
    let best = new Set<number>()
    for (let s = 0; s < this.nodes.length; s++) {
      if (seen.has(s)) continue
      const group = new Set([s]), todo = [s]
      seen.add(s)
      while (todo.length) for (const e of this.nodes[todo.pop()!].to)
        if ((!cars || e.car) && !seen.has(e.n)) { seen.add(e.n); group.add(e.n); todo.push(e.n) }
      if (group.size > best.size) best = group
    }
    return best
  }

  private closest(p: Vec, cars: boolean) {
    const net = this.main[cars ? 'car' : 'foot']
    let best = Infinity, hit = { a: 0, b: 0, x: 0, z: 0 }
    for (const e of this.edges) {
      if ((cars && !e.car) || !net.has(e.a)) continue
      const a = this.nodes[e.a], b = this.nodes[e.b], dx = b.x - a.x, dz = b.z - a.z
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)))
      const x = a.x + dx * t, z = a.z + dz * t, d = Math.hypot(x - p.x, z - p.z)
      if (d < best) { best = d; hit = { a: e.a, b: e.b, x, z } }
    }
    return best < Infinity ? hit : null
  }

  route(from: Vec, to: Vec, cars: boolean): Route | null {
    const s = this.closest(from, cars), g = this.closest(to, cars)
    if (!s || !g) return null
    const N = this.nodes, len = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.z - b.z)
    let points: Vec[] = [s, g].map(({ x, z }) => ({ x, z }))
    const same = (s.a === g.a && s.b === g.b) || (s.a === g.b && s.b === g.a)
    if (!same) {
      const cost = new Map([[s.a, len(s, N[s.a])], [s.b, len(s, N[s.b])]]), back = new Map<number, number>(), done = new Set<number>()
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
        if (n === g.a || n === g.b) { const total = c + len(N[n], g); if (total < best) { best = total; end = n } }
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
