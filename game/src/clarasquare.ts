import * as THREE from 'three'
import { seeded, type City } from './city'
import { CLARA_FRONT, DOOR, GATE, WALLS } from './clara'
import type { Collision } from './collision'
import { cyl } from './gardens'
import { box, join, tinted } from './shapes'

/** What stands in front of Santa Clara la Real: the stone cross and the plants of the small garden, tall date palms in a round bed, and the green kiosk. */
type P2 = [number, number]
const CROSS: P2 = [-150.9, -446.9], PALMS: [number, number, number, number][] = [[-137.6, -455.6, 1.1, 1.05], [-136.2, -457.1, 1.2, 0.98], [-138.3, -457.6, 1.05, 1.16], [-136.4, -454.6, 0.95, 0.9]], BED: P2 = [-137.1, -456.2], KIOSK = { x: -132.8, z: -451.4, a: -0.16 }
export function plantClara(city: City) {
  const own = (city.planted ??= []), r = seeded(1365); for (const [x, z, s, t] of PALMS) own.push(x, z, 1, s, t, 0)
  for (const [x, z] of [[-154, -453.6], [-152.4, -453.9], [-153.4, -451.8], [-145, -454.1], [-143.2, -454.2], [-152.8, -444.1], [-147, -445.4], [-144.6, -453.2], [-149.4, -445.2], [-154.1, -449.2]]) { const k = [4, 14, 16, 15][Math.floor(r() * 4)]; own.push(x, z, k, k === 16 ? 0.42 : 0.7 + r() * 0.5, 1, 0) }
  city.street.benches = city.street.benches.filter(([x, z]) => Math.hypot(x + 142, z + 451) > 14)
}
export class ClaraSquare {
  readonly group = new THREE.Group()
  constructor(world: Collision) {
    const hard: THREE.BufferGeometry[] = [], flat = (g: THREE.BufferGeometry) => { const q = g.index ? g.toNonIndexed() : g; if (q.getAttribute('uv')) q.deleteAttribute('uv'); return q }
    const set = (g: THREE.BufferGeometry, x: number, z: number, a = 0) => hard.push(flat(g).applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z)))
    const S = '#d9d0bd', square = (x: number, z: number, a: number, w: number, d: number, h: number) => { const c = Math.cos(a), s = Math.sin(a); world.addRoom([[-w, -d], [w, -d], [w, d], [-w, d]].flatMap(([u, v]) => [x + c * u + s * v, z - s * u + c * v]), h) }
    for (const g of [box(1.3, 0.25, 1.3, 0, 0.12, 0, '#c8bda6'), box(0.95, 0.25, 0.95, 0, 0.37, 0, S), box(0.6, 0.6, 0.6, 0, 0.8, 0, S), cyl(0.13, 0.16, 1.7, 0, 1.1, 0, S, 10), box(0.4, 0.12, 0.4, 0, 2.85, 0, '#c8bda6'), box(0.16, 1.2, 0.16, 0, 3.45, 0, S), box(0.95, 0.16, 0.16, 0, 3.65, 0, S)]) set(g, ...CROSS); world.addPost(...CROSS, 0.6)
    set(tinted(new THREE.LatheGeometry([[1.95, 0], [1.95, 0.42], [2.02, 0.44], [2.02, 0.52], [1.78, 0.52], [1.78, 0.36], [0, 0.36]].map(([x, y]) => new THREE.Vector2(x, y)), 28), '#bdb09a'), ...BED); set(tinted(new THREE.CircleGeometry(1.78, 24).rotateX(-Math.PI / 2).translate(0, 0.37, 0), '#6d5842'), ...BED); world.addRoom(Array.from({ length: 12 }, (_, i) => [BED[0] + Math.cos(i * 0.5236) * 2, BED[1] + Math.sin(i * 0.5236) * 2]).flat(), 0.5)
    const G = '#24503f', D = '#1b3b30', { x, z, a } = KIOSK; for (const g of [box(2.4, 2.35, 1.9, 0, 1.18, 0, G), box(2.9, 0.42, 2.4, 0, 2.52, 0, '#2d6b5a'), box(2.95, 0.05, 2.45, 0, 2.75, 0, D), box(2.94, 0.05, 2.44, 0, 2.32, 0, '#d9d4c4'), box(2.1, 1.05, 0.06, 0, 1.5, 0.97, D), box(2.3, 0.07, 0.4, 0, 0.95, 1.1, '#8d9a92')]) set(g, x, z, a); const P = ['#c9473a', '#e6c14c', '#f0ece2', '#4a78a8', '#dcd6c8', '#a5487a']; for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) set(box(0.24, 0.36, 0.02, -0.87 + i * 0.29, 1.22 + j * 0.44, 1.01, P[(i * 5 + j * 2) % 6]), x, z, a); square(x, z, a, 1.25, 1, 2.6)
    { const p = new THREE.PlaneGeometry(6.4, 27).rotateX(-Math.PI / 2).translate(-177.2, 0.06, -476.4); hard.push(flat(tinted(p, '#4d8c84'))) } // the long pool in the courtyard of the convent
    // Walls that stop you: the low one with the rail, the gate beside its open door, the plain one, and the front of the church
    world.addRail(WALLS[0].flat(), 1); world.addRail(WALLS[1].flat(), 3); world.addRail(CLARA_FRONT.flat(), 9)
    const [p, q] = GATE, l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l, at = (s: number, d: number): P2 => [p[0] + dx * s + dz * d, p[1] + dz * s - dx * d]; for (const [s0, s1] of [[0, l / 2 - DOOR], [l / 2 + DOOR, l]]) world.addRoom([at(s0, 0), at(s1, 0), at(s1, 1.7), at(s0, 1.7)].flat(), 4)
    const m = new THREE.Mesh(join(hard), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m)
  }
  draw(eye: THREE.Vector3) { this.group.visible = Math.hypot(eye.x + 143, eye.z + 451) < 260 }
}
