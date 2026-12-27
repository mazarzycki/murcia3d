import * as THREE from 'three'
import { seeded, type City } from './city'
import type { Collision } from './collision'
import { bar, cyl } from './gardens'
import { Jets, type Stream } from './jets'
import { box, join, tinted } from './shapes'

/**
 * Glorieta de España, between the town hall and the river: flower beds with two long pools, the round fountain, sago palms and fan palms,
 * the monument to Cardinal Belluga, benches, the hedge towards the street and the big ficus. Beds come from OpenStreetMap, everything else
 * was placed on the official aerial photograph and seen on photographs. The ground is in mapbuilder/glorieta.py. See FACTS.md.
 */
type P2 = [number, number]
/** Metres along the front of the town hall (u, from its middle to the east) and away from it (v). */
const O: P2 = [-151.6, 51.9], TURN = Math.atan2(0.0842, 0.9964), C = Math.cos(TURN), S = Math.sin(TURN)
const uv = (u: number, v: number): P2 => [O[0] + u * C - v * S, O[1] + u * S + v * C], back = (x: number, z: number): P2 => [(x - O[0]) * C + (z - O[1]) * S, (z - O[1]) * C - (x - O[0]) * S]

const WEST: P2[] = [[-211.5, 61.5], [-211.3, 59.7], [-199, 61.1], [-199.9, 68.7], [-212.1, 67.2], [-212, 65.8]]
const POOL: P2[] = [[-191.7, 62.1], [-166.15, 64.55], [-166.85, 71.6], [-192.4, 69.1]], ROUND: P2[] = [[-158.45, 64.9], [-150.05, 65.75], [-150.9, 73.65], [-159.25, 72.8]], EAST: P2[] = [[-142.4, 66.85], [-118.5, 69.3], [-119.25, 76.75], [-143.2, 74.35]]
const FRONTS: P2[][] = [[[-201.6, 50.2], [-178.6, 52.45], [-178.8, 54.75], [-201.85, 52.5]], [[-177.55, 52.7], [-162.2, 54.25], [-161.1, 55.3], [-161.1, 56.45], [-177.8, 54.8]], [[-145.4, 57.4], [-144.4, 56.3], [-143.4, 55.9], [-129.1, 57.6], [-129.5, 58.6], [-131.2, 59.85], [-145.5, 58.2]]]
const CORNERS: P2[][] = [[[-110.15, 63.35], [-101.55, 64.25], [-101.75, 66], [-108.5, 65.3], [-108.9, 69.3], [-110.75, 69.1]], [[-95.6, 65.2], [-87.85, 66], [-88.75, 74.15], [-90.35, 74], [-89.65, 67.5], [-95.8, 66.85]], [[-111.2, 75.75], [-109.55, 75.95], [-110.3, 82.2], [-112, 82]], [[-91, 78.3], [-89.4, 78.45], [-90.2, 85.95], [-91.75, 85.8]]]
const CARDINAL: P2 = [-100.1, 75.6], RING: P2[] = Array.from({ length: 28 }, (_, i): P2 => [CARDINAL[0] + Math.cos((i / 28) * 6.2832) * 4.65, CARDINAL[1] + Math.sin((i / 28) * 6.2832) * 4.65])
export const BEDS = [WEST, POOL, ROUND, EAST, ...FRONTS, ...CORNERS, RING]
const FOUNTAIN: P2 = [-154.7, 69.3], FLAME: P2 = [-153.7, 65.95], POLE: P2 = [-161, 74.1], SPHERE: P2 = [-201.6, 63.4]
/** The long pools: middle and half length, half width of the water. */
const BASINS: { u: number; v: number; long: number }[] = [{ u: -26.2, v: 17.1, long: 9.8 }, { u: 22.4, v: 17.65, long: 9.1 }]
const HALF = 1.05, RIM = 0.38
/** Sago palms: x, z, size. */
const SAGO: [number, number, number][] = [[-188.2, 63.6, 1.15], [-171, 65.2, 1.25], [-188.3, 68, 1.2], [-171.6, 69.9, 1.15], [-180, 69, 0.85], [-157.4, 66.2, 0.95], [-157.8, 71.8, 1.3], [-151.6, 66.9, 0.75], [-138.8, 68.4, 1], [-139, 73.3, 1.1], [-131.2, 69, 1.25], [-132.1, 74.3, 1.3], [-122.6, 70.2, 0.95], [-123.6, 74.9, 1.1], [-103.2, 73.4, 0.7], [-103.4, 77.9, 0.7], [-97.1, 73.2, 0.7], [-97, 78, 0.7]]
const inside = (p: P2[], x: number, z: number) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) on = !on; return on }

/** The square itself: it has its own benches, plants and lamps. */
export const onGlorieta = (x: number, z: number) => x > -213.4 && x < -77 && z > 49 && z < 60 + (x + 213) * 0.12 + 26 && back(x, z)[1] > 0.4 && back(x, z)[1] < 34
/** The two hedges along the street, from west to east. */
const HEDGES: [P2, P2][] = [[[-200.5, 76.8], [-166.8, 80.5]], [[-149, 83.1], [-128.2, 85.2]]]

/** Trees and flowers, before anything else uses the city. */
export function plantGlorieta(city: City) {
  const own = (city.planted ??= []), keep: number[] = [], r = seeded(521), put = (x: number, z: number, kind: number, s: number, tall = 1, y = 0) => own.push(x, z, kind, s, tall, y)
  for (let i = 0; i < city.trees.length; i += 2) {
    const x = city.trees[i], z = city.trees[i + 1]
    if (x > -245 && x < -60 && z > 94 && z < 126) put(x, z, 2, 1.75 + ((i * 3) % 7) * 0.05, 0.86) // the tall trees above the river
    else if (x > -240 && x < -214 && z > 40 && z < 60) { if (x > -233 && z < 60 && !(z > 50 && x < -230)) put(x, z, 9, 0.98) } // the ficus beside Plaza de Martínez Tornel
    else if (!(x > -214 && x < -77 && z > 49 && z < 95)) keep.push(x, z)
  }
  city.trees = keep
  city.street.benches = city.street.benches.filter(([x, z]) => !onGlorieta(x, z))
  put(-108.9, 88.05, 9, 0.84, 1.14); put(-94.9, 88.5, 9, 0.95, 1.08) // two old ficus that look like one
  for (const [x, z, s, t] of [[-198.3, 51.4, 1, 1.02], [-191, 52.3, 0.98, 1.1], [-180.6, 53.5, 1.03, 1], [-174, 54.2, 1, 1.06], [-167.4, 55, 1.05, 0.97], [-136.4, 57.9, 1, 1], [-131.2, 58.3, 1.02, 0.95], [-206.3, 52.2, 1, 1.3]]) put(x, z, 17, s, t)
  for (const [x, z, s, t] of [[-119.6, 60.6, 2.1, 0.96], [-118, 62, 1.7, 1.02]]) put(x, z, 3, s, t) // the dark cypresses beside the palace
  for (const [x, z, s] of [[-212, 74.7, 0.6], [-205.4, 76, 0.64], [-162, 81.6, 0.62], [-152.6, 82.7, 0.62], [-113.6, 71.8, 0.56], [-114, 78.4, 0.58]]) put(x, z, 10, s, 0.92)
  for (const [x, z] of [[-107.6, 64.3], [-103.2, 64.9], [-94.4, 65.9], [-90.2, 66.6], [-89.2, 70.4], [-89.6, 73.2], [-111, 77.4], [-111.3, 80.8], [-90.4, 80], [-90.9, 84.2]]) put(x, z, 18, 0.88 + r() * 0.14, 1, 0.12)
  for (const [x, z, s] of SAGO) put(x, z, 16, s, 1, 0.14)
  for (const [a, b] of HEDGES) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 0.62); for (let i = 0; i <= n; i++) put(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, 4, 0.78, 1.15, 0.36) }

  // Flower beds. Nothing grows in the water, in the monuments, or on the kerbs.
  const free = (x: number, z: number) => {
    const [u, v] = back(x, z)
    return !BASINS.some(b => Math.abs(u - b.u) < b.long + RIM + 0.3 && Math.abs(v - b.v) < HALF + RIM + 0.3) && Math.hypot(x - FOUNTAIN[0], z - FOUNTAIN[1]) > 3.3 && Math.hypot(x - FLAME[0], z - FLAME[1]) > 0.9 && Math.max(Math.abs(x - CARDINAL[0]), Math.abs(z - CARDINAL[1])) > 2.4 && SAGO.every(q => Math.hypot(x - q[0], z - q[1]) > 0.45) && !(x < -209.2 && z > 61 && z < 66.6)
  }
  const sow = (bed: P2[], step: number, what: (x: number, z: number, wave: number) => [kind: number, size: number] | null) => {
    const xs = bed.map(p => p[0]), zs = bed.map(p => p[1])
    for (let i = 0, x = Math.min(...xs); x < Math.max(...xs); x += step * 0.88, i++) for (let z = Math.min(...zs) + (i % 2) * step * 0.5; z < Math.max(...zs); z += step) {
      const a = x + (r() - 0.5) * step * 0.4, b = z + (r() - 0.5) * step * 0.4
      if (![[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]].every(([e, f]) => inside(bed, a + e, b + f)) || !free(a, b)) continue
      const w = what(a, b, Math.sin(a * 0.9 + b * 0.5) * 0.5 + Math.sin(b * 1.3 - a * 0.35) * 0.5); if (w) put(a, b, w[0], w[1] * (0.9 + r() * 0.25), 0.9 + r() * 0.25, 0.13)
    }
  }
  sow(WEST, 0.6, (x, z) => (x + (68 - z) * 0.5 > -201.6 ? [19, 1.05] : [20, 1.05]))
  for (const b of [POOL, EAST]) sow(b, 0.62, (_, z, w) => (w > 0.62 ? [22, 1.05] : [19, 1.12]))
  sow(ROUND, 0.58, (x, z, w) => (w > 0.2 ? [14, 0.95] : [21, 1.05]))
  sow(RING, 0.7, (_, z, w) => (w > 0.75 ? null : w > -0.1 ? [21, 1] : [19, 0.72]))
  for (const b of FRONTS) sow(b, 0.72, (x, _, w) => (w > 0.45 ? [22, 1] : [20, 1]))
  for (const b of CORNERS) sow(b, 0.8, (_, __, w) => (w > 0 ? [14, 0.8] : [4, 0.42]))
}
/** Lamps at the corners of the beds. */
export const GLORIETA_LAMPS: P2[] = [...[[-49.6, 22.4], [-39.9, 21.9], [-26.2, 22.4], [-12.5, 21.9], [3.9, 22.8], [9.6, 22.9], [22.4, 23.2], [35.6, 23.2], [-39.9, 12.6], [-12.4, 12.8], [3.8, 12.8], [9.4, 13.2], [22.4, 13.4], [35.6, 13.7]].map(([u, v]) => uv(u, v)), [-203.6, 59.2], [-107.6, 67.6], [-92, 69.2], [-92.8, 83.6], [-108.6, 83], [-84.6, 63.6], [-85.6, 77.4], [-103.6, 61.2]]
/** Benches: x, z, the way they look, and whether they are the white ones without a back. */
export const GLORIETA_SEATS: [number, number, number, boolean][] = [
  ...[-34.6, -30.4, -22, -17.4].map((u): [number, number, number, boolean] => [...uv(u, 21.95), -TURN, true]), ...[14.4, 18.6, 26.4, 30.8].map((u): [number, number, number, boolean] => [...uv(u, 22.95), -TURN, true]),
  ...[-42.6, -37.2, -28.8, -23.4, -15.6].map((u): [number, number, number, boolean] => [...uv(u, 27.7 + (u + 46.6) * 0.026), Math.PI - TURN, false]), ...[9.4, 15.6, 21.8].map((u): [number, number, number, boolean] => [...uv(u, 29.75 + (u - 5) * 0.014), Math.PI - TURN, false]),
]

export class Glorieta {
  readonly group = new THREE.Group()
  private jets = new Jets()
  private flag: THREE.Mesh
  constructor(world: Collision) {
    const hard: THREE.BufferGeometry[] = [], flow: Stream[] = []
    const flatten = (g: THREE.BufferGeometry) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q }
    const add = (x: number, z: number, a: number, ...g: THREE.BufferGeometry[]) => { hard.push(flatten(join(g.map(flatten))).applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z))) }
    const solid = (p: P2[], h = 0.9) => world.addRoom(p.flat(), h), square = (x: number, z: number, a: number, w: number, d: number, h = 0.9) => { const c = Math.cos(a), s = Math.sin(a); solid([[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]): P2 => [x + c * u + s * v, z - s * u + c * v]), h) }
    const circle = (x: number, z: number, q: number, n = 20): P2[] => Array.from({ length: n }, (_, i): P2 => [x + Math.cos((i / n) * 6.2832) * q, z + Math.sin((i / n) * 6.2832) * q])

    // Beds: earth a little higher than the street, between stones
    const stones = ['#cdb893', '#c2ad88', '#d3c09c', '#bfa983']
    for (const b of BEDS) {
      const turn = b.reduce((n, p, i) => { const q = b[(i + 1) % b.length]; return n + p[0] * q[1] - q[0] * p[1] }, 0) > 0 ? 1 : -1
      hard.push(flatten(tinted(new THREE.ShapeGeometry(new THREE.Shape(b.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, 0.15, 0), '#54443a')))
      const wide: P2[] = []
      b.forEach((p, i) => {
        const q = b[(i + 1) % b.length], o = b[(i + b.length - 1) % b.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l, nx = dz * turn, nz = -dx * turn, l0 = Math.hypot(p[0] - o[0], p[1] - o[1]), mx = ((p[1] - o[1]) / l0) * turn, mz = (-(p[0] - o[0]) / l0) * turn, k = 1 / Math.max(0.35, 1 + nx * mx + nz * mz)
        wide.push([p[0] + (nx + mx) * k * 0.34, p[1] + (nz + mz) * k * 0.34])
        const n = Math.max(1, Math.round(l / 1.25)), a = -Math.atan2(dz, dx)
        for (let j = 0; j < n; j++) { const s = ((j + 0.5) * l) / n; add(p[0] + dx * s + nx * 0.16, p[1] + dz * s + nz * 0.16, a, box(l / n - 0.015, 0.24, 0.32, 0, 0.12, 0, stones[(i * 3 + j * 7) % 4])) }
        if (l > 1) add(p[0] + (nx + mx) * k * 0.16, p[1] + (nz + mz) * k * 0.16, a, box(0.34, 0.24, 0.34, 0, 0.119, 0, stones[i % 4]))
      })
      solid(wide, 0.5)
    }

    // The two long pools, with water that jumps in from both sides
    const T = '#d2be98', wet: THREE.BufferGeometry[] = []
    for (const b of BASINS) {
      const [x, z] = uv(b.u, b.v), l = b.long * 2, w = HALF * 2
      add(x, z, -TURN, box(l + RIM * 2, 0.62, RIM, 0, 0.31, HALF + RIM / 2, T), box(l + RIM * 2, 0.62, RIM, 0, 0.31, -HALF - RIM / 2, T), box(RIM, 0.62, w, b.long + RIM / 2, 0.31, 0, '#c9b48d'), box(RIM, 0.62, w, -b.long - RIM / 2, 0.31, 0, '#c9b48d'),
        box(l + RIM * 2 + 0.1, 0.07, RIM + 0.1, 0, 0.65, HALF + RIM / 2, '#dfcdaa'), box(l + RIM * 2 + 0.1, 0.07, RIM + 0.1, 0, 0.65, -HALF - RIM / 2, '#dfcdaa'), box(RIM + 0.1, 0.07, w, b.long + RIM / 2, 0.65, 0, '#dfcdaa'), box(RIM + 0.1, 0.07, w, -b.long - RIM / 2, 0.65, 0, '#dfcdaa'))
      wet.push(new THREE.PlaneGeometry(l, w).rotateX(-Math.PI / 2).rotateY(-TURN).translate(x, 0.5, z))
      const n = Math.round(l / 0.95)
      for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const u = b.u - b.long + ((i + (s > 0 ? 0.3 : 0.7)) * l) / n, [px, pz] = uv(u, b.v + s * (HALF - 0.06)), v = -s * 1.95; flow.push({ x: px, y: 0.62, z: pz, vx: -S * v, vy: 3.7, vz: C * v, end: 0.5, wide: 0.018, more: 0.035 }); add(px, pz, 0, cyl(0.02, 0.03, 0.14, 0, 0.5, 0, '#3b3a36', 5)) }
    }

    // The round fountain
    {
      const [x, z] = FOUNTAIN, R = 2.95
      hard.push(flatten(tinted(new THREE.CylinderGeometry(R, R + 0.05, 0.62, 40, 1, true).translate(x, 0.31, z), '#b99a78')), flatten(tinted(new THREE.CylinderGeometry(R - 0.5, R - 0.5, 0.4, 40, 1, true).translate(x, 0.44, z), '#d9d2c0')), flatten(tinted(new THREE.TorusGeometry(R - 0.25, 0.25, 6, 40).rotateX(Math.PI / 2).scale(1, 0.42, 1).translate(x, 0.62, z), '#c4a784')))
      for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.2832; add(x + Math.cos(a) * (R - 0.52), z + Math.sin(a) * (R - 0.52), -a, box(0.02, 0.06, 0.2, 0, 0.56, 0, i % 2 ? '#4c4a48' : '#e4dccb')) } // tiles along the edge
      wet.push(new THREE.CircleGeometry(R - 0.5, 40).rotateX(-Math.PI / 2).translate(x, 0.45, z))
      const up = (q: number, a: number, h: number, w: number) => { const px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q, v = Math.sqrt(2 * 9.81 * h); flow.push({ x: px, y: 0.5, z: pz, vx: Math.cos(a) * 0.12, vy: v, vz: Math.sin(a) * 0.12, end: 0.46, wide: w, more: 0.13 }); add(px, pz, 0, cyl(0.03, 0.04, 0.2, 0, 0.42, 0, '#33342f', 6)) }
      for (let i = 0; i < 20; i++) up(1.85, (i / 20) * 6.2832, 0.8 + (i % 2) * 0.18, 0.035)
      for (let i = 0; i < 10; i++) up(1.05, (i / 10) * 6.2832 + 0.2, 1.35, 0.045)
      for (let i = 0; i < 3; i++) up(0.08, i * 2.1, 2.5, 0.07)
      solid(circle(x, z, R, 24), 0.7)
    }
    { // The white foot with a flame of glass behind it
      const [x, z] = FLAME, m = [box(1.05, 0.25, 1.05, 0, 0.25, 0, '#e9e7e1'), tinted(new THREE.CylinderGeometry(0.62, 0.42, 1.35, 4).rotateY(Math.PI / 4).translate(0, 1.05, 0), '#efede8'), box(1, 0.1, 1, 0, 1.76, 0, '#e4e1da')]
      for (let i = 0; i < 4; i++) m.push(tinted(new THREE.ConeGeometry(0.16 - i * 0.02, 0.75 - i * 0.12, 6).rotateZ((i - 1.5) * 0.22).translate((i - 1.5) * 0.12, 2.12 + (i % 2) * 0.12, (i % 2) * 0.08 - 0.04), ['#d6452a', '#e8742c', '#c93a26', '#ef9a3a'][i]))
      add(x, z, -TURN, ...m)
    }
    { // The tall flagpole on its block of concrete
      const [x, z] = POLE
      add(x, z, 0, cyl(0.72, 0.78, 0.85, 0, 0, 0, '#dedbd3', 24), cyl(0.05, 0.1, 13.4, 0, 0.85, 0, '#eceae5', 10), tinted(new THREE.SphereGeometry(0.11, 10, 8).translate(0, 14.32, 0), '#d8c48a'))
      solid(circle(x, z, 0.78, 12), 0.9)
      const pos: number[] = [], col: number[] = [], N = 14, M = 10, red = new THREE.Color('#c3122a'), gold = new THREE.Color('#f0b92a')
      const at = (i: number, j: number) => { const u = i / N, v = j / M, fold = Math.sin(u * 9 + v * 2.2) * 0.16 * u; return [x + 0.06 + u * (0.95 + v * 0.18), 14 - v * 2.5 - u * (1.75 + 0.3 * Math.sin(u * 5)), z + fold] }
      for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const c = j < 2.5 || j >= 7.5 ? red : gold; for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { pos.push(...at(i + a, j + b)); col.push(c.r, c.g, c.b) } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals()
      this.flag = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); this.flag.castShadow = true
    }
    { // A globe of bronze rings in the western bed
      const [x, z] = SPHERE, B = '#77837b', y = 1.42, m: THREE.BufferGeometry[] = [cyl(0.12, 0.3, 0.3, 0, 0.1, 0, B, 8), bar([-0.35, y - 1.15, -0.25], [0.35, y + 1.15, 0.25], 0.035, B)]
      for (const [q, w, a, b] of [[1.12, 0.055, 0.3, 0], [1.12, 0.05, 1.5, 0.5], [1.1, 0.05, 0.9, 1.4], [1.08, 0.04, 2.2, 0.9], [0.66, 0.045, 0.6, 2.1], [0.6, 0.04, 1.7, 1.1], [0.42, 0.035, 0.2, 0.7]]) m.push(tinted(new THREE.TorusGeometry(q, w, 5, 30).scale(1, 1, 1.8).rotateX(a).rotateY(b).translate(q < 1 ? Math.sin(a * 5) * 0.3 : 0, y + (q < 1 ? Math.cos(b * 4) * 0.28 : 0), 0), B))
      for (const [u, v, w] of [[0.3, 0.2, 0.1], [-0.35, -0.3, 0.2], [0.15, -0.5, -0.3]]) m.push(box(0.4, 0.34, 0.03, u, y + v, w, '#6b766f').rotateY(u))
      add(x, z, 0.4, ...m)
    }
    { // The low fountain at the western end, between two pillars
      const x = -212.7, z = 63.6, W = '#d9c8a4', D = '#c7b48e', m: THREE.BufferGeometry[] = [box(0.5, 1.25, 4.6, 0, 0.62, 0, W), box(0.62, 0.12, 4.7, 0, 1.3, 0, D), box(0.06, 0.62, 3, 0.26, 0.72, 0, '#cbb993')]
      for (const s of [-1, 1]) m.push(box(1, 2.5, 1.05, 0, 1.25, s * 2.75, W), box(1.16, 0.3, 1.2, 0, 0.15, s * 2.75, D), box(1.2, 0.16, 1.25, 0, 2.55, s * 2.75, D), tinted(new THREE.CylinderGeometry(0.66, 0.66, 1.05, 14, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).scale(0.85, 0.55, 1).translate(0, 2.63, s * 2.75), W), box(0.42, 0.3, 0.42, 0, 3.08, s * 2.75, D), tinted(new THREE.CylinderGeometry(0.04, 0.2, 0.8, 4).rotateY(Math.PI / 4).translate(0, 3.6, s * 2.75), W), tinted(new THREE.SphereGeometry(0.1, 8, 6).translate(0, 4.04, s * 2.75), W))
      m.push(tinted(new THREE.SphereGeometry(0.34, 10, 7).scale(0.6, 0.8, 1.5).translate(0.32, 0.74, 0), '#e6e0d4'), box(1.6, 0.5, 0.22, 0.95, 0.25, -2.1, D), box(1.6, 0.5, 0.22, 0.95, 0.25, 2.1, D), box(0.24, 0.5, 4.42, 1.85, 0.25, 0, D))
      add(x, z, -TURN - 0.02, ...m); wet.push(new THREE.PlaneGeometry(1.6, 4).rotateX(-Math.PI / 2).rotateY(-TURN).translate(x + 0.95, 0.4, z + 0.08))
      for (const s of [-0.5, 0.5]) flow.push({ x: x + 0.45, y: 0.86, z: z + s, vx: 1.1, vy: 0.5, vz: 0, end: 0.4, wide: 0.03, more: 0.1 })
      square(x, z, -TURN, 0.55, 3.35, 1.3)
    }

    { // Cardinal Belluga, 1968: bronze on a tall foot of grey marble
      const [x, z] = CARDINAL, M = '#a7abae', P = '#c4a89e', L = '#dcdad4', B = '#67796f', D = '#55675f', y = 4.35
      const m = [box(4, 0.22, 4, 0, 0.26, 0, '#b4b6b7'), box(3, 0.85, 3, 0, 0.8, 0, M), box(2.5, 0.12, 2.5, 0, 1.28, 0, L), box(1.75, 0.2, 1.75, 0, 1.42, 0, P), box(1.42, 1.95, 1.42, 0, 2.5, 0, M), box(1.6, 0.12, 1.6, 0, 3.5, 0, P), box(1.46, 0.36, 1.46, 0, 3.72, 0, L), box(1.95, 0.14, 1.95, 0, 3.96, 0, P), box(2.3, 0.2, 2.3, 0, 4.12, 0, '#8f9294'), box(1.6, 0.14, 1.4, 0, 4.28, 0, M), box(0.98, 1.55, 0.04, 0, 2.5, 0.73, '#f0efeb')]
      if (typeof document !== 'undefined') { // the words on the white stone
        const c = document.createElement('canvas'); c.width = 256; c.height = 400; const g = c.getContext('2d')!; g.fillStyle = '#f0efeb'; g.fillRect(0, 0, 256, 400); g.fillStyle = '#4a4d50'; g.textAlign = 'center'; g.font = '600 42px Georgia, serif'
        ;['MURCIA', 'AL', 'CARDENAL', 'BELLUGA'].forEach((t, i) => g.fillText(t, 128, 84 + i * 70, 220)); g.font = '600 32px Georgia, serif'; g.fillText('AÑO 1968', 128, 356)
        const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4
        const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 1.5), new THREE.MeshLambertMaterial({ map })), a = -Math.PI / 2 - TURN; plate.rotation.y = a; plate.position.set(x + Math.sin(a) * 0.756, 2.5, z + Math.cos(a) * 0.756); plate.updateMatrix(); plate.matrixAutoUpdate = false; this.group.add(plate)
      }
      // He sits in a wide cloak, one hand on his knee, the other holding a staff
      m.push(tinted(new THREE.CylinderGeometry(0.5, 0.86, 1, 14).scale(1, 1, 0.85).translate(0, y + 0.5, 0), B), tinted(new THREE.SphereGeometry(0.5, 12, 8).scale(1.15, 0.62, 1.1).translate(0, y + 0.98, 0.3), B), tinted(new THREE.CylinderGeometry(0.44, 0.6, 1, 12).scale(1, 1, 0.75).rotateX(0.12).translate(0, y + 0.5, 0.52), D), tinted(new THREE.CylinderGeometry(0.2, 0.62, 1.05, 14).scale(1.08, 1, 0.8).translate(0, y + 1.62, -0.05), B), tinted(new THREE.CylinderGeometry(0.2, 0.52, 0.5, 14).scale(1.12, 1, 0.9).translate(0, y + 1.95, 0), D), cyl(0.1, 0.12, 0.16, 0, y + 2.12, 0.02, B, 8), tinted(new THREE.SphereGeometry(0.2, 12, 9).scale(0.88, 1.15, 1).translate(0, y + 2.42, 0.05), '#718378'), tinted(new THREE.SphereGeometry(0.205, 12, 6, 0, 6.3, 0, 1.3).translate(0, y + 2.5, 0.02), D), bar([-0.45, y + 1.7, 0.1], [-0.78, y + 1.05, 0.42], 0.13, B, 7), bar([-0.78, y + 1.05, 0.42], [-0.98, y + 0.72, 0.6], 0.08, B, 6), bar([0.45, y + 1.7, 0.1], [0.62, y + 1.3, 0.48], 0.13, B, 7), bar([0.66, y + 0.3, 0.55], [0.6, y + 2.3, 0.42], 0.03, D, 6), box(0.07, 0.22, 0.03, 0, y + 1.72, 0.46, D), box(0.16, 0.05, 0.03, 0, y + 1.75, 0.46, D))
      for (let i = 0; i < 9; i++) { const a = -1.4 + i * 0.35; m.push(bar([Math.sin(a) * 0.5, y + 1, Math.cos(a) * 0.45], [Math.sin(a) * 0.88, y + 0.04, Math.cos(a) * 0.8], 0.05, i % 2 ? D : B, 4)) }
      add(x, z, -Math.PI / 2 - TURN, ...m)
    }

    // The hedges: a low wall below the bushes
    for (const [a, b] of HEDGES) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = -Math.atan2(b[1] - a[1], b[0] - a[0]), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; add(x, z, t, box(l + 0.9, 0.42, 1.05, 0, 0.21, 0, '#c9b994'), box(l + 1, 0.07, 1.15, 0, 0.45, 0, '#d8caa8'), box(l + 0.3, 0.75, 0.82, 0, 0.8, 0, '#3f5a2c')); square(x, z, t, l / 2 + 0.5, 0.58, 1.2) }
    // Benches
    const wood = ['#8a5c3e', '#80543a', '#946646']
    for (const [x, z, a, white] of GLORIETA_SEATS) {
      if (white) add(x, z, a, box(2.3, 0.14, 0.56, 0, 0.45, 0, '#dcd2bd'), box(0.24, 0.34, 0.44, -0.72, 0.21, 0, '#cbbfa8'), box(0.24, 0.34, 0.44, 0.72, 0.21, 0, '#cbbfa8'), box(0.36, 0.07, 0.5, -0.72, 0.035, 0, '#c3b69d'), box(0.36, 0.07, 0.5, 0.72, 0.035, 0, '#c3b69d'))
      else { const g: THREE.BufferGeometry[] = []; for (let i = 0; i < 4; i++) g.push(box(1.9, 0.035, 0.1, 0, 0.44, -0.12 + i * 0.12, wood[i % 3]), box(1.9, 0.1, 0.035, 0, 0.56 + i * 0.12, -0.2 - i * 0.02, wood[(i + 1) % 3])); for (const s of [-0.85, 0.85]) g.push(box(0.06, 0.44, 0.5, s, 0.22, 0.02, '#4a3a33'), box(0.06, 0.62, 0.05, s, 0.7, -0.25, '#4a3a33')); add(x, z, a, ...g) }
      square(x, z, a, white ? 1.17 : 1, 0.32)
    }

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), stone = new THREE.Mesh(join(hard), mat); stone.castShadow = stone.receiveShadow = true
    const water = this.jets.pool(join(wet.map(g => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q })), '#6aa08e'), streams = this.jets.streams(flow)
    for (const m of [stone, this.flag, water, streams]) { m.matrixAutoUpdate = false; this.group.add(m) }
    this.streams = streams
  }
  private streams: THREE.Mesh
  draw(eye: THREE.Vector3, time: number) {
    const d = Math.hypot(eye.x + 150, eye.z - 68)
    this.group.visible = d < 420; if (!this.group.visible) return
    this.streams.visible = d < 230; this.jets.step(time)
  }
}
