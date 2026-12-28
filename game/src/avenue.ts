import * as THREE from 'three'
import { BANK } from './alfonso'
import { seeded, type City } from './city'
import type { Collision } from './collision'
import { bar, cyl } from './gardens'
import type { P2 } from './granvia'
import { box, join, tinted } from './shapes'
import { canopy, type Seat } from './squares'

/**
 * Avenida Alfonso X el Sabio, el Tontódromo: two rows of big planes with coloured lamp columns between them, orange trees in the west, steel boxes full of shrubs
 * in the east, benches of thick red wood, the wall of the school, the garden of the museum and two bronze men: King Alfonso the Wise and a sardinero.
 * The rows of trees come from OpenStreetMap, the rest from the official aerial photograph and photographs of the city. The ground is in mapbuilder/alfonso.py. See FACTS.md.
 */
const AXIS: P2[] = [[-117, -444], [-118.2, -452], [-155.3, -687], [-168.2, -763], [-180.9, -837.5], [-182.4, -846.5]], ROW = 4.6
/** x of the middle line between the trees at this z, and the way across to the east. The same as in mapbuilder/alfonso.py. */
function middle(z: number): [x: number, ex: number, ez: number] { let i = 0; while (i + 2 < AXIS.length && z < AXIS[i + 1][1]) i++; const [a, b] = [AXIS[i], AXIS[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]), (a[1] - b[1]) / l, (b[0] - a[0]) / l] }
/** A place on the avenue: z of the middle line, and metres to the east of it. */
export const along = (z: number, u: number): P2 => { const [x, ex, ez] = middle(z); return [x + ex * u, z + ez * u] }
/** Turn of something that looks to the east (1) or to the west (-1). */
const face = (z: number, way: 1 | -1) => { const [, ex, ez] = middle(z); return Math.atan2(ex * way, ez * way) }
const WEST = [-454.2, -460.2, -471.6, -476.3, -481.4, -486.5, -491.4, -496.3, -501.5, -511, -516.9, -526.4, -531.1, -541.3, -551.2, -556.3, -560.9, -565.6, -570.8, -576, -580.7, -585.7, -590.5, -595.6, -601.6, -608.6,
  -642.6, -647.9, -652.6, -657.5, -662.6, -667.4, -673.8, -677.9, -682.4, -687.4, -692.6, -697.8, -703, -708.2, -713.4, -718.6, -723.8, -729, -744.6, -749.8, -755, -772.4, -777.6, -782.8, -788, -793.2, -803.6, -808.8, -814, -819.2, -824.4, -829.6]
const EAST = [-455.5, -460.7, -471.2, -476.3, -481, -486.1, -490.7, -495.8, -500.9, -505.7, -515.7, -525.4, -529.6, -535.4, -555, -560.2, -565.2, -569.8, -574.8, -579.7, -584.9, -590.1, -595, -599.9, -604.5, -608.8, -616.8,
  -646.9, -651.8, -656.6, -667, -671.7, -677.2, -681.9, -686.8, -690.6, -697.2, -702.4, -707.6, -712.8, -718, -723.2, -728.4, -744, -749.2, -754.4, -771.8, -777, -782.2, -787.4, -792.6, -797.8, -808.2, -813.4, -818.6, -829]
/** Everything between the houses belongs to people on foot. */
export const onAvenue = (x: number, z: number) => { if (z > -449 || z < -852) return false; const [m] = middle(z), u = x - m; return u > -18 && u < 17.5 && !(z > -470 && u < -9) }
/** Orange trees along the houses in the west, and where side streets and the museum leave a gap. */
const ORANGES = Array.from({ length: 56 }, (_, i) => -491 - i * 6.1).filter(z => ![[-617, -643], [-674, -685], [-727, -742], [-762, -775], [-571, -588]].some(([a, b]) => z < a && z > b) && z > -832)

// ---------------------------------------------------------------- flower boxes, benches and lamps

interface Crate { z: number; u: number; l: number; w: number; h: number; kind: number }
/** Stretches in the east between the side streets. */
const GARDENS: [from: number, to: number][] = [[-479, -503], [-512, -536], [-557, -571], [-584, -615], [-646, -691], [-700, -731], [-776, -815]]
const BENCHES: { z: number; u: number; way: 1 | -1 }[] = []
/** Boxes of steel in groups, high and low, and a bench between two groups. */
const CRATES: Crate[] = (() => {
  const r = seeded(1935), out: Crate[] = []
  for (const [from, to] of GARDENS) for (let z = from; z > to + 5;) {
    let n = 3 + Math.floor(r() * 3), first = true
    while (n-- && z > to + 1.2) {
      const l = 1.3 + r() * 1.9, w = 0.95 + r() * 0.75, h = [0.32, 0.5, 0.68, 0.88][Math.floor(r() * 4)], u = 7.35 + (r() - 0.5) * 0.5
      out.push({ z: z - l / 2, u, l, w, h, kind: first ? 0 : Math.floor(r() * 7) }); first = false
      if (r() < 0.55) { const s = 0.75 + r() * 0.3, h2 = Math.max(0.3, h - 0.22); out.push({ z: z - l / 2 + (r() - 0.5) * 0.4, u: u + (r() < 0.5 ? -1 : 1) * (w / 2 + s / 2 + 0.02), l: l * (0.55 + r() * 0.3), w: s, h: h2, kind: 3 + Math.floor(r() * 5) }) }
      z -= l + 0.12 + (r() < 0.3 ? 0.5 : 0)
    }
    if (z > to + 4) { BENCHES.push({ z: z - 1.75, u: 7.3, way: BENCHES.length % 2 ? 1 : -1 }); z -= 3.6 }
  }
  return out
})()
const gapsOf = (row: number[]) => row.slice(0, -1).map((z, i): [number, number] => [(z + row[i + 1]) / 2, z - row[i + 1]]).filter(([, d]) => d > 4 && d < 13)
/** Columns between the trees, tall and low ones in turn. In every third gap a bench stands instead. */
const COLUMNS: [z: number, u: number, colour: number, tall: boolean][] = []
for (const [row, u] of [[WEST, -ROW], [EAST, ROW]] as const) gapsOf(row).forEach(([z], i) => { if ((i + (u > 0 ? 1 : 0)) % 3 === 2) BENCHES.push({ z, u: u * 0.96, way: u > 0 ? -1 : 1 }); else COLUMNS.push([z, u, (i * 7 + (u > 0 ? 3 : 0)) % 5, i % 2 === 0]) })
const HUES = ['#1f4a42', '#5c1f2c', '#25304f', '#3a3532', '#8b8d8c']
/** For lamps.ts: one list for each colour and height. The light sits in a ring of glass below the tip. */
export const AVENUE_LAMPS: { list: P2[]; tall: boolean; colour: string }[] = HUES.flatMap((colour, c) => [true, false].map(tall => ({ colour, tall, list: COLUMNS.filter(q => q[2] === c && q[3] === tall).map(([z, u]) => along(z, u)) }))).filter(q => q.list.length)
export function column(tall: boolean, c: string): [post: THREE.BufferGeometry, glass: THREE.BufferGeometry, at: THREE.Vector3] {
  const H = tall ? 6.5 : 4.5, flat = (g: THREE.BufferGeometry) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q }
  return [join([cyl(0.105, 0.105, H - 0.75, 0, 0, 0, c, 14), cyl(0.105, 0.105, 0.42, 0, H - 0.42, 0, c, 14), cyl(0.045, 0.045, 0.4, 0, H - 0.78, 0, '#c9c9c4', 8), cyl(0.112, 0.112, 0.34, 0, 1.75, 0, '#c4c5c2', 14), cyl(0.17, 0.17, 0.03, 0, 0, 0, '#77787a', 14)].map(flat)), tinted(new THREE.CylinderGeometry(0.098, 0.098, 0.34, 14).translate(0, H - 0.585, 0)), new THREE.Vector3(0, H - 0.58, 0)]
}
/** People sit here: for terraces.ts. a: the way they look. */
export const avenueBenches = (): Seat[] => BENCHES.flatMap(b => { const a = face(b.z, b.way), [x, z] = along(b.z, b.u); return [-0.62, 0.62].map(s => ({ x: x + Math.cos(a) * s + Math.sin(a) * 0.05, z: z - Math.sin(a) * s + Math.cos(a) * 0.05, a })) })

// ---------------------------------------------------------------- terraces

/** Square parasols: place, half their width, turn, colour. In front of the café of the engineers, in the garden of the museum, and at the golden house. */
const SHADES: [x: number, z: number, half: number, a: number, c: string][] = [
  ...[-527.6, -531.3, -535].flatMap((z, i) => [0, 4].map((o): [number, number, number, number, string] => [-116.4 + o - i * 0.6, z - o * 0.16, 1.7, 0.16, '#efece2'])), [-111.6, -510.4, 1.7, 0.16, '#efece2'], [-107.9, -513.6, 1.7, 0.16, '#efece2'],
  ...([[-171.4, -641.6], [-169.6, -645.4], [-172.6, -646.6], [-173.4, -658.2], [-171.6, -661.8]] as P2[]).map(([x, z]): [number, number, number, number, string] => [x, z, 1.5, 0.16, '#6d7276']),
  [-139.2, -693.9, 1.5, 0.16, '#e9e2cf'], [-134.9, -694.6, 1.5, 0.16, '#e9e2cf'], [-130.6, -695.3, 1.5, 0.16, '#e9e2cf'],
]
export const avenueTables = (): Seat[] => SHADES.flatMap(([x, z, h, a], i) => (h > 1.6 ? [[-0.85, -0.7], [0.85, 0.75]] : [[0, 0.95]]).map(([u, v]) => ({ x: x + Math.cos(a) * u + Math.sin(a) * v, z: z - Math.sin(a) * u + Math.cos(a) * v, a: a + i * 0.7 })))

// ---------------------------------------------------------------- walls and fences

/** The wall of the school: a socle of grey stone, a line of brick, cream pillars with caps and green wire between them. The gate stands open in front of the hall. */
const SCHOOL: P2[][] = [[[-118.75, -555.4], [-121.5, -571.6]], [[-123.25, -583.1], [-129.55, -621.4], [-96.5, -626.9]], [[-106.6, -553.6], [-118.75, -555.4]]]
/** The garden of the museum: a pale socle with black bars and a hedge, and a gate between stone pillars. */
const MUSEUM: P2[][] = [[[-186.4, -635], [-163.1, -633.2], [-164.55, -647]], [[-166.05, -655.6], [-168.2, -668.6], [-181, -667.2]]]
const GATE: P2[] = [[-164.6, -647.4], [-165.95, -655.2]]
/** In front of the offices: a socle with brown tiles and flat steel bars. */
const OFFICES: P2[][] = [[[-136.6, -649.1], [-142.4, -683.6]]]
const KING: P2 = [-180.2, -845.9], SARDINERO: P2 = along(-737.4, 1.5)

/** Trees and shrubs, before anything else uses the city. kinds: see trees.ts. */
export function plantAvenue(city: City) {
  const own = (city.planted ??= []), r = seeded(1943), put = (x: number, z: number, kind: number, s: number, tall = 1, y = 0) => own.push(x, z, kind, s, tall, y)
  const school = (x: number, z: number) => x > -131 && x < -92 && z < -554 && z > -628
  city.trees = city.trees.filter((_, i, t) => { const x = t[i - (i % 2)], z = t[i - (i % 2) + 1]; return !onAvenue(x, z) && !school(x, z) && !(x > -186 && x < -160 && z > -670 && z < -634) })
  city.street.benches = city.street.benches.filter(([x, z]) => !onAvenue(x, z))
  for (const [row, u] of [[WEST, -ROW], [EAST, ROW]] as const) row.forEach((z, i) => { const [x, y] = along(z, u); put(x, y, 25, 0.9 + ((i * 7) % 5) * 0.045 + (u > 0 ? 0.02 : 0), 0.96 + ((i * 3) % 4) * 0.045) })
  for (const [i, z] of ORANGES.entries()) { const [x, y] = along(z, -12.4); put(x, y, 0, 0.92 + (i % 3) * 0.07, 1.02) }
  // Date palms at the crossing, at the café and in front of the school, dark conifers in its garden
  for (const [x, z, s, t] of [[-164.7, -621, 1.35, 1.5], [-171.2, -620, 1.3, 1.38], [-112.4, -541.4, 1.3, 1.05], [-117.4, -589.6, 1.25, 1.25], [-115.2, -567.8, 1.3, 1.1], [-162.1, -636.9, 1.35, 1.75], [-166.3, -636.4, 1.3, 1.6], [-172.2, -665, 1.2, 1.1]]) put(x, z, 1, s, t)
  for (const [x, z, s] of [[-120.6, -590.4, 0.82], [-122, -598.6, 0.9], [-123.2, -607, 0.78], [-116.8, -560.2, 0.86], [-118.4, -570.2, 0.72]]) put(x, z, 12, s, 0.92)
  for (const [x, z, s] of [[-175.2, -643.4, 0.95], [-176.2, -660.4, 1.05]]) put(x, z, 26, s); put(-173.8, -650.2, 17, 0.5, 0.8); put(-173.3, -640, 17, 0.62, 0.72)
  for (const [x, z, s, t] of [[-182.5, -843.9, 1.05, 1.15], [-177.4, -844.6, 1.1, 1.2], [-178.6, -849.6, 1.15, 1.1]]) put(x, z, 24, s, t)
  // Hedges behind the fences
  const hedge = (l: P2[], off: number, kind: number, s: number, step: number) => { for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i], l[i + 1]], n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / step), nx = -(b[1] - a[1]), nz = b[0] - a[0], d = Math.hypot(nx, nz); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; put(a[0] + (b[0] - a[0]) * t + (nx / d) * off, a[1] + (b[1] - a[1]) * t + (nz / d) * off, kind, s * (0.9 + r() * 0.3), 1.35) } } }
  hedge(MUSEUM[0], -0.85, 4, 0.85, 1.15); hedge(MUSEUM[1], -0.85, 4, 0.85, 1.15); hedge(SCHOOL[0], 1.2, 4, 1.05, 1.5); hedge(SCHOOL[1], 1.2, 4, 1.05, 1.5)
  // What grows in the boxes: small trees, cypresses, balls of box, red copperleaf, flowers and grasses
  for (const [i, c] of CRATES.entries()) {
    const at = (s: number, o: number) => { const [, ex, ez] = middle(c.z), [x, z] = along(c.z, c.u); return [x + ez * s + ex * o, z - ex * s + ez * o] as P2 }, fill = (kind: number, step: number, s: number, tall = 1, rows = 1) => { const n = Math.max(1, Math.round((c.l - 0.3) / step)); for (let k = 0; k < n; k++) for (let j = 0; j < rows; j++) { const [x, z] = at(((k + 0.5) / n - 0.5) * (c.l - 0.25), rows > 1 ? (j - (rows - 1) / 2) * (c.w - 0.4) * 0.6 : 0); put(x, z, kind, s * (0.9 + r() * 0.2), tall, c.h - 0.08) } }
    if (c.kind === 0) { const [x, z] = at(0, 0); if (i % 3 === 1) put(x, z, 3, 1.05, 0.98 + r() * 0.2, c.h - 0.08); else put(x, z, 0, 0.82, 1, c.h - 0.08); fill(20 + (i % 3), 0.42, 0.95, 1, 2) }
    else if (c.kind === 1) fill(4, 0.85, 0.62, 1.05); else if (c.kind === 2) fill(27, 0.5, 0.72, 1.05, 2); else if (c.kind === 3) fill(14, 0.5, 1.1, 1, 2); else if (c.kind === 4) fill(19, 0.42, 1, 1.1, 2); else if (c.kind === 5) fill(27, 0.7, 0.6); else fill(20 + (i % 3), 0.4, 1, 1.05, 2)
  }
}
/** What stops you. The orange trees and planes stand in the list of trees. */
export function guardAvenue(world: Collision) {
  const quad = (z: number, u: number, l: number, w: number, h: number) => { const [, ex, ez] = middle(z), [x, y] = along(z, u); world.addRoom([[-l, -w], [l, -w], [l, w], [-l, w]].flatMap(([s, o]) => [x + ez * (s / 2) + ex * (o / 2), y - ex * (s / 2) + ez * (o / 2)]), h) }
  for (const c of CRATES) quad(c.z, c.u, c.l, c.w, c.h); for (const b of BENCHES) quad(b.z, b.u, 2.4, 0.62, 0.46)
  for (const [row, u] of [[WEST, -ROW], [EAST, ROW]] as const) for (const z of row) world.addPost(...along(z, u), 0.3)
  for (const [x, z] of [[-175.2, -643.4], [-176.2, -660.4], [-182.5, -843.9], [-177.4, -844.6], [-178.6, -849.6]]) world.addPost(x, z, 0.26)
  for (const l of [...SCHOOL, ...MUSEUM, ...OFFICES]) world.addRail(l.flat(), 2.4); for (const [x, z] of GATE) world.addPost(x, z, 0.55)
  world.addRoom(BANK.flat(), 4.4); world.addRoom([[-1.15, -1.15], [1.15, -1.15], [1.15, 1.15], [-1.15, 1.15]].flatMap(([u, v]) => [KING[0] + u, KING[1] + v]), 3.6); world.addPost(...SARDINERO, 0.34); for (const [x, z] of SHADES) world.addPost(x, z, 0.12)
}

// ---------------------------------------------------------------- the two bronze men

/** A body from rings: height, half its width, half its depth and how far it leans forward. */
function cast(rings: [y: number, w: number, d: number, z?: number][], c: string, n = 14, fold = 0) {
  const pos: number[] = [], idx: number[] = []
  rings.forEach(([y, w, d, z = 0], j) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, k = 1 + (i % 2 ? fold : -fold); pos.push(Math.sin(a) * w * k, y, Math.cos(a) * d * k + z) } if (j) for (let i = 0; i < n; i++) { const p = (j - 1) * n + i, q = (j - 1) * n + ((i + 1) % n); idx.push(p, q, p + n, q, q + n, p + n) } })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const q = g.toNonIndexed(); return tinted(q, c)
}
const ball = (r: number, x: number, y: number, z: number, c: string, sy = 1, sz = 1) => tinted(new THREE.SphereGeometry(r, 12, 9).scale(1, sy, sz).translate(x, y, z), c)
/** The king on his throne, crowned, a robe over his knees: two metres of bronze on a pedestal of grey marble with yellow veins. */
function king() {
  const B = '#7d6c50', B2 = '#947f5e', M = '#b9bbb9', g: THREE.BufferGeometry[] = [box(2.3, 0.42, 2.3, 0, 0.21, 0, '#a9aba8'), box(1.42, 1.72, 1.42, 0, 1.28, 0, M), box(1.72, 0.24, 1.72, 0, 2.26, 0, '#c9c8c0'), box(0.1, 1.72, 0.012, -0.42, 1.28, 0.714, '#c98f45'), box(0.3, 0.7, 0.012, -0.5, 1.75, 0.713, '#cfa365'), box(0.22, 0.4, 0.012, 0.35, 0.65, 0.713, '#cfa365'), box(0.5, 0.62, 0.05, 0, 1.6, 0.72, '#3f3a33'), box(0.5, 0.16, 0.06, 0, 1.97, 0.72, '#4a443b'), box(0.8, 0.36, 0.04, 0, 0.98, 0.72, '#6a4a3a')]
  for (let i = 0; i < 3; i++) g.push(box(0.56 - i * 0.14, 0.03, 0.012, 0, 1.06 - i * 0.09, 0.745, '#a98a6c'))
  const y = 2.38, seat = [box(0.95, 0.62, 0.72, 0, 0.31, -0.18, B), box(0.95, 0.95, 0.12, 0, 1.05, -0.5, B)] // his chair
  seat.push(cast([[0, 0.46, 0.42, 0.18], [0.2, 0.42, 0.38, 0.22], [0.5, 0.4, 0.36, 0.2], [0.68, 0.41, 0.42, 0.06], [0.76, 0.36, 0.34, -0.06]], B2, 22, 0.05), cast([[0.66, 0.31, 0.24, -0.16], [0.95, 0.28, 0.2, -0.18], [1.2, 0.33, 0.2, -0.18], [1.36, 0.3, 0.17, -0.18], [1.44, 0.11, 0.1, -0.17], [1.52, 0.09, 0.09, -0.15]], B2, 18, 0.025))
  for (const k of [-1, 1]) { seat.push(ball(0.17, k * 0.19, 0.62, 0.38, B2, 0.9, 0.95), bar([k * 0.17, 0.66, -0.1], [k * 0.19, 0.64, 0.4], 0.16, B2, 10), bar([k * 0.19, 0.6, 0.42], [k * 0.17, 0.06, 0.44], 0.14, B2, 10), bar([k * 0.31, 1.3, -0.16], [k * 0.42, 0.95, -0.02], 0.085, B2, 9), bar([k * 0.42, 0.95, -0.02], [k * 0.24, 0.84, 0.3], 0.07, B2, 9), ball(0.075, k * 0.23, 0.85, 0.34, B)); seat.push(ball(0.09, k * 0.14, 0.05, 0.6, B, 0.7, 1.5)) }
  seat.push(ball(0.115, 0, 1.66, -0.12, B2, 1.2, 1.05), cast([[1.46, 0.13, 0.12, -0.17], [1.62, 0.145, 0.13, -0.17], [1.74, 0.125, 0.12, -0.14]], B, 12), cyl(0.125, 0.12, 0.09, 0, 1.73, -0.13, B, 12), box(0.24, 0.05, 0.02, 0.05, 1.02, 0.16, B)); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832; seat.push(tinted(new THREE.ConeGeometry(0.035, 0.12, 4).translate(Math.sin(a) * 0.115, 1.88, -0.13 + Math.cos(a) * 0.115), B2)) }
  g.push(...seat.map(q => q.translate(0, y, 0))); return join(g.map(q => { const o = q.index ? q.toNonIndexed() : q; o.deleteAttribute('uv'); return o }))
}
/** A sardinero in tunic and cape, life-size, standing on the ground among the people. */
function sardinero() {
  const B = '#7a6547', B2 = '#927a55', g: THREE.BufferGeometry[] = []
  for (const k of [-1, 1]) g.push(cast([[0, 0.085, 0.085], [0.1, 0.08, 0.085], [0.5, 0.085, 0.09], [0.86, 0.105, 0.11]], B2, 10, 0.03).translate(k * 0.115, 0, 0), ball(0.085, k * 0.13, 0.05, 0.07, B, 0.65, 1.7), bar([k * 0.24, 1.44, 0], [k * 0.3, 1.14, 0.04], 0.062, B2, 9), bar([k * 0.3, 1.14, 0.04], [k * 0.25, 0.9, 0.17], 0.052, B2, 9), ball(0.055, k * 0.245, 0.87, 0.19, B))
  g.push(cast([[0.78, 0.27, 0.19], [0.92, 0.24, 0.17], [1.02, 0.2, 0.14], [1.08, 0.205, 0.145], [1.3, 0.25, 0.155], [1.46, 0.22, 0.13], [1.53, 0.08, 0.08], [1.6, 0.065, 0.07]], B2, 18, 0.03), box(0.42, 0.06, 0.3, 0, 1.05, 0, B), bar([0.2, 1.46, 0.1], [-0.2, 1.02, 0.16], 0.025, B, 6), box(0.16, 0.2, 0.08, -0.26, 0.92, 0.06, B), ball(0.11, 0, 1.72, 0.02, B2, 1.2, 1.05), ball(0.125, 0, 1.76, -0.02, B, 1.02, 1.05))
  // The cape: open in front, down to the knees
  const n = 14, pos: number[] = []; const P = (i: number, j: number) => { const a = -2.35 + (4.7 * i) / n + Math.PI, t = j / 5, r = 0.2 + t * 0.2, y = 1.52 - t * 1.05, f = 1 + (i % 2 ? 0.05 : -0.05) * t * 2; return [Math.sin(a) * r * 1.15 * f, y, Math.cos(a) * r * 0.82 * f - 0.03] }
  for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) for (const v of [P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i, j), P(i + 1, j + 1), P(i + 1, j)]) pos.push(...v)
  const cape = new THREE.BufferGeometry(); cape.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cape.computeVertexNormals(); g.push(tinted(cape, B))
  return join(g.map(q => { const o = q.index ? q.toNonIndexed() : q; o.deleteAttribute('uv'); return o })).scale(1.04, 1.04, 1.04)
}

// ---------------------------------------------------------------- everything together

export class Avenue {
  readonly group = new THREE.Group()
  private you = { value: new THREE.Vector3() }
  private parts: { m: THREE.Object3D; x: number; z: number; far: number }[] = []
  constructor(world: Collision) {
    guardAvenue(world)
    const cells = new Map<number, THREE.BufferGeometry[]>(), flat = (g: THREE.BufferGeometry) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q }, M = new THREE.Matrix4()
    const add = (x: number, z: number, a: number, ...g: THREE.BufferGeometry[]) => { const k = Math.floor(z / 70), l = cells.get(k) ?? []; for (const q of g) l.push(flat(q).applyMatrix4(M.makeRotationY(a).setPosition(x, 0, z))); cells.set(k, l) }
    // Boxes: dark steel with a thin rim, earth below the plants
    for (const [i, c] of CRATES.entries()) { const [x, z] = along(c.z, c.u), a = face(c.z, 1), S = ['#4d4a45', '#57524b', '#46433f'][i % 3], t = 0.05; add(x, z, a, box(c.l, c.h, t, 0, c.h / 2, c.w / 2 - t / 2, S), box(c.l, c.h, t, 0, c.h / 2, -c.w / 2 + t / 2, S), box(t, c.h, c.w - t * 2, c.l / 2 - t / 2, c.h / 2, 0, S), box(t, c.h, c.w - t * 2, -c.l / 2 + t / 2, c.h / 2, 0, S), box(c.l - 0.1, 0.03, c.w - 0.1, 0, c.h - 0.08, 0, '#5a4636')) }
    // Benches: thick slats side by side, a leaning board as back, round steel legs
    const T = ['#a4542f', '#ad5b34', '#9b4c2a'], bench = () => [...Array.from({ length: 9 }, (_, i) => box(2.4, 0.16, 0.045, 0, 0.38, -0.27 + i * 0.066, T[i % 3])), box(2.42, 0.17, 0.05, 0, 0.38, 0.3, T[1]), tinted(new THREE.BoxGeometry(2.4, 0.3, 0.06).rotateX(-0.28).translate(0, 0.72, -0.3), '#b0602f'), ...[-0.8, 0, 0.8].map(s => tinted(new THREE.BoxGeometry(0.05, 0.62, 0.02).rotateX(-0.28).translate(s, 0.62, -0.31), '#a5a7a5')), ...[-0.95, 0.95].flatMap(s => [-0.17, 0.17].map(v => cyl(0.045, 0.045, 0.32, s, 0, v, '#9b9d9b', 9)))]
    for (const b of BENCHES) add(...along(b.z, b.u), face(b.z, b.way), ...bench())
    // Bins beside every third bench, posts of iron at the crossing and at the end
    BENCHES.forEach((b, i) => { if (i % 3 === 0) { const [x, z] = along(b.z + 1.75, b.u); add(x, z, 0, cyl(0.2, 0.2, 0.78, 0, 0.08, 0, '#3d4042', 14), cyl(0.215, 0.215, 0.05, 0, 0.84, 0, '#8b8d8c', 14)); world.addPost(x, z, 0.18) } })
    for (const z of [-622.4, -638.8]) for (let u = -11; u <= 12.6; u += 2.35) { if (Math.abs(u - 0.75) < 2.6 || Math.abs(u + 7.5) < 1.4) continue; const [x, y] = along(z, u); add(x, y, 0, cyl(0.07, 0.085, 0.82, 0, 0, 0, '#2f3133', 10), cyl(0.085, 0.085, 0.06, 0, 0.74, 0, '#a9aaa8', 10)); world.addPost(x, y, 0.08) }
    // Walls and fences
    const run = (l: P2[], every: number, post: (x: number, z: number, a: number) => void, bay: (x: number, z: number, a: number, long: number) => void) => { for (let i = 0; i + 1 < l.length; i++) { const [p, q] = [l[i], l[i + 1]], d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(d / every)), a = -Math.atan2(q[1] - p[1], q[0] - p[0]); for (let k = 0; k <= n; k++) { const x = p[0] + ((q[0] - p[0]) * k) / n, z = p[1] + ((q[1] - p[1]) * k) / n; if (k || !i) post(x, z, a); if (k < n) bay(x + (q[0] - p[0]) / n / 2, z + (q[1] - p[1]) / n / 2, a, d / n) } } }
    const G = '#2c5a48'; for (const l of SCHOOL) run(l, 3.1, (x, z, a) => add(x, z, a, box(0.56, 2.45, 0.56, 0, 1.22, 0, '#e2d5bd'), box(0.7, 0.1, 0.7, 0, 2.5, 0, '#ece2cf'), tinted(new THREE.ConeGeometry(0.47, 0.16, 4).rotateY(Math.PI / 4).translate(0, 2.63, 0), '#e6dbc7')), (x, z, a, d) => { add(x, z, a, box(d, 0.95, 0.42, 0, 0.475, 0, '#9c9d98'), box(d, 0.03, 0.43, 0, 0.32, 0, '#7f807c'), box(d, 0.03, 0.43, 0, 0.64, 0, '#7f807c'), ...[-0.3, 0.1, 0.42].map(k => box(0.03, 0.95, 0.43, k * d, 0.475, 0, '#7f807c')), box(d, 0.11, 0.48, 0, 1.0, 0, '#b05a38')); add(x, z, a, box(d - 0.5, 0.05, 0.05, 0, 1.14, 0, G), box(d - 0.5, 0.05, 0.05, 0, 2.2, 0, G), ...Array.from({ length: 12 }, (_, i) => box(0.018, 1.08, 0.018, -d / 2 + 0.36 + ((d - 0.72) * i) / 11, 1.67, 0, G)), ...[1.4, 1.66, 1.92].map(y => box(d - 0.5, 0.018, 0.018, 0, y, 0, G))) })
    const K = '#212326'; for (const l of MUSEUM) run(l, 2.6, (x, z, a) => add(x, z, a, box(0.08, 1.95, 0.08, 0, 1.4, 0, K)), (x, z, a, d) => add(x, z, a, box(d, 0.62, 0.36, 0, 0.31, 0, '#cfc6b2'), box(d + 0.02, 0.08, 0.44, 0, 0.66, 0, '#dcd4c2'), box(d, 0.045, 0.04, 0, 0.86, 0, K), box(d, 0.045, 0.04, 0, 2.15, 0, K), ...Array.from({ length: 17 }, (_, i) => box(0.022, 1.5, 0.022, -d / 2 + 0.08 + ((d - 0.16) * i) / 16, 1.58, 0, K))))
    for (const [x, z] of GATE) add(x, z, 0.14, box(1, 2.9, 1, 0, 1.45, 0, '#b9b2a3'), ...[0.6, 1.2, 1.8, 2.4].map(y => box(1.02, 0.04, 1.02, 0, y, 0, '#8f897c')), box(1.24, 0.22, 1.24, 0, 3, 0, '#c9c3b4'), tinted(new THREE.ConeGeometry(0.8, 0.4, 4).rotateY(Math.PI / 4).translate(0, 3.3, 0), '#c2bbac'))
    for (const l of OFFICES) run(l, 2.9, (x, z, a) => add(x, z, a, box(0.09, 1.25, 0.09, 0, 1.2, 0, '#3b3c3d')), (x, z, a, d) => add(x, z, a, box(d, 0.62, 0.3, 0, 0.31, 0, '#8a5a40'), box(d, 0.06, 0.36, 0, 0.65, 0, '#a89a86'), ...[0.86, 1.05, 1.24, 1.43, 1.62, 1.78].map(y => box(d, 0.05, 0.05, 0, y, 0, '#3b3c3d'))))
    // Three flags in the garden of the museum, and the two bronze men
    for (const [i, z] of [-649.4, -651.4, -653.4].entries()) { const x = -168.6 - i * 0.3; add(x, z, 0.14, cyl(0.035, 0.05, 6.2, 0, 0, 0, '#c9cccd', 8), box(0.05, 2.7, 0.62, 0, 4.6, 0.36, ['#6a7387', '#7a4a5a', '#8a8577'][i])); world.addPost(x, z, 0.1) }
    add(...KING, 0.2, king()); add(...SARDINERO, face(-737, -1) + 1.2, sardinero())
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
    for (const [k, l] of cells) { const m = new THREE.Mesh(join(l), mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m); const z = (k + 0.5) * 70; this.parts.push({ m, x: middle(Math.max(-846, Math.min(-444, z)))[0], z, far: 330 }) }
    // Parasols: four slopes of cloth on a mast
    const poles: THREE.BufferGeometry[] = [], pos: number[] = [], col: number[] = [], c1 = new THREE.Color(), c2 = new THREE.Color()
    for (const [x, z, h, a, c] of SHADES) {
      const put = (g: THREE.BufferGeometry) => poles.push(flat(g).applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z))); put(cyl(0.035, 0.04, 2.95, 0, 0, 0, '#8f8b82', 8)); put(box(0.62, 0.09, 0.62, 0, 0.045, 0, '#7b7872')); c1.set(c); c2.copy(c1).multiplyScalar(0.88)
      const cs = Math.cos(a), sn = Math.sin(a), P = (u: number, y: number, v: number) => [x + cs * u + sn * v, y, z - sn * u + cs * v], Q: P2[] = [[-h, -h], [h, -h], [h, h], [-h, h]]
      Q.forEach((p, i) => { const q = Q[(i + 1) % 4], tri = (l: number[][], k: THREE.Color) => { for (const v of l) { pos.push(...v); col.push(k.r, k.g, k.b) } }; tri([P(p[0], 2.45, p[1]), P(0, 3, 0), P(q[0], 2.45, q[1])], i % 2 ? c1 : c2); const low = (r: P2) => P(r[0], 2.2, r[1]), up = (r: P2) => P(r[0], 2.45, r[1]); tri([low(p), up(p), up(q), low(p), up(q), low(q)], c2) })
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals()
    for (const m of [new THREE.Mesh(join(poles), mat), new THREE.Mesh(g, canopy(this.you))]) { m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m); this.parts.push({ m, x: -140, z: -610, far: 260 }) }
  }
  draw(eye: THREE.Vector3, you: { x: number; y: number; z: number }) { this.you.value.set(you.x, you.y + 1.3, you.z); for (const p of this.parts) p.m.visible = Math.hypot(eye.x - p.x, eye.z - p.z) < p.far }
}
