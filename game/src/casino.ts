import { plain, type Front, type Win } from './fronts'
import { figure, letters, type House } from './parts'

/**
 * The front of the Real Casino on Calle Trapería (Pedro Cerdán, 1902): red marble below, two big windows of wood and iron where the members sit,
 * a door between rough pillars with a balcony on lions' heads, and five round windows above. Drawn after photographs from Wikimedia Commons.
 */
const S = plain('#d8d2c3'), LIGHT = '#e4dece', CARVE = '#cbc4b2', RED = '#8a5f55', DEEP = '#74504a', WOOD = '#7a4a2e', IRONS = '#25282a'
function front(g: Front) {
  const E = g.long, m = E / 2, side = (f: (s: (x: number) => number) => void) => { f(x => x); f(x => E - x) }
  const box = (s: (x: number) => number, a: number, b: number, y0: number, y1: number, d0: number, d1: number, c: string, t = g.body) => g.box(Math.min(s(a), s(b)), Math.max(s(a), s(b)), y0, y1, d0, d1, c, t)
  const bays: Win[] = []; side(s => { for (const x of [2.72, 5.12]) bays.push({ m: s(x), w: 2.24, y: 1.62, h: 4.3, frame: WOOD, many: 1, set: 0.35 }) })
  g.storey(0, E, 0, 7.5, S, [...bays, { m, w: 2.6, y: 0, h: 4.15, dark: true }])
  side(s => {
    // Red marble with small openings of the cellar
    box(s, 0, 6.3, 0, 1.46, 0, 0.16, RED); box(s, 0, 6.34, 1.46, 1.62, 0, 0.26, '#97695e'); box(s, -0.02, 1.5, 0, 1.95, 0, 0.3, RED); box(s, -0.02, 1.54, 1.95, 2.1, 0, 0.36, '#97695e'); box(s, 0, 1.44, 2.1, 2.5, 0, 0.2, LIGHT)
    for (const y of [0.62, 1.28]) box(s, 0.05, 1.45, y, y + 0.05, 0.3, 0.31, DEEP, g.fine); for (const x of [3, 4.7]) { box(s, x - 0.42, x + 0.42, 0.42, 0.88, 0.16, 0.17, '#1f1b1a', g.mid); box(s, x - 0.52, x + 0.52, 0.88, 0.98, 0.1, 0.24, DEEP, g.mid) }
    // The big window: carved wood above, an iron column in the middle, a rail in front
    box(s, 1.58, 6.26, 5.88, 6.62, -0.05, 0.14, WOOD); for (let i = 0; i < 9; i++) { g.oval(s(1.95 + i * 0.49), 6.25, 0.2, 0.22, 0.18, '#6a3f28', g.mid, 10, 0.25); g.oval(s(1.95 + i * 0.49), 6.25, 0.08, 0.09, 0.21, '#8f5a38', g.fine, 6) }
    for (const x of [1.6, 3.92, 6.24]) box(s, x - 0.09, x + 0.09, 1.62, 5.9, -0.34, -0.02, WOOD); for (const y of [1.62, 4.02, 4.86]) box(s, 1.6, 6.24, y, y + 0.13, -0.34, -0.1, WOOD, g.mid)
    for (const x of [2.18, 2.72, 3.28, 4.56, 5.12, 5.68]) g.ring(s(x), 0.5, 4.2, 0.34, 0.05, -0.2, '#8f5a38', 0.06, g.mid)
    g.column(s(3.92), 0.06, 1.62, 2.6, 0.2, IRONS, 0.85); g.column(s(3.92), 0.06, 2.6, 5.5, 0.125, IRONS); g.column(s(3.92), 0.06, 5.5, 5.88, 0.14, IRONS, 1.7); box(s, 1.5, 6.3, 2.62, 2.67, 0.3, 0.34, '#4b4038', g.mid)
    for (const x of [1.36, 6.42]) box(s, x - 0.16, x + 0.16, 5.3, 6.1, 0, 0.3, CARVE, g.mid)
    // Pillar at the end: a shell above, a garland on the wall
    box(s, 0, 1.45, 6.6, 7.5, 0, 0.22, CARVE); g.plate([...g.bow(s(0.72), 1.15, 6.72, 0.55, 8)].reverse(), 0.27, LIGHT, g.mid); g.oval(s(0.72), 5.2, 0.24, 0.42, 0.12, CARVE, g.mid, 12, 0.2); g.oval(s(0.72), 4.45, 0.1, 0.42, 0.1, CARVE, g.mid, 8, 0.2)
    // Pillars of the door
    for (let y = 0, i = 0; y < 4.85; y += 0.6, i++) box(s, 6.5, 7.72, y + 0.03, Math.min(4.9, y + 0.57), 0, i < 1 ? 0.5 : 0.42, i < 1 ? RED : LIGHT); box(s, 6.55, 7.67, 0, 4.9, 0, 0.34, CARVE)
    box(s, 6.42, 7.8, 4.9, 5.05, 0, 0.5, LIGHT); box(s, 6.48, 7.74, 5.05, 5.35, 0, 0.42, CARVE); box(s, 6.38, 7.84, 5.35, 5.5, 0, 0.56, LIGHT); box(s, 7.72, 7.95, 0, 4.3, 0, 0.12, CARVE)
    // A lion that carries the balcony
    const n = s(7.1); box(s, 6.75, 7.45, 6.1, 7.6, 0, 0.42, LIGHT); g.oval(n, 7.25, 0.42, 0.34, 0.86, CARVE, g.body, 14); g.oval(n, 6.8, 0.46, 0.5, 0.78, '#d3ccb9', g.body, 14, 0.16); g.oval(n, 6.74, 0.27, 0.32, 0.92, LIGHT, g.body, 12); g.oval(n, 6.6, 0.14, 0.12, 1.0, CARVE, g.mid, 8); for (const e of [-0.11, 0.11]) g.oval(n + e, 6.84, 0.04, 0.03, 0.94, '#6d6656', g.fine, 6); g.oval(n, 6.05, 0.2, 0.34, 0.4, CARVE, g.mid, 10, 0.2)
  })
  // The arch over the door with its round window, the bust, and the shield with the name
  g.plate([...g.bow(m, 3.1, 4.55, 1.95, 12)].reverse(), 0.06, CARVE); { const o = g.bow(m, 3.1, 4.55, 1.95, 14), i = g.bow(m, 2.4, 4.55, 1.5, 14), q = g.bow(m, 1.8, 4.6, 1.12, 14), r = g.bow(m, 1.45, 4.6, 0.92, 14); for (let j = 0; j < 14; j++) { g.plate([i[j], i[j + 1], o[j + 1], o[j]], 0.38, LIGHT, g.body, 0.32); g.plate([r[j], r[j + 1], q[j + 1], q[j]], 0.24, LIGHT, g.body, 0.2) } g.plate([...r].reverse(), 0.09, '#a8782f'); for (let j = 2; j < 14; j += 2) g.plate([[m - 0.02, 4.62], [m + 0.02, 4.62], [r[j][0] + 0.02, r[j][1]], [r[j][0] - 0.02, r[j][1]]], 0.1, '#4a3322', g.fine) }
  g.box(m - 1.5, m + 1.5, 4.15, 4.42, 0, 0.36, LIGHT); for (const x of [-1.1, -0.72, 0.72, 1.1]) g.oval(m + x, 4.62, 0.24, 0.2, 0.36, CARVE, g.mid, 9, 0.2); g.column(m, 0.26, 4.42, 4.85, 0.28, LIGHT, 0.7); g.column(m, 0.28, 4.85, 5.2, 0.17, LIGHT, 0.75); g.oval(m, 5.15, 0.26, 0.24, 0.24, CARVE, g.mid, 10, 0.2)
  g.box(m - 0.82, m + 0.82, 6.72, 7.24, 0.3, 0.62, LIGHT); g.oval(m, 7.35, 0.42, 0.24, 0.6, CARVE, g.mid, 12, 0.2); g.oval(m, 6.6, 0.34, 0.22, 0.58, CARVE, g.mid, 12, 0.2); for (const e of [-1.08, 1.08]) g.oval(m + e, 6.98, 0.26, 0.36, 0.46, CARVE, g.mid, 10, 0.2); letters(g, 'CASINO', m - 0.62, 6.86, 0.033, 0.64, '#57503f')
  // Glass doors standing open, and a warm hall behind them
  g.panel(m - 1.28, m + 1.28, 0, 4.12, -1.36, '#5d3f28', 0, g.body, 0.9); { const q = g.bow(m, 1.7, 2.55, 0.85, 10), r = g.bow(m, 2.1, 2.55, 1.05, 10); g.plate([[m - 0.85, 0.8], [m + 0.85, 0.8], ...[...q].reverse()], -1.34, '#b98a4c', g.mid); for (let j = 0; j < 10; j++) g.plate([q[j], q[j + 1], r[j + 1], r[j]], -1.31, '#a8752c', g.mid); for (const x of [-0.95, 0.95]) g.box(m + x - 0.1, m + x + 0.1, 0.8, 2.55, -1.35, -1.29, '#a8752c', g.mid); for (const x of [-0.56, -0.19, 0.19, 0.56]) g.box(m + x - 0.025, m + x + 0.025, 0.8, x * x > 0.1 ? 3.05 : 3.3, -1.34, -1.3, '#6b4423', g.fine); for (const y of [1.7, 2.5]) g.box(m - 0.85, m + 0.85, y, y + 0.05, -1.34, -1.3, '#6b4423', g.fine) } for (let i = 0; i < 5; i++) g.box(m - 1.2, m + 1.2, 0, 0.16 * (5 - i), -1.35, -0.35 - (4 - i) * 0.2, i % 2 ? '#d8cfbd' : '#cdc3b0', g.mid)
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) g.box(m + e * (1.24 - i * 0.012) - 0.02, m + e * (1.24 - i * 0.012) + 0.02, 0.05, 3.9, -0.95 + i * 0.22, -0.92 + i * 0.22, IRONS, g.mid)
  // Ledge and balcony
  g.box(0, E, 7.45, 7.7, -0.02, 0.36, CARVE); for (let i = 0; i < 46; i++) { const x = 0.2 + (i * (E - 0.4)) / 45; g.box(x - 0.09, x + 0.09, 7.52, 7.7, 0.36, 0.46, LIGHT, g.fine) } g.box(0, E, 7.7, 7.95, -0.02, 0.6, LIGHT)
  g.box(6.15, E - 6.15, 7.6, 7.78, 0, 1.08, CARVE); g.box(6, E - 6, 7.78, 8.05, 0, 1.24, LIGHT); g.box(6.1, E - 6.1, 8.05, 8.2, 1, 1.16, LIGHT); g.box(6.1, E - 6.1, 8.86, 9, 0.98, 1.18, LIGHT); for (let i = 0; i < 9; i++) { const x = 6.55 + (i * (E - 13.1)) / 8; g.oval(x, 8.53, 0.24, 0.3, 1.1, CARVE, g.mid, 10, 0.25); g.oval(x, 8.53, 0.1, 0.12, 1.12, LIGHT, g.fine, 6) } g.box(6.12, E - 6.12, 8.2, 8.86, 1.03, 1.08, '#b8b09d', g.mid)
  for (const x of [6.1, E - 6.35]) { g.box(x, x + 0.25, 8.05, 9, 0, 1.18, LIGHT) }
  // Upper floor
  const up = [3.75, 5.85, m, E - 5.85, E - 3.75], T = 12.3
  g.storey(0, E, 7.5, T, S, up.map((x, i) => ({ m: x, w: 1.36, y: i === 2 ? 8.05 : 8.75, h: i === 2 ? 3.4 : 2.7, arch: 0.68, frame: WOOD, many: 2, trim: LIGHT, wide: 0.26, deep: 0.14, set: 0.32 })))
  for (const x of up) { g.oval(x, 11.72, 0.26, 0.4, 0.34, CARVE, g.mid, 10, 0.2); g.box(x - 0.16, x + 0.16, 11.35, 12, 0, 0.3, LIGHT, g.mid); for (const e of [-0.75, 0.75]) g.oval(x + e, 11.85, 0.34, 0.16, 0.1, CARVE, g.mid, 9, 0.25) }
  side(s => {
    for (const x of [2.72, 4.8, 6.88]) { box(s, x - 0.2, x + 0.2, 7.95, 10.7, 0, 0.2, LIGHT); box(s, x - 0.3, x + 0.3, 10.7, 10.95, 0, 0.32, LIGHT) } box(s, 2.75, 6.1, 7.95, 8.12, 0, 0.3, LIGHT); box(s, 2.75, 6.1, 8.55, 8.68, 0, 0.3, LIGHT); for (let i = 0; i < 7; i++) g.oval(s(3 + i * 0.47), 8.34, 0.18, 0.17, 0.22, CARVE, g.mid, 8, 0.25)
    box(s, 0.05, 2.35, 7.95, 8.75, 0, 0.42, S.c); box(s, 0, 2.4, 8.75, 8.92, 0, 0.5, LIGHT); for (const x of [0.52, 1.88]) { box(s, x - 0.34, x + 0.34, 8.92, 11.5, 0, 0.26, LIGHT); box(s, x - 0.42, x + 0.42, 11.5, 11.85, 0, 0.38, CARVE) } for (const y of [9.4, 10, 10.6, 11.15]) g.oval(s(1.2), y, 0.2, 0.28, 0.14, CARVE, g.mid, 9, 0.22)
    box(s, 7.45, 8.05, 7.95, 9.35, 0, 0.42, LIGHT); figure(g, s(7.75), 9.35, 2, 0.24, '#dfd9c9'); g.column(s(7.75), 0.24, 11.28, 11.5, 0.17, LIGHT, 1.3); box(s, 7.45, 8.05, 11.5, 11.85, 0, 0.5, CARVE); box(s, 7.52, 7.98, 11.85, 12.05, 0, 0.36, LIGHT)
  })
  // Frieze, the great ledge, and the round gable above the middle
  g.box(0, E, T - 0.28, T - 0.1, -0.02, 0.24, CARVE); g.box(0, E, T - 0.1, T + 0.12, -0.02, 0.36, LIGHT); for (let i = 0; i < 40; i++) { const x = 0.25 + (i * (E - 0.5)) / 39; g.box(x - 0.1, x + 0.1, T + 0.12, T + 0.3, 0.1, 0.52, LIGHT, g.fine) } g.box(0, E, T + 0.12, T + 0.3, -0.02, 0.34, CARVE); g.box(0, E, T + 0.3, T + 0.58, -0.5, 0.78, LIGHT)
  g.box(0, E, T + 0.58, T + 1.15, -0.4, 0.08, S.c); g.box(0, E, T + 1.15, T + 1.28, -0.45, 0.18, LIGHT); for (const x of [1.2, E - 1.2]) g.box(x - 1.1, x + 1.1, T + 0.58, T + 1.4, -0.4, 0.22, LIGHT)
  const y = T + 1.28, w = 6.4, o = g.bow(m, w + 0.5, y, 1.5, 14), i = g.bow(m, w - 0.3, y, 1.15, 14); g.board([...g.bow(m, w, y, 1.32, 14)].reverse(), 0.02, S.c, 0.36); for (let j = 0; j < 14; j++) g.plate([i[j], i[j + 1], o[j + 1], o[j]], 0.26, LIGHT, g.body, 0.6)
  g.oval(m, y + 0.5, 0.42, 0.44, 0.12, CARVE, g.mid, 12, 0.2); g.box(m - 0.22, m + 0.22, y + 1.35, y + 1.8, -0.2, 0.24, LIGHT); g.back(0, E, 10, T + 0.4, -0.45, S.c)
}
export const CENTRE: House[] = [
  { name: 'Real Casino', s: 33, at: [-29, -183], far: 18, fit: true, bare: true, h: h => (h > 6 ? 10.3 : h), side: '#cbbda6', fronts: [[[[-57.9, -187.9], [-53.4, -169.9]], front]] },
]
