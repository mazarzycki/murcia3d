import type { City, Ring } from './city'
import { nooked } from './nooks'

export interface Vec { x: number; z: number }
interface Wall { ax: number; az: number; bx: number; bz: number; h: number; level: number }
const CELL = 10
export const WATER_Y = -3.2
/** Walls count for people and cars on the street, down in the river, or both. */
export const STREET = 1, RIVER = 2
/** Added for traffic that may leave the map. */
export const OUTSIDE = 4
/** The border of the map, for everyone else. */
const EDGE = 8
/** Slopes that you can walk up, but not drive. */
export const SLOPE = 16

/** Things in the street: benches, shelters, columns. They stop you and what you drive, but not the walkers, who keep to their own lines. */
export const THINGS = 32
/** Edges for those who stand on the landing stage, below the street. */
export const QUAY = 64

/** Rooms you can enter lie beyond this line, far outside the map. */
export const INDOORS = 3000
/** The city is flat, so walls are lines on the ground looked up through a grid. */
export class Collision {
  private grid = new Map<number, Wall[]>()
  private treads = new Map<number, { rings: Ring[]; top: number }[]>()
  private area: Ring
  private river: Ring[]
  private deck: Ring[]
  private ponds: { ring: Ring; dry: Ring[]; x0: number; x1: number; z0: number; z1: number }[] = []

  constructor(city: City) {
    this.area = city.area
    this.addLine(city.area, 0, EDGE, true)
    this.river = city.river
    this.deck = city.deck
    for (const b of city.buildings) for (const r of b.foot ?? b.r) this.addLine(nooked(r), b.h, STREET | RIVER, true)
    for (const r of city.river) this.addLine(r, 0, RIVER, true) // banks: you can fall in, not walk out
    for (const r of city.rails) this.addLine(r, 1, STREET, false)
    const trunks = [...city.trees, ...city.groves, ...(city.palms ?? [])]
    for (let i = 0; i < trunks.length; i += 2) { // as small squares
      const x = trunks[i], z = trunks[i + 1], s = 0.22
      this.addLine([x - s, z - s, x + s, z - s, x + s, z + s, x - s, z + s], 1, STREET, true)
    }
  }

  /** Walls and furniture of a room. */
  addRoom(r: number[], h: number) { this.addLine(r, h, STREET, true) }
  /** One stone step, or a raised floor with holes in it. The boxes overlap, so the uppermost tread supports the feet. */
  addTread(r: Ring, top: number, holes: Ring[] = []) {
    const xs = r.filter((_, i) => !(i % 2)), zs = r.filter((_, i) => i % 2)
    const tread = { rings: [r, ...holes], top }
    for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.floor(Math.max(...xs) / CELL); i++)
      for (let j = Math.floor(Math.min(...zs) / CELL); j <= Math.floor(Math.max(...zs) / CELL); j++) {
        const key = this.key(i, j), list = this.treads.get(key)
        if (list) list.push(tread)
        else this.treads.set(key, [tread])
      }
  }
  stepHeight({ x, z }: Vec) {
    const list = this.treads.get(this.key(Math.floor(x / CELL), Math.floor(z / CELL)))
    let height = 0
    if (list) for (const t of list) if (t.top > height && within(t.rings, x, z)) height = t.top
    return height
  }
  /** A solid post, such as a bollard. */
  addPost(x: number, z: number, s = 0.12) { this.addLine([x - s, z - s, x + s, z - s, x + s, z + s, x - s, z + s], 1, STREET, true) }
  /** A handrail or a net: a line you cannot step through. */
  addRail(line: number[], h = 1) { this.addLine(line, h, STREET, false) }
  /** Something in the street that you have to walk around, as a line or a closed shape. */
  addThing(line: number[], closed = false) { this.addLine(line, 0.9, THINGS, closed) }
  /** Something that lies in the river: swimmers go around it, and nobody climbs out there. */
  addIsland(line: number[], h = 0) { this.addLine(line, h, RIVER, true) }
  /** A line for some levels only. */
  addEdge(line: number[], level: number, h = 1) { this.addLine(line, h, level, false) }
  /** Still water a little below the ground, with floors and bridges over it. Its banks need rails; this keeps things from being put into it. */
  addPond(ring: Ring, dry: Ring[]) { this.ponds.push({ ring, dry, x0: Math.min(...ring.filter((_, i) => !(i % 2))), x1: Math.max(...ring.filter((_, i) => !(i % 2))), z0: Math.min(...ring.filter((_, i) => i % 2)), z1: Math.max(...ring.filter((_, i) => i % 2)) }) }
  private inPond(x: number, z: number) { return this.ponds.some(p => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1 && within([p.ring], x, z) && !p.dry.some(d => within([d], x, z))) }
  /** The foot of a hill: stops wheels, not feet. */
  addSlope(line: number[]) { this.addLine(line, 0, SLOPE, false) }
  /** At the border of the map? */
  atEdge(p: Vec, reach = 1.3) {
    for (const walls of this.nearCells(p.x, p.z, reach + 1)) for (const w of walls) {
      if (w.level !== EDGE) continue
      const dx = w.bx - w.ax, dz = w.bz - w.az, t = Math.max(0, Math.min(1, ((p.x - w.ax) * dx + (p.z - w.az) * dz) / (dx * dx + dz * dz || 1)))
      if (Math.hypot(p.x - w.ax - dx * t, p.z - w.az - dz * t) < reach) return true
    }
    return !within([this.area], p.x, p.z)
  }

  private key(cx: number, cz: number) { return (cx + 5000) * 10000 + cz + 5000 }

  private addLine(r: number[], h: number, level: number, closed: boolean) {
    for (let i = 0; i < r.length - (closed ? 0 : 2); i += 2) {
      const j = (i + 2) % r.length
      const w = { ax: r[i], az: r[i + 1], bx: r[j], bz: r[j + 1], h, level }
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

  /** Yield a whole cell at a time: routing checks the walls of thousands of cells at startup. */
  private *nearCells(x: number, z: number, reach: number) {
    const x1 = Math.floor((x + reach) / CELL), z1 = Math.floor((z + reach) / CELL)
    for (let cx = Math.floor((x - reach) / CELL); cx <= x1; cx++)
      for (let cz = Math.floor((z - reach) / CELL); cz <= z1; cz++) {
        const list = this.grid.get(this.key(cx, cz))
        if (list) yield list
      }
  }

  /** Moves a circle out of walls and returns how far it was pushed. */
  push(p: Vec, radius: number, level = STREET): Vec {
    const sx = p.x, sz = p.z
    for (let pass = 0; pass < 3; pass++) {
      let hit = false
      for (const walls of this.nearCells(p.x, p.z, radius + 1)) for (const w of walls) {
        if (!(w.level & level) && (w.level !== EDGE || level & OUTSIDE)) continue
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
    return { x: p.x - sx, z: p.z - sz }
  }

  isFree(x: number, z: number, radius: number) {
    const moved = this.push({ x, z }, radius)
    return moved.x === 0 && moved.z === 0 && !this.overWater(x, z) && !this.inPond(x, z)
  }

  onBridge(x: number, z: number) { return within(this.deck, x, z) }
  overWater(x: number, z: number) { return within(this.river, x, z) && !within(this.deck, x, z) }

  /** Where someone in the river can climb out, or null if no bank is close. */
  climbSpot(p: Vec): Vec | null {
    let reach = 1.6, spot: Vec | null = null
    for (const walls of this.nearCells(p.x, p.z, reach)) for (const w of walls) {
      if (w.level !== RIVER) continue
      const dx = w.bx - w.ax, dz = w.bz - w.az
      const t = Math.max(0, Math.min(1, ((p.x - w.ax) * dx + (p.z - w.az) * dz) / (dx * dx + dz * dz || 1)))
      const x = w.ax + dx * t, z = w.az + dz * t, d = Math.hypot(x - p.x, z - p.z)
      if (d >= reach || d < 1e-6) continue
      const s = { x: x + ((x - p.x) / d) * 0.8, z: z + ((z - p.z) / d) * 0.8 }
      if (this.isFree(s.x, s.z, 0.35)) { reach = d; spot = s }
    }
    return spot
  }

  /** Share of the line from a to b (0 to 1) that is clear of walls taller than `height`. */
  clear(a: Vec, b: Vec, height: number, level = STREET): number {
    const rx = b.x - a.x, rz = b.z - a.z
    let best = 1
    for (const walls of this.nearCells((a.x + b.x) / 2, (a.z + b.z) / 2, Math.hypot(rx, rz) / 2 + 1)) for (const w of walls) {
      if (w.h < height || !(w.level & level)) continue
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

function within(rings: Ring[], x: number, z: number) {
  let inside = false
  for (const r of rings)
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
      if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) inside = !inside
  return inside
}
