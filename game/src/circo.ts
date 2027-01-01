import type { Batch } from './chunk'
import { brick, plain, type Front, type Win } from './fronts'
import type { P2 } from './granvia'
import { flats, letters, shopOf, shops, tiled, turned, type House } from './parts'
import { L } from './textures'

/**
 * Teatro Circo (1892): its round hall under a red roof with many sides stands behind a block of flats, and only the entrance is on Calle Enrique Villar.
 * Outlines come from the land registry, the roof from the official aerial photograph, the entrance from photographs. Its place along the block, all heights and
 * the walls towards the lanes are guessed. The posters are invented. See FACTS.md.
 */
const FLATS = brick('#b58a77'), BLACK = '#202022', RED = '#a8242b', DEEP = '#7e1a20', ROOF = '#9c4a3c', CREAM = plain('#dccbae'), GREY = '#a3a19c'
const C: P2 = [23.3, -481.2], HALL = 15, SLOPE = 14.4

/** A poster with plain shapes and no words. */
const poster = (g: Front, a: number, b: number, y0: number, y1: number, i: number) => { const [c, d] = [['#c8a23c', '#5a1f2c'], ['#24566a', '#e9dcc0'], ['#8a2b3b', '#eec76a'], ['#d9d2c2', '#27323f']][i % 4], m = (a + b) / 2, w = b - a; g.panel(a, b, y0, y1, 0.13, c, L.plain, g.mid); g.oval(m, y0 + (y1 - y0) * 0.6, w * 0.28, w * 0.28, 0.135, d, g.mid, 14); g.panel(a + w * 0.16, b - w * 0.16, y0 + 0.16, y0 + 0.24, 0.135, d, L.plain, g.fine); g.panel(a + w * 0.16, b - w * 0.34, y0 + 0.32, y0 + 0.38, 0.135, d, L.plain, g.fine) }
/** The entrance: black panels, a red canopy, the name on red squares, and glass doors that lie back. */
function entrance(g: Front, a: number, b: number) {
  const H = 4.3, w = b - a, l0 = a + w * 0.14, l1 = a + w * 0.47, r0 = a + w * 0.64, r1 = a + w * 0.86, DOORS = 2.75, D = -1.38
  g.wall(a, b, 0, H, plain(BLACK), [{ a: l0, b: l1, y0: 0, y1: 3 }, { a: r0, b: r1, y0: 0, y1: 3 }], 0.06)
  for (const [p, q, n] of [[l0, l1, 3], [r0, r1, 2]]) {
    g.recess(p, q, 1.38); g.end(p, 0, 3, D, 0.06, RED, 1, g.body); g.end(q, 0, 3, D, 0.06, RED, -1, g.body); g.flat(p, q, 3, D, 0.06, DEEP, true, g.body); g.panel(p, q, DOORS, 3, D, RED)
    for (let i = 0; i < n; i++) { const x = p + ((q - p) * i) / n, y = p + ((q - p) * (i + 1)) / n, m = (x + y) / 2; g.panel(x, y, 0, DOORS, D - 0.02, '#8b3a30', L.plain + 0.12); g.glass(x + 0.06, m, 0.06, DOORS - 0.06, D + 0.02, '#1b1b1d', 1, true); g.glass(m, y - 0.06, 0.06, DOORS - 0.06, D + 0.02, '#1b1b1d', 1, true); for (const s of [m - 0.1, m + 0.1]) g.box(s - 0.02, s + 0.02, 0.9, 1.5, D + 0.02, D + 0.09, '#c9c9c6', g.fine) }
    for (let i = 0; i < n * 2; i++) { const s = p + ((q - p) * (i + 0.5)) / (n * 2); g.box(s - 0.07, s + 0.07, 2.9, 2.99, -0.85, -0.71, '#fff0cf', g.mid, L.plain + 0.3) }
  }
  // What is on this month, lit from behind, and posters at both ends
  g.box(l1 + 0.3, r0 - 0.3, 0.7, 2.85, 0.06, 0.16, '#eceae3', g.mid, L.plain + 0.3); for (let i = 0; i < 6; i++) { const y = 2.5 - i * 0.3; g.panel(l1 + 0.42, l1 + 0.62, y, y + 0.18, 0.165, ['#a8242b', '#2c5d72', '#c09a36'][i % 3], L.plain, g.fine); g.panel(l1 + 0.7, r0 - 0.5 - (i % 3) * 0.14, y + 0.06, y + 0.11, 0.165, '#55524c', L.plain, g.fine) }
  for (const [i, [p, q]] of [[a + 0.25, l0 - 0.25], [r1 + 0.25, b - 0.25]].entries()) { poster(g, p, q, 0.8, 2.75, i * 2); g.box(p - 0.05, q + 0.05, 0.74, 0.8, 0.06, 0.16, GREY, g.fine) }
  // The name: three rows of letters would be too small, so the words stand side by side
  const u = 0.062, words = ['TEATRO', 'CIRCO', 'MURCIA'], long = (s: string) => [...s].reduce((n, c) => n + (c === 'I' ? 4.5 : c === 'M' ? 7.1 : 6.5), 0) * u, gap = 0.55, all = words.reduce((n, s) => n + long(s), 0) + gap * 2
  let s = (a + b) / 2 - all / 2; for (const t of words) { const W = long(t); g.box(s - 0.14, s + W + 0.02, 3.3, 4.04, 0.06, 0.13, RED); letters(g, t, s, 3.45, u, 0.136, '#f4f1ea', true); s += W + gap }
  g.drape(a - 0.1, b + 0.1, 4.62, 4.36, 0, 1.25, RED); g.panel(a - 0.1, b + 0.1, 4.28, 4.4, 1.26, DEEP); for (const e of [a - 0.1, b + 0.1]) g.plate([[e - 0.02, 4.3], [e + 0.02, 4.3], [e + 0.02, 4.62], [e - 0.02, 4.62]], 0.02, DEEP)
}
function villar(g: Front) {
  const E = g.long, a = 9.3, b = 22.5
  shops(g, 0.3, a - 0.2, 4.2, [shopOf(3, 7), shopOf(5, 2)], plain(GREY), '#8d8a84'); entrance(g, a, b); g.wall(a - 0.2, a, 0, 4.3, plain(GREY)); g.wall(b, E, 0, 4.3, { c: GREY, m: 'stone' }); g.wall(0, 0.3, 0, 4.3, plain(GREY)); g.wall(0, E, 4.2, 4.7, FLATS)
  flats(g, 0, 9.46, 4.7, 25.8, 7, 'wbw', FLATS, { trim: '#cbb9a8', slab: '#cbb9a8', frame: '#d9d6cf', bars: '#3b3a3a' }); flats(g, 9.46, 22.25, 4.7, 22.7, 6, 'wWwWw', FLATS, { trim: '#cbb9a8', frame: '#d9d6cf' }); flats(g, 22.25, E, 4.7, 25.8, 7, 'n', FLATS, { trim: '#cbb9a8', frame: '#d9d6cf', bars: '#3b3a3a' })
  for (let f = 0; f < 6; f++) for (const [i, s] of [11.8, 15.9, 20.1].entries()) if ((f * 3 + i * 5) % 4 < 2) g.box(s, s + 0.8, 5 + f * 3, 5.55 + f * 3, 0, 0.32, '#dcdad3', g.mid) // boxes of air conditioning
  g.box(0, E, 4.62, 4.78, 0, 0.1, '#cbb9a8')
}
const lane = (cols: string) => (g: Front) => { const E = g.long; g.wall(0, E, 0, 4.7, plain('#b9a596')); flats(g, 0, E, 4.7, g.H > 24 ? 25.8 : g.H, g.H > 24 ? 7 : 5, cols, FLATS, { trim: '#cbb9a8', frame: '#d9d6cf' }) }
/** The back of the theatre: plain walls with the big door for the scenery. */
function back(g: Front) {
  const E = g.long, list: Win[] = E > 7.5 ? [{ m: E * 0.34, w: 2.6, y: 0.02, h: 3.2, door: DEEP, set: 0.2 }, { m: E * 0.8, w: 1.1, y: 0.02, h: 2.3, door: '#4a4a4c', set: 0.15 }] : []
  g.storey(0, E, 0, g.H, CREAM, [...list, ...Array.from({ length: Math.floor(E / 3) }, (_, i): Win => ({ m: ((i + 0.5) * E) / Math.floor(E / 3), w: 0.9, y: 6.6, h: 1.1, arch: 0.3, frame: '#6e5a48' }))]); g.box(0, E, 0, 0.9, 0, 0.06, '#b5a58c'); g.box(0, E, g.H - 0.25, g.H, 0, 0.14, '#cdb994')
}
function dome(t: Batch) {
  const n = 16, ring = (r: number, y: number) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2; return [C[0] + Math.cos(a) * r, y, C[1] - Math.sin(a) * r] }), skirt = (r0: number, y0: number, r1: number, y1: number, c: string) => { const p = ring(r0, y0), q = ring(r1, y1); for (let i = 0; i < n; i++) tiled(t, p[i], p[i + 1], q[i + 1], q[i], c) }
  turned(t, C[0], C[1], [[SLOPE, HALL - 2], [SLOPE, HALL + 0.5], [SLOPE + 0.5, HALL + 0.6], [SLOPE + 0.5, HALL + 0.75]], '#d8c6a6', n); skirt(SLOPE + 0.5, HALL + 0.7, 4.6, 19.6, ROOF)
  turned(t, C[0], C[1], [[4.5, 19.3], [4.5, 21], [4.9, 21.05], [4.9, 21.2]], '#d8c6a6', n); for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI * 2; turned(t, C[0] + Math.cos(a) * 4.35, C[1] - Math.sin(a) * 4.35, [[0.34, 19.9], [0.34, 20.7]], '#39434a', 6) }
  skirt(4.95, 21.15, 0.4, 23, ROOF); turned(t, C[0], C[1], [[0.4, 22.8], [0.4, 23.3], [0.12, 23.5], [0.05, 24.6]], '#54504a', 8)
}

export const CIRCO: House[] = [
  { name: 'Teatro Circo, entrance', s: 202, at: [17, -452], far: 12, side: FLATS.c, bare: false,
    fronts: [[[[4.68, -443.46], [14.14, -443.6], [26.93, -443.8], [29.74, -443.84]], villar], [[[4.27, -456.04], [4.68, -443.46]], lane('wWw')], [[[4.1, -461.47], [4.27, -456.04]], lane('w')]] },
  { name: 'Teatro Circo, hall', s: -1, at: [23, -480], far: 24, side: '#d8c6a6', bare: true,
    fronts: [[[[4.1, -485.68], [3.54, -484.6], [3.73, -476.64]], back], [[[3.73, -476.64], [8.16, -469.69]], back], [[[3.96, -467.15], [4.1, -461.47]], back]], roof: dome },
]
