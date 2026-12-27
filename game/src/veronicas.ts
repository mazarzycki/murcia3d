import type { Batch } from './chunk'
import { brick, plain, stone, type Front, type Hole, type Win } from './fronts'
import { colour as tone, type P2 } from './granvia'
import { at, bowl, gable, shopOf, shops, tiled, turned, type House } from './parts'
import { L } from './textures'

/**
 * Plano de San Francisco: the market hall of Verónicas (Pedro Cerdán, 1916), the church behind it, the Almudí and the houses beside them.
 * Outlines come from the land registry. The size of the market comes from a study of its structure, everything else was measured and
 * described by eye on photographs. No photograph is used in the game. See FACTS.md for what is known and what is a guess.
 */

// ---------------------------------------------------------------- the market

const BR = brick('#c39a72'), ARCH = '#a97f5e', W = '#ece6d8', SHADE = '#d8d1c0', JOINT = '#bfb7a6', SAND = '#d9bd90', STEEL = '#8b9196', FRAME = '#3d4744'
/** Heights: plinth, white piers, where the brick ends at the corners, inner towers. */
const PLINTH = 1.48, PIER = 4.57, EAVES = 7.1, INNER = 9.94, KEEL = 12.62
/** The hall lies turned: middle, direction from west to east, half length and half width. */
const MX = -506.02, MZ = 10.18, UX = 0.9065, UZ = 0.4221, LONG = 54.37, HALF = 8.83
const hall = (u: number, v: number): P2 => [MX + UX * u - UZ * v, MZ + UZ * u + UX * v]
/** Square pieces have to stand along the walls. */
const SQUARE = Math.atan2(UZ, UX) + Math.PI / 4, R2 = Math.SQRT2
const square = (t: Batch, [x, z]: P2, line: P2[], c: string) => turned(t, x, z, line.map(([r, y]): P2 => [r * R2, y]), c, 4, SQUARE)

/** White stones with joints. */
function blocks(g: Front, a: number, b: number, y0: number, y1: number, d: number, n: number) {
  g.box(a, b, y0, y1, 0, d, W)
  for (let i = 1; i < n; i++) { const y = y0 + ((y1 - y0) * i) / n; g.panel(a, b, y - 0.025, y + 0.025, d + 0.006, JOINT, L.plain, g.mid) }
  for (let i = 0; i < n; i++) { const m = a + (b - a) * (i % 2 ? 0.62 : 0.4); g.panel(m - 0.02, m + 0.02, y0 + ((y1 - y0) * i) / n, y0 + ((y1 - y0) * (i + 1)) / n, d + 0.006, JOINT, L.plain, g.fine) }
}
/** Slats of iron in an arch: from y0 to the top, with a lower edge that hangs down in the middle. */
function slats(g: Front, m: number, r: number, spring: number, y0: number, sag: number, d: number) {
  const half = (y: number) => (y < spring ? r : Math.sqrt(Math.max(0, r * r - (y - spring) ** 2)))
  for (let y = y0 - sag; y < spring + r - 0.12; y += 0.235) {
    const h = half(y), hang = y < y0 ? h * Math.sqrt(Math.max(0, 1 - ((y0 - y) / sag) ** 2)) : h
    if (hang > 0.15) g.panel(m - hang, m + hang, y, y + 0.1, d, STEEL, L.plain, g.mid)
  }
  for (let k = -3; k < 4; k++) { const x = (k / 3.6) * r, top = spring + Math.sqrt(r * r - x * x), low = y0 - sag * Math.sqrt(1 - (x / r) ** 2); g.panel(m + x - 0.03, m + x + 0.03, low, top, d + 0.02, '#a4aaae', L.plain, g.mid) }
}
/** What you see through the open gate: stalls with fruit under lamps, and iron beams above. */
function stalls(g: Front, m: number, half: number, d: number, top: number) {
  g.panel(m - half, m + half, 0, 3.3, d, '#6b5b4c', L.plain, g.body, 0.85); g.panel(m - half, m + half, 3.3, 3.75, d + 0.02, '#8f8779'); g.panel(m - half, m + half, 3.75, top, d + 0.01, '#57504a')
  for (let i = -2; i < 3; i++) { const x = (i / 2.5) * half; g.plate([[m + x - 0.04, 3.75], [m + x + 0.04, 3.75], [m + x * 0.55 + 0.04, top - 0.3], [m + x * 0.55 - 0.04, top - 0.3]], d + 0.03, '#2f5a50', g.mid) } for (let y = 4.4; y < top - 0.4; y += 0.9) g.panel(m - half, m + half, y, y + 0.07, d + 0.035, '#2f5a50', L.plain, g.mid)
  for (const k of [-1, 1]) {
    const a = m + k * half * 0.32, b = m + k * half * 0.98, x0 = Math.min(a, b), x1 = Math.max(a, b), n = 10, w = (x1 - x0) / n
    g.panel(x0, x1, 0, 0.82, d + 0.06, '#b7ae9d', L.plain, g.mid); g.panel(x0, x1, 2.35, 2.72, d + 0.06, k > 0 ? '#2f6b4f' : '#8e2f2a', L.plain, g.mid); g.panel(x0 + 0.08, x1 - 0.08, 2.22, 2.32, d + 0.07, '#fff0c8', L.plain + 0.3, g.mid)
    for (let row = 0; row < 4; row++) { // crates, each with fruit of one kind
      const y = 0.82 + row * 0.27; g.panel(x0, x1, y, y + 0.13, d + 0.085 - row * 0.004, row % 2 ? '#a9814f' : '#b98f5b', L.plain, g.mid)
      for (let i = 0; i < n; i++) { const kind = (Math.floor(i / 3.4) + row * 2 + (k > 0 ? 1 : 0)) % 7; g.oval(x0 + (i + 0.5) * w, y + 0.17 + ((i * 7) % 3) * 0.012, w * 0.56, 0.085, d + 0.082 - row * 0.004, ['#d9622b', '#5f8a3a', '#c8372e', '#e0b23a', '#7a4a7c', '#87a64b', '#d98a3a'][kind], g.mid, 8) }
    }
  }
  g.panel(m - half * 0.28, m + half * 0.28, 0, 2.6, d + 0.04, '#b5a78f', L.plain, g.body); g.panel(m - half * 0.22, m + half * 0.22, 3.42, 3.56, d + 0.05, '#fff2d0', L.plain + 0.3, g.mid)
}
/** One end of the hall, towards the Almudí and towards Calle San Julián: a great arch between two towers, and slender windows. */
function marketEnd(g: Front) {
  const E = g.long, m = E / 2, both = (f: (k: 1 | -1) => void) => { f(-1); f(1) }, span = (k: number, a: number, b: number): [number, number] => (k > 0 ? [m + a, m + b] : [m - b, m - a]), r = 1.82, spring = 6.83
  // Walls: straight up to the eaves, then the slopes of the roof and the steps in the middle
  const slim = (k: number): Win[] => [4.4, 5.27, 6.14, 7.01].map((o, i): Win => ({ m: m + k * o, w: 0.58, y: 5.06, h: 1.6, arch: 0.29, set: 0.26, clear: true, frame: (i + k) % 2 ? FRAME : '#4d5653' }))
  g.storey(0, E, 0, 8.7, BR, [...slim(-1), ...slim(1), { m, w: r * 2, y: 0, h: spring + r, arch: r, dark: true }], 0, [{ a: 0, b: 1.1, y0: EAVES, y1: 8.7 }, { a: E - 1.1, b: E, y0: EAVES, y1: 8.7 }, ...steps(g, m)])
  both(k => { const [a, b] = span(k, 0, 2.42); g.panel(a, b, 8.7, 10.35, 0, BR.c, L.brickwork); g.back(a, b, 7, 10.35, -0.5, BR.c) })
  both(k => { // the wall below the slope, and the white moulding on it
    const x = (o: number) => m + k * o, rake = (o: number) => 9.3 - (o - 3.5) * 0.552
    const p: P2[] = [[x(2.4), 8.7], [x(4.58), 8.7], [x(3.5), rake(3.5)], [x(2.4), rake(3.5) + 0.3]]; g.plate(k > 0 ? p : p.reverse(), 0, BR.c, g.body, 0, L.brickwork)
    const line = (o0: number, o1: number, lo: number, hi: number, d: number, c: string, thick: number) => { const q: P2[] = [[x(o0), rake(o0) + lo], [x(o1), rake(o1) + lo], [x(o1), rake(o1) + hi], [x(o0), rake(o0) + hi]]; g.board(k > 0 ? q : q.reverse(), d, c, thick) }
    line(3.4, 7.95, -0.02, 0.2, 0.12, SHADE, 0.62); line(3.4, 7.95, 0.2, 0.5, 0.26, W, 0.8)
    for (let i = 0; i < 9; i++) { const o0 = 3.5 + i * 0.5, o1 = o0 + 0.5; const q: P2[] = [[x(o0), 6.5], [x(o1), 6.5], [x(o1), rake(o1)], [x(o0), rake(o0)]]; if (o1 < 8) backing(g, k > 0 ? q : q.reverse(), -0.5) }
  })
  // Plinth and white piers
  both(k => { for (const [a, b, d] of [[1.82, 2.42, 0.34], [2.42, 3.52, 0.34], [3.52, m - 1.1, 0.12], [m - 1.1, m + 0.02, 0.36]]) { const [p, q] = span(k, a, b); g.box(p, q, 0, PLINTH, -0.02, d, SAND, g.body, L.stone); if (d < 0.2) g.box(p, q, PLINTH - 0.1, PLINTH, 0, d + 0.05, '#c9ab7c', g.mid) } })
  both(k => {
    const [a, b] = span(k, 2.42, 3.52), [c, e] = span(k, m - 1.1, m)
    blocks(g, a, b, PLINTH, 5.5, 0.28, 7); g.box(a + 0.06, b - 0.06, 5.5, INNER, 0, 0.2, BR.c, g.body, L.brickwork)
    blocks(g, c, e, PLINTH, PIER, 0.28, 5); g.box(c + 0.04, e - 0.04, PIER, EAVES, 0, 0.2, BR.c, g.body, L.brickwork)
    // The jambs of the arch, with their capitals
    const [p, q] = span(k, 1.82, 2.4); g.box(p, q, PLINTH, 5.62, -0.3, 0.2, W); g.box(p - 0.06, q + 0.06, PLINTH, PLINTH + 0.3, 0, 0.27, SHADE, g.mid); g.box(p - 0.05, q + 0.05, 5.62, 5.78, -0.3, 0.27, SHADE, g.mid); g.box(p - 0.1, q + 0.1, 5.78, 5.98, -0.32, 0.36, W); g.box(p, q, 5.98, spring, -0.3, 0.2, W)
  })
  g.ring(m, r * 2, spring, r, 0.5, 0.2, W, 0.5, g.body); g.ring(m, r * 2 + 0.72, spring, r + 0.36, 0.14, 0.28, SHADE, 0.1)
  // Iron: slats above, a beam with holes, and the two leaves of the gate standing open
  slats(g, m, r - 0.02, spring, 4.9, 0.85, -0.42)
  g.panel(m - r, m + r, 5.62, 5.7, -0.38, '#a4aaae', L.plain, g.mid); g.panel(m - r, m + r, 6.02, 6.1, -0.38, '#a4aaae', L.plain, g.mid); for (let i = 0; i < 9; i++) { const x = m - r + ((i + 0.5) * r * 2) / 9; g.oval(x, 5.86, 0.15, 0.09, -0.375, '#23282b', g.fine, 8) }
  both(k => { for (let i = 0; i < 6; i++) { const x = m + k * (r - 0.06 - i * 0.085); g.box(x - 0.018, x + 0.018, 0.05, 3.2 + i * 0.1, -0.9 + i * 0.02, -0.86 + i * 0.02, '#2b3134', g.mid) } for (const y of [0.3, 1.5, 3]) { const [a, b] = span(k, r - 0.55, r); g.box(a, b, y, y + 0.06, -0.92, -0.86, '#2b3134', g.mid) } })
  stalls(g, m, r, -1.36, 8.5)
  // Slender windows: columns on small feet, arches of brick, and round stones above
  both(k => {
    const [a, b] = span(k, 3.93, 7.48); g.box(a, b, 4.66, 5.04, 0, 0.14, SHADE)
    for (let i = 0; i < 5; i++) {
      const x = m + k * (3.965 + i * 0.87), end = i === 0 || i === 4
      g.box(x - 0.15, x + 0.15, 4.42, 5.06, 0, 0.32, W, g.mid); g.column(x, 0.17, 5.06, 5.2, 0.14, SHADE, 0.9); g.column(x, 0.17, 5.2, 6.08, 0.105, W, 0.9); g.column(x, 0.17, 6.08, 6.2, 0.1, SHADE, 1.4); g.box(x - 0.16, x + 0.16, 6.2, 6.34, 0, 0.33, W, g.mid)
      g.box(x - 0.13, x + 0.13, 6.34, end ? 6.78 : 6.92, 0, 0.2, W, g.mid)
      if (!end) { g.oval(x, 7.12, 0.23, 0.23, 0.27, W, g.body, 14); g.oval(x, 7.12, 0.16, 0.16, 0.285, SHADE, g.fine, 12); g.ring(x, 0.46, 7.12, 0.23, 0.001, 0.27, SHADE, 0.26); g.ring(x, 0.46, 7.12, -0.23, -0.001, 0.27, SHADE, 0.26) }
    }
    for (let i = 0; i < 4; i++) g.ring(m + k * (4.4 + i * 0.87), 0.6, 6.37, 0.3, 0.26, 0.02, ARCH, 0.02)
  })
  // The middle: two fluted strips, the arms of the city, small blocks, and a gable
  both(k => { const [a, b] = span(k, 0.5, 1.02); g.box(a, b, 8.95, 11.05, 0, 0.42, W); for (const q of [0.14, 0.26, 0.38]) g.panel(a + q - 0.025, a + q + 0.025, 9.3, 10.9, 0.428, '#c6bfae', L.plain, g.mid); g.box(a - 0.05, b + 0.05, 8.95, 9.2, 0, 0.5, SHADE, g.mid); g.oval(m + k * 0.82, 8.78, 0.25, 0.25, 0.44, W, g.body, 14); g.oval(m + k * 0.82, 8.78, 0.16, 0.16, 0.46, SHADE, g.fine, 12) })
  g.box(m - 0.5, m + 0.5, 8.95, 11.05, 0, 0.26, SHADE); g.plate([[m - 0.26, 8.4], [m + 0.26, 8.4], [m + 0.36, 9.05], [m - 0.36, 9.05]], 0.5, W, g.body, 0.5)
  g.oval(m, 9.75, 0.42, 0.56, 0.36, W, g.mid, 16, 0.12); g.plate([[m, 9.24], [m + 0.24, 9.46], [m + 0.27, 10.05], [m - 0.27, 10.05], [m - 0.24, 9.46]], 0.4, W, g.mid, 0.1); for (const y of [9.52, 9.72, 9.9]) both(k => g.oval(m + k * 0.12, y, 0.06, 0.045, 0.415, '#b9b09c', g.fine, 6))
  g.box(m - 0.3, m + 0.3, 10.1, 10.2, 0.2, 0.42, W, g.mid); for (let i = -2; i < 3; i++) g.oval(m + i * 0.13, 10.29, 0.05, 0.09, 0.4, W, g.mid, 7); both(k => { for (let i = 0; i < 7; i++) g.oval(m + k * (0.4 - Math.sin(i * 0.5) * 0.05), 10.35 - i * 0.19, 0.075, 0.085, 0.36, i % 2 ? W : SHADE, g.fine, 7, 0.2) })
  for (let i = -3; i < 4; i++) g.box(m + i * 0.14 - 0.04, m + i * 0.14 + 0.04, 10.62, 10.9, 0.26, 0.36, W, g.fine)
  g.box(m - 1.1, m + 1.1, 11.05, 11.2, -0.5, 0.5, SHADE); for (let i = -3; i < 4; i++) g.box(m + i * 0.36 - 0.09, m + i * 0.36 + 0.09, 11.2, 11.46, 0.3, 0.78, W, g.mid); g.box(m - 1.1, m + 1.1, 11.2, 11.46, -0.5, 0.42, W); g.box(m - 1.42, m + 1.42, 11.46, 11.68, -0.62, 0.95, W); g.back(m - 1.42, m + 1.42, 11.05, 11.68, -0.62, W)
  g.board([[m - 1.42, 11.68], [m + 1.42, 11.68], [m, 12.3]], 0.88, W, 1.5); g.plate([[m - 0.95, 11.74], [m + 0.95, 11.74], [m, 12.14]], 0.89, SHADE, g.mid)
  // Steps beside it
  both(k => { const [a, b] = span(k, 1.02, 1.72), [c, e] = span(k, 1.72, 2.45); g.box(a, b, 10.35, 10.62, -0.5, 0.1, BR.c, g.body, L.brickwork); g.box(a, b, 10.62, 11.02, -0.55, 0.26, W); g.back(a, b, 10.35, 11.02, -0.55, W); g.box(c, e, 10.35, 10.5, -0.5, 0.14, SHADE); g.box(c, e, 10.3, 10.52, -0.55, 0.26, W); g.back(c, e, 10.3, 10.52, -0.55, W) })
}
/** The wall above the eaves is cut like stairs, the slopes are laid over it. */
function steps(g: Front, m: number): Hole[] {
  const out: Hole[] = [], rake = (o: number) => 9.3 - (o - 3.5) * 0.552
  for (let i = 0; i < 12; i++) { const o0 = 3.5 + (i * (m - 1.1 - 3.5)) / 12, o1 = 3.5 + ((i + 1) * (m - 1.1 - 3.5)) / 12, y0 = rake(o0) + 0.22; if (y0 < 8.7) out.push({ a: m + o0, b: m + o1, y0, y1: 8.7 }, { a: m - o1, b: m - o0, y0, y1: 8.7 }) }
  return out
}
/** Only the far side of a wall. */
function backing(g: Front, p: P2[], d: number) { const a = Math.min(...p.map(q => q[0])), b = Math.max(...p.map(q => q[0])), y1 = Math.min(p[2][1], p[3][1]) + 0.15; g.back(a, b, 6.9, y1, d, BR.c) }

/** Long side: 21 bays with a wide arched window above brick, and the side door in the middle one. */
function marketSide(g: Front) {
  const E = g.long, wide = 5.52, w = (E - wide) / 20, from = (i: number) => (i <= 10 ? i * w : i * w - w + wide)
  const list: Win[] = [], holes: Hole[] = []
  for (let i = 0; i < 21; i++) { const m = (from(i) + from(i + 1)) / 2; list.push(i === 10 ? { m, w: 3.7, y: 0, h: 6.6, arch: 1.85, dark: true } : { m, w: 3.6, y: 3.95, h: 2.65, arch: 1.8, many: 4, set: 0.36, clear: true, frame: FRAME }) }
  g.storey(0, E, 0, EAVES, BR, list, 0, holes)
  for (let i = 0; i < 21; i++) {
    const a = from(i), b = from(i + 1), m = (a + b) / 2, door = i === 10, half = door ? 1.85 : 1.8
    g.ring(m, half * 2, 6.6 - half, half, 0.3, 0.14, W, 0.14, g.body)
    if (door) {
      for (const k of [-1, 1]) { const x = m + k * (half + 0.15); g.box(x - 0.15, x + 0.15, PLINTH, 4.75, 0, 0.14, W); g.box(x - 0.24, x + 0.24, 4.55, 4.8, 0, 0.24, W, g.mid); g.box(x - 0.2, x + 0.2, 0, PLINTH, 0, 0.24, SAND, g.body, L.stone) }
      slats(g, m, half - 0.02, 4.75, 3.7, 0.5, -0.42); stalls(g, m, half, -1.36, 6.5)
    } else {
      for (const k of [-1, 1]) { const x = m + k * (half + 0.15); g.box(x - 0.15, x + 0.15, 3.95, 4.8, 0, 0.14, W, g.mid) }
      g.box(m - half - 0.38, m + half + 0.38, 3.72, 3.95, 0, 0.24, W); g.panel(m - half, m + half, 4.78, 4.86, -0.34, FRAME, L.plain, g.mid) // sill and the bar where the round part begins
      g.box(a, b, 0, PLINTH, -0.02, 0.1, SAND, g.body, L.stone); g.box(a, b, PLINTH - 0.1, PLINTH, 0, 0.15, '#c9ab7c', g.mid)
      if (i % 3 === 1) g.panel(m - 0.9, m + 0.9, 2.1, 2.5, 0.012, '#a98260', L.plain, g.fine) // darker bricks where the wall was mended
    }
  }
  g.box(0, E, EAVES - 0.22, EAVES, -0.02, 0.12, SHADE); g.box(0, E, EAVES, EAVES + 0.24, -0.5, 0.3, W); g.panel(0, E, EAVES + 0.24, EAVES + 0.32, 0.26, '#8f8a80', L.plain, g.mid)
  for (let i = 0; i <= 21; i++) { // piers: white stone below, brick above
    const end = i === 0 || i === 21, x = Math.min(E - 0.55, Math.max(0.55, from(i))), h = end ? 0.55 : i === 10 || i === 11 ? 0.55 : 0.44
    g.box(x - h - 0.05, x + h + 0.05, 0, PLINTH, 0, 0.4, SAND, g.body, L.stone); blocks(g, x - h, x + h, PLINTH, PIER, 0.32, 5); g.box(x - h + 0.04, x + h - 0.04, PIER, EAVES, 0, 0.24, BR.c, g.body, L.brickwork)
    if (!end) g.box(x - h - 0.02, x + h + 0.02, EAVES - 0.4, EAVES, 0, 0.32, W, g.mid)
  }
}
/** Slopes of flat clay tiles, the raised middle with its louvres, and all the stone posts on the walls. */
function marketRoof(t: Batch) {
  const p = (u: number, v: number, y: number) => { const [x, z] = hall(u, v); return [x, y, z] }, TILE = '#b9785b', l = LONG - 0.45, K = 48.8, v0 = 2.75, y0 = 9.85, y1 = 11.2
  for (const s of [1, -1]) {
    tiled(t, p(-l * s, s * 8.95, 7.28), p(l * s, s * 8.95, 7.28), p(l * s, s * v0, y0), p(-l * s, s * v0, y0), TILE)
    tiled(t, p(-(K + 0.4) * s, s * (v0 + 0.55), y1 - 0.05), p((K + 0.4) * s, s * (v0 + 0.55), y1 - 0.05), p((K + 0.4) * s, 0, KEEL), p(-(K + 0.4) * s, 0, KEEL), TILE)
    // Beyond the raised part the slopes go on to the middle
    for (const [a, b] of [[-l, -K], [K, l]]) { const [f, e] = s > 0 ? [a, b] : [b, a]; tiled(t, p(f, s * v0, y0), p(e, s * v0, y0), p(e, 0, y0 + 0.35), p(f, 0, y0 + 0.35), TILE) }
    const wall = (a: number[], b: number[], c: string, h0: number, h1: number, n: number[], layer: number = L.plain) => t.quad([[a[0], h0, a[2]], [b[0], h0, b[2]], [b[0], h1, b[2]], [a[0], h1, a[2]]], n, tone(c), layer, true)
    const a = p(-K * s, s * v0, 0), b = p(K * s, s * v0, 0), n = [-UZ * s, 0, UX * s]
    wall(a, b, '#8f979b', y0 - 0.1, y1, n)
    for (let i = 0; i < 34; i++) { const c = p(-K * s + ((i + 0.08) * 2 * K * s) / 34, s * (v0 + 0.03), 0), d = p(-K * s + ((i + 0.92) * 2 * K * s) / 34, s * (v0 + 0.03), 0); wall(c, d, i % 2 ? '#c3c8c8' : '#b8bebf', y0 + 0.14, y1 - 0.2, n) }
    { const e = p(s * K, v0, 0), f = p(s * K, -v0, 0), k = tone('#a9afb0'), nn = [UX * s, 0, UZ * s], top = p(s * K, 0, 0); wall(e, f, '#a9afb0', y0 - 0.1, y1, nn); t.quad([[e[0], y1, e[2]], [f[0], y1, f[2]], [top[0], KEEL - 0.05, top[2]], [top[0], KEEL - 0.05, top[2]]], nn, k, L.plain, true) }
  }
  // Four corners, two towers at each end, and the one over the arms
  const tower = (q: P2, y: number, h: number, k: number) => { // y: where the white block begins, h: its height, k: how wide
    square(t, q, [[0.62 * k, y], [0.62 * k, y + h * 0.72]], W); square(t, q, [[0.72 * k, y + h * 0.62], [0.72 * k, y + h * 0.72], [0.95 * k, y + h * 0.78], [0.95 * k, y + h], [0.5, y + h]], W)
    for (let i = 0; i < 4; i++) { const a = Math.atan2(UZ, UX) + (i * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), o = 0.63 * k; for (const e of [-0.42, 0.42]) turnedBox(t, [q[0] + c * o - s * e * k, q[1] + s * o + c * e * k], y + h * 0.36, y + h * 0.72, 0.11, 0.12, a); disc(t, [q[0] + c * (o + 0.05), q[1] + s * (o + 0.05)], y + h * 0.3, 0.2, a) }
    const b = y + h; square(t, q, [[0.6 * k, b], [0.52 * k, b + 0.75], [0.62 * k, b + 0.8], [0.62 * k, b + 0.98], [0.4, b + 1]], W); square(t, q, [[0.33 * k, b + 1], [0.19 * k, b + 1.6], [0.27 * k, b + 1.63], [0.27 * k, b + 1.72], [0.1, b + 1.74]], W)
    turned(t, q[0], q[1], [[0.13, b + 1.74], [0.19, b + 1.9], [0.12, b + 2.08], [0.14, b + 2.16], [0.07, b + 2.4], [0.09, b + 2.46], [0.01, b + 2.74]], SHADE, 7)
  }
  for (const u of [-1, 1]) {
    for (const v of [-1, 1]) { tower(hall(u * (LONG - 0.52), v * (HALF - 0.52)), EAVES, 1.38, 0.94); tower(hall(u * (LONG - 0.42), v * 2.97), INNER, 1.18, 0.86) }
    const q = hall(u * (LONG - 0.15), 0); square(t, q, [[0.42, 11.9], [0.36, 12.62], [0.5, 12.68], [0.5, 12.86], [0.3, 12.9]], W); square(t, q, [[0.27, 12.9], [0.16, 13.35], [0.22, 13.4], [0.1, 13.46]], W); turned(t, q[0], q[1], [[0.12, 13.46], [0.19, 13.62], [0.11, 13.85], [0.14, 13.93], [0.06, 14.3], [0.08, 14.36], [0.01, 14.85]], SHADE, 7)
  }
  // Small domes over every pier of the long sides
  const wide = 5.52, w = (LONG * 2 - wide) / 20
  for (const v of [-1, 1]) for (let i = 1; i < 21; i++) {
    const u = -LONG + (i <= 10 ? i * w : i * w - w + wide), q = hall(u, v * (HALF - 0.12)), k = i === 10 || i === 11 ? 1.18 : 1
    square(t, q, [[0.42 * k, EAVES], [0.42 * k, 7.72], [0.6 * k, 7.82], [0.6 * k, 8.02], [0.3, 8.06]], W)
    turned(t, q[0], q[1], [[0.4 * k, 8.04], [0.4 * k, 8.24], [0.45 * k, 8.27], [0.44 * k, 8.45], [0.36 * k, 8.65], [0.2 * k, 8.82], [0.08, 8.86], [0.09, 8.95], [0.01, 9.05]], W, 9)
  }
}
/** A small upright block on a face that looks along a. */
function turnedBox(t: Batch, [x, z]: P2, y0: number, y1: number, half: number, out: number, a: number) {
  const c = Math.cos(a), s = Math.sin(a), k = tone(SHADE), at = (o: number, e: number): P2 => [x + c * o - s * e, z + s * o + c * e], [p, q, r, u] = [at(out, half), at(out, -half), at(0, -half), at(0, half)]
  const side = (f: P2, e: P2, n: number[]) => t.quad([[f[0], y0, f[1]], [e[0], y0, e[1]], [e[0], y1, e[1]], [f[0], y1, f[1]]], n, k, L.plain, true)
  side(p, q, [c, 0, s]); side(q, r, [s, 0, -c]); side(u, p, [-s, 0, c])
}
/** A flat round stone on such a face. */
function disc(t: Batch, [x, z]: P2, y: number, r: number, a: number) {
  const c = Math.cos(a), s = Math.sin(a), k = tone(SHADE), n = 10, first = t.count
  for (let i = 0; i < n; i++) { const b = (i / n) * 6.28319, e = Math.cos(b) * r; t.vert(x - s * e, y + Math.sin(b) * r, z + c * e, c, 0, s, k, 0.1, 0.1, L.plain) }
  for (let i = 1; i + 1 < n; i++) t.idx.push(first, first + i, first + i + 1, first, first + i + 1, first + i)
}

// ---------------------------------------------------------------- the church of Verónicas, now a hall for exhibitions

const PALE = brick('#cbab8b'), LEDGE = '#d3bd9c'
/** The long wall in Calle Verónicas: plain brick, barred windows under flat arches, and a stone gate. */
function churchSide(g: Front) {
  const E = g.long, D = '#4b3b30', H = 12.6, m = E * 0.6, low = [4.2, 9.6, 27.6, 32.4].filter(s => s < E - 1)
  for (const [a, b] of [[0, m - 1.05], [m + 1.05, E]]) g.box(a, b, 0, 0.9, -0.02, 0.08, '#c0a27e', g.body, L.stone)
  g.storey(0, E, 0, 7.4, PALE, [...low.map((s): Win => ({ m: s, w: 1.5, y: 2.5, h: 2.1, arch: 0.22, trim: '#e6dcc8', wide: 0.16, deep: 0.03, frame: D, grille: true, clear: true })), { m, w: 2.1, y: 0, h: 3.95, door: '#6b4a32', set: 0.45 }])
  for (const s of low) g.ring(s, 2, 4.4, 0.42, 0.34, 0.03, '#b88b69', 0.03)
  g.storey(0, E, 7.4, H, PALE, [4.2, 9.6, 27.6, 32.4].filter(s => s < E - 1).map((s): Win => ({ m: s, w: 1.35, y: 8.3, h: 1.6, trim: '#e6dcc8', wide: 0.16, deep: 0.03, frame: D, grille: true, clear: true })))
  for (const s of [0.5, 7, 13, E - 9.4, E - 4.6, E - 0.5]) g.box(s - 0.42, s + 0.42, 0.9, H - 0.4, 0, 0.22, PALE.c, g.body, L.brickwork)
  // The gate: pillars, a niche between scrolls, and the arms above
  const S = '#d9c7a4', T = '#e6d8b9'
  for (const k of [-1, 1]) { g.box(m + k * 1.6 - 0.38, m + k * 1.6 + 0.38, 0, 1, 0, 0.55, S, g.body, L.stone); g.box(m + k * 1.6 - 0.28, m + k * 1.6 + 0.28, 1, 4.1, 0, 0.42, S, g.body, L.stone); g.box(m + k * 1.6 - 0.38, m + k * 1.6 + 0.38, 4.1, 4.4, 0, 0.55, T); g.box(m + k * 1.12 - 0.12, m + k * 1.12 + 0.12, 0, 4.1, -0.3, 0.2, T); g.vase(m + k * 1.65, 5.15, 0.24, 0.3, T); g.plate(k > 0 ? [[m + 0.85, 5.15], [m + 1.45, 5.15], [m + 0.95, 6.6]] : [[m - 1.45, 5.15], [m - 0.85, 5.15], [m - 0.95, 6.6]], 0.3, S, g.body, 0.3) }
  g.box(m - 2.05, m + 2.05, 4.4, 4.85, 0, 0.5, S); g.box(m - 2.2, m + 2.2, 4.85, 5.1, 0, 0.72, T); g.box(m - 0.88, m + 0.88, 5.1, 7.3, 0, 0.34, S, g.body, L.stone); g.panel(m - 0.45, m + 0.45, 5.4, 6.5, 0.35, '#7d6a52', L.plain, g.mid); g.oval(m, 6.5, 0.45, 0.42, 0.35, '#7d6a52', g.mid, 14); g.ring(m, 0.9, 6.5, 0.42, 0.14, 0.42, T, 0.08)
  g.column(m, 0.36, 5.45, 6.1, 0.2, T, 0.8); g.column(m, 0.36, 6.1, 6.35, 0.15, T, 1); g.column(m, 0.36, 6.38, 6.62, 0.11, T, 0.8); g.box(m - 1.05, m + 1.05, 7.3, 7.5, 0, 0.5, T); g.plate([[m - 0.95, 7.5], [m + 0.95, 7.5], [m, 8.15]], 0.42, S, g.body, 0.42)
  g.box(0, E, H - 0.4, H - 0.2, -0.02, 0.2, LEDGE); g.box(0, E, H - 0.2, H, -0.02, 0.42, LEDGE)
}
/** The end towards the old city wall: a bare gable with two flat pillars and one small window. */
function churchEnd(g: Front) {
  const E = g.long, m = E / 2, H = 12.6
  g.storey(0, E, 0, H, PALE); g.plate([[0, H], [E, H], [m, H + 2.65]], 0, PALE.c, g.body, 0, L.brickwork)
  for (const s of [E * 0.3, E * 0.72]) { g.box(s - 0.42, s + 0.42, 0, H - 0.6, 0, 0.28, PALE.c, g.body, L.brickwork); g.box(s - 0.48, s + 0.48, H - 0.6, H - 0.4, 0, 0.36, LEDGE, g.mid) }
  g.box(m - 0.42, m + 0.42, H + 0.5, H + 1.25, 0, 0.03, LEDGE, g.mid); g.panel(m - 0.3, m + 0.3, H + 0.6, H + 1.15, 0.035, '#2b2521', L.plain, g.mid)
  for (const k of [-1, 1]) g.plate(k > 0 ? [[E, H - 0.1], [E, H + 0.16], [m, H + 2.86], [m, H + 2.6]].reverse() as P2[] : [[0, H - 0.1], [m, H + 2.6], [m, H + 2.86], [0, H + 0.16]], 0.2, LEDGE, g.body, 0.25)
  g.box(m - 0.03, m + 0.03, H + 2.8, H + 4.1, -0.03, 0.03, '#2b2c2e'); g.box(m - 0.36, m + 0.36, H + 3.55, H + 3.62, -0.03, 0.03, '#2b2c2e')
}
/** Old clay tiles, and the dome with eight sides over the crossing. */
function churchRoof(t: Batch, c: (x: number, z: number) => P2) {
  { const e = c(-485.65, 4.75), n = c(-479.1, -8.06), i = 0.12; gable(t, [c(-517.4, -9.8), [e[0] - UX * i, e[1] - UZ * i], [n[0] - UX * i, n[1] - UZ * i], [-510.9, -22.6]], 12.6, 2.7, '#a5825f', 0, '#cbab8b') }
  const x = -505.9, z = -13.6, a = Math.atan2(UZ, UX) + Math.PI / 8
  turned(t, x, z, [[5.15, 12], [5.15, 15.4]], '#cbab8b', 8, a, L.brickwork); turned(t, x, z, [[5.3, 15.4], [5.5, 15.55], [5.5, 15.8], [4.9, 15.85]], LEDGE, 8, a)
  turned(t, x, z, bowl(5, 4.3, 15.8, 7, 0.94), '#8d9ba4', 8, a, L.tiles); for (let i = 0; i < 8; i++) { const b = a + (i / 8) * 6.28319, k = tone('#d7d6cf'), p = bowl(5.06, 4.36, 15.8, 7, 0.94); for (let j = 0; j + 1 < p.length; j++) { const s = 0.11, at = (q: P2, e: number) => [x + Math.cos(b) * q[0] - Math.sin(b) * e, q[1], z + Math.sin(b) * q[0] + Math.cos(b) * e]; t.quad([at(p[j], s), at(p[j], -s), at(p[j + 1], -s), at(p[j + 1], s)], [Math.cos(b) * 0.7, 0.7, Math.sin(b) * 0.7], k, L.plain, true) } }
  for (let i = 0; i < 8; i++) { const b = a + ((i + 0.5) / 8) * 6.28319; if (i % 2) turnedBox(t, [x + Math.cos(b) * 4.72, z + Math.sin(b) * 4.72], 13.2, 14.7, 0.5, 0.09, b) }
  turned(t, x, z, [[0.75, 19.9], [0.75, 21.2], [0.95, 21.25], [0.95, 21.4], [0.7, 21.45], [0.1, 22.4]], '#cdbb9c', 8, a); turned(t, x, z, [[0.05, 22.4], [0.14, 22.6], [0.05, 22.8], [0.03, 24.2]], '#33343a', 6)
}

// ---------------------------------------------------------------- the Almudí, once the corn store of the city

const OLD = stone('#e6d6ae'), SMOOTH = plain('#e6d9b8'), CUT = '#ecdfbd', DEEP = '#d6c59d', DARKER = '#bca982', LEAD = '#4c3024'
/** A pillar with one sunk field. */
const strip = (g: Front, a: number, b: number, y0: number, y1: number, d: number) => { g.box(a, b, y0, y1, 0, d, CUT, g.body, L.stone); g.panel(a + 0.09, b - 0.09, y0 + 0.3, y1 - 0.2, d + 0.006, DEEP, L.plain, g.mid); g.panel(a + 0.15, b - 0.15, y0 + 0.36, y1 - 0.26, d + 0.01, CUT, L.plain, g.fine) }
/** Main windows: small columns in front, strips with capitals at the sides, and a gable or a flat ledge. */
function noble(g: Front, m: number, rich: boolean, wide = 1.65) {
  const w = wide / 2
  for (const k of [-1, 1]) for (let i = 0; i < 2; i++) { const x = m + k * wide * (i ? 0.16 : 0.37); g.panel(x - 0.02, x + 0.02, 6.55, 9.7, -0.24, LEAD, L.plain, g.mid) }
  g.panel(m - w, m + w, 8.95, 9.02, -0.235, LEAD, L.plain, g.mid); g.rail(m - w, m + w, 6.6, 7.28, -0.06, { k: 3, c: CUT }); g.box(m - w, m + w, 7.26, 7.38, -0.16, 0.05, CUT, g.mid); g.box(m - w, m + w, 6.5, 6.6, -0.16, 0.05, CUT, g.mid)
  if (!rich) { g.box(m - w - 0.42, m + w + 0.42, 10.05, 10.2, 0, 0.16, DEEP); g.box(m - w - 0.55, m + w + 0.55, 10.2, 10.42, 0, 0.36, CUT); return }
  for (const k of [-1, 1]) { const x = m + k * (w + 0.55); g.box(x - 0.2, x + 0.2, 6.42, 9.75, 0, 0.13, CUT); g.panel(x - 0.11, x + 0.11, 6.85, 9.55, 0.136, DEEP, L.plain, g.mid); g.box(x - 0.24, x + 0.24, 6.42, 6.72, 0, 0.2, CUT, g.mid); for (const y of [9.75, 9.9]) g.box(x - 0.2 - (y - 9.7), x + 0.2 + (y - 9.7), y, y + 0.13, 0, 0.18 + (y - 9.75), y > 9.8 ? CUT : DEEP, g.mid) }
  g.panel(m - w - 0.3, m + w + 0.3, 9.95, 10.25, 0.05, DEEP, L.plain, g.mid); for (let x = m - w - 0.1; x < m + w + 0.2; x += 0.32) g.oval(x, 10.1, 0.11, 0.09, 0.07, CUT, g.fine, 8)
  const W_ = w + 1.05, y = 10.28
  g.box(m - W_ + 0.12, m + W_ - 0.12, y, y + 0.14, 0, 0.28, DEEP, g.mid); g.box(m - W_, m + W_, y + 0.14, y + 0.32, 0, 0.5, CUT)
  g.plate([[m - W_ + 0.2, y + 0.32], [m + W_ - 0.2, y + 0.32], [m, y + 0.32 + W_ * 0.42]], 0.18, DEEP, g.body, 0.18)
  for (const k of [-1, 1]) { const p: P2[] = [[m + k * W_, y + 0.32], [m + k * W_, y + 0.5], [m, y + 0.52 + W_ * 0.48], [m, y + 0.34 + W_ * 0.42]]; g.plate(k > 0 ? p : p.reverse(), 0.5, CUT, g.body, 0.5) }
}
/** Stones around a ground floor window or a gate, standing out in turn, and a fan of long ones above. */
function rustic(g: Front, m: number, w: number, y0: number, y1: number, top: number, out: number) {
  const n = Math.round((y1 - y0) / 0.46)
  for (const k of [-1, 1]) for (let i = 0; i < n; i++) { const a = m + k * w, b = m + k * (i % 2 ? out - 0.18 : out), h = (y1 - y0) / n; g.box(Math.min(a, b), Math.max(a, b), y0 + i * h + 0.03, y0 + (i + 1) * h - 0.02, 0, 0.12, CUT, g.body, L.stone) }
  const f = 7; for (let i = 0; i < f; i++) { const s0 = i / f, s1 = (i + 1) / f, a = m - w + s0 * w * 2 + 0.02, b = m - w + s1 * w * 2 - 0.02, c = m - out + s0 * out * 2 + 0.03, d = m - out + s1 * out * 2 - 0.03, h = i % 2 ? top : top - 0.2; g.plate([[a, y1 + 0.03], [b, y1 + 0.03], [d, h], [c, h]], 0.12, CUT, g.body, 0.12, L.stone) }
}
/** An oval shield with six crowns. The scrolls around it are in carvings.ts. */
function arms(g: Front, m: number, y: number) {
  g.box(m - 0.42, m + 0.42, y - 1.3, y - 1.12, 0, 0.3, CUT, g.mid); g.box(m - 0.3, m + 0.3, y - 1.12, y - 0.92, 0, 0.2, DEEP, g.mid)
  g.oval(m, y, 0.52, 0.76, 0.1, DARKER, g.body, 18)
  g.oval(m, y, 0.4, 0.6, 0.16, DEEP, g.mid, 16); g.oval(m, y, 0.34, 0.53, 0.2, CUT, g.mid, 16); for (const [x, v] of [[0, 0.32], [-0.17, 0.08], [0.17, 0.08], [0, -0.1], [-0.13, -0.3], [0.13, -0.3]]) { g.panel(m + x - 0.075, m + x + 0.075, y + v - 0.03, y + v + 0.01, 0.215, DARKER, L.plain, g.fine); for (const q of [-0.055, 0, 0.055]) g.panel(m + x + q - 0.016, m + x + q + 0.016, y + v + 0.01, y + v + 0.065, 0.215, DARKER, L.plain, g.fine) }
}
/** The royal shield. Its crown and its chain are in carvings.ts. */
function royal(g: Front, m: number) {
  const y = 7.95, w = 0.86
  const edge = (s: number): P2[] => [[m - w * s, y + 1.05 * s], ...Array.from({ length: 9 }, (_, i): P2 => { const a = Math.PI + (i / 8) * Math.PI; return [m + Math.cos(a) * w * s, y - 0.2 * s + Math.sin(a) * 0.9 * s] }), [m + w * s, y + 1.05 * s]]
  g.plate(edge(1), 0.26, CUT, g.body, 0.26); g.plate(edge(0.88), 0.27, DEEP, g.mid)
  const q = (a: number, b: number, c: number, d: number, k: string, z = 0.28) => g.panel(m + a, m + b, y + c, y + d, z, k, L.plain, g.fine)
  q(-0.72, 0.72, 0.05, 0.09, CUT); q(-0.02, 0.02, -0.85, 0.88, CUT); for (const x of [-0.36, 0.36]) q(x - 0.012, x + 0.012, 0.09, 0.88, CUT); q(-0.72, 0, 0.47, 0.5, CUT)
  for (const x of [0.06, 0.13, 0.2, 0.27]) q(x, x + 0.035, 0.12, 0.85, DARKER); for (const [x, v] of [[-0.54, 0.68], [-0.18, 0.28]]) { q(x - 0.1, x + 0.1, v - 0.13, v + 0.08, DARKER); for (const e of [-0.07, 0, 0.07]) q(x + e - 0.02, x + e + 0.02, v + 0.08, v + 0.14, DARKER) }
  for (const [x, v] of [[-0.54, 0.28], [-0.18, 0.68], [0.54, 0.6], [0.54, 0.24]]) g.oval(m + x, y + v, 0.09, 0.11, 0.285, DARKER, g.fine, 7, 0.3); for (let i = 0; i < 4; i++) g.plate([[m - 0.7 + i * 0.14, y - 0.1], [m - 0.63 + i * 0.14, y - 0.1], [m - 0.33 + i * 0.09, y - 0.6], [m - 0.4 + i * 0.09, y - 0.6]], 0.285, DARKER, g.fine); for (const [x, v] of [[0.25, -0.15], [0.5, -0.15], [0.25, -0.45]]) g.oval(m + x, y + v, 0.1, 0.1, 0.285, DARKER, g.fine, 7, 0.3)
}
/** The field behind the relief of the Matron. Its figures are in carvings.ts. */
function matron(g: Front, m: number, y: number) {
  g.panel(m - 1.75, m + 1.75, y - 0.1, y + 2.95, 0.03, '#d6c6a0', L.stone); g.box(m - 1.85, m + 1.85, y - 0.28, y - 0.1, 0, 0.16, CUT, g.mid)
  g.plate([[m - 0.72, y + 0.35], [m - 0.3, y + 0.05], [m + 0.3, y + 0.05], [m + 0.72, y + 0.35], [m + 0.62, y + 1.2], [m + 0.68, y + 1.75], [m + 0.2, y + 1.95], [m - 0.2, y + 1.95], [m - 0.68, y + 1.75], [m - 0.62, y + 1.2]], 0.08, DEEP, g.mid, 0.06)
}
/** The front towards the square: smooth walls in the west, cut stone with the gate and the arms in the east. */
function almudi(g: Front) {
  const E = g.long, k = E / 45.23, H = g.H, cut = 25.25 * k, up = [2.4, 6.8, 11.9, 17, 22.1].map(s => s * k), door = 34.8 * k, side = [28.6, 41.1].map(s => s * k), mark = 11.9 * k
  const big = (m: number, wide = 1.65): Win => ({ m, w: wide, y: 6.55, h: 3.15, set: 0.26, trim: CUT, wide: 0.2, deep: 0.07, frame: LEAD, many: 2, clear: true })
  const plainWin = (list: number[]): Win[] => list.map(m => ({ m, w: 1.65, y: 2.35, h: 2.1, set: 0.24, frame: LEAD, many: 3, clear: true }))
  // Ground floor in the west: windows on two levels and the relief of the Matron
  g.storey(0, cut, 0, 5.75, SMOOTH, [...plainWin([up[0], up[1], up[3], up[4]]), ...[1.6, 6.8, 11.9, 17, 22.1].map((s): Win => ({ m: s * k, w: 1.15, y: 0.25, h: 0.95, set: 0.2, frame: '#332a24', clear: true, grille: true, bars: '#2b2724' }))])
  g.box(0, mark - 1.95, 2.02, 2.16, 0, 0.06, CUT, g.mid); g.box(mark + 1.95, 14.5 * k, 2.02, 2.16, 0, 0.06, CUT, g.mid); g.box(15.8 * k, 24.4 * k, 2.02, 2.16, 0, 0.06, CUT, g.mid); matron(g, mark, 2.45)
  for (const m of [15.1 * k, 24.85 * k]) { for (const q of [-1, 1]) strip(g, m + q * 0.27 - 0.24, m + q * 0.27 + 0.24, 0, 5.1, 0.16); g.box(m - 0.62, m + 0.62, 5.1, 5.24, 0, 0.24, DEEP, g.mid); g.box(m - 0.68, m + 0.68, 5.24, 5.42, 0, 0.32, CUT, g.mid) }
  // Ground floor in the east
  g.storey(cut, E, 0, 5.75, OLD, [...side.map((m): Win => ({ m, w: 1.95, y: 0.5, h: 2.95, set: 0.3, frame: '#2f2a28', many: 2, grille: true, clear: true, bars: '#26221f' })), { m: door, w: 3.2, y: 0, h: 4.2, arch: 1.6, set: 0.55, door: '#5a4036' }])
  for (const m of side) rustic(g, m, 0.98, 0.42, 3.48, 4.4, 1.72)
  { // Door: two leaves with rows of square fields and nails
    const d = -0.53; for (const q of [-1, 1]) for (let r = 0; r < 5; r++) for (let c = 0; c < 2; c++) { const x = door + q * (0.42 + c * 0.72), y = 0.12 + r * 0.72; if (r === 4 && c) continue; g.box(x - 0.3, x + 0.3, y, y + 0.62, d, d + 0.05, '#6a4c40', g.mid); g.panel(x - 0.18, x + 0.18, y + 0.12, y + 0.5, d + 0.055, '#4a332a', L.plain, g.fine); g.oval(x, y + 0.31, 0.04, 0.04, d + 0.08, '#b9a37c', g.fine, 6) } g.panel(door - 0.02, door + 0.02, 0, 4.1, d + 0.06, '#241712', L.plain, g.mid)
    // Long stones around the arch, and flat blocks below them
    const f = 13, edge = (a: number): P2 => { const c = Math.cos(a), s = Math.sin(a), l = Math.min(2.6 / Math.max(1e-6, Math.abs(c)), 2.28 / Math.max(1e-6, s)); return [door + c * l, 2.6 + s * l] }
    for (let i = 0; i < f; i++) { const a = Math.PI - (i / f) * Math.PI - 0.012, b = Math.PI - ((i + 1) / f) * Math.PI + 0.012, p: P2[] = [[door + Math.cos(a) * 1.61, 2.6 + Math.sin(a) * 1.61], [door + Math.cos(b) * 1.61, 2.6 + Math.sin(b) * 1.61], edge(b), edge(a)], [e, h] = [edge(a), edge(b)]; if (Math.abs(Math.abs(e[0] - door) - 2.6) < 0.01 !== Math.abs(Math.abs(h[0] - door) - 2.6) < 0.01) p.splice(3, 0, [door + Math.sign(e[0] - door + (h[0] - door)) * 2.6, 4.88]); g.plate(p, 0.14, CUT, g.body, 0.14, L.stone) }
    for (const q of [-1, 1]) { for (let i = 0; i < 5; i++) { const a = door + q * 1.6, b = door + q * 2.6; g.box(Math.min(a, b), Math.max(a, b), 0.02 + i * 0.5, 0.48 + i * 0.5, 0, 0.14, CUT, g.body, L.stone) } g.box(door + q * 1.62 - 0.14, door + q * 1.62 + 0.14, 2.5, 2.66, 0, 0.2, DEEP, g.mid)
      const x = door + q * 3.1; g.box(x - 0.46, x + 0.46, 0, 0.55, 0, 0.42, DEEP, g.body, L.stone); g.box(x - 0.4, x + 0.4, 0.55, 4.45, 0, 0.32, CUT, g.body, L.stone); for (const o of [-0.18, 0.18]) g.panel(x + o - 0.11, x + o + 0.11, 0.85, 4.25, 0.326, DEEP, L.plain, g.mid); g.box(x - 0.44, x + 0.44, 4.45, 4.6, 0, 0.38, DEEP, g.mid); g.box(x - 0.52, x + 0.52, 4.6, 4.9, 0, 0.48, CUT) }
  }
  // The band between the floors: fine lines like combs, a ledge, and the dark stone with the inscription over the gate
  g.box(0, E, 5.38, 5.5, -0.02, 0.07, CUT, g.mid); for (let s = 0.9; s < E - 0.5; s += 1.55) if (Math.abs(s - door) > 3.8) for (const q of [-0.16, 0, 0.16]) g.panel(s + q - 0.045, s + q + 0.045, 5.5, 5.72, 0.03, DEEP, L.plain, g.fine)
  for (const [a, b] of [[0, door - 3.75], [door + 3.75, E]]) { g.box(a, b, 5.75, 5.95, -0.02, 0.2, DEEP); g.box(a, b, 5.95, 6.28, -0.02, 0.42, CUT) }
  g.box(door - 3.62, door + 3.62, 4.9, 5.66, 0, 0.4, CUT); g.panel(door - 2.75, door + 2.75, 4.98, 5.52, 0.406, '#857d70', L.plain, g.mid); for (let i = 0; i < 2; i++) for (let j = 0; j < 30; j++) { const x = door - 2.6 + j * 0.175; if ((j * 7 + i * 5) % 9) g.panel(x, x + 0.1, 5.1 + i * 0.2, 5.2 + i * 0.2, 0.41, '#5f584e', L.plain, g.fine) }
  g.box(door - 3.7, door + 3.7, 5.66, 5.84, 0, 0.5, DEEP); for (let x = door - 3.6; x < door + 3.65; x += 0.2) g.box(x - 0.05, x + 0.05, 5.84, 5.95, 0, 0.6, CUT, g.fine); g.box(door - 3.95, door + 3.95, 5.95, 6.3, 0, 0.8, CUT)
  for (const q of [-1, 1]) { const p: P2[] = [[door + q * 3.95, 6.3], [door + q * 2.15, 6.3], [door + q * 2.15, 7.3], [door + q * 2.35, 7.3]]; g.plate(q > 0 ? p.reverse() : p, 0.62, DEEP, g.body, 0.62); const r: P2[] = [[door + q * 3.95, 6.3], [door + q * 3.95, 6.5], [door + q * 2.1, 7.52], [door + q * 2.1, 7.28]]; g.plate(q > 0 ? r : r.reverse(), 0.8, CUT, g.body, 0.78) }
  // Main floor
  g.storey(0, cut, 5.75, H - 0.7, SMOOTH, up.map(m => big(m))); g.storey(cut, E, 5.75, H - 0.7, OLD, side.map(m => big(m, 1.95)))
  up.forEach((m, i) => noble(g, m, i > 0 && i < 4)); for (const m of side) noble(g, m, true, 1.95)
  // The royal arms in a frame like that of a window, between two shields of the city
  for (const q of [-1, 1]) { const x = door + q * 1.62; g.box(x - 0.2, x + 0.2, 6.35, 9.75, 0, 0.16, CUT); g.panel(x - 0.11, x + 0.11, 6.85, 9.55, 0.166, DEEP, L.plain, g.mid); g.box(x - 0.26, x + 0.26, 6.35, 6.7, 0, 0.24, CUT, g.mid); g.box(x - 0.26, x + 0.26, 9.75, 10.05, 0, 0.26, DEEP, g.mid); arms(g, door + q * 3.2, 8.6) }
  royal(g, door); g.panel(door - 1.4, door + 1.4, 9.95, 10.25, 0.05, DEEP, L.plain, g.mid); for (let x = -1.2; x < 1.3; x += 0.34) g.oval(door + x, 10.1, 0.12, 0.09, 0.07, CUT, g.fine, 8)
  { const y = 10.28, w = 2.3; g.box(door - w + 0.12, door + w - 0.12, y, y + 0.14, 0, 0.3, DEEP, g.mid); g.box(door - w, door + w, y + 0.14, y + 0.32, 0, 0.54, CUT); g.plate([[door - w + 0.2, y + 0.32], [door + w - 0.2, y + 0.32], [door, y + 1.22]], 0.2, DEEP, g.body, 0.2); for (const q of [-1, 1]) { const p: P2[] = [[door + q * w, y + 0.32], [door + q * w, y + 0.5], [door, y + 1.5], [door, y + 1.26]]; g.plate(q > 0 ? p : p.reverse(), 0.54, CUT, g.body, 0.54) } }
  // Great cornice
  g.box(0, E, H - 0.7, H - 0.5, -0.02, 0.12, CUT); g.box(0, E, H - 0.5, H - 0.24, -0.02, 0.3, DEEP); g.box(0, E, H - 0.24, H, -0.3, 0.55, CUT)
  // A red board with the opening hours beside the gate
  g.box(door + 4.02, door + 4.34, 0, 1.95, 0.05, 0.13, '#b7262c'); g.panel(door + 4.06, door + 4.3, 0.2, 0.75, 0.135, '#c9c6be', L.plain, g.mid); g.panel(door + 4.09, door + 4.27, 1.35, 1.7, 0.135, '#f1ece2', L.plain, g.fine)
}

// ---------------------------------------------------------------- the houses beside them

/** Grey plaster with even rows of windows, dark shops below and brown glass at the western corner. */
function greyHouse(g: Front) {
  const E = g.long, H = g.H, P = plain('#cfc8ba'), base = 3.6, n = Math.max(2, Math.round((E - 3) / 2.9)), corner = E > 14 ? 3.4 : 0, floors = 4, high = (H - 0.5 - base) / floors
  shops(g, 0, E, base, E > 14 ? [shopOf(16, 4), shopOf(3, 7), shopOf(21, 2), shopOf(11, 9)] : [shopOf(14, 1), shopOf(6, 5)].slice(0, Math.max(1, Math.round(E / 6))), plain('#8b8479'), '#d8d1c3')
  if (corner) { g.storey(0, corner, base, H - 0.5, plain('#5a4a3e')); for (let f = 0; f < floors; f++) { const y = base + f * high; g.glass(0.12, corner - 0.12, y + 1, y + high - 0.3, 0.12, '#4a3a30', 3); g.box(0, corner, y, y + 0.95, 0, 0.16, '#6d5a4a'); g.box(0, corner, y + high - 0.28, y + high, 0, 0.16, '#c9bfae') } }
  for (let f = 0; f < floors; f++) g.storey(corner, E, base + f * high, base + (f + 1) * high, P, at(n, corner + 0.3, E - 0.3).map((m): Win => ({ m, w: 1.25, y: base + f * high + 0.95, h: 1.4, frame: '#e6e2d8', many: 2, sill: true, trim: '#ded7c8', wide: 0.08 })))
  g.box(0, E, base - 0.05, base + 0.2, -0.02, 0.12, '#ddd6c8'); g.box(0, E, H - 0.5, H - 0.2, -0.02, 0.2, '#ddd6c8'); g.box(0, E, H - 0.2, H - 0.05, -0.02, 0.75, '#8a5a42')
}
/** Cream stone of the 1990s with old forms: arches below, windows under gables, terraces. */
function creamHouse(g: Front) {
  const E = g.long, H = g.H, P = plain('#e7dfcd'), S = '#d6ccb6', base = 4.1, n = Math.max(2, Math.round(E / 3.9)), ms = at(n, 0.4, E - 0.4), D = '#5b5148', floors = Math.max(2, Math.round((H - base - 0.7) / 3.15)), high = (H - 0.7 - base) / floors
  g.storey(0, E, 0, base, plain('#d8cdb7'), ms.map((m, i): Win => (i % 3 === 1 ? { m, w: 1.5, y: 0, h: 2.7, door: '#6d5340', trim: S } : { m, w: 2.5, y: 0.3, h: 3, arch: 0.6, frame: D, many: 2, trim: S, wide: 0.2 })))
  g.box(0, E, 0, 0.6, -0.02, 0.07, '#b9ad97', g.body, L.stone); g.box(0, E, base - 0.15, base + 0.2, -0.02, 0.3, S)
  for (let f = 0; f < floors; f++) {
    const y = base + f * high
    g.storey(0, E, y, y + high, P, ms.map((m, i): Win => ({ m, w: 1.35, y: y + (f % 2 ? 0.12 : 0.9), h: f % 2 ? 2.2 : 1.45, frame: '#eceae4', many: 2, trim: S, wide: 0.12, sill: f % 2 === 0, hood: f === 1 ? 'gable' : undefined, rail: f % 2 ? 0.1 : undefined, bars: '#3d4043', leaf: undefined, cloth: (i * 7 + f * 3) % 11 === 0 ? '#cdb98f' : undefined })))
    if (f && f < floors - 1) g.box(0, E, y - 0.08, y + 0.1, -0.02, 0.08, S, g.mid)
  }
  for (let i = 0; i <= n; i += 2) { const s = Math.min(E - 0.3, Math.max(0.3, 0.4 + (i * (E - 0.8)) / n)); g.box(s - 0.26, s + 0.26, base + 0.2, H - 0.7, 0, 0.16, '#ded4c0'); g.box(s - 0.34, s + 0.34, H - 1, H - 0.7, 0, 0.26, S, g.mid) }
  g.box(0, E, H - 0.7, H - 0.4, -0.02, 0.26, S); g.box(0, E, H - 0.4, H - 0.15, -0.02, 0.6, S); g.parapet(0, E, H - 0.15, 0.9, '#e7dfcd', 'rail'); for (const m of ms.filter((_, i) => i % 3 === 1)) g.board([[m - 1.5, H - 0.15], [m + 1.5, H - 0.15], [m, H + 1.05]], 0.05, '#e7dfcd', 0.4)
}
/** Red brick with brown bays of glass and green fields between the floors, right beside the Almudí. */
function bayHouse(g: Front) {
  const E = g.long, H = g.H, P = brick('#a96a52'), S = '#d8c9ab', base = 3.7, floors = 5, high = (H - 0.4 - base) / floors, narrow = E < 9, G = '#7f967a'
  if (narrow) { g.storey(0, E, 0, base, plain(S)); g.box(0, E, 0, 0.7, -0.02, 0.08, '#a79a80', g.body, L.stone) } else shops(g, 0, E, base, [shopOf(17, 6), shopOf(9, 3)], stone('#d0c0a0'), S)
  for (let f = 0; f < floors; f++) g.storey(0, E, base + f * high, base + (f + 1) * high, P, narrow ? [{ m: E * 0.3, w: 0.8, y: base + f * high + 1.1, h: 1.1, frame: '#5a4335', sill: true }, { m: E * 0.72, w: 1.1, y: base + f * high + 0.9, h: 1.5, frame: '#5a4335', sill: true }] : f === floors - 1 ? at(3, 1.2, E - 0.4).map((m): Win => ({ m, w: 1.5, y: base + f * high + 0.12, h: 2.2, frame: '#5a4335', rail: 0.7, long: 2.3, many: 2, bars: '#33363a', slab: S })) : [])
  if (!narrow) {
    for (const [a, b] of [[1.7, 4.5], [5.4, 8.2]]) { g.bay(a, b, Array.from({ length: floors }, (_, f) => base + f * high), 0.75, { c: '#80604f', glass: '#5a4335', n: 3, low: 0.95, foot: true }); for (let f = 0; f < floors - 1; f++) g.panel(a + 0.12, b - 0.12, base + f * high + 0.16, base + f * high + 0.82, 0.78, G, L.plain, g.mid) }
    g.box(0.35, 0.75, base, H - 3.2, 0, 0.1, G, g.mid); g.storey(8.6, E, base, base + (floors - 1) * high, P, Array.from({ length: floors - 1 }, (_, f): Win => ({ m: (8.6 + E) / 2, w: 0.95, y: base + f * high + 0.95, h: 1.4, frame: '#5a4335', sill: true })), 0.004)
    for (let s = 0.4; s < E - 0.2; s += 0.42) g.box(s - 0.05, s + 0.05, H - 0.55, H - 0.4, -0.1, 0.9, '#6e4a35', g.mid)
  }
  for (let f = 1; f < floors; f++) g.box(0, E, base + f * high - 0.07, base + f * high + 0.07, -0.02, 0.07, '#b47a60', g.mid)
  g.box(0, E, H - 0.4, H - 0.15, -0.02, 0.35, '#b47a60'); g.parapet(0, E, H - 0.15, 0.8, '#9c5f49', 'wall', 0, 0, S)
}
/** Dark red walls with white frames, arches for the shops, and a steep roof with many small windows. */
function redHouse(g: Front) {
  const E = g.long, H = g.H, P = plain('#ab6a5f'), S = '#e4dac6', base = 4.2, floors = 4, high = (H - 0.8 - base) / floors, n = Math.max(2, Math.round(E / 3.3)), ms = at(n, 0.4, E - 0.4)
  g.storey(0, E, 0, base, plain('#d9cdb5'), ms.map((m): Win => ({ m, w: 2.2, y: 0.05, h: 3.4, arch: 0.9, frame: '#3a322c', many: 2, trim: S, wide: 0.2 }))); g.box(0, E, base - 0.2, base + 0.15, -0.02, 0.32, S)
  for (let f = 0; f < floors; f++) { const y = base + f * high; g.storey(0, E, y, y + high, P, ms.map((m): Win => ({ m, w: 1.2, y: y + 0.12, h: 2.3, arch: f === floors - 1 ? 0.5 : 0, frame: '#efece4', trim: S, wide: 0.2, deep: 0.08, rail: f === 1 ? 0.75 : 0.12, long: f === 1 ? 2.4 : 1.7, bars: '#2f3235', slab: S }))); if (f) g.box(0, E, y - 0.1, y + 0.08, -0.02, 0.1, S, g.mid) }
  g.quoins(0, base + 0.2, H - 0.8, 1, S); g.quoins(E, base + 0.2, H - 0.8, -1, S); g.cornice(0, E, H - 0.35, 0.75, S, 0.7)
  for (const m of ms) { g.box(m - 0.62, m + 0.62, H - 0.12, H + 1.55, -1.7, -0.45, S); g.glass(m - 0.42, m + 0.42, H + 0.2, H + 1.3, -0.44, '#efece4'); g.plate([[m - 0.8, H + 1.55], [m + 0.8, H + 1.55], [m, H + 2.05]], -0.4, '#8a4a40', g.body, 1.3) }
}
/** A steep strip of roof along a front, and flat behind it. */
const steep = (t: Batch, line: P2[], y: number, deep: number, rise: number, c: string) => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n: P2 = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], o = (p: P2, d: number, h: number) => [p[0] + n[0] * d, y + h, p[1] + n[1] * d]; tiled(t, o(a, 0.3, 0), o(b, 0.3, 0), o(b, -deep, rise), o(a, -deep, rise), c); tiled(t, o(b, -deep * 2.2, 0), o(a, -deep * 2.2, 0), o(a, -deep, rise), o(b, -deep, rise), c) } }

export const PLANO: House[] = [
  { name: 'Mercado de Verónicas', s: -1, at: [-506, 10], far: 4, h: () => EAVES + 0.1, side: '#b9916c', bare: true, roof: marketRoof,
    fronts: [[[[-460.43, 41.04], [-453, 25.17]], marketEnd], [[[-551.57, -20.73], [-559.06, -4.75]], marketEnd], [[[-559.06, -4.75], [-460.43, 41.04]], marketSide], [[[-453, 25.17], [-551.57, -20.73]], marketSide]] },
  { name: 'church of Verónicas', s: 28, at: [-499, -9], far: 24, h: h => (h > 5 ? 12.6 : h), fit: true, side: '#c9a98a', bare: true, roof: churchRoof, fronts: [[[[-517.4, -9.8], [-485.65, 4.75]], churchSide], [[[-485.65, 4.75], [-479.1, -8.06]], churchEnd]] },
  { name: 'Palacio Almudí', s: 229, at: [-400, 34], far: 30, h: h => (h > 9 ? 12.9 : h), fit: true, side: '#d2c3a0', bare: true, fronts: [[[[-425.78, 31.51], [-403.14, 42.68], [-384.78, 50.56]], almudi]], roof: (t, c) => steep(t, [c(-425.78, 31.51), c(-403.14, 42.68), c(-384.78, 50.56)], 12.85, 5.6, 1.7, '#b5634c') },
  { name: 'grey house beside the Almudí', s: 26, at: [-411, 13], far: 34, h: h => (h > 12 ? 15.4 : h), fit: true, side: '#cbc4b6', bare: true,
    fronts: [[[[-441.61, 23.7], [-425.78, 31.51]], greyHouse], [[[-435.34, 10.53], [-441.61, 23.7]], greyHouse], [[[-409.04, -0.61], [-408.21, 0.52], [-427.34, 7.84], [-433.67, 9.97], [-435.34, 10.53]], greyHouse], [[[-383.37, 10.74], [-399.95, -7.25]], greyHouse], [[[-399.95, -7.25], [-409.04, -0.61]], greyHouse]],
    roof: (t, c) => steep(t, [c(-383.37, 10.74), c(-399.95, -7.25), c(-409.04, -0.61), c(-427.34, 7.84), c(-435.34, 10.53), c(-441.61, 23.7), c(-425.78, 31.51)], 15.35, 4.2, 1.5, '#c27a52') },
  { name: 'cream house behind the old wall', s: 150, at: [-453, -8], far: 26, side: '#e2d9c6', fronts: [[[[-475.55, -10.59], [-468.25, -6.92], [-444.77, 4.14]], creamHouse], [[[-444.77, 4.14], [-431.41, -0.3]], creamHouse]] },
  { name: 'brick house east of the Almudí', s: 88, at: [-381, 54], far: 14, side: '#b7a59a', fronts: [[[[-387.62, 56.44], [-377.8, 60.62]], bayHouse], [[[-384.78, 50.56], [-387.62, 56.44]], bayHouse]] },
  { name: 'dark red house towards the bridge', s: 89, at: [-352, 52], far: 34, side: '#9a6257', bare: true, fronts: [[[[-377.8, 60.62], [-363.78, 67.28], [-329.61, 73.1]], redHouse]], roof: (t, c) => steep(t, [c(-377.8, 60.62), c(-363.78, 67.28), c(-329.61, 73.1)], 19.5, 3.2, 2.9, '#8a4a40') },
]
/** What stands out of the walls at the height of a person: the piers of the market, and the pillars beside the gates of the church and the Almudí. */
export const PILLARS: P2[][] = (() => {
  const out: P2[][] = [], slab = (at_: (s: number, d: number) => P2, a: number, b: number, d: number) => out.push([at_(a, -0.05), at_(a, d), at_(b, d), at_(b, -0.05)])
  const wide = 5.52, w = (LONG * 2 - wide) / 20, along = (v: number) => (s: number, d: number): P2 => hall(-LONG + s, v * (HALF + d))
  for (const v of [-1, 1]) for (let i = 0; i <= 21; i++) { const s = i <= 10 ? i * w : i * w - w + wide, h = i === 0 || i === 21 ? 0.6 : i === 10 || i === 11 ? 0.6 : 0.49, x = Math.min(LONG * 2 - 0.55, Math.max(0.55, s)); slab(along(v), x - h, x + h, 0.4) }
  for (const u of [-1, 1]) for (const [a, b] of [[-3.52, -1.82], [1.82, 3.52], [-HALF, -HALF + 1.1], [HALF - 1.1, HALF]]) slab((s, d) => hall(u * (LONG + d), s), a, b, 0.36)
  const line = ([x, z]: P2, [p, q]: P2) => { const l = Math.hypot(p - x, q - z), c = (p - x) / l, e = (q - z) / l; return (s: number, d: number): P2 => [x + c * s - e * d, z + e * s + c * d] }
  const church = line([-517.4, -9.8], [-485.65, 4.75]), east = line([-403.14, 42.68], [-384.78, 50.56]), m = 34.92 * 0.6
  for (const k of [-1, 1]) { slab(church, m + k * 1.6 - 0.38, m + k * 1.6 + 0.38, 0.55); slab(east, 9.55 + k * 3.1 - 0.46, 9.55 + k * 3.1 + 0.46, 0.42) }
  return out
})()
/** In front of the gate towards the Almudí, and a point behind it: for the way into the market. */
export const MARKET_GATE = { at: hall(LONG + 6, 0), to: hall(LONG - 10, 0) }
