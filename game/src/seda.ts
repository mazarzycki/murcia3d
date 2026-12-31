import type { City } from './city'
import { seeded } from './city'
import type { Collision } from './collision'
import { inside, SEDA } from './places'

/**
 * Where everything in the Jardín de la Seda is: the shore of the two lakes and the stream, bridges, the auditorium, the café, lamps, benches and trees,
 * and what stops you. The models are in sedapark.ts, the ground in mapbuilder/seda.py, which has the same lines. Points are x (east) and z (south). See FACTS.md.
 */
export type P2 = [number, number]
export const SHORE: P2[] = [[-1199.6, -452.6], [-1197.4, -459.6], [-1190.5, -470], [-1182, -478.6], [-1174, -482.4], [-1168.3, -482.3], [-1153.4, -488.8], [-1141.7, -488.3], [-1129.4, -485.1], [-1128.9, -484.6], [-1117.2, -469], [-1103, -459.6], [-1090.1, -456.3], [-1081.9, -458.5], [-1072.2, -466.2], [-1065.4, -475], [-1061.1, -484.1], [-1058.2, -495.2], [-1056.7, -508.3], [-1054.5, -521.6], [-1050.4, -530], [-1040.9, -539], [-1025.9, -548], [-1012.6, -553.6], [-1000.2, -554.7], [-990, -554], [-989.2, -554.4], [-989, -555.5], [-975.1, -555.2], [-962, -556.6], [-953.5, -553.2], [-948.4, -546.5], [-947, -540], [-947.4, -536.6], [-955.3, -534.8], [-955.7, -534.2], [-956.4, -526.2], [-962.4, -524], [-968.6, -530.6], [-973.6, -539.4], [-981, -543.4], [-989, -548.4], [-989.1, -550], [-989.4, -550.4], [-989.8, -550.6], [-1000, -551.3], [-1011.6, -550.3], [-1024.3, -544.9], [-1039, -536.1], [-1047.6, -528], [-1051.2, -520.5], [-1053.3, -507.8], [-1054.9, -494.6], [-1057.9, -482.9], [-1062.5, -473.3], [-1069.8, -463.8], [-1080.4, -455.4], [-1090.1, -452.8], [-1104.4, -456.4], [-1119.6, -466.5], [-1131.4, -482.1], [-1142.3, -484.9], [-1152.8, -485.4], [-1164.3, -480.3], [-1164.7, -479.7], [-1164.6, -479], [-1168.6, -474.5], [-1168.4, -466], [-1163.6, -455.4], [-1160.6, -446], [-1162.4, -438.4], [-1169, -433], [-1179.7, -432.2], [-1190.6, -435.2], [-1197.2, -440.4]]
/** Height of the water. */
export const LEVEL = -0.35
/** Bridges from bank to bank, 3 m wide. The first one is the long one beside the chimney, the second one is of wood. */
export const BRIDGES: [P2, P2][] = [[[-977.8, -541.6], [-973.7, -555.3]], [[-1053.3, -524.1], [-1050.5, -522]], [[-1082.3, -454.9], [-1083.4, -458.1]], [[-1159.4, -486.2], [-1157.8, -483.2]]]
export const CAFE: P2[] = [[-1187.8, -457.9], [-1181.5, -442.1], [-1196.8, -435.9], [-1203, -451.6]], TERRACE: P2[] = [[-1187.8, -457.9], [-1175.7, -461], [-1171.6, -448.9], [-1183.3, -444.4]], PIER: [P2, P2] = [[-1174.6, -457.4], [-1163.4, -461.2]]
export const CHIMNEY = { x: -951, z: -530.4, a: -1.007, w: 3.2 }
/** The auditorium: c metres to the east of the middle of the stage and t metres towards the last row. */
export const O: P2 = [-1104.9, -509.9], TURN = -0.3574
export const seat = (c: number, t: number): P2 => [O[0] + 0.937 * c + 0.35 * t, O[1] - 0.35 * c + 0.937 * t]
export const STAGE = 9.4, BENCHES = Array.from({ length: 10 }, (_, i) => 14.5 + i * 2.4)
/** Posts of the two pergolas, with a bench of tiles between every second pair: near and far side, first post, how many, and the side of the bench. */
export const PERGOLAS: { c0: number; c1: number; t: number; n: number; bench: number }[] = [{ c0: -16.8, c1: -13.2, t: 5.5, n: 7, bench: -16.4 }, { c0: 12.9, c1: 17, t: 8.9, n: 5, bench: 16.6 }]
export const PLAY = { x: -970, z: -506.6, r: 8.4 }
/** The loop through the garden, and the way along Calle San Antón. */
const LOOP: P2[] = [[-1167.1, -498.6], [-1130.3, -514.3], [-1099.1, -527.7], [-1072, -539.3], [-990.3, -574.4], [-977, -578.6], [-965.8, -580.1], [-956, -576.5], [-949.3, -573], [-943, -567.6], [-931.8, -552.7], [-928.2, -542.2], [-927.3, -532.8], [-927.8, -520.8], [-929, -514.1], [-937.4, -506.2], [-944.2, -502.3], [-996.4, -479.5], [-1078.9, -445.3]]
const SOUTH: P2[] = [[-1078.9, -445.3], [-1125.4, -423], [-1146.8, -412.9], [-1157.9, -410.8], [-1170.4, -411.2], [-1182.5, -413.3], [-1191.5, -417.9], [-1198.7, -425.9], [-1207.3, -439.9], [-1216, -468.1], [-1216.2, -480], [-1209.7, -490.2], [-1197.8, -497.7], [-1183.1, -500.6]]
/** The other paths, which lamps and benches leave free. */
const SIDE: P2[][] = [[[-1072, -539.3], [-1056, -526.2], [-1043.3, -516.5], [-996.4, -479.5], [-980.9, -531.1], [-971, -564.6], [-965.8, -580.1], [-962.1, -592.5]], [[-1027.1, -569.1], [-1030, -556]], [[-927.8, -520.8], [-903, -513.1]], [[-909.3, -533.3], [-927.3, -532.8]], [[-1125.4, -423], [-1148.9, -464.4], [-1155.1, -478], [-1162, -491.1], [-1167.1, -498.6], [-1168.2, -510.1]], [[-1183.1, -500.6], [-1167.1, -498.6], [-1148.6, -506.5], [-1121, -488.4], [-1130.3, -514.3]],
  [[-1076.1, -436.7], [-1078.9, -445.3], [-1085.7, -464.5], [-1100, -464.9], [-1111.6, -473.5], [-1121, -488.4]], [[-1224.3, -434.4], [-1207.3, -439.9]], [[-1085.7, -464.5], [-1077.5, -472.5], [-1075.9, -485.1], [-1083.8, -507.3], [-1099.1, -527.7], [-1102.9, -537.8]], [[-996.4, -479.5], [-992.5, -468.3]]]
const segment = (x: number, z: number, [ax, az]: P2, [bx, bz]: P2) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t) }
const off = (l: P2[], x: number, z: number, closed = false) => { let d = 1e9; for (let i = 0; i + (closed ? 0 : 1) < l.length; i++) d = Math.min(d, segment(x, z, l[i], l[(i + 1) % l.length])); return d }
const area = SHORE.reduce((n, [x, z], i) => { const [p, q] = SHORE[(i + 1) % SHORE.length]; return n + x * q - p * z }, 0), way = area > 0 ? 1 : -1
/** On a bridge, the pier, the terrace or the floor of the café: no bank there. */
const dry = (x: number, z: number, more = 0.05) => inside(CAFE, x, z) || inside(TERRACE, x, z) || off(CAFE, x, z, true) < more || off(TERRACE, x, z, true) < more || [...BRIDGES, PIER].some(([[ax, az], [bx, bz]]) => { const l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l, t = (x - ax) * dx + (z - az) * dz; return t > -1.4 && t < l + 1.4 && Math.abs((z - az) * dx - (x - ax) * dz) < 1.42 + more })
/** The bank in short pieces, a little outside the water: the stones on it are also what stops you. */
export const BANK: P2[][] = (() => {
  const out: P2[][] = [], all: P2[] = []; let line: P2[] = []
  for (let i = 0; i < SHORE.length; i++) {
    const [ax, az] = SHORE[i], [bx, bz] = SHORE[(i + 1) % SHORE.length], l = Math.hypot(bx - ax, bz - az), nx = ((bz - az) / l) * way, nz = (-(bx - ax) / l) * way, n = Math.max(1, Math.round(l / 0.75))
    for (let k = 0; k < n; k++) all.push([ax + ((bx - ax) * k) / n + nx * 0.3, az + ((bz - az) * k) / n + nz * 0.3])
  }
  // The stones go on right up to a railing or a floor, so there is no gap to slip through
  const last = (a: P2, b: P2): P2 => { let u = 0, v = 1; const at = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let k = 0; k < 7; k++) { const m = (u + v) / 2; if (dry(...at(m))) v = m; else u = m } return at(u) }
  all.forEach((p, i) => { const next = all[(i + 1) % all.length], here = dry(...p), then = dry(...next); if (!here) line.push(p); if (!here && then) { line.push(last(p, next)); out.push(line); line = [] } if (here && !then) line.push(last(next, p)) })
  if (line.length) { if (out.length) out[0] = [...line, ...out[0]]; else out.push(line) }
  return out
})()
/** A bridge with its ends on the banks: corner points on both sides. */
export const deck = ([[ax, az], [bx, bz]]: [P2, P2], more = 1.3): { a: P2; b: P2; n: P2 } => { const l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l; return { a: [ax - dx * more, az - dz * more], b: [bx + dx * more, bz + dz * more], n: [-dz, dx] } }

/** Hedges with roses beside the path: middle and half the length. */
export const HEDGES: P2[] = Array.from({ length: 11 }, (_, i) => i - 5).flatMap(s => [-1, 1].map((o): P2 => [-1015 + s * 3.3 * 0.785 + o * 0.62 * 5.6, -494.2 + s * 3.3 * 0.62 - o * 0.785 * 5.6]))
const beside = (line: P2[], from: number, by: number, out: number): [number, number, number][] => {
  const res: [number, number, number][] = []; let s = -from
  for (let i = 0; i + 1 < line.length; i++) { const [ax, az] = line[i], [bx, bz] = line[i + 1], l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l; let k = Math.ceil(s / by) * by; if (k < 0) k = 0; for (; k < s + l; k += by) { const q = k - s, side = Math.round(k / by) % 2 ? 1 : -1; res.push([ax + dx * q - dz * out * side, az + dz * q + dx * out * side, Math.atan2(dz * side, -dx * side)]) } s += l }
  return res
}
const HALL: P2[] = [seat(-17.3, -2), seat(-10, -9), [-1109, -521.6], seat(9, -9), seat(18, 2), seat(18, 27), seat(11, 40.5), seat(-10, 40.5), seat(-17.3, 34)]
const wet = (x: number, z: number, d: number) => inside(SHORE, x, z) || off(SHORE, x, z, true) < d
/** Free ground: metres from water, floors and buildings. */
const open = (x: number, z: number, d: number) => inside(SEDA, x, z) && off(SEDA, x, z, true) > 0.5 + d * 0.4 && !wet(x, z, 0.9 + d) && !inside(HALL, x, z) && off(HALL, x, z, true) > d && !inside(CAFE, x, z) && off(CAFE, x, z, true) > 1.5 + d && off(TERRACE, x, z, true) > 1 + d
  && Math.hypot(x - PLAY.x, z - PLAY.z) > PLAY.r + d + 0.4 && Math.hypot(x - CHIMNEY.x, z - CHIMNEY.z) > 5.4 + d && HEDGES.every(h => Math.abs(h[1] - z) > 0.6 + d || Math.abs(h[0] - x) > 2.8 + d)
/** Wide beds of wooden slats to lie on, beside the western lake, and more benches of the same wood. */
export const LOUNGERS: [number, number, number][] = [[-1154.6, -444, -Math.PI / 2], [-1155.6, -449.4, -Math.PI / 2 + 0.25], [-1157.8, -454.4, -Math.PI / 2 + 0.4], [-983.6, -536, -0.5]]
export const LAMPS: [number, number, number][] = [...beside(LOOP, 9, 21, 2), ...beside(SOUTH, 12, 21, 2), [-1093.8, -468.2, 0.3] as [number, number, number], [-1130.6, -489.6, 0.5] as [number, number, number], [-1035.2, -513.6, 0.9] as [number, number, number], [-1008.4, -485.6, 0.9] as [number, number, number], [-984.4, -515.6, 1.3] as [number, number, number], [-966.4, -567, 1.8] as [number, number, number]].filter(([x, z]) => open(x, z, 0.1) && SIDE.every(l => off(l, x, z) > 1))
export const SEATS: [number, number, number][] = [...beside(LOOP, 0, 15, 2.15), ...beside(SOUTH, 4, 17, 2.15)].filter(([x, z]) => open(x, z, 0.9) && LAMPS.every(l => Math.hypot(l[0] - x, l[1] - z) > 1.7) && SIDE.every(l => off(l, x, z) > 1.9))

/** Trees and plants, before anything else uses the city. Only the big ones in the open places were read from the aerial photograph; the others are scattered. */
export function plantSeda(city: City) {
  const own = (city.planted ??= []), r = seeded(1990), put = (x: number, z: number, kind: number, s: number, tall = 1, y = 0) => own.push(x, z, kind, s, tall, y)
  const walks = city.roads.filter(q => !q.c && q.p.some((v, i) => i % 2 === 0 && v > -1240 && v < -900 && q.p[i + 1] > -600 && q.p[i + 1] < -380)).map(q => Array.from({ length: q.p.length / 2 }, (_, i): P2 => [q.p[i * 2], q.p[i * 2 + 1]]))
  const clear = (x: number, z: number, d: number) => open(x, z, d) && walks.every(w => off(w, x, z) > d + 1.7) && SEATS.every(s => Math.hypot(x - s[0], z - s[1]) > 1.1 + d * 0.5) && LAMPS.every(s => Math.hypot(x - s[0], z - s[1]) > 0.7 + d * 0.4) && LOUNGERS.every(s => Math.hypot(x - s[0], z - s[1]) > 1.6 + d)
  const tall: P2[] = [], homeless: number[] = [], apart = (x: number, z: number, d: number) => tall.every(q => Math.hypot(q[0] - x, q[1] - z) > d)
  // Big trees: the parkinsonia beside the auditorium, willows and palms at the lakes, dark crowns behind the chimney
  for (const [x, z, k, s, t] of [[-1126, -499.6, 12, 1.35, 1], [-1143.4, -512, 1, 1.2, 1.2], [-1137.6, -513.6, 1, 1.1, 1.05], [-960.6, -515.6, 9, 1.25, 1.1], [-941.8, -513.4, 2, 1.9, 1.15], [-943.4, -547.4, 12, 1, 1], [-958, -562, 1, 1.2, 1.1], [-966.4, -561, 1, 1.1, 1.3], [-985.6, -561, 9, 1, 1], [-995, -541.8, 1, 1.2, 1], [-1002.6, -541.4, 17, 1.2, 1.4], [-1206.4, -457.6, 13, 1.7, 1], [-1201.6, -466.6, 1, 1.1, 1.2], [-1156.4, -462.6, 12, 0.95, 1], [-1151.6, -437.6, 9, 1.2, 1], [-1167, -425.8, 2, 1.8, 1], [-1181.6, -425.6, 24, 1.2, 1], [-1031, -526.6, 9, 1.2, 1], [-1064.8, -516, 1, 1.2, 1.1], [-1071.6, -509, 17, 1.1, 1.1], [-1093, -459.6 + 9.4, 27, 0.9, 1], [-1043.4, -487.6, 25, 1.1, 1], [-1075.4, -520.6, 23, 1.2, 1]] as [number, number, number, number, number][]) if (clear(x, z, 0.4)) { put(x, z, k, s, t); tall.push([x, z]) }
  // Trees of the map keep their number, because kind and size of every tree in the city come from it. Those on a path or in the water move to a free place.
  for (let i = 0; i < city.trees.length; i += 2) { const x = city.trees[i], z = city.trees[i + 1]; if (!inside(SEDA, x, z)) continue; if (clear(x, z, 0.35) && apart(x, z, 2.6)) tall.push([x, z]); else homeless.push(i) }
  for (let n = 0; n < 9000; n++) {
    const x = -1236 + r() * 332, z = -590 + r() * 206, k = r(), s = r(), room = homeless.length ? 4.6 : 7.4; if (!clear(x, z, 0.6) || !apart(x, z, room)) continue
    const i = homeless.shift(); tall.push([x, z]); if (i !== undefined) { city.trees[i] = Math.round(x * 10) / 10; city.trees[i + 1] = Math.round(z * 10) / 10; continue }
    const pines = x < -1150 && z > -432, mulberry = x > -1070 && x < -1035 && z < -470, kind = pines ? 24 : mulberry ? 13 : k < 0.3 ? 2 : k < 0.5 ? 1 : k < 0.62 ? 17 : k < 0.74 ? 12 : k < 0.84 ? 23 : k < 0.93 ? 24 : 3
    put(x, z, kind, kind === 2 || kind === 13 ? 1.4 + s * 0.5 : kind === 12 ? 0.75 + s * 0.25 : 0.95 + s * 0.4, kind === 1 ? 1 + s * 0.5 : 1)
  }
  // Long leaves and reeds behind the stones of the bank, shrubs on the lawns, roses in their hedges
  for (const line of BANK) for (const [x, z] of line) { const k = r(), s = r(), a = r() * 6.28; if (k > 0.42) continue; const p: P2 = [x + Math.cos(a) * 0.9, z + Math.sin(a) * 0.9]; if (!wet(p[0], p[1], 0.75) && walks.every(w => off(w, p[0], p[1]) > 1.9) && !dry(p[0], p[1], 0.8) && off(CAFE, p[0], p[1], true) > 1) put(p[0], p[1], k < 0.24 ? 14 : k < 0.33 ? 5 : 4, 0.6 + s * 0.45) }
  for (let i = 0; i < 700; i++) { const x = -1236 + r() * 332, z = -590 + r() * 206, k = r(), s = r(); if (!clear(x, z, 0.25) || !apart(x, z, 0.9) || Math.sin(x * 0.11) + Math.sin(z * 0.15 + x * 0.04) < 0.1) continue; put(x, z, k < 0.45 ? 4 : k < 0.75 ? 14 : k < 0.9 ? 27 : 8, 0.7 + s * 0.6) }
  for (const [x, z] of HEDGES) for (let u = -2.1; u < 2.2; u += 0.7) put(x + u, z, Math.round(u / 0.7) % 2 ? 15 : 4, Math.round(u / 0.7) % 2 ? 1.05 : 0.55)
}

const turned = (x: number, z: number, w: number, d: number, a: number): number[] => ([[-w, -d], [w, -d], [w, d], [-w, d]] as P2[]).flatMap(([u, v]) => [x + Math.cos(a) * u + Math.sin(a) * v, z - Math.sin(a) * u + Math.cos(a) * v])
export const circle = (r: number, n = 32): P2[] => Array.from({ length: n }, (_, i): P2 => seat(Math.cos((i / n) * 6.2832) * r, Math.sin((i / n) * 6.2832) * r))
/** The curved walls behind the stage, on both sides of the small house: angles from the axis. */
export const WINGS: [number, number][] = [[-1.55, -0.62], [0.62, 1.55]]
export const wing = ([a, b]: [number, number], r: number, n = 8): P2[] => Array.from({ length: n + 1 }, (_, i): P2 => { const t = a + ((b - a) * i) / n; return seat(Math.sin(t) * r, -Math.cos(t) * r) })
export const HOUSE = { c: -0.2, t: -9.6, w: 5, d: 2 }
/** Corners of the four sails: c, t and height. */
export const SAILS: { p: [number, number, number][]; c: string }[] = [
  { c: '#f1ead9', p: [[-9.2, 6.4, 4.6], [11.9, 5.6, 6.6], [11.8, 14.6, 4.9], [-9.5, 16.6, 6.4]] }, { c: '#a9b7ab', p: [[-9.2, 16.8, 4.5], [11.9, 15, 5.6], [12, 18.8, 4.6], [-9, 20.8, 5.6]] },
  { c: '#f1ead9', p: [[-8.6, 21.4, 6.4], [12.4, 20.4, 4.8], [12, 29.4, 6.6], [-8.8, 31.6, 4.7]] }, { c: '#dbc59b', p: [[-8, 31.6, 5], [12.8, 30, 6.2], [9.3, 38.4, 4.6], [-4.6, 40, 6.3]] },
]
export function guardSeda(world: Collision) {
  world.addPond(SHORE.flat(), [CAFE.flat(), TERRACE.flat(), ...[...BRIDGES, PIER].map(b => { const { a, b: e, n } = deck(b, 1); return [a[0] + n[0] * 1.5, a[1] + n[1] * 1.5, e[0] + n[0] * 1.5, e[1] + n[1] * 1.5, e[0] - n[0] * 1.5, e[1] - n[1] * 1.5, a[0] - n[0] * 1.5, a[1] - n[1] * 1.5] })])
  for (const line of BANK) world.addRail(line.flat(), 0.4)
  for (const q of BRIDGES) { const { a, b, n } = deck(q); for (const s of [-1.42, 1.42]) world.addRail([a[0] + n[0] * s, a[1] + n[1] * s, b[0] + n[0] * s, b[1] + n[1] * s]) }
  for (const line of FENCES) world.addRail(line.flat())
  world.addRoom(CAFE.map(p => shrink(p, 1)).flat(), 4); world.addRoom(turned(CHIMNEY.x, CHIMNEY.z, CHIMNEY.w, CHIMNEY.w, CHIMNEY.a), 20)
  // The stage has two steps, and the small house and the wings stand behind it
  world.addTread(circle(STAGE + 0.4).flat(), 0.17); world.addTread(circle(STAGE).flat(), 0.34); world.addSlope([...circle(STAGE + 0.4).flat()])
  { const { c, t, w, d } = HOUSE; world.addRoom([seat(c - w, t - d), seat(c + w, t - d), seat(c + w, t + d), seat(c - w, t + d)].flat(), 4) }
  for (const w of WINGS) world.addRoom([...wing(w, STAGE - 0.2), ...wing(w, STAGE + 0.2).reverse()].flat(), 2.6)
  for (const t of BENCHES) for (const s of [-1, 1]) world.addRoom([seat(s * 1.2 + 0.6, t - 0.2), seat(s * 8.4 + 0.6, t - 0.2), seat(s * 8.4 + 0.6, t + 0.2), seat(s * 1.2 + 0.6, t + 0.2)].flat(), 0.5)
  for (const [x, z] of MASTS) world.addPost(x, z, 0.1)
  for (const { c0, c1, t, n, bench } of PERGOLAS) for (let i = 0; i < n; i++) { for (const c of [c0, c1]) world.addPost(...seat(c, t + i * 4.4), 0.09); if (i + 1 < n && i % 2 === 0) world.addRoom([seat(bench - 0.25, t + i * 4.4 + 0.6), seat(bench + 0.25, t + i * 4.4 + 0.6), seat(bench + 0.25, t + i * 4.4 + 3.8), seat(bench - 0.25, t + i * 4.4 + 3.8)].flat(), 0.5) }
  for (const [x, z] of TABLES) world.addPost(x, z, 0.42)
  for (const [x, z, a] of SEATS) world.addRoom(turned(x, z, 0.95, 0.3, a), 0.5); for (const [x, z] of LAMPS) world.addPost(x, z, 0.16); for (const [x, z, a] of LOUNGERS) world.addRoom(turned(x, z, 1.3, 0.8, a), 0.6)
  const { x, z } = PLAY; world.addRoom(turned(x + 3.4, z + 3.2, 1.5, 1.5, 0.4), 3); world.addRoom(turned(x - 3.2, z + 3.8, 2.1, 0.9, 0.4), 2.4); for (const s of [-1, 1]) world.addRoom(turned(x - 0.6 + s * 5.4, z - 3.2 - s * 0.6, 0.35, 0.95, 0.1), 2.6)
}
export const shrink = ([x, z]: P2, k: number): P2 => [-1192.3 + (x + 1192.3) * k, -446.9 + (z + 446.9) * k]
/** Railings around the terrace, with the opening to the pier, and along the pier. */
export const FENCES: P2[][] = (() => { const [a, b, c, d] = TERRACE, l = Math.hypot(c[0] - b[0], c[1] - b[1]), on = (s: number): P2 => [b[0] + ((c[0] - b[0]) * s) / l, b[1] + ((c[1] - b[1]) * s) / l], { a: p, b: q, n } = deck(PIER, 0.4), m = (PIER[0][0] - b[0]) * ((c[0] - b[0]) / l) + (PIER[0][1] - b[1]) * ((c[1] - b[1]) / l), i = (s: number): [P2, P2] => [[p[0] + n[0] * s, p[1] + n[1] * s], [q[0] + n[0] * s, q[1] + n[1] * s]], u = i(1.42), v = i(-1.42), near = (h: number) => [u, v].reduce((x, y) => (Math.hypot(x[0][0] - on(h)[0], x[0][1] - on(h)[1]) < Math.hypot(y[0][0] - on(h)[0], y[0][1] - on(h)[1]) ? x : y))
  return [[a, b, on(m - 1.45), near(m - 1.45)[1]], [near(m + 1.45)[1], on(m + 1.45), c, d]] })()
export const TABLES: P2[] = [[0.24, 0.24], [0.24, 0.76], [0.5, 0.2], [0.5, 0.8], [0.8, 0.8], [0.76, 0.16]].map(([u, v]): P2 => { const [a, b, c, d] = TERRACE, m = (p: P2, q: P2, t: number): P2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; return m(m(a, b, u), m(d, c, u), v) })
/** Feet of the leaning masts that hold the sails. */
export const MASTS: P2[] = SAILS.flatMap(s => s.p.map(([c, t]) => seat(c + (c > 0 ? 0.45 : -0.45), t)))
