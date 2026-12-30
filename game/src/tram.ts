import * as THREE from 'three'
import type { City } from './city'
import type { Collision, Vec } from './collision'
import type { Navigation } from './navigation'
import { box, Copies, join, tinted } from './shapes'
import type { Vehicle } from './vehicle'

/** The real stops of line 1 between Plaza Circular and the stadium: metres east and south of the origin. */
const STOPS: [string, number, number][] = [['Plaza Circular', -60, -927], ['Marina Española', 324, -1139], ['Abenarabi', 114, -1652], ['Príncipe de Asturias', -90, -2176], ['Santiago y Zaraiche', -147, -2650], ['Los Cubos', -350, -3145], ['Alameda', -855, -3747], ['Churra', -1016, -4194], ['Príncipe Felipe', -1319, -4764], ['Infantas', -1629, -5266], ['La Ladera', -1447, -5645], ['Estadio Nueva Condomina', -1693, -6239]]
const UNITS = 4, PART = 6.3, PARTS = 5, HALF = 1.2, FAST = 15, WAIT = 14
interface Track { x: number[]; z: number[]; d: number[]; long: number; stops: { name: string; d: number }[] }
interface Unit { track: Track; d: number; v: number; wait: number; next: number; bell: number }
export interface Stop extends Vec { name: string; heading: number }

/** Trams between the centre and the stadium. They stop for whoever is on the rails. */
export class Tram {
  readonly group = new THREE.Group()
  units: Unit[] = []
  stops: Stop[] = []
  onBell = (_: Vec) => {}
  private tracks: Track[] = []
  private body: Copies; private cab: Copies; private lamps: Copies; private bulb = new THREE.MeshBasicMaterial({ color: '#fff3d0', toneMapped: false })

  constructor(city: City, world: Collision, roads: Navigation) {
    const green = '#a3c52f', white = '#b8d64a', dark = '#1c242a', grey = '#6e7478', mat = new THREE.MeshLambertMaterial({ vertexColors: true })
    const wall = (len: number, z = 0) => [box(HALF * 2, 0.75, len, 0, 0.7, z, green), box(HALF * 2, 0.35, len, 0, 1.22, z, white), box(HALF * 2 - 0.04, 1.05, len, 0, 1.9, z, dark), box(HALF * 2, 0.45, len, 0, 2.62, z, white), box(HALF * 2 - 0.5, 0.3, len - 0.8, 0, 2.98, z, grey)]
    const posts = (len: number) => [-1, 1].flatMap(s => [-0.5, -0.17, 0.17, 0.5].map(k => box(0.05, 1.07, 0.14, s * HALF, 1.9, k * len, white)))
    this.body = new Copies(this.group, join([...wall(PART - 0.5), ...posts(PART - 0.5), box(HALF * 2 - 0.35, 2.3, 0.5, 0, 1.75, PART / 2 - 0.25, '#33383c'), box(HALF * 2 - 0.5, 0.35, PART - 2, 0, 0.25, 0, '#26292c')]), mat, UNITS * 2 * PARTS)
    const nose = new THREE.CylinderGeometry(HALF, HALF, 2.2, 14, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 0.75)
    this.cab = new Copies(this.group, join([...wall(PART - 1.4, -0.5), ...posts(PART - 2.2), tinted(nose.clone().scale(1, 0.34, 1).translate(0, 0.7, PART / 2 - 1.2), green), tinted(nose.clone().scale(0.985, 0.62, 0.93).translate(0, 1.75, PART / 2 - 1.2), dark), tinted(nose.clone().scale(1, 0.2, 0.9).translate(0, 2.62, PART / 2 - 1.2), white),
      box(HALF * 2 - 0.5, 0.35, PART - 2, 0, 0.25, -0.4, '#26292c'), box(1.1, 0.24, 0.05, 0, 2.6, PART / 2 - 0.42, '#ffb52e')]), mat, UNITS * 2 * 2)
    this.lamps = new Copies(this.group, join([-0.75, 0.75].map(x => tinted(new THREE.SphereGeometry(0.11, 10, 8).scale(1.3, 0.8, 0.5).translate(x, 0.85, PART / 2 - 0.6)))), this.bulb, UNITS * 2 * 2, false)
    if (city.tram.length) this.lay(city, world, roads)
  }
  /** Finds the two tracks in the mapped rails, puts down rails, platforms and trams. */
  private lay(city: City, world: Collision, roads: Navigation) {
    const ids = new Map<string, number>(), P: Vec[] = [], to: { n: number; d: number }[][] = [], used = new Set<string>()
    const id = (x: number, z: number) => { const k = `${x},${z}`; let n = ids.get(k); if (n === undefined) { ids.set(k, (n = P.push({ x, z }) - 1)); to.push([]) } return n }
    for (const l of city.tram) for (let i = 0; i + 3 < l.length; i += 2) { const a = id(l[i], l[i + 1]), b = id(l[i + 2], l[i + 3]), d = Math.hypot(P[a].x - P[b].x, P[a].z - P[b].z); to[a].push({ n: b, d }); to[b].push({ n: a, d }) }
    P.forEach((p, i) => { if (to[i].length < 2) P.forEach((q, j) => { const d = Math.hypot(p.x - q.x, p.z - q.z); if (j !== i && d < 1.2 && !to[i].some(t => t.n === j)) { to[i].push({ n: j, d }); to[j].push({ n: i, d }) } }) }) // tiny gaps
    const close = ([, x, z]: [string, number, number]) => P.map((p, i) => ({ i, d: Math.hypot(p.x - x, p.z - z) })).sort((a, b) => a.d - b.d).slice(0, 4).map(o => o.i)
    const way = () => {
      const from = close(STOPS[0]), goal = new Set(close(STOPS[STOPS.length - 1])), cost = new Map(from.map(n => [n, 0])), back = new Map<number, number>(), open = new Set(from)
      while (open.size) {
        let n = -1, best = Infinity
        for (const o of open) if (cost.get(o)! < best) { best = cost.get(o)!; n = o }
        open.delete(n)
        if (goal.has(n)) { const out = [n]; while (back.has(out[0])) out.unshift(back.get(out[0])!); return out }
        for (const t of to[n]) { const c = best + t.d * (used.has(`${n},${t.n}`) ? 30 : 1); if (c < (cost.get(t.n) ?? Infinity)) { cost.set(t.n, c); back.set(t.n, n); open.add(t.n) } }
      }
      return null
    }
    const rails: THREE.BufferGeometry[] = []
    for (const l of city.tram) for (let i = 0; i + 3 < l.length; i += 2) {
      const [ax, az, bx, bz] = l.slice(i, i + 4), len = Math.hypot(bx - ax, bz - az), g = new THREE.Matrix4().makeRotationY(Math.atan2(bx - ax, bz - az)).setPosition((ax + bx) / 2, 0.035, (az + bz) / 2)
      for (const s of [-0.72, 0.72]) rails.push(tinted(new THREE.PlaneGeometry(0.09, len + 0.05).rotateX(-Math.PI / 2).translate(s, 0, 0).applyMatrix4(g), '#c9ccce'))
    }
    this.group.add(new THREE.Mesh(join(rails), new THREE.MeshLambertMaterial({ vertexColors: true })))
    const ways: Track[] = []
    for (let k = 0; k < 2; k++) {
      const w = way()
      if (!w) return
      for (let i = 1; i < w.length; i++) { used.add(`${w[i - 1]},${w[i]}`); used.add(`${w[i]},${w[i - 1]}`) }
      ways.push(this.track(w.map(n => P[n])))
    }
    // Trams run on the right: on the northbound track the other one is on the left.
    const m = this.at(ways[0], ways[0].long * 0.45), o = this.at(ways[1], this.nearest(ways[1], m).d), left = (o.x - m.x) * Math.cos(m.h) - (o.z - m.z) * Math.sin(m.h) > 0
    const [north, south] = left ? ways : [ways[1], ways[0]]
    this.tracks = [north, this.track(south.x.map((x, i) => ({ x, z: south.z[i] })).reverse())]
    for (const t of this.tracks) {
      for (const [name, x, z] of STOPS) t.stops.push({ name, d: this.nearest(t, { x, z }).d })
      t.stops.sort((a, b) => a.d - b.d)
      for (let i = 0; i < UNITS; i++) { const d = t.stops[0].d + ((t.stops[t.stops.length - 1].d - t.stops[0].d) * i) / UNITS; this.units.push({ track: t, d, v: 0, wait: 0, next: t.stops.findIndex(s => s.d >= d - 1), bell: 0 }) }
    }
    // A shelter beside each track, and one place per stop where you get on.
    const steel = '#50565b', shelter = join([box(6, 0.1, 1.7, 0, 2.6, 0, steel), box(5.8, 1.8, 0.05, 0, 1.4, -0.75, '#9fc0c9'), ...[-2.8, 0, 2.8].map(x => box(0.1, 2.6, 0.1, x, 1.3, -0.75, steel)), box(3, 0.08, 0.42, -1, 0.5, -0.45, '#8a6a48'), box(0.09, 3.1, 0.09, 3.4, 1.55, 0.3, steel), box(0.7, 0.7, 0.06, 3.4, 2.9, 0.3, '#a3c52f'), box(6.02, 0.14, 0.05, 0, 2.6, 0.86, '#a3c52f')]), at: THREE.Matrix4[] = []
    for (const [name, x, z] of STOPS) {
      let spot: (Vec & { heading: number }) | null = null
      for (const t of this.tracks) for (const along of [-6, 0, 6, -12, 12]) {
        const p = this.at(t, Math.max(2, Math.min(t.long - 2, this.nearest(t, { x, z }).d + along)))
        const off = [3.1, 3.8, -3.1, -3.8, 4.8, -4.8].find(q => {
          const a = this.beside(p, q)
          if (!world.isFree(a.x, a.z, 0.9) || this.tracks.some(u => this.nearest(u, a).off <= 2.6)) return false
          // Keep the whole bench and glass back off paths crossing the tracks.
          const back = this.beside(p, q + Math.sign(q) * 0.5)
          for (let d = -3; d <= 3; d += 0.5)
            if (roads.onStreet(back.x + d * Math.sin(p.h), back.z + d * Math.cos(p.h))) return false
          return true
        })
        if (off === undefined) continue
        const a = this.beside(p, off), face = off > 0 ? p.h + Math.PI / 2 : p.h - Math.PI / 2 // the open side looks at the rails
        const m = new THREE.Matrix4().makeRotationY(face).setPosition(a.x, 0, a.z)
        at.push(m)
        for (const line of [[-2.9, -0.75, 2.9, -0.75], [-2.5, -0.65, -2.5, -0.24, 0.5, -0.24, 0.5, -0.65], [3.36, 0.3, 3.44, 0.3]]) world.addThing(line.map((_, i) => { const p = new THREE.Vector3(line[i - (i % 2)], 0, line[i - (i % 2) + 1]).applyMatrix4(m); return i % 2 ? p.z : p.x }))
        if (!spot) for (const e of [6.5, -6.5, 5, -5, 0]) { // next to the shelter, so nothing is in front of the camera
          const q = this.at(t, Math.max(1, Math.min(t.long - 1, this.nearest(t, a).d + e))), b = this.beside(q, off - Math.sign(off) * 0.5)
          if (!world.isFree(b.x, b.z, 0.4) || (e && Math.hypot(b.x - a.x, b.z - a.z) < 4.2)) continue
          spot = { ...b, heading: q.h }
          break
        }
        break
      }
      if (spot) this.stops.push({ name, ...spot })
    }
    const shelters = new THREE.InstancedMesh(shelter, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), at.length)
    at.forEach((q, i) => shelters.setMatrixAt(i, q))
    shelters.castShadow = shelters.receiveShadow = true
    shelters.frustumCulled = false
    this.group.add(shelters)
  }
  private beside(p: { x: number; z: number; h: number }, o: number) { return { x: p.x - Math.cos(p.h) * o, z: p.z + Math.sin(p.h) * o } }
  private track(p: Vec[]): Track {
    const d = [0]
    for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z))
    return { x: p.map(q => q.x), z: p.map(q => q.z), d, long: d[d.length - 1], stops: [] }
  }
  private nearest(t: Track, p: Vec) {
    let best = { d: 0, off: Infinity }
    for (let i = 1; i < t.x.length; i++) {
      const dx = t.x[i] - t.x[i - 1], dz = t.z[i] - t.z[i - 1], l = t.d[i] - t.d[i - 1] || 1, k = Math.max(0, Math.min(1, ((p.x - t.x[i - 1]) * dx + (p.z - t.z[i - 1]) * dz) / (l * l))), off = Math.hypot(t.x[i - 1] + dx * k - p.x, t.z[i - 1] + dz * k - p.z)
      if (off < best.off) best = { d: t.d[i - 1] + l * k, off }
    }
    return best
  }
  private at(t: Track, d: number) {
    let a = 0, b = t.d.length - 1
    while (b - a > 1) { const m = (a + b) >> 1; if (t.d[m] <= d) a = m; else b = m }
    const l = t.d[b] - t.d[a] || 1, k = (d - t.d[a]) / l
    return { x: t.x[a] + (t.x[b] - t.x[a]) * k, z: t.z[a] + (t.z[b] - t.z[a]) * k, h: Math.atan2(t.x[b] - t.x[a], t.z[b] - t.z[a]) }
  }
  /** The middle and direction of each part of a tram, front first. */
  parts(u: Unit) {
    return Array.from({ length: PARTS }, (_, i) => { const f = this.at(u.track, u.d - i * PART), b = this.at(u.track, u.d - (i + 1) * PART); return { x: (f.x + b.x) / 2, z: (f.z + b.z) / 2, h: Math.atan2(f.x - b.x, f.z - b.z) } })
  }
  step(dt: number, me: Vec, cars: Vehicle[], people: Vec[]) {
    for (const u of this.units) {
      const s = u.track.stops[u.next], left = s ? Math.min(u.track.long - 0.3, s.d + 14) - u.d : 0 // the middle of the tram stops at the sign
      u.bell -= dt
      if (u.wait > 0) { u.wait -= dt; u.v = 0; continue }
      if (!s || (left < 0.6 && u.v < 1.5)) {
        if (u.next >= u.track.stops.length - 1) { u.d = Math.min(u.track.long - 0.3, u.track.stops[0].d + 14); u.next = 0 } else if (s) u.next++
        u.wait = WAIT
        u.v = 0
        continue
      }
      let room = left
      const nose = this.at(u.track, u.d)
      if (Math.hypot(nose.x - me.x, nose.z - me.z) < 160) for (let a = 1; a < 26; a += 1.6) {
        const p = this.at(u.track, Math.min(u.track.long, u.d + a)), hit = cars.some(c => c.y === 0 && Math.abs(c.x - p.x) + Math.abs(c.z - p.z) < 3.4) || people.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 1.7)
        if (hit) { room = Math.min(room, a - 3.5); if (u.bell < 0 && u.v > 0.5) { u.bell = 3; this.onBell(nose) } break }
      }
      const goal = Math.min(FAST, Math.sqrt(2 * 1.3 * Math.max(0, room)))
      u.v += Math.max(-4 * dt, Math.min(1.1 * dt, goal - u.v))
      u.d = Math.min(u.track.long, u.d + Math.max(0, u.v) * dt)
    }
  }
  /** Nobody can walk or drive through a tram. */
  push(p: Vec, radius: number) {
    let hit = false
    for (const u of this.units) {
      const f = this.at(u.track, u.d)
      if (Math.abs(f.x - p.x) + Math.abs(f.z - p.z) > 60) continue
      for (const q of this.parts(u)) {
        const dx = p.x - q.x, dz = p.z - q.z, sin = Math.sin(q.h), cos = Math.cos(q.h), along = dx * sin + dz * cos, side = dx * cos - dz * sin, a = PART / 2 + radius - Math.abs(along), b = HALF + radius - Math.abs(side)
        if (a <= 0 || b <= 0) continue
        hit = true
        if (b < a) { const m = (Math.sign(side) || 1) * b; p.x += cos * m; p.z -= sin * m } else { const m = (Math.sign(along) || 1) * a; p.x += sin * m; p.z += cos * m }
      }
    }
    return hit
  }
  draw(eye: Vec, night: number) {
    const m = new THREE.Matrix4()
    this.body.begin(); this.cab.begin(); this.lamps.begin()
    for (const u of this.units) {
      const f = this.at(u.track, u.d)
      if (Math.hypot(f.x - eye.x, f.z - eye.z) > 600) continue
      this.parts(u).forEach((p, i) => {
        const end = i === 0 || i === PARTS - 1
        m.makeRotationY(p.h + (i ? Math.PI : 0)).setPosition(p.x, 0, p.z)
        ;(end ? this.cab : this.body).add(m)
        if (end) this.lamps.add(m)
      })
    }
    this.bulb.color.set(night > 0.3 ? '#fff3d0' : '#c9c4b4')
    this.body.end(); this.cab.end(); this.lamps.end()
  }
}
