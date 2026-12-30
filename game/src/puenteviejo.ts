import { plain, stone, tileRing, type Front, type Win } from './fronts'
import type { P2 } from './granvia'
import { porch } from './nooks'
import { setBack } from './recess'
import { at, flats, letters, shopOf, shops, type House } from './parts'
import { L } from './textures'

/**
 * The houses at the southern end of Puente Viejo: the one with the shrine of the Virgen de los Peligros, built like a small temple,
 * and the yellow one with its corner tower above the river. Described by eye on photographs, sizes from the land registry. See FACTS.md.
 */
const CREAM = '#e2d5b4', GREY = '#cfcac4', LILAC = '#ddd0ca', GROOVE = '#a8938c', IRON = '#2a2c2f'

/** The temple front with the Virgin, m: its middle. */
function shrine(g: Front, m: number) {
  const D = 1.15, BASE = 3.05, CAP = 11.05, B = '#d9d2c2'
  // The foot projects 15 cm in front of the solid stone. Only the exposed
  // rim is horizontal; a full slab would put a second floor inside the block.
  const foot = '#c9c0ae', face = D + 0.45, lip = D + 0.6
  g.box(m - 5, m + 5, 0, BASE - 0.2, 0, face, B, g.body, L.stone)
  g.box(m - 5.15, m + 5.15, BASE - 0.2, BASE, 0, lip, '#e4ddcd')
  g.panel(m - 5.1, m + 5.1, 0, 0.45, lip, foot, L.stone)
  g.flat(m - 5.1, m + 5.1, 0.45, face, lip, foot, false, g.body, L.stone)
  for (const k of [-1, 1] as const) {
    const edge = m + k * 5.1
    g.end(edge, 0, 0.45, 0, lip, foot, k, g.body, L.stone)
    g.flat(Math.min(edge, m + k * 5), Math.max(edge, m + k * 5), 0.45, 0, face, foot, false, g.body, L.stone)
  }
  for (let y = 0.95; y < BASE - 0.3; y += 0.5) g.panel(m - 5, m + 5, y, y + 0.025, D + 0.455, '#b3aa98', L.plain, g.fine)
  g.wall(m - 4.7, m + 4.7, BASE, 13, plain('#d6cebd'), [], 0.12)
  for (const k of [-1, 1]) {
    for (const [o, r] of [[4.2, 0.48], [2.25, 0.48]]) { // Ionic columns
      const x = m + k * o; g.box(x - 0.62, x + 0.62, BASE, BASE + 0.2, D - 0.65, D + 0.55, '#ddd4bf'); g.column(x, D - 0.05, BASE + 0.2, BASE + 0.42, r * 1.2, CREAM, 0.92); g.column(x, D - 0.05, BASE + 0.42, CAP - 0.85, r, CREAM, 0.86); g.column(x, D - 0.05, CAP - 0.95, CAP - 0.85, r * 0.98, '#cdbf9c', 1); g.column(x, D - 0.05, CAP - 0.85, CAP - 0.3, r * 0.86, '#d9ccab', 1.08)
      g.box(x - 0.66, x + 0.66, CAP - 0.3, CAP, D - 0.65, D + 0.55, '#d6caad'); for (const s of [-1, 1]) { g.oval(x + s * 0.5, CAP - 0.4, 0.23, 0.23, D + 0.57, '#d9ccab', g.mid, 10); g.oval(x + s * 0.5, CAP - 0.4, 0.11, 0.11, D + 0.585, '#a89a7c', g.fine, 8) }
    }
    // Between the columns: a painted relief with an oval hole, and a barred window below
    const x = m + k * 3.22; g.box(x - 0.55, x + 0.55, 5.55, 10.4, 0.12, 0.22, '#dcd2b8'); g.panel(x - 0.38, x + 0.38, 5.75, 10.2, 0.225, '#a08a74', L.plain, g.body); g.oval(x, 9.3, 0.26, 0.42, 0.235, '#2f3a44', g.mid, 14); for (let i = 0; i < 9; i++) g.oval(x + ((i * 7) % 5 - 2) * 0.1, 6.2 + i * 0.28, 0.16, 0.2, 0.232, i % 2 ? '#b49c84' : '#8c7763', g.fine, 7, 0.2)
    g.panel(x - 0.5, x + 0.5, 3.35, 5.3, 0.13, '#38424b', L.plain, g.body); g.rail(x - 0.5, x + 0.5, 3.35, 5.3, 0.3, { k: 0, c: IRON }); g.box(x - 0.6, x + 0.6, 5.3, 5.5, 0.12, 0.34, GREY)
  }
  // The middle: frames in steps, the arch, blue glass with the Virgin and Child
  for (const [w, d, c, top] of [[1.62, 0.5, GREY, 10.95], [1.42, 0.6, '#e4dac0', 10.75], [1.2, 0.68, '#d3ccc2', 10.45]] as const) { g.box(m - w, m + w, BASE + 0.9, top, 0.12, d, c) }
  g.plate([[m - 0.92, 6.1], [m + 0.92, 6.1], ...g.bow(m, 1.84, 8.95, 0.92, 12).reverse()], 0.7, '#6b3a24', g.body); g.plate([[m - 0.8, 6.22], [m + 0.8, 6.22], ...g.bow(m, 1.6, 8.95, 0.8, 12).reverse()], 0.715, '#3f86b6', g.body); g.ring(m, 1.84, 8.95, 0.92, 0.16, 0.76, '#e9dfc6', 0.06); g.ring(m, 2.2, 8.95, 1.1, 0.1, 0.73, '#c9bfae', 0.04)
  g.plate([[m - 0.48, 6.75], [m + 0.48, 6.75], [m + 0.24, 8.25], [m - 0.24, 8.25]], 0.73, '#2f6ea6', g.mid); g.oval(m, 8.1, 0.3, 0.42, 0.737, '#dfe4e6', g.mid, 12); g.oval(m, 8.62, 0.14, 0.18, 0.742, '#e9c9ae', g.mid, 12); g.plate([[m - 0.19, 8.8], [m + 0.19, 8.8], [m + 0.26, 9.1], [m + 0.09, 8.96], [m, 9.16], [m - 0.09, 8.96], [m - 0.26, 9.1]], 0.745, '#e2b64a', g.mid)
  g.oval(m + 0.3, 8.05, 0.15, 0.26, 0.746, '#f0e8da', g.mid, 10); g.oval(m + 0.32, 8.36, 0.09, 0.11, 0.75, '#e9c9ae', g.mid, 10); for (const k of [-1, 1]) for (let i = 0; i < 6; i++) g.oval(m + k * (0.42 + (i % 3) * 0.12), 7.15 + Math.floor(i / 3) * 0.22 + (i % 2) * 0.1, 0.12, 0.11, 0.75, '#f4f3ee', g.fine, 8); g.box(m - 0.62, m + 0.62, 6.3, 6.62, 0.715, 0.76, '#ece6d8', g.mid)
  // Red balusters below the glass, and a marble plaque between two small pillars
  g.panel(m - 0.95, m + 0.95, 5.2, 6.02, 0.69, '#2e211b', L.plain, g.body); for (let i = 0; i < 6; i++) g.column(m - 0.78 + i * 0.312, 0.74, 5.25, 5.92, 0.1, '#7c3a26', 0.6); g.box(m - 1, m + 1, 5.95, 6.08, 0.6, 0.86, '#6b3323', g.mid); g.box(m - 1.05, m + 1.05, 5.05, 5.22, 0.6, 0.86, '#e4dac0', g.mid)
  g.box(m - 1.75, m + 1.75, 4.45, 4.68, 0.12, 1.05, '#ddd5c4'); g.panel(m - 1.1, m + 1.1, BASE + 0.15, 4.42, 0.72, '#97a0a8'); for (const k of [-1, 1]) { g.box(m + k * 1.42 - 0.3, m + k * 1.42 + 0.3, BASE, 4.45, 0.12, 0.95, '#d8d0be'); g.panel(m + k * 1.42 - 0.17, m + k * 1.42 + 0.17, BASE + 0.25, 4.25, 0.955, '#a3abb1', L.plain, g.mid) }
  for (let i = 0; i < 16; i++) g.oval(m - 1.3 + g.dice() * 2.6, BASE + 0.12 + g.dice() * 0.25, 0.08, 0.08, D + 0.35 + g.dice() * 0.2, ['#c8283a', '#e8e4da', '#4f7f3a', '#d9608c'][i % 4], g.fine, 6)
  // Beam with the motto, teeth, cornice and gable
  g.box(m - 4.95, m + 4.95, CAP, CAP + 0.42, 0, D + 0.42, GREY); g.box(m - 4.8, m + 4.8, CAP + 0.42, CAP + 1.2, 0, D + 0.34, '#eee5cb'); g.box(m - 5, m + 5, CAP + 1.2, CAP + 1.32, 0, D + 0.5, GREY); for (let s = m - 4.85; s < m + 4.9; s += 0.27) g.box(s, s + 0.14, CAP + 1.32, CAP + 1.52, 0, D + 0.62, '#dcd5c5', g.mid)
  g.box(m - 5.45, m + 5.45, CAP + 1.52, CAP + 1.78, -0.1, D + 1, '#d4cec6'); { const T = 'SALUS IN PERICULIS', u = 0.055; letters(g, T, m - ([...T].reduce((n, c) => n + (c === ' ' ? 3.4 : 6.5), 0) - 1.5) * u / 2, CAP + 0.61, u, D + 0.35, '#6b6458') }
  const Y = CAP + 1.78, P = Y + 2.35; g.board([[m - 5.2, Y], [m + 5.2, Y], [m, P - 0.15]], D + 0.3, '#ded2b4', D + 0.4); g.plate([[m - 3, Y + 0.12], [m + 3, Y + 0.12], [m, Y + 1.5]], D + 0.32, '#b7a184', g.mid); g.oval(m, Y + 0.62, 0.42, 0.46, D + 0.34, '#d2a45e', g.mid, 14); g.oval(m, Y + 0.55, 0.22, 0.3, D + 0.35, '#5a3d28', g.fine, 10)
  for (const k of [-1, 1]) for (const [o, d, c, h] of [[0, 1, '#d4cec6', 0.26], [0.26, 1.12, '#e0dbd2', 0.12]] as const) { const p: P2[] = [[m + k * 5.55, Y + o - 0.02], [m + k * 5.55, Y + o + h], [m, P + o + h], [m, P + o]]; g.board(k > 0 ? p : [p[1], p[0], p[3], p[2]], D + d, c, D + d + 0.2) }
  g.box(m - 0.75, m + 0.75, P + 0.2, P + 0.85, -0.2, D + 0.75, '#e2dccf'); g.box(m - 0.07, m + 0.07, P + 0.85, P + 2.9, D + 0.2, D + 0.34, '#8a7338'); g.box(m - 0.68, m + 0.68, P + 2.12, P + 2.26, D + 0.2, D + 0.34, '#8a7338')
}

const FLOOR = [3.2, 6.75, 10.1], TOP = 13.1
/** Ornament that carries a balcony: two consoles and a carved band. */
const consoles = (g: Front, m: number, y: number, w = 0.75) => { g.box(m - w - 0.1, m + w + 0.1, y - 0.62, y - 0.44, 0, 0.32, '#e6dcd2', g.mid); for (const k of [-1, 1]) { g.box(m + k * w - 0.12, m + k * w + 0.12, y - 1.05, y - 0.2, 0, 0.26, '#d9cdc2', g.mid); g.box(m + k * w - 0.1, m + k * w + 0.1, y - 0.55, y - 0.14, 0, 0.55, '#d9cdc2', g.mid) } for (let i = -2; i < 3; i++) g.oval(m + i * 0.24, y - 0.34, 0.11, 0.13, 0.2, '#e6dcd2', g.fine, 7, 0.25) }
/** Walls of the house: smooth with dark joints, three floors above a base with arched windows. */
function lilac(g: Front, a: number, b: number, axes: number[], bay = -1, gate = -1) {
  const P = plain(LILAC), base: Win[] = [], up: Win[][] = [[], [], []]
  axes.forEach((m, i) => {
    base.push(i === gate ? { m, w: 1.25, y: 0.02, h: 2.45, arch: 0.62, set: 0.35, door: '#5b6770', trim: '#e3d8d0' } : { m, w: 1.7, y: 0.75, h: 1.85, arch: 0.85, set: 0.3, frame: '#5f7480', clear: true, grille: true, bars: '#4a5a64', trim: '#e3d8d0' })
    for (const f of [0, 1, 2]) if (i !== bay || f === 0) up[f].push({ m, w: 1.2, y: FLOOR[f] + 0.15, h: 2.55, set: 0.3, frame: '#7d8488', trim: '#e6dcd4', wide: 0.16, rail: f === 2 ? 0.55 : 0.8, long: 1.75, bars: '#3a3d40', slab: '#ddd2c6' })
  })
  g.storey(a, b, 0, FLOOR[0], P, base); g.storey(a, b, FLOOR[0], FLOOR[1], P, up[0]); g.storey(a, b, FLOOR[1], FLOOR[2], P, up[1]); g.storey(a, b, FLOOR[2], TOP, P, up[2]); g.box(a, b, 0, 0.7, -0.02, 0.06, '#cfc1ba', g.body, L.stone); g.box(a, b, FLOOR[0] - 0.12, FLOOR[0] + 0.05, -0.02, 0.14, '#e3d8d0')
  // Joints between the windows
  const free = [a, ...axes.flatMap(m => [m - 0.85, m + 0.85]), b]; for (let i = 0; i < free.length; i += 2) if (free[i + 1] - free[i] > 0.2) for (let y = FLOOR[0] + 0.6; y < TOP - 0.8; y += 0.62) g.panel(free[i], free[i + 1], y, y + 0.045, 0.008, GROOVE, L.plain, g.mid)
  axes.forEach((m, i) => { if (i === bay) return; consoles(g, m, FLOOR[2] + 0.1); consoles(g, m, FLOOR[1] + 0.1); g.box(m - 0.86, m + 0.86, TOP - 0.35, TOP - 0.2, 0, 0.16, '#e6dcd4', g.mid) })
  if (bay >= 0) { // a bay of glass with arches over two floors
    const m = axes[bay], y = FLOOR[1] - 0.15, w = 1.75; g.box(m - w - 0.1, m + w + 0.1, y - 0.3, y, 0, 1.05, '#e6dcd2'); for (const k of [-1, 1]) g.box(m + k * 1.2 - 0.15, m + k * 1.2 + 0.15, y - 0.95, y - 0.3, 0, 0.7, '#d9cdc2')
    for (const [q, top] of [[y, FLOOR[2] - 0.35], [FLOOR[2] - 0.1, TOP - 0.55]]) { g.box(m - w, m + w, q, q + 0.95, 0, 0.95, '#e6dcd2'); g.box(m - w, m + w, top, top + 0.28, 0, 1.02, '#e6dcd2'); g.panel(m - w, m + w, q + 0.95, top, 0.12, '#5c6a72'); for (let i = 0; i < 4; i++) { const s = m - w + 0.1 + (i * (w * 2 - 0.2)) / 3; g.box(s - 0.11, s + 0.11, q + 0.95, top, 0.74, 0.95, '#e6dcd2', g.body) } for (let i = 0; i < 3; i++) { const s = m - w + 0.1 + ((i + 0.5) * (w * 2 - 0.2)) / 3; g.glass(s - 0.45, s + 0.45, q + 0.95, top, 0.84, '#8c9498', 1, true); g.ring(s, 0.9, top - 0.45, 0.42, 0.12, 0.9, '#e6dcd2', 0.06); g.box(s - 0.4, s + 0.4, q + 0.25, q + 0.72, 0.95, 0.99, '#d6c9be', g.mid) } g.end(m - w, q + 0.95, top, 0.1, 0.9, '#8d999f', -1); g.end(m + w, q + 0.95, top, 0.1, 0.9, '#8d999f', 1) }
  }
  crown(g, a, b)
}
/** Cornice on small consoles with a balustrade above it. */
function crown(g: Front, a: number, b: number) {
  g.box(a, b, TOP - 0.15, TOP + 0.1, -0.02, 0.2, '#e3d8d0'); g.panel(a, b, TOP + 0.1, TOP + 0.5, 0.06, '#8b6f68', L.plain, g.body); for (let s = a + 0.3; s < b; s += 0.92) g.box(s - 0.14, s + 0.14, TOP + 0.08, TOP + 0.52, 0, 0.5, '#d9cdc2', g.mid)
  g.box(a, b, TOP + 0.5, TOP + 0.72, -0.3, 0.72, '#e6dcd2'); g.rail(a, b, TOP + 0.82, TOP + 1.55, 0.12, { k: 3, c: '#e6d6c8' }); g.box(a, b, TOP + 0.72, TOP + 0.84, -0.12, 0.28, '#e3d6ca'); g.box(a, b, TOP + 1.55, TOP + 1.68, -0.14, 0.3, '#ece2d6')
  const n = Math.max(1, Math.round((b - a) / 3.3)); for (let i = 0; i <= n; i++) { const s = Math.min(b - 0.2, Math.max(a + 0.2, a + ((b - a) * i) / n)); g.box(s - 0.2, s + 0.2, TOP + 0.72, TOP + 1.7, -0.12, 0.3, '#ece2d6'); g.vase(s, TOP + 1.7, 0.17, 0.09, '#dcd0c2') }
}
function river(g: Front) { shrine(g, 5.25); lilac(g, 10.4, g.long, [12.2, 15.6, 18.7, 22, 24.7], 1, 3); g.wall(0, 0.6, 0, TOP, plain(LILAC)) }

/** The modern neighbour with bays of grey metal. */
const metal = (g: Front) => { const E = g.long, n = Math.max(1, Math.round(E / 7.5)); shops(g, 0, E, 3.6, Array.from({ length: Math.max(2, Math.round(E / 4.6)) }, (_, i) => shopOf([12, 27, 5, 16][i % 4], 3 + i)), stone('#cdbb9c'), '#cdbb9c'); flats(g, 0, E, 3.6, 13.4, 3, 'wgw'.repeat(n).slice(0, n * 3), plain('#dccbaa'), { trim: '#8e9296', frame: '#7e858a', glazed: '#6d7378', slab: '#cfc2a8' }); g.parapet(0, E, 13.4, 0.75, '#dccbaa') }

// ---------------------------------------------------------------- the yellow house

const YELLOW = '#fbcf60', FRAME = '#f1ece0', EAVES = 12.75
/** A tall window with a white frame, a crown of stucco and a small balustrade. */
function whiteFrame(g: Front, m: number, y: number, h: number, w: number, crowned: boolean) {
  for (const k of [-1, 1]) g.box(m + k * (w / 2 + 0.11) - 0.11, m + k * (w / 2 + 0.11) + 0.11, y - 0.05, y + h, 0, 0.1, FRAME, g.body); g.box(m - w / 2 - 0.24, m + w / 2 + 0.24, y + h, y + h + 0.24, 0, 0.13, FRAME, g.body)
  if (crowned) { for (const [o, r, u] of [[0, 0.3, 0.26], [-0.42, 0.22, 0.14], [0.42, 0.22, 0.14]]) g.oval(m + o, y + h + 0.32, r, u, 0.12, FRAME, g.mid, 9, 0.12); g.box(m - w / 2 - 0.3, m + w / 2 + 0.3, y + h + 0.2, y + h + 0.28, 0, 0.2, FRAME, g.mid) }
  g.box(m - w / 2 - 0.22, m + w / 2 + 0.22, y - 0.12, y, 0, 0.42, FRAME, g.mid); g.box(m - w / 2 - 0.22, m + w / 2 + 0.22, y + 0.72, y + 0.82, 0.2, 0.44, FRAME, g.mid); g.rail(m - w / 2 - 0.18, m + w / 2 + 0.18, y, y + 0.74, 0.34, { k: 3, c: FRAME }, 0.05); for (const k of [-1, 1]) g.box(m + k * (w / 2 + 0.14) - 0.09, m + k * (w / 2 + 0.14) + 0.09, y, y + 0.82, 0.2, 0.44, FRAME, g.mid)
}
function yellowWall(g: Front, a: number, b: number, axes: number[]) {
  const P = plain(YELLOW), Y = [4.15, 8.35]
  g.storey(a, b, 0, Y[0], P, axes.flatMap((m): Win[] => [{ m, w: 1.75, y: 1.45, h: 2.05, set: 0.35, frame: '#3b3530', clear: true, many: 2 }, { m, w: 1.75, y: 0.25, h: 0.55, set: 0.3, frame: '#3b3530', clear: true }])); g.storey(a, b, Y[0], Y[1], P, axes.map((m): Win => ({ m, w: 1.15, y: Y[0] + 0.7, h: 2.5, set: 0.3, frame: '#6b4634' }))); g.storey(a, b, Y[1], EAVES - 0.3, P, axes.map((m): Win => ({ m, w: 1.15, y: Y[1] + 0.7, h: 2.5, set: 0.3, frame: '#6b4634' })))
  for (const m of axes) { whiteFrame(g, m, 1.45, 2.05, 1.75, false); for (const [p, q, u, v] of [[-1.05, 1.05, 0.05, 0.25], [-1.05, 1.05, 0.8, 1.05], [-1.05, -0.87, 0.05, 1.05], [0.87, 1.05, 0.05, 1.05]]) g.box(m + p, m + q, u, v, 0, 0.09, FRAME, g.mid); whiteFrame(g, m, Y[0] + 0.7, 2.5, 1.15, true); whiteFrame(g, m, Y[1] + 0.7, 2.5, 1.15, true) }
  g.box(a, b, Y[0] - 0.12, Y[0] + 0.12, -0.02, 0.1, FRAME, g.body); g.box(a, b, Y[1] - 0.06, Y[1] + 0.03, -0.02, 0.05, '#ecc658', g.mid); g.box(a, b, EAVES - 0.35, EAVES - 0.12, -0.02, 0.26, FRAME); g.box(a, b, EAVES - 0.12, EAVES + 0.08, -0.1, 0.55, FRAME)
}
/** Towards the river: seven windows on every floor. */
const yellowRiver = (g: Front) => yellowWall(g, 0, g.long, [...at(7, 0.4, g.long - 5.4), g.long - 2.4])
/** Along the street: yellow at the corner, a strip of blue glass, then stone with dark balconies. */
function yellowStreet(g: Front) {
  const E = g.long; yellowWall(g, 0, 14.6, [2.4, 7.4, 11.9]); g.wall(14.6, 17.4, 0, EAVES, plain(YELLOW)); for (let y = 3.9; y < 12; y += 1.62) g.panel(14.85, 17.15, y, y + 1.56, 0.05, y > 9 ? '#4f86c4' : '#3a6aa6'); g.panel(14.75, 17.25, 3.8, 12, 0.04, '#26323c')
  const S = stone('#d9c6a4'), a = 17.4; shops(g, a, E - 6.5, 3.9, [shopOf(27, 5), shopOf(16, 9), shopOf(5, 2), shopOf(12, 7), shopOf(24, 1), shopOf(18, 8)], S, '#cbb896'); g.panel(E - 6.5, E, 0, 3.7, -2.5, '#6b6052', L.plain, g.body, 0.7); g.box(E - 0.6, E - 0.1, 0, 3.8, -0.5, 0, '#d8d2c4'); g.box(E - 6.5, E, 3.6, 3.9, -2.5, 0.05, '#cbb896')
  // Close the sides of the covered entrance, not its opening onto the pavement.
  g.end(E - 6.5, 0, 3.6, -2.5, 0, '#cbb896', 1, g.body); g.end(E, 0, 3.6, -2.5, 0, '#cbb896', -1, g.body)
  flats(g, a, E, 3.9, EAVES - 0.35, 3, 'bbWWbbWWbb', S, { trim: '#d9c6a4', bars: '#24282f', frame: '#3b3632', slab: '#eee9de', reach: 0.8 }); g.box(a, E, EAVES - 0.35, EAVES - 0.1, -0.02, 0.24, '#e6d8b4'); g.box(a, E, EAVES - 0.1, EAVES + 0.08, -0.1, 0.5, '#e9dcbc')
}
const CORNER: P2 = [-256.4, 142.45], EN: P2 = [0.909, 0.416], EW: P2 = [0.352, 0.936]
/** The tower over the corner: a room with a window on each side, and a white balustrade. */
function lookout(f: (p: P2[], high?: number) => Front) {
  const p = (u: number, v: number): P2 => [CORNER[0] + EN[0] * u + EW[0] * v, CORNER[1] + EN[1] * u + EW[1] * v], c = [p(5, 0.1), p(0.1, 0.1), p(0.1, 5), p(5, 5)], H = EAVES + 4.3
  c.forEach((q, i) => {
    const g = f([q, c[(i + 1) % 4]], H), E = g.long, m = E / 2; g.storey(0, E, EAVES - 0.1, H, plain(YELLOW), [{ m, w: 1.05, y: EAVES + 0.75, h: 2.3, set: 0.3, frame: '#6b4634' }]); whiteFrame(g, m, EAVES + 0.75, 2.3, 1.05, true); g.box(0, 0.35, EAVES, H - 0.3, 0, 0.08, '#eec95a', g.mid); g.box(E - 0.35, E, EAVES, H - 0.3, 0, 0.08, '#eec95a', g.mid)
    g.box(-0.02, E + 0.02, H - 0.4, H - 0.18, -0.02, 0.3, FRAME); g.box(-0.02, E + 0.02, H - 0.18, H, -0.4, 0.6, FRAME); g.box(0, E, H, H + 0.14, 0.12, 0.42, FRAME); g.rail(0, E, H + 0.14, H + 0.85, 0.27, { k: 3, c: FRAME }); g.box(0, E, H + 0.85, H + 0.98, 0.12, 0.42, FRAME); for (const s of [0.02, m, E - 0.02]) g.box(s - 0.17, s + 0.17, H, H + 1, 0.1, 0.44, FRAME, g.mid)
  })
}

export const PUENTE: House[] = [
  { name: 'house with the shrine of the Virgen de los Peligros', s: 244, at: [-278, 158], far: 14, h: h => (h > 9 ? TOP + 0.5 : h), fit: true, side: '#cdbfb8', bare: true,
    fronts: [[[[-266.5, 150], [-292, 155.3]], river], [[[-264.3, 159.4], [-266.5, 150]], g => lilac(g, 0, g.long, [1.75, 4.6, 7.4])], [[[-292, 155.3], [-291.7, 160.6]], g => lilac(g, 0, g.long, [1.5, 3.8])]] },
  { name: 'metal bays behind the shrine', s: 139, at: [-269, 167], far: 12, h: h => (h > 9 ? 13.4 : h), side: '#d2c4a8', fronts: [[[[-261, 174.2], [-264.3, 159.4]], metal], [[[-279, 175.7], [-261, 174.2]], metal]] },
  { name: 'yellow house at Puente Viejo', footprint: (r, l) => porch(1, 2.5, n => [n - 6.5, n])(setBack(0, [1], 0.8)(r, l), l), s: 173, at: [-236, 168], far: 14, h: () => EAVES, side: '#efcb60', bare: true,
    fronts: [[[[-219.5, 162.8], [-230.6, 154.6], [-244.5, 147.7], [-256.3, 142.3]], yellowRiver], [[[-256.5, 142.4], [-238.7, 190.7]], yellowStreet], [[[-238.7, 190.7], [-219.2, 187.1]], g => { flats(g, 0, g.long, 3.9, EAVES - 0.35, 3, 'bwwb', stone('#d9c6a4'), { trim: '#d9c6a4', bars: '#24282f', frame: '#3b3632', slab: '#eee9de' }); shops(g, 0, g.long, 3.9, [shopOf(14, 2), shopOf(11, 5), shopOf(2, 9)], stone('#d9c6a4'), '#cbb896'); g.box(0, g.long, EAVES - 0.35, EAVES + 0.08, -0.1, 0.4, '#e9dcbc') }]],
    loose: f => {
      lookout(f)
      // Dormers in the roof, pink with small gables
      const g = f([[-219.5, 162.8], [-230.6, 154.6], [-244.5, 147.7], [-256.3, 142.3]], EAVES), E = g.long
      for (const m of at(7, 0.4, E - 5.4)) { g.box(m - 0.75, m + 0.75, EAVES + 0.1, EAVES + 1.75, -2.6, -0.55, '#d98a78'); g.panel(m - 0.45, m + 0.45, EAVES + 0.45, EAVES + 1.6, -0.54, '#3b2f2a', L.plain, g.mid); g.board([[m - 0.95, EAVES + 1.72], [m + 0.95, EAVES + 1.72], [m, EAVES + 2.35]], -0.4, '#c96f4c', 2.2, L.plain) }
    },
    roof: (t, c) => tileRing(t, [c(-219.5, 162.8), c(-230.6, 154.6), c(-244.5, 147.7), c(-256.3, 142.3), c(-238.7, 190.7), c(-219.2, 187.1)], EAVES + 0.05, 0.62, 5.2, 2.5, '#c8714a') },
]
