import type { Batch } from './chunk'
import type { City } from './city'
import { plain, type Front, type Win } from './fronts'
import { colour as tone, type P2 } from './granvia'
import { gable, turned, type House } from './parts'
import { L } from './textures'

/**
 * Cuartel de Artillería (1921 to 1925, by the military engineer Tomás Moreno Lázaro): pavilions in the neo-Mudéjar style around a wide square, with a
 * white water tower. Outlines come from the land registry, roofs and the cross on the ground from the official aerial photograph, windows and heights
 * were measured on photographs. See FACTS.md.
 */
const WHITE = '#efece6', SHADE = '#d9d5cc', RUST = '#8f4a38', DOOR = '#5a3526', BAND = '#c9c3b6', FOOT = '#a9a296', SLATE = '#7d8790'
const LOW = 5, MID = 9.1, TOP = 13.1, EAVE = 13.45
/** Distance of the windows from the middle of the long side. The third and the sixth from the end are tall. */
const SPOTS = [4.8, 7.8, 10.8, 13.7, 16.7, 19.6, 22.6, 25.6], TALL = new Set([10.8, 19.6])

/** White battlements on a ledge. */
function battlements(g: Front, y: number, c = WHITE, cap = WHITE) {
  const E = g.long, n = Math.round(E / 0.93)
  g.box(0, E, y - 0.35, y - 0.12, 0, 0.22, SHADE); g.box(0, E, y - 0.12, y, 0, 0.42, c); g.box(0, E, y, y + 0.4, 0, 0.3, c)
  for (let i = 0; i < n; i++) { const m = ((i + 0.5) * E) / n; g.box(m - 0.27, m + 0.27, y + 0.4, y + 0.85, 0, 0.3, cap, g.mid) }
  g.back(0, E, y, y + 0.4, 0, SHADE)
}
/** The white hood over a window, with a drop at both ends and dark tiles in it. */
function hood(g: Front, m: number, top: number, c = WHITE, dots = RUST) {
  g.box(m - 0.86, m + 0.86, top, top + 0.27, 0, 0.1, c, g.mid)
  for (const k of [-1, 1]) { g.panel(m + k * 0.77 - 0.14, m + k * 0.77 + 0.14, top - 0.42, top, 0.04, c, L.plain, g.mid); g.panel(m + k * 0.77 - 0.09, m + k * 0.77 + 0.09, top - 0.3, top - 0.12, 0.045, dots, L.plain, g.fine) }
}
/** Ordinary windows of all three floors at these places. */
function rows(g: Front, a: number, b: number, spots: [m: number, tall: boolean][], wall: string) {
  const pane = (m: number, y: number, h: number): Win => ({ m, w: 1.15, y, h, set: 0.25, frame: '#4d4038', clear: true })
  g.storey(a, b, 0, LOW, plain(WHITE), spots.map(([m]) => ({ ...pane(m, 0.95, 2.35), frame: DOOR })))
  for (const [y0, y1] of [[LOW, MID], [MID, TOP]]) {
    g.storey(a, b, y0, y1, plain(wall), spots.map(([m, tall]) => tall ? pane(m, y0 + 0.28, 2.75) : pane(m, y0 + 1.13, 1.9)))
    for (const [m, tall] of spots) { hood(g, m, y0 + 3.03); if (!tall) g.box(m - 0.58, m + 0.58, y0 + 0.28, y0 + 1.13, 0, 0.05, WHITE, g.mid) }
  }
  for (const [m] of spots) hood(g, m, 3.3, BAND)
  g.box(a, b, 0, 0.8, 0, 0.08, FOOT); g.box(a, b, LOW - 0.05, LOW + 0.18, 0, 0.1, WHITE); g.box(a, b, MID - 0.08, MID + 0.1, 0, 0.08, WHITE)
}
/** The white entrance: a horseshoe arch, two open galleries with three arches, and a small dome between two towers. */
function portal(g: Front, m: number) {
  const a = m - 2.65, b = m + 2.65, D = 0.25, W = plain(WHITE)
  g.storey(a, b, 0, LOW, W, [{ m, w: 2.5, y: 0.02, h: 4.1, arch: 1.25, set: 0.45, frame: '#3a2c26', many: 2, clear: true }], D)
  for (let i = 0; i < 13; i++) { const p = Math.PI * (1.08 - (i / 13) * 1.16), q = Math.PI * (1.08 - ((i + 0.86) / 13) * 1.16), at = (r: number, t: number): P2 => [m + Math.cos(t) * r, 2.87 + Math.sin(t) * r]; g.plate([at(1.27, p), at(1.27, q), at(1.72, q), at(1.72, p)].reverse() as P2[], D + 0.05, i % 2 ? WHITE : RUST, g.mid, 0.05) }
  for (const k of [-1, 1]) { g.box(m + k * 1.95 - 0.55, m + k * 1.95 + 0.55, 1.9, 2.5, D, D + 0.05, RUST, g.mid); g.box(m + k * 1.16 - 0.1, m + k * 1.16 + 0.1, 2.35, 2.62, D - 0.2, D + 0.12, WHITE, g.mid) }
  for (const y of [LOW, MID]) {
    const s = y + 0.95
    g.storey(a, b, y, y + 4.1, W, [{ m, w: 1.5, y: s, h: 2.35, arch: 0.75, set: 0.5, frame: '#4d4038', clear: true }, ...[-1, 1].map((k): Win => ({ m: m + k * 1.45, w: 0.85, y: s, h: 1.85, arch: 0.42, set: 0.5, frame: '#4d4038', clear: true }))], D)
    g.ring(m, 1.5, s + 1.6, 0.75, 0.16, D + 0.05, RUST, 0.05); for (const k of [-1, 1]) { g.ring(m + k * 1.45, 0.85, s + 1.43, 0.42, 0.13, D + 0.05, RUST, 0.05); g.column(m + k * 0.88, D + 0.06, s, s + 1.35, 0.09, WHITE); g.box(m + k * 0.88 - 0.13, m + k * 0.88 + 0.13, s + 1.35, s + 1.5, D, D + 0.18, SHADE, g.mid) }
    g.box(m - 2.1, m + 2.1, s - 0.16, s, D, D + 0.4, WHITE); g.box(m - 2.1, m + 2.1, y + 0.1, s - 0.16, D, D + 0.06, SHADE, g.mid)
    for (let i = 0; i < 9; i++) g.panel(m - 2 + i * 0.45, m - 1.75 + i * 0.45, y + 0.3, y + 0.55, D + 0.065, i % 2 ? RUST : SLATE, L.plain, g.fine)
    g.panel(m - 2, m + 2, y + 3.55, y + 3.85, D + 0.01, SLATE, L.plain, g.mid); for (let i = 0; i < 10; i++) g.panel(m - 1.9 + i * 0.4, m - 1.7 + i * 0.4, y + 3.62, y + 3.78, D + 0.015, WHITE, L.plain, g.fine)
  }
  // The top: steps up to the small dome, and two square towers
  g.wall(a, b, TOP, 14.3, W, [], D); g.back(a, b, TOP, 14.3, -0.25, WHITE); g.flat(a, b, 14.3, -0.25, D, WHITE); g.box(a - 0.06, b + 0.06, TOP - 0.1, TOP + 0.12, D, D + 0.2, SHADE)
  g.box(m - 1.1, m + 1.1, 14.3, 14.75, -0.25, D, WHITE); g.back(m - 1.1, m + 1.1, 14.3, 14.75, -0.25, WHITE)
  for (const k of [-1, 1]) {
    const s = m + k * 2.25; g.box(s - 0.42, s + 0.42, 14.3, 15.9, -0.42, 0.42, WHITE); g.back(s - 0.42, s + 0.42, 14.3, 15.9, -0.42, WHITE); g.box(s - 0.5, s + 0.5, 15.55, 15.7, -0.5, 0.5, SHADE, g.mid); g.panel(s - 0.2, s + 0.2, 14.5, 15.4, 0.43, SLATE, L.plain, g.mid)
    for (const o of [-0.29, 0.29]) g.box(s + o - 0.13, s + o + 0.13, 15.9, 16.2, 0.12, 0.42, WHITE, g.mid)
  }
  g.column(m, 0, 14.75, 15, 0.72, SHADE, 1); for (let i = 0; i < 8; i++) { const t = (i / 8) * 6.2832; g.column(m + Math.cos(t) * 0.5, Math.sin(t) * 0.5, 15, 15.85, 0.09, WHITE, 1) } g.column(m, 0, 15, 15.85, 0.3, SLATE, 1)
  for (const [y0, y1, r, k] of [[15.85, 16, 0.72, 1], [16, 16.35, 0.68, 1.06], [16.35, 16.7, 0.72, 0.78], [16.7, 16.95, 0.56, 0.3]] as const) g.column(m, 0, y0, y1, r, y0 > 15.9 ? '#e3e0d2' : SHADE, k)
}
const long = (wall: string, door: boolean) => (g: Front) => {
  const E = g.long, m = E / 2, s = (k: number) => SPOTS.map((d): [number, boolean] => [m + k * d, TALL.has(d)])
  if (door) { rows(g, 0, m - 2.65, s(-1), wall); rows(g, m + 2.65, E, s(1), wall); portal(g, m) } else rows(g, 0, E, [...s(-1), [m - 1.5, false], [m + 1.5, false], ...s(1)], wall)
  battlements(g, EAVE); for (const d of [6.3, 15.2, 24.1]) for (const k of [-1, 1]) g.box(m + k * d - 0.06, m + k * d + 0.06, 0.2, TOP, 0.02, 0.15, '#3c3a38', g.mid) // rain pipes
}
const short = (wall: string) => (g: Front) => { const E = g.long; rows(g, 0, E, [0.14, 0.38, 0.62, 0.86].map(k => [E * k, false]), wall); battlements(g, EAVE) }

/** The library: yellow, with blue tiles over the windows, balconies, and an arched window between each group. */
const YELLOW = '#e8b350', BLUE = '#2f4b9c', FL = [0, 4.45, 8.75, 13.1]
function library(cols: string) {
  return (g: Front) => {
    const E = g.long, n = cols.length, w = E / n
    for (let f = 0; f < 3; f++) {
      const y = FL[f], list: Win[] = []
      ;[...cols].forEach((c, i) => {
        const m = (i + 0.5) * w
        if (c === 'a') list.push({ m, w: 1.2, y: y + 0.7, h: 2.95, arch: 0.6, set: 0.25, frame: '#3b3a38', clear: true, trim: WHITE, wide: 0.2 })
        else { list.push({ m, w: 1.15, y: y + (c === 'b' && f ? 0.2 : 0.85), h: c === 'b' && f ? 2.75 : 2.1, set: 0.25, frame: '#3b3a38', clear: true }); g.box(m - 0.8, m + 0.8, y + 3.15, y + 3.37, 0, 0.09, BLUE, g.mid); for (const k of [-1, 1]) g.box(m + k * 0.72 - 0.08, m + k * 0.72 + 0.08, y + 2.85, y + 3.15, 0, 0.09, BLUE, g.mid) }
        if (c === 'b' && f && cols[i - 1] !== 'b') { const q = m + w * 1.45; g.box(m - w * 0.45, q, y - 0.05, y + 0.15, 0, 0.75, WHITE); for (const s of [m - w * 0.3, q - w * 0.15]) g.box(s - 0.09, s + 0.09, y - 0.4, y - 0.05, 0, 0.5, WHITE, g.mid); g.rail(m - w * 0.45, q, y + 0.15, y + 1.1, 0.68, { k: 0, c: WHITE }, 0) }
      })
      g.storey(0, E, y, FL[f + 1], plain(YELLOW), list); if (f) g.box(0, E, y - 0.1, y + 0.08, 0, 0.1, WHITE)
    }
    g.box(0, E, 0, 0.6, 0, 0.08, WHITE); const k = Math.round(E / 0.75); for (let i = 0; i < k; i++) { const m = ((i + 0.5) * E) / k; g.plate([[m - 0.3, 13.1], [m, 12.55], [m + 0.3, 13.1]], 0.12, WHITE, g.mid, 0.12) }
    battlements(g, EAVE, WHITE, BLUE)
  }
}

const GLASS = 13.3
/** One side of the staircase of glass and steel, at the end of the library towards Calle Cartagena. */
function stairs(g: Front) {
  const E = g.long, n = Math.round(E / 1.3), w = E / n, STEEL = '#5d666c'; g.wall(0, E, 0, GLASS, plain('#8fa3ad')); g.box(0, E, GLASS - 0.25, GLASS, 0, 0.1, STEEL)
  for (const y of [0, 3.3, 6.6, 9.9]) { g.box(0, E, y, y + 0.22, 0, 0.05, STEEL); for (let i = 0; i < n; i++) g.panel((i + 0.06) * w, (i + 0.94) * w, y + 0.35, y + 3.15, 0.01, i % 2 ? '#6f8692' : '#7d95a1', L.plain, g.mid) }
  for (let i = 0; i <= n; i++) { const m = Math.min(E - 0.06, Math.max(0.06, i * w)); g.box(m - 0.06, m + 0.06, 0, GLASS, 0, 0.07, STEEL, g.mid) }
}

// ---------------------------------------------------------------- roofs, the tower and the square

/** A corner of the roof, moved inwards from both walls. */
const inset = (p: P2[], o: number): P2[] => { const m: P2 = [p.reduce((n, q) => n + q[0], 0) / 4, p.reduce((n, q) => n + q[1], 0) / 4]; return p.map((q, i) => { const a = p[(i + 3) % 4], b = p[(i + 1) % 4], u = (r: P2): P2 => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]); return [(r[0] - q[0]) / l, (r[1] - q[1]) / l] }, [ax, az] = u(a), [bx, bz] = u(b); void m; return [q[0] + (ax + bx) * o, q[1] + (az + bz) * o] }) }
/** Corners in the order of the land registry: the short side first. */
type Box = [P2, P2, P2, P2]
/** The flat part behind the battlements, or the whole roof. */
const deck = (t: Batch, p: Box) => { const e = t.count; for (const q of inset(p, 0.05)) t.vert(q[0], EAVE + 0.03, q[1], 0, 1, 0, tone('#8b8a88'), q[0] / 4, q[1] / 4, L.plain); t.idx.push(e, e + 1, e + 2, e, e + 2, e + 3, e, e + 2, e + 1, e, e + 3, e + 2) }
const roofOf = (p: Box, c: string) => (t: Batch) => { deck(t, p); const [a, b, d, e] = inset(p, 0.9); gable(t, [b, d, e, a], EAVE, 2.5, c, 6) }
/** The roof of metal and glass like half a barrel. */
function barrel(t: Batch, p: Box) {
  deck(t, p)
  const [a, b, c, d] = inset(p, 0.8), n = 12, line = (q: P2, r: P2, i: number): number[] => { const k = (1 - Math.cos((i / n) * Math.PI)) / 2; return [q[0] + (r[0] - q[0]) * k, EAVE + Math.sin((i / n) * Math.PI) * 5, q[1] + (r[1] - q[1]) * k] }, wide = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / wide, (b[1] - a[1]) / wide]
  for (let i = 0; i < n; i++) { const t0 = (i / n) * Math.PI, t1 = ((i + 1) / n) * Math.PI, e = t.count; for (const [q, r, s, at] of [[a, b, i, t0], [d, c, i, t0], [d, c, i + 1, t1], [a, b, i + 1, t1]] as const) { const v = line(q, r, s); t.vert(v[0], v[1], v[2], -Math.cos(at) * u[0], Math.sin(at), -Math.cos(at) * u[1], tone(i > 3 && i < 8 ? '#a3abb0' : '#8f989e'), 0.1, 0.1, L.plain) } t.idx.push(e, e + 1, e + 2, e, e + 2, e + 3, e, e + 2, e + 1, e, e + 3, e + 2) }
  for (const [q, r, k] of [[a, b, 1], [d, c, -1]] as const) { // glass at both ends, in bars of steel
    const l = Math.hypot(r[0] - q[0], r[1] - q[1]), N = [((r[1] - q[1]) / l) * k, (-(r[0] - q[0]) / l) * k], foot = (i: number): number[] => { const v = line(q, r, i); return [v[0], EAVE, v[2]] }
    for (let i = 0; i < n; i++) { const e = t.count; for (const v of [foot(i), foot(i + 1), line(q, r, i + 1), line(q, r, i)]) t.vert(v[0], v[1], v[2], N[0], 0, N[1], tone(i % 2 ? '#6f8796' : '#7e97a5'), 0.1, 0.1, L.plain); t.idx.push(e, e + 1, e + 2, e, e + 2, e + 3, e, e + 2, e + 1, e, e + 3, e + 2) }
  }
}
export const TOWER: P2 = [-583.4, 593.1]
/** The low wall around the feet of the tower. */
const PLANTER = Array.from({ length: 8 }, (_, i): P2 => { const a = -((i + 0.5) / 8) * Math.PI * 2; return [TOWER[0] + Math.cos(a) * 4.6, TOWER[1] + Math.sin(a) * 4.6] })
const LEGS = 3, DRUM = 3.4, TANK = 16.6
/** The water tower: eight legs on red feet, a white tank with blind horseshoe arches, and a dome with green tiles. */
function tower(f: (p: P2[], high?: number) => Front, t: Batch) {
  const [x, z] = TOWER, at = (r: number, a: number): P2 => [x + Math.cos(a) * r, z + Math.sin(a) * r], turn = (i: number) => ((i + 0.5) / 8) * Math.PI * 2, r = (y: number) => LEGS + 0.45 * (1 - y / TANK)
  const beam = (p: P2, q: P2, y0: number, y1: number, w: number, c: string) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), g = f([p, q], 24); g.box(0, l, y0, y1, -w, w, c); g.back(0, l, y0, y1, -w, c) }
  for (let i = 0; i < 8; i++) {
    const a = turn(i), b = turn(i + 1); turned(t, ...at(r(0), a), [[0.5, 0], [0.48, 2.6], [0.3, 2.6]], RUST, 4, a)
    for (let k = 0; k < 4; k++) { const y0 = 2.6 + k * 3.5, y1 = y0 + 3.5; turned(t, ...at(r((y0 + y1) / 2), a), [[0.34, y0], [0.34, y1]], WHITE, 4, a); beam(at(r(y0), a), at(r(y0), b), y0, y0 + 0.36, 0.16, k % 2 ? '#d5a24c' : '#d9ab5b') }
    beam(at(r(TANK) - 0.1, a), at(r(TANK) - 0.1, a + Math.PI), TANK - 0.5, TANK - 0.05, 0.14, SHADE)
  }
  turned(t, x, z, [[0, TANK - 0.02], [DRUM, TANK], [DRUM + 0.12, TANK + 0.25], [DRUM, TANK + 0.3], [DRUM, 20.2], [DRUM + 0.2, 20.3], [DRUM + 0.2, 20.55], [DRUM - 0.02, 20.6]], WHITE, 16)
  const dome = (k: number): P2 => [(DRUM - 0.05) * Math.cos(k), 20.6 + 2.5 * Math.sin(k)]; turned(t, x, z, Array.from({ length: 7 }, (_, i) => dome((i / 6) * (Math.PI / 2 - 0.02))), WHITE, 16)
  // Diamonds of green tiles and small brown ones between them, close to the dome
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, big = i % 2 === 0, p = (k: number, o: number) => { const [q, y] = dome(k); return [x + Math.cos(a + o) * (q + 0.04), y + 0.03, z + Math.sin(a + o) * (q + 0.04)] }, s = big ? [[0.12, 0], [0.62, 0.15], [1.08, 0], [0.62, -0.15]] : [[0.12, 0.06], [0.45, 0], [0.45, 0], [0.12, -0.06]], e = t.count
    for (const [k, o] of s) { const v = p(k, o); t.vert(v[0], v[1], v[2], Math.cos(a) * 0.8, 0.6, Math.sin(a) * 0.8, tone(big ? '#2f7d43' : '#a5613f'), 0.1, 0.1, L.plain) } t.idx.push(e, e + 1, e + 2, e, e + 2, e + 3, e, e + 2, e + 1, e, e + 3, e + 2)
  }
  for (let i = 0; i < 8; i++) { const a = ((i * 2 + 0.5) / 16) * Math.PI * 2, d = Math.PI / 16, g = f([at(DRUM, a + d), at(DRUM, a - d)], 24), m = g.long / 2; g.ring(m, 0.8, 18.9, 0.4, 0.12, 0.05, RUST, 0.05); for (const k of [-1, 1]) g.box(m + k * 0.46 - 0.06, m + k * 0.46 + 0.06, 17.1, 18.9, 0, 0.05, RUST, g.mid) }
}
/** The small white house beside the tower: blind arches with tiles in red and blue, and steps on the roof. */
const small = (n: number) => (g: Front) => {
  const E = g.long; g.wall(0, E, 0, 4.3, plain(WHITE)); g.box(0, E, 0, 0.5, 0, 0.06, SLATE); g.box(0, E, 3.9, 4.1, 0, 0.16, SHADE); g.box(0, E, 4.1, 4.3, 0, 0.24, WHITE)
  for (let i = 0; i < n; i++) { const m = ((i + 0.5) * E) / n; g.panel(m - 0.78, m + 0.78, 1.1, 3.3, 0.02, '#e7d8c4', L.plain, g.mid); g.plate([[m - 0.42, 1.25], [m + 0.42, 1.25], [m + 0.42, 2.2], ...g.bow(m, 0.84, 2.2, 0.5).reverse(), [m - 0.42, 2.2]].filter((q, j, l) => !j || Math.hypot(q[0] - l[j - 1][0], q[1] - l[j - 1][1]) > 0.004) as P2[], 0.04, '#3b4650', g.mid); g.ring(m, 0.84, 2.2, 0.5, 0.22, 0.07, i % 2 ? BLUE : RUST, 0.05) }
  const k = Math.round(E / 0.8); for (let i = 0; i < k; i++) { const m = ((i + 0.5) * E) / k; g.box(m - 0.28, m + 0.28, 4.3, 4.55, -0.1, 0.2, WHITE, g.mid); g.box(m - 0.13, m + 0.13, 4.55, 4.8, -0.1, 0.2, WHITE, g.mid) }
}
/** The cross of reddish stones on the square, from door to door. */
const CROSS: P2 = [-525.9, 593.4]
function cross(t: Batch) {
  const k = tone('#b7a198'); for (const [dx, dz, from, to] of [[1, 1, -29, 27], [1, -1, -31, -1.75], [1, -1, 1.75, 27]]) { const u = Math.SQRT1_2, e = t.count; for (const [s, o] of [[from, -1.75], [to, -1.75], [to, 1.75], [from, 1.75]]) { const x = CROSS[0] + (dx * s - dz * o) * u, z = CROSS[1] + (dz * s + dx * o) * u; t.vert(x, 0.018, z, 0, 1, 0, k, x / 4, z / 4, L.paving) } t.idx.push(e, e + 1, e + 2, e, e + 2, e + 3, e, e + 2, e + 1, e, e + 3, e + 2) }
}

const ring = (p: Box): P2[][] => p.map((q, i) => [q, p[(i + 1) % 4]])
/** All four walls of a pavilion. door: which of its sides has the white entrance. */
const walls = (p: Box, wall: string, door: number): House['fronts'] => ring(p).map((l, i) => [l, i % 2 ? long(wall, i === door) : short(wall)])
const OCHRE = '#e0a270', GOLD = '#dcae62', MUSEUM: Box = [[-504.56, 536.1], [-514.76, 545.33], [-477.28, 586.74], [-467.08, 577.51]], EAST: Box = [[-477.76, 511.73], [-488.02, 521.06], [-450.33, 562.39], [-440.09, 553.05]]
const MOORS: Box = [[-575.47, 600.6], [-585.7, 609.76], [-548.22, 651.34], [-537.84, 641.91]], WEST: Box = [[-602.32, 624.72], [-612.78, 634.1], [-575.36, 675.77], [-564.92, 666.38]]
export const ARTS: Box = [[-528.54, 548.91], [-537.9, 538.52], [-579.65, 576.51], [-570.5, 586.68]]
const BOOKS: Box = [[-471.83, 593.33], [-532.18, 648.17], [-524.24, 656.91], [-463.89, 602.07]], SHED: Box = [[-597.07, 604.68], [-600.09, 601.26], [-609.38, 609.51], [-606.24, 613.14]]
const STAIRS: Box = (() => { const [p, q] = [BOOKS[1], BOOKS[2]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], on = (a: number, d: number): P2 => [p[0] + u[0] * a - u[1] * d, p[1] + u[1] * a + u[0] * d]; return [on(3.4, 0.02), on(3.4, 3), on(8.6, 3), on(8.6, 0.02)] })()
const pavilion = (name: string, s: number, p: Box, wall: string, door: number, roof?: House['roof']): House => ({ name, s, at: [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2], far: 20, h: () => EAVE, side: wall, bare: true, fronts: walls(p, wall, door), roof })
export const CUARTEL: House[] = [
  { ...pavilion('Cuartel, museum of the university', 221, MUSEUM, OCHRE, 1, roofOf(MUSEUM, '#b4583c')), loose: (_, t) => cross(t) },
  pavilion('Cuartel, east', 130, EAST, OCHRE, 1, t => deck(t, EAST)), pavilion('Cuartel, Moors and Christians', 130, MOORS, OCHRE, 3, roofOf(MOORS, '#b98f68')), pavilion('Cuartel, west', 130, WEST, GOLD, 3, roofOf(WEST, '#c19c68')),
  { ...pavilion('Cuartel, Centro Párraga', 145, ARTS, GOLD, 3, t => barrel(t, ARTS)) },
  { name: 'Cuartel, library', s: 130, at: [-498, 625], far: 20, h: () => EAVE, side: YELLOW, bare: true, fronts: ring(BOOKS).map((l, i) => [l, library(i % 2 ? 'rarr' : 'rra' + 'bba'.repeat(8) + 'rrr')]), roof: t => deck(t, BOOKS) },
  { name: 'Cuartel, glass staircase', s: 1962, at: [(STAIRS[0][0] + STAIRS[2][0]) / 2, (STAIRS[0][1] + STAIRS[2][1]) / 2], far: 4, h: () => GLASS, side: '#8fa3ad', bare: true, fronts: ring(STAIRS).map(l => [l, stairs]) },
  { name: 'Cuartel, small house', s: 130, at: [-603, 607], far: 6, h: () => 4.3, side: WHITE, bare: true, fronts: ring(SHED).map((l, i) => [l, small(i % 2 ? 7 : 2)]) },
  { name: 'Cuartel, water tower', s: 130, at: TOWER, far: 3, h: () => 0.75, side: WHITE, bare: true, fronts: PLANTER.map((q, i) => [[q, PLANTER[(i + 1) % 8]], g => { g.wall(0, g.long, 0, 0.75, plain(WHITE)); g.box(0, g.long, 0.63, 0.75, 0, 0.06, SHADE) }]), loose: tower, roof: t => { const e = t.count; for (const q of PLANTER) t.vert(q[0], 0.77, q[1], 0, 1, 0, tone('#7c8a55'), q[0] / 4, q[1] / 4, L.grass); for (let i = 1; i < 7; i++) t.idx.push(e, e + i, e + i + 1, e, e + i + 1, e + i) } },
]

/** Jacarandas in front of the pavilions, small trees between them, eucalyptus-like trees behind, palms beside the tower, and the great ficus of the park. */
const along = ([a, b]: P2[], out: number, spots: number[], kind: number, size: number, tall = 1): number[] => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; return spots.flatMap((s, i) => [a[0] + dx * (l / 2 + s) - dz * out, a[1] + dz * (l / 2 + s) + dx * out, kind, size * (1 + ((i * 7) % 5) * 0.04), tall, 0]) }
export const FICUS: P2 = [-506.5, 667]
/** One outline for the arts centre, whose parts are kept apart in the land registry; paving for the square. Before the houses are looked for. */
export function addCuartel(city: City) {
  if (city.sample) return
  const main = city.buildings.find(b => b.s === 145 && b.h === 13.4 && Math.hypot(b.r[0][0] + 570.12, b.r[0][1] - 585.4) < 0.5); if (!main) return
  city.buildings = city.buildings.filter(b => b === main || b.s !== 145 || !(b.r[0][0] < -520 && b.r[0][0] > -590 && b.r[0][1] > 530 && b.r[0][1] < 595))
  main.r = [ARTS.flat()]; main.e = [-1, -1, -1, -1]
  city.buildings.push({ h: GLASS, s: 1962, r: [STAIRS.flat()], e: [-1, -1, -1, -1] })
  const base = city.buildings.find(b => b.s === 130 && Math.hypot(b.r[0][0] + 581.56, b.r[0][1] - 593.49) < 0.5); if (base) { base.r = [PLANTER.flat()]; base.e = PLANTER.map(() => -1) }
  for (const s of city.surfaces) if (s.k === 'path' && !s.m && s.r[0].some((v, i) => i % 2 === 0 && Math.hypot(v + 575.7, s.r[0][i + 1] - 593.3) < 1 || i % 2 === 0 && Math.hypot(v + 534.7, s.r[0][i + 1] - 643.3) < 1)) s.m = 'avenue'
}
export function plantCuartel(city: City) {
  const own = (city.planted ??= []), side = (p: Box, i: number): P2[] => [p[i], p[(i + 1) % 4]]
  for (const [p, i] of [[MUSEUM, 1], [MOORS, 3], [ARTS, 3]] as const) { own.push(...along(side(p, i), 5, [-20.5, -9, 9, 20.5], 23, 0.95, 1.05)); own.push(...along(side(p, i), 3.4, [-25, -15, 15, 25], 7, 0.85)) }
  for (const s of [-27, -18, -8, 8, 18]) own.push(...along(side(EAST, 1), 7, [s], 2, 0.9, 1.1))
  for (const [x, z, k, s, t] of [[-592, 606.5, 1, 0.9, 0.8], [-594.5, 599, 17, 1, 1], [-589.5, 603, 1, 0.8, 0.7], [-618, 604, 1, 0.9, 1], [...FICUS, 9, 0.62, 0.8]]) own.push(x, z, k, s, t, 0)
}
