import * as THREE from 'three'
import { seeded, type City } from './city'
import type { Collision } from './collision'
import { box, join, tinted } from './shapes'
import { dark } from './textures'

/**
 * What stands on Plaza de Santo Domingo and Plaza de Julián Romea: raised flower beds with benches, the iron pergola around the old ficus,
 * the green kiosks, two monuments and the tall glass lamps in front of the theatre. Places come from the official aerial photograph and
 * OpenStreetMap, shapes were seen on photographs from Wikimedia Commons.
 */
type P2 = [number, number]
const FICUS: P2[] = [[-40.2, -380.1], [-29.7, -394.5], [-49.6, -400.3], [-50.6, -400.1], [-58.6, -390.9], [-58.7, -389.9]]
const BEDS: P2[][] = [[[-88.2, -400], [-89.5, -397.9], [-81.4, -390.1], [-77.6, -399.1], [-87.9, -400.5]], [[-82.5, -386.6], [-91.3, -394.8], [-95.4, -388.8], [-85.4, -379.2]], [[-65.9, -383.1], [-68, -386.8], [-74, -386.6], [-73.9, -382.6]], [[-48.6, -377.9], [-52.8, -380.2], [-57.2, -375.7], [-52, -371.6]], FICUS]
const KIOSKS: [x: number, z: number, a: number][] = [[-84.7, -372.4, 0.55], [-81.6, -365.4, 0.42]]
const RIGHTS: P2 = [-67, -400.2], MASTER: P2 = [-167.4, -325.6]
export const TOWERS: P2[] = [[-214.6, -338.4], [-179.4, -337.9]]
const POTS: P2[] = [[-107.4, -368.9], [-106.2, -375.2], [-57.2, -406.6], [-52.5, -406.3], [-208.6, -356.4], [-203.2, -356.3], [-190.6, -355.9], [-185.2, -355.6], [-95.6, -340.5], [-98.8, -347.8]]

/** The kinds of trees on these squares, see trees.ts: x, z, kind, size, height. */
const OWN: [number, number, number, number, number?, number?][] = [
  [-44.8, -391.6, 9, 1], [-88.4, -387.2, 10, 1], [-84.2, -396.8, 11, 1.05], [-86.8, -398.3, 11, 0.85], [-80.9, -393.6, 11, 0.92], [-86, -381.6, 11, 0.9], [-70.4, -384.9, 2, 0.55], [-53.6, -376.9, 1, 1.5], [-51, -374.6, 1, 0.75],
  ...([[-90.1, -369.8], [-86.2, -359.8], [-68.5, -376.7], [-58.9, -379.2], [-47.1, -371.6], [-50.3, -368.2], [-37.9, -378.8], [-33.3, -376.3], [-28.5, -373.7]] as P2[]).map(([x, z], i): [number, number, number, number] => [x, z, 13, 0.66 + (i % 3) * 0.08]),
  [-72.4, -397.8, 0, 0.75], [-65, -393.5, 0, 0.7], [-216, -329.6, 7, 0.9], [-207.7, -327.7, 7, 0.9], [-201.8, -326.4, 7, 0.9], ...[-172.4, -162.4].map((x): [number, number, number, number] => [x, -320.4, 7, 0.95]), ...[-325.7, -330.7, -335.7].map((z): [number, number, number, number] => [-161.6, z, 7, 1.05]),
]
/** On these two squares the mapped trees get their real kind. */
const mine = (x: number, z: number) => (x > -96 && x < -27 && z > -401.5 && z < -355) || (x > -219 && x < -160 && z > -341 && z < -318)
const beside = (x: number, z: number) => z < -360 && z > -431 && ((x > -230 && x < -218.5) || (x > -176 && x < -161))
/** Before anything else uses the city: the right trees, and earth instead of lawns in the beds. */
export function plantSquares(city: City) {
  const own = (city.planted ??= []), keep: number[] = []
  for (let i = 0; i < city.trees.length; i += 2) {
    const x = city.trees[i], z = city.trees[i + 1]
    if (mine(x, z)) continue
    if (beside(x, z)) { // tall dark ones in the middle rows, young ones beside them
      const tall = (x < -223 && x > -226) || (x > -170 && x < -167)
      if (!tall) own.push(x, z, 2, 0.6 + ((i * 3) % 4) * 0.04, 1, 0)
      else if (Math.round(z / 4.5) % 2) own.push(x, z, 12, 0.86 + ((i * 7) % 5) * 0.07, 1, 0)
    }
    else keep.push(x, z)
  }
  city.trees = keep
  for (const [x, z, kind, s, tall = 1, y = 0] of OWN) own.push(x, z, kind, s, tall, y)
  const r = seeded(5)
  for (const b of BEDS) for (let i = 0, n = b === FICUS ? 16 : 7; i < n; i++) { const k = Math.floor(r() * b.length), m = middle(b), t = b === FICUS ? 0.72 + r() * 0.16 : 0.45 + r() * 0.3, f = r(), p = b[k], q = b[(k + 1) % b.length]; own.push(m[0] + (p[0] + (q[0] - p[0]) * f - m[0]) * t, m[1] + (p[1] + (q[1] - p[1]) * f - m[1]) * t, 4, 0.7 + r() * 0.7, 1 + r() * 0.5, 0.42) }
  for (const s of city.surfaces) if (s.k === 'park') { const [x, z] = middle(Array.from({ length: s.r[0].length / 2 }, (_, i) => [s.r[0][i * 2], s.r[0][i * 2 + 1]])); if (x > -96 && x < -27 && z > -401.5 && z < -370) { s.k = 'pave'; s.m = 'soil' } }
}
export const middle = (p: P2[]): P2 => [p.reduce((n, q) => n + q[0], 0) / p.length, p.reduce((n, q) => n + q[1], 0) / p.length]
/** Both squares have benches and flowers of their own: no others in the middle of them. */
export const ownBenches = (x: number, z: number) => (x > -103 && x < -25 && z > -402 && z < -357) || (x > -236 && x < -158 && z > -357 && z < -324)
/** Generic lamp posts keep away from here. */
export const noLamps = (x: number, z: number) => (x > -237 && x < -158 && z > -358 && z < -322) || [...KIOSKS, RIGHTS].some(([a, b]) => Math.hypot(a - x, b - z) < 5) || (x > -80 && x < -52 && z > -368 && z < -356)

export const cyl = (r1: number, r0: number, h: number, x: number, y: number, z: number, c: string, n = 10) => tinted(new THREE.CylinderGeometry(r1, r0, h, n).translate(x, y + h / 2, z), c)
/** A round bar between two points. */
export function bar(a: number[], b: number[], r: number, c: string, n = 6) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = new THREE.CylinderGeometry(r, r, d.length(), n, 1, true)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
  return tinted(g, c)
}
/** A person of stone or bronze, h high. square: with a block for a head, as some of the figures have. */
export function person(x: number, z: number, y: number, h: number, a: number, c: string, square = false, robe = false, arm = 0) {
  const s = h / 1.75, g: THREE.BufferGeometry[] = robe ? [cyl(0.2, 0.34, 1, 0, 0, 0, c, 9)] : [box(0.15, 0.86, 0.2, -0.1, 0.43, 0, c), box(0.15, 0.86, 0.2, 0.1, 0.43, 0.03, c)]
  g.push(tinted(new THREE.CylinderGeometry(0.25, 0.18, 0.62, square ? 4 : 9, 1).rotateY(square ? Math.PI / 4 : 0).scale(1, 1, 0.68).translate(0, 1.14, 0), c), cyl(0.06, 0.07, 0.1, 0, 1.43, 0, c, 6), square ? box(0.17, 0.25, 0.19, 0, 1.63, 0, c) : tinted(new THREE.SphereGeometry(0.115, 9, 7).scale(0.92, 1.15, 1).translate(0, 1.62, 0), c))
  for (const k of [-1, 1]) g.push(k === arm ? bar([k * 0.22, 1.38, 0], [k * 0.34, 2.05, 0], 0.05, c) : bar([k * 0.25, 1.38, 0], [k * 0.2, 0.86, 0.12], 0.055, c))
  return join(g).scale(s, s, s).rotateY(a).translate(x, y, z)
}

export class Gardens {
  readonly group = new THREE.Group()
  constructor(world: Collision) {
    const hard: THREE.BufferGeometry[] = [], glass: THREE.BufferGeometry[] = [], r = seeded(77)
    const put = (g: THREE.BufferGeometry, x: number, z: number, a = 0) => { g.applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z)); return g }
    const wall = (p: P2[]) => world.addRoom(p.flat(), 0.8), ring = (x: number, z: number, q: number, n = 14) => wall(Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.2832) * q, z + Math.sin((i / n) * 6.2832) * q]))

    // Beds: a low wall, wooden benches on every side, white blocks at the corners, earth and flowers
    const CONCRETE = '#d3cec4', TIMBER = ['#8a4a34', '#94523a', '#80432f'], bloom = ['#c4202c', '#d8343a', '#f3f1ea', '#f3f1ea', '#e7c13c']
    for (const b of BEDS) {
      const turn = b.reduce((n, p, i) => { const q = b[(i + 1) % b.length]; return n + p[0] * q[1] - q[0] * p[1] }, 0) > 0 ? 1 : -1, shape = new THREE.Shape(b.map(([x, z]) => new THREE.Vector2(x, -z)))
      hard.push(tinted(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, 0.44, 0).toNonIndexed(), '#5d4836'))
      const wide: P2[] = []
      b.forEach((p, i) => {
        const q = b[(i + 1) % b.length], o = b[(i + b.length - 1) % b.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l, nx = dz * turn, nz = -dx * turn, a = -Math.atan2(dz, dx), at = (g: THREE.BufferGeometry, s: number, out: number) => hard.push(put(g, p[0] + dx * s + nx * out, p[1] + dz * s + nz * out, a))
        const l0 = Math.hypot(p[0] - o[0], p[1] - o[1]), n0 = [((p[1] - o[1]) / l0) * turn, (-(p[0] - o[0]) / l0) * turn], k = Math.min(1.6, 1 / Math.max(0.3, (1 + nx * n0[0] + nz * n0[1]) / 2)) / 2
        wide.push([p[0] + (nx + n0[0]) * k * 0.6, p[1] + (nz + n0[1]) * k * 0.6])
        at(box(l, 0.5, 0.16, 0, 0.25, 0, CONCRETE), l / 2, -0.02)
        if (l < 2) return
        const n = Math.max(1, Math.round((l - 0.9) / 3.4)), w = (l - 0.9) / n, flip = nx * Math.sin(a) + nz * Math.cos(a) > 0 ? 1 : -1 // which way the seat looks in its own frame
        for (let j = 0; j < n; j++) {
          const s = 0.45 + (j + 0.5) * w, g: THREE.BufferGeometry[] = []
          for (let u = 0; u < 4; u++) g.push(box(w - 0.12, 0.035, 0.095, 0, 0.44, flip * (0.13 + u * 0.115), TIMBER[(u + j) % 3]))
          for (let u = 0; u < 4; u++) g.push(box(w - 0.12, 0.085, 0.03, 0, 0.55 + u * 0.105, flip * (0.06 - u * 0.035), TIMBER[(u + j + 1) % 3]))
          for (const e of [-w / 2 + 0.25, w / 2 - 0.25]) g.push(box(0.05, 0.42, 0.4, e, 0.21, flip * 0.3, '#3b3f41'))
          at(join(g), s, 0)
        }
        hard.push(put(join([box(0.62, 0.92, 0.62, 0, 0.46, 0, '#dcd8cf')]), p[0] + (nx + n0[0]) * 0.1, p[1] + (nz + n0[1]) * 0.1, a))
        for (let s = 0.5; s < l; s += 0.42) { const c = bloom[Math.floor(r() * 5)], t = 0.35 + r() * 0.35; hard.push(tinted(new THREE.OctahedronGeometry(0.2 + r() * 0.08, 0).scale(1, 0.6, 1).rotateY(r() * 3).translate(p[0] + dx * s - nx * t, 0.5, p[1] + dz * s - nz * t), '#4c7a38'), tinted(new THREE.OctahedronGeometry(0.115 + r() * 0.05, 0).scale(1.2, 0.6, 1.2).translate(p[0] + dx * s - nx * t, 0.62, p[1] + dz * s - nz * t), c)) }
      })
      wall(wide)
    }

    // The pergola: bent steel posts around the bed of the ficus, with wires between their arms
    const steel = '#6f7476', edge: { x: number; z: number; nx: number; nz: number }[] = []
    for (const [a, b, first] of [[FICUS[3], FICUS[4], 1.2], [FICUS[5], FICUS[0], 0.4], [FICUS[0], FICUS[1], 0.6]] as const) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor((l - first) / 2.7); for (let i = 0; i <= n; i++) { const s = (first + i * ((l - first * 1.4) / n)) / l, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; edge.push({ x: a[0] + (b[0] - a[0]) * s - nx * 0.35, z: a[1] + (b[1] - a[1]) * s - nz * 0.35, nx, nz }) } }
    const arm = (e: (typeof edge)[number], o: number, y: number) => [e.x + e.nx * o, y, e.z + e.nz * o], curve = (e: (typeof edge)[number]) => [0, 0.3, 0.9, 1.7, 2.5, 3.2].map((o, i) => arm(e, o, [2.5, 3.35, 3.9, 4.12, 4.05, 3.8][i]))
    edge.forEach((e, i) => {
      hard.push(bar(arm(e, 0, 0), arm(e, 0, 4.9), 0.06, steel, 7), bar(arm(e, -0.12, 0), arm(e, 0, 2.5), 0.075, steel, 7))
      const p = curve(e); for (let k = 0; k + 1 < p.length; k++) hard.push(bar(p[k], p[k + 1], 0.05, steel))
      const next = edge[i + 1]
      if (!next || Math.hypot(next.x - e.x, next.z - e.z) > 5) return
      const q = curve(next); for (const k of [1, 2, 3, 4, 5]) hard.push(bar(p[k], q[k], k === 5 ? 0.028 : 0.013, steel, 3)); for (const t of [0.25, 0.5, 0.75]) for (let k = 1; k < 5; k++) hard.push(bar([0, 1, 2].map(c => p[k][c] + (q[k][c] - p[k][c]) * t), [0, 1, 2].map(c => p[k + 1][c] + (q[k + 1][c] - p[k + 1][c]) * t), 0.012, steel, 3))
    })

    // Kiosks: newspapers and flowers
    KIOSKS.forEach(([x, z, a], i) => {
      const G = '#3d6355', g = [box(4.2, 0.35, 2.5, 0, 0.175, 0, '#36473f'), box(4.1, 2.2, 2.4, 0, 1.45, 0, G), box(5.7, 0.14, 4, 0, 2.62, 0, '#345a4c'), box(5.5, 0.1, 3.8, 0, 2.52, 0, '#cfd3cd'), tinted(new THREE.CylinderGeometry(1, 1, 4.1, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.85, 1.25).translate(0, 2.69, 0), '#4a7566'), box(2.6, 0.42, 0.08, 0, 2.95, 1.62, i ? '#1f4e8c' : '#1f7a55'), box(1.9, 0.12, 0.02, 0, 2.97, 1.67, '#f4f1e6')]
      for (const s of [-1, 1]) { glass.push(put(box(1.5, 1.35, 0.03, -1.05, 1.62, s * 1.215, '#b9cdd0'), x, z, a), put(box(1.5, 1.35, 0.03, 0.95, 1.62, s * 1.215, '#b9cdd0'), x, z, a)); g.push(box(0.03, 1.9, 1.4, s * 2.06, 1.4, 0, '#8fa6a4'), box(0.07, 2.55, 0.07, s * 2.7, 1.27, 1.85, G), box(0.07, 2.55, 0.07, s * 2.7, 1.27, -1.85, G)) }
      if (i) for (let k = 0; k < 18; k++) g.push(box(0.3, 0.4, 0.02, -1.7 + (k % 6) * 0.42 + (k % 6 > 2 ? 0.55 : 0), 0.55 + Math.floor(k / 6) * 0.02 + (k % 2) * 0.34, 1.27, ['#d8434a', '#e8c23c', '#3f78b8', '#efe9dc', '#5a9a5c'][(k * 3) % 5]))
      else for (let k = 0; k < 16; k++) { const u = -2 + (k % 8) * 0.57, v = 1.75 + Math.floor(k / 8) * 0.42, h = 0.3 + (1 - Math.floor(k / 8)) * 0.25; g.push(cyl(0.16, 0.12, h, u, 0, v, '#3e4a48', 8), tinted(new THREE.IcosahedronGeometry(0.2, 0).scale(1, 0.8, 1).translate(u, h + 0.12, v), '#4d7f3c'), ...[0, 1, 2].map(n => tinted(new THREE.OctahedronGeometry(0.1, 0).translate(u + Math.cos(n * 2.1 + k) * 0.12, h + 0.25, v + Math.sin(n * 2.1 + k) * 0.12), ['#e23b4a', '#f3d23a', '#f4f0ea', '#d65fa2'][(k + n) % 4]))) }
      hard.push(put(join(g), x, z, a))
      const c = Math.cos(a), s = Math.sin(a); wall([[-2.75, -1.3], [2.75, -1.3], [2.75, i ? 1.3 : 2.35], [-2.75, i ? 1.3 : 2.35]].map(([u, v]) => [x + c * u + s * v, z - s * u + c * v]))
    })

    // Human rights: people of bronze who stand together in a circle
    const [hx, hz] = RIGHTS, bronze = ['#7a8279', '#6d766e', '#858b80']
    hard.push(cyl(2.35, 2.45, 0.62, hx, 0, hz, '#c9c2ad', 8))
    for (let i = 0; i < 15; i++) { const a = (i / 15) * 6.2832, child = i % 5 === 3; hard.push(person(hx + Math.cos(a) * (child ? 1.75 : 1.42), hz + Math.sin(a) * (child ? 1.75 : 1.42), 0.62, child ? 1.1 : 1.75 + (i % 3) * 0.12, Math.PI / 2 - a, bronze[i % 3], i % 2 === 0, i % 4 === 1)) }
    ring(hx, hz, 2.45, 8)

    // Maestro Fernández Caballero: the composer of stone and a muse of bronze
    const [mx, mz] = MASTER, sand = '#dcc096'
    hard.push(box(3.6, 0.35, 3.6, mx, 0.175, mz, '#b9ab90'), box(2.5, 1.9, 2.5, mx, 1.3, mz, sand), box(1.7, 0.9, 1.7, mx, 2.7, mz, '#d2b487'), box(1.15, 2.4, 0.9, mx, 4.35, mz + 0.3, sand), person(mx, mz - 0.5, 3.15, 2.1, Math.PI, '#e3c9a2', false, true), person(mx, mz + 0.3, 5.55, 1.75, Math.PI, '#4f6a60', false, false, 1), box(0.6, 0.75, 0.05, mx, 1.45, mz - 1.27, '#4a4f4e'))
    for (const k of [-1, 1]) hard.push(person(mx + k * 1.35, mz - 0.2, 0.35, 1.9, (-k * Math.PI) / 2 + Math.PI, '#d8bd92', false, true))
    wall([[mx - 1.8, mz - 1.8], [mx + 1.8, mz - 1.8], [mx + 1.8, mz + 1.8], [mx - 1.8, mz + 1.8]])

    // Tall lamps of glass in front of the theatre
    for (const [x, z] of TOWERS) {
      hard.push(box(1.15, 3.3, 1.15, x, 1.65, z, '#75665a'), box(1.05, 0.12, 1.05, x, 11.6, z, '#4b5052'))
      glass.push(box(0.92, 8.2, 0.92, x, 7.4, z, '#cfe0da')); for (let y = 3.5; y < 11.5; y += 0.52) hard.push(box(1.1, 0.05, 1.1, x, y, z, '#7f8c8c'))
      for (const [u, v] of [[0.35, 0.3], [-0.35, 0.3], [0, -0.35]]) hard.push(box(0.34, 0.3, 0.26, x + u, 11.85, z + v, '#2f3335'))
      wall([[x - 0.58, z - 0.58], [x + 0.58, z - 0.58], [x + 0.58, z + 0.58], [x - 0.58, z + 0.58]])
    }
    for (const [x, z] of [[-108.4, -373.8], [-107.6, -370.6]]) world.addPost(x, z, 0.3) // the columns beside the church gate
    // Round clipped trees in bowls
    for (const [x, z] of POTS) {
      const hue = ['#4c7a38', '#5c8a44', '#3f6a30'], leaf = Array.from({ length: 46 }, () => { const a = r() * 6.28, u = r() * 2 - 1, q = Math.sqrt(1 - u * u); return tinted(new THREE.IcosahedronGeometry(0.16 * (0.7 + r() * 0.6), 0).rotateY(r() * 3).scale(1, 0.75, 1).translate(x + Math.cos(a) * q * 0.48, 1.85 + u * 0.46, z + Math.sin(a) * q * 0.48), hue[Math.floor(r() * 3)]) })
      hard.push(cyl(0.52, 0.34, 0.5, x, 0, z, '#5b5f5e', 16), cyl(0.045, 0.055, 1, x, 0.5, z, '#77654c', 6), tinted(new THREE.IcosahedronGeometry(0.44, 1).translate(x, 1.85, z), '#33562a'), ...leaf)
      world.addPost(x, z, 0.38)
    }

    const lit = new THREE.MeshLambertMaterial({ vertexColors: true })
    lit.onBeforeCompile = s => { // glass that shines after dark
      s.uniforms.night = dark.night
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float night;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.86, 0.62) * night * 1.15;')
    }
    const stone = new THREE.Mesh(join(hard.map(g => (g.index ? g.toNonIndexed() : g))), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), panes = new THREE.Mesh(join(glass.map(g => (g.index ? g.toNonIndexed() : g))), lit)
    for (const m of [stone, panes]) { m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false }
    this.group.add(stone, panes)
  }
  draw(eye: THREE.Vector3) { this.group.visible = Math.hypot(eye.x + 130, eye.z + 370) < 270 }
}
