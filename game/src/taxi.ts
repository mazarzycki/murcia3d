import type { Collision, Vec } from './collision'
import type { City, Place } from './city'
import type { Navigation } from './navigation'
import { Person } from './pedestrians'
import { randomLook } from './people'
import type { Vehicle } from './vehicle'
import type { Wallet } from './wallet'

export interface Stop extends Vec { name: string }
type State = 'off' | 'pickup' | 'boarding' | 'ride' | 'leaving'
export interface Bill { fare: number; tip: number }

/** Fare by distance, tip by time left and how comfortable the ride was. */
export function bill(metres: number, left: number, allowed: number, comfort: number, ownTaxi: boolean, night = false): Bill {
  const fare = Math.round((3.5 + metres * 0.014) * (night ? 1.3 : 1) * 2) / 2
  const tip = left > 0 ? Math.round(fare * (0.25 + 0.75 * (left / allowed)) * Math.max(0, comfort) * (ownTaxi ? 1.2 : 1) * 2) / 2 : 0
  return { fare, tip }
}

export class Taxi {
  state: State = 'off'
  passenger: Person | null = null
  target: Stop | null = null
  left = 0
  allowed = 1
  comfort = 1
  night = false // night fare, 30% more
  earned = 0
  rides = 0
  private metres = 0
  private wait = 0
  private lastPlace = ''
  /** A place many people want to go to right now. */
  popular: () => Stop | null = () => null
  say = (_: string) => {}
  onTarget = (_: Stop | null) => {}
  onPaid = (_: Bill) => {}
  onShiftEnd = (_: number, __: number) => {}

  constructor(private net: Navigation, private world: Collision, private city: City, private wallet: Wallet, private rnd: () => number) {}

  start(car: Vehicle) {
    this.earned = this.rides = 0
    this.next(car)
  }
  stop() {
    if (this.state === 'off') return
    this.state = 'off'
    this.passenger = null
    this.aim(null)
    if (this.earned > this.wallet.p.best) this.wallet.p.best = this.earned
    this.wallet.save()
    this.onShiftEnd(this.earned, this.rides)
  }
  private aim(t: Stop | null) { this.target = t; this.onTarget(t) }

  /** Someone waits at the kerb, 80 to 300 metres away by street. */
  private next(car: Vec) {
    for (let k = 0; k < 60; k++) {
      const a = this.rnd() * 6.3, d = 80 + this.rnd() * 170, s = this.net.spot({ x: car.x + Math.cos(a) * d, z: car.z + Math.sin(a) * d }, true)
      const o = s.w / 2 + 1.3, x = s.x - Math.cos(s.heading) * o, z = s.z + Math.sin(s.heading) * o, r = this.net.route(car, s, true)
      if (!r || r.metres < 60 || (r.metres > 420 && k < 45) || !this.world.isFree(x, z, 0.5) || this.world.clear(s, { x, z }, 0.5) < 1) continue
      const p = new Person(randomLook(this.rnd))
      p.x = x; p.z = z; p.heading = s.heading + Math.PI / 2; p.wave = 1
      this.passenger = p
      this.state = 'pickup'
      this.aim({ x: s.x, z: s.z, name: 'Passenger' })
      return
    }
    this.wait = 3 // try again shortly
    this.state = 'leaving'
  }

  private choose(car: Vec): Stop | null {
    const hot = this.rnd() < 0.45 ? this.popular() : null, there = hot && hot.name !== this.lastPlace ? this.net.route(car, hot, true) : null
    if (hot && there && there.metres > 200 && there.metres < 2200) { this.lastPlace = hot.name; this.metres = there.metres; return hot }
    const real = this.city.places.filter(p => !p.shop && p.k <= 2 && p.n !== this.lastPlace)
    const options: { p: Place; s: Stop; m: number }[] = []
    for (let k = 0; k < 24 && options.length < 4; k++) {
      const p = real[Math.floor(this.rnd() * real.length)]
      if (!p) break
      const s = this.net.spot(p, true), r = this.net.route(car, s, true)
      if (r && r.metres > 220 && Math.hypot(p.x - s.x, p.z - s.z) < 130) options.push({ p, s: { x: s.x, z: s.z, name: p.n }, m: r.metres })
    }
    for (let k = 0; k < 40 && !options.length; k++) { // no sight fits: someone wants to go home
      const r = this.city.roads[Math.floor(this.rnd() * this.city.roads.length)]
      if (!r.n) continue
      const s = this.net.spot({ x: r.p[0], z: r.p[1] }, true), q = this.net.route(car, s, true)
      if (q && q.metres > 200) options.push({ p: { n: r.n, x: s.x, z: s.z, k: 9 }, s: { x: s.x, z: s.z, name: r.n }, m: q.metres })
    }
    const o = options.sort((a, b) => a.m - b.m)[Math.floor(this.rnd() * Math.min(3, options.length))]
    if (!o) return null
    this.lastPlace = o.p.n
    this.metres = o.m
    return o.s
  }

  complain(text: string, much: number) {
    if (this.state !== 'ride') return
    this.comfort = Math.max(0, this.comfort - much)
    this.say(text)
  }

  step(dt: number, car: Vehicle | null, player: Vec) {
    if (this.state === 'off') return
    if (!car || car.y < 0) {
      if (this.state === 'ride' || this.state === 'boarding' || Math.hypot(player.x - (this.target?.x ?? player.x), player.z - (this.target?.z ?? player.z)) > 600) this.stop()
      else this.wait += dt
      if (this.wait > 25) this.stop() // left the taxi for good
      return
    }
    const t = this.target, p = this.passenger, d = t ? Math.hypot(t.x - car.x, t.z - car.z) : 99, slow = Math.abs(car.speed) < 1
    if (this.state === 'pickup' && p) {
      this.wait = 0
      p.heading = Math.atan2(car.x - p.x, car.z - p.z)
      if ((Math.hypot(p.x - car.x, p.z - car.z) < 9 || d < 9) && slow) { this.state = 'boarding'; p.wave = 0 }
    } else if (this.state === 'boarding' && p) {
      const dx = car.x - p.x, dz = car.z - p.z, away = Math.hypot(dx, dz)
      p.heading = Math.atan2(dx, dz)
      p.pace = 2.6
      p.x += (dx / away) * p.pace * dt; p.z += (dz / away) * p.pace * dt
      p.stride += p.pace * dt * 2.5
      if (!slow && away > 14) { this.state = 'pickup'; p.wave = 1; p.pace = 0 } else if (away < 1.7) {
        const s = this.choose(car)
        if (!s) { this.passenger = null; this.wait = 1; this.state = 'leaving'; return }
        this.state = 'ride'
        this.comfort = 1
        this.allowed = this.left = Math.round(22 + this.metres / 6.2)
        this.aim(s)
        this.say(`“To ${s.name}, please!”`)
      }
    } else if (this.state === 'ride' && t && p) {
      const before = this.left
      this.left -= dt
      if (before > 0 && this.left <= 0) this.say('“I’m late! No tip for this one.”')
      if (d < 11 && slow) {
        const b = bill(this.metres, this.left, this.allowed, this.comfort, car.owned >= 0 && car.kind === 4, this.night)
        this.earned += b.fare + b.tip
        this.rides++
        this.wallet.p.rides++
        this.wallet.earn(b.fare + b.tip)
        this.onPaid(b)
        const out = car.exitSpot(this.world) ?? { x: car.x, z: car.z }
        Object.assign(p, { x: out.x, z: out.z, heading: car.heading + Math.PI / 2, pace: 1.4, wave: 0 })
        this.state = 'leaving'
        this.wait = 3.5
        this.aim(null)
      }
    } else if (this.state === 'leaving') {
      if (p) {
        p.x += Math.sin(p.heading) * p.pace * dt; p.z += Math.cos(p.heading) * p.pace * dt
        p.stride += p.pace * dt * 2.5
        this.world.push(p, 0.32)
      }
      if ((this.wait -= dt) < 0) this.next(car)
    }
  }
  /** The passenger while outside the car. */
  get visible() { return this.passenger && this.state !== 'ride' ? this.passenger : null }
}
