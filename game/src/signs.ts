import type { City } from './city'
import type { Collision } from './collision'
import type { Door } from './recess'
import { doorOf, frontOf, unitsOf } from './shopList'

/** The name above a shop: its middle on the wall, the direction to the street and the width of the shop. door: metres from the middle to the door, to the right. */
export interface Sign { x: number; z: number; nx: number; nz: number; wide: number; door: number }
/** Height of the middle of a sign, and of your eyes. */
const HIGH = 3.45, EYE = 1.65

/** All shop names in the streets. houses: the shops of the houses that are drawn by hand. */
export function shopSigns(city: City, houses: readonly (readonly [x: number, z: number, id: number, nx: number, nz: number])[]): Sign[] {
  const list: Sign[] = houses.map(([x, z, , nx, nz]) => ({ x, z, nx, nz, wide: 4.4, door: 0 }))
  for (const b of city.buildings) {
    if (!b.shops) continue
    let edge = 0
    for (const r of b.r) for (let i = 0; i < r.length; i += 2, edge++) {
      const n = b.shops[edge]?.length, j = (i + 2) % r.length, dx = r[j] - r[i], dz = r[j + 1] - r[i + 1], l = Math.hypot(dx, dz), door = (doorOf(b.s === -3 ? 9 : frontOf(b, i)) - 0.5) * (l / (n || 1))
      if (!n || !l || !unitsOf(b, i, b.e[edge], l)) continue
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; list.push({ x: r[i] + dx * t, z: r[i + 1] + dz * t, nx: -dz / l, nz: dx / l, wide: l / n, door }) }
    }
  }
  return list
}

/** Finds signs quickly by their place. */
export class Signs {
  private cells = new Map<string, Sign[]>()
  constructor(readonly all: Sign[], readonly doors: Door[] = []) { for (const s of all) { const k = `${Math.floor(s.x / 8)},${Math.floor(s.z / 8)}`, l = this.cells.get(k); if (l) l.push(s); else this.cells.set(k, [s]) } }
  private *around(x: number, z: number) { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) yield* this.cells.get(`${Math.floor(x / 8) + a},${Math.floor(z / 8) + b}`) ?? [] }
  /** Would something of this size stand in the way of somebody who walks into a shop? */
  atDoor(x: number, z: number, size: number) {
    for (const s of this.around(x, z)) {
      const out = (x - s.x) * s.nx + (z - s.z) * s.nz, right = (x - s.x) * s.nz - (z - s.z) * s.nx - s.door
      if (Math.hypot(right, out - Math.max(0.3, Math.min(1.5, out))) < size + 0.37) return true
    }
    return false
  }
  /** Would something of this size stand before a church, a palace or another door drawn by hand, up to `reach` metres in front of it? */
  inEntrance(x: number, z: number, size: number, reach: number) {
    return this.doors.some(d => { const out = (x - d.x) * d.nx + (z - d.z) * d.nz; return out > -0.3 && out < reach && Math.abs((x - d.x) * d.nz - (z - d.z) * d.nx) < d.half + size })
  }
  /** Does a tree here stand between a shop name and the people who look at it? */
  before(x: number, z: number, reach = 4.3) {
    for (const s of this.around(x, z)) {
      const out = (x - s.x) * s.nx + (z - s.z) * s.nz, along = Math.abs((x - s.x) * s.nz - (z - s.z) * s.nx)
      if (out > 0.3 && out < reach && along < s.wide / 2 + 1.2) return true
    }
    return false
  }
}

/** The cloth of a parasol: half its width, the lower end of its edge, the upper end, and the tip. As drawn in clutter.ts. */
const CLOTH = 1.32, LOW = 1.84, EDGE = 2, TOP = 2.42
/**
 * The parasols that have to go so that you can read every shop name from the pavement. You look from a few metres in front of the shop and
 * from a step to each side; the name is hidden when three of five lines to it end in cloth. One parasol after the other goes, the worst first.
 */
export function inTheWay<T extends { x: number; z: number }>(signs: Sign[], parasols: (x: number, z: number) => Iterable<T>, world: Pick<Collision, 'clear' | 'isFree'>): Set<T> {
  const gone = new Set<T>()
  for (const s of signs) {
    const near = [...parasols(s.x + s.nx * 2.5, s.z + s.nz * 2.5)]
    if (!near.length) continue
    const at = (d: number, side = 0) => ({ x: s.x + s.nx * d + s.nz * side, z: s.z + s.nz * d - s.nx * side }), free = (p: { x: number; z: number }) => world.isFree(p.x, p.z, 0.35) && world.clear(at(0.25), p, 1.6) === 1
    const d = [4.5, 3.5, 2.5].find(d => free(at(d)))
    if (!d) continue
    const eyes = [0, -1.25, 1.25].map(side => at(d, side)).filter(free)
    while (true) {
      const blame = new Map<T, number>()
      const hidden = eyes.every(eye => {
        const left = near.filter(p => !gone.has(p) && Math.hypot(p.x - eye.x, p.z - eye.z) > 1.35) // closer ones fold away
        return [-0.32, -0.16, 0, 0.16, 0.32].filter(u => {
          const to = at(0, u * s.wide), dx = to.x - eye.x, dz = to.z - eye.z, l = Math.hypot(dx, dz)
          const hit = left.filter(p => {
            const t = ((p.x - eye.x) * dx + (p.z - eye.z) * dz) / l, off = Math.abs((p.x - eye.x) * dz - (p.z - eye.z) * dx) / l
            if (off > CLOTH) return false
            const half = Math.sqrt(CLOTH * CLOTH - off * off), y = (m: number) => EYE + ((HIGH - EYE) * Math.max(0, Math.min(l, m))) / l
            if (t + half < 0 || t - half > l) return false
            // Through the edge, from below up through the cloth, or over the edge and into the top
            const a = y(t - half), b = y(t + half), edge = (h: number) => h > LOW && h < EDGE
            return edge(a) || edge(b) || (a < LOW && b > EDGE) || (a > EDGE && y(t) < TOP - ((TOP - EDGE) * off) / CLOTH)
          })
          for (const p of hit) blame.set(p, (blame.get(p) ?? 0) + 1)
          return hit.length
        }).length >= 3
      })
      if (!hidden) break
      gone.add([...blame].sort((a, b) => b[1] - a[1])[0][0])
    }
  }
  return gone
}
