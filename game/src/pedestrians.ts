import type { Collision } from './collision'
import type { Navigation } from './navigation'
import { randomLook, type Figure, type Look } from './people'
import type { Vehicle } from './vehicle'

const AREA = 135

export class Person implements Figure {
  x = 0; y = 0; z = 0; heading = 0; pace = 0; stride = 0; flat = 0; down = 0; wave = 0
  a = 0; b = 0; side = 1; off = 0; wish = 1.3; rest = 0; lying = 0; vx = 0; vz = 0; stuck = 0; scared = 0
  constructor(public look: Look) {}
}

/** People walk along pavements, squares and footpaths near the player. */
export class Pedestrians {
  list: Person[] = []
  share = 1 // part of the people who are out now
  onFall = (_: Person, __: Vehicle) => {}
  constructor(private net: Navigation, private world: Collision, private rnd: () => number, count: number) { this.resize(count) }
  resize(n: number) {
    while (this.list.length < n) { const p = new Person(randomLook(this.rnd)); p.x = 1e6; this.list.push(p) }
    this.list.length = n
  }

  private goal(p: Person) {
    const a = this.net.nodes[p.a], b = this.net.nodes[p.b], e = a.to.find(t => t.n === p.b)!, d = e.d || 1
    const dx = (b.x - a.x) / d, dz = (b.z - a.z) / d, o = p.side * (e.road ? e.w / 2 + 1 + p.off * 0.7 : Math.max(0, e.w / 2 - 0.5) * p.off)
    return { x: b.x - dz * o, z: b.z + dx * o, dx, dz, o, a }
  }
  private place(p: Person, x: number, z: number, hidden: (x: number, z: number) => boolean) {
    for (let k = 0; k < 24; k++) {
      const e = this.net.edges[Math.floor(this.rnd() * this.net.edges.length)], a = this.net.nodes[e.a], b = this.net.nodes[e.b]
      const f = this.rnd(), px = a.x + (b.x - a.x) * f, pz = a.z + (b.z - a.z) * f, d = Math.hypot(px - x, pz - z)
      if (d > AREA - 10 || (d < 45 && !hidden(px, pz)) || !this.net.main.foot.has(e.a)) continue
      ;[p.a, p.b] = this.rnd() < 0.5 ? [e.a, e.b] : [e.b, e.a]
      p.side = this.rnd() < 0.5 ? -1 : 1
      p.off = this.rnd()
      const g = this.goal(p)
      p.x = px - g.dz * g.o; p.z = pz + g.dx * g.o
      if (!this.world.isFree(p.x, p.z, 0.4)) continue
      p.wish = 1 + this.rnd() * 0.7
      p.heading = Math.atan2(g.dx, g.dz)
      p.down = p.lying = p.stuck = p.scared = p.rest = p.pace = 0
      return
    }
    p.x = 1e6 // no room now, try again next time
  }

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
    for (const p of this.list) {
      const rest = n++ >= this.list.length * this.share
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
      if (left < 1.3) {
        const next = this.net.nodes[p.b].to.filter(t => t.n !== p.a), old = p.a
        p.a = p.b
        p.b = next.length ? next[Math.floor(this.rnd() * next.length)].n : old
        if (this.rnd() < 0.06) p.rest = 2 + this.rnd() * 5
        continue
      }
      let want = Math.atan2(g.x - p.x, g.z - p.z), pace = p.rest > 0 ? 0 : p.wish
      p.rest -= dt
      p.scared -= dt
      if (p.scared > 0) pace = 3.6
      for (const c of fast) {
        const dx = p.x - c.x, dz = p.z - c.z, sin = Math.sin(c.heading), cos = Math.cos(c.heading), way = Math.sign(c.speed)
        const along = (dx * sin + dz * cos) * way, side = dx * cos - dz * sin, v = Math.abs(c.speed)
        if (along < 2.5 && along > -2.4 && Math.abs(side) < 1.15) {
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
      for (const c of close) keepOut(p, c)
      const pushed = this.world.push(p, 0.32)
      p.stuck = Math.hypot(pushed.x, pushed.z) > p.pace * dt * 0.6 ? p.stuck + dt : Math.max(0, p.stuck - dt)
      if (p.stuck > 1.5) { [p.a, p.b] = [p.b, p.a]; p.side = -p.side; p.off = this.rnd() * 0.5; p.stuck = 0 }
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
  const overA = 2.45 - Math.abs(along), overS = 1.25 - Math.abs(side)
  if (overA <= 0 || overS <= 0) return
  if (overS < overA) { const m = (Math.sign(side) || 1) * overS; p.x += fz * m; p.z -= fx * m }
  else { const m = (Math.sign(along) || 1) * overA; p.x += fx * m; p.z += fz * m }
}
