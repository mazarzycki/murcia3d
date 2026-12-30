import * as THREE from 'three'
import { onSquares } from './squares'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { seeded, type City } from './city'
import { blow, WIND_CODE } from './wind'

/** One picture for everything that grows: a twig full of leaves, a palm frond and plain bark. */
function foliage() {
  const c = document.createElement('canvas'), r = seeded(51)
  c.width = c.height = 512
  const g = c.getContext('2d')!
  const leaf = (x: number, y: number, len: number, wide: number, a: number, light: number) => {
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.fillStyle = `hsl(${88 + light * 0.25}, ${26 + light * 0.12}%, ${46 + light}%)`
    g.beginPath()
    g.moveTo(0, 0); g.quadraticCurveTo(len * 0.45, -wide, len, 0); g.quadraticCurveTo(len * 0.45, wide, 0, 0)
    g.fill()
    g.strokeStyle = 'rgba(255,255,220,.35)'
    g.lineWidth = 1
    g.beginPath(); g.moveTo(2, 0); g.lineTo(len * 0.9, 0); g.stroke()
    g.restore()
  }
  // Twig: darker leaves below, brighter ones on top.
  for (let i = 0; i < 230; i++) {
    const a = r() * 6.3, d = Math.sqrt(r()) * 104, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d
    leaf(x - 10, y, 22 + r() * 16, 6 + r() * 4, a + (r() - 0.5) * 2, -16 + (i / 230) * 34 + r() * 8)
  }
  // Frond: narrow leaflets on both sides of the rib, from left (stem) to right (tip).
  for (let i = 0; i < 74; i++) for (const s of [-1, 1]) {
    const k = i / 74, len = 30 + Math.sin(Math.min(1, k * 1.25 + 0.12) * Math.PI) * 78
    leaf(14 + k * 480, 352, len, 4.2, s * (1.05 - k * 0.55 + (r() - 0.5) * 0.16), -10 + r() * 22)
  }
  // One orange, with light from above. It always turns towards you, so it is round from every side.
  const peel = g.createRadialGradient(362, 98, 6, 384, 128, 92)
  peel.addColorStop(0, '#ffd07a'); peel.addColorStop(0.25, '#ffa632'); peel.addColorStop(0.7, '#f0821a'); peel.addColorStop(1, '#b9560f')
  g.fillStyle = peel
  g.beginPath(); g.arc(384, 128, 90, 0, 6.3); g.fill()
  g.fillStyle = 'rgba(80,92,40,.9)'; g.beginPath(); g.arc(392, 66, 7, 0, 6.3); g.fill()
  g.fillStyle = '#cbbf8e'
  g.fillRect(4, 349.5, 484, 5)
  g.fillStyle = '#fff'
  g.fillRect(0, 464, 512, 48)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}
const TWIG = [0.01, 0.51, 0.49, 0.99], FROND = [0.005, 0.13, 0.985, 0.49], BARK = [0.5, 0.03] // corners in the picture

type Part = { pos: number[]; nor: number[]; uv: number[]; col: number[] }
const part = (): Part => ({ pos: [], nor: [], uv: [], col: [] })
function geometry(p: Part) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(p.col, 3))
  return g
}
/** Gives a solid shape the plain part of the picture. */
function solid(shape: THREE.BufferGeometry, colour: string) {
  const g = shape.index ? shape.toNonIndexed() : shape, n = g.getAttribute('position').count, c = new THREE.Color(colour)
  g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => BARK).flat(), 2))
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3))
  return g
}
/** A crown of many small twigs. They are lit like one round shape, which looks soft and natural. */
function crown(p: Part, n: number, at: [number, number, number], r: [number, number, number], size: number, light: THREE.ColorRepresentation, dark: THREE.ColorRepresentation, rnd: () => number) {
  const a = new THREE.Color(light), b = new THREE.Color(dark), c = new THREE.Color(), q = new THREE.Quaternion(), v = new THREE.Vector3(), o = new THREE.Vector3()
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n, turn = i * 2.39996 + rnd() * 0.5, flat = Math.sqrt(1 - y * y), d = 0.66 + rnd() * 0.32
    const out = o.set(Math.cos(turn) * flat, y, Math.sin(turn) * flat).clone()
    const x0 = at[0] + out.x * r[0] * d, y0 = at[1] + out.y * r[1] * d, z0 = at[2] + out.z * r[2] * d, s = size * (0.8 + rnd() * 0.45)
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v.copy(out).add(new THREE.Vector3(rnd() - 0.5, rnd() - 0.2, rnd() - 0.5).multiplyScalar(1.5)).normalize())
    const spin = rnd() * 6.3, corner = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, w]) => {
      const k = v.set((u * Math.cos(spin) - w * Math.sin(spin)) * s, (u * Math.sin(spin) + w * Math.cos(spin)) * s, 0).applyQuaternion(q)
      return { x: x0 + k.x, y: y0 + k.y, z: z0 + k.z, u: u < 0 ? TWIG[0] : TWIG[2], v: w < 0 ? TWIG[1] : TWIG[3] }
    })
    c.copy(b).lerp(a, Math.max(0, Math.min(1, out.y * 0.42 + 0.5 + (rnd() - 0.5) * 0.35)))
    for (const j of [0, 1, 2, 0, 2, 3]) {
      const k = corner[j]
      v.set((k.x - at[0]) / r[0], (k.y - at[1]) / r[1] + 0.25, (k.z - at[2]) / r[2]).normalize()
      p.pos.push(k.x, k.y, k.z); p.nor.push(v.x, v.y, v.z); p.uv.push(k.u, k.v); p.col.push(c.r, c.g, c.b)
    }
  }
}
const heart = (r: [number, number, number], at: [number, number, number], colour: string) => solid(new THREE.IcosahedronGeometry(1, 1).scale(r[0] * 0.72, r[1] * 0.72, r[2] * 0.72).translate(...at), colour)
const trunk = (r1: number, r0: number, h: number, colour: string, sides = 9) => solid(new THREE.CylinderGeometry(r1, r0, h, sides, 1, true).translate(0, h / 2, 0), colour)
const joined = (g: THREE.BufferGeometry[]) => mergeGeometries(g)!

function palm() {
  const p = part(), rnd = seeded(8), a = new THREE.Color('#a9c07a'), b = new THREE.Color('#5f7a45'), c = new THREE.Color()
  const rings: THREE.BufferGeometry[] = [], SIDES = 5
  for (let i = 0; i < 9; i++) rings.push(solid(new THREE.CylinderGeometry(0.2 - i * 0.006, 0.17 - i * 0.004 + (i ? 0 : 0.07), 0.9, 10, 1, true).translate(0, 0.45 + i * 0.89, 0), i % 2 ? '#8f7758' : '#9b8362'))
  for (let i = 0; i < 30; i++) {
    const turn = i * 2.39996 + rnd() * 0.3, age = i / 30, len = 3 + rnd() * 0.7, cs = Math.cos(turn), sn = Math.sin(turn)
    let r = 0.05, y = 8.05, angle = 1.25 - age * 1.75
    c.copy(a).lerp(b, age * 0.8 + rnd() * 0.2)
    const line = [[r, y]]
    for (let k = 0; k < SIDES; k++) { r += (Math.cos(angle) * len) / SIDES; y += (Math.sin(angle) * len) / SIDES; angle -= 0.2 + k * 0.1; line.push([r, y]) }
    for (let k = 0; k < SIDES; k++) for (const s of [-1, 1]) { // two halves, folded along the rib
      const [r0, y0] = line[k], [r1, y1] = line[k + 1], w = 0.62, drop = 0.32, u0 = FROND[0] + ((FROND[2] - FROND[0]) * k) / SIDES, u1 = FROND[0] + ((FROND[2] - FROND[0]) * (k + 1)) / SIDES, vm = (FROND[1] + FROND[3]) / 2, ve = s > 0 ? FROND[3] : FROND[1]
      const pts = [[r0, y0, 0, u0, vm], [r1, y1, 0, u1, vm], [r1, y1 - drop, w * s, u1, ve], [r0, y0 - drop, w * s, u0, ve]]
      for (const j of [0, 1, 2, 0, 2, 3]) {
        const [x, h, z, u, v] = pts[j]
        p.pos.push(x * cs - z * sn, h, x * sn + z * cs); p.nor.push(cs * 0.45 - sn * s * 0.3, 0.85, sn * 0.45 + cs * s * 0.3); p.uv.push(u, v); p.col.push(c.r, c.g, c.b)
      }
    }
  }
  return joined([...rings, solid(new THREE.SphereGeometry(0.34, 9, 7).scale(1, 1.3, 1).translate(0, 7.95, 0), '#7d6444'), geometry(p)])
}
/** up: how much longer the trunk is. In front of shops the crown is kept above the names. */
function orange(up = 0) {
  const p = part(), rnd = seeded(12), at: [number, number, number] = [0, 2.75 + up, 0], r: [number, number, number] = [1.25, 1.12, 1.25], fruit = part()
  crown(p, 74, at, r, 0.5, '#9dbb6a', '#3d5a2c', rnd)
  for (let i = 0; i < 20; i++) {
    const a = rnd() * 6.3, e = rnd() * 1.7 - 0.7
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { // all corners in the middle: the shader spreads them
      fruit.pos.push(Math.cos(a) * Math.cos(e) * 1.28, 2.75 + up + Math.sin(e) * 1.16, Math.sin(a) * Math.cos(e) * 1.28); fruit.nor.push(Math.cos(a) * Math.cos(e), Math.sin(e) + 0.3, Math.sin(a) * Math.cos(e))
      fruit.uv.push(0.75 + u * 0.18, 0.75 + v * 0.18); fruit.col.push(1, 1, 1)
    }
  }
  return joined([trunk(0.09, 0.13, 1.9 + up, '#7a6650'), heart(r, at, '#2c4322'), geometry(p), geometry(fruit)])
}
function plane(light = '#b3c878', shade = '#4f6b35', core = '#3a5228') {
  const p = part(), rnd = seeded(21), limb = (a: number) => solid(new THREE.CylinderGeometry(0.05, 0.11, 2.4, 6, 1, true).translate(0, 1.2, 0).rotateZ(0.6).rotateY(a).translate(0, 3.1, 0), '#a89a80')
  const blobs: [[number, number, number], [number, number, number], number][] = [[[0, 6.2, 0], [1.7, 1.5, 1.7], 46], [[1.2, 5.2, 0.5], [1.4, 1.1, 1.4], 30], [[-1.0, 5.3, 0.9], [1.35, 1.1, 1.35], 30], [[0, 5.1, -1.3], [1.35, 1.1, 1.35], 30]]
  for (const [at, r, n] of blobs) crown(p, n, at, r, 0.66, light, shade, rnd)
  return joined([trunk(0.18, 0.27, 3.7, '#b3a58b'), limb(0.3), limb(2.4), limb(4.4), ...blobs.map(([at, r]) => heart(r, at, core)), geometry(p)])
}
function cypress() {
  const p = part(), rnd = seeded(31)
  for (let i = 0; i < 6; i++) crown(p, 17, [0, 1.6 + i * 1.12, 0], [[0.72, 0.86, 0.86, 0.72, 0.52, 0.28][i], 0.85, [0.72, 0.86, 0.86, 0.72, 0.52, 0.28][i]], 0.46, '#7f9c68', '#2f4a30', rnd)
  return joined([trunk(0.14, 0.18, 1.2, '#6a5642'), solid(new THREE.IcosahedronGeometry(1, 2).scale(0.62, 3.1, 0.62).translate(0, 4.1, 0), '#263c25'), geometry(p)])
}

/** A stone pine: a bare reddish stem that forks, and dark cushions of needles in a wide crown. */
function pine() {
  const p = part(), rnd = seeded(97), bark = '#8a6250', wood = [limb([0, 0, 0], [0.25, 4.3, 0.1], 0.26, 0.2, bark, 9)]
  const blobs: [[number, number, number], [number, number, number], number][] = [[[0.2, 8.4, 0.1], [1.9, 0.95, 1.9], 46], [[2.1, 7.5, 0.6], [1.5, 0.8, 1.5], 30], [[-1.8, 7.7, 0.9], [1.6, 0.85, 1.6], 32], [[0.4, 7.3, -2.1], [1.6, 0.8, 1.6], 30], [[-0.9, 7.1, -1.5], [1.3, 0.7, 1.3], 22], [[0.9, 6.9, 2.1], [1.4, 0.75, 1.4], 26]]
  for (const [at, r, n] of blobs) { wood.push(limb([0.25, 4.1 + (n % 7) * 0.12, 0.1], [at[0] * 0.85, at[1] - 0.45, at[2] * 0.85], 0.13, 0.05, bark, 6)); crown(p, n, at, r, 0.5, '#7f9660', '#33482c', rnd) }
  return joined([...wood, ...blobs.map(([at, r]) => heart([r[0] * 0.86, r[1] * 0.8, r[2] * 0.86], at, '#2c3f26')), geometry(p)])
}
/** A clipped garden bush. */
function bush() {
  const p = part(), rnd = seeded(41), at: [number, number, number] = [0, 0.55, 0], r: [number, number, number] = [0.8, 0.62, 0.8]
  crown(p, 64, at, r, 0.3, '#b7cc62', '#4c6b2c', rnd)
  return joined([heart([1, 0.8, 1], at, '#41602a'), geometry(p)])
}

/** Reeds, as high as a person can reach. Each blade is one narrow triangle strip that bends over. */
function reeds() {
  const p = part(), rnd = seeded(43), low = new THREE.Color('#7c8f5c'), high = new THREE.Color('#a9ad7e'), a = new THREE.Vector3()
  for (let i = 0; i < 26; i++) {
    const turn = i * 2.4 + rnd(), d = 0.15 + Math.sqrt(rnd()) * 0.95, x = Math.cos(turn) * d, z = Math.sin(turn) * d, tall = 1.9 + rnd() * 1.5, lean = 0.25 + rnd() * 0.75, dir = rnd() * 6.3, w = 0.05 + rnd() * 0.035
    const cs = Math.cos(dir), sn = Math.sin(dir), side = [-sn * w, cs * w], at = (k: number) => [x + cs * lean * k * k, tall * (k - 0.12 * k * k), z + sn * lean * k * k]
    for (const [k0, k1] of [[0, 0.55], [0.55, 1]]) {
      const s = at(k0), e = at(k1), w0 = 1 - k0 * 0.3, w1 = k1 === 1 ? 0.1 : 1 - k1 * 0.3, q = [[s[0] - side[0] * w0, s[1], s[2] - side[1] * w0], [s[0] + side[0] * w0, s[1], s[2] + side[1] * w0], [e[0] + side[0] * w1, e[1], e[2] + side[1] * w1], [e[0] - side[0] * w1, e[1], e[2] - side[1] * w1]]
      for (const j of [0, 1, 2, 0, 2, 3]) { const c = low.clone().lerp(high, (j < 2 ? k0 : k1) * 0.9 + rnd() * 0.06); a.set(q[j][0] * 0.4, 0.85, q[j][2] * 0.4).normalize(); p.pos.push(...q[j]); p.nor.push(a.x, a.y, a.z); p.uv.push(...BARK); p.col.push(c.r, c.g, c.b) }
    }
  }
  return geometry(p)
}
/** Low grey-green shrubs of the dry hills. */
function scrub() {
  const p = part(), rnd = seeded(44)
  crown(p, 15, [0, 0.26, 0], [0.5, 0.36, 0.5], 0.27, '#dfcab0', '#9c8a74', rnd)
  return geometry(p)
}
/** A small tree with a round clipped crown, as on car parks. */
function ball() {
  const p = part(), rnd = seeded(45), at: [number, number, number] = [0, 3, 0], r: [number, number, number] = [1.15, 1.05, 1.15]
  crown(p, 80, at, r, 0.42, '#a9bd7e', '#5a7643', rnd)
  return joined([trunk(0.07, 0.1, 2.3, '#8a7a66', 7), heart([1.02, 0.92, 1.02], at, '#54733a'), geometry(p)])
}
/** A wild bush, wider than high. */
function wild() {
  const p = part(), rnd = seeded(46), blobs: [[number, number, number], [number, number, number], number][] = [[[0, 0.75, 0], [1.05, 0.85, 1.05], 22], [[0.75, 0.5, 0.35], [0.75, 0.6, 0.75], 11], [[-0.6, 0.55, -0.45], [0.8, 0.62, 0.8], 11]]
  for (const [at, r, n] of blobs) crown(p, n, at, r, 0.46, '#b4ab84', '#5f5e42', rnd)
  return joined([...blobs.slice(0, 1).map(([at, r]) => solid(new THREE.IcosahedronGeometry(1, 0).scale(r[0] * 0.75, r[1] * 0.75, r[2] * 0.75).translate(...at), '#3c4a2c')), geometry(p)])
}
type Blob = [at: [number, number, number], r: [number, number, number], n: number]
/** A tapered limb from one point to another. */
function limb(a: [number, number, number], b: [number, number, number], r0: number, r1: number, colour: string, sides = 7) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length()
  return solid(new THREE.CylinderGeometry(r1, r0, l, sides, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), colour)
}
/** A root of the big ficus, from the trunk outwards: x, z, height of its back, half its width. The first ones stand like walls, the last ones lie flat. */
type Root = [x: number, z: number, top: number, wide: number][]
const ROOTS: Root[] = (() => {
  const rnd = seeded(77), out: Root[] = []
  for (let i = 0; i < 21; i++) {
    const flat = i > 12, a = flat ? (i - 13) * 0.785 + rnd() * 0.5 : (i / 13) * 6.2832 + (rnd() - 0.5) * 0.24, from = flat ? 1.8 : 0.75, reach = flat ? 3.5 + rnd() * 0.6 : 2.75 + rnd() * 0.7, high = flat ? 0.3 : 3.4 + rnd() * 1.9, bend = (rnd() - 0.5) * (flat ? 0.7 : 0.34)
    out.push(Array.from({ length: 13 }, (_, k) => { const t = k / 12, d = from + (reach - from) * t, b = a + bend * t * t + Math.sin(t * 7 + i) * 0.035 * t; return [Math.cos(b) * d, Math.sin(b) * d, (high * (1 - t) ** (flat ? 1.3 : 2.3) + (flat ? 0.05 : 0.34) * (1 - t * t)) - 0.02, flat ? 0.13 * (1 - t) + 0.02 : 0.36 * (1 - t) ** 0.75 + 0.08] }))
  }
  return out
})()
/** One closed skin around it, down to the ground. */
function root(l: Root, colour: string) {
  const N = 9, pos: number[] = [], idx: number[] = []
  l.forEach(([x, z, top, wide], k) => {
    const [x0, z0] = l[Math.max(0, k - 1)], [x1, z1] = l[Math.min(l.length - 1, k + 1)], n = Math.hypot(x1 - x0, z1 - z0), sx = -(z1 - z0) / n, sz = (x1 - x0) / n, half = (top + 0.16) / 2
    for (let j = 0; j < N; j++) { const a = (j / N) * 6.2832, c = Math.cos(a), h = Math.sin(a), w = wide * (h > 0 ? 1 - h * 0.18 : 1 - h * 0.22); pos.push(x + sx * c * w, top - half + h * half, z + sz * c * w) }
    if (k) for (let j = 0; j < N; j++) { const a = (k - 1) * N + j, b = (k - 1) * N + ((j + 1) % N), c = a + N, d = b + N; idx.push(a, c, b, b, c, d) }
  })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
  return solid(g, colour)
}
/** Where nobody can walk: around the roots, and higher around the trunk. i: where the tree starts in the list `planted`, which also turns it. */
export function ficusFoot(i: number, x: number, z: number, s: number): { line: number[]; h: number }[] {
  const c = Math.cos(i * TURN), n = Math.sin(i * TURN), put = (l: [number, number][]) => l.flatMap(([u, v]) => [x + (u * c + v * n) * s, z + (v * c - u * n) * s]), walls = ROOTS.slice(0, 13), line: [number, number][] = []
  walls.forEach((l, k) => {
    const next = walls[(k + 1) % walls.length], end = l.findIndex(q => q[2] < 0.17), [tx, tz, , w] = l[end < 0 ? l.length - 1 : end], d = Math.hypot(tx, tz), side = w + 0.05, m = [l[7][0] + next[7][0], l[7][1] + next[7][1]], q = Math.hypot(m[0], m[1])
    line.push([tx + (tz / d) * side, tz - (tx / d) * side], [tx - (tz / d) * side, tz + (tx / d) * side], [(m[0] / q) * 1.9, (m[1] / q) * 1.9])
  })
  return [{ line: put(line), h: 1.1 }, { line: put(Array.from({ length: 10 }, (_, k) => [Math.cos(k * 0.6283) * 1.45, Math.sin(k * 0.6283) * 1.45])), h: 9 }]
}
export const TURN = 1.7
/** The four stems of a clipped tree. */
export const STEMS = [[1.1, 0.6], [-0.9, 1.1], [0.3, -1.2], [-1.3, -0.6]]
/** The old ficus of Plaza de Santo Domingo: roots like walls, limbs as thick as trees, and a crown higher than the houses. */
function ficus() {
  const p = part(), rnd = seeded(71), bark = '#a39684', wood: THREE.BufferGeometry[] = [limb([0, 0, 0], [0.2, 5.2, 0], 1.3, 1.05, bark, 13)]
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.5; wood.push(limb([Math.cos(a) * 0.86, 0, Math.sin(a) * 0.86], [Math.cos(a) * 1.02, 6.4, Math.sin(a) * 1.02], 0.66, 0.46, i % 2 ? bark : '#978a79', 8)) } // several trunks grown together
  ROOTS.forEach((l, i) => wood.push(root(l, ['#a39684', '#9b8e7d', '#a89b89'][i % 3])))
  const ends: [number, number, number][] = [[4.6, 11, 1.5], [1.2, 13.5, -4.2], [-4.4, 12, -1.6], [-2.6, 11, 4], [2.2, 12.5, 4.2], [0, 15, 0]]
  for (const e of ends) wood.push(limb([e[0] * 0.08, 4.4, e[2] * 0.08], [e[0] * 0.55, 8, e[2] * 0.55], 0.62, 0.42, bark, 8), limb([e[0] * 0.55, 8, e[2] * 0.55], e, 0.42, 0.2, bark, 7))
  const blobs: Blob[] = [[[0, 16.8, 0], [6, 4.8, 6], 190], [[5.6, 12.4, 1.8], [5, 4.6, 5], 120], [[1.6, 13, -5.6], [5, 4.8, 5], 120], [[-5.4, 13, -2.2], [5, 4.8, 5], 120], [[-3.4, 11.8, 5], [4.8, 4.5, 4.8], 110], [[3, 14, 5], [4.8, 4.4, 4.8], 110], [[7.4, 8.6, -2.8], [3.2, 2.9, 3.2], 50], [[-7.6, 8.8, 1.4], [3.2, 2.9, 3.2], 50], [[-0.6, 8.4, 8], [3.2, 2.7, 3], 46], [[-3.4, 8.8, -7.4], [3.2, 2.8, 3], 46]]
  for (const [at, r, n] of blobs) crown(p, Math.round(n * 0.74), at, r, 1.3, '#8fa266', '#33482a', rnd)
  return joined([...wood, ...blobs.map(([at, r]) => heart([r[0] * 1.12, r[1] * 1.12, r[2] * 1.12], at, '#2a3d22')), geometry(p)])
}
/** Several trunks under one clipped crown with a flat top. */
function clipped() {
  const p = part(), rnd = seeded(72), blobs: Blob[] = [], bark = '#8f8472'
  for (const x of [-1.9, 1.9]) for (const z of [-1.9, 1.9]) blobs.push([[x, 5.2, z], [2.5, 2.5, 2.5], 105])
  blobs.push([[0, 6.2, 0], [3.3, 1.9, 3.3], 100])
  for (const [at, r, n] of blobs) crown(p, n, at, r, 0.62, '#a5c462', '#43622b', rnd)
  return joined(STEMS.map(([x, z]) => limb([x * 0.7, 0, z * 0.7], [x * 1.5, 3.6, z * 1.5], 0.22, 0.13, bark)).concat(blobs.map(([at, r]) => heart([r[0] * 1.12, r[1] * 1.12, r[2] * 1.12], at, '#38542a')), geometry(p)))
}
/** Yucca: bare stems, each with a ball of swords. */
function yucca() {
  const p = part(), rnd = seeded(73), wood: THREE.BufferGeometry[] = [], low = new THREE.Color('#58763f'), high = new THREE.Color('#9ab56a'), c = new THREE.Color(), d = new THREE.Vector3(), side = new THREE.Vector3()
  for (let k = 0; k < 7; k++) {
    const a = k * 2.4 + rnd(), out = 0.5 + (k % 3) * 0.65, top: [number, number, number] = [Math.cos(a) * out, 2.5 + rnd() * 2.1 - (k % 3) * 0.35, Math.sin(a) * out]
    wood.push(limb([Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22], top, 0.17, 0.09, k % 2 ? '#8c7a63' : '#978670', 6))
    for (let i = 0; i < 34; i++) {
      const y = 1 - (1.5 * (i + 0.5)) / 34, turn = i * 2.39996, f = Math.sqrt(1 - y * y), len = 0.75 + rnd() * 0.3; d.set(Math.cos(turn) * f, y, Math.sin(turn) * f); side.set(-Math.sin(turn), 0, Math.cos(turn)).multiplyScalar(0.05)
      c.copy(low).lerp(high, Math.max(0, y) * 0.8 + rnd() * 0.2)
      const b = [top[0] + d.x * 0.08, top[1] + d.y * 0.08, top[2] + d.z * 0.08], e = [top[0] + d.x * len, top[1] + d.y * len - 0.12 * (1 - y), top[2] + d.z * len]
      for (const q of [[b[0] - side.x, b[1], b[2] - side.z], [b[0] + side.x, b[1], b[2] + side.z], e]) { p.pos.push(...q); p.nor.push(d.x * 0.6, 0.7, d.z * 0.6); p.uv.push(...BARK); p.col.push(c.r, c.g, c.b) }
    }
  }
  return joined([...wood, geometry(p)])
}
/** Low plants with long leaves that hang over, such as clivia and aspidistra. */
function straps() {
  const p = part(), rnd = seeded(75), low = new THREE.Color('#3f5f2c'), high = new THREE.Color('#8fb45a'), c = new THREE.Color()
  for (let i = 0; i < 20; i++) {
    const a = i * 2.4 + rnd() * 0.5, d = 0.08 + rnd() * 0.3, x = Math.cos(a * 1.7) * d, z = Math.sin(a * 1.7) * d, l = 0.42 + rnd() * 0.26, h = 0.34 + rnd() * 0.2, sx = -Math.sin(a) * 0.045, sz = Math.cos(a) * 0.045
    c.copy(low).lerp(high, rnd())
    const line = [[x, 0, z, 0.7], [x + Math.cos(a) * l * 0.45, h, z + Math.sin(a) * l * 0.45, 1], [x + Math.cos(a) * l, h * 0.55, z + Math.sin(a) * l, 0]], q = (k: number, s: number) => [line[k][0] + sx * s * line[k][3], line[k][1], line[k][2] + sz * s * line[k][3]]
    for (const v of [q(0, -1), q(0, 1), q(1, 1), q(0, -1), q(1, 1), q(1, -1), q(1, -1), q(1, 1), q(2, 0)]) { p.pos.push(...v); p.nor.push(Math.cos(a) * 0.4, 0.9, Math.sin(a) * 0.4); p.uv.push(...BARK); p.col.push(c.r, c.g, c.b) }
  }
  return geometry(p)
}
/** A rose bush. */
function rose() {
  const p = part(), rnd = seeded(76), flowers: THREE.BufferGeometry[] = []
  crown(p, 22, [0, 0.42, 0], [0.38, 0.36, 0.38], 0.22, '#9fbf63', '#3f5f2c', rnd)
  for (let i = 0; i < 6; i++) { const a = i * 2.4, d = 0.12 + rnd() * 0.24; flowers.push(solid(new THREE.OctahedronGeometry(0.06 + rnd() * 0.03, 0).scale(1, 0.7, 1).translate(Math.cos(a) * d, 0.68 + rnd() * 0.16, Math.sin(a) * d), ['#d42a3c', '#e8e0d4', '#e2607a'][i % 3])) }
  return joined([...flowers, geometry(p)])
}
/** A sago palm: a short shaggy trunk and a wide ring of stiff fronds. */
function cycad() {
  const p = part(), rnd = seeded(81), a = new THREE.Color('#8fae5c'), b = new THREE.Color('#47662f'), c = new THREE.Color(), wood: THREE.BufferGeometry[] = []
  for (let i = 0; i < 7; i++) wood.push(solid(new THREE.CylinderGeometry(0.2, 0.225, 0.19, 9, 1, true).rotateY(i * 0.4).translate(0, 0.09 + i * 0.172, 0), i % 2 ? '#7a6550' : '#66533f'))
  for (let i = 0; i < 34; i++) {
    const turn = i * 2.39996 + rnd() * 0.3, age = i / 34, len = 1.55 + rnd() * 0.35, cs = Math.cos(turn), sn = Math.sin(turn), S = 4
    let r = 0.06, y = 1.2, angle = 1.15 - age * 1.25
    c.copy(a).lerp(b, age * 0.7 + rnd() * 0.3)
    const line = [[r, y]]; for (let k = 0; k < S; k++) { r += (Math.cos(angle) * len) / S; y += (Math.sin(angle) * len) / S; angle -= 0.16 + k * 0.13; line.push([r, y]) }
    for (let k = 0; k < S; k++) for (const s of [-1, 1]) {
      const [r0, y0] = line[k], [r1, y1] = line[k + 1], w = 0.27, up = 0.09, u0 = FROND[0] + ((FROND[2] - FROND[0]) * k) / S, u1 = FROND[0] + ((FROND[2] - FROND[0]) * (k + 1)) / S, vm = (FROND[1] + FROND[3]) / 2, ve = s > 0 ? FROND[3] : FROND[1]
      const pts = [[r0, y0, 0, u0, vm], [r1, y1, 0, u1, vm], [r1, y1 + up, w * s, u1, ve], [r0, y0 + up, w * s, u0, ve]]
      for (const j of [0, 1, 2, 0, 2, 3]) { const [x, h, z, u, v] = pts[j]; p.pos.push(x * cs - z * sn, h, x * sn + z * cs); p.nor.push(cs * 0.4 - sn * s * 0.3, 0.85, sn * 0.4 + cs * s * 0.3); p.uv.push(u, v); p.col.push(c.r, c.g, c.b) }
    }
  }
  return joined([...wood, geometry(p)])
}
/** A fan palm as high as a house: a slim trunk, dry leaves hanging below the crown, and round leaves like fans. */
function fanPalm() {
  const p = part(), rnd = seeded(82), wood: THREE.BufferGeometry[] = [], a = new THREE.Color('#8aa85a'), b = new THREE.Color('#4d6c36'), dry = new THREE.Color('#a8946a'), c = new THREE.Color()
  for (let i = 0; i < 11; i++) wood.push(solid(new THREE.CylinderGeometry(0.235 - i * 0.007, 0.225 - i * 0.007 + (i ? 0 : 0.1), 1.02, 9, 1, true).rotateY(i * 0.3).translate(0, 0.5 + i * 1.02, 0), i % 2 ? '#75655a' : '#806f62'))
  for (let i = 0; i < 40; i++) {
    const old = i > 30, turn = i * 2.39996 + rnd() * 0.4, tilt = old ? -1.05 - rnd() * 0.35 : 1.2 - (i / 30) * 1.75, stalk = old ? 0.5 : 0.85 + rnd() * 0.25, size = old ? 0.75 : 0.95 + rnd() * 0.2, cs = Math.cos(turn), sn = Math.sin(turn), y = 11.3 - (old ? 0.25 : 0)
    c.copy(old ? dry : a); if (!old) c.lerp(b, (i / 30) * 0.8 + rnd() * 0.2)
    const hub = [Math.cos(tilt) * stalk, Math.sin(tilt) * stalk], way = tilt - (old ? 0.1 : 0.45), put = (r: number, h: number, side: number) => { p.pos.push(r * cs - side * sn, y + h, r * sn + side * cs); p.nor.push(cs * 0.4, 0.85, sn * 0.4); p.uv.push(...BARK); p.col.push(c.r, c.g, c.b) }
    for (const s of [-0.025, 0.025]) { put(0.05, 0, s); put(hub[0], hub[1], s); put(0.05, 0, -s) }
    const N = 13, tip = (k: number, l: number) => { const q = -1.25 + (2.5 * k) / N; return [hub[0] + Math.cos(way) * Math.cos(q) * l, hub[1] + Math.sin(way) * Math.cos(q) * l - Math.abs(Math.sin(q)) * l * 0.14 - (l > size * 0.8 ? 0.12 : 0), Math.sin(q) * l] as const }
    for (let k = 0; k < N; k++) { const m = tip(k, size * 0.62), n = tip(k + 1, size * 0.62), e = tip(k + 0.5, size * 1.12); put(hub[0], hub[1], 0); put(...m); put(...n); put(...m); put(...e); put(...n) }
  }
  return joined([...wood, geometry(p)])
}
/** A small ficus clipped like an egg. */
function egg() {
  const p = part(), rnd = seeded(83), at: [number, number, number] = [0, 1.95, 0], r: [number, number, number] = [1.05, 1.62, 1.05]
  crown(p, 105, at, r, 0.4, '#a3bf66', '#3f5f2c', rnd)
  return joined([trunk(0.08, 0.1, 0.9, '#7d6d58', 7), heart([1.06, 1.68, 1.06], at, '#35502a'), geometry(p)])
}
/** Plants for flower beds. leaves: how many, tall and wide; blossoms on top in these colours. */
function flowers(seed: number, leaves: number, tall: number, wide: number, low: string, high: string, blossoms: string[] = [], n = 0) {
  const p = part(), rnd = seeded(seed), a = new THREE.Color(low), b = new THREE.Color(high), c = new THREE.Color(), up: [number, number, number] = [0, 1, 0]
  const put = (v: number[], q: THREE.Color, nor = up) => { p.pos.push(...v); p.nor.push(...nor); p.uv.push(...BARK); p.col.push(q.r, q.g, q.b) }
  for (let i = 0; i < leaves; i++) {
    const t = i * 2.4 + rnd() * 0.5, layer = (i % 3) / 2, d = (0.15 + rnd() * 0.45) * wide * (1 - layer * 0.5), x = Math.cos(t * 1.9) * d, z = Math.sin(t * 1.9) * d, l = wide * (0.62 - layer * 0.2), y = tall * (0.3 + layer * 0.5), w = l * (leaves > 30 ? 0.13 : 0.22), cs = Math.cos(t), sn = Math.sin(t), nor: [number, number, number] = [cs * 0.45, 0.85, sn * 0.45]
    const root = [x, y * 0.72, z], tip = [x + cs * l, y + tall * 0.12, z + sn * l], m = (s: number) => [x + cs * l * 0.45 - sn * w * s, y + tall * (leaves > 30 ? 0.05 : 0.14), z + sn * l * 0.45 + cs * w * s]
    c.copy(a).lerp(b, layer * 0.75 + rnd() * 0.25)
    for (const v of [root, m(-1), tip, root, tip, m(1)]) put(v, c, nor)
  }
  for (let i = 0; i < n; i++) {
    const t = i * 2.4, d = Math.sqrt((i + 0.5) / n) * wide * 0.95, x = Math.cos(t) * d, z = Math.sin(t) * d, y = tall * (0.98 - (d / wide) * 0.28) + rnd() * 0.04, q = 0.055 + rnd() * 0.022, turn = rnd() * 3
    c.set(blossoms[Math.floor(rnd() * blossoms.length)])
    const at = (k: number) => [x + Math.cos(turn + k * 1.571) * q, y, z + Math.sin(turn + k * 1.571) * q], top = [x, y + 0.03, z]
    for (let k = 0; k < 4; k++) for (const v of [at(k), top, at(k + 1)]) put(v, c)
  }
  return geometry(p)
}
/** The tall dark trees beside the theatre, with drooping branches. */
function drooping() {
  const p = part(), rnd = seeded(74), bark = '#7b6c60', blobs: Blob[] = [[[0, 15.4, 0], [1.3, 2.1, 1.3], 34], [[0.5, 12.8, 0.3], [2, 2.2, 2], 48], [[-0.6, 10.4, -0.4], [2.5, 2.2, 2.4], 56], [[0.7, 8.2, 0.6], [2.6, 2, 2.6], 54], [[-0.7, 6.2, 0.5], [2.2, 1.5, 2.1], 34]]
  for (const [at, r, n] of blobs) crown(p, n, at, r, 0.82, '#7f9a6a', '#2c4429', rnd)
  const wood = [limb([0, 0, 0], [0, 9, 0], 0.36, 0.22, bark, 9), limb([0, 9, 0], [0, 16, 0], 0.22, 0.05, bark, 6)]
  for (let i = 0; i < 6; i++) { const a = i * 1.05; wood.push(limb([Math.cos(a) * 1.1, 0, Math.sin(a) * 1.1], [Math.cos(a) * 0.2, 1.1, Math.sin(a) * 0.2], 0.07, 0.24, bark, 5)) }
  return joined([...wood, ...blobs.map(([at, r]) => heart(r, at, '#22351f')), geometry(p)])
}

/** A jacaranda in bloom: forked, open, with violet flowers and few leaves. The picture of the twig is green, so the colours are far stronger here. */
function jacaranda() {
  const p = part(), rnd = seeded(97), bark = '#8b7a68', light = new THREE.Color(1.85, 0.8, 6.2), dark = new THREE.Color(0.95, 0.42, 3.4), wood = [limb([0, 0, 0], [0.12, 2.3, 0.05], 0.27, 0.2, bark, 9)]
  const blobs: Blob[] = []
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + 0.4, r = 1.5 + rnd() * 0.5, h = 4.9 + rnd() * 1.1, k: [number, number, number] = [Math.cos(a) * r * 0.55, 3.7 + rnd() * 0.4, Math.sin(a) * r * 0.55], e: [number, number, number] = [Math.cos(a) * r, h, Math.sin(a) * r]
    wood.push(limb([0.12, 2.2, 0.05], k, 0.15, 0.1, bark), limb(k, e, 0.1, 0.045, bark, 6)); for (const o of [-0.7, 0.7]) wood.push(limb(k, [Math.cos(a + o) * r * 1.15, h - 0.4, Math.sin(a + o) * r * 1.15], 0.06, 0.025, bark, 5))
    blobs.push([[e[0] * 1.25, h + 0.5, e[2] * 1.25], [1.25, 0.95, 1.25], 34])
  }
  wood.push(limb([0.12, 2.2, 0.05], [0.1, 6.2, 0], 0.13, 0.04, bark)); blobs.push([[0, 6.9, 0], [1.5, 1.05, 1.5], 42])
  for (const [at, r, n] of blobs) { crown(p, n, at, r, 0.52, light, dark, rnd); crown(p, 7, [at[0], at[1] - 0.35, at[2]], r, 0.4, '#a9c274', '#5c7a3e', rnd) }
  return joined([...wood, geometry(p)])
}

/** The bark of a plane tree peels off in pale patches: colours run into each other from corner to corner. */
function patchy(g: THREE.BufferGeometry) {
  const p = g.getAttribute('position'), c = g.getAttribute('color'), tones = ['#d3ccb9', '#c9c2ad', '#b7b09a', '#cfc8b4', '#c0b9a3', '#aaa48e', '#d8d2c1'].map(q => new THREE.Color(q))
  for (let i = 0; i < c.count; i++) { const h = Math.sin(Math.round(p.getX(i) * 40) * 12.99 + Math.round(p.getY(i) * 40) * 78.23 + Math.round(p.getZ(i) * 40) * 37.72) * 43758.55, k = tones[Math.floor((h - Math.floor(h)) * tones.length)]; c.setXYZ(i, k.r, k.g, k.b) }
  return g
}
/** far: fewer leaves and no patches, for the ones you only see from a distance.
 * The old planes of Avenida Alfonso X: a bare pale trunk, limbs that rise steeply, and crowns that close above the street. */
function tallPlane(far = false) {
  const p = part(), rnd = seeded(1940), wood: THREE.BufferGeometry[] = [solid(new THREE.CylinderGeometry(0.27, 0.36, 4.3, far ? 5 : 11, far ? 1 : 13, true).translate(0, 2.15, 0), '#c8c1ac'), ...(far ? [] : [solid(new THREE.CylinderGeometry(0.36, 0.48, 0.35, 11, 1, true).translate(0, 0.17, 0), '#b3ab94')])]
  const blobs: Blob[] = [[[0.2, 13.6, 0], [2.9, 1.9, 2.9], 46]]
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.5, c = Math.cos(a), s = Math.sin(a), k: [number, number, number] = [c * 1.05, 7.4 + i * 0.25, s * 1.05], e: [number, number, number] = [c * 1.9, 11.4, s * 1.9]
    wood.push(limb([c * 0.12, 4.1, s * 0.12], k, 0.21, 0.14, '#c8c1ac', far ? 4 : 7), limb(k, e, 0.14, 0.06, '#bdb6a0', far ? 4 : 6)); if (!far) for (const o of [-0.8, 0.8]) wood.push(limb(k, [Math.cos(a + o) * 2.5, 9.6, Math.sin(a + o) * 2.5], 0.08, 0.035, '#bdb6a0', 5))
    blobs.push([[c * 2.1, 11.2, s * 2.1], [2.3, 2, 2.3], 38], [[Math.cos(a + 1.05) * 2.3, 9.2, Math.sin(a + 1.05) * 2.3], [1.9, 1.5, 1.9], 24])
  }
  for (const [at, r, n] of blobs) crown(p, far ? Math.round(n * 0.32) : n, at, r, far ? 1.62 : 0.98, '#b9c96f', '#54733a', rnd)
  return joined([...wood.map(g => far ? g : patchy(g)), ...blobs.map(([at, r]) => solid(new THREE.IcosahedronGeometry(1, 0).scale(r[0] * 0.66, r[1] * 0.62, r[2] * 0.66).translate(...at), '#3f5a2b')), geometry(p)])
}
/** Araucaria: a straight stem with floors of level branches. */
function araucaria() {
  const p = part(), rnd = seeded(98), bark = '#6f6153', wood = [limb([0, 0, 0], [0, 12.4, 0], 0.24, 0.04, bark, 8)]
  for (let i = 0; i < 9; i++) { const y = 2.6 + i * 1.15, r = 2.5 * (1 - i / 11); for (let j = 0; j < 6; j++) { const a = j * 1.047 + i * 0.5, c = Math.cos(a), s = Math.sin(a); wood.push(limb([0, y, 0], [c * r, y + 0.25, s * r], 0.045, 0.02, bark, 4)); crown(p, 5, [c * r * 0.68, y + 0.22, s * r * 0.68], [r * 0.42, 0.2, r * 0.42], 0.42, '#7f9a6a', '#2f4a30', rnd) } }
  return joined([...wood, geometry(p)])
}
/** Copperleaf: large leaves, green and dark red. */
function copperleaf() {
  const p = part(), rnd = seeded(99), at: [number, number, number] = [0, 0.42, 0]
  crown(p, 22, at, [0.52, 0.44, 0.52], 0.3, new THREE.Color(1.75, 0.62, 0.62), new THREE.Color(0.75, 0.28, 0.3), rnd); crown(p, 15, at, [0.48, 0.4, 0.48], 0.28, '#b7cc7a', '#5d7a3c', rnd)
  return joined([heart([0.5, 0.42, 0.5], at, '#4a3a28'), geometry(p)])
}

/** Small plants are only drawn within this many metres. */
const REACH: Record<number, number> = { 5: 230, 6: 130, 8: 260, 14: 75, 15: 95, 16: 260, 19: 105, 20: 95, 21: 95, 22: 95, 27: 130 }

/** An orange tree with a long bare trunk, so that you can read the name of the shop behind it. */
const PRUNED = 28

/** Streets keep one kind of tree, like in the real city. Returned per block, so unseen ones cost nothing. */
export function buildTrees(city: City): THREE.InstancedMesh[] {
  const kinds = [orange(), palm(), plane(), cypress(), bush(), reeds(), scrub(), ball(), wild(), ficus(), clipped(), yucca(), drooping(), plane('#eff0b4', '#93aa5e', '#6d8445'), straps(), rose(), cycad(), fanPalm(), egg(), flowers(84, 42, 0.52, 0.42, '#5b1f2c', '#b8304c'), flowers(85, 12, 0.3, 0.4, '#3f6a2f', '#7ba04c', ['#f4f1ea', '#f4f1ea', '#e88fb0', '#d9457d'], 13), flowers(86, 12, 0.3, 0.4, '#3b6530', '#769b48', ['#f6f3ee', '#f6f3ee', '#cf2038', '#c02a74', '#6a3a9a'], 13), flowers(87, 20, 0.34, 0.42, '#6d8f33', '#c3d65c', ['#ecd84a'], 5), jacaranda(), pine(), tallPlane(), araucaria(), copperleaf(), orange(1.7)], cells = new Map<string, { kind: number; m: THREE.Matrix4; c: THREE.Color }[]>()
  const mat = new THREE.MeshLambertMaterial({ map: foliage(), vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.38, alphaToCoverage: true }), rnd = seeded(7)
  // Leaves are lit the same from both sides, and move in the wind: tall trees bend a little, every twig trembles on its own.
  mat.onBeforeCompile = s => {
    blow(s)
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${WIND_CODE}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { vec2 spot = instanceMatrix[3].xz, push = gust(spot);
        float leaf = step(0.1, uv.y), wide = length(position.xz), t = windTime + spot.x * 0.37 + spot.y * 0.53;
        vec3 bend = vec3(push.x, 0.0, push.y) * position.y * position.y * 0.0021;
        transformed += (vec4(bend, 0.0) * instanceMatrix).xyz / dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz);
        transformed += leaf * windForce * (0.4 + length(push)) * (0.012 + 0.02 * wide) * vec3(sin(t * 2.9 + position.y * 3.7 + position.x * 2.3), 1.3 * sin(t * 2.3 + position.x * 2.9 + position.z * 3.1), sin(t * 3.3 + position.y * 2.9 - position.z * 2.1)); }
      #endif`).replace('#include <project_vertex>', `#include <project_vertex>
      if (uv.x > 0.55 && uv.y > 0.53) { // an orange
        #ifdef USE_INSTANCING
        mvPosition.xy += (uv - 0.75) * 0.51 * min(0.9, length(instanceMatrix[0].xyz)); // old trees are bigger, their oranges are not
        #endif
        gl_Position = projectionMatrix * mvPosition;
      }`)
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
  }
  const spin = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
  const all = [...city.trees, ...city.outer.trees, ...city.groves, ...(city.palms ?? [])], palms = all.length - (city.palms?.length ?? 0), groves = palms - city.groves.length
  for (let i = 0; i < all.length; i += 2) {
    const x = all[i], z = all[i + 1], zone = seeded(Math.floor(x / 70) * 91 + Math.floor(z / 70) * 7)()
    let kind = zone < 0.36 ? 0 : zone < 0.62 ? 1 : 2
    if (rnd() < 0.05) kind = 3
    if (!city.sample && onSquares(x, z)) kind = 0
    if (i >= groves) kind = i >= palms ? 1 : 0
    else if ((kind === 0 || kind === 3) && city.signs?.before(x, z)) kind = PRUNED
    const s = kind === PRUNED ? 0.85 + rnd() * 0.15 : [0.95, 0.85, 0.9, 0.85][kind] + rnd() * 0.35, key = `${kind},${Math.floor(x / 200)},${Math.floor(z / 200)}`
    spin.setFromAxisAngle(up, rnd() * 6.3)
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), spin, new THREE.Vector3(s, s * (0.92 + rnd() * 0.16), s))
    const c = new THREE.Color().setScalar(0.88 + rnd() * 0.2), l = cells.get(key)
    if (l) l.push({ kind, m, c })
    else cells.set(key, [{ kind, m, c }])
  }
  const own = city.planted ?? [] // trees with a known kind and size
  for (let i = 0; i < own.length; i += 6) {
    const [x, z, type, s, tall, y] = own.slice(i, i + 6), kind = type === 0 && city.signs?.before(x, z) ? PRUNED : type, piece = kind === 25 ? 50 : REACH[kind] ? 100 : 200, key = `own${kind},${Math.floor(x / piece)},${Math.floor(z / piece)}`, l = cells.get(key) ?? []
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), spin.setFromAxisAngle(up, i * TURN), new THREE.Vector3(s, s * tall, s)), c = new THREE.Color().setScalar(0.88 + ((i * 7) % 11) / 55)
    l.push({ kind, m, c })
    cells.set(key, l)
  }
  const light = own.length ? tallPlane(true) : null
  return [...cells.values()].flatMap(list => list[0].kind === 25 && light ? [{ list, shape: kinds[25], from: 1 }, { list, shape: light, from: -1 }] : [{ list, shape: kinds[list[0].kind], from: 0 }]).map(({ list, shape, from }) => {
    const mesh = new THREE.InstancedMesh(shape, mat, list.length)
    list.forEach((t, i) => { mesh.setMatrixAt(i, t.m); mesh.setColorAt(i, t.c) })
    mesh.castShadow = list[0].kind !== 6 && list[0].kind !== 14 && (list[0].kind < 19 || list[0].kind > 22) && list[0].kind !== 27
    mesh.receiveShadow = true
    mesh.computeBoundingSphere()
    if (REACH[list[0].kind]) mesh.userData.reach = REACH[list[0].kind]
    if (from) { mesh.userData.reach = 40; mesh.userData.beyond = from < 0 }
    return mesh
  })
}
