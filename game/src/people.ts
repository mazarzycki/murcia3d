import * as THREE from 'three'
import { join, tinted, Copies } from './shapes'
import { WATER_Y } from './collision'

export interface Look { shirt: number; trousers: number; skin: number; hair: number; long: boolean; size: number }
/** What is needed to draw someone. flat: 0 upright, 1 swimming. down: 0 standing, 1 lying on the ground. */
export interface Figure { x: number; y: number; z: number; heading: number; pace: number; stride: number; flat: number; down: number; look: Look; wave?: number }

const SKIN = [0xf0c8a4, 0xe0ac84, 0xc98d64, 0x9a6544, 0x6b4430], HAIR = [0x1d1512, 0x3a2618, 0x6b4526, 0x9c7440, 0x8d8a86]
const SHIRT = [0xf3efe4, 0xc44536, 0x2f5d8a, 0xe2a63b, 0x3f7a5a, 0x7a4f79, 0x2b2d33, 0xd98c8c, 0x8fb7c9, 0xb8bf6a], TROUSERS = [0x2f4a66, 0x24262b, 0x8a7458, 0x5b5f66, 0xc9bca0, 0x44523f]
export function randomLook(r: () => number): Look {
  const of = (l: number[]) => l[Math.floor(r() * l.length)]
  return { shirt: of(SHIRT), trousers: of(TROUSERS), skin: of(SKIN), hair: of(HAIR), long: r() < 0.45, size: 0.92 + r() * 0.14 }
}
export const HERO: Look = { shirt: 0xf3efe4, trousers: 0x2f4a66, skin: 0xd9a077, hair: 0x241812, long: false, size: 1 }

const pill = (r: number, len: number, x: number, y: number, z: number, c?: string, r2 = r) => tinted(new THREE.CapsuleGeometry(r, len, 3, 8).scale(1, 1, r2 / r).translate(x, y, z), c)
const HIP = 0.92, KNEE = 0.44, NECK = 1.42

export class Crowd {
  private torso: Copies; private hips: Copies; private head: Copies; private short: Copies; private long: Copies
  private thigh: Copies; private shin: Copies; private upper: Copies; private fore: Copies
  constructor(scene: THREE.Scene, max: number) {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), make = (g: THREE.BufferGeometry, n = 1) => new Copies(scene, g, mat, max * n)
    const chest = new THREE.LatheGeometry([[0, 0], [0.168, 0], [0.16, 0.06], [0.155, 0.16], [0.176, 0.32], [0.19, 0.43], [0.15, 0.51], [0.06, 0.55], [0, 0.55]].map(p => new THREE.Vector2(...(p as [number, number]))), 12).scale(1.08, 1, 0.68)
    this.torso = make(tinted(chest.translate(0, 0.9, 0)))
    this.hips = make(pill(0.148, 0.02, 0, 0.88, 0, '#fff', 0.105))
    this.head = make(join([tinted(new THREE.SphereGeometry(0.108, 12, 10).scale(0.92, 1.15, 1).translate(0, 1.61, 0.01)), pill(0.05, 0.1, 0, 1.47, 0),
      tinted(new THREE.SphereGeometry(0.02, 6, 5).translate(0, 1.6, 0.118)), ...[-0.036, 0.036].map(x => tinted(new THREE.SphereGeometry(0.013, 5, 4).translate(x, 1.635, 0.103), '#2a1c16'))]))
    const cap = (d: number) => tinted(new THREE.SphereGeometry(0.119, 12, 7, 0, Math.PI * 2, 0, d).scale(0.97, 1.12, 1.04).rotateX(-0.42).translate(0, 1.622, -0.004))
    this.short = make(cap(1.6))
    this.long = make(join([cap(1.65), pill(0.09, 0.16, 0, 1.5, -0.055, '#fff', 0.055)]))
    this.thigh = make(pill(0.083, 0.36, 0, -0.23, 0), 2)
    this.shin = make(join([pill(0.06, 0.3, 0, -0.18, 0), tinted(new THREE.SphereGeometry(0.075, 8, 6).scale(0.75, 0.62, 1.75).translate(0, -0.395, 0.05), '#4a3a32')]), 2)
    this.upper = make(pill(0.056, 0.2, 0, -0.11, 0), 2)
    this.fore = make(join([pill(0.038, 0.2, 0, -0.12, 0), tinted(new THREE.SphereGeometry(0.046, 7, 6).translate(0, -0.27, 0))]), 2)
  }
  draw(people: Figure[], eye: THREE.Vector3) {
    const all = [this.torso, this.hips, this.head, this.short, this.long, this.thigh, this.shin, this.upper, this.fore]
    all.forEach(c => c.begin())
    const root = new THREE.Matrix4(), a = new THREE.Matrix4(), b = new THREE.Matrix4(), t = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ')
    const shirt = new THREE.Color(), trousers = new THREE.Color(), skin = new THREE.Color(), hair = new THREE.Color()
    for (const p of people) {
      if (Math.hypot(p.x - eye.x, p.z - eye.z) > 150) continue
      const f = p.flat, l = p.look, s = Math.sin, back = p.down
      // Swimmers lie forward just below the surface, people who fell lie on their back.
      const y = p.y + (WATER_Y - 0.12 - p.y) * f + back * 0.14 + (f ? 0 : Math.abs(s(p.stride)) * 0.025 * Math.min(1, p.pace / 2))
      root.compose(new THREE.Vector3(p.x - s(p.heading) * f, y, p.z - Math.cos(p.heading) * f), q.setFromEuler(e.set(f * 1.42 - back * 1.5 + Math.min(0.14, p.pace * 0.02) * (1 - f), p.heading, 0)), new THREE.Vector3(l.size, l.size, l.size))
      shirt.set(l.shirt); trousers.set(l.trousers); skin.set(l.skin); hair.set(l.hair)
      this.torso.add(root, shirt); this.hips.add(root, trousers); this.head.add(root, skin)
      ;(l.long ? this.long : this.short).add(root, hair)
      const amp = Math.min(0.75, p.pace * 0.21), run = Math.min(1, Math.max(0, p.pace - 3) / 3)
      for (const side of [0, 1]) {
        const ph = p.stride + side * Math.PI, x = side ? -1 : 1, kick = s(p.stride * 3 + side * Math.PI)
        const hip = -s(ph) * amp * (1 - f) + kick * 0.3 * f - back * 0.25 * side
        const knee = (Math.max(0, s(ph + 2.2)) * amp * (1.25 + run) + 0.03) * (1 - f) + 0.25 * f + back * 0.5 * side
        a.makeRotationX(hip).setPosition(0.085 * x, HIP, 0).premultiply(root)
        this.thigh.add(a, trousers)
        b.makeRotationX(knee).setPosition(0, KNEE - HIP + 0.015, 0).premultiply(a)
        this.shin.add(b, trousers)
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
