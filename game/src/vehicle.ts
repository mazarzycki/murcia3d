import { OUTSIDE, RIVER, SLOPE, STREET, THINGS, WATER_Y, type Collision, type Vec } from './collision'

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
  { name: 'Scooter', accel: 0.66, top: 0.64, grip: 1.15, price: 90 },
  { name: 'Motorcycle', accel: 1.4, top: 1.2, grip: 1.25, price: 650 },
  { name: 'Electric scooter', accel: 0.4, top: 0.2, grip: 1.1, price: 45 },
]
export interface Tune { engine: number; brakes: number; tyres: number }
export interface Controls { throttle: number; steer: number; handbrake: boolean }
export const IDLE: Controls = { throttle: 0, steer: 0, handbrake: true }
/** Half width, half length and the two circles that touch walls and other cars. pull = sideways force a rider dares, in m/s². */
const CAR = { half: 0.95, long: 2.25, radius: 0.95, axle: 1.15, mass: 1, base: 2.6, pull: 0 }
const SIZES: Record<number, typeof CAR> = {
  8: { half: 0.38, long: 0.95, radius: 0.36, axle: 0.52, mass: 0.22, base: 1.3, pull: 9 },
  9: { half: 0.4, long: 1.08, radius: 0.38, axle: 0.62, mass: 0.3, base: 1.45, pull: 11 },
  10: { half: 0.32, long: 0.62, radius: 0.32, axle: 0.28, mass: 0.12, base: 0.95, pull: 6 },
}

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

  /** Two wheels: it fell over and lies there for this many seconds. */
  tip = 0
  thrown = 0 // how hard the rider was thrown off, read by the game
  ridden = false // by the player
  get size() { return SIZES[this.kind] ?? CAR }
  get bike() { return this.size.pull > 0 }
  /** Half its width and half its length in metres. */
  get half() { return this.size.half }
  get long() { return this.size.long }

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
    if (this.bike && v > 7.5) this.thrown = Math.max(this.thrown, v)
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
    // On two wheels you lean into the bend, and the faster you ride the wider it gets.
    const { bike } = this, yaw = bike ? Math.sign(along) * Math.sign(this.steer) * Math.min((Math.abs(along) / this.size.base) * Math.tan(0.6 * Math.abs(this.steer)), (this.size.pull * Math.abs(this.steer)) / Math.max(1, Math.abs(along))) : (along / H.wheelbase) * Math.tan(angle) * (c.handbrake ? 1.5 : 1)
    const turning = bike ? yaw * along : (along * along * Math.tan(angle)) / H.wheelbase, push = (along - this.last) / dt
    this.last = along
    this.lean.roll += ((bike ? Math.atan(turning / 11) : Math.max(-0.07, Math.min(0.07, turning * 0.006))) - this.lean.roll) * Math.min(1, dt * 6)
    this.lean.pitch += (Math.max(-0.04, Math.min(0.04, push * 0.0028)) - this.lean.pitch) * Math.min(1, dt * 6)
    this.vx = fx * along - fz * side
    this.vz = fz * along + fx * side
    this.spin *= Math.exp(-4 * dt)
    this.heading += (-yaw + this.spin) * dt
    this.x += this.vx * dt
    this.z += this.vz * dt
    this.hit(world, this.out ? STREET | OUTSIDE | SLOPE : STREET | SLOPE | (this.ridden ? THINGS : 0))
  }

  private hit(world: Collision, level: number) {
    const { axle, radius } = this.size
    for (const end of [axle, -axle]) {
      const fx = Math.sin(this.heading), fz = Math.cos(this.heading)
      const d = world.push({ x: this.x + fx * end, z: this.z + fz * end }, radius, level)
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
    const A = this.size, B = o.size, touch = A.radius + B.radius, mine = B.mass / (A.mass + B.mass), yours = 1 - mine // the lighter one moves more
    for (const a of [A.axle, -A.axle]) for (const b of [B.axle, -B.axle]) {
      const dx = o.x + Math.sin(o.heading) * b - this.x - Math.sin(this.heading) * a
      const dz = o.z + Math.cos(o.heading) * b - this.z - Math.cos(this.heading) * a
      const d = Math.hypot(dx, dz)
      if (d >= touch || d < 1e-6) continue
      const nx = dx / d, nz = dz / d, gap = touch - d
      this.x -= nx * gap * mine; this.z -= nz * gap * mine
      o.x += nx * gap * yours; o.z += nz * gap * yours
      const hit = (this.vx - o.vx) * nx + (this.vz - o.vz) * nz
      if (hit <= 0) continue
      this.knock(hit * 2 * mine)
      o.knock(hit * 1.6 * yours)
      this.vx -= nx * hit * 1.2 * mine; this.vz -= nz * hit * 1.2 * mine
      o.vx += nx * hit * 1.2 * yours; o.vz += nz * hit * 1.2 * yours
      o.spin += (nx * Math.cos(o.heading) - nz * Math.sin(o.heading)) * Math.sign(b) * hit * 0.24 * yours
    }
  }

  /** A clear place to stand beside the car, or null if both sides are blocked. */
  exitSpot(world: Collision): Vec | null {
    for (const s of [-1, 1]) {
      const out = this.half + 0.75, p = { x: this.x - Math.cos(this.heading) * out * s, z: this.z + Math.sin(this.heading) * out * s }
      if (world.isFree(p.x, p.z, 0.4) && world.clear(this, p, 0) === 1) return p
    }
    return null
  }
}
