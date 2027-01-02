import * as THREE from 'three'
import type { Batch } from './chunk'
import { seeded, type City } from './city'
import { WATER_Y, type Collision } from './collision'
import { bar, cyl } from './gardens'
import { box, join, tinted } from './shapes'
import { dark, L } from './textures'

/**
 * The two old bridges over the Segura. Puente Viejo: two arches of stone, a pier with sharp ends, iron railings and lamps with four arms.
 * Puente Nuevo: two iron arches with lattice posts, and a footway on brackets on either side. Places come from the official aerial photograph,
 * sizes from the heritage file of the region, shapes were seen on photographs. The river lies lower in reality, so the arches are flatter here.
 * See FACTS.md.
 */
type P2 = [number, number]
type P3 = [number, number, number]

// ---------------------------------------------------------------- places

/** Puente Viejo between its railings: the western and the eastern side, from north to south. */
const WEST: [P2, P2] = [[-280.96, 106.27], [-270.46, 142.62]], EAST: [P2, P2] = [[-267.72, 105.14], [-257.48, 140.64]]
/** A point beside the old bridge. m: metres from the north end, out: metres in front of the railing. */
function beside(side: 0 | 1, m: number, out = 0): P2 {
  const [a, b] = side ? EAST : WEST, l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / l, z = (b[1] - a[1]) / l, k = side ? 1 : -1
  return [a[0] + x * m + z * k * out, a[1] + z * m - x * k * out]
}
const LONG = 37, END = 1.25, PIER = 4.5, SPAN = (LONG - 2 * END - PIER) / 2, MIDDLE = LONG / 2
/** The iron bridge: middle of its northern end, and along it (s, to the south) and across (w, to the east). It begins four metres further south than in reality, so that the path along the river stays free. */
const FROM: P2 = [157.3, 260.38], ALONG: P2 = [-0.3207, 0.9472], ARCH = 42.4, HALF = 3.85, SIDE = 5.75
export const nuevo = (s: number, w: number): P2 => [FROM[0] + ALONG[0] * s + ALONG[1] * w, FROM[1] + ALONG[1] * s - ALONG[0] * w]
const SOUTH = 44, NORTH = -0.6

/** Low walls with iron rails along the river, from a pedestal of a bridge onwards. */
const PARAPETS: P2[][] = [
  [beside(0, LONG + 1.1, 0.35), [-285.3, 145.75], [-298.7, 147.95], [-339, 155.1]], [beside(0, -1.1, 0.35), [-290.3, 106.8], [-307.7, 108.3], [-331.2, 111.6], [-349, 114.45]],
  [beside(1, -1.1, 0.35), [-250.8, 103.1], [-240.9, 103.6], [-227.1, 104.4], [-214.5, 106.7]],
  [nuevo(1.2, -SIDE - 0.25), [136.3, 251.2], [96, 228.4]], [nuevo(3.7, SIDE + 0.25), [165.9, 268.4], [205.8, 281.7]],
  [nuevo(39.2, -SIDE - 0.25), [115.4, 284.1], [80, 264.2]], [nuevo(40.4, SIDE + 0.25), [163.3, 306.6], [209.8, 325.4]],
]
/** Pedestals of the old bridge that carry a lamp: side and metres. */
const LAMPS: [0 | 1, number, number][] = [[0, -0.75, 0.1], [0, MIDDLE, 0.95], [0, LONG + 0.75, 0.1], [1, -0.75, 0.1], [1, MIDDLE, 0.95], [1, LONG + 0.75, 0.1]]
export const BRIDGE_LAMPS: P2[] = LAMPS.map(([s, m, o]) => beside(s, m, o))
/** The game draws the railings of these two itself. */
export const isBridge = (r: number[]) => [WEST[0], EAST[0], nuevo(NORTH, SIDE), nuevo(NORTH, -SIDE)].some(([x, z]) => Math.hypot(r[0] - x, r[1] - z) < 1)

/** The iron bridge is wider than in the map: before anything else uses the city. */
export function widenBridge(city: City) {
  const corner = (r: number[], x: number, z: number) => r.some((v, i) => i % 2 === 0 && Math.hypot(v - x, r[i + 1] - z) < 1) // a ring may begin at any of its corners
  const at = city.rails.findIndex(r => Math.hypot(r[0] - 158.5, r[1] - 264.37) < 1), old = city.deck.findIndex(r => corner(r, 158.7, 263.8))
  if (at < 0 || old < 0) return
  city.deck[old] = [...nuevo(-2.7, -SIDE), ...nuevo(-2.7, SIDE), ...nuevo(42.8, SIDE), ...nuevo(42.8, -SIDE)]
  city.rails[at] = [...nuevo(NORTH, SIDE), ...nuevo(SOUTH, SIDE)]
  const other = city.rails.findIndex(r => Math.hypot(r[0] - 141.48, r[1] - 296.07) < 1)
  if (other >= 0) city.rails[other] = [...nuevo(NORTH, -SIDE), ...nuevo(SOUTH, -SIDE)]
}

// ---------------------------------------------------------------- stone, with the same surfaces as the houses

const tone = (c: string) => new THREE.Color(c)
/** Four corners with a normal, seen from that side. */
function face(b: Batch, p: P3[], n: P3, c: THREE.Color, uv: P2[], layer: number, dim = 1) {
  const at = b.count, u = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], v = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]]
  const up = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] > 0
  p.forEach((q, i) => b.vert(q[0], q[1], q[2], n[0], n[1], n[2], c, uv[i][0], uv[i][1], layer, dim))
  if (up) b.idx.push(at, at + 1, at + 2, at, at + 2, at + 3); else b.idx.push(at, at + 2, at + 1, at, at + 3, at + 2)
}
/** An upright block over a ring of corners (any direction), with its top. */
function block(b: Batch, ring: P2[], y0: number, y1: number, c: string, layer: number = L.stone, dim = 1) {
  const k = tone(c), m: P2 = [ring.reduce((n, p) => n + p[0], 0) / ring.length, ring.reduce((n, p) => n + p[1], 0) / ring.length]; let run = 0
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 0.01) return
    let n: P3 = [(q[1] - p[1]) / l, 0, -(q[0] - p[0]) / l]; if (n[0] * ((p[0] + q[0]) / 2 - m[0]) + n[2] * ((p[1] + q[1]) / 2 - m[1]) < 0) n = [-n[0], 0, -n[2]]
    face(b, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], n, k, [[run, y0 / 4], [run + l / 4, y0 / 4], [run + l / 4, y1 / 4], [run, y1 / 4]], layer, dim); run += l / 4
  })
  for (let i = 1; i + 1 < ring.length; i++) { const t = [ring[0], ring[i], ring[i + 1], ring[i + 1]]; face(b, t.map(([x, z]): P3 => [x, y1, z]), [0, 1, 0], k, t.map(([x, z]): P2 => [x / 4, z / 4]), layer); face(b, t.map(([x, z]): P3 => [x, y0, z]), [0, -1, 0], k, t.map(([x, z]): P2 => [x / 4, z / 4]), layer, 0.6) }
}
const square = (x: number, z: number, a: number, w: number, d = w): P2[] => { const c = Math.cos(a), s = Math.sin(a); return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]): P2 => [x + c * u + s * v, z - s * u + c * v]) }

const ASHLAR = '#cdb48c', VOUSSOIR = ['#d8c29c', '#c9b089', '#d2ba92'], PALE = '#ded6c4', TURN = Math.atan2(WEST[1][0] - WEST[0][0], WEST[1][1] - WEST[0][1]) // where "along" points
const RISE = 2.52, FOOT = WATER_Y - 0.35, BEAM = -0.32

/** All stone of both bridges and of the walls along the river. */
export function bridgeStone(b: Batch) {
  const arches = [END + SPAN / 2, LONG - END - SPAN / 2], R = SPAN / 2, k = tone(ASHLAR)
  /** Lower edge of the wall above the water. */
  const low = (m: number) => { for (const c of arches) { const t = (m - c) / R; if (Math.abs(t) < 1) return WATER_Y + RISE * Math.sqrt(1 - t * t) } return FOOT }
  const N = 26, cuts = [0, ...arches.flatMap(c => Array.from({ length: N + 1 }, (_, i) => c - Math.cos((i / N) * Math.PI) * R)), LONG]
  for (const s of [0, 1] as const) {
    const [p, q] = [beside(s, 0), beside(s, 0, 1)], n: P3 = [q[0] - p[0], 0, q[1] - p[1]], O = 0.22
    for (let i = 0; i + 1 < cuts.length; i++) {
      const [e, f] = [cuts[i], cuts[i + 1]]; if (f - e < 0.001) continue
      const mid = low((e + f) / 2), y = (m: number) => (mid === FOOT ? FOOT : low(m) === FOOT ? WATER_Y : low(m)), [a, c] = [beside(s, e, O), beside(s, f, O)]
      face(b, [[a[0], y(e), a[1]], [c[0], y(f), c[1]], [c[0], BEAM, c[1]], [a[0], BEAM, a[1]]], n, k, [[e / 4, y(e) / 4], [f / 4, y(f) / 4], [f / 4, BEAM / 4], [e / 4, BEAM / 4]], L.stone, 0.97)
    }
    // Two rings of cut stones around each arch
    for (const c of arches) for (const [r0, wide, out, M] of [[0, 0.4, 0.09, 25]] as const) for (let i = 0; i < M; i++) {
      const at = (j: number, r: number): P2 => { const t = (j / M) * Math.PI; return [c - Math.cos(t) * (R + r), WATER_Y + Math.sin(t) * (RISE + r * 0.92)] }, g = 0.012
      const v = [at(i + g, r0 - 0.02), at(i + 1 - g, r0 - 0.02), at(i + 1 - g, r0 + wide), at(i + g, r0 + wide)], w = v.map(([m, y]): P3 => { const o = beside(s, m, O + out); return [o[0], Math.min(y, BEAM - 0.02), o[1]] }), u = v.map(([m, y]): P3 => { const o = beside(s, m, O - 0.05); return [o[0], Math.min(y, BEAM - 0.02), o[1]] })
      face(b, w, n, tone(VOUSSOIR[(i * 5 + s) % 3]), [[0.1, 0.1], [0.1, 0.1], [0.1, 0.1], [0.1, 0.1]], L.stone)
      face(b, [w[3], w[2], u[2], u[3]], [0, 1, 0], tone(ASHLAR), [[0.1, 0.1], [0.1, 0.1], [0.1, 0.1], [0.1, 0.1]], L.stone, 0.9)
    }
    // The pier: a sharp end against the stream, a cap, and the pedestal of a lamp on it
    const prism = (w: number, o: number): P2[] => [beside(s, MIDDLE - w, -0.2), beside(s, MIDDLE - w * 0.94, 0.3), beside(s, MIDDLE, o), beside(s, MIDDLE + w * 0.94, 0.3), beside(s, MIDDLE + w, -0.2)]
    block(b, prism(2.05, 2.05), FOOT, -0.5, '#d9c7a4'); block(b, prism(2.3, 2.35), -0.5, -0.36, '#e3d6b8', L.plain); block(b, prism(2.16, 2.18), -0.36, -0.2, '#ddcfae', L.plain)
    // Pedestals at the pier and at the ends of the railing
    for (const [m, o] of [[MIDDLE, 0.95], [-0.75, 0.1], [LONG + 0.75, 0.1]]) {
      const [x, z] = beside(s, m, o), end = o < 0.5, y = -0.2
      for (const [w, a, c, t] of [[0.62, y, 0.16, PALE], [0.5, 0.16, 1.12, '#e4dccb'], [0.6, 1.12, 1.24, PALE], [0.66, 1.24, 1.34, '#e8e1d2']] as const) block(b, square(x, z, TURN, w), a, c, t, L.plain)
      if (end) for (const [w, a, c] of [[0.5, 1.34, 1.42], [0.36, 1.42, 1.72], [0.27, 1.72, 2.02], [0.21, 2.02, 2.3]] as const) block(b, square(x, z, TURN, w), a, c, PALE, L.plain)
    }
  }
  // The vaults, seen from the water
  for (const c of arches) for (let i = 0; i < N; i++) {
    const t = (j: number) => (j / N) * Math.PI, p = (j: number): P2 => [c - Math.cos(t(j)) * R, WATER_Y - (j === 0 || j === N ? 0.3 : 0) + Math.sin(t(j)) * RISE], [e, f] = [p(i), p(i + 1)], a = t(i + 0.5), W = [e, f].map(([m, y]): P3 => { const q = beside(0, m, 0.2); return [q[0], y, q[1]] }), E = [e, f].map(([m, y]): P3 => { const q = beside(1, m, 0.2); return [q[0], y, q[1]] })
    const d = [W[1][0] - W[0][0], W[1][2] - W[0][2]], l = Math.hypot(...d) || 1, h = Math.cos(a), v = -Math.sin(a), n: P3 = [(d[0] / l) * h, v, (d[1] / l) * h], u = (SPAN * 0.62 * i) / N / 4, w = (SPAN * 0.62 * (i + 1)) / N / 4
    face(b, [W[0], W[1], E[1], E[0]], n, tone('#c2a981'), [[0, u], [0, w], [3.3, w], [3.3, u]], L.stone, 0.62 + 0.2 * Math.abs(h))
  }
  // Puente Nuevo: stone ends with a pointed top
  for (const s of [NORTH, SOUTH]) for (const w of [-SIDE - 0.3, SIDE + 0.3]) {
    const [x, z] = nuevo(s, w), a = Math.atan2(ALONG[0], ALONG[1])
    for (const [r, y0, y1, c] of [[0.62, -0.2, 0.28, '#d8cbb0'], [0.5, 0.28, 1.3, '#e0d4ba'], [0.62, 1.3, 1.42, '#d8cbb0'], [0.5, 1.42, 1.52, '#e0d4ba'], [0.33, 1.52, 1.78, '#e0d4ba'], [0.2, 1.78, 2.05, '#d8cbb0'], [0.27, 2.05, 2.25, '#e0d4ba'], [0.12, 2.25, 2.45, '#d8cbb0']] as const) block(b, square(x, z, a, r), y0, y1, c, L.plain)
  }
  // Low walls with posts beside the water
  for (const line of PARAPETS) for (let i = 0; i + 1 < line.length; i++) {
    const [p, q] = [line[i], line[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), a = Math.atan2(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 5.4))
    block(b, square((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, a, 0.17, l / 2), -0.3, 0.5, '#d6c6a4'); block(b, square((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, a, 0.23, l / 2), 0.5, 0.6, '#e2d7bf', L.plain)
    for (let j = i ? 1 : 1; j <= n; j++) {
      const x = p[0] + ((q[0] - p[0]) * j) / n, z = p[1] + ((q[1] - p[1]) * j) / n
      for (const [w, y0, y1, c] of [[0.3, -0.3, 1.18, '#dccdaf'], [0.37, 1.18, 1.28, '#e6dcc6'], [0.26, 1.28, 1.4, '#dccdaf'], [0.15, 1.4, 1.55, '#e0d4ba'], [0.2, 1.55, 1.72, '#e6dcc6'], [0.09, 1.72, 1.85, '#dccdaf']] as const) block(b, square(x, z, a, w), y0, y1, c, L.plain)
    }
  }
}

// ---------------------------------------------------------------- iron, lamps and flowers

/** The lamp of the old bridge: four arms with lanterns and one in the middle. Its foot stands on a pedestal. */
export function bridgeLamp(): [post: THREE.BufferGeometry, glass: THREE.BufferGeometry] {
  const C = '#23262a', g: THREE.BufferGeometry[] = [], glass: THREE.BufferGeometry[] = [], y = 1.34, turned = (p: P2[], c = C) => tinted(new THREE.LatheGeometry(p.map(([x, h]) => new THREE.Vector2(x, h)), 10), c)
  g.push(turned([[0.3, y], [0.3, y + 0.08], [0.17, y + 0.2], [0.2, y + 0.5], [0.12, y + 0.72], [0.1, y + 0.9], [0.13, y + 0.96], [0.07, y + 1.05], [0.055, y + 2.3], [0.1, y + 2.36], [0.06, y + 2.45], [0.045, y + 3.1], [0, y + 3.12]]))
  const lantern = (x: number, h: number, z: number) => {
    glass.push(tinted(new THREE.CylinderGeometry(0.135, 0.08, 0.3, 6).translate(x, h + 0.15, z), '#fff')); g.push(cyl(0.03, 0.17, 0.14, x, h + 0.3, z, C, 6), cyl(0.012, 0.03, 0.12, x, h + 0.44, z, C, 5), cyl(0.085, 0.05, 0.05, x, h - 0.05, z, C, 6))
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + Math.PI / 6; g.push(bar([x + Math.sin(a) * 0.08, h, z + Math.cos(a) * 0.08], [x + Math.sin(a) * 0.137, h + 0.3, z + Math.cos(a) * 0.137], 0.008, C, 3)) }
  }
  lantern(0, y + 3.12, 0)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4, s = Math.sin(a), c = Math.cos(a), p = (r: number, h: number): P3 => [s * r, y + h, c * r]
    const arm: P2[] = [[0.05, 2.05], [0.2, 1.93], [0.36, 1.97], [0.48, 2.12], [0.52, 2.32], [0.52, 2.5]]; for (let j = 0; j + 1 < arm.length; j++) g.push(bar(p(...arm[j]), p(...arm[j + 1]), 0.024, C, 5))
    const curl: P2[] = [[0.05, 2.42], [0.2, 2.5], [0.3, 2.42], [0.28, 2.3], [0.2, 2.32]]; for (let j = 0; j + 1 < curl.length; j++) g.push(bar(p(...curl[j]), p(...curl[j + 1]), 0.014, C, 4))
    lantern(s * 0.52, y + 2.55, c * 0.52)
  }
  return [join(g), join(glass)]
}

const IRON = '#26292c', STEEL = '#7f929e', STEEL2 = '#6f818c'
/** Iron that is lit a little from below after dark. */
export function ironwork(flood: number) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { night: dark.night, flood: { value: flood } })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHigh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHigh = position.y;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float night, flood; varying float vHigh;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(0.86, 0.95, 1.0) * night * flood * (0.5 + 0.5 * smoothstep(0.0, 6.0, vHigh));')
  }
  return m
}
/** A flat bar between two points: wide across it, thin the other way. side: the direction it is wide in. */
export function strap(a: P3, b: P3, wide: number, thin: number, side: P3, c: string) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), z = d.clone().normalize(), x = new THREE.Vector3(...side), y = new THREE.Vector3().crossVectors(z, x).normalize(); x.crossVectors(y, z).normalize()
  return tinted(new THREE.BoxGeometry(wide, thin, l).applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)), c)
}

export class Bridges {
  readonly group = new THREE.Group()
  private parts: { m: THREE.Mesh; x: number; z: number; r: number }[] = []
  constructor(world: Collision) {
    const mat = ironwork(0.1), blue = ironwork(0.55), flat = (g: THREE.BufferGeometry) => { const q = g.index ? g.toNonIndexed() : g; if (q.getAttribute('uv')) q.deleteAttribute('uv'); return q }
    const add = (list: THREE.BufferGeometry[], x: number, z: number, r: number, m: THREE.Material = mat, shadow = true) => { const o = new THREE.Mesh(join(list.map(flat)), m); o.castShadow = shadow; o.receiveShadow = true; o.matrixAutoUpdate = false; this.group.add(o); this.parts.push({ m: o, x, z, r }) }
    const flowers = (to: THREE.BufferGeometry[], x: number, y: number, z: number, wide: number, long: number, a: number, n: number, hues: string[], r: () => number) => { for (let i = 0; i < n; i++) { const u = (r() - 0.5) * wide, v = (r() - 0.5) * long, s = 0.055 + r() * 0.04; to.push(tinted(new THREE.OctahedronGeometry(s, 0).scale(1.2, 0.8, 1.2).translate(x + Math.cos(a) * u + Math.sin(a) * v, y + r() * 0.16, z - Math.sin(a) * u + Math.cos(a) * v), hues[Math.floor(r() * hues.length)])) } }
    const r = seeded(1742), RED = ['#cf2a3a', '#e0476a', '#d8325a', '#4f7f3a', '#3f6d30'], PINK = ['#d9437c', '#e0628f', '#cc2f66', '#4f7f3a']
    // ---- Puente Viejo: a railing of crosses between two strong bars, with braces outside
    const bold: THREE.BufferGeometry[] = [], thin: THREE.BufferGeometry[] = [], bloom: THREE.BufferGeometry[] = []
    for (const s of [0, 1] as const) {
      const p = (m: number, y: number, o = 0): P3 => { const [x, z] = beside(s, m, o); return [x, y, z] }, [q0, q1] = [beside(s, 0), beside(s, 0, 1)], side: P3 = [q1[0] - q0[0], 0, q1[1] - q0[1]]
      for (const [m0, m1] of [[-0.25, MIDDLE - 0.42], [MIDDLE + 0.42, LONG + 0.25]]) {
        bold.push(strap(p(m0, BEAM / 2 - 0.02, 0.28), p(m1, BEAM / 2 - 0.02, 0.28), 0.5, 0.32, side, '#1f2225'), strap(p(m0, 0.13, 0.04), p(m1, 0.13, 0.04), 0.1, 0.09, side, IRON), strap(p(m0, 1.16, 0.04), p(m1, 1.16, 0.04), 0.17, 0.07, side, IRON), strap(p(m0, 0.98, 0.04), p(m1, 0.98, 0.04), 0.05, 0.045, side, IRON))
        const n = Math.round((m1 - m0) / 0.9), w = (m1 - m0) / n
        for (let i = 0; i <= n; i++) {
          const m = m0 + i * w; bold.push(strap(p(m, 0, 0.04), p(m, 1.16, 0.04), 0.075, 0.06, side, IRON)); if (i === n) break
          for (const [a, b] of [[0, 1], [1, 0]]) thin.push(strap(p(m + a * w, 0.16, 0.05), p(m + b * w, 0.97, 0.05), 0.03, 0.045, side, IRON), strap(p(m + 0.16 + a * (w - 0.32), 0.16, 0.03), p(m + 0.16 + b * (w - 0.32), 0.97, 0.03), 0.03, 0.03, side, IRON))
          if (i % 4 === 2) thin.push(strap(p(m, 1.1, 0.1), p(m, -0.05, 0.5), 0.07, 0.03, [side[2], 0, -side[0]], '#b9bfc2'))
          if (i % 8 === 4) thin.push(box(0.2, 0.14, 0.26, 0, 0, 0, '#d8dbdb').rotateY(TURN).translate(...p(m, BEAM - 0.1, 0.35)))
        }
      }
      // The scale for the height of the water, on the pier
      { const g = p(MIDDLE - 0.1, 0, 2.03); thin.push(box(0.22, 2.6, 0.05, g[0], -1.95, g[2], '#ecebe4')); for (let i = 0; i < 13; i++) thin.push(box(i % 5 ? 0.12 : 0.24, 0.05, 0.07, g[0], -3.1 + i * 0.2, g[2], '#33383b')) }
    }
    for (const [s, m, o] of LAMPS) if (o < 0.5) { const [x, z] = beside(s, m, o); bloom.push(tinted(new THREE.CylinderGeometry(0.36, 0.2, 0.26, 10).translate(x, 2.42, z), '#5d5046')); for (let i = 0; i < 5; i++) { const a = i * 1.257; flowers(bloom, x + Math.cos(a) * 0.27, 2.46, z + Math.sin(a) * 0.27, 0.3, 0.3, 0, 11, RED, r) } world.addRoom(square(x, z, TURN, 0.6).flat(), 1.4) }
    add(bold, -269, 124, 420); add(thin, -269, 124, 190); add(bloom, -269, 124, 130, mat, false)
    for (const s of [0, 1] as const) world.addIsland([beside(s, MIDDLE - 2), beside(s, MIDDLE, 2.05), beside(s, MIDDLE + 2)].flat())
    world.addIsland([...beside(0, MIDDLE - 2), ...beside(1, MIDDLE - 2)]); world.addIsland([...beside(0, MIDDLE + 2), ...beside(1, MIDDLE + 2)])

    { const dx = -0.979, dz = 0.2035, q = (s: number, d: number): P2 => [-266.5 + dx * s - dz * d, 150 + dz * s + dx * d]; world.addRoom([q(0.1, 0), q(0.1, 1.65), q(10.35, 1.65), q(10.35, 0)].flat(), 3) } // the foot of the shrine

    // ---- Puente Nuevo
    const main: THREE.BufferGeometry[] = [], lace: THREE.BufferGeometry[] = [], rail: THREE.BufferGeometry[] = [], pots: THREE.BufferGeometry[] = [], P = (s: number, w: number, y: number): P3 => { const [x, z] = nuevo(s, w); return [x, y, z] }
    const E: P3 = [ALONG[1], 0, -ALONG[0]], S: P3 = [ALONG[0], 0, ALONG[1]], a = Math.atan2(ALONG[0], ALONG[1]), n = 14, step = ARCH / n, high = (s: number) => 0.35 + 6.65 * (1 - (2 * s / ARCH - 1) ** 2)
    // The floor: grey slabs, and the strong beams below it
    { const f = new THREE.PlaneGeometry(SIDE * 2, SOUTH - NORTH).rotateX(-Math.PI / 2).rotateY(a); const [x, z] = nuevo((NORTH + SOUTH) / 2, 0); main.push(tinted(f.translate(x, 0.045, z), '#a9a49a')) }
    for (let s = NORTH + 1.6; s < SOUTH; s += 1.6) lace.push(strap(P(s, -SIDE, 0.05), P(s, SIDE, 0.05), 0.035, 0.006, S, '#8d887e'))
    for (const w of [-2.6, 0, 2.6]) lace.push(strap(P(NORTH, w, 0.05), P(SOUTH, w, 0.05), 0.035, 0.006, E, '#8d887e'))
    for (const k of [-1, 1]) {
      const W = k * HALF
      main.push(strap(P(-0.5, W, -0.55), P(ARCH + 0.5, W, -0.55), 0.42, 1.0, E, STEEL2), strap(P(-0.5, W, 0.12), P(ARCH + 0.5, W, 0.12), 0.56, 0.16, E, STEEL), strap(P(NORTH, k * SIDE, -0.1), P(SOUTH, k * SIDE, -0.1), 0.12, 0.3, E, STEEL))
      for (let i = 0; i < n; i++) { // the arch: a plate on top of two upright ones
        const s0 = i * step, s1 = s0 + step
        main.push(strap(P(s0 - 0.03, W, high(s0) + 0.24), P(s1 + 0.03, W, high(s1) + 0.24), 0.62, 0.07, E, '#8da0ab')); for (const o of [-0.2, 0.2]) main.push(strap(P(s0, W + o, high(s0)), P(s1, W + o, high(s1)), 0.05, 0.46, E, STEEL))
        // Crossed ties between the posts, each of two flat bars
        const y0 = 0.2, q0 = high(s0) - 0.15, q1 = high(s1) - 0.15
        if (i > 0 && i < n - 1) for (const o of [-0.17, 0.17]) { if (i < n - 2) main.push(strap(P(s0 + 0.12, W + o, y0), P(s1 - 0.12, W + o, q1), 0.035, 0.17, E, STEEL2)); if (i > 1) main.push(strap(P(s0 + 0.12, W + o, q0), P(s1 - 0.12, W + o, y0), 0.035, 0.17, E, STEEL2)) }
      }
      for (let i = 1; i < n; i++) { // lattice posts with a plate at the head and the foot
        const s = i * step, h = high(s)
        for (const o of [-0.2, 0.2]) for (const q of [-0.13, 0.13]) main.push(strap(P(s + q, W + o, 0.1), P(s + q, W + o, h), 0.04, 0.09, E, STEEL))
        for (let y = 0.3; y + 0.36 < h; y += 0.36) for (const o of [-0.2, 0.2]) lace.push(strap(P(s - 0.13, W + o, y), P(s + 0.13, W + o, y + 0.36), 0.02, 0.045, E, STEEL2), strap(P(s + 0.13, W + o, y), P(s - 0.13, W + o, y + 0.36), 0.02, 0.045, E, STEEL2))
        for (const o of [-0.23, 0.23]) { main.push(strap(P(s - 0.42, W + o, 0.32), P(s + 0.42, W + o, 0.32), 0.02, 0.5, E, STEEL)); main.push(strap(P(s - 0.36, W + o, (high(s - 0.36) + h) / 2 - 0.2), P(s + 0.36, W + o, (high(s + 0.36) + h) / 2 - 0.2), 0.02, 0.5, E, STEEL)) }
        if (i % 2) lace.push(box(0.3, 0.16, 0.24, 0, 0, 0, '#dfe2e1').rotateY(a).translate(...P(s + 0.9, W + k * 0.42, high(s + 0.9) + 0.12)))
        // Brackets that carry the footway, and a cross beam below the floor
        main.push(strap(P(s, k * SIDE, -0.18), P(s, W, -0.18), 0.1, 0.12, S, STEEL2), strap(P(s, k * (SIDE - 0.1), -0.22), P(s, W + k * 0.2, -0.95), 0.08, 0.1, S, STEEL2)); lace.push(strap(P(s, W + k * 0.95, -0.24), P(s, W + k * 0.2, -0.5), 0.05, 0.06, S, STEEL2))
        if (k > 0) main.push(strap(P(s, -HALF, -0.6), P(s, HALF, -0.6), 0.26, 0.7, S, STEEL2))
      }
      for (const s of [2.4, ARCH - 2.4]) { // round piers in the water, two at each end
        const [x, , z] = P(s, W, 0); main.push(cyl(0.98, 1.06, 2.3, x, WATER_Y - 0.6, z, '#8f979a', 20), cyl(1.16, 1.02, 0.18, x, -1.55, z, '#a3aaac', 20), cyl(1.16, 1.16, 0.12, x, -1.37, z, '#8f979a', 20), box(0.8, 0.22, 0.8, x, -1.15, z, STEEL2)); for (const y of [-3, -2.3]) lace.push(cyl(1.075, 1.075, 0.06, x, y, z, '#7f8789', 20))
        world.addIsland(Array.from({ length: 10 }, (_, i) => [x + Math.cos(i * 0.628) * 1.05, z + Math.sin(i * 0.628) * 1.05]).flat())
      }
      // Railing of cast iron with boxes of geraniums outside
      const R = k * SIDE; rail.push(strap(P(NORTH + 0.4, R, 1.08), P(SOUTH - 0.4, R, 1.08), 0.08, 0.05, E, IRON))
      for (const y of [0.12, 0.3, 0.88]) rail.push(strap(P(NORTH + 0.4, R, y), P(SOUTH - 0.4, R, y), 0.03, 0.035, E, IRON))
      for (let s = NORTH + 0.6, i = 0; s < SOUTH - 0.4; s += 0.16, i++) { lace.push(strap(P(s, R, 0.12), P(s, R, 1.06), 0.02, 0.02, E, IRON)); if (i % 12 === 0) rail.push(strap(P(s, R, 0.03), P(s, R, 1.2), 0.07, 0.07, E, IRON)) }
      for (let i = 0; i < n; i++) { const s = (i + 0.6) * step, [x, y, z] = P(s, R + k * 0.18, 0.86); pots.push(box(0.24, 0.2, 0.95, 0, 0, 0, '#2f5b45').rotateY(a).translate(x, y, z)); flowers(pots, x, y + 0.14, z, 0.24, 0.9, a, 20, PINK, r) }
      world.addRail([...nuevo(-0.4, W), ...nuevo(ARCH + 0.4, W)], 2.4)
    }
    // Bracing over the middle, where the arches are high enough
    for (let i = 4; i <= n - 4; i++) {
      const s = i * step, h = high(s) + 0.1; main.push(strap(P(s, -HALF, h), P(s, HALF, h), 0.16, 0.14, S, STEEL)); const arc = (t: number): P3 => P(s, HALF * t, h - 0.1 - 0.75 * t * t)
      for (let j = -6; j < 6; j++) { main.push(strap(arc(j / 6), arc((j + 1) / 6), 0.12, 0.06, S, STEEL)); lace.push(strap(arc(j / 6), P(s, (HALF * (j + (j % 2 ? 1 : 0))) / 6, h - 0.05), 0.04, 0.05, S, STEEL)) }
      if (i < n - 4) { const t = s + step, g = high(t) + 0.12; main.push(strap(P(s, -HALF, h), P(t, HALF, g), 0.1, 0.06, S, STEEL2), strap(P(s, HALF, h), P(t, -HALF, g), 0.1, 0.06, S, STEEL2)) }
    }
    const [cx, cz] = nuevo(ARCH / 2, 0)
    add(main, cx, cz, 520, blue); add(rail, cx, cz, 260); add(lace, cx, cz, 170, blue); add(pots, cx, cz, 130, mat, false)
    for (const s of [NORTH, SOUTH]) for (const w of [-SIDE - 0.3, SIDE + 0.3]) world.addRoom(square(...nuevo(s, w), a, 0.6).flat(), 1.4)

    // ---- iron rails on the low walls beside the river
    for (const line of PARAPETS) {
      const g: THREE.BufferGeometry[] = []; world.addRail(line.flat(), 1)
      for (let i = 0; i + 1 < line.length; i++) {
        const [p, q] = [line[i], line[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l, side: P3 = [dz, 0, -dx], at = (s: number, y: number): P3 => [p[0] + dx * s, y, p[1] + dz * s], m = Math.max(1, Math.round(l / 5.4)), w = l / m
        for (let j = 0; j < m; j++) { const s0 = j * w + 0.28, s1 = (j + 1) * w - 0.28; for (const y of [0.7, 1.12]) g.push(strap(at(s0, y), at(s1, y), 0.05, 0.05, side, IRON)); for (let s = s0 + 0.12; s < s1; s += 0.2) g.push(strap(at(s, 0.6), at(s, 1.18), 0.022, 0.022, side, IRON)) }
      }
      add(g, (line[0][0] + line[line.length - 1][0]) / 2, (line[0][1] + line[line.length - 1][1]) / 2, 150)
    }
  }
  draw(eye: THREE.Vector3) { for (const p of this.parts) p.m.visible = Math.hypot(eye.x - p.x, eye.z - p.z) < p.r }
}
