import * as THREE from 'three'
import { join, tinted, Copies, lens } from './shapes'
import { WATER_Y } from './collision'
import type { Folk } from './folk'

export type Style = 'short' | 'long' | 'tail' | 'bun' | 'curls'
export interface Look { shirt: number; trousers: number; skin: number; hair: number; long: boolean; size: number; /** Never a skirt or bag. */ plain?: boolean; woman?: boolean; /** Without it, `long` decides. */ style?: Style; beard?: boolean; /** The colour of the shirt matters. */ own?: boolean; /** Which of the real models, otherwise chance decides. */ model?: number; /** What keeps the natural colour of the model: s(hirt), t(rousers), h(air). */ keep?: string }
/** For people who do not walk. Heights and distances forward in metres, for a person of normal size. */
export interface Pose {
  drop: number // how much lower the hips are than when standing
  lean: number // upper body forward
  hands: [[number, number], [number, number]] // left, right: height above the ground, distance in front
  feet: [[number, number], [number, number]]
  roll?: number; helmet?: number; /** A helmet for motorcycles, round the whole head. */ full?: boolean; cup?: boolean
}
/** What is needed to draw someone. flat: 0 upright, 1 swimming. down: 0 standing, 1 lying on the ground. */
export interface Figure { x: number; y: number; z: number; heading: number; pace: number; stride: number; flat: number; down: number; look: Look; wave?: number; pose?: Pose | null; /** Always drawn as a simple figure. */ simple?: boolean; /** Holds a lead: 1 left, -1 right. */ lead?: number; /** This is you. */ me?: boolean }

const SKIN = [0xf0c8a4, 0xe0ac84, 0xc98d64, 0x9a6544, 0x6b4430], HAIR = [0x1d1512, 0x3a2618, 0x6b4526, 0x9c7440, 0x8d8a86]
const SHIRT = [0xf3efe4, 0xc44536, 0x2f5d8a, 0xe2a63b, 0x3f7a5a, 0x6b5468, 0x2b2d33, 0xd98c8c, 0x8fb7c9, 0xb8bf6a], TROUSERS = [0x2f4a66, 0x24262b, 0x8a7458, 0x5b5f66, 0xc9bca0, 0x4a5046]
export function randomLook(r: () => number): Look {
  const of = (l: number[]) => l[Math.floor(r() * l.length)]
  const l: Look = { shirt: of(SHIRT), trousers: of(TROUSERS), skin: of(SKIN), hair: of(HAIR), long: r() < 0.45, size: 0.92 + r() * 0.14 }, mix = Math.floor(l.size * 1e4)
  l.woman = l.long || mix % 10 === 0
  l.style = l.long ? (['long', 'long', 'tail', 'bun', 'curls'] as const)[mix % 5] : mix % 9 === 1 ? 'curls' : 'short'
  if (l.woman) l.size *= 0.96
  else l.beard = mix % 4 === 1
  return l
}
/** For the men's teams and their referees. */
export const asMan = (l: Look): Look => ({ ...l, long: false, woman: false, style: l.style === 'curls' ? 'curls' : 'short' })
/** The real models in their order (folk/cast.txt): how the simple figure should look until they arrive, and what can be dyed. */
export const PERSONS: { style: Style; skin: number; hair: number; dye: string; beard?: boolean }[] = ([
  ['tail', 0, 0xd6b069, 'sth'], ['tail', 0, 0x3a2618, 'sh'], ['long', 1, 0x241812, 'th'], ['short', 0, 0x241812, 'th'], ['tail', 0, 0x3a2618, 'th'], ['long', 0, 0x3a2618, 'sth'], ['bun', 0, 0x6b4526, 'th'],
  ['tail', 0, 0x3a2618, 'h'], ['short', 0, 0xd6b069, 'th'], ['short', 0, 0x6b4526, 'th'], ['bun', 0, 0xd6b069, 'sth'], ['curls', 2, 0x241812, 'h'], ['short', 3, 0x241812, 'h'], ['short', 0, 0x241812, 'th'],
  ['short', 0, 0x3a2618, 'sh'], ['short', 1, 0x241812, 'sth'], ['short', 0, 0x8d8a86, 'th'], ['curls', 3, 0x241812, 'th', true], ['short', 1, 0x8d8a86, 'th', true], ['curls', 1, 0x6b4526, 'sth'], ['short', 1, 0x3a2618, 'sth'],
  ['short', 0, 0x6b4526, 'sth'], ['short', 4, 0x241812, 't'], ['short', 1, 0x3a2618, 't'], ['short', 0, 0x6b4526, 'st'], ['short', 0, 0x9c7440, 'sth'], ['short', 3, 0x241812, 't', true], ['short', 0, 0x241812, 'h'],
] as [Style, number, number, string, boolean?][]).map(([style, skin, hair, dye, beard]) => ({ style, skin: [0xf0c8a4, 0xe0ac84, 0xc98d64, 0x9a6544, 0x6b4430][skin], hair, dye, beard }))
export const WOMEN = 14 // the first ones in the list
/** Who looks most like a character from before the real models: the same skin first, then beard, hair and clothes that take your colours. */
export function likeness(l: Look) {
  const far = (a: number, b: number) => Math.hypot((a >> 16) - (b >> 16), ((a >> 8) & 255) - ((b >> 8) & 255), (a & 255) - (b & 255)), style = l.style ?? (l.long ? 'long' : 'short')
  let best = 0, score = 1e9
  PERSONS.forEach((p, i) => {
    if (i < WOMEN !== !!l.woman) return
    const s = far(p.skin, l.skin) * 0.9 + (p.style === style ? 0 : style === 'bun' && p.style === 'tail' ? 12 : 32) + (!!p.beard === !!l.beard ? 0 : 34) + (p.dye.includes('h') ? 0 : far(p.hair, l.hair) * 0.4) + (p.dye.includes('s') ? 0 : 26) + (p.dye.includes('t') ? 0 : 12)
    if (s < score) { score = s; best = i }
  })
  return best
}
/** What changes when you become somebody else: their hair, their clothes. */
export const become = (i: number): Partial<Look> => ({ model: i, keep: 'sth', woman: i < WOMEN, size: i < WOMEN ? 0.96 : 1, style: PERSONS[i].style, long: PERSONS[i].style === 'long', beard: !!PERSONS[i].beard, skin: PERSONS[i].skin, hair: PERSONS[i].hair })
/** Two ways to begin. Everything about them can be changed. */
export const HEROINE: Look = { shirt: 0x7a4f79, trousers: 0x24262b, skin: 0xd9a077, hair: 0x3a2618, long: true, size: 0.96, plain: true, woman: true, style: 'tail', model: 0, keep: '' }
export const HERO: Look = { shirt: 0xf3efe4, trousers: 0x2f4a66, skin: 0xd9a077, hair: 0x3a2618, long: false, size: 1, plain: true, model: 20, keep: '' }
/** What hangs in your wardrobe. */
export const CLOTHES = { shirt: [0xf3efe4, 0xc8232c, 0x2f5d8a, 0xe2a63b, 0x3f7a5a, 0x7a4f79, 0x2b2d33, 0x8fb7c9], trousers: [0x2f4a66, 0x24262b, 0x8a7458, 0x5b5f66, 0xc9bca0, 0x44523f], skin: [0xf0c8a4, 0xd9a077, 0xc98d64, 0x9a6544, 0x6b4430] }
export const STYLES: Style[] = ['short', 'curls', 'long', 'tail', 'bun']
export const HAIRS = [0x241812, 0x3a2618, 0x6b4526, 0x9c7440, 0xd6b069, 0x8d8a86]

const BAGS = [0x2b2d33, 0x7a2f24, 0x2f4a66, 0x4a5a3c]
const HIP = 0.92, KNEE = 0.44, NECK = 1.42

/** Colour of a detail, relative to the colour of the part it sits on. Values above 1 are brighter. */
const spot = (g: THREE.BufferGeometry, r: number, gr = r, bl = r) => { const o = tinted(g), c = o.getAttribute('color'); for (let i = 0; i < c.count; i++) c.setXYZ(i, r, gr, bl); return o }
const ball = (r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, n = 10) => new THREE.SphereGeometry(r, n, Math.max(5, n - 2)).scale(sx, sy, sz).translate(x, y, z)

/** Head with brows, eyes, nose, mouth and ears. */
function headShape(woman = false) {
  const skull = new THREE.SphereGeometry(0.108, 20, 16), p = skull.getAttribute('position')
  for (let i = 0; i < p.count; i++) { // narrower towards the chin, flatter face
    const y = p.getY(i) / 0.108, low = Math.max(0, -y), z = p.getZ(i)
    p.setXYZ(i, p.getX(i) * (0.93 - low * low * (woman ? 0.46 : 0.36)), p.getY(i) * 1.2, z * (z > 0 ? 0.95 - low * 0.05 : 1.05 - low * 0.35))
  }
  skull.computeVertexNormals()
  const parts = [tinted(skull.translate(0, 1.615, 0.008)), tinted(new THREE.CylinderGeometry(0.047, 0.058, 0.14, 12).translate(0, 1.47, -0.008)),
    tinted(ball(0.017, 0, 1.592, 0.113, 0.85, 1.25, 1)), woman ? spot(ball(0.02, 0, 1.553, 0.098, 1.25, 0.34, 0.55), 0.95, 0.36, 0.4) : spot(ball(0.02, 0, 1.553, 0.098, 1.35, 0.26, 0.5), 0.82, 0.5, 0.5)]
  for (const x of [-1, 1]) parts.push(
    spot(ball(0.0155, x * 0.037, 1.627, 0.0945, 1.15, 0.72, 0.6), 1.3, 1.5, 1.75), spot(ball(0.0078, x * 0.036, 1.627, 0.1025, 1, 1, 0.5), 0.1),
    spot(ball(0.02, x * 0.038, woman ? 1.655 : 1.652, 0.097, 1.15, woman ? 0.13 : 0.2, 0.45), 0.25, 0.2, 0.18), ...(woman ? [spot(ball(0.018, x * 0.0385, 1.637, 0.0975, 1.12, 0.17, 0.5), 0.1)] : []), spot(ball(0.024, x * 0.1, 1.612, -0.004, 0.42, 1.2, 0.8), 0.93, 0.86, 0.85))
  return join(parts)
}
/** Rounded clothing, wider or narrower at each height. */
const cloth = (rows: [r: number, y: number][], deep: number, sides = 18) => new THREE.LatheGeometry((rows[0][1] > rows[rows.length - 1][1] ? [...rows].reverse() : rows).map(([r, y]) => new THREE.Vector2(r, y)), sides).scale(1, 1, deep)

const DEG = Math.PI / 180
/** Slopes from the neck down to the sleeve. */
const shoulder = (r: number, side: number, x: number) => new THREE.SphereGeometry(r, 16, 12).scale(1.38, 0.66, 0.8).rotateZ(-0.42 * side).translate(side * x, 1.374, -0.002)
/** A layer on the skull. For each direction (0 is the face, 180 the back) it runs from one angle below the crown to another, in degrees. */
function onSkull(from: (a: number) => number, to: (a: number) => number, thick: (t: number) => number, wide = 180) {
  const pos: number[] = [], idx: number[] = [], N = 36, M = 10
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    const a = -wide + (i / N) * wide * 2, t = j / M, down = (from(Math.abs(a)) + (to(Math.abs(a)) - from(Math.abs(a))) * t) * DEG, y = Math.cos(down), low = Math.max(0, -y), x = Math.sin(down) * Math.sin(a * DEG), z = Math.sin(down) * Math.cos(a * DEG), k = 0.108 * (1 + thick(t))
    pos.push(x * k * (0.93 - low * low * 0.36), 1.615 + y * k * 1.2, 0.008 + z * k * (z > 0 ? 0.95 - low * 0.05 : 1.05 - low * 0.35))
    if (i < N && j < M) { const n = i * (M + 1) + j; idx.push(n, n + 1, n + M + 1, n + 1, n + M + 2, n + M + 1) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
/** Smooth curve through values at 0, 45, 90, 135 and 180 degrees. */
const around = (...v: number[]) => (a: number) => { const k = Math.min(3.9999, a / 45), i = Math.floor(k), t = k - i, u = t * t * (3 - 2 * t); return v[i] * (1 - u) + v[i + 1] * u }
/** Long hair from the temples round the back, down to the shoulders. */
function drape() {
  const pos: number[] = [], idx: number[] = [], N = 26, M = 8
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    const a = (66 + (i / N) * 228) * DEG, t = j / M, edge = Math.abs(i / N - 0.5) * 2, wide = 0.101 + 0.023 * Math.sin(Math.min(1, t * 1.9) * 1.571) - 0.02 * t * t
    pos.push(Math.sin(a) * wide, 1.675 - t * (0.255 - edge * edge * 0.05), -0.002 + Math.cos(a) * (wide + 0.008) * (1 - t * 0.12) - t * 0.012)
    if (i < N && j < M) { const n = i * (M + 1) + j; idx.push(n, n + 1, n + M + 1, n + 1, n + M + 2, n + M + 1) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
/** A woman's upper body: narrower, with a waist, and one smooth surface at the front. */
function blouse() {
  const rows = new THREE.CatmullRomCurve3([[0.172, -0.03], [0.163, 0.03], [0.136, 0.13], [0.14, 0.23], [0.155, 0.34], [0.156, 0.43], [0.13, 0.515], [0.066, 0.55], [0.045, 0.56]].map(([r, y]) => new THREE.Vector3(r, y, 0))).getPoints(26).map(p => [p.x, p.y] as [number, number])
  const g = cloth([[0, -0.03], ...rows, [0, 0.56]], 0.64, 32), p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)), z = p.getZ(i); if (z > 0) p.setZ(i, z + 0.034 * Math.exp(-(((p.getY(i) - 0.35) / 0.085) ** 2)) * Math.exp(-(((x - 0.05) / 0.068) ** 2))) }
  g.computeVertexNormals()
  return g.translate(0, 0.9, 0)
}

/** A skirt with the blouse tucked in: tight at the waist, wider below. */
function skirt() {
  const g = cloth([[0.164, 0.96], [0.174, 0.9], [0.185, 0.85], [0.203, 0.72], [0.235, 0.53], [0.228, 0.525]], 1, 24), p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * (0.7 + 0.1 * Math.min(1, (0.96 - p.getY(i)) / 0.25)))
  g.computeVertexNormals()
  return g
}

/** Angles of two joints, so that a limb of two parts ends at a point below (down) and in front (out) of where it begins. */
export function reach(down: number, out: number, first: number, second: number, knee: boolean): [number, number] {
  const d = Math.min(first + second - 0.002, Math.max(Math.abs(first - second) + 0.01, Math.hypot(down, out))), way = Math.atan2(out, down)
  const a = Math.acos(Math.max(-1, Math.min(1, (first * first + d * d - second * second) / (2 * first * d)))), k = Math.PI - Math.acos(Math.max(-1, Math.min(1, (first * first + second * second - d * d) / (2 * first * second))))
  return knee ? [-(way + a), k] : [-(way - a), -k]
}

export class Crowd {
  /** The realistic people, when they have arrived. Everybody they cannot draw stays a simple figure. */
  folk: Folk | null = null
  private cup: Copies; private phone: Copies; private helmet: Copies; private dome: Copies
  private torso: Copies; private hips: Copies; private head: Copies; private torsoW: Copies; private hipsW: Copies; private headW: Copies; private beard: Copies; private hair: Record<Style, Copies>; private skirt: Copies; private bag: Copies
  private thigh: Copies; private shin: Copies; private upper: Copies; private fore: Copies
  constructor(scene: THREE.Scene, max: number) {
    const plain = new THREE.MeshLambertMaterial({ vertexColors: true }), fabric = new THREE.MeshLambertMaterial({ vertexColors: true })
    fabric.onBeforeCompile = s => { // soft folds, deeper where the body bends
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFold;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFold = position;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFold;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 q = vFold * vec3(17.0, 25.0, 17.0);
          vec3 fold = vec3(sin(q.y + sin(q.x * 1.3 + q.z) * 1.6), sin(q.y * 1.7 + q.x * 0.8 + 2.0) * 0.8, sin(q.y * 0.8 + q.z * 1.4 + sin(q.x) * 1.2));
          normal = normalize(normal + fold * 0.17); }`)
    }
    const make = (g: THREE.BufferGeometry, m: THREE.Material, n = 1) => new Copies(scene, g, m, max * n)
    const shoulders = [-1, 1].map(x => tinted(shoulder(0.077, x, 0.146)))
    this.torso = make(join([tinted(cloth([[0, -0.03], [0.172, -0.03], [0.17, 0.02], [0.152, 0.13], [0.158, 0.24], [0.178, 0.36], [0.18, 0.44], [0.15, 0.515], [0.075, 0.55], [0.05, 0.56], [0, 0.56]], 0.64).translate(0, 0.9, 0)), ...shoulders,
      spot(new THREE.TorusGeometry(0.058, 0.013, 6, 16).rotateX(Math.PI / 2 - 0.2).translate(0, 1.448, 0), 0.8)]), fabric)
    this.hips = make(join([tinted(cloth([[0, -0.12], [0.1, -0.11], [0.158, -0.03], [0.162, 0.03], [0.15, 0.07], [0, 0.07]], 0.61).translate(0, 0.88, 0))]), fabric)
    this.torsoW = make(join([tinted(blouse()), ...[-1, 1].map(x => tinted(shoulder(0.069, x, 0.128))), spot(new THREE.TorusGeometry(0.052, 0.011, 6, 16).rotateX(Math.PI / 2 - 0.2).translate(0, 1.448, 0), 0.8)]), fabric)
    this.hipsW = make(tinted(cloth([[0, -0.12], [0.108, -0.11], [0.167, -0.035], [0.16, 0.02], [0.146, 0.07], [0, 0.07]], 0.61).translate(0, 0.88, 0)), fabric)
    this.head = make(headShape(), plain)
    this.headW = make(headShape(true), plain)
    const hair = (g: THREE.BufferGeometry[]) => join(g.map(o => tinted(o))), full = (t: number) => 0.02 + 0.13 * Math.sqrt(1 - t ** 5), none = () => 0
    const strands = fabric.clone()
    strands.onBeforeCompile = fabric.onBeforeCompile
    strands.side = THREE.DoubleSide
    const pinned = onSkull(none, around(50, 72, 88, 112, 122), t => 0.02 + 0.095 * Math.sqrt(1 - t ** 5))
    const short = make(hair([onSkull(none, around(49, 66, 84, 112, 121), full), ball(0.05, 0.028, 1.727, 0.045, 1.25, 0.42, 0.95, 12)]), strands)
    const long = make(hair([onSkull(none, around(46, 68, 96, 116, 124), full), drape(), ball(0.088, 0, 1.53, -0.05, 1, 1.35, 0.6, 12)]), strands)
    const tail = make(hair([pinned, ball(0.03, 0, 1.672, -0.13, 1, 1, 1), ball(0.041, 0, 1.575, -0.166, 0.85, 2.3, 0.75, 12), ball(0.03, 0, 1.455, -0.155, 0.8, 1.7, 0.7)]), strands)
    const bun = make(hair([pinned.clone(), ball(0.054, 0, 1.738, -0.085, 1.05, 0.92, 1, 14)]), strands)
    const curl = Array.from({ length: 34 }, (_, i) => { const y = 1 - i / 25, a = i * 2.4, f = Math.sqrt(Math.max(0.05, 1 - y * y)); return ball(0.043, Math.cos(a) * f * 0.108, 1.648 + y * 0.115, Math.min(0.062, Math.sin(a) * f * 0.112) - 0.014, 1, 1, 1, 7) })
    const curls = make(hair([pinned.clone(), ...curl]), strands)
    this.hair = { short, long, tail, bun, curls }
    this.beard = make(hair([onSkull(around(124, 112, 96, 96, 96), around(168, 158, 118, 100, 100), t => 0.015 + 0.1 * Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 4)), 88), ball(0.024, 0, 1.573, 0.1, 1.5, 0.27, 0.55)]), strands)
    this.cup = make(join([tinted(new THREE.CylinderGeometry(0.03, 0.024, 0.09, 9).translate(0, 0.045, 0), '#e8c15a'), tinted(new THREE.CylinderGeometry(0.0305, 0.0305, 0.016, 9).translate(0, 0.09, 0), '#ffffff')]), plain)
    this.phone = make(join([tinted(new THREE.BoxGeometry(0.072, 0.148, 0.009), '#15171b'), tinted(new THREE.BoxGeometry(0.064, 0.134, 0.002).translate(0, 0, 0.0052), '#9fc4e8')]), plain)
    this.helmet = make(join([tinted(onSkull(none, around(58, 74, 84, 92, 98), t => 0.12 + 0.13 * Math.sqrt(1 - t ** 6))), ...[-0.045, 0, 0.045].map(x => tinted(new THREE.BoxGeometry(0.014, 0.02, 0.15).translate(x, 1.758, -0.01), '#333'))]), plain)
    // Shell, chin and a dark visor.
    const chin = onSkull(a => (a < 62 ? 112 : 124), around(140, 138, 134, 134, 134), t => 0.42 - 0.1 * t, 100)
    this.dome = make(join([tinted(onSkull(none, around(62, 66, 128, 132, 134), t => 0.26 + 0.04 * Math.sqrt(1 - t ** 6))), tinted(chin), tinted(onSkull(() => 60, () => 114, () => 0.24, 82), '#14181d')]), plain)
    this.skirt = make(tinted(skirt()), fabric)
    this.bag = make(join([tinted(new THREE.CapsuleGeometry(0.12, 0.17, 4, 12).scale(1.05, 1, 0.62).translate(0, 1.2, -0.19)), tinted(new THREE.CapsuleGeometry(0.09, 0.06, 3, 10).scale(1, 0.9, 0.45).translate(0, 1.12, -0.265), '#ddd'), ...[-1, 1].map(x => tinted(new THREE.TorusGeometry(0.14, 0.014, 5, 14, Math.PI).rotateY(Math.PI / 2).rotateX(-0.1).rotateZ(0).scale(1, 1, 0.82).translate(x * 0.1, 1.3, 0.0), '#ccc'))]), fabric)
    this.thigh = make(tinted(cloth([[0, 0.04], [0.06, 0.035], [0.084, -0.03], [0.086, -0.12], [0.074, -0.3], [0.066, -0.42], [0.064, -0.47], [0.05, -0.51], [0, -0.53]], 1.06, 14)), fabric, 2)
    this.shin = make(join([tinted(cloth([[0, 0.045], [0.04, 0.035], [0.056, 0], [0.06, -0.05], [0.064, -0.1], [0.054, -0.25], [0.056, -0.37], [0.05, -0.375], [0, -0.375]], 1.06, 14)),
      spot(ball(0.05, 0, -0.392, 0.012, 0.92, 0.8, 1.25), 0.22, 0.19, 0.17), spot(ball(0.05, 0, -0.402, 0.085, 0.95, 0.62, 1.6), 0.22, 0.19, 0.17), spot(new THREE.CapsuleGeometry(0.047, 0.14, 3, 10).rotateX(Math.PI / 2).scale(1, 0.32, 1).translate(0, -0.428, 0.052), 0.75)]), fabric, 2)
    this.upper = make(tinted(cloth([[0, 0.04], [0.032, 0.032], [0.049, 0.005], [0.053, -0.05], [0.052, -0.1], [0.05, -0.2], [0.05, -0.23], [0.036, -0.232], [0, -0.23]], 1, 12)), fabric, 2)
    const fingers = [-0.02, -0.007, 0.007, 0.02].map((z, i) => tinted(new THREE.CapsuleGeometry(0.0085, 0.045, 2, 6).translate(-0.004, -0.325 + Math.abs(i - 1.4) * 0.006, z)))
    this.fore = make(join([tinted(cloth([[0, 0.02], [0.039, 0.01], [0.041, -0.05], [0.034, -0.16], [0.026, -0.235], [0, -0.24]], 1, 12)), tinted(ball(0.036, 0, -0.268, 0, 0.5, 1.15, 0.95)), ...fingers, tinted(new THREE.CapsuleGeometry(0.01, 0.035, 2, 6).rotateX(-0.6).translate(0, -0.262, 0.036))]), plain, 2)
  }
  draw(people: Figure[], eye: THREE.Vector3) {
    const all = [this.cup, this.phone, this.helmet, this.dome, this.torso, this.hips, this.head, this.torsoW, this.hipsW, this.headW, this.beard, ...Object.values(this.hair), this.skirt, this.bag, this.thigh, this.shin, this.upper, this.fore]
    all.forEach(c => c.begin())
    this.folk?.begin(performance.now() / 1000)
    const root = new THREE.Matrix4(), bent = new THREE.Matrix4(), raised = new THREE.Matrix4(), a = new THREE.Matrix4(), b = new THREE.Matrix4(), t = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ')
    const shirt = new THREE.Color(), trousers = new THREE.Color(), skin = new THREE.Color(), hair = new THREE.Color(), bag = new THREE.Color()
    for (const p of people) {
      if (Math.hypot(p.x - eye.x, p.z - eye.z) > 150 || !lens.sees(p.x, p.y, p.z)) continue
      const real = this.folk?.add(p, eye)
      if (real) {
        if (real === 2 && this.folk!.texts) this.phone.add(this.folk!.held().multiply(a.makeRotationX(-0.95).setPosition(0.01, 0.075, 0.035)))
        if (real === 2 && p.pose && !p.down) {
          if (p.pose.cup) this.cup.add(this.folk!.held())
          if (p.pose.helmet !== undefined) (p.pose.full ? this.dome : this.helmet).add(this.folk!.worn().multiply(a.makeScale(1.13, 1.13, 1.16).setPosition(0, this.folk!.crown - 1.615 * 1.13 + 0.006, 0.022)), bag.set(p.pose.helmet))
        }
        continue
      }
      const f = p.flat, l = p.look, s = Math.sin, back = p.down, o = back > 0.02 ? null : p.pose
      // Swimmers lie forward just below the surface, people who fell lie on their back.
      const y = p.y - (o ? o.drop * l.size : 0) + (WATER_Y - 0.12 - p.y) * f + back * 0.14 + (f || o ? 0 : Math.abs(s(p.stride)) * 0.025 * Math.min(1, p.pace / 2))
      root.compose(new THREE.Vector3(p.x - s(p.heading) * f, y, p.z - Math.cos(p.heading) * f), q.setFromEuler(e.set(f * 1.42 - back * 1.5 + (o ? 0 : Math.min(0.14, p.pace * 0.02) * (1 - f)), p.heading, o?.roll ?? 0)), new THREE.Vector3(l.size, l.size, l.size))
      shirt.set(l.shirt); trousers.set(l.trousers); skin.set(l.skin); hair.set(l.hair)
      // Leaning people bend at the hips and keep their eyes on the way.
      const top = o?.lean ? bent.copy(root).multiply(a.makeTranslation(0, HIP, 0)).multiply(b.makeRotationX(o.lean)).multiply(a.makeTranslation(0, -HIP, 0)) : root
      const skull = o?.lean ? raised.copy(top).multiply(a.makeTranslation(0, NECK, 0)).multiply(b.makeRotationX(-o.lean * 0.85)).multiply(a.makeTranslation(0, -NECK, 0)) : root
      ;(l.woman ? this.torsoW : this.torso).add(top, shirt); (l.woman ? this.hipsW : this.hips).add(root, trousers); (l.woman ? this.headW : this.head).add(skull, skin)
      const style = l.style ?? (l.long ? 'long' : 'short')
      this.hair[o?.helmet !== undefined && (style === 'curls' || style === 'bun' || o.full) && style !== 'long' ? 'short' : style].add(skull, hair)
      if (l.beard && !l.woman) this.beard.add(skull, hair)
      if (o?.helmet !== undefined) (o.full ? this.dome : this.helmet).add(skull, bag.set(o.helmet))
      const mix = (l.shirt * 7 + l.trousers + Math.round(l.size * 1000)) % 100, dress = !l.plain && l.woman && mix < 45 && !f && !o
      if (dress) this.skirt.add(root, trousers)
      else if (!l.plain && mix > 84 && !f && !back && (!o || o.drop < 0.1)) this.bag.add(top, bag.set(BAGS[mix % 4]))
      if (o) {
        const lc = Math.cos(o.lean), ls = Math.sin(o.lean)
        for (const side of [0, 1]) {
          const x = side ? -1 : 1, [fy, fz] = o.feet[side], [hy, hz] = o.hands[side]
          const [hip, knee] = reach(HIP - (fy / l.size + o.drop), fz / l.size, HIP - KNEE - 0.015, KNEE, true)
          a.makeRotationX(hip).setPosition(0.085 * x, HIP, 0).premultiply(root)
          this.thigh.add(a, trousers)
          this.shin.add(b.makeRotationX(knee).setPosition(0, KNEE - HIP + 0.015, 0).premultiply(a), trousers)
          const gy = hy / l.size + o.drop - HIP, gz = hz / l.size, [arm, elbow] = reach(NECK - 0.06 - HIP - (gy * lc + gz * ls), gz * lc - gy * ls, 0.25, 0.27, false)
          a.makeRotationFromEuler(e.set(arm, 0, x * 0.05, 'XYZ')).setPosition((l.woman ? 0.178 : 0.2) * x, NECK - 0.06, 0).premultiply(top)
          e.order = 'YXZ'
          this.upper.add(a, shirt)
          this.fore.add(t.makeRotationX(elbow).setPosition(0, -0.25, 0).premultiply(a), skin)
          if (o.cup && side) this.cup.add(b.makeTranslation(0, -0.27, 0.035).premultiply(t))
        }
        continue
      }
      const amp = Math.min(0.75, p.pace * 0.21), run = Math.min(1, Math.max(0, p.pace - 3) / 3)
      for (const side of [0, 1]) {
        const ph = p.stride + side * Math.PI, x = side ? -1 : 1, kick = s(p.stride * 3 + side * Math.PI)
        const hip = -s(ph) * amp * (1 - f) + kick * 0.3 * f - back * 0.25 * side
        const knee = (Math.max(0, s(ph + 2.2)) * amp * (1.25 + run) + 0.03) * (1 - f) + 0.25 * f + back * 0.5 * side
        a.makeRotationX(hip).setPosition(0.085 * x, HIP, 0).premultiply(root)
        this.thigh.add(a, dress ? skin : trousers)
        b.makeRotationX(knee).setPosition(0, KNEE - HIP + 0.015, 0).premultiply(a)
        this.shin.add(b, dress ? skin : trousers)
        const swim = -((p.stride * 1.6 + side * Math.PI) % (Math.PI * 2))
        const hail = p.wave && side ? p.wave : 0
        const arm = s(ph) * amp * 0.85 * (1 - f) + swim * f - hail * 2.75
        a.makeRotationFromEuler(e.set(arm, 0, x * (0.09 + back * 1.1) + hail * s(performance.now() / 130) * 0.3, 'XYZ')).setPosition((l.woman ? 0.178 : 0.2) * x, NECK - 0.06, 0).premultiply(root)
        e.order = 'YXZ'
        this.upper.add(a, shirt)
        t.makeRotationX((-0.18 - run * 1.25 - amp * 0.25) * (1 - f)).setPosition(0, -0.25, 0).premultiply(a)
        this.fore.add(t, skin)
      }
    }
    all.forEach(c => c.end())
    this.folk?.end()
  }
}
