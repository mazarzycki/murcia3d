import { ficusFoot, STEMS, TURN } from './trees'
import * as THREE from 'three'
import { seeded, type City } from './city'
import type { Collision } from './collision'
import { Kit } from './landmarks'
import { join, tinted } from './shapes'

/**
 * Plaza Circular, which people call La Redonda: the big fountain and the red letters "Murcia".
 * The basin comes from the map, the place of the letters, the wall and the trees from the official aerial photograph, the shapes from
 * photographs. Angles run from the east over the south.
 */
const CX = -198.2, CZ = -937.6, WATER = 0.6
export const PLAZA = 'Plaza Circular'
/** Radius of the edge of the basin. */
const RIM = 12.45
/** The low wall in front of the letters, and the raised bed behind it. */
const BED = { from: 0.255, to: 1.16, wall: 27.6, front: 28.1, flat: 32.6, back: 35.8, high: 0.62 }
const SIGN = { x: 21.9, z: 19.2, turn: 0.873, size: 2.62, deep: 0.78, leg: 0.36 }
const at = (r: number, a: number): [number, number] => [CX + Math.cos(a) * r, CZ + Math.sin(a) * r]

// Palm trees, and the big crowns of the gardens with their radius, seen from the fountain.
const PALMS = [[-31.4, -27.5], [-7.2, -28.9], [6.5, -28.6], [-47, 20.2], [-49.9, 0], [-52.7, 4.3], [-35.4, 14.5], [23.8, -15], [2.3, 47.7], [-2.9, 41.2], [33.2, 14.4], [29, 24.4], [24.9, 27.4], [16.9, 35.5]]
const CROWNS = [[12.3, -37.6, 6], [23.1, -46.2, 6], [39.7, -32.5, 8], [24.6, -30.3, 5], [35.4, -8.7, 6], [-34, 21.7, 6], [-24.6, 23.8, 6], [-34, 33.2, 6], [-15.9, 31.8, 5], [-27.5, 41.9, 6], [21.7, 37.4, 6], [33.2, 33.2, 7], [44.1, 31.8, 5], [-35.4, -0.7, 5], [-35.8, -37.6, 4]]

/** Puts the real trees, paving and names on the square. Only for the real city. */
export function addPlaza(city: City) {
  const here = (x: number, z: number, r: number) => Math.hypot(x - CX, z - CZ) < r
  if (city.sample || !city.surfaces.some(s => s.k === 'path' && here(s.r[0][0], s.r[0][1], 60))) return false
  for (const s of city.surfaces) if ((s.k === 'path' || s.k === 'pave') && s.r[0].every((_, i, r) => i % 2 || here(r[i], r[i + 1], 68))) s.k = 'slab'
  city.surfaces.push({ k: 'pool', r: [Array.from({ length: 48 }, (_, i) => at(RIM, (i / 48) * Math.PI * 2)).flat()] })
  city.trees = city.trees.filter((_, i, t) => !here(t[i - (i % 2)], t[i - (i % 2) + 1], 60))
  const paths = city.roads.flatMap(o => o.p.slice(0, -2).flatMap((_, i) => (i % 2 === 0 && here(o.p[i], o.p[i + 1], 75) ? [[...o.p.slice(i, i + 4), o.w / 2 + 0.5]] : [])))
  const onPath = (x: number, z: number) => paths.some(([ax, az, bx, bz, w]) => {
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
    return Math.hypot(x - ax - dx * t, z - az - dz * t) < w
  })
  const r = seeded(17), plant = (x: number, z: number, kind: number, size: number, tall = 1, y = 0) => {
    for (let i = 0; i < 12 && !y && onPath(CX + x, CZ + z); i++) { const d = Math.hypot(x, z); x += (x / d) * 0.5; z += (z / d) * 0.5 } // a step outwards
    city.planted!.push(CX + x, CZ + z, kind, size, tall, y)
  }
  city.planted ??= []
  for (const [x, z] of PALMS) plant(x, z, 1, 1.05 + r() * 0.2, 1.05 + r() * 0.25)
  for (const [x, z, wide] of CROWNS) { // one crown in the photograph is more than one of ours
    const n = wide > 5 ? 3 : 2, a = r() * 6
    for (let i = 0; i < n; i++) plant(x + Math.cos(a + (i * 6.283) / n) * wide * 0.42, z + Math.sin(a + (i * 6.283) / n) * wide * 0.42, 2, 1.25 + wide * 0.05 + r() * 0.15, 1.05 + r() * 0.2)
  }
  // Around the letters: cut bushes on the left, small sago palms on the right, tall trees behind.
  const bed = (rad: number, a: number, kind: number, size: number, tall = 1, y = BED.high - 0.05) => plant(Math.cos(a) * rad, Math.sin(a) * rad, kind, size, tall, y)
  for (const [d, a, s] of [[29.3, 0.3, 1.1], [29.6, 0.36, 1.35], [30.8, 0.42, 1.2], [29.2, 0.45, 0.95]]) bed(d, a, 4, s)
  for (const [d, a, s] of [[29.3, 0.985, 0.5], [29.9, 1.04, 0.56], [29, 1.09, 0.44], [31.6, 0.97, 0.52]]) bed(d, a, 1, s, 1, BED.high + 0.75 - 8.05 * s)
  for (const [x, z] of [[27.5, 32], [22.4, 31.6]]) plant(x, z, 3, 1.5, 1.35)
  city.places.push({ n: PLAZA, x: Math.round(CX + 7), z: Math.round(CZ + 23), k: 1 })
  return true
}
/** Nobody walks through the basin, the letters and the trunks. */
export function wallOff(city: City, world: Collision) {
  world.addRoom(Array.from({ length: 40 }, (_, i) => at(RIM + 0.12, (i / 40) * Math.PI * 2)).flat(), 0.8)
  const arc = (r: number, a: number, b: number) => Array.from({ length: 13 }, (_, i) => at(r, a + ((b - a) * i) / 12)).flat()
  world.addRoom([...arc(BED.wall, BED.from, BED.to), ...arc(BED.back - 1, BED.to, BED.from)], 0.7)
  const c = Math.cos(SIGN.turn), s = Math.sin(SIGN.turn), half = SIGN.size * 2
  world.addRoom([[-half, 0], [half, 0], [half, -SIGN.deep], [-half, -SIGN.deep]].flatMap(([u, w]) => [CX + SIGN.x - s * u - c * w, CZ + SIGN.z + c * u - s * w]), 3.6)
  const t = city.planted ?? []
  for (let i = 0; i < t.length; i += 6) {
    const [x, z, kind, s, , y] = t.slice(i, i + 6)
    if ([4, 14, 15].includes(kind) || kind > 18 || y) continue
    if (kind === 9) for (const f of ficusFoot(i, x, z, s)) world.addRoom(f.line, f.h)
    else if (kind === 10) { const a = i * TURN, c = Math.cos(a), n = Math.sin(a); for (const [u, v] of STEMS) world.addPost(x + (u * c + v * n) * 0.88 * s, z + (v * c - u * n) * 0.88 * s, 0.18 * s + 0.04) }
    else world.addPost(x, z, kind === 18 ? 0.8 * s : kind === 16 ? 0.4 * s : kind === 12 ? 0.72 * s : kind === 2 ? (s > 1 ? 0.29 * s : 0.36 * Math.min(1, s * 1.2)) : kind === 1 ? 0.24 * Math.max(1, s) : 0.24)
  }
}

/** The letters, seen from the fountain: 1 is the height of the M. Outlines and holes, all of them hollow like the real ones. */
const LETTERS: number[][][] = [[[0.0,1.0,0.25,1.0,0.475,0.73,0.7,1.0,0.95,1.0,0.95,0.0,0.67,0.0,0.67,0.5,0.475,0.27,0.28,0.5,0.28,0.0,0.0,0.0],[0.21,0.07,0.21,0.691,0.475,0.378,0.74,0.691,0.74,0.07,0.88,0.07,0.88,0.93,0.733,0.93,0.475,0.621,0.217,0.93,0.07,0.93,0.07,0.07]],[[1.325,0.7,1.325,0.24,1.355,0.21,1.395,0.21,1.425,0.24,1.425,0.7,1.685,0.7,1.685,0.0,1.175,0.0,1.095,0.05,1.065,0.13,1.065,0.7],[1.135,0.143,1.152,0.097,1.195,0.07,1.615,0.07,1.615,0.63,1.495,0.63,1.495,0.211,1.424,0.14,1.326,0.14,1.255,0.211,1.255,0.63,1.135,0.63]],[[1.8,0.7,2.07,0.7,2.07,0.63,2.11,0.68,2.18,0.7,2.3,0.7,2.3,0.48,2.18,0.48,2.11,0.45,2.07,0.38,2.07,0.0,1.8,0.0],[2.0,0.07,2.0,0.399,2.061,0.505,2.166,0.55,2.23,0.55,2.23,0.63,2.19,0.63,2.151,0.619,2.0,0.43,2.0,0.63,1.87,0.63,1.87,0.07]],[[2.915,0.485,2.775,0.485,2.715,0.46,2.685,0.4,2.685,0.3,2.715,0.24,2.775,0.215,2.915,0.215,2.915,0.0,2.655,0.0,2.525,0.05,2.445,0.15,2.415,0.27,2.415,0.43,2.445,0.55,2.525,0.65,2.655,0.7,2.915,0.7],[2.668,0.63,2.568,0.591,2.509,0.518,2.485,0.421,2.485,0.279,2.509,0.182,2.568,0.109,2.668,0.07,2.845,0.07,2.845,0.145,2.761,0.145,2.664,0.185,2.615,0.283,2.615,0.417,2.664,0.515,2.761,0.555,2.845,0.555,2.845,0.63]],[[3.03,0.66,3.3,0.66,3.3,0.0,3.03,0.0],[3.23,0.07,3.23,0.59,3.1,0.59,3.1,0.07]],[[3.03,0.95,3.3,0.95,3.3,0.75,3.03,0.75],[3.23,0.82,3.23,0.88,3.1,0.88,3.1,0.82]],[[3.595,0.0,3.485,0.04,3.415,0.14,3.415,0.29,3.485,0.39,3.595,0.43,3.735,0.43,3.725,0.47,3.675,0.5,3.465,0.5,3.465,0.7,3.775,0.7,3.885,0.67,3.965,0.59,3.995,0.47,3.995,0.0],[3.925,0.461,3.902,0.554,3.849,0.607,3.766,0.63,3.535,0.63,3.535,0.57,3.694,0.57,3.786,0.515,3.825,0.36,3.607,0.36,3.53,0.332,3.485,0.268,3.485,0.162,3.53,0.098,3.607,0.07,3.925,0.07]],[[3.595,0.161,3.595,0.269,3.656,0.33,3.805,0.33,3.805,0.1,3.656,0.1],[3.735,0.17,3.735,0.26,3.685,0.26,3.665,0.24,3.665,0.19,3.685,0.17]]]
/** Middle of each leg below the letters. */
const LEGS = [0.09, 0.21, 0.74, 0.86, 1.18, 1.27, 1.5, 1.6, 1.88, 1.98, 2.68, 2.78, 3.11, 3.21, 3.6, 3.7, 3.82, 3.92]
const WIDE = 3.995

function letters() {
  const parts: THREE.BufferGeometry[] = [], S = SIGN.size, red = '#c4202d'
  const path = <T extends THREE.Path>(p: T, r: number[]) => { p.moveTo(r[0] * S, r[1] * S); for (let i = 2; i < r.length; i += 2) p.lineTo(r[i] * S, r[i + 1] * S); p.closePath(); return p }
  for (const [outside, ...holes] of LETTERS) {
    const s = path(new THREE.Shape(), outside)
    s.holes.push(...holes.map(h => path(new THREE.Path(), h)))
    parts.push(tinted(new THREE.ExtrudeGeometry(s, { depth: SIGN.deep, bevelEnabled: false }).translate(0, SIGN.leg, -SIGN.deep), red))
  }
  for (const x of LEGS) for (const z of [-0.16, -SIGN.deep + 0.16]) parts.push(tinted(new THREE.CylinderGeometry(0.05, 0.05, SIGN.leg + 0.1, 8).translate(x * S, SIGN.leg / 2, z), '#a81a26'))
  const g = join(parts).translate((-WIDE * S) / 2, BED.high, 0), c = Math.cos(SIGN.turn), s = Math.sin(SIGN.turn)
  return g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(-s, 0, c), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-c, 0, -s)).setPosition(CX + SIGN.x, 0, CZ + SIGN.z))
}

/** The basin of sandstone and the grey wall. */
function stones() {
  const k = new Kit(), r = seeded(5), V = (x: number, y: number) => new THREE.Vector2(x, y), BLOCKS = 58, step = (Math.PI * 2) / BLOCKS
  k.frame.makeTranslation(CX, 0, CZ)
  const ringed = (pts: THREE.Vector2[], from: number, wide: number, n: number, colour: string) => k.add(new THREE.LatheGeometry(pts, n, from, wide), colour, 0, 0, 0)
  // From the ground up: a pale foot, a body that leans out, and a round moulded edge.
  const foot = [V(12.62, 0), V(12.6, 0.2), V(12.5, 0.23)], body = [V(12.33, 0.22), V(12.28, 0.3), V(12.28, 0.42), V(12.33, 0.55), V(12.38, 0.62)]
  const edge = [V(12.34, 0.62), V(12.46, 0.64), V(12.5, 0.69), V(12.48, 0.75), V(12.4, 0.79), V(11.86, 0.8), V(11.78, 0.77), V(11.76, 0.4)]
  const tone = (hex: string, by: number) => '#' + new THREE.Color(hex).offsetHSL(0, 0, by).getHexString()
  ringed([V(12.55, 0), V(12.29, 0.21), V(12.25, 0.3), V(12.25, 0.42), V(12.3, 0.55), V(12.4, 0.65), V(12.4, 0.74), V(11.9, 0.76)], 0, Math.PI * 2, 96, '#8b7a62') // dark joints between the blocks
  for (let i = 0; i < BLOCKS; i++) {
    const gap = 0.0007
    ringed(foot, i * step + gap, step - gap * 2, 2, tone('#ddd0b8', (r() - 0.5) * 0.04))
    ringed(body, (i + 0.5) * step + gap, step - gap * 2, 2, tone('#c6b08c', (r() - 0.5) * 0.06))
    ringed(edge, i * step + gap, step - gap * 2, 2, tone('#d3c0a0', (r() - 0.5) * 0.04))
  }
  // A quarter turn, because lathes start in the south and run the other way.
  const N = 26, A = (i: number) => BED.from + ((BED.to - BED.from) * i) / N
  for (let i = 0; i < N; i++) {
    const wide = (BED.to - BED.from) / N, from = Math.PI / 2 - A(i + 1)
    ringed([V(BED.front, 0), V(BED.front, 0.7), V(BED.wall, 0.7), V(BED.wall, 0)], from, wide, 1, tone('#97989a', (r() - 0.5) * 0.07))
  }
  return k.mesh(0.22)
}
/** Grass on the raised bed, falling away at the back and the ends. */
function bed() {
  const R = [BED.front - 0.1, 29.5, 31, BED.flat, 33.6, 34.6, BED.back], N = 28, pos: number[] = []
  const y = (r: number, a: number) => BED.high * Math.min(1, Math.max(0, (BED.back - r) / (BED.back - BED.flat))) * Math.min(1, Math.min(a - BED.from, BED.to - a) / 0.035)
  const p = (i: number, j: number) => { const a = BED.from + ((BED.to - BED.from) * j) / N, [x, z] = at(R[i], a); return [x, y(R[i], a) + 0.02, z] }
  for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < N; j++) pos.push(...p(i, j), ...p(i + 1, j + 1), ...p(i + 1, j), ...p(i, j), ...p(i, j + 1), ...p(i + 1, j + 1))
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  return tinted(g, '#7d9a56')
}

const NOISE = `
  float dot_(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dot_(i), dot_(i + vec2(1, 0)), f.x), mix(dot_(i + vec2(0, 1)), dot_(i + vec2(1, 1)), f.x), f.y); }`

/** One stream: where it starts, how fast it leaves, how wide it is and how much wider it gets each second. */
interface Jet { a: number; r: number; out: number; up: number; wide: number; more: number; group: number }
const G = 9.81, height = (m: number) => Math.sqrt(2 * G * m)
function jets(): Jet[] {
  const l: Jet[] = [], r = seeded(9)
  for (let i = 0; i < 52; i++) l.push({ a: (i / 52) * 6.2832, r: 10.1, out: -3.35, up: height(2.75) * (0.985 + r() * 0.03), wide: 0.035, more: 0.13, group: 0 }) // arches towards the middle
  for (let i = 0; i < 12; i++) for (let k = 0; k < 2; k++) l.push({ a: ((i + 0.5) / 12) * 6.2832, r: 6.3, out: (r() - 0.5) * 0.24, up: height(5.6) * (0.93 + r() * 0.1), wide: 0.05, more: 0.17, group: 1 })
  for (let i = 0; i < 22; i++) l.push({ a: (i / 22) * 6.2832, r: 2.5, out: -0.55 + r() * 0.2, up: height(3.7) * (0.92 + r() * 0.13), wide: 0.05, more: 0.2, group: 2 })
  for (let i = 0; i < 6; i++) l.push({ a: i * 1.05, r: 0.1, out: 0.1 + r() * 0.16, up: height(8.6) * (0.9 + r() * 0.1), wide: 0.09, more: 0.26, group: 3 })
  for (let i = 0; i < 16; i++) l.push({ a: i * 2.4, r: 0.6 + (i % 4) * 0.75, out: 0.3, up: height(0.9 + r() * 0.7), wide: 0.45, more: 0.7, group: 4 }) // spray above the water
  return l
}

export class Plaza {
  private group = new THREE.Group()
  private red: THREE.MeshStandardMaterial
  private wet: THREE.Object3D[]
  private u = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), time: { value: 0 }, night: { value: 0 }, force: { value: [1, 1, 1, 1, 1] } }

  constructor(scene: THREE.Scene, reflections: THREE.Texture) {
    this.red = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0, envMap: reflections, envMapIntensity: 0.55, emissive: '#c4202d', emissiveIntensity: 0 })
    const sign = new THREE.Mesh(letters(), this.red), lawn = new THREE.Mesh(bed(), new THREE.MeshLambertMaterial({ vertexColors: true }))
    sign.castShadow = sign.receiveShadow = lawn.receiveShadow = true
    this.wet = [this.pool(), this.nozzles(), this.streams()]
    this.group.add(stones(), sign, lawn, ...this.wet)
    this.group.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false })
    scene.add(this.group)
  }
  private nozzles() {
    const parts = jets().filter(j => j.group < 4).map(j => { const [x, z] = at(j.r, j.a); return tinted(new THREE.CylinderGeometry(0.03, 0.045, 0.16, 6).translate(x, WATER + 0.05, z), '#3b3a36') })
    return new THREE.Mesh(join(parts), new THREE.MeshLambertMaterial({ vertexColors: true }))
  }
  private pool() {
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u, fog: true,
      vertexShader: 'varying vec3 vAt;\n#include <fog_pars_vertex>\nvoid main(){ vAt = position; vec4 mvPosition = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: `uniform float time, night; varying vec3 vAt;
        #include <common>
        #include <fog_pars_fragment>
        ${NOISE}
        void main(){
          vec2 p = vAt.xz - vec2(${CX}, ${CZ});
          float r = length(p), rough = 0.5 + 0.5 * exp(-pow((r - 5.0) / 3.5, 2.0));
          float w = noise(p * 2.3 + time * vec2(0.7, 0.9)) * 0.55 + noise(p * 6.1 - time * vec2(1.6, 1.1)) * 0.3 + noise(p * 15.0 + time * vec2(-2.4, 2.9)) * 0.15;
          vec3 look = normalize(vAt - cameraPosition), air = pow(fogColor, vec3(2.2)); // fogColor is ready for the screen
          float mirror = clamp(0.04 + 0.7 * pow(1.0 - abs(look.y), 3.0) + (w - 0.5) * 0.9 * rough, 0.0, 1.0);
          vec3 c = mix(vec3(0.15, 0.155, 0.075) * (1.0 - night * 0.8), air * 0.95, mirror);
          float foam = 0.95 * exp(-pow(r / 3.1, 4.0)) + 0.55 * exp(-pow((r - 5.0) / 1.0, 2.0)) + 0.3 * exp(-pow((r - 6.3) / 0.7, 2.0));
          foam *= smoothstep(0.38, 0.74, noise(p * 4.0 + time * vec2(1.3, -0.8)) * 0.6 + noise(p * 11.0 - time * 2.0) * 0.4);
          c = mix(c, vec3(0.86, 0.9, 0.9) * (1.0 - night * 0.45), min(foam, 0.92));
          c += vec3(0.72, 0.86, 1.0) * night * (0.12 + 0.3 * w) * (0.35 + 0.65 * exp(-pow((r - 6.3) / 2.2, 2.0)) + 0.9 * exp(-r * r / 9.0));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    })
    return new THREE.Mesh(new THREE.CircleGeometry(11.85, 64).rotateX(-Math.PI / 2).translate(CX, WATER, CZ), mat)
  }
  /** Every stream is a thin ribbon along the path of its drops, always turned to the camera. */
  private streams() {
    const start: number[] = [], speed: number[] = [], info: number[] = [], idx: number[] = [], shape: number[] = [], r = seeded(3), N = 16
    for (const j of jets()) {
      const [x, z] = at(j.r, j.a), seed = r() * 50, n = start.length / 3
      for (let i = 0; i <= N; i++) for (const side of [-1, 1]) {
        start.push(x, WATER, z); speed.push(Math.cos(j.a) * j.out, j.up, Math.sin(j.a) * j.out)
        info.push(i / N, side, seed, j.group); shape.push(j.wide, j.more)
      }
      for (let i = 0; i < N; i++) { const q = n + i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2) }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(start, 3)); g.setAttribute('speed', new THREE.Float32BufferAttribute(speed, 3))
    g.setAttribute('info', new THREE.Float32BufferAttribute(info, 4)); g.setAttribute('shape', new THREE.Float32BufferAttribute(shape, 2))
    g.setIndex(idx)
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u, fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec3 speed; attribute vec4 info; attribute vec2 shape; uniform float time, force[5]; varying vec4 vDrop; varying float vHigh;
        #include <fog_pars_vertex>
        void main(){
          int g = int(info.w + 0.5);
          vec3 v = speed; float f = force[g];
          v.y *= sqrt(f);
          float t = info.x * 2.0 * v.y / ${G}; // seconds since this drop left
          vec3 p = position + v * t; p.y -= ${G / 2} * t * t;
          vec3 way = v; way.y -= ${G} * t;
          vec3 side = normalize(cross(way, p - cameraPosition));
          p += side * info.y * (shape.x + shape.y * t);
          vDrop = vec4(time - t, info.y, info.x, info.z + info.w * 100.0);
          vHigh = p.y - ${WATER};
          vec4 mvPosition = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform float night, time; varying vec4 vDrop; varying float vHigh;
        #include <common>
        #include <fog_pars_fragment>
        ${NOISE}
        void main(){
          float seed = mod(vDrop.w, 100.0), group = floor(vDrop.w / 100.0), age = vDrop.z, x = vDrop.y, mist = step(3.5, group);
          float long_ = noise(vec2(vDrop.x * mix(24.0, 5.0, mist) + seed * 31.0, x * 1.6 + seed)), fine = noise(vec2(vDrop.x * mix(85.0, 16.0, mist) + seed * 13.0, x * mix(5.0, 4.0, mist) + seed * 3.0));
          float edge = 1.0 - smoothstep(0.25, 1.0, abs(x)), torn = smoothstep(0.04, 0.42, age), tall = torn * step(0.5, group) * (1.0 - mist);
          // Near the top the drops slow down but do not shrink, so there the pattern is measured in metres.
          long_ = mix(long_, noise(vec2(vHigh * 2.4 - time * 3.0 + seed * 9.0, x * 1.6 + seed)), tall);
          fine = mix(fine, noise(vec2(vHigh * 10.0 - time * 8.0 + seed * 5.0, x * 3.2 + seed * 3.0)), tall);
          float a = edge * mix(0.95, smoothstep(0.36, 0.72, long_ * 0.5 + fine * 0.55) * 0.95, torn) * (1.0 - 0.35 * age);
          a = mix(a, edge * edge * smoothstep(0.25, 0.8, long_ * 0.6 + fine * 0.4) * 0.5 * sin(3.1416 * clamp(age * 0.9 + 0.1, 0.0, 1.0)), mist);
          if (a < 0.02) discard;
          vec3 c = mix(pow(fogColor, vec3(2.2)), vec3(1.0), 0.72) * (0.86 + 0.2 * fine);
          vec3 lit = vec3(0.8, 0.9, 1.0) * (0.24 + 0.72 * exp(-vHigh * 0.24)) * (0.8 + 0.3 * fine); // lamps under the water
          gl_FragColor = vec4(mix(c, lit, night), a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    })
    const m = new THREE.Mesh(g, mat)
    m.frustumCulled = false
    m.renderOrder = 1
    return m
  }
  /** Metres to the edge of the water. */
  static far(x: number, z: number) { return Math.max(0, Math.hypot(x - CX, z - CZ) - RIM) }
  draw(eye: THREE.Vector3, seconds: number, night: number) {
    const d = Plaza.far(eye.x, eye.z)
    this.group.visible = d < 640
    if (!this.group.visible) return
    this.wet[1].visible = d < 60
    this.wet[2].visible = d < 420
    this.red.emissiveIntensity = night * 0.3
    this.u.night.value = night
    const t = (this.u.time.value = seconds % 600)
    // The fountain plays: the rings rise and fall slowly, one after the other.
    this.u.force.value = [1 + Math.sin(t * 0.31) * 0.08, 0.86 + Math.sin(t * 0.43 + 1) * 0.3, 0.9 + Math.sin(t * 0.37 + 2.4) * 0.22, 0.88 + Math.sin(t * 0.26) * 0.24, 1]
  }
}
