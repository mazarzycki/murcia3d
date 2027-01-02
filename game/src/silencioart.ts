import * as THREE from 'three'
import { box, join, lens, tinted } from './shapes'
import { POLE, POLES, type Role, type Silencio } from './silencio'

/*
 * What you see of the silence procession: the black robes with the purple hood, candles, painted lanterns, the cross in front, a banner, and the float
 * with the Christ. All of it is drawn here, in a simple way. The real shield of the brotherhood and the real paintings are not in the game.
 */

type V3 = [number, number, number]
const BLACK = '#131116', PURPLE = '#3c1d66', GOLD = '#8a6526', SILVER = '#7d7a74', SKIN = '#d3a06f', WOOD = '#4a2f1c'
/** Shoulder height of the poles. */
const HIGH = 1.5

/** Light of a flame on a shape: stored in every corner, added at night. legs: 1 left foot, -1 right foot. */
function lit(g: THREE.BufferGeometry, lamps: [V3, number][], base = 0.05, legs = 0) {
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), w = new Float32Array(p.count), l = new Float32Array(p.count).fill(legs)
  for (let i = 0; i < p.count; i++) {
    let sum = base
    for (const [[x, y, z], power] of lamps) {
      const dx = x - p.getX(i), dy = y - p.getY(i), dz = z - p.getZ(i), d = Math.hypot(dx, dy, dz) + 0.01
      sum += (Math.max(0, (dx * n.getX(i) + dy * n.getY(i) + dz * n.getZ(i)) / d * 0.85 + 0.15) * power) / (0.25 + d * d * 2.4)
    }
    w[i] = Math.min(2.4, sum)
  }
  g.setAttribute('warm', new THREE.BufferAttribute(w, 1))
  g.setAttribute('leg', new THREE.BufferAttribute(l, 1))
  return g
}
/** A round shape from rings: height, half width, half depth, middle forward. The colour may change around it: 0 is the front. */
function rings(list: [number, number, number, number][], n: number, colour: (a: number, y: number) => string) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], c = new THREE.Color()
  const at = (i: number, k: number): V3 => { const [y, w, d, z] = list[i], a = (k / n) * Math.PI * 2; return [Math.sin(a) * w, y, Math.cos(a) * d + z] }
  const normal = (i: number, k: number): V3 => {
    const a = (k / n) * Math.PI * 2, [y0, w0] = list[Math.max(0, i - 1)], [y1, w1] = list[Math.min(list.length - 1, i + 1)], up = (w0 - w1) / (y1 - y0 || 1e-3), l = Math.hypot(1, up)
    return [Math.sin(a) / l, up / l, Math.cos(a) / l]
  }
  for (let i = 0; i + 1 < list.length; i++) for (let k = 0; k < n; k++) {
    let mid = ((k + 0.5) / n) * Math.PI * 2
    if (mid > Math.PI) mid -= Math.PI * 2
    c.set(colour(Math.abs(mid), (list[i][0] + list[i + 1][0]) / 2))
    for (const [u, v] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { pos.push(...at(i + u, k + v)); nor.push(...normal(i + u, k + v)); col.push(c.r, c.g, c.b) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  return g
}
/** A bar between two points, thinner at the end. */
function bar(a: V3, b: V3, r0: number, r1: number, c: string, n = 6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r1, r0, d.length(), n)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2)
  return tinted(g, c)
}
const ball = (x: number, y: number, z: number, w: number, h: number, d: number, c: string, n = 8) => tinted(new THREE.SphereGeometry(1, n, Math.max(4, n - 2)).scale(w, h, d).translate(x, y, z), c)
const turned = (p: [number, number][], n: number, c: string) => tinted(new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n), c)

type Arms = 'hold' | 'bear' | 'drum'
/** Someone in the habit of the brotherhood: tunic down to the sandals, and a tall hood that covers the face and the shoulders. Everybody wears the same. */
function penitent(arms: Arms, fine: boolean) {
  const n = fine ? 16 : 8, s = fine ? 7 : 4
  const hood = (a: number, y: number) => (a < 1.25 ? PURPLE : a < 1.42 && y < 1.5 ? '#2a1349' : BLACK)
  const flame: [V3, number][] = arms === 'hold' ? [[[0.16, 1.86, 0.42], 0.5]] : arms === 'bear' ? [[[0, 2.3, 0.6], 0.3]] : []
  const parts = [
    rings([[0.05, 0.27, 0.25, 0], [0.45, 0.235, 0.21, 0], [0.97, 0.185, 0.15, 0], [1.2, 0.2, 0.15, 0]], n, () => BLACK),
    rings([[0.97, 0.285, 0.23, 0.01], [1.0, 0.285, 0.23, 0.01], [1.22, 0.27, 0.205, 0.01], [1.36, 0.232, 0.17, 0.01], [1.44, 0.17, 0.145, 0.015], [1.5, 0.128, 0.13, 0.02], [1.55, 0.112, 0.125, 0.02], [1.68, 0.11, 0.125, 0.015], [1.78, 0.1, 0.112, 0],
      [1.98, 0.072, 0.08, -0.045], [2.2, 0.042, 0.047, -0.1], [2.4, 0.018, 0.02, -0.15], [2.43, 0, 0, -0.158]], n, hood),
  ]
  const cord = tinted(new THREE.TorusGeometry(0.185, 0.014, 4, n).scale(1, 0.82, 1).rotateX(Math.PI / 2).translate(0, 0.97, 0), '#35195a')
  parts.push(cord, bar([-0.1, 0.97, 0.16], [-0.12, 0.55, 0.205], 0.012, 0.016, '#35195a', 4))
  // Two small openings for the eyes, and the plain metal plate on the chest.
  for (const x of [-0.042, 0.042]) parts.push(ball(x, 1.645, 0.128, 0.021, 0.0125, 0.012, '#050408', fine ? 8 : 5))
  parts.push(tinted(new THREE.CylinderGeometry(0.028, 0.028, 0.012, fine ? 12 : 6).rotateX(Math.PI / 2 - 0.3).translate(0, 1.3, 0.222), SILVER))
  const arm = (side: number, hand: V3) => {
    const elbow: V3 = [side * 0.27, Math.min(1.16, hand[1] + 0.05), hand[2] * 0.35]
    if (hand[1] > 1.4) elbow[1] = 1.3
    parts.push(bar([side * 0.2, 1.38, 0], elbow, 0.07, 0.075, BLACK, s), bar(elbow, hand, 0.07, 0.085, BLACK, s), ball(hand[0], hand[1], hand[2], 0.04, 0.045, 0.04, '#43226e', fine ? 8 : 5))
  }
  if (arms === 'hold') { arm(1, [0.16, 1.24, 0.34]); arm(-1, [0.12, 1.02, 0.33]) }
  if (arms === 'drum') { arm(1, [0.14, 1.06, 0.3]); arm(-1, [-0.14, 1.06, 0.3]) }
  if (arms === 'bear') { arm(1, [0.2, 1.52, 0.18]); arm(-1, [-0.1, 1.12, 0.24]) }
  const foot = (side: number) => lit(join([tinted(new THREE.BoxGeometry(0.075, 0.045, 0.19).translate(side * 0.09, 0.05, 0.1), SKIN), tinted(new THREE.BoxGeometry(0.088, 0.028, 0.22).translate(side * 0.09, 0.018, 0.1), '#3b2415')]), [], 0.04, side)
  return join([lit(join(parts), flame), foot(1), foot(-1)])
}

/** What they carry. The flame is drawn on its own. */
const CANDLE: V3 = [0.16, 1.93, 0.36], LANTERN: V3 = [0.16, 2.2, 0.36]
const candle = () => lit(join([bar([0.16, 0.9, 0.36], [0.16, 1.42, 0.36], 0.014, 0.016, GOLD), turned([[0.012, 0], [0.05, 0.03], [0.085, 0.075], [0.075, 0.08], [0.02, 0.06]], 9, GOLD).translate(0.16, 1.4, 0.36), bar([0.16, 1.45, 0.36], [0.16, 1.88, 0.36], 0.03, 0.026, '#7a2f63', 7)]), [[[0.16, 1.95, 0.36], 0.55]], 0.08)
const lantern = () => lit(join([bar([0.16, 0.85, 0.36], [0.16, 2.0, 0.36], 0.016, 0.016, SILVER), turned([[0.02, 0], [0.07, 0.04], [0.12, 0.09], [0.13, 0.11], [0.1, 0.1]], 10, SILVER).translate(0.16, 1.98, 0.36),
  turned([[0.13, 0], [0.135, 0.02], [0.08, 0.07], [0.03, 0.1], [0.02, 0.16], [0, 0.18]], 10, SILVER).translate(0.16, 2.33, 0.36),
  // The scrolls of the frame, left and right of the glass.
  ...[-1, 1].map(s => tinted(new THREE.TorusGeometry(0.1, 0.013, 5, 9, Math.PI).rotateZ(-Math.PI / 2 * s).scale(0.75, 1.5, 1).translate(0.16 + s * 0.1, 2.21, 0.36), SILVER))]), [[[0.16, 2.2, 0.36], 0.4]], 0.1)
const glass = () => tinted(new THREE.CylinderGeometry(0.088, 0.088, 0.25, 12).translate(0.16, 2.205, 0.36))
const staff = () => lit(join([bar([0.16, 0.1, 0.36], [0.16, 1.95, 0.36], 0.013, 0.013, GOLD), ball(0.16, 1.97, 0.36, 0.05, 0.04, 0.05, GOLD), tinted(new THREE.TorusGeometry(0.055, 0.009, 5, 12).translate(0.16, 2.08, 0.36), GOLD), box(0.016, 0.17, 0.014, 0.16, 2.09, 0.36, GOLD), box(0.12, 0.016, 0.014, 0.16, 2.1, 0.36, GOLD)]), [], 0.3)
/** The drums are covered with black cloth, which makes them sound far away. */
const drum = () => lit(join([tinted(new THREE.CylinderGeometry(0.2, 0.185, 0.3, 14).rotateX(0.18).translate(0, 0.86, 0.4), '#1b1722'), tinted(new THREE.TorusGeometry(0.2, 0.012, 4, 16).rotateX(Math.PI / 2 + 0.18).translate(0, 1.0, 0.425), PURPLE), tinted(new THREE.TorusGeometry(0.188, 0.012, 4, 16).rotateX(Math.PI / 2 + 0.18).translate(0, 0.72, 0.375), PURPLE),
  ...[-1, 1].map(s => bar([s * 0.14, 1.07, 0.3], [s * 0.04, 1.05, 0.5], 0.009, 0.007, '#8a6a48', 4))]), [], 0.1)
const cross = () => lit(join([box(0.17, 2.35, 0.05, 0, 2.15, 0.36, '#4d1a14'), box(1.15, 0.2, 0.05, 0, 2.75, 0.36, '#4d1a14'), ...[0.028, -0.028].flatMap(z => [box(0.11, 2.28, 0.012, 0, 2.15, 0.36 + z, GOLD), box(1.08, 0.13, 0.012, 0, 2.75, 0.36 + z, GOLD)]), ball(0, 2.75, 0.395, 0.07, 0.07, 0.025, SILVER)]), [[[-1.2, 2.1, 0.8], 0.9], [[1.2, 2.1, 0.8], 0.9]], 0.16)
const banner = () => {
  const Z = 0.34, cloth = new THREE.BoxGeometry(0.96, 1.42, 0.02, 1, 6, 1), p = cloth.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.sin(p.getY(i) * 2.6) * 0.02)
  cloth.computeVertexNormals()
  const trim = [[0, -0.69, 0.96, 0.04], [0, 0.69, 0.96, 0.04], [-0.46, 0, 0.04, 1.42], [0.46, 0, 0.04, 1.42], [0, 0.02, 0.07, 0.72], [0, 0.16, 0.44, 0.07]]
  return lit(join([tinted(cloth.translate(0, 2.35, Z), '#3a1a63'), ...[1, -1].flatMap(s => trim.map(([x, y, w, h]) => box(w, h, 0.02, x, 2.35 + y, Z + s * 0.018, GOLD))), ...[-0.3, 0, 0.3].map(x => tinted(new THREE.ConeGeometry(0.15, 0.24, 4, 1).rotateX(Math.PI).scale(1, 1, 0.1).translate(x, 1.53, Z), '#3a1a63')),
    bar([0, 0.9, Z - 0.03], [0, 3.35, Z - 0.03], 0.016, 0.016, GOLD), bar([-0.56, 3.08, Z - 0.02], [0.56, 3.08, Z - 0.02], 0.014, 0.014, GOLD), ball(0, 3.38, Z - 0.03, 0.045, 0.06, 0.045, GOLD)]), [[[-1.3, 2, 0.9], 0.9], [[1.3, 2, 0.9], 0.9]], 0.14)
}

/** A limb or a body: a smooth skin over ovals. Each point: x, y, z, half width, half depth. */
function skin(points: [number, number, number, number, number][], c: string, n = 12, steps = 4) {
  const line = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0], p[1], p[2]))), N = (points.length - 1) * steps, pos: number[] = [], idx: number[] = []
  const size = (t: number, k: 3 | 4) => { const f = t * (points.length - 1), i = Math.min(points.length - 2, Math.floor(f)), u = f - i, s = u * u * (3 - 2 * u); return points[i][k] * (1 - s) + points[i + 1][k] * s }
  const side = new THREE.Vector3(), deep = new THREE.Vector3(), way = new THREE.Vector3()
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = line.getPoint(t)
    line.getTangent(t, way)
    deep.set(0, 0, 1).addScaledVector(way, -way.z).normalize(); side.crossVectors(way, deep)
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, u = Math.cos(a) * size(t, 3), v = Math.sin(a) * size(t, 4); pos.push(p.x + side.x * u + deep.x * v, p.y + side.y * u + deep.y * v, p.z + side.z * u + deep.z * v) }
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + ((k + 1) % n); idx.push(a, a + n, b, b, a + n, b + n) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
  // Turn it inside out if the faces look inwards.
  const q = g.getAttribute('position'), m = g.getAttribute('normal'), mid = line.getPoint(0.5), o = Math.floor(N / 2) * n
  if ((q.getX(o) - mid.x) * m.getX(o) + (q.getY(o) - mid.y) * m.getY(o) + (q.getZ(o) - mid.z) * m.getZ(o) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals() }
  return tinted(g, c)
}
/** The cross with the Christ. Our own simple figure: calm, of old pale wood, without wounds. */
function christ() {
  const BODY = '#cf9f68', CLOTH = '#d9c39a', HAIR = '#2b1a10', parts = [
    box(0.19, 3.5, 0.12, 0, 3.55, -0.13, WOOD), box(2.15, 0.19, 0.12, 0, 4.52, -0.13, WOOD), box(0.34, 0.2, 0.02, 0, 5.08, -0.06, SILVER),
    skin([[0, 4.3, 0.03, 0.05, 0.05], [0, 4.2, 0.01, 0.12, 0.075], [0, 4.08, 0.02, 0.175, 0.105], [0, 3.92, 0.035, 0.162, 0.115], [0, 3.76, 0.03, 0.125, 0.085], [0.01, 3.6, 0.03, 0.14, 0.095], [0.02, 3.46, 0.04, 0.13, 0.09]], BODY, 14),
    ...[-1, 1].flatMap(s => [
      skin([[s * 0.13, 4.16, 0.01, 0.055, 0.06], [s * 0.3, 4.24, 0.01, 0.052, 0.052], [s * 0.52, 4.34, 0.01, 0.038, 0.04], [s * 0.68, 4.42, 0, 0.038, 0.038], [s * 0.86, 4.5, -0.03, 0.022, 0.024]], BODY, 9, 3),
      ball(s * 0.92, 4.53, -0.04, 0.055, 0.03, 0.022, BODY),
    ]),
    ...[-1, 1].map(s => ball(s * 0.078, 4.05, 0.083, 0.082, 0.062, 0.045, BODY, 10)), ball(0, 3.8, 0.075, 0.085, 0.13, 0.045, BODY, 10),
    // The right foot over the left one.
    skin([[-0.065, 3.5, 0.04, 0.075, 0.08], [-0.075, 3.28, 0.075, 0.066, 0.07], [-0.055, 3.06, 0.11, 0.046, 0.05], [-0.04, 2.85, 0.07, 0.044, 0.05], [-0.01, 2.64, 0.03, 0.03, 0.034], [0, 2.52, 0.05, 0.034, 0.03], [0, 2.43, 0.11, 0.036, 0.016]], BODY, 9, 3),
    skin([[0.085, 3.5, 0.03, 0.075, 0.08], [0.085, 3.28, 0.055, 0.066, 0.07], [0.065, 3.06, 0.08, 0.046, 0.05], [0.05, 2.85, 0.03, 0.044, 0.05], [0.03, 2.64, -0.02, 0.03, 0.034], [0.02, 2.5, 0, 0.034, 0.03]], BODY, 9, 3),
    skin([[0.012, 3.62, 0.03, 0.143, 0.1], [0.012, 3.55, 0.035, 0.155, 0.112], [0.008, 3.44, 0.05, 0.158, 0.118], [0, 3.34, 0.062, 0.14, 0.108], [-0.01, 3.27, 0.07, 0.122, 0.1]], CLOTH, 14, 3), ...[0, 1, 2, 3].map(i => bar([-0.14 + i * 0.01, 3.4 + i * 0.055 - 0.06, 0.1 + i * 0.006], [0.14, 3.47 + i * 0.045, 0.1 + i * 0.008], 0.014, 0.011, '#cdb488', 5)), ball(0.16, 3.55, 0.07, 0.05, 0.055, 0.05, CLOTH), skin([[0.17, 3.52, 0.07, 0.03, 0.035], [0.19, 3.36, 0.07, 0.035, 0.045], [0.185, 3.2, 0.06, 0.02, 0.035]], CLOTH, 7, 2),
  ]
  // The head has sunk to his right, towards the shoulder.
  const head = [ball(0, 0, 0, 0.078, 0.105, 0.09, BODY, 12), ball(0, -0.015, 0.088, 0.013, 0.028, 0.018, BODY), ball(0, -0.085, 0.045, 0.055, 0.05, 0.05, HAIR), ball(0, 0.03, -0.028, 0.092, 0.105, 0.092, HAIR, 12), ball(-0.07, -0.08, -0.01, 0.035, 0.11, 0.05, HAIR), ball(0.07, -0.08, -0.03, 0.03, 0.1, 0.05, HAIR),
    tinted(new THREE.TorusGeometry(0.095, 0.017, 5, 14).rotateX(Math.PI / 2 - 0.15).translate(0, 0.062, 0), '#3a3320')]
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.42, -0.25, 0.3)).setPosition(-0.055, 4.4, 0.11)
  for (const g of head) parts.push(g.applyMatrix4(m))
  return parts
}
/** The float of silvered metal on its legs, 32 shoulders high, with red flowers and four lanterns. */
function float() {
  const L = 1.55, W = 1.02, parts: THREE.BufferGeometry[] = [], dark = '#8f8c86'
  const slab = (w: number, l: number, h: number, y: number, c: string) => { const s = new THREE.Shape(), k = 0.3; s.moveTo(-w + k, -l); s.lineTo(w - k, -l); s.lineTo(w, -l + k); s.lineTo(w, l - k); s.lineTo(w - k, l); s.lineTo(-w + k, l); s.lineTo(-w, l - k); s.lineTo(-w, -l + k); return tinted(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0), c) }
  parts.push(slab(W + 0.05, L + 0.05, 0.07, HIGH + 0.02, SILVER), slab(W - 0.03, L - 0.03, 0.34, HIGH + 0.09, dark), slab(W + 0.07, L + 0.07, 0.07, HIGH + 0.43, SILVER), slab(W - 0.06, L - 0.06, 0.02, HIGH + 0.5, '#241038'))
  // Small columns and plain panels instead of the real shields.
  for (const s of [-1, 1]) {
    for (let i = -3; i <= 3; i++) parts.push(box(0.05, 0.34, 0.07, s * (W - 0.01), HIGH + 0.26, i * 0.37, SILVER))
    for (const x of [-0.62, -0.22, 0.22, 0.62]) parts.push(box(0.07, 0.34, 0.05, x, HIGH + 0.26, s * (L - 0.01), SILVER))
    parts.push(ball(s * (W + 0.01), HIGH + 0.26, 0, 0.03, 0.12, 0.16, GOLD), ball(0, HIGH + 0.26, s * (L + 0.01), 0.15, 0.12, 0.03, GOLD))
    for (const t of [-1, 1]) { parts.push(bar([s * (W - 0.24), HIGH, t * (L - 0.28)], [s * (W - 0.24), 0.06, t * (L - 0.28)], 0.06, 0.04, dark, 8), ball(s * (W - 0.1), HIGH + 0.27, t * (L - 0.1), 0.1, 0.13, 0.1, GOLD)) }
  }
  for (const x of POLES) parts.push(bar([x, HIGH - 0.03, -POLE], [x, HIGH - 0.03, POLE], 0.055, 0.055, '#6f6a72', 8), ...[-1, 1].map(s => ball(x, HIGH - 0.03, s * (POLE + 0.02), 0.064, 0.064, 0.09, '#6b4d1e')))
  // The bell on the front poles.
  parts.push(turned([[0, 0.17], [0.045, 0.16], [0.06, 0.09], [0.075, 0.03], [0.1, 0], [0.085, 0]], 12, SILVER).translate(0, HIGH + 0.06, POLE - 0.25), bar([-0.36, HIGH + 0.02, POLE - 0.25], [-0.12, HIGH + 0.3, POLE - 0.25], 0.014, 0.014, GOLD), bar([0.36, HIGH + 0.02, POLE - 0.25], [0.12, HIGH + 0.3, POLE - 0.25], 0.014, 0.014, GOLD), bar([-0.12, HIGH + 0.3, POLE - 0.25], [0.12, HIGH + 0.3, POLE - 0.25], 0.014, 0.014, GOLD))
  // A hill of red roses under the cross.
  const red = ['#7c0c14', '#640910', '#92141b', '#520a12']
  for (let i = 0; i < 300; i++) {
    const t = Math.sqrt((i + 0.5) / 300), a = i * 2.39996, x = Math.cos(a) * t * 0.8, z = Math.sin(a) * t * 1.05 + 0.05, y = HIGH + 0.46 + 0.72 * (1 - t * t) ** 0.8, r = 0.05 + ((i * 7) % 5) * 0.005, g = new THREE.IcosahedronGeometry(r, 0).rotateY(i).rotateX(i * 2), at = g.getAttribute('position')
    for (let k = 0; k < at.count; k++) g.getAttribute('normal').setXYZ(k, at.getX(k) / r, at.getY(k) / r, at.getZ(k) / r)
    parts.push(tinted(g.translate(x, y, z), i % 9 === 4 ? '#1f3a1f' : red[(i * 5) % 4]))
  }
  for (let i = 0; i < 34; i++) { const a = (i / 34) * Math.PI * 2; parts.push(tinted(new THREE.ConeGeometry(0.05, 0.3, 4).rotateX(1.1).rotateY(a).translate(Math.sin(a) * 0.86, HIGH + 0.55, Math.cos(a) * 1.2), '#274327')) }
  for (const [x, , z] of FLOAT_LAMPS) parts.push(bar([x * 0.86, HIGH + 0.48, z * 0.92], [x, HIGH + 0.86, z], 0.022, 0.018, SILVER), turned([[0.02, 0], [0.09, 0.03], [0.12, 0.08], [0.1, 0.09]], 6, SILVER).translate(x, HIGH + 0.84, z), turned([[0.125, 0], [0.13, 0.02], [0.06, 0.1], [0.02, 0.18], [0, 0.22]], 6, SILVER).translate(x, HIGH + 1.27, z), ...[0, 1, 2, 3, 4, 5].map(k => bar([x + Math.sin(k * 1.047) * 0.105, HIGH + 0.9, z + Math.cos(k * 1.047) * 0.105], [x + Math.sin(k * 1.047) * 0.12, HIGH + 1.28, z + Math.cos(k * 1.047) * 0.12], 0.008, 0.008, '#5d5a55', 3)))
  const lamps = FLOAT_LAMPS.map(([x, y, z]): [V3, number] => [[x, y, z], 0.75])
  const body = lit(join(parts), lamps, 0.12)
  // The Christ is lit from below and from the front, like in the street.
  return join([body, lit(join(christ()), [[[-0.9, 3.1, 1.3], 1.45], [[0.7, 2.7, 1.0], 0.8], [[0, 2.7, -1.2], 0.5]], 0.07)])
}
const FLOAT_LAMPS: V3[] = [[-0.86, HIGH + 1.09, 1.34], [0.86, HIGH + 1.09, 1.34], [-0.86, HIGH + 1.09, -1.34], [0.86, HIGH + 1.09, -1.34]]

/** Copies of one shape that know which step they are at. */
class Row {
  mesh: THREE.InstancedMesh
  private gait: THREE.InstancedBufferAttribute
  private n = 0
  constructor(to: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, private max: number, shadow = true) {
    this.mesh = new THREE.InstancedMesh(geo, mat, max)
    this.gait = new THREE.InstancedBufferAttribute(new Float32Array(max), 1)
    geo.setAttribute('gait', this.gait)
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.gait.setUsage(THREE.DynamicDrawUsage)
    this.mesh.frustumCulled = false
    this.mesh.castShadow = shadow
    to.add(this.mesh)
  }
  begin() { this.n = 0 }
  add(m: THREE.Matrix4, gait: number) { if (this.n < this.max) { this.mesh.setMatrixAt(this.n, m); this.gait.setX(this.n++, gait) } }
  end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.mesh.instanceMatrix.needsUpdate = this.gait.needsUpdate = true }
}

const SWAY = `{ float way = clamp(transformed.y * 0.5, 0.0, 1.3), foot = sin(gait * 3.14159 + (leg > 0.0 ? 0.0 : 3.14159));
  if (leg != 0.0) { transformed.z += foot * 0.13 * walk; transformed.y += max(0.0, cos(gait * 3.14159 + (leg > 0.0 ? 0.0 : 3.14159))) * 0.05 * walk; }
  else { transformed.x += sin(gait * 3.14159) * 0.028 * way; transformed.z += sin(gait * 6.28318 + transformed.x * 9.0) * 0.016 * walk * (1.0 - way); } }`

export class SilencioArt {
  readonly group = new THREE.Group()
  private near: Record<Arms, Row>; private far: Record<Arms, Row>
  private things: Record<'candle' | 'lantern' | 'staff' | 'drum' | 'cross' | 'banner' | 'glass', Row>
  private flames: Row; private halos: Row; private pools: Row; private float: THREE.Mesh
  private u = { night: { value: 1 }, walk: { value: 1 }, time: { value: 0 }, one: { value: 0 } }

  constructor(scene: THREE.Scene, private march: Silencio) {
    const u = this.u, moving = (s: { vertexShader: string; uniforms: Record<string, unknown> }, still = false) => {
      s.uniforms.walk = u.walk; s.uniforms.night = u.night
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float leg, warm; ${still ? '' : 'attribute float gait;'} uniform float walk; varying float vWarm; varying vec3 vCloth;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvWarm = warm; vCloth = position; ${still ? '' : SWAY}`)
    }
    const cloth = (still: boolean) => {
      const m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 34, specular: '#4a4650' })
      m.onBeforeCompile = s => {
        moving(s, still)
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vWarm; varying vec3 vCloth; uniform float night;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          ${still ? '' : '{ float a = atan(vCloth.x, vCloth.z), low = smoothstep(1.62, 1.2, vCloth.y); normal = normalize(normal + vec3(sin(a * 9.0 + vCloth.y * 2.2 + sin(vCloth.y * 7.0) * 0.6), 0.0, cos(a * 13.0 - vCloth.y * 1.4)) * (0.1 + 0.2 * low)); }'}`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.6, 0.3) * vWarm * night * 2.0' + (still ? ';' : ' * (0.82 + 0.3 * sin(atan(vCloth.x, vCloth.z) * 11.0 + sin(vCloth.y * 5.0) * 1.3) * smoothstep(1.6, 1.25, vCloth.y));'))
      }
      m.customProgramCacheKey = () => `silencio${still}`
      return m
    }
    const robe = cloth(false), to = this.group, count = (r: Role[]) => march.people.filter(p => r.includes(p.role)).length
    const arms: Record<Arms, number> = { hold: count(['candle', 'lantern', 'staff', 'cross', 'banner', 'bell']), bear: count(['bearer']), drum: count(['drum']) }
    const all = (fine: boolean) => ({ hold: new Row(to, penitent('hold', fine), robe, arms.hold), bear: new Row(to, penitent('bear', fine), robe, arms.bear), drum: new Row(to, penitent('drum', fine), robe, arms.drum) })
    this.near = all(true); this.far = all(false)
    const warm = new THREE.MeshBasicMaterial({ color: '#ffb257', toneMapped: false })
    warm.onBeforeCompile = s => moving(s)
    const fire = new THREE.MeshBasicMaterial({ color: '#ffdf9a', toneMapped: false })
    fire.onBeforeCompile = s => moving(s)
    this.things = { candle: new Row(to, candle(), robe, count(['candle'])), lantern: new Row(to, lantern(), robe, count(['lantern'])), staff: new Row(to, staff(), robe, count(['staff', 'bell'])), drum: new Row(to, drum(), robe, count(['drum'])), cross: new Row(to, cross(), robe, 1), banner: new Row(to, banner(), robe, 1), glass: new Row(to, lit(glass(), []), warm, count(['lantern']) + 4, false) }
    const lights = count(['candle', 'lantern']) + 4
    this.flames = new Row(to, lit(tinted(new THREE.SphereGeometry(1, 6, 6).scale(0.016, 0.05, 0.016).translate(0, 0.02, 0)), []), fire, lights, false)
    const halo = new THREE.ShaderMaterial({
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, uniforms: { night: u.night, time: u.time },
      vertexShader: 'attribute float gait; uniform float time; varying vec2 at; varying float power; void main(){ at = position.xy * 2.0; power = 0.86 + 0.14 * sin(time * 9.0 + gait * 40.0) * sin(time * 5.3 + gait * 17.0); vec4 p = viewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float wide = length(instanceMatrix[0].xyz); p.xy += position.xy * wide; p.z += 0.12; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform float night; varying vec2 at; varying float power; void main(){ float d = length(at); if (d > 1.0) discard; gl_FragColor = vec4(vec3(1.0, 0.62, 0.26) * (pow(1.0 - d, 2.8) * 0.62 + exp(-d * d * 90.0) * 0.5) * power * night, 1.0); }',
    })
    this.halos = new Row(to, new THREE.PlaneGeometry(1, 1), halo, lights, false)
    const pool = halo.clone()
    pool.uniforms = { night: u.night, time: u.time }
    pool.polygonOffset = true; pool.polygonOffsetFactor = -4; pool.polygonOffsetUnits = -4
    pool.vertexShader = 'attribute float gait; uniform float time; varying vec2 at; varying float power; void main(){ at = position.xz * 2.0; power = 0.9 + 0.1 * sin(time * 9.0 + gait * 40.0); gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }'
    pool.fragmentShader = 'uniform float night; varying vec2 at; varying float power; void main(){ float d = length(at); if (d > 1.0) discard; gl_FragColor = vec4(vec3(1.0, 0.56, 0.24) * pow(1.0 - d, 1.7) * 0.3 * power * night, 1.0); }'
    this.pools = new Row(to, new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), pool, lights, false)
    this.pools.mesh.renderOrder = 1; this.halos.mesh.renderOrder = 3
    this.float = new THREE.Mesh(float(), cloth(true))
    this.float.castShadow = true
    to.add(this.float)
    to.visible = false
    scene.add(to)
  }

  draw(eye: { x: number; z: number }, time: number, night: number, low: boolean) {
    const g = this.march, far = g.out ? g.far(eye) : 1e9
    this.group.visible = far < 210
    if (!this.group.visible) return
    this.u.night.value = Math.max(0.15, night); this.u.time.value = time % 1000; this.u.walk.value = Math.min(1, g.speed * 2)
    const rows = [...Object.values(this.near), ...Object.values(this.far), ...Object.values(this.things), this.flames, this.halos, this.pools]
    for (const r of rows) r.begin()
    const m = new THREE.Matrix4(), q = new THREE.Matrix4(), v = new THREE.Vector3(), steps = g.walked * 2, close = low ? 7 : 24
    const light = (x: number, y: number, z: number, gait: number, flame: boolean, size: number) => { // in the world
      if (flame) this.flames.add(q.makeTranslation(x, y, z), gait)
      this.halos.add(q.makeScale(size, size, size).setPosition(x, y + 0.03, z), gait)
      if (Math.hypot(x - eye.x, z - eye.z) < 60) this.pools.add(q.makeScale(3.6, 1, 3.6).setPosition(x, 0.05, z), gait)
    }
    for (const p of g.people) {
      const at = g.place(p), d = Math.hypot(at.x - eye.x, at.z - eye.z)
      if (d > 190 || !lens.sees(at.x, 0, at.z)) continue
      const gait = steps + p.phase, s = Math.sin(at.heading), c = Math.cos(at.heading), kind: Arms = p.role === 'bearer' ? 'bear' : p.role === 'drum' ? 'drum' : 'hold'
      m.makeRotationY(at.heading).scale(v.set(1, p.tall, 1)).setPosition(at.x, 0, at.z)
      ;(d < close ? this.near : this.far)[kind].add(m, gait)
      if (p.role === 'bearer') continue
      this.things[p.role === 'bell' ? 'staff' : p.role].add(m, gait)
      if (p.role !== 'candle' && p.role !== 'lantern') continue
      const [x, y, z] = p.role === 'candle' ? CANDLE : LANTERN, sway = Math.sin(gait * Math.PI) * 0.028 * Math.min(1.3, y / 2)
      if (p.role === 'lantern') this.things.glass.add(m, gait)
      light(at.x + (x + sway) * c + z * s, y * p.tall, at.z - (x + sway) * s + z * c, gait, p.role === 'candle', p.role === 'candle' ? 0.75 : 1.25)
    }
    const f = g.float(), s = Math.sin(f.heading), c = Math.cos(f.heading), lift = 0.06 * (1 - g.down), roll = Math.sin(steps * Math.PI) * 0.007
    this.float.position.set(f.x, lift - 0.06, f.z); this.float.rotation.set(0, f.heading, -roll)
    for (const [x, y, z] of FLOAT_LAMPS) light(f.x + x * c + z * s, y + lift - 0.06, f.z - x * s + z * c, x + z, true, 1.3)
    for (const r of rows) r.end()
  }
}
