import type { Batch } from './chunk'
import type { Collision } from './collision'
import { brick, plain, stone, tileRing, type Front, type Win } from './fronts'
import type { P2 } from './granvia'
import { at, figure, gable, letters, pyramid, tiled, turned, type House } from './parts'
import { cross } from './sanjuan'
import { L } from './textures'

/**
 * San Esteban: the old college of the Jesuits, today the seat of the regional government, and its church with the stone portal, the row of
 * buttresses and the slender brick tower. Outlines come from the land registry, roofs, tower and buttresses from the official aerial photograph,
 * heights and details were measured by eye on photographs. The excavation beside them is in dig.ts. See FACTS.md.
 */
const WALL = plain('#ddd3bb'), GREY = plain('#c4bca8'), FRAME = '#cbb48c', WOOD = '#5a3526', IRON = '#2a2b2d', DARK = '#2a221d', CLAY = '#b98a66'
const ASH = stone('#d3b88c'), A2 = '#bfa273', A3 = '#e2cba2', BR = brick('#dcc3a4'), RUB = '#c9b79c'
type K = 1 | -1

// ---------------------------------------------------------------- the college

/** Towards the street: grooved ground floor, the portal between two columns, flags, small balconies on top. */
function street(g: Front) {
  const E = g.long, n = 9, w = E / n, ax = at(n, 0, E), p = 3, m = ax[p]; g.storey(0, E, 0, 5, GREY, ax.flatMap((x, i): Win[] => (i === p ? [] : [{ m: x, w: 1.3, y: 1.35, h: 2.35, set: 0.35, frame: WOOD, clear: true, grille: true, trim: '#cfc5ad', wide: 0.2, sill: true }])), 0, [{ a: m - 1.35, b: m + 1.35, y0: 0, y1: 4.45 }])
  g.box(0, E, 0, 1.1, -0.02, 0.07, '#a9a497', g.body, L.stone); for (let y = 1.35; y < 5; y += 0.46) { let s = 0; for (const [a, b] of [...ax.map((x, i): P2 => (i === p ? [x - 2.6, x + 2.6] : [x - 0.95, x + 0.95])), [E, E] as P2]) { if (a > s) g.panel(s, a, y, y + 0.05, 0.004, '#5c574d', L.plain, g.mid); s = b } }
  g.box(0, E, 4.92, 5.08, -0.02, 0.14, '#d6ccb6'); const top = (list: Win[]) => list
  g.storey(0, E, 5.08, 8.85, WALL, top(ax.map(x => ({ m: x, w: 1.3, y: 5.75, h: 2.25, set: 0.3, frame: WOOD, trim: '#cfc5ad', wide: 0.2, deep: 0.05 })))); g.box(0, E, 8.78, 8.88, -0.02, 0.06, '#cfc5ad', g.mid)
  g.storey(0, E, 8.85, 12, WALL, top(ax.map(x => ({ m: x, w: 1.2, y: 9.45, h: 1.95, set: 0.3, frame: WOOD, trim: '#cfc5ad', wide: 0.2, deep: 0.05, rail: 0, bars: IRON })))); eaves(g)
  // Portal
  const S = '#d9bf92', y = 3.15; g.panel(m - 1.35, m + 1.35, 0, y, -0.4, '#4a2a1e', L.plain, g.body); g.plate([[m - 1.7, y], [m + 1.7, y], ...g.bow(m, 3.4, y, 1.65, 12).reverse()], -0.4, '#4a2a1e', g.body); g.panel(m - 0.02, m + 0.02, 0, 4.4, -0.39, '#22130d', L.plain, g.mid); for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) g.oval(m - 1.14 + j * 0.38, 0.35 + i * 0.44, 0.04, 0.04, -0.385, '#8a6a4a', g.fine, 5)
  const b = g.bow(m, 2.7, y, 1.3, 12); g.plate([...b.slice(0, 7).reverse(), [m - 1.35, y], [m - 1.35, 4.45], [m, 4.45]].filter((q, j, l) => !j || Math.hypot(q[0] - l[j - 1][0], q[1] - l[j - 1][1]) > 0.01) as P2[], 0.05, S, g.body); g.plate([...b.slice(6), [m + 1.35, 4.45], [m, 4.45]].filter((q, j, l) => !j || Math.hypot(q[0] - l[j - 1][0], q[1] - l[j - 1][1]) > 0.01) as P2[], 0.05, S, g.body)
  g.ring(m, 2.7, y, 1.3, 0.34, 0.2, S, 0.55, g.body); for (const k of [-1, 1]) { g.box(m + k * 1.52 - 0.17, m + k * 1.52 + 0.17, 0, y, -0.35, 0.2, S, g.body, L.stone); g.box(m + k * 1.52 - 0.24, m + k * 1.52 + 0.24, y - 0.2, y, -0.1, 0.28, A2, g.mid); const x = m + k * 2.1; g.box(x - 0.42, x + 0.42, 0, 0.5, 0, 0.86, S, g.body, L.stone); g.column(x, 0.45, 0.5, 4.25, 0.29, S, 0.88); g.column(x, 0.45, 4.25, 4.75, 0.3, A2, 1.45); for (let i = 0; i < 5; i++) g.oval(x - 0.28 + i * 0.14, 4.45 + (i % 2) * 0.14, 0.1, 0.13, 0.86, i % 2 ? S : A2, g.mid, 7, 0.3); g.box(x - 0.42, x + 0.42, 4.75, 4.86, 0, 0.88, S, g.mid) }
  g.oval(m, 4.62, 0.2, 0.3, 0.3, A2, g.mid, 10); g.box(m - 2.6, m + 2.6, 4.86, 5.5, 0, 0.78, S, g.body, L.stone); g.box(m - 2.7, m + 2.7, 5.5, 5.66, 0, 0.94, A2); g.box(m - 2.9, m + 2.9, 5.66, 5.86, 0, 1.2, S)
  for (const k of [-1, 1]) { const x = m + k * 1.75; g.box(x - 0.48, x + 0.48, 6.2, 7.75, 0, 0.1, '#d2c4a4', g.mid); g.oval(x, 6.95, 0.34, 0.52, 0.18, A2, g.mid, 12, 0.1); g.oval(x, 6.98, 0.22, 0.36, 0.22, '#d9c9a5', g.mid, 9); g.oval(x, 7.55, 0.24, 0.12, 0.2, A2, g.mid, 8, 0.3) }
  const flags: [number, string[]][] = [[-0.95, ['#9c1f33', '#9c1f33', '#a72a3c']], [0, ['#b3202a', '#e7b83a', '#b3202a']], [0.95, ['#24448f', '#24448f', '#1f3c80']]]; for (const [o, c] of flags) { const x = m + o; g.plate([[x - 0.02, 5.95], [x + 0.02, 5.95], [x + 0.02, 9.1], [x - 0.02, 9.1]], 1.0, '#c9ccce', g.mid, 0.04); c.forEach((q, i) => g.board([[x + 0.03 + i * 0.13, 8.85 - i * 0.16], [x + 0.17 + i * 0.13, 8.7 - i * 0.16], [x + 0.17 + i * 0.13, 7.15 + i * 0.06], [x + 0.03 + i * 0.13, 7.05 + i * 0.06]], 1.0, q, 0.01)) }
  for (const k of [-1, 1]) { const x = m + k * 3.35; g.column(x, 0.42, 0, 0.5, 0.26, '#a5603e', 1.15); g.column(x, 0.42, 0.5, 1.25, 0.33, '#5f8f3c', 1.05); g.column(x, 0.42, 1.25, 1.6, 0.33, '#75a34a', 0.3) } g.box(m + w * 1 + 0.02 - 0.4 + 1.6, m + w + 2.05, 1.5, 3.7, 0, 0.05, '#2a2926', g.mid)
}
const eaves = (g: Front, H = 12.4) => { const E = g.long; g.wall(0, E, H - 0.4, H - 0.25, WALL); g.box(0, E, H - 0.42, H - 0.24, -0.02, 0.16, '#a8855c'); g.box(0, E, H - 0.24, H, -0.1, 0.5, '#8f6a45'); for (let s = 0.2; s < E; s += 0.42) g.box(s, s + 0.15, H - 0.36, H - 0.22, 0, 0.44, '#7a5636', g.fine) }
/** The other sides: windows in frames of yellow stone, and two gates with round arches in the east. */
const side = (n: number, gates: number[] = []) => (g: Front) => {
  const E = g.long, ax = at(n, 0.6, E - 0.6), F = { frame: WOOD, trim: FRAME, wide: 0.24, deep: 0.05 }; g.storey(0, E, 0, 4.6, WALL, ax.flatMap((x, i): Win[] => (gates.includes(i) ? [{ m: x, w: 2.5, y: 0.02, h: 3.7, arch: 1.22, set: 0.4, door: '#5c2a1f', trim: FRAME, wide: 0.5, deep: 0.1 }] : i % 2 ? [] : [{ m: x, w: 1.1, y: 1.7, h: 1.2, set: 0.3, clear: true, grille: true, ...F }])))
  g.storey(0, E, 4.6, 8.4, WALL, ax.map(x => ({ m: x, w: 1.2, y: 5.25, h: 2.2, set: 0.3, sill: true, ...F }))); g.storey(0, E, 8.4, 12, WALL, ax.map(x => ({ m: x, w: 1.2, y: 9, h: 1.55, set: 0.3, sill: true, ...F }))); eaves(g); g.box(0, E, 0, 0.55, -0.02, 0.06, '#c0b193', g.body, L.stone)
}

// ---------------------------------------------------------------- the church

/** Metres along the church to the east (u) and to the north (v), from the south-western corner of its nave. */
export const N = (u: number, v: number): P2 => [-460.8 + u * 0.985 - v * 0.174, -440 - u * 0.174 - v * 0.985]
const HIGH = 15.8, LONG = 41.6, WIDE = 13.4, PORT: [P2, P2] = [[-455.49, -434.75], [-437.93, -438.35]]
/** The portal: a round arch between double columns with saints, more saints above, and plain brick beside it. */
function portal(g: Front) {
  const E = g.long, m = 4.55, H = 11.2, W = 8.95, both = (f: (k: K) => void) => { f(-1); f(1) }; g.wall(0, W, 0, H - 0.3, ASH, [{ a: m - 1.5, b: m + 1.5, y0: 0, y1: 4.75 }]); g.wall(W, E, 0, H - 0.3, BR); g.box(W, E, 0, 0.8, -0.02, 0.08, RUB, g.body, L.rubble); for (let y = 1; y < H - 0.4; y += 0.62) { g.panel(0, y < 4.7 ? m - 4 : W, y, y + 0.02, 0.006, '#a88c62', L.plain, g.fine); if (y < 4.7) g.panel(m + 4, W, y, y + 0.02, 0.006, '#a88c62', L.plain, g.fine) }
  for (const s of [11, 14.2]) { g.oval(s, 6.2, 0.82, 0.82, 0.05, A3, g.body, 22); g.oval(s, 6.2, 0.6, 0.6, 0.06, A2, g.body, 20); g.oval(s, 6.2, 0.45, 0.45, 0.07, DARK, g.body, 18) } for (const s of [10, 12.5, 15.2]) g.panel(s - 0.1, s + 0.1, 9.2, 9.95, 0.01, DARK, L.plain, g.body)
  // Door
  const y = 3.25; g.panel(m - 1.5, m + 1.5, 0, y, -0.45, '#6d4630', L.plain, g.body); g.plate([[m - 1.85, y], [m + 1.85, y], ...g.bow(m, 3.7, y, 1.85, 14).reverse()], -0.45, '#6d4630', g.body); g.panel(m - 0.02, m + 0.02, 0, 4.7, -0.44, '#2c1a12', L.plain, g.mid); for (let i = 0; i < 9; i++) for (let j = 0; j < 8; j++) g.oval(m - 1.26 + j * 0.36, 0.3 + i * 0.42, 0.04, 0.04, -0.435, '#3b2618', g.fine, 5); for (const k of [-1, 1] as const) g.end(m + k * 1.5, 0, y, -0.45, 0, A2, (-k) as K, g.body)
  const b = g.bow(m, 3, y, 1.5, 14), clean = (l: P2[]) => l.filter((q, j) => !j || Math.hypot(q[0] - l[j - 1][0], q[1] - l[j - 1][1]) > 0.01); g.plate(clean([...b.slice(0, 8).reverse(), [m - 1.5, y], [m - 1.5, 4.75], [m, 4.75]]), 0, ASH.c, g.body, 0, L.stone); g.plate(clean([...b.slice(7), [m + 1.5, 4.75], [m, 4.75]]), 0, ASH.c, g.body, 0, L.stone)
  g.ring(m, 3, y, 1.5, 0.3, 0.16, A3, 0.6, g.body); g.ring(m, 3.6, y, 1.8, 0.32, 0.26, A2, 0.26, g.body); for (let i = 0; i < 11; i++) { const a = 0.14 + i * 0.286; g.oval(m + Math.cos(a) * 1.96, y + Math.sin(a) * 1.96, 0.1, 0.1, 0.3, A3, g.mid, 7, 0.25) } both(k => { g.box(m + k * 1.78 - 0.28, m + k * 1.78 + 0.28, 0, y, 0, 0.24, A3, g.body, L.stone); g.box(m + k * 1.78 - 0.34, m + k * 1.78 + 0.34, y - 0.16, y + 0.05, 0, 0.34, A2, g.mid) }); g.box(m - 0.22, m + 0.22, 4.7, 5.6, 0, 0.44, A3, g.mid); g.oval(m, 5.2, 0.17, 0.26, 0.48, A2, g.mid, 9)
  // Double columns with a saint in a niche between them, and the beam with the words
  both(k => {
    for (const o of [2.38, 3.72]) { const x = m + k * o; g.box(x - 0.26, x + 0.26, 0, 0.95, 0, 0.62, A3, g.body, L.stone); g.box(x - 0.3, x + 0.3, 0.95, 1.1, 0, 0.68, A2, g.mid); g.column(x, 0.36, 1.1, 4.95, 0.2, A3, 0.88); g.column(x, 0.36, 4.95, 5.35, 0.2, A2, 1.5); g.box(x - 0.3, x + 0.3, 5.35, 5.47, 0, 0.68, A3, g.mid) }
    const x = m + k * 3.05; g.panel(x - 0.36, x + 0.36, 2.2, 4.3, 0.012, '#8d7450', L.plain, g.body); g.plate([[x - 0.36, 4.3], [x + 0.36, 4.3], ...g.bow(x, 0.72, 4.3, 0.36, 8).reverse()], 0.012, '#8d7450', g.body); g.ring(x, 0.72, 4.3, 0.36, 0.1, 0.12, A3); g.box(x - 0.42, x + 0.42, 2, 2.2, 0, 0.42, A2, g.mid); g.oval(x, 1.75, 0.22, 0.26, 0.2, A2, g.mid, 9, 0.2); figure(g, x, 2.22, 1.95, 0.2, A3, 0); g.oval(m + k * 1.95, 5.05, 0.27, 0.27, 0.2, A2, g.mid, 10, 0.15)
    g.box(m + k * 3.05 - 1.15, m + k * 3.05 + 1.15, 5.47, 6.3, 0, 0.62, ASH.c, g.body, L.stone); g.box(m + k * 3.05 - 1.3, m + k * 3.05 + 1.3, 6.3, 6.6, 0, 0.88, A3); g.box(m + k * 3 - 1, m + k * 3 + 1, 6.6, 7.35, 0, 0.6, A3, g.body, L.stone); g.box(m + k * 3 - 1.08, m + k * 3 + 1.08, 7.35, 7.47, 0, 0.7, A2, g.mid); figure(g, m + k * 3, 7.47, 1.95, 0.32, '#cdb488', k as K); g.oval(m + k * 3, 10.15, 0.42, 0.24, 0.1, A2, g.mid, 10, 0.3)
  })
  g.box(m - 1.9, m + 1.9, 5.6, 6.2, 0, 0.36, A3, g.body, L.stone); g.box(m - 1.9, m + 1.9, 6.3, 6.5, 0, 0.55, A2); letters(g, 'IESV OMNE', m - 1.62, 5.76, 0.052, 0.375, '#7d6440')
  g.oval(m, 7.02, 0.42, 0.5, 0.22, A2, g.mid, 12, 0.12); g.oval(m, 7.02, 0.27, 0.34, 0.27, A3, g.mid, 10); g.oval(m, 7.72, 0.32, 0.22, 0.4, A2, g.mid, 10); g.panel(m - 0.44, m + 0.44, 7.9, 9.55, 0.012, '#8d7450', L.plain, g.body); g.plate([[m - 0.44, 9.55], [m + 0.44, 9.55], ...g.bow(m, 0.88, 9.55, 0.44, 8).reverse()], 0.012, '#8d7450', g.body); g.ring(m, 0.88, 9.55, 0.44, 0.13, 0.16, A3); both(k => g.box(m + k * 0.51 - 0.07, m + k * 0.51 + 0.07, 7.9, 9.55, 0, 0.16, A3, g.mid)); figure(g, m, 7.92, 1.75, 0.2, '#d6bf96', 0)
  g.box(0, E, H - 0.34, H - 0.16, -0.05, 0.16, A2); g.box(0, E, H - 0.16, H + 0.02, -0.1, 0.42, A3)
}
/** Two pointed openings under one round arch, with a carved ledge. */
function twin(g: Front, m: number, y: number, d = 0) { g.panel(m - 0.92, m + 0.92, y, y + 2.5, d + 0.012, DARK, L.plain, g.body); g.plate([[m - 0.92, y + 2.5], [m + 0.92, y + 2.5], ...g.bow(m, 1.84, y + 2.5, 0.92, 12).reverse()], d + 0.012, A3, g.body); g.ring(m, 1.84, y + 2.5, 0.92, 0.24, d + 0.14, A2); for (const k of [-1, 1]) { g.box(m + k * 1.04 - 0.12, m + k * 1.04 + 0.12, y, y + 2.5, d, d + 0.14, A2, g.mid); g.plate([[m + k * 0.46 - 0.38, y + 2.45], [m + k * 0.46 + 0.38, y + 2.45], ...g.bow(m + k * 0.46, 0.76, y + 2.45, 0.38, 8).reverse()], d + 0.02, DARK, g.body); g.ring(m + k * 0.46, 0.76, y + 2.45, 0.38, 0.08, d + 0.08, A3) } g.column(m, d + 0.05, y, y + 2.45, 0.07, A3); g.oval(m, y + 3.05, 0.17, 0.17, d + 0.05, DARK, g.mid, 10); g.box(m - 1.35, m + 1.35, y - 0.2, y, d, d + 0.3, A2); for (let i = 0; i < 9; i++) g.oval(m - 1.15 + i * 0.29, y - 0.55 - (i % 2) * 0.12, 0.2, 0.26, d + 0.12, i % 2 ? A2 : A3, g.mid, 8, 0.3) }
/** The wall of the nave, brick in the west and cut stone in the east. */
function south(g: Front) { const E = g.long, a = 23.5; g.storey(0, a, 5, HIGH - 0.4, BR, [4.6, 12.2, 19.6].map((m): Win => ({ m, w: 1.25, y: 12, h: 1.75, arch: 0.6, set: 0.3, frame: '#5f7484', clear: true, trim: A3, wide: 0.26 }))); g.wall(a, E, 0, HIGH - 0.4, ASH); for (let y = 0.8; y < HIGH - 0.5; y += 0.62) g.panel(a, E, y, y + 0.02, 0.006, '#a88c62', L.plain, g.fine); twin(g, 32.4, 10.1); g.box(0, E, HIGH - 0.75, HIGH - 0.4, -0.05, 0.12, A2); g.box(0, E, HIGH - 0.4, HIGH, -0.1, 0.42, A3) }
function north(g: Front) { const E = g.long; g.wall(0, E, 5, HIGH - 0.4, { c: RUB }); g.panel(0, E, 5, HIGH - 0.75, 0.01, RUB, L.rubble, g.body); twin(g, E - 32.4, 10.1, 0.02); for (const m of [6, 15, 24].map(s => E - s)) g.panel(m - 0.3, m + 0.3, 11, 13, 0.02, DARK, L.plain, g.body); g.box(0, E, HIGH - 0.75, HIGH - 0.4, -0.05, 0.12, A2); g.box(0, E, HIGH - 0.4, HIGH, -0.1, 0.42, A3) }
function east(g: Front) { const E = g.long; g.wall(0, E, 0, HIGH - 0.4, ASH); for (let y = 0.8; y < HIGH - 0.5; y += 0.62) g.panel(0, E, y, y + 0.02, 0.006, '#a88c62', L.plain, g.fine); for (const s of [0.55, E - 0.55, E * 0.34, E * 0.66]) g.box(s - 0.5, s + 0.5, 0, HIGH - 0.75, 0, 0.45, ASH.c, g.body, L.stone); g.oval(E / 2, 11.4, 1, 1, 0.05, A3, g.body, 22); g.oval(E / 2, 11.4, 0.72, 0.72, 0.06, DARK, g.body, 20); g.box(0, E, HIGH - 0.75, HIGH - 0.4, -0.05, 0.55, A2); g.box(0, E, HIGH - 0.4, HIGH, -0.1, 0.8, A3) }
/** The chapels in the north: low plastered walls, arches in the west, a round window at the eastern end. */
function chapels(g: Front) { const E = g.long; g.storey(0, E, 0, 5.4, plain('#d6c4a0'), at(5, E * 0.45, E - 0.8).map((m): Win => ({ m, w: 1.6, y: 0.02, h: 2.7, arch: 0.8, dark: true, trim: BR.c, wide: 0.2 }))); g.box(0, E, 5.2, 5.5, -0.05, 0.35, '#b08a62') }
function chapelEnd(g: Front) { const E = g.long; g.wall(0, E, 0, 5.4, plain('#d6c4a0')); g.oval(E * 0.6, 3.9, 0.5, 0.5, 0.03, A2, g.body, 16); g.oval(E * 0.6, 3.9, 0.36, 0.36, 0.04, DARK, g.body, 14); g.panel(E * 0.6 - 1, E * 0.6 + 1, 0.1, 2.2, 0.03, '#6d4a34', L.plain, g.body); for (let i = 0; i < 6; i++) g.panel(E * 0.6 - 1, E * 0.6 + 1, 0.3 + i * 0.34, 0.33 + i * 0.34, 0.036, '#4a3022', L.plain, g.fine) }
/** Low rooms of brick beside the street, with small barred windows. */
const annex = (g: Front) => { const E = g.long; g.storey(0, E, 0, 3.6, BR, E > 2 ? at(Math.max(1, Math.round(E / 2.6)), 0.4, E - 0.4).map((m): Win => ({ m, w: 0.62, y: 1.3, h: 1.05, set: 0.3, frame: DARK, clear: true, grille: true })) : []); g.box(0, E, 3.4, 3.62, -0.05, 0.3, '#b08a62') }
const ashlar = (g: Front) => { const E = g.long; g.wall(0, E, 0, 5.4, ASH); for (let y = 0.8; y < 5.2; y += 0.62) g.panel(0, E, y, y + 0.02, 0.006, '#a88c62', L.plain, g.fine) }
/** The iron fence of the forecourt, with an open gate in front of the portal. */
const FENCE: P2[][] = [[[-452.7, -432.35], [-451.6, -432.6]], [[-449.4, -433.05], [-437.9, -435.1]]]
export function guardEsteban(world: Collision) { for (const p of FENCE) world.addRail(p.flat(), 1.8) }
/** A buttress: four corners, height, and a small roof. */
const BUTT: [number, number, number, number, string][] = [[8.1, -5.4, 1.5, 17, 'b'], [15.6, -5.4, 1.5, 17, 'b'], [25, -4.6, 2, 17.2, 's'], [8.1, WIDE, 1.5, 16.6, 'r'], [15.6, WIDE, 1.5, 16.6, 'r'], [24.4, WIDE, 1.5, 16.6, 'r'], [33 + 5.4, WIDE, 1.6, 16.6, 'r']]
const BELL = 3, TU = 4.1, TV = -1.3, bellSquare = (e = 0): P2[] => [N(TU + e, TV + e), N(TU + BELL - e, TV + e), N(TU + BELL - e, TV + BELL - e), N(TU + e, TV + BELL - e)]
/** The tower: a brick shaft, two open floors with bells. */
function bells(g: Front) {
  const E = g.long, m = E / 2, C = '#e5cda6'; g.wall(0, E, 9, 17, BR); g.box(0, E, 16.8, 17.1, -0.05, 0.24, C); for (const [y, h] of [[17.1, 3.6], [20.9, 3.1]]) { g.storey(0, E, y, y + h, BR, [{ m, w: 1.05, y: y + 0.55, h: h - 1.15, arch: 0.52, dark: true }]); g.ring(m, 1.05, y + h - 1.12, 0.52, 0.16, 0.06, C); for (const s of [0.24, E - 0.24]) g.box(s - 0.24, s + 0.24, y, y + h, 0, 0.08, C, g.body); g.box(-0.02, E + 0.02, y + h - 0.02, y + h + 0.22, -0.05, 0.3, C); g.column(m, -0.5, y + 0.95, y + 1.6, 0.36, '#4f6a5a', 0.45); g.box(m - 0.45, m + 0.45, y + 1.65, y + 1.8, -0.6, -0.4, '#4a3a2c', g.mid) } g.box(-0.05, E + 0.05, 24.2, 24.42, -0.05, 0.42, C)
}

export const ESTEBAN: House[] = [
  { name: 'Palacio de San Esteban', s: 97, at: [-480, -463], far: 40, h: () => 12.4, side: '#ddd3bb', bare: true, fit: true,
    fronts: [[[[-489.54, -425.7], [-452.78, -431.97]], street], [[[-459.65, -458.91], [-466.57, -502.68]], side(11, [0, 7])], [[[-466.57, -502.68], [-474.44, -501.13], [-474.08, -499.71], [-501.56, -494.33], [-502.01, -495.67], [-509.49, -494.34]], side(11)], [[[-509.49, -494.34], [-502.05, -447.23]], side(12)], [[[-502.05, -447.23], [-494.16, -448.6]], side(2)], [[[-494.16, -448.6], [-489.54, -425.7]], side(6)], [[[-452.78, -431.97], [-453.25, -435.24]], g => { g.wall(0, g.long, 0, 12, WALL); eaves(g) }]],
    roof: (t: Batch) => { tileRing(t, [[-459.65, -458.91], [-466.57, -502.68], [-509.49, -494.34], [-502.05, -447.23]], 12.42, 0.55, 4.3, 1.9, CLAY); gable(t, [[-490.1, -425.2], [-452.3, -431.6], [-453.9, -440.6], [-491.9, -434.4]], 12.4, 2.1, '#b38461', 4.4); gable(t, [[-484.1, -434.6], [-494.7, -432.6], [-497.5, -449.5], [-486.8, -451.2]], 12.42, 2, CLAY, 1) } },
  { name: 'church of San Esteban', s: -1, at: [-444, -450], far: 24, h: (_, x, z) => (x < -459 && z < -451 ? 12.4 : 5.4), side: '#d6c4a0', bare: true,
    fronts: [[PORT, portal], [[[-437.93, -438.35], [-437.44, -435.25], [-429.99, -436.36]], annex], [[[-430.16, -436.91], [-427.04, -437.26], [-426.39, -439.83], [-426.55, -440.9]], annex], [[[-426.55, -440.9], [-425.58, -440.93], [-426.73, -445]], g => g.wall(0, g.long, 0, 5.4, plain('#e6d6b2'))], [[[-426.73, -445], [-420.36, -446.12]], ashlar], [[[-420.36, -446.12], [-420.91, -449.31], [-419.86, -449.46], [-421.06, -457.12]], ashlar], [[[-423.71, -466.74], [-435.81, -464.51], [-459.88, -460.21]], chapels], [[[-421.06, -457.12], [-422.08, -457], [-423.71, -466.74]], chapelEnd]],
    loose: f => {
      south(f([N(0, 0), N(LONG, 0)], HIGH)); north(f([N(LONG, WIDE), N(0, WIDE)], HIGH)); east(f([N(LONG, 0), N(LONG, WIDE)], HIGH)); { const g = f([N(0, WIDE), N(0, 0)], HIGH); g.wall(0, g.long, 5, HIGH, BR); g.box(0, g.long, HIGH - 0.4, HIGH, -0.1, 0.42, A3) }
      for (const p of FENCE) for (const q of [p, [...p].reverse()]) { const g = f(q, 2.4), E = g.long; g.box(0, E, 0, 0.42, -0.14, 0.14, '#c9b48e', g.body, L.stone); g.flat(0, E, 0.42, -0.14, 0.16, '#d6c4a0', false, g.body); g.rail(0, E, 0.42, 2.1, 0, { k: 0, c: IRON }, 0); for (const y of [0.55, 1.95]) g.box(0, E, y, y + 0.05, -0.02, 0.02, IRON, g.mid); for (let s = 0; s <= E + 0.01; s += E / Math.max(1, Math.round(E / 2.3))) g.box(s - 0.04, s + 0.04, 0.42, 2.35, -0.04, 0.04, IRON, g.mid) }
      // Ends of the southern chapels, buttresses, tower
      { const g = f([N(22.2, -5.7), N(22.2, 0)], 11.2); g.wall(0, g.long, 0, 11.2, BR); g.box(0, g.long, 10.9, 11.2, -0.05, 0.3, A3) } { const g = f([N(4.4, 0), N(4.4, -5.9)], 11.2); g.wall(0, g.long, 0, 11.2, BR) }
      for (const [u, v, w, h, kind] of BUTT) { const d = v < 0 ? -v : 5.6, v0 = v < 0 ? v : v, c = [N(u, v0), N(u + w, v0), N(u + w, v0 + d), N(u, v0 + d)]; for (let i = 0; i < 4; i++) { const g = f([c[i], c[(i + 1) % 4]], h), E = g.long; if (kind === 's') g.wall(0, E, 0, h - 0.3, ASH); else { g.wall(0, E, 4, h - 0.3, BR); if (E > 3) g.panel(0.35, E - 0.35, 4, h - 0.7, 0.012, RUB, L.rubble, g.body) } g.box(0, E, h - 0.55, h - 0.3, -0.05, 0.16, A2); g.box(0, E, h - 0.3, h, -0.1, 0.4, A3) } }
      const s = bellSquare(); s.forEach((p, i) => bells(f([p, s[(i + 1) % 4]], 24.4)))
    },
    roof: (t: Batch) => {
      const up = ([x, z]: P2, y: number) => [x, y, z]
      gable(t, [N(LONG + 0.4, -0.4), N(LONG + 0.4, WIDE + 0.4), N(-0.3, WIDE + 0.4), N(-0.3, -0.4)].slice(1).concat([N(LONG + 0.4, -0.4)]) as P2[], HIGH + 0.02, 2.9, CLAY, 5.5)
      tiled(t, up(N(4.1, -6.2), 11.24), up(N(22.4, -5.9), 11.24), up(N(22.4, 0), 12), up(N(4.1, 0), 12), CLAY); tiled(t, up(N(LONG, WIDE + 6.9), 5.5), up(N(4, WIDE + 6.9), 5.5), up(N(4, WIDE), 7.8), up(N(LONG, WIDE), 7.8), '#b08664')
      for (const [u, v, w, h] of BUTT) { const d = v < 0 ? -v : 5.6; gable(t, [N(u + w / 2 - w / 2 - 0.3, v + d), N(u - 0.3, v - 0.35), N(u + w + 0.3, v - 0.35), N(u + w + 0.3, v + d)], h + 0.02, 0.55, CLAY, 0.6) }
      const m = pyramid(t, bellSquare(0.05), 24.44, 0.45, 1.05, CLAY); turned(t, m[0], m[1], [[0.09, 25.3], [0.06, 25.9], [0.24, 26.05], [0.24, 26.35], [0.05, 26.5], [0.035, 27.9]], '#4a4640', 8); cross(t, m, 27.5, 0.35)
      pyramid(t, [[-433.8, -435.3], [-429.8, -435.9], [-426.6, -437], [-426, -440.6], [-433.2, -441.2]], 3.64, 0.3, 1.5, '#b08664'); tiled(t, up([-437.6, -434.9], 3.64), up([-433.6, -435.5], 3.64), up([-433.2, -441], 5), up([-437.6, -440.3], 5), '#b08664')
    } },
]
