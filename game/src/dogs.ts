import * as THREE from 'three'
import { seeded } from './city'
import type { Collision, Vec } from './collision'
import type { Navigation } from './navigation'
import type { Person } from './pedestrians'
import { Copies, join, tinted, lens } from './shapes'

interface Dog { owner: Person | null; x: number; z: number; heading: number; pace: number; stride: number; size: number; colour: THREE.Color; ears: 0 | 1; side: number; ahead: number; sit: number; sniff: number; mood: number; bark: number; age: number }
const COATS = ['#c9a06a', '#3a2c22', '#e9dfcc', '#8a5a34', '#5b5a58', '#d8b98a', '#f1ede4'], LEG = 0.27

const egg = (r: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, c = '#fff', n = 12) => tinted(new THREE.SphereGeometry(r, n, Math.max(6, n - 3)).scale(sx, sy, sz).translate(x, y, z), c)
/** A dog of 45 cm, looking towards +z. Everything white takes the colour of its coat. */
const barrel = () => {
  const line = new THREE.CatmullRomCurve3([[0, -0.3], [0.058, -0.288], [0.09, -0.22], [0.086, -0.12], [0.08, -0.03], [0.095, 0.06], [0.108, 0.14], [0.096, 0.215], [0.05, 0.262], [0, 0.275]].map(([r, z]) => new THREE.Vector3(r, z, 0))).getPoints(22).map(p => new THREE.Vector2(Math.max(0, p.x), p.y))
  const g = new THREE.LatheGeometry(line, 16).rotateX(Math.PI / 2).scale(0.88, 1.12, 1), p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.37 + (p.getY(i) < 0 ? 0.022 * Math.exp(-(((p.getZ(i) + 0.07) / 0.08) ** 2)) : 0))
  g.computeVertexNormals()
  return tinted(g)
}
const trunk = () => join([barrel(), tinted(new THREE.CylinderGeometry(0.055, 0.075, 0.18, 10).rotateX(0.75).translate(0, 0.47, 0.235)), tinted(new THREE.TorusGeometry(0.066, 0.011, 6, 14).rotateX(0.75 + 1.571).translate(0, 0.475, 0.24), '#b3262e')])
const face = [egg(0.075, 0, 0, 0, 0.95, 0.95, 1.05), egg(0.042, 0, -0.022, 0.085, 0.85, 0.75, 1.5), egg(0.016, 0, -0.008, 0.147, 1.1, 0.8, 0.8, '#171311', 8), ...[-1, 1].map(s => egg(0.0115, s * 0.036, 0.02, 0.063, 1, 1, 0.8, '#15100d', 7))]
const heads = () => [join([...face, ...[-1, 1].map(s => tinted(new THREE.SphereGeometry(0.042, 9, 7).scale(0.35, 1.25, 0.8).rotateZ(s * 0.25).translate(s * 0.07, -0.012, -0.012), '#b9a690'))]), join([...face.map(g => g.clone()), ...[-1, 1].map(s => tinted(new THREE.ConeGeometry(0.03, 0.085, 6).scale(1, 1, 0.45).rotateZ(-s * 0.2).translate(s * 0.045, 0.09, -0.02)))])]
const leg = () => join([tinted(new THREE.CylinderGeometry(0.034, 0.021, 0.22, 9).translate(0, -0.13, 0)), egg(0.05, 0, -0.03, 0, 0.72, 1.45, 1.05), egg(0.03, 0, -LEG + 0.022, 0.012, 0.95, 0.75, 1.35)])
const tail = () => join([tinted(new THREE.CylinderGeometry(0.009, 0.02, 0.2, 7).translate(0, 0.1, 0)), egg(0.011, 0, 0.2, 0, 1, 1, 1, '#fff', 7)])

/** Dogs on a lead. They trot beside their owners, sniff, sit down when their owners stop, and never step into the road alone. */
export class Dogs {
  list: Dog[] = []
  onBark = (_: Vec, __: number) => {}
  private parts: { trunk: Copies; heads: Copies[]; leg: Copies; tail: Copies; lead: Copies } | null = null
  private r = seeded(53)
  constructor(scene: THREE.Object3D | null, private world: Collision, private net: Navigation) {
    if (!scene) return
    const m = new THREE.MeshLambertMaterial({ vertexColors: true }), [soft, sharp] = heads()
    // The coat colours only what is white; nose, eyes and collar keep their own colours.
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', 'vColor = vec4(color.rgb, 1.0);\n#ifdef USE_INSTANCING_COLOR\nif (min(color.r, min(color.g, color.b)) > 0.995) vColor.rgb = instanceColor.rgb;\nelse if (color.r > 0.3 && color.b > 0.2) vColor.rgb = instanceColor.rgb * color.rgb * 1.4;\n#endif') }
    this.parts = { trunk: new Copies(scene, trunk(), m, 16), heads: [new Copies(scene, soft, m, 16), new Copies(scene, sharp, m, 16)], leg: new Copies(scene, leg(), m, 64), tail: new Copies(scene, tail(), m, 16), lead: new Copies(scene, tinted(new THREE.CylinderGeometry(0.006, 0.006, 1, 4).translate(0, 0.5, 0), '#2a2320'), m, 16, false) }
  }
  resize(n: number) {
    while (this.list.length < n) this.list.push({ owner: null, x: 0, z: 0, heading: 0, pace: 0, stride: 0, size: 0.62 + this.r() * 0.62, colour: new THREE.Color(COATS[Math.floor(this.r() * COATS.length)]), ears: this.r() < 0.55 ? 0 : 1, side: 1, ahead: 0.6, sit: 0, sniff: 0, mood: this.r() * 20, bark: 4 + this.r() * 20, age: 0 })
    this.list.length = n
  }
  /** walkers: only some of them have a dog. me: you on foot, or null. */
  step(dt: number, walkers: Person[], me: Vec | null) {
    this.list.forEach((d, i) => {
      const o = walkers[i * 8 + 3]
      if (d.owner && d.owner !== o) d.owner.lead = 0
      if (!o || o.x > 1e5) { d.owner = null; return }
      o.lead = d.side
      if (d.owner !== o || Math.hypot(o.x - d.x, o.z - d.z) > 7) { d.owner = o; d.x = o.x + Math.sin(o.heading) * 0.8; d.z = o.z + Math.cos(o.heading) * 0.8; d.heading = o.heading; d.pace = o.pace; this.world.push(d, 0.2) }
      d.mood += dt
      const sin = Math.sin(o.heading), cos = Math.cos(o.heading), near = me ? Math.hypot(me.x - d.x, me.z - d.z) : 99
      if (d.sniff > 0) d.sniff -= dt
      else if (o.pace > 0.6 && this.r() < dt * 0.05) d.sniff = 0.9 + this.r() * 1.2
      const spot = (s: number) => ({ x: o.x + sin * d.ahead + cos * 0.52 * s, z: o.z + cos * d.ahead - sin * 0.52 * s })
      d.ahead = 0.75 + Math.sin(d.mood * 0.6) * 0.3
      let to = spot(d.side)
      if (!o.crossing && this.net.onRoad(to.x, to.z, 0.1)) { const other = spot(-d.side); if (!this.net.onRoad(other.x, other.z, 0.1)) { d.side *= -1; to = other } else to = { x: o.x - sin * 0.5, z: o.z - cos * 0.5 } }
      const dx = to.x - d.x, dz = to.z - d.z, gap = Math.hypot(dx, dz), slack = Math.hypot(o.x - d.x, o.z - d.z), still = o.pace < 0.25 && gap < 0.75
      let want = still ? 0 : Math.min(5.5, o.pace + (gap - 0.12) * 2.2)
      if (d.sniff > 0 && slack < 1.45) want = 0
      d.pace += (Math.max(0, want) - d.pace) * Math.min(1, dt * 8)
      const aim = me && near < 3 && still ? Math.atan2(me.x - d.x, me.z - d.z) : gap > 0.12 && want > 0.15 ? Math.atan2(dx, dz) : d.heading, turn = Math.atan2(Math.sin(aim - d.heading), Math.cos(aim - d.heading))
      d.heading += turn * Math.min(1, dt * 7)
      d.x += Math.sin(d.heading) * d.pace * dt; d.z += Math.cos(d.heading) * d.pace * dt
      if (slack > 1.7) { const k = (slack - 1.7) / slack; d.x += (o.x - d.x) * k; d.z += (o.z - d.z) * k } // as long as the lead
      this.world.push(d, 0.2)
      d.stride += d.pace * dt * (5.2 / d.size)
      d.sit += ((still && near > 2 ? 1 : 0) - d.sit) * Math.min(1, dt * 3)
      d.bark -= dt * (near < 4 ? 5 : o.scared > 0 ? 9 : 1)
      if (d.bark < 0) { d.bark = 14 + this.r() * 30; if (near < 45) this.onBark(d, d.size) }
    })
  }
  draw(eye: THREE.Vector3) {
    const p = this.parts
    if (!p) return
    const all = [p.trunk, ...p.heads, p.leg, p.tail, p.lead]
    all.forEach(c => c.begin())
    const root = new THREE.Matrix4(), body = new THREE.Matrix4(), a = new THREE.Matrix4(), b = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), w = new THREE.Vector3(), e = new THREE.Euler()
    for (const d of this.list) {
      const o = d.owner
      if (!o || Math.hypot(d.x - eye.x, d.z - eye.z) > 75 || !lens.sees(d.x, 0, d.z)) continue
      const s = d.size, amp = Math.min(0.62, d.pace * 0.3), run = Math.min(1, Math.max(0, d.pace - 2.2)), bob = Math.abs(Math.sin(d.stride)) * 0.012 * Math.min(1, d.pace)
      root.compose(v.set(d.x, this.world.stepHeight(d) + bob * s, d.z), q.setFromAxisAngle(up, d.heading), w.set(s, s, s))
      // Sitting: the back goes down, the front stays up.
      body.copy(root).multiply(a.makeTranslation(0, 0.27, 0.13)).multiply(b.makeRotationX(-d.sit * 0.62)).multiply(a.makeTranslation(0, -0.27, -0.13))
      p.trunk.add(body, d.colour)
      const nose = d.sniff > 0 && d.pace < 1 ? 1 : 0
      a.makeRotationFromEuler(e.set(nose * 0.75 + d.sit * 0.62 + Math.sin(d.stride * 2) * 0.04, Math.sin(d.mood * 0.8) * 0.25, Math.sin(d.mood * 0.37) * 0.06)).setPosition(0, 0.575 - nose * 0.2, 0.33 + nose * 0.06).premultiply(body)
      p.heads[d.ears].add(a, d.colour)
      for (const [x, z, f] of [[1, 1, 0], [-1, 1, Math.PI], [1, -1, Math.PI + run * 0.9], [-1, -1, run * 0.9]]) {
        const back = z < 0, swing = Math.sin(d.stride + f) * amp, fold = back ? d.sit * -1.25 : 0
        a.makeRotationX(-swing + fold).setPosition(x * 0.062, LEG + 0.025 - (back ? d.sit * 0.17 : 0), z > 0 ? 0.15 : -0.2 + d.sit * 0.03).premultiply(root)
        p.leg.add(a, d.colour)
      }
      a.makeRotationFromEuler(e.set(-0.9 - (d.sit ? d.sit * 0.5 : 0), 0, Math.sin(d.mood * (o.pace < 0.3 ? 9 : 6)) * 0.45)).setPosition(0, 0.42, -0.28).premultiply(body)
      p.tail.add(a, d.colour)
      // The lead, from the collar to the hand.
      const from = v.set(0, 0.5, 0.2).applyMatrix4(body).clone(), hand = new THREE.Vector3(o.x + Math.cos(o.heading) * 0.24 * d.side, o.y + 0.86, o.z - Math.sin(o.heading) * 0.24 * d.side), line = hand.sub(from), len = line.length()
      if (!o.lying) p.lead.add(a.compose(from, q.setFromUnitVectors(up, line.normalize()), w.set(1, len, 1)), undefined)
    }
    all.forEach(c => c.end())
  }
}
