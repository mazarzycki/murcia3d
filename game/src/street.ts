import * as THREE from 'three'
import { seeded, type City } from './city'
import type { Collision } from './collision'
import type { Navigation } from './navigation'
import { box, join, tinted } from './shapes'

/** Bus shelters, benches, fountains and taxi signs at their mapped places, and Christmas lights in season. */
export function furniture(city: City, net: Navigation, world: Collision, christmas: boolean) {
  const group = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
  const many = (geo: THREE.BufferGeometry, at: THREE.Matrix4[], m: THREE.Material = mat) => {
    if (!at.length) return
    const mesh = new THREE.InstancedMesh(geo, m, at.length)
    at.forEach((q, i) => mesh.setMatrixAt(i, q))
    mesh.castShadow = mesh.receiveShadow = m === mat
    if (geo === bench) mesh.name = 'bench'
    if (geo === sign) mesh.name = 'taxi sign'
    group.add(mesh)
  }
  /** Beside the kerb, turned towards the street. */
  const kerb = ([x, z]: [number, number], gap: number) => {
    const s = net.spot({ x, z }, true, 'all'), side = -(x - s.x) * Math.cos(s.heading) + (z - s.z) * Math.sin(s.heading) >= 0 ? 1 : -1, o = (s.w / 2 + gap) * side
    const p = { x: s.x - Math.cos(s.heading) * o, z: s.z + Math.sin(s.heading) * o }
    return { p, m: new THREE.Matrix4().makeRotationY(s.heading + (side > 0 ? Math.PI / 2 : -Math.PI / 2)).setPosition(p.x, 0, p.z) }
  }
  const glass = '#9fc0c9', steel = '#50565b', red = '#b3262e'
  const shelter = join([box(3.4, 0.09, 1.5, 0, 2.45, -0.1, steel), box(3.2, 1.7, 0.04, 0, 1.35, -0.75, glass), box(0.05, 1.7, 1.1, -1.6, 1.35, -0.2, glass),
    ...[-1.6, 1.6].map(x => box(0.08, 2.45, 0.08, x, 1.22, -0.75, steel)), box(2.2, 0.07, 0.4, 0, 0.5, -0.45, '#8a6a48'), box(0.07, 2.7, 0.07, 2.1, 1.35, 0.4, steel), box(0.5, 0.5, 0.05, 2.1, 2.6, 0.4, red)])
  const bench = join([box(1.7, 0.06, 0.42, 0, 0.45, 0, '#8a6a48'), box(1.7, 0.36, 0.05, 0, 0.75, -0.22, '#8a6a48'), ...[-0.7, 0.7].map(x => box(0.07, 0.45, 0.4, x, 0.22, 0, '#2d3133'))])
  const sign = join([box(0.08, 2.7, 0.08, 0, 1.35, 0, steel), box(0.75, 0.55, 0.07, 0, 2.6, 0, '#1d4fa0'), box(0.5, 0.12, 0.09, 0, 2.6, 0, '#ffffff'), box(0.12, 0.36, 0.09, 0, 2.5, 0, '#ffffff')])
  const cyl = (a: number, b: number, h: number, y: number, c: string) => tinted(new THREE.CylinderGeometry(a, b, h, 20).translate(0, y, 0), c)
  const fountain = join([cyl(3, 3.1, 0.6, 0.3, '#d8c6a2'), cyl(2.7, 2.7, 0.06, 0.6, '#7fc1c9'), cyl(0.35, 0.5, 1.8, 1.2, '#d8c6a2'), cyl(1.1, 0.4, 0.3, 2, '#d8c6a2'), cyl(0.95, 0.95, 0.05, 2.16, '#7fc1c9')])
  // Where a street ends and only a footpath goes on, bollards keep cars out.
  const posts: THREE.Matrix4[] = []
  net.nodes.forEach((n, i) => {
    const e = n.to.find(o => o.road)
    if (net.arms(i) !== 1 || !e || !n.to.some(o => !o.road) || world.atEdge(n, 4)) return
    const from = net.nodes[e.n], dx = (n.x - from.x) / e.d, dz = (n.z - from.z) / e.d, count = Math.max(1, Math.round(e.w / 1.5))
    for (let k = 0; k <= count; k++) {
      const o = (k / count - 0.5) * (e.w + 0.4), x = n.x + dx * (e.w / 2 - 0.3) - dz * o, z = n.z + dz * (e.w / 2 - 0.3) + dx * o
      if (!world.isFree(x, z, 0.15)) continue
      posts.push(new THREE.Matrix4().makeTranslation(x, 0, z))
      world.addPost(x, z)
    }
  })
  many(join([cyl(0.09, 0.11, 0.85, 0.42, '#3a4247'), cyl(0.1, 0.1, 0.1, 0.72, '#e8e4da'), tinted(new THREE.SphereGeometry(0.1, 8, 5).translate(0, 0.86, 0), '#3a4247')]), posts)
  const spot = new THREE.Vector3()
  /** Places with room for it. You cannot walk through the lines given with it. */
  const clear = (l: { p: { x: number; z: number }; m: THREE.Matrix4 }[], r: number, ...lines: [number, number][][]) => l.filter(o => world.isFree(o.p.x, o.p.z, r) && !net.onStreet(o.p.x, o.p.z, 0.1)).map(o => {
    for (const q of lines) world.addThing(q.flatMap(([x, z]) => { spot.set(x, 0, z).applyMatrix4(o.m); return [spot.x, spot.z] }))
    return o.m
  })
  const round = (r: number): [number, number][] => Array.from({ length: 25 }, (_, i) => [Math.cos((i / 24) * Math.PI * 2) * r, Math.sin((i / 24) * Math.PI * 2) * r])
  /** A bus stop near a corner moves along its street until neither its roof nor its pole stands in the road. */
  const stopAt = ([x, z]: [number, number]) => {
    let first: ReturnType<typeof kerb> | null = null
    for (const d of [0, 3, -3, 6, -6, 9, -9]) {
      const a = net.spot({ x, z }, true, 'all').heading, k = kerb([x + Math.sin(a) * d, z + Math.cos(a) * d], 1.9)
      first ??= k
      if ([[-1.6, 0.6], [1.6, 0.6], [2.1, 0.4], [-1.6, -0.75], [1.6, -0.75]].every(([u, v]) => { spot.set(u, 0, v).applyMatrix4(k.m); return !net.onRoad(spot.x, spot.z, 0.2) })) return k
    }
    return first!
  }
  const shelters = clear(city.street.stops.map(stopAt), 1, [[-1.6, 0.35], [-1.6, -0.75], [1.62, -0.75]], [[-1.1, -0.65], [-1.1, -0.25], [1.1, -0.25], [1.1, -0.65]], round(0.05).map(([x, z]) => [x + 2.1, z + 0.4]))
  many(shelter, shelters)
  group.userData.shelters = shelters // posters hang in their glass
  many(sign, clear(city.street.taxis.map(s => kerb(s, 0.8)), 0.4, round(0.05)))
  const flat = (l: [number, number][]) => l.map(([x, z]) => ({ p: { x, z }, m: new THREE.Matrix4().makeTranslation(x, 0, z) }))
  /** Turned towards the nearest path or street. */
  const facing = ([x, z]: [number, number]) => {
    let d = 1e9, a = 0
    for (const { p } of city.roads) for (let i = 0; i + 3 < p.length; i += 2) {
      if (Math.abs(p[i] - x) > 200 || Math.abs(p[i + 1] - z) > 200) continue
      const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))), u = p[i] + dx * t - x, v = p[i + 1] + dz * t - z, q = Math.hypot(u, v)
      if (q < d) { d = q; a = q > 0.3 ? Math.atan2(u, v) : Math.atan2(-dz, dx) }
    }
    return { p: { x, z }, m: new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z) }
  }
  many(bench, clear(city.street.benches.map(facing), 0.5, [[-0.85, -0.24], [0.85, -0.24], [0.85, 0.21], [-0.85, 0.21], [-0.85, -0.24]]))
  many(fountain, clear(flat(city.street.fountains), 2, round(3.05)))

  if (christmas) {
    const arches: THREE.Matrix4[] = [], bulbs: THREE.BufferGeometry[] = [], r = seeded(24), colours = ['#ffd66b', '#ffd66b', '#ff6b5e', '#7fd6ff']
    for (let i = 0; i <= 26; i++) {
      const t = (i / 26) * Math.PI
      for (const k of [1, 0.86]) bulbs.push(tinted(new THREE.OctahedronGeometry(0.13).translate(-Math.cos(t) * 6.4 * k, 7.2 + Math.sin(t) * 2.4 * k, 0), colours[Math.floor(r() * 4)]))
    }
    for (let i = 0; i < 8; i++) for (const d of [0.35, 0.7, 1.05]) bulbs.push(tinted(new THREE.OctahedronGeometry(0.12).translate(Math.cos((i * Math.PI) / 4) * d, 8 + Math.sin((i * Math.PI) / 4) * d, 0), '#fff4d0'))
    for (const o of city.roads) {
      if (!/^(Gran Vía|Gran Avenida)/.test(o.n)) continue
      for (let i = 0; i + 3 < o.p.length; i += 2) {
        const [ax, az, bx, bz] = o.p.slice(i, i + 4), len = Math.hypot(bx - ax, bz - az)
        for (let d = 14; d < len - 4; d += 34) {
          const x = ax + ((bx - ax) * d) / len, z = az + ((bz - az) * d) / len
          if (!arches.some(q => Math.hypot(q.elements[12] - x, q.elements[14] - z) < 24)) arches.push(new THREE.Matrix4().makeRotationY(Math.atan2(bx - ax, bz - az)).setPosition(x, 0, z))
        }
      }
    }
    many(join(bulbs), arches, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }))
    // A tree of lights in the Cathedral square, out of the way of the view.
    const tree: THREE.BufferGeometry[] = [cyl(0.05, 2.6, 9, 4.6, '#1f5a35'), cyl(0.2, 0.2, 0.6, 0.2, '#5b4331')]
    for (let i = 0; i < 130; i++) { const h = r(), a = i * 2.4; tree.push(tinted(new THREE.OctahedronGeometry(0.11).translate(Math.cos(a) * 2.6 * (1 - h) * 1.03, 0.2 + h * 8.8, Math.sin(a) * 2.6 * (1 - h) * 1.03), colours[i % 4])) }
    tree.push(tinted(new THREE.OctahedronGeometry(0.45).translate(0, 9.5, 0), '#ffe28a'))
    const [sx, sz] = city.spawn, x = city.sample ? sx - 14 : -127.6, z = city.sample ? sz - 9 : -14.2 // beside the awnings
    if (world.isFree(x, z, 2)) {
      many(join(tree), [new THREE.Matrix4().makeTranslation(x, 0, z)], new THREE.MeshBasicMaterial({ vertexColors: true }))
      world.addThing(round(2.2).flatMap(([u, v]) => [x + u, z + v]))
    }
  }
  return group
}

/** Soft columns of light that show where to go. */
export class Beacons {
  private pool: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshBasicMaterial>[] = []
  constructor(private scene: THREE.Scene) {}
  draw(list: { x: number; y?: number; z: number; colour: string; size: number }[], eye: THREE.Vector3, time: number) {
    const near = list.filter(b => Math.hypot(b.x - eye.x, b.z - eye.z) < 230)
    while (this.pool.length < near.length) {
      const fade = document.createElement('canvas')
      fade.width = 1; fade.height = 64
      const g = fade.getContext('2d')!, v = g.createLinearGradient(0, 0, 0, 64)
      v.addColorStop(0, '#000'); v.addColorStop(1, '#fff')
      g.fillStyle = v; g.fillRect(0, 0, 1, 64)
      const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 28, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, alphaMap: new THREE.CanvasTexture(fade), fog: false, toneMapped: false }))
      m.renderOrder = 2
      this.pool.push(m)
      this.scene.add(m)
    }
    this.pool.forEach((m, i) => {
      const b = near[i]
      m.visible = !!b
      if (!b) return
      m.position.set(b.x, (b.y ?? 0) + 0.03, b.z)
      const s = b.size * (1 + Math.sin(time * 2.5) * 0.06)
      m.scale.set(s, 1.6 + b.size * 1.1, s)
      m.material.color.set(b.colour)
      m.material.opacity = 0.42
    })
  }
}
