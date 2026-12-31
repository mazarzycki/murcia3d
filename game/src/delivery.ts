import type { Collision, Vec } from './collision'
import type { Navigation } from './navigation'
import { Person } from './pedestrians'
import { randomLook } from './people'
import type { Vehicle } from './vehicle'
import type { Wallet } from './wallet'

interface Order extends Vec { customer: Person; metres: number; done: number } // done = seconds since handing over, -1 before
/** How many orders fit in each kind of car. */
export const SPACE = [3, 3, 4, 5, 3, 2, 2, 2, 2, 2, 1]
/** Money for one order: distance, how warm the food still is, and a quarter more with your own car. */
export function payment(metres: number, warm: number, own: boolean) {
  return Math.round((3 + metres * 0.009) * (0.5 + 0.8 * Math.max(0, warm)) * (own ? 1.25 : 1) * 2) / 2
}

export class Delivery {
  orders: Order[] = []
  /** 1 = straight from the kitchen, 0 = cold. */
  warm = 1
  earned = 0
  active = false
  private time = 1
  private away = 0
  say = (_: string) => {}
  onTarget = (_: (Vec & { name: string }) | null) => {}
  onPaid = (_: number, __: number) => {}
  onDone = (_: number, __: boolean) => {}
  target: (Vec & { name: string }) | null = null

  constructor(private net: Navigation, private world: Collision, private wallet: Wallet, private rnd: () => number) {}

  get left() { return this.orders.filter(o => o.done < 0).length }

  start(car: Vehicle) {
    this.orders = []
    let last: Vec = car, total = 0
    for (let k = 0; k < 160 && this.orders.length < SPACE[car.kind]; k++) {
      const a = this.rnd() * 6.3, d = 130 + this.rnd() * 260, s = this.net.spot({ x: car.x + Math.cos(a) * d, z: car.z + Math.sin(a) * d }, true)
      const o = s.w / 2 + 1.3, x = s.x - Math.cos(s.heading) * o, z = s.z + Math.sin(s.heading) * o
      if (!this.world.isFree(x, z, 0.5) || this.world.clear(s, { x, z }, 0.5) < 1 || this.orders.some(q => Math.hypot(q.x - s.x, q.z - s.z) < 90)) continue
      const there = this.net.route(car, s, true), leg = this.net.route(last, s, true), back = this.net.route(s, car, true)
      if (!there || !leg || !back || there.metres < 120 || there.metres > 1500 || back.metres > 1500) continue // over the river there can be short, and back far
      const customer = new Person(randomLook(this.rnd))
      Object.assign(customer, { x, z, heading: s.heading + Math.PI / 2 })
      this.orders.push({ x: s.x, z: s.z, customer, metres: there.metres, done: -1 })
      total += leg.metres
      last = s
    }
    if (!this.orders.length) return this.say('No orders right now')
    this.active = true
    this.warm = 1
    this.earned = this.away = 0
    this.time = 30 + this.orders.length * 14 + total / 5.5 // the food is cold after this
    this.aim(car)
    this.say(`${this.orders.length} orders on board. Keep them warm!`)
  }
  stop() {
    if (!this.active) return
    const all = this.left === 0
    this.active = false
    this.orders = this.orders.filter(o => o.done >= 0)
    this.target = null
    this.onTarget(null)
    this.onDone(this.earned, all)
  }
  shake(much: number) { if (this.active) { this.warm = Math.max(0, this.warm - much); this.say('Careful, the food!') } }

  /** Suggests the closest open order by street. */
  aim(car: Vec) {
    const open = this.orders.filter(o => o.done < 0).map(o => ({ o, m: this.net.route(car, o, true)?.metres ?? 1e9 })).sort((a, b) => a.m - b.m)[0]
    this.target = open ? { x: open.o.x, z: open.o.z, name: 'Delivery' } : null
    this.onTarget(this.target)
  }

  step(dt: number, car: Vehicle | null) {
    for (const o of this.orders) if (o.done >= 0) { // happy customers walk home
      o.done += dt
      const c = o.customer
      c.wave = 0
      c.pace = 1.4
      c.x += Math.sin(c.heading) * c.pace * dt; c.z += Math.cos(c.heading) * c.pace * dt
      c.stride += c.pace * dt * 2.5
      this.world.push(c, 0.32)
    }
    this.orders = this.orders.filter(o => o.done < 9)
    if (!this.active) return
    this.warm = Math.max(0, this.warm - dt / this.time)
    if (!car || car.y < 0) { if ((this.away += dt) > 25 || (car && car.y < 0)) this.stop(); return }
    this.away = 0
    for (const o of this.orders) {
      if (o.done >= 0) continue
      const d = Math.hypot(o.x - car.x, o.z - car.z)
      o.customer.wave = d < 45 ? 1 : 0
      o.customer.heading = Math.atan2(car.x - o.customer.x, car.z - o.customer.z)
      if (d > 9 || Math.abs(car.speed) > 1) continue
      o.done = 0
      o.customer.heading += Math.PI
      const money = payment(o.metres, this.warm, car.owned >= 0)
      this.earned += money
      this.wallet.p.deliveries++
      this.wallet.earn(money)
      this.onPaid(money, this.left)
      if (this.left) this.aim(car)
      else this.stop()
      break
    }
  }
  get people() { return this.orders.map(o => o.customer) }
}
