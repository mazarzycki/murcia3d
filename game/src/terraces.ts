import { seeded } from './city'
import type { Collision, Vec } from './collision'
import type { Clutter, Item } from './clutter'
import { Person } from './pedestrians'
import { randomLook, type Pose } from './people'
import type { Vehicle } from './vehicle'

/** How full the terraces are at each hour: coffee in the morning, lunch late, tapas in the evening, nobody at night. */
const BUSY: [hour: number, share: number][] = [[0, 0.55], [1, 0.25], [2, 0], [7.5, 0], [9, 0.4], [11, 0.5], [12.5, 0.45], [14, 0.8], [16, 0.6], [17.5, 0.4], [20, 0.65], [21.5, 0.9], [24, 0.55]]
export function busyAt(hour: number) {
  const i = Math.max(1, BUSY.findIndex(b => b[0] >= hour)), [a, x] = BUSY[i - 1], [b, y] = BUSY[i]
  return x + ((y - x) * (hour - a)) / (b - a)
}

interface Seat { item: Item; x: number; z: number; heading: number; rank: number; beat: number; bench: boolean; known: boolean; here: boolean; person: Person | null; run: number }

/** People who sit at the tables and on the benches. They talk, drink, and run when a car comes. */
export class Terraces {
  /** Who can be seen now. */
  people: Person[] = []
  onFall = (_: Person, __: Vehicle) => {}
  private cells = new Map<string, Seat[]>(); private near: Seat[] = []; private at: Vec = { x: 1e9, z: 0 }; private max = 44; private reach = 62; private time = 0; private hour = 12
  /** more: benches that have their own shape. */
  constructor(clutter: Clutter, private world: Collision, more: { x: number; z: number; a: number }[] = []) {
    const r = seeded(404), tables = new Map<Item, number>()
    for (const item of [...clutter.seats(), ...more.map((b): Item => ({ kind: 'bench', ...b, c: null, fly: null }))]) {
      const bench = item.kind === 'bench', whole = item.table ? tables.get(item.table) ?? r() : r()
      if (item.table) tables.set(item.table, whole) // friends come together
      for (const side of bench && !more.some(b => b.x === item.x && b.z === item.z) ? [-0.38, 0.38] : [0]) {
        const cos = Math.cos(item.a), sin = Math.sin(item.a)
        const s: Seat = { item, x: item.x + cos * side + sin * 0.03, z: item.z - sin * side + cos * 0.03, heading: item.a, rank: bench ? 0.35 + r() * 1.3 : r() < 0.82 ? whole : 2, beat: r() * 60, bench, known: false, here: false, person: null, run: 0 }
        const key = `${Math.floor(s.x / 40)},${Math.floor(s.z / 40)}`, l = this.cells.get(key)
        if (l) l.push(s); else this.cells.set(key, [s])
      }
    }
  }
  quality(max: number, reach: number) { this.max = max; this.reach = reach; this.at.x = 1e9 }

  step(dt: number, me: Vec, hour: number, cars: Vehicle[]) {
    this.time += dt
    if (Math.hypot(me.x - this.at.x, me.z - this.at.z) > 6 || Math.abs(hour - this.hour) > 0.1) this.look(me, hour)
    const fast = cars.filter(c => c.y === 0 && Math.abs(c.speed) > 2.5 && Math.hypot(c.x - me.x, c.z - me.z) < this.reach + 10)
    for (const s of this.near) {
      const p = s.person
      if (!p) continue
      for (const c of fast) {
        const dx = p.x - c.x, dz = p.z - c.z, sin = Math.sin(c.heading), cos = Math.cos(c.heading), way = Math.sign(c.speed), along = (dx * sin + dz * cos) * way, side = dx * cos - dz * sin, v = Math.abs(c.speed)
        if (p.lying <= 0 && along < c.long + 0.35 && along > -c.long - 0.15 && Math.abs(side) < c.half + 0.25) {
          p.vx = c.vx * 0.75 + (side > 0 ? cos : -cos) * 1.5; p.vz = c.vz * 0.75 - (side > 0 ? sin : -sin) * 1.5
          p.lying = 3.5
          p.pose = null
          p.heading = c.heading + Math.PI
          s.run = 6
          this.onFall(p, c)
        } else if (along > -1 && along < 4 + v * 0.8 && Math.abs(side) < 2.1) { // up and away, to the side of the car
          if (s.run <= 0) { p.pose = null; p.heading = Math.atan2(side > 0 ? cos : -cos, side > 0 ? -sin : sin) }
          s.run = Math.max(s.run, 4)
        }
      }
      if (p.lying > 0) {
        p.lying -= dt
        p.x += p.vx * dt; p.z += p.vz * dt
        p.vx *= Math.exp(-3 * dt); p.vz *= Math.exp(-3 * dt)
        this.world.push(p, 0.35)
        p.pace = 0
        p.down += ((p.lying > 0.6 ? 1 : 0) - p.down) * Math.min(1, dt * 9)
        if (p.lying <= 0) p.down = 0
      } else if (s.run > 0) {
        s.run -= dt
        p.pace += ((s.run > 1 ? 4.2 : 0) - p.pace) * Math.min(1, dt * 7)
        p.x += Math.sin(p.heading) * p.pace * dt; p.z += Math.cos(p.heading) * p.pace * dt
        p.stride += p.pace * dt * 2.5
        const hit = this.world.push(p, 0.32)
        if (Math.hypot(hit.x, hit.z) > p.pace * dt * 0.7) p.heading += dt * 4
      } else if (!p.pose && s.item.fly === null && (s.item.table?.fly ?? null) === null && Math.hypot(p.x - s.x, p.z - s.z) > 0.3) { // back to the table when all is quiet
        const want = Math.atan2(s.x - p.x, s.z - p.z), turn = Math.atan2(Math.sin(want - p.heading), Math.cos(want - p.heading))
        p.heading += turn * Math.min(1, dt * 6)
        p.pace += (1.5 - p.pace) * Math.min(1, dt * 5)
        p.x += Math.sin(p.heading) * p.pace * dt; p.z += Math.cos(p.heading) * p.pace * dt
        p.stride += p.pace * dt * 2.5
        this.world.push(p, 0.2)
      } else if (s.item.fly === null && (s.item.table?.fly ?? null) === null) this.sit(s, p)
      else { p.pose = null; p.pace = 0 } // the chair is gone: stand there and stare
    }
  }
  private sit(s: Seat, p: Person) {
    p.x = s.x; p.z = s.z; p.heading = s.heading; p.pace = 0
    const t = this.time + s.beat, turn = t % 13, talk = turn > 3 && turn < 7.5, drink = !s.bench && turn > 9.5 && turn < 11.8, soft = Math.sin(t * 0.7) * 0.02
    const up = drink ? Math.min(1, (turn - 9.5) / 0.5, (11.8 - turn) / 0.5) : 0, rest = s.bench ? [0.6, 0.27] : [0.79, 0.37]
    const o = (p.pose ??= { drop: 0.33, lean: 0, hands: [[0, 0], [0, 0]], feet: [[0.02, 0.4], [0.02, 0.47]] }) as Pose
    o.lean = (talk ? 0.1 : s.bench ? -0.08 : 0.02) + soft
    o.hands[0][0] = rest[0] + (talk ? 0.07 + 0.05 * Math.sin(t * 3.1) : 0); o.hands[0][1] = rest[1] + (talk ? 0.03 * Math.sin(t * 2.3) : 0)
    o.hands[1][0] = rest[0] + (talk ? 0.1 + 0.07 * Math.sin(t * 4.1) : 0) + up * (1.17 - rest[0]); o.hands[1][1] = rest[1] - up * (rest[1] - 0.2)
    o.cup = drink
    p.heading += talk ? Math.sin(t * 0.9) * 0.06 : 0
  }
  /** Who is there now. Nobody appears or disappears right in front of you. */
  private look(me: Vec, hour: number) {
    const jump = Math.abs(hour - this.hour), first = Math.hypot(me.x - this.at.x, me.z - this.at.z) > 90 || Math.min(jump, 24 - jump) > 0.6, share = busyAt(hour), list: { s: Seat; d: number }[] = []
    this.at = { x: me.x, z: me.z }; this.hour = hour
    const n = Math.ceil(this.reach / 40)
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const s of this.cells.get(`${Math.floor(me.x / 40) + i},${Math.floor(me.z / 40) + j}`) ?? []) {
      const d = Math.hypot(s.x - me.x, s.z - me.z)
      if (d > this.reach) { s.known = false; if (s.person) { s.person = null; s.run = 0 } continue }
      if (first || !s.known || (d > 30 && !s.run)) { s.known = true; s.here = s.rank < share }
      if (s.here) list.push({ s, d }); else s.person = null
    }
    list.sort((a, b) => a.d - b.d)
    for (const { s } of list.slice(this.max)) s.person = null
    this.near = list.slice(0, this.max).map(o => o.s)
    for (const s of this.near) if (!s.person) { s.person = new Person(randomLook(seeded(Math.round(s.x * 37 + s.z * 91)))); this.sit(s, s.person) }
    this.people = this.near.map(s => s.person!)
  }
}
