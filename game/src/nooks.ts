import type { P2 } from './granvia'

/**
 * Deep entrances that you can step into. The outline of the building runs straight past them, so the wall you bump into has to go around:
 * from one point on the wall to another, and how deep. They only count where the real building stands.
 */
export const NOOKS: { a: [number, number]; b: [number, number]; deep: number }[] = [
  { a: [-173.295, 176.197], b: [-165.929, 178.071], deep: 2.3 }, // museum in the old mills
]
/** An opening measured along a hand-drawn front. Its ends move with the house when the map is rebuilt. */
export function porch(front: number, deep: number, span: (length: number) => P2 = l => [0, l], segment = 0) {
  return (ring: number[], lines: P2[][]) => {
    const [x, z] = lines[front][segment], [bx, bz] = lines[front][segment + 1], dx = bx - x, dz = bz - z, len = Math.hypot(dx, dz)
    if (!len) return ring
    const [from, to] = span(len), at = (s: number): P2 => [x + dx * (s / len), z + dz * (s / len)]
    return nooked(ring, [{ a: at(from), b: at(to), deep }])
  }
}

/** The outline of a building with its deep entrances cut in. */
export function nooked(r: number[], openings = NOOKS): number[] {
  const out: number[] = [], n = r.length
  for (let i = 0; i < n; i += 2) {
    const ax = r[i], az = r[i + 1], bx = r[(i + 2) % n], bz = r[(i + 3) % n], l = Math.hypot(bx - ax, bz - az) || 1, dx = (bx - ax) / l, dz = (bz - az) / l
    out.push(ax, az)
    for (const q of openings) {
      const s = [q.a, q.b].map(([x, z]) => ({ along: (x - ax) * dx + (z - az) * dz, off: Math.abs((x - ax) * dz - (z - az) * dx), x, z })).sort((p, t) => p.along - t.along)
      if (s.some(p => p.off > 0.15 || p.along < -1e-6 || p.along > l + 1e-6)) continue
      // Inside is the side where the corners of a nook lie within the outline
      const side = within(r, s[0].x + dx - dz * 0.2, s[0].z + dz + dx * 0.2) ? 1 : -1, ix = -dz * side * q.deep, iz = dx * side * q.deep
      if (s[0].along > 1e-6) out.push(s[0].x, s[0].z)
      out.push(s[0].x + ix, s[0].z + iz, s[1].x + ix, s[1].z + iz)
      if (s[1].along < l - 1e-6) out.push(s[1].x, s[1].z)
    }
  }
  return out
}
function within(r: number[], x: number, z: number) {
  let hit = false
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) hit = !hit
  return hit
}
