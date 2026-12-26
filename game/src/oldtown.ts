import type { Batch } from './chunk'
import type { Building, City } from './city'
import { brick, Front, plain, stone, tileRing, type Lit, type Paint, type Shops, type Win } from './fronts'
import { colour as tone, type P2 } from './granvia'

/**
 * The real houses around the Cathedral: Plaza del Cardenal Belluga, Plaza de la Cruz, Plaza Hernández Amores, Plaza and Calle de los Apóstoles.
 * Outlines come from the land registry. Heights, windows and colours were measured and described by eye on photographs from Wikimedia
 * Commons, most of them 360° pictures. No photograph is used in the game. See FACTS.md.
 */
interface House {
  name: string
  /** Its number in the map, and a place in it. */
  s: number; at: P2; far?: number
  /** Heights in the land registry are floors of 3.1 m. These are the real ones. */
  h?: (old: number) => number
  /** Walls towards yards and neighbours. */
  side: string
  /** Corners from left to right, as you stand in front of it, and how to draw what is between them. */
  fronts: [P2[], (g: Front) => void][]
  roof?: (t: Batch, corner: (x: number, z: number) => P2) => void
  /** Leave the chimneys and aerials of ordinary houses away. */
  bare?: boolean
}
const IRON = '#2b2c2e', GREEN = '#3f8f7e', WOOD = '#8a5233', BROWN = '#4f4238', WHITE = '#efece4'
const shopOf = (kind: number, name: number) => kind * 12 + name
const at = (n: number, a: number, b: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n)

/** Shops in a row with pillars between them and a ledge above. */
function shops(g: Front, a: number, b: number, h: number, ids: number[], pillar: Paint | null, ledge?: string, front = 9, d = 0) {
  const n = ids.length, w = (b - a) / n
  ids.forEach((id, i) => g.shop(a + i * w, a + (i + 1) * w, h, id, front, d))
  if (pillar) for (let i = 0; i <= n; i++) { const s = Math.min(b - 0.22, Math.max(a + 0.22, a + i * w)); g.box(s - 0.22, s + 0.22, 0, h, d, d + 0.14, pillar.c, g.body, pillar.m === 'stone' ? 17 : 0) }
  if (ledge) g.box(a, b, h - 0.12, h + 0.14, d - 0.02, d + 0.24, ledge)
}
const WIDE: Record<string, number> = { w: 2.7, W: 3.3, b: 3.2, B: 4.2, g: 3.5, s: 2, '.': 1.1, n: 1.9 }
/** Floors of a block of flats: w window, W wide window, b balcony, B wide balcony, g glazed bay, s small window, n narrow window, . wall. */
function flats(g: Front, a: number, b: number, y0: number, y1: number, floors: number, cols: string, p: Paint, o: { trim?: string; bars?: string; frame?: string; glazed?: string; slab?: string; reach?: number; cloth?: string[]; band?: string; leaf?: string } = {}) {
  const high = (y1 - y0) / floors, all = [...cols].reduce((n, c) => n + WIDE[c], 0), trim = o.trim ?? '#e6dcc8'
  for (let f = 0; f < floors; f++) {
    const y = y0 + f * high, list: Win[] = []
    let s = a
    for (const c of cols) {
      const w = (WIDE[c] / all) * (b - a), m = s + w / 2, cloth = o.cloth && g.dice() < 0.35 ? o.cloth[Math.floor(g.dice() * o.cloth.length)] : undefined
      if (c === 'w') list.push({ m, w: 1.25, y: y + 0.95, h: high - 1.55, trim, frame: o.frame, sill: true, leaf: o.leaf })
      else if (c === 'W') list.push({ m, w: Math.min(2.2, w - 0.6), y: y + 0.95, h: high - 1.55, trim, frame: o.frame, sill: true, many: 2 })
      else if (c === 'n') list.push({ m, w: 0.85, y: y + 0.2, h: high - 0.8, trim, frame: o.frame, rail: 0, bars: o.bars, leaf: o.leaf })
      else if (c === 's') list.push({ m, w: 0.8, y: y + 1.2, h: Math.min(0.95, high - 1.5), trim, frame: o.frame })
      else if (c === 'b' || c === 'B') list.push({ m, w: c === 'B' ? 2.4 : 1.5, y: y + 0.08, h: high - 0.75, trim, frame: o.frame, rail: o.reach ?? 0.85, long: Math.min(w - 0.35, c === 'B' ? 3.7 : 2.6), bars: o.bars, slab: o.slab, cloth, many: c === 'B' ? 3 : 2, leaf: o.leaf })
      s += w
    }
    g.storey(a, b, y, y + high, p, list)
    if (o.band) g.box(a, b, y - 0.09, y + 0.09, -0.02, 0.06, o.band, g.mid)
  }
  let s = a
  for (const c of cols) { // bays run through all floors
    const w = (WIDE[c] / all) * (b - a)
    if (c === 'g') g.bay(s + 0.25, s + w - 0.25, Array.from({ length: floors + 1 }, (_, f) => y0 + f * high), 0.8, { c: p.c, glass: o.glazed ?? '#5a4335', n: 3, low: 0.95 })
    s += w
  }
}

// ---------------------------------------------------------------- Palacio Episcopal

const MAUVE = plain('#b9958e'), RED = '#bd6450', SAND = '#c9a47e', PINK = brick('#d3a383')
/** Red field with a pale frame and a faded ornament, as on the painted walls. */
function fresco(g: Front, a: number, b: number, y0: number, y1: number) {
  const w = b - a, h = y1 - y0, m = (a + b) / 2, y = (y0 + y1) / 2, pale = '#cda99a'
  g.panel(a, b, y0, y1, 0, RED)
  for (const [p, q, r, s] of [[a, b, y0, y0 + 0.07], [a, b, y1 - 0.07, y1], [a, a + 0.07, y0, y1], [b - 0.07, b, y0, y1]]) g.panel(p, q, r, s, 0.015, pale, 0, g.mid)
  if (w > 1.4 && h > 1.6) { g.oval(m, y, Math.min(0.9, w * 0.25), Math.min(1.2, h * 0.27), 0.018, pale, g.mid, 26, 0.09); g.oval(m, y, Math.min(0.55, w * 0.15), Math.min(0.8, h * 0.17), 0.026, '#c69080', g.mid, 22, 0.06) }
  if (w > 1.1) for (const s of [a + 0.32, b - 0.32]) for (const v of [y0 + 0.32, y1 - 0.32]) g.oval(s, v, 0.2, 0.2, 0.018, pale, g.mid, 12, 0.12)
  return { a, b, y0, y1 }
}
/** kinds: w window, p small gate with a window above, d main gate. */
function palace(g: Front, axes: [number, 'w' | 'p' | 'd'][], painted: boolean) {
  const E = g.long, wall = painted ? MAUVE : PINK, low = painted ? plain('#ad6459') : PINK, H = 18
  const zones = axes.filter(a => a[1] !== 'w').map(([m, k]) => ({ a: m - (k === 'd' ? 3.4 : 1.8), b: m + (k === 'd' ? 3.4 : 1.8), k, m }))
  const parts: [number, number][] = []
  let s = 0
  for (const z of zones) { parts.push([s, z.a]); s = z.b }
  parts.push([s, E])
  for (const [a, b] of parts) {
    const own = axes.filter(q => q[0] > a && q[0] < b).map(q => q[0]), beside = (m: number) => zones.some(z => z.k === 'd' && Math.abs(z.m - m) < 7)
    g.box(a, b, 0, 1.25, -0.02, 0.1, '#bfa583', g.body, 17)
    g.storey(a, b, 1.25, 3.95, low, own.map(m => ({ m, w: 1.15, y: 1.95, h: 0.8, set: 0.35, grille: true, trim: '#b7a083', wide: 0.3, frame: '#38332f' })))
    const holes = painted ? gaps(own, a, b, 1.05).map(([p, q]) => fresco(g, p, q, 4.6, 7.45)) : []
    g.storey(a, b, 3.95, 7.9, wall, own.map(m => ({ m, w: 1.5, y: 4.2, h: 2.75, trim: SAND, wide: 0.36, deep: 0.1, frame: GREEN, leaf: beside(m) ? undefined : GREEN, grille: beside(m), rail: beside(m) ? undefined : 0.3, long: 1.9 })), 0, holes)
  }
  g.box(0, E, 3.83, 4.05, -0.02, 0.09, SAND)
  for (const z of zones) if (z.k === 'p') { // the small gates
    const { m } = z, S = stone('#c6a783')
    g.storey(z.a, z.b, 0, 5.5, S, [{ m, w: 1.9, y: 0.25, h: 4, door: '#4a382b', set: 0.5 }], 0.12)
    for (const q of [m - 1.45, m + 1.45]) g.box(q - 0.26, q + 0.26, 0, 5.4, 0.1, 0.34, SAND, g.body, 17)
    g.box(m - 1.95, m + 1.95, 5.4, 5.9, 0, 0.55, SAND); g.box(m - 2.05, m + 2.05, 5.9, 6.12, 0, 0.75, SAND)
    g.storey(z.a, z.b, 6.12, 7.9, wall, [{ m, w: 0.95, y: 6.35, h: 1.25, arch: 0.45, trim: SAND, wide: 0.2, frame: GREEN }])
    for (const q of [m - 1.6, m + 1.6]) g.vase(q, 6.12, 0.24, 0.45, SAND)
  } else { // the main gate, three times as rich
    const { m } = z, S = stone('#cba985')
    g.storey(z.a, z.b, 0, 7.9, S, [{ m, w: 3, y: 0.2, h: 5.6, arch: 1.5, door: '#5b4836', set: 0.75, trim: SAND, wide: 0.42, deep: 0.12 }], 0.3)
    g.end(z.a, 0, 7.9, 0, 0.3, S.c, -1, g.body, 17); g.end(z.b, 0, 7.9, 0, 0.3, S.c, 1, g.body, 17)
    for (const q of [m - 2.65, m + 2.65]) { g.box(q - 0.5, q + 0.5, 0, 1, 0.3, 0.75, SAND, g.body, 17); g.box(q - 0.36, q + 0.36, 1, 6.5, 0.3, 0.62, SAND, g.body, 17); g.oval(q, 3.7, 0.3, 0.42, 0.66, '#b08a66', g.mid, 10); g.box(q - 0.48, q + 0.48, 6.5, 6.8, 0.3, 0.74, SAND); g.oval(q - 0.42, 6.62, 0.16, 0.16, 0.78, '#b08a66', g.mid, 8); g.oval(q + 0.42, 6.62, 0.16, 0.16, 0.78, '#b08a66', g.mid, 8) }
    g.box(z.a, z.b, 6.8, 7.7, 0.28, 0.55, SAND); g.oval(m, 6.6, 0.55, 0.62, 0.62, '#b8916c', g.mid, 12, 0.12)
    for (let q = z.a + 0.4; q < z.b - 0.2; q += 0.42) g.box(q, q + 0.2, 7.7, 7.92, 0.3, 0.72, SAND, g.mid)
  }
  g.box(0, E, 7.9, 8.12, -0.02, 0.16, SAND); g.box(0, E, 8.12, 8.36, -0.02, 0.3, SAND)
  const ms = axes.map(q => q[0]), door = axes.find(q => q[1] === 'd')?.[0]
  const main = ms.map((m, i): Win => ({ m, w: 1.62, y: 8.6, h: m === door ? 3.2 : 2.95, arch: m === door ? 0.3 : 0, trim: SAND, wide: 0.42, deep: 0.13, frame: GREEN, leaf: GREEN, open: m === door || i % 5 === 2, hood: m === door ? undefined : i % 2 ? 'gable' : 'round', rail: m === door ? 1.05 : 0.8, long: m === door ? 6.4 : 2.9, slab: SAND }))
  g.storey(0, E, 8.36, 13.75, wall, main, 0, painted ? gaps(ms, 0, E, 1.3).map(([p, q]) => fresco(g, p, q, 8.8, 13.35)) : [])
  if (door !== undefined) { // columns and the coat of arms over the gate
    const m = door
    for (const q of [m - 1.95, m + 1.95]) { g.box(q - 0.36, q + 0.36, 8.36, 12.2, 0, 0.42, SAND, g.body, 17); g.box(q - 0.55, q + 0.55, 12.2, 12.5, 0, 0.62, SAND); g.ring(q, 0.7, 12.5, 0.32, 0.18, 0.55, SAND, 0.5, g.body) }
    g.plate([[m - 1.5, 12.05], [m + 1.5, 12.05], [m + 1.35, 13.3], [m + 0.7, 13.95], [m, 14.15], [m - 0.7, 13.95], [m - 1.35, 13.3]], 0.3, SAND, g.body, 0.3)
    g.oval(m, 12.95, 0.72, 0.85, 0.36, '#b8916c', g.mid, 14, 0.1); g.oval(m, 12.95, 0.42, 0.55, 0.42, '#d9bb94', g.mid, 12)
    for (const q of [m - 3.05, m + 3.05]) g.vase(q, 8.36, 0.34, 0.8, SAND)
  }
  g.box(0, E, 13.75, 13.95, -0.02, 0.12, SAND)
  g.storey(0, E, 13.95, H - 0.85, wall, ms.map(m => ({ m, w: 1.45, y: 14.2, h: 2.15, trim: SAND, wide: 0.3, deep: 0.09, frame: GREEN, rail: m === door ? 0 : 0.42, long: 2.3, slab: SAND })), 0, painted ? gaps(ms, 0, E, 1.2).map(([p, q]) => fresco(g, p, q, 14.25, 16.85)) : [])
  g.box(0, E, H - 0.85, H - 0.6, -0.02, 0.14, SAND); g.panel(0, E, H - 0.6, H - 0.3, 0.05, SAND)
  for (let q = 0.3; q < E - 0.2; q += 0.75) g.box(q, q + 0.24, H - 0.6, H - 0.32, 0.05, 0.52, SAND, g.mid)
  g.box(0, E, H - 0.32, H, -0.1, 0.62, SAND)
  if (painted) { g.quoins(0, 0, H - 0.9, 1, '#c8aa86', 0.52); g.quoins(E, 0, H - 0.9, -1, '#c8aa86', 0.52) }
  for (const [i, m] of ms.slice(0, -1).entries()) if (i % 2 === 0 || door === undefined) g.lantern((m + ms[i + 1]) / 2 + (Math.abs((m + ms[i + 1]) / 2 - (door ?? -99)) < 3.6 ? 2 : 0), 5.5, 0.02)
}
/** Free wall between the windows. */
function gaps(ms: number[], a: number, b: number, room: number): [number, number][] {
  const p = [a + 0.95 - room, ...ms, b - 0.95 + room], out: [number, number][] = []
  for (let i = 0; i + 1 < p.length; i++) { const x = p[i] + room, y = p[i + 1] - room; if (y - x > 0.5) out.push([x, y]) }
  return out
}

// ---------------------------------------------------------------- Town hall

const HALL = plain('#cf7d6c'), CREAM = '#ece0bd'
function townhall(g: Front, n: number, porch: boolean) {
  const E = g.long, H = 14.6, c = E / 2, list = at(n, 0.8, E - 0.8), mid = (m: number) => porch && Math.abs(m - c) < 5.4, B = '#1f3a40'
  g.box(0, E, 0, 0.9, -0.02, 0.12, '#a9b0b3', g.body, 17)
  g.storey(0, E, 0.9, 4.55, HALL, list.map(m => ({ m, w: 1.3, y: 1.1, h: 2.75, arch: 0.5, trim: CREAM, wide: 0.26, frame: B, grille: !mid(m), door: porch && Math.abs(m - c) < 0.9 ? '#2b1f1a' : undefined })))
  g.box(0, E, 4.55, 5.05, -0.02, 0.32, CREAM)
  g.storey(0, E, 5.05, 9.85, HALL, list.map(m => ({ m, w: 1.35, y: 5.2, h: 3, trim: CREAM, wide: 0.24, frame: B, hood: 'flat', rail: 0.5, long: 2.2, bars: '#1f3436', slab: CREAM })))
  g.box(0, E, 9.85, 10.15, -0.02, 0.16, CREAM)
  g.storey(0, E, 10.15, 13.2, HALL, list.map(m => ({ m, w: 1.2, y: 10.35, h: 1.95, trim: CREAM, wide: 0.2, frame: B, rail: 0.05, bars: '#1f3436' })))
  g.box(0, E, 13.2, 13.55, -0.02, 0.1, CREAM); g.cornice(0, E, 14.1, 0.75, CREAM, 0.6); g.panel(0, E, 13.55, 14.1, 0.02, HALL.c)
  g.parapet(0, E, H, 1.25, CREAM, 'columns', 4.4)
  if (porch) { // four columns two floors high and a gable with the clock
    for (const q of [c - 5.1, c - 2.2, c + 2.2, c + 5.1]) { g.box(q - 0.62, q + 0.62, 0, 4.55, 0, 0.95, CREAM); g.box(q - 0.5, q + 0.5, 5.05, 5.4, 0, 1, CREAM); g.column(q, 0.55, 5.4, 12.2, 0.4, CREAM); g.column(q, 0.55, 12.2, 12.8, 0.36, CREAM, 1.45); g.box(q - 0.52, q + 0.52, 12.8, 13.05, 0, 1.05, CREAM) }
    g.box(c - 5.9, c + 5.9, 4.55, 5.05, 0, 1.15, CREAM); g.rail(c - 5.8, c + 5.8, 5.05, 6.05, 1.1, { k: 0, c: '#1f3436' }, 0.1)
    g.box(c - 5.9, c + 5.9, 13.05, 13.95, 0, 1.05, CREAM); g.panel(c - 5.6, c + 5.6, 13.25, 13.72, 1.065, HALL.c, 0, g.mid); g.box(c - 6.3, c + 6.3, 13.95, 14.3, 0, 1.5, CREAM)
    g.plate([[c - 6.3, 14.3], [c + 6.3, 14.3], [c, 16.9]], 1.45, CREAM, g.body, 1.6); g.plate([[c - 4.9, 14.6], [c + 4.9, 14.6], [c, 16.45]], 1.47, HALL.c, g.mid)
    g.oval(c, 15.35, 0.62, 0.62, 1.49, '#20242a', g.mid, 20); g.oval(c, 15.35, 0.53, 0.53, 1.5, '#f2efe6', g.mid, 20); g.panel(c - 0.02, c + 0.02, 15.35, 15.78, 1.51, '#20242a', 0, g.fine); g.panel(c - 0.02, c + 0.3, 15.33, 15.37, 1.51, '#20242a', 0, g.fine)
    g.ring(c, 2.2, 10.4, 1.1, 0.55, 0.12, CREAM, 0.1, g.body)
  }
}

// ---------------------------------------------------------------- Rafael Moneo's building

const MONEO = stone('#dcc29a')
/** Openings of the front like notes on a score: rows from bottom to top, each from left to right in metres. */
const SCORE: [y0: number, y1: number, holes: [number, number][]][] = [
  [8.85, 11.85, [[0.6, 2], [2.85, 3.2], [7.6, 8.8], [9.7, 10.95], [11.75, 12.9], [13.75, 14.8]]],
  [12.1, 14.95, [[0.6, 1.5], [2.25, 3.05], [7.6, 8.3], [9.05, 9.6], [10.3, 11.55], [12.35, 12.65], [13.15, 13.6], [14.3, 14.85]]],
  [15.2, 18.1, [[1.6, 2.2], [2.95, 3.65], [4.6, 6.1], [7, 7.4], [8.2, 8.85], [9.7, 10.1], [10.9, 11.55], [12.5, 13.45], [14.3, 14.75]]],
  [18.35, 22.95, [[0.7, 1], [1.6, 3.05], [3.8, 4.45], [5.2, 6.25], [7.05, 8.05], [8.85, 9.05], [9.75, 11.1], [11.8, 12.3], [13, 13.7], [14.3, 14.85]]],
]
function moneo(g: Front) {
  const E = g.long, k = E / 15.7, H = 23.3, c = MONEO.c, back = 1.5
  const box = (a: number, b: number, y0: number, y1: number, glass: boolean) => {
    a *= k; b *= k
    g.panel(a, b, y0, y1, -back, '#a98f69', 17, g.body, 0.62)
    if (glass) { g.glass(a, b, y0 + 0.05, y1 - 0.3, -back + 0.05, '#9aa9ac', b - a > 1.6 ? 2 : 1); g.rail(a, b, y0, y0 + 1, -0.2, { k: 2, c: '#a9c0c2' }) }
    g.end(a, y0, y1, -back, 0, c, 1, g.body, 17, 0.88); g.end(b, y0, y1, -back, 0, c, -1, g.body, 17, 0.94); g.flat(a, b, y0, -back, 0, '#cbb48f', false, g.body); g.flat(a, b, y1, -back, 0, c, true, g.body, 17, 0.66)
    return { a, b, y0, y1 }
  }
  const holes = SCORE.flatMap(([y0, y1, l], r) => l.map(([a, b], i) => box(a, b, y0, y1, r < 3 && (i * 3 + r) % 4 < 2)))
  holes.push(box(3.8, 6.8, 8.55, 14.95, true), box(11.3, 12.7, 4.85, 7.6, false), box(13.5, 14.85, 4.85, 7.6, false), box(0.6, 1.6, 5.4, 6.4, true), box(5.55, 6.55, 1.7, 2.6, true))
  g.wall(0, E, 0, H, MONEO, holes)
  for (const y of [11.85, 14.95, 18.1, 22.95]) { const big = y === 11.85 ? [3.8 * k, 6.8 * k] : [E, E]; for (const [a, b] of [[0, big[0]], [big[1], E]]) if (b - a > 0.1) g.box(a, b, y, y + 0.27, -0.3, 0.05, '#efe6d3') }
  g.box(-0.1, E + 0.1, 0, 1, 0, 0.35, '#b99f78', g.body, 17); g.back(0, E, H - 1, H, -0.4, c)
}
const moneoSide = (list: Win[]) => (g: Front) => { g.box(0, g.long, 0, 0.8, 0, 0.1, '#b99f78', g.body, 17); g.storey(0, g.long, 0, 23.3, MONEO, list.filter(o => o.m + o.w / 2 < g.long)); for (let y = 0.8; y < 23; y += 0.92) g.panel(0, g.long, y, y + 0.03, 0.012, '#b89c74', 0, g.fine) }

// ---------------------------------------------------------------- north side of Plaza Belluga, from left to right

function glassTowerHouse(g: Front) { // cream, with three floors of white glazing in the middle
  const E = g.long, p = plain('#ebe2c6'), y = [4.5, 7.8, 11.1, 14.3], doors = (f: number): Win[] => [2.1, E - 3.1].map(m => ({ m, w: 1.2, y: y[f] + 0.1, h: 2.45, trim: '#f3eddc', frame: WOOD, leaf: '#b0632f', open: (f + Math.round(m)) % 2 === 0, rail: 0.75, slab: '#d8cfb6' }))
  shops(g, 0, E, 4.4, [shopOf(17, 1), shopOf(16, 5), shopOf(11, 6)], stone('#b7ab95'), '#d8cfb6')
  for (let f = 0; f < 3; f++) g.storey(0, E, f ? y[f] : 4.4, y[f + 1], p, doors(f))
  g.bay(4.3, 8.6, y, 0.95, { c: WHITE, n: 4, low: 0.5, foot: true })
  g.cornice(0, E, 14.4, 0.4, '#d9d0b8'); g.parapet(0, E, 14.6, 0.8, '#e6ddc6', 'rail', 3.7)
  g.plate([[4.2, 14.3], [8.7, 14.3], [8.7, 14.9], ...g.bow(6.45, 3.6, 14.9, 1.05).reverse(), [4.2, 14.9]], 0.98, WHITE, g.body, 0.95)
  for (const s of [0.6, E - 0.6]) g.vase(s, 14.6, 0.2, 0, '#e6ddc6')
}
function glassTowerSide(g: Front) { const p = plain('#ebe2c6'); shops(g, 0, g.long, 4.4, [shopOf(21, 3), shopOf(27, 1), shopOf(17, 6)], stone('#b7ab95'), '#d8cfb6'); flats(g, 0, g.long, 4.4, 14.3, 3, 'bbbb', p, { trim: '#f3eddc', leaf: '#b0632f', slab: '#d8cfb6', reach: 0.6 }); g.cornice(0, g.long, 14.4, 0.4, '#d9d0b8'); g.parapet(0, g.long, 14.6, 0.8, '#e6ddc6', 'rail', 3.7) }

function curvedGableHouse(g: Front) { // brick, a white stone bay with small arches, and a gable like a wave
  const E = g.long, p = brick('#c39c74'), S = '#e7dfd0', c = E / 2, cloth = BROWN, y = [4.7, 8.5, 12.3, 15.9]
  shops(g, 0.5, E - 0.5, 4.5, [shopOf(17, 4), shopOf(11, 3), shopOf(10, 7)], stone('#a98a70'), '#cbb9a0', 9, 0)
  g.panel(0, 0.5, 0, 4.7, 0, '#a98a70', 17); g.panel(E - 0.5, E, 0, 4.7, 0, '#a98a70', 17)
  for (let f = 0; f < 3; f++) {
    const top = f === 2, list: Win[] = [2.45, E - 2.45].map((m, i) => ({ m, w: 1.45, y: y[f] + 0.12, h: 2.65, trim: S, wide: 0.2, frame: '#7a6350', rail: f ? 0.8 : 0.45, slab: S, cloth: f ? cloth : i ? '#c9983f' : undefined, long: 2.4 }))
    if (top) list.push({ m: c, w: 1.6, y: y[f] + 0.75, h: 2.1, trim: S, wide: 0.24, frame: '#7a6350', cloth })
    g.storey(0, E, f ? y[f] : 4.5, y[f + 1], p, list)
  }
  g.bay(c - 2.05, c + 2.05, [y[0], y[1], y[2]], 0.85, { c: S, glass: '#8a5b3a', n: 3, low: 0.75, arch: true, foot: true })
  g.parapet(c - 2.05, c + 2.05, y[2], 0.75, S, 'columns', 4.2, 0.85)
  g.quoins(0, 4.7, 15.9, 1, '#dccdb8', 0.48); g.quoins(E, 4.7, 15.9, -1, '#dccdb8', 0.48)
  g.cornice(0, E, 16, 0.5, S, 0.55); for (const [a, b] of [[0, c - 2.6], [c + 2.6, E]]) g.parapet(a, b, 16.22, 1.05, S, 'columns', 5)
  const wave: [number, number][] = [[c - 2.7, 16.2], [c + 2.7, 16.2], [c + 2.7, 17.2], [c + 2.25, 17.3], [c + 1.95, 17.8], [c + 1.6, 18.5], [c + 0.95, 19.05], [c, 19.3], [c - 0.95, 19.05], [c - 1.6, 18.5], [c - 1.95, 17.8], [c - 2.25, 17.3], [c - 2.7, 17.2]]
  g.plate(wave, 0.12, S, g.body, 0.4); g.plate(wave.map(([s, v]) => [c + (s - c) * 0.84, 16.35 + (v - 16.2) * 0.84] as [number, number]), 0.135, p.c, g.body, 0, 20)
  g.oval(c, 17.45, 0.72, 0.6, 0.16, S, g.body, 16); g.oval(c, 17.45, 0.5, 0.42, 0.18, '#3c4a52', g.mid, 14); g.oval(c, 19.4, 0.3, 0.3, 0.1, S, g.body, 10)
}

function dragonHouse(g: Front) { // Casa de los Dragones: all white, with obelisks and a crest of curls
  const E = g.long, W = plain('#e9ebe6'), S = '#f3f4f0', G = '#26384c', L = 4.35, y = [4.6, 8, 11.35, 14.4]
  g.storey(0, E, 0, 4.4, W, [{ m: 2.2, w: 2.5, y: 0, h: 3.7, arch: 1.25, trim: S, dark: true }, { m: 6.15, w: 2.2, y: 0, h: 3.7, arch: 1.1, trim: S, frame: G }, { m: 9.05, w: 2, y: 0, h: 3.7, arch: 1, trim: S, dark: true }])
  g.box(0, E, 4.35, 4.62, 0, 0.3, S)
  const two = [6.1, 9.05]
  g.storey(L, E, y[0], y[1], W, two.map(m => ({ m, w: 1.45, y: y[0] + 0.15, h: 2.75, arch: 0.7, trim: S, wide: 0.2, frame: G, rail: 0.3 })))
  g.storey(L, E, y[1], y[2], W, two.map(m => ({ m, w: 1.5, y: y[1] + 0.12, h: 2.6, trim: S, wide: 0.2, frame: G, rail: 0.75, slab: S, cloth: '#5d5148' })))
  g.storey(L, E, y[2], y[3], W, two.map(m => ({ m, w: 1.35, y: y[2] + 0.15, h: 2.35, arch: 0.65, trim: S, wide: 0.22, frame: G, rail: 0.7, slab: S })))
  g.storey(0, L, y[0], y[3], W, [{ m: 2.15, w: 1.35, y: y[2] + 0.2, h: 2.35, arch: 0.65, trim: S, wide: 0.25, frame: G, rail: 1, long: 3.2, slab: S }])
  g.bay(0.75, 3.6, [y[0], y[1], y[2]], 0.95, { c: S, glass: '#3b2f2a', n: 3, low: 0.35, rail: IRON, foot: true, arch: true })
  for (const s of [L, 7.6, E - 0.25]) { g.box(s - 0.24, s + 0.24, y[0], y[3], 0, 0.2, S); g.oval(s, 7.9, 0.34, 0.5, 0.3, '#d9dcd6', g.body, 10, 0.15); g.oval(s, 11.1, 0.28, 0.38, 0.28, '#d9dcd6', g.body, 10, 0.15); g.oval(s, 13.9, 0.32, 0.36, 0.28, '#d9dcd6', g.body, 10, 0.15) }
  for (const m of two) { g.oval(m, 14.05, 0.6, 0.24, 0.12, '#dfe2dc', g.mid, 12, 0.2); g.oval(m, 11.02, 0.62, 0.2, 0.12, '#dfe2dc', g.mid, 12, 0.2) }
  g.cornice(L, E, 14.6, 0.62, S, 0.5); g.parapet(L, E, 14.82, 0.95, S, 'rail', 3.1)
  for (const s of [6.95, 7.65, E - 0.35]) { g.box(s - 0.24, s + 0.24, 14.82, 16.2, -0.2, 0.25, S); g.plate([[s - 0.17, 16.2], [s + 0.17, 16.2], [s + 0.05, 17.9], [s - 0.05, 17.9]], 0.2, S, g.body, 0.34); g.oval(s, 18, 0.13, 0.15, 0.06, S, g.mid, 8) }
  // The crest over the left part
  g.plate([[0, 14.4], [L + 0.2, 14.4], [L + 0.2, 16.5], [L - 0.1, 17.4], [L - 0.7, 17.5], [3.3, 18.1], [2.15, 18.75], [1, 18.1], [0.75, 17.5], [0.15, 17.4], [0, 16.5]], 0.14, W.c, g.body, 0.45)
  for (const [s, v, r, q] of [[2.15, 16.45, 0.95, 1.25], [1.15, 15.6, 0.42, 0.55], [3.15, 15.6, 0.42, 0.55], [2.15, 18.2, 0.42, 0.4], [0.85, 16.9, 0.36, 0.36], [3.45, 16.9, 0.36, 0.36]]) { g.oval(s, v, r * 1.12, q * 1.12, 0.2, '#cdd1ca', g.body, 14, 0.12); g.oval(s, v, r, q, 0.26, S, g.body, 14, 0.12); g.oval(s, v, r * 0.62, q * 0.62, 0.32, '#c3c8c0', g.mid, 12, 0.1) }
  for (const s of [0.2, L - 0.05]) g.vase(s, 17.4, 0.22, 0, S)
}

function yellowHouse(g: Front) { // two floors, a dark wooden bay and a terrace on the roof
  const E = g.long, p = plain('#ece0b4'), S = '#f1ead2'
  shops(g, 0, E, 4.2, [shopOf(16, 1), shopOf(11, 9)], plain('#d9cda4'), '#d9cda4')
  g.storey(0, E, 4.2, 8, p, [{ m: 2.1, w: 1.35, y: 4.75, h: 2.35, trim: S, wide: 0.2, frame: WOOD, leaf: '#7d4326' }]); g.bay(4.05, 7.05, [4.45, 7.75], 0.8, { c: '#54382a', glass: '#6d4a36', n: 4, low: 0.85 })
  g.storey(0, E, 8, 11.7, p, [2.1, 5.55].map(m => ({ m, w: 1.35, y: 8.15, h: 2.5, trim: S, wide: 0.2, frame: WOOD, leaf: '#9a4d2a', rail: 0.75, slab: S })))
  g.cornice(0, E, 11.7, 0.55, '#d8cb9f'); g.parapet(0, E, 11.92, 0.95, '#d8cb9f', 'rail', 2.5)
}
function beigeHouse(g: Front) { // four rows of small balconies, wall with thin joints
  const E = g.long, p = plain('#dccdaa'), S = '#f0eadb', ms = at(4, 0.8, E - 0.4), y = [4.4, 8.9, 13.3, 17]
  shops(g, 0, E, 4.3, [shopOf(10, 6), shopOf(17, 8), shopOf(11, 10), shopOf(16, 9)], plain('#cbbd9b'), '#e6dfcd')
  for (let f = 0; f < 3; f++) g.storey(0, E, f ? y[f] : 4.3, y[f + 1], p, ms.map((m, i) => ({ m, w: 1.35, y: y[f] + 0.2, h: f === 2 ? 2.35 : 2.75, trim: S, wide: 0.24, frame: '#6a4a38', rail: 0.72, long: 2.35, slab: '#8b9aa6', hood: f === 1 ? undefined : undefined, cloth: (i + f) % 3 === 0 ? '#c3b48e' : undefined })))
  for (const m of ms) g.box(m - 0.95, m + 0.95, 12.35, 13.05, 0, 0.07, S)
  for (let v = 4.9; v < 16.9; v += 0.62) g.panel(0, E, v, v + 0.03, 0.012, '#c2b28d', 0, g.fine)
  g.cornice(0, E, 17.05, 0.45, '#e2d7bb'); g.parapet(0, E, 17.27, 0.95, '#e2d7bb', 'rail', 4.8)
}
function whiteCorner(n: number) { return (g: Front) => { // two floors, tiled eaves
  const E = g.long, p = plain('#ecebe6'), ms = at(n, 0.5, E - 0.3)
  shops(g, 0, E, 4.1, Array.from({ length: Math.max(1, Math.round(E / 4.6)) }, (_, i) => shopOf([11, 21, 17][i % 3], 1 + i * 3)), plain('#e2dccd'), undefined, n > 1 ? 11 : 9)
  g.storey(0, E, 4.1, 7.9, p, ms.map(m => ({ m, w: 1.25, y: 4.6, h: 2.5, trim: '#d8c9a6', wide: 0.16, frame: '#c59a52', rail: n > 1 ? 0.72 : 0.3, bars: '#4e6358', slab: '#5d7267' })))
  g.storey(0, E, 7.9, 11.6, p, ms.map(m => ({ m, w: 1.25, y: 8.1, h: 2.35, trim: '#d8c9a6', wide: 0.16, frame: '#c59a52', rail: 0.72, bars: n > 1 ? '#4e6358' : IRON, slab: '#5d7267' })))
  g.quoins(0, 4.2, 11.4, 1, '#d9dad6', 0.42); if (n > 1) g.quoins(E, 4.2, 11.4, -1, '#d9dad6', 0.42)
  g.box(0, E, 11.5, 11.72, -0.05, 0.3, '#e3dcc9'); g.box(0, E, 11.72, 11.82, -0.05, 0.75, '#8fa08f'); g.box(0, E, 11.82, 11.98, -0.05, 0.85, '#b8744f'); g.parapet(0, E, 11.98, 1, '#ecebe6', 'rail', 4.5)
} }

// ---------------------------------------------------------------- Calle Escultor Salzillo, Plaza de la Cruz, Plaza Hernández Amores

function creamBalconies(n: number, tower = false) { return (g: Front) => {
  const E = g.long, p = plain('#dcd0b8'), S = '#ece5d6', ms = at(n, tower ? 3.2 : 0.4, E - 0.4)
  shops(g, 0, E, 4.1, Array.from({ length: Math.max(1, Math.round(E / 4.7)) }, (_, i) => shopOf([2, 14, 27, 21][i % 4], 4 + i)), plain('#cfc3aa'), '#cfc3aa', 9)
  for (let f = 0; f < 2; f++) g.storey(0, E, 4.1 + f * 3.7, 7.8 + f * 3.8, p, ms.map(m => ({ m, w: 1.3, y: 4.3 + f * 3.75, h: 2.5, trim: S, wide: 0.2, frame: '#6a5442', rail: 0.8, slab: S, hood: f ? undefined : 'flat' })))
  if (tower) g.bay(0.4, 2.9, [4.4, 7.8, 11.5], 0.85, { c: WHITE, n: 3, foot: true })
  g.cornice(0, E, 11.6, 0.6, S, 0.6); g.parapet(0, E, 11.82, 1, S, 'columns', 4)
} }
function longBalconies(g: Front) { // three floors, a rail along the whole front
  const E = g.long, p = plain('#d6cbb5'), S = '#ece6d8', ms = at(4, 0.4, E - 0.4)
  g.storey(0, E, 0, 4, stone('#cfc4ae'), ms.map((m, i) => (i === 2 ? { m, w: 2, y: 0, h: 3.1, door: '#2a211c', trim: S } : { m, w: 1.2, y: 0.9, h: 2.2, trim: S, grille: true, frame: '#4a3c33' })))
  g.box(0, E, 3.9, 4.12, 0, 0.75, S); g.rail(0.05, E - 0.05, 4.12, 5.1, 0.72, { k: 0, c: '#6e6453' }, 0.05)
  g.storey(0, E, 4, 7.7, p, ms.map(m => ({ m, w: 1.35, y: 4.15, h: 2.6, trim: S, frame: '#4a3c33', many: 2 })))
  g.box(0.3, E * 0.5, 6.95, 7.1, 0, 0.95, '#b8744f')
  g.box(0, E, 7.62, 7.82, 0, 0.7, S); g.rail(0.05, E - 0.05, 7.82, 8.75, 0.67, { k: 0, c: '#6e6453' }, 0.05)
  g.storey(0, E, 7.7, 11, p, ms.map(m => ({ m, w: 1.25, y: 7.85, h: 2.2, trim: S, frame: '#5e2f26', many: 2 })))
  g.box(0, E, 11, 11.15, -0.05, 0.75, '#8a7a66'); g.box(0, E, 11.15, 11.3, -0.05, 0.85, '#b8744f'); g.parapet(0, E, 11.3, 0.9, S, 'columns', 4)
}
/** The offices with the heavy dark red roof. */
function office(g: Front) {
  const E = g.long, S = stone('#cbb999'), D = '#2a2724', n = Math.max(2, Math.round(E / 5.4)), w = E / n
  shops(g, 0, E, 4, Array.from({ length: n }, (_, i) => shopOf([4, 23, 13, 12, 2][i % 5], 2 + i)), null, undefined, 9, -1.2); g.flat(0, E, 0.02, -1.2, 0, '#8d8579', false, g.body); g.flat(0, E, 4.2, -1.2, 0, '#9d9180', true, g.body, 0, 0.6)
  for (let i = 0; i <= n; i++) { const s = Math.min(E - 0.35, Math.max(0.35, i * w)); g.box(s - 0.35, s + 0.35, 0, 15.6, -1.25, 0.25, '#bfae8f', g.body, 17) }
  g.wall(0, E, 4.1, 8.4, S); g.box(0, E, 4.1, 4.5, 0, 0.18, '#d8c9ab'); g.box(0, E, 8.1, 8.6, 0, 0.35, '#d8c9ab')
  for (let i = 0; i < n; i++) { g.panel(i * w + 0.35, (i + 1) * w - 0.35, 8.6, 12.4, -0.5, D); g.glass(i * w + 0.6, (i + 1) * w - 0.6, 8.7, 12.2, -0.45, '#4a4038', 3); g.panel(i * w + 0.35, (i + 1) * w - 0.35, 12.9, 15.6, -0.5, D); g.glass(i * w + 0.6, (i + 1) * w - 0.6, 13, 15.4, -0.45, '#4a4038', 3); g.oval((i + 0.5) * w, 6.4, 0.55, 0.55, 0.05, '#b8a583', g.mid, 14) }
  g.box(0, E, 12.4, 12.95, -0.5, 0.3, '#d8c9ab'); g.box(0, E, 15.6, 16, -0.5, 1.5, '#7e6a55')
}
/** The old palace of the chapter, now the museum: stone below, plaster above. */
const MUSEUM = stone('#cdb48a'), ROSE = plain('#d2b1a0'), OCHRE = '#c8a877'
function museum(g: Front, gate: number | null, cut = 13.1) {
  const E = g.long, n = Math.max(2, Math.round(E / 3.7)), ms = at(n, 0.6, E - 0.8).filter(m => gate === null || Math.abs(m - gate) > 2.1)
  g.storey(0, E, 0, 3.6, MUSEUM, [...(gate === null ? [] : [{ m: gate, w: 2.3, y: 0, h: 3.05, arch: 1.15, dark: true, trim: OCHRE, wide: 0.32, deep: 0.1 } as Win]), ...ms.filter((_, i) => i % 2 === 0).map((m): Win => ({ m, w: 0.95, y: 1.5, h: 1, set: 0.3, grille: true, trim: OCHRE, wide: 0.1, frame: '#3a332c' }))])
  if (gate !== null) for (const s of [gate - 1.85, gate + 1.85]) { g.box(s - 0.24, s + 0.24, 0, 3.45, 0, 0.16, OCHRE, g.body, 17); g.box(s - 0.32, s + 0.32, 3.3, 3.55, 0, 0.24, OCHRE) }
  g.box(0, E, 3.52, 3.74, -0.02, 0.14, OCHRE)
  const all = gate === null ? ms : [...ms, gate].sort((a, b) => a - b)
  g.storey(0, E, 3.6, 7.2, MUSEUM, all.map((m, i) => ({ m, w: i % 2 ? 1.3 : 1.2, y: 3.95, h: 2.3, set: 0.32, trim: OCHRE, wide: 0.2, frame: '#33302c', grille: i % 3 !== 1 })))
  g.box(0, E, 7.05, 7.25, -0.02, 0.14, OCHRE); g.box(0, E, 7.25, 7.5, -0.02, 0.34, OCHRE)
  if (cut < 10) { g.cornice(0, E, 7.7, 0.5, OCHRE); g.wall(0, E, 7.4, 8.2, MUSEUM); return }
  g.storey(0, E, 7.4, 10.55, ROSE, all.map((m, i) => (i % 2 ? { m, w: 1.05, y: 8.05, h: 1.45, trim: '#dcc3b2', wide: 0.18, frame: '#e6e2da', cloth: '#7e4a44' } : { m, w: 1.3, y: 7.6, h: 2.1, trim: OCHRE, wide: 0.24, deep: 0.1, frame: '#e6e2da', hood: 'gable', rail: 0.42, long: 2.1, slab: OCHRE, cloth: i % 4 ? undefined : '#7e4a44' })))
  g.box(0, E, 10.5, 10.66, -0.02, 0.1, OCHRE)
  g.storey(0, E, 10.55, 12.7, ROSE, all.map(m => ({ m, w: 1.1, y: 10.95, h: 1.15, trim: '#dcc3b2', wide: 0.14, frame: '#5a4436' })))
  g.box(0, E, 12.55, 12.85, -0.05, 0.36, OCHRE); g.box(0, E, 12.85, 13, -0.05, 0.62, '#b8744f'); g.box(0, E, 13, 13.14, -0.5, 0.5, '#c4805c')
  for (let s = 3.4; s < E - 1; s += 8.6) g.lantern(s, 4.6, 0.02)
}
function arcade(g: Front) { // the arches along Calle Escultor Salzillo
  const E = g.long, ms = at(5, 2, 22)
  g.storey(0, E, 0, 4.3, MUSEUM, [...ms.map((m): Win => ({ m, w: 2.5, y: 0, h: 3.7, arch: 1.25, dark: true, trim: OCHRE, wide: 0.24, deep: 0.08 })), { m: E - 9, w: 1, y: 1.6, h: 1, grille: true, trim: OCHRE, wide: 0.1, frame: '#3a332c' }])
  for (let i = 0; i <= 5; i++) g.box(1.8 + i * 4 - 0.22, 1.8 + i * 4 + 0.22, 0, 4.2, 0, 0.14, OCHRE, g.body, 17)
  g.box(0, E, 4.2, 4.42, -0.02, 0.18, OCHRE)
  g.storey(0, E, 4.3, 8, MUSEUM, at(7, 0.8, E - 1).map(m => ({ m, w: 1.25, y: 5, h: 2, set: 0.3, grille: true, trim: OCHRE, wide: 0.14, frame: '#33302c' })))
  g.cornice(0, E, 7.95, 0.5, OCHRE, 0.7); g.parapet(0, E, 8.17, 0.5, MUSEUM.c); for (const s of [6, 18, 29]) g.lantern(s, 5.2, 0.02)
}
function whiteSlim(cols: number) { return (g: Front) => { // between two streets, three floors
  const E = g.long, p = plain('#eceeec'), ms = at(cols, 0.3, E - 0.3)
  shops(g, 0, E, 4, Array.from({ length: Math.max(1, Math.round(E / 4.6)) }, (_, i) => shopOf([14, 27][i % 2], 6 + i)), stone('#b9a692'), '#cfc6b6', 8)
  for (let f = 0; f < 3; f++) g.storey(0, E, 4 + f * 3.1, 7.1 + f * 3.1, p, ms.map(m => ({ m, w: 1.15, y: 4.25 + f * 3.1, h: 2.15, trim: '#d5d8d8', frame: '#6c8fae', rail: cols > 2 ? 0.55 : 0.3, slab: '#dfe1e0' })))
  g.cornice(0, E, 13.3, 0.35, '#dfe1e0'); g.parapet(0, E, 13.5, 0.7, '#eceeec', 'wall', 3)
} }
function stripes(g: Front) { shops(g, 0, g.long, 4, Array.from({ length: Math.max(1, Math.round(g.long / 4.6)) }, (_, i) => shopOf([2, 3, 9, 25, 4][i % 5], 5 + i)), plain('#d3c8b4'), '#d3c8b4', 8); flats(g, 0, g.long, 4, g.H, Math.round((g.H - 4) / 3.1), '(bw)bwbw'.replace(/[()]/g, '').slice(0, Math.max(2, Math.round(g.long / 3))), brick('#b98a72'), { trim: '#efe9dc', slab: '#ece6da' }); g.cornice(0, g.long, g.H, 0.5, '#ece6da') }
/** Pink and white, with awnings of the café below: corner of Calle Trapería. */
function roundedCorner(g: Front) {
  const E = g.long, p = plain('#e6d3ca'), S = '#f1ece4', n = Math.max(1, Math.round(E / 3)), ms = at(n, 0.3, E - 0.3), y = [4.2, 7.3, 10.3, 13.1]
  g.shop(0, E, 4.1, shopOf(11, 0), 11)
  for (let f = 0; f < 3; f++) g.storey(0, E, f ? y[f] : 4.1, y[f + 1], p, ms.map(m => ({ m, w: 1.3, y: y[f] + 0.2, h: f === 2 ? 2 : 2.3, trim: S, wide: 0.18, frame: '#5d6a52', rail: 0.05, many: 2, cloth: g.dice() < 0.4 ? '#7d8a5e' : undefined })))
  for (const v of [4.15, 7.3, 10.3]) g.box(0, E, v - 0.08, v + 0.08, -0.02, 0.12, S)
  g.cornice(0, E, 13.15, 0.45, S, 0.5); g.parapet(0, E, 13.37, 0.6, S, 'wall')
}
function glazedCorner(g: Front) { roundedCorner(g); g.bay(0.5, g.long - 0.5, [4.4, 7.3, 10.3], 0.55, { c: '#7f909c', n: 3, low: 0.5 }) }
/** The long house with ochre pillars, a white balcony, white bays and a dome at its corner. */
function longOchre(g: Front) {
  const E = g.long, O = plain('#dcc38c'), P = '#cfb27a', S = '#eeebe2', long = E > 20, step = long ? E / 9 : E / Math.max(1, Math.round(E / 4)), n = Math.round(E / step)
  for (let i = 0; i < n; i++) g.shop(i * step + 0.4, (i + 1) * step - 0.4, 4.1, shopOf([24, 2, 4, 9, 21, 12, 3, 27, 6][i % 9], 7 + (i % 5)), 9)
  g.storey(0, E, 4.1, 7.6, O, at(n, 0, E).map(m => ({ m, w: step - 1.5, y: 4.75, h: 2.1, arch: 0.35, frame: '#5c3a2c', rail: 0, many: 2, trim: P, wide: 0.1 })))
  g.panel(0, E, 4.05, 4.4, 0.03, P)
  for (let i = 0; i <= n; i++) { const s = Math.min(E - 0.4, Math.max(0.4, i * step)); g.box(s - 0.4, s + 0.4, 0, 1.2, 0, 0.3, '#9b9a94', g.body, 17); g.box(s - 0.36, s + 0.36, 1.2, 7.2, 0, 0.22, P); g.box(s - 0.5, s + 0.5, 7.1, 7.6, 0, 0.7, P, g.mid) }
  g.box(0, E, 7.55, 7.75, 0, 0.95, S); g.parapet(0, E, 7.75, 0.85, S, 'columns', step, 0.92)
  const bays = long ? [0, 5] : []
  for (let f = 0; f < 2; f++) { const y = 7.75 + f * 4.2; g.storey(0, E, f ? 11.95 : 7.6, f ? 16.1 : 11.95, brick('#cdb48a'), at(n, 0, E).filter((_, i) => !bays.includes(i)).map(m => ({ m, w: 1.45, y: y + 0.2, h: 2.85, trim: S, wide: 0.26, frame: '#e9e6dc', rail: 0.8, slab: '#d9c592', many: 2 }))) }
  for (const i of bays) g.bay(i * step + 0.5, (i + 1) * step - 0.5, [8.6, 11.95, 15.9], 0.9, { c: '#f0f0ee', n: 3, arch: true })
  for (let i = 0; i <= n; i++) { const s = Math.min(E - 0.25, Math.max(0.25, i * step)); g.box(s - 0.22, s + 0.22, 7.75, 16, 0, 0.12, '#dcc99c') }
  g.cornice(0, E, 16.4, 1, '#d9c592', 0.55); g.panel(0, E, 16, 16.3, 0.05, '#d9c592'); g.parapet(0, E, 16.62, 0.7, S, 'wall', step)
  if (long) { const m = 5.5 * step; g.plate([[m - 2.2, 16.6], [m + 2.2, 16.6], [m + 2.2, 18.6], [m + 1.5, 19.3], [m + 0.8, 19.4], [m, 20], [m - 0.8, 19.4], [m - 1.5, 19.3], [m - 2.2, 18.6]], 0.3, S, g.body, 0.5); g.oval(m, 18, 0.8, 0.8, 0.33, '#3d4a50', g.mid, 16) }
}
/** Brick with stone corners and a tiled roof: a big round corner to the square. */
function brickPalace(g: Front) {
  const E = g.long, p = brick('#a96f52'), S = '#d8c39a', n = Math.max(1, Math.round(E / 4.1)), ms = at(n, 0.7, E - 0.7), narrow = E < 5
  shops(g, 0, E, 4.4, Array.from({ length: Math.max(1, Math.round(E / 4.9)) }, (_, i) => shopOf([4, 14, 2, 11][i % 4], 9 - i)), stone('#d9ceb6'), S)
  const wall = narrow ? stone(S) : p
  g.storey(0, E, 4.4, 8.9, wall, ms.map(m => ({ m, w: 1.45, y: 4.75, h: 2.9, trim: S, wide: 0.32, deep: 0.1, frame: '#e8e6e0', hood: 'flat', rail: 0.7, slab: S })))
  g.box(0, E, 8.8, 9.05, -0.02, 0.14, S)
  g.storey(0, E, 8.9, 12.5, wall, ms.map(m => ({ m, w: 1.35, y: 9.2, h: 2.5, trim: S, wide: 0.3, deep: 0.08, frame: '#e8e6e0', rail: 0.6, slab: S })))
  g.box(0, E, 12.4, 12.62, -0.02, 0.14, S)
  g.storey(0, E, 12.5, 15, wall, ms.map(m => ({ m, w: 1.35, y: 12.85, h: 1.35, trim: S, wide: 0.2, frame: '#e8e6e0' })))
  if (!narrow) { g.quoins(0, 4.5, 14.8, 1, S, 0.55); g.quoins(E, 4.5, 14.8, -1, S, 0.55) }
  g.cornice(0, E, 15.05, 0.7, S, 0.45)
}
/** Yellow, two floors, behind the orange trees. */
function yellowStone(n: number) { return (g: Front) => {
  const E = g.long, p = plain('#e0b95c'), S = '#e9cc7e', ms = at(n, 0.6, E - 0.6), D = '#3f2a20'
  g.storey(0, E, 0, 3.7, stone('#cdb990'), ms.map((m, i) => (i ? { m, w: 2.5, y: 0, h: 2.9, door: '#8a98a0' } : { m, w: 1.6, y: 0, h: 3, arch: 0.5, door: D, trim: S })))
  g.box(0, E, 3.6, 3.85, -0.02, 0.16, S)
  for (let f = 0; f < 2; f++) g.storey(0, E, 3.7 + f * 3.1, 6.8 + f * 3.2, p, ms.map(m => ({ m, w: 1.25, y: 4 + f * 3.15, h: 2.15, arch: 0.28, trim: S, wide: 0.2, frame: D, leaf: D, rail: 0.45, slab: S, hood: f ? 'flat' : undefined })))
  for (let v = 4.2; v < 9.7; v += 0.46) g.panel(0, E, v, v + 0.035, 0.012, '#c39c45', 0, g.fine)
  g.box(0, E, 6.72, 6.9, -0.02, 0.1, S); g.quoins(0, 3.85, 9.8, 1, S, 0.46); g.quoins(E, 3.85, 9.8, -1, S, 0.46)
  g.cornice(0, E, 9.95, 0.62, S, 0.6); g.parapet(0, E, 10.17, 0.85, '#c98a4c', 'rail', 4)
} }
function longParapets(g: Front) { // pink brick with white bands and brown shutters
  const E = g.long, n = Math.max(1, Math.round(E / 3.1))
  shops(g, 0, E, 3.9, Array.from({ length: Math.max(1, Math.round(E / 4.6)) }, (_, i) => shopOf([26, 17, 7][i % 3], 3 + i)), plain('#cfc5b4'), '#ece7dc', 8)
  for (let f = 0; f < 3; f++) {
    const y = 4 + f * 3.05
    g.storey(0, E, f ? y : 3.9, y + 3.05, brick('#b77c67'), at(n, 0.2, E - 0.2).map(m => ({ m, w: 1.5, y: y + 0.12, h: 2.2, frame: '#4a2c20', leaf: '#6a3a26', trim: '#e6ddcf' })))
    if (E > 4) { g.box(0.1, E - 0.1, y - 0.12, y + 0.1, 0, 0.95, '#ece7dc'); g.rail(0.1, E - 0.1, y + 0.1, y + 1.05, 0.92, { k: 0, c: '#5e3a2c' }, 0) }
  }
  g.box(0, E, 13.1, 13.25, -0.05, 0.75, '#ece7dc'); g.box(0, E, 13.25, 13.42, -0.05, 0.9, '#c0714a'); g.parapet(0, E, 13.42, 0.7, '#ece7dc', 'wall')
}

// ---------------------------------------------------------------- Plaza and Calle de los Apóstoles

const GOLD = plain('#e8cd92'), GTRIM = '#f1dfb2'
function goldFront(g: Front) { // three wide bays of dark glass between narrow ends
  const E = g.long, D = '#3b322e', y = [4.4, 7.7, 11, 14.2, 17.4], a = 4.7, b = E - 4.7, ends = [2.4, E - 2.4]
  g.wall(0, E, 0, 1.3, stone('#d9d0be')); shops(g, a, b, 4.2, [shopOf(12, 2), shopOf(5, 9), shopOf(13, 8)], GOLD, undefined, 9, 0.02)
  g.storey(0, a, 1.3, 4.4, GOLD); g.storey(b, E, 1.3, 4.4, GOLD); g.panel(a, b, 4.2, 4.4, 0, GOLD.c)
  for (let f = 0; f < 4; f++) for (const [p, q, m] of [[0, a, ends[0]], [b, E, ends[1]]]) g.storey(p, q, y[f], y[f + 1], GOLD, [{ m, w: 1.35, y: y[f] + 0.15, h: f === 3 ? 1.9 : 2.4, arch: f > 1 ? 0.62 : 0, trim: GTRIM, frame: D, rail: f === 3 ? 0 : 0.75, slab: GTRIM, cloth: undefined }])
  // The bay in the middle: two floors of glass, then a balcony, then open rooms with columns
  g.box(a, b, 4.4, 11, 0, 0.6, GOLD.c); const w = (b - a) / 3
  for (let i = 0; i < 3; i++) { const p = a + i * w + 0.35, q = a + (i + 1) * w - 0.35, m = (p + q) / 2
    g.glass(p, q, 4.9, 7.4, 0.62, D, 3); g.rail(p, q, 4.9, 5.9, 0.68, { k: 0, c: IRON }); g.panel(p, q, 7.55, 8.05, 0.63, GTRIM, 0, g.mid)
    g.glass(p, q, 8.2, 10.6, 0.62, D, 3); g.rail(p, q, 8.2, 9.1, 0.68, { k: 0, c: IRON }); g.ring(m, q - p, 10.05, 0.55, 0.16, 0.68, GTRIM, 0.08, g.body)
    const c = g.bow(m, q - p, 10.05, 0.56); g.plate([...c.slice(0, 5).reverse(), [p, 10.05], [p, 10.62]], 0.64, GOLD.c, g.body); g.plate([...c.slice(4), [q, 10.05], [q, 10.62]], 0.64, GOLD.c, g.body) }
  for (let i = 0; i <= 3; i++) g.box(a + i * w - (i === 3 ? 0.34 : i ? 0.17 : 0), a + i * w + (i === 0 ? 0.34 : i < 3 ? 0.17 : 0), 4.4, 11, 0.6, 0.72, GTRIM)
  g.box(a - 0.1, b + 0.1, 10.95, 11.2, 0, 0.85, GTRIM); g.parapet(a, b, 11.2, 0.9, GTRIM, 'columns', w, 0.72)
  g.storey(a, b, 11, 14.2, GOLD, at(4, a + 0.6, b - 0.6).map(m => ({ m, w: 1.5, y: 11.25, h: 2.1, arch: 0.72, trim: GTRIM, frame: D })))
  g.panel(a, b, 14.2, 17.4, -1.6, '#d2b67c', 0, g.body, 0.8); g.glass(a + 0.8, b - 0.8, 14.4, 16.5, -1.55, D, 5); g.flat(a, b, 14.2, -1.6, 0, '#b8a27a', false, g.body); g.flat(a, b, 17.3, -1.6, 0, GOLD.c, true, g.body, 0, 0.65); g.end(a, 14.2, 17.4, -1.6, 0, GOLD.c, 1, g.body, 0, 0.8); g.end(b, 14.2, 17.4, -1.6, 0, GOLD.c, -1, g.body, 0, 0.8)
  g.rail(a, b, 14.25, 15.2, -0.05, { k: 0, c: IRON }); for (let i = 1; i < 3; i++) g.column(a + i * w, -0.25, 14.2, 17.3, 0.26, GTRIM)
  const m = (a + b) / 2; g.plate([[m - 2.3, 13.6], [m + 2.3, 13.6], [m + 2.3, 14.3], [m + 1.5, 14.6], [m + 0.9, 15.2], [m - 0.9, 15.2], [m - 1.5, 14.6], [m - 2.3, 14.3]], 0.15, GTRIM, g.body, 0.3); g.oval(m, 14.3, 0.55, 0.45, 0.2, '#cfb47d', g.mid, 12, 0.12)
  for (const v of [4.35, 14.15]) for (const [p, q] of [[0, a], [b, E]]) g.box(p, q, v, v + 0.24, -0.02, 0.28, GTRIM)
  g.cornice(0, E, 17.5, 0.75, GTRIM); g.parapet(0, E, 17.72, 0.95, GOLD.c, 'wall', 5, 0, GTRIM)
}
function goldSide(g: Front) { // Calle Oliver
  const E = g.long, D = '#3b322e', n = Math.max(1, Math.round(E / 3.4)), y = [4.4, 7.7, 11, 14.2, 17.4]
  g.storey(0, E, 0, 4.4, stone('#dcccaa'), at(n, 0.4, E - 0.4).map((m, i) => (i % 3 === 1 ? { m, w: 1.7, y: 0, h: 3, door: '#5b4a3c', trim: GTRIM } : { m, w: 1.3, y: 1.1, h: 2, grille: true, frame: D, trim: GTRIM })))
  for (let f = 0; f < 4; f++) g.storey(0, E, y[f], y[f + 1], GOLD, at(n, 0.4, E - 0.4).map(m => ({ m, w: 1.3, y: y[f] + 0.15, h: f === 3 ? 1.9 : 2.4, arch: f > 1 ? 0.6 : 0, trim: GTRIM, frame: D, rail: 0.6, slab: GTRIM })))
  g.box(0, E, 4.3, 4.55, -0.02, 0.28, GTRIM); g.box(0, E, 14.1, 14.32, -0.02, 0.22, GTRIM); g.cornice(0, E, 17.5, 0.75, GTRIM); g.parapet(0, E, 17.72, 0.95, GOLD.c, 'wall', 5, 0, GTRIM)
}
function sunCorner(g: Front) { // where the square bends: orange plaster, white glazed bay
  const E = g.long; shops(g, 0, E, 4, [shopOf(16, 2 + Math.round(E) % 5)], plain('#d8c3a0'), '#e8dcc4', 11)
  flats(g, 0, E, 4, g.H, 4, E > 6 ? 'nn' : 'nn', plain('#dba877'), { trim: '#ecdcc0', frame: '#eef0ef', slab: '#ecdcc0' })
  g.cornice(0, E, g.H, 0.5, '#ecdcc0'); if (E > 6) g.bay(0.4, 2.7, [4.3, 7.2, 10.3, 13.4, g.H - 0.3], 0.55, { c: '#eceeed', n: 2, low: 0.7 })
}
function brickFlats(cols: (e: number) => string, c: string, floors: number, o: Parameters<typeof flats>[8], ids: number[], front = 9, wide = '#c9b797') { return (g: Front) => {
  const E = g.long, n = Math.max(1, Math.round(E / 4.7))
  shops(g, 0, E, 4.1, Array.from({ length: n }, (_, i) => ids[i % ids.length] + (i >= ids.length ? 1 : 0)), stone('#cfc5b2'), o?.trim ?? '#e6dcc8', front)
  flats(g, 0, E, 4.1, g.H, floors, cols(E), brick(c), o)
  g.box(0, E, g.H, g.H + 0.18, -0.05, 0.8, wide); g.box(0, E, g.H + 0.18, g.H + 0.34, -0.05, 0.92, '#b06a48'); g.parapet(0, E, g.H + 0.34, 0.8, c, 'rail', 4.6)
} }
/** Flats behind the old gate of a church that was pulled down. */
function churchGate(g: Front) {
  const E = g.long, p = brick('#8d5a48'), S = '#ddd0b8', c = E / 2, O = '#c9ab7c', ends = [2, E - 2]
  g.box(0, E, 0, 1, -0.02, 0.12, '#cdbf9f', g.body, 17)
  g.storey(0, E, 0.9, 4.2, p, ends.map(m => ({ m, w: 1.9, y: 1.1, h: 2.5, grille: true, trim: S, frame: '#3a302b' })))
  for (let f = 0; f < 2; f++) g.storey(0, E, 4.2 + f * 3.4, 7.6 + f * 3.4, p, ends.map(m => ({ m, w: 1.6, y: 4.4 + f * 3.4, h: 2.4, trim: S, frame: '#4a3a32', leaf: f ? undefined : '#4a3a32', rail: 0.7, slab: S })))
  g.box(2.9, E - 2.9, 10.95, 11.15, 0, 0.55, '#a8623f')
  for (let f = 0; f < 2; f++) g.storey(0, E, 11 + f * 3.1, 14.1 + f * 3.1, p, [...ends.map((m): Win => ({ m, w: 1.6, y: 11.2 + f * 3.1, h: 2.1, trim: S, frame: '#4a3a32', rail: 0.7, slab: S, cloth: f ? '#b9a88c' : undefined })), ...at(3, 3.4, E - 3.4).map((m): Win => ({ m, w: 1.35, y: 12 + f * 3.1, h: 1.15, trim: S, wide: 0.24, frame: '#4a3a32' }))])
  // The gate: two storeys of golden stone with a saint in its niche and two round windows
  g.box(c - 2.3, c + 2.3, 0, 6.6, 0, 0.25, O, g.body, 17); g.panel(c - 1.05, c + 1.05, 0.2, 4.4, 0.27, '#5c5348'); g.box(c - 1.3, c - 1.05, 0, 4.6, 0.25, 0.38, '#d8bd90'); g.box(c + 1.05, c + 1.3, 0, 4.6, 0.25, 0.38, '#d8bd90'); g.box(c - 1.3, c + 1.3, 4.4, 4.7, 0.25, 0.42, '#d8bd90')
  for (const s of [c - 1.85, c + 1.85]) { g.box(s - 0.32, s + 0.32, 0, 6.2, 0.25, 0.5, '#d2b587', g.body, 17); g.vase(s, 6.9, 0.26, 0.35, O) }
  g.box(c - 2.5, c + 2.5, 6.4, 6.9, 0, 0.65, '#d8bd90'); g.oval(c, 5.55, 0.7, 0.5, 0.32, '#e0c89e', g.mid, 14, 0.15)
  g.plate([[c - 1.25, 6.9], [c + 1.25, 6.9], [c + 1.25, 9.7], [c + 0.8, 10.3], [c, 10.7], [c - 0.8, 10.3], [c - 1.25, 9.7]], 0.3, O, g.body, 0.3, 17); g.box(c - 0.5, c + 0.5, 7.3, 9, 0.3, 0.33, '#6f5a42'); g.ring(c, 1, 9, 0.5, 0.2, 0.4, '#d8bd90', 0.1, g.body); g.oval(c, 9, 0.5, 0.48, 0.34, '#6f5a42', g.body, 14); g.box(c - 0.2, c + 0.2, 7.35, 8.7, 0.3, 0.45, '#cdb48a'); g.oval(c, 8.85, 0.17, 0.2, 0.46, '#cdb48a', g.mid, 10)
  for (const s of [c - 2.6, c + 2.6]) { g.oval(s, 9.4, 0.62, 0.72, 0.06, '#d8bd90', g.body, 16); g.oval(s, 9.4, 0.42, 0.5, 0.08, '#2f3b45', g.mid, 14) }
  g.quoins(0, 1, 17, 1, S, 0.6); g.quoins(E, 1, 17, -1, S, 0.6)
  g.box(0, E, 17.2, 17.4, -0.05, 0.75, S); g.box(0, E, 17.4, 17.56, -0.05, 0.85, '#a8623f'); g.parapet(0, E, 17.56, 0.85, p.c, 'rail', 2.3, 0, '#7d4a3c')
}
function churchSide(g: Front) { const E = g.long; shops(g, 0, E, 4.1, Array.from({ length: Math.max(1, Math.round(E / 4.8)) }, (_, i) => shopOf([12, 5, 4][i % 3], 6 + i)), stone('#cfc5b2'), '#ddd0b8'); flats(g, 0, E, 4.1, 17.2, 4, 'bwbwbwbw'.slice(0, Math.max(2, Math.round(E / 3.1))), brick('#8d5a48'), { trim: '#ddd0b8', slab: '#ddd0b8', frame: '#4a3a32' }); g.box(0, E, 17.2, 17.4, -0.05, 0.75, '#ddd0b8'); g.box(0, E, 17.4, 17.56, -0.05, 0.85, '#a8623f'); g.parapet(0, E, 17.56, 0.85, '#8d5a48', 'rail', 3, 0, '#7d4a3c') }
function tallFins(g: Front) { // open balconies between four upright slabs
  const E = g.long, S = '#dccaa9', w = (E - 0.6) / 3; g.shop(0, E, 4, shopOf(26, 8), 8)
  g.panel(0, E, 4, 14.9, -0.9, '#cfc4b0', 0, g.body, 0.8)
  for (let f = 0; f < 4; f++) { const y = 4 + f * 2.75; g.box(0, E, y - 0.12, y + 0.14, -0.9, 0.3, '#5c5a56'); g.glass(0.7, E - 0.7, y + 0.14, y + 2.2, -0.86, '#e2ded4', 3); g.rail(0, E, y + 0.14, y + 1.1, 0.27, { k: f % 2 ? 2 : 0, c: '#5f6a6c' }) }
  for (let i = 0; i <= 3; i++) g.box(i * w, i * w + 0.6, 0, 15.6, -0.9, 0.62, S)
  g.box(0, E, 14.8, 15, -0.9, 0.3, '#5c5a56')
}
function oliveHouse(g: Front) { // grey-green, wooden bay in the middle
  const E = g.long, p = plain('#a9a788'), S = '#c4bfa0', y = [4.2, 7.9, 11.6], ms = [1.9, E - 1.9]
  shops(g, 0, E, 4.1, [shopOf(17, 11), shopOf(16, 11)], plain('#8f8c70'), S, 11)
  for (let f = 0; f < 2; f++) g.storey(0, E, f ? y[1] : 4.1, y[f + 1], p, ms.map(m => ({ m, w: 1.3, y: y[f] + 0.2, h: 2.45, trim: S, wide: 0.18, frame: '#2f6a48', leaf: '#2f6a48', rail: 0.75, slab: S, hood: 'flat' })))
  g.bay(E / 2 - 1.55, E / 2 + 1.55, y, 0.95, { c: '#8a7a5e', glass: '#6d4a33', n: 3, low: 0.7, arch: true, foot: true })
  g.cornice(0, E, 11.75, 0.5, S, 0.55); g.parapet(0, E, 11.97, 0.9, S, 'rail', 2.4)
}
function stripedBrick(g: Front) { // rows of dark and light brick
  const E = g.long, p = brick('#a5785a'), S = '#e9e4d8', ms = at(5, 0.6, E - 0.6), y = [4.2, 7.5, 10.7, 13.3]
  shops(g, 0, E, 4.1, [shopOf(21, 8), shopOf(27, 9), shopOf(17, 9), shopOf(6, 4)], stone('#a89a86'), S, 9)
  for (let f = 0; f < 3; f++) g.storey(0, E, f ? y[f] : 4.1, y[f + 1], p, ms.filter((_, i) => i !== 2 || f === 2).map((m, i) => ({ m, w: 1.35, y: y[f] + 0.2, h: f === 2 ? 1.9 : 2.3, trim: S, wide: 0.12, frame: '#f1efe8', rail: i % 2 ? 0.7 : 0, slab: S })))
  g.bay(ms[2] - 1.5, ms[2] + 1.5, [4.4, 7.5, 10.6], 0.8, { c: '#f0efea', n: 3, low: 0.6, foot: true })
  for (let v = 4.6; v < 13.1; v += 0.72) g.panel(0, E, v, v + 0.2, 0.011, '#c9a585', 20, g.mid)
  g.cornice(0, E, 13.3, 0.45, '#c9b08c'); g.parapet(0, E, 13.5, 0.8, '#c9b08c', 'rail', 4)
}
function creamCorner(g: Front) { // rounded balconies at the corner to the seminary
  const E = g.long, p = plain('#dcc6a2'), S = '#ead9ba', n = Math.max(1, Math.round(E / 4)), cut = E < 3
  g.shop(0, E, 4.1, shopOf(27, 2), 9)
  if (cut) { flats(g, 0, E, 4.1, 16.5, 4, 's', p, { trim: S }) } else flats(g, 0, E, 4.1, 16.5, 4, 'W'.repeat(Math.max(1, n - 1)) + 'b', p, { trim: S, frame: '#5a4238', band: S, slab: '#e0c58c', reach: 1 })
  g.box(0, E, 16.5, 16.75, -0.05, 0.35, S); g.parapet(0, E, 16.75, 0.6, p.c, 'wall', 0, 0, S)
}
/** Former seminary of San Fulgencio: orange plaster over a high stone base. */
const ORANGE = plain('#dba574'), YELLOW = '#dcb26a'
function seminary(gate: number | null) { return (g: Front) => {
  const E = g.long, n = Math.max(3, Math.round(E / 3.9)), ms = at(n, 0.8, E - 0.8), near = (m: number) => gate !== null && Math.abs(m - gate) < 2.7, W = '#4c3a2f'
  g.storey(0, E, 0, 4.7, stone('#cdbfa4'), ms.filter(m => !near(m)).map((m, i) => ({ m, w: 1.1, y: 2.4, h: 1.1, set: 0.3, grille: i % 2 === 0, trim: '#bfae90', wide: 0.12, frame: '#3a332c' })), 0.04)
  g.box(0, E, 4.62, 4.85, -0.02, 0.16, '#c9b38c')
  g.storey(0, E, 4.7, 8.5, ORANGE, ms.filter(m => !near(m)).map(m => ({ m, w: 1.3, y: 4.95, h: 2.45, trim: YELLOW, wide: 0.24, frame: W, rail: 0.6, slab: '#8a7a62' })))
  g.box(0, E, 8.42, 8.58, -0.02, 0.07, YELLOW)
  g.storey(0, E, 8.5, 12.2, ORANGE, ms.filter(m => !near(m)).map(m => ({ m, w: 1.3, y: 8.75, h: 2.35, trim: YELLOW, wide: 0.24, frame: W, rail: 0.6, slab: '#8a7a62' })))
  g.box(0, E, 12.12, 12.28, -0.02, 0.07, YELLOW)
  g.storey(0, E, 12.2, 14.9, ORANGE, ms.map(m => ({ m, w: 0.95, y: 12.8, h: 1.1, trim: YELLOW, wide: 0.2, frame: W })))
  for (let i = 0; i + 1 < n; i += 3) { const s = (ms[i] + ms[i + 1]) / 2; g.box(s - 0.06, s + 0.06, 0.3, 14.9, 0, 0.12, '#8c6a4a', g.mid) }
  g.box(0, E, 14.9, 15.2, -0.05, 0.4, YELLOW)
  if (gate !== null) { // two storeys of pale stone with the saint on top
    const m = gate, S = '#cbb594'
    g.box(m - 2.7, m + 2.7, 0, 5, 0, 0.3, S, g.body, 17); g.panel(m - 1.15, m + 1.15, 0, 3.1, 0.32, '#3b332b'); g.oval(m, 3.1, 1.15, 1.05, 0.32, '#3b332b', g.body, 18); g.ring(m, 2.3, 3.1, 1.05, 0.3, 0.42, '#d9c6a6', 0.12, g.body)
    for (const s of [m - 2.1, m + 2.1]) { g.box(s - 0.36, s + 0.36, 0, 4.7, 0.3, 0.55, '#d3bf9d', g.body, 17); g.vase(s, 5.4, 0.3, 0.4, S) }
    g.box(m - 2.9, m + 2.9, 4.8, 5.4, 0, 0.75, '#d3bf9d'); g.box(m - 1.6, m + 1.6, 5.4, 9, 0, 0.32, S, g.body, 17); g.glass(m - 0.7, m + 0.7, 5.6, 8, 0.34, W); g.box(m - 0.95, m - 0.7, 5.5, 8.2, 0.32, 0.45, '#d9c6a6'); g.box(m + 0.7, m + 0.95, 5.5, 8.2, 0.32, 0.45, '#d9c6a6'); g.box(m - 1.1, m + 1.1, 8, 8.3, 0.32, 0.55, '#d9c6a6')
    g.box(m - 1.8, m + 1.8, 8.8, 9.15, 0, 0.6, '#d3bf9d'); g.plate([[m - 1.3, 9.15], [m + 1.3, 9.15], [m + 1.3, 11], [m + 0.9, 11.7], [m, 12.3], [m - 0.9, 11.7], [m - 1.3, 11]], 0.3, S, g.body, 0.3, 17); g.oval(m, 10.4, 0.45, 0.8, 0.33, '#7c6a52', g.body, 14); g.box(m - 0.18, m + 0.18, 9.7, 10.8, 0.3, 0.45, '#ddd0b4'); for (const s of [m - 2, m + 2]) g.oval(s, 10.3, 0.5, 0.6, 0.12, '#7c6a52', g.body, 12)
  }
} }
/** White modern flats with rounded balconies, orange at the top. */
function roundWhite(g: Front) {
  const E = g.long, D = '#33383a', H = 22.4; g.panel(0, E, 0, 4.4, -0.9, '#2a2c2e', 0, g.body); if (E > 4) shops(g, 0.3, E - 0.3, 4.2, Array.from({ length: Math.round(E / 5) || 1 }, (_, i) => shopOf([2, 14, 3, 13][i % 4], 10 - i)), null, undefined, 9, -0.88)
  g.flat(0, E, 0.02, -0.9, 0.1, '#8d8579', false, g.body)
  for (let f = 0; f < 6; f++) { const y = 4.4 + f * 3; g.box(0, E, y - 0.15, y + 0.12, -0.9, 0.95, '#ecebe6'); g.glass(0.05, E - 0.05, y + 0.12, y + 2.75, -0.15, f % 2 ? '#dfe3e3' : D, Math.max(1, Math.round(E / 2.4))); g.rail(0, E, y + 0.12, y + 1.05, 0.9, { k: 1, c: '#d9dcdb' }); if (E > 5) for (let s = 2.6; s < E; s += 5.2) g.box(s, s + 0.5, y, y + 3, -0.1, 0.12, '#dedcd4') }
  g.box(0, E, H, H + 1.2, -0.9, 0.6, '#c4683f'); g.box(0, E, H + 1.2, H + 1.35, -0.9, 0.7, '#ecebe6')
}
/** The low wing of the palace with the wide gate. */
function gateWing(g: Front) {
  const E = g.long, p = plain('#b56c60'), S = '#c9ad86', m = E - 3.1, B = '#2c5a52'
  g.box(0, m - 2.3, 0, 1.55, 0, 0.1, '#c2ab88', g.body, 17); g.box(m + 2.3, E, 0, 1.55, 0, 0.1, '#c2ab88', g.body, 17)
  g.storey(0, m - 2.2, 0, 4.7, p, [{ m: 3.9, w: 1.1, y: 1.75, h: 1.15, grille: true, trim: S, wide: 0.2, frame: '#3a332c' }, { m: 7.7, w: 1.25, y: 0.1, h: 3.1, door: '#4a3428', trim: S, wide: 0.24 }].filter(o => o.m + 1 < m - 2.2))
  g.storey(m - 2.2, E, 0, 5.2, stone(S), [{ m, w: 2.9, y: 0, h: 4.35, arch: 1.45, dark: true, trim: '#d6bd96', wide: 0.3, deep: 0.1 }], 0.12)
  for (const s of [m - 1.95, m + 1.95]) { g.box(s - 0.3, s + 0.3, 0, 4.9, 0.12, 0.4, '#d2b88f', g.body, 17); g.vase(s, 5.5, 0.36, 0.3, '#d6bd96') }
  g.box(m - 2.4, m + 2.4, 4.9, 5.4, 0, 0.6, '#d6bd96'); g.box(m - 2.5, m + 2.5, 5.4, 5.55, 0, 0.75, '#d6bd96')
  g.storey(0, E, 4.7, 7.3, p, [2.6, 6.2, m].map(q => ({ m: q, w: 1.35, y: q === m ? 5.55 : 4.95, h: q === m ? 1.45 : 1.95, trim: S, wide: 0.26, deep: 0.1, frame: B, grille: true, bars: B })))
  g.box(0.9, 7.9, 4.55, 4.8, 0, 0.12, S); g.oval(4.4, 5.95, 0.55, 0.75, 0.12, '#bfa27c', g.body, 14, 0.1); g.lantern(8.6, 5, 0.02)
  g.box(0, E, 7.25, 7.5, -0.05, 0.3, S); g.box(0, E, 7.5, 8.4, -0.3, 0.06, '#c6ab85'); g.back(0, E, 7.4, 8.5, -0.3, '#c6ab85'); g.box(0, E, 8.4, 8.55, -0.35, 0.14, S)
  for (let s = 0.4; s < E; s += 1.75) { g.oval(s + 0.87, 7.95, 0.55, 0.26, 0.075, '#b3966f', g.mid, 14); g.box(s - 0.18, s + 0.18, 7.5, 8.55, 0, 0.16, S); g.vase(s, 8.55, 0.16, -0.05, S) }
}
const palaceEast = (g: Front) => { // brick above the low wing, only the corner is painted
  const E = g.long, a = E - 5.6, H = 18
  g.storey(0, a, 0, H - 0.6, brick('#cfa08c'), at(5, 1, a - 1).flatMap(m => [9, 14.2].map(y => ({ m, w: 1.2, y, h: 2, trim: '#d9bba0', wide: 0.12, frame: GREEN, rail: 0.3 }))))
  g.storey(a, E, 0, 13.75, MAUVE, [{ m: a + 2.7, w: 1.6, y: 8.6, h: 2.95, trim: SAND, wide: 0.42, deep: 0.13, frame: GREEN, leaf: GREEN, hood: 'round' }], 0, [[a + 0.3, a + 1.3], [a + 4, a + 4.7]].map(([p, q]) => fresco(g, p, q, 8.9, 13.3)))
  g.storey(a, E, 13.75, H - 0.6, MAUVE, [{ m: a + 2.7, w: 1.45, y: 14.2, h: 2.15, trim: SAND, wide: 0.3, frame: GREEN, rail: 0.42, slab: SAND }], 0, [[a + 0.3, a + 1.4], [a + 3.95, a + 4.7]].map(([p, q]) => fresco(g, p, q, 14.2, 16.8)))
  g.box(0, E, H - 0.6, H - 0.3, -0.02, 0.3, SAND); g.box(0, E, H - 0.32, H, -0.1, 0.62, SAND); g.quoins(E, 0, H - 0.9, -1, '#c8aa86', 0.52)
}

const sevenAxes: [number, 'w' | 'p' | 'd'][] = [[5.9, 'p'], [14.5, 'w'], [19.6, 'w'], [24.8, 'd'], [29.9, 'w'], [34.9, 'w'], [43.6, 'p']]
const evenly = (n: number, e: number, gate = -1): [number, 'w' | 'p' | 'd'][] => at(n, 1, e - 1).map((m, i) => [m, i === gate ? 'd' : 'w'])

export const HOUSES: House[] = [
  { name: 'wing of the palace', s: 237, at: [-60, 17], far: 12, h: h => (h < 9 ? 7.4 : h), side: '#b05a4c', bare: true, fronts: [[[[-53, 19], [-68, 11]], gateWing]] },
  { name: 'Palacio Episcopal', s: 237, at: [-90, 40], far: 45, h: h => (h > 12 ? 18 : h), side: '#cfa08c', bare: true,
    fronts: [[[[-68, 11], [-117, 5]], g => palace(g, sevenAxes, true)], [[[-117, 5], [-123, 54]], g => palace(g, evenly(9, g.long), false)], [[[-123, 54], [-74, 60]], g => palace(g, evenly(9, g.long, 4), false)], [[[-73, 53], [-68, 11]], palaceEast]],
    roof: (t, c) => tileRing(t, [c(-68, 11), c(-117, 5), c(-123, 54), c(-73, 58)], 18, 0.75, 5.2, 1.9, '#b98a68') },
  { name: 'town hall', s: 20, at: [-145, 30], far: 45, h: h => (h > 12 && h < 15 ? 14.6 : h > 9 && h < 12 ? 14.6 : h), side: '#d2a08c', bare: true, fronts: [[[[-156, 52], [-129, 54]], g => townhall(g, 9, true)], [[[-129, 54], [-125, 18]], g => townhall(g, 10, false)], [[[-125, 18], [-124, 13], [-125, 11], [-126, 10], [-127, 10], [-128, 9]], g => townhall(g, 3, false)], [[[-128, 9], [-132, 11], [-173, 23]], g => townhall(g, 12, false)]] },
  { name: "Moneo's building", s: 50, at: [-152, 1], far: 26, h: h => (h > 18 ? 23.3 : h), side: '#dcc29a', bare: true,
    fronts: [[[[-135, 3], [-138, -12]], moneo], [[[-138, -12], [-146, -10], [-149, -9], [-154, -7]], moneoSide([{ m: 5, w: 1, y: 13, h: 1.2, frame: '#6e6a62' }, { m: 9.5, w: 1.4, y: 5, h: 1.4, frame: '#6e6a62' }, { m: 13, w: 1, y: 16.4, h: 1.2, frame: '#6e6a62' }])], [[[-148, 9], [-139, 6]], moneoSide([{ m: 3, w: 1.2, y: 5, h: 1.6, frame: '#6e6a62' }, { m: 7, w: 1.2, y: 12.6, h: 1.6, frame: '#6e6a62' }])], [[[-139, 4], [-135, 3]], moneoSide([])]] },
  { name: 'white glass bay', s: 44, at: [-133, -27], far: 16, h: h => (h > 10 && h < 15 ? 14.6 : h > 15 ? 17 : h), side: '#ebe2c6', fronts: [[[[-138, -18], [-123, -22]], glassTowerHouse], [[[-143, -34], [-141, -29], [-138, -18]], glassTowerSide]] },
  { name: 'curved gable', s: 180, at: [-118, -33], far: 16, h: h => (h > 10 && h < 15 ? 16.2 : h > 15 ? 18 : h), side: '#c9b295', fronts: [[[[-123, -22], [-111, -25]], curvedGableHouse]] },
  { name: 'Casa de los Dragones', s: 142, at: [-107, -35], far: 16, h: h => (h > 10 ? 14.8 : h), side: '#e4e3dc', bare: true, fronts: [[[[-111, -25], [-107, -25], [-100, -27]], dragonHouse]] },
  { name: 'yellow house', s: 193, at: [-98, -40], far: 14, h: h => (h < 11 ? 11.9 : h), side: '#e6dcb8', fronts: [[[[-100, -27], [-93, -29]], yellowHouse]] },
  { name: 'beige house', s: 110, at: [-85, -40], far: 16, h: h => (h > 11 ? 17.3 : h), side: '#d8caa8', fronts: [[[[-93, -29], [-74, -33]], beigeHouse]] },
  { name: 'white corner', s: 93, at: [-74, -43], far: 14, h: h => (h < 15 ? 12 : h), side: '#e6e4de', fronts: [[[[-74, -33], [-69, -34]], whiteCorner(1)], [[[-69, -34], [-72, -46], [-72, -48], [-73, -53]], whiteCorner(6)]] },
  { name: 'cream balconies', s: 2, at: [-85, -60], far: 16, h: h => (h < 15 ? 11.8 : h), side: '#d8ccb4', fronts: [[[[-74, -55], [-77, -68]], creamBalconies(4)], [[[-77, -68], [-95, -62]], creamBalconies(5, true)]] },
  { name: 'long balconies', s: 74, at: [-78, -90], far: 20, h: h => (h > 9 && h < 12 ? 11.3 : h), side: '#d6cbb5', fronts: [[[[-79, -74], [-65, -78]], longBalconies]] },
  { name: 'dark red roof', s: 222, at: [-63, -98], far: 24, h: h => (h > 15 ? 15.8 : h), side: '#cbb999', bare: true, fronts: [[[[-65, -78], [-49, -84]], office], [[[-49, -84], [-59, -120]], office]], roof: (t, c) => tileRing(t, [c(-65, -78), c(-49, -84), c(-59, -120), c(-73, -109)], 16, 1.6, 5.5, 3.4, '#7b3f35') },
  { name: 'museum', s: 115, at: [-50, -55], far: 30, h: h => (h > 12 ? 13 : h > 6 && h < 12 ? 13 : h), side: '#d2b1a0',
    fronts: [[[[-29, -46], [-32, -55], [-35, -62], [-38, -70], [-40, -77]], g => museum(g, g.long - 2.4)], [[[-40, -77], [-42, -80]], g => { const E = g.long; g.wall(0, E, 0, 7.2, MUSEUM); g.wall(0, E, 7.2, 12.7, ROSE); g.box(0, E, 3.52, 3.74, -0.02, 0.14, OCHRE); g.box(0, E, 7.05, 7.5, -0.02, 0.34, OCHRE); g.box(0, E, 10.5, 10.66, -0.02, 0.1, OCHRE); g.box(0, E, 12.55, 13.1, -0.05, 0.5, OCHRE) }], [[[-42, -80], [-67, -71]], g => museum(g, 13)], [[[-68, -70], [-61, -38]], arcade]] },
  { name: 'white slim house', s: 200, at: [-43, -92], far: 10, side: '#e4e6e4', fronts: [[[[-46, -94], [-44, -86]], whiteSlim(3)], [[[-44, -86], [-39, -88]], whiteSlim(2)], [[[-39, -88], [-42, -98]], whiteSlim(4)]] },
  { name: 'striped house', s: 79, at: [-51, -115], far: 18, side: '#c9a58f', fronts: [[[[-42, -104], [-48, -126]], stripes]] },
  { name: 'café corner', s: 13, at: [-31, -107], far: 10, h: h => (h < 15 && h > 12 ? 13.4 : h), side: '#e6d3ca', fronts: [[[[-38, -112], [-37, -106]], roundedCorner], [[[-37, -106], [-36, -100]], glazedCorner], [[[-36, -100], [-28, -103], [-24, -105]], roundedCorner]] },
  { name: 'dome house', s: 153, at: [-12, -120], far: 24, h: h => (h > 15 && h < 18 ? 16.7 : h), side: '#d8c9a6', fronts: [[[[-24, -105], [6, -124]], longOchre], [[[6, -126], [0, -138]], longOchre]], roof: domeOn },
  { name: 'brick with stone corners', s: 132, at: [9, -106], far: 20, h: h => (h > 9 ? 15.2 : h), side: '#c79a80', bare: true, fronts: [[[[14, -123], [-4, -111]], brickPalace], [[[-4, -111], [-6, -109]], g => { const E = g.long; g.wall(0, E, 0, 15, stone('#d8c39a')); for (const [y, h] of [[4.75, 2.9], [9.2, 2.5], [12.85, 1.35]]) g.glass(0.5, E - 0.5, y, y + h, 0.02, '#e8e6e0'); for (const y of [4.4, 8.8, 12.4]) g.box(0, E, y, y + 0.24, -0.02, 0.16, '#cdb788'); g.rail(0.3, E - 0.3, 4.75, 5.7, 0.4, { k: 0, c: IRON }, 0); g.rail(0.3, E - 0.3, 9.2, 10.1, 0.4, { k: 0, c: IRON }, 0); g.cornice(0, E, 15.05, 0.7, '#d8c39a') }], [[[-6, -108], [-1, -90]], brickPalace]], roof: (t, c) => tileRing(t, [c(14, -123), c(-5, -110), c(-1, -90), c(14, -97)], 15.3, 0.8, 5, 1.9, '#c98b62') },
  { name: 'yellow stone', s: 42, at: [8, -86], far: 14, h: h => (h > 9 && h < 12 ? 10.2 : h), side: '#d9bf7c', fronts: [[[[-1, -90], [2, -77]], yellowStone(3)], [[[2, -77], [17, -84]], yellowStone(4)]] },
  { name: 'long parapets', s: 54, at: [24, -75], far: 18, h: h => (h > 12 && h < 15 ? 13.4 : h), side: '#c79482', fronts: [[[[15, -78], [22, -62]], longParapets], [[[22, -62], [31, -68], [33, -75]], longParapets]] },
  { name: 'golden house', s: 173, at: [36, -52], far: 22, h: h => (h > 15 ? 17.8 : h), side: '#e2cb98', fronts: [[[[33, -67], [23, -59]], goldSide], [[[23, -59], [27, -51], [34, -38], [36, -34]], goldSide], [[[36, -34], [41, -37], [51, -47]], goldFront]] },
  { name: 'bend of the square', s: 45, at: [55, -52], far: 16, side: '#dcb48c', fronts: [[[[51, -47], [56, -51]], sunCorner], [[[56, -51], [60, -47]], sunCorner]] },
  { name: 'red brick', s: 146, at: [72, -48], far: 18, h: h => (h > 15 && h < 18 ? 16.5 : h > 18 && h < 21 ? 19.6 : h), side: '#a06a55', fronts: [[[[60, -47], [65, -40]], brickFlats(() => 'wbb', '#94604c', 4, { trim: '#dccdb2', slab: '#dccdb2', frame: '#5a4238', band: '#dccdb2' }, [shopOf(11, 11), shopOf(16, 7)])], [[[67, -41], [86, -52]], brickFlats(() => 'bwbwbwb', '#94604c', 5, { trim: '#dccdb2', slab: '#dccdb2', frame: '#5a4238', band: '#dccdb2' }, [shopOf(7, 3), shopOf(4, 8), shopOf(26, 5)])]] },
  { name: 'old church gate', s: 34, at: [84, -32], far: 26, h: h => (h > 15 ? 17.4 : h), side: '#94604c', fronts: [[[[92, -48], [79, -40], [67, -34]], churchSide], [[[67, -34], [73, -22]], churchGate], [[[73, -22], [87, -24], [102, -26]], churchSide]] },
  { name: 'glazed brick east', s: 136, at: [83, 0], far: 18, side: '#b08468', fronts: [[[[93, 9], [87, -13]], brickFlats(() => 'bwbwb', '#b58a6c', 4, { trim: '#e6d6ba' }, [shopOf(8, 2), shopOf(24, 6)])], [[[87, -13], [75, -11]], brickFlats(() => 'bwwb', '#b58a6c', 4, { trim: '#e6d6ba' }, [shopOf(17, 7), shopOf(11, 8)], 11)]] },
  { name: 'glazed bays', s: 220, at: [68, 2], far: 20, side: '#a87a5c', fronts: [[[[75, -11], [57, -9]], brickFlats(() => 'bnggnb', '#a87a5c', 5, { trim: '#8f6a52', frame: '#4a342a', glazed: '#4a342a', slab: '#b98a68' }, [shopOf(16, 3), shopOf(18, 4), shopOf(11, 7), shopOf(17, 3)], 11)]] },
  { name: 'tall fins', s: 20, at: [54, -3], far: 14, side: '#d8ccb6', fronts: [[[[57, -9], [50, -8]], tallFins]] },
  { name: 'olive house', s: 163, at: [47, 3], far: 16, h: h => (h > 12 && h < 15 ? 12 : h), side: '#b9b497', fronts: [[[[50, -8], [41, -6]], oliveHouse]] },
  { name: 'striped brick', s: 177, at: [34, 4], far: 18, side: '#b08c70', fronts: [[[[41, -6], [23, 1]], stripedBrick]] },
  { name: 'brown bays', s: 63, at: [20, 10], far: 22, side: '#a5795f', fronts: [[[[24, 1], [9, 10]], brickFlats(() => 'bggbb', '#9c6c50', 5, { trim: '#7e5a44', frame: '#3e2c24', glazed: '#3e2c24', slab: '#b98a68', cloth: ['#d5ccb8', '#e2dccb'] }, [shopOf(14, 7), shopOf(2, 11), shopOf(17, 0)])]] },
  { name: 'framed windows', s: 191, at: [6, 20], far: 20, side: '#a5745a', fronts: [[[[9, 10], [-2, 16]], brickFlats(() => 'bwwb', '#96624a', 4, { trim: '#e3d2b2', slab: '#e3d2b2', frame: '#d9d4c8' }, [shopOf(21, 10), shopOf(27, 5)])], [[[-2, 33], [3, 39]], brickFlats(() => 'wb', '#96624a', 4, { trim: '#e3d2b2', slab: '#e3d2b2' }, [shopOf(6, 7)])]] },
  { name: 'cream corner', s: 149, at: [-4, 23], far: 14, side: '#d8c4a4', fronts: [[[[-2, 16], [-10, 20]], creamCorner], [[[-10, 20], [-11, 22]], creamCorner], [[[-11, 22], [-2, 33]], creamCorner]] },
  { name: 'seminary', s: 95, at: [-20, 50], far: 60, h: h => (h > 12 ? 15.2 : h), side: '#cf9a66', bare: true, fronts: [[[[-5, 37], [-53, 19]], seminary(30)], [[[9, 52], [-5, 37]], seminary(null)]], roof: (t, c) => { tileRing(t, [c(9, 52), c(-5, 37), c(-53, 19), c(-60, 66)], 15.2, 0.8, 4.6, 1.7, '#c4794f') } },
  { name: 'seminary, east part', s: 232, at: [8, 60], far: 22, h: h => (h > 12 ? 15.2 : h), side: '#cf9a66', fronts: [[[[19, 63], [9, 52]], seminary(null)]] },
  { name: 'white balconies', s: 93, at: [-157, -18], far: 22, h: h => (h < 24 ? 23 : h), side: '#dedcd4', fronts: [[[[-168, -9], [-146, -17]], roundWhite], [[[-146, -17], [-145, -20], [-147, -26], [-149, -28]], roundWhite]] },
]
/** The round tower with its dome at the corner of Calle Barrionuevo. */
function domeOn(t: Batch, corner: (x: number, z: number) => P2) {
  const [x0, z0] = corner(6, -125), x = x0 - 2.6, z = z0 + 0.4, n = 14
  const ring = (y0: number, r0: number, y1: number, r1: number, c: string, up = 0) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832, m = (a + b) / 2; t.quad([[x + Math.cos(b) * r0, y0, z + Math.sin(b) * r0], [x + Math.cos(a) * r0, y0, z + Math.sin(a) * r0], [x + Math.cos(a) * r1, y1, z + Math.sin(a) * r1], [x + Math.cos(b) * r1, y1, z + Math.sin(b) * r1]], [Math.cos(m) * (1 - up), up, Math.sin(m) * (1 - up)], tone(c), 0) } }
  ring(16.7, 2.4, 18.6, 2.4, '#ece7da'); ring(18.6, 2.75, 18.9, 2.75, '#dfd2b0'); ring(18.9, 2.75, 18.9, 2.3, '#dfd2b0', 1)
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 1.5708, b = ((i + 1) / 6) * 1.5708; ring(18.9 + Math.sin(a) * 2.9, Math.cos(a) * 2.3, 18.9 + Math.sin(b) * 2.9, Math.cos(b) * 2.3, '#c9bfa8', Math.sin((a + b) / 2)) }
  ring(21.7, 0.5, 22.6, 0.42, '#dfd2b0'); ring(22.6, 0.55, 23.5, 0.02, '#c98b62', 0.4)
}

// ---------------------------------------------------------------- in the city

/** One seeded choice after the other, the same every time. */
const luck = (n: number) => { let s = (n * 7919 + 13) % 2147483647; return () => { s = (s * 16807 + 11) % 2147483647; return (s % 10007) / 10007 } }

/** Finds the real houses in the map, gives them their real height, and marks the walls that are drawn here. Before anything else uses the city. */
export function addOldTown(city: City) {
  if (city.sample) return false
  let found = 0
  // Two low parts of the Cathedral beside its north door, not houses
  for (const b of city.buildings) if (b.s === 94 && b.h < 5 && b.r[0][0] > -32 && b.r[0][0] < -13 && b.r[0][1] > -70 && b.r[0][1] < -44) { b.own = -1; b.side = '#d3bd94'; b.bare = true }
  HOUSES.forEach((o, n) => {
    const mine = city.buildings.filter(b => { if (b.s !== o.s) return false; const r = b.r[0]; let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1] } return b.f === undefined && b.own === undefined && Math.hypot((x * 2) / r.length - o.at[0], (z * 2) / r.length - o.at[1]) < (o.far ?? 20) })
    if (!mine.length) return
    const corners = mine.flatMap(b => b.r.flatMap(r => r.flatMap((v, i) => (i % 2 ? [] : [[v, r[i + 1]] as P2])))), snap = ([x, z]: P2): P2 => { let best: P2 = [x, z], d = 3.2; for (const c of corners) { const e = Math.hypot(c[0] - x, c[1] - z); if (e < d) { d = e; best = c } } return best }
    const lines = o.fronts.map(([p]) => p.map(snap)), on = (x: number, z: number, l: P2[]) => { let d = 1e9; for (let i = 0; i + 1 < l.length; i++) { const [ax, az] = l[i], dx = l[i + 1][0] - ax, dz = l[i + 1][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)) } return d }
    const tops = lines.map(() => 0)
    for (const b of mine) {
      b.own = n; b.side = o.side; if (o.bare) b.bare = true
      const old = b.h
      if (o.h) b.h = o.h(old)
      let e = 0
      for (const r of b.r) for (let i = 0; i < r.length; i += 2) {
        const j = (i + 2) % r.length, k = e++, ax = r[i], az = r[i + 1], bx = r[j], bz = r[j + 1]
        for (const [q, l] of lines.entries()) if (Math.max(on(ax, az, l), on(bx, bz, l), on((ax + bx) / 2, (az + bz) / 2, l)) < (b.e[k] > 0 ? 0.25 : 0.75) && (bx - ax) * (l[l.length - 1][0] - l[0][0]) + (bz - az) * (l[l.length - 1][1] - l[0][1]) > 0 && (b.e[k] <= 0 || old > b.e[k] + 0.5)) { b.e[k] = -2; tops[q] = Math.max(tops[q], b.h); break }
      }
    }
    mine[0].f = n; mine[0].line = lines; mine[0].tops = tops
    found++
  })
  // The same name is never close to itself: later shops take another name of their kind.
  const known: [number, number, number][] = []
  for (const b of city.buildings) if (b.f !== undefined) b.ids = wishes(b).map(([x, z, wish]) => {
    const kind = Math.floor(wish / 12), away = (id: number) => Math.min(400, ...known.filter(k => k[2] === id).map(k => Math.hypot(k[0] - x, k[1] - z)))
    let best = wish
    for (let n = 1; n < 12 && away(best) < 250; n++) { const id = kind * 12 + ((wish + n) % 12); if (away(id) > away(best)) best = id }
    known.push([x, z, best])
    return best
  })
  return found > 0
}
/** Draws the fronts and the roof of one house. Returns the shop windows, for their light on the pavement. */
export function drawHouse(b: Building, body: Batch, mid: Batch, fine: Batch, rails: Batch, shopping: Shops = { lit: [], asked: [], got: b.ids }): Lit[] {
  const o = HOUSES[b.f!], all = b.line!.flat()
  o.fronts.forEach(([, draw], i) => draw(new Front(b.line![i], body, mid, fine, rails, luck(b.f! * 31 + i), shopping, b.tops![i] || b.h)))
  o.roof?.(body, (x, z) => { let best: P2 = [x, z], d = 4; for (const c of all) { const q = Math.hypot(c[0] - x, c[1] - z); if (q < d) { d = q; best = c } } return best })
  return shopping.lit
}
/** The shops a house asks for: x, z and kind with name. */
function wishes(b: Building) {
  const sink = () => ({ count: 0, vert() {}, quad() {}, idx: { push() {} } }) as unknown as Batch, shopping: Shops = { lit: [], asked: [] }
  drawHouse(b, sink(), sink(), sink(), sink(), shopping)
  return shopping.asked
}
/** The shops of these houses, so that others with the same name keep away. */
export const houseShops = (city: City): [number, number, number][] => city.buildings.flatMap(b => (b.f === undefined ? [] : wishes(b).map(([x, z], i) => [x, z, b.ids![i]] as [number, number, number])))
