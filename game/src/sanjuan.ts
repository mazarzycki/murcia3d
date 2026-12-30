import type { Batch } from './chunk'
import type { Collision } from './collision'
import { brick, plain, stone, type Front, type Win } from './fronts'
import { colour as tone, type P2 } from './granvia'
import { bowl, figure, pyramid, tiled, turned, type House } from './parts'
import { setBack } from './recess'
import { L } from './textures'

/**
 * San Juan de Dios: the front of red sandstone between cream and brick panels, two towers with roofs of blue and white tiles, the round church
 * behind them under a blue dome, the gate beside it and the brick offices of the regional government around it. Outlines come from the land
 * registry, the places of towers and dome from the official aerial photograph; heights were measured on photographs. See FACTS.md.
 */
const RED = '#c98a62', RED2 = '#b4754f', CREAM = plain('#efd8ae'), PINK = '#cf9a78', OLD = brick('#cda07a'), IRON = '#26282a', DARK = '#2a211c', BLUE = '#6377ac'
type K = 1 | -1
/** Corner of the front in the east. s runs along the front to the west, d into the church. */
const E0: P2 = [41.57, 51.15], P = (s: number, d: number): P2 => [E0[0] - 0.9143 * s + 0.4054 * d, E0[1] + 0.4054 * s + 0.9143 * d]
const M = 11, HALF = 8.6, LOW = 9.5, MID = 17.3, TOP = 22.1, DEPTH = 4.1, A = HALF - DEPTH
/** The wall that closes the lane to the seminary, with the gate. */
export const JUAN_LAMPS: P2[] = [[14.6, 50.6], [34.4, 42.6], [47.6, 37.4]]
export const JUAN_GATE: [P2, P2] = [P(19.6, 0), P(26.3, 0)], JUAN_FENCE: [P2, P2] = [[45.31, 50.01], [42, 51.9]]

/** Rows of cut stone between two lines. */
function blocks(g: Front, a: number, b: number, y0: number, y1: number, d: number, high = 0.62) {
  g.panel(a, b, y0, y1, d, RED, L.stone, g.body); let j = 0
  for (let y = y0; y < y1 - 0.1; y += high, j++) { g.panel(a, b, y, y + 0.045, d + 0.006, '#8f5a40', L.plain, g.mid); for (let s = a + (j % 2 ? 0.45 : 0.9); s < b - 0.12; s += 0.95) g.panel(s, s + 0.035, y, Math.min(y1, y + high), d + 0.006, '#8f5a40', L.plain, g.fine) }
}
/** Brick with round corners set into a cream field. */
function inset(g: Front, m: number, w: number, y0: number, y1: number, d: number) {
  const r = 0.26, p: P2[] = []; for (const [x, y, a] of [[m + w - r, y1 - r, 0], [m - w + r, y1 - r, 1], [m - w + r, y0 + r, 2], [m + w - r, y0 + r, 3]]) for (let i = 0; i <= 3; i++) { const b = ((a + i / 3) * Math.PI) / 2; p.push([x + Math.cos(b) * r, y + Math.sin(b) * r]) }
  g.plate(p, d, OLD.c, g.body, 0, L.brickwork); for (let i = 0; i < p.length; i++) { const [a, b] = [p[i], p[(i + 1) % p.length]]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.3) continue } g.box(m - w - 0.05, m + w + 0.05, y0 - 0.05, y0, d - 0.02, d + 0.04, PINK, g.fine)
}
const steps = (g: Front, a: number, b: number, y: number, d: number, h = 0.62) => { g.box(a, b, y, y + h * 0.3, -0.05, d + 0.12, RED); g.box(a, b, y + h * 0.3, y + h * 0.62, -0.05, d + 0.3, RED2); g.box(a, b, y + h * 0.62, y + h, -0.05, d + 0.52, RED); for (let s = a + 0.3; s < b - 0.2; s += 0.72) g.box(s, s + 0.26, y + h * 0.18, y + h * 0.6, d, d + 0.42, RED2, g.mid) }

function front(g: Front) {
  const m = M, both = (f: (k: K) => void) => { f(-1); f(1) }, sp = (k: number, a: number, b: number): [number, number] => (k > 0 ? [m + a, m + b] : [m - b, m - a])
  // The low brick bay in the east
  bay(g, 0, m - HALF, 6.3)
  // Lower storey: cut stone, cream fields with brick, and the portal
  g.wall(m - HALF, m + HALF, 0, LOW, stone(RED), [{ a: m - 1.45, b: m + 1.45, y0: 0.45, y1: 6 }]); g.box(m - HALF - 0.03, m + HALF + 0.03, 0, 1.25, -0.02, 0.1, '#cda88b', g.body, L.rubble)
  both(k => { const [a, b] = sp(k, 4.55, 5.35), [c, d] = sp(k, 7.7, HALF), [e, f] = sp(k, 5.35, 7.7), x = (e + f) / 2; blocks(g, a, b, 1.25, 8.9, 0.09); blocks(g, c, d, 1.25, 8.9, 0.09); g.box(e, f, 1.35, 8.1, 0, 0.05, CREAM.c); inset(g, x, 0.86, 1.75, 4.1, 0.06); inset(g, x, 0.86, 5.5, 7.65, 0.06); if (k > 0) { g.box(x - 0.6, x + 0.6, 4.4, 5.2, 0.05, 0.13, '#d9d0bd', g.mid); for (let i = 0; i < 4; i++) g.panel(x - 0.5, x + 0.5, 4.54 + i * 0.15, 4.58 + i * 0.15, 0.135, '#8f8778', L.plain, g.fine) } g.end(m + k * HALF, 0, LOW, -0.05, 0.09, RED, k, g.body, L.stone); g.lantern(m + k * (HALF - 0.5), 3.4, 0.1) })
  g.box(m - HALF, m + HALF, 8.1, 8.9, 0, 0.12, RED, g.body, L.stone); for (let s = m - HALF + 0.1; s < m + HALF - 0.1; s += 0.3) if (Math.abs(s - m) > 1.6) g.box(s, s + 0.13, 8.42, 8.56, 0.1, 0.22, RED2, g.fine)
  // Door with steps
  for (let i = 0; i < 3; i++) g.step(m - 2.5 + i * 0.18, m + 2.5 - i * 0.18, i * 0.15, 0.15 + i * 0.15, 1.55 - i * 0.36, '#c39a6d')
  g.panel(m - 1.45, m + 1.45, 0.45, 6, -0.5, '#2f3431', L.plain, g.body); g.panel(m - 0.02, m + 0.02, 0.45, 6, -0.49, '#161a18', L.plain, g.mid); for (const k of [-1, 1]) { g.end(m + k * 1.45, 0.45, 6, -0.5, 0, RED2, (-k) as K, g.body, L.stone); for (let i = 0; i < 4; i++) g.box(m + k * 0.74 - 0.55, m + k * 0.74 + 0.55, 0.7 + i * 1.33, 1.85 + i * 1.33, -0.5, -0.46, '#39403c', g.mid) } g.flat(m - 1.45, m + 1.45, 6, -0.5, 0, RED2, true, g.body)
  both(k => { const [a, b] = sp(k, 1.45, 1.78); g.box(a, b, 0.45, 6, 0, 0.24, RED); const [c, d] = sp(k, 1.35, 1.95); g.box(c, d, 5.75, 6.3, 0, 0.3, RED2, g.mid) }); g.box(m - 1.95, m + 1.95, 6, 6.35, 0, 0.32, RED); g.box(m - 1.5, m + 1.5, 6.35, 6.5, 0, 0.24, RED2, g.mid)
  // Pillars in two layers on both sides, on grey stone, with a cornice that comes forward over them
  both(k => {
    for (const [a, b, d] of [[1.95, 4.55, 0.36], [2.35, 3.95, 0.72]]) { const [p, q] = sp(k, a, b); g.box(p - 0.06, q + 0.06, 0, 1.5, 0, d + 0.12, '#a2968a', g.body, L.stone); g.box(p, q, 1.5, 7.75, 0, d, RED, g.body, L.stone); g.box(p - 0.07, q + 0.07, 1.5, 1.95, 0, d + 0.1, RED2, g.mid); for (const y of [7.35, 7.6]) g.box(p - 0.06, q + 0.06, y, y + 0.14, 0, d + 0.1, RED2, g.mid); g.box(p - 0.02, q + 0.02, 7.75, 8.9, 0, d + 0.03, RED, g.body, L.stone); steps(g, p - 0.12, q + 0.12, 8.88, d) }
    const [p, q] = sp(k, 2.62, 3.68); g.panel(p, q, 2.4, 7.05, 0.725, '#a9694a', L.plain, g.mid); g.panel(p + 0.09, q - 0.09, 2.5, 6.95, 0.73, RED, L.stone, g.mid)
    const [c, d] = sp(k, 4.5, HALF + 0.35); steps(g, c, d, 8.88, 0.1); const [e, f] = sp(k, 1.2, 2.4); steps(g, e, f, 8.7, 0.3, 0.5)
    // Stone feet with urns on the cornice
    const [r, t] = sp(k, 2.2, 4.1); g.box(r, t, LOW, 10.55, -0.4, 0.42, PINK, g.body, L.stone); g.box(r - 0.1, t + 0.1, 10.55, 10.75, -0.45, 0.55, RED); g.vase(m + k * 2.75, 10.75, 0.24, 0.05, RED2); g.vase(m + k * 3.55, 10.75, 0.24, 0.05, RED2)
  })
  // The saint in an oval frame
  g.oval(m, 8.1, 1.12, 1.5, 0.3, '#5d5650', g.body, 26); g.oval(m, 8.1, 0.95, 1.32, 0.36, '#d8c7a8', g.body, 24); for (let i = 0; i < 9; i++) { const a = i * 2.1; g.oval(m + Math.cos(a) * 0.62, 8.1 + Math.sin(a) * 0.9, 0.2, 0.17, 0.4, i % 2 ? '#c5b292' : '#e6d7ba', g.mid, 8, 0.2) } figure(g, m, 7.05, 2.05, 0.42, '#e3d3b4', 0); g.oval(m, 6.75, 0.5, 0.36, 0.34, RED2, g.mid, 10, 0.2)
  // Between the towers: a window with a round hood, and cream walls that swing down to both sides
  g.wall(m - A, m + A, LOW, 15.6, CREAM, [{ a: m - 0.98, b: m + 0.98, y0: 10.5, y1: 13.35 }], -0.3); g.panel(m - 0.98, m + 0.98, 10.5, 13.35, -0.6, '#35463f', L.plain, g.body); for (let i = 1; i < 8; i++) g.panel(m - 0.98 + i * 0.245 - 0.015, m - 0.98 + i * 0.245 + 0.015, 10.5, 13.35, -0.42, '#6f9184', L.plain, g.mid); for (let i = 1; i < 11; i++) g.panel(m - 0.98, m + 0.98, 10.5 + i * 0.26, 10.53 + i * 0.26, -0.42, '#6f9184', L.plain, g.fine)
  both(k => { const [a, b] = sp(k, 0.98, 1.5); g.box(a, b, LOW, 13.6, -0.3, 0.1, RED, g.body, L.stone); g.box(a - 0.08, b + 0.08, 13.25, 13.6, -0.3, 0.2, RED2, g.mid); g.end(m + k * 0.98, 10.5, 13.35, -0.6, -0.3, RED2, (-k) as K); const n = 9, line = Array.from({ length: n + 1 }, (_, i): P2 => { const u = i / n; return [m + k * (1.5 + (A - 1.55) * u), 13.75 - 1.9 * (1 - (1 - u) ** 1.7)] }); g.plate(k > 0 ? [[m + 1.5, LOW], [m + A, LOW], ...[...line].reverse()] : [[m - A, LOW], [m - 1.5, LOW], ...line], -0.12, CREAM.c, g.body, 0.18); for (let i = 0; i < n; i++) { const [p, q] = [line[i], line[i + 1]], r: P2[] = [p, q, [q[0], q[1] + 0.26], [p[0], p[1] + 0.26]]; g.plate(k > 0 ? r : [q, p, r[3], r[2]], 0.08, PINK, g.body, 0.42) } g.oval(m + k * (A - 0.32), 12.05, 0.27, 0.27, 0.14, PINK, g.mid, 12) })
  g.box(m - 1.75, m + 1.75, 13.6, 13.95, -0.3, 0.32, RED); g.plate([[m + 1.75, 13.95], ...g.bow(m, 3.5, 13.95, 1.05, 12).reverse()] as P2[], 0.2, RED, g.body, 0.5, L.stone); g.ring(m, 3.3, 13.95, 0.95, 0.24, 0.42, RED2, 0.7, g.body); g.oval(m, 14.3, 0.4, 0.46, 0.34, PINK, g.mid, 12, 0.15); g.oval(m, 14.3, 0.22, 0.27, 0.4, '#e3c3a0', g.mid, 9); g.vase(m, 15.1, 0.34, -0.1, RED2)
  g.box(m - A, m + A, 15.3, 15.62, -0.4, 0.05, RED); g.box(m - A, m + A, 15.62, 15.8, -0.4, 0.28, PINK)
}
/** Low walls beside the front: brick in a cream frame, a small window, a roof of blue and brown tiles. */
function bay(g: Front, a: number, b: number, H: number) {
  g.wall(a, b, 0, H, CREAM); g.box(a, b, 0, 1.25, -0.02, 0.1, '#cda88b', g.body, L.rubble); g.panel(a + 0.3, b - 0.3, 1.5, H - 0.55, 0.012, OLD.c, L.brickwork); const m = (a + b) / 2; g.panel(m - 0.3, m + 0.3, 2, 2.75, 0.02, DARK, L.plain, g.body); for (const o of [-0.15, 0, 0.15]) g.panel(m + o - 0.015, m + o + 0.015, 2, 2.75, 0.07, '#4f7a68', L.plain, g.fine); g.box(a, b, H - 0.2, H, -0.05, 0.28, PINK)
}
/** The gate with its big stones, and the bay beside it. */
function gate(g: Front) {
  const E = g.long, a = 2.6, H = 6, m = (a + E) / 2 - 0.1, w = 1.35; bay(g, 0, a, 6.3); g.wall(a, E, 0, H, stone(RED), [{ a: m - w, b: m + w, y0: 0, y1: 4 }]); blocks(g, a, m - w - 0.25, 1.1, 5, 0.06); blocks(g, m + w + 0.25, E, 1.1, 5, 0.06); g.box(a, E, 0, 1.1, -0.02, 0.1, '#cda88b', g.body, L.rubble)
  g.panel(m - w, m + w, 0, 4, -0.35, '#3f7566', L.plain, g.body); g.panel(m - 0.015, m + 0.015, 0, 4, -0.34, '#234038', L.plain, g.mid); for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) g.oval(m - w + 0.2 + j * 0.383, 0.35 + i * 0.42, 0.035, 0.035, -0.335, '#1f3a32', g.fine, 5); for (const k of [-1, 1] as const) g.end(m + k * w, 0, 4, -0.35, 0, RED2, (-k) as K, g.body)
  g.flat(m - w, m + w, 4, -0.35, 0, RED2, true, g.body); g.box(m - w - 0.25, m + w + 0.25, 4, 4.3, 0, 0.14, RED2, g.mid); g.oval(m, 5, 0.36, 0.46, 0.16, PINK, g.mid, 12, 0.15); g.box(a, E, 5.4, 5.65, -0.05, 0.2, RED2); g.box(a, E, 5.65, H, -0.05, 0.4, RED)
}

/** A tower, k: west or east. Shaft with a blind arch, bells above. */
const shaft = (g: Front) => { const E = g.long, m = E / 2; g.wall(0, E, 5.5, MID, CREAM); for (const [a, b] of [[0, 0.72], [E - 0.72, E]]) { blocks(g, a, b, LOW + 1.1, MID - 0.6, 0.06, 0.5); g.box(a - 0.03, b + 0.03, LOW - 0.1, LOW + 1.1, 0, 0.16, PINK, g.body, L.stone) } g.box(m - 0.85, m + 0.85, 12.1, 12.35, 0, 0.09, PINK, g.mid); for (const k of [-1, 1]) g.box(m + k * 0.72 - 0.13, m + k * 0.72 + 0.13, 12.35, 14.3, 0, 0.09, PINK, g.mid); g.ring(m, 1.18, 14.3, 0.59, 0.26, 0.09, PINK); g.box(0, E, MID - 0.6, MID - 0.3, -0.05, 0.2, RED2); g.box(0, E, MID - 0.3, MID, -0.1, 0.5, RED) }
const bells = (g: Front) => {
  const E = g.long, m = E / 2; g.storey(0, E, MID, TOP - 0.55, CREAM, [{ m, w: 1.15, y: 18.05, h: 2.35, arch: 0.57, dark: true }]); g.ring(m, 1.15, 19.83, 0.57, 0.24, 0.08, PINK, 0.08, g.body); for (const k of [-1, 1]) g.box(m + k * 0.7 - 0.12, m + k * 0.7 + 0.12, 18.05, 19.83, 0, 0.08, PINK, g.mid); g.box(m - 0.95, m + 0.95, 17.88, 18.08, 0, 0.16, PINK, g.mid)
  for (const [a, b] of [[0, 0.52], [E - 0.52, E]]) { g.box(a, b, MID, TOP - 0.9, 0, 0.1, PINK, g.body); g.box(a - 0.08, b + 0.08, TOP - 0.95, TOP - 0.6, 0, 0.2, RED2, g.mid) } g.column(m, -0.55, 18.8, 19.55, 0.42, '#4c5348', 0.45); g.box(m - 0.55, m + 0.55, 19.6, 19.75, -0.65, -0.45, '#4a3a2c', g.mid); g.box(0, E, TOP - 0.55, TOP - 0.3, -0.05, 0.22, RED2); g.box(0, E, TOP - 0.3, TOP, -0.1, 0.5, PINK)
}
const DOME: P2 = [35.2, 64.3], R = 8.7, EAVE = 15.4, ring = (i: number, n: number, r: number): P2 => { const a = (i / n) * Math.PI * 2 + 0.2; return [DOME[0] + Math.cos(a) * r, DOME[1] + Math.sin(a) * r] }
const square = (a: number, b: number, e = 0): P2[] => [P(a + e, e), P(b - e, e), P(b - e, DEPTH - e), P(a + e, DEPTH - e)]
const TOWERS: [number, number][] = [[M - HALF, M - A], [M + A, M + HALF]]

// ---------------------------------------------------------------- offices of the regional government

/** Brown brick with long dark windows and slanted edges. */
const office = (H: number, bays = 5.2) => (g: Front) => {
  const E = g.long, n = Math.max(1, Math.round(E / bays)), w = E / n, B = brick('#b48a63'); g.wall(0, E, 0, 4.4, B, E > 6 ? Array.from({ length: n }, (_, i) => ({ a: i * w + 0.8, b: (i + 1) * w - 0.8, y0: 0.6, y1: 3 })) : []); if (E > 6) for (let i = 0; i < n; i++) { g.glass(i * w + 0.8, (i + 1) * w - 0.8, 0.6, 3, -0.4, '#26292b', 3, true); g.flat(i * w + 0.8, (i + 1) * w - 0.8, 3, -0.4, 0, '#7c5a3f', true); g.flat(i * w + 0.8, (i + 1) * w - 0.8, 0.6, -0.4, 0, B.c); g.end(i * w + 0.8, 0.6, 3, -0.4, 0, B.c, 1); g.end((i + 1) * w - 0.8, 0.6, 3, -0.4, 0, B.c, -1) }
  const f = Math.max(1, Math.round((H - 4.4) / 3.7)), h = (H - 4.4) / f; for (let k = 0; k < f; k++) { const y = 4.4 + k * h, holes: Win[] = E > 3.5 ? Array.from({ length: n }, (_, i): Win => ({ m: (i + 0.5) * w, w: Math.max(1.4, w - 1.5), y: y + 1.05, h: 1.5, set: 0.45, frame: '#232628', many: 4, clear: true })) : []; g.storey(0, E, y, y + h, B, holes, 0.35); g.flat(0, E, 4.4, 0, 0.35, '#7c5a3f', true, g.body); for (const o of holes) g.box(o.m - o.w / 2, o.m + o.w / 2, o.y - 0.12, o.y, 0.35, 0.47, '#232628', g.mid) } for (const [s, k] of [[0, -1], [E, 1]] as [number, K][]) g.end(s, 4.4, H, 0, 0.35, B.c, k, g.body, L.brickwork); g.box(0, E, H - 0.25, H, -0.2, 0.42, '#9c7550')
}
/** A dark glazed bay from the first floor to the roof. */
const tall = (g: Front) => { const E = g.long, m = E * 0.62; office(16.5)(g); g.box(m - 1.1, m + 1.1, 5.2, 16.6, 0.35, 1.05, '#23262a'); for (let y = 5.6; y < 16; y += 0.62) g.glass(m - 0.92, m + 0.92, y, y + 0.5, 1.07, '#23262a', 1, true) }

export const SANJUAN: House[] = [
  { name: 'San Juan de Dios', s: -1, at: [37, 62], far: 14, h: () => 6.3, side: '#f0dcb8', bare: true,
    fronts: [[[E0, [40, 51.86], [23.64, 59.1]], front]],
    loose: f => {
      gate(f(JUAN_GATE, 6.3))
      for (const q of [JUAN_FENCE, [...JUAN_FENCE].reverse()]) { const g = f(q, 2.3), E = g.long; g.rail(0, E, 0.15, 2.2, 0, { k: 0, c: IRON }, 0); for (const y of [0.12, 1.2, 2.1]) g.box(0, E, y, y + 0.05, -0.02, 0.02, IRON, g.mid) }
      { const g = f([JUAN_GATE[1], JUAN_GATE[0]].map(([x, z]): P2 => [x + 0.2, z + 0.45]), 6); g.wall(0, g.long, 0, 6.3, CREAM) }
      // Sides and back of the tall part, the towers and the walls below the dome
      for (const p of [[P(M + HALF, 0), P(M + HALF, DEPTH)], [P(M - HALF, DEPTH), P(M - HALF, 0)], [P(M + HALF, DEPTH), P(M - HALF, DEPTH)]] as [P2, P2][]) { const g = f(p, LOW); g.wall(0, g.long, 5, LOW, CREAM); g.box(0, g.long, LOW - 0.4, LOW, -0.05, 0.3, RED) }
      for (const [a, b] of TOWERS) { const c = square(a, b), e = square(a, b, 0.22); for (let i = 0; i < 4; i++) { shaft(f([c[i], c[(i + 1) % 4]], MID)); bells(f([e[i], e[(i + 1) % 4]], TOP)) } }
      { const g = f([P(M + A, 0.9), P(M - A, 0.9)], 15.6); g.wall(0, g.long, LOW, 15.7, CREAM) }
      const n = 16; for (let i = 0; i < n; i++) { const g = f([ring(i + 1, n, R), ring(i, n, R)], EAVE), E = g.long, m = E / 2; g.storey(0, E, 5.5, EAVE, CREAM, i % 4 === 1 ? [{ m, w: 1, y: 11.6, h: 1.9, set: 0.3, frame: '#4a5a54', clear: true, trim: PINK }] : []); g.box(0, E, EAVE - 0.75, EAVE - 0.45, -0.05, 0.16, RED2); g.box(0, E, EAVE - 0.45, EAVE, -0.05, 0.42, PINK); if (i % 2) { g.box(-0.24, 0.24, 6, EAVE - 0.7, 0, 0.62, CREAM.c, g.body); g.plate([[-0.24, 10.8], [0.24, 10.8], [0.24, 12.6], [-0.24, 12.6]], 1.05, CREAM.c, g.body, 0.6); g.box(-0.34, 0.34, 12.6, 12.85, 0, 1.2, PINK, g.mid) } }
    },
    roof: (t: Batch) => {
      const up = ([x, z]: P2, y: number) => [x, y, z]
      // Two towers with roofs of blue and white tiles, a ball and a cross
      for (const [a, b] of TOWERS) { const m = pyramid(t, square(a, b, 0.1), TOP + 0.02, 0.42, 1.75, '#93a3c0'); turned(t, m[0], m[1], [[0.36, TOP + 1.45], [0.24, TOP + 1.8], [0.3, TOP + 1.95], [0.1, TOP + 2.2], [0.2, TOP + 2.45], [0.05, TOP + 2.65], [0.035, TOP + 3.7]], '#6f7578', 8); cross(t, m, TOP + 3.45, 0.3) }
      // The dome: blue tiles and pale ribs, a lead lantern
      const n = 16, line = bowl(R + 0.35, 4.9, EAVE + 0.05, 7, 0.95); for (let i = 0; i < n; i++) { const p = (r: number, y: number, k: number) => up(ring(k, n, r), y); for (let j = 0; j + 1 < line.length; j++) tiled(t, p(...line[j], i + 1), p(...line[j], i), p(...line[j + 1], i), p(...line[j + 1], i + 1), i % 2 ? BLUE : '#7386b6') }
      const k = tone('#d9cfae'); for (let i = 0; i < 8; i++) { const b = (i / 8) * Math.PI * 2 + 0.2, q = (o: P2, e: number) => [DOME[0] + Math.cos(b) * (o[0] + 0.07) - Math.sin(b) * e, o[1] + 0.07, DOME[1] + Math.sin(b) * (o[0] + 0.07) + Math.cos(b) * e]; for (let j = 0; j + 1 < line.length; j++) t.quad([q(line[j], 0.13), q(line[j], -0.13), q(line[j + 1], -0.13), q(line[j + 1], 0.13)], [Math.cos(b) * 0.7, 0.7, Math.sin(b) * 0.7], k, L.plain, true) }
      turned(t, DOME[0], DOME[1], [[0.95, EAVE + 4.75], [0.75, EAVE + 5], [0.72, EAVE + 6.3], [0.95, EAVE + 6.4], [0.5, EAVE + 7], [0.16, EAVE + 7.3], [0.27, EAVE + 7.6], [0.05, EAVE + 7.85], [0.035, EAVE + 9.1]], '#8d9498', 10); cross(t, DOME, EAVE + 8.7, 0.42)
      // Slopes over the low parts beside the front
      tiled(t, up(P(-0.2, -0.3), 6.3), up(P(M - HALF, -0.3), 6.3), up(P(M - HALF, 2.6), 7.3), up(P(-0.2, 2.6), 7.3), '#8b86a0'); tiled(t, up(P(19.6, -0.3), 6.3), up(P(26.3, -0.3), 6.3), up(P(26.3, 1.4), 6.9), up(P(19.6, 1.4), 6.9), '#8b86a0')
      tiled(t, up(P(M - HALF, -0.1), LOW + 0.02), up(P(M + HALF, -0.1), LOW + 0.02), up(P(M + HALF, 1), LOW + 0.1), up(P(M - HALF, 1), LOW + 0.1), '#b07a5a')
    } },
  { name: 'offices beside San Juan de Dios', footprint: setBack(0, [0], 0.8), s: 113, at: [45, 90], far: 40, side: '#8d6b50', bare: true,
    fronts: [[[[54.94, 45.77], [50.39, 48.17], [45.31, 50.01]], tall], [[[45.31, 50.01], [48.89, 57.79], [52.94, 66.24]], office(16.5, 6)], [[[51.33, 67.46], [53.87, 73.19]], office(16.5)], [[[50.86, 74.98], [53.2, 79.27], [50.75, 86]], office(16.5)], [[[73.31, 84.12], [54.94, 45.77]], office(13.4)], [[[71.43, 88.29], [73.31, 84.12]], office(13.4)],
      [[[59.65, 92.75], [38.25, 83.09], [20.4, 75.38]], office(16.5)], [[[20.4, 75.38], [10.05, 98.09], [5.34, 109.4]], office(13.4)], [[[5.34, 109.4], [37.47, 123.76], [52.63, 130.54]], office(13.4)], [[[52.63, 130.54], [66.62, 99.01]], office(10.3)]] },
]
/** A small iron cross. */
export function cross(t: Batch, [x, z]: P2, y: number, w: number) { const k = tone(IRON); t.quad([[x - w, y - 0.03, z + w * 0.4], [x + w, y - 0.03, z - w * 0.4], [x + w, y + 0.03, z - w * 0.4], [x - w, y + 0.03, z + w * 0.4]], [0.4, 0, 0.9], k, L.plain, true) }
/** The gate beside the church and the low fence in the east. */
export const guardJuan = (world: Collision) => { world.addRail(JUAN_GATE.flat(), 4); world.addRail(JUAN_FENCE.flat(), 1.8) }
