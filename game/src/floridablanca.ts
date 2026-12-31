import * as THREE from 'three'
import { seeded, type City } from './city'
import type { Collision } from './collision'
import { bar, cyl, person } from './gardens'
import { box, join, tinted } from './shapes'
import { dark } from './textures'

/**
 * Jardín de Floridablanca: iron railings with their gates, the portal of the old slaughterhouse, the monument to the Count in its fountain,
 * the pond, the bandstand, the smaller monuments, benches, playground and plants. The ground comes with the map, see mapbuilder/floridablanca.py.
 * Paths and gates come from OpenStreetMap, crowns of the trees from official aerial photographs, shapes were seen on photographs. See FACTS.md.
 */
type P2 = [number, number]
/** The railings, a little inside the pavement around them. */
const RING: P2[] = [[-162.2, 271.9], [-164.3, 271.7], [-176.1, 275.6], [-179.3, 276.7], [-184.4, 280], [-186.4, 283.9], [-186.4, 284.8], [-164.8, 346], [-156.1, 373.4], [-155.3, 376.4], [-139.1, 419.4], [-135.7, 440], [-134.5, 439.7], [-129.7, 438.6], [-128.9, 441], [-124.3, 454.6], [-120.9, 457], [-83.1, 455.8], [-80, 454.9], [-60.3, 446.2], [-58.4, 445.2], [-48.9, 440.2], [-46.3, 433], [-62.9, 409.5], [-121.4, 328.3]]
const GATES: [x: number, z: number, wide: number, kind?: 'portal' | 'open'][] = [[-182.2, 278.5, 5.2, 'portal'], [-176.1, 275.6, 3.4, 'open'], [-164.8, 346, 3.4], [-121.4, 328.3, 3.4], [-62.9, 409.5, 4], [-58.7, 445.4, 5.4, 'open'], [-128.6, 441.6, 3.4], [-133.9, 439.6, 3.8]]
const COUNT: P2 = [-90.3, 435.2], POND: P2 = [-109.6, 376.6], STAND: P2 = [-82.3, 414.6]
const MAIN: P2[] = [[-154.5, 322.5], [-141.9, 339.4], [-135.6, 351], [-119.3, 381.4], [-105.3, 407.6], [-93.7, 429.3]], WEST: P2[] = [[-150, 336.2], [-142.2, 388.1], [-137.1, 422.9], [-134.7, 438]], ENTRY: P2[] = [[-175.5, 286.1], [-157.5, 314]]
/** Open sand, where nothing grows. */
const YARDS: P2[][] = [[[-99.5, 408.4], [-88.5, 388.4], [-67.6, 403], [-65, 411], [-88, 427.6], [-97, 424.6], [-104.6, 411]], [[-136.3, 423.4], [-118.4, 422.9], [-118.4, 431.6], [-135.3, 433.6]]]
const EAST: P2[] = [[-125.9, 330.8], [-99.2, 371.6], [-88.5, 388], [-70.4, 415.6]]
const ROSES: P2[][] = [[[-82.2, 429.4], [-76, 424.7], [-70.6, 430.6], [-71.7, 436.6], [-79.4, 435.8]], [[-114, 443.4], [-99.2, 441.4], [-96.3, 445.2], [-93.2, 446.6], [-86.4, 446.4], [-80.8, 446.4], [-82.2, 448.4], [-87, 450], [-92.4, 450.2], [-102.4, 448.4], [-106.8, 446.8]]]
/** Ten big ficus: x, z, size. */
const FICUS: [number, number, number][] = [[-153, 296, 1.05], [-163.7, 316.4, 1.22], [-172.6, 301.5, 0.95], [-136.6, 330.6, 1.12], [-127.6, 353.7, 1.18], [-122.6, 364.4, 1], [-111.6, 360.6, 1.05], [-105.4, 394, 1.25], [-117.6, 396.4, 1.2], [-110.4, 417, 1.08]]

const inside = (p: P2[], x: number, z: number) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) on = !on; return on }
const away = (l: P2[], x: number, z: number) => { let d = 1e9; for (let i = 0; i + 1 < l.length; i++) { const [ax, az] = l[i], dx = l[i + 1][0] - ax, dz = l[i + 1][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)) } return d }
/** Points along a line, every so many metres, with the direction there. */
const along = (l: P2[], step: number, from = 0): { x: number; z: number; dx: number; dz: number }[] => {
  const out: { x: number; z: number; dx: number; dz: number }[] = []; let next = from
  for (let i = 0; i + 1 < l.length; i++) { const [ax, az] = l[i], n = Math.hypot(l[i + 1][0] - ax, l[i + 1][1] - az), dx = (l[i + 1][0] - ax) / n, dz = (l[i + 1][1] - az) / n; for (; next < n; next += step) out.push({ x: ax + dx * next, z: az + dz * next, dx, dz }); next -= n }
  return out
}
export const inGarden = (x: number, z: number) => x > -187 && x < -46 && z > 271 && z < 458 && inside(RING, x, z)

const walksOf = (city: City): P2[][] => city.roads.filter(q => !q.c && q.p.some((_, i) => i % 2 === 0 && q.p[i] > -200 && q.p[i] < -40 && q.p[i + 1] > 260 && q.p[i + 1] < 465)).map(q => Array.from({ length: q.p.length / 2 }, (_, i): P2 => [q.p[i * 2], q.p[i * 2 + 1]]))
/** Trees and plants, before anything else uses the city. */
export function plantGarden(city: City) {
  const own = (city.planted ??= []), r = seeded(311), keep: number[] = [], walks = walksOf(city)
  for (let i = 0; i < city.trees.length; i += 2) if (!inGarden(city.trees[i], city.trees[i + 1])) keep.push(city.trees[i], city.trees[i + 1])
  city.trees = keep
  city.street.benches = city.street.benches.filter(([x, z]) => !inGarden(x, z)) // it gets its own, see gardenSeats
  const seats = gardenSeats(city), paved = slabsOf(city), sit = (x: number, z: number, d: number) => seats.every(q => Math.hypot(q.x - x, q.z - z) > d)
  const put = (x: number, z: number, kind: number, s: number, tall = 1) => { if (kind === 9 || (sit(x, z, kind === 14 ? 1.5 : 1.9) && !paved(x, z))) own.push(x, z, kind, s, tall, 0) }
  const clear = (x: number, z: number, d: number) => walks.every(l => away(l, x, z) > d) && [MAIN, WEST, ENTRY].every(l => away(l, x, z) > d + 1) && Math.hypot(x - COUNT[0], z - COUNT[1]) > 9.4 && Math.hypot(x - POND[0], z - POND[1]) > 6.2 && Math.hypot(x - STAND[0], z - STAND[1]) > 9 && Math.hypot(x + 152, z - 325.5) > 8.6 && FICUS.every(f => Math.hypot(x - f[0], z - f[1]) > 3.8 * f[2]) && SPOTS.every(q => Math.hypot(x - q[0], z - q[1]) > 2.4) && !YARDS.some(b => inside(b, x, z)) && away([[-68, 413], [-62, 445]], x, z) > 3.2 && away([[-57.6, 446.4], [-77.2, 441.3]], x, z) > 3.2 && !(x > -118.5 && x < -97.5 && z > 420.5 && z < 436) && !(x > -129.5 && x < -123.8 && z > 433.5 && z < 440)
  for (const [x, z, s] of FICUS) put(x, z, 9, s)
  // Planes and other tall trees in the south and along the avenue, palms, and what grows between them
  for (const [x, z, k, s, t] of [[-119.4, 449.6, 2, 2, 1.15], [-108.4, 453.4, 2, 1.75, 1.2], [-96.6, 454, 2, 1.55, 1.25], [-74, 449.4, 2, 1.95, 1.2], [-67.6, 447.6, 2, 1.6, 1.2], [-51.5, 433.4, 2, 2.35, 1], [-55.6, 439.4, 2, 1.8, 1.05], [-57.4, 421.6, 2, 1.7, 1.05], [-118.6, 436.6, 12, 0.8, 1], [-84.6, 454.3, 12, 0.72, 1],
    [-73.6, 432.6, 1, 1.35, 1.05], [-104.4, 440.9, 1, 1.15, 1.5], [-90.4, 407.4, 1, 0.75, 1], [-61.2, 424.6, 1, 0.9, 0.45], [-168.6, 311, 1, 1.15, 1.2], [-117.6, 338.4, 1, 1.15, 1.25], [-106.4, 352, 1, 1.2, 1.2], [-129.8, 373.6, 1, 1.1, 1.15], [-160.6, 335.6, 1, 1.1, 1.1], [-94.6, 380.8, 1, 1.1, 1.1], [-100.2, 381.2, 1, 0.75, 0.6],
    [-179.6, 291.4, 2, 1.5, 1], [-168.4, 279.6, 2, 1.45, 1], [-176.6, 299.6, 12, 0.85, 1], [-160.8, 281, 2, 1.3, 1], [-161, 356, 2, 1.35, 1.15], [-165, 337.6, 2, 1.25, 1.1], [-155.4, 366.4, 2, 1.3, 1.2], [-147.5, 378.9, 2, 1.35, 1.2], [-146.4, 397, 2, 1.2, 1.2], [-141.2, 410.6, 2, 1.15, 1.2], [-145.2, 350.4, 5, 1.2, 1.2], [-144.4, 352.6, 5, 1.1, 1.3], [-99.4, 445.6, 11, 0.95, 1]] as [number, number, number, number, number][]) put(x, z, k, s, t)
  for (const p of along([[-104.6, 354.6], [-68, 405.4]], 3.7)) put(p.x, p.z, 3, 0.78 + r() * 0.14, 1) // cypresses along Calle Proclamación
  for (const side of [-1, 1]) for (const p of along(WEST, 6.2, 3)) { const o = side * (3.3 + r() * 0.3), x = p.x - p.dz * o, z = p.z + p.dx * o; if (z < 424 && z > 340 && walks.every(l => away(l, x, z) > 1.7) && FICUS.every(f => Math.hypot(x - f[0], z - f[1]) > 4)) put(x, z, 0, 0.62 + r() * 0.12, 0.95) } // young orange trees
  // Clivias, shrubs and hedges in the beds
  for (const [line, o] of [[MAIN, 4.9], [WEST, 2.7], [ENTRY, 4.9]] as [P2[], number][]) for (const side of [-1, 1]) for (const p of along(line, 0.85, 0.4)) { const f = o + r() * 1.5, x = p.x - p.dz * f * side, z = p.z + p.dx * f * side, wave = Math.sin((p.x + p.z * 2) * 0.11 + side); if (inGarden(x, z) && clear(x, z, 1.4)) { if (wave > 0.35) put(x, z, 4, 0.55 + r() * 0.4, 1); else if (wave > -0.75) put(x, z, 14, 0.9 + r() * 0.5, 1) } }
  for (let i = 0; i < 1500; i++) { const x = -187 + r() * 141, z = 271 + r() * 187; if (!inGarden(x, z) || !clear(x, z, 1.7) || ROSES.some(b => inside(b, x, z))) continue; const k = r(); if (k < 0.55) put(x, z, 14, 0.8 + r() * 0.6, 1); else if (k < 0.78) put(x, z, 4, 0.6 + r() * 0.8, 0.8 + r() * 0.5) }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832; if (i < 13) put(-140.9 + Math.cos(a) * 2.3, 326 + Math.sin(a) * 2.3, 4, 0.62, 1) } // the hedge around Selgas
  for (const b of ROSES) for (let x = Math.min(...b.map(p => p[0])); x < Math.max(...b.map(p => p[0])); x += 1.05) for (let z = Math.min(...b.map(p => p[1])) + 0.3; z < Math.max(...b.map(p => p[1])); z += 1) if (inside(b, x, z) && Math.hypot(x + 73.6, z - 432.6) > 0.9 && Math.hypot(x + 99.4, z - 445.6) > 1 && Math.hypot(x + 104.4, z - 440.9) > 0.8) put(x + r() * 0.3, z + r() * 0.3, 15, 0.85 + r() * 0.4, 1)
}
/** Small monuments, a kiosk and the frames of the playground: plants keep away. */
const SPOTS: P2[] = [[-161.6, 292], [-157.6, 304.4], [-140.9, 326], [-118.6, 446.2], [-124.2, 449]]
/** Its own lamps stand along the walks: x, z. */
export function gardenLamps(city: City): P2[] {
  const l: P2[] = []
  for (const [line, o, from] of [[ENTRY, 4.6, 5], [MAIN, 4.6, 8], [WEST, 2.55, 5]] as [P2[], number, number][]) for (const p of along(line, 13.5, from)) for (const s of [-1, 1]) l.push([p.x - p.dz * o * s, p.z + p.dx * o * s])
  l.push([-99.3, 442.6], [-83.6, 444.6], [-77.6, 423], [-69.4, 438.6], [-66.2, 428.6], [-120.6, 441], [-59.6, 440.6], [-107, 435.6], [-97.4, 420])
  const free = room(city), out: P2[] = []
  for (const [x, z] of l) { // the closest place beside the slabs
    search: for (let d = 0; d < 2.6; d += 0.25) for (let k = 0; k < (d ? 12 : 1); k++) {
      const u = x + Math.cos(k * 0.5236) * d, v = z + Math.sin(k * 0.5236) * d
      if (![[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].every(([e, f]) => free(u + e, v + f)) || out.some(q => Math.hypot(q[0] - u, q[1] - v) < 4.5)) continue
      out.push([u, v]); break search
    }
  }
  return out
}
/** Is there a slab under this point? */
function slabsOf(city: City) {
  const slabs = city.surfaces.filter(q => q.m === 'walk').map(q => ({ r: q.r, x0: Math.min(...q.r[0].filter((_, i) => i % 2 === 0)), x1: Math.max(...q.r[0].filter((_, i) => i % 2 === 0)) }))
  return (x: number, z: number) => slabs.some(({ r, x0, x1 }) => { if (x < x0 || x > x1) return false; let on = false; for (const q of r) for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) if (q[i + 1] > z !== q[j + 1] > z && x < ((q[j] - q[i]) * (z - q[i + 1])) / (q[j + 1] - q[i + 1]) + q[i]) on = !on; return on })
}
/** Where furniture may stand: in the garden, but not on slabs or paths, in the water, between roots, in the playground or in a gate. */
function room(city: City) {
  const paved = slabsOf(city), walks = walksOf(city)
  return (x: number, z: number) => inGarden(x, z) && !paved(x, z) && walks.every(q => away(q, x, z) > 1.1) && FICUS.every(f => Math.hypot(x - f[0], z - f[1]) > 3.4 * f[2] + 0.2) && Math.hypot(x - COUNT[0], z - COUNT[1]) > 6.6 && Math.hypot(x - POND[0], z - POND[1]) > 4.4 && Math.hypot(x - STAND[0], z - STAND[1]) > 5
    && SPOTS.every(q => Math.hypot(x - q[0], z - q[1]) > 2) && GATES.every(q => Math.hypot(x - q[0], z - q[1]) > q[2] / 2 + 0.8) && !ROSES.some(b => inside(b, x, z)) && !(x > -118 && x < -98.5 && z > 421.5 && z < 435) && Math.hypot(x + 126.7, z - 436) > 2.6
}
export interface Seat { x: number; z: number; a: number; red: boolean }
/** Benches: beside a walk, never on it, always looking at it. a: which way they look. */
export function gardenSeats(city: City): Seat[] {
  const free = room(city), lamps = gardenLamps(city), out: Seat[] = []
  const add = (x: number, z: number, a: number, red: boolean, gap: number) => {
    const c = Math.cos(a), s = Math.sin(a)
    for (const u of [-1.05, -0.5, 0, 0.5, 1.05]) for (const v of [-0.15, 0.2, 0.56]) if (!free(x + c * u + s * v, z - s * u + c * v)) return false
    if (lamps.some(q => Math.hypot(q[0] - x, q[1] - z) < 1.6) || out.some(q => Math.hypot(q.x - x, q.z - z) < gap)) return false
    out.push({ x, z, a, red }); return true
  }
  for (let i = 0; i < 24; i++) { const t = (i / 24) * 6.2832; add(COUNT[0] + Math.cos(t) * 9.75, COUNT[1] + Math.sin(t) * 9.75, Math.atan2(-Math.cos(t), -Math.sin(t)), true, 4.6) } // around the fountain
  for (const [line, o, step, both, red] of [[[[-68, 413], [-62, 445]], 3.2, 6, true, true], [MAIN, 3, 7, true, false], [ENTRY, 2.85, 7, true, false], [EAST, 2.45, 13, false, false], [WEST, 2.75, 24, true, false]] as [P2[], number, number, boolean, boolean][])
    along(line, step, 3).forEach((p, i) => { for (const side of both ? (i % 2 ? [1, -1] : [-1, 1]) : [1]) for (const d of [0, 1, -1, 2, -2]) if (add(p.x + p.dx * d - p.dz * o * side, p.z + p.dz * d + p.dx * o * side, Math.atan2(p.dz * side, -p.dx * side), red, 5.4)) return })
  return out
}

/** Iron bars on a see-through picture: with scrolls above, or plain below. */
export function railings() {
  if (typeof document === 'undefined') return new THREE.MeshLambertMaterial() // tests have no canvas
  const c = document.createElement('canvas'); c.width = 256; c.height = 256
  const g = c.getContext('2d')!; g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'butt'
  const line = (w: number, ...p: number[]) => { g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke() }
  for (let i = 0; i < 8; i++) { // 1.2 metres wide and high
    const x = 16 + i * 32; line(6, x, 128, x, 10); g.beginPath(); g.moveTo(x - 6, 14); g.lineTo(x, 1); g.lineTo(x + 6, 14); g.fill()
    if (i % 2) for (const y of [34, 74]) for (const s of [-1, 1]) { g.lineWidth = 3.5; g.beginPath(); g.arc(x + s * 9.5, y, 6.5, 0, 6.3); g.stroke() }
  }
  for (const y of [22, 54, 122]) line(5.5, 0, y, 256, y)
  for (let i = 0; i < 8; i++) line(5, 16 + i * 32, 140, 16 + i * 32, 256)
  line(7, 0, 141, 256, 141); line(6, 0, 246, 256, 246)
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshLambertMaterial({ map: t, color: '#3a4349', transparent: false, alphaTest: 0.36, alphaToCoverage: true, side: THREE.DoubleSide })
}

export class Florida {
  readonly group = new THREE.Group()
  private jets: THREE.MeshBasicMaterial
  constructor(world: Collision, city: City) {
    const hard: THREE.BufferGeometry[] = [], wet: THREE.BufferGeometry[] = [], spray: THREE.BufferGeometry[] = [], net = { pos: [] as number[], uv: [] as number[], nor: [] as number[] }
    const put = (g: THREE.BufferGeometry, x: number, z: number, a = 0, y = 0) => g.applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z))
    const add = (x: number, z: number, a: number, ...g: THREE.BufferGeometry[]) => hard.push(put(join(g.map(q => (q.index ? q.toNonIndexed() : q))), x, z, a))
    const circle = (x: number, z: number, q: number, n = 20): P2[] => Array.from({ length: n }, (_, i): P2 => [x + Math.cos((i / n) * 6.2832) * q, z + Math.sin((i / n) * 6.2832) * q])
    const solid = (p: P2[], h = 0.9) => world.addRoom(p.flat(), h), square = (x: number, z: number, a: number, w: number, d: number) => { const c = Math.cos(a), s = Math.sin(a); solid([[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [x + c * u + s * v, z - s * u + c * v])) }
    /** One panel of railings from a to b. fancy: with scrolls. */
    const rail = (a: P2, b: P2, y: number, h: number, fancy: boolean) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = l / 1.2, [v0, v1] = fancy ? [0.5, 1] : [0.01, 0.46], nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; for (const [p, up, s] of [[a, 0, 0], [b, 0, u], [b, 1, u], [a, 0, 0], [b, 1, u], [a, 1, 0]] as [P2, number, number][]) { net.pos.push(p[0], y + up * h, p[1]); net.uv.push(s, up ? v1 : v0); net.nor.push(nx * 0.4, 0.9, nz * 0.4) } }
    const IRONS = '#343d43'

    // Railings on a low wall, with openings at the gates
    const long = [0]; RING.forEach((p, i) => { const q = RING[(i + 1) % RING.length]; long.push(long[i] + Math.hypot(q[0] - p[0], q[1] - p[1])) })
    const total = long[RING.length], point = (s: number): P2 => { s = (s + total) % total; let i = 0; while (long[i + 1] < s) i++; const p = RING[i], q = RING[(i + 1) % RING.length], t = (s - long[i]) / (long[i + 1] - long[i]); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t] }
    const find = (x: number, z: number) => { let best = 0, d = 1e9; for (let s = 0; s < total; s += 0.1) { const p = point(s), e = Math.hypot(p[0] - x, p[1] - z); if (e < d) { d = e; best = s } } return best }
    const gaps = GATES.map(([x, z, w, kind]) => { const s = find(x, z); return { a: s - w / 2, b: s + w / 2, kind, x, z } }), open = (s: number) => gaps.some(g => [s, s + total, s - total].some(q => q > g.a && q < g.b))
    const stops = [...new Set([...long.slice(0, -1), ...gaps.flatMap(g => [(g.a + total) % total, (g.b + total) % total])])].sort((a, b) => a - b); stops.push(stops[0] + total)
    for (let i = 0; i + 1 < stops.length; i++) {
      const s0 = stops[i], s1 = stops[i + 1]; if (s1 - s0 < 0.05 || open((s0 + s1) / 2)) continue
      const a = point(s0 + 1e-4), b = point(s1 - 1e-4), l = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = -Math.atan2(b[1] - a[1], b[0] - a[0]), n = Math.max(1, Math.round(l / 2.6))
      add((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, turn, box(l + 0.2, 0.42, 0.34, 0, 0.21, 0, '#c3b69c'), box(l + 0.28, 0.09, 0.44, 0, 0.46, 0, '#d8cdb6'), ...Array.from({ length: n + 1 }, (_, k) => box(0.055, 1.3, 0.055, -l / 2 + (l * k) / n, 1.1, 0, IRONS)))
      rail(a, b, 0.5, 1.2, true); world.addRail([a[0], a[1], b[0], b[1]], 0.9)
    }
    for (const g of gaps) { // each gate: a tall iron bow on both sides, and its leaves standing open
      const a = point(g.a), b = point(g.b), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), turn = -Math.atan2(dz, dx)
      if (g.kind === 'portal') continue
      for (const [p, s] of [[a, -1], [b, 1]] as [P2, number][]) {
        const m: THREE.BufferGeometry[] = [], u = s * 0.3, top = 2.65, arc = (r: number, y: number, n: number, from = 0, to = Math.PI, w = 0.035) => { for (let k = 0; k < n; k++) { const c = (q: number) => { const t = from + ((to - from) * q) / n; return [u + Math.cos(t) * r, y + Math.sin(t) * r, 0] }; m.push(bar(c(k), c(k + 1), w, IRONS, 5)) } }
        for (const k of [-0.24, 0.24]) m.push(box(0.075, top, 0.075, u + k, top / 2, 0, IRONS))
        arc(0.24, top, 6); arc(0.2, 1.35, 10, 0, 6.2832, 0.022); m.push(box(0.03, 2.2, 0.03, u, 1.3, 0, IRONS), box(0.26, 0.34, 0.04, u, 2.35, 0, '#444f56'), box(0.03, 0.5, 0.03, u, 3.05, 0, IRONS), box(0.5, 0.42, 0.05, u, 0.21, 0, IRONS))
        for (const [q, y] of [[-0.3, 2.95], [0, 3.32], [0.3, 2.95]]) for (let k = 0; k < 4; k++) m.push(tinted(new THREE.OctahedronGeometry(0.075, 0).scale(1, 1, 0.4).translate(u + q + [0.06, 0, -0.06, 0][k], y + [0, 0.06, 0, -0.06][k], 0), '#3d474d'))
        add(p[0], p[1], turn, ...m); world.addPost(p[0] + (dx / l) * u, p[1] + (dz / l) * u, 0.24)
        if (g.kind) continue // these two stand open all the way
        const e: P2 = [p[0] + (dz / l) * l * 0.44 * -1, p[1] + (dx / l) * l * 0.44], f: P2 = inGarden(...e) ? e : [2 * p[0] - e[0], 2 * p[1] - e[1]]
        rail(p, f, 0.08, 1.75, true); world.addRail([p[0], p[1], f[0], f[1]], 0.9)
      }
    }
    // The portal of the old slaughterhouse: an arch of golden stone with the arms of the city
    {
      const [px, pz] = point((gaps[0].a + gaps[0].b) / 2), a = point(gaps[0].a), b = point(gaps[0].b), turn = -Math.atan2(b[1] - a[1], b[0] - a[0]), G = '#ccb086', D = '#b99c72', m: THREE.BufferGeometry[] = []
      const shape = new THREE.Shape([[-2.55, 0], [-1.25, 0], [-1.25, 2.35], ...Array.from({ length: 13 }, (_, i) => { const t = Math.PI - (i / 12) * Math.PI; return [Math.cos(t) * 1.25, 2.35 + Math.sin(t) * 1.25] }), [1.25, 0], [2.55, 0], [2.55, 4.35], [-2.55, 4.35]].map(([x, y]) => new THREE.Vector2(x, y)))
      m.push(tinted(new THREE.ExtrudeGeometry(shape, { depth: 0.8, bevelEnabled: false }).translate(0, 0, -0.4), G))
      for (const s of [-1, 1]) { m.push(box(1.36, 1.55, 0.9, s * 1.9, 0.78, 0, D)); for (const y of [0.5, 1.02]) m.push(box(1.38, 0.03, 0.92, s * 1.9, y, 0, '#97815c')) }
      m.push(box(5.2, 0.5, 0.86, 0, 4.6, 0, D), box(5.5, 0.16, 1.1, 0, 4.93, 0, G), box(5.75, 0.12, 1.3, 0, 5.07, 0, G), box(1.9, 1.75, 0.7, 0, 6, 0, G), box(2.3, 0.14, 0.95, 0, 6.92, 0, D), tinted(new THREE.ExtrudeGeometry(new THREE.Shape([[-1.2, 0], [1.2, 0], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.9, bevelEnabled: false }).translate(0, 6.99, -0.45), G))
      for (const s of [-1, 1]) { m.push(bar([s * 0.98, 5.95, 0], [s * 2.5, 5.2, 0], 0.17, G, 6), box(0.3, 0.42, 0.5, s * 1.06, 5.35, 0, D), cyl(0.12, 0.2, 0.55, s * 2.45, 5.13, 0, D, 8)) }
      for (const f of [-1, 1]) { const t = tinted(new THREE.TorusGeometry(0.62, 0.09, 6, 18).translate(0, 6.02, f * 0.38), '#c2a67c'); m.push(t, box(0.62, 0.8, 0.12, 0, 6, f * 0.38, '#c8ac82'), box(0.5, 0.2, 0.14, 0, 6.5, f * 0.38, '#b3976c'), box(4.6, 0.02, 0.02, 0, 4.52, f * 0.44, '#8a7552'), box(4.4, 0.02, 0.02, 0, 4.68, f * 0.44, '#8a7552')) }
      add(px, pz, turn, ...m)
      for (const s of [-1, 1]) square(px + Math.cos(turn) * 1.92 * s, pz - Math.sin(turn) * 1.92 * s, turn, 0.68, 0.45)
    }

    // The Count of Floridablanca: 10.35 metres high, in a round basin with four lions
    {
      const [cx, cz] = COUNT, PINK = '#c89385', PALE = '#ded5c5', GREY = '#c3b8a4', m: THREE.BufferGeometry[] = [], face = Math.atan2(-0.47, -0.88)
      hard.push(tinted(new THREE.RingGeometry(5.35, 5.75, 40).rotateX(-Math.PI / 2).translate(cx, 0.42, cz).toNonIndexed(), '#d5c7ac'), tinted(new THREE.CylinderGeometry(5.75, 5.75, 0.42, 40, 1, true).translate(cx, 0.21, cz), '#cbbd9f'), tinted(new THREE.CylinderGeometry(5.35, 5.35, 0.3, 40, 1, true).translate(cx, 0.28, cz), '#8fd4d8'))
      wet.push(new THREE.CircleGeometry(5.36, 40).rotateX(-Math.PI / 2).translate(cx, 0.27, cz))
      for (const [w, d, y] of [[5.6, 2.2, 0.3], [4.7, 2.6, 0.6], [3.9, 3, 0.9]]) for (const t of [0, Math.PI / 2]) m.push(box(w, y, d, 0, y / 2, 0, y > 0.7 ? '#cbb59a' : '#bfa98c').rotateY(t)) // steps in the shape of a cross
      for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.push(box(1, 1.02, 1, u * 1.72, 0.5, v * 1.72, '#c2ab8d'))
      m.push(box(3, 0.85, 3, 0, 1.32, 0, PINK), box(2, 0.7, 2, 0, 2.05, 0, PALE), box(2.65, 0.16, 2.65, 0, 2.46, 0, PALE), box(2.45, 0.2, 2.45, 0, 2.62, 0, PALE), box(2.15, 0.1, 2.15, 0, 2.76, 0, PALE), box(1.86, 2.1, 1.86, 0, 3.86, 0, PINK), box(2.1, 0.14, 2.1, 0, 4.96, 0, PALE), box(2.4, 0.16, 2.4, 0, 5.1, 0, PALE), box(1.8, 0.12, 1.8, 0, 5.24, 0, GREY), cyl(0.72, 0.84, 0.22, 0, 5.3, 0, GREY, 20))
      for (let i = 0; i < 16; i++) { const t = (i / 16) * 6.2832; m.push(tinted(new THREE.CylinderGeometry(0.115, 0.135, 2.2, 5, 1, true).translate(Math.cos(t) * 0.52, 6.6, Math.sin(t) * 0.52), i % 2 ? '#dccfb6' : '#d3c4a8')) }
      m.push(cyl(0.54, 0.6, 2.2, 0, 5.5, 0, '#c4b495', 16), cyl(0.68, 0.62, 0.16, 0, 7.7, 0, GREY, 20))
      for (const t of [0, 1, 2, 3]) { // shield and inscription on opposite sides, a lion on every corner
        const s = t % 2 ? [box(1.25, 1.5, 0.06, 0, 3.9, 0.95, '#ece6da'), ...[3.5, 3.72, 3.94, 4.16, 4.38].map((y, i) => box(1 - (i % 2) * 0.16, 0.05, 0.02, 0, y, 0.985, '#8d8576'))] : [tinted(new THREE.CylinderGeometry(0.46, 0.46, 0.1, 5).rotateX(Math.PI / 2).rotateZ(Math.PI).scale(1, 1.3, 1).translate(0, 3.7, 0.95), '#e9e1d2'), box(0.62, 0.62, 0.1, 0, 3.98, 0.96, '#e9e1d2'), cyl(0.3, 0.2, 0.26, 0, 4.36, 0.96, '#ddd2be', 8)]
        const lion = [box(0.42, 0.5, 0.95, 0, 0.3, -0.1, PALE), tinted(new THREE.IcosahedronGeometry(0.36, 1).scale(1, 1.05, 0.9).translate(0, 0.68, 0.36), '#d5cab5'), box(0.22, 0.2, 0.2, 0, 0.62, 0.68, PALE), box(0.14, 0.14, 0.55, -0.17, 0.07, 0.6, PALE), box(0.14, 0.14, 0.55, 0.17, 0.07, 0.6, PALE)]
        m.push(...s.map(g => g.rotateY((t * Math.PI) / 2)), ...lion.map(g => g.translate(0, 1.75, 1.45).rotateY((t * Math.PI) / 2 + Math.PI / 4)))
        for (let k = 0; k < 7; k++) { const q = (n: number): number[] => { const o = 2.25 + n * 0.36, y = 2.35 + n * 0.22 - n * n * 0.075, w = face + (t * Math.PI) / 2 + Math.PI / 4; return [cx + Math.sin(w) * o, y, cz + Math.cos(w) * o] }; spray.push(bar(q(k), q(k + 1), 0.026 + k * 0.004, '#fff', 5)) }
      }
      // The Count himself, with his cloak and one hand held out
      m.push(person(0, 0, 7.86, 2.32, 0, '#e0d0ae', false, false, 0), tinted(new THREE.CylinderGeometry(0.24, 0.62, 1.75, 10, 1, true, Math.PI * 0.55, Math.PI * 0.95).translate(0, 8.75, -0.06), '#d6c4a0'), bar([-0.32, 9.45, 0.05], [-0.62, 9.05, 0.42], 0.085, '#e0d0ae'), box(0.5, 0.5, 0.36, 0, 8.72, 0.04, '#dccaa6'), tinted(new THREE.SphereGeometry(0.2, 9, 6).scale(0.95, 0.8, 1.1).translate(0, 10.05, -0.03), '#d9c7a2'))
      add(cx, cz, face, ...m)
      solid(circle(cx, cz, 6), 1); const c = circle(cx, cz, 6.02, 28); c.forEach((p, i) => { rail(p, c[(i + 1) % 28], 0.02, 0.95, false); if (i % 4 === 0) hard.push(box(0.05, 1, 0.05, p[0], 0.5, p[1], IRONS)) })
    }
    // The round pond among the ficus
    {
      const [x, z] = POND
      hard.push(tinted(new THREE.CylinderGeometry(3.9, 3.95, 0.5, 36, 1, true).translate(x, 0.25, z), '#c4b795'), tinted(new THREE.RingGeometry(3.5, 3.95, 36).rotateX(-Math.PI / 2).translate(x, 0.5, z).toNonIndexed(), '#d2c5a6'), tinted(new THREE.CylinderGeometry(3.5, 3.5, 0.3, 36, 1, true).translate(x, 0.35, z), '#5f7066'), cyl(0.3, 0.42, 0.55, x, 0, z, '#b9ab8c', 10))
      const pool = new THREE.CircleGeometry(3.52, 36).rotateX(-Math.PI / 2).translate(x, 0.32, z); wet.push(pool)
      for (let k = 0; k < 6; k++) { const a = k * 1.047; for (let n = 0; n < 5; n++) { const q = (n: number) => [x + Math.cos(a) * n * 0.2, 0.55 + n * 0.62 - n * n * 0.125, z + Math.sin(a) * n * 0.2]; spray.push(bar(q(n), q(n + 1), 0.018, '#fff', 4)) } }
      solid(circle(x, z, 3.95), 0.5)
    }
    // The bandstand: a round floor on concrete, white posts and a ring on top
    {
      const [x, z] = STAND, W = '#eef0f0', m: THREE.BufferGeometry[] = [cyl(4.5, 4.55, 0.95, 0, 0, 0, '#c3a985', 28)], q = (i: number, r = 4.4) => [Math.cos((i / 14) * 6.2832) * r, Math.sin((i / 14) * 6.2832) * r]
      for (let i = 0; i < 14; i++) { const [a, b] = q(i), [c, d] = q(i + 1), t = -Math.atan2(d - b, c - a), l = Math.hypot(c - a, d - b); m.push(box(0.12, 2.75, 0.12, a, 2.3, b, W), box(l + 0.1, 0.2, 0.14, 0, 3.72, 0, W).rotateY(t).translate((a + c) / 2, 0, (b + d) / 2), box(l, 0.07, 0.08, 0, 2.05, 0, W).rotateY(t).translate((a + c) / 2, 0, (b + d) / 2)); for (let k = 1; k < 8; k++) m.push(box(0.09, 1, 0.04, a + ((c - a) * k) / 8, 1.52, b + ((d - b) * k) / 8, W)); if (i % 2 === 0) m.push(bar([a, 3.72, b], [0, 3.95, 0], 0.045, W, 5)) }
      add(x, z, 0, ...m); solid(circle(x, z, 4.6), 1)
    }

    // The smaller monuments
    { // "Por la paz": blocks of rough stone
      const [x, z] = SPOTS[0], m: THREE.BufferGeometry[] = [], r = seeded(9), C = ['#cbc3b2', '#bfb7a6', '#d2cab9']
      for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.2832, k = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); for (const y of [0.18, 0.48]) m.push(tinted(new THREE.IcosahedronGeometry(0.27 + r() * 0.07, 0).rotateY(r() * 3).scale(1, 0.72, 1).translate((Math.cos(a) / k) * 1.35, y, (Math.sin(a) / k) * 1.05), ['#a39d92', '#8d887e', '#b4aea2'][i % 3])) }
      m.push(box(2.7, 0.55, 2.1, 0, 0.28, 0, '#958f84')); let y = 0.6
      for (const [h, w] of [[0.55, 1.3], [0.75, 1.22], [0.72, 1.14], [0.7, 1.06], [0.62, 0.98], [0.55, 0.88]]) { m.push(box(w, h - 0.03, 0.85 - y * 0.05, 0, y + h / 2, 0, C[Math.floor(y * 7) % 3])); y += h }
      for (const s of [-1, 1]) for (const [h, q, d] of [[0.9, 0.6, 0.95], [0.8, 1.45, 0.9], [0.8, 2.25, 0.84]]) m.push(box(0.5, h - 0.03, 0.62, s * d, q + h / 2, -0.12, C[(Math.floor(q * 3) + s + 3) % 3]))
      m.push(box(0.1, 0.85, 0.05, 0, 3.15, 0.36, '#7c7568'), box(0.5, 0.1, 0.05, 0, 3.32, 0.36, '#7c7568'), box(0.78, 0.4, 0.05, 0, 1.75, 0.42, '#ddd8cc'), box(0.6, 0.05, 0.02, 0, 1.77, 0.455, '#5b554a'))
      add(x, z, -2.2, ...m); square(x, z, -2.2, 1.45, 1.15)
    }
    { // The poet Jara Carrillo sits with a book on his knees
      const [x, z] = SPOTS[1], W = '#ded9cc', V = '#d3cdbe'
      add(x, z, -2.55, box(1.75, 0.22, 1.7, 0, 0.11, 0, V), box(1.5, 0.62, 1.45, 0, 0.52, 0, W), box(1.2, 0.45, 1.15, 0, 1.05, 0, V), box(1, 0.75, 0.6, 0, 1.6, -0.25, V), box(0.76, 0.24, 0.72, 0, 1.92, 0.12, W), box(0.28, 0.72, 0.26, -0.2, 1.52, 0.42, W), box(0.28, 0.72, 0.26, 0.2, 1.52, 0.42, W), box(0.62, 0.86, 0.36, 0, 2.42, -0.14, W), tinted(new THREE.SphereGeometry(0.36, 10, 6).scale(1.02, 0.5, 0.62).translate(0, 2.84, -0.14), W), bar([-0.36, 2.78, -0.12], [-0.4, 2.25, 0.05], 0.1, W), bar([-0.4, 2.25, 0.05], [-0.08, 2.1, 0.36], 0.09, W), bar([0.36, 2.78, -0.12], [0.42, 2.02, 0.16], 0.1, W), cyl(0.085, 0.1, 0.14, 0, 2.94, -0.12, W, 7), tinted(new THREE.SphereGeometry(0.165, 10, 8).scale(0.9, 1.22, 1).translate(0, 3.2, -0.09), W), box(0.34, 0.06, 0.26, 0, 2.1, 0.36, V), ...[-0.42, -0.26, -0.1, 0.06, 0.22, 0.38].map(q => box(0.1, 0.13, 0.02, q, 0.42, 0.735, '#3a3835')), ...[-0.22, -0.08, 0.06, 0.2].map(q => box(0.07, 0.09, 0.02, q, 0.68, 0.735, '#3a3835')))
      square(x, z, -2.55, 0.9, 0.86)
    }
    const bust = (y: number, c: string, k = 1) => [tinted(new THREE.SphereGeometry(0.17 * k, 10, 8).scale(0.92, 1.22, 1).translate(0, y + 0.52 * k, 0.02), c), cyl(0.08 * k, 0.11 * k, 0.16 * k, 0, y + 0.24 * k, 0, c, 8)]
    { // Selgas: a tall white foot with a garland
      const [x, z] = SPOTS[2], W = '#e8e5da'
      add(x, z, -1.35, box(0.95, 0.2, 0.95, 0, 0.1, 0, W), tinted(new THREE.CylinderGeometry(0.42, 0.56, 1.95, 4, 1).rotateY(Math.PI / 4).translate(0, 1.15, 0), W), box(0.72, 0.12, 0.72, 0, 2.16, 0, W), box(0.84, 0.16, 0.84, 0, 2.3, 0, W), box(0.62, 0.5, 0.36, 0, 2.63, -0.02, '#5a5147'), ...bust(2.72, '#5a5147', 1.05), tinted(new THREE.TorusGeometry(0.3, 0.05, 5, 14, Math.PI).rotateZ(Math.PI).translate(0, 1.86, 0.36), '#4b4338'), box(0.08, 0.34, 0.05, 0, 1.45, 0.4, '#4b4338'), box(0.36, 0.05, 0.02, 0, 1.98, 0.34, '#4b4338'))
      square(x, z, -1.35, 0.48, 0.48)
    }
    { // Garrigós, and the Nazareno Colorao with his pointed hood and staff
      const [x, z] = SPOTS[3], [u, v] = SPOTS[4], B = '#737a6c', S = '#d9c8a4'
      add(x, z, 2.9, box(0.46, 1.5, 0.46, 0, 0.75, 0, S), box(0.36, 0.06, 0.36, 0, 1.53, 0, '#e8e4da'), ...bust(1.4, '#4c5148', 1.1), ...[0.62, 0.5, 0.38].map(y => box(0.3, 0.04, 0.02, 0, y, 0.235, '#4a443a'))); square(x, z, 2.9, 0.25, 0.25)
      add(u, v, 0.9, box(1.2, 1, 1.2, 0, 0.5, 0, '#c99a84'), box(0.86, 0.6, 0.03, 0, 0.52, 0.61, '#6d7f75'), box(0.15, 0.55, 0.18, -0.14, 1.27, 0, B), box(0.15, 0.55, 0.18, 0.14, 1.27, 0.08, B), tinted(new THREE.CylinderGeometry(0.2, 0.5, 0.55, 12).translate(0, 1.76, 0), B), cyl(0.24, 0.2, 0.55, 0, 2, 0, B, 9), tinted(new THREE.SphereGeometry(0.15, 9, 7).translate(0, 2.7, 0.02), B), tinted(new THREE.ConeGeometry(0.17, 0.75, 9).translate(0, 3.14, -0.02), B), bar([-0.24, 2.5, 0], [-0.42, 2.1, 0.1], 0.07, B), bar([-0.42, 2.1, 0.1], [-0.05, 2.0, 0.3], 0.06, B), bar([0.24, 2.5, 0], [0.42, 2.4, 0.22], 0.07, B), bar([0.4, 1, 0.26], [0.44, 2.75, 0.22], 0.03, '#4a5f54')); square(u, v, 0.9, 0.62, 0.62)
    }

    // Benches of wood on the sand beside the walks
    const wood = ['#94694a', '#8a6043', '#9d7252'], red = ['#8f4a34', '#99523a', '#84442f']
    const bench = (x: number, z: number, a: number, t = wood) => {
      const g: THREE.BufferGeometry[] = []; for (let i = 0; i < 4; i++) g.push(box(1.9, 0.035, 0.1, 0, 0.44, 0.06 + i * 0.12, t[i % 3])); for (let i = 0; i < 13; i++) g.push(box(0.055, 0.42, 0.025, -0.84 + i * 0.14, 0.72, -0.06, t[i % 3])); g.push(box(1.9, 0.08, 0.05, 0, 0.96, -0.06, t[1]))
      for (const s of [-0.95, 0.95]) g.push(box(0.07, 0.98, 0.07, s, 0.49, -0.06, t[0]), box(0.07, 0.64, 0.07, s, 0.32, 0.46, t[0]), box(0.07, 0.05, 0.56, s, 0.65, 0.2, t[2]))
      add(x, z, a, ...g); square(x + Math.sin(a) * 0.2, z + Math.cos(a) * 0.2, a, 1, 0.34)
    }
    for (const q of gardenSeats(city)) bench(q.x, q.z, q.a, q.red ? red : wood)

    // Rose beds with a low rail
    for (const b of ROSES.slice(0, 1)) { b.forEach((p, i) => { const q = b[(i + 1) % b.length]; rail(p, q, 0.02, 0.8, false); hard.push(box(0.05, 0.86, 0.05, p[0], 0.43, p[1], IRONS)) }); solid(b, 0.8) }

    // The playground: swings, a slide and small horses on springs
    {
      const B = '#2f6fb0', R = '#cc3f36', Y = '#e8b92f', S = '#aab0b2', chain = '#5c6265', x = -112.4, z = 429.6, a = -0.26, m: THREE.BufferGeometry[] = []
      for (const s of [-1.9, 1.9]) m.push(bar([s, 2.5, 0], [s, 0, 0.95], 0.05, S), bar([s, 2.5, 0], [s, 0, -0.95], 0.05, S)); m.push(bar([-1.9, 2.5, 0], [1.9, 2.5, 0], 0.055, S))
      for (const s of [-0.85, 0.85]) { for (const k of [-0.22, 0.22]) m.push(bar([s + k, 2.48, 0], [s + k, 0.52, 0.12 * s], 0.012, chain, 4)); m.push(box(0.5, 0.04, 0.2, s, 0.5, 0.12 * s, R)) }
      add(x, z, a, ...m); for (const s of [-1.9, 1.9]) square(x + Math.cos(a) * s, z - Math.sin(a) * s, a, 0.08, 0.95)
      const t: THREE.BufferGeometry[] = [box(1.3, 0.08, 1.3, 0, 1.3, 0, '#8d6b45'), tinted(new THREE.ConeGeometry(1.15, 0.8, 4).rotateY(Math.PI / 4).translate(0, 3.1, 0), R)]
      for (const u of [-0.6, 0.6]) for (const v of [-0.6, 0.6]) t.push(box(0.1, 2.7, 0.1, u, 1.35, v, B)); for (const u of [-0.6, 0.6]) t.push(box(0.05, 0.6, 1.1, u, 1.65, 0, Y)); for (let k = 0; k < 4; k++) t.push(box(1, 0.05, 0.12, 0, 0.3 + k * 0.3, -0.95 + k * 0.08, Y))
      for (const s of [-0.28, 0.28]) t.push(bar([s, 1.45, 0.65], [s, 0.3, 2.7], 0.045, R)); t.push(tinted(new THREE.BoxGeometry(0.56, 0.03, 2.42).rotateX(0.51).translate(0, 0.8, 1.68), S))
      add(-104.6, 426.6, 2.5, ...t); square(-104.6, 426.6, 2.5, 0.75, 1); square(-104.6 + Math.sin(2.5) * 1.75, 426.6 + Math.cos(2.5) * 1.75, 2.5, 0.35, 0.95)
      for (const [u, v, c] of [[-107.8, 431.4, Y], [-116, 432.6, B]] as [number, number, string][]) { add(u, v, u, cyl(0.12, 0.12, 0.4, 0, 0, 0, '#4a4f52', 8), box(0.3, 0.42, 0.85, 0, 0.62, 0, c), box(0.24, 0.42, 0.26, 0, 0.98, 0.36, c), box(0.5, 0.05, 0.05, 0, 0.95, 0.26, R)); world.addPost(u, v, 0.4) }
    }
    // The kiosk with a red roof beside the gate to the church
    add(-126.7, 436, -0.24, box(3.4, 2.6, 2.5, 0, 1.3, 0, '#e6dcc6'), box(3.44, 0.7, 2.54, 0, 0.35, 0, '#a5523f'), box(4, 0.12, 3.1, 0, 2.64, 0, '#b5533e'), tinted(new THREE.ConeGeometry(2.5, 0.9, 4).rotateY(Math.PI / 4).scale(1.13, 1, 0.88).translate(0, 3.12, 0), '#bd5b44'), box(2.2, 1, 0.05, 0, 1.75, 1.27, '#8a9397'), box(2.4, 0.08, 0.5, 0, 1.18, 1.42, '#d8d2c4')); square(-126.7, 436, -0.24, 1.75, 1.3)

    const flat = (l: THREE.BufferGeometry[]) => join(l.map(g => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q }))
    const stone = new THREE.Mesh(flat(hard), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); stone.castShadow = stone.receiveShadow = true
    const iron = new THREE.BufferGeometry(); iron.setAttribute('position', new THREE.Float32BufferAttribute(net.pos, 3)); iron.setAttribute('normal', new THREE.Float32BufferAttribute(net.nor, 3)); iron.setAttribute('uv', new THREE.Float32BufferAttribute(net.uv, 2))
    const fence = new THREE.Mesh(iron, railings()); fence.receiveShadow = true
    const glow = new THREE.MeshLambertMaterial({ color: '#8fdcdc' }) // clear water over light tiles, with lamps at night
    glow.onBeforeCompile = s => { s.uniforms.night = dark.night; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float night;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.16, 0.42, 0.45) * night;') }
    const water = new THREE.Mesh(flat(wet), glow); water.receiveShadow = true
    this.jets = new THREE.MeshBasicMaterial({ color: '#f2fbfd', transparent: true, opacity: 0.42, depthWrite: false })
    const arcs = new THREE.Mesh(flat(spray), this.jets)
    for (const m of [stone, fence, water, arcs]) { m.matrixAutoUpdate = false; this.group.add(m) }
   
  }
  draw(eye: THREE.Vector3, time: number) {
    this.group.visible = Math.hypot(eye.x + 115, eye.z - 365) < 330
    if (this.group.visible) this.jets.opacity = (0.4 + Math.sin(time * 9) * 0.05 + Math.sin(time * 23) * 0.04) * (1 - dark.night.value * 0.45)
  }
}
