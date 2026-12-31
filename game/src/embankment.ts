import type { City } from './city'
import { seeded } from './city'
import type { Collision } from './collision'
import { inside, RAISED } from './places'

/**
 * Where everything on the Malecón is: the edges of the raised promenade, its stairs, lamps and trees, and what stops you. The models are in
 * malecon.ts and maleconpark.ts, the ground in mapbuilder/malecon.py, which has the same lines. Points are x (east) and z (south). See FACTS.md.
 */
export type P2 = [number, number]
/** Edge on the garden side and on the street side, from east to west. */
export const NORTH: P2[] = [[-470.2, 115], [-473, 116], [-518.9, 132.4], [-527.4, 135.9], [-545.8, 144], [-559.4, 149.9], [-659.8, 192.2], [-671.3, 197.1], [-687.9, 202.8], [-735.7, 219], [-746.2, 222.2], [-757.5, 224], [-772.7, 225.9], [-867.6, 238.2]]
export const SOUTH: P2[] = [[-467.6, 129.6], [-517.4, 147.2], [-526.4, 150.2], [-535.2, 153.3], [-543, 156.3], [-557.8, 162], [-669.2, 205.1], [-732.7, 226.2], [-739.5, 228.1], [-749.2, 230], [-754.9, 230.8], [-867.6, 247]]
/** Stairs from the street: x of the opening in the wall. They climb to the west behind it. */
export const STAIRS = [-509.7, -541.4, -581.4, -600.6, -630.2, -713.3, -770.9]
export const OPEN = 1.1, RUN = 2.88, DEEP = 2.25, WALL = 0.35, STEPS = 9
/** Stairs down to the garden: top on the edge, the way down, half their width, depth of a step, and the gate on top. */
export const DOWN: { x: number; z: number; dx: number; dz: number; half: number; deep: number; gate?: true; white?: true }[] = [
  { x: -527.4, z: 135.9, dx: -0.205, dz: -0.979, half: 1.5, deep: 0.36 }, { x: -659.3, z: 192, dx: -0.388, dz: -0.922, half: 6.4, deep: 0.5, white: true }, { x: -772.7, z: 225.9, dx: -0.156, dz: -0.988, half: 1.5, deep: 0.36, gate: true },
]
/** A place on the terrace: metres to the west of the upper steps, and across to the south. */
export const spot = (s: number, t: number): P2 => [-454.8 - 0.96 * s + 0.278 * t, 117.85 + 0.278 * s + 0.96 * t]
/** The marble platform in front of the terrace and the five curved steps around it. k: 0 is the platform. */
export const FAN = { from: -1.6, wide: 7.3, long: 6.7, step: 0.42, n: 5 }
export const fan = (k: number, n = 28): P2[] => Array.from({ length: n + 1 }, (_, i): P2 => { const a = (i / n - 0.5) * Math.PI; return spot(FAN.from - Math.cos(a) * (FAN.long + k * FAN.step), Math.sin(a) * (FAN.wide + k * FAN.step)) })
export const PLATFORM = (RAISED * FAN.n) / STEPS
/** A point on the street side at this x, with the way along the edge to the west and the way to the garden. */
export function edge(x: number, line = SOUTH): { p: P2; d: P2; n: P2 } {
  let i = 0; while (i + 2 < line.length && x < line[i + 1][0]) i++
  const [a, b] = [line[i], line[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], t = (x - a[0]) / (b[0] - a[0])
  return { p: [x, a[1] + (b[1] - a[1]) * t], d, n: [-d[1], d[0]] }
}
export const at = (x: number, along: number, deep: number): P2 => { const { p, d, n } = edge(x); return [p[0] + d[0] * along + n[0] * deep, p[1] + d[1] * along + n[1] * deep] }
/** Metres along a line, and back. */
export const lengths = (line: P2[]) => { const l = [0]; for (let i = 0; i + 1 < line.length; i++) l.push(l[i] + Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1])); return l }
export function along(line: P2[], s: number): { x: number; z: number; d: P2 } {
  const l = lengths(line); let i = 0; while (i + 2 < l.length && s > l[i + 1]) i++
  const [a, b] = [line[i], line[i + 1]], t = (s - l[i]) / (l[i + 1] - l[i])
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, d: [(b[0] - a[0]) / (l[i + 1] - l[i]), (b[1] - a[1]) / (l[i + 1] - l[i])] }
}
const where = (line: P2[], x: number, z: number) => { let best = 0, d = 1e9; const l = lengths(line).at(-1)!; for (let s = 0; s <= l; s += 0.05) { const p = along(line, s), e = Math.hypot(p.x - x, p.z - z); if (e < d) { d = e; best = s } } return best }
/** Openings in the two walls, in metres from the east. */
export const GAPS = { south: STAIRS.map((x): P2 => { const s = where(SOUTH, ...edge(x).p); return [s - OPEN + 0.05, s + OPEN - 0.05] }), north: DOWN.map((g): P2 => { const s = where(NORTH, g.x, g.z); return [s - g.half, s + g.half] }) }
/** The stretches of a wall between its openings, cut at its corners. */
export function stretches(line: P2[], gaps: P2[]): [P2, P2][] {
  const l = lengths(line), stops = [...l, ...gaps.flat()].sort((a, b) => a - b), out: [P2, P2][] = []
  for (let i = 0; i + 1 < stops.length; i++) { const m = (stops[i] + stops[i + 1]) / 2; if (stops[i + 1] - stops[i] < 0.08 || gaps.some(g => m > g[0] && m < g[1])) continue; const a = along(line, stops[i] + 1e-4), b = along(line, stops[i + 1] - 1e-4); out.push([[a.x, a.z], [b.x, b.z]]) }
  return out
}
/** Corners of a bay: the landing behind the opening, and the steps. */
const bay = (x: number): P2[] => ([[-OPEN, 0], [OPEN, 0], [OPEN, WALL], [OPEN + RUN, WALL], [OPEN + RUN, DEEP], [-OPEN, DEEP]] as P2[]).map(([a, d]) => at(x, a, d))
/** On the way down to the garden: d metres from the edge, w to the side. */
export const down = (g: (typeof DOWN)[0], d: number, w: number): P2 => [g.x + g.dx * d - g.dz * w, g.z + g.dz * d + g.dx * w]

// ---------------------------------------------------------------- things
/** The gate at the end of the terrace stands this far from the upper steps; its pillars this far from the middle. */
export const GATE = 14.2, PILLAR = 4.1
const step = (from: number, by: number, to: number) => Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by)
/** Black lamps with two lanterns along the street side, and in the garden. a: the way across. */
export const LAMPS: { list: [number, number, number][]; lift: number }[] = [
  { lift: RAISED, list: step(15, 23.5, 412).flatMap(s => { const near = (q: number) => GAPS.south.some(g => q > g[0] - 1.6 && q < g[1] + RUN + 1.6), t = [0, -4, 4, -6, 6].map(o => s + o).find(q => !near(q)); if (t === undefined) return []; const p = along(SOUTH, t); return [[p.x - p.d[1] * 0.85, p.z + p.d[0] * 0.85, Math.atan2(-p.d[0], -p.d[1])] as [number, number, number]] }) },
  { lift: 0, list: [[-539.6, 88.4, 0.7], [-549.8, 95.2, 0.7], [-520.2, 101.4, 0.18], [-503.6, 97.6, 0.18], [-484.6, 101.8, 0.18], [-466.8, 91.6, 0.18], [-520, 114.6, 0.18], [-558.4, 109, 0.18], [-579.6, 119.6, 0.18], [-597.8, 116, 0.18], [-618, 126.6, 0.18], [-640.2, 124.2, -0.34], [-655.6, 137.2, -0.34], [-664.2, 116, 1.35], [-679.2, 137.4, -0.34], [-698.6, 152.4, -0.34], [-717.6, 151.6, -0.34], [-660.8, 156.4, 1.4], [-668.6, 170.6, 1.4], [-711.4, 171.4, 0], [-757.8, 176.8, 0], [-745, 141.2, 0], [-725.8, 134.6, 1.3], [-783.4, 208.8, 0], [-826, 214.6, 0], [-779.4, 192, 0], [-820.4, 181.4, 0], [-702.6, 197.6, 0], [-739.6, 199.6, 0], [-620.4, 172.4, 0.3], [-586.2, 158.4, 0.3],
    [-456.4, 88.6, 0.5], [-441, 109.6, 0.5], [-441.6, 89.6, 0.5], [-553.2, 45, 0], [-526.6, 50.4, 0], [-552, 21.8, 0], [-512.6, 42.8, 0], [-563, 43, 0]] },
]
export const POOL: P2 = [-533.1, 106.4], POOL_TURN = 0.183
/** The old gate of the Huerto de las Bombas: it looks to the city. */
export const BOMBAS = { x: -628.6, z: 124.9, a: Math.atan2(0.984, -0.18) }
export const SAINT: P2 = [-457.9, 98]
/** The kiosk of the garden: middle, half its size, turn. */
export const KIOSK = { x: -683.6, z: 128.8, w: 6.4, d: 8.5, a: 0.165 }
/** Boxes of glass above the car park, its stairs, and the beds around them: see mapbuilder/malecon.py. */
export const BOXES: [number, number, number, number, number][] = [[-538.4, 44.3, 1.7, 1.5, 3], [-532.7, 28.9, 2.3, 2.1, 3], [-541.9, 32.3, 1.4, 1.5, 1.1]]
export const RAMPS: P2[][] = [[[-560, 40.7], [-543.2, 40.5], [-543.2, 43.1], [-560, 43.3]], [[-536, 40.3], [-521.8, 40.2], [-521.8, 42.8], [-536, 42.9]]]
export const RING = { x: -543.1, z: 31.2, a: 5.8, b: 6 }
export const BED: P2[] = [[-530.2, 31.9], [-533.6, 32.2], [-533.2, 34.6], [-530, 36.6], [-525, 36.4], [-521, 36], [-516, 38.2], [-511, 38.4], [-505.5, 37.4], [-504.6, 37]]
/** Long planters with wooden seats on the slate square: place, half length, half depth, turn. */
export const PLANTERS: [number, number, number, number, number][] = [[-453.2, 84.4, 2.6, 1.1, -0.1], [-450, 90.2, 3, 1.1, -0.1], [-445.6, 95.4, 2.6, 1.1, -0.1]]
export const POTS: P2[] = [[-566.6, 86.2], [-553.4, 82.6]]
/** Benches in the garden: place and the way they look. */
export const SEATS: [number, number, number][] = [
  ...([[-572, 111, 0], [-590, 114.4, 0], [-608, 117.7, 0], [-566, 117, 1], [-584, 120.4, 1], [-601, 123.4, 1], [-646, 127, 0], [-660, 139, 1], [-690, 142.2, 0], [-704, 154.2, 1], [-478, 94, 0], [-490, 96.1, 0], [-486, 101.6, 1], [-512, 106.3, 1]] as [number, number, number][]).map(([x, z, s]): [number, number, number] => { const a = x < -640 ? 0.34 : -0.18; return [x, z, s ? Math.PI + a : a] }),
  [-758.4, 160, Math.PI / 2], [-711.6, 158, -Math.PI / 2], [-735, 178, Math.PI], [-737, 139.4, 0], [-787, 211.4, Math.PI], [-831.6, 196, 1.08],
]
const PLACE = { x: -735.5, z: 158.5, a: 26.5, b: 18, t: -0.16 }, PLAY = { x: -804.5, z: 197.5, a: 21, b: 13.5, t: -0.32 }
const oval = (o: typeof PLACE, x: number, z: number, more = 0) => { const c = Math.cos(o.t), s = Math.sin(o.t), u = (x - o.x) * c + (z - o.z) * s, v = (z - o.z) * c - (x - o.x) * s; return (u / (o.a + more)) ** 2 + (v / (o.b + more)) ** 2 < 1 }
const GARDEN: P2[] = [[-867, 238], [-867, 204], [-861.3, 193.7], [-850.2, 180.3], [-837.4, 168.7], [-821.3, 157.2], [-798.1, 142], [-784.2, 135.5], [-761.7, 126], [-745.6, 120.5], [-732.7, 116.4], [-676.3, 101.3], [-653.3, 95.7], [-633.1, 92], [-570.2, 81.3], [-560.3, 82.5], [-540.8, 80], [-540.1, 77.5], [-499.3, 74.6], [-481.7, 74.4], [-468.2, 74.6], [-462.5, 86], [-460.3, 94], [-458.4, 108], ...NORTH]
const off = (l: number[], x: number, z: number) => { let d = 1e9; for (let i = 0; i + 3 < l.length; i += 2) { const dx = l[i + 2] - l[i], dz = l[i + 3] - l[i + 1], t = Math.max(0, Math.min(1, ((x - l[i]) * dx + (z - l[i + 1]) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - l[i] - dx * t, z - l[i + 1] - dz * t)) } return d }

/** Trees and plants, before anything else uses the city. Where the trees stand was read from the aerial photograph only for the open places; between them they are scattered. */
export function plantMalecon(city: City) {
  const own = (city.planted ??= []), r = seeded(1736), put = (x: number, z: number, kind: number, s: number, tall = 1, y = 0) => own.push(x, z, kind, s, tall, y)
  const walks = city.roads.filter(q => !q.c && q.p.some((v, i) => i % 2 === 0 && v > -880 && v < -455 && q.p[i + 1] > 70 && q.p[i + 1] < 240)), north = NORTH.flat()
  const clear = (x: number, z: number, d: number) => inside(GARDEN, x, z) && off(north, x, z) > d + 1.4 && walks.every(w => off(w.p, x, z) > d + (w.w > 4 ? 2.5 : 1.8)) && !oval(PLACE, x, z, d) && !oval(PLAY, x, z, d) && Math.hypot(x - POOL[0], z - POOL[1]) > 8.6 + d && Math.hypot(x - BOMBAS.x, z - BOMBAS.z) > 6.5 + d
    && Math.hypot(x - SAINT[0], z - SAINT[1]) > 3 + d && Math.hypot(x - KIOSK.x, z - KIOSK.z) > 14 && !(x < -650 && x > -670 && z > 176 && z < 198) && SEATS.every(s => Math.hypot(x - s[0], z - s[1]) > 1.2 + d * 0.5) && LAMPS[1].list.every(s => Math.hypot(x - s[0], z - s[1]) > 0.9 + d * 0.4) && DOWN.every(g => Math.hypot(x + -g.x, z - g.z) > g.half + 3.4) && POTS.every(p => Math.hypot(x - p[0], z - p[1]) > 2 + d)
  const tall: P2[] = []; for (let i = 0; i < city.trees.length; i += 2) if (city.trees[i] < -455 && city.trees[i] > -880 && city.trees[i + 1] > 60 && city.trees[i + 1] < 245) tall.push([city.trees[i], city.trees[i + 1]])
  // Trees of the map that stood on stones wait in the pool (see malecon.py) and get the first free places
  const waiting: number[] = []; for (let i = 0; i < city.trees.length; i += 2) if (city.trees[i] === POOL[0] && city.trees[i + 1] === POOL[1]) waiting.push(i)
  // Big trees close to the promenade and along the avenue, palms between them, cypresses near their old orchard
  for (const [x, z, k, s, t] of [[-476, 104, 9, 1.05, 1], [-489, 109, 9, 0.9, 1], [-505, 117, 2, 1.7, 1.1], [-520, 124, 9, 0.95, 1], [-548, 137.4, 9, 1.15, 1], [-560, 143, 2, 1.8, 1.05], [-470, 82, 9, 0.95, 1], [-484, 81, 2, 1.6, 1.1], [-512, 82, 12, 0.85, 1], [-574, 82.6, 9, 0.9, 1], [-592, 89, 2, 1.7, 1.1], [-573, 101, 13, 1.7, 1.1], [-640, 180, 9, 1.05, 1], [-622, 172.6, 2, 1.8, 1.1], [-604, 164, 12, 0.9, 1], [-705, 111, 9, 1.1, 1], [-690, 109, 2, 1.8, 1], [-722, 126, 9, 1, 1], [-712, 205, 24, 1.2, 1.05], [-728, 211, 2, 1.7, 1]] as [number, number, number, number, number][]) if (clear(x, z, k === 9 ? 1.6 : 0.6)) { put(x, z, k, s, t); tall.push([x, z]) }
  for (let j = 0; j < 22; j++) for (let i = 0; i < 48; i++) {
    const x = -872 + i * 8.8 + (j % 2) * 4.4 + r() * 3, z = 74 + j * 7.6 + r() * 3, k = r(), s = r(); if (!clear(x, z, 0.7) || tall.some(q => Math.hypot(q[0] - x, q[1] - z) < 7.8)) continue
    const i0 = waiting.shift(); if (i0 !== undefined) { city.trees[i0] = Math.round(x * 10) / 10; city.trees[i0 + 1] = Math.round(z * 10) / 10; tall.push([x, z]); continue }
    const orchard = x < -676 && x > -712 && z > 158, kind = orchard ? (k < 0.6 ? 3 : 1) : k < 0.36 ? 2 : k < 0.56 ? 1 : k < 0.7 ? 12 : k < 0.8 ? 24 : k < 0.88 ? 17 : k < 0.94 ? 23 : 3
    put(x, z, kind, kind === 2 ? 1.3 + s * 0.5 : kind === 12 ? 0.75 + s * 0.2 : 0.95 + s * 0.4, kind === 1 ? 1 + s * 0.5 : 1); tall.push([x, z])
  }
  // Shrubs and long leaves on the lawns, flowers around the pool, the saint and in the planters
  for (let i = 0; i < 1100; i++) { const x = -866 + r() * 406, z = 76 + r() * 160, k = r(), s = r(); if (!clear(x, z, 0.2) || tall.some(q => Math.hypot(q[0] - x, q[1] - z) < 0.9)) continue; if (Math.sin(x * 0.13) + Math.sin(z * 0.17 + x * 0.05) < 0.2) continue; put(x, z, k < 0.45 ? 4 : k < 0.8 ? 14 : k < 0.9 ? 27 : 8, 0.7 + s * 0.6) }
  const c = Math.cos(POOL_TURN), s = Math.sin(POOL_TURN); for (let u = -5.5; u < 5.6; u += 0.78) for (let v = -5.5; v < 5.6; v += 0.78) if (Math.hypot(u, v) > 4.5) put(POOL[0] + c * u - s * v, POOL[1] + s * u + c * v, Math.abs(u) + Math.abs(v) > 8.6 ? 27 : (Math.round(u + v) & 1 ? 20 : 21), 0.95)
  for (let u = -1.9; u < 2; u += 0.62) for (let v = -1.9; v < 2; v += 0.62) if (Math.abs(u) > 1.2 || Math.abs(v) > 1.2) put(SAINT[0] + u, SAINT[1] + v, (Math.round(u * 3) & 1) ? 21 : 20, 0.9)
  for (const [x, z, w, d, a] of PLANTERS) { for (let u = -w + 0.5; u < w - 0.3; u += 0.55) for (const v of [-0.3, 0.3]) put(x + Math.cos(a) * u + Math.sin(a) * v, z - Math.sin(a) * u + Math.cos(a) * v, 21, 0.85, 1, 0.52); for (const u of [-w * 0.45, 0, w * 0.45]) put(x + Math.cos(a) * u, z - Math.sin(a) * u, 14, 2.5, 1.35, 0.5); void d }
  for (const [x, z] of POTS) put(x, z, 7, 1, 1, 0.8)
  // The beds of the small park
  for (let i = 0; i < 9; i++) { const t = i * 0.7, q = i % 2 ? 3.9 : 4.7; put(RING.x + Math.cos(t) * q, RING.z + Math.sin(t) * q, i % 3 ? 11 : 16, i % 3 ? 0.5 : 0.8) }
  for (let i = 0; i + 1 < BED.length; i++) for (const t of [0.2, 0.7]) put(BED[i][0] + (BED[i + 1][0] - BED[i][0]) * t, BED[i][1] + (BED[i + 1][1] - BED[i][1]) * t - 1.1, i % 2 ? 4 : 14, 0.95)
  for (const [x, z] of [[-552.6, 51.2], [-548.4, 50.8], [-544, 50.6], [-556, 52.4], [-532, 50.6], [-528.4, 49.4], [-523, 49.8], [-519, 48.6], [-508, 45.4], [-505, 44.4], [-563.4, 35.4], [-561, 36.8], [-554.6, 25], [-549.6, 22]] as P2[]) put(x, z, 4, 1)
}

// ---------------------------------------------------------------- what stops you
const turned = (x: number, z: number, w: number, d: number, a: number): number[] => ([[-w, -d], [w, -d], [w, d], [-w, d]] as P2[]).flatMap(([u, v]) => [x + Math.cos(a) * u + Math.sin(a) * v, z - Math.sin(a) * u + Math.cos(a) * v])
export function guardMalecon(world: Collision) {
  const top = RAISED + 0.5, rail = (h: number, ...p: P2[]) => world.addRail(p.flat(), h)
  // Floors and steps
  world.addTread([...NORTH, ...[...SOUTH].reverse()].flat(), RAISED, STAIRS.map(x => bay(x).flat())); world.addTread([NORTH[0], spot(0, -7.2), spot(0, 7.2), SOUTH[0]].flat(), RAISED)
  for (const x of STAIRS) {
    for (let k = 1; k < STEPS; k++) world.addTread([at(x, OPEN + ((k - 1) * RUN) / (STEPS - 1), WALL), at(x, OPEN + RUN, WALL), at(x, OPEN + RUN, DEEP), at(x, OPEN + ((k - 1) * RUN) / (STEPS - 1), DEEP)].flat(), (RAISED * k) / STEPS)
    rail(top, at(x, -OPEN, 0), at(x, -OPEN, DEEP), at(x, OPEN + RUN, DEEP)); rail(top, at(x, OPEN, 0), at(x, OPEN, WALL), at(x, OPEN + RUN, WALL)); world.addSlope([...at(x, -OPEN, 0.1), ...at(x, OPEN, 0.1)])
  }
  for (const g of DOWN) {
    const long = (STEPS - 1) * g.deep; for (let k = 1; k < STEPS; k++) world.addTread([down(g, -0.1, -g.half), down(g, -0.1, g.half), down(g, (STEPS - k) * g.deep, g.half), down(g, (STEPS - k) * g.deep, -g.half)].flat(), (RAISED * k) / STEPS)
    world.addTread([down(g, -0.9, -g.half), down(g, -0.9, g.half), down(g, 0, g.half), down(g, 0, -g.half)].flat(), RAISED)
    for (const s of [-1, 1]) rail(top, down(g, -0.1, s * g.half), down(g, long + 0.2, s * g.half)); world.addSlope([...down(g, long, -g.half), ...down(g, long, g.half)])
  }
  for (let k = 0; k < FAN.n; k++) world.addTread([...fan(k), spot(0, FAN.wide), spot(0, -FAN.wide)].flat(), PLATFORM - (RAISED * k) / STEPS)
  for (let k = 1; k < STEPS - FAN.n; k++) world.addTread([spot(-0.4 * (STEPS - FAN.n - k), -5.4), spot(0.1, -5.4), spot(0.1, 5.4), spot(-0.4 * (STEPS - FAN.n - k), 5.4)].flat(), PLATFORM + (RAISED * k) / STEPS)
  world.addSlope(fan(FAN.n - 1).flat())
  // Walls
  for (const [line, gaps] of [[SOUTH, GAPS.south], [NORTH, GAPS.north]] as const) for (const [a, b] of stretches(line, gaps)) { rail(top, a, b); const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, s = line === SOUTH ? -0.34 : 0.34; rail(top, [a[0] + nx * s, a[1] + nz * s], [b[0] + nx * s, b[1] + nz * s]) }
  rail(top, NORTH.at(-1)!, SOUTH.at(-1)!)
  for (const s of [-1, 1]) { rail(top, spot(-1.6, s * 5.6), spot(0, s * 5.6), spot(0, s * 7.2), s < 0 ? NORTH[0] : SOUTH[0]); rail(top, spot(-1.6, s * 7.3), spot(0, s * 7.3)); world.addRoom([spot(GATE - 0.6, s * (PILLAR - 0.6)), spot(GATE + 0.6, s * (PILLAR - 0.6)), spot(GATE + 0.5, s * 6.2), spot(GATE - 0.5, s * 6.2)].flat(), RAISED + 3) }
  for (const { list } of LAMPS) for (const [x, z] of list) world.addPost(x, z, 0.16)
  // The garden
  { const p: number[] = turned(...POOL, 6, 6, -POOL_TURN); world.addRoom(p, 0.8) }
  { const { x, z, a } = BOMBAS, c = Math.cos(a), s = Math.sin(a); for (const k of [-1, 1]) world.addRoom(turned(x + c * k * 2.75, z - s * k * 2.75, 1.5, 0.75, a), 7) }
  world.addRoom(turned(...SAINT, 2.2, 2.2, 0), 0.7); world.addRoom(turned(KIOSK.x, KIOSK.z, KIOSK.w, KIOSK.d, KIOSK.a), 3.4)
  for (const [x, z, w, d, h] of BOXES) world.addRoom(turned(x, z, w, d, 0), h)
  for (const q of RAMPS) world.addRoom(q.flat(), 0.9)
  for (const [x, z, w, d, a] of PLANTERS) world.addRoom(turned(x, z, w + 0.3, d + 0.3, a), 0.55); for (const [x, z] of POTS) world.addPost(x, z, 0.8)
  for (const [x, z, a] of SEATS) world.addRoom(turned(x, z, 0.95, 0.3, a), 0.5)
  world.addRoom(Array.from({ length: 24 }, (_, i) => [RING.x + Math.cos(i * 0.2618) * RING.a, RING.z + Math.sin(i * 0.2618) * RING.b]).flat(), 0.45); rail(0.45, ...BED)
  world.addRoom(turned(-804, 197, 2.2, 2.2, 0.3), 3); world.addRoom(turned(-812.6, 203.4, 2.1, 1, 0.5), 0.9); for (const [x, z] of DOMES) world.addPost(x, z, 0.45)
}
export const DOMES: P2[] = [[-818.4, 200.6], [-815.6, 206.8], [-795.6, 203.8], [-792.6, 196.4], [-798.4, 190.6]]
