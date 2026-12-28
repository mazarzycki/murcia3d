import * as THREE from 'three'
import { arc, CAFE, INNER, inside, KIOSK, LAWNS, near } from './circular'
import { seeded, type City } from './city'
import type { Collision } from './collision'
import { bar, cyl } from './gardens'
import type { P2 } from './granvia'
import { LAWN } from './places'
import { box, join, tinted } from './shapes'
import type { Seat } from './squares'

/**
 * Plaza Circular around its fountain: sago palms in beds of flowers, lawns with pines and palms, white planters, dark posts with round shades,
 * the curved lamps and the wires of the tram. Places were read from the official aerial photograph, shapes from photographs.
 * The ground is in mapbuilder/redonda.py, walls and houses in circular.ts, the fountain and the letters in plaza.ts. See FACTS.md.
 */
const C = near(0, 0)
const on = (r: number, a: number): P2 => [r * Math.cos((a * Math.PI) / 180), r * Math.sin((a * Math.PI) / 180)]
/** Beds of flowers with sago palms around the fountain, the same as FLOWERS in mapbuilder/redonda.py: where the palms stand, how tall and how far to the side. */
const SAGO: [x: number, z: number, stems: [number, number, number, number][]][] = [
  [1.6, -17.8, [[0.1, 0, 1.25, 0], [-0.5, 0.3, 0.85, -0.3]]], [-15, -11, [[-0.35, 0.1, 1.2, -0.35], [0.4, -0.1, 1.05, 0.4]]], [16.2, -6.4, [[0, 0, 1.35, 0.1]]],
  [-17.6, 6, [[-0.5, 0.2, 1.05, -0.4], [0.45, 0, 1.3, 0.35], [0, -0.5, 0.7, 0]]], [-3.4, 17.6, [[0, 0.1, 1.2, 0.12]]], [12, 12.6, [[-0.4, 0, 1.15, -0.4], [0.45, 0.15, 1.25, 0.4]]],
]
/** Two white planters: a tall palm and a tall cypress. x, z, half its width and depth, turn. */
const PLANTERS: [number, number, number, number, number][] = [[-13.6, -26, 1.9, 1.6, -0.35], [-17.2, -36, 2, 1.7, -0.4]]
/** White benches without a back: x, z, turn. */
const SEATS: [number, number, number][] = [[-24.5, -40.4, 0.45], [-29.6, -38.2, 0.4], [-37.5, -31.4, 0.9], [-41.8, -25.4, 1.1], [-45, -18.6, 1.2], [-9.4, -40, 1.45], [-9.4, -34.6, 1.5], [-46, 11.3, -0.18], [-37.5, 9.6, -0.2], [9.6, 33.5, 1.55], [9.9, 39.5, 1.55], [1.6, 36, 1.55]]
/** Wooden benches on the sand and beside the path. */
const WOOD: [number, number, number][] = [[31.5, -23.6, 0], [37.5, -23.6, 0], [44, -23.6, 0], [32, -18.4, Math.PI], [-14.2, 46.5, Math.PI / 2], [-8.2, 37, -Math.PI / 2], [47.6, -4.4, 0], [33.5, 8.8, 3.05]]
/** Dark posts with cables between them, and the round shades that hang there. */
const POSTS: P2[] = [[-23, -33.2], [-16.1, -23.4], [-21.3, -18.2], [-25.2, -12], [-39.3, -9.2], [-34.8, -17], [-43.2, -21.4], [-35.6, -29.2]]
const CABLES: [number, number][] = [[0, 1], [0, 7], [7, 6], [6, 4], [4, 3], [3, 2], [2, 1], [0, 2], [7, 5], [5, 3], [5, 6], [7, 2], [5, 4], [5, 2], [6, 5]]
const HIGH = 5.4
/** Stones on the dark platforms in the east. What they remember is not known to us, so they carry no words. */
const STONES: [number, number, number, number][] = [[38.8, 4, 0.92, 2.7], [51.4, 4.4, 0.4, 1.15]]
const TABLES: [number, number, number][] = [[33.6, 21.6, 0.2], [35.6, 18.4, 0.9], [37.4, 21.8, 0.5], [39.4, 18.6, 0.1], [41, 22, 0.7], [44.6, 19, 1.1], [44.4, 22.4, 0.3], [47.4, 19.4, 0.8]]
export const redondaTables = (): Seat[] => TABLES.map(([x, z, a]) => { const [u, v] = near(x, z); return { x: u, z: v, a } })
/** Curved lamps with two arms: 24 around the square, turned to the traffic. x, z and the way to the street. */
export const RING_LAMPS: [number, number, number][] = Array.from({ length: 24 }, (_, i) => { const a = 7.5 + i * 15, [x, z] = near(...on(59.5, a)), w = (a * Math.PI) / 180; return [x, z, Math.atan2(Math.cos(w), Math.sin(w))] })
/** Everything within the traffic of the roundabout. */
export const onRedonda = (x: number, z: number) => Math.hypot(x - C[0], z - C[1]) < 68.5
/** The mast bends over the path, a wing of steel holds the lamp above the street. The street lies towards +z. */
export function ringLamp(): [post: THREE.BufferGeometry, glass: THREE.BufferGeometry, at: THREE.Vector3] {
  const c = '#6f757a', dark = '#5a6066', spine = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 3, 0], [0, 6, -0.18], [0, 8.6, -0.68], [0, 10.3, -1.3]].map(p => new THREE.Vector3(...p))), pipe = new THREE.TubeGeometry(spine, 14, 0.1, 8), pos = pipe.getAttribute('position')
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), k = 1.25 - y * 0.062, m = spine.getPoint(Math.min(1, Math.max(0, y / 10.3))); pos.setX(i, pos.getX(i) * k); pos.setZ(i, m.z + (pos.getZ(i) - m.z) * k) }
  const wing = (y: number, z: number, way: number, s: number) => { const b = new THREE.Shape(); b.moveTo(0, -0.95 * s); b.quadraticCurveTo(0.35 * s, 0, 1.5 * s, 0.12 * s); b.lineTo(2.35 * s, 0.24 * s); b.lineTo(2.35 * s, 0.32 * s); b.quadraticCurveTo(0.9 * s, 0.22 * s, -0.55 * s, 0.55 * s); b.quadraticCurveTo(-0.1 * s, 0.1 * s, 0, -0.95 * s); return tinted(new THREE.ExtrudeGeometry(b, { depth: 0.05, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -0.025).rotateY(way > 0 ? -Math.PI / 2 : Math.PI / 2).translate(0, y, z), dark) }
  const head = (y: number, z: number) => box(0.2, 0.09, 0.56, 0, y, z, dark)
  const flat = (g: THREE.BufferGeometry) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q }
  return [join([tinted(pipe, c), cyl(0.15, 0.17, 1.1, 0, 0, 0, c, 10), wing(8.95, -0.78, 1, 1), wing(5.35, -0.12, -1, 0.72), head(9.3, 1.72), head(5.62, -1.95)].map(flat)), join([box(0.17, 0.03, 0.46, 0, 9.24, 1.72), box(0.15, 0.03, 0.4, 0, 5.56, -1.95)]), new THREE.Vector3(0, 9.2, 1.72)]
}

/** Trees, flowers and paths, before anything else uses the city. */
export function plantRedonda(city: City) {
  const own = (city.planted ??= []), r = seeded(911), put = (x: number, z: number, kind: number, s: number, tall = 1, y = LAWN) => { const [u, v] = near(x, z); own.push(u, v, kind, s, tall, y) }
  city.trees = city.trees.filter((_, i, t) => !onRedonda(t[i - (i % 2)], t[i - (i % 2) + 1]))
  city.street.benches = city.street.benches.filter(([x, z]) => !onRedonda(x, z))
  // Pines, broad crowns, date palms, fan palms, cypresses
  for (const [x, z, s, t] of [[-36.2, -38.6, 1.05, 1], [-32.9, 35, 1.2, 1.05], [30.7, 26.6, 1.25, 1.1], [33.6, 40.7, 1.1, 1.1], [17.6, -45.4, 1.15, 1]]) put(x, z, 24, s, t)
  for (const [x, z, s, t] of [[-34, 21.6, 1.5, 1.05], [-22, 21.8, 1.55, 1.1], [-17.6, 32.6, 1.55, 1], [21.6, 35, 1.5, 1.1], [42.9, 32.1, 1.4, 1.1], [39.3, -33.5, 1.85, 1], [32, -38, 1.5, 1.1]]) put(x, z, 13, s, t)
  for (const [x, z, s, t] of [[-24.6, 43.4, 1.6, 1.05], [12.9, -37.9, 1.75, 1], [24.3, -45, 1.65, 1.1], [22.6, -30.6, 1.45, 1.1], [35.4, -9.4, 1.35, 1], [-37, -0.6, 1.3, 0.95], [-30.4, -1, 1.1, 1], [27.6, 42.6, 1.4, 1.1]]) put(x, z, 2, s, t)
  for (const [x, z, s, t] of [[-46.4, 20.6, 1.15, 1], [-36.4, 17.4, 1.2, 1.25], [-31.2, 16.6, 1.1, 1.05], [25.2, -17.2, 1.15, 1.2], [8.6, -30, 1.2, 1.25], [36.8, -4.6, 1.1, 1.1], [-50.4, -1.6, 1.1, 1], [-50, 5.2, 1, 1.15], [30.2, 11, 1.15, 1.05], [16.4, 47.6, 1.1, 1.2], [-2.8, 47.4, 1.05, 1.1], [49.6, -9.4, 1.1, 1], [-14.4, -50, 1.1, 1.15]]) put(x, z, 1, s, t)
  for (const [x, z, s, t] of [[21, 25.6, 1.05, 1.25], [23.4, 23.8, 1, 1.4], [25.4, 22.4, 1.05, 1.15], [22.6, 27.6, 0.95, 1.05]]) put(x, z, 17, s, t)
  for (const [x, z, s, t] of [[15.2, 50.6, 1.9, 1.05], [18.4, 49.2, 1.7, 1.15], [2.6, -52.6, 1.9, 1.1], [27, -50, 1.7, 1]]) put(x, z, 3, s, t)
  const [palm, cypress] = PLANTERS; put(palm[0], palm[1], 1, 1.25, 1.55, 0.4); put(cypress[0], cypress[1], 3, 2.2, 1.35, 0.4); for (const [x, z, w, d, a] of PLANTERS) for (let i = 0; i < 10; i++) { const u = (i % 5) / 2 - 1, v = i < 5 ? -0.62 : 0.62; put(x + Math.cos(a) * u * w * 0.75 - Math.sin(a) * v * d, z + Math.sin(a) * u * w * 0.75 + Math.cos(a) * v * d, 4, 0.55, 0.9, 0.38) }
  // Sago palms on their stems, flowers at their feet
  for (const [x, z, stems] of SAGO) {
    for (const [u, v, h, lean] of stems) put(x + u + lean * 0.5, z + v, 16, 1.45 + r() * 0.2, h, 0)
    for (let i = 0; i < 26; i++) { const u = -1.15 + (i % 6) * 0.46, v = -1.1 + Math.floor(i / 6) * 0.52; put(x + u + (r() - 0.5) * 0.2, z + v + (r() - 0.5) * 0.2, i % 5 ? 20 : 21, 0.95, 1, 0.03) }
  }
  // Clipped bushes along the outer edge, a thick hedge in the north-west, hedges and flowers behind the letters
  const lawn = (x: number, z: number) => LAWNS.some(l => inside(l, x, z))
  for (let a = 4; a < 364; a += 5) { const [x, z] = on(54.7, a); if (lawn(x, z) && lawn(...on(53.4, a)) && lawn(...on(54.7, a + 1.2)) && lawn(...on(54.7, a - 1.2)) && !(a > 180 && a < 232)) put(x, z, 18, 1 + r() * 0.35, 1.1 + r() * 0.2) }
  for (let a = 189; a < 229; a += 2.3) for (const d of [55, 52.6]) { const [x, z] = on(d, a + r()); if (inside(LAWNS[5], x, z)) put(x, z, a % 3 < 1 ? 8 : 4, 1.7 + r() * 0.5, 1.15) }
  for (let a = 18.5; a < 64; a += 1.75) { const [x, z] = on(33.2 + r() * 0.3, a); if (lawn(x, z)) put(x, z, 4, 0.85, 1.05) }
  for (const [from, to, n] of [[70, 88, 0], [96, 150, 8], [274, 352, 12]]) for (let a = from; a < to && n; a += 1.15) { const [x, z] = on(INNER + 0.95 + (Math.round(a) % 2) * 0.42, a); if (lawn(x, z) && Math.sin(a * 0.35) > -0.35) put(x, z, Math.sin(a * 0.35) > 0.4 ? 19 : 20, 0.95, 1) }
  // Shrubs in the beds beside the traffic
  for (const [from, to] of [[-92, 5], [-126, -104]]) for (let a = from; a < to; a += 1.9) { const d = 62.3 + r() * 3.4, [x, z] = on(d, a), k = r(); put(x, z, k < 0.45 ? 4 : k < 0.75 ? 8 : 14, k < 0.45 ? 1.1 + r() * 0.7 : k < 0.75 ? 0.9 + r() * 0.4 : 1.1, 1, 0) }
  paths(city)
}
/** The map still has the footpath from before the renovation, through the lawns of today. New ones lead through the openings and around the lawns. */
function paths(city: City) {
  const far = (x: number, z: number) => Math.hypot(x - C[0], z - C[1]), all = (o: { p: number[] }, f: (d: number) => boolean) => o.p.every((_, i) => i % 2 || f(far(o.p[i], o.p[i + 1])))
  const mine = city.roads.filter(o => !o.c && all(o, d => d < 61)), old = mine.find(o => o.p.length > 40 && all(o, d => d > 38 && d < 50)), inner = mine.find(o => o.p.length > 40 && all(o, d => d < 27)), outer = mine.find(o => o.p.length > 24 && all(o, d => d > 52 && d < 61))
  if (old) city.roads = city.roads.filter(o => o !== old)
  if (!inner || !outer) return
  for (const o of city.roads) if (!o.c) for (let i = 0; i < o.p.length; i += 2) { const d = far(o.p[i], o.p[i + 1]); if (d > 53 && d < 63.4 && (o === outer || d < 61.5)) for (const k of [0, 1]) o.p[i + k] = Math.round((C[k] + ((o.p[i + k] - C[k]) * 57.6) / d) * 100) / 100 }
  /** Puts a corner into a path where it is closest to a point. */
  const corner = (o: { p: number[] }, x: number, z: number): number[] => { let best = 1e9, at = 0, q = [0, 0]; for (let i = 0; i + 3 < o.p.length; i += 2) { const [ax, az, bx, bz] = o.p.slice(i, i + 4), dx = bx - ax, dz = bz - az, t = Math.max(0.1, Math.min(0.9, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), u = ax + dx * t, v = az + dz * t, d = Math.hypot(u - x, v - z); if (d < best) { best = d; at = i + 2; q = [Math.round(u * 100) / 100, Math.round(v * 100) / 100] } } o.p.splice(at, 0, ...q); return q }
  const lay = (p: number[]) => city.roads.push({ n: '', w: 2.2, c: 0, o: 0, j: 0, p }), way = (...p: P2[]) => p.flatMap(([x, z]) => near(x, z))
  const ends = [outer.p.slice(0, 2), outer.p.slice(-2)].sort((a, b) => b[1] - a[1]), south = ends[0], north = ends[1]
  const west = way([-56.6, 14.4]); lay([...south, ...arc(57.6, 86, 160, 5).flatMap(([x, z]) => near(x, z)), ...west]); lay([...west, ...arc(57.6, 171, 250, 5).flatMap(([x, z]) => near(x, z)), ...north])
  lay([...corner(inner, ...near(-21.6, 9.4)), ...way([-29, 9.6], [-42, 12]), ...west]); lay([...corner(inner, ...near(24, 1)), ...way([31, 0], [44.6, -0.7]), ...corner(outer, ...near(59.4, -0.6))])
}
/** What stops you: lawns behind their walls, posts, planters, the café and the kiosk. */
export function guardRedonda(world: Collision) {
  const room = (p: P2[], h: number) => world.addRoom(p.flatMap(([x, z]) => near(x, z)), h), post = (x: number, z: number, r: number) => { const [u, v] = near(x, z); world.addPost(u, v, r) }
  const square = (x: number, z: number, w: number, d: number, a: number): P2[] => ([[-w, -d], [w, -d], [w, d], [-w, d]] as P2[]).map(([u, v]): P2 => [x + Math.cos(a) * u - Math.sin(a) * v, z + Math.sin(a) * u + Math.cos(a) * v])
  for (const l of LAWNS) room(l, 0.7)
  for (const [x, z] of POSTS) post(x, z, 0.16); for (const [x, z, w, h] of STONES) room(square(x, z, w + 0.1, w + 0.1, -0.1), h); for (const [x, z, w, d, a] of PLANTERS) room(square(x, z, w, d, a), 0.6)
  for (const [x, z, a] of SEATS) room(square(x, z, 1.1, 0.3, a), 0.5); for (const [x, z, a] of WOOD) room(square(x, z, 0.95, 0.3, a), 0.5)
  for (const [x, z, stems] of SAGO) for (const [u, v, , lean] of stems) post(x + u + lean * 0.5, z + v, 0.32)
  room(CAFE, 3); room(KIOSK, 3); for (const t of [0.01, 1 / 3, 2 / 3, 0.99]) post(31.6 + 15.8 * t, 20 + t, 0.07)
  for (const m of MASTS) post(m[0], m[1], 0.2)
}
/** Dark columns between the two tracks, with arms for the wires: x, z, the way of the rails and how far away they are. */
const MASTS: [number, number, number, number][] = [...Array.from({ length: 10 }, (_, i): [number, number, number, number] => { const a = 40 + i * 18, [x, z] = on(63.8, a); return [x, z, ((a + 90) * Math.PI) / 180, 1.9] }), ...[92, 122, 152, 182].map((x): [number, number, number, number] => [x, 6.9 + (x - 92) * 0.085, 0.085, 3.15])]

export class Redonda {
  readonly group = new THREE.Group()
  private near: THREE.Object3D[] = []
  /** Thin cloth: by day the sun shines through it. */
  private sun = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#8f8a7c' })
  constructor(world: Collision, city: City) {
    const hard: THREE.BufferGeometry[] = [], thin: THREE.BufferGeometry[] = [], cloth: THREE.BufferGeometry[] = [], flatten = (g: THREE.BufferGeometry) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q }
    const add = (x: number, z: number, a: number, ...g: THREE.BufferGeometry[]) => { const [u, v] = near(x, z); for (const q of g) hard.push(flatten(q).applyMatrix4(new THREE.Matrix4().makeRotationY(-a).setPosition(u, 0, v))) }
    for (const [x, z, w, d, a] of PLANTERS) add(x, z, a, box(w * 2, 0.5, 0.3, 0, 0.25, d - 0.15, '#dfddd6'), box(w * 2, 0.5, 0.3, 0, 0.25, -d + 0.15, '#dfddd6'), box(0.3, 0.5, d * 2 - 0.6, w - 0.15, 0.25, 0, '#d8d6cf'), box(0.3, 0.5, d * 2 - 0.6, -w + 0.15, 0.25, 0, '#d8d6cf'), box(w * 2 - 0.6, 0.06, d * 2 - 0.6, 0, 0.38, 0, '#6a5442'))
    for (const [x, z, a] of SEATS) add(x, z, a, box(2.2, 0.36, 0.6, 0, 0.27, 0, '#e4e2dc'), box(2, 0.1, 0.44, 0, 0.05, 0, '#8d8d8a'))
    for (const [x, z, a] of WOOD) add(x, z, a, ...[-0.18, 0, 0.18].map(k => box(1.9, 0.05, 0.14, 0, 0.44, k, '#7a4a2e')), ...[0.62, 0.8].map(y => box(1.9, 0.12, 0.05, 0, y, -0.3, '#7a4a2e')), ...[-0.8, 0.8].flatMap(k => [box(0.06, 0.44, 0.44, k, 0.22, 0, '#2b2d2c'), box(0.06, 0.5, 0.05, k, 0.64, -0.32, '#2b2d2c')]))
    // White gravel in front of the hedge, below the letters
    { const a = arc(28.5, 18, 64, 3), b = arc(32.8, 18, 64, 3), pos: number[] = []; for (let i = 0; i + 1 < a.length; i++) for (const [x, z] of [a[i], b[i + 1], b[i], a[i], a[i + 1], b[i + 1]]) { const [u, v] = near(x, z); pos.push(u, 0.52, v) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); hard.push(flatten(tinted(g, '#e6e4de'))) }
    for (const [x, z, w, h] of STONES) add(x, z, -0.1, box(w * 2.3, 0.18, w * 2.3, 0, 0.09, 0, '#c9c6be'), box(w * 2, h - 0.18, w * 2, 0, h / 2 + 0.09, 0, '#ebe9e3'), box(w * 1.1, 0.34, 0.03, 0, h * 0.55, w + 0.01, '#8d7a55'))
    // Posts, cables and round shades
    const top = (i: number): number[] => { const [x, z] = near(...POSTS[i]); return [x, HIGH, z] }
    for (const [x, z] of POSTS) add(x, z, 0, box(0.17, HIGH + 0.15, 0.17, 0, HIGH / 2, 0, '#34383b'), box(0.4, 0.05, 0.4, 0, 0.03, 0, '#4a4e50'))
    const dice = seeded(37); for (const [i, j] of CABLES) { const p = top(i), q = top(j), l = Math.hypot(q[0] - p[0], q[2] - p[2]); thin.push(flatten(bar(p, q, 0.012, '#4a4d4f', 3))); const n = Math.max(1, Math.floor(l / 2.3)); for (let k = 1; k <= n; k++) { const t = (k - 0.5 + (dice() - 0.5) * 0.4) / n, s = 0.42 + dice() * 0.12; cloth.push(flatten(tinted(new THREE.CylinderGeometry(s, s, 0.03, 14).rotateX((dice() - 0.5) * 0.25).translate(p[0] + (q[0] - p[0]) * t, HIGH - 0.12, p[2] + (q[2] - p[2]) * t), ['#e9e5da', '#d9d3c2', '#c9b891'][Math.floor(dice() * 3)]))) } }
    // Columns between the rails, and the wires above each track
    for (const [x, z, a, w] of MASTS) add(x, z, a, box(0.3, 7.6, 0.26, 0, 3.8, 0, '#2a2e30'), box(0.42, 0.5, 0.42, 0, 0.25, 0, '#25292b'), ...[-1, 1].flatMap(k => [bar([0, 6.35, 0], [0, 6.55, k * (w + 0.85)], 0.055, '#8f979b', 6), bar([0, 7.45, 0], [0, 6.55, k * (w + 0.7)], 0.018, '#50565a', 4), bar([0, 6.5, k * (w + 0.3)], [0, 5.98, k * w], 0.03, '#b7bcbf', 5)]))
    const hot = (x: number, z: number) => { const u = x - C[0], v = z - C[1]; return Math.hypot(u, v) < 72 || (u > 40 && u < 200 && Math.abs(v) < 30) }
    for (const l of city.tram) for (let i = 0; i + 3 < l.length; i += 2) if (hot(l[i], l[i + 1]) && hot(l[i + 2], l[i + 3])) thin.push(flatten(bar([l[i], 5.95, l[i + 1]], [l[i + 2], 5.95, l[i + 3]], 0.014, '#2b2f31', 3)))
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), solid = new THREE.Mesh(join(hard), mat), fine = new THREE.Mesh(join(thin), mat), shades = new THREE.Mesh(join(cloth), this.sun); solid.castShadow = solid.receiveShadow = true; fine.castShadow = shades.castShadow = true
    this.group.add(solid, fine, shades); this.near = [fine, shades]; guardRedonda(world)
    this.group.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false })
  }
  draw(eye: THREE.Vector3, night: number) { this.sun.emissiveIntensity = 1 - night; const d = Math.hypot(eye.x - C[0], eye.z - C[1]); this.group.visible = d < 620; for (const o of this.near) o.visible = d < 260 }
}
