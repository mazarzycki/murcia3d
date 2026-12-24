import type { City } from './city'

export interface Vec { x: number; z: number }
interface Wall { ax: number; az: number; bx: number; bz: number; h: number }
const CELL = 10

/** The city is flat, so walls are lines on the ground looked up through a grid. */
export class Collision {
  private grid = new Map<number, Wall[]>()
  private bounds: City['bounds']

  constructor(city: City) {
    this.bounds = city.bounds
    for (const b of city.buildings) for (const r of b.r) this.addRing(r, b.h)
    for (const r of city.river) this.addRing(r, 1) // river edge: blocks movement, not the camera
  }

  private key(cx: number, cz: number) { return (cx + 5000) * 10000 + cz + 5000 }

  private addRing(r: number[], h: number) {
    for (let i = 0; i < r.length; i += 2) {
      const j = (i + 2) % r.length
      const w = { ax: r[i], az: r[i + 1], bx: r[j], bz: r[j + 1], h }
      const n = Math.max(1, Math.ceil(Math.hypot(w.bx - w.ax, w.bz - w.az) / (CELL / 4)))
      let last = NaN
      for (let k = 0; k <= n; k++) {
        const key = this.key(
          Math.floor((w.ax + ((w.bx - w.ax) * k) / n) / CELL),
          Math.floor((w.az + ((w.bz - w.az) * k) / n) / CELL))
        if (key === last) continue
        last = key
        const list = this.grid.get(key)
        if (list) list.push(w)
        else this.grid.set(key, [w])
      }
    }
  }

  private *near(x: number, z: number, reach: number) {
    const x1 = Math.floor((x + reach) / CELL), z1 = Math.floor((z + reach) / CELL)
    for (let cx = Math.floor((x - reach) / CELL); cx <= x1; cx++)
      for (let cz = Math.floor((z - reach) / CELL); cz <= z1; cz++) {
        const list = this.grid.get(this.key(cx, cz))
        if (list) yield* list
      }
  }

  /** Moves a circle out of walls and returns how far it was pushed. */
  push(p: Vec, radius: number): Vec {
    const sx = p.x, sz = p.z
    for (let pass = 0; pass < 3; pass++) {
      let hit = false
      for (const w of this.near(p.x, p.z, radius + 1)) {
        const dx = w.bx - w.ax, dz = w.bz - w.az
        const t = Math.max(0, Math.min(1, ((p.x - w.ax) * dx + (p.z - w.az) * dz) / (dx * dx + dz * dz || 1)))
        const nx = p.x - w.ax - dx * t, nz = p.z - w.az - dz * t
        const d = Math.hypot(nx, nz)
        if (d < radius && d > 1e-6) {
          p.x += (nx / d) * (radius - d + 0.001)
          p.z += (nz / d) * (radius - d + 0.001)
          hit = true
        }
      }
      if (!hit) break
    }
    const [x0, z0, x1, z1] = this.bounds
    p.x = Math.max(x0 + radius, Math.min(x1 - radius, p.x))
    p.z = Math.max(z0 + radius, Math.min(z1 - radius, p.z))
    return { x: p.x - sx, z: p.z - sz }
  }

  isFree(x: number, z: number, radius: number) {
    const moved = this.push({ x, z }, radius)
    return moved.x === 0 && moved.z === 0
  }

  /** Share of the line from a to b (0 to 1) that is clear of walls taller than `height`. */
  clear(a: Vec, b: Vec, height: number): number {
    const rx = b.x - a.x, rz = b.z - a.z
    let best = 1
    for (const w of this.near((a.x + b.x) / 2, (a.z + b.z) / 2, Math.hypot(rx, rz) / 2 + 1)) {
      if (w.h < height) continue
      const sx = w.bx - w.ax, sz = w.bz - w.az
      const den = rx * sz - rz * sx
      if (Math.abs(den) < 1e-9) continue
      const t = ((w.ax - a.x) * sz - (w.az - a.z) * sx) / den
      const u = ((w.ax - a.x) * rz - (w.az - a.z) * rx) / den
      if (t >= 0 && t < best && u >= 0 && u <= 1) best = t
    }
    return best
  }
}
