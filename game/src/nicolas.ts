import type { Batch } from './chunk'
import { brick, plain, stone, type Front, type Paint, type Win } from './fronts'
import type { P2 } from './granvia'
import { bowl, gable, tiled, turned, type House } from './parts'
import { cross } from './sanjuan'
import { L } from './textures'

/**
 * San Nicolás de Bari (1736 to 1743) with its tower, and Casa Díaz Cassou around the corner. Outlines come from the land registry, the dome and the roofs
 * from the official aerial photograph, the fronts from photographs. Heights were estimated on photographs. See FACTS.md.
 */
type K = 1 | -1
const SIDES: K[] = [-1, 1]
const BRICK = brick('#b99873'), CARVED = '#cbb08a', CARVED2 = '#ab8e69', DARKWOOD = '#6d4329', CLAY = '#a5805f', IRON = '#26282a', SLATE = '#77787a'
const up = ([x, z]: P2, y: number) => [x, y, z], around = ([x, z]: P2, i: number, n: number, r: number, from = 0): P2 => { const a = (i / n) * Math.PI * 2 + from; return [x + Math.cos(a) * r, z + Math.sin(a) * r] }

// ---------------------------------------------------------------- San Nicolás

/** Metres along the main front from its left end, and metres behind it. */
const A0: P2 = [-592.97, -210.97], A1: P2 = [-581.5, -194.17], C1: P2 = [-555.32, -212.59]
const Q = (s: number, t: number): P2 => [A0[0] + 0.5637 * s + 0.82 * t, A0[1] + 0.826 * s - 0.5723 * t]
const AISLE = 9.2, NAVE = 13, CROSSING = 12.2, MID = 10.2, FAR = 26.3, DOME = Q(MID, FAR), TOWER = 17.4, BELLS = 23.8
const pane = (m: number, y: number, w: number, h: number): Win => ({ m, w, y, h, set: 0.35, frame: '#3a3029', clear: true, trim: CARVED, wide: 0.18, deep: 0.08 })
/** A piece of a broken, round gable: it rises to the outside. */
const horn = (g: Front, m: number, k: K, y: number, w: number, d: number) => { const a = m + k * 1.75, p: P2[] = Array.from({ length: 7 }, (_, i): P2 => { const u = i / 6; return [a + k * u * w, y + Math.sin(u * 2.5) * 0.85] }), b: P2[] = [...p].reverse().map(([s, v]): P2 => [s, v - 0.34]); g.plate(k > 0 ? [...b.reverse(), ...p.reverse()] : [...p.reverse(), ...b.reverse()].reverse(), d, CARVED, g.body, d) }
/** A saint on clouds in a round frame. */
function medal(g: Front, m: number, y: number, r: number, d: number) {
  g.oval(m, y, r + 0.24, r + 0.24, d, CARVED2, g.body, 22); g.oval(m, y, r, r, d + 0.05, '#bb9f79', g.body, 20)
  g.column(m, d + 0.1, y - r * 0.35, y + r * 0.4, r * 0.24, '#d8c09b', 0.7); g.oval(m, y + r * 0.55, r * 0.14, r * 0.17, d + 0.26, '#d8c09b', g.mid, 8); g.plate([[m - r * 0.15, y + r * 0.66], [m + r * 0.15, y + r * 0.66], [m, y + r * 0.95]], d + 0.24, '#d8c09b', g.mid)
  for (const [u, v, q] of [[-0.45, -0.45, 0.25], [0.1, -0.6, 0.28], [0.5, -0.35, 0.22], [-0.55, 0.15, 0.17], [0.5, 0.25, 0.16], [-0.1, -0.35, 0.2]]) g.oval(m + u * r, y + v * r, q * r, q * r * 0.85, d + 0.18, u > 0 ? '#cfb58f' : '#d8c09b', g.mid, 8, 0.12)
}
/** Door, pilasters, medal and the broken gable above: both doors of the church are made this way. */
function portal(g: Front, m: number, o: { w: number; h: number; top: number; crest: boolean }) {
  const { w, h, top } = o, half = w / 2, D = 0.2
  g.storey(m - half - 1.5, m + half + 1.5, 0, top, stone(CARVED), [{ m, w, y: 0, h, set: 0.55, door: DARKWOOD, trim: CARVED2, wide: 0.24, deep: 0.1 }], D)
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const s = m - half + ((j + 0.5) * w) / 4, y = 0.45 + (i * (h - 0.6)) / 6; g.box(s - w * 0.085, s + w * 0.085, y, y + h * 0.105, D - 0.55, D - 0.5, j % 2 === i % 2 ? '#7f5133' : '#875838', g.mid) }
  for (const k of SIDES) {
    const s = m + k * (half + 1.02), a = s - 0.42, b = s + 0.42
    g.box(a - 0.1, b + 0.1, 0, 1, D, 0.72, CARVED2, g.body, L.stone); g.box(a, b, 1, top - 1.5, D, 0.56, CARVED, g.body, L.stone); g.box(a + 0.14, b - 0.14, 1.4, top - 1.9, 0.56, 0.62, '#d6bd98', g.mid)
    g.box(a - 0.08, b + 0.08, top - 1.5, top - 0.85, D, 0.7, CARVED2, g.mid); for (const e of SIDES) g.oval(s + e * 0.36, top - 1.05, 0.17, 0.17, 0.74, CARVED, g.mid, 9, 0.1)
    g.box(a - 0.1, b + 0.1, top - 0.85, top - 0.25, D, 0.66, CARVED, g.body, L.stone); g.box(a - 0.36, b + 0.36, top - 0.25, top, 0, 0.98, CARVED2); horn(g, m, k, top + 0.3, half + 0.05, 0.86)
    g.oval(m + k * (half * 0.96), h + 1, 0.16, 0.5, D + 0.06, CARVED2, g.mid, 8, 0.05)
  }
  // The ledge swings up over the medal
  const r = w * 0.36, y = h + 0.5 + r; g.ring(m, w * 1.02, top - 0.3, 0.75, 0.26, 0.6, CARVED2, 0.6, g.body); g.plate([[m + half, top - 0.32], ...g.bow(m, w, top - 0.3, 0.74, 10).reverse()].slice(1) as P2[], D + 0.04, CARVED, g.body, 0.2); medal(g, m, y, r, D + 0.06)
  if (!o.crest) return
  const t = top + 0.5; g.board([[m - 1.35, t], [m + 1.35, t], [m + 0.8, t + 0.75], [m + 0.72, t + 1.7], [m - 0.72, t + 1.7], [m - 0.8, t + 0.75]], 0.42, CARVED, 0.55, L.stone); g.oval(m, t + 1, 0.42, 0.55, 0.5, CARVED2, g.mid, 12, 0.08); g.oval(m, t + 1, 0.24, 0.35, 0.54, '#d6bd98', g.mid, 10); g.ring(m, 1.35, t + 1.66, 0.42, 0.22, 0.6, CARVED2, 0.7, g.body)
  g.box(m - 0.06, m + 0.06, t + 2.2, t + 3, 0.15, 0.27, '#dcd3c2', g.mid); g.box(m - 0.28, m + 0.28, t + 2.6, t + 2.72, 0.15, 0.27, '#dcd3c2', g.mid)
  for (const k of SIDES) { g.vase(m + k * (half + 1), top + 0.95, 0.2, 0.4, CARVED2) }
}
/** The main front on Calle San Nicolás. */
function west(g: Front) {
  const E = g.long, m = MID, a = 4, b = E - 4
  const oval = (s: number) => { g.oval(s, 3.9, 0.62, 0.95, 0.06, CARVED, g.body, 16); g.oval(s, 3.9, 0.42, 0.74, 0.08, '#2c2a2a', g.body, 14) }
  g.storey(0, m - 3.1, 0, AISLE, BRICK); g.storey(m + 3.1, E, 0, AISLE, BRICK); oval(2.4); oval(E - 2.4)
  g.storey(a, b, AISLE, NAVE, BRICK, [{ m, w: 1.35, y: 10.3, h: 1.9, set: 0.35, frame: '#2d3a48', clear: true, trim: CARVED2, wide: 0.26, deep: 0.14, hood: 'round' }])
  for (const [p, q] of [[0, m - 3.1], [m + 3.1, E]]) { g.box(p, q, 0, 0.95, 0, 0.14, CARVED2, g.body, L.stone); g.box(p, q, 7.75, 8.1, 0, 0.16, CARVED); g.box(p, q, 8.1, 8.4, 0, 0.36, CARVED2); g.box(p, q, 8.4, 8.62, 0, 0.55, CARVED) }
  for (const s of [0.45, a + 0.35, b - 0.35, E - 0.45]) { g.box(s - 0.42, s + 0.42, 0.95, 7.3, 0, 0.2, CARVED, g.body, L.stone); g.box(s - 0.52, s + 0.52, 7.3, 7.75, 0, 0.3, CARVED2, g.mid) }
  for (const s of [a + 0.35, b - 0.35]) g.box(s - 0.38, s + 0.38, AISLE, NAVE - 0.3, 0, 0.18, CARVED, g.body, L.stone)
  // The walls of the aisles swing down from the nave to a vase at each end
  for (const k of SIDES) { const s0 = k < 0 ? a : b, w = 3.4, curve: P2[] = Array.from({ length: 9 }, (_, i): P2 => { const u = i / 8; return [s0 + k * w * u, AISLE + 3.2 * (1 - u) ** 2.2] }), p: P2[] = [[s0, AISLE], ...(k < 0 ? [...curve] : [...curve])]; g.board(k < 0 ? p : [...p].reverse(), 0, '#b99873', 0.5, L.brickwork); for (let i = 0; i < 8; i++) { const [p0, p1] = [curve[i], curve[i + 1]].sort((x, y) => x[0] - y[0]); g.plate([[p0[0], p0[1]], [p1[0], p1[1]], [p1[0], p1[1] + 0.2], [p0[0], p0[1] + 0.2]], 0.2, CARVED, g.body, 0.7) } g.vase(k < 0 ? 0.45 : E - 0.45, 8.62, 0.3, 0.15, CARVED2) }
  // The curved gable
  const w = (b - a) / 2 + 0.25, top: P2[] = Array.from({ length: 15 }, (_, i): P2 => { const u = 1 - (i / 14) * 2; return [m + u * w, NAVE + 0.45 + 2.7 * (1 - Math.abs(u) ** 1.5)] })
  g.box(a - 0.25, b + 0.25, NAVE - 0.3, NAVE, 0, 0.3, CARVED); g.box(a - 0.35, b + 0.35, NAVE, NAVE + 0.3, -0.5, 0.52, CARVED2); g.board([[m - w, NAVE + 0.3], [m + w, NAVE + 0.3], ...top], 0, '#b99873', 0.5, L.brickwork)
  for (let i = 0; i < 14; i++) g.plate([[top[i + 1][0], top[i + 1][1]], [top[i][0], top[i][1]], [top[i][0], top[i][1] + 0.3], [top[i + 1][0], top[i + 1][1] + 0.3]], 0.4, CARVED, g.body, 0.95)
  portal(g, m, { w: 3.1, h: 5, top: 8.62, crest: false })
}
/** The side on the square, with the door between the buttresses and the arm of the crossing. */
function square(g: Front) {
  const E = g.long, m = 16.6, a = FAR - 4.7, b = FAR + 4.6, list: Win[] = [6.7, 11.6].map((s): Win => ({ m: s, w: 1.15, y: 6, h: 1.75, set: 0.4, frame: '#3a3029', clear: true, rail: 0.35, bars: IRON, slab: '#8d8375', long: 1.7 }))
  g.storey(0, m - 2.75, 0, AISLE, BRICK, list); g.storey(m + 2.75, E, 0, AISLE, BRICK, [{ m: 20.4, w: 0.95, y: 6, h: 1.5, set: 0.4, frame: '#3a3029', clear: true, rail: 0.35, bars: IRON, slab: '#8d8375', long: 1.4 }])
  for (const [p, q] of [[0, m - 2.75], [m + 2.75, E]]) g.box(p, q, 0, 1.1, 0, 0.12, CARVED2, g.body, L.stone)
  g.storey(a, b, AISLE, CROSSING, BRICK, [pane(FAR, 9.6, 1.15, 1.75)]); g.box(FAR - 0.95, FAR + 0.95, 11.6, 11.75, 0, 0.18, CARVED, g.mid)
  g.board([[a - 0.2, CROSSING], [b + 0.2, CROSSING], [FAR, CROSSING + 2.1]], 0, '#b99873', 0.4, L.brickwork); for (const k of SIDES) { const p: P2[] = [[FAR + k * 4.85, CROSSING - 0.05], [FAR, CROSSING + 2.1], [FAR, CROSSING + 2.4], [FAR + k * 4.85, CROSSING + 0.25]]; g.plate(k > 0 ? [...p].reverse() : p, 0.3, CARVED2, g.body, 0.6) }
  for (const [p, q] of [[0, m - 2.75], [m + 2.75, a]]) { g.box(p, q, AISLE - 0.28, AISLE, -0.05, 0.42, '#8d6a4e'); for (let s = p + 0.25; s < q; s += 0.55) g.box(s - 0.1, s + 0.1, AISLE - 0.45, AISLE - 0.28, 0, 0.3, CARVED2, g.fine) }
  portal(g, m, { w: 2.5, h: 4.9, top: 8.3, crest: true })
}
const back = (n: number) => (g: Front) => { const E = g.long, list = Array.from({ length: n }, (_, i) => pane(((i + 0.5) * E) / n, 5.4, 0.95, 1.5)); g.storey(0, E, 0, AISLE, BRICK, list); g.box(0, E, 0, 0.9, 0, 0.12, CARVED2, g.body, L.stone); g.box(0, E, AISLE - 0.28, AISLE, -0.05, 0.36, '#8d6a4e') }

/** Four walls around a box: s and t as in Q. */
function walls(f: (p: P2[], high?: number) => Front, [s0, s1, t0, t1]: number[], y0: number, y1: number, paint: Paint, more: (g: Front, side: number) => void = () => {}, only = [0, 1, 2, 3]) {
  const line: P2[][] = [[Q(s0, t0), Q(s1, t0)], [Q(s1, t0), Q(s1, t1)], [Q(s1, t1), Q(s0, t1)], [Q(s0, t1), Q(s0, t0)]]
  for (const i of only) { const g = f(line[i], y1); g.wall(0, g.long, y0, y1, paint); more(g, i) }
}
const BUTTRESS = [4.4, 9.2, 14, 19.4]

// ---------------------------------------------------------------- Casa Díaz Cassou

const CREAM = '#e3cfae', CREAM2 = '#cdb48e', PALE = brick('#dcc49d'), OCHRE = plain('#e6a93c'), BASE = '#5b5955', FRAME = '#74452b'
const F1 = 4.3, F2 = 8.2, FRIEZE = 11.5, EDGE = 12.3, ROOF = 12.9, HUB: P2 = [-588.05, -343.95]
const N0: P2 = [-587.51, -345.99], N1: P2 = [-600.78, -345.07], E0: P2 = [-587.49, -323.05], E1: P2 = [-586.04, -344.81]
/** The round corner in seven flat pieces, seen from the crossing: from the side street to the main street. */
const FACES = 7, turn = (r: number): P2[] => Array.from({ length: FACES + 1 }, (_, i): P2 => { const a = ((60 - i * 30) * Math.PI) / 180; return [HUB[0] + Math.cos(a) * r, HUB[1] + Math.sin(a) * r] })
/** A window under three small round arches, cut into a block of stone. */
function clover(g: Front, m: number, y: number, w: number, h: number) {
  const top = y + h; g.plate([[m - w / 2 - 0.42, top - 0.75], [m + w / 2 + 0.42, top - 0.75], [m + w / 2 + 0.42, top + 0.1], [m + w * 0.3, top + 0.42], [m, top + 0.62], [m - w * 0.3, top + 0.42], [m - w / 2 - 0.42, top + 0.1]], 0.05, CREAM, g.body, 0.05)
  g.panel(m - w / 2, m + w / 2, top - 0.75, top - 0.28, 0.055, '#4b545a', L.plain, g.mid); for (const o of [-0.32, 0, 0.32]) g.oval(m + o * w, top - 0.28 + (o ? 0 : 0.14), w * 0.18, w * 0.19, 0.06, '#4b545a', g.mid, 10)
  g.box(m - w / 2, m + w / 2, top - 0.82, top - 0.74, 0.02, 0.09, FRAME, g.mid)
}
const CROWN = (g: Front) => { // brackets with dark openings between them, and the wide edge of the roof
  const E = g.long; g.box(0, E, FRIEZE - 0.2, FRIEZE, 0, 0.16, CREAM2); g.wall(0, E, FRIEZE, EDGE, plain('#3b332c'), [], -0.02); const n = Math.round(E / 0.95); for (let i = 0; i <= n; i++) { const s = Math.min(E - 0.2, Math.max(0.2, (i * E) / n)); g.box(s - 0.2, s + 0.2, FRIEZE, EDGE, -0.02, 0.42, CREAM, g.body) }
  g.box(0, E, EDGE, EDGE + 0.28, -0.1, 0.62, CREAM); g.box(0, E, EDGE + 0.28, ROOF, -0.35, 0.78, CREAM2)
}
/** The front on Calle Santa Teresa: pale brick, a long balcony of stone and a round window. */
function teresa(g: Front) {
  const E = g.long, bars = IRON, low = (m: number, w: number): Win => ({ m, w, y: 0.75, h: 2.6, set: 0.3, frame: FRAME, clear: true, grille: true, bars })
  g.storey(0, E, 0, F1, stone(CREAM), [low(4.9, 1.5), { m: 8.8, w: 1.75, y: 0, h: 3.4, set: 0.7, door: '#4c2f22' }, low(12.1, 1.1)])
  g.box(0, E, 0, 0.7, 0, 0.07, BASE, g.body, L.stone)
  const tall = (m: number, y: number): Win => ({ m, w: 1.25, y, h: 1.95, set: 0.3, frame: FRAME, many: 2, clear: true })
  g.storey(0, E, F1, F2, PALE, [tall(5.2, F1 + 0.15), { ...tall(7.6, F1 + 0.15), w: 1.05 }, { ...tall(8.9, F1 + 0.15), w: 1.05 }, tall(11.4, F1 + 0.15)]); clover(g, 5.2, F1 + 0.15, 1.25, 2.7); clover(g, 11.4, F1 + 0.15, 1.25, 2.7)
  for (const m of [7.6, 8.9]) clover(g, m, F1 + 0.15, 1.05, 2.7); g.column(8.25, 0.02, F1, F1 + 2.1, 0.11, CREAM)
  g.storey(0, E, F2, FRIEZE, PALE, [5.2, 11.4].map(m => ({ ...tall(m, F2 + 0.25), rail: 0.42, bars, slab: CREAM2, long: 1.9 }))); clover(g, 5.2, F2 + 0.25, 1.25, 2.6); clover(g, 11.4, F2 + 0.25, 1.25, 2.6); g.box(0, E, F2 - 0.12, F2 + 0.06, 0, 0.14, CREAM2)
  { // a window like a horseshoe between two short columns
    const m = 8.25, y = F2 + 1.45; g.box(m - 1.85, m + 1.85, F2 + 0.1, FRIEZE - 0.35, 0, 0.08, CREAM); g.oval(m, y, 1.42, 1.22, 0.1, CREAM2, g.body, 22); g.oval(m, y, 1.3, 1.1, 0.12, '#46545c', g.body, 22)
    for (const o of [-0.62, 0.62]) { g.box(m + o - 0.06, m + o + 0.06, F2 + 0.3, y + 1, 0.12, 0.17, FRAME, g.mid); g.column(m + o * 1.18, 0.24, F2 + 0.35, F2 + 1.95, 0.09, '#6b6660'); g.box(m + o * 1.18 - 0.14, m + o * 1.18 + 0.14, F2 + 1.95, F2 + 2.12, 0.1, 0.36, CREAM2, g.mid) }
    g.box(m - 0.03, m + 0.03, F2 + 0.3, y + 0.75, 0.12, 0.16, FRAME, g.mid); g.box(m - 0.6, m + 0.6, y + 0.68, y + 0.76, 0.12, 0.17, FRAME, g.mid); g.rail(m - 0.75, m + 0.75, F2 + 0.12, F2 + 1.05, 0.42, { k: 0, c: IRON }, 0.1); g.box(m - 0.8, m + 0.8, F2 + 0.02, F2 + 0.14, 0, 0.45, CREAM2, g.mid)
  }
  for (const s of [E - 0.4]) g.box(s - 0.4, s + 0.4, F1, FRIEZE, 0, 0.1, CREAM, g.body, L.stone)
  // The long balcony on curved brackets
  const a = 2.9, b = E - 0.15, D = 0.95; g.box(a, b, F1 - 0.35, F1 + 0.05, 0, D, CREAM); g.box(a, b, F1 + 0.05, F1 + 0.18, D - 0.22, D + 0.04, CREAM2, g.mid); g.box(a, b, F1 + 0.8, F1 + 0.95, D - 0.24, D + 0.06, CREAM2)
  for (let i = 0, n = 26; i < n; i++) { const s = a + 0.3 + ((b - a - 0.6) * i) / (n - 1); g.box(s - 0.07, s + 0.07, F1 + 0.18, F1 + 0.8, D - 0.14, D - 0.04, CREAM, g.mid); if (i + 1 < n) g.oval(s + 0.19, F1 + 0.49, 0.13, 0.13, D - 0.05, CREAM2, g.fine, 8) }
  for (const s of [a + 0.15, 6.6, 9.9, b - 0.15]) g.box(s - 0.16, s + 0.16, F1 + 0.05, F1 + 0.95, D - 0.22, D + 0.04, CREAM, g.mid)
  for (const s of [3.4, 6.5, 7.3, 10.3, 11.1, 12.9]) for (let i = 0; i < 3; i++) g.box(s - 0.17, s + 0.17, F1 - 0.62 - i * 0.24, F1 - 0.35 - i * 0.24, 0, D - 0.12 - i * 0.26, i % 2 ? CREAM2 : CREAM, g.mid)
  CROWN(g)
}
/** The long yellow side. */
function yellow(g: Front) {
  const E = g.long, axes = Array.from({ length: 7 }, (_, i) => 1.7 + i * 2.55), S = E - 1.9
  g.storey(0, S, 0, F1, OCHRE, axes.map((m): Win => ({ m, w: 1.1, y: 1.05, h: 2.1, set: 0.25, frame: FRAME, grille: true, bars: IRON }))); g.box(0, S, 0, 0.8, 0, 0.07, '#8f8a82', g.body, L.stone)
  for (const [y, z] of [[F1, F2], [F2, FRIEZE]]) { g.storey(0, S, y, z, OCHRE, axes.map((m): Win => ({ m, w: 1.1, y: y + 0.2, h: 2.4, set: 0.25, frame: FRAME, many: 2, rail: 0.3, bars: IRON, slab: CREAM2, long: 1.6, trim: '#dfc48f', wide: 0.14 }))); g.box(0, S, y - 0.1, y + 0.08, 0, 0.1, CREAM2, g.mid) }
  g.storey(S, E, 0, FRIEZE, stone(CREAM)); CROWN(g)
}
/** Ground floor, glazed bay, round balcony and the tower with its crown of stone. */
function bow(f: (p: P2[], high?: number) => Front) {
  const seg = (g: Front) => g.long / FACES, mid = (g: Front, i: number) => (i + 0.5) * seg(g)
  { const g = f(turn(2.45), F1), w = seg(g); g.storey(0, g.long, 0, F1, stone('#e9dcc6'), [2, 3, 4].map((i): Win => ({ m: mid(g, i), w: i === 3 ? 1.1 : 0.62, y: 0.95, h: 2.55, set: 0.18, frame: FRAME, many: i === 3 ? 2 : 1, clear: true, grille: true, bars: IRON }))); g.box(0, g.long, 0, 0.9, 0, 0.09, BASE, g.body, L.stone)
    for (let i = 1; i < FACES; i++) for (let j = 0; j < 3; j++) g.box(i * w - 0.17, i * w + 0.17, F1 - 0.5 - j * 0.24, F1 - 0.24 - j * 0.24, 0, 0.78 - j * 0.24, j % 2 ? CREAM2 : CREAM, g.mid) }
  { const g = f(turn(3.3), F2), w = seg(g); g.wall(0, g.long, F1 - 0.25, F1 + 0.55, stone(CREAM)); g.box(0, g.long, F1 - 0.3, F1 - 0.12, 0, 0.12, CREAM2); g.box(0, g.long, F1 + 0.5, F1 + 0.6, 0, 0.08, CREAM2, g.mid)
    g.storey(0, g.long, F1 + 0.55, F2 - 0.1, plain(CREAM), Array.from({ length: FACES }, (_, i): Win => ({ m: mid(g, i), w: w - 0.34, y: F1 + 0.6, h: 2.75, arch: 0.35, set: 0.14, frame: FRAME, many: i === 0 || i === 6 ? 1 : 2, clear: true, rail: 0, bars: IRON })))
    for (let i = 0; i < FACES; i++) g.box(mid(g, i) - w / 2 + 0.17, mid(g, i) + w / 2 - 0.17, F1 + 2.35, F1 + 2.43, -0.13, -0.06, FRAME, g.mid)
    for (let i = 0; i <= FACES; i++) { const s = Math.min(g.long - 0.06, Math.max(0.06, i * w)); g.column(s, 0.05, F1 + 0.6, F2 - 0.75, 0.1, CREAM2); g.oval(s, F2 - 0.55, 0.26, 0.3, 0.1, CREAM2, g.mid, 9, 0.12); g.oval(s, F1 + 0.15, 0.15, 0.24, 0.13, CREAM2, g.mid, 8, 0.12) }
    g.box(0, g.long, F2 - 0.22, F2 + 0.02, 0, 0.3, CREAM); g.rail(0, g.long, F2 + 0.02, F2 + 1.05, 0.22, { k: 0, c: IRON }) }
  { const g = f(turn(2.2), ROOF + 2.4), w = seg(g); g.storey(0, g.long, F2, ROOF, stone(CREAM), [1, 3, 5].map((i): Win => ({ m: mid(g, i), w: 0.85, y: F2 + 0.05, h: 2.6, set: 0.16, frame: FRAME, many: 2, clear: true }))); g.box(0, g.long, FRIEZE - 0.1, FRIEZE + 0.15, 0, 0.14, CREAM2)
    g.storey(0, g.long, ROOF, ROOF + 1.7, stone(CREAM), [2, 3, 4].map((i): Win => ({ m: mid(g, i), w: 0.5, y: ROOF + 0.35, h: i === 3 ? 1.2 : 0.95, arch: 0.25, set: 0.3, frame: FRAME, clear: true })))
    for (let i = 0; i <= FACES * 2; i++) { const s = Math.min(g.long - 0.16, Math.max(0.16, (i * w) / 2)), n = Math.abs(i - FACES), y = ROOF + 3.9 - n * 0.33; if (i % 2 === 0 || n < 5) { g.box(s - 0.13, s + 0.13, ROOF + (n % 2 ? 0.2 : 1.55), y, -0.3, 0.16 + (n % 2 ? 0 : 0.08), CREAM, g.body, L.stone); g.back(s - 0.13, s + 0.13, ROOF + 1.6, y, -0.3, CREAM); g.box(s - 0.17, s + 0.17, y, y + 0.14, -0.34, 0.3, CREAM2, g.mid) } } }
}

export const NICOLAS: House[] = [
  { name: 'San Nicolás', s: -1, at: [-572, -218], far: 19, h: () => AISLE, side: BRICK.c, bare: true, near: 0.9,
    fronts: [[[A0, A1], west], [[A1, C1], square], [[[-555.21, -212.67], [-551.98, -214.93]], back(0)], [[[-551.98, -214.93], [-556.37, -232.93]], back(3)], [[[-556.37, -232.93], [-560.84, -232.2], [-566.41, -228.39]], back(1)], [[[-566.75, -228.87], [-588.56, -213.54]], back(5)]],
    loose: f => {
      // Nave, crossing and choir above the aisles
      const eave = (y: number) => (g: Front) => { g.box(0, g.long, y - 0.25, y, -0.05, 0.4, '#8d6a4e') }
      walls(f, [4, 16.4, 0.5, FAR - 4.7], AISLE, NAVE, BRICK, (g, i) => { if (i % 2) for (const m of [4.4, 9.2, 14]) { const s = i === 1 ? m + 2 : g.long - m - 2; g.ring(s, 1.5, 11, 0.75, 0.2, 0.08, CARVED, 0.08, g.body); g.panel(s - 0.72, s + 0.72, 10.6, 11.35, 0.02, '#3c4246') } eave(NAVE)(g) }, [1, 3])
      walls(f, [0.4, 20, FAR - 4.7, FAR + 4.6], AISLE, CROSSING, BRICK, (g, i) => { if (i % 2) return; eave(CROSSING)(g) }, [0, 2, 3])
      walls(f, [4.4, 16, FAR + 4.6, 37], AISLE, 11.2, BRICK, eave(11.2), [1, 2, 3])
      for (const t of BUTTRESS) for (const [s0, s1] of [[16.4, 19.7], [0.9, 4]]) walls(f, [s0, s1, t - 0.5, t + 0.5], AISLE, 12.7, BRICK, g => g.box(0, g.long, 12.45, 12.7, 0, 0.12, CARVED2), s0 > 9 ? [0, 1, 2] : [0, 2, 3])
      // The eight walls below the dome
      for (let i = 0; i < 8; i++) {
        const n = 8, o = -0.21, g = f([around(DOME, i + 1, n, 6.1, o), around(DOME, i, n, 6.1, o)], 18), E = g.long
        g.storey(0, E, CROSSING - 0.5, 18, BRICK, [{ m: E / 2, w: 1.35, y: 14.6, h: 2.2, arch: 0.67, set: 0.4, frame: '#c9d2d6', clear: true, trim: CARVED, wide: 0.2, deep: 0.08 }]); g.box(0, E, 14, 14.2, 0, 0.12, CARVED2, g.mid); g.box(0, E, 17.4, 17.65, 0, 0.22, CARVED); g.box(0, E, 17.65, 18, -0.1, 0.55, CARVED2); for (const s of [0.3, E - 0.3]) g.box(s - 0.28, s + 0.28, 14.2, 17.4, 0, 0.09, CARVED, g.mid)
      }
      // The tower: a clock, a bell on each side and a pointed roof of slate
      const T = [-4.92, 0.06, 0.36, 5.2]
      walls(f, T, 0, TOWER, BRICK, (g, i) => {
        const E = g.long, m = E / 2; g.box(0, E, 0, 1.1, 0, 0.1, CARVED2, g.body, L.stone); g.box(0, E, TOWER - 0.45, TOWER - 0.2, 0, 0.3, CARVED); g.box(0, E, TOWER - 0.2, TOWER, -0.05, 0.5, CARVED2); if (i === 0) for (const y of [4, 8]) { g.panel(m - 0.25, m + 0.25, y, y + 1.1, 0.01, '#2d2a28'); g.box(m - 0.35, m + 0.35, y - 0.12, y, 0, 0.1, CARVED2, g.mid) }
        if (i > 1) return
        const y = 14.6; g.oval(m, y, 0.86, 0.86, 0.05, IRON, g.mid, 24); g.oval(m, y, 0.72, 0.72, 0.06, '#8c7a66', g.mid, 24); g.oval(m, y, 0.46, 0.46, 0.07, '#a18a70', g.mid, 18); for (let h = 0; h < 12; h++) { const a = (h / 12) * Math.PI * 2; g.box(m + Math.cos(a) * 0.62 - 0.05, m + Math.cos(a) * 0.62 + 0.05, y + Math.sin(a) * 0.62 - 0.06, y + Math.sin(a) * 0.62 + 0.06, 0.06, 0.08, '#e7ddc7', g.fine) } g.box(m - 0.03, m + 0.03, y, y + 0.6, 0.07, 0.09, IRON, g.mid); g.box(m, m + 0.4, y - 0.03, y + 0.03, 0.07, 0.09, IRON, g.mid)
      })
      walls(f, [T[0] + 0.25, T[1] - 0.25, T[2] + 0.25, T[3] - 0.25], TOWER, TOWER + 0.6, stone(CARVED))
      const line: P2[][] = [[Q(T[0] + 0.3, T[2] + 0.3), Q(T[1] - 0.3, T[2] + 0.3)], [Q(T[1] - 0.3, T[2] + 0.3), Q(T[1] - 0.3, T[3] - 0.3)], [Q(T[1] - 0.3, T[3] - 0.3), Q(T[0] + 0.3, T[3] - 0.3)], [Q(T[0] + 0.3, T[3] - 0.3), Q(T[0] + 0.3, T[2] + 0.3)]]
      for (const p of line) { const g = f(p, BELLS), E = g.long, m = E / 2; g.storey(0, E, TOWER + 0.6, BELLS, BRICK, [{ m, w: 1.3, y: 19.6, h: 2.6, arch: 0.65, dark: true, trim: CARVED, wide: 0.3 }]); for (const s of [0.4, E - 0.4]) g.box(s - 0.4, s + 0.4, TOWER + 0.6, BELLS - 0.5, 0, 0.06, CARVED, g.body, L.stone); g.box(0, E, BELLS - 0.5, BELLS - 0.2, 0, 0.35, CARVED); g.box(0, E, BELLS - 0.2, BELLS, -0.05, 0.6, CARVED2); g.column(m, -0.45, 20.2, 21.1, 0.42, '#5a5a4a', 0.5); g.box(m - 0.6, m + 0.6, 21.1, 21.25, -0.5, -0.38, '#4a3a2c', g.mid) }
    },
    roof: (t: Batch) => {
      const slope = (a: P2, b: P2, c: P2, d: P2, y: number, z: number, k = CLAY) => tiled(t, up(a, y), up(b, y), up(c, z), up(d, z), k), wide = 20.3, end = FAR - 4.7
      gable(t, [Q(16.8, 0.3), Q(16.8, end + 3), Q(3.6, end + 3), Q(3.6, 0.3)], NAVE, 2.5, CLAY); gable(t, [Q(0, FAR - 5.1), Q(0, FAR + 5), Q(wide - 0.1, FAR + 5), Q(wide - 0.1, FAR - 5.1)].map((_, i, l) => l[(i + 1) % 4]) as P2[], CROSSING, 2.1, CLAY, 0, BRICK.c)
      gable(t, [Q(16.4, FAR + 4.6), Q(16.4, 37.4), Q(4, 37.4), Q(4, FAR + 4.6)], 11.2, 2, CLAY, 3)
      slope(Q(wide + 0.35, 0.4), Q(wide + 0.35, end), Q(16.4, end), Q(16.4, 0.4), AISLE + 0.02, 10.4); slope(Q(-0.1, end), Q(0.3, 5.2), Q(4, 5.2), Q(4, end), AISLE + 0.02, 10.4)
      for (const b of BUTTRESS) for (const [s0, s1] of [[16.4, 19.9], [0.7, 4]]) t.quad([up(Q(s0, b - 0.62), 12.71), up(Q(s1, b - 0.62), 12.71), up(Q(s1, b + 0.62), 12.71), up(Q(s0, b + 0.62), 12.71)] as never, [0, 1, 0], { r: 0.42, g: 0.31, b: 0.21 } as never, L.plain, true)
      // The dome: eight slopes of dark tiles with rows of white ones, and a small lantern
      const n = 8, rows = 7, o = -0.21, r = (j: number) => 6.75 - (5.55 * j) / rows, y = (j: number) => 18 + 3.1 * Math.sin((j / rows) * 1.35)
      for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) for (let k = 0; k < 2; k++) { const p = (q: number, v: number): number[] => { const a = around(DOME, i, n, r(v), o), b = around(DOME, i + 1, n, r(v), o); return up([a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q], y(v)) }; tiled(t, p((k + 1) / 2, j), p(k / 2, j), p(k / 2, j + 1), p((k + 1) / 2, j + 1), (i + j + k) % 2 ? '#8c8478' : '#b9b0a0') }
      turned(t, DOME[0], DOME[1], [[1.35, 20.9], [1.35, 21.15], [0.95, 21.2], [0.95, 22.7], [1.25, 22.8], [1.2, 23], [0.75, 23.35], [0.3, 24.2], [0.24, 24.7], [0.32, 24.85], [0.03, 25.1], [0.03, 26.4]], '#a86a55', 8); cross(t, DOME, 26, 0.32)
      for (let i = 0; i < 8; i++) { const [x, z] = around(DOME, i, 8, 0.97, 0.2); turned(t, x, z, [[0.13, 21.2], [0.13, 22.7]], '#e2d3bb', 5) }
      // The pointed roof of the tower
      const c = Q(-2.43, 2.78), s: P2[] = [Q(-4.62, 0.66), Q(-0.24, 0.66), Q(-0.24, 4.9), Q(-4.62, 4.9)], ring = (k: number): P2[] => s.map(([x, z]): P2 => [c[0] + (x - c[0]) * k, c[1] + (z - c[1]) * k])
      for (const [k0, y0, k1, y1] of [[1.28, 0, 0.8, 0.75], [0.8, 0.75, 0.46, 2]]) { const a = ring(k0), b = ring(k1); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; tiled(t, up(a[i], BELLS + y0), up(a[j], BELLS + y0), up(b[j], BELLS + y1), up(b[i], BELLS + y1), SLATE) } }
      turned(t, c[0], c[1], [[1.15, BELLS + 1.9], [1.45, BELLS + 2], [1.45, BELLS + 2.75], [1.2, BELLS + 2.85], [0.72, BELLS + 3.5], [0.55, BELLS + 4.3], [0.85, BELLS + 4.4], [0.85, BELLS + 5], [0.6, BELLS + 5.1], [0.32, BELLS + 5.8], [0.18, BELLS + 6.7], ...bowl(0.26, 0.26, BELLS + 6.9, 3), [0.03, BELLS + 7.2], [0.03, BELLS + 8.9]], SLATE, 8, 0.39); cross(t, c, BELLS + 8.3, 0.5)
    } },
  { name: 'Casa Díaz Cassou', s: 221, at: [-595, -331], far: 16, h: h => (h > 9 ? ROOF : h > 6 ? F2 : F1), side: '#d9b478', bare: true, fit: true,
    fronts: [[[N0, N1], teresa], [[E0, E1], yellow]],
    footprint: ring => { // the round corner stands a little further out than the cut corner of the land registry
      const i = ring.findIndex((v, k) => k % 2 === 0 && Math.hypot(v - E1[0], ring[k + 1] - E1[1]) < 0.1), j = ring.findIndex((v, k) => k % 2 === 0 && Math.hypot(v - N0[0], ring[k + 1] - N0[1]) < 0.1)
      if (i < 0 || j !== i + 2) return ring
      const p = turn(2.5).slice(1, -1).filter(([x, z]) => x > -586.6 || z < -345.6); return [...ring.slice(0, i + 2), ...p.flat(), ...ring.slice(j)]
    },
    loose: f => bow(f),
    roof: (t: Batch) => {
      const [x, z] = HUB; turned(t, x, z, [[2.4, F1 - 0.45], [3.32, F1 - 0.3]], CREAM2, 24); turned(t, x, z, [[3.58, F2 - 0.02], [3.58, F2 + 0.03], [2.1, F2 + 0.04]], CREAM, 24)
      turned(t, x, z, [[2.05, ROOF], [2.05, ROOF + 1.65], [1.75, ROOF + 1.65], [1.75, ROOF + 1.2], [0.1, ROOF + 1.2]], CREAM, 20)
    } },
]
