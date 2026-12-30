import type { City, Ring } from './city'
import { nooked } from './nooks'

const CELL = 20

/**
 * Tells whether a point is inside a building, with the same outlines as the collisions: covered walks, passages and deep entrances are outside.
 * Collision.isFree only knows the distance to the nearest wall, so the middle of a house looks free to it. The index is big: use it while the city is built and let it go.
 */
export function indoors(city: Pick<City, 'buildings'>) {
  const cells = new Map<string, Ring[][]>()
  for (const b of city.buildings) {
    const rings = (b.foot ?? b.r).map(r => nooked(r))
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
    for (let i = 0; i < rings[0].length; i += 2) {
      x0 = Math.min(x0, rings[0][i]); x1 = Math.max(x1, rings[0][i])
      z0 = Math.min(z0, rings[0][i + 1]); z1 = Math.max(z1, rings[0][i + 1])
    }
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
      const key = `${i},${j}`, list = cells.get(key)
      if (list) list.push(rings)
      else cells.set(key, [rings])
    }
  }
  return (x: number, z: number) => (cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []).some(rings => {
    let inside = false
    for (const q of rings) for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2)
      if (q[i + 1] > z !== q[j + 1] > z && x < ((q[j] - q[i]) * (z - q[i + 1])) / (q[j + 1] - q[i + 1]) + q[i]) inside = !inside
    return inside
  })
}
