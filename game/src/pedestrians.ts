import type { Collision } from './collision'
import type { Navigation } from './navigation'
import { Sidewalks } from './sidewalks'
import { randomLook, type Figure, type Look, type Pose } from './people'
import type { Vehicle } from './vehicle'

const AREA = 135

export class Person implements Figure {
  x = 0; y = 0; z = 0; heading = 0; pace = 0; stride = 0; flat = 0; down = 0; wave = 0; lead = 0
  a = 0; b = 0; off = 0; crossing = false; patience = 0; wish = 1.3; rest = 0; lying = 0; vx = 0; vz = 0; stuck = 0; scared = 0
  pose: Pose | null = null
  constructor(public look: Look, public simple = false) {}
}

/** People walk along pavements, squares and footpaths near the player. */
export class Pedestrians {
  list: Person[] = []
  share = 1 // part of the people who are out now
  onFall = (_: Person, __: Vehicle) => {}
  /** Is there something to look at here? Then this is the place to stand. */
  watch: ((p: Person) => { x: number; z: number; heading: number } | null) | null = null
  constructor(net: Navigation, private world: Collision, private rnd: () => number, count: number, readonly walks = new Sidewalks(net, world)) {
    this.resize(count)
  }
  resize(n: number) {
    while (this.list.length < n) { const p = new Person(randomLook(this.rnd)); p.x = 1e6; this.list.push(p) }
    this.list.length = n
  }

  /** The next point, a little to the side so people do not walk in single file. */
  private goal(p: Person) {
    const a = this.walks.points[p.a], b = this.walks.points[p.b], d = Math.hypot(b.x - a.x, b.z - a.z) || 1, o = (p.off - 0.5) * 0.5
    return { x: b.x - ((b.z - a.z) / d) * o, z: b.z + ((b.x - a.x) / d) * o }
  }
  private turn(p: Person) {
    const all = this.walks.points[p.b].to, on = all.filter(t => t.n !== p.a), old = p.a
    let sum = 0
    const pull = on.map(t => (sum += t.kind === 'cross' ? 0.22 : 1))
    const x = this.rnd() * sum, next = on[pull.findIndex(v => v >= x)]
    p.a = p.b
    p.b = next ? next.n : old
    p.crossing = next?.kind === 'cross'
    p.patience = 0
  }
  /** Is a car coming, or standing in the way? */
  private danger(p: Person, cars: Vehicle[]) {
    const a = this.walks.points[p.a], b = this.walks.points[p.b], mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, half = Math.hypot(b.x - a.x, b.z - a.z) / 2
    return cars.some(c => {
      const dx = mx - c.x, dz = mz - c.z, d = Math.hypot(dx, dz), v = Math.abs(c.speed)
      if (d < half + 2.6) return true
      return v > 1 && d < half + 4 + v * 2.6 && (dx * Math.sin(c.heading) + dz * Math.cos(c.heading)) * Math.sign(c.speed) > 0
    })
  }
  private local: { a: number; b: number }[] = []
  private from = { x: 1e9, z: 0 }
  private room = 1e9
  /** Pavements around the player, looked up again after every 20 metres. */
  private nearby(x: number, z: number) {
    if (Math.hypot(x - this.from.x, z - this.from.z) > 20) {
      this.from = { x, z }
      const P = this.walks.points
      this.local = this.walks.stretches.filter(s => { const a = P[s.a], b = P[s.b]; return Math.hypot((a.x + b.x) / 2 - x, (a.z + b.z) / 2 - z) < AREA + Math.hypot(a.x - b.x, a.z - b.z) / 2 })
      this.room = this.local.reduce((s, e) => s + Math.hypot(P[e.a].x - P[e.b].x, P[e.a].z - P[e.b].z), 0) / 26 // out of town there are fewer people
    }
    return this.local
  }
  private place(p: Person, x: number, z: number, hidden: (x: number, z: number) => boolean) {
    const near = this.nearby(x, z)
    for (let k = 0; k < 25; k++) {
      const e = near[Math.floor(this.rnd() * near.length)]
      if (!e) break
      const a = this.walks.points[e.a], b = this.walks.points[e.b], f = this.rnd(), px = a.x + (b.x - a.x) * f, pz = a.z + (b.z - a.z) * f, d = Math.hypot(px - x, pz - z)
      if (d > AREA - 10 || (d < 45 && !hidden(px, pz)) || !this.world.isFree(px, pz, 0.3)) continue
      ;[p.a, p.b] = this.rnd() < 0.5 ? [e.a, e.b] : [e.b, e.a]
      p.off = this.rnd()
      p.crossing = false
      p.x = px; p.z = pz
      const g = this.goal(p)
      p.wish = 1 + this.rnd() * 0.7
      p.heading = Math.atan2(g.x - p.x, g.z - p.z)
      p.down = p.lying = p.stuck = p.scared = p.rest = p.pace = 0
      return
    }
    p.x = 1e6 // no room now, try again next time
  }

  private back(p: Person) { [p.a, p.b] = [p.b, p.a]; p.off = this.rnd(); p.stuck = p.patience = 0; p.crossing = false }

  /** Someone honks: people in front of the car hurry away. */
  honk(c: Vehicle) {
    for (const p of this.list) {
      const dx = p.x - c.x, dz = p.z - c.z
      if (Math.hypot(dx, dz) < 16 && dx * Math.sin(c.heading) + dz * Math.cos(c.heading) > 0) p.scared = 2.5
    }
  }

  step(dt: number, me: { x: number; z: number; y: number }, onFoot: boolean, cars: Vehicle[], hidden: (x: number, z: number) => boolean) {
    const fast = cars.filter(c => Math.abs(c.speed) > 1.2 && Math.hypot(c.x - me.x, c.z - me.z) < AREA + 20)
    const close = cars.filter(c => Math.hypot(c.x - me.x, c.z - me.z) < AREA)
    let placed = 0, n = 0
    this.nearby(me.x, me.z)
    for (const p of this.list) {
      const rest = n++ >= Math.min(this.list.length, this.room) * this.share
      if (Math.hypot(p.x - me.x, p.z - me.z) > AREA) { if (rest) p.x = 1e6; else if (placed++ < 3) this.place(p, me.x, me.z, hidden); continue }
      if (p.lying > 0) { // knocked over: slide, lie still, get up again
        p.lying -= dt
        p.x += p.vx * dt; p.z += p.vz * dt
        p.vx *= Math.exp(-3 * dt); p.vz *= Math.exp(-3 * dt)
        this.world.push(p, 0.35)
        p.pace = 0
        p.down += ((p.lying > 0.6 ? 1 : 0) - p.down) * Math.min(1, dt * 9)
        if (p.lying <= 0) { p.down = 0; p.scared = 3 }
        continue
      }
      const g = this.goal(p), left = Math.hypot(g.x - p.x, g.z - p.z)
      if (left < 0.7) {
        this.turn(p)
        if (this.rnd() < 0.03) p.rest = 2 + this.rnd() * 5
        continue
      }
      let want = Math.atan2(g.x - p.x, g.z - p.z), pace = p.rest > 0 ? 0 : p.wish
      p.rest -= dt
      p.scared -= dt
      if (p.scared > 0) pace = 3.6
      if (p.crossing) { // wait at the kerb for a gap, then walk on briskly
        const a = this.walks.points[p.a], begun = Math.hypot(p.x - a.x, p.z - a.z) > 1.1
        if (begun) pace = Math.max(pace, 1.75)
        else if (this.danger(p, close)) { p.patience += dt; pace = 0; if (p.patience > 9) this.back(p) }
      }
      const post = this.watch?.(p)
      if (post) { // stop at the side of the street and look
        const far = Math.hypot(post.x - p.x, post.z - p.z)
        want = far > 0.25 ? Math.atan2(post.x - p.x, post.z - p.z) : post.heading
        pace = far > 0.25 ? Math.min(1.3, far * 1.5) : 0
        p.stuck = 0
      }
      for (const c of fast) {
        const dx = p.x - c.x, dz = p.z - c.z, sin = Math.sin(c.heading), cos = Math.cos(c.heading), way = Math.sign(c.speed)
        const along = (dx * sin + dz * cos) * way, side = dx * cos - dz * sin, v = Math.abs(c.speed)
        if (along < c.long + 0.25 && along > -c.long - 0.15 && Math.abs(side) < c.half + 0.2) {
          if (v > 2.5) {
            p.vx = c.vx * 0.75 + (side > 0 ? cos : -cos) * 1.5; p.vz = c.vz * 0.75 - (side > 0 ? sin : -sin) * 1.5
            p.lying = 3 + this.rnd() * 1.5
            p.heading = c.heading + Math.PI
            this.onFall(p, c)
          }
        } else if (along > 0 && along < 3 + v * 0.9 && Math.abs(side) < 1.9 && v > 3) { // jump out of the way
          want = Math.atan2(side > 0 ? cos : -cos, side > 0 ? -sin : sin)
          pace = 4.6
          if (v > 9) p.scared = 2
        }
      }
      for (const c of close) if (c.insist) { // a driver who has waited for a while: make room
        const dx = p.x - c.x, dz = p.z - c.z, sin = Math.sin(c.heading), cos = Math.cos(c.heading), along = dx * sin + dz * cos, side = dx * cos - dz * sin
        if (along > 0 && along < 8 && Math.abs(side) < 1.7) { want = Math.atan2(side > 0 ? cos : -cos, side > 0 ? -sin : sin); pace = 1.9 }
      }
      if (onFoot) {
        const dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz)
        if (d < 0.6 && d > 1e-3) { p.x += (dx / d) * (0.6 - d); p.z += (dz / d) * (0.6 - d) }
      }
      const turn = Math.atan2(Math.sin(want - p.heading), Math.cos(want - p.heading))
      p.heading += turn * Math.min(1, dt * 7)
      p.pace += (pace - p.pace) * Math.min(1, dt * 6)
      p.x += Math.sin(p.heading) * p.pace * dt
      p.z += Math.cos(p.heading) * p.pace * dt
      p.stride += p.pace * dt * 2.5
      const x = p.x, z = p.z
      for (const c of close) keepOut(p, c)
      const held = Math.hypot(p.x - x, p.z - z), pushed = this.world.push(p, 0.32) // held up by a car or a wall: turn back after a moment
      p.stuck = Math.max(held, Math.hypot(pushed.x, pushed.z)) > p.pace * dt * 0.6 ? p.stuck + dt : Math.max(0, p.stuck - dt)
      if (p.stuck > 1.2) this.back(p)
      if (this.world.overWater(p.x, p.z)) p.x = 1e6
    }
  }
}

/** Moves someone on foot out of a car's outline. */
export function keepOut(p: { x: number; z: number }, c: Vehicle) {
  if (c.y < 0) return
  const dx = p.x - c.x, dz = p.z - c.z
  if (Math.abs(dx) + Math.abs(dz) > 5) return
  const fx = Math.sin(c.heading), fz = Math.cos(c.heading), along = dx * fx + dz * fz, side = dx * fz - dz * fx
  const overA = c.long + 0.2 - Math.abs(along), overS = c.half + 0.3 - Math.abs(side)
  if (overA <= 0 || overS <= 0) return
  if (overS < overA) { const m = (Math.sign(side) || 1) * overS; p.x += fz * m; p.z -= fx * m }
  else { const m = (Math.sign(along) || 1) * overA; p.x += fx * m; p.z += fz * m }
}
