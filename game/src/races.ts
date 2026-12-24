import type { Vec } from './collision'
import type { Navigation } from './navigation'
import type { Vehicle } from './vehicle'

export type Medal = 0 | 1 | 2 | 3 // none, bronze, silver, gold
export interface Track { id: string; about: string; start: Vec & { heading: number }; path: Vec[]; gates: { p: Vec; w: number; at: number }[]; metres: number; times: [gold: number, silver: number, bronze: number] }
export const PRIZES = [0, 40, 80, 150]

const ROUTES: [id: string, about: string, via: [number, number][]][] = [
  ['Riverside', 'Along the Segura, wide and fast', [[-262, 62], [120, 150], [505, 222]]],
  ['Gran Vía', 'Down the main street to the river, with traffic all the way', [[-326, -492], [-300, -250], [-286, 20]]],
  ['Old town', 'Narrow streets, tight corners', [[92, 118], [-161, -389]]],
]

/** Seconds a good driver needs: full speed on straights, slower into every bend. */
export function estimate(path: Vec[], top = 25, accel = 9, brake = 14) {
  const seg = path.slice(1).map((p, i) => Math.hypot(p.x - path[i].x, p.z - path[i].z)), limit = path.map((_, i) => {
    if (i === 0) return 0
    if (i === path.length - 1) return top
    const a = Math.atan2(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z), b = Math.atan2(path[i + 1].x - path[i].x, path[i + 1].z - path[i].z)
    const turn = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))), room = Math.min(12, seg[i - 1], seg[i]) // short pieces are part of one curve
    return Math.min(top, Math.max(5, Math.sqrt((11 * Math.max(6, room)) / Math.max(0.02, turn))))
  })
  for (let i = path.length - 2; i > 0; i--) limit[i] = Math.min(limit[i], Math.sqrt(limit[i + 1] ** 2 + 2 * brake * seg[i]))
  let v = 0, t = 0
  for (let i = 0; i < seg.length; i++) {
    const n = Math.max(1, Math.ceil(seg[i])), d = seg[i] / n
    for (let k = 0; k < n; k++) {
      const left = seg[i] - k * d, next = Math.min(top, Math.sqrt(v * v + 2 * accel * d), Math.sqrt(limit[i + 1] ** 2 + 2 * brake * left))
      t += d / Math.max(1.5, (v + next) / 2)
      v = next
    }
  }
  return t
}

export function tracks(net: Navigation): Track[] {
  const list: Track[] = []
  for (const [id, about, via] of ROUTES) {
    const spots = via.map(([x, z]) => net.spot({ x, z }, true)), path: Vec[] = []
    let ok = true
    for (let i = 1; i < spots.length; i++) {
      const r = net.route(spots[i - 1], spots[i], true)
      if (!r) { ok = false; break }
      path.push(...(i > 1 ? r.points.slice(1) : r.points))
    }
    const tidy = path.filter((p, i) => i === 0 || Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z) > 0.3)
    if (!ok || tidy.length < 2) continue
    const gates: Track['gates'] = []
    let metres = 0, since = 0
    for (let i = 1; i < tidy.length; i++) {
      const a = tidy[i - 1], b = tidy[i], len = Math.hypot(b.x - a.x, b.z - a.z)
      for (let d = 90 - since; d < len; d += 90) { const p = { x: a.x + ((b.x - a.x) * d) / len, z: a.z + ((b.z - a.z) * d) / len }; gates.push({ p, w: net.spot(p, true).w, at: metres + d }) }
      since = (since + len) % 90
      metres += len
    }
    const end = tidy[tidy.length - 1]
    if (gates.length && metres - gates[gates.length - 1].at < 40) gates.pop()
    gates.push({ p: end, w: net.spot(end, true).w, at: metres })
    const best = estimate(tidy) * 1.12
    list.push({ id, about, path: tidy, gates, metres, start: { ...tidy[0], heading: Math.atan2(tidy[1].x - tidy[0].x, tidy[1].z - tidy[0].z) }, times: [best, best * 1.25, best * 1.6].map(t => Math.round(t)) as [number, number, number] })
  }
  return list
}
export const medal = (t: Track, time: number): Medal => (time <= t.times[0] ? 3 : time <= t.times[1] ? 2 : time <= t.times[2] ? 1 : 0)

/** One race against the clock. */
export class Race {
  track: Track | null = null
  time = 0
  gate = 0
  /** Seconds until the start, below 0 while racing. */
  wait = 0
  onTick = (_: number) => {}
  onGate = (_: number) => {}
  onFinish = (_: Track, __: number) => {}

  begin(t: Track, car: Vehicle) {
    this.track = t
    this.time = this.gate = 0
    this.wait = 3
    Object.assign(car, { x: t.start.x, z: t.start.z, heading: t.start.heading, vx: 0, vz: 0, steer: 0, spin: 0 })
    this.onTick(3)
  }
  stop() { this.track = null }
  get running() { return !!this.track }
  /** The car stands still until the countdown is over. */
  get held() { return !!this.track && this.wait > 0 }
  get next() { return this.track ? this.track.gates[this.gate] : null }

  step(dt: number, car: Vehicle | null) {
    const t = this.track
    if (!t || !car) return
    if (this.wait > 0) {
      const before = Math.ceil(this.wait)
      this.wait -= dt
      car.vx = car.vz = 0
      if (Math.ceil(this.wait) !== before) this.onTick(Math.max(0, Math.ceil(this.wait)))
      return
    }
    this.time += dt
    const g = t.gates[this.gate]
    if (Math.hypot(g.p.x - car.x, g.p.z - car.z) > g.w / 2 + 5) return
    this.gate++
    if (this.gate < t.gates.length) return this.onGate(this.gate)
    this.track = null
    this.onFinish(t, this.time)
  }
  /** What is left of the route, from the car on. */
  ahead(car: Vec): Vec[] {
    const t = this.track
    if (!t) return []
    let best = Infinity, from = 1
    for (let i = 1; i < t.path.length; i++) {
      const a = t.path[i - 1], b = t.path[i], dx = b.x - a.x, dz = b.z - a.z, k = Math.max(0, Math.min(1, ((car.x - a.x) * dx + (car.z - a.z) * dz) / (dx * dx + dz * dz || 1)))
      const d = Math.hypot(car.x - a.x - dx * k, car.z - a.z - dz * k)
      if (d < best) { best = d; from = i }
    }
    return [{ x: car.x, z: car.z }, ...t.path.slice(from)]
  }
}
