import type { Collision, Vec } from './collision'
import type { Navigation } from './navigation'
import { Person } from './pedestrians'
import type { Look } from './people'
import { steerTo, type Traffic } from './traffic'
import { IDLE, Vehicle } from './vehicle'

export const POLICE = 5
const UNIFORM: Look = { shirt: 0x182b57, trousers: 0x1a2136, skin: 0xd9a077, hair: 0x16233f, long: false, size: 1.02, own: true, model: 20 }
interface Unit { car: Vehicle; path: Vec[]; i: number; think: number; stuck: number; back: number; officer: Person | null; leaving: boolean }

/** Wanted level 0 to 3. It rises with what you do and falls when nobody has seen you for a while. */
export class Police {
  heat = 0
  arrest = 0
  units: Unit[] = []
  private unseen = 0
  private coming = 0 // seconds since the call, until the first car is close
  private spawn = 0
  onArrest = (_: number) => {}
  onStars = (_: number, __: number) => {}

  constructor(private net: Navigation, private world: Collision, private cars: Vehicle[], private traffic: Traffic) {}

  get stars() { return this.heat >= 75 ? 3 : this.heat >= 40 ? 2 : this.heat >= 10 ? 1 : 0 }
  get chasing() { return this.units.filter(u => !u.leaving) }
  has(c: Vehicle) { return this.units.some(u => u.car === c) }

  crime(points: number) {
    const before = this.stars
    this.heat = Math.min(100, this.heat + points)
    this.unseen = 0
    if (!before) this.coming = 0
    if (this.stars !== before) this.onStars(this.stars, before)
  }
  clear(quiet = false) {
    const before = this.stars
    this.heat = this.arrest = 0
    for (const u of this.units) { u.leaving = true; u.officer = null }
    if (before && !quiet) this.onStars(0, before)
  }
  /** Is a police car near enough to have noticed? Patrols in normal traffic count too. */
  witness(p: Vec, reach = 45) {
    return this.cars.some(c => c.kind === POLICE && (this.has(c) || this.traffic.has(c)) && Math.hypot(c.x - p.x, c.z - p.z) < reach && this.world.clear(c, p, 2.5) === 1)
  }
  /** The player took this police car. */
  release(c: Vehicle) { this.units = this.units.filter(u => u.car !== c) }

  private remove(u: Unit) {
    this.units.splice(this.units.indexOf(u), 1)
    this.cars.splice(this.cars.indexOf(u.car), 1)
  }

  step(dt: number, me: Vec & { y: number }, driving: Vehicle | null, hidden: (x: number, z: number) => boolean) {
    const want = [0, 1, 2, 4][this.stars], active = this.chasing
    let seen = false
    this.coming += dt
    if (active.some(u => Math.hypot(u.car.x - me.x, u.car.z - me.z) < 75)) this.coming = 99
    for (const u of active) {
      const d = Math.hypot(u.car.x - me.x, u.car.z - me.z)
      if (d < 90 && this.world.clear(u.car, me, 2.5) === 1) seen = true
    }
    if (this.heat > 0) {
      this.unseen = seen || this.coming < 28 ? 0 : this.unseen + dt
      if (this.unseen > 6) {
        const before = this.stars
        this.heat = Math.max(0, this.heat - dt * 4.2)
        if (this.stars !== before) this.onStars(this.stars, before)
        if (!this.stars) { this.heat = 0; for (const u of this.units) u.leaving = true }
      }
    }
    if (active.length < want && (this.spawn -= dt) < 0) {
      const s = this.traffic.spot(me, hidden, 60, 190, undefined, 60)
      this.spawn = s ? 2 : 0.3
      if (s) {
        const car = new Vehicle(s.x, s.z, s.heading, 0xf4f5f7, POLICE)
        car.lit = true
        this.cars.push(car)
        this.units.push({ car, path: [], i: 0, think: 0, stuck: 0, back: 0, officer: null, leaving: false })
      }
    }

    let hold = false
    for (const u of [...this.units]) {
      const c = u.car, d = Math.hypot(c.x - me.x, c.z - me.z)
      if (u.leaving || c.wet > 3) {
        if (hidden(c.x, c.z) || d > 120) this.remove(u)
        else if (c.y === 0) c.step(dt, IDLE, this.world)
        else c.step(dt, IDLE, this.world)
        continue
      }
      if (u.officer) {
        const o = u.officer, dx = me.x - o.x, dz = me.z - o.z, away = Math.hypot(dx, dz)
        c.step(dt, IDLE, this.world)
        if (driving || me.y < 0 || away > 45) { u.officer = null; continue } // back in the car
        o.heading = Math.atan2(dx, dz)
        o.pace += ((away > 1 ? 5.9 : 0) - o.pace) * Math.min(1, dt * 5)
        o.x += Math.sin(o.heading) * o.pace * dt; o.z += Math.cos(o.heading) * o.pace * dt
        o.stride += o.pace * dt * 2.5
        this.world.push(o, 0.32)
        if (away < 1.4) hold = true
        continue
      }
      if (!driving && d < 15 && me.y === 0) {
        c.step(dt, IDLE, this.world)
        const spot = Math.abs(c.speed) < 1.5 ? c.exitSpot(this.world) : null
        if (spot) { u.officer = new Person(UNIFORM); Object.assign(u.officer, { x: spot.x, z: spot.z }) }
        continue
      }
      if (driving && d < 8.5 && Math.abs(driving.speed) < 1.6) hold = true
      if (u.back > 0) { u.back -= dt; c.step(dt, { throttle: -1, steer: u.i % 2 ? 0.8 : -0.8, handbrake: false }, this.world); continue }
      u.think -= dt
      const direct = d < 26 && this.world.clear(c, me, 0.5) === 1
      if (!direct && u.think < 0) {
        u.think = 0.9
        const r = this.net.route(c, me, true) ?? this.net.route(c, me, false)
        u.path = r ? [...r.points, { x: me.x, z: me.z }] : [{ x: me.x, z: me.z }]
        u.i = 0
      }
      let goal = 17 + this.stars * 1.7, target: Vec = me
      if (direct) {
        const v = driving ? Math.abs(driving.speed) : 0
        goal = this.stars < 2 && d < 8 ? Math.max(0, v - 0.5) : v + (d < 7 && v < 2 ? -9 : 5)
      } else {
        while (u.i < u.path.length - 1 && Math.hypot(u.path[u.i].x - c.x, u.path[u.i].z - c.z) < 5 + Math.abs(c.speed) * 0.25) u.i++
        target = u.path[u.i] ?? me
        const err = Math.abs(Math.atan2(Math.sin(Math.atan2(target.x - c.x, target.z - c.z) - c.heading), Math.cos(Math.atan2(target.x - c.x, target.z - c.z) - c.heading)))
        const n = u.path[u.i + 1], left = Math.hypot(target.x - c.x, target.z - c.z)
        if (n) {
          const turn = Math.abs(Math.atan2(Math.sin(Math.atan2(n.x - target.x, n.z - target.z) - c.heading), Math.cos(Math.atan2(n.x - target.x, n.z - target.z) - c.heading)))
          goal = Math.min(goal, Math.sqrt((9 - Math.min(5, turn * 4)) ** 2 + 13 * Math.max(0, left - 4)))
        }
        if (err > 0.7) goal = Math.min(goal, 5)
      }
      steerTo(c, target, Math.max(0, goal), dt, this.world, 2.6)
      u.stuck = Math.abs(c.speed) < 0.6 && d > 9 ? u.stuck + dt : 0
      if (u.stuck > 1.6) { u.back = 1.1; u.stuck = 0; u.i++ }
      if (d > 230) this.remove(u)
    }
    this.arrest = hold ? this.arrest + dt / (driving ? 2.4 : 0.8) : Math.max(0, this.arrest - dt)
    if (this.arrest >= 1) {
      const level = this.stars
      this.arrest = 0
      this.onArrest(level)
    }
  }
}
