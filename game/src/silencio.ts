import type { Collision, Vec } from './collision'
import { THINGS } from './collision'
import type { Edge, Navigation } from './navigation'

/*
 * The silence procession on the night of Maundy Thursday: the Brotherhood of the Santísimo Cristo del Refugio, from the church of San Lorenzo.
 * Sources for the route, the clothes and the float are in FACTS.md. Here is who walks where; silencioart.ts draws them.
 */

/** The middle of the real route, kept clear of walls and tables: Alejandro Séiquer, Santo Domingo, Trapería, Salzillo, Belluga, Apóstoles, Isidoro de la Cierva, Cetina and back. x, z. */
const ROUTE = [
  46.5, -285.2, 33.3, -331.3, 29.8, -342.8, 26.0, -354.2, 22.5, -363.5, 17.5, -376.6, 16.5, -378.3, 13.6, -381.1, 12.0, -382.3, 10.1, -382.8, 4.2, -381.6, -9.7, -380.2, -11.6, -379.6, -13.5, -378.9,
  -27.4, -371.0, -44.3, -365.0, -59.2, -359.1, -68.3, -355.0, -77.3, -350.7, -84.5, -347.2, -86.1, -345.9, -86.9, -344.1, -87.2, -342.2, -87.2, -326.2, -86.9, -318.2, -86.6, -312.2, -84.9, -296.3, -82.3, -280.5,
  -80.2, -268.7, -78.5, -260.9, -77.4, -257.0, -76.8, -255.1, -74.3, -245.4, -73.3, -239.5, -73.3, -237.5, -72.5, -233.6, -70.9, -230.0, -66.1, -210.6, -56.4, -167.7, -56.1, -165.7, -55.5, -159.7, -54.9, -157.8,
  -53.4, -154.1, -52.2, -150.3, -45.5, -125.2, -39.1, -102.1, -38.7, -100.1, -37.15, -90.15, -37.35, -88.15, -38.35, -86.35, -39.8, -85.05, -49.1, -81.1, -65.7, -74.4, -67.5, -73.4, -68.9, -72.0, -69.8, -70.2,
  -69.9, -68.3, -69.0, -58.3, -66.6, -34.4, -65.6, -30.6, -61.7, -17.1, -55.4, 1.9, -54.7, 3.7, -46.0, 14.7, -44.5, 15.9, -42.6, 16.8, -40.7, 17.0, -38.7, 16.7, -29.0, 14.3, -19.4, 11.6,
  -6.0, 7.3, 8.9, 1.7, 36.0, -11.3, 61.7, -14.8, 65.7, -15.2, 69.7, -15.3, 91.3, -19.1, 107.0, -22.1, 120.7, -25.1, 122.3, -26.3, 123.7, -27.7, 124.8, -29.4, 125.2, -31.3, 124.9, -33.3,
  123.2, -41.1, 117.4, -60.3, 106.5, -94.5, 76.6, -185.7, 65.6, -220.0, 60.2, -237.1,
]
/** Places from which you can watch it well. */
export const VIEWS = [{ x: -64.5, z: -10, name: 'Plaza del Cardenal Belluga' }, { x: -51.5, z: -137, name: 'Calle Trapería' }, { x: -48, z: -361, name: 'Plaza de Santo Domingo' }]

export type Role = 'drum' | 'cross' | 'lantern' | 'banner' | 'candle' | 'staff' | 'bell' | 'bearer'
/** back: metres behind the first drum. side: metres to the left, or for the two rows -1 and 1. */
export interface Marcher { role: Role; back: number; side: number; row: boolean; phase: number; tall: number }
/** The middle of the float, and the four poles on which 32 people carry it. */
export const FLOAT = 54, POLES = [-1.02, -0.36, 0.36, 1.02], POLE = 4
export const LONG = 69

export function company(): Marcher[] {
  const all: Marcher[] = []
  const add = (role: Role, back: number, side: number, row = false) => { const n = all.length; all.push({ role, back, side, row, phase: role === 'bearer' ? 0 : ((n * 0.618) % 1) * 1.2, tall: 0.96 + ((n * 0.381) % 1) * 0.08 }) }
  for (const s of [-0.95, 0, 0.95]) add('drum', 0, s)
  add('cross', 2.6, 0)
  for (const s of [-1, 1]) add('candle', 2.6, s, true)
  add('banner', 5.4, 0)
  // Two rows of penitents. Every third pair carries the lanterns with the fourteen stations of the cross.
  for (let i = 0; i < 21; i++) for (const s of [-1, 1]) add(i % 3 === 1 ? 'lantern' : 'candle', 7.6 + i * 1.95, s, true)
  for (const b of [13, 23, 33, 43]) add('staff', b, 0)
  add('bell', FLOAT - POLE - 1.1, 0)
  for (const way of [-1, 1]) for (let i = 0; i < 4; i++) for (const p of POLES) add('bearer', FLOAT + way * (1.95 + i * 0.58), p + Math.sign(p) * 0.24)
  for (const b of [61, 63, 65]) for (const s of [-1, 1]) add('candle', b, s, true)
  for (const s of [-0.95, 0, 0.95]) add('drum', LONG - 1.5, s)
  return all
}

interface Station extends Vec { dx: number; dz: number; wide: number }
/** A person who stands at the edge of the street and looks. */
export interface Watcher extends Vec { heading: number; n: number; s: number; here: boolean }
const PITCH = 1, PACE = 0.5, STAGE = 42, REST = 9

export class Silencio {
  readonly stations: Station[] = []
  readonly long: number
  readonly people = company()
  readonly watchers: Watcher[] = []
  /** Is it in the streets now? */
  out = false
  /** Metres along the route of the first drum. */
  head = 0
  /** Metres walked, for the steps. 0 to 1 how far the float is down on its legs. */
  walked = 0; down = 0; speed = 0
  private stage = STAGE; private rest = 0; private wait = 0
  onBell = (_: Vec) => {}
  onDrum = (_: Vec, __: boolean) => {}
  private beat = 0; private count = 0

  /** things: tables, plants and parked cars beside the route. x, z. */
  constructor(world: Collision, things: Vec[] = []) {
    const P: Vec[] = []
    for (let i = 0; i < ROUTE.length; i += 2) P.push({ x: ROUTE[i], z: ROUTE[i + 1] })
    const way = [0]
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; way.push(way[i] + Math.hypot(b.x - a.x, b.z - a.z)) }
    this.long = way[P.length]
    const n = Math.round(this.long / PITCH), raw: Vec[] = []
    for (let i = 0, k = 0; i < n; i++) {
      const d = (i / n) * this.long
      while (way[k + 1] <= d) k++
      const a = P[k], b = P[(k + 1) % P.length], t = (d - way[k]) / (way[k + 1] - way[k])
      raw.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })
    }
    const near = things.filter(t => raw.some((p, i) => i % 4 === 0 && Math.abs(p.x - t.x) < 7 && Math.abs(p.z - t.z) < 7))
    const free = (x: number, z: number, r: number) => { const m = world.push({ x, z }, r, 1 | THINGS); return !m.x && !m.z && !near.some(t => Math.hypot(t.x - x, t.z - z) < r + 0.3) }
    const room = raw.map((p, i) => { // how far from the middle the two rows can walk, on both sides
      const a = raw[(i + n - 2) % n], b = raw[(i + 2) % n], d = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / d, dz = (b.z - a.z) / d
      let o = 1.5
      while (o > 0.95 && !(free(p.x + dz * o, p.z - dx * o, 0.3) && free(p.x - dz * o, p.z + dx * o, 0.3))) o -= 0.05
      return { dx, dz, o }
    })
    raw.forEach((p, i) => {
      let w = 0
      for (let k = -4; k <= 4; k++) { let least = 9; for (let j = -3; j <= 3; j++) least = Math.min(least, room[(i + k + j + n) % n].o); w += least / 9 }
      this.stations.push({ ...p, dx: room[i].dx, dz: room[i].dz, wide: w })
    })
    // People wait along the houses, and on the squares a few metres away.
    for (let i = 0; i < n; i += 1) for (const side of [-1, 1]) {
      const r = Math.abs(Math.sin(i * 12.9898 + side * 78.233) * 43758.5453) % 1
      if (r > 0.52) continue
      const s = this.stations[i], at = (o: number): Vec => ({ x: s.x + s.dz * o * side, z: s.z - s.dx * o * side }), least = s.wide + 0.62, most = least + 0.15 + r * 2.2
      let o = least
      if (!free(at(o).x, at(o).z, 0.27)) continue
      while (o < most && free(at(o + 0.1).x, at(o + 0.1).z, 0.29)) o += 0.1
      const p = at(o)
      // Not on another part of the route, and not in somebody else.
      if (this.stations.some((q, j) => Math.hypot(q.x - p.x, q.z - p.z) < q.wide + 0.5 && Math.min(Math.abs(i - j), n - Math.abs(i - j)) > 2) || this.watchers.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 0.62)) continue
      this.watchers.push({ ...p, heading: Math.atan2(s.x - p.x, s.z - p.z), n: this.watchers.length, s: i, here: false })
    }
  }

  private index(d: number) { const n = this.stations.length; return ((Math.floor(d / this.long * n) % n) + n) % n }
  /** A point of the route, this many metres from its start, and the way it goes there. */
  at(d: number, side = 0) {
    const n = this.stations.length, f = (((d / this.long) * n) % n + n) % n, i = Math.floor(f), t = f - i, a = this.stations[i], b = this.stations[(i + 1) % n]
    const dx = a.dx + (b.dx - a.dx) * t, dz = a.dz + (b.dz - a.dz) * t, l = Math.hypot(dx, dz) || 1
    return { x: a.x + (b.x - a.x) * t + (dz / l) * side, z: a.z + (b.z - a.z) * t - (dx / l) * side, heading: Math.atan2(dx, dz), wide: a.wide + (b.wide - a.wide) * t }
  }
  /** Where a marcher is now. */
  place(m: Marcher) {
    if (m.role === 'bearer') { // under the pole, also in a bend
      const f = this.float(), s = Math.sin(f.heading), c = Math.cos(f.heading), z = FLOAT - m.back
      return { x: f.x + m.side * c + z * s, z: f.z - m.side * s + z * c, heading: f.heading }
    }
    const d = this.head - m.back
    return this.at(d, m.row ? m.side * this.stations[this.index(d)].wide : m.side)
  }
  /** The float is stiff: it lies between two points of the route. */
  float() {
    const a = this.at(this.head - FLOAT + 2.6), b = this.at(this.head - FLOAT - 2.6)
    return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, heading: Math.atan2(a.x - b.x, a.z - b.z) }
  }

  /** The part of the route closest to this point, seen from the first drum: negative in front of it. Only looks this far before and behind. */
  private beside(p: Vec, before: number, behind: number) {
    let best = 1e9, hit = { back: 0, side: 0, i: 0 }
    for (let back = -before; back <= LONG + behind; back += PITCH) {
      const i = this.index(this.head - back), s = this.stations[i], x = p.x - s.x, z = p.z - s.z, d = x * x + z * z
      if (d < best) { best = d; hit = { back, side: x * s.dz - z * s.dx, i } }
    }
    return { ...hit, far: Math.sqrt(best) }
  }
  /** Metres to the closest part of the procession. */
  far(p: Vec) { return this.out ? this.beside(p, 0, 0).far : 1e9 }
  /** 1 among the people who watch, 0 far away. */
  hush(p: Vec) { return Math.max(0, Math.min(1, (62 - this.far(p)) / 30)) }

  /** Nobody and nothing goes through the rows. Returns true if it had to move. */
  push(p: Vec, r: number) {
    if (!this.out) return false
    const b = this.beside(p, 2, 1), s = this.stations[b.i], need = s.wide + 0.28 + r
    if (b.far > need + 1.5 || b.back < -0.9 || b.back > LONG + 0.2 || Math.abs(b.side) >= need) return false
    const along = Math.min(b.back + 1, LONG + 0.3 - b.back)
    if (along < need - Math.abs(b.side) && b.back < 1) { p.x += s.dx * 0.06; p.z += s.dz * 0.06; return true } // in front of the drums you are pushed along
    const m = Math.min(need - Math.abs(b.side), 0.25) * (Math.sign(b.side) || 1)
    p.x += s.dz * m; p.z -= s.dx * m
    return true
  }
  /** Someone who walks here stops at the edge of the street. Returns the place to stand, or null. */
  stand(p: Vec): (Vec & { heading: number }) | null {
    if (!this.out) return null
    const b = this.beside(p, 16, 3), s = this.stations[b.i]
    if (b.far > 5 || (b.back <= -15 || b.back >= LONG + 2)) return null
    const o = Math.max(Math.abs(b.side), s.wide + 0.66) * (Math.sign(b.side) || 1)
    return { x: s.x + s.dz * o, z: s.z - s.dx * o, heading: Math.atan2(-s.dz * o, s.dx * o) }
  }
  /** Is this lamp switched off? The lights go out before the first drum comes, and on again behind the last one. */
  dark(p: Vec) { if (!this.out) return false; const b = this.beside(p, 46, 26); return b.far < 15 }
  /** Points in the street where drivers see people. */
  *points() { if (this.out) for (let b = 0; b <= LONG; b += 3) yield this.at(this.head - b) }

  /** All streets that touch the route are closed for cars. */
  closed(net: Navigation) {
    const shut = new Set<Edge>()
    for (const a of net.nodes) for (const e of a.to) {
      if (!e.road) continue
      const b = net.nodes[e.n], dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz || 1
      if (this.stations.some(s => { const t = Math.max(0, Math.min(1, ((s.x - a.x) * dx + (s.z - a.z) * dz) / l)); return Math.hypot(a.x + dx * t - s.x, a.z + dz * t - s.z) < 2.6 })) shut.add(e)
    }
    return shut
  }

  private unseen(head: number, me: Vec, hidden: (x: number, z: number) => boolean) {
    for (let b = -4; b <= LONG; b += 6) { const p = this.at(head - b), d = Math.hypot(p.x - me.x, p.z - me.z); if (d < 30 || (d < 120 && !hidden(p.x, p.z))) return false }
    return true
  }
  /** night: is it the time for it? may: does the player have time to watch? */
  step(dt: number, me: Vec, night: boolean, may: boolean, hidden: (x: number, z: number) => boolean) {
    if ((this.wait -= dt) < 0) {
      this.wait = 0.5
      if (this.out && !night && this.gone(me, hidden)) this.out = false
      // It comes to where you are: when it starts, and when you have walked to another part of the route.
      if (night && may) {
        let near = 1e9, mine = 0
        this.stations.forEach((s, i) => { const d = Math.hypot(s.x - me.x, s.z - me.z); if (d < near) { near = d; mine = (i / this.stations.length) * this.long } })
        const ahead = ((mine - this.head) % this.long + this.long) % this.long // metres until the first drum is here
        if (!this.out || (near < 160 && ahead > 150 && this.far(me) > 120 && this.gone(me, hidden))) {
          for (let d = near < 60 ? 42 : 20; d < 150; d += 6) if (this.unseen(mine - d, me, hidden)) { this.head = mine - d; this.out = true; this.stage = STAGE; this.rest = 0; break }
        }
      }
      for (const w of this.watchers) {
        const d = Math.hypot(w.x - me.x, w.z - me.z)
        if (d > 110) { w.here = false; continue }
        const back = ((this.head - w.s * (this.long / this.stations.length)) % this.long + this.long) % this.long, want = this.out && (back < LONG + 12 || back > this.long - 75)
        if (want !== w.here && (d > 70 || hidden(w.x, w.z)) && d > 4) w.here = want
      }
    }
    if (!this.out) return
    // Walk a while, put the float down on a stroke of the bell, and lift it again on another.
    let goal = PACE
    if (this.rest > 0) { goal = 0; if ((this.rest -= dt) <= 0) { this.stage = STAGE; this.onBell(this.place(this.people.find(m => m.role === 'bell')!)) } }
    else if (this.stage <= 0) { this.rest = REST; goal = 0; this.onBell(this.place(this.people.find(m => m.role === 'bell')!)) }
    this.speed += (goal - this.speed) * Math.min(1, dt * 2.2)
    this.down += ((this.rest > 0 && this.rest < REST - 1 ? 1 : 0) - this.down) * Math.min(1, dt * 2.5)
    this.head = (this.head + this.speed * dt) % this.long
    this.walked += this.speed * dt; this.stage -= this.speed * dt
    // A slow march on covered drums: one, two, three short ones, and a pause.
    if ((this.beat -= dt) < 0) {
      const PATTERN: [number, boolean][] = [[1.9, true], [1.9, true], [0.48, false], [0.48, false], [2.9, true]], [wait, strong] = PATTERN[this.count++ % PATTERN.length], a = this.at(this.head), b = this.at(this.head - LONG + 1.5)
      this.beat = wait
      this.onDrum(Math.hypot(a.x - me.x, a.z - me.z) < Math.hypot(b.x - me.x, b.z - me.z) ? a : b, strong)
    }
  }
  /** Puts the procession just before this place, at once. Only while the screen is dark. Returns where to look. */
  come(me: Vec) {
    let near = 1e9, mine = 0
    this.stations.forEach((s, i) => { const d = Math.hypot(s.x - me.x, s.z - me.z); if (d < near) { near = d; mine = (i / this.stations.length) * this.long } })
    this.head = (mine - 17 + this.long) % this.long
    this.out = true; this.stage = STAGE; this.rest = this.down = this.speed = this.beat = 0
    for (const w of this.watchers) w.here = Math.hypot(w.x - me.x, w.z - me.z) > 1.2 && Math.hypot(w.x - me.x, w.z - me.z) < 110
    return this.at(mine - 9)
  }
  private gone(me: Vec, hidden: (x: number, z: number) => boolean) { return this.unseen(this.head, me, hidden) }
}
