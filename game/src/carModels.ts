import * as THREE from 'three'
import { box, Copies, join, tinted } from './shapes'
import type { Vehicle } from './vehicle'

/** Side view of a body, all lengths in metres from the middle of the car. */
interface Design {
  nose: number; hood: number; belt: number; roof: number
  /** Cabin corners along the car: windscreen foot and top, rear window top and foot. */
  screen: [number, number]; back: [number, number]
  width: number; doors: number[]; paint?: string; taxi?: boolean; police?: boolean; low?: number
}
const DESIGNS: Design[] = [
  { nose: 2.02, hood: 0.86, belt: 0.98, roof: 1.5, screen: [1.0, 0.28], back: [-1.45, -1.9], width: 1.78, doors: [0.62, -0.42] },                 // hatchback
  { nose: 2.25, hood: 0.86, belt: 0.96, roof: 1.44, screen: [1.0, 0.3], back: [-0.95, -1.6], width: 1.8, doors: [0.62, -0.42] },                  // saloon
  { nose: 2.15, hood: 1.02, belt: 1.12, roof: 1.7, screen: [1.05, 0.4], back: [-1.7, -2.02], width: 1.88, doors: [0.66, -0.42] },                 // SUV
  { nose: 2.25, hood: 1.05, belt: 1.18, roof: 1.98, screen: [1.55, 0.95], back: [-2.12, -2.2], width: 1.92, doors: [1.05, 0.05], paint: 'van' },  // van
  { nose: 2.25, hood: 0.86, belt: 0.96, roof: 1.46, screen: [1.0, 0.3], back: [-1.1, -1.75], width: 1.8, doors: [0.62, -0.42], taxi: true },      // taxi
  { nose: 2.2, hood: 0.92, belt: 1.02, roof: 1.56, screen: [1.0, 0.32], back: [-1.6, -2.0], width: 1.84, doors: [0.62, -0.42], police: true },   // police
  { nose: 2.2, hood: 0.74, belt: 0.86, roof: 1.2, screen: [0.75, -0.1], back: [-0.85, -1.9], width: 1.9, doors: [0.5, -0.65] },                    // sports car
  { nose: 1.78, hood: 0.84, belt: 0.92, roof: 1.42, screen: [0.72, 0.25], back: [-0.95, -1.5], width: 1.5, doors: [0.5, -0.45] },                  // small classic
]
export const KINDS = DESIGNS.length, TAXI = 4, STREET_KINDS = 4
const AXLE = 1.3, WHEEL = 0.335

function body(d: Design) {
  const s = new THREE.Shape(), n = d.nose, arch = 0.41, low = 0.3
  s.moveTo(-n + 0.06, low)
  for (const a of [-AXLE, AXLE]) { s.lineTo(a - arch, low); s.absarc(a, WHEEL, arch, Math.PI, 0, true); s.lineTo(a + arch, low) }
  s.lineTo(n - 0.06, low); s.lineTo(n, 0.5); s.lineTo(n - 0.04, 0.7)
  s.quadraticCurveTo(n - 0.12, d.hood - 0.04, n - 0.42, d.hood)
  s.lineTo(d.screen[0] + 0.05, d.belt); s.lineTo(d.back[1], d.belt)
  s.quadraticCurveTo(-n + 0.02, d.belt, -n, d.belt - 0.2); s.lineTo(-n, 0.5); s.lineTo(-n + 0.06, low)
  const bevel = 0.09, g = new THREE.ExtrudeGeometry(s, { depth: d.width - bevel * 2, bevelEnabled: true, bevelSize: bevel * 0.6, bevelThickness: bevel, bevelSegments: 3, curveSegments: 9 })
  return g.translate(0, 0, -(d.width - bevel * 2) / 2).rotateY(-Math.PI / 2)
}
/** Flat-sided cabin and its windows: each window is the cabin side, shrunk a little and moved out. */
function cabin(d: Design) {
  const wb = d.width / 2 - 0.07, wt = d.width / 2 - 0.25, y0 = d.belt - 0.03, y1 = d.roof
  const v = (z: number, y: number, w: number) => new THREE.Vector3(w, y, z)
  const face = (q: THREE.Vector3[]) => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap(i => q[i].toArray()), 3))
    g.computeVertexNormals()
    return g
  }
  const hull: THREE.BufferGeometry[] = [], glass: THREE.BufferGeometry[] = []
  const pane = (q: THREE.Vector3[], u0: number, u1: number, v0: number, v1: number) => {
    const at = (u: number, w: number) => q[0].clone().lerp(q[1], u).lerp(q[3].clone().lerp(q[2], u), w)
    const n = q[1].clone().sub(q[0]).cross(q[3].clone().sub(q[0])).normalize().multiplyScalar(0.012)
    glass.push(face([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)].map(p => p.add(n))))
  }
  const [f0, f1] = d.screen, [r1, r0] = d.back
  const frontQ = [v(f0, y0, -wb), v(f0, y0, wb), v(f1, y1, wt), v(f1, y1, -wt)]
  const rearQ = [v(r0, y0, wb), v(r0, y0, -wb), v(r1, y1, -wt), v(r1, y1, wt)]
  const leftQ = [v(f0, y0, wb), v(r0, y0, wb), v(r1, y1, wt), v(f1, y1, wt)]
  const rightQ = [v(r0, y0, -wb), v(f0, y0, -wb), v(f1, y1, -wt), v(r1, y1, -wt)]
  hull.push(face(frontQ), face(rearQ), face(leftQ), face(rightQ))
  hull.push(face([v(f1, y1, wt), v(r1, y1, wt), v(r1, y1, -wt), v(f1, y1, -wt)].reverse()), face([v(f1, y1, wt), v(r1, y1, wt), v(r1, y1, -wt), v(f1, y1, -wt)]))
  pane(frontQ, 0.06, 0.94, 0.1, 0.92)
  pane(rearQ, 0.08, 0.92, 0.2, 0.88)
  const van = d.paint === 'van'
  pane(leftQ, 0.1, van ? 0.34 : 0.48, 0.12, 0.88); pane(rightQ, van ? 0.66 : 0.52, 0.9, 0.12, 0.88)
  if (!van) { pane(leftQ, 0.52, 0.9, 0.12, 0.88); pane(rightQ, 0.1, 0.48, 0.12, 0.88) }
  return { hull: join(hull.map(g => tinted(g))), glass: join(glass.map(g => tinted(g))) }
}
function details(d: Design) {
  const n = d.nose + 0.055, w = d.width / 2, y = Math.min(0.72, d.hood - 0.16), parts = [
    box(d.width - 0.14, 0.16, 0.2, 0, 0.36, n - 0.09, '#26272a'), box(d.width - 0.14, 0.16, 0.2, 0, 0.36, -n + 0.09, '#26272a'),
    box(0.8, 0.13, 0.03, 0, y - 0.05, n - 0.005, '#17181a'), box(0.5, 0.11, 0.03, 0, 0.5, n + 0.025, '#f3f3ee'), box(0.5, 0.11, 0.03, 0, 0.62, -n - 0.025, '#f3f3ee'),
    box(0.05, 0.11, 0.035, 0.23, 0.5, n + 0.026, '#234a9c'), box(0.05, 0.11, 0.035, -0.23, 0.62, -n - 0.026, '#234a9c'),
    box(d.width - 0.3, 0.1, n * 2 - 0.4, 0, 0.27, 0, '#1b1c1e'),
  ]
  for (const s of [-1, 1]) {
    parts.push(box(0.4, 0.14, 0.1, s * (w - 0.33), y + 0.03, n - 0.05, '#fffbea'), box(0.1, 0.14, 0.16, s * (w - 0.1), y + 0.03, n - 0.13, '#ffb347'))
    parts.push(box(0.3, 0.2, 0.08, s * (w - 0.27), d.belt - 0.24, -n + 0.02, '#c0211b'), box(0.1, 0.2, 0.18, s * (w - 0.08), d.belt - 0.24, -n + 0.1, '#c0211b'))
    parts.push(box(0.2, 0.13, 0.1, s * (w + 0.09), d.belt + 0.05, d.screen[0] - 0.22, '#26272a'))
    parts.push(box(0.012, 0.07, AXLE * 2 - 0.9, s * (w + 0.002), 0.42, 0, '#26272a'))
    for (const z of [...d.doors, d.doors[1] - 0.9]) parts.push(box(0.01, d.belt - 0.5, 0.014, s * (w + 0.001), (d.belt + 0.42) / 2, z, '#3a3a3a'))
    for (const z of d.doors) parts.push(box(0.03, 0.035, 0.17, s * (w + 0.008), d.belt - 0.14, z - 0.8, '#c9c9c4'))
  }
  if (d.taxi) parts.push(box(0.55, 0.16, 0.2, 0, d.roof + 0.09, -0.2, '#6fdc6a'), ...[-1, 1].map(s => box(0.012, 0.2, 0.62, s * (w + 0.004), 0.68, 0.1, '#c9302c')))
  if (d.police) {
    parts.push(box(1.1, 0.1, 0.24, 0, d.roof + 0.05, -0.15, '#1c2b4a'))
    for (const s of [-1, 1]) parts.push(box(0.012, 0.26, n * 2 - 0.9, s * (w + 0.003), 0.74, 0, '#1f4fa8'), box(0.014, 0.05, n * 2 - 0.9, s * (w + 0.004), 0.9, 0, '#e8e23a'))
  }
  return join(parts)
}
function wheel() {
  const turn = (g: THREE.BufferGeometry) => g.rotateZ(Math.PI / 2)
  const parts = [tinted(turn(new THREE.CylinderGeometry(WHEEL, WHEEL, 0.22, 18)), '#1a1a1b'), tinted(turn(new THREE.CylinderGeometry(0.225, 0.225, 0.232, 16)), '#55585c')]
  for (let i = 0; i < 5; i++) parts.push(box(0.245, 0.42, 0.062, 0, 0, 0, '#d2d4d6').rotateX((i / 5) * Math.PI))
  parts.push(tinted(turn(new THREE.CylinderGeometry(0.055, 0.055, 0.26, 8)), '#e8e8e8'))
  return join(parts)
}

/** Draws every car in the city with a handful of draw calls. */
export class CarFleet {
  private kinds: { paint: Copies; glass: Copies; parts: Copies }[]
  private wheels: Copies
  private flash: Copies
  private roll = new WeakMap<Vehicle, number>()
  private shiny: THREE.MeshStandardMaterial[] = []
  /** Reflections of the sky, weaker at night. */
  shine(v: number) { this.shiny[0].envMapIntensity = 0.9 * v; this.shiny[1].envMapIntensity = 1.1 * v }
  /** Where the lights sit: distance to the front, height in front and behind. */
  static lens(c: Vehicle): [number, number, number] { const d = DESIGNS[c.kind]; return [d.nose + 0.075, Math.min(0.72, d.hood - 0.16) + 0.03, d.belt - 0.24] }
  constructor(scene: THREE.Scene, reflections: THREE.Texture) {
    const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.25, envMap: reflections, envMapIntensity: 0.9 })
    const glass = new THREE.MeshStandardMaterial({ color: '#1c262d', roughness: 0.06, metalness: 0.5, envMap: reflections, envMapIntensity: 1.1 })
    const parts = new THREE.MeshLambertMaterial({ vertexColors: true })
    this.shiny = [paint, glass]
    this.kinds = DESIGNS.map(d => {
      const c = cabin(d)
      return {
        paint: new Copies(scene, join([tinted(body(d)), c.hull]), paint, 80),
        glass: new Copies(scene, c.glass, glass, 80, false),
        parts: new Copies(scene, details(d), parts, 80, false),
      }
    })
    this.flash = new Copies(scene, tinted(new THREE.SphereGeometry(0.16, 8, 6).scale(1.5, 0.75, 0.8)), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), 40, false)
    this.wheels = new Copies(scene, wheel(), parts, 400)
  }
  draw(cars: Vehicle[], eye: THREE.Vector3, dt: number, alarm: (c: Vehicle) => boolean = () => false) {
    const all = [...this.kinds.flatMap(k => [k.paint, k.glass, k.parts]), this.wheels, this.flash]
    all.forEach(c => c.begin())
    const m = new THREE.Matrix4(), w = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), colour = new THREE.Color()
    for (const c of cars) {
      const away = Math.hypot(c.x - eye.x, c.z - eye.z)
      if (away > 280 || c.y < -6) continue
      m.compose(new THREE.Vector3(c.x, c.y, c.z), q.setFromEuler(e.set(Math.min(0.5, -c.y * 0.12) - c.lean.pitch, c.heading, c.lean.roll)), one)
      const k = this.kinds[c.kind]
      k.paint.add(m, colour.set(c.colour)); k.glass.add(m); k.parts.add(m)
      if (DESIGNS[c.kind].police && alarm(c)) {
        const beat = Math.floor(performance.now() / 130) % 4
        for (const x of [-0.38, 0.38]) this.flash.add(w.makeTranslation(x, DESIGNS[c.kind].roof + 0.14, -0.15).premultiply(m), colour.set((x < 0) === beat < 2 && beat % 2 === 0 ? '#5fa8ff' : '#0b2a66'))
      }
      if (away > 130) continue
      const r = ((this.roll.get(c) ?? 0) + (c.speed * dt) / WHEEL) % (Math.PI * 2), half = DESIGNS[c.kind].width / 2 - 0.13
      this.roll.set(c, r)
      for (const z of [AXLE, -AXLE]) for (const x of [-half, half]) {
        w.makeRotationFromEuler(e.set(r, z > 0 ? -c.steer * 0.42 : 0, 0)).setPosition(x, WHEEL, z).premultiply(m)
        this.wheels.add(w)
      }
    }
    all.forEach(c => c.end())
  }
}
