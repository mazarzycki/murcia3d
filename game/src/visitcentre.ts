import * as THREE from 'three'
import type { City } from './city'
import type { Collision } from './collision'
import { box, join, tinted } from './shapes'
import { dark } from './textures'

/**
 * The visitor centre of San Cayetano at the foot of the castle of Monteagudo: folded boxes of rusty steel with curved cuts on walls of raw concrete,
 * around a courtyard with long benches. You can walk below them. Corners and heights were read from the published plans of the architects and laid
 * over the map with the chapel as the common point. In reality the street in the north lies nine metres higher. See FACTS.md.
 */
type P2 = [number, number]
/** From the plans to the map: the north-western corner of the chapel is at the same place in all of them. */
const up = (x: number, y: number): P2 => [2606.15 + (x - 653) / 11.1, -3971.45 + (y - 420) / 11.1], low = (x: number, y: number): P2 => [2606.15 + (x - 650) / 11.1, -3971.45 + (y - 447) / 11.1]
/** Upper floor: corners in the plan and the height of the roof there; the last number is its underside. */
const BOXES: [p: [number, number, number][], under: number][] = [
  [[[480, 662, 7.9], [556, 663, 7.9], [560, 555, 7.9], [540, 540, 8.3], [470, 490, 8.4], [482, 592, 7.9]], 2.95],
  [[[470, 490, 8.4], [540, 540, 8.3], [546, 412, 9.7], [466, 440, 9.7]], 3.5],
  [[[466, 440, 9.7], [546, 412, 9.7], [497, 378, 9.9], [495, 332, 10.6], [468, 290, 11]], 4.1],
  [[[417, 262, 10.8], [468, 290, 11], [495, 332, 10.6], [530, 325, 10.2], [528, 292, 11.4], [552, 283, 11.6], [541, 176, 12.8], [468, 176, 12.9], [420, 228, 11.6]], 4.3],
  [[[552, 283, 10.6], [568, 318, 9.6], [622, 297, 9.5], [630, 257, 10.4], [640, 180, 12], [541, 178, 12.2]], 4.1],
  [[[630, 257, 9.8], [643, 296, 8.8], [727, 289, 8.8], [722, 190, 10.6], [641, 181, 11.4]], 3.9],
  [[[722, 200, 10.2], [727, 289, 8.8], [740, 350, 8.6], [725, 388, 8.4], [745, 468, 8.2], [756, 466, 8.2], [767, 530, 7.9], [866, 500, 7.9], [805, 343, 8.5], [766, 255, 9.4], [745, 216, 9.9]], 3.6],
]
/** Blocks of concrete below them, and thick walls as lines. */
const BLOCKS: P2[][] = [[[474, 522], [542, 516], [539, 573], [487, 582]], [[449, 296], [473, 296], [473, 470], [446, 470]], [[501, 265], [543, 264], [548, 281], [565, 320], [508, 342], [499, 313]], [[618, 297], [684, 269], [700, 284], [702, 305], [651, 312], [618, 307]], [[723, 290], [742, 288], [751, 320], [769, 385], [769, 408], [750, 409], [736, 369]], [[795, 407], [820, 400], [856, 494], [844, 499], [820, 475]]]
const WALLS: [P2[], number][] = [[[[449, 296], [470, 246], [470, 205], [570, 205], [640, 211], [724, 222], [732, 244], [747, 245], [766, 280], [820, 400]], 4.4], [[[503, 408], [548, 441], [546, 473]], 3.6], [[[762, 500], [770, 538]], 3.2]]
/** Fences and gates of cut steel, open to look through. */
const GATES: [P2[], number][] = [[[[489, 606], [487, 674], [553, 687], [716, 689], [703, 640]], 2.2], [[[844, 499], [770, 538]], 2.3], [[[444, 470], [444, 488], [474, 522]], 0], [[[553, 575], [645, 540]], 0], [[[684, 269], [723, 290]], 3.6], [[[473, 296], [499, 313]], 3.8]]
const BENCH: P2[][] = [[[545, 352], [573, 347], [610, 466], [582, 473]], [[683, 348], [712, 341], [746, 466], [730, 470]]]
const TREES: P2[] = [[620, 400], [675, 407], [651, 436]]
/** Old houses in the land registry that stood where the centre and its street are today. */
const GONE: [number, number, number][] = [[123, 2603, -4004], [149, 2616, -4004]]
export const MONTE_CARD: P2 = low(606, 442)

export function plantCentre(city: City) {
  city.buildings = city.buildings.filter(b => !GONE.some(([s, x, z]) => b.s === s && Math.hypot(b.r[0][0] - x, b.r[0][1] - z) < 14))
  const own = (city.planted ??= []); for (const [x, y] of TREES) { const p = low(x, y); own.push(...p, 13, 0.42, 1.15, 0) }
}

/** Rust with panels of one metre and curved cuts, or only the curves for the gates. */
function picture(gate: boolean) {
  const c = document.createElement('canvas'), N = 1024; c.width = c.height = N; const g = c.getContext('2d')!; let s = 77; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }, U = N / 4
  if (!gate) {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const l = 31 + r() * 10; g.fillStyle = `hsl(${15 + r() * 6}, ${42 + r() * 10}%, ${l}%)`; g.fillRect(i * U, j * U, U, U); for (let k = 0; k < 60; k++) { g.fillStyle = `hsla(${12 + r() * 12}, 60%, ${l - 9 + r() * 20}%, .16)`; g.beginPath(); g.ellipse(i * U + r() * U, j * U + r() * U, 6 + r() * 38, 4 + r() * 24, r() * 3, 0, 7); g.fill() } }
    g.strokeStyle = 'rgba(40,16,8,.75)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * U, 0); g.lineTo(i * U, N); g.moveTo(0, i * U); g.lineTo(N, i * U); g.stroke() }
  } else { g.strokeStyle = '#6b3a26'; g.lineWidth = 34; for (const y of [12, N / 2, N - 12]) { g.beginPath(); g.moveTo(0, y); g.lineTo(N, y); g.stroke() } }
  g.lineCap = 'round'; g.lineWidth = gate ? 26 : 9; g.strokeStyle = gate ? '#7a4129' : '#190a06'
  const M = gate ? 9 : 8, W = N / M; for (let i = 0; i < M * M; i++) { // one curve in every square of a grid, moved a little, so that none is empty
    const x = ((i % M) + 0.5 + (r() - 0.5) * 0.7) * W, y = (Math.floor(i / M) + 0.5 + (r() - 0.5) * 0.7) * W, a = r() * 6.3, q = gate ? W * (0.46 + r() * 0.24) : W * (0.42 + r() * 0.5), e = 0.6 + r() * 0.4, from = r() * 6.3, arc = gate ? 6.3 : 2.2 + r() * 2.6
    if (!gate) g.setLineDash([60 + r() * 70, 13]); for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { if (x + dx < -160 || x + dx > N + 160 || y + dy < -160 || y + dy > N + 160) continue; g.beginPath(); g.ellipse(x + dx, y + dy, q, q * e, a, from, from + arc); g.stroke() }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t
}
/** Walls and ceilings with the picture measured in metres. */
class Sheets {
  pos: number[] = []; uv: number[] = []; nor: number[] = []
  quad(p: number[][], uv: P2[]) { const u = new THREE.Vector3(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]), v = new THREE.Vector3(p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]), n = u.cross(v).normalize(); for (const i of [0, 1, 2, 0, 2, 3]) { this.pos.push(...p[i]); this.uv.push(...uv[i]); this.nor.push(n.x, n.y, n.z) } }
  wall(a: P2, b: P2, y0: number, y1: number, h0: number, h1: number, s = 0) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); this.quad([[a[0], y0, a[1]], [b[0], y1, b[1]], [b[0], h1, b[1]], [a[0], h0, a[1]]], [[s / 4, y0 / 4], [(s + l) / 4, y1 / 4], [(s + l) / 4, h1 / 4], [s / 4, h0 / 4]]) }
  /** A floor or a roof; heights follow the corners. */
  cover(p: P2[], y: number[], down = false) { const v = p.map(([x, z]) => new THREE.Vector2(x, z)); for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(v, [])) { const t = [i, j, k].map(q => [p[q][0], y[q], p[q][1]]), a = (t[1][2] - t[0][2]) * (t[2][0] - t[0][0]) - (t[1][0] - t[0][0]) * (t[2][2] - t[0][2]), o = a > 0 !== down ? t : [t[0], t[2], t[1]], n = new THREE.Vector3(o[1][0] - o[0][0], o[1][1] - o[0][1], o[1][2] - o[0][2]).cross(new THREE.Vector3(o[2][0] - o[0][0], o[2][1] - o[0][1], o[2][2] - o[0][2])).normalize(); for (const q of o) { this.pos.push(...q); this.uv.push(q[0] / 4, q[2] / 4); this.nor.push(n.x, n.y, n.z) } } }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); return g }
}

export class VisitCentre {
  readonly group = new THREE.Group()
  constructor(world: Collision) {
    if (typeof document === 'undefined') { this.solid(world); return }
    this.solid(world)
    const rust = new Sheets(), open = new Sheets(), hard: THREE.BufferGeometry[] = [], flat = (g: THREE.BufferGeometry) => { const q = g.index ? g.toNonIndexed() : g; if (q.getAttribute('uv')) q.deleteAttribute('uv'); return q }
    for (const [box_, under] of BOXES) { const p = box_.map(([x, y]) => up(x, y)), h = box_.map(q => q[2]); let s = 0; p.forEach((a, i) => { const j = (i + 1) % p.length, b = p[j]; rust.wall(a, b, under, under, h[i], h[j], s); s += Math.hypot(b[0] - a[0], b[1] - a[1]) }); rust.cover(p, h); rust.cover(p, h.map(() => under), true) }
    const CON = '#c3beb3', solid = (p: P2[], h: number, c: string, y = 0) => { const s = new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z))); hard.push(flat(tinted(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0), c))) }
    const strip = (p: P2[], h: number, w: number, c: string, y = 0) => { for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = -Math.atan2(b[1] - a[1], b[0] - a[0]); hard.push(flat(box(l + w, h, w, 0, y + h / 2, 0, c)).applyMatrix4(new THREE.Matrix4().makeRotationY(t).setPosition((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2))) } }
    for (const [i, b] of BLOCKS.entries()) { const p = b.map(q => low(...q)); solid(p, [2.95, 4.1, 4.3, 4.1, 3.6, 3.6][i], CON); for (let y = 0.62; y < 3.6; y += 0.62) p.forEach((a, k) => strip([a, p[(k + 1) % p.length]], 0.012, 0.02, '#a9a498', y)) } // traces of the boards
    for (const [w, h] of WALLS) { const p = w.map(q => low(...q)); strip(p, h, 0.34, CON); for (let y = 0.62; y < h; y += 0.62) strip(p, 0.012, 0.36, '#a9a498', y) }
    for (const b of BENCH) { const p = b.map(q => low(...q)); solid(p, 0.46, '#d0cbc0'); const m = (i: number, j: number, k: number): P2 => [p[i][0] + (p[j][0] - p[i][0]) * k, p[i][1] + (p[j][1] - p[i][1]) * k]; solid([m(0, 1, 0.62), m(0, 1, 0.86), m(3, 2, 0.86), m(3, 2, 0.62)], 0.22, '#e6e1d2', 0.46) }
    for (const [w, h] of GATES) if (h) { const p = w.map(q => low(...q)); let s = 0; for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], y = h > 3 ? 0 : 0.35; open.wall(a, b, y, y, h, h, s); s += Math.hypot(b[0] - a[0], b[1] - a[1]) } if (h < 3) strip(p, 0.35, 0.3, CON); strip(p, 0.07, 0.07, '#6b3a26', h - 0.05) }
    for (const [x, y] of TREES) { const [px, pz] = low(x, y); hard.push(flat(tinted(new THREE.RingGeometry(0.16, 0.62, 20).rotateX(-Math.PI / 2).translate(px, 0.03, pz), '#4a3a30'))) }
    { let s = 5; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }, [x, z] = low(628, 645); for (let i = 0; i < 46; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 1.7; hard.push(flat(tinted(new THREE.DodecahedronGeometry(0.14 + r() * 0.16, 0).rotateY(r() * 3).translate(x + Math.cos(a) * q, 0.1 + (1.7 - q) * 0.22 * r(), z + Math.sin(a) * q), ['#cdbb98', '#b9a684', '#d9c9a8'][i % 3]))) } } // stones from the excavation

    const steel = new THREE.MeshLambertMaterial({ map: picture(false), side: THREE.DoubleSide }), gate = new THREE.MeshLambertMaterial({ map: picture(true), side: THREE.DoubleSide, alphaTest: 0.5 }), con = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
    steel.onBeforeCompile = s => { s.uniforms.night = dark.night; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHigh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHigh = position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float night; varying float vHigh;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat cut_ = 1.0 - smoothstep(0.02, 0.06, dot(diffuseColor.rgb, vec3(0.33)));\ntotalEmissiveRadiance += (diffuseColor.rgb * 0.5 * exp(-max(vHigh - 2.5, 0.0) * 0.3) + cut_ * vec3(0.95, 0.8, 0.35) * 0.35) * night;') } // light shines through the cuts
    for (const [g, m] of [[rust.done(), steel], [open.done(), gate], [join(hard), con]] as const) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; this.group.add(o) }
  }
  private solid(world: Collision) {
    for (const b of BLOCKS) world.addRoom(b.map(q => low(...q)).flat(), 4); for (const [w, h] of WALLS) world.addRail(w.map(q => low(...q)).flat(), h); for (const [w, h] of GATES) if (h) world.addRail(w.map(q => low(...q)).flat(), h); for (const b of BENCH) world.addRoom(b.map(q => low(...q)).flat(), 0.5)
  }
  draw(eye: THREE.Vector3) { this.group.visible = Math.hypot(eye.x - 2604, eye.z + 3972) < 700 }
}
