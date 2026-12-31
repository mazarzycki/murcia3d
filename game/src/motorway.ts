import * as THREE from 'three'
import { Batch } from './chunk'
import type { City } from './city'
import { mesh } from './cityMesh'
import { L } from './textures'
import { Vehicle } from './vehicle'

/** How deep the A-7 runs below the streets. */
export const CUT_Y = -5.6
const GAP = 46, COLOURS = [0xf4f3ef, 0x2f5d8a, 0x3b3f45, 0xa7adb2, 0xc8372d, 0x1f2124, 0xd8d2c2]

interface Lane { p: { x: number; z: number; d: number }[]; long: number; y: number }
/** The A-7 in its cutting, which you see from the bridges, and the MU-33 along the western edge, as high as the streets. Nobody can walk there. */
export class Motorway {
  readonly group = new THREE.Group()
  cars: Vehicle[] = []
  private lanes: Lane[] = []
  private run: { lane: Lane; d: number; v: number; o: number }[] = []
  constructor(city: Pick<City, 'cut' | 'motorway' | 'highway'>, rnd: () => number, material: THREE.Material) {
    if (!city.cut.length && !city.highway?.length) return
    const b = new Batch(), c = new THREE.Color('#7f7c78'), white = new THREE.Color('#f4eddc')
    for (const r of city.cut) b.flat([r], CUT_Y, c, L.asphalt)
    const points = (l: number[]) => { const p = []; for (let i = 0; i < l.length; i += 2) p.push({ x: l[i], z: l[i + 1], d: 0 }); return p }
    for (const [lines, y] of [[city.motorway.map(points), CUT_Y], [(city.highway ?? []).map(points), 0]] as const) for (const p of lines) {
      if (p.length < 2) continue
      // Spain drives on the right: the other carriageway has to be on the left.
      const m = p[p.length >> 1], n = p[(p.length >> 1) - 1], dx = m.x - n.x, dz = m.z - n.z
      let near = Infinity, side = 0
      for (const q of lines) if (q !== p) for (let i = 1; i < q.length; i++) for (let k = 0; k <= 8; k++) { const x = q[i - 1].x + ((q[i].x - q[i - 1].x) * k) / 8 - m.x, z = q[i - 1].z + ((q[i].z - q[i - 1].z) * k) / 8 - m.z, d = Math.hypot(x, z); if (d < near && d > 4 && d < 60) { near = d; side = x * dz - z * dx } } // positive: to the left
      if (side < 0) p.reverse()
      for (let i = 1; i < p.length; i++) p[i].d = p[i - 1].d + Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z)
      const lane = { p, long: p[p.length - 1].d, y }
      this.lanes.push(lane)
      for (let d = 0; d < lane.long - 6; d += 12) for (const [o, w] of [[0, 0.09], [-3.6, 0.1], [3.6, 0.1]]) {
        const s = this.at(lane, d, o), e = this.at(lane, d + (o ? 12 : 4.5), o), ex = e.x - s.x, ez = e.z - s.z, len = Math.hypot(ex, ez) || 1, nx = (-ez / len) * w, nz = (ex / len) * w
        b.flat([[s.x + nx, s.z + nz, e.x + nx, e.z + nz, e.x - nx, e.z - nz, s.x - nx, s.z - nz]], y + 0.03, white, L.plain)
      }
      for (let d = rnd() * GAP; d < lane.long; d += GAP * (0.6 + rnd() * 0.9)) {
        const o = rnd() < 0.7 ? 1.8 : -1.8, v = new Vehicle(0, 0, 0, COLOURS[Math.floor(rnd() * COLOURS.length)], rnd() < 0.25 ? 3 : Math.floor(rnd() * 3))
        v.y = y
        v.lit = true
        v.lean.pitch = Math.min(0.5, -y * 0.12) // the drawing code tilts cars that fall into the river
        this.cars.push(v)
        this.run.push({ lane, d, v: (o > 0 ? 25 : 31) + rnd() * 3, o })
      }
    }
    const o = b.arrays
    if (o) this.group.add(mesh(o, material, false))
  }
  private at(l: Lane, d: number, o: number) {
    let i = 1
    while (i < l.p.length - 1 && l.p[i].d < d) i++
    const a = l.p[i - 1], b = l.p[i], len = b.d - a.d || 1, k = (d - a.d) / len, dx = (b.x - a.x) / len, dz = (b.z - a.z) / len
    return { x: a.x + (b.x - a.x) * k - dz * o, z: a.z + (b.z - a.z) * k + dx * o, h: Math.atan2(dx, dz) }
  }
  /** Moves the cars while someone is close enough to see them. */
  step(dt: number, me: { x: number; z: number }) {
    if (!this.lanes.some(l => l.p.some(p => Math.hypot(p.x - me.x, p.z - me.z) < 420))) return
    this.run.forEach((r, i) => {
      r.d = (r.d + r.v * dt) % r.lane.long
      const p = this.at(r.lane, r.d, r.o), c = this.cars[i]
      c.x = p.x; c.z = p.z; c.heading = p.h
      c.vx = Math.sin(p.h) * r.v; c.vz = Math.cos(p.h) * r.v
    })
  }
}
