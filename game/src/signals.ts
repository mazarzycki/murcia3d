import * as THREE from 'three'
import type { City } from './city'
import type { Navigation } from './navigation'
import { box, Copies, join, tinted } from './shapes'
import type { Vehicle } from './vehicle'

export type Light = 'green' | 'amber' | 'red'
/** One street leading to a junction with lights. at = metres from its start to the stop line. */
export interface Approach { x: number; z: number; heading: number; at: number; group: 0 | 1; shift: number; w: number; pole: [number, number] | null }
const GREEN = 11, AMBER = 2.5, CLEAR = 1.5, HALF = GREEN + AMBER + CLEAR

/** Traffic lights: the mapped ones, plus big junctions where the map has none. */
export class Signals {
  approaches = new Map<string, Approach>()
  junctions: { x: number; z: number; real: boolean }[] = []
  time = 0
  onRed = (_: Approach) => {}
  private last = new Map<Approach, number>()
  private poles?: Copies
  private lamps?: Copies

  constructor(private net: Navigation, city: City) {
    const N = net.nodes, near = (x: number, z: number, r: number) => N.map((_, i) => i).filter(i => net.main.car.has(i) && Math.hypot(N[i].x - x, N[i].z - z) < r)
    const taken: { x: number; z: number }[] = []
    const add = (x: number, z: number, real: boolean) => {
      if (taken.some(t => Math.hypot(t.x - x, t.z - z) < (real ? 28 : 75))) return
      const core = new Set(near(x, z, 17).filter(i => net.arms(i) >= 3))
      if (!core.size) return
      const into: [number, number, number][] = [] // from, to, heading
      for (const n of core) N[n].to.forEach(e => {
        const back = N[e.n].to.find(b => b.n === n)
        if (!core.has(e.n) && back?.car && !back.ring) into.push([e.n, n, Math.atan2(N[n].x - N[e.n].x, N[n].z - N[e.n].z)])
      })
      if (into.length < 2) return
      const main = into.reduce((a, b) => (this.width(b) > this.width(a) ? b : a))[2]
      const groups = into.map(([, , h]) => (Math.abs(Math.cos(h - main)) > 0.7 ? 0 : 1) as 0 | 1)
      if (!groups.includes(1)) return // nothing crosses
      const shift = taken.length * 7.3
      into.forEach(([a, n, h], i) => {
        let d = Math.hypot(N[n].x - N[a].x, N[n].z - N[a].z), back = Math.max(8, net.reach(n))
        // Streets come in short pieces: go back piece by piece until the stop line is well before the junction.
        while (d < back && net.arms(a) === 2 && !core.has(a)) {
          const before = N[a].to.find(e => e.n !== n && e.road && N[e.n].to.some(b => b.n === a && b.car))
          if (!before || core.has(before.n)) break
          back -= d; n = a; a = before.n; d = before.d; h = Math.atan2(N[n].x - N[a].x, N[n].z - N[a].z)
        }
        const at = Math.max(d * 0.45, d - back)
        this.approaches.set(`${a}>${n}`, { x: N[a].x + Math.sin(h) * at, z: N[a].z + Math.cos(h) * at, heading: h, at, group: groups[i], shift, w: this.width([a, n, h]), pole: this.kerb(N[a].x + Math.sin(h) * at, N[a].z + Math.cos(h) * at, h, this.width([a, n, h])) })
      })
      taken.push({ x, z })
      this.junctions.push({ x, z, real })
    }
    for (const [x, z] of city.street.signals) add(x, z, true)
    N.map((n, i) => ({ n, i, w: n.to.filter(e => e.road && e.w >= 7.5).reduce((s, e) => s + e.w, 0) }))
      .filter(o => net.main.car.has(o.i) && net.arms(o.i) >= 3 && o.n.to.filter(e => e.road && e.w >= 7.5).length >= 2 && !o.n.to.some(e => e.ring))
      .sort((a, b) => b.w - a.w).forEach(o => { if (this.junctions.length < 20) add(o.n.x, o.n.z, false) })
  }
  private width([a, n]: [number, number, number]) { return this.net.nodes[a].to.find(e => e.n === n)?.w ?? 5 }

  /** A spot for the light beside the stop line: right first, then left, never on a roadway. */
  private kerb(x: number, z: number, h: number, w: number): [number, number] | null {
    for (const back of [0, 2, 4]) for (const o of [0.55, 1.1, 1.8]) for (const side of [1, -1]) {
      const d = (w / 2 + o) * side, px = x - Math.sin(h) * back - Math.cos(h) * d, pz = z - Math.cos(h) * back + Math.sin(h) * d
      if (!this.net.onStreet(px, pz, 0.2)) return [px, pz]
    }
    return null
  }

  approach(a: number, n: number) { return this.approaches.get(`${a}>${n}`) }
  light(s: Approach): Light {
    const t = (this.time + s.shift + (s.group ? HALF : 0)) % (HALF * 2)
    return t < GREEN ? 'green' : t < GREEN + AMBER ? 'amber' : 'red'
  }
  /** Whether a driver goes on: on amber only if stopping would be too hard. */
  go(s: Approach, metres: number, speed: number) {
    const l = this.light(s)
    return l === 'green' || (l === 'amber' && metres < speed * speed / 9)
  }

  step(dt: number, player: Vehicle | null) {
    this.time += dt
    if (!player || player.speed < 1) { this.last.clear(); return }
    for (const s of this.approaches.values()) {
      const dx = player.x - s.x, dz = player.z - s.z
      if (Math.abs(dx) + Math.abs(dz) > 14 || Math.cos(player.heading - s.heading) < 0.7) { this.last.delete(s); continue }
      const along = dx * Math.sin(s.heading) + dz * Math.cos(s.heading), side = Math.abs(dx * Math.cos(s.heading) - dz * Math.sin(s.heading)), before = this.last.get(s)
      this.last.set(s, along)
      if (before !== undefined && before < 1 && along >= 1 && side < s.w / 2 + 1 && this.light(s) === 'red') this.onRed(s)
    }
  }

  draw(scene: THREE.Scene, eye: THREE.Vector3) {
    if (!this.poles) {
      const dark = '#2b2e30'
      this.poles = new Copies(scene, join([tinted(new THREE.CylinderGeometry(0.06, 0.08, 3.3, 7).translate(0, 1.65, 0), '#6d7274'), box(0.34, 0.98, 0.26, 0, 3.1, 0, dark),
        ...[2.8, 3.1, 3.4].map(y => box(0.3, 0.03, 0.2, 0, y + 0.13, -0.2, dark))]), new THREE.MeshLambertMaterial({ vertexColors: true }), 120)
      this.lamps = new Copies(scene, tinted(new THREE.SphereGeometry(0.105, 10, 8).scale(1, 1, 0.5)), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), 360, false)
    }
    this.poles.begin(); this.lamps!.begin()
    const m = new THREE.Matrix4(), l = new THREE.Matrix4(), c = new THREE.Color()
    for (const s of this.approaches.values()) {
      if (Math.hypot(s.x - eye.x, s.z - eye.z) > 170) continue
      if (!s.pole) continue
      const on = this.light(s)
      m.makeRotationY(s.heading).setPosition(s.pole[0], 0, s.pole[1])
      this.poles.add(m)
      for (const [name, y, bright, dim] of [['red', 3.4, '#ff3322', '#3a1210'], ['amber', 3.1, '#ffb020', '#3a2a0c'], ['green', 2.8, '#2dff7a', '#0f3319']] as const)
        this.lamps!.add(l.makeTranslation(0, y, -0.14).premultiply(m), c.set(on === name ? bright : dim))
    }
    this.poles.end(); this.lamps!.end()
  }
}
