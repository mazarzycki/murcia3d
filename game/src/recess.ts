import type { City } from './city'
import { Row, type P2 } from './granvia'

/** A door drawn by hand: its middle on the wall, the way out, and half its width. */
export interface Door { x: number; z: number; nx: number; nz: number; half: number }
/** The door between a and b, in metres along the front. */
export const doorAt = (row: Row, a: number, b: number): Door => {
  const m = (a + b) / 2, i = row.wall(m), [x, z] = row.point(m, 0, i), [nx, nz] = row.normal(m, i)
  return { x, z, nx, nz, half: (b - a) / 2 }
}

/** Part of a front that lies further back at street level: the line of the front, from and to in metres along it, and how deep. */
export interface Recess { path: P2[]; from: number; to: number; deep: number }

/**
 * Moves the outline of a building back where its front does. It follows corners, and where two parts of a building meet in the middle of
 * the opening each part keeps its share, without a wall between them. slack: how far the outline on the map may lie beside the drawn front.
 */
export function carve(ring: number[], { path, from, to, deep }: Recess, slack = 0.5): number[] {
  const row = new Row(path, path.map(() => false)), n = ring.length / 2, EPS = 0.02
  const corner = (i: number): P2 => [ring[(i % n) * 2], ring[(i % n) * 2 + 1]]
  /** Metres along the front, or null for a point that is not on it. */
  const along = ([x, z]: P2, near: number) => {
    let best: number | null = null, d = near
    for (let i = 0; i + 1 < path.length; i++) {
      const [ax, az] = path[i], dx = path[i + 1][0] - ax, dz = path[i + 1][1] - az, l = Math.hypot(dx, dz) || 1
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), e = Math.hypot(x - ax - dx * t, z - az - dz * t)
      if (e < d) { d = e; best = row.at[i] + l * t }
    }
    return best
  }
  /** The share of each side of the outline in the opening. */
  const share = Array.from({ length: n }, (_, i): P2 | null => {
    const a = corner(i), b = corner(i + 1), s = along(a, slack), e = along(b, slack)
    if (s === null || e === null || e - s < EPS || along([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], slack) === null) return null
    const u = Math.max(s, from), v = Math.min(e, to)
    return v - u < EPS ? null : [u, v]
  })
  if (!share.some(Boolean)) return ring
  const out: number[] = [], inner = (s: number, i: number) => out.push(...row.point(s, s > from + EPS && s < to - EPS ? -deep : 0, i))
  /** The two ends stand square to the front, also at a corner. */
  const end = (s: number, i: number, back: boolean) => { const p = row.point(s, 0, i), [nx, nz] = row.normal(s, i), d = back ? deep : 0; out.push(p[0] - nx * d, p[1] - nz * d) }
  for (let i = 0; i < n; i++) {
    const before = share[(i + n - 1) % n], now = share[i], a = corner(i), s = along(a, slack)
    // A corner within the opening belongs to the wall that moves back.
    if (!((before || now) && s !== null && s > from + EPS && s < to - EPS)) out.push(...a)
    if (!now) continue
    const [u, v] = now, first = row.pieces(u, v)
    if (u <= from + EPS) { if (deep && (s === null || Math.abs(s - from) > EPS)) end(u, first[0][2], false); end(u, first[0][2], true) }
    else if (!before) inner(u, first[0][2])
    for (const [f, , k] of first) if (f > u + EPS) inner(f, k)
    const last = first[first.length - 1][2]
    if (v >= to - EPS) { end(v, last, true); const e = along(corner(i + 1), slack); if (deep && (e === null || Math.abs(e - to) > EPS)) end(v, last, false) }
    else inner(v, last)
  }
  return out.filter((v, i) => { const k = i - (i % 2), l = out.length, p = (k + l - 2) % l; return Math.hypot(out[k] - out[p], out[k + 1] - out[p + 1]) > 1e-3 })
}

/** A whole front, or several that meet at their ends, set back as one covered walk. With deep 0 the wall only follows the drawing. */
export const setBack = (deep: number, fronts: number[], slack?: number) => (ring: number[], lines: P2[][]) => {
  const path = fronts.flatMap((f, k) => (k ? lines[f].slice(1) : lines[f])), row = new Row(path, path.map(() => false))
  return carve(ring, { path, from: 0, to: row.length, deep }, slack)
}

/** Doorways of buildings that are not in the list of the old town: the tax office on the Gran Vía, and three doors of the Cathedral, seen from outside. */
const DOORS: Recess[] = [
  ...[-3.6, 0, 3.6].map((m): Recess => ({ path: [[-348.2, -399.3], [-348.7, -428.28]], from: 14.49 + m - 0.9, to: 14.49 + m + 0.9, deep: 0.7 })),
  { path: [[-57.74, -24.85], [-54.6, -18.1]], from: 4.2, to: 7.35, deep: 1.2 },
  { path: [[-53.85, -18.42], [-49.28, -8.59]], from: 9, to: 10.4, deep: 0.65 },
  { path: [[-46.53, 1.28], [-44.5, 7.6]], from: 0.8, to: 3.2, deep: 0.7 },
]
export function openDoors(city: City) {
  for (const { path, from, to } of DOORS) (city.doors ??= []).push(doorAt(new Row(path, path.map(() => false)), from, to))
  for (const b of city.buildings) {
    const near = DOORS.filter(({ path: [[x, z]] }) => b.r[0].some((v, i, r) => i % 2 === 0 && Math.hypot(v - x, r[i + 1] - z) < 0.5))
    if (near.length) b.foot = (b.foot ?? b.r).map(r => near.reduce((q, p) => carve(q, p), r))
  }
}
