import { OUTSIDE, RIVER, STREET, WATER_Y, type Collision, type Vec } from './collision'

/** Change these numbers to tune how driving feels. */
export const HANDLING = {
  accel: 13, brake: 24, topSpeed: 36, reverse: 9, drag: 0.35,
  grip: 8, slideGrip: 1.6, steerSlow: 0.62, steerFast: 0.1, wheelbase: 2.6,
}
/** What each kind of car can do, compared to the normal one. Prices are for the garage. */
export const STATS = [
  { name: 'Hatchback', accel: 1, top: 1, grip: 1, price: 250 },
  { name: 'Saloon', accel: 1.05, top: 1.05, grip: 1, price: 350 },
  { name: 'SUV', accel: 0.95, top: 0.96, grip: 0.95, price: 450 },
  { name: 'Van', accel: 0.78, top: 0.85, grip: 0.88, price: 300 },
  { name: 'Taxi', accel: 1.02, top: 1, grip: 1.02, price: 400 },
  { name: 'Police car', accel: 1.2, top: 1.12, grip: 1.12, price: 0 },
  { name: 'Sports car', accel: 1.5, top: 1.28, grip: 1.3, price: 1200 },
  { name: 'Small classic', accel: 0.72, top: 0.74, grip: 0.95, price: 120 },
]
export interface Tune { engine: number; brakes: number; tyres: number }
export interface Controls { throttle: number; steer: number; handbrake: boolean }
export const IDLE: Controls = { throttle: 0, steer: 0, handbrake: true }
const RADIUS = 0.95, AXLE = 1.15

export class Vehicle {
  vx = 0
  vz = 0
  steer = 0
  spin = 0 // from being hit
  y = 0
  vy = 0
  wet = 0 // seconds in the river
  damage = 0 // 0 = perfect, 1 = barely moves
  tune: Tune = { engine: 0, brakes: 0, tyres: 0 }
  lit = false // someone sits in it, so its lights are on after dark
  out = false // traffic that is leaving the map
  owned = -1 // number in the player's garage
  thin = 0 // seconds in which other drivers may slip past it
  insist = false // its driver has waited long enough and wants people to step aside
  jolt = 0 // same, read by the game rules
  impact = 0 // hardest knock since it was last read, for the crash sound
  lean = { pitch: 0, roll: 0 } // body movement, only for looks
  private last = 0
  home: [number, number, number]
  constructor(public x: number, public z: number, public heading: number, public colour: number, public kind = 0) {
    this.home = [x, z, heading]
  }

  /** Half its width and half its length in metres. */
  get half() { return 0.95 }
  get long() { return 2.25 }

  /** Back to its parking place, used after it sank. */
  recover() {
    [this.x, this.z, this.heading] = this.home
    this.y = this.vy = this.vx = this.vz = this.spin = this.steer = this.wet = this.damage = 0
  }

  private fall(dt: number, world: Collision) {
    if (this.y > WATER_Y - 0.4) this.vy -= 20 * dt
    else {
      this.wet += dt
      this.vy += (-0.7 - this.vy) * Math.min(1, dt * 4)
      this.vx *= Math.exp(-2.5 * dt); this.vz *= Math.exp(-2.5 * dt)
    }
    this.y += this.vy * dt
    this.x += this.vx * dt
    this.z += this.vz * dt
    this.hit(world, this.y < -0.6 ? RIVER : STREET)
  }

  /** Speed along the nose in m/s, negative when reversing. */
  get speed() { return this.vx * Math.sin(this.heading) + this.vz * Math.cos(this.heading) }
  private knock(v: number) {
    this.impact = Math.max(this.impact, v)
    this.jolt = Math.max(this.jolt, v)
    if (v > 4) this.damage = Math.min(1, this.damage + (v - 3) * 0.011)
  }

  /** Sideways sliding in m/s. */
  get slip() { return Math.abs(-this.vx * Math.cos(this.heading) + this.vz * Math.sin(this.heading)) }
  get moving() { return this.y < 0 || Math.abs(this.vx) + Math.abs(this.vz) + Math.abs(this.spin) > 0.05 }

  step(dt: number, c: Controls, world: Collision) {
    if (this.y < 0 || world.overWater(this.x, this.z)) return this.fall(dt, world)
    const s = STATS[this.kind], t = this.tune, tired = 1 - this.damage * 0.55
    const H = { ...HANDLING, accel: HANDLING.accel * s.accel * (1 + t.engine * 0.14) * tired, topSpeed: Math.min(48, HANDLING.topSpeed * s.top * (1 + t.engine * 0.05)) * tired,
      brake: HANDLING.brake * (1 + t.brakes * 0.16), grip: HANDLING.grip * s.grip * (1 + t.tyres * 0.18) }
    const fx = Math.sin(this.heading), fz = Math.cos(this.heading)
    let along = this.vx * fx + this.vz * fz
    let side = -this.vx * fz + this.vz * fx // positive to the right

    if (c.throttle > 0) along += (along < 0 ? H.brake : H.accel * (1 - along / H.topSpeed)) * c.throttle * dt
    else if (c.throttle < 0) {
      if (along > 0.5) along = Math.max(0, along + H.brake * c.throttle * dt)
      else along = Math.max(-H.reverse, along + H.accel * 0.6 * c.throttle * dt)
    } else along *= Math.exp(-H.drag * dt)
    if (c.handbrake) along -= Math.sign(along) * Math.min(Math.abs(along), 9 * dt)
    side *= Math.exp(-(c.handbrake ? H.slideGrip : H.grip) * dt)
    if (c.handbrake && Math.abs(along) < 1) side *= Math.exp(-6 * dt)

    this.steer += (c.steer - this.steer) * Math.min(1, dt * 9)
    const k = Math.min(1, Math.abs(along) / H.topSpeed)
    const angle = this.steer * (H.steerFast + (H.steerSlow - H.steerFast) * (1 - k) ** 2)
    const turning = (along * along * Math.tan(angle)) / H.wheelbase, push = (along - this.last) / dt
    this.last = along
    this.lean.roll += (Math.max(-0.07, Math.min(0.07, turning * 0.006)) - this.lean.roll) * Math.min(1, dt * 6)
    this.lean.pitch += (Math.max(-0.04, Math.min(0.04, push * 0.0028)) - this.lean.pitch) * Math.min(1, dt * 6)
    this.vx = fx * along - fz * side
    this.vz = fz * along + fx * side
    this.spin *= Math.exp(-4 * dt)
    const turn = (along / H.wheelbase) * Math.tan(angle) * (c.handbrake ? 1.5 : 1)
    this.heading += (-turn + this.spin) * dt
    this.x += this.vx * dt
    this.z += this.vz * dt
    this.hit(world, this.out ? STREET | OUTSIDE : STREET)
  }

  private hit(world: Collision, level: number) {
    for (const end of [AXLE, -AXLE]) {
      const fx = Math.sin(this.heading), fz = Math.cos(this.heading)
      const d = world.push({ x: this.x + fx * end, z: this.z + fz * end }, RADIUS, level)
      const len = Math.hypot(d.x, d.z)
      if (len < 1e-6) continue
      this.x += d.x
      this.z += d.z
      this.heading += ((d.x * fz - d.z * fx) / end) * 0.4
      const nx = d.x / len, nz = d.z / len
      const into = this.vx * nx + this.vz * nz
      this.knock(-into)
      if (into < 0) { this.vx -= nx * into * 1.2; this.vz -= nz * into * 1.2 }
    }
  }

  /** Cars push each other as pairs of circles. */
  bump(o: Vehicle) {
    if (Math.abs(this.y - o.y) > 1 || ((this.thin > 0 || o.thin > 0) && this.lit && o.lit)) return
    if (Math.abs(o.x - this.x) + Math.abs(o.z - this.z) > 8) return
    for (const a of [AXLE, -AXLE]) for (const b of [AXLE, -AXLE]) {
      const dx = o.x + Math.sin(o.heading) * b - this.x - Math.sin(this.heading) * a
      const dz = o.z + Math.cos(o.heading) * b - this.z - Math.cos(this.heading) * a
      const d = Math.hypot(dx, dz)
      if (d >= RADIUS * 2 || d < 1e-6) continue
      const nx = dx / d, nz = dz / d, gap = (RADIUS * 2 - d) / 2
      this.x -= nx * gap; this.z -= nz * gap
      o.x += nx * gap; o.z += nz * gap
      const hit = (this.vx - o.vx) * nx + (this.vz - o.vz) * nz
      if (hit <= 0) continue
      this.knock(hit)
      o.knock(hit * 0.8)
      this.vx -= nx * hit * 0.6; this.vz -= nz * hit * 0.6
      o.vx += nx * hit * 0.6; o.vz += nz * hit * 0.6
      o.spin += (nx * Math.cos(o.heading) - nz * Math.sin(o.heading)) * Math.sign(b) * hit * 0.12
    }
  }

  /** A clear place to stand beside the car, or null if both sides are blocked. */
  exitSpot(world: Collision): Vec | null {
    for (const s of [-1, 1]) {
      const p = { x: this.x - Math.cos(this.heading) * 1.7 * s, z: this.z + Math.sin(this.heading) * 1.7 * s }
      if (world.isFree(p.x, p.z, 0.4) && world.clear(this, p, 0) === 1) return p
    }
    return null
  }
}
