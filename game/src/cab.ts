import type { City } from './city'
import { STREET, THINGS, type Collision, type Vec } from './collision'
import { offPath, type HillPath } from './hillPaths'
import type { Navigation } from './navigation'

export type Arrival = Vec & { heading: number }

/** A taxi takes you to any place on the map. */
export class Cab {
  constructor(private city: City, private net: Navigation, private world: Collision, private paths: HillPath[] = [], private hill: (x: number, z: number) => boolean = () => false) {}

  /** About how long the way is. Streets are never straight. */
  way(from: Vec, to: Vec) { return Math.hypot(to.x - from.x, to.z - from.z) * 1.3 }
  minutes(metres: number) { return Math.max(2, Math.round(metres / 400)) }
  /** Cheap for each kilometre, so a new player can also see the far ends of the map. A third more at night. */
  fare(metres: number, night: boolean) { return Math.round((3 + metres * 0.0012) * (night ? 1.3 : 1) * 2) / 2 }

  private free(p: Vec, r = 0.4) { const o = this.world.push({ ...p }, r, STREET | THINGS); return !o.x && !o.z && !this.world.overWater(p.x, p.z) }
  /** Turned to the place, or along the street if a wall is right in front of you or behind you. */
  private look(p: Vec, to: Vec, street?: number): Arrival {
    const want = Math.atan2(to.x - p.x, to.z - p.z), ways = street === undefined ? [want] : [want, ...(Math.cos(street - want) > 0 ? [street, street + Math.PI] : [street + Math.PI, street])]
    const open = (h: number, far: number) => this.world.clear(p, { x: p.x + Math.sin(h) * far, z: p.z + Math.cos(h) * far }, 1.5) === 1
    return { x: p.x, z: p.z, heading: ways.find(h => open(h, 9) && open(h + Math.PI, 4.6)) ?? ways.find(h => open(h + Math.PI, 4.6)) ?? want }
  }

  /** Where you get out: on the pavement of the nearest street for cars, or, if that is far away, on a footpath a few steps from the place. */
  stop(to: Vec): Arrival {
    const s = this.net.spot(to, true), sin = Math.sin(s.heading), cos = Math.cos(s.heading)
    if (Math.hypot(s.x - to.x, s.z - to.z) - s.w / 2 < 60) {
      const near = (to.x - s.x) * -cos + (to.z - s.z) * sin >= 0 ? 1 : -1
      for (const along of [0, 2, -2, 4, -4, 7, -7, 11, -11, 16, -16]) for (const side of [near, -near]) for (const gap of [0.9, 1.6]) {
        const m = { x: s.x + sin * along, z: s.z + cos * along }, o = (s.w / 2 + gap) * side, p = { x: m.x - cos * o, z: m.z + sin * o }
        if (this.free(p, 0.5) && !this.net.onStreet(p.x, p.z, 0.1) && this.world.clear(m, p, 0.5) === 1) return this.look(p, to, s.heading)
      }
    }
    return this.steps(to)
  }
  private steps(to: Vec): Arrival {
    let best: Vec | null = null, least = 1e9
    for (const r of [12, 8, 17, 5]) for (let a = 0; a < 16; a++) {
      const p = this.net.spot({ x: to.x + Math.cos(a * 0.3927) * r, z: to.z + Math.sin(a * 0.3927) * r }, false), d = Math.hypot(p.x - to.x, p.z - to.z)
      if (d < 4 || d > 22 || Math.abs(d - 12) >= least || !this.free(p) || this.world.clear(p, to, 0.5) < 0.8) continue
      best = p; least = Math.abs(d - 12)
    }
    const p = best ?? this.net.spot(to, false)
    return this.look(p, to, this.net.spot(p, false).heading)
  }
  /** Exactly here, for the test version. On the rock of Monteagudo it is the nearest point of a path. */
  exact(to: Vec): Arrival {
    if (this.hill(to.x, to.z)) {
      const q = this.paths.reduce((a, b) => (offPath(a, to.x, to.z) < offPath(b, to.x, to.z) ? a : b)), far = (i: number) => Math.hypot(q.p[i * 2] - to.x, q.p[i * 2 + 1] - to.z)
      const i = q.h.reduce((best, _, k) => (far(k) < far(best) ? k : best), 0)
      return this.look({ x: q.p[i * 2], z: q.p[i * 2 + 1] }, to)
    }
    const indoors = this.city.buildings.some(b => within(b.r, to.x, to.z))
    if (!indoors) for (let r = 0; r < 5; r += 0.5) for (let a = 0; a < 6.2; a += 0.7) {
      const p = { x: to.x + Math.cos(a) * r, z: to.z + Math.sin(a) * r }
      if (this.free(p)) return this.look(p, r ? to : { x: to.x, z: to.z - 1 })
    }
    return this.steps(to)
  }
}
function within(rings: number[][], x: number, z: number) {
  let inside = false
  for (const r of rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) inside = !inside
  return inside
}
