import type { City } from './city'
import type { Collision, Vec } from './collision'
import type { Edge, Navigation } from './navigation'
import type { Signals } from './signals'
import { IDLE, Vehicle } from './vehicle'

/** Steers towards a point at the given speed. Shared by everyone who is not the player. */
export function steerTo(c: Vehicle, t: Vec, goal: number, dt: number, world: Collision, sharp = 2.1) {
  const want = Math.atan2(t.x - c.x, t.z - c.z), err = Math.atan2(Math.sin(want - c.heading), Math.cos(want - c.heading)), v = c.speed
  if (goal < 0.4 && Math.abs(v) < 0.8) return c.step(dt, IDLE, world)
  c.step(dt, { throttle: v < goal - 0.3 ? (goal > 13 ? 1 : 0.5) : v > goal + 0.8 && v > 0.8 ? -Math.min(1, (v - goal) * 0.3) : 0.02, steer: Math.max(-1, Math.min(1, -err * sharp)), handbrake: false }, world)
}

const NEAR = 75, FAR = 230
/** Metres from the middle of the street to the middle of a lane, positive to the right. */
const laneOffset = (e: Edge, lane: number) => (e.one ? (e.w >= 6.4 ? (lane < 0.5 ? -1 : 1) * e.w * 0.22 : 0) : Math.min(e.w / 4, 2.4))
/** Does a parked car here leave every lane free? */
export function besideLanes(net: Navigation, x: number, z: number, free = 1.98) {
  return !net.nodes.some(a => Math.abs(a.x - x) < 160 && Math.abs(a.z - z) < 160 && a.to.some(e => {
    if (!e.car) return false
    const b = net.nodes[e.n], dx = (b.x - a.x) / e.d, dz = (b.z - a.z) / e.d, px = x - a.x, pz = z - a.z, along = px * dx + pz * dz, side = -px * dz + pz * dx
    if (along < -2 || along > e.d + 2) return false
    return (e.one && e.w >= 6.4 ? [0, 1] : [0]).some(l => Math.abs(side - laneOffset(e, l)) < free)
  }))
}

interface Pilot { car: Vehicle; a: number; e: Edge; next: Edge | null; after: Edge | null; out: { path: Vec[]; i: number } | null; lane: number; wait: number; stuck: number; hurry: number; look: number; aim: number; left: number; line: number; patience: number
  /** Going round something that stands in the way: what it is, and how far to the side (right is positive). */
  round: Vec | null; aside: number; back: number; lost: number; box: number
  /** The junction ahead and how far away it is, and the one that was passed last. */
  to: number; dist: number; last: number
  /** When it is this driver's turn there, in seconds. Whoever comes first goes first. */
  due: number; sway: number }
/** Someone in the street. Without a pace we do not know whether they move. */
type Walker = Vec & { pace?: number; heading?: number }

/** Cars with drivers. They use the same physics as the player's car. */
export class Traffic {
  pilots: Pilot[] = []
  onHonk = (_: Vehicle) => {}
  private starts: { a: number; e: Edge }[] = []
  private good = new Set<Edge>()
  /** Every street that leads somewhere, also those that are closed tonight. */
  private every = new Set<Edge>()
  private exits = new Map<number, Vec[]>()
  constructor(private net: Navigation, private world: Collision, private cars: Vehicle[], private rnd: () => number, private make: () => { colour: number; kind: number }, private signals: Signals | null = null, city: City | null = null) {
    this.plan(city)
    this.every = this.good
    this.group()
    net.nodes.forEach((n, a) => { for (const e of n.to) if (this.good.has(e) && e.d > 6) this.starts.push({ a, e }) })
  }
  /** Finds the streets that lead somewhere: on through the city, or out of the map. Dead ends are left out. */
  private plan(city: City | null) {
    const N = this.net.nodes
    if (city) {
      N.forEach((n, i) => {
        if (!this.world.atEdge(n, 1.6)) return
        const into = this.net.edges.find(e => (e.a === i && e.back) || (e.b === i && e.there))
        if (into) this.exits.set(i, this.wayOut(city, n, N[into.a === i ? into.b : into.a]))
      })
    }
    N.forEach(n => n.to.forEach(e => { if (e.car) this.good.add(e) }))
    this.prune()
  }
  /** Closes streets for everyone but the player, for example for a procession. Whoever is in them drives out. */
  close(shut: Set<Edge> | null) {
    this.good = new Set(shut ? [...this.every].filter(e => !shut.has(e)) : this.every)
    if (shut) this.prune()
  }
  private prune() {
    const N = this.net.nodes
    for (let changed = true; changed;) {
      changed = false
      N.forEach((_, a) => {
        for (const e of N[a].to) if (this.good.has(e) && !this.exits.has(e.n) && !N[e.n].to.some(t => t.n !== a && this.good.has(t))) { this.good.delete(e); changed = true }
      })
    }
  }
  /** Corners that lie close together are one junction. Only cars that do not cross each other are on it at the same time. */
  private box = new Map<number, number>()
  private inside = new Map<number, Pilot[]>()
  private cycling = new Map<number, number[]>() // headings of the cyclists on a junction
  private group() {
    const N = this.net.nodes, corner = N.map((n, i) => this.net.arms(i) >= 3 && n.to.some(e => this.good.has(e)) && !n.to.some(e => e.ring))
    N.forEach((first, i) => {
      if (!corner[i] || this.box.has(i)) return
      const todo = [i]
      this.box.set(i, i)
      while (todo.length) for (const e of N[todo.pop()!].to) if (e.road && e.d < 14 && corner[e.n] && !this.box.has(e.n) && Math.hypot(N[e.n].x - first.x, N[e.n].z - first.z) < 24) { this.box.set(e.n, i); todo.push(e.n) }
    })
  }
  private turns(p: Pilot) { // sine of the bend that this driver is about to take, to the left is positive
    const N = this.net.nodes
    let most = 0, a = p.a
    for (const [e, f] of [[p.e, p.next], [p.next, p.after]] as const) {
      if (!e || !f) break
      const u = N[a], v = N[e.n], w = N[f.n], s = ((v.x - u.x) * -(w.z - v.z) + (v.z - u.z) * (w.x - v.x)) / (e.d * f.d || 1)
      if (this.net.arms(e.n) >= 3 && Math.abs(s) > Math.abs(most)) most = s
      a = e.n
    }
    return most
  }
  private crosses(p: Pilot, q: Pilot) {
    const same = Math.cos(p.car.heading - q.car.heading)
    return same > 0.75 ? false : same < -0.75 ? this.turns(p) > 0.5 || this.turns(q) > 0.5 : true
  }
  /** Which junction is this driver or cyclist on? */
  private on(p: { x: number; z: number; to: number; dist: number; last: number }) {
    const N = this.net.nodes
    if (p.to >= 0 && p.dist < this.net.reach(p.to) - 1.5) return this.box.get(p.to)
    if (p.last >= 0 && Math.hypot(p.x - N[p.last].x, p.z - N[p.last].z) < this.net.reach(p.last)) return this.box.get(p.last)
    return undefined
  }
  private occupy() {
    this.inside.clear(); this.cycling.clear()
    for (const p of this.riders) {
      const here = p.to === undefined || p.dist === undefined || p.last === undefined ? undefined : this.on(p as Required<typeof p>)
      if (here !== undefined) this.cycling.set(here, [...(this.cycling.get(here) ?? []), p.heading])
    }
    for (const p of this.pilots) {
      if (p.car.x > 1e5 || p.out) continue
      const here = this.on({ x: p.car.x, z: p.car.z, to: p.to, dist: p.dist, last: p.last })
      if (here === undefined) continue
      const l = this.inside.get(here)
      if (l) l.push(p); else this.inside.set(here, [p])
    }
  }
  /** Would a cyclist who is about to enter this junction have to cross a car that is on it? */
  taken(n: number, last: number, heading: number) {
    const B = this.box.get(n)
    return B !== undefined && !(last >= 0 && this.box.get(last) === B) && !!this.inside.get(B)?.some(q => Math.abs(Math.cos(q.car.heading - heading)) < 0.75)
  }
  /** Follows the real street beyond the border for a good hundred metres. */
  private wayOut(city: City, from: Vec, before: Vec): Vec[] {
    const path: Vec[] = [{ x: from.x, z: from.z }], used = new Set<object>()
    let dir = Math.atan2(from.x - before.x, from.z - before.z), long = 0
    while (long < 150) {
      const end = path[path.length - 1]
      let best: Vec[] | null = null, bend = 1.3, road: object | null = null
      for (const r of city.outer.roads) {
        if (used.has(r)) continue
        const pts: Vec[] = []
        for (let i = 0; i < r.p.length; i += 2) pts.push({ x: r.p[i], z: r.p[i + 1] })
        for (const way of [pts, [...pts].reverse()]) {
          if (Math.hypot(way[0].x - end.x, way[0].z - end.z) > 1.2) continue
          const h = Math.atan2(way[1].x - way[0].x, way[1].z - way[0].z), d = Math.abs(Math.atan2(Math.sin(h - dir), Math.cos(h - dir)))
          if (d < bend) { bend = d; best = way; road = r }
        }
      }
      if (!best) break
      used.add(road!)
      for (let i = 1; i < best.length; i++) { long += Math.hypot(best[i].x - best[i - 1].x, best[i].z - best[i - 1].z); path.push(best[i]) }
      const [p, q] = path.slice(-2)
      dir = Math.atan2(q.x - p.x, q.z - p.z)
    }
    const end = path[path.length - 1]
    if (long < 110) path.push({ x: end.x + Math.sin(dir) * (120 - long), z: end.z + Math.cos(dir) * (120 - long) })
    return path
  }

  has(c: Vehicle) { return this.pilots.some(p => p.car === c) }
  /** The player takes this car, so the driver is gone. */
  release(c: Vehicle) { c.out = c.lit = c.insist = false; c.thin = 0; this.pilots = this.pilots.filter(p => p.car !== c) }

  resize(n: number) {
    while (this.pilots.length < n && this.starts.length) {
      const { colour, kind } = this.make(), car = new Vehicle(1e6, 1e6, 0, colour, kind), s = this.starts[0]
      car.lit = true
      this.cars.push(car)
      this.pilots.push({ car, a: s.a, e: s.e, next: s.e, after: null, to: -1, dist: 99, last: -1, due: 0, sway: 0, out: null, lane: 0, wait: 0, stuck: 0, hurry: 0, look: Math.floor(this.rnd() * 6), aim: 0, left: 99, line: 99, patience: 0, round: null, aside: 0, back: 0, lost: 0, box: 0 })
    }
    for (const p of this.pilots.splice(n)) this.cars.splice(this.cars.indexOf(p.car), 1)
  }

  /** The next street, or null where this one leaves the map. */
  private choose(from: number, e: Edge): Edge | null {
    const here = this.net.nodes[e.n], a = this.net.nodes[from]
    if (this.exits.has(e.n)) return null
    const good = here.to.filter(t => t.n !== from && this.good.has(t)), all = good.length ? good : here.to.filter(t => t.n !== from && this.every.has(t)), open = all.filter(t => !this.lane(e.n, t).shut), list = open.length ? open : all
    if (!list.length) return null
    const dx = (here.x - a.x) / e.d, dz = (here.z - a.z) / e.d
    const weight = list.map(t => { // mostly straight on, and rather a wide street than an alley
      const n = this.net.nodes[t.n], dot = ((n.x - here.x) * dx + (n.z - here.z) * dz) / (t.d || 1)
      return (dot < -0.6 ? 0.05 : 1.2 + dot) * Math.min(3, t.w / 4) * (this.jam.has(t) ? 0.04 : 1) / (1 + (this.tight.get(t) ?? 0) * 3) // and not into a queue that stands still
    })
    let r = this.rnd() * weight.reduce((x, y) => x + y, 0)
    for (let i = 0; i < list.length; i++) if ((r -= weight[i]) <= 0) return list[i]
    return list[0]
  }
  private laneOffset(e: Edge, lane: number) { return laneOffset(e, lane) }
  private lanes = new Map<Edge, { nudge: [number, number]; shut: boolean }>()
  /** Walls and poles stand in some lanes of the map. Then the lane moves a little, or nobody drives there. */
  private lane(a: number, e: Edge) {
    let l = this.lanes.get(e)
    if (l) return l
    const p = this.net.nodes[a], q = this.net.nodes[e.n], dx = (q.x - p.x) / e.d, dz = (q.z - p.z) / e.d, n = Math.max(1, Math.ceil(e.d / 1.6))
    const hits = (o: number) => { let k = 0; for (let i = 0; i <= n; i++) if (!this.world.isFree(p.x + (dx * e.d * i) / n - dz * o, p.z + (dz * e.d * i) / n + dx * o, 0.97)) k++; return k }
    l = { nudge: [0, 0], shut: false }
    for (const lane of [0, 1]) {
      const mid = laneOffset(e, lane)
      let best = hits(mid)
      for (let k = 1; k <= 8 && best; k++) for (const s of [-1, 1]) {
        const o = mid + s * k * 0.3
        if (Math.abs(o) > e.w / 2 + 0.2) continue
        const h = hits(o)
        if (h < best) { best = h; l.nudge[lane] = o - mid }
      }
      if (best > n * 0.25 && !this.exits.has(e.n) && !this.exits.has(a)) l.shut = true
    }
    this.lanes.set(e, l)
    return l
  }
  private at(a: number, e: Edge, d: number, lane: number, aside = 0): Vec {
    const p = this.net.nodes[a], q = this.net.nodes[e.n], dx = (q.x - p.x) / e.d, dz = (q.z - p.z) / e.d, o = this.laneOffset(e, lane) + this.lane(a, e).nudge[lane < 0.5 ? 0 : 1] + aside
    return { x: p.x + dx * d - dz * o, z: p.z + dz * d + dx * o }
  }

  private local: { a: number; e: Edge }[] = []
  private from: Vec = { x: 1e9, z: 0 }
  /** Streets around the player, looked up again after every 30 metres. */
  private nearby(me: Vec) {
    if (Math.hypot(me.x - this.from.x, me.z - this.from.z) > 30) {
      this.from = { x: me.x, z: me.z }
      const N = this.net.nodes
      this.local = this.starts.filter(s => { const p = N[s.a], q = N[s.e.n]; return Math.hypot((p.x + q.x) / 2 - me.x, (p.z + q.z) / 2 - me.z) < FAR + s.e.d / 2 })
    }
    return this.local
  }
  /** A free spot in the street for a car, out of sight. */
  spot(me: Vec, hidden: (x: number, z: number) => boolean, near = NEAR, far = FAR - 30, not?: Vehicle, tries = 20) {
    const starts = far <= FAR ? this.nearby(me) : this.starts
    for (let k = 0; k < tries && starts.length; k++) {
      const s = starts[Math.floor(this.rnd() * starts.length)], lane = this.rnd()
      const v = this.at(s.a, s.e, s.e.d * (0.2 + this.rnd() * 0.6), lane), d = Math.hypot(v.x - me.x, v.z - me.z)
      if (!this.good.has(s.e) || this.jam.has(s.e) || this.lane(s.a, s.e).shut || d < near || d > far || (d < 150 && !hidden(v.x, v.z)) || !this.world.isFree(v.x, v.z, 1.05)) continue
      if (this.cars.some(c => c !== not && Math.abs(c.x - v.x) + Math.abs(c.z - v.z) < 12)) continue
      if (this.riders.some(r => Math.abs(r.x - v.x) + Math.abs(r.z - v.z) < 12)) continue
      const n = this.net.nodes[s.a], m = this.net.nodes[s.e.n]
      return { ...v, heading: Math.atan2(m.x - n.x, m.z - n.z), a: s.a, e: s.e, lane }
    }
    return null
  }
  private place(p: Pilot, me: Vec, hidden: (x: number, z: number) => boolean) {
    const s = this.spot(me, hidden, NEAR, FAR - 30, p.car), c = p.car
    p.out = null
    c.out = false
    if (s) return this.put(p, s, 5)
    p.car.x = p.car.z = 1e6
    p.car.vx = p.car.vz = 0
  }
  private put(p: Pilot, s: Vec & { heading: number; a: number; e: Edge; lane: number }, speed: number) {
    const c = p.car
    p.out = null
    c.out = false
    Object.assign(c, { x: s.x, z: s.z, heading: s.heading, y: 0, vy: 0, wet: 0, spin: 0, steer: 0, damage: 0 })
    c.vx = Math.sin(c.heading) * speed; c.vz = Math.cos(c.heading) * speed
    Object.assign(p, { a: s.a, e: s.e, lane: s.lane, wait: 0, stuck: 0, hurry: 0, patience: 0, left: 99, round: null, aside: 0, back: 0, lost: 0, box: 0, to: -1, dist: 99, last: -1, due: 0, sway: 0, next: this.choose(s.a, s.e) })
    p.after = p.next && this.choose(s.e.n, p.next)
    c.insist = false; c.thin = c.tip = c.thrown = 0
  }
  /** The car that brought you pulls away again, in the lane beside you. */
  depart(me: Vec, kind: number, colour: number) {
    let best: (Vec & { heading: number; a: number; e: Edge; lane: number }) | null = null, reach = 9
    for (const s of this.nearby(me)) {
      if (this.lane(s.a, s.e).shut) continue
      const a = this.net.nodes[s.a], b = this.net.nodes[s.e.n], dx = (b.x - a.x) / s.e.d, dz = (b.z - a.z) / s.e.d, d = (me.x - a.x) * dx + (me.z - a.z) * dz
      if (d < 1 || d > s.e.d - 1) continue
      for (const lane of [0.2, 0.8]) { const v = this.at(s.a, s.e, d, lane), far = Math.hypot(v.x - me.x, v.z - me.z); if (far < reach) { reach = far; best = { ...v, heading: Math.atan2(dx, dz), a: s.a, e: s.e, lane } } }
    }
    const at = best, p = this.pilots.filter(q => !q.car.bike).sort((q, r) => Math.hypot(r.car.x - me.x, r.car.z - me.z) - Math.hypot(q.car.x - me.x, q.car.z - me.z))[0]
    if (!at || !p || this.cars.some(c => c !== p.car && Math.hypot(c.x - at.x, c.z - at.z) < 5.5)) return false
    p.car.kind = kind; p.car.colour = colour
    this.put(p, at, 0)
    return true
  }

  /** Part of the drivers who are out now. Fewer at night. */
  share = 1
  /** Bicycles and electric scooters: drivers follow them calmly, or pass where there is room. */
  riders: { x: number; z: number; heading: number; v: number; still?: number; to?: number; dist?: number; last?: number }[] = []
  /** Streets where somebody has been standing for a while. */
  private jam = new Set<Edge>()
  /** Corners where cars got caught, and how often. */
  private tight = new Map<Edge, number>()
  /** For how many seconds something has not moved. */
  private idle = new WeakMap<object, number>()
  private count = 0
  /** Streets that lead somewhere. */
  leads(e: Edge) { return this.every.has(e) }
  /** The player's car, which also has rights at junctions. */
  guest: Vehicle | null = null

  step(dt: number, me: Vec, people: Walker[], hidden: (x: number, z: number) => boolean) {
    let placed = 0, n = 0
    if (this.count % 6 === 0) this.occupy()
    if (this.count++ % 30 === 0) {
      this.jam.clear()
      for (const p of this.pilots) if (p.stuck > 7) this.jam.add(p.e)
      const own = new Set(this.pilots.map(p => p.car))
      for (const c of this.cars) if (!own.has(c)) this.idle.set(c, Math.abs(c.speed) < 0.4 ? (this.idle.get(c) ?? 0) + dt * 30 : 0)
      for (const o of people) this.idle.set(o, (o.pace ?? 0) < 0.3 ? (this.idle.get(o) ?? 0) + dt * 30 : 0)
    }
    for (const p of this.pilots) {
      const rest = n++ >= this.pilots.length * this.share
      const c = p.car, away = Math.hypot(c.x - me.x, c.z - me.z)
      if (away > FAR || c.wet > 5 || (p.stuck > 9 && away > 40 && hidden(c.x, c.z)) || p.stuck > 40) { if (rest) { c.x = c.z = 1e6; c.vx = c.vz = 0; c.wet = 0 } else if (placed++ < 2) this.place(p, me, hidden); continue }
      if (c.thin > 0) c.thin -= dt
      // A motorcyclist who was knocked over lies there for a moment, gets up and rides on.
      if (c.thrown) { if (c.tip <= 0) c.tip = 4.5; c.thrown = 0 }
      if (c.tip > 0) { c.tip -= dt; p.stuck = 0; c.step(dt, IDLE, this.world); continue }
      this.drive(p, dt, people)
    }
  }

  private drive(p: Pilot, dt: number, people: Walker[]) {
    if (p.out) return this.leave(p, dt, people)
    const c = p.car, a = this.net.nodes[p.a], b = this.net.nodes[p.e.n], dx = (b.x - a.x) / p.e.d, dz = (b.z - a.z) / p.e.d
    const done = (c.x - a.x) * dx + (c.z - a.z) * dz, left = p.e.d - done, v = c.speed
    const reach = 3.6 + Math.abs(v) * 0.42
    if (left < (p.next ? Math.min(1.5, p.e.d * 0.5) : 5) || (p.next && left < reach && this.turned(p, reach - left))) { // the border already stops cars two metres earlier
      if (!p.next) {
        const path = this.exits.get(p.e.n)
        if (!path) { c.x = 1e6; return }
        p.out = { path, i: 1 }
        c.out = true
        return this.leave(p, dt, people)
      }
      if (this.net.arms(p.e.n) >= 3) p.last = p.e.n
      p.a = p.e.n
      p.e = p.next
      p.next = p.after ?? this.choose(p.a, p.e)
      p.after = p.next && this.choose(p.e.n, p.next)
      return this.drive2(p, dt, people, reach)
    }
    this.drive2(p, dt, people, reach)
  }
  /** In a sharp bend a car is in the next street before it has reached the middle of the corner. */
  private turned(p: Pilot, far: number) {
    const c = p.car, e = p.next!, a = this.net.nodes[p.e.n], b = this.net.nodes[e.n], t = this.at(p.e.n, e, Math.min(e.d, far), p.lane, p.aside + p.sway), dx = (b.x - a.x) / e.d, dz = (b.z - a.z) / e.d
    return Math.hypot(t.x - c.x, t.z - c.z) < 2.2 || (Math.sin(c.heading) * dx + Math.cos(c.heading) * dz > 0.88 && Math.abs((t.x - c.x) * -dz + (t.z - c.z) * dx) < 1.3)
  }
  private leave(p: Pilot, dt: number, people: Walker[]) {
    const c = p.car, o = p.out!, off = this.laneOffset(p.e, p.lane)
    while (o.i < o.path.length && Math.hypot(o.path[o.i].x - c.x, o.path[o.i].z - c.z) < 5 + off) o.i++
    if (o.i >= o.path.length) { c.x = 1e6; return } // far away by now, a new car takes its place
    const a = o.path[o.i - 1], b = o.path[o.i], len = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / len, dz = (b.z - a.z) / len
    const along = Math.min(len, Math.max(0, (c.x - a.x) * dx + (c.z - a.z) * dz) + 6)
    if (--p.look < 0) { p.look = 5; p.aim = this.clearSpeed(c, people, false) }
    p.left = p.line = 99
    p.stuck = Math.abs(c.speed) < 0.4 ? p.stuck + dt : 0
    steerTo(c, { x: a.x + dx * along - dz * off, z: a.z + dz * along + dx * off }, Math.min(9, p.aim), dt, this.world)
  }
  /** Something that has stood in the lane for a while: a car somebody left there, you on foot, a fallen cyclist. */
  private obstacle(p: Pilot, people: Walker[]) {
    const c = p.car, f = { x: Math.sin(c.heading), z: Math.cos(c.heading) }
    let best: { o: Vec; along: number; side: number; need: number } | null = null
    const see = (o: Vec, half: number, rest: number, wait: number) => {
      const dx = o.x - c.x, dz = o.z - c.z
      if (rest < wait || Math.abs(dx) > 24 || Math.abs(dz) > 24) return
      const along = dx * f.x + dz * f.z, side = -dx * f.z + dz * f.x
      if (along > 1 && along < 22 && Math.abs(side) < half + 0.95 && (!best || along < best.along)) best = { o, along, side, need: half + 1.2 }
    }
    for (const o of this.cars) if (o !== c && !o.out) see(o, o.half, this.idle.get(o) ?? 0, 5)
    for (const o of people) see(o, 0.35, this.idle.get(o) ?? 0, 2)
    for (const o of this.riders) see(o, 0.4, o.still ?? 0, 3)
    return best as { o: Vec; along: number; side: number; need: number } | null
  }
  /** Is there room to drive past, this far to the side of where the car is now? */
  private room(p: Pilot, o: number, far: number, not: Vec, people: Walker[]) {
    const c = p.car, f = { x: Math.sin(c.heading), z: Math.cos(c.heading) }
    for (let s = 2.5; s <= far; s += 2) {
      const x = c.x + f.x * s - f.z * o, z = c.z + f.z * s + f.x * o
      if (!this.world.isFree(x, z, 0.98) || !this.net.onRoad(x, z, -0.45)) return false
    }
    for (const q of this.cars) {
      if (q === c || q === not) continue
      const dx = q.x - c.x, dz = q.z - c.z, along = dx * f.x + dz * f.z, side = -dx * f.z + dz * f.x, same = Math.cos(q.heading - c.heading)
      if (Math.abs(side - o) < 1.15 + q.half && along > -4.5 && along < (same < -0.3 && q.speed > 0.5 ? far + 4 + q.speed * 3 : far + 3)) return false
    }
    return ![...people, ...this.riders].some(q => {
      if (q === not) return false
      const dx = q.x - c.x, dz = q.z - c.z, along = dx * f.x + dz * f.z, side = -dx * f.z + dz * f.x
      return Math.abs(side - o) < 1.35 && along > -2 && along < far + 2
    })
  }
  /** Looks for a way round. Runs about ten times a second. */
  private pass(p: Pilot, people: Walker[], straight: boolean) {
    const c = p.car, f = { x: Math.sin(c.heading), z: Math.cos(c.heading) }
    if (p.round) { // on the way past it: back into the lane as soon as it is behind
      const dx = p.round.x - c.x, dz = p.round.z - c.z, along = dx * f.x + dz * f.z
      if (along < -4 || Math.hypot(dx, dz) > 28 || (this.idle.get(p.round) ?? 9) === 0) { p.round = null; p.aside = 0 }
      return
    }
    p.aside = 0
    const b = straight ? this.obstacle(p, people) : null, s = this.signals?.approach(p.a, p.e.n)
    if (!b || (s && this.signals!.light(s) !== 'green')) { p.lost = 0; return } // whoever waits at a red light is no obstacle
    p.lost += 0.1
    const ways = [b.side - b.need, b.side + b.need].sort((x, y) => Math.abs(x) - Math.abs(y)), o = ways.find(w => this.room(p, w, b.along + 5, b.o, people))
    if (o === undefined) return
    // Too close to steer past: first a little back, if nobody is behind.
    if (b.along < b.need * 1.6 + 3.4 && p.lost < 4 && this.behind(p, people) > 2) { p.back = 0.25; return }
    p.round = b.o; p.aside = o
  }
  /** Free metres behind the car. */
  private behind(p: Pilot, people: Walker[]) {
    const c = p.car, f = { x: Math.sin(c.heading), z: Math.cos(c.heading) }
    let gap = this.world.isFree(c.x - f.x * 4, c.z - f.z * 4, 0.95) ? 9 : 0
    for (const o of [...this.cars, ...people, ...this.riders]) {
      if (o === c) continue
      const dx = o.x - c.x, dz = o.z - c.z, along = -(dx * f.x + dz * f.z), side = Math.abs(dx * f.z - dz * f.x)
      if (along > 0 && along < 12 && side < 1.9) gap = Math.min(gap, along - (o instanceof Vehicle ? 4.8 : 2.9))
    }
    return gap
  }
  private drive2(p: Pilot, dt: number, people: Walker[], reach: number) {
    const c = p.car, N = this.net.nodes, a = N[p.a], b = N[p.e.n]
    const dx = (b.x - a.x) / p.e.d, dz = (b.z - a.z) / p.e.d, done = Math.max(0, (c.x - a.x) * dx + (c.z - a.z) * dz), left = p.e.d - done
    const t = left > reach || !p.next ? this.at(p.a, p.e, done + reach, p.lane, p.aside + p.sway) : this.at(p.e.n, p.next, Math.min(p.next.d, reach - left), p.lane, p.aside + p.sway)
    const want = Math.atan2(t.x - c.x, t.z - c.z), err = Math.atan2(Math.sin(want - c.heading), Math.cos(want - c.heading))
    const n = p.next && N[p.next.n], bend = n ? Math.acos(Math.max(-1, Math.min(1, (dx * (n.x - b.x) + dz * (n.z - b.z)) / (p.next!.d || 1)))) : 0
    const cruise = p.e.w >= 9 ? 11.5 : p.e.w >= 5.5 ? 8.5 : 5.5, corner = Math.max(2.8, cruise * (1 - bend * 0.75))
    p.left = left
    p.hurry -= dt
    if (--p.look < 0) {
      p.look = 5
      this.pass(p, people, Math.cos(c.heading - Math.atan2(dx, dz)) > 0.9)
      p.aim = this.clearSpeed(c, people, p.hurry > 0, p.round, p)
      // Two drivers who block each other for too long slip past, like shadows. It happens rarely, and nobody waits forever.
      const q = this.blocker && this.pilots.find(o => o.car === this.blocker)
      if (p.stuck > 8 && p.aim < 0.6 && q && Math.cos(q.car.heading - c.heading) < 0.6) c.thin = 3
      p.line = this.stopLine(p, done, left)
      // After a while drivers sound the horn, and people who stand in front of the car step aside.
      c.insist = p.wait > 2.5 && p.aim < 0.5
    }
    if (p.back > 0) { // a little backwards
      p.back -= dt
      p.stuck = 0
      return c.step(dt, { throttle: c.speed > -1.8 ? -0.45 : 0, steer: 0, handbrake: false }, this.world)
    }
    const line = p.line < 0.7 ? 0 : p.line < 98 ? Math.sqrt(8 * (p.line - 0.4)) : 99
    const goal = Math.min(cruise, line, Math.sqrt(corner * corner + 7 * Math.max(0, left - 2)), p.aim, p.round ? 4.5 : 99, Math.abs(err) > 0.5 ? 3 : 99), v = c.speed
    // After waiting a while for another car, squeeze past instead of blocking the street forever.
    if (p.aim < 0.5 && p.line > 98) {
      const before = p.wait
      p.wait += dt
      if (before < 3.2 && p.wait >= 3.2 && this.rnd() < 0.6) this.onHonk(c)
      if (p.wait > 4 + p.lane * 3) { p.hurry = 3; p.wait = 0 }
    } else p.wait = Math.max(0, p.wait - dt)
    p.stuck = Math.abs(v) < 0.4 && p.line > 98 ? p.stuck + dt : 0
    // The road is free but the car does not move: it touches something.
    if (p.stuck > 3 && p.stuck % 5 < dt && goal > 2 && this.behind(p, people) > 1) { this.tight.set(p.e, (this.tight.get(p.e) ?? 0) + 1); p.back = 1; p.sway = (this.rnd() < 0.5 ? -1 : 1) * 0.9 }
    if (p.stuck < 0.5 && p.back <= 0) p.sway *= Math.exp(-0.3 * dt)
    steerTo(c, t, goal, dt, this.world)
  }

  /** Metres to the point where this car has to wait for a light or for someone with priority. 99 = free to go. */
  private stopLine(p: Pilot, done: number, left: number): number {
    const c = p.car, way = [p.e, p.next, p.after], J = this.net.ahead(p.a, way, left)
    if (J && J.dist < 28 && (J.n !== p.to || !p.due)) p.due = this.count / 60 + (J.into.w < this.net.reach(J.n) * 2 - 7 ? 3 : 0) - (J.into.ring ? 6 : 0)
    else if (!J || J.dist >= 28) p.due = 0
    p.to = J ? J.n : -1
    p.dist = J ? J.dist : 99
    const B = J ? this.box.get(J.n) : undefined
    // On the junction already: clear it.
    if (B !== undefined && p.last >= 0 && this.box.get(p.last) === B && Math.hypot(c.x - this.net.nodes[p.last].x, c.z - this.net.nodes[p.last].z) < 26) { p.patience = 0; return 99 }
    const busy = B !== undefined && J!.dist < 24 && (!!this.inside.get(B)?.some(q => q !== p && this.crosses(p, q)) || !!this.cycling.get(B)?.some(h => Math.abs(Math.cos(h - c.heading)) < 0.75))
    const full = !!J && this.full(p, J)
    for (let i = 0, from = p.a, sum = -done; i < 3 && way[i]; i++) {
      const s = this.signals?.approach(from, way[i]!.n), d = s ? sum + s.at : 99
      if (s && d < 40) {
        if (d < -1) return 99
        if (!this.signals!.go(s, d, Math.abs(c.speed))) return Math.max(0, d - 2)
        p.patience += busy ? 0.1 : 0
        return full || (busy && p.patience < 5) ? Math.max(0, d - 2) : 99
      }
      sum += way[i]!.d
      from = way[i]!.n
    }
    if (!J || J.dist > 26) { p.patience = 0; return 99 }
    const d = J.line
    if (d < -1.5) return 99 // already on the junction
    if (full) return Math.max(0, d)
    if (busy) { p.patience += 0.1; if (p.patience < 5) return Math.max(0, d) }
    const node = this.net.nodes[J.n], mine = J.into, f = { x: Math.sin(c.heading), z: Math.cos(c.heading) }
    // Whoever has to wait longer for something else does not hold up the rest.
    let wait = this.pilots.some(q => q !== p && !q.out && q.dist < 30 && q.to >= 0 && this.box.get(q.to) === B && q.due > 0 && (q.due < p.due || (q.due === p.due && q.lane < p.lane)) && q.box < 0.5 && q.aim > 1 && q.dist < 7 + q.car.speed * 2.5 && this.crosses(p, q))
    const g = this.guest
    if (!wait && g && g !== c && g.speed > 1.5) {
      const dx = node.x - g.x, dz = node.z - g.z, away = Math.hypot(dx, dz)
      if (away < 26 && dx * Math.sin(g.heading) + dz * Math.cos(g.heading) > away * 0.8) wait = Math.sin(g.heading) * f.x + Math.cos(g.heading) * f.z < 0.75 && (mine.ring ? false : (g.x - c.x) * -f.z + (g.z - c.z) * f.x > 0 || g.speed > 5)
    }
    if (!wait) { p.patience = Math.max(0, p.patience - 0.2); return 99 }
    p.patience += 0.1 // this runs about ten times a second
    return p.patience > 4 + p.lane * 2 ? 99 : Math.max(0, d) // four cars waiting for each other: someone goes
  }

  /** Is there no room behind the junction? Then wait in front of it, and leave it free for the others. */
  private full(p: Pilot, J: { n: number; dist: number; out: Edge | null }) {
    if (!J.out || J.dist > 24 || p.car.speed > 9) { p.box = 0; return false }
    const n = this.net.nodes[J.n], m = this.net.nodes[J.out.n], dx = (m.x - n.x) / J.out.d, dz = (m.z - n.z) / J.out.d, far = this.net.reach(J.n) + 5
    const yes = this.pilots.some(q => {
      if (q === p || Math.abs(q.car.speed) > 1) return false
      const x = q.car.x - n.x, z = q.car.z - n.z, along = x * dx + z * dz
      return along > 1 && along < far && Math.abs(-x * dz + z * dx - this.laneOffset(J.out!, p.lane)) < 1.5 && Math.sin(q.car.heading) * dx + Math.cos(q.car.heading) * dz > 0.6
    })
    p.box = yes ? p.box + 0.1 : 0
    return yes && p.box < 12
  }

  /** Highest speed that still allows stopping behind whatever is in front. */
  private blocker: Vehicle | null = null
  /** Does this parked car leave the way free, although the car points at it in a bend? */
  private besideWay(p: Pilot, o: Vec) {
    let a = p.a
    for (const e of [p.e, p.next]) {
      if (!e) break
      const u = this.net.nodes[a], v = this.net.nodes[e.n], dx = (v.x - u.x) / e.d, dz = (v.z - u.z) / e.d, along = (o.x - u.x) * dx + (o.z - u.z) * dz
      if (along > -1.5 && along < e.d + 1.5 && Math.abs(-(o.x - u.x) * dz + (o.z - u.z) * dx - this.laneOffset(e, p.lane) - this.lane(a, e).nudge[p.lane < 0.5 ? 0 : 1]) < 1.9) return false
      a = e.n
    }
    return true
  }
  private clearSpeed(c: Vehicle, people: Walker[], pushy: boolean, not: Vec | null = null, p: Pilot | null = null) {
    this.blocker = null
    const f = { x: Math.sin(c.heading), z: Math.cos(c.heading) }, reach = 9 + Math.abs(c.speed) * 1.6
    let gap = 99, behind = 99
    for (const o of this.cars) {
      if (o === c || o === not) continue
      const dx = o.x - c.x, dz = o.z - c.z
      if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue
      const along = dx * f.x + dz * f.z, side = Math.abs(dx * f.z - dz * f.x), same = Math.cos(o.heading - c.heading)
      const wide = c.half - 0.15 + o.half + (1 - Math.abs(same)) * (o.long - o.half) * 0.8
      if (along <= 0.5 || along > reach || side > wide || (pushy && !(same > 0.7 && along < 6))) continue
      // Behind a car that somebody left in the street there must be room to steer round it.
      const left = (this.idle.get(o) ?? 0) > 1.5 ? 2.5 : 0
      if (left && p && !p.aside && this.besideWay(p, o)) { behind = Math.min(behind, 3.5); continue }
      if (c.thin > 0 && this.has(o)) continue
      const before = gap
      gap = Math.min(gap, along - c.long - 0.5 - o.long - left + (1 - Math.abs(same)) * (o.long - o.half) * 0.9 + Math.max(0, same * o.speed) * 0.5)
      if (gap < before) this.blocker = o
    }
    for (const o of people) {
      const dx = o.x - c.x, dz = o.z - c.z
      if (o === not || Math.abs(dx) > reach || Math.abs(dz) > reach) continue
      const along = dx * f.x + dz * f.z, side = -dx * f.z + dz * f.x
      if (along < 1.8 || along > reach || Math.abs(side) > 5) continue // who stands beside the doors is not in the way
      // Where will they be when the car gets there?
      const pace = o.pace ?? 0, drift = pace * (-Math.sin(o.heading ?? 0) * f.z + Math.cos(o.heading ?? 0) * f.x), then = side + drift * Math.min(2, along / Math.max(2.5, Math.abs(c.speed)))
      const wide = Math.abs(drift) > 0.3 ? 1.35 : 1.05
      if (Math.abs(side) < wide && !(Math.abs(side) > 1 && Math.abs(then) > Math.abs(side)) || Math.abs(then) < wide || side * then < 0) gap = Math.min(gap, along - 4 - ((this.idle.get(o) ?? 0) > 1.5 ? 2 : 0))
      else if (Math.abs(side) < 1.5 && along < 7) behind = Math.min(behind, 2.3) // close beside the car: slowly
    }
    for (const o of this.riders) {
      const dx = o.x - c.x, dz = o.z - c.z
      if (Math.abs(dx) > reach || Math.abs(dz) > reach || (not && Math.hypot(o.x - not.x, o.z - not.z) < 0.5)) continue
      const along = dx * f.x + dz * f.z, side = Math.abs(dx * f.z - dz * f.x), same = Math.cos(o.heading - c.heading)
      if (along < 1.5 || along > reach || side > (same > 0.7 ? 1.4 : 1.8)) continue
      // Whoever waits beside the lane does not block it.
      if (o.v < 0.4 && side > 1.05) { if (along < 7) behind = Math.min(behind, 2.3); continue }
      // Follow a cyclist at a distance, at the same speed, until there is room to pass.
      const v = Math.max(0, same * o.v), room = along - 5.2 - ((o.still ?? 0) > 2 ? 1 : 0)
      behind = Math.min(behind, room > 0 ? Math.sqrt(v * v + 7 * room) : Math.max(0, v + room * 1.4))
    }
    return Math.min(behind, gap <= 0.3 ? 0 : Math.sqrt(2 * 5 * gap))
  }
}
