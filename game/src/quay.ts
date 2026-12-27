import * as THREE from 'three'
import { QUAY, STREET, WATER_Y, type Collision, type Vec } from './collision'
import { bar, cyl } from './gardens'
import { box, join, tinted } from './shapes'

/**
 * The landing stage in the Segura: stairs from the path, a floor of floating blocks, rowing boats and the boat for trips.
 * You can stand on all of them. Heights are metres above the street, so they are below zero.
 */
type P2 = [number, number]
/** Middle of the stage. u runs along the bank to the east, v out into the river. */
const DOCK: P2 = [-157.6, 121.7], TURN = -0.239, C = Math.cos(TURN), S = Math.sin(TURN), TOP = WATER_Y + 0.38
const spot = (u: number, v: number): P2 => [DOCK[0] + C * u + S * v, DOCK[1] - S * u + C * v]
/** The stairs go down along the wall of the bank, from a small platform to the stage. */
const BANK = -2.23, OUTER = -0.7, HEAD = -8.65, FIRST = -7.05, LAST = -3, STEPS = 16, TREAD = (LAST - FIRST) / (STEPS - 1), RISE = -TOP / STEPS
/** Rowing boats: u, v, turned a little, colour. */
const BOATS: [number, number, number, string][] = [[-2.2, 4.4, 0.05, '#2f6d9c'], [-0.6, 4.5, -0.06, '#2f6d9c'], [1, 4.4, 0.03, '#3a7fa8'], [2.6, 4.5, 0.1, '#2f6d9c'], [3.78, 0.4, 0.02, '#3a7fa8']]
const TRIP = { x: -108.9, z: 177.6, a: 2.35 }

/** Something flat to stand on: middle, direction, half width and half length, and its height (u: metres from the middle across). */
interface Floor { x: number; z: number; c: number; s: number; w: number; d: number; y: (u: number) => number; climb: boolean }
const floorAt = (x: number, z: number, a: number, w: number, d: number, y: number | ((u: number) => number), climb = false): Floor => ({ x, z, c: Math.cos(a), s: Math.sin(a), w, d, y: typeof y === 'number' ? () => y : y, climb })
const FLOORS: Floor[] = [
  floorAt(...spot((HEAD + FIRST) / 2, (BANK + OUTER) / 2), TURN, (FIRST - HEAD) / 2 + 0.02, (OUTER - BANK) / 2 + 0.05, 0),
  floorAt(...spot((FIRST + LAST) / 2, (BANK + OUTER) / 2), TURN, (LAST - FIRST) / 2 + 0.02, (OUTER - BANK) / 2 + 0.05, u => -RISE * Math.max(1, Math.min(STEPS, Math.floor((u + (LAST - FIRST) / 2) / TREAD) + 1))),
  floorAt(...DOCK, TURN, 3.02, 2.27, TOP, true),
  ...BOATS.map(([u, v, t]) => floorAt(...spot(u, v), TURN + t, 0.82, 2.28, WATER_Y + 0.06, true)),
  floorAt(TRIP.x, TRIP.z, TRIP.a, 1.25, 3.75, WATER_Y + 0.62, true), floorAt(TRIP.x, TRIP.z + 0.07, TRIP.a, 1.25, 3, WATER_Y + 2.59),
]
/** How high a step you can take without climbing. */
const STEP = 0.5

/** What a person in or above the river does. */
export interface Diver extends Vec { y: number; vy: number }

/** A rowing boat, white and blue. */
function boat(blue: string) {
  const g: THREE.BufferGeometry[] = [], ring = (y: number, k: number, n = 14): number[][] => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.2832, c = Math.cos(a), s = Math.sin(a); return [s * 0.68 * k * (1 - Math.max(0, c) ** 3 * 0.55), y + (Math.abs(c) ** 4) * 0.1, c * 1.85 * (0.86 + k * 0.14)] })
  const skirt = (a: number[][], b: number[][], c: string) => { const p: number[] = []; a.forEach((q, i) => { const j = (i + 1) % a.length; p.push(...q, ...a[j], ...b[j], ...q, ...b[j], ...b[i]) }); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.computeVertexNormals(); g.push(tinted(o, c)) }
  const low = ring(-0.12, 0.62), mid = ring(0.2, 0.92), top = ring(0.42, 1), floor = ring(0.02, 0.7)
  skirt(low, mid, blue); skirt(mid, top, '#f1f0eb'); skirt(top, floor, '#cfd6d8')
  const f = new THREE.Shape(floor.map(q => new THREE.Vector2(q[0], -q[2]))); g.push(tinted(new THREE.ShapeGeometry(f).rotateX(-Math.PI / 2).translate(0, 0.03, 0), '#9fb0b8'))
  for (const z of [-1, 0, 0.95]) g.push(box(1.16 - Math.abs(z) * 0.2, 0.05, 0.28, 0, 0.3, z, '#b98f5e'))
  g.push(bar([0.75, 0.45, -0.2], [0.2, 0.36, 1.3], 0.025, '#c9a877', 5), bar([-0.75, 0.45, -0.2], [-0.2, 0.36, 1.3], 0.025, '#c9a877', 5))
  return g.map(q => { const k = q.index ? q.toNonIndexed() : q; if (k.getAttribute('uv')) k.deleteAttribute('uv'); return k })
}

export class Quay {
  constructor(world: Collision, hard: THREE.BufferGeometry[], loose: THREE.BufferGeometry[]) {
    const flat = (g: THREE.BufferGeometry) => { const q = g.index ? g.toNonIndexed() : g; if (q.getAttribute('uv')) q.deleteAttribute('uv'); return q }
    const place = (to: THREE.BufferGeometry[], g: THREE.BufferGeometry[], x: number, y: number, z: number, a: number) => { to.push(join(g.map(flat)).applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z))) }
    const ring = (x: number, z: number, a: number, w: number, d: number) => { const c = Math.cos(a), s = Math.sin(a); return [[-w, -d], [w, -d], [w, d], [-w, d]].flatMap(([u, v]) => [x + c * u + s * v, z - s * u + c * v]) }
    const line = (...p: P2[]) => p.flatMap(([u, v]) => spot(u, v)), g: THREE.BufferGeometry[] = [], STEEL = '#cfd4d5', STONE = ['#b7a98f', '#afa187', '#bdaf95']

    // The stage itself
    for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) g.push(box(0.47, 0.4, 0.47, -2.75 + i * 0.5, TOP - 0.2, -2 + j * 0.5, (i + j) % 2 ? '#a9bfcc' : '#b7cad5'))
    g.push(box(6, 0.3, 4.5, 0, TOP - 0.22, 0, '#3b4a55')) // dark between the blocks, so that no water shows
    const post = (u: number, v: number, y: number, h = 1.02) => cyl(0.032, 0.032, h, u, y, v, STEEL, 7), hand = (a: number[], b: number[]) => [bar(a, b, 0.034, STEEL, 6), bar([a[0], a[1] - 0.48, a[2]], [b[0], b[1] - 0.48, b[2]], 0.02, STEEL, 5)]
    for (const v of [OUTER, 0.7, 2.15]) g.push(post(-2.92, v, TOP)); g.push(...hand([-2.92, TOP + 1, OUTER], [-2.92, TOP + 1, 2.15]))
    for (const [u, v] of [[2.92, -2.1], [2.92, 2.15], [-1.4, 2.2], [0.2, 2.2], [1.8, 2.2]]) g.push(cyl(0.07, 0.07, 0.42, u, TOP, v, '#5b6468', 8), cyl(0.1, 0.1, 0.05, u, TOP + 0.4, v, '#454d50', 8)) // for the ropes

    // The platform at the top, and the stairs along the wall
    const mid = (BANK + OUTER) / 2, wide = OUTER - BANK
    g.push(box(FIRST - HEAD, 3.7, wide, (HEAD + FIRST) / 2, -1.85, mid, STONE[0]), box(FIRST - HEAD + 0.08, 0.09, wide + 0.08, (HEAD + FIRST) / 2, -0.03, mid + 0.02, '#cfc3aa'))
    for (let i = 0; i < STEPS - 1; i++) { const y = -RISE * (i + 1), u = FIRST + (i + 0.5) * TREAD; g.push(box(TREAD, y + 3.7, wide, u, (y - 3.7) / 2, mid, STONE[i % 3]), box(TREAD + 0.03, 0.05, wide + 0.03, u - 0.015, y - 0.02, mid, '#cfc3aa')) }
    const slope = (u: number) => -RISE * Math.max(0, (u - FIRST) / TREAD + 0.5)
    for (let i = 0; i <= 5; i++) { const u = FIRST + ((LAST - FIRST) * i) / 5; g.push(post(u, OUTER - 0.05, slope(u) - 0.1, 1.12)) }
    g.push(...hand([FIRST, slope(FIRST) + 1, OUTER - 0.05], [LAST, slope(LAST) + 1, OUTER - 0.05]), ...hand([HEAD + 0.05, 1, OUTER - 0.05], [FIRST, slope(FIRST) + 1, OUTER - 0.05]), ...hand([HEAD + 0.05, 1, BANK], [HEAD + 0.05, 1, OUTER - 0.05]), ...hand([FIRST, 1, BANK - 0.06], [LAST + 0.1, 1, BANK - 0.06]))
    for (const u of [HEAD + 0.05]) for (const v of [BANK + 0.05, OUTER - 0.05]) g.push(post(u, v, 0)); for (let i = 0; i <= 3; i++) g.push(post(FIRST + ((LAST + 0.1 - FIRST) * i) / 3, BANK - 0.06, 0))
    // Wooden posts on the bank keep cars out of the river here
    for (const u of [-11.8, -10.2, HEAD - 0.12, -1.4, 0.2, 1.8, 3.4, 5]) { g.push(cyl(0.085, 0.095, 0.82, u, 0, BANK - 0.38, '#7d5f43', 9), cyl(0.05, 0.09, 0.07, u, 0.82, BANK - 0.38, '#8d6d4e', 9)); world.addPost(...spot(u, BANK - 0.38), 0.1) }
    place(hard, g, DOCK[0], 0, DOCK[1], TURN)

    // Walls: on the stairs, on the stage, and around everything for those who swim
    world.addEdge(line([FIRST, BANK], [LAST + 0.1, BANK]), STREET | QUAY); world.addEdge(line([HEAD, BANK], [HEAD, OUTER], [LAST, OUTER]), STREET | QUAY)
    world.addEdge(line([LAST, OUTER], [-2.95, 2.2]), QUAY); world.addEdge(line([LAST, BANK], [6, BANK]), QUAY)
    world.addIsland(ring(...spot((HEAD + LAST) / 2, mid), TURN, (LAST - HEAD) / 2, wide / 2), -3); world.addIsland(ring(...DOCK, TURN, 3.02, 2.27), -3)
    for (const [u, v, t, k] of BOATS) { const [x, z] = spot(u, v); place(loose, boat(k), x, WATER_Y + 0.02, z, TURN + t); world.addIsland(ring(x, z, TURN + t, 0.62, 1.75), -3) }

    // The boat for trips on the river
    const b = [box(2.5, 0.75, 7.6, 0, 0.2, 0, '#ecebe6'), box(2.56, 0.16, 7.7, 0, 0.5, 0, '#2d5f8c'), box(2.3, 0.06, 7.2, 0, 0.59, 0, '#a08a6a'), box(2.5, 0.08, 6, 0, 2.55, 0.1, '#e9eef0'), box(0.9, 0.7, 0.6, 0, 0.95, 3, '#d9dcdc')]
    for (const u of [-1.15, 1.15]) { for (const v of [-2.8, -0.9, 1, 2.9]) b.push(cyl(0.03, 0.03, 1.95, u, 0.6, v, STEEL, 6)); b.push(bar([u, 1.35, -3.4], [u, 1.35, 3.4], 0.025, STEEL, 5)) }
    for (let i = 0; i < 5; i++) for (const u of [-0.85, 0.85]) b.push(box(0.5, 0.07, 0.4, u, 0.98, -2.7 + i * 1.05, '#3d6f98'), box(0.5, 0.45, 0.06, u, 1.2, -2.92 + i * 1.05, '#3d6f98'))
    place(loose, b, TRIP.x, WATER_Y, TRIP.z, TRIP.a); world.addIsland(ring(TRIP.x, TRIP.z, TRIP.a, 1.35, 3.9), -3)
  }
  /** The floor below or just above the feet of someone here, or null over open water. */
  floor(p: Diver): number | null {
    if (p.x < -170 || p.x > -100 || p.z < 112 || p.z > 186 || p.y > 0.01) return null
    let best: number | null = null
    for (const f of FLOORS) {
      const dx = p.x - f.x, dz = p.z - f.z, u = f.c * dx - f.s * dz, v = f.s * dx + f.c * dz
      if (Math.abs(u) > f.w || Math.abs(v) > f.d) continue
      const y = f.y(u); if (y <= p.y + STEP && (best === null || y > best)) best = y
    }
    return best
  }
  /** Where a swimmer can pull himself up, or null if nothing is close. */
  climb(p: Vec): { x: number; z: number; y: number } | null {
    if (p.x < -170 || p.x > -98 || p.z < 112 || p.z > 190) return null
    let reach = 1.8, best: { x: number; z: number; y: number } | null = null
    for (const f of FLOORS) {
      if (!f.climb) continue
      const dx = p.x - f.x, dz = p.z - f.z, inset = (l: number, q: number) => Math.max(-Math.max(0, l - 0.5), Math.min(Math.max(0, l - 0.5), q)), u = f.c * dx - f.s * dz, v = f.s * dx + f.c * dz, a = inset(f.w, u), b = inset(f.d, v), d = Math.hypot(a - u, b - v)
      if (d < reach) { reach = d; best = { x: f.x + f.c * a + f.s * b, z: f.z - f.s * a + f.c * b, y: f.y(a) } }
    }
    return best
  }
}

/** Moves someone above the river up or down for one step: on a floor, or through the air. bottom: how deep a swimmer floats. */
export function settle(p: Diver, floor: number | null, dt: number, bottom: number): 'stand' | 'land' | 'fall' | 'splash' {
  if (floor !== null && p.y <= floor + 0.25) {
    const fell = p.vy < -3
    p.vy = 0; p.y += (floor - p.y) * 0.4
    if (Math.abs(p.y - floor) < 0.004) p.y = floor
    return fell ? 'land' : 'stand'
  }
  const before = p.y
  p.vy -= 20 * dt
  p.y = Math.max(floor ?? bottom, p.y + p.vy * dt)
  if (floor !== null && p.y === floor) { p.vy = 0; return 'land' }
  return before > WATER_Y && p.y <= WATER_Y ? 'splash' : 'fall'
}
