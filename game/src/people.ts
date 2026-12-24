import * as THREE from 'three'
import { join, tinted, Copies } from './shapes'
import { WATER_Y } from './collision'

export interface Look { shirt: number; trousers: number; skin: number; hair: number; long: boolean; size: number; /** Never a skirt or bag. */ plain?: boolean }
/** What is needed to draw someone. flat: 0 upright, 1 swimming. down: 0 standing, 1 lying on the ground. */
export interface Figure { x: number; y: number; z: number; heading: number; pace: number; stride: number; flat: number; down: number; look: Look; wave?: number }

const SKIN = [0xf0c8a4, 0xe0ac84, 0xc98d64, 0x9a6544, 0x6b4430], HAIR = [0x1d1512, 0x3a2618, 0x6b4526, 0x9c7440, 0x8d8a86]
const SHIRT = [0xf3efe4, 0xc44536, 0x2f5d8a, 0xe2a63b, 0x3f7a5a, 0x7a4f79, 0x2b2d33, 0xd98c8c, 0x8fb7c9, 0xb8bf6a], TROUSERS = [0x2f4a66, 0x24262b, 0x8a7458, 0x5b5f66, 0xc9bca0, 0x44523f]
export function randomLook(r: () => number): Look {
  const of = (l: number[]) => l[Math.floor(r() * l.length)]
  return { shirt: of(SHIRT), trousers: of(TROUSERS), skin: of(SKIN), hair: of(HAIR), long: r() < 0.45, size: 0.92 + r() * 0.14 }
}
export const HERO: Look = { shirt: 0xf3efe4, trousers: 0x2f4a66, skin: 0xd9a077, hair: 0x241812, long: false, size: 1, plain: true }
/** What hangs in your wardrobe. */
export const CLOTHES = { shirt: [0xf3efe4, 0xc8232c, 0x2f5d8a, 0xe2a63b, 0x3f7a5a, 0x7a4f79, 0x2b2d33, 0x8fb7c9], trousers: [0x2f4a66, 0x24262b, 0x8a7458, 0x5b5f66, 0xc9bca0, 0x44523f], skin: [0xf0c8a4, 0xd9a077, 0xc98d64, 0x9a6544, 0x6b4430] }
export const HAIRS = [0x241812, 0x3a2618, 0x6b4526, 0x9c7440, 0xd6b069, 0x8d8a86]

const BAGS = [0x2b2d33, 0x7a2f24, 0x2f4a66, 0x4a5a3c]
const HIP = 0.92, KNEE = 0.44, NECK = 1.42

/** Colour of a detail, relative to the colour of the part it sits on. Values above 1 are brighter. */
const spot = (g: THREE.BufferGeometry, r: number, gr = r, bl = r) => { const o = tinted(g), c = o.getAttribute('color'); for (let i = 0; i < c.count; i++) c.setXYZ(i, r, gr, bl); return o }
const ball = (r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, n = 10) => new THREE.SphereGeometry(r, n, Math.max(5, n - 2)).scale(sx, sy, sz).translate(x, y, z)

/** Head with brows, eyes, nose, mouth and ears. */
function headShape() {
  const skull = new THREE.SphereGeometry(0.108, 20, 16), p = skull.getAttribute('position')
  for (let i = 0; i < p.count; i++) { // narrower towards the chin, flatter face
    const y = p.getY(i) / 0.108, low = Math.max(0, -y), z = p.getZ(i)
    p.setXYZ(i, p.getX(i) * (0.93 - low * low * 0.36), p.getY(i) * 1.2, z * (z > 0 ? 0.95 - low * 0.05 : 1.05 - low * 0.35))
  }
  skull.computeVertexNormals()
  const parts = [tinted(skull.translate(0, 1.615, 0.008)), tinted(new THREE.CylinderGeometry(0.047, 0.058, 0.14, 12).translate(0, 1.47, -0.008)),
    tinted(ball(0.017, 0, 1.592, 0.113, 0.85, 1.25, 1)), spot(ball(0.02, 0, 1.553, 0.098, 1.35, 0.26, 0.5), 0.82, 0.5, 0.5)]
  for (const x of [-1, 1]) parts.push(
    spot(ball(0.0155, x * 0.037, 1.627, 0.0945, 1.15, 0.72, 0.6), 1.3, 1.5, 1.75), spot(ball(0.0078, x * 0.036, 1.627, 0.1025, 1, 1, 0.5), 0.1),
    spot(ball(0.02, x * 0.038, 1.652, 0.097, 1.15, 0.2, 0.45), 0.25, 0.2, 0.18), spot(ball(0.024, x * 0.1, 1.612, -0.004, 0.42, 1.2, 0.8), 0.93, 0.86, 0.85))
  return join(parts)
}
/** Rounded clothing, wider or narrower at each height. */
const cloth = (rows: [r: number, y: number][], deep: number, sides = 18) => new THREE.LatheGeometry((rows[0][1] > rows[rows.length - 1][1] ? [...rows].reverse() : rows).map(([r, y]) => new THREE.Vector2(r, y)), sides).scale(1, 1, deep)

export class Crowd {
  private torso: Copies; private hips: Copies; private head: Copies; private short: Copies; private long: Copies; private skirt: Copies; private bag: Copies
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
    const shoulders = [-1, 1].map(x => tinted(ball(0.06, x * 0.158, 1.378, -0.004, 1.1, 0.86, 0.92, 12)))
    this.torso = make(join([tinted(cloth([[0, -0.03], [0.172, -0.03], [0.17, 0.02], [0.152, 0.13], [0.158, 0.24], [0.178, 0.36], [0.18, 0.44], [0.15, 0.515], [0.075, 0.55], [0.05, 0.56], [0, 0.56]], 0.64).translate(0, 0.9, 0)), ...shoulders,
      spot(new THREE.TorusGeometry(0.058, 0.013, 6, 16).rotateX(Math.PI / 2 - 0.2).translate(0, 1.448, 0), 0.8)]), fabric)
    this.hips = make(join([tinted(cloth([[0, -0.12], [0.1, -0.11], [0.158, -0.03], [0.162, 0.03], [0.15, 0.07], [0, 0.07]], 0.61).translate(0, 0.88, 0))]), fabric)
    this.head = make(headShape(), plain)
    const hair = (g: THREE.BufferGeometry[]) => join(g.map(o => tinted(o)))
    const cap = (d: number, tilt = -0.66) => new THREE.SphereGeometry(0.121, 18, 10, 0, Math.PI * 2, 0, d).scale(0.96, 1.16, 1.07).rotateX(tilt).translate(0, 1.628, -0.002)
    this.short = make(hair([cap(1.5), ball(0.05, 0.02, 1.728, 0.06, 1.5, 0.55, 0.9), ball(0.045, -0.045, 1.722, 0.052, 1.2, 0.55, 0.9), ball(0.06, 0, 1.56, -0.075, 1.3, 1, 0.6)]), fabric)
    this.long = make(hair([cap(1.58), ball(0.1, 0, 1.52, -0.062, 0.98, 1.55, 0.55, 12), ball(0.036, 0.087, 1.56, 0.01, 0.7, 2.6, 1), ball(0.036, -0.087, 1.56, 0.01, 0.7, 2.6, 1), ball(0.05, 0.03, 1.726, 0.052, 1.6, 0.5, 0.9)]), fabric)
    this.skirt = make(tinted(cloth([[0.15, 0.96], [0.17, 0.88], [0.2, 0.72], [0.235, 0.53], [0.228, 0.525]], 0.8, 22)), fabric)
    this.bag = make(join([tinted(new THREE.CapsuleGeometry(0.12, 0.17, 4, 12).scale(1.05, 1, 0.62).translate(0, 1.2, -0.19)), tinted(new THREE.CapsuleGeometry(0.09, 0.06, 3, 10).scale(1, 0.9, 0.45).translate(0, 1.12, -0.265), '#ddd'), ...[-1, 1].map(x => tinted(new THREE.TorusGeometry(0.14, 0.014, 5, 14, Math.PI).rotateY(Math.PI / 2).rotateX(-0.1).rotateZ(0).scale(1, 1, 0.82).translate(x * 0.1, 1.3, 0.0), '#ccc'))]), fabric)
    this.thigh = make(tinted(cloth([[0, 0.04], [0.06, 0.035], [0.084, -0.03], [0.086, -0.12], [0.074, -0.3], [0.066, -0.42], [0.064, -0.47], [0.05, -0.51], [0, -0.53]], 1.06, 14)), fabric, 2)
    this.shin = make(join([tinted(cloth([[0, 0.045], [0.04, 0.035], [0.056, 0], [0.06, -0.05], [0.064, -0.1], [0.054, -0.25], [0.056, -0.37], [0.05, -0.375], [0, -0.375]], 1.06, 14)),
      spot(ball(0.05, 0, -0.392, 0.012, 0.92, 0.8, 1.25), 0.22, 0.19, 0.17), spot(ball(0.05, 0, -0.402, 0.085, 0.95, 0.62, 1.6), 0.22, 0.19, 0.17), spot(new THREE.CapsuleGeometry(0.047, 0.14, 3, 10).rotateX(Math.PI / 2).scale(1, 0.32, 1).translate(0, -0.428, 0.052), 0.75)]), fabric, 2)
    this.upper = make(tinted(cloth([[0, 0.04], [0.032, 0.032], [0.049, 0.005], [0.053, -0.05], [0.052, -0.1], [0.05, -0.2], [0.05, -0.23], [0.036, -0.232], [0, -0.23]], 1, 12)), fabric, 2)
    const fingers = [-0.02, -0.007, 0.007, 0.02].map((z, i) => tinted(new THREE.CapsuleGeometry(0.0085, 0.045, 2, 6).translate(-0.004, -0.325 + Math.abs(i - 1.4) * 0.006, z)))
    this.fore = make(join([tinted(cloth([[0, 0.02], [0.039, 0.01], [0.041, -0.05], [0.034, -0.16], [0.026, -0.235], [0, -0.24]], 1, 12)), tinted(ball(0.036, 0, -0.268, 0, 0.5, 1.15, 0.95)), ...fingers, tinted(new THREE.CapsuleGeometry(0.01, 0.035, 2, 6).rotateX(-0.6).translate(0, -0.262, 0.036))]), plain, 2)
  }
  draw(people: Figure[], eye: THREE.Vector3) {
    const all = [this.torso, this.hips, this.skirt, this.bag, this.head, this.short, this.long, this.thigh, this.shin, this.upper, this.fore]
    all.forEach(c => c.begin())
    const root = new THREE.Matrix4(), a = new THREE.Matrix4(), b = new THREE.Matrix4(), t = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ')
    const shirt = new THREE.Color(), trousers = new THREE.Color(), skin = new THREE.Color(), hair = new THREE.Color(), bag = new THREE.Color()
    for (const p of people) {
      if (Math.hypot(p.x - eye.x, p.z - eye.z) > 150) continue
      const f = p.flat, l = p.look, s = Math.sin, back = p.down
      // Swimmers lie forward just below the surface, people who fell lie on their back.
      const y = p.y + (WATER_Y - 0.12 - p.y) * f + back * 0.14 + (f ? 0 : Math.abs(s(p.stride)) * 0.025 * Math.min(1, p.pace / 2))
      root.compose(new THREE.Vector3(p.x - s(p.heading) * f, y, p.z - Math.cos(p.heading) * f), q.setFromEuler(e.set(f * 1.42 - back * 1.5 + Math.min(0.14, p.pace * 0.02) * (1 - f), p.heading, 0)), new THREE.Vector3(l.size, l.size, l.size))
      shirt.set(l.shirt); trousers.set(l.trousers); skin.set(l.skin); hair.set(l.hair)
      this.torso.add(root, shirt); this.hips.add(root, trousers); this.head.add(root, skin)
      ;(l.long ? this.long : this.short).add(root, hair)
      const mix = (l.shirt * 7 + l.trousers + Math.round(l.size * 1000)) % 100, dress = !l.plain && l.long && mix < 45 && !f
      if (dress) this.skirt.add(root, trousers)
      else if (!l.plain && mix > 84 && !f && !back) this.bag.add(root, bag.set(BAGS[mix % 4]))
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
        a.makeRotationFromEuler(e.set(arm, 0, x * (0.09 + back * 1.1) + hail * s(performance.now() / 130) * 0.3, 'XYZ')).setPosition(0.2 * x, NECK - 0.06, 0).premultiply(root)
        e.order = 'YXZ'
        this.upper.add(a, shirt)
        t.makeRotationX((-0.18 - run * 1.25 - amp * 0.25) * (1 - f)).setPosition(0, -0.25, 0).premultiply(a)
        this.fore.add(t, skin)
      }
    }
    all.forEach(c => c.end())
  }
}
