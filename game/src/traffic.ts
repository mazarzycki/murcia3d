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

interface Pilot { car: Vehicle; a: number; e: Edge; next: Edge; lane: number; wait: number; stuck: number; hurry: number; look: number; aim: number; left: number; line: number; patience: number }

/** Cars with drivers. They use the same physics as the player's car. */
export class Traffic {
  pilots: Pilot[] = []
  onHonk = (_: Vehicle) => {}
  private starts: { a: number; e: Edge }[] = []
  constructor(private net: Navigation, private world: Collision, private cars: Vehicle[], private rnd: () => number, private make: () => { colour: number; kind: number }, private signals: Signals | null = null) {
    net.nodes.forEach((n, a) => { if (net.main.car.has(a)) for (const e of n.to) if (e.car && net.main.car.has(e.n) && e.d > 6) this.starts.push({ a, e }) })
  }
  has(c: Vehicle) { return this.pilots.some(p => p.car === c) }
  /** The player takes this car, so the driver is gone. */
  release(c: Vehicle) { this.pilots = this.pilots.filter(p => p.car !== c) }

  resize(n: number) {
    while (this.pilots.length < n && this.starts.length) {
      const { colour, kind } = this.make(), car = new Vehicle(1e6, 1e6, 0, colour, kind), s = this.starts[0]
      this.cars.push(car)
      this.pilots.push({ car, a: s.a, e: s.e, next: s.e, lane: 0, wait: 0, stuck: 0, hurry: 0, look: Math.floor(this.rnd() * 6), aim: 0, left: 99, line: 99, patience: 0 })
    }
    for (const p of this.pilots.splice(n)) this.cars.splice(this.cars.indexOf(p.car), 1)
  }

  private choose(from: number, e: Edge): Edge {
    const here = this.net.nodes[e.n], a = this.net.nodes[from], ways = here.to.filter(t => t.car && this.net.main.car.has(t.n))
    const onward = ways.filter(t => t.n !== from), list = onward.length ? onward : ways
    if (!list.length) return e
    const dx = (here.x - a.x) / e.d, dz = (here.z - a.z) / e.d
    const weight = list.map(t => { // mostly straight on, and rather a wide street than an alley
      const n = this.net.nodes[t.n], dot = ((n.x - here.x) * dx + (n.z - here.z) * dz) / (t.d || 1)
      return (dot < -0.6 ? 0.05 : 1.2 + dot) * Math.min(3, t.w / 4)
    })
    let r = this.rnd() * weight.reduce((x, y) => x + y, 0)
    for (let i = 0; i < list.length; i++) if ((r -= weight[i]) <= 0) return list[i]
    return list[0]
  }
  private laneOffset(e: Edge, lane: number) { return e.one ? (e.w >= 6.4 ? (lane < 0.5 ? -1 : 1) * e.w * 0.22 : 0) : Math.min(e.w / 4, 2.4) }
  private at(a: number, e: Edge, d: number, lane: number): Vec {
    const p = this.net.nodes[a], q = this.net.nodes[e.n], dx = (q.x - p.x) / e.d, dz = (q.z - p.z) / e.d, o = this.laneOffset(e, lane)
    return { x: p.x + dx * d - dz * o, z: p.z + dz * d + dx * o }
  }

  /** A free spot in the street for a car, out of sight. */
  spot(me: Vec, hidden: (x: number, z: number) => boolean, near = NEAR, far = FAR - 30, not?: Vehicle, tries = 20) {
    for (let k = 0; k < tries; k++) {
      const s = this.starts[Math.floor(this.rnd() * this.starts.length)], lane = this.rnd()
      const v = this.at(s.a, s.e, s.e.d * (0.2 + this.rnd() * 0.6), lane), d = Math.hypot(v.x - me.x, v.z - me.z)
      if (d < near || d > far || (d < 150 && !hidden(v.x, v.z)) || !this.world.isFree(v.x, v.z, 1.05)) continue
      if (this.cars.some(c => c !== not && Math.abs(c.x - v.x) + Math.abs(c.z - v.z) < 12)) continue
      const n = this.net.nodes[s.a], m = this.net.nodes[s.e.n]
      return { ...v, heading: Math.atan2(m.x - n.x, m.z - n.z), a: s.a, e: s.e, lane }
    }
    return null
  }
  private place(p: Pilot, me: Vec, hidden: (x: number, z: number) => boolean) {
    const s = this.spot(me, hidden, NEAR, FAR - 30, p.car), c = p.car
    if (s) {
      Object.assign(c, { x: s.x, z: s.z, heading: s.heading, y: 0, vy: 0, wet: 0, spin: 0, steer: 0, damage: 0 })
      c.vx = Math.sin(c.heading) * 5; c.vz = Math.cos(c.heading) * 5
      Object.assign(p, { a: s.a, e: s.e, lane: s.lane, wait: 0, stuck: 0, hurry: 0, patience: 0, left: 99, next: this.choose(s.a, s.e) })
      return
    }
    p.car.x = p.car.z = 1e6
    p.car.vx = p.car.vz = 0
  }

  /** The player's car, which also has rights at junctions. */
  guest: Vehicle | null = null

  step(dt: number, me: Vec, people: Vec[], hidden: (x: number, z: number) => boolean) {
    let placed = 0
    for (const p of this.pilots) {
      const c = p.car, away = Math.hypot(c.x - me.x, c.z - me.z)
      if (away > FAR || c.wet > 5 || (p.stuck > 9 && away > 40 && hidden(c.x, c.z)) || p.stuck > 40) { if (placed++ < 2) this.place(p, me, hidden); continue }
      this.drive(p, dt, people)
    }
  }

  private drive(p: Pilot, dt: number, people: Vec[]) {
    const c = p.car, a = this.net.nodes[p.a], b = this.net.nodes[p.e.n], dx = (b.x - a.x) / p.e.d, dz = (b.z - a.z) / p.e.d
    const done = (c.x - a.x) * dx + (c.z - a.z) * dz, left = p.e.d - done, v = c.speed
    const reach = 3.6 + Math.abs(v) * 0.42
    if (left < Math.min(1.5, p.e.d * 0.5)) {
      p.a = p.e.n
      p.e = p.next
      p.next = this.choose(p.a, p.e)
      return this.drive2(p, dt, people, reach)
    }
    this.drive2(p, dt, people, reach)
  }
  private drive2(p: Pilot, dt: number, people: Vec[], reach: number) {
    const c = p.car, N = this.net.nodes, a = N[p.a], b = N[p.e.n], n = N[p.next.n]
    const dx = (b.x - a.x) / p.e.d, dz = (b.z - a.z) / p.e.d, done = Math.max(0, (c.x - a.x) * dx + (c.z - a.z) * dz), left = p.e.d - done
    const t = left > reach ? this.at(p.a, p.e, done + reach, p.lane) : this.at(p.e.n, p.next, Math.min(p.next.d, reach - left), p.lane)
    const want = Math.atan2(t.x - c.x, t.z - c.z), err = Math.atan2(Math.sin(want - c.heading), Math.cos(want - c.heading))
    const bend = Math.acos(Math.max(-1, Math.min(1, (dx * (n.x - b.x) + dz * (n.z - b.z)) / (p.next.d || 1))))
    const cruise = p.e.w >= 9 ? 11.5 : p.e.w >= 5.5 ? 8.5 : 5.5, corner = Math.max(2.8, cruise * (1 - bend * 0.75))
    p.left = left
    p.hurry -= dt
    if (--p.look < 0) { p.look = 5; p.aim = this.clearSpeed(c, people, p.hurry > 0); p.line = this.stopLine(p, done, left) }
    const line = p.line < 0.7 ? 0 : p.line < 98 ? Math.sqrt(8 * (p.line - 0.4)) : 99
    const goal = Math.min(cruise, line, Math.sqrt(corner * corner + 7 * Math.max(0, left - 2)), p.aim, Math.abs(err) > 0.5 ? 3 : 99), v = c.speed
    // After waiting a while for another car, squeeze past instead of blocking the street forever.
    if (p.aim < 0.5 && p.line > 98) {
      const before = p.wait
      p.wait += dt
      if (before < 3.2 && p.wait >= 3.2 && this.rnd() < 0.6) this.onHonk(c)
      if (p.wait > 5 + p.lane * 4) { p.hurry = 3; p.wait = 0 }
    } else p.wait = Math.max(0, p.wait - dt)
    p.stuck = Math.abs(v) < 0.4 && p.line > 98 ? p.stuck + dt : 0
    steerTo(c, t, goal, dt, this.world)
  }

  /** Metres to the point where this car has to wait for a light or for someone with priority. 99 = free to go. */
  private stopLine(p: Pilot, done: number, left: number): number {
    const s = this.signals?.approach(p.a, p.e.n)
    if (s) {
      p.patience = 0
      const d = s.at - done
      return d > -1 && !this.signals!.go(s, d, Math.abs(p.car.speed)) ? Math.max(0, d - 2) : 99
    }
    if (left > 20 || this.net.arms(p.e.n) < 3) { p.patience = 0; return 99 }
    const back = Math.min(p.e.d * 0.4, 6.5), d = left - back
    if (d < -1.5) return 99 // already on the junction
    const c = p.car, node = this.net.nodes[p.e.n], f = { x: Math.sin(c.heading), z: Math.cos(c.heading) }
    const first = (o: Vehicle, ring: boolean, w: number, away: number) => {
      const dot = Math.sin(o.heading) * f.x + Math.cos(o.heading) * f.z
      if (dot > 0.75 || away > 5 + Math.abs(o.speed) * 2.4) return false // same way, or far off
      if (ring !== p.e.ring) return ring // roundabout first
      if (Math.abs(w - p.e.w) >= 2.5) return w > p.e.w // main street first
      if (dot < -0.7) return false // oncoming
      return (o.x - c.x) * -f.z + (o.z - c.z) * f.x > 0 // otherwise whoever comes from the right
    }
    let wait = this.pilots.some(q => q !== p && q.e.n === p.e.n && q.left < 24 && q.left > 0 && (q.car.speed > 0.8 || q.left < 7) && first(q.car, q.e.ring, q.e.w, q.left))
    const g = this.guest
    if (!wait && g && g !== c && g.speed > 1.5) {
      const dx = node.x - g.x, dz = node.z - g.z, away = Math.hypot(dx, dz)
      if (away < 26 && dx * Math.sin(g.heading) + dz * Math.cos(g.heading) > away * 0.8) wait = first(g, false, p.e.w, away)
    }
    if (!wait) { p.patience = 0; return 99 }
    p.patience += 0.1 // this runs about ten times a second
    return p.patience > 4 + p.lane * 3 ? 99 : Math.max(0, d) // four cars waiting for each other: someone goes
  }

  /** Highest speed that still allows stopping behind whatever is in front. */
  private clearSpeed(c: Vehicle, people: Vec[], pushy: boolean) {
    const f = { x: Math.sin(c.heading), z: Math.cos(c.heading) }, reach = 9 + Math.abs(c.speed) * 1.6
    let gap = 99
    for (const o of this.cars) {
      if (o === c) continue
      const dx = o.x - c.x, dz = o.z - c.z
      if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue
      const along = dx * f.x + dz * f.z, side = Math.abs(dx * f.z - dz * f.x), same = Math.cos(o.heading - c.heading)
      const wide = 1.75 + (1 - Math.abs(same)) * 1.1
      if (along <= 0.5 || along > reach || side > wide || (pushy && !(same > 0.7 && along < 6))) continue
      gap = Math.min(gap, along - 5 + (1 - Math.abs(same)) * 1.2 + Math.max(0, same * o.speed) * 0.5)
    }
    for (const o of people) {
      const dx = o.x - c.x, dz = o.z - c.z
      if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue
      const along = dx * f.x + dz * f.z, side = Math.abs(dx * f.z - dz * f.x)
      if (along > 0.5 && along < reach && side < 1.35) gap = Math.min(gap, along - 4)
    }
    return gap <= 0.3 ? 0 : Math.sqrt(2 * 5 * gap)
  }
}
