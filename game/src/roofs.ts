import type * as THREE from 'three'
import { CylinderGeometry, SphereGeometry } from 'three'
import type { City } from './city'
import { box, join, tinted } from './shapes'

interface Slope { p: number[][]; n: number[] }
/** A sloping clay-tile roof for small, simple houses. Returns nothing where a flat roof fits better. */
export function hipRoof(b: City['buildings'][number]): Slope[] | null {
  const r = b.r[0], n = r.length / 2
  if (b.r.length > 1 || b.h < 4 || b.h > 20 || n < 4 || n > 7 || b.s % 5 === 0) return null
  let area = 0, x = 0, z = 0, turn = 0, long = 0, ux = 1, uz = 0
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, k = (i + 2) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1], c = ax * bz - bx * az, len = Math.hypot(bx - ax, bz - az)
    area += c; x += (ax + bx) * c; z += (az + bz) * c
    const bend = (bx - ax) * (r[k * 2 + 1] - bz) - (bz - az) * (r[k * 2] - bx)
    if (Math.abs(bend) > 0.3) { if (turn && Math.sign(bend) !== turn) return null; turn = Math.sign(bend) } // only simple outlines
    if (len > long) { long = len; ux = (bx - ax) / len; uz = (bz - az) / len }
  }
  if (Math.abs(area) < 36 || Math.abs(area) > 900) return null
  x /= 3 * area; z /= 3 * area
  let a0 = Infinity, a1 = -Infinity, c0 = Infinity, c1 = -Infinity
  for (let i = 0; i < n; i++) { const dx = r[i * 2] - x, dz = r[i * 2 + 1] - z, a = dx * ux + dz * uz, c = dz * ux - dx * uz; a0 = Math.min(a0, a); a1 = Math.max(a1, a); c0 = Math.min(c0, c); c1 = Math.max(c1, c) }
  const half = (c1 - c0) / 2
  if (half < 2) return null
  const top = b.h + 0.12 + Math.min(2.6, half * 0.42), from = Math.min(0, a0 + half), to = Math.max(0, a1 - half), sides: Slope[] = []
  const ridge = (px: number, pz: number) => { const a = Math.max(from, Math.min(to, (px - x) * ux + (pz - z) * uz)); return [x + ux * a, top, z + uz * a] }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, A = [r[i * 2], b.h + 0.12, r[i * 2 + 1]], B = [r[j * 2], b.h + 0.12, r[j * 2 + 1]], C = ridge(B[0], B[2]), D = ridge(A[0], A[2])
    const len = Math.hypot(B[0] - A[0], B[2] - A[2])
    if (len < 0.05) continue
    const ex = (B[0] - A[0]) / len, ez = (B[2] - A[2]) / len, face = [A, B, C]
    if (Math.hypot(C[0] - D[0], C[2] - D[2]) > 0.05) face.push(D)
    // The normal points up, and the corners run so that the roof is seen from above.
    const s = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], m = [-ez * s[1], ez * s[0] - ex * s[2], ex * s[1]].map(v => v), size = Math.hypot(...m) || 1, up = m[1] < 0 ? -1 : 1
    const p = face.map(q => { const u = (q[0] - A[0]) * ex + (q[2] - A[2]) * ez; return [q[0], q[1], q[2], u / 1.9, Math.hypot(q[0] - A[0] - ex * u, q[1] - A[1], q[2] - A[2] - ez * u) / 2.4] })
    sides.push({ p: up > 0 ? p : p.reverse(), n: m.map(v => (v / size) * up) })
  }
  return sides
}

const pipe = (r: number, h: number, x: number, y: number, z: number, c: string, sides = 8) => tinted(new CylinderGeometry(r, r, h, sides).translate(x, y + h / 2, z), c)
const aerial = (x: number, z: number) => [pipe(0.03, 3, x, 0, z, '#77797c', 5), ...[2.2, 2.45, 2.7, 2.9].map((y, i) => box(0.9 - i * 0.16, 0.025, 0.025, x, y, z, '#8d9093')), box(0.025, 0.025, 0.9, x, 2.55, z, '#8d9093')]
const chimney = (x: number, z: number) => [box(0.6, 1.5, 0.6, x, 0.75, z, '#f1e6d6'), box(0.76, 0.1, 0.76, x, 1.52, z, '#b98a6c'), pipe(0.13, 0.35, x, 1.55, z, '#a86a4c')]
const cooler = (x: number, z: number) => [box(0.95, 0.72, 0.4, x, 0.42, z, '#dcdedd'), tinted(new CylinderGeometry(0.27, 0.27, 0.03, 14).rotateX(Math.PI / 2).translate(x - 0.15, 0.44, z + 0.21), '#7c8083')]
const tank = (x: number, z: number) => [pipe(0.6, 1.25, x, 0.25, z, '#c9cdd0', 14), tinted(new SphereGeometry(0.6, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.3, 1).translate(x, 1.5, z), '#d7dadd'), box(1, 0.25, 1, x, 0.12, z, '#9b8f80')]
const hut = () => [box(3, 2.5, 2.6, 0, 1.25, 0, '#fff'), box(3.3, 0.14, 2.9, 0, 2.55, 0, '#c9a084'), box(0.85, 1.95, 0.05, 0.6, 0.98, 1.31, '#7a5a44'), box(0.6, 0.5, 0.05, -0.8, 1.6, 1.31, '#46535c')]
/** Things found on flat roofs, from large to small. */
export const ROOFTOPS: (() => THREE.BufferGeometry)[] = [
  () => join([...hut(), ...aerial(-1.1, -0.9), ...cooler(2.4, 0.2), ...cooler(2.4, -0.9), ...chimney(-2.6, 1)]),
  () => join([box(2.3, 2.3, 2.1, 0, 1.15, 0, '#fff'), box(2.5, 0.12, 2.3, 0, 2.34, 0, '#c9a084'), box(0.8, 1.9, 0.05, 0, 0.95, 1.06, '#5e6c66'), ...aerial(0.7, -0.6)]),
  () => join([...tank(-0.7, 0), ...cooler(1.1, 0.4), ...chimney(0.9, -0.9)]),
  () => join([...chimney(0, 0), ...aerial(0.8, 0.5)]),
  () => join([...cooler(0, 0.2), ...cooler(0, -0.8)]),
]
