import type { City, Ring } from './city'
import type { Collision } from './collision'
import type { Navigation } from './navigation'

/** Marked places on car parks, on both sides of their lanes: x, z and direction of each. banned: where nobody may park. */
export function parkingBays(city: City, net: Navigation, world: Collision, banned?: (x: number, z: number) => boolean) {
  const CELL = 40, cells = new Map<string, Ring[][]>(), out: number[] = [], taken = new Map<string, [number, number][]>()
  for (const s of city.surfaces) {
    if (s.k !== 'lot') continue
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
    for (let i = 0; i < s.r[0].length; i += 2) { x0 = Math.min(x0, s.r[0][i]); x1 = Math.max(x1, s.r[0][i]); z0 = Math.min(z0, s.r[0][i + 1]); z1 = Math.max(z1, s.r[0][i + 1]) }
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = `${i},${j}`, l = cells.get(k); if (l) l.push(s.r); else cells.set(k, [s.r]) }
  }
  const onLot = (x: number, z: number) => (cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []).some(rings => {
    let inside = false
    for (const r of rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) inside = !inside
    return inside
  })
  for (const r of city.roads) {
    if (!r.c || r.w > 5.6) continue
    for (let i = 0; i + 3 < r.p.length; i += 2) {
      const [ax, az, bx, bz] = r.p.slice(i, i + 4), len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len
      for (let d = 3; d < len - 2.4; d += 2.6) for (const s of [-1, 1]) {
        const o = (r.w / 2 + 2.6) * s, x = ax + dx * d - dz * o, z = az + dz * d + dx * o, h = Math.atan2(-dz * s, dx * s)
        const corner = (a: number, b: number): [number, number] => [x + Math.sin(h) * a + Math.cos(h) * b, z + Math.cos(h) * a - Math.sin(h) * b]
        if (![[-2.3, -1.1], [-2.3, 1.1], [2.3, -1.1], [2.3, 1.1]].every(([a, b]) => { const p = corner(a, b); return (a < 0 || onLot(...p)) && !net.onRoad(...p, -0.15) }) || !onLot(x, z) || !world.isFree(x, z, 1.1) || banned?.(x, z)) continue
        const cx = Math.floor(x / 6), cz = Math.floor(z / 6)
        let free = true
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [px, pz] of taken.get(`${cx + a},${cz + b}`) ?? []) {
          const ex = x - px, ez = z - pz, along = Math.abs(ex * Math.sin(h) + ez * Math.cos(h)), side = Math.abs(ex * Math.cos(h) - ez * Math.sin(h))
          if (along < 4.8 && side < 2.5) free = false
        }
        if (!free) continue
        const k = `${cx},${cz}`, l = taken.get(k)
        if (l) l.push([x, z])
        else taken.set(k, [[x, z]])
        out.push(x, z, h)
      }
    }
  }
  return out
}
