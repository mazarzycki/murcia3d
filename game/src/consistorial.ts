import { brick, plain, stone, type Front, type Win } from './fronts'
import { at, letters } from './parts'

/**
 * Around Glorieta de España: the town hall (Juan José Belmonte, 1848) and the wing of the bishop's palace that ends in a porch.
 * Widths come from the land registry, heights and details were measured on photographs. No photograph is used in the game. See FACTS.md.
 */
const HALL = plain('#e58a74'), CREAM = '#eee3c4', SHADE = '#dccfac', B = '#1f2d3d', BARS = '#26332f', ZINC = '#aab4bc'

/** Bands that run around the whole town hall, and the windows between them. ms: middle of each window. */
function floors(g: Front, a: number, b: number, ms: number[], rich: boolean) {
  g.box(a, b, 0, 0.75, -0.02, 0.1, ZINC, g.body, 17)
  g.storey(a, b, 0.75, 4.3, HALL, ms.map(m => ({ m, w: 1.3, y: 0.85, h: 2.45, arch: 0.24, trim: CREAM, wide: 0.24, frame: B, bars: B, grille: true })))
  g.storey(a, b, 4.3, 10.05, HALL, ms.map(m => ({ m, w: 1.5, y: 4.92, h: 2.95, trim: CREAM, wide: 0.27, deep: 0.08, frame: B, many: 1, rail: 0.5, long: 2.35, bars: BARS, slab: CREAM })))
  g.storey(a, b, 10.05, 13.2, HALL, ms.map(m => ({ m, w: 1.15, y: 10.72, h: 1.95, trim: CREAM, wide: 0.26, deep: 0.07, frame: B, rail: 0.34, long: 1.75, bars: BARS, slab: CREAM })))
  g.box(a, b, 4.3, 4.62, -0.02, 0.2, CREAM); g.box(a, b, 4.62, 4.78, -0.02, 0.34, CREAM); g.box(a, b, 10.05, 10.4, -0.02, 0.16, CREAM)
  for (const m of ms) { // a flat hood with a palmette over the main windows
    g.box(m - 1.05, m + 1.05, 8.14, 8.42, 0, 0.14, SHADE); g.box(m - 1.25, m + 1.25, 8.42, 8.7, 0, 0.38, CREAM)
    if (rich) { g.oval(m, 8.84, 0.3, 0.24, 0.2, CREAM, g.mid, 10, 0.25); for (const k of [-0.5, 0.5]) g.oval(m + k, 8.76, 0.3, 0.1, 0.18, SHADE, g.mid, 8, 0.2); g.oval(m, 12.98, 0.42, 0.13, 0.1, CREAM, g.mid, 10, 0.25) }
  }
}
/** Architrave, frieze with scrolls, and the great ledge. d: how far it stands out. */
function top(g: Front, a: number, b: number, d: number, scrolls: [number, number][]) {
  g.box(a, b, 13.2, 13.42, -0.02, d + 0.1, CREAM); g.box(a, b, 13.42, 13.66, -0.02, d + 0.18, CREAM); if (d < 0.1) g.panel(a, b, 13.66, 14.62, d + 0.02, HALL.c); else g.box(a, b, 13.66, 14.62, 0, d + 0.02, HALL.c)
  for (const [p, q] of scrolls) { g.panel(p, q, 13.94, 14.34, d + 0.05, SHADE, 0, g.mid); for (let s = p + 0.22, j = 0; s < q - 0.1; s += 0.36, j++) g.oval(s, 14.14 + (j % 2 ? 0.05 : -0.05), 0.15, 0.12, d + 0.08, CREAM, g.fine, 8, 0.3) }
  g.box(a, b, 14.62, 14.8, -0.02, d + 0.24, CREAM); for (let s = a + 0.2; s < b - 0.1; s += 0.46) g.box(s - 0.1, s + 0.1, 14.8, 14.98, d, d + 0.48, SHADE, g.fine); g.box(a, b, 14.98, 15.2, -0.05, d + 0.66, CREAM); g.box(a, b, 15.2, 15.36, -0.3, d + 0.78, CREAM)
}
/** Balustrade with posts and urns. */
function crownOn(g: Front, a: number, b: number, posts: number[], solid = false) {
  g.box(a, b, 15.36, 15.62, -0.28, 0.06, HALL.c); if (solid) { g.box(a, b, 15.62, 16.7, -0.28, 0.02, HALL.c); g.back(a, b, 15.36, 16.7, -0.28, HALL.c); g.box(a, b, 16.7, 16.86, -0.34, 0.1, CREAM); return }
  g.parapet(a, b, 15.62, 1.2, CREAM, 'columns')
  for (const s of posts) { g.box(s - 0.32, s + 0.32, 15.36, 17.05, -0.36, 0.16, CREAM); g.back(s - 0.32, s + 0.32, 15.36, 17.05, -0.36, CREAM); g.box(s - 0.4, s + 0.4, 17.05, 17.2, -0.42, 0.22, CREAM); g.column(s, -0.1, 17.2, 17.5, 0.13, CREAM, 1.7); g.column(s, -0.1, 17.5, 17.95, 0.24, CREAM, 0.25) }
}
/** A flat pillar over two floors with a leafy capital. */
function pilaster(g: Front, m: number) {
  g.box(m - 0.62, m + 0.62, 4.78, 5.15, 0, 0.42, CREAM); g.box(m - 0.52, m + 0.52, 5.15, 5.5, 0, 0.36, SHADE); g.box(m - 0.46, m + 0.46, 5.5, 12.35, 0, 0.26, CREAM); for (let k = -2; k < 3; k++) g.panel(m + k * 0.17 - 0.035, m + k * 0.17 + 0.035, 5.7, 12.2, 0.265, '#c9bb96', 0, g.mid)
  capital(g, m, 0.1, 0.46)
  g.box(m - 0.75, m + 0.75, 0, 4.3, 0, 0.22, CREAM); for (let y = 0.8; y < 4.1; y += 0.42) g.panel(m - 0.75, m + 0.75, y, y + 0.05, 0.225, '#c4b693', 0, g.mid)
}
function capital(g: Front, m: number, d: number, r: number) {
  g.box(m - r * 0.92, m + r * 0.92, 12.35, 12.45, 0, d + r + 0.02, SHADE); for (const [y, k, n] of [[12.62, 0.95, 5], [12.86, 1.08, 4]] as const) for (let j = 0; j < n; j++) g.oval(m + ((j + 0.5) / n - 0.5) * 2 * r * k, y, r * 0.24, 0.17, d + r * (0.86 + (j % 2) * 0.12), j % 2 ? CREAM : SHADE, g.mid, 8, 0.2)
  g.box(m - r * 0.95, m + r * 0.95, 12.45, 13.02, 0, d + r * 0.82, SHADE); for (const k of [-1, 1]) g.oval(m + k * r * 1.05, 12.96, 0.13, 0.13, d + r + 0.06, CREAM, g.mid, 10); g.box(m - r * 1.25, m + r * 1.25, 13.02, 13.2, 0, d + r + 0.12, CREAM)
}
/** The front towards the river: four columns, a gable with the clock, and the arms of the city. */
export function townhall(g: Front) {
  const E = g.long, c = E / 2, P = 0.75, off = [8.75, 12.3, 15.85], both = (f: (k: 1 | -1) => void) => { f(-1); f(1) }, span = (k: number, a: number, b: number): [number, number] => (k > 0 ? [c + a, c + b] : [c - b, c - a])
  both(k => {
    const [a, b] = span(k, 7.35, c)
    floors(g, a, b, [...off, 20.55].map(o => c + k * o), true)
    for (const o of [18.35, 22.7]) pilaster(g, c + k * o)
    top(g, a, b, 0, [[7.9, 10.4], [11, 13.7], [14.3, 17.2], [19.4, 21.7]].map(([p, q]) => span(k, p, q)))
    const [p, q] = span(k, 7.3, 17.7), [r, s] = span(k, 17.7, c); crownOn(g, p, q, [7.7, 11, 14.3, 17.5].map(o => c + k * o)); crownOn(g, r, s, [], true)
  })
  // Ground floor of the middle: cut stone and an arched door
  const S = plain(CREAM), pier = (o: number, w: number) => { g.box(c + o - w, c + o + w, 0, 4.3, 0, P, CREAM); for (let y = 0.8; y < 4.1; y += 0.42) g.panel(c + o - w, c + o + w, y, y + 0.05, P + 0.006, '#c4b693', 0, g.mid) }
  g.box(c - 7.35, c + 7.35, 0, 0.75, -0.02, 0.32, ZINC, g.body, 17)
  both(k => { const [a, b] = span(k, 1.95, 7.35); g.storey(a, b, 0.75, 4.3, HALL, [{ m: c + k * 4.65, w: 1.3, y: 0.85, h: 2.45, arch: 0.24, trim: CREAM, wide: 0.26, frame: B, bars: B, grille: true }], 0.25); pier(k * 2.7, 0.62); pier(k * 6.55, 0.78) })
  g.storey(c - 1.95, c + 1.95, 0, 4.3, S, [{ m: c, w: 2.2, y: 0, h: 3.65, arch: 0.55, dark: true }], 0.4); g.panel(c - 0.95, c + 0.95, 0, 3.2, -0.95, '#4a2f24', 0, g.body); for (const q of [-0.5, 0, 0.5]) g.panel(c + q - 0.02, c + q + 0.02, 0, 3.2, -0.94, '#23150f', 0, g.mid)
  both(k => g.lantern(c + k * 2.7, 3.35, P))
  // The long balcony
  g.box(c - 7.55, c + 7.55, 4.3, 4.55, -0.02, P + 0.15, CREAM); g.box(c - 7.75, c + 7.75, 4.55, 4.8, -0.02, P + 0.55, CREAM); g.rail(c - 7.6, c + 7.6, 4.8, 5.85, P + 0.45, { k: 0, c: BARS }, 0.1); g.box(c - 7.6, c + 7.6, 5.82, 5.88, P + 0.42, P + 0.48, BARS, g.mid)
  // First floor and the half-round window above the arms
  g.storey(c - 7.35, c + 7.35, 4.8, 10.05, HALL, [-4.65, 0, 4.65].map(o => ({ m: c + o, w: o ? 1.5 : 1.7, y: 4.86, h: 3, trim: CREAM, wide: o ? 0.27 : 0.6, deep: o ? 0.08 : 0.16, frame: B, many: 1 })))
  for (const o of [-4.65, 4.65]) { g.box(c + o - 1.05, c + o + 1.05, 8.14, 8.42, 0, 0.14, SHADE); g.box(c + o - 1.25, c + o + 1.25, 8.42, 8.7, 0, 0.34, CREAM); g.oval(c + o, 8.84, 0.3, 0.24, 0.2, CREAM, g.mid, 10, 0.25) }
  g.box(c - 1.5, c + 1.5, 8.46, 8.78, 0, 0.45, CREAM); for (let k = -4; k < 5; k++) g.oval(c + k * 0.3, 8.62, 0.09, 0.09, 0.47, SHADE, g.fine, 7, 0.3)
  g.storey(c - 7.35, c + 7.35, 10.05, 13.2, HALL, [{ m: c, w: 2, y: 10.1, h: 1.15, arch: 1.1, set: 0.5, frame: B, many: 2 }]); g.box(c - 7.35, c - 2.1, 10.05, 10.4, 0, 0.14, CREAM); g.box(c + 2.1, c + 7.35, 10.05, 10.4, 0, 0.14, CREAM)
  g.ring(c, 2, 10.15, 1.1, 0.62, 0.1, SHADE, 0.08, g.body); g.ring(c, 3.24, 10.15, 1.72, 0.32, 0.2, CREAM, 0.18, g.body); for (let j = 1; j < 12; j++) { const a = (j / 12) * Math.PI; g.oval(c + Math.cos(a) * 1.32, 10.15 + Math.sin(a) * 1.4, 0.11, 0.11, 0.12, CREAM, g.fine, 7, 0.3) }
  both(k => { // round windows with a garland
    const m = c + k * 4.65; g.oval(m, 11.65, 1.02, 1.02, 0.08, CREAM, g.body, 24); g.oval(m, 11.65, 0.92, 0.92, 0.12, SHADE, g.body, 24); g.oval(m, 11.65, 0.68, 0.68, 0.13, '#33454f', g.body, 24); for (const q of [-0.23, 0.23]) { g.panel(m + q - 0.025, m + q + 0.025, 11.02, 12.28, 0.145, B, 0, g.mid); g.panel(m - 0.63, m + 0.63, 11.65 + q - 0.025, 11.65 + q + 0.025, 0.145, B, 0, g.mid) }
    for (let j = 0; j < 13; j++) { const a = -0.2 + (j / 12) * 3.54; g.oval(m + Math.cos(a) * 1.13, 11.65 + Math.sin(a) * 1.13, 0.1, 0.13, 0.14, CREAM, g.fine, 7, 0.3) } g.oval(m, 12.86, 0.36, 0.14, 0.16, CREAM, g.mid, 9, 0.3)
  })
  { // The arms: a crowned shield between two women
    g.plate([[c - 0.52, 8.95], [c - 0.12, 8.84], [c, 8.78], [c + 0.12, 8.84], [c + 0.52, 8.95], [c + 0.52, 10.15], [c - 0.52, 10.15]], 0.5, CREAM, g.body, 0.4); g.panel(c - 0.36, c + 0.36, 9.08, 10, 0.51, SHADE, 0, g.mid); for (const y of [9.25, 9.52, 9.8]) both(k => g.oval(c + k * 0.18, y, 0.09, 0.07, 0.53, CREAM, g.fine, 7)); g.box(c - 0.55, c + 0.55, 10.18, 10.34, 0.05, 0.52, CREAM); for (let k = -2; k < 3; k++) g.oval(c + k * 0.24, 10.46, 0.09, 0.14, 0.5, CREAM, g.mid, 8)
    both(k => { const m = c + k * 0.78; g.column(m, 0.34, 8.8, 9.6, 0.17, CREAM, 0.75); g.column(m, 0.34, 9.6, 9.95, 0.13, CREAM, 1.1); g.column(m, 0.34, 9.97, 10.18, 0.09, CREAM, 0.6) })
  }
  // Four columns, the beam they carry, and the name of the house
  both(k => { for (const o of [2.7, 6.55]) { const m = c + k * o; g.box(m - 0.58, m + 0.58, 4.8, 5.05, 0, P + 0.38, CREAM); g.column(m, P - 0.2, 5.05, 5.32, 0.55, SHADE, 0.92); g.column(m, P - 0.2, 5.32, 12.35, 0.43, CREAM, 0.86); for (let j = -3; j < 4; j++) { const a = j * 0.42; g.box(m + Math.sin(a) * 0.4 - 0.03, m + Math.sin(a) * 0.4 + 0.03, 5.5, 12.2, P - 0.2, P - 0.2 + Math.cos(a) * 0.405, '#c9bb96', g.fine) } capital(g, m, P - 0.2, 0.45); g.box(m - 0.3, m + 0.3, 5.3, 13.2, 0, 0.12, SHADE) } })
  top(g, c - 7.35, c + 7.35, P + 0.2, [[c - 6.9, c - 3.95], [c + 3.95, c + 6.9]])
  letters(g, 'CASA CONSISTORIAL', c - 3.55, 13.88, 0.068, P + 0.25, '#6b5a4c')
  // Attic with steps, and the gable in front of it
  g.board([[c - 8.6, 15.36], [c + 8.6, 15.36], [c + 8.6, 16.6], [c + 5.6, 17.1], [c + 5.6, 17.9], [c + 4.2, 17.9], [c + 4.2, 18.75], [c - 4.2, 18.75], [c - 4.2, 17.9], [c - 5.6, 17.9], [c - 5.6, 17.1], [c - 8.6, 16.6]].reverse() as [number, number][], 0, HALL.c, 0.5)
  both(k => { const [a, b] = span(k, 5.5, 8.7), [p, q] = span(k, 4.1, 5.7); g.box(a, b, 16.55, 16.75, -0.55, 0.1, CREAM); g.box(p, q, 17.9, 18.08, -0.55, 0.1, CREAM); g.column(c + k * 3.9, -0.2, 18.95, 19.25, 0.13, CREAM, 1.8); g.column(c + k * 3.9, -0.2, 19.25, 19.8, 0.26, CREAM, 0.25); g.box(c + k * 3.9 - 0.4, c + k * 3.9 + 0.4, 18.6, 18.95, -0.6, 0.16, CREAM) }); g.box(c - 4.3, c + 4.3, 18.7, 18.88, -0.55, 0.1, CREAM); g.back(c - 4.3, c + 4.3, 18.7, 18.88, -0.55, CREAM)
  const D = P + 0.95, y = 15.36, h = 2.75, w = 8.05
  g.plate([[c - w, y], [c + w, y], [c, y + h]], D, CREAM, g.body, D); g.plate([[c - w + 2.1, y + 0.3], [c + w - 2.1, y + 0.3], [c, y + h - 0.68]], D - 0.18 + 0.2, HALL.c, g.mid); g.plate([[c - w - 0.2, y], [c - w + 0.6, y], [c, y + h - 0.2], [c + w - 0.6, y], [c + w + 0.2, y], [c, y + h + 0.12]], D + 0.22, CREAM, g.body, 0.3)
  for (let j = 1; j < 19; j++) both(k => { const t = j / 19; g.oval(c + k * (w - 0.75) * (1 - t), y + 0.02 + (h - 0.42) * t, 0.09, 0.09, D + 0.08, SHADE, g.fine, 4) })
  g.oval(c, y + 1.02, 0.66, 0.66, D + 0.06, '#1c232c', g.body, 26); g.oval(c, y + 1.02, 0.55, 0.55, D + 0.075, '#f2f0ea', g.body, 26); for (let j = 0; j < 12; j++) { const a = (j / 12) * 6.2832; g.oval(c + Math.sin(a) * 0.44, y + 1.02 + Math.cos(a) * 0.44, 0.035, 0.035, D + 0.09, '#1c232c', g.fine, 5) }
  g.plate([[c - 0.03, y + 1.02], [c + 0.03, y + 1.02], [c + 0.03, y + 1.42], [c - 0.03, y + 1.42]], D + 0.1, '#1c232c', g.mid); g.plate([[c - 0.01, y + 0.98], [c + 0.27, y + 0.88], [c + 0.29, y + 0.93], [c + 0.01, y + 1.05]], D + 0.1, '#1c232c', g.mid)
  // The bell in its iron frame
  both(k => { g.plate([[c + k * 0.36 - 0.03, 18.88], [c + k * 0.36 + 0.03, 18.88], [c + k * 0.1 + 0.03, 20.5], [c + k * 0.1 - 0.03, 20.5]], -0.05, BARS, g.mid, 0.05) }); g.box(c - 0.3, c + 0.3, 19.72, 19.78, -0.1, 0, BARS, g.mid); g.column(c, -0.1, 19.2, 19.7, 0.24, '#5d5a48', 0.55)
  // Flags of the city, of Spain, of the region and of Europe
  ;([[-4.1, ['#c8203a']], [-3.2, ['#c60b1e', '#f1bf00', '#f1bf00', '#c60b1e']], [-1.75, ['#9c1c34']], [-0.95, ['#1d3f94']]] as [number, string[]][]).forEach(([o, list], i) => {
    const m = c + o, d = P + 0.75; g.board([[m - 0.03, 5.5], [m + 0.03, 5.5], [m + 0.23, 9.1], [m + 0.17, 9.1]], d, '#e8e6e0', 0.05)
    list.forEach((col, j) => { const s = 0.62 / list.length, a = m + 0.17 - 0.62 + j * s, l = 6.55 + (i % 2) * 0.14 + (list.length - j) * 0.02; g.board([[a - 0.1, l + (j % 2) * 0.07], [a + s - 0.1, l + ((j + 1) % 2) * 0.07], [a + s, 8.95], [a, 8.55 + ((j + 1) / list.length) * 0.4]], d + 0.03 + (j % 2) * 0.05, col, 0.02) })
  })
}
/** The other sides, plainer. */
export function townhallSide(g: Front, n: number) {
  const E = g.long; floors(g, 0, E, at(n, 0.8, E - 0.8), false); top(g, 0, E, 0, []); if (E > 4) crownOn(g, 0, E, at(Math.max(2, Math.round(E / 4.4)), 0, E)); else crownOn(g, 0, E, [], true)
}

// ---------------------------------------------------------------- the wing of the palace towards the river

const PINK = brick('#d3a383'), SAND = '#c9a47e', GREEN = '#4f9a94', H = 18
/** Upper floors with green shutters, like the rest of the palace. */
function upper(g: Front, a: number, b: number, ms: number[]) {
  g.box(a, b, 7.2, 7.5, -0.02, 0.2, SAND); g.box(a, b, 7.5, 7.75, -0.02, 0.42, SAND); g.panel(a, b, 7.75, 8.36, 0.04, SAND)
  g.storey(a, b, 8.36, 13.75, PINK, ms.map((m, i): Win => ({ m, w: 1.62, y: 8.6, h: 2.95, trim: SAND, wide: 0.42, deep: 0.13, frame: GREEN, leaf: GREEN, hood: i % 2 ? 'gable' : 'round', rail: 0.4, long: 2.9, slab: SAND })))
  g.box(a, b, 13.75, 13.95, -0.02, 0.12, SAND)
  g.storey(a, b, 13.95, H - 0.85, PINK, ms.map(m => ({ m, w: 1.45, y: 14.2, h: 2.15, trim: SAND, wide: 0.3, deep: 0.09, frame: GREEN, rail: 0.4, long: 2.4, slab: SAND })))
  eaves(g, a, b)
}
function eaves(g: Front, a: number, b: number) { g.box(a, b, H - 0.85, H - 0.6, -0.02, 0.14, SAND); g.panel(a, b, H - 0.6, H - 0.3, 0.05, SAND); for (let q = a + 0.3; q < b - 0.2; q += 0.75) g.box(q, q + 0.24, H - 0.6, H - 0.32, 0.05, 0.52, '#7a5c46', g.mid); g.box(a, b, H - 0.32, H, -0.1, 0.62, SAND) }
/** Iron leaves in an arch. */
function gate(g: Front, m: number) { g.panel(m - 1.3, m + 1.3, 0, 5.3, -0.34, '#3b3530', 0, g.body, 0.8); for (let q = -1.2; q < 1.25; q += 0.24) g.panel(m + q - 0.02, m + q + 0.02, 0.1, 3.9, -0.3, '#1f2226', 0, g.mid); for (const v of [0.1, 1.2, 3.9]) g.panel(m - 1.3, m + 1.3, v, v + 0.07, -0.29, '#1f2226', 0, g.mid); for (let j = 1; j < 8; j++) { const a = (j / 8) * Math.PI, c = Math.cos(a), s = Math.sin(a); g.plate([[m - s * 0.02, 3.95 - c * 0.02], [m + s * 0.02, 3.95 + c * 0.02], [m + c * 1.3 + s * 0.02, 3.95 + s * 1.3 + c * 0.02], [m + c * 1.3 - s * 0.02, 3.95 + s * 1.3 - c * 0.02]], -0.3, '#1f2226', g.mid) } }
/** West side: an arcade with iron gates below, five windows on each floor above. */
export function palaceWing(g: Front) {
  const E = g.long, k = E / 32.3, ms = [3.6, 8.6, 13.8, 18.9, 23.8].map(m => m * k), gates = [8.6, 13.4, 19, 23.8, 29].map(m => m * k)
  g.box(0, 6.4 * k, 0, 1.1, -0.02, 0.12, SAND, g.body, 17)
  g.storey(0, E, 0, 7.2, PINK, [{ m: 3.4 * k, w: 1.7, y: 0, h: 3, door: '#3c4246', trim: SAND, wide: 0.22 }, { m: 3.4 * k, w: 1.3, y: 4, h: 1.2, frame: GREEN, trim: SAND, wide: 0.2 }, ...gates.map((m): Win => ({ m, w: 2.6, y: 0, h: 5.25, arch: 1.3, set: 0.34, door: '#3b3530' }))])
  for (const m of gates) { gate(g, m); g.ring(m, 2.6, 3.95, 1.3, 0.42, 0.1, '#b06a52', 0.1, g.body); for (const s of [m - 1.55, m + 1.55]) g.box(s - 0.22, s + 0.22, 3.72, 3.98, 0, 0.16, SAND) }
  for (const m of [6.2, 11, 16.2, 21.4, 26.4].map(q => q * k)) { g.box(m - 0.38, m + 0.38, 0, 7.2, 0, 0.16, PINK.c, g.body); g.box(m - 0.5, m + 0.5, 0, 0.9, 0, 0.26, SAND, g.body, 17); g.box(m - 0.48, m + 0.48, 6.75, 7.2, 0, 0.26, SAND) }
  upper(g, 0, E, ms)
}
/** The end of the wing, "el Martillo": two arches below, two great windows, and an open gallery under the roof. */
export function hammer(g: Front) {
  const E = g.long, ends = [E * 0.28, E * 0.72]
  g.storey(0, E, 0, 7.2, PINK, ends.map(m => ({ m, w: 3.5, y: 0, h: 5.9, arch: 1.75, dark: true })))
  for (const m of ends) { g.ring(m, 3.5, 4.15, 1.75, 0.4, 0.1, '#b06a52', 0.1, g.body); for (const s of [m - 2, m + 2]) g.box(s - 0.24, s + 0.24, 3.9, 4.16, 0, 0.16, SAND); g.box(m - 0.2, m + 0.2, 5.9, 6.5, 0, 0.22, SAND) }
  const piers = [0.62, E / 2, E - 0.62]
  for (const m of piers) { g.box(m - 0.6, m + 0.6, 0, 7.2, 0, 0.2, PINK.c, g.body, 0); g.box(m - 0.72, m + 0.72, 0, 1, 0, 0.3, SAND, g.body, 17) }
  g.box(0, E, 6.7, 7.2, -0.02, 0.28, SAND); g.box(0, E, 7.2, 7.75, -0.02, 0.5, SAND); g.box(0, E, 7.75, 8.4, -0.02, 0.24, SAND)
  g.storey(0, E, 8.4, 14, PINK, ends.map(m => ({ m, w: 4, y: 8.55, h: 4.75, arch: 2, set: 0.35, door: '#ead9b4' })))
  for (const m of ends) { // three openings under one arch, painted cream and orange
    g.ring(m, 4, 11.3, 2, 0.36, 0.1, '#b06a52', 0.1, g.body); for (const [q, w, t] of [[0, 1.5, 11.2], [-1.4, 0.62, 11], [1.4, 0.62, 11]] as const) g.glass(m + q - w / 2, m + q + w / 2, 8.6, t, -0.28, GREEN, q ? 1 : 2)
    g.plate([...g.bow(m, 1.5, 11.42, 0.75)].reverse(), -0.27, '#5a7c80', g.body); g.ring(m, 1.6, 11.42, 0.8, 0.13, -0.24, '#d99a45', 0.03); for (const s of [-1.82, -0.92, 0.92, 1.82]) g.box(m + s - 0.12, m + s + 0.12, 8.55, 11.3, -0.35, -0.22, '#d99a45'); g.rail(m - 2, m + 2, 8.5, 9.55, 0.3, { k: 0, c: '#2b2c2e' }, 0)
  }
  for (const m of piers) { g.box(m - 0.55, m + 0.55, 8.4, 13.4, 0, 0.2, PINK.c, g.body); g.box(m - 0.68, m + 0.68, 13.4, 14, 0, 0.32, SAND) }
  { // the arms of the bishop
    const m = E / 2; g.oval(m, 7.9, 0.85, 0.72, 0.62, '#b8916c', g.body, 14, 0.18); g.plate([[m - 0.4, 7.6], [m, 7.35], [m + 0.4, 7.6], [m + 0.4, 8.3], [m - 0.4, 8.3]], 0.68, '#a9835f', g.body, 0.2); g.oval(m, 8.62, 0.42, 0.24, 0.62, '#8f7355', g.mid, 12)
  }
  g.box(0, E, 13.75, 14.1, -0.02, 0.3, SAND); g.box(0, E, 14.1, 14.5, -0.05, 0.6, SAND)
  gallery(g, 0, E)
}
/** Slender columns below the eaves, dark behind. */
function gallery(g: Front, a: number, b: number) {
  g.storey(a, b, 14.5, H - 0.5, PINK, [{ m: (a + b) / 2, w: b - a - 0.5, y: 14.5, h: H - 15.1, dark: true }]); g.rail(a + 0.2, b - 0.2, 14.5, 15.4, -0.05, { k: 0, c: '#2b2c2e' }); const n = Math.max(1, Math.round((b - a) / 1.7)); for (let j = 0; j <= n; j++) g.column(a + 0.25 + ((b - a - 0.5) * j) / n, 0.02, 14.5, H - 0.55, 0.13, '#d8b684')
  g.box(a, b, H - 0.6, H - 0.35, -0.3, 0.2, '#5a4030'); for (let q = a + 0.2; q < b; q += 0.6) g.box(q, q + 0.14, H - 0.35, H - 0.2, 0, 1, '#5a4030', g.mid); g.box(a, b, H - 0.2, H, -0.1, 1.1, '#7a5c46')
}
/** The sides of the porch: open below, the upper floors go on. */
export function porchSide(g: Front) {
  const E = g.long; g.box(0, E, 5.9, 7.2, -0.6, 0, PINK.c); g.back(0, E, 5.9, H, -0.6, PINK.c); g.wall(0, E, 7.2, 14.1, PINK); g.box(0, E, 6.7, 7.2, -0.02, 0.2, SAND); g.box(0, E, 7.2, 7.75, -0.02, 0.42, SAND); g.box(0, E, 13.75, 14.1, -0.02, 0.3, SAND); gallery(g, 0, E)
}
export const porchEnd = (g: Front) => { const E = g.long; g.wall(0, E, 0, 14.1, stone('#c9a47e')); g.box(0, E, 7.2, 7.75, -0.02, 0.3, SAND); g.wall(0, E, 14.1, H, PINK) }
/** Inside the porch. */
export const porchInside = (g: Front) => { const E = g.long; g.wall(0, E, 0, H, PINK); g.box(0, E, 0, 0.9, -0.02, 0.08, SAND, g.body, 17); g.box(0, E, 5.5, 5.9, -0.02, 0.12, SAND) }
