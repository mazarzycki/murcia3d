import * as THREE from 'three'
import { seeded, type City } from './city'
import type { Collision } from './collision'
import { bar, cyl } from './gardens'
import { Jets, type Stream } from './jets'
import { box, join, tinted } from './shapes'
import { canopy, type Seat } from './squares'

/**
 * What stands on Plaza de las Flores: the round yellow fountain with its ring of flowers and the bronze girl, the striped terraces, white parasols,
 * flower stalls below the palm, orange trees, old lamps, and the painted hoarding around the empty plot. Places come from the official
 * aerial photograph and OpenStreetMap, shapes were seen on photographs. The ground is in mapbuilder/flores.py. See FACTS.md.
 */
type P2 = [number, number]
export const FLORES_FOUNTAIN: P2 = [-411.8, -91.3]
const RIM = 3.15
/** Where the girl sits on the rim: north-east of the middle. */
const STATUE_AT = -0.98
/** Terraces with a roof: middle, turn, half width and half depth. */
const TENT = { x: -421, z: -95.5, a: 0.2733, w: 4.7, d: 3.7 }, HALL = { x: -411.1, z: -82.5, a: 0.3215, w: 2.9, d: 4.6 }
/** Along the houses in the east, with a free path in front of them. */
const PARASOLS: P2[] = [...[1, 4.35, 7.7, 11.05, 14.4].flatMap(t => [3.5, 6.75].map((o): P2 => [-396.6 + 0.305 * t - 0.952 * o, -97.1 + 0.952 * t + 0.305 * o])), [-400.7, -101.4], [-404.2, -102.6]]
const OPEN: P2[] = [[-413.7, -98.4], [-410.9, -99.3], [-408.2, -100.2]]
/** Flower stalls between the palm and the church, with their backs to it. */
const STALLS: P2[] = [[-408.5, -69.4], [-404, -71.35]], STALL_TURN = 0.409
const ORANGES: [number, number, number][] = [[-420.3, -87.1, 1.72], [-416.9, -86.6, 1.62], [-419.1, -82.6, 1.7], [-415.5, -81.4, 1.78], [-414, -77, 1.66], [-405.4, -89, 1.6], [-403.8, -84.4, 1.7]]
const PALM: P2 = [-406.2, -77.4]
export const FLORES_LAMPS: P2[] = [[-424, -103.4], [-408.4, -105.2], [-406.9, -95.9], [-417.7, -84.3], [-412.4, -74.7], [-401.3, -79.1], [-397.4, -74.8], [-418.6, -63.1], [-427.2, -52.4], [-425.2, -47.4], [-398.6, -99]]
const BENCHES: [number, number, number][] = [[-416.5, -83.9, -1.249], [-415.1, -79.2, -1.249], [-419.9, -84.9, -1.15]]
const POTS: P2[] = [[-410.6, -110], [-406, -111.2], [-415.9, -108.7], [-392.75, -90.6]]
/** Corners of the hoarding, from the glass house to the rosy one. The same as PLOT in mapbuilder/flores.py. */
const FENCE: P2[] = [[-423.3, -77.25], [-422.05, -77.75], [-417, -68.1], [-426.9, -63.05]]

const AREA: P2[] = [[-431, -96], [-427, -105], [-413, -109.5], [-403, -111.5], [-394, -107], [-394.5, -97], [-388.5, -77], [-392, -70], [-414, -61], [-424, -57], [-427, -62.5], [-417, -68], [-424.5, -80]]
/** The square itself: it has its own tables, plants and lamps. */
export const onFlores = (x: number, z: number) => { let on = false; for (let i = 0, j = AREA.length - 1; i < AREA.length; j = i++) if (AREA[i][1] > z !== AREA[j][1] > z && x < ((AREA[j][0] - AREA[i][0]) * (z - AREA[i][1])) / (AREA[j][1] - AREA[i][1]) + AREA[i][0]) on = !on; return on }
/** Trees, before anything else uses the city. */
export function plantFlores(city: City) {
  const own = (city.planted ??= [])
  for (const [x, z, s] of ORANGES) own.push(x, z, 0, s, 0.98, 0)
  own.push(...PALM, 1, 1.35, 1.12, 0)
  const r = seeded(31); for (let i = 0; i < 11; i++) own.push(-425.6 + r() * 6.6 + (i % 3) * 0.6 - 1, -73.6 + r() * 6.4, 6, 0.5 + r() * 0.6, 1, 0)
  city.street.fountains = city.street.fountains.filter(([x, z]) => Math.hypot(x - FLORES_FOUNTAIN[0], z - FLORES_FOUNTAIN[1]) > 5)
  city.street.benches = city.street.benches.filter(([x, z]) => !onFlores(x, z))
}
const inside = (q: { x: number; z: number; a: number }, u: number, v: number): P2 => [q.x + Math.cos(q.a) * u + Math.sin(q.a) * v, q.z - Math.sin(q.a) * u + Math.cos(q.a) * v]
/** Tables on the square. */
export const floresTables = (): Seat[] => [
  ...[-2.95, 0, 2.95].flatMap(u => [-2.3, 0, 2.3].map(v => { const [x, z] = inside(TENT, u, v); return { x, z, a: TENT.a } })),
  ...[-1.4, 1.4].flatMap(u => [-3.4, -1.15, 1.15, 3.4].map(v => { const [x, z] = inside(HALL, u, v); return { x, z, a: HALL.a } })),
  ...[...PARASOLS, ...OPEN].map(([x, z], i) => ({ x: x + 0.75, z: z + (i % 2 ? 0.45 : -0.45), a: 0.3 })),
]

const RED = '#a22c3b', CREAM = '#ece2cd', BLACK = '#2a2d30'

export class FlowerSquare {
  readonly group = new THREE.Group()
  private you = { value: new THREE.Vector3() }
  private jets = new Jets()
  private streams: THREE.Mesh
  private small: THREE.Mesh
  constructor(world: Collision) {
    const hard: THREE.BufferGeometry[] = [], cloth: THREE.BufferGeometry[] = [], wet: THREE.BufferGeometry[] = [], flow: Stream[] = [], glow: THREE.BufferGeometry[] = [], tiny: THREE.BufferGeometry[] = [], r = seeded(77)
    const flatten = (g: THREE.BufferGeometry) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q }
    const set = (g: THREE.BufferGeometry, x: number, z: number, a = 0, y = 0) => flatten(g).applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z))
    const add = (x: number, z: number, a: number, ...g: THREE.BufferGeometry[]) => { for (const q of g) hard.push(set(q, x, z, a)) }
    const lathe = (p: P2[], c: string, n = 44) => tinted(new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n), c)
    const circle = (x: number, z: number, q: number, n = 20) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.2832) * q, z + Math.sin((i / n) * 6.2832) * q]).flat()
    const square = (x: number, z: number, a: number, w: number, d: number, h = 0.9) => { const c = Math.cos(a), s = Math.sin(a); world.addRoom([[-w, -d], [w, -d], [w, d], [-w, d]].flatMap(([u, v]) => [x + c * u + s * v, z - s * u + c * v]), h) }
    /** Free shapes in one colour each: four corners, seen from both sides. */
    const sheet = () => { const pos: number[] = [], col: number[] = [], c = new THREE.Color(); return { quad: (p: number[][], k: string, dim = 1) => { c.set(k); for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...p[i]); col.push(c.r * dim, c.g * dim, c.b * dim) } }, done: () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g } } }

    /** A blossom or a leaf: a small square that leans a little to one side. */
    const petal = (s: ReturnType<typeof sheet>, x: number, y: number, z: number, q: number, t: number, k: string, dim: number, d: () => number) => { const lx = (d() - 0.5) * 0.9, lz = (d() - 0.5) * 0.9, p = (j: number) => { const u = Math.cos(t + j * 1.571) * q, v = Math.sin(t + j * 1.571) * q; return [x + u, y + u * lx + v * lz, z + v] }; s.quad([p(3), p(2), p(1), p(0)], k, dim) }
    /** A bunch of flowers with its leaves. */
    const bunch = (s: ReturnType<typeof sheet>, x: number, y: number, z: number, wide: number, hue: string[], n = 15) => { for (let i = 0; i < n; i++) { const t = i * 2.4, o = Math.sqrt((i + 0.4) / n) * wide; petal(s, x + Math.cos(t) * o, y + (wide - o) * 0.7 + r() * 0.05, z + Math.sin(t) * o, 0.05 + r() * 0.02, t, hue[i % hue.length], 0.85 + r() * 0.25, r); if (i % 2) petal(s, x + Math.cos(t + 1) * o * 1.1, y - 0.07 + r() * 0.04, z + Math.sin(t + 1) * o * 1.1, 0.075, t, ['#4f7d38', '#639246', '#3f6a2c'][i % 3], 0.9, r) } }

    // ---- the fountain: a wide ring with flowers, a drum with a twisted rim, and a small basin on top
    const [fx, fz] = FLORES_FOUNTAIN, SAND = '#eddcb8', YOLK = '#efe09a'
    {
      const tiles = sheet(), T = ['#a5715d', '#9d6a57', '#ad7a64', '#986553']
      for (const [i, [q0, q1]] of ([[3.1, 3.55], [3.55, 4], [4, 4.45]] as P2[]).entries()) for (let j = 0; j < 84; j++) { const a = ((j + (i % 2) * 0.5) / 84) * 6.2832, b = a + 0.0708, p = (q: number, t: number) => [fx + Math.cos(t) * q, 0.022, fz + Math.sin(t) * q]; tiles.quad([p(q0, a), p(q1 - 0.02, a), p(q1 - 0.02, b), p(q0, b)].reverse(), T[(j * 5 + i * 3) % 4]) }
      hard.push(flatten(tiles.done()))
      add(fx, fz, 0, lathe([[RIM + 0.06, 0], [RIM + 0.06, 0.16], [RIM - 0.02, 0.2], [RIM - 0.02, 0.5], [RIM + 0.06, 0.56], [RIM + 0.08, 0.68], [RIM - 0.02, 0.78], [RIM - 0.2, 0.8], [RIM - 0.24, 0.72]], SAND, 56), lathe([[RIM - 0.24, 0.7], [2.36, 0.7]], '#4a3828', 40), lathe([[2.36, 0.7], [2.36, 0.84], [2.28, 0.87], [2.2, 0.84], [2.18, 0.28]], '#efe0b4', 48), lathe([[2.2, 0.3], [0, 0.3]], '#d9c06a', 32),
        lathe([[1.24, 0.3], [1.34, 0.42], [1.34, 0.52], [1.2, 0.62], [1.17, 0.72], [1.24, 0.95], [1.36, 1.1], [1.47, 1.16]], YOLK, 44), lathe([[1.47, 1.16], [1.56, 1.22], [1.56, 1.33], [1.46, 1.38], [1.36, 1.36], [1.36, 1.24], [0.6, 1.24]], '#f3e8b8', 44), lathe([[0.7, 1.24], [0.7, 1.5], [0.8, 1.54], [0.82, 1.62], [0.72, 1.65], [0.66, 1.6], [0.66, 1.52], [0, 1.52]], YOLK, 32), cyl(0.035, 0.05, 0.2, 0, 1.5, 0, '#4a4a46', 6), cyl(0.12, 0.05, 0.05, 0, 1.68, 0, '#4a4a46', 8))
      for (let i = 0; i < 60; i++) { const a = (i / 60) * 6.2832; tiny.push(set(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 5).rotateZ(1.1).translate(1.55, 1.28, 0) && tinted(new THREE.CylinderGeometry(0.036, 0.036, 0.2, 5).rotateX(0.65).translate(1.56, 1.275, 0), '#f1e0a0'), fx, fz, a)) }
      for (const [q, y] of [[2.19, 0.46], [1.37, 1.33], [0.68, 1.6]]) wet.push(new THREE.CircleGeometry(q, 40).rotateX(-Math.PI / 2).translate(fx, y, fz))
      for (let i = 0; i < 74; i++) { const a = (i / 74) * 6.2832 + r() * 0.05, v = 0.16 + r() * 0.16; flow.push({ x: fx + Math.cos(a) * 1.56, y: 1.26, z: fz + Math.sin(a) * 1.56, vx: Math.cos(a) * v, vy: -0.1, vz: Math.sin(a) * v, end: 0.46, wide: 0.016 + r() * 0.02, more: 0.02 }) }
      for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.2832, v = 0.62 + (i % 3) * 0.16; flow.push({ x: fx, y: 1.72, z: fz, vx: Math.cos(a) * v, vy: 2.5 - (i % 3) * 0.25, vz: Math.sin(a) * v, end: 1.6, wide: 0.025, more: 0.16 }) }
      world.addRoom(circle(fx, fz, RIM + 0.1, 28), 0.85)
      // Petunias all around, and leaves between them
      const bed = sheet(), PINK = ['#d3207f', '#e0358f', '#c41a72', '#ea58a4', '#b81468'], LEAF = ['#4d7a35', '#5f8f41', '#3f6a2c']
      for (let i = 0; i < 1900; i++) {
        const a = r() * 6.2832, q = 2.37 + r() * 0.62, x = fx + Math.cos(a) * q, z = fz + Math.sin(a) * q, flower = i > 700, y = flower ? 0.86 + r() * 0.16 : 0.76 + r() * 0.14, t = r() * 3
        if (Math.cos(a - STATUE_AT) > 0.978 && q > 2.65) continue
        petal(bed, x, y, z, flower ? 0.052 + r() * 0.028 : 0.085, t, flower ? PINK[Math.floor(r() * 5)] : LEAF[Math.floor(r() * 3)], 0.8 + r() * 0.35, r)
      }
      hard.push(flatten(bed.done()))
    }

    // ---- La Niña de las Flores: she sits on the rim with a bunch of flowers in her lap and crosses her feet
    {
      const B = '#7b6e60', D = '#665b50', H = '#8a7c6c', ball = (x: number, y: number, z: number, a: number, b: number, c: number, k = B, n = 14) => tinted(new THREE.SphereGeometry(1, n, 10).scale(a, b, c).translate(x, y, z), k)
      /** A limb: thicker at one end, between two points. */
      const limb = (p: number[], q: number[], r0: number, r1: number, k = B) => { const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), g = new THREE.CylinderGeometry(r1, r0, d.length(), 11, 1, true); return tinted(g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2), k) }
      const s = [ball(0, 0.96, 0, 0.24, 0.17, 0.2), tinted(new THREE.CylinderGeometry(0.205, 0.17, 0.4, 16).scale(1.05, 1, 0.68).translate(0, 1.2, -0.01), B), ball(0, 1.39, -0.01, 0.235, 0.11, 0.13), ball(-0.19, 1.37, -0.01, 0.08, 0.085, 0.085), ball(0.19, 1.37, -0.01, 0.08, 0.085, 0.085), limb([0, 1.42, 0], [0, 1.6, 0.015], 0.068, 0.054), ball(0, 1.69, 0.03, 0.092, 0.132, 0.105), ball(0, 1.735, -0.02, 0.11, 0.118, 0.112, D), ball(0, 1.83, -0.03, 0.08, 0.055, 0.08, D), ball(0, 1.68, 0.13, 0.016, 0.032, 0.02, H, 6),
        // the skirt over her knees, bare legs that cross, and wide feet
        ball(0, 0.945, 0.25, 0.255, 0.135, 0.33, H), limb([-0.12, 0.93, 0.2], [-0.115, 0.92, 0.52], 0.125, 0.115, H), limb([0.12, 0.93, 0.2], [0.115, 0.92, 0.52], 0.125, 0.115, H), ball(-0.115, 0.915, 0.53, 0.112, 0.11, 0.1), ball(0.115, 0.915, 0.53, 0.112, 0.11, 0.1),
        limb([-0.115, 0.9, 0.55], [0.015, 0.11, 0.62], 0.092, 0.056), limb([0.115, 0.9, 0.55], [-0.045, 0.14, 0.7], 0.092, 0.056), ball(0.03, 0.06, 0.69, 0.062, 0.055, 0.14), ball(-0.055, 0.085, 0.78, 0.062, 0.055, 0.14)]
      for (const k of [-1, 1]) s.push(limb([k * 0.225, 1.37, 0], [k * 0.29, 1.09, 0.05], 0.068, 0.056), ball(k * 0.29, 1.09, 0.05, 0.058, 0.058, 0.058), limb([k * 0.29, 1.09, 0.05], [k * 0.07, 1.06, 0.33], 0.056, 0.042), ball(k * 0.055, 1.065, 0.36, 0.052, 0.042, 0.07), ball(k * 0.085, 1.27, 0.095, 0.066, 0.075, 0.04))
      for (let i = 0; i < 20; i++) { const a = i * 2.4, q = Math.sqrt(i / 20) * 0.115; s.push(ball(Math.cos(a) * q, 1.16 + (0.115 - q) * 0.6, 0.38 + Math.sin(a) * q, 0.036, 0.03, 0.036, i % 3 ? H : '#9a8a76', 7)) }
      add(fx + Math.cos(STATUE_AT) * (RIM - 0.13), fz + Math.sin(STATUE_AT) * (RIM - 0.13), Math.atan2(Math.cos(STATUE_AT), Math.sin(STATUE_AT)), ...s)
      world.addPost(fx + Math.cos(STATUE_AT) * (RIM + 0.42), fz + Math.sin(STATUE_AT) * (RIM + 0.42), 0.26)
    }

    // ---- terraces
    /** Striped cloth between two lines: from a0-a1 (upper) to b0-b1 (lower). */
    const stripes = (s: ReturnType<typeof sheet>, a0: number[], a1: number[], b0: number[], b1: number[], step = 0.3, one = RED, two = CREAM) => { const l = Math.hypot(b1[0] - b0[0], b1[2] - b0[2]), n = Math.max(1, Math.round(l / step)), at = (p: number[], q: number[], t: number) => p.map((v, i) => v + (q[i] - v) * t); for (let i = 0; i < n; i++) s.quad([at(a0, a1, i / n), at(a0, a1, (i + 1) / n), at(b0, b1, (i + 1) / n), at(b0, b1, i / n)], i % 2 ? two : one) }
    { // Two roofs side by side in the north-west, with their gables towards the square
      const { x, z, a, w, d } = TENT, c = sheet(), low = 2.7, high = 3.75
      for (const m of [-w / 2, w / 2]) {
        const l = m - w / 2, q = m + w / 2
        stripes(c, [m, high, -d], [m, high, d], [l, low, -d], [l, low, d]); stripes(c, [m, high, d], [m, high, -d], [q, low, d], [q, low, -d])
        for (const e of [-d, d]) for (const [p, s] of [[l, m], [m, q]]) { const n = 8, y = (t: number) => (t < m ? low + ((t - l) / (m - l)) * (high - low) : low + ((q - t) / (q - m)) * (high - low)); for (let i = 0; i < n; i++) { const t0 = p + ((s - p) * i) / n, t1 = p + ((s - p) * (i + 1)) / n; c.quad([[t0, low - 0.36, e], [t1, low - 0.36, e], [t1, y(t1), e], [t0, y(t0), e]], i % 2 ? CREAM : RED) } }
        add(x, z, a, box(0.09, 0.09, d * 2, m, high - 0.03, 0, BLACK), ...[-d, d].flatMap(e => [bar([l, low, e], [m, high + 0.02, e], 0.045, BLACK, 5), bar([m, high + 0.02, e], [q, low, e], 0.045, BLACK, 5)]))
      }
      for (const s of [-w, w]) stripes(c, [s, low + 0.02, -d], [s, low + 0.02, d], [s, low - 0.36, -d], [s, low - 0.36, d])
      cloth.push(set(c.done(), x, z, a))
      add(x, z, a, ...[-w, 0, w].flatMap(u => [box(0.08, 0.1, d * 2, u, low - 0.02, 0, BLACK), ...[-d, 0, d].flatMap(v => (u === 0 && v === 0 ? [] : [box(0.13, low, 0.13, u, low / 2, v, BLACK), box(0.34, 0.03, 0.34, u, 0.016, v, '#3b3e41')]))]))
      for (const u of [-w, 0, w]) for (const v of [-d, 0, d]) if (u || v) world.addPost(...inside(TENT, u, v), 0.09)
      // Low grey screens at the corners
      for (const [u, v, l, t] of [[-w + 1.05, d, 1.8, 0], [w - 1.05, d, 1.8, 0], [-w + 1.05, -d, 1.8, 0], [w - 1.05, -d, 1.8, 0]]) { const [px, pz] = inside(TENT, u, v); add(px, pz, a + t, box(l, 0.8, 0.3, 0, 0.4, 0, '#59666b'), box(l + 0.06, 0.05, 0.36, 0, 0.82, 0, '#454f53')); square(px, pz, a, l / 2, 0.16, 0.85) }
      const side = sheet(); stripes(side, [w + 0.05, low + 0.12, -d + 0.4], [w + 0.05, low + 0.12, d - 2], [w + 2.3, 2.25, -d + 0.4], [w + 2.3, 2.25, d - 2], 0.24, '#5e4034', '#c9ad84'); stripes(side, [w + 2.3, 2.25, -d + 0.4], [w + 2.3, 2.25, d - 2], [w + 2.3, 2.02, -d + 0.4], [w + 2.3, 2.02, d - 2], 0.24, '#5e4034', '#c9ad84'); cloth.push(set(side.done(), x, z, a))
      this.sign('Mesón', 'Las Flores', ...inside(TENT, -w / 2, d + 0.03), 3.02, a, 1.7); this.sign('Tapas', 'y vinos', ...inside(TENT, w / 2, d + 0.03), 3.02, a, 1.7)
    }
    { // A flat roof on white posts in the middle, with small lights and leaves below it
      const { x, z, a, w, d } = HALL, c = sheet(), low = 2.55, top = 3.32
      for (const [p, q] of [[[-w, -d], [w, -d]], [[w, -d], [w, d]], [[w, d], [-w, d]], [[-w, d], [-w, -d]]] as [P2, P2][]) { stripes(c, [p[0], top, p[1]], [q[0], top, q[1]], [p[0], low, p[1]], [q[0], low, q[1]], 0.2); const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = -Math.atan2(q[1] - p[1], q[0] - p[0]); add(...inside(HALL, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2), a + t, box(l + 0.1, 0.1, 0.1, 0, top + 0.03, 0, BLACK), box(l, 0.07, 0.07, 0, low - 0.02, 0, '#e6e2d8')) }
      stripes(c, [-w, top, -d], [-w, top, d], [w, top, -d], [w, top, d], 0.2); stripes(c, [-w, top - 0.1, 0], [-w, top - 0.1, d], [-w - 1.5, 2.45, 0], [-w - 1.5, 2.45, d], 0.2); stripes(c, [-w - 1.5, 2.45, 0], [-w - 1.5, 2.45, d], [-w - 1.5, 2.2, 0], [-w - 1.5, 2.2, d], 0.2); cloth.push(set(c.done(), x, z, a))
      for (const u of [-w, w]) for (const v of [-d, -d / 3, d / 3, d]) { add(...inside(HALL, u, v), a, box(0.16, low, 0.16, 0, low / 2, 0, '#e9e6de'), box(0.09, low, 0.2, u < 0 ? 0.07 : -0.07, low / 2, 0, BLACK)); world.addPost(...inside(HALL, u, v), 0.1) }
      const vine = sheet(), G = ['#5b7a3c', '#6d5a3a', '#7d8f4a', '#4a6a34']
      for (let i = 0; i < 420; i++) { const u = (r() * 2 - 1) * (w - 0.2), v = (r() * 2 - 1) * (d - 0.2), y = low - 0.02 + r() * 0.18 + (Math.abs(u) > w - 0.6 ? -0.15 : 0.1), t = r() * 3, s = 0.05 + r() * 0.05, p = (j: number) => [u + Math.cos(t + j * 1.571) * s, y + (j % 2) * 0.04, v + Math.sin(t + j * 1.571) * s]; vine.quad([p(0), p(1), p(2), p(3)], G[i % 4]); if (i % 4 === 0) glow.push(set(tinted(new THREE.OctahedronGeometry(0.022, 0).translate(u, y - 0.07, v), '#ffdf9a'), x, z, a)) }
      tiny.push(set(vine.done(), x, z, a)); this.sign('La Fuente', 'bar', ...inside(HALL, 0.9, -d - 0.03), 2.94, a + Math.PI, 1.3, true)
    }
    for (const [i, [x, z]] of PARASOLS.entries()) { // white parasols, four-sided, on wooden poles
      const c = sheet(), h = 1.52, low = 2.42, top = 3.12, a = 0.31 + ((i * 7) % 5) * 0.02, k = ['#f1eee6', '#ebe7dc', '#f3f1ea'][i % 3]
      for (let s = 0; s < 4; s++) { const t = (s * Math.PI) / 2, p = (u: number, y: number, v: number) => [u * Math.cos(t) + v * Math.sin(t), y, -u * Math.sin(t) + v * Math.cos(t)]; c.quad([p(-h, low, h), p(h, low, h), p(h * 0.5, 2.8, h * 0.5), p(-h * 0.5, 2.8, h * 0.5)], k, 0.97); c.quad([p(-h * 0.5, 2.8, h * 0.5), p(h * 0.5, 2.8, h * 0.5), p(0, top, 0), p(0, top, 0)], k); c.quad([p(-h, low - 0.2, h), p(h, low - 0.2, h), p(h, low, h), p(-h, low, h)], k, 0.92) }
      cloth.push(set(c.done(), x, z, a)); add(x, z, a, cyl(0.032, 0.032, 3.1, 0, 0, 0, '#c2ad8e', 8), box(0.62, 0.07, 0.62, 0, 0.035, 0, '#8f8b82'), cyl(0.05, 0.05, 0.4, 0, 0.05, 0, '#6b6963', 8)); world.addPost(x, z, 0.07)
      for (let s = 0; s < 4; s++) { const t = s * 1.5708 + 0.7854; tiny.push(set(bar([0, 2.3, 0], [Math.cos(t) * 1.3, 2.62, Math.sin(t) * 1.3], 0.012, '#b7a285', 4), x, z, a)) }
    }

    // ---- flower stalls: a dark frame, shelves full of buckets, and a white awning
    const HUES = [['#e23b3b', '#c92a34'], ['#f2c230', '#f7dc6a'], ['#e85a9c', '#f39ac2'], ['#f4f1ea', '#e6e0f0'], ['#8d58c8', '#b48ae0'], ['#ef7f2e', '#f5a35c']], buckets = sheet()
    for (const [n, [x, z]] of STALLS.entries()) {
      const w = 2.05, d = 1.25, K = '#5f6f67'; add(x, z, STALL_TURN, box(w * 2, 2.9, 0.08, 0, 1.45, d, '#cfd3cc'), box(w * 2, 0.45, 0.06, 0, 2.7, -d, K), box(w * 2 + 0.3, 0.12, d * 2 + 0.3, 0, 3, 0, '#eceae2'), ...[-w, w].flatMap(u => [box(0.09, 2.95, 0.09, u, 1.47, -d, K), box(0.09, 2.95, 0.09, u, 1.47, d, K), box(0.05, 1.1, d * 2, u, 0.55, 0, K), box(0.03, 1.8, d * 2, u, 2, 0, '#93a5a6')]), box(w * 2, 0.85, 0.5, 0, 0.42, 0.45, '#8a7a68'), box(w * 2 + 0.05, 0.05, 0.6, 0, 0.87, 0.45, '#a98c68'))
      const c = sheet(); c.quad([[-w - 0.1, 2.92, -d], [w + 0.1, 2.92, -d], [w + 0.1, 2.4, -d - 1.75], [-w - 0.1, 2.4, -d - 1.75]], '#f3f1ea'); c.quad([[-w - 0.1, 2.4, -d - 1.75], [w + 0.1, 2.4, -d - 1.75], [w + 0.1, 2.18, -d - 1.75], [-w - 0.1, 2.18, -d - 1.75]], '#e4e1d6'); cloth.push(set(c.done(), x, z, STALL_TURN)); square(x, z, STALL_TURN, w + 0.05, d + 0.05, 2.9); this.sign('Flores', n ? 'El Jazminero' : 'La Rosa', ...inside({ x, z, a: STALL_TURN }, 0, -d - 0.04), 2.7, STALL_TURN + Math.PI, 0.9, true)
      for (let row = 0; row < 3; row++) for (let i = 0; i < 8; i++) { // buckets on three steps in front of the stall
        const [bx, bz] = inside({ x, z, a: STALL_TURN }, -w + 0.26 + i * 0.51 + (row % 2) * 0.05, -d - 0.3 - row * 0.36), y = 0.62 - row * 0.29, hue = HUES[(i * 5 + row * 2 + n * 3) % 6]
        tiny.push(set(tinted(new THREE.CylinderGeometry(0.13, 0.1, 0.26, 8).translate(0, y + 0.13, 0), ['#7d8a8c', '#3f4a50', '#a7683f'][(i + row) % 3]), bx, bz))
        bunch(buckets, bx, y + 0.42, bz, 0.18, hue)
      }
      add(x, z, STALL_TURN, ...[0, 1].map(k => box(w * 2, 0.6 - k * 0.29, 0.36, 0, 0.3 - k * 0.145, -d - 0.3 - k * 0.36, '#8a7458'))); { const [px, pz] = inside({ x, z, a: STALL_TURN }, 0, -d - 0.68); square(px, pz, STALL_TURN, w, 0.55, 0.7) }
      add(x, z, STALL_TURN, box(w * 2 - 0.1, 0.05, 0.36, 0, 1.6, d - 0.25, '#a98c68')) // a shelf at the back
      for (const [q, y, v] of [[7, 0.9, 0.45], [6, 1.62, d - 0.25]]) for (let i = 0; i < q; i++) { const [px, pz] = inside({ x, z, a: STALL_TURN }, -w + 0.4 + (i * (w * 2 - 0.8)) / (q - 1), v), green = (i + n + q) % 3 === 0; tiny.push(set(tinted(new THREE.CylinderGeometry(0.13, 0.09, 0.22, 8).translate(0, y + 0.11, 0), ['#b5633f', '#d8d3c6', '#7d8a8c'][i % 3]), px, pz)); bunch(buckets, px, y + (green ? 0.42 : 0.34), pz, green ? 0.22 : 0.17, green ? ['#4f7d38', '#639246', '#7ba35a'] : HUES[(i * 2 + q) % 6], green ? 24 : 15) }
    }
    tiny.push(flatten(buckets.done()))

    // ---- red benches below the trees, pots with small trees at the doors
    for (const [x, z, a] of BENCHES) {
      const W = ['#8e3a2c', '#9a4131', '#833527'], g: THREE.BufferGeometry[] = [box(1.75, 0.07, 0.05, 0, 0.98, -0.28, W[0]), box(1.75, 0.09, 0.05, 0, 0.56, -0.24, W[1])]
      for (let i = 0; i < 4; i++) g.push(box(1.7, 0.035, 0.11, 0, 0.46, -0.17 + i * 0.13, W[i % 3])); for (let i = 0; i < 9; i++) g.push(box(0.07, 0.4, 0.025, -0.76 + i * 0.19, 0.77, -0.265, W[i % 3]))
      for (const s of [-0.85, 0.85]) g.push(box(0.07, 1, 0.07, s, 0.5, -0.27, W[2]), box(0.07, 0.68, 0.07, s, 0.34, 0.25, W[2]), box(0.08, 0.05, 0.58, s, 0.69, 0, W[0]))
      add(x, z, a, ...g); square(x, z, a, 0.92, 0.33)
    }
    for (const [x, z] of POTS) { const L = ['#4b7f3a', '#5f9447', '#3c6b30']; add(x, z, 0, lathe([[0.26, 0], [0.34, 0.12], [0.42, 0.42], [0.47, 0.46], [0.47, 0.54], [0.4, 0.55], [0.38, 0.46], [0, 0.46]], '#cf9a6c', 18), cyl(0.03, 0.04, 0.8, 0, 0.45, 0, '#7a6650', 6)); for (let i = 0; i < 46; i++) { const t = r() * 6.28, u = r() * 2 - 1, q = Math.sqrt(1 - u * u); tiny.push(set(tinted(new THREE.IcosahedronGeometry(0.13 * (0.7 + r() * 0.6), 0).scale(1, 0.7, 1), L[i % 3]).translate(Math.cos(t) * q * 0.42, 1.55 + u * 0.42, Math.sin(t) * q * 0.42), x, z)) } world.addPost(x, z, 0.32) }

    // ---- the empty plot: a hoarding with painted landscapes, a tall picture of the sea above it, and steel behind
    {
      const T = 2.5, H = 6, STEEL = '#8f979b'; world.addRail(FENCE.flat(), 3)
      const pic = (() => {
        if (typeof document === 'undefined') return new THREE.MeshLambertMaterial({ color: '#9fb7bd' })
        const c = document.createElement('canvas'); c.width = 1024; c.height = 768; const g = c.getContext('2d')!, d = seeded(9)
        const sky = (y0: number, y1: number, a: string, b: string) => { const f = g.createLinearGradient(0, y0, 0, y1); f.addColorStop(0, a); f.addColorStop(1, b); g.fillStyle = f; g.fillRect(0, y0, 1024, y1 - y0) }, hill = (y: number, h: number, k: string, s: number, end: number) => { g.fillStyle = k; g.beginPath(); g.moveTo(0, end); for (let x = 0; x <= 1024; x += 8) g.lineTo(x, y - (Math.sin(x * 0.0061 * s + s) * 0.5 + Math.sin(x * 0.017 * s) * 0.3 + Math.sin(x * 0.041 * s) * 0.12 + 0.5) * h); g.lineTo(1024, end); g.fill() }
        // The Mar Menor with sails
        sky(0, 170, '#7fb4d8', '#dfeaec'); hill(150, 46, '#9fb0ab', 1, 160); hill(156, 18, '#c9b48c', 2.2, 170); sky(156, 440, '#2f9c94', '#1c7d84'); for (let i = 0; i < 420; i++) { const y = 160 + d() * 276; g.fillStyle = `rgba(${d() < 0.5 ? '255,255,255' : '10,70,80'},${0.05 + d() * 0.12})`; g.fillRect(d() * 1024, y, 10 + ((y - 150) / 276) * 60 * d(), 1 + (y - 150) / 160) }
        for (const [x, y, s] of [[180, 236, 1], [330, 200, 0.6], [560, 262, 1.3], [700, 208, 0.7], [868, 300, 1.7], [96, 330, 1.5], [440, 352, 1.9]]) { g.fillStyle = '#f6f4ee'; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 40 * s); g.lineTo(x + 20 * s, y); g.fill(); g.beginPath(); g.moveTo(x - 3 * s, y); g.lineTo(x - 3 * s, y - 34 * s); g.lineTo(x - 15 * s, y); g.fill(); g.fillStyle = '#b5482f'; g.fillRect(x - 17 * s, y + 1, 40 * s, 5 * s) }
        // The huerta: hills, fields, lemon trees and palms
        sky(440, 640, '#6fa8d6', '#e6e6da'); hill(600, 92, '#8f9c97', 1.4, 660); hill(620, 54, '#a89a72', 2.1, 680); sky(616, 768, '#8fa24e', '#4f7330'); for (let i = 0; i < 26; i++) { g.strokeStyle = i % 2 ? '#7c5f3e' : '#6f8c3c'; g.lineWidth = 3 + i * 0.2; g.beginPath(); g.moveTo(512 + (i - 13) * 16, 622); g.lineTo(512 + (i - 13) * 110, 768); g.stroke() }
        for (let i = 0; i < 38; i++) { const y = 640 + (i / 38) * 100, s = 0.5 + (i / 38) * 1.3, x = d() * 1024; g.fillStyle = '#33591f'; g.beginPath(); g.ellipse(x, y, 26 * s, 21 * s, 0, 0, 7); g.fill(); g.fillStyle = '#4f7d2c'; g.beginPath(); g.ellipse(x - 5 * s, y - 6 * s, 17 * s, 12 * s, 0, 0, 7); g.fill(); g.fillStyle = '#f2d23a'; for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(x + (d() - 0.5) * 42 * s, y + (d() - 0.5) * 30 * s, 2.6 * s, 0, 7); g.fill() } }
        for (const [x, s] of [[120, 1], [300, 0.7], [690, 0.85], [930, 1.1]]) { g.strokeStyle = '#6b5236'; g.lineWidth = 7 * s; g.beginPath(); g.moveTo(x, 690); g.quadraticCurveTo(x + 8, 610, x + 4, 690 - 150 * s); g.stroke(); g.strokeStyle = '#3f6a2c'; g.lineWidth = 5 * s; for (let k = 0; k < 11; k++) { const a = -Math.PI + (k / 10) * Math.PI; g.beginPath(); g.moveTo(x + 4, 690 - 150 * s); g.quadraticCurveTo(x + 4 + Math.cos(a) * 34 * s, 690 - 150 * s + Math.sin(a) * 36 * s - 12, x + 4 + Math.cos(a) * 60 * s, 690 - 150 * s + Math.sin(a) * 24 * s + 18 * s); g.stroke() } }
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return new THREE.MeshLambertMaterial({ map: t })
      })()
      const pos: number[] = [], uv: number[] = [], long = FENCE.slice(1).map((q, i) => Math.hypot(q[0] - FENCE[i][0], q[1] - FENCE[i][1])); let s = 0
      for (const [i, l] of long.entries()) {
        const p = FENCE[i], q = FENCE[i + 1], nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l, u0 = s / 11, u1 = (s + l) / 11
        for (const [y0, y1, v0, v1] of [[0.12, T, 0.004, 0.425], [T + 0.12, H, 0.43, 0.996]]) for (const [e, y, u, v] of [[0, y0, u0, v0], [1, y0, u1, v0], [1, y1, u1, v1], [0, y0, u0, v0], [1, y1, u1, v1], [0, y1, u0, v1]]) { const o = e ? q : p; pos.push(o[0] - nx * 0.02, y, o[1] - nz * 0.02); uv.push(u, v) }
        const n = Math.max(1, Math.round(l / 2.2)), t = -Math.atan2(q[1] - p[1], q[0] - p[0])
        for (let k = 0; k <= n; k++) { const x = p[0] + ((q[0] - p[0]) * k) / n, z = p[1] + ((q[1] - p[1]) * k) / n; add(x, z, t, box(0.08, H, 0.08, 0, H / 2, l > 2 ? 0.09 : 0.02, STEEL)); if (l > 2 && k && k < n && k % 2 === 0) hard.push(flatten(bar([x + nx * 0.1, H - 0.5, z + nz * 0.1], [x + nx * 2.1, 0, z + nz * 2.1], 0.04, STEEL, 5))) }
        for (const y of [T + 0.05, H + 0.02, 0.06]) add((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, t, box(l + 0.06, 0.09, 0.08, 0, y, 0.01, '#d5d8d8')); add((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, t, box(l, H - 0.1, 0.02, 0, H / 2, 0.04, '#a9afb1'))
        s += l
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); pic.side = THREE.DoubleSide
      const m = new THREE.Mesh(g, pic); m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m)
    }

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), stone = new THREE.Mesh(join(hard), mat), roof = new THREE.Mesh(join(cloth), canopy(this.you))
    this.small = new THREE.Mesh(join(tiny), mat); this.small.receiveShadow = true
    for (const m of [stone, roof]) m.castShadow = m.receiveShadow = true
    this.small.add(new THREE.Mesh(join(glow), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })))
    const water = this.jets.pool(join(wet.map(g => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q })), '#b9ab62', 0.7); this.streams = this.jets.streams(flow)
    for (const m of [stone, roof, this.small, water, this.streams]) { m.matrixAutoUpdate = false; this.group.add(m) }
  }
  /** An oval plate, or a plain board, with two lines of text. */
  private sign(one: string, two: string, x: number, z: number, y: number, a: number, wide: number, plain = false) {
    if (typeof document === 'undefined') return
    const c = document.createElement('canvas'); c.width = 256; c.height = plain ? 72 : 128; const g = c.getContext('2d')!
    g.fillStyle = '#a3242f'; g.beginPath(); if (plain) g.rect(0, 0, 256, 72); else g.ellipse(128, 64, 126, 62, 0, 0, 7); g.fill(); g.fillStyle = '#f7f0e2'; g.textAlign = 'center'; g.font = `600 ${plain ? 34 : 44}px Georgia, serif`; g.fillText(one, 128, plain ? 36 : 62, 220); g.font = `italic ${plain ? 22 : 30}px Georgia, serif`; g.fillText(two, 128, plain ? 62 : 98, 200)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
    const m = new THREE.Mesh(new THREE.PlaneGeometry(wide, (wide * c.height) / 256), new THREE.MeshLambertMaterial({ map: t, transparent: !plain, alphaTest: 0.5 })); m.position.set(x, y, z); m.rotation.y = a; m.updateMatrix(); m.matrixAutoUpdate = false; this.group.add(m)
  }
  draw(eye: THREE.Vector3, you: { x: number; y: number; z: number }, time: number) {
    const d = Math.hypot(eye.x + 411, eye.z + 86)
    this.group.visible = d < 330; if (!this.group.visible) return
    this.you.value.set(you.x, you.y + 1.3, you.z); this.streams.visible = d < 170; this.small.visible = d < 130; this.jets.step(time)
  }
}
