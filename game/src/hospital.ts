import * as THREE from 'three'
import { WATER_Y, type Collision } from './collision'
import { bar } from './gardens'
import { ironwork, strap } from './puentes'
import { box, join, tinted } from './shapes'

/**
 * Puente del Hospital: an old bridge in the middle, now for people on foot, and a road on either side that Santiago Calatrava added. Each road
 * hangs on a white arch that leans outwards. Places and widths come from the official aerial photograph, the sizes of the arches from the page of
 * the architect, shapes were seen on his photographs. The ground has the same numbers in mapbuilder/hospital.py. See FACTS.md.
 */
type P2 = [number, number]
type P3 = [number, number, number]

const MIDDLE: P2 = [608.02, 245.65], ALONG: P2 = [0.2149, 0.9766]
/** s: metres along the bridge to the south, u: metres to the east of its middle. */
export const hospital = (s: number, u: number): P2 => [MIDDLE[0] + ALONG[0] * s + ALONG[1] * u, MIDDLE[1] + ALONG[1] * s - ALONG[0] * u]
/** Half the old bridge; the edges of the new ones. The pavement in the east reaches a little further in, because its line on the map does. */
const OLD = 5.95, INNER = 12.35, OUTER = 25.25, EDGE: Record<-1 | 1, number> = { [-1]: INNER, 1: 11.72 }
/** Where the water begins and ends. */
const north = (u: number) => -19.03 - 0.0115 * u, south = (u: number) => 19.83 + 0.0035 * u
/** The white base of an arch: half its length, and where it gets narrower. */
const BASE = 26.7, NARROW = 22.5, FACE = 21.45
/** The arch: half its span, its rise along its own slope, and how far it leans. 8.5 up and 7.3 outwards are 11.2 metres along the slope. */
const SPAN = 25.6, UP = 8.5, LEAN = 7.3, FOOT = 23.35
const WHITE = '#f1f1ec', SHADE = '#dcdcd6', GREY = '#9aa0a3', SLAB = '#a7a297'

/** The game draws the railings of this bridge itself. */
export const onHospital = (r: number[]) => { const x = r[0] - MIDDLE[0], z = r[1] - MIDDLE[1]; return Math.abs(x * ALONG[0] + z * ALONG[1]) < 22 && Math.abs(x * ALONG[1] - z * ALONG[0]) < 27 }
/** A point on an arch. t: -1 in the north, 1 in the south. */
export const archAt = (t: number): [s: number, out: number, y: number] => [SPAN * t, FOOT + LEAN * (1 - t * t), 0.2 + UP * (1 - t * t)]
/** Outline of a white base, seen from above. */
const baseRing = (k: -1 | 1): P2[] => ([[-BASE, 22.5], [-NARROW, FACE], [NARROW, FACE], [BASE, 22.5], [BASE, 24.3], [NARROW, OUTER], [-NARROW, OUTER], [-BASE, 24.3]] as P2[]).map(([s, u]) => hospital(s, k * u))

export class HospitalBridge {
  readonly group = new THREE.Group()
  private parts: { m: THREE.Mesh; r: number }[] = []
  constructor(world: Collision) {
    const white = ironwork(0.5), plain = ironwork(0), E: P3 = [ALONG[1], 0, -ALONG[0]], S: P3 = [ALONG[0], 0, ALONG[1]], a = Math.atan2(ALONG[0], ALONG[1])
    const P = (s: number, u: number, y: number): P3 => { const [x, z] = hospital(s, u); return [x, y, z] }
    const flat = (g: THREE.BufferGeometry) => { const q = g.index ? g.toNonIndexed() : g; if (q.getAttribute('uv')) q.deleteAttribute('uv'); return q }
    const add = (list: THREE.BufferGeometry[], r: number, m: THREE.Material, shadow = true) => { const o = new THREE.Mesh(join(list.map(flat)), m); o.castShadow = shadow; o.receiveShadow = true; o.matrixAutoUpdate = false; this.group.add(o); this.parts.push({ m: o, r }) }
    const big: THREE.BufferGeometry[] = [], cables: THREE.BufferGeometry[] = [], rail: THREE.BufferGeometry[] = [], thin: THREE.BufferGeometry[] = [], stone: THREE.BufferGeometry[] = [], marks: THREE.BufferGeometry[] = []

    for (const k of [-1, 1] as const) {
      // ---- the base: a box of steel with a round belly, flat and narrow where it ends on the pavement
      const cut = (s: number): P3[] => {
        const e = Math.max(0, (Math.abs(s) - NARROW) / (BASE - NARROW)), i = FACE + e * 1.05, o = OUTER - e * 0.95, h = 1 - e * 0.72, low = 1 - e * 0.5
        return ([[i, -1.1 * low], [i, 0.34 * h], [i + 0.35 * (1 - e * 0.6), 0.55 * h], [FOOT, 0.58 * h], [o - 0.45 * (1 - e * 0.6), 0.42 * h], [o, 0.16 * h], [o - 0.1, -0.42 * low], [o - 0.9 * (1 - e * 0.5), -1.05 * low], [FOOT - 0.5, -1.42 * low]] as P2[]).map(([u, y]) => P(s, k * u, y))
      }
      const stops = [-BASE, -NARROW, -15, -7.5, 0, 7.5, 15, NARROW, BASE], pos: number[] = [], tri = (...p: P3[]) => pos.push(...(k > 0 ? p : [p[0], p[2], p[1]]).flat())
      for (let i = 0; i + 1 < stops.length; i++) { const p = cut(stops[i]), q = cut(stops[i + 1]); p.forEach((_, j) => { const n = (j + 1) % p.length; tri(p[j], q[j], q[n]); tri(p[j], q[n], p[n]) }) }
      for (const s of [-BASE, BASE]) { const p = cut(s); for (let j = 1; j + 1 < p.length; j++) if (s < 0) tri(p[0], p[j], p[j + 1]); else tri(p[0], p[j + 1], p[j]) }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); big.push(tinted(g, WHITE))
      world.addRoom(baseRing(k).flat(), 1)
      // ---- the arch, a tube that gets a little thicker towards its feet
      const N = 40, arch = Array.from({ length: N + 1 }, (_, i) => archAt(-1 + (2 * i) / N))
      for (let i = 0; i < N; i++) { const [p, q] = [arch[i], arch[i + 1]], r = 0.27 + 0.07 * Math.abs(-1 + (2 * i + 1) / N); big.push(bar(P(p[0], k * p[1], p[2]), P(q[0], k * q[1], q[2]), r, WHITE, 12)) }
      for (const t of [-1, 1]) { const p = archAt(t), q = archAt(t * 1.025); big.push(bar(P(p[0], k * p[1], p[2]), P(q[0], k * q[1], q[2]), 0.34, WHITE, 12)) } // the tube goes on into the base, or its end would be an open hole
      for (const i of [0, 1, 2, 3]) for (const t of [-1 + (2 * i) / N, 1 - (2 * i) / N]) { const [s, u, y] = archAt(t); big.push(tinted(new THREE.SphereGeometry(0.335, 10, 8).translate(...P(s, k * u, y)), WHITE)) } // the joints near the feet bend most
      // ---- ribs on both sides of the base, and two crossing rows of cables from each side to the arch
      const fix = (s: number, side: number, slope: number, u: number, y: number) => { const t = (s * 0.94 + slope) / SPAN; if (Math.abs(t) > 0.965) return; const [c, o, h] = archAt(t); if (h > 1.3) cables.push(bar(P(s, k * u, y), P(c, k * (o + side * 0.2), h - 0.1), 0.034, WHITE, 4)) }
      for (let s = -21.6; s <= 21.61; s += 1.6) {
        rail.push(strap(P(s, k * (FACE + 0.95), 0.52), P(s, k * (FACE + 0.06), 0.98), 0.5, 0.06, S, SHADE), strap(P(s, k * (OUTER - 1), 0.46), P(s, k * (OUTER - 0.05), 0.62), 0.5, 0.06, S, SHADE))
        for (const d of [-2.9, 2.9]) fix(s, -1, d, FACE + 0.08, 0.98); for (const d of [-1.5, 1.5]) fix(s, 1, d, OUTER - 0.07, 0.62)
      }
      // White below the road, and a white edge towards the old bridge
      const e = EDGE[k]
      big.push(strap(P(north(k * 17), k * (e + FACE) / 2, -0.7), P(south(k * 17), k * (e + FACE) / 2, -0.7), FACE - e, 0.1, E, SHADE), strap(P(north(k * e), k * e, -0.28), P(south(k * e), k * e, -0.28), 0.14, 0.9, E, WHITE))
    }

    // ---- railings: white posts that lean outwards, thin bars and a grey handrail. Along the edges, and across the ends of the two openings
    const fence = (p: P2, q: P2, lean: P2) => {
      const [x0, z0] = hospital(...p), [x1, z1] = hospital(...q), l = Math.hypot(x1 - x0, z1 - z0), d: P3 = [(x1 - x0) / l, 0, (z1 - z0) / l], side: P3 = [d[2], 0, -d[0]], [lx, lz] = [ALONG[0] * lean[0] + ALONG[1] * lean[1], ALONG[1] * lean[0] - ALONG[0] * lean[1]]
      const at = (m: number, y: number): P3 => [x0 + d[0] * m + lx * y * 0.13, y, z0 + d[2] * m + lz * y * 0.13], n = Math.max(1, Math.round(l / 1.6)), w = l / n
      rail.push(strap(at(0, 0.15), at(l, 0.15), 0.07, 0.26, side, WHITE), strap(at(0, 0.98), at(l, 0.98), 0.06, 0.05, side, WHITE), strap(at(0, 1.1), at(l, 1.1), 0.12, 0.07, side, GREY))
      for (let i = 0; i <= n; i++) rail.push(strap(at(i * w, 0), at(i * w, 1.1), 0.16, 0.05, side, WHITE))
      for (let m = 0.2; m < l; m += 0.2) thin.push(strap(at(m, 0.26), at(m, 0.97), 0.022, 0.022, side, WHITE))
      world.addRail([x0, z0, x1, z1], 1.1)
    }
    for (const k of [-1, 1] as const) {
      const e = k * EDGE[k], o = k * OLD
      fence([north(e) - 0.2, e], [south(e) + 0.2, e], [0, -k]); fence([north(o) - 0.2, o], [south(o) + 0.2, o], [0, k])
      fence([north(o) - 0.2, o], [north(e) - 0.2, e], [1, 0]); fence([south(o) + 0.2, o], [south(e) + 0.2, e], [-1, 0])
      // The old bridge: its concrete edge
      stone.push(strap(P(north(o), o, -0.3), P(south(o), o, -0.3), 0.3, 0.72, E, '#c4bfb3'))
    }
    for (const s of [-13, 13]) { // its two piers stand in the water
      const [x, z] = hospital(s, 0); stone.push(box(10.6, 2.9, 1.15, 0, 0, 0, '#a79f92').rotateY(a).translate(x, WATER_Y + 1.05, z), box(11.4, 0.4, 1.5, 0, 0, 0, '#b4ad9f').rotateY(a).translate(x, -0.72, z))
      world.addIsland([...hospital(s - 0.65, -5.4), ...hospital(s - 0.65, 5.4), ...hospital(s + 0.65, 5.4), ...hospital(s + 0.65, -5.4)])
    }
    // Its floor: grey slabs, two dark drains, a row of round lamps in the middle and stone blocks to sit on
    { const f = new THREE.PlaneGeometry((OLD - 0.1) * 2, 53).rotateX(-Math.PI / 2).rotateY(a), [x, z] = hospital(0, 0); stone.push(tinted(f.translate(x, 0.035, z), SLAB)) }
    for (const u of [-1.55, 1.7]) marks.push(strap(P(-26, u, 0.039), P(26, u, 0.039), 0.24, 0.006, E, '#6f6e69'))
    for (let s = -25.5; s < 26; s += 1.5) marks.push(strap(P(s, -OLD + 0.2, 0.037), P(s, OLD - 0.2, 0.037), 0.025, 0.004, S, '#938e84'))
    for (let i = -3; i <= 3; i++) {
      const s = i * 7.2; marks.push(tinted(new THREE.CylinderGeometry(0.2, 0.24, 0.05, 14).translate(...P(s, 0.1, 0.03)), '#4d4f50'))
      if (Math.abs(s) < 18) for (const u of [-4.9, 4.9]) { const [x, z] = hospital(s + 2.6, u); marks.push(box(0.5, 0.44, 0.9, 0, 0.32, 0, '#d2cdc1').rotateY(a).translate(x, 0, z)); world.addThing([...hospital(s + 2.15, u - 0.25), ...hospital(s + 2.15, u + 0.25), ...hospital(s + 3.05, u + 0.25), ...hospital(s + 3.05, u - 0.25)], true) }
    }
    add(big, 700, white); add(cables, 420, white); add(rail, 300, white); add(thin, 120, white, false); add(stone, 500, plain); add(marks, 130, plain, false)
  }
  draw(eye: THREE.Vector3) { const d = Math.hypot(eye.x - MIDDLE[0], eye.z - MIDDLE[1]); for (const p of this.parts) p.m.visible = d < p.r }
}
