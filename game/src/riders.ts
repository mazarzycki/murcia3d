import * as THREE from 'three'
import type { Collision, Vec } from './collision'
import type { Edge, Navigation } from './navigation'
import { keepOut, Person } from './pedestrians'
import { randomLook, type Pose } from './people'
import { box, Copies, join, tinted, lens } from './shapes'
import type { Signals } from './signals'
import type { Vehicle } from './vehicle'

const AREA = 150, FRAMES = ['#c8372d', '#1c6f94', '#2f7d4a', '#e2a63b', '#22252a', '#e9e6df', '#7a4f79'], HELMETS = [0xf1efe8, 0xc8372d, 0x1c4694, 0x22252a, 0xe2a63b]
const PEDAL = { y: 0.29, z: 0.17, r: 0.165 }, SEAT = 0.22 // the hips are this far behind the middle of the bicycle

const tube = (y0: number, z0: number, y1: number, z1: number, r = 0.017, c = '#fff', x0 = 0, x1 = 0) => {
  const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), d = b.clone().sub(a)
  return tinted(new THREE.CylinderGeometry(r, r, d.length(), 7).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), c)
}
const wheel = (r: number, z: number, thick: number) => [tinted(new THREE.TorusGeometry(r - thick, thick, 6, 22).rotateY(Math.PI / 2).translate(0, r, z), '#1b1c1e'), tinted(new THREE.CylinderGeometry(0.022, 0.022, 0.07, 8).rotateZ(Math.PI / 2).translate(0, r, z), '#8d969b')]
function bicycle() {
  const grey = '#9aa3a8', dark = '#222427'
  const spokes = [-0.52, 0.52].flatMap(z => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI; return tube(0.33 - Math.sin(a) * 0.3, z - Math.cos(a) * 0.3, 0.33 + Math.sin(a) * 0.3, z + Math.cos(a) * 0.3, 0.003, '#b9c1c5') }))
  return join([...wheel(0.33, -0.52, 0.021), ...wheel(0.33, 0.52, 0.021), ...spokes,
    tube(0.29, -0.05, 0.72, -0.19), tube(0.29, -0.05, 0.74, 0.31, 0.02), tube(0.7, -0.18, 0.8, 0.29), tube(0.29, -0.05, 0.33, -0.52, 0.012), tube(0.72, -0.19, 0.33, -0.52, 0.011),
    tube(0.86, 0.28, 0.33, 0.52, 0.015), tube(0.72, -0.19, 0.86, -0.235, 0.013, grey), tube(0.84, 0.285, 1.02, 0.27, 0.014, grey), tube(1.04, 0.31, 1.04, 0.31, 0.014, grey, -0.27, 0.27), tube(1.02, 0.27, 1.04, 0.31, 0.014, grey),
    tinted(new THREE.SphereGeometry(0.1, 10, 7).scale(0.75, 0.32, 1.3).translate(0, 0.885, -0.25), dark), ...[-1, 1].map(s => tinted(new THREE.CapsuleGeometry(0.02, 0.09, 3, 7).rotateZ(Math.PI / 2).translate(s * 0.23, 1.04, 0.31), dark)),
    tinted(new THREE.CylinderGeometry(0.085, 0.085, 0.012, 14).rotateZ(Math.PI / 2).translate(0.05, 0.29, -0.05), dark), tinted(new THREE.SphereGeometry(0.03, 8, 6).translate(0, 0.94, 0.36), '#fff6da'), box(0.05, 0.04, 0.02, 0, 0.74, -0.31, '#d8202a')])
}
export function kick() { // an electric scooter
  const dark = '#26292c'
  return join([...wheel(0.115, -0.44, 0.03), ...wheel(0.115, 0.46, 0.03), box(0.17, 0.045, 0.78, 0, 0.15, -0.02, dark), box(0.13, 0.008, 0.62, 0, 0.176, -0.04, '#ffffff'), tube(0.14, 0.44, 1.05, 0.36, 0.022, dark), tube(1.07, 0.35, 1.07, 0.35, 0.015, '#9aa3a8', -0.24, 0.24),
    ...[-1, 1].map(s => tinted(new THREE.CapsuleGeometry(0.02, 0.08, 3, 7).rotateZ(Math.PI / 2).translate(s * 0.21, 1.07, 0.35), dark)), box(0.06, 0.03, 0.03, 0, 0.21, -0.55, '#d8202a'), tinted(new THREE.SphereGeometry(0.028, 8, 6).translate(0, 0.98, 0.39), '#fff6da')])
}

export class Rider extends Person {
  a = 0; e: Edge | null = null; next: Edge | null = null
  v = 0; turn = 0; still = 0; pass = 0; look_ = 0; goal = 0; patience = 0; stuck = 0; sway = 0; to = -1; dist = 99; last = -1; after: Edge | null = null
  bike = { x: 0, z: 0, heading: 0, fallen: 0, colour: new THREE.Color() }
  electric = false
}

/** Cyclists and people on electric scooters. They keep to the right, stop at red lights and give way. */
export class Riders {
  list: Rider[] = []
  share = 1
  onFall = (_: Person, __: Vehicle) => {}
  /** Is a car on this junction, in the way of a rider with this heading? The second number is the junction passed last. */
  taken = (_: number, __: number, ___: number) => false
  onBell = (_: Rider) => {}
  private starts: { a: number; e: Edge }[] = []; private local: { a: number; e: Edge }[] = []; private from: Vec = { x: 1e9, z: 0 }
  private parts: { bike: Copies; kick: Copies } | null = null
  constructor(scene: THREE.Object3D | null, private net: Navigation, private world: Collision, private signals: Signals | null, private rnd: () => number, private open: (e: Edge) => boolean) {
    net.nodes.forEach((n, a) => { for (const e of n.to) if (this.fits(e) && e.d > 8) this.starts.push({ a, e }) })
    if (!scene) return
    const m = new THREE.MeshLambertMaterial({ vertexColors: true })
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', 'vColor = vec4(color.rgb, 1.0);\n#ifdef USE_INSTANCING_COLOR\nif (min(color.r, min(color.g, color.b)) > 0.995) vColor.rgb = instanceColor.rgb;\n#endif') }
    this.parts = { bike: new Copies(scene, bicycle(), m, 24), kick: new Copies(scene, kick(), m, 24) }
  }
  /** Streets that go somewhere, but not the widest avenues. */
  /** Streets that are closed tonight. Riders who are in one ride on until they are out. */
  shut: Set<Edge> | null = null
  private fits(e: Edge) { return this.open(e) && e.w >= 3.2 && e.w < 15 }
  resize(n: number) {
    while (this.list.length < n) {
      const l = randomLook(this.rnd), p = new Rider({ ...l, plain: this.rnd() < 0.5 })
      p.x = 1e6
      p.electric = this.rnd() < 0.36
      p.bike.colour.set(FRAMES[Math.floor(this.rnd() * FRAMES.length)])
      p.wish = p.electric ? 5 + this.rnd() * 1.2 : 3.9 + this.rnd() * 1.6
      const helmet = this.rnd() < 0.6 ? HELMETS[Math.floor(this.rnd() * HELMETS.length)] : undefined
      p.pose = p.electric ? { drop: -0.12, lean: 0.07, hands: [[1.07, 0.32], [1.07, 0.32]], feet: [[0.17, 0.12], [0.17, -0.17]], roll: 0, ...(helmet !== undefined && { helmet }) } : { drop: -0.08, lean: 0.5, hands: [[1.06, 0.53], [1.06, 0.53]], feet: [[0, 0], [0, 0]], roll: 0, ...(helmet !== undefined && { helmet }) }
      this.keep.set(p, p.pose)
      this.list.push(p)
    }
    this.list.length = n
  }
  private keep = new Map<Rider, Pose>()

  private side(e: Edge) { return Math.max(0.35, e.w / 2 - 1.2) }
  private at(a: number, e: Edge, d: number, inside = 0): Vec {
    const p = this.net.nodes[a], q = this.net.nodes[e.n], dx = (q.x - p.x) / e.d, dz = (q.z - p.z) / e.d, o = this.side(e) - inside
    return { x: p.x + dx * d - dz * o, z: p.z + dz * d + dx * o }
  }
  private choose(from: number, e: Edge): Edge | null {
    const N = this.net.nodes, here = N[e.n], a = N[from], all = here.to.filter(t => t.n !== from && this.fits(t)), free = this.shut ? all.filter(t => !this.shut!.has(t)) : all, list = free.length ? free : all
    if (!list.length) return null
    const dx = (here.x - a.x) / e.d, dz = (here.z - a.z) / e.d
    const pull = list.map(t => { const n = N[t.n], dot = ((n.x - here.x) * dx + (n.z - here.z) * dz) / (t.d || 1); return dot < -0.6 ? 0.05 : 1.1 + dot })
    let r = this.rnd() * pull.reduce((x, y) => x + y, 0)
    for (let i = 0; i < list.length; i++) if ((r -= pull[i]) <= 0) return list[i]
    return list[0]
  }
  private place(p: Rider, me: Vec, hidden: (x: number, z: number) => boolean, cars: Vehicle[]) {
    if (Math.hypot(me.x - this.from.x, me.z - this.from.z) > 30) {
      this.from = { x: me.x, z: me.z }
      const N = this.net.nodes
      this.local = this.starts.filter(s => Math.hypot((N[s.a].x + N[s.e.n].x) / 2 - me.x, (N[s.a].z + N[s.e.n].z) / 2 - me.z) < AREA + s.e.d / 2)
    }
    for (let k = 0; k < 20 && this.local.length; k++) {
      const s = this.local[Math.floor(this.rnd() * this.local.length)], v = this.at(s.a, s.e, s.e.d * (0.15 + this.rnd() * 0.7)), d = Math.hypot(v.x - me.x, v.z - me.z)
      if (this.shut?.has(s.e) || d > AREA - 10 || d < 30 || (d < 90 && !hidden(v.x, v.z)) || !this.world.isFree(v.x, v.z, 0.5) || cars.some(c => Math.abs(c.x - v.x) + Math.abs(c.z - v.z) < 7) || this.list.some(o => o !== p && Math.hypot(o.x - v.x, o.z - v.z) < 9)) continue
      const n = this.net.nodes[s.a], m = this.net.nodes[s.e.n]
      Object.assign(p, { a: s.a, e: s.e, next: this.choose(s.a, s.e), after: null, stuck: 0, sway: 0, to: -1, dist: 99, last: -1, v: p.wish * 0.7, turn: 0, still: 0, pass: 0, patience: 0, lying: 0, down: 0, pose: this.keep.get(p) })
      Object.assign(p.bike, { x: v.x, z: v.z, heading: Math.atan2(m.x - n.x, m.z - n.z), fallen: 0 })
      this.sit(p, 0)
      return
    }
    p.x = 1e6
  }
  /** Puts the person on the bicycle. */
  private sit(p: Rider, dt: number) {
    const b = p.bike, back = p.electric ? 0.06 : SEAT, o = p.pose!
    p.x = b.x - Math.sin(b.heading) * back; p.z = b.z - Math.cos(b.heading) * back
    p.heading = b.heading
    p.pace = 0
    o.roll = -p.turn * Math.min(0.2, p.v * 0.035)
    if (p.electric) return
    p.stride += p.v * dt * 1.15
    // At a stop one foot is on the ground.
    const rest = Math.max(0, 1 - p.v / 0.9)
    for (const side of [0, 1]) { const f = p.stride + side * Math.PI; o.feet[side][0] = PEDAL.y + 0.02 + Math.cos(f) * PEDAL.r - (side ? rest * (0.26 + Math.cos(f) * PEDAL.r) : 0); o.feet[side][1] = PEDAL.z + Math.sin(f) * PEDAL.r * (side ? 1 - rest : 1) }
  }

  /** Speed that still allows stopping behind whatever is in front. */
  private clear(p: Rider, cars: Vehicle[], people: Vec[]) {
    const b = p.bike, f = { x: Math.sin(b.heading), z: Math.cos(b.heading) }, thin = p.pass > 0 ? 0.55 : 1, far = p.pass > 0 ? 1.4 : 4 + p.v * 1.5
    let gap = 99, who = false
    const see = (x: number, z: number, wide: number, half: number, speed: number, person: boolean) => {
      const dx = x - b.x, dz = z - b.z, along = dx * f.x + dz * f.z, side = Math.abs(dx * f.z - dz * f.x)
      if (along < 0.3 || along > far + half || side > wide * thin) return
      const g = along - half - 1.15 + Math.max(0, speed) * 0.5
      if (g < gap) { gap = g; who = person }
    }
    for (const c of cars) {
      if (Math.abs(c.x - b.x) > 12 || Math.abs(c.z - b.z) > 12) continue
      const same = Math.cos(c.heading - b.heading)
      see(c.x, c.z, 1.2 + (1 - Math.abs(same)) * 1.3, 1 + Math.abs(same) * 1.3, same * c.speed, false)
    }
    for (const o of people) if (Math.abs(o.x - b.x) < 9 && Math.abs(o.z - b.z) < 9) see(o.x, o.z, ((o as { pace?: number }).pace ?? 1) < 0.3 ? 0.45 : 0.75, 0.3, 0, true)
    let mine = false
    for (const o of this.list) {
      if (o === p) { mine = true; continue }
      const same = Math.cos(o.bike.heading - b.heading), ahead = (o.bike.x - b.x) * f.x + (o.bike.z - b.z) * f.z
      // Two cyclists who meet do not wait for each other: the first in the list goes on.
      if (ahead < 0.9 || (same < 0.8 && !mine)) continue
      see(o.bike.x, o.bike.z, 0.6, 0.9, same * o.v, false)
    }
    if (who && gap < 2.5 && p.look_ <= 0 && p.v > 1) { p.look_ = 5; this.onBell(p) }
    return gap < 0.25 ? 0 : Math.sqrt(2 * 2.6 * gap)
  }

  step(dt: number, me: Vec, cars: Vehicle[], people: Vec[], hidden: (x: number, z: number) => boolean) {
    const close = cars.filter(c => Math.hypot(c.x - me.x, c.z - me.z) < AREA + 15)
    let n = 0, placed = 0
    for (const p of this.list) {
      const out = n++ >= this.list.length * this.share, away = Math.hypot(p.bike.x - me.x, p.bike.z - me.z)
      if (p.x > 1e5 || !p.e || away > AREA || (p.still > 14 && away > 35 && hidden(p.bike.x, p.bike.z))) { if (out) p.x = 1e6; else if (placed++ < 2) this.place(p, me, hidden, close); continue }
      const b = p.bike
      p.look_ -= dt
      for (const c of close) { // hit by a car
        const dx = b.x - c.x, dz = b.z - c.z
        if (p.lying > 0 || Math.abs(dx) + Math.abs(dz) > 5 || c.y < 0) continue
        const v = Math.abs(c.speed), sin = Math.sin(c.heading), cos = Math.cos(c.heading), along = (dx * sin + dz * cos) * (Math.sign(c.speed) || 1), side = dx * cos - dz * sin
        if (v > 3 && v > p.v * Math.cos(c.heading - b.heading) + 1.5 && along < c.long + 0.45 && along > -c.long + 0.2 && Math.abs(side) < c.half + 0.25) {
          p.vx = c.vx * 0.7 + (side > 0 ? cos : -cos) * 1.5; p.vz = c.vz * 0.7 - (side > 0 ? sin : -sin) * 1.5
          p.lying = 4
          p.pose = null
          p.heading = c.heading + Math.PI
          p.v = 0
          this.onFall(p, c)
        }
      }
      if (p.lying > 0) {
        p.lying -= dt
        p.x += p.vx * dt; p.z += p.vz * dt; b.x += p.vx * dt * 0.8; b.z += p.vz * dt * 0.8
        p.vx *= Math.exp(-3 * dt); p.vz *= Math.exp(-3 * dt)
        this.world.push(p, 0.35); this.world.push(b, 0.35)
        p.down += ((p.lying > 0.7 ? 1 : 0) - p.down) * Math.min(1, dt * 9)
        b.fallen = Math.min(1, b.fallen + dt * 4)
        if (p.lying <= 0) { p.down = 0; b.fallen = 0; p.pose = this.keep.get(p)! }
        continue
      }
      this.ride(p, dt, close, people)
    }
  }
  /** In a sharp bend a rider is in the next street before reaching the middle of the corner. */
  private turned(p: Rider, far: number) {
    const b = p.bike, e = p.next!, u = this.net.nodes[p.e!.n], v = this.net.nodes[e.n], t = this.at(p.e!.n, e, Math.min(e.d, far)), dx = (v.x - u.x) / e.d, dz = (v.z - u.z) / e.d
    return Math.hypot(t.x - b.x, t.z - b.z) < 1.5 || (Math.sin(b.heading) * dx + Math.cos(b.heading) * dz > 0.88 && Math.abs((t.x - b.x) * -dz + (t.z - b.z) * dx) < 1.1)
  }
  private ride(p: Rider, dt: number, cars: Vehicle[], people: Vec[]) {
    const b = p.bike, N = this.net.nodes
    let e = p.e!, a = N[p.a], q = N[e.n], dx = (q.x - a.x) / e.d, dz = (q.z - a.z) / e.d, done = (b.x - a.x) * dx + (b.z - a.z) * dz, left = e.d - done
    if (left < Math.min(1.2, e.d * 0.4) || (p.next && left < 2.2 + p.v * 0.45 && this.turned(p, 2.2 + p.v * 0.45 - left))) {
      if (this.net.arms(e.n) >= 3) p.last = e.n
      if (p.next) { p.a = e.n; p.e = e = p.next; p.next = p.after ?? this.choose(p.a, e) }
      else { // the end of the way: turn round, or leave where that is not allowed
        const back = q.to.find(t => t.n === p.a && this.fits(t))
        if (!back) { p.x = 1e6; return }
        p.a = e.n; p.e = e = back; p.next = this.choose(p.a, e)
      }
      p.after = p.next && this.choose(e.n, p.next)
      a = N[p.a]; q = N[e.n]; dx = (q.x - a.x) / e.d; dz = (q.z - a.z) / e.d; done = (b.x - a.x) * dx + (b.z - a.z) * dz; left = e.d - done
    }
    const ahead = 2.2 + p.v * 0.45, t = left > ahead || !p.next ? this.at(p.a, e, Math.max(0, done) + ahead, Math.max(p.pass > 0 ? 1.5 : 0, p.sway)) : this.at(e.n, p.next, Math.min(p.next.d, ahead - left))
    let want = p.wish
    const m = p.next && N[p.next.n], bend = m ? Math.acos(Math.max(-1, Math.min(1, (dx * (m.x - q.x) + dz * (m.z - q.z)) / (p.next!.d || 1)))) : 2
    want = Math.min(want, Math.sqrt((2.2 + Math.max(0, 1.2 - bend) * 3) ** 2 + 4 * Math.max(0, left - 1.5)))
    const way = [e, p.next, p.after], J = this.net.ahead(p.a, way, left)
    p.to = J ? J.n : -1; p.dist = J ? J.dist : 99
    let light = false
    for (let i = 0, from = p.a, sum = -done; i < 3 && way[i] && !light; i++) {
      const s = this.signals?.approach(from, way[i]!.n), d = s ? sum + s.at : 99
      if (s && d < 25) { light = true; if (d > -0.5 && !this.signals!.go(s, d, p.v)) want = Math.min(want, d < 1.2 ? 0 : Math.sqrt(5 * (d - 1))) }
      sum += way[i]!.d; from = way[i]!.n
    }
    if (J && !light && J.dist < 16) { // give way to cars that are about to cross
      const taken = this.taken(J.n, p.last, b.heading), m = N[J.n], stop = J.line + 0.8
      if (p.patience < (taken ? 5 : 3.5) && stop > -0.8) {
        const busy = taken || cars.some(c => c.speed > 1.5 && Math.cos(c.heading - b.heading) < 0.7 && Math.hypot(m.x - c.x, m.z - c.z) < 4 + c.speed * 1.5 && (m.x - c.x) * Math.sin(c.heading) + (m.z - c.z) * Math.cos(c.heading) > 0)
        if (busy) { want = Math.min(want, stop < 0.6 ? 0 : Math.sqrt(4 * stop)); p.patience += p.v < 0.5 ? dt : 0 }
      }
    } else p.patience = 0
    want = Math.min(want, this.clear(p, cars, people))
    // After waiting behind something for a while, ride round it slowly.
    if (p.pass > 0) { p.pass -= dt; want = Math.min(want, 2) }
    else if (p.still > 4) p.pass = 4
    p.v += Math.max(-4.5 * dt, Math.min(1.3 * dt, want - p.v))
    p.v = Math.max(0, p.v)
    p.still = p.v < 0.3 && !(light && want < 0.1) ? p.still + dt : 0
    const aim = Math.atan2(t.x - b.x, t.z - b.z), off = Math.atan2(Math.sin(aim - b.heading), Math.cos(aim - b.heading)), rate = Math.max(-2.6, Math.min(2.6, off * 3.2)) * Math.min(1, p.v / 1.2)
    const x = b.x, z = b.z
    b.heading += rate * dt
    p.turn += (rate - p.turn) * Math.min(1, dt * 6)
    b.x += Math.sin(b.heading) * p.v * dt; b.z += Math.cos(b.heading) * p.v * dt
    if (p.v < 0.6) for (const c of cars) if (c.insist) { // in the way of a car that has waited long enough: step aside with the bicycle
      const ox = b.x - c.x, oz = b.z - c.z, sin = Math.sin(c.heading), cos = Math.cos(c.heading), along = ox * sin + oz * cos, side = ox * cos - oz * sin
      if (along > 0 && along < 8 && Math.abs(side) < 1.9) { const o = (side > 0 ? 1.1 : -1.1) * dt; b.x += cos * o; b.z -= sin * o }
    }
    for (const o of this.list) if (o !== p) {
      const ox = b.x - o.bike.x, oz = b.z - o.bike.z, d = Math.hypot(ox, oz)
      if (d < 0.7 && d > 0.01) { b.x += (ox / d) * dt * 0.5; b.z += (oz / d) * dt * 0.5 }
    }
    for (const c of cars) keepOut(b, c)
    this.world.push(b, 0.32)
    // A wall or a parked car in the way: keep more to the middle for a while, and give up if that does not help.
    const went = (b.x - x) * Math.sin(b.heading) + (b.z - z) * Math.cos(b.heading)
    if (p.v > 0.8 && went < p.v * dt * 0.35) { p.stuck += dt; p.v *= Math.exp(-4 * dt); if (p.stuck > 0.6) p.sway = 1.6 } else p.stuck = Math.max(0, p.stuck - dt * 0.3)
    p.sway = Math.max(0, p.sway - dt * 0.25)
    if (p.stuck > 4) { p.still = 99; b.heading += dt * 1.5 }
    this.sit(p, dt)
  }
  draw(eye: THREE.Vector3) {
    if (!this.parts) return
    const { bike, kick } = this.parts, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1)
    bike.begin(); kick.begin()
    for (const p of this.list) {
      if (p.x > 1e5 || Math.hypot(p.bike.x - eye.x, p.bike.z - eye.z) > 150 || !lens.sees(p.bike.x, 0, p.bike.z)) continue
      const b = p.bike
      ;(p.electric ? kick : bike).add(m.compose(v.set(b.x, b.fallen * 0.06, b.z), q.setFromEuler(e.set(0, b.heading, (p.pose?.roll ?? 0) + b.fallen * 1.45)), one), b.colour)
    }
    bike.end(); kick.end()
  }
}
