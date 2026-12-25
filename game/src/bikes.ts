import * as THREE from 'three'
import { seeded } from './city'
import { randomLook, type Figure, type Look, type Pose } from './people'
import { kick } from './riders'
import { box, Copies, join, lens, tinted } from './shapes'
import type { Vehicle } from './vehicle'

/** Kinds of vehicles with two wheels. They follow the cars in `STATS`. */
export const SCOOTER = 8, MOTORCYCLE = 9, KICK = 10
export const isBike = (kind: number) => kind >= SCOOTER

const DARK = '#1d1f22', STEEL = '#a4acb1', SEAT = '#24262a'
const tube = (y0: number, z0: number, y1: number, z1: number, r: number, c: string, x0 = 0, x1 = x0) => {
  const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), d = b.clone().sub(a)
  return tinted(new THREE.CylinderGeometry(r, r, d.length(), 9).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), c)
}
const egg = (x: number, y: number, z: number, sx: number, sy: number, sz: number, c = '#ffffff', tilt = 0) => tinted(new THREE.SphereGeometry(1, 18, 13).scale(sx, sy, sz).rotateX(tilt).translate(x, y, z), c)
/** Half a tube of sheet metal, open at the back: a leg shield or a mudguard. */
const shell = (r: number, h: number, arc: number, c = '#ffffff') => {
  const g = new THREE.CylinderGeometry(r, r * 0.82, h, 14, 5, true, -arc / 2, arc), inner = new THREE.CylinderGeometry(r - 0.012, r * 0.82 - 0.012, h, 14, 1, true, -arc / 2, arc)
  // The back of the shell is another surface, seen from the other side.
  const i = inner.getIndex()!
  for (let k = 0; k < i.count; k += 3) { const a = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, a) }
  const n = inner.getAttribute('normal')
  for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k))
  return [tinted(g, c), tinted(inner, '#34373b')]
}
const guard = (r: number, wide: number, z: number, y: number, from: number, to: number, c = '#ffffff') => tinted(new THREE.TorusGeometry(r, wide, 7, 16, to - from).rotateZ(from).scale(1, 1, 1.6).rotateY(-Math.PI / 2).translate(0, y, z), c)

/** A scooter for the city, 1.8 m long. White parts take the colour of the paint. */
function scooter() {
  const [front, inner] = shell(0.3, 0.62, 2.1)
  for (const g of [front, inner]) g.scale(1, 1, 0.72).rotateX(-0.24).translate(0, 0.66, 0.27)
  return [
    egg(0, 0.56, -0.44, 0.19, 0.2, 0.46), egg(0, 0.66, -0.62, 0.15, 0.13, 0.3, '#ffffff', 0.12), box(0.24, 0.3, 0.3, 0, 0.5, -0.2, '#ffffff'),
    tinted(new THREE.CapsuleGeometry(0.135, 0.44, 5, 14).rotateX(Math.PI / 2).scale(1, 0.55, 1).translate(0, 0.79, -0.4), SEAT),
    box(0.36, 0.07, 0.56, 0, 0.33, 0.1, DARK), box(0.4, 0.045, 0.52, 0, 0.3, 0.1, '#ffffff'), front, inner,
    guard(0.29, 0.055, 0.66, 0.25, 0.35, 2.7), tube(0.25, 0.66, 0.98, 0.36, 0.03, DARK), egg(0, 0.97, 0.36, 0.13, 0.12, 0.12),
    tube(1.03, 0.32, 1.03, 0.32, 0.015, STEEL, -0.32, 0.32), ...[-1, 1].flatMap(s => [tinted(new THREE.CapsuleGeometry(0.022, 0.09, 3, 8).rotateZ(Math.PI / 2).translate(s * 0.29, 1.03, 0.32), DARK), tube(1.03, 0.34, 1.2, 0.36, 0.007, DARK, s * 0.2, s * 0.27), egg(s * 0.28, 1.22, 0.36, 0.06, 0.04, 0.016, DARK), tube(0.25, 0.66, 0.5, 0.56, 0.018, STEEL, s * 0.07)]),
    egg(0, 0.97, 0.45, 0.075, 0.07, 0.045, '#fdf6dc'), box(0.16, 0.05, 0.04, 0, 0.66, -0.9, '#c8161c'), box(0.2, 0.15, 0.012, 0, 0.5, -0.93, '#f1f1ea'), tube(0.66, -0.78, 0.44, -0.93, 0.02, DARK),
    tinted(new THREE.CapsuleGeometry(0.055, 0.3, 4, 10).rotateX(Math.PI / 2 - 0.12).translate(-0.19, 0.3, -0.6), '#6d7377'), box(0.16, 0.2, 0.34, 0, 0.28, -0.42, '#3a3d41'),
  ]
}
/** A motorcycle without fairing, 2.1 m long. */
function motorcycle() {
  return [
    egg(0, 0.87, 0.14, 0.165, 0.15, 0.31, '#ffffff', 0.12), egg(0, 0.8, 0.0, 0.13, 0.12, 0.2), // tank
    tinted(new THREE.CapsuleGeometry(0.125, 0.4, 5, 14).rotateX(Math.PI / 2 + 0.05).scale(1, 0.48, 1).translate(0, 0.83, -0.36), SEAT), egg(0, 0.9, -0.66, 0.1, 0.07, 0.24, '#ffffff', 0.2),
    box(0.28, 0.27, 0.34, 0, 0.42, 0.05, '#44484c'), tinted(new THREE.CylinderGeometry(0.1, 0.1, 0.34, 16).rotateZ(Math.PI / 2).translate(0, 0.42, -0.06), '#5b6064'), ...[0, 1, 2, 3, 4].map(i => box(0.25, 0.016, 0.25, 0, 0.57 + i * 0.035, 0.14 + i * 0.008, '#7d8387')),
    ...[-1, 1].flatMap(s => [
      tube(0.32, 0.74, 1.0, 0.44, 0.024, STEEL, s * 0.1), tube(0.32, 0.74, 0.6, 0.61, 0.034, DARK, s * 0.1), tube(0.33, -0.7, 0.47, -0.16, 0.028, DARK, s * 0.12), tube(0.36, -0.62, 0.78, -0.42, 0.024, '#c8372d', s * 0.13),
      tube(0.95, 0.36, 0.5, 0.0, 0.022, DARK, s * 0.09), tube(0.78, -0.02, 0.84, -0.66, 0.02, DARK, s * 0.1), box(0.02, 0.17, 0.26, s * 0.13, 0.67, -0.2, '#ffffff'),
      tube(0.37, -0.2, 0.37, -0.2, 0.016, STEEL, s * 0.14, s * 0.27), tinted(new THREE.CapsuleGeometry(0.023, 0.09, 3, 8).rotateZ(Math.PI / 2).translate(s * 0.33, 1.05, 0.33), DARK), tube(1.05, 0.36, 1.22, 0.36, 0.007, DARK, s * 0.22, s * 0.31), egg(s * 0.33, 1.24, 0.36, 0.062, 0.04, 0.016, DARK), egg(s * 0.13, 0.84, 0.6, 0.02, 0.014, 0.02, '#f0922a'),
    ]),
    tube(1.05, 0.36, 1.05, 0.36, 0.016, DARK, -0.36, 0.36), egg(0, 0.95, 0.54, 0.115, 0.115, 0.1), egg(0, 0.95, 0.6, 0.095, 0.095, 0.055, '#fdf6dc'), box(0.16, 0.07, 0.05, 0, 1.08, 0.47, DARK),
    guard(0.36, 0.05, 0.74, 0.32, 0.5, 2.5), guard(0.37, 0.05, -0.7, 0.33, 0.9, 2.4, DARK), box(0.14, 0.05, 0.03, 0, 0.88, -0.89, '#c8161c'), box(0.2, 0.15, 0.012, 0, 0.64, -0.98, '#f1f1ea'), tube(0.88, -0.8, 0.6, -0.97, 0.016, DARK),
    tube(0.5, 0.22, 0.3, 0.12, 0.026, STEEL, -0.08), tube(0.3, 0.12, 0.34, -0.3, 0.028, STEEL, -0.1, -0.16), tinted(new THREE.CapsuleGeometry(0.058, 0.36, 4, 12).rotateX(Math.PI / 2 + 0.22).translate(-0.19, 0.42, -0.56), '#8b9297'),
  ]
}
function wheel(r: number, wide: number, spokes: number) {
  const parts = [tinted(new THREE.TorusGeometry(r - wide, wide, 9, 26).rotateY(Math.PI / 2), '#17181a'), tinted(new THREE.TorusGeometry(r - wide * 1.9, wide * 0.42, 6, 24).scale(1, 1, 2).rotateY(Math.PI / 2), STEEL), tinted(new THREE.CylinderGeometry(0.045, 0.045, 0.13, 12).rotateZ(Math.PI / 2), '#8d959a'), tinted(new THREE.CylinderGeometry(r * 0.42, r * 0.42, 0.012, 20).rotateZ(Math.PI / 2).translate(0.055, 0, 0), '#b7bdc1')]
  for (let i = 0; i < spokes; i++) parts.push(tinted(new THREE.BoxGeometry(0.035, r - wide * 1.6, 0.036).translate(0, (r - wide) / 2, 0).rotateX((i / spokes) * Math.PI * 2), '#9aa1a6'))
  return parts
}
/** For each kind: wheels (radius, thickness, spokes, place) and how somebody sits on it. */
interface Design { r: number; wide: number; spokes: number; axles: [number, number]; seat: number; pose: Pose; lamp: [front: number, high: number, low: number]; stand: number }
const DESIGNS: Record<number, Design> = {
  [SCOOTER]: { r: 0.25, wide: 0.052, spokes: 5, axles: [0.66, -0.6], seat: 0.34, stand: 0.1, lamp: [0.5, 0.97, 0.66], pose: { drop: 0.05, lean: 0.05, hands: [[1.06, 0.6], [1.06, 0.6]], feet: [[0.41, 0.44], [0.41, 0.44]], roll: 0 } },
  [MOTORCYCLE]: { r: 0.325, wide: 0.062, spokes: 5, axles: [0.74, -0.7], seat: 0.27, stand: 0.14, lamp: [0.66, 0.95, 0.88], pose: { drop: 0.0, lean: 0.36, hands: [[1.08, 0.58], [1.08, 0.58]], feet: [[0.42, 0.1], [0.42, 0.1]], roll: 0 } },
  [KICK]: { r: 0.115, wide: 0.03, spokes: 0, axles: [0.46, -0.44], seat: 0.06, stand: 0.12, lamp: [0.4, 0.98, 0.2], pose: { drop: -0.12, lean: 0.07, hands: [[1.07, 0.32], [1.07, 0.32]], feet: [[0.17, 0.12], [0.17, -0.17]], roll: 0 } },
}
/** Distance to the front, height in front and behind of the lights. */
export const bikeLamps = (kind: number) => DESIGNS[kind].lamp
const body = (kind: number) => (kind === SCOOTER ? scooter() : kind === MOTORCYCLE ? motorcycle() : [kick()])
/** One that nobody rides, all in one piece, on its stand. */
export function parked(kind: number) {
  const d = DESIGNS[kind], wheels = d.spokes ? d.axles.flatMap(z => wheel(d.r, d.wide, d.spokes).map(g => g.translate(0, d.r, z))) : []
  return join([...body(kind), ...wheels, tube(0.02, -0.08, d.r + 0.08, -0.02, 0.014, DARK, 0.2, 0.08)]).rotateZ(-d.stand)
}
/** Only what is white takes the colour of the paint. */
export function painted<M extends THREE.Material>(m: M): M {
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', 'vColor = vec4(color.rgb, 1.0);\n#ifdef USE_INSTANCING_COLOR\nif (min(color.r, min(color.g, color.b)) > 0.995) vColor.rgb = instanceColor.rgb;\n#endif') }
  return m
}

const HELMETS = [0xf1efe8, 0x22252a, 0xc8372d, 0x1c4694, 0xe2a63b, 0x4b5157]
/** Draws scooters and motorcycles, and tells who sits on them. */
export class Bikes {
  private parts: Record<number, { body: Copies; wheel: Copies | null }>
  private roll = new WeakMap<Vehicle, { lean: number; turn: number }>()
  private people = new WeakMap<Vehicle, { look: Look; helmet: number }>()
  private rnd = seeded(91)
  constructor(scene: THREE.Object3D, reflections: THREE.Texture) {
    const m = painted(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.05, envMap: reflections, envMapIntensity: 0.35 }))
    this.parts = Object.fromEntries([SCOOTER, MOTORCYCLE, KICK].map(k => [k, { body: new Copies(scene, join(body(k)), m, 40), wheel: DESIGNS[k].spokes ? new Copies(scene, join(wheel(DESIGNS[k].r, DESIGNS[k].wide, DESIGNS[k].spokes)), m, 80) : null }]))
  }
  /** How far it leans now. Somebody rides it: into the bend. Nobody: on its stand, or on the ground. */
  private lean(c: Vehicle, dt: number) {
    let o = this.roll.get(c)
    if (!o) this.roll.set(c, (o = { lean: c.lit ? 0 : -DESIGNS[c.kind].stand, turn: 0 }))
    const goal = c.tip > 0 ? 1.4 : c.ridden || c.lit ? c.lean.roll : -DESIGNS[c.kind].stand
    o.lean += (goal - o.lean) * Math.min(1, dt * (c.tip > 0 ? 7 : 10))
    o.turn = (o.turn + (c.speed * dt) / DESIGNS[c.kind].r) % (Math.PI * 2)
    return o
  }
  draw(cars: Vehicle[], eye: THREE.Vector3, dt: number) {
    const all = Object.values(this.parts).flatMap(p => (p.wheel ? [p.body, p.wheel] : [p.body]))
    all.forEach(c => c.begin())
    const m = new THREE.Matrix4(), w = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3(), colour = new THREE.Color()
    for (const c of cars) {
      if (!isBike(c.kind) || c.y < -6 || Math.hypot(c.x - eye.x, c.z - eye.z) > 200 || !lens.sees(c.x, c.y, c.z)) continue
      const d = DESIGNS[c.kind], p = this.parts[c.kind], o = this.lean(c, dt)
      m.compose(at.set(c.x, c.y + (c.tip > 0 ? 0.1 : 0), c.z), q.setFromEuler(e.set(Math.min(0.5, -c.y * 0.12) - c.lean.pitch, c.heading, o.lean)), one)
      p.body.add(m, colour.set(c.colour))
      if (p.wheel) for (const z of d.axles) p.wheel.add(w.makeRotationFromEuler(e.set(o.turn, z > 0 ? -c.steer * 0.3 : 0, 0)).setPosition(0, d.r, z).premultiply(m), colour)
    }
    all.forEach(c => c.end())
  }
  /** The pose of somebody on this vehicle. */
  pose(c: Vehicle, helmet: number): Pose {
    const d = DESIGNS[c.kind]
    return { ...d.pose, roll: this.roll.get(c)?.lean ?? 0, helmet, full: c.kind !== KICK }
  }
  seat(c: Vehicle) { const s = DESIGNS[c.kind].seat; return { x: c.x - Math.sin(c.heading) * s, z: c.z - Math.cos(c.heading) * s } }
  /** The other riders in the traffic. Whoever fell lies beside the machine for a moment. */
  riders(cars: Vehicle[], eye: THREE.Vector3): Figure[] {
    const out: Figure[] = []
    for (const c of cars) {
      if (!isBike(c.kind) || !c.lit || c.ridden || c.x > 1e5 || Math.hypot(c.x - eye.x, c.z - eye.z) > 150) continue
      let p = this.people.get(c)
      if (!p) this.people.set(c, (p = { look: randomLook(this.rnd), helmet: HELMETS[Math.floor(this.rnd() * HELMETS.length)] }))
      const s = this.seat(c), down = c.tip > 0
      out.push({ x: s.x + (down ? Math.cos(c.heading) * 1.1 : 0), y: c.y, z: s.z - (down ? Math.sin(c.heading) * 1.1 : 0), heading: c.heading, pace: 0, stride: 0, flat: 0, down: down ? Math.min(1, c.tip * 2) : 0, wave: 0, look: p.look, pose: down ? null : this.pose(c, p.helmet) })
    }
    return out
  }
}
