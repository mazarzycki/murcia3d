import { brick, plain, stone, type Front, type Paint, type Win } from './fronts'
import type { P2 } from './granvia'
import { at, letters, shopOf, shops, type House } from './parts'
import { LAWN } from './places'
import { L } from './textures'

/**
 * The buildings around Plaza Circular: the old Zaraiche station, the post office, the church of San Francisco de Asís and the tall houses of the
 * nineteen-sixties and seventies; and what is built of stone on the square itself: the low walls around the lawns, the café and the newspaper kiosk.
 * Outlines come from the land registry, walls from the official aerial photograph, the rest was described by eye on photographs. See FACTS.md.
 */
export const CENTRE: P2 = [-198.2, -937.6]
/** From metres east and south of the fountain to the map. */
export const near = (x: number, z: number): P2 => [CENTRE[0] + x, CENTRE[1] + z]
/** Points on a circle; angles in degrees from the east over the south. */
export const arc = (r: number, a: number, b: number, step = 4): P2[] => { const n = Math.max(1, Math.round(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i): P2 => { const w = ((a + ((b - a) * i) / n) * Math.PI) / 180; return [r * Math.cos(w), r * Math.sin(w)] }) }
export const INNER = 28.2, OUTER = 56.4, WALL = 0.62
/** The lawns, the same as LAWNS in mapbuilder/redonda.py. */
export const LAWNS: P2[][] = [
  [[-2.6, -47.4], [-2.6, -56.3], ...arc(OUTER, -91, -82), [6, -51], [4.6, -47.4]],
  [[0.8, -28.2], [0.8, -44], [5.8, -44.2], [8, -50.5], ...arc(OUTER, -79, -2.6), [44.2, -2.6], [44.2, -17.5], [47.6, -17.5], [49.2, -21.4], [45.4, -24.6], [29.6, -24.4], [27.4, -21], [29, -17.5], [40.4, -17.5], [40.4, -2.6], [28.6, -2.6], ...arc(INNER, -6, -88)],
  [[27.1, 7.8], [41.4, 9], [41.4, 16.2], [33.4, 16.2], [29.4, 23.4], [47.6, 24.4], [49.6, 17.4], [47, 17.2], [47, 9.6], ...arc(OUTER, 10.6, 75.6), [12.7, 47], [11.6, 25.8], ...arc(INNER, 65, 17)],
  [[-1, 28.2], [-1, 41.6], [-7.3, 41.3], [-7.6, 34], [-11.5, 34.5], [-13.2, 43], [-13.5, 51.5], [-7.2, 51.5], [-6.6, 44.5], [1.4, 44.5], [3.4, 48], ...arc(OUTER, 86.4, 161), [-42, 15.9], [-33, 14.6], ...arc(INNER, 152, 93)],
  [[-44.5, -6.8], [-38, -7.4], [-31.5, -6.6], [-27.3, -3.6], [-26.2, 0.4], [-28.6, 3.8], [-35, 5.4], [-45.5, 7.6], [-53, 9.8], ...arc(OUTER, 170.5, 186.5)],
  [[-52.4, -7.4], [-51.2, -12], [-49.2, -18], [-46.8, -24.5], [-43.8, -30], [-40, -34.2], [-36.4, -36.4], [-33.4, -34.8], [-31.8, -37.6], [-33.2, -42.4], ...arc(OUTER, 229, 187.6)],
  [[-12.2, -45.6], [-18.7, -43.6], [-20.4, -48.4], [-32, -43.6], ...arc(OUTER, 232, 257.5)],
]
/** Sand and the terrace of the café, cut out of the lawns: only a kerb around them. */
const OPEN: P2[][] = [[[26, -26], [50, -26], [50, -16.8], [45, -16.8], [45, -3.2], [39.8, -3.2], [39.8, -16.8], [26, -16.8]], [[-15, 33], [-6, 33], [-6, 41], [0.6, 41], [0.6, 45], [-5.5, 45], [-6, 52.5], [-15, 52.5]], [[5.2, -57], [12, -57], [6.6, -43.6], [5.2, -47.6]], [[28.6, 24.6], [32.6, 15.6], [40.8, 15.6], [40.8, 10.4], [47.6, 10.4], [47.6, 16.6], [50.4, 16.6], [48.4, 25]]]
export const inside = (a: P2[], x: number, z: number) => { let on = false; for (let i = 0, j = a.length - 1; i < a.length; j = i++) if (a[i][1] > z !== a[j][1] > z && x < ((a[j][0] - a[i][0]) * (z - a[i][1])) / (a[j][1] - a[i][1]) + a[i][0]) on = !on; return on }

/** Low walls of dark stones under a coping of sandstone towards the square, kerbs everywhere else. */
function walls(f: (p: P2[], high?: number) => Front) {
  for (const l of LAWNS) {
    const turn = Math.sign(l.reduce((n, p, i) => { const q = l[(i + 1) % l.length]; return n + p[0] * q[1] - q[0] * p[1] }, 0))
    l.forEach((p, i) => {
      const q = l[(i + 1) % l.length], r = (a: P2) => Math.hypot(a[0], a[1]), long = Math.hypot(q[0] - p[0], q[1] - p[1]); if (long < 0.05) return
      const m: P2 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], rim = r(p) > OUTER - 0.5 && r(q) > OUTER - 0.5, low = rim || OPEN.some(o => inside(o, m[0], m[1])), h = low ? LAWN + 0.05 : WALL
      const g = f((turn > 0 ? [q, p] : [p, q]).map(a => near(a[0], a[1])), 1), E = g.long
      if (low) { g.box(0, E, 0, h, -0.22, 0, '#b9ac95'); return }
      g.panel(0, E, 0, h, 0, '#8f979f', L.rubble); g.back(0, E, 0, h, -0.36, '#8f979f'); g.box(-0.02, E + 0.02, h, h + 0.09, -0.41, 0.05, '#cdb48c', g.body, L.stone); g.back(0, E, h, h + 0.09, -0.41, '#b9a27c')
      if (r(p) > OUTER - 0.5) g.end(turn > 0 ? E : 0, 0, h, -0.36, 0, '#8f979f', turn > 0 ? 1 : -1, g.body, L.rubble); if (r(q) > OUTER - 0.5) g.end(turn > 0 ? 0 : E, 0, h, -0.36, 0, '#8f979f', turn > 0 ? -1 : 1, g.body, L.rubble)
    })
  }
}
/** The café behind the letters, named after the square, and its roof of cloth over the terrace. x and z from the fountain. */
export const CAFE: P2[] = [[43.2, 10.4], [46.8, 10.6], [46.6, 15.8], [43, 15.6]]
function cafe(f: (p: P2[], high?: number) => Front) {
  const D = '#3b332d', H = 2.9
  CAFE.forEach((p, i) => {
    const q = CAFE[(i + 1) % 4], g = f([q, p].map(a => near(a[0], a[1])), H), E = g.long; g.wall(0, E, 0, H, plain(D), i === 2 || i === 3 ? [{ a: 0.4, b: E - 0.4, y0: 1.05, y1: 2.3 }] : []); for (let y = 0.2; y < H - 0.3; y += 0.24) g.panel(0, E, y, y + 0.03, 0.01, '#241f1b', L.plain, g.fine)
    if (i === 2 || i === 3) { g.panel(0.4, E - 0.4, 1.05, 2.3, -0.5, '#f0c987', L.plain, g.body, 0.8); g.flat(0.4, E - 0.4, 1.05, -0.5, 0.28, '#8a6a4a'); for (let s = 0.7; s < E - 0.5; s += 0.42) g.column(s, -0.35, 1.05, 1.38, 0.06, ['#7a3b2c', '#3f6b4a', '#c9a24a'][Math.round(s * 7) % 3]) }
    g.box(-0.3, E + 0.3, H, H + 0.22, -0.1, 0.35, '#5a4d42'); g.flat(-0.3, E + 0.3, H + 0.22, -3, 0.35, '#8c8276', false, g.body)
  })
  // Cloth on posts, falling towards the tables, with the name on its edge
  const c = f([near(31.6, 20), near(47.4, 21)], 3.4), E = c.long; c.drape(0, E, 3.25, 2.55, -4.6, 0, '#d9d2c4'); for (const s of [0.1, E / 3, (2 * E) / 3, E - 0.1]) c.box(s - 0.04, s + 0.04, 0, 2.6, -0.06, 0.02, '#3a3633'); c.box(0, E, 2.2, 2.55, -0.03, 0.01, '#4a4038', c.body); letters(c, 'LA REDONDA', E / 2 - 1.55, 2.26, 0.036, 0.02, '#efe7d6'); const b = f([near(47.4, 21), near(31.6, 20)], 3.4); b.panel(0, E, 2.2, 2.55, 0.02, '#4a4038')
}
/** The green kiosk for newspapers in the south-west, with a red awning. */
export const KIOSK: P2[] = [[-46, 81.2], [-42.4, 82.8], [-43.8, 85.8], [-47.4, 84.2]]
function kiosk(f: (p: P2[], high?: number) => Front) {
  const G = '#22392f', H = 2.75
  KIOSK.forEach((p, i) => {
    const q = KIOSK[(i + 1) % 4], g = f([q, p].map(a => near(a[0], a[1])), H + 1), E = g.long, m = E / 2; g.wall(0, E, 0, H, plain(G), i % 2 ? [] : [{ a: 0.35, b: E - 0.35, y0: 0.8, y1: 2.15 }]); g.box(0, E, 0, 0.25, -0.02, 0.05, '#8c3a2e')
    if (i % 2 === 0) { g.panel(0.35, E - 0.35, 0.8, 2.15, -0.35, '#e8d9b4', L.plain, g.body, 0.85); for (let s = 0.42, j = 0; s < E - 0.6; s += 0.27, j++) for (const y of [0.86, 1.28, 1.7]) g.panel(s, s + 0.22, y, y + 0.34, -0.3, ['#c8402f', '#e9e4d6', '#2f6a9a', '#e0b23a', '#4a8a5a', '#d97aa0'][(j * 5 + Math.round(y * 9)) % 6], L.plain, g.mid); g.drape(0, E, 2.6, 2.25, 0.02, 0.95, '#b8322c') } else g.panel(0.5, E - 0.5, 0.5, 2.1, 0.03, '#d8d2c2', L.plain, g.mid)
    g.box(-0.12, E + 0.12, H, H + 0.16, -0.05, 0.16, '#2d4a3d'); g.plate([[0, H + 0.16], [E, H + 0.16], ...g.bow(m, E, H + 0.16, 0.55, 10).reverse()], 0, G, g.body); g.flat(0, E, H + 0.4, -1.6, 0.05, '#33513f', false, g.body)
  })
}

// ---------------------------------------------------------------- the old station and the post office

const CREAM = plain('#ead9a2'), CREAM2 = '#f3e8c6', CLAY = '#a86f4e', BLUE = '#868da6', FRAME = '#34423f'
/** Two floors with brick around every opening, a roof of metal over the doors and a parapet of open brickwork. n: windows, gable: with the clock. */
const station = (n: number, gable = false, wing = false) => (g: Front) => {
  const E = g.long, H = 10; if (E < 2.5) { g.wall(0, E, 0, H, CREAM); g.box(0, E, H - 0.5, H, -0.05, 0.4, CREAM2); g.box(0, E, H, H + 1.15, -0.28, 0, CLAY, g.body, L.brickwork); return }
  const ax = at(n, wing ? 0.5 : 0.3, E - (wing ? 0.5 : 0.3)), B = brick(CLAY), door = (i: number) => gable && i === Math.floor(n / 2)
  g.storey(0, E, 0, 4.45, CREAM, ax.map((m, i): Win => ({ m, w: door(i) ? 1.5 : 1.2, y: 0.03, h: 3.4, arch: 0.32, set: 0.32, frame: FRAME, clear: true, trim: B.c, wide: 0.3, deep: 0.08 })))
  ax.forEach((m, i) => { if (!door(i)) { g.panel(m - 0.56, m + 0.56, 0.03, 1.05, -0.28, '#3b4a47', L.plain, g.body); g.rail(m - 0.58, m + 0.58, 1.05, 2.9, -0.2, { k: 0, c: '#26302e' }, -0.3) } g.box(m - 0.13, m + 0.13, 3.35, 3.95, 0.05, 0.24, CREAM2, g.mid) })
  const gaps = [0, ...ax.flatMap(m => [m - 0.92, m + 0.92]), E]; for (let i = 0; i < gaps.length; i += 2) if (gaps[i + 1] - gaps[i] > 0.15) g.box(gaps[i], gaps[i + 1], 0, 0.75, -0.02, 0.12, '#8d745f', g.body, L.stone)
  for (const s of [0, E - 0.62]) g.box(s, s + 0.62, 0.75, 9.2, 0, 0.1, B.c, g.body, L.brickwork); g.box(0, E, 3.95, 4.2, 0, 0.09, B.c, g.body, L.brickwork); g.panel(0, E, 4.2, 4.75, 0.02, BLUE)
  // Upper floor: tall windows, blue fields and patterns of brick between the brackets
  g.storey(0, E, 4.45, H, CREAM, ax.map((m): Win => ({ m, w: 0.95, y: 5.85, h: 2.5, arch: 0.28, set: 0.28, frame: FRAME, clear: true, trim: B.c, wide: 0.2, deep: 0.05 }))); g.box(0, E, 5.55, 5.75, 0, 0.1, CREAM2, g.mid)
  ax.forEach((m, i) => { const w = i + 1 < n ? ax[i + 1] - m : 0; if (w > 1.8) { const c = m + w / 2, r = w / 2 - 0.9; g.panel(c - r, c + r, 8.35, 8.62, 0.012, '#8f5a3e', L.brickwork, g.mid); g.panel(c - r, c + r, 8.68, 9.2, 0.012, BLUE, L.plain, g.mid) } for (const k of [-1, 1]) g.box(m + k * 0.78 - 0.16, m + k * 0.78 + 0.16, 7.7, 8.15, 0.02, 0.15, CREAM2, g.mid); g.ring(m, 1.35, 8.05, 0.42, 0.16, 0.14, CREAM2, 0.1); g.box(m - 0.12, m + 0.12, 8.4, 9.2, 0.05, 0.3, CREAM2, g.mid) })
  for (let s = 0.35; s < E; s += E / Math.round(E / 1.05)) g.box(s - 0.1, s + 0.1, 9.05, 9.45, 0, 0.32, CREAM2, g.mid); g.box(0, E, 9.45, 9.7, -0.05, 0.42, CREAM2); g.box(0, E, 9.7, H, -0.05, 0.62, '#f7eed2')
  // The roof over the doors on black brackets
  g.flat(-0.3, E + 0.3, 4.98, 0, 2.3, '#a9b1b8', false, g.body); g.flat(-0.3, E + 0.3, 4.8, 0, 2.3, '#7d868d', true, g.body); g.box(-0.3, E + 0.3, 4.72, 5.04, 2.2, 2.34, '#8f98a0', g.body); for (let s = 0; s < E; s += 0.3) g.box(s, s + 0.14, 5.04, 5.12, 2.24, 2.36, '#aeb6bd', g.fine)
  for (let i = 0; i <= n; i++) { const s = Math.min(E - 0.2, Math.max(0.2, i === 0 ? 0.2 : i === n ? E - 0.2 : (ax[i - 1] + ax[i]) / 2)); g.box(s - 0.04, s + 0.04, 3.5, 4.8, 0.02, 0.12, '#1f2324', g.mid); for (let k = 0; k < 6; k++) g.box(s - 0.03, s + 0.03, 3.6 + k * 0.2, 3.72 + k * 0.2, 0.1, 0.35 + k * 0.32, '#1f2324', g.mid) }
  // Parapet: bricks with gaps, posts with caps
  for (const y of [H, H + 1.02]) g.box(0, E, y, y + 0.14, -0.26, 0.02, y > H ? CREAM2 : CLAY, g.body); g.back(0, E, H, H + 1.16, -0.26, CLAY); g.panel(0, E, H + 0.14, H + 1.02, -0.16, '#7c4a35'); for (let s = 0.1, j = 0; s < E - 0.1; s += 0.36, j++) for (let k = 0; k < 4; k++) if ((j + k) % 2) g.box(s, s + 0.3, H + 0.16 + k * 0.215, H + 0.36 + k * 0.215, -0.16, 0, '#b67a58', g.mid)
  for (const s of [0.36, E - 0.36]) { g.box(s - 0.36, s + 0.36, H, H + 1.6, -0.5, 0.05, B.c, g.body, L.brickwork); g.back(s - 0.36, s + 0.36, H, H + 1.6, -0.5, CLAY); g.box(s - 0.48, s + 0.48, H + 1.6, H + 1.8, -0.62, 0.17, CREAM2); g.box(s - 0.36, s + 0.36, H + 1.8, H + 2, -0.5, 0.05, CREAM2) }
  if (gable) {
    const m = E / 2, y = H + 0.1, top: P2[] = [[-3.4, 0], [-3.4, 1.35], [-2.9, 1.65], [-2.1, 1.7], [-1.75, 2.2], [-1.75, 2.9], [-0.8, 3.1], [-0.55, 4.1], [0.55, 4.1], [0.8, 3.1], [1.75, 2.9], [1.75, 2.2], [2.1, 1.7], [2.9, 1.65], [3.4, 1.35], [3.4, 0]]
    g.board([...top].reverse().map(([x, v]): P2 => [m + x, y + v]), 0.12, '#c48f6b', 0.4, L.brickwork); for (let i = 1; i + 2 < top.length; i++) { const [p, q] = [top[i], top[i + 1]]; g.board([[m + q[0], y + q[1]], [m + p[0], y + p[1]], [m + p[0], y + p[1] + 0.2], [m + q[0], y + q[1] + 0.2]].reverse() as P2[], 0.24, CREAM2, 0.6) }
    g.oval(m, y + 1.75, 0.78, 0.78, 0.2, CREAM2, g.body, 24); g.oval(m, y + 1.75, 0.62, 0.62, 0.22, '#f6f4ea', g.body, 24); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; g.oval(m + Math.cos(a) * 0.5, y + 1.75 + Math.sin(a) * 0.5, 0.045, 0.045, 0.23, '#2a2a2a', g.mid, 6) } g.box(m - 0.02, m + 0.02, y + 1.75, y + 2.2, 0.22, 0.245, '#1d1d1d', g.mid); g.box(m, m + 0.3, y + 1.73, y + 1.77, 0.22, 0.245, '#1d1d1d', g.mid)
    for (const x of [-1.75, 1.75]) { g.box(m + x - 0.26, m + x + 0.26, y + 2.2, y + 3.4, -0.3, 0.2, '#c48f6b', g.body, L.brickwork); g.box(m + x - 0.34, m + x + 0.34, y + 3.4, y + 3.6, -0.38, 0.28, CREAM2) } g.box(m - 0.7, m + 0.7, y + 4.1, y + 4.35, -0.35, 0.3, CREAM2)
  }
}
/** Bands of silver metal and dark glass behind thin slats. */
const post = (H: number, two = false) => (g: Front) => {
  const E = g.long, floors = Math.round(H / 3.4), high = H / floors, S = '#c3c9cd'
  for (let f = 0; f < floors; f++) { const y = f * high, glass = f === 0 ? high - 0.75 : high * 0.52; g.panel(0, E, y, y + (f ? 0.7 : 0.12), 0.06, S); if (E > 1.2) g.glass(0.1, E - 0.1, y + (f ? 0.7 : 0.12), y + (f ? 0.7 : 0.12) + glass, 0, '#59636a', Math.max(1, Math.round(E / 1.5)), true); else g.panel(0, E, y, y + high, 0, '#6b767d'); g.panel(0, E, y + (f ? 0.7 : 0.12) + glass, y + high, 0.06, S); g.box(0, E, y + high - 0.14, y + high, 0, 0.32, '#aab1b6')
    if (f && E > 1.2) for (let v = 0.9; v < glass + 0.5; v += 0.32) g.box(0.05, E - 0.05, y + v, y + v + 0.07, 0.12, 0.26, '#8e979c', g.mid) }
  g.box(0, E, H, H + 0.5, -0.2, 0.08, S); g.back(0, E, H, H + 0.5, -0.2, S); if (two) { g.box(E * 0.2, E * 0.8, 3.0, 3.5, 0.06, 1.6, '#e3e6e8'); g.panel(E * 0.25, E * 0.75, 3.1, 3.4, 1.61, '#f2c21a') }
}

// ---------------------------------------------------------------- the church between the towers

function church(g: Front) {
  const E = g.long, first = E < 8, OL = '#8b8646', PAN = plain('#d8d3c0'), M = '#8f9ba6'; g.storey(0, E, 0, 3.6, stone(M), [{ m: E / 2, w: E * 0.62, y: 0.02, h: 2.75, set: 0.8, frame: '#3f5668', clear: true, many: 4 }]); g.box(0, E, 2.95, 3.6, -0.02, 0.18, '#7f8b95', g.body, L.stone); if (first) letters(g, 'IGLESIA', E / 2 - 1.2, 3.12, 0.05, 0.19, '#e9e4d0'); else letters(g, 'DE SAN FRANCISCO DE ASIS', 0.9, 3.12, 0.046, 0.19, '#e9e4d0')
  g.wall(0, E, 3.6, 7.2, PAN); g.panel(0, E, 5, 6.55, 0.02, '#7c4433', L.brickwork); for (const m of at(2, 0.4, E - 0.4)) { g.glass(m - 1.35, m + 1.35, 5.15, 6.4, 0.04, OL, 2, true); g.rail(m - 1.4, m + 1.4, 5.1, 6.45, 0.3, { k: 0, c: OL }, 0.05); g.box(m - 1.3, m + 1.3, 3.8, 4.85, 0, 0.16, '#e2ddcb', g.body); }
  g.panel(E / 2 - 0.42, E / 2 + 0.42, 3.8, 5, 0.05, '#e6cf8a', L.plain, g.mid); g.oval(E / 2, 4.5, 0.16, 0.3, 0.06, '#8a5a3a', g.mid, 8, 0.1)
  // Painted tiles below the roof
  g.box(0, E, 6.6, 7.8, -0.2, 0.1, '#ece6d6'); g.back(0, E, 6.6, 7.8, -0.2, '#cfc8b6'); const n = Math.round(E / 0.55); for (let i = 0; i < n; i++) { const s = ((i + 0.5) * E) / n; g.oval(s, 7.18 + Math.sin(i * 1.7) * 0.22, 0.2 + (i % 3) * 0.05, 0.13 + (i % 2) * 0.07, 0.11, ['#d9b25a', '#c9956a', '#e4c98a', '#b8a4a0'][i % 4], g.mid, 9, 0.2) }
}

// ---------------------------------------------------------------- tall houses

/** One upright row of a front. w: how wide, compared with the others. */
interface Row { k: 'pair' | 'win' | 'wide' | 'strip' | 'log' | 'bay' | 'band' | 'wall' | 'blue'; w: number; p?: Paint; c?: string; q?: string }
interface Look { p: Paint; trim: string; line?: string; high?: number; rail?: string; cloth?: string[]; shop: boolean; pillar?: Paint; ledge?: string; base?: number; mezz?: Paint }
/** Kinds of shops without tables outside. Every front gets eight numbers of its own, so that no name comes twice around the square. */
const TRADES = [0, 12, 5, 7, 2, 15, 23, 9, 13, 20, 4, 26, 8, 1, 22, 14, 3, 24, 6, 19, 25, 27]
let turn = 0
const shopAt = (i: number) => shopOf(TRADES[i % TRADES.length], (Math.floor(i / TRADES.length) * 5 + 3) % 12)
/** A block of flats from its rows: windows, loggias and glazed bays, floor by floor, with shops below. */
const tower = (H: number, rows: Row[], o: Look) => { const first = turn; if (o.shop) turn += 8; return (g: Front) => {
  const E = g.long, G = o.base ?? 4.1, n = Math.round((H - G) / 3.1), high = (H - G) / n, all = rows.reduce((s, r) => s + r.w, 0), W = '#eceeee', R = o.rail ?? '#d5d8d9'
  if (o.shop && E > 3) shops(g, 0, E, G - 0.35, Array.from({ length: Math.min(8, Math.max(1, Math.round(E / 5))) }, (_, i) => shopAt(first + i)), o.pillar ?? o.p, o.ledge ?? '#ddd6c8'); else g.wall(0, E, 0, G, o.pillar ?? o.p)
  g.panel(0, E, G - 0.35, G, 0, (o.pillar ?? o.p).c, (o.pillar ?? o.p).m ? L.stone : L.plain)
  let a = 0
  for (const r of rows) {
    const b = a + (r.w / all) * E, m = (a + b) / 2, w = b - a, p = r.p ?? o.p, sheet = p.m === 'brick' ? L.brickwork : p.m ? L.stone : L.plain
    if (r.k === 'bay') g.bay(a + 0.06, b - 0.06, Array.from({ length: n + 1 }, (_, f) => G + f * high), 0.75, { c: r.c ?? W, glass: '#dfe4e7', n: Math.max(2, Math.round(w / 1.25)), low: 0.95, rail: R })
    for (let f = 0; f < n; f++) {
      const y = G + f * high, q = f === 0 && o.mezz ? o.mezz : p
      if (r.k === 'wall') g.wall(a, b, y, y + high, q)
      else if (r.k === 'win' || r.k === 'wide') g.storey(a, b, y, y + high, q, [{ m, w: Math.min(r.k === 'wide' ? 2.5 : 1.25, w - 0.3), y: y + 0.95, h: 1.4, set: 0.16, trim: o.trim, wide: 0.08, deep: 0.03, frame: '#eef0f0', many: r.k === 'wide' ? 2 : 1, cloth: o.cloth && g.dice() < 0.22 ? o.cloth[Math.floor(g.dice() * o.cloth.length)] : undefined }])
      else if (r.k === 'pair') { const v = Math.min(1.15, w * 0.3), s = w * 0.27; g.storey(a, b, y, y + high, q, [-s, s].map((e): Win => ({ m: m + e, w: v, y: y + 0.95, h: 1.4, set: 0.16, frame: '#eef0f0', trim: '#e9e6de', wide: 0.05, deep: 0.02 }))); g.panel(m - s + v / 2 + 0.06, m + s - v / 2 - 0.06, y + 0.92, y + 2.38, 0.012, r.c ?? '#4b3c34', L.plain, g.mid) }
      else if (r.k === 'strip') { g.panel(a, b, y, y + 0.95, 0, r.c ?? '#735748'); g.glass(a, b, y + 0.95, y + 2.35, -0.1, '#eef0f0', 1); g.flat(a, b, y + 0.95, -0.1, 0, W); g.panel(a, b, y + 2.35, y + high, 0, r.c ?? '#735748') }
      else if (r.k === 'blue') { const e = w * 0.22; g.wall(a, a + e, y, y + high, q, [], 0.2); g.wall(b - e, b, y, y + high, q, [], 0.2); g.end(a + e, y, y + high, 0, 0.2, q.c, 1); g.end(b - e, y, y + high, 0, 0.2, q.c, -1); g.panel(a + e, b - e, y, y + 0.55, 0, '#e4e2d8'); g.panel(a + e, b - e, y + 0.55, y + 0.9, 0.02, r.c ?? '#3657a6'); g.glass(a + e, b - e, y + 0.9, y + 2.4, -0.08, '#f1f2f0', 2); g.panel(a + e, b - e, y + 2.4, y + 2.62, 0.05, r.c ?? '#3657a6', L.plain, g.mid); g.panel(a + e, b - e, y + 2.62, y + high, 0, '#e4e2d8') }
      else if (r.k === 'band') { // a white parapet all along, glass or blinds above it
        g.box(a, b, y - 0.1, y + 1.02, 0, 0.62, r.c ?? '#e9e6dc'); g.end(a, y + 1.02, y + high - 0.1, -0.4, 0.55, '#9aa2a6', -1); if (g.dice() < 0.62) g.glass(a + 0.05, b - 0.05, y + 1.02, y + high - 0.1, 0.5, '#e8ebec', Math.max(2, Math.round(w / 1.4))); else { g.panel(a, b, y + 1.02, y + high - 0.1, -0.5, r.q ?? '#7a5245', L.plain, g.body, 0.7); g.glass(m - w * 0.3, m + w * 0.3, y + 1.02, y + 2.3, -0.48, '#e8ebec', 2); g.flat(a, b, y + high - 0.1, -0.5, 0.6, '#cfccc2', true, g.body, L.plain, 0.7) } }
      else if (r.k === 'log') { // a loggia: some are open, others were closed with glass
        const deep = r.c ?? W, open = g.dice() < 0.5; g.box(a, b, y - 0.1, y + 0.1, -0.02, 0.55, o.line ?? W); g.panel(a, a + 0.12, y, y + high, 0, q.c, sheet); g.panel(b - 0.12, b, y, y + high, 0, q.c, sheet)
        if (open) { g.panel(a + 0.12, b - 0.12, y, y + high, -1.25, r.q ?? '#a08a78', L.plain, g.body, 0.62); g.glass(a + w * 0.18, b - w * 0.18, y + 0.1, y + 2.3, -1.2, '#e8ebec', 2); g.flat(a, b, y + high - 0.1, -1.25, 0, '#c9c2b4', true, g.body, L.plain, 0.6); g.end(a + 0.12, y, y + high, -1.25, 0, q.c, 1, g.mid, sheet, 0.7); g.end(b - 0.12, y, y + high, -1.25, 0, q.c, -1, g.mid, sheet, 0.7); if (o.cloth && g.dice() < 0.35) g.drape(a + 0.1, b - 0.1, y + 2.75, y + 2, 0.02, 0.85, o.cloth[Math.floor(g.dice() * o.cloth.length)]) }
        else { g.glass(a + 0.12, b - 0.12, y + 0.95, y + high - 0.1, 0.02, '#eef0f1', Math.max(2, Math.round(w / 1.3))) }
        g.box(a + 0.05, b - 0.05, y + 0.1, y + (r.p === undefined && deep === W ? 0.45 : 0.98), 0.38, 0.52, deep, g.body); if (deep === W) g.rail(a + 0.05, b - 0.05, y + 0.45, y + 1.05, 0.5, { k: 0, c: R }, 0) }
    }
    a = b
  }
  if (o.line) for (let f = 0; f <= n; f++) g.box(0, E, G + f * high - 0.11, G + f * high + 0.11, -0.02, 0.1, o.line, g.mid)
  g.box(0, E, H - 0.12, H + 0.75, -0.28, 0.12, o.line ?? o.trim); g.back(0, E, H, H + 0.75, -0.28, o.trim)
} }
/** White beams on posts over the roof terrace. */
const pergola = (H: number, draw: (g: Front) => void, c = '#e9e6de') => (g: Front) => { draw(g); const E = g.long; for (let s = 0.3; s < E; s += Math.max(2, E / Math.round(E / 2.6))) { g.box(s - 0.12, s + 0.12, H + 0.75, H + 2.7, -0.3, -0.06, c, g.body); g.back(s - 0.12, s + 0.12, H + 0.75, H + 2.7, -0.3, c); g.box(s - 0.1, s + 0.1, H + 2.45, H + 2.7, -3.2, 0.25, c, g.mid) } for (const d of [-0.1, -1.6, -3]) { g.box(0, E, H + 2.7, H + 2.92, d - 0.12, d + 0.12, c, g.body); g.back(0, E, H + 2.7, H + 2.92, d - 0.12, c) } }
const row = (s: string, map: Record<string, Row>): Row[] => [...s].map(c => map[c])

const YELLOW = brick('#d3b98e'), RED = '#a8433b', GREENS = ['#2f8a63', '#2b7d5a', '#d9d4c4'], SAND = ['#c9b79a', '#b5a088', '#2f7d5e']
const K = { yellow: { p: YELLOW, trim: '#d8c39a', line: RED, shop: true, pillar: stone('#cbb58d') } as Look,
  cream: { p: plain('#e8e2d0'), trim: '#efeadb', shop: true, pillar: stone('#d9d0b8'), cloth: SAND } as Look,
  dark: { p: brick('#8d5140'), trim: '#e8e4d8', shop: true, pillar: stone('#cfc6b2') } as Look }
const TW: Record<string, Row> = { b: { k: 'bay', w: 4.1 }, p: { k: 'pair', w: 3.4 }, w: { k: 'win', w: 2.4 }, l: { k: 'log', w: 3.8 }, s: { k: 'strip', w: 1.5 }, x: { k: 'wall', w: 1.4 }, W: { k: 'wide', w: 3.4 }, n: { k: 'band', w: 4.4 }, u: { k: 'blue', w: 3 } }
/** Yellow brick or cream panels in columns, with brown between the windows: three houses like brothers. */
const brothers = (H: number, p: Paint, brown: string, cols: string, edge = '#756052') => tower(H, row(cols, { ...TW, s: { k: 'strip', w: 1.45, c: brown }, x: { k: 'wall', w: 1.5 }, l: { k: 'log', w: 4.4, c: brown, q: '#7c6658' } }), { p, trim: '#6d584b', line: edge, shop: true, pillar: stone('#b9a68c'), cloth: ['#a08c7c', '#1f7a63', '#b7a898'] })
const R1 = brick('#c4694a'), R2 = brick('#a85a47'), R3 = brick('#b46f5e')

export const CIRCULAR: House[] = [
  { name: 'old Zaraiche station', s: 5, at: near(-72, -88), far: 14, h: () => 10, side: '#e2d09a', bare: true,
    fronts: [[[[-284.7, -1020.65], [-277.89, -1012.42]], station(3)], [[[-277.89, -1012.42], [-272.96, -1016.5]], station(2, false, true)], [[[-272.96, -1016.5], [-271.96, -1015.27]], station(1)], [[[-271.96, -1015.27], [-260.33, -1024.92]], station(5, true)], [[[-260.33, -1024.92], [-261.33, -1026.12]], station(1)], [[[-261.33, -1026.12], [-256.7, -1029.92]], station(2, false, true)], [[[-256.7, -1029.92], [-263.56, -1038.2]], station(3)]],
    loose: f => { walls(f); cafe(f); kiosk(f) } },
  { name: 'post office', s: 171, at: near(-106, -40), far: 30, side: '#b4babe', bare: true,
    fronts: [[[[-310.45, -949.16], [-300.6, -951.91]], post(4.1)], [[[-300.6, -951.91], [-303.2, -961.47]], post(4.1)], [[[-298.79, -962.7], [-301.43, -972.01]], post(10.3)], [[[-301.43, -972.01], [-296.99, -973.24]], post(10.3)], [[[-296.99, -973.24], [-299.63, -982.61]], post(10.3, true)], [[[-299.63, -982.61], [-294.75, -983.98]], post(10.3)], [[[-294.75, -983.98], [-297.26, -993.13]], post(10.3)], [[[-297.26, -993.13], [-292.56, -994.46]], post(4.1)], [[[-292.56, -994.46], [-295.9, -1006.59]], post(4.1)]] },
  { name: 'church of San Francisco de Asís', s: 244, at: near(9, -106), far: 9, side: '#d3cdbb', bare: true, fronts: [[[[-196.22, -1038.01], [-189.1, -1037.58]], church], [[[-189.1, -1037.58], [-180.51, -1036.34]], church]] },
  { name: 'brick tower beside the church', s: 244, at: near(-12, -109), far: 14, side: '#cdbba9',
    fronts: [[[[-221.52, -1059.29], [-221.21, -1038]], tower(38.2, row('wlwwlww', TW), K.dark)], [[[-221.21, -1038], [-218.83, -1036.01]], tower(38.2, row('w', TW), K.dark)], [[[-218.83, -1036.01], [-210.2, -1037.38], [-203.18, -1037.94], [-196.22, -1038.01]], tower(38.2, row('wlwlwwl', TW), { ...K.dark, cloth: GREENS })]] },
  { name: 'red brick in the north', s: 107, at: near(33, -101), far: 16, side: '#c9b29f', fronts: [[[[-180.51, -1036.34], [-175.21, -1035.26], [-168.42, -1033.39], [-161.79, -1031.02], [-155.32, -1028.22], [-149.37, -1025.14]], tower(32, row('wlwwlwwlwwlw', TW), { ...K.dark, p: brick('#9c5a48'), cloth: SAND })]] },
  { name: 'beige house in the north', s: 147, at: near(58, -90), far: 16, side: '#cbbca2', fronts: [[[[-149.37, -1025.14], [-143.06, -1021.31], [-137.33, -1017.21], [-134.3, -1014.72]], tower(28.9, row('wwblwbw', TW), { ...K.cream, p: plain('#cfc0a3'), trim: '#e2d8c2' })]] },
  { name: 'red and white house', s: 142, at: near(80, -75), far: 20, side: '#c9beb0', fronts: [[[[-134.3, -1014.72], [-131.88, -1012.74], [-126.61, -1007.71], [-122.01, -1002.69], [-117.03, -996.32]], tower(32, [...row('wl', TW), { k: 'strip', w: 1.8, c: '#a8473c' }, { k: 'wall', w: 1.2, p: plain('#e6e4df') }, { k: 'strip', w: 1.8, c: '#a8473c' }, ...row('lw', TW), { k: 'strip', w: 1.8, c: '#a8473c' }, { k: 'wall', w: 1.2, p: plain('#e6e4df') }], { ...K.cream, p: plain('#dedbd2'), line: '#6b6661' })]] },
  { name: 'yellow brick with brown', s: 78, at: near(94, -58), far: 18, side: '#c2ab88', fronts: [[[[-117.03, -996.32], [-113.64, -991.38], [-111.85, -988.35]], brothers(35.1, YELLOW, '#735748', 'sxlx')], [[[-111.85, -988.35], [-110.01, -985.22]], brothers(38.2, YELLOW, '#735748', 'xs')]] },
  { name: 'cream panels with brown', s: 185, at: near(101, -45), far: 16, side: '#c9bda4', fronts: [[[[-110.01, -985.22], [-108.17, -981.55]], brothers(38.2, plain('#d5cab0'), '#a18a7c', 'xsx', '#8f7b6d')], [[[-108.17, -981.55], [-105.95, -976.7]], brothers(35.1, plain('#d5cab0'), '#a18a7c', 'l', '#8f7b6d')], [[[-105.95, -976.7], [-104.39, -972.94]], brothers(38.2, plain('#d5cab0'), '#a18a7c', 'xsx', '#8f7b6d')]] },
  { name: 'yellow brick with dark brown', s: 253, at: near(104, -33), far: 14, side: '#c2ab88', fronts: [[[[-104.39, -972.94], [-102.43, -967.16]], brothers(38.2, YELLOW, '#6c5448', 'sxl')], [[[-102.43, -967.16], [-100.64, -960.66]], brothers(35.1, YELLOW, '#6c5448', 'lxs')]] },
  { name: 'orange brick at Ronda de Levante', s: 33, at: near(112, -20), far: 22, side: '#cfb8a3',
    fronts: [[[[-100.64, -960.66], [-98.93, -952.08]], tower(32, row('bwwb', { ...TW, b: { k: 'bay', w: 2.4 }, w: { k: 'win', w: 2 } }), { p: R1, trim: '#f0eeea', line: '#efece6', shop: true, pillar: stone('#d8cdb8'), mezz: stone('#d8cdb8'), rail: '#e6e8e8' })], [[[-98.93, -952.08], [-95.41, -948.34]], tower(32, row('Wb', { ...TW, b: { k: 'bay', w: 2.2 } }), { p: R1, trim: '#f0eeea', line: '#efece6', shop: true, pillar: stone('#d8cdb8'), mezz: stone('#d8cdb8') })],
      [[[-95.41, -948.34], [-70.48, -946.49]], tower(32, row('wwlwwlwwb', { ...TW, b: { k: 'bay', w: 2.2 }, w: { k: 'win', w: 2 }, l: { k: 'log', w: 4.4 } }), { p: R1, trim: '#f0eeea', line: '#efece6', shop: true, pillar: stone('#d8cdb8'), mezz: stone('#d8cdb8'), cloth: GREENS })]] },
  { name: 'round brick corner at Ronda de Levante', s: 89, at: near(106, 36), far: 18, side: '#cbb5a1',
    fronts: [[[[-81.13, -904.72], [-81.04, -906.61], [-81.7, -907.08]], tower(25.8, row('w', TW), { p: R2, trim: '#ece4d4', shop: false })], [[[-81.7, -907.08], [-97.78, -908.45]], tower(25.8, row('WlwWlw', TW), { p: R2, trim: '#ece4d4', shop: true, pillar: R2, ledge: '#d9c49e' })], [[[-97.78, -908.45], [-103.09, -905.5], [-106.03, -898.41]], tower(25.8, row('WlWw', TW), { p: R2, trim: '#ece4d4', shop: true, pillar: R2, ledge: '#d9c49e', cloth: GREENS })]] },
  { name: 'long brick house with a pergola', s: 176, at: near(94, 58), far: 24, side: '#cbb5a1', fronts: [[[[-106.03, -898.41], [-110.34, -889.15], [-113.18, -884.54], [-117.04, -878.62], [-123.4, -870.75]], pergola(25.8, tower(25.8, row('lwwllwwllwwl', { ...TW, l: { k: 'log', w: 3.4, c: '#b0654f', q: '#8a5546' }, w: { k: 'win', w: 2.1 } }), { p: R2, trim: '#e3d7c4', shop: true, pillar: R2, cloth: GREENS }))]] },
  { name: 'brick with white balconies', s: 104, at: near(66, 84), far: 20, side: '#cdb9a6', fronts: [[[[-123.4, -870.75], [-130.77, -863.13], [-136.13, -858.63], [-146.55, -851.26]], pergola(28.9, tower(28.9, row('lwlwwlwlw', TW), { p: R2, trim: '#ece6da', shop: true, pillar: stone('#cbbda6'), cloth: SAND }), '#b08a7a')]] },
  { name: 'round corner at Alfonso X', s: 117, at: near(47, 101), far: 18, side: '#cfbfae', fronts: [[[[-146.55, -851.26], [-162.85, -843.37], [-166.58, -836.89], [-163.56, -819.81]], pergola(25.8, tower(25.8, row('wwlwwlwllww', { ...TW, l: { k: 'log', w: 3.2 }, w: { k: 'win', w: 2.1 } }), { p: R3, trim: '#ece6da', mezz: brick('#c17a4e'), shop: true, pillar: brick('#c17a4e'), cloth: GREENS }))]] },
  { name: 'yellow brick between two avenues', s: 72, at: near(-12, 105), far: 20, side: '#d1b88e',
    fronts: [[[[-195.08, -825.07], [-196.83, -837.57]], tower(28.9, row('wblw', TW), K.yellow)], [[[-196.83, -837.57], [-206.95, -837.93], [-215.45, -839.05], [-222.89, -840.77]], tower(28.9, row('bpbpbpb', TW), K.yellow)], [[[-222.89, -840.77], [-227.99, -826.65]], tower(28.9, row('wlwbw', TW), K.yellow)]] },
  { name: 'cream house with blue blinds', s: 84, at: near(-55, 94), far: 18, side: '#dcd5c2', fronts: [[[[-246.94, -833.09], [-243.19, -843.19], [-245.22, -848.98]], tower(35.1, row('nwnn', { ...TW, n: { k: 'band', w: 4, c: '#ebe5d2' } }), K.cream)], [[[-245.22, -848.98], [-249.23, -850.92], [-252.79, -853.23], [-259.74, -858.38]], tower(35.1, row('uuuuuu', TW), { ...K.cream, p: plain('#e9e8da') })]] },
  { name: 'cream house with white bays', s: 45, at: near(-72, 77), far: 18, side: '#dcd5c2', fronts: [[[[-259.74, -858.38], [-261.51, -859.69], [-267.7, -865.37], [-273.38, -871.42], [-275.6, -874.29]], tower(35.1, row('wbwlwbw', TW), K.cream)]] },
  { name: 'white bands between brick', s: 43, at: near(-92, 60), far: 18, side: '#cab7a5', fronts: [[[[-275.6, -874.29], [-282.35, -883.69], [-285.72, -889.13]], tower(38.2, row('xnxnxn', { ...TW, x: { k: 'wall', w: 1.1 }, n: { k: 'band', w: 4.6 } }), { ...K.dark, p: brick('#93503f') })], [[[-285.72, -889.13], [-288.47, -890.23], [-305.05, -885.52]], tower(38.2, row('nxnxnxn', { ...TW, x: { k: 'wall', w: 1.1 }, n: { k: 'band', w: 4 } }), { ...K.dark, p: brick('#93503f') })]] },
]
