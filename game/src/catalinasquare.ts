import * as THREE from 'three'
import type { City } from './city'
import { seeded } from './city'
import type { Collision } from './collision'
import { bar, cyl } from './gardens'
import { onCatalina } from './places'
import { box, join, tinted } from './shapes'
import { canopy, type Seat } from './squares'

/**
 * What stands on Plaza de Santa Catalina: the monument to the Immaculate Conception, jacarandas in bloom, bollards along the street, terraces,
 * potted trees and benches in front of the church. Places come from the official aerial photograph, shapes were seen on photographs.
 */
type P2 = [number, number]
export const VIRGIN: P2 = [-377.8, -127]
const JACARANDAS: [number, number, number][] = [[-374.4, -139, 1.12], [-360.2, -138.2, 1.05], [-357.7, -129.4, 0.95], [-393.2, -133.6, 1], [-369.2, -113.6, 0.86]]
export const CATALINA_LAMPS: P2[] = [[-383.3, -122.4], [-383.8, -131.6], [-372.2, -122.6], [-366.6, -138.2], [-359.8, -132.8], [-358.6, -141.4], [-391.5, -122.6], [-379.8, -114.6], [-396.6, -115]]
/** White parasols and the striped tent of the bar in the south. */
const PARASOLS: P2[] = [[-392.2, -129], [-388.4, -118.2], [-392.2, -116.4], [-396.2, -120.6], [-396.2, -127.2]], TENT = { x: -354.6, z: -116.4, a: 0.02, w: 5.1, d: 2.3 }
const POTS: P2[] = [[-358.35, -137.6], [-357.35, -133.6]], BENCHES: [number, number, number][] = [[-360.1, -135.4, -1.33], [-386.8, -131.8, 0.3], [-368.9, -140.6, 0.21]]
/** Slanted black bollards on both sides of the street that crosses the square. */
const EDGE: [P2, P2, number][] = [[[-366.2, -122.1], [-378.4, -133.6], 7], [[-362.1, -126.9], [-376.2, -139.9], 8]]

const inTent = (u: number, v: number): P2 => [TENT.x + Math.cos(TENT.a) * u + Math.sin(TENT.a) * v, TENT.z - Math.sin(TENT.a) * u + Math.cos(TENT.a) * v]
export const catalinaTables = (): Seat[] => [...PARASOLS.map(([x, z], i): Seat => ({ x: x + 0.7, z: z + (i % 2 ? 0.4 : -0.4), a: 0.4 })), ...[-3.6, -1.2, 1.2, 3.6].flatMap(u => [-1.05, 1.05].map(v => { const [x, z] = inTent(u, v); return { x, z, a: TENT.a } }))]

export function plantCatalina(city: City) {
  const own = (city.planted ??= [])
  for (const [x, z, s] of JACARANDAS) own.push(x, z, 23, s, 1, 0)
  for (const [x, z] of POTS) own.push(x, z, 7, 0.72, 0.92, 0.5)
  city.street.benches = city.street.benches.filter(([x, z]) => !onCatalina(x, z))
}

const STONE = '#dccbb0', PALE = '#e6d9c2', SHADE = '#c6b396', BLACK = '#25282b'
export class CatalinaSquare {
  readonly group = new THREE.Group()
  private you = { value: new THREE.Vector3() }
  private small: THREE.Mesh
  constructor(world: Collision) {
    const hard: THREE.BufferGeometry[] = [], tiny: THREE.BufferGeometry[] = [], cloth: THREE.BufferGeometry[] = [], r = seeded(1954)
    const flat = (g: THREE.BufferGeometry) => { const q = g.index ? g.toNonIndexed() : g; if (q.getAttribute('uv')) q.deleteAttribute('uv'); return q }
    const set = (g: THREE.BufferGeometry, x: number, z: number, a = 0, y = 0) => flat(g).applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z))
    const turned = (p: P2[], c: string, n = 24) => tinted(new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n), c)
    const square = (x: number, z: number, a: number, w: number, d: number, h = 0.9) => { const c = Math.cos(a), s = Math.sin(a); world.addRoom([[-w, -d], [w, -d], [w, d], [-w, d]].flatMap(([u, v]) => [x + c * u + s * v, z - s * u + c * v]), h) }
    const sheet = () => { const pos: number[] = [], col: number[] = [], c = new THREE.Color(); return { quad: (p: number[][], k: string, dim = 1) => { c.set(k); for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...p[i]); col.push(c.r * dim, c.g * dim, c.b * dim) } }, done: () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g } } }

    // ---- the monument
    {
      const [x, z] = VIRGIN, A = 0.24, g: THREE.BufferGeometry[] = [], tier = (w0: number, w1: number, y0: number, y1: number, c: string, n = 4) => tinted(new THREE.CylinderGeometry(w1 * (n === 4 ? 1.4142 : 1.082), w0 * (n === 4 ? 1.4142 : 1.082), y1 - y0, n, 1).rotateY(n === 4 ? Math.PI / 4 : Math.PI / 8).translate(0, (y0 + y1) / 2, 0), c)
      g.push(tier(3.35, 3.3, 0, 0.62, '#b7a78d', 8), tier(3.4, 3.4, 0.62, 0.7, '#c4b49a', 8), tier(2.75, 2.7, 0.7, 1, STONE, 8), tier(2.35, 2.3, 1, 1.3, PALE, 8))
      for (let i = 0; i < 4; i++) { const t = (i * Math.PI) / 2; g.push(set(box(1.5, 1.15, 1.2, 0, 1.25, 2.05, STONE), 0, 0, t), set(box(1.62, 0.12, 1.3, 0, 1.86, 2.05, PALE), 0, 0, t)) }
      for (let i = 0; i < 4; i++) { // blocks at the corners with big scrolls on them
        const t = (i * Math.PI) / 2 + Math.PI / 4; g.push(set(box(1.05, 1.1, 1.05, 0, 1.2, 2.45, PALE), 0, 0, t), set(box(0.8, 0.5, 0.7, 0, 1.95, 2.3, STONE), 0, 0, t))
        for (const [y, o, q] of [[2.45, 2.05, 0.42], [3.95, 1.72, 0.3]]) g.push(set(tinted(new THREE.CylinderGeometry(q, q, 0.62, 14).rotateZ(Math.PI / 2).translate(0, y, o), PALE), 0, 0, t), set(tinted(new THREE.CylinderGeometry(q * 0.45, q * 0.45, 0.7, 10).rotateZ(Math.PI / 2).translate(0, y, o), SHADE), 0, 0, t)); g.push(set(tinted(new THREE.BoxGeometry(0.5, 1.7, 0.34).rotateX(0.2).translate(0, 3.2, 1.8), STONE), 0, 0, t))
      }
      g.push(tier(1.62, 1.28, 1.7, 4.55, STONE), tier(1.5, 1.62, 4.55, 4.75, PALE), tier(1.62, 1.62, 4.75, 4.9, PALE), tier(1.2, 1.12, 4.9, 5.1, SHADE), tier(0.98, 0.9, 5.1, 6.85, STONE), tier(1, 1.18, 6.85, 7, PALE), tier(1.18, 1.18, 7, 7.12, PALE), tier(0.72, 0.62, 7.12, 7.4, SHADE), tier(0.56, 0.43, 7.4, 11.5, '#e2cdaa'), tier(0.5, 0.5, 11.5, 11.62, PALE, 8), tier(0.44, 0.44, 11.62, 11.95, STONE, 8), tier(0.5, 0.78, 11.95, 12.2, PALE, 8), tier(0.8, 0.8, 12.2, 12.34, PALE, 8))
      for (let i = 0; i < 4; i++) { const t = (i * Math.PI) / 2; g.push(set(tinted(new THREE.BoxGeometry(0.66, 1.05, 0.08).rotateX(-0.12).translate(0, 3.35, 1.46), '#efebe0'), 0, 0, t), set(tinted(new THREE.BoxGeometry(0.5, 0.8, 0.05).translate(0, 6, 0.96), '#ece7da'), 0, 0, t)); for (let k = 0; k < 5; k++) tiny.push(set(set(tinted(new THREE.BoxGeometry(0.46, 0.03, 0.02).rotateX(-0.12).translate(0, 3.65 - k * 0.14, 1.47 + k * 0.017), '#a89f8c'), 0, 0, t), x, z, A)); for (const s of [-0.34, 0.34]) g.push(set(tinted(new THREE.BoxGeometry(0.05, 3.6, 0.03).translate(s * 0.8, 9.4, 0.5), PALE), 0, 0, t)) }
      // Our Lady on a globe, hands on her breast, with a ring of stars
      const M = '#e9e2d3', ball = (a: number, b: number, c: number, px: number, py: number, pz: number, k = M) => tinted(new THREE.SphereGeometry(1, 14, 10).scale(a, b, c).translate(px, py, pz), k)
      g.push(ball(0.42, 0.34, 0.42, 0, 12.6, 0, '#cfc6b2'), turned([[0.4, 12.8], [0.43, 13], [0.36, 13.6], [0.3, 14.05], [0.33, 14.35], [0.27, 14.6], [0.1, 14.7]], M, 14), ball(0.15, 0.18, 0.16, 0, 14.86, 0.02), ball(0.2, 0.24, 0.2, 0, 14.86, -0.05, '#ded6c4'), ball(0.13, 0.1, 0.1, 0, 14.32, 0.3)); for (const k of [-1, 1]) g.push(tinted(new THREE.CylinderGeometry(0.075, 0.09, 0.5, 8).rotateZ(k * 0.75).rotateX(-0.6).translate(k * 0.2, 14.25, 0.17), M)); for (let i = 0; i < 9; i++) { const a = i * 2.4; g.push(tinted(new THREE.CylinderGeometry(0.02, 0.045, 1.2, 5).translate(Math.cos(a) * 0.36, 13.35, Math.sin(a) * 0.36), i % 2 ? '#d8cfbc' : '#f1ebdf')) }
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; g.push(ball(0.045, 0.045, 0.03, Math.cos(a) * 0.38, 14.95 + Math.sin(a) * 0.38, -0.05, '#c9a44c')) } g.push(tinted(new THREE.TorusGeometry(0.38, 0.012, 5, 24).translate(0, 14.95, -0.05), '#a98a40'))
      for (const q of g) hard.push(set(q, x, z, A)); world.addRoom(Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 6.2832 + Math.PI / 8 + A; return [x + Math.sin(a) * 3.65, z + Math.cos(a) * 3.65] }).flat(), 0.7); world.addRoom(Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 6.2832; return [x + Math.sin(a) * 2.3, z + Math.cos(a) * 2.3] }).flat(), 4)
    }
    // ---- bollards, cut at a slant
    for (const [p, q, n] of EDGE) for (let i = 0; i < n; i++) { const x = p[0] + ((q[0] - p[0]) * i) / (n - 1), z = p[1] + ((q[1] - p[1]) * i) / (n - 1); if (Math.hypot(x - VIRGIN[0], z - VIRGIN[1]) < 4.2) continue; hard.push(set(cyl(0.07, 0.08, 0.86, 0, 0, 0, BLACK, 10), x, z), set(tinted(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 12).rotateX(0.6).translate(0, 0.88, 0), '#3b3f43'), x, z, 0.8)); world.addPost(x, z, 0.09) }
    // ---- terraces
    for (const [i, [x, z]] of PARASOLS.entries()) {
      const c = sheet(), h = 1.55, low = 2.4, top = 3.05, a = 0.25 + i * 0.03, k = ['#f1eee6', '#ebe7dc', '#f3f1ea'][i % 3]
      for (let s = 0; s < 4; s++) { const t = (s * Math.PI) / 2, p = (u: number, y: number, v: number) => [u * Math.cos(t) + v * Math.sin(t), y, -u * Math.sin(t) + v * Math.cos(t)]; c.quad([p(-h, low, h), p(h, low, h), p(0.02, top, 0.02), p(-0.02, top, 0.02)], k, 0.98); c.quad([p(-h, low - 0.2, h), p(h, low - 0.2, h), p(h, low, h), p(-h, low, h)], k, 0.9) }
      cloth.push(set(c.done(), x, z, a)); hard.push(set(cyl(0.03, 0.035, 3.05, 0, 0, 0, '#8d8f90', 8), x, z), set(box(0.6, 0.07, 0.6, 0, 0.035, 0, '#7b7d7e'), x, z, a)); world.addPost(x, z, 0.07)
    }
    { // The tent: red and white stripes over a frame of grey posts
      const { x, z, a, w, d } = TENT, c = sheet(), low = 2.55, high = 3.55, n = 34, R = '#a5303c', W = '#f0e9db'
      for (let i = 0; i < n; i++) { const u0 = -w + (i * w * 2) / n, u1 = u0 + (w * 2) / n, k = i % 2 ? R : W; c.quad([[u0, low, -d], [u1, low, -d], [u1, high, 0], [u0, high, 0]], k); c.quad([[u0, high, 0], [u1, high, 0], [u1, low, d], [u0, low, d]], k); for (const v of [-d, d]) c.quad([[u0, low - 0.34, v], [u1, low - 0.34, v], [u1, low, v], [u0, low, v]], k, 0.92) }
      for (const u of [-w, w]) for (let i = 0; i < 14; i++) { const v0 = -d + (i * d * 2) / 14, v1 = v0 + (d * 2) / 14, y = (v: number) => low + (1 - Math.abs(v) / d) * (high - low); c.quad([[u, low - 0.34, v0], [u, low - 0.34, v1], [u, y(v1), v1], [u, y(v0), v0]], i % 2 ? R : W, 0.95) }
      cloth.push(set(c.done(), x, z, a)); for (const u of [-w + 0.1, 0, w - 0.1]) for (const v of [-d + 0.1, d - 0.1]) { const [px, pz] = inTent(u, v); hard.push(set(box(0.1, low, 0.1, 0, low / 2, 0, '#7f8386'), px, pz, a)); world.addPost(px, pz, 0.08) } hard.push(set(join([flat(bar([-w, high - 0.04, 0], [w, high - 0.04, 0], 0.04, '#7f8386')), flat(bar([-w, low, d - 0.05], [w, low, d - 0.05], 0.035, '#7f8386')), flat(bar([-w, low, 0.05 - d], [w, low, 0.05 - d], 0.035, '#7f8386'))]), x, z, a))
    }
    // ---- pots with round trees beside the church door, and benches
    for (const [x, z] of POTS) { hard.push(set(turned([[0.42, 0], [0.46, 0.05], [0.5, 0.75], [0.5, 0.8], [0.42, 0.8], [0.42, 0.68], [0, 0.68]], '#4b4f52', 20), x, z)); world.addPost(x, z, 0.42) }
    for (const [x, z, a] of BENCHES) {
      const W = ['#7a4a33', '#875339', '#6f432e'], g: THREE.BufferGeometry[] = []; for (let i = 0; i < 4; i++) g.push(box(1.8, 0.035, 0.1, 0, 0.45, -0.17 + i * 0.13, W[i % 3])); for (let i = 0; i < 3; i++) g.push(box(1.8, 0.1, 0.03, 0, 0.62 + i * 0.14, -0.27 - i * 0.02, W[i % 3])); for (const s of [-0.75, 0.75]) g.push(box(0.06, 0.44, 0.42, s, 0.22, 0, BLACK), box(0.05, 0.5, 0.05, s, 0.7, -0.31, BLACK)); for (const q of g) hard.push(set(q, x, z, a)); square(x, z, a, 0.95, 0.33)
    }
    // A few violet flowers lie below the trees
    { const s = sheet(), K = ['#9a7fd0', '#8468bd', '#b09be0']; for (const [x, z, k] of JACARANDAS) for (let i = 0; i < 130; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 3 * k, px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q, t = r() * 3, e = 0.03 + r() * 0.02, p = (j: number) => [px + Math.cos(t + j * 1.571) * e, 0.035, pz + Math.sin(t + j * 1.571) * e]; s.quad([p(3), p(2), p(1), p(0)], K[i % 3]) } tiny.push(flat(s.done())) }

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), stone = new THREE.Mesh(join(hard), mat), roof = new THREE.Mesh(join(cloth), canopy(this.you))
    this.small = new THREE.Mesh(join(tiny), mat); for (const m of [stone, roof]) m.castShadow = m.receiveShadow = true; this.small.receiveShadow = true
    for (const m of [stone, roof, this.small]) { m.matrixAutoUpdate = false; this.group.add(m) }
  }
  draw(eye: THREE.Vector3, you: { x: number; y: number; z: number }) {
    const d = Math.hypot(eye.x - VIRGIN[0], eye.z - VIRGIN[1]); this.group.visible = d < 330; this.small.visible = d < 90; this.you.value.set(you.x, you.y + 1.3, you.z)
  }
}
