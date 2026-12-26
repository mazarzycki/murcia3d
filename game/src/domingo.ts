import type { Batch } from './chunk'
import { brick, plain, stone, tileRing, type Front, type Win } from './fronts'
import { colour as tone, type P2 } from './granvia'
import { at, bowl, flats, gable, IRON, pyramid, shopOf, shops, tiled, turned, type House } from './parts'
import { L } from './textures'

/**
 * The real houses around Plaza de Santo Domingo and Plaza de Julián Romea, and the first ones of Calle Trapería.
 * Outlines come from the land registry. Heights, windows and colours were measured and described by eye on photographs from Wikimedia
 * Commons. No photograph is used in the game. See FACTS.md.
 */
type Axis = { m: number; k?: string }

// ---------------------------------------------------------------- Santo Domingo: two towers, the red house beside them, the arch, the west front

const BR = brick('#cdb495'), CARVED = '#c4ab8a', GOLDEN = stone('#d0ab80'), LV = [5.6, 10.1, 14.8, 19.4, 23.8]
const bands = (g: Front, a: number, b: number, from = 0) => {
  for (const [y, h, d] of [[LV[0], 0.3, 0.22], [LV[1], 0.3, 0.3], [LV[3], 0.3, 0.3]]) if (y >= from) { g.box(a, b, y - h / 2, y + h / 2, -0.02, d, CARVED); g.box(a, b, y - h / 2 - 0.16, y - h / 2, -0.02, d * 0.5, CARVED, g.mid) }
  if (LV[2] >= from) { g.box(a, b, LV[2] - 0.75, LV[2] - 0.55, -0.02, 0.12, CARVED, g.mid); g.box(a, b, LV[2] - 0.25, LV[2], -0.02, 0.35, CARVED); g.box(a, b, LV[2], LV[2] + 0.22, -0.02, 0.6, CARVED) }
}
const posts = (g: Front, a: number, b: number, y0: number, y1: number, wide = 0.55) => { for (const [p, q] of [[a, a + wide], [b - wide, b]]) { g.box(p, q, y0 + 0.15, y1 - 0.15, 0, 0.13, BR.c, g.body, 20); g.box(p - 0.03, q + 0.03, y1 - 0.5, y1 - 0.32, 0, 0.19, CARVED, g.mid) } }
/** One side of a tower. full: from the ground, otherwise only what looks over the roof. */
const tower = (kind: 'door' | 'front' | 'top') => (g: Front) => {
  const E = g.long, m = E / 2, D = '#4b3527'
  if (kind !== 'top') {
    g.storey(0, E, 0, LV[0], GOLDEN, [{ m: kind === 'door' ? 1.1 : m, w: 0.7, y: 3.1, h: 0.95, grille: true, frame: '#3a332c', set: 0.3 }, ...(kind === 'door' ? [{ m: m + 0.3, w: 1.35, y: 0, h: 2.75, arch: 0.62, door: '#6b4a30', trim: '#b9966c', wide: 0.3, deep: 0.05, set: 0.35 } as Win] : [])])
    g.box(0, E, 0, 0.7, 0, 0.12, '#b79a78', g.body, 17)
    const tall = kind === 'front'
    g.storey(0, E, LV[0], LV[1], BR, [{ m, w: tall ? 1.35 : 0.95, y: LV[0] + (tall ? 0.35 : 1), h: tall ? 2.65 : 1.25, frame: D, leaf: tall ? '#6f4a34' : undefined, trim: BR.c, wide: 0.2, deep: 0.05 }])
    g.storey(0, E, LV[1], LV[2], BR, [{ m, w: tall ? 1.35 : 0.9, y: LV[1] + (tall ? 0.4 : 1), h: tall ? 2 : 1, frame: D, trim: BR.c, wide: 0.2, deep: 0.05 }])
    for (const y of [LV[0], LV[1]]) { posts(g, 0, E, y, y + 4.5, 0.6); posts(g, m - 1.45, m + 1.45, y, y + 3.45, 0.32); g.ring(m, 2.9, y + 3.35, 0.42, 0.24, 0.32, CARVED, 0.3, g.body); g.box(m - 1.6, m + 1.6, y + 3.12, y + 3.35, 0, 0.26, CARVED) }
    bands(g, 0, E)
  } else { g.wall(0, E, LV[2] - 1, LV[2] + 0.1, BR); bands(g, 0, E, 14) }
  for (const [y, z, h] of [[LV[2] + 0.2, LV[3], 2.3], [LV[3], LV[4], 2.35]]) {
    g.storey(0, E, y, z, BR, [{ m, w: 1.3, y: y + 0.85, h, arch: 0.65, dark: true, trim: BR.c, wide: 0.22, deep: 0.07 }])
    g.box(0, E, y, y + 0.3, 0, 0.18, CARVED, g.mid); posts(g, 0, E, y + 0.2, z, 0.5); posts(g, m - 1.35, m + 1.35, y + 0.2, z, 0.26)
  }
  if (kind !== 'top') { g.column(m, -0.55, LV[3] + 1.75, LV[3] + 2.35, 0.36, '#6c6a4c', 0.62); g.column(m, -0.55, LV[3] + 2.35, LV[3] + 2.55, 0.22, '#6c6a4c', 0.5); g.box(m - 0.65, m + 0.65, LV[3] + 2.6, LV[3] + 2.72, -0.6, -0.5, '#54402e') } // the bell
  g.box(0, E, LV[4] - 0.55, LV[4] - 0.3, -0.02, 0.25, CARVED); g.box(0, E, LV[4] - 0.3, LV[4], -0.02, 0.62, CARVED)
}
function chapel(g: Front) { // between the towers
  const E = g.long, m = E / 2, D = '#6f4a34', x = [m - 2.75, m, m + 2.75], top = 16.1
  g.storey(0, E, 0, LV[0], GOLDEN, [{ m: m + 0.4, w: 0.7, y: 2.1, h: 0.95, grille: true, frame: '#3a332c', set: 0.3 }]); g.box(m - 0.6, m + 1.4, 3.55, 4.6, 0, 0.08, '#d9d3c6'); g.box(m - 0.68, m + 1.48, 3.47, 4.68, 0, 0.05, '#a78a68', g.mid)
  g.box(0, E, 0, 0.7, 0, 0.1, '#b79a78', g.body, 17)
  g.storey(0, E, LV[0], LV[1], BR, x.map((q, i) => ({ m: q, w: 1.05, y: LV[0] + 0.35, h: 2.6, frame: '#4b3527', leaf: i === 1 ? undefined : D, grille: i === 1, trim: BR.c, wide: 0.16, deep: 0.05 })))
  x.forEach((q, i) => (i === 1 ? g.ring(q, 1.9, LV[0] + 3.3, 0.4, 0.2, 0.3, CARVED, 0.28, g.body) : g.plate([[q - 1.15, LV[0] + 3.3], [q + 1.15, LV[0] + 3.3], [q, LV[0] + 3.95]], 0.3, CARVED, g.body, 0.28)))
  g.storey(0, E, LV[1], LV[2], BR, x.map(q => ({ m: q, w: 1.6, y: LV[1] + 0.25, h: 3, arch: 0.8, frame: '#a49d90', trim: BR.c, wide: 0.18, deep: 0.05, set: 0.3 })))
  for (const q of [0.35, m - 1.375, m + 1.375, E - 0.35]) for (const y of [LV[0], LV[1]]) { g.box(q - 0.3, q + 0.3, y + 0.15, y + 4.2, 0, 0.12, BR.c, g.body, 20); g.box(q - 0.34, q + 0.34, y + 3.9, y + 4.05, 0, 0.18, CARVED, g.mid) }
  bands(g, 0, E); g.wall(0, E, LV[2], top, BR, [], 0); g.box(0, E, top - 0.12, top + 0.12, -0.5, 0.25, CARVED); g.back(0, E, LV[2], top, -0.5, BR.c)
  // The gable: two curls and a niche with the saint
  const half = (k: 1 | -1): P2[] => { const p: P2[] = [[m + k * 1.3, top], [m + k * 4, top], [m + k * 3.9, top + 0.55], [m + k * 3.2, top + 0.7], [m + k * 2.5, top + 1.05], [m + k * 1.9, top + 1.8], [m + k * 1.55, top + 2.7], [m + k * 1.3, top + 2.9]]; return k > 0 ? p : p.reverse() }
  for (const k of [1, -1] as const) { g.board(half(k), 0.02, BR.c, 0.5, 20); g.vase(m + k * 3.7, top + 0.55, 0.22, -0.2, CARVED); g.box(m + k * 1.5 - 0.22, m + k * 1.5 + 0.22, top, top + 3.3, 0, 0.16, BR.c, g.body, 20) }
  g.board([[m - 1.35, top], [m + 1.35, top], [m + 1.35, top + 3.4], ...g.bow(m, 2.5, top + 3.6, 0.85).reverse(), [m - 1.35, top + 3.4]], 0.05, BR.c, 0.55, 20)
  g.box(m - 1.6, m + 1.6, top + 3.3, top + 3.55, -0.5, 0.32, CARVED); g.ring(m, 2.5, top + 3.6, 0.85, 0.2, 0.25, CARVED, 0.6, g.body)
  g.box(m - 0.62, m + 0.62, top + 0.5, top + 2.2, 0.05, 0.08, '#5b4a3c', g.body); g.oval(m, top + 2.2, 0.62, 0.6, 0.08, '#5b4a3c', g.body, 16); g.ring(m, 1.24, top + 2.2, 0.6, 0.16, 0.2, CARVED, 0.12, g.body)
  figure(g, m, top + 0.55, 1.95, 0.16, '#d5c6aa')
}
/** A standing figure of stone: robe, chest, head and one raised arm. */
function figure(g: Front, m: number, y: number, h: number, d: number, c: string, arm: 0 | 1 | -1 = 0) {
  const w = h * 0.15
  g.column(m, d, y, y + h * 0.5, w * 1.05, c, 0.85); g.column(m, d, y + h * 0.5, y + h * 0.8, w * 0.9, c, 1.12); g.column(m, d, y + h * 0.8, y + h * 0.85, w * 0.42, c); g.column(m, d, y + h * 0.84, y + h * 0.93, w * 0.42, c, 1.2); g.column(m, d, y + h * 0.93, y + h, w * 0.5, c, 0.45)
  for (const k of [-1, 1]) if (k !== arm) g.box(m + k * w * 1.15 - w * 0.25, m + k * w * 1.15 + w * 0.25, y + h * 0.42, y + h * 0.78, d - w * 0.2, d + w * 0.45, c)
  if (arm) { g.box(m + arm * w * 1.3 - w * 0.25, m + arm * w * 1.3 + w * 0.25, y + h * 0.7, y + h * 0.95, d - w * 0.2, d + w * 0.4, c); g.plate([[m + arm * w * 1.7, y + h * 0.98], [m + arm * w * 1.7, y + h * 1.06], [m - arm * w * 0.9, y + h * 1.24], [m - arm * w * 0.9, y + h * 1.12]], d - w * 0.6, '#a08a6c', g.body, w * 0.45) }
}
const WINE = plain('#7b4a52'), OCHRE = '#d3ab63', CLAY = plain('#c08a6c')
function redHouse(g: Front) {
  const E = g.long, H = 11.6, S = '#d9bd8a', x = [1.6, 4.6, 7.5, 10.4, 13.2, 16.6], D = '#4a3226', p = E - 2.55
  g.box(0, E, 0, 0.9, 0, 0.08, '#8f8d8b', g.body, 17)
  g.storey(0, E, 0.4, 5.2, CLAY, [{ m: 3.2, w: 0.95, y: 0.4, h: 2.35, arch: 0.45, door: D, trim: S }]); for (let y = 1.4; y < 5; y += 0.62) g.panel(0.8, p - 2.1, y, y + 0.025, 0.01, '#a5735a', 0, g.fine)
  g.box(0, 0.75, 0.9, 5.2, 0, 0.1, OCHRE, g.body, 17); g.oval(5.6, 3.75, 0.95, 0.95, 0.05, '#c99a74', g.body, 24); g.oval(5.6, 3.75, 0.62, 0.62, 0.09, '#b98763', g.mid, 20); g.oval(5.6, 3.75, 0.36, 0.36, 0.11, '#2c2622', g.mid, 14)
  g.box(0, E, 5.12, 5.42, -0.02, 0.2, OCHRE)
  g.storey(0, E, 5.2, 8.5, WINE, x.map((m, i) => (i % 2 ? (i === 5 ? { m, w: 0.85, y: 7.1, h: 0.95, trim: S, frame: D } : null) : { m, w: 1.15, y: 5.75, h: 2.15, trim: S, frame: D, rail: 0.65, slab: OCHRE }) as Win).filter(Boolean))
  g.storey(0, E, 8.5, H - 0.7, WINE, x.map((m, i) => ({ m, w: i === 5 ? 0.85 : 1.1, y: 8.95, h: i === 5 ? 0.9 : 1.5, arch: i === 5 ? 0 : 0.42, trim: S, frame: D })))
  g.box(0, E, H - 0.72, H - 0.5, -0.02, 0.18, OCHRE); g.box(0, E, H - 0.5, H - 0.25, -0.02, 0.42, OCHRE); g.box(0, E, H - 0.25, H, -0.02, 0.62, OCHRE)
  // The gate of the church
  const s = '#dcb27a'
  g.box(p - 2.05, p + 2.05, 0, 5.1, 0, 0.18, s, g.body, 17); g.panel(p - 1.15, p + 1.15, 0, 3, 0.2, '#6b4429'); g.oval(p, 3, 1.15, 1.1, 0.2, '#6b4429', g.body, 20); g.panel(p - 0.03, p + 0.03, 0, 4.05, 0.215, '#3a2518', 0, g.mid); g.ring(p, 2.3, 3, 1.1, 0.26, 0.3, '#e6c594', 0.12, g.body)
  for (const y of [0.9, 1.8, 2.7]) g.panel(p - 1.1, p + 1.1, y, y + 0.05, 0.212, '#4b2f1d', 0, g.fine)
  for (const q of [p - 1.65, p + 1.65]) { g.box(q - 0.32, q + 0.32, 0, 0.9, 0.18, 0.62, s); g.column(q, 0.4, 0.9, 4.3, 0.23, '#e0bb88', 0.88); g.column(q, 0.4, 4.3, 4.75, 0.22, '#e6c594', 1.45); g.box(q - 0.34, q + 0.34, 4.75, 4.9, 0.18, 0.66, s) }
  g.box(p - 2.15, p + 2.15, 4.9, 5.55, 0, 0.62, s); g.box(p - 2.3, p + 2.3, 5.55, 5.75, 0, 0.82, '#e6c594')
  for (const k of [-1, 1]) { g.plate([[p + k * 2.25, 5.75], [p + k * 0.95, 5.75], [p + k * 0.95, 6.5]], 0.6, '#d3a56c', g.body, 0.6); g.vase(p + k * 1.95, 6, 0.16, 0.3, s) }
  g.box(p - 0.65, p + 0.65, 5.75, 7.7, 0, 0.35, s); g.box(p - 0.38, p + 0.38, 6, 7.2, 0.35, 0.37, '#7b5c3f'); g.oval(p, 7.2, 0.38, 0.32, 0.37, '#7b5c3f', g.body, 12); figure(g, p, 6.05, 1.35, 0.45, '#e9d7b4'); g.box(p - 0.8, p + 0.8, 7.7, 7.88, 0, 0.5, '#e6c594')
}
function redSide(g: Front) { // along Calle Arco de Santo Domingo
  const E = g.long, a = E - 4.6, H = 14.8, PALE = plain('#d9a184')
  g.box(0, E, 0, 0.9, 0, 0.08, '#8f8d8b', g.body, 17); g.storey(0, a, 0.4, H - 0.6, PALE, [[2.4, 2], [2.4, 7], [6.6, 2], [6.6, 7], [6.6, 10.4]].filter(q => q[0] < a - 1).map(([m, y]) => ({ m, w: 0.8, y, h: 1.2, grille: true, frame: '#3a332c' })))
  g.storey(a, E, 0.4, 5.2, CLAY); g.wall(a, E, 5.2, 11, WINE); g.wall(a, E, 11, H - 0.6, PALE); g.box(E - 0.75, E, 0.9, 5.2, 0, 0.1, OCHRE, g.body, 17); g.box(0, E, 5.12, 5.42, -0.02, 0.16, OCHRE); g.box(0, E, H - 0.6, H, -0.02, 0.45, OCHRE)
}
/** One face of the arch over the street, and the vault behind it. */
function arch(face: Front, back: Front | null, warm: boolean, t: Batch) {
  const g = face, E = g.long, w = E - 0.44, m = E / 2, up = 2.95, rise = 1.62, H = 11.3, low = warm ? plain('#d6aa58') : stone('#c9b594'), high = warm ? WINE : plain('#e0a78c'), S = warm ? '#d9b670' : '#d3c2a4'
  const bow = g.bow(m, w, up, rise, 10)
  g.wall(0, E, 0, 5.7, low, [{ a: 0.22, b: E - 0.22, y0: 0, y1: up + rise }])
  g.plate([...bow.slice(0, 6).reverse(), [0.22, up + rise]] as P2[], 0, low.c, g.body, 0, low.m ? 17 : 0); g.plate([...bow.slice(5), [E - 0.22, up + rise]] as P2[], 0, low.c, g.body, 0, low.m ? 17 : 0)
  g.box(0, E, 5.62, 5.85, -0.02, 0.16, S)
  g.storey(0, E, 5.7, 8.6, high, [{ m, w: 1.15, y: 6.15, h: 1.75, grille: true, trim: S, wide: 0.36, frame: '#2e2a26' }]); g.box(0, E, 8.5, 8.68, -0.02, 0.1, S)
  g.storey(0, E, 8.6, H - 0.4, high, [{ m, w: 1.05, y: 9.05, h: 1.3, grille: true, trim: S, wide: 0.32, frame: '#2e2a26' }]); g.box(0, E, H - 0.4, H - 0.2, -0.02, 0.25, S); g.box(0, E, H - 0.2, H, -0.02, 0.5, S)
  if (!back) return
  // back looks the other way, so its left is our right
  const line: P2[] = [[0.22, 0], [0.22, up], ...bow.slice(1, -1), [E - 0.22, up], [E - 0.22, 0]], c = plain('#b98468')
  for (let i = 0; i + 1 < line.length; i++) {
    const [s0, y0] = line[i], [s1, y1] = line[i + 1], a = g.row.point(s0, 0, 0), b = g.row.point(s1, 0, 0), f = back.row.point(back.long * (1 - s0 / E), 0, 0), h = back.row.point(back.long * (1 - s1 / E), 0, 0)
    const mx = m - (s0 + s1) / 2, my = y1 === y0 && !i ? 0 : 2 - (y0 + y1) / 2, l = Math.hypot(mx, Math.max(-9, my)) || 1, n = g.row.normal(0.1, 0), side = [n[1], -n[0]]
    const nx = side[0] * (mx / l), nz = side[1] * (mx / l), flat = i === 0 || i === line.length - 2
    t.quad([[b[0], y1, b[1]], [a[0], y0, a[1]], [f[0], y0, f[1]], [h[0], y1, h[1]]], flat ? [side[0] * Math.sign(mx), 0, side[1] * Math.sign(mx)] : [nx, my / l, nz], tone(c.c), 0, true)
  }
}
function westFront(g: Front) { // towards the theatre: golden stone, a gate with columns, and curls up to the middle
  const E = g.long, S = stone('#d6bf96'), T = '#e2cfa8', m = E / 2, D = '#4a3a2c', H = 14.8, zones = [m - 4.2, m + 4.2]
  g.box(0, E, 0, 1.1, 0, 0.18, '#c7b089', g.body, 17)
  g.storey(0, E, 0, 7.6, S, [...[2.9, E - 2.9].map((q): Win => ({ m: q, w: 1.5, y: 1.2, h: 3.1, door: '#6a4b32', trim: T, wide: 0.3, deep: 0.12, hood: 'round' })), { m, w: 2.5, y: 0, h: 4.6, arch: 1.25, door: '#5d3f29', trim: T, wide: 0.36, deep: 0.14, set: 0.5 }])
  for (const q of [0.55, 5.4, E - 5.4, E - 0.55]) { g.box(q - 0.45, q + 0.45, 1.1, 6.7, 0, 0.32, '#dcc79e', g.body, 17); g.box(q - 0.55, q + 0.55, 6.7, 7.1, 0, 0.45, T) }
  for (const q of [m - 2.5, m + 2.5]) { g.box(q - 0.5, q + 0.5, 0, 1.4, 0, 0.95, T); g.column(q, 0.5, 1.4, 6.2, 0.34, '#dcc79e', 0.88); g.column(q, 0.5, 6.2, 6.75, 0.32, T, 1.45); g.box(q - 0.5, q + 0.5, 6.75, 7.1, 0, 0.95, T) }
  g.box(0, E, 7.1, 7.75, -0.02, 0.42, T); g.box(m - 3.2, m + 3.2, 7.1, 7.75, 0, 1.05, T); g.box(0, E, 7.75, 7.95, -0.02, 0.66, T); g.box(m - 3.3, m + 3.3, 7.75, 7.95, 0, 1.25, T)
  g.storey(0, E, 7.75, H - 0.4, S, [...[2.9, E - 2.9].map((q): Win => ({ m: q, w: 1.6, y: 8.9, h: 2.4, frame: D, trim: T, wide: 0.42, deep: 0.16, hood: 'gable', many: 2 })), ...[m - 3.5, m + 3.5].map((q): Win => ({ m: q, w: 1, y: 9.4, h: 1.5, grille: true, frame: D, trim: T })), { m, w: 1.9, y: 8.5, h: 4.2, arch: 0.95, frame: D, trim: T, wide: 0.32, deep: 0.14, many: 2 }])
  for (const q of [m - 2.1, m + 2.1]) { g.box(q - 0.36, q + 0.36, 7.95, 13.3, 0, 0.3, '#dcc79e', g.body, 17); g.oval(q, 10.8, 0.24, 0.6, 0.33, T, g.mid, 12, 0.12) }
  for (const q of zones) { g.oval(q, 8.75, 0.55, 0.42, 0.1, T, g.mid, 14, 0.14); g.box(q - 0.2, q + 0.2, 7.95, 8.2, 0, 0.3, T, g.mid) }
  g.box(0, E, H - 0.4, H, -0.02, 0.45, T); g.box(m - 3, m + 3, H - 0.4, H, 0, 0.7, T)
  for (const k of [-1, 1]) { const p: P2[] = [[m + k * 2.9, H], [m + k * (m - 0.4), H], [m + k * (m - 0.6), H + 0.8], [m + k * 7.6, H + 0.95], [m + k * 5.8, H + 1.5], [m + k * 4.3, H + 2.6], [m + k * 3.4, H + 3.6], [m + k * 2.9, H + 3.8]]; g.board(k > 0 ? p : p.reverse(), 0, S.c, 0.6, 17); g.vase(m + k * (m - 1.2), H + 0.85, 0.34, -0.25, T) }
  g.board([[m - 3, H], [m + 3, H], [m + 3, H + 3.8], ...g.bow(m, 5.4, H + 4.1, 1.35).reverse(), [m - 3, H + 3.8]], 0.05, S.c, 0.65, 17); g.box(m - 3.2, m + 3.2, H + 3.75, H + 4.05, -0.5, 0.45, T); g.ring(m, 5.4, H + 4.1, 1.35, 0.28, 0.35, T, 0.7, g.body)
  g.oval(m, H + 2, 1, 1.15, 0.12, T, g.body, 18, 0.1); g.oval(m, H + 2, 0.62, 0.78, 0.16, '#b79c70', g.mid, 16)
}
const churchWall = (g: Front) => { // plain brick with pillars, towards the school
  const E = g.long, n = Math.max(1, Math.round(E / 4.6)), p = brick('#bd9f80')
  g.storey(0, E, 0, 14.2, p, E < 3 ? [] : at(n, 0, E).flatMap((m, i) => [{ m, w: 1.1, y: 10.2, h: 1.7, arch: 0.4, frame: '#4a3b30', trim: '#cdb596', wide: 0.12 }, ...(i % 2 ? [{ m, w: 0.8, y: 3, h: 1.1, grille: true, frame: '#3a332c' } as Win] : [])]))
  for (let i = 0; i <= n && E > 3; i++) { const s = Math.min(E - 0.45, Math.max(0.45, (i * E) / n)); g.box(s - 0.42, s + 0.42, 0, 12.6, 0, 0.5, p.c, g.body, 20); g.box(s - 0.48, s + 0.48, 12.6, 12.8, 0, 0.6, '#c4805c', g.mid) }
  g.box(0, E, 0, 0.8, 0, 0.1, '#b79a78', g.body, 17); g.box(0, E, 14.2, 14.45, -0.02, 0.2, '#c9b08e'); g.box(0, E, 14.45, 14.8, -0.02, 0.45, '#c9b08e')
}
function churchRoof(t: Batch) {
  // The nave, the arms beside it and the tiled dome with its yellow lantern
  gable(t, [[-157, -382.3], [-126.5, -389.9], [-122, -372.5], [-152.5, -364.6]], 14.85, 3.6, '#b98f70')
  gable(t, [[-113.4, -399.4], [-109.6, -385.5], [-113.6, -384.4], [-124.5, -393.8]], 14.85, 1.6, '#b98f70', 1)
  const x = -119.6, z = -382.3, Y = '#ecd9a6', O = '#d6a24a', a = Math.PI / 8
  turned(t, x, z, [[6.2, 14.6], [6.2, 18], [6.7, 18], [6.7, 18.35], [6.2, 18.35]], Y, 8, a)
  for (let i = 0; i < 8; i++) { const q = a + ((i + 0.5) / 8) * 6.28319, c = Math.cos(q), s = Math.sin(q), r = 5.74, p = (o: number, u: number, y: number) => [x + c * (r + o) - s * u, y, z + s * (r + o) + c * u]; t.quad([p(0.03, 0.6, 15.9), p(0.03, -0.6, 15.9), p(0.03, -0.6, 17.3), p(0.03, 0.6, 17.3)], [c, 0, s], tone('#5b4130')); t.quad([p(0.02, 0.8, 15.7), p(0.02, -0.8, 15.7), p(0.02, -0.8, 17.55), p(0.02, 0.8, 17.55)], [c, 0, s], tone(O)) }
  turned(t, x, z, bowl(6.4, 3.6, 18.35, 5, 0.78), '#aab09f', 16, a, L.tiles)
  turned(t, x, z, [[2.4, 21.6], [2.15, 22], [2.05, 24.6], [2.55, 24.7], [2.55, 24.95]], Y, 8, a)
  for (let i = 0; i < 8; i++) { const q = a + (i / 8) * 6.28319; turned(t, x + Math.cos(q) * 2.25, z + Math.sin(q) * 2.25, [[0.34, 21.7], [0.2, 23.2], [0.24, 24.7]], O, 6); const w = q + Math.PI / 8, c = Math.cos(w), s = Math.sin(w), p = (u: number, y: number) => [x + c * 1.98 - s * u, y, z + s * 1.98 + c * u]; t.quad([p(0.28, 22.5), p(-0.28, 22.5), p(-0.28, 24), p(0.28, 24)], [c, 0, s], tone('#5b4130')) }
  turned(t, x, z, [[2.9, 24.95], [0.25, 26.3]], '#aab09f', 8, a, L.tiles); turned(t, x, z, [[0.2, 26.2], [0.13, 27.6], [0.32, 27.7], [0.3, 28], [0.05, 28.1], [0.04, 29.6]], '#4b5057', 8)
  for (const c of [[[-109.3, -379.8], [-107.7, -374.9], [-102.4, -376.4], [-103.9, -381.4]], [[-111.5, -387.9], [-106.3, -389.4], [-108, -394.8], [-113.2, -393.4]]] as P2[][]) { const m = pyramid(t, c, LV[4], 0.75, 1.75, '#a9ad95'); turned(t, m[0], m[1], [[0.16, LV[4] + 1.6], [0.1, LV[4] + 3.1], [0.24, LV[4] + 3.15], [0.22, LV[4] + 3.4], [0.04, LV[4] + 3.5], [0.03, LV[4] + 4.9]], '#4b5057', 7) }
  // The red house: one slope from the eaves up to the church
  tiled(t, [-103.3, 11.6, -355.1], [-108.4, 11.6, -374.7], [-112.7, 14.2, -373.6], [-107.5, 14.2, -354.3], '#c39c7c')
  // Over the arch
  gable(t, [[-109.2, -349.8], [-110.7, -354], [-117.3, -352.4], [-115.8, -348.2]], 11.3, 0.9, '#b58a6c')
}
const ARCH_E: P2[] = [[-109.5, -350.25], [-110.46, -353.85]], ARCH_W: P2[] = [[-117, -352.25], [-116.05, -348.5]]

// ---------------------------------------------------------------- the school beside the church

const YB = brick('#d5c092'), YS = '#dcc79a'
/** Windows in threes under a flat arch of stone. */
function threes(g: Front, m: number, y: number, h: number, w = 2.6) {
  const list: Win[] = [-1, 0, 1].map(k => ({ m: m + (k * w) / 3, w: w / 3 - 0.18, y, h: h - (k ? 0.18 : 0), frame: '#3a2f28', set: 0.35 }))
  g.box(m - w / 2 - 0.32, m - w / 2, y - 0.2, y + h + 0.35, 0, 0.14, YS); g.box(m + w / 2, m + w / 2 + 0.32, y - 0.2, y + h + 0.35, 0, 0.14, YS); g.box(m - w / 2 - 0.5, m + w / 2 + 0.5, y + h + 0.05, y + h + 0.45, 0, 0.22, YS); g.box(m - w / 2 - 0.4, m + w / 2 + 0.4, y - 0.42, y - 0.2, 0, 0.24, YS)
  for (const k of [-0.5, 0.5]) g.box(m + (k * w) / 3 - 0.09, m + (k * w) / 3 + 0.09, y, y + h, -0.3, 0.06, YS, g.mid)
  g.box(m - w / 2, m + w / 2, y + h * 0.62, y + h * 0.7, -0.32, 0.05, YS, g.mid)
  return list
}
function schoolWing(g: Front) {
  const E = g.long, n = Math.max(1, Math.round(E / 5.5)), ms = at(n, 0.4, E - 0.4)
  g.box(0, E, 0, 1.2, 0, 0.16, '#cbb185', g.body, 17); g.storey(0, E, 0, 5.4, YB, ms.flatMap(m => threes(g, m, 1.7, 2.7))); g.box(0, E, 5.25, 5.5, -0.02, 0.18, YS)
  g.storey(0, E, 5.4, 9.8, YB, ms.flatMap(m => threes(g, m, 6.4, 2.4))); g.quoins(0, 1.2, 9.6, 1, YS, 0.6); g.quoins(E, 1.2, 9.6, -1, YS, 0.6); g.cornice(0, E, 10.1, 0.65, YS, 0.5)
}
function school(g: Front) { // wing, tall middle with the door, wing
  const E = g.long, a = 6.8, b = 25.9, m = (a + b) / 2, H = 13.4, D = '#3a2f28', x = [a + 2.2, a + 4.7, b - 4.7, b - 2.2]
  for (const [p, q] of [[0, a], [b, E]]) {
    const c = (p + q) / 2
    g.box(p, q, 0, 1.2, 0, 0.16, '#cbb185', g.body, 17); g.storey(p, q, 0, 5.4, YB, threes(g, c, 1.7, 2.7)); g.storey(p, q, 5.4, 9.8, YB, threes(g, c, 6.4, 2.4)); g.cornice(p, q, 10.1, 0.6, YS, 0.5)
  }
  g.box(a, b, 0, 1.3, 0, 0.3, '#cbb185', g.body, 17)
  g.storey(a, b, 0, 5.4, YB, [...x.map((q): Win => ({ m: q, w: 1.3, y: 1.7, h: 2.8, frame: D, trim: YS, wide: 0.22, grille: true, hood: 'flat' })), { m, w: 1.7, y: 0.3, h: 4, arch: 0.85, door: '#4a3527', trim: YS, wide: 0.34, deep: 0.16 }], 0.14)
  g.box(m - 1.7, m + 1.7, 5, 5.35, 0.1, 1.05, YS); g.parapet(m - 1.7, m + 1.7, 5.35, 0.85, YS, 'columns', 1.6, 1)
  g.storey(a, b, 5.4, 10.1, YB, [{ m, w: 1.3, y: 5.6, h: 3.1, frame: D, trim: YS, wide: 0.28, hood: 'gable' }, ...x.map((q): Win => ({ m: q, w: 1.35, y: 6.2, h: 2.6, frame: D, trim: YS, wide: 0.22 }))], 0.14)
  g.box(a, b, 5.25, 5.5, 0.1, 0.34, YS); g.box(a, b, 9.95, 10.2, 0.1, 0.34, YS)
  g.storey(a, b, 10.1, H - 0.5, YB, [...x, m].flatMap(q => [-0.6, 0.6].map((k): Win => ({ m: q + k, w: 0.7, y: 10.75, h: 1.45, frame: D, trim: YS, wide: 0.12 }))), 0.14)
  for (const s of [a, b]) g.end(s, 0, H, 0, 0.14, YB.c, s === a ? -1 : 1, g.body, 20)
  g.cornice(a, b, H - 0.22, 0.8, YS, 0.5, 0.14)
}

// ---------------------------------------------------------------- Casa Cerdá and its neighbours

const CW = '#f1f0ea', RB = brick('#a9563f'), GS = '#a09a8e', BLIND = '#6a4e3e', RAIL = '#31443b'
/** The white house with giant pillars. list: pieces from left to right with their kind: b plain bay, f wide window beside a corner, c the corner itself, t end with a small tower. */
function cerda(g: Front, list: [number, number, 'b' | 'f' | 'c' | 't'][], first: number) {
  const E = g.long, y = [6.65, 9.85, 13, 16.1], top = 23
  let id = first
  for (const [a, b, k] of list) {
    const m = (a + b) / 2, w = b - a, D = '#3f2d24', wide = k !== 'b'
    // Shops and the arches above them
    g.shop(a + 0.32, b - 0.32, 3.5, shopOf([2, 14, 27, 9, 4, 21][id % 6], 3 + (id++ % 9)), 9, -0.06)
    g.storey(a, b, 3.5, 6.5, stone(GS), [{ m, w: Math.max(0.9, w - 1.05), y: 3.75, h: 2.35, arch: 0.55, frame: D, rail: 0, bars: RAIL, many: w > 3 ? 2 : 1 }])
    for (const s of [a, b]) { const p = Math.max(0, s - 0.34), q = Math.min(E, s + 0.34); g.box(p, q, 0, 6.3, 0, 0.16, '#8f897d', g.body, 17); g.box(p + 0.12, q - 0.12, 5.6, 6.4, 0.16, 0.75, '#c9c5ba', g.mid) }
    // Three floors between tall white pillars
    if (wide) {
      for (let f = 0; f < 3; f++) { const n = k === 'c' ? 3 : w > 3.4 ? 2 : 1; g.storey(a, b, y[f], y[f + 1], plain(CW), [{ m, w: w - 0.75, y: y[f] + (f ? 0.3 : 0.95), h: (f ? 2.5 : 1.95), arch: f === 2 ? 0.4 : 0, frame: BLIND, many: n, rail: f ? 0.1 : undefined, bars: RAIL }]); for (let i = 1; i < n; i++) g.box(a + 0.375 + ((w - 0.75) * i) / n - 0.12, a + 0.375 + ((w - 0.75) * i) / n + 0.12, y[f], y[f + 1], -0.15, 0.1, CW) }
      if (k === 'c') g.ring(m, 1.1, 12.5, 0.45, 0.24, 0.24, CW, 0.2, g.body)
    } else for (let f = 0; f < 3; f++) g.storey(a, b, y[f], y[f + 1], RB, [{ m, w: 1.2, y: y[f] + (f ? 0.15 : 1), h: f ? 2.45 : 1.75, arch: f ? 0.45 : 0, frame: BLIND, trim: CW, wide: 0.2, rail: f ? 0.55 : undefined, long: 1.95, bars: RAIL, slab: CW }])
    // Two floors behind pairs of columns
    if (wide) g.storey(a, b, 16.1, 22.2, plain(CW), [{ m, w: 1.3, y: 17.3, h: 1.25, frame: BLIND }, { m, w: 1.35, y: 19.25, h: 2.4, arch: 0.6, frame: BLIND, rail: 0.5, bars: RAIL, slab: CW, trim: CW }])
    else g.storey(a, b, 16.1, 22.2, RB, [{ m, w: 1.15, y: 17.3, h: 1.25, frame: BLIND, trim: CW }, { m, w: 1.2, y: 19.25, h: 2.4, arch: 0.6, frame: BLIND, trim: CW, rail: 0.5, long: 1.9, bars: RAIL, slab: CW }])
  }
  for (const s of new Set(list.flatMap(q => [q[0], q[1]]))) {
    const p = Math.max(0.05, s - 0.3), q = Math.min(E - 0.05, s + 0.3)
    g.box(p, q, 6.65, 15.6, 0, 0.26, CW); g.box(p - 0.06, q + 0.06, 15.2, 15.65, 0, 0.36, CW, g.mid)
    for (const u of q - p > 0.5 ? [s - 0.22, s + 0.22] : [(p + q) / 2]) { g.column(u, 0.3, 17.2, 21.4, 0.15, CW, 0.9); g.column(u, 0.3, 21.4, 21.75, 0.14, CW, 1.5) }
  }
  g.box(0, E, 6.35, 6.65, -0.02, 1.02, CW); g.parapet(0, E, 6.65, 0.88, CW, 'columns', 3, 0.98)
  g.box(0, E, 15.6, 15.95, -0.02, 0.45, CW); g.box(0, E, 15.95, 16.2, -0.02, 0.72, CW); g.parapet(0, E, 16.2, 0.85, CW, 'columns', 3, 0.68)
  g.box(0, E, 21.75, 22.2, -0.02, 0.5, CW); g.cornice(0, E, 22.7, 0.95, CW, 0.55); g.panel(0, E, 22.2, 22.5, 0.05, CW); g.parapet(0, E, 22.92, 0.75, CW, 'wall', 3.1)
  for (const [a, b, k] of list) {
    const m = (a + b) / 2
    if (k === 't') { g.storey(a, b, top - 0.1, 26.2, plain(CW), [-0.5, 0.5].map(q => ({ m: m + q, w: 0.72, y: 24, h: 1.7, arch: 0.3, frame: BLIND }))); g.plate([[a, 26.2], [b, 26.2], [b, 26.5], [m + 0.9, 26.7], [m + 0.55, 27.5], [m - 0.55, 27.5], [m - 0.9, 26.7], [a, 26.5]], 0.12, CW, g.body, 0.5); g.box(a, b, 26.05, 26.3, -0.05, 0.3, CW); g.back(a, b, top, 26.2, -0.4, CW); g.end(a, top, 26.2, -3, 0, CW, -1, g.body); g.end(b, top, 26.2, -3, 0, CW, 1, g.body) }
    if (k === 'c' && a < 3) { g.plate([[a - 0.6, 23.6], [b + 0.6, 23.6], [b + 0.5, 24.4], [m + 0.9, 25.1], [m + 0.6, 25.9], [m, 26.2], [m - 0.6, 25.9], [m - 0.9, 25.1], [a - 0.5, 24.4]].map(([s, v]) => [Math.max(0, s), v] as P2), 0.12, CW, g.body, 0.4); g.oval(m, 24.7, 0.42, 0.55, 0.16, '#8fb3cf', g.mid, 14) }
  }
}
const cerdaMain = (g: Front) => cerda(g, [[0, 2.7, 'c'], [2.7, 6.2, 'f'], ...at(6, 6.2, 21.1).map((m): [number, number, 'b'] => [m - 1.24, m + 1.24, 'b']), [21.1, 25, 'f'], [25, 27.7, 'c'], [27.7, 31.6, 'f'], ...at(3, 31.6, 42).map((m): [number, number, 'b'] => [m - 1.733, m + 1.733, 'b']), [42, g.long, 't']], 0)
const cerdaBack = (g: Front) => cerda(g, [...at(5, 0, g.long - 3.4).map((m): [number, number, 'b'] => [m - (g.long - 3.4) / 10, m + (g.long - 3.4) / 10, 'b']), [g.long - 3.4, g.long, 'f']], 14)
function cerdaDome(t: Batch) {
  const x = -89.7, z = -410.9
  turned(t, x, z, [[3, 22.9], [3, 24.4], [3.15, 24.4], [3.15, 24.65], [0.2, 24.65]], CW, 20)
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28319 + 0.2; turned(t, x + Math.cos(a) * 2.45, z + Math.sin(a) * 2.45, [[0.3, 24.65], [0.3, 24.95], [0.2, 25], [0.17, 28], [0.3, 28.1], [0.3, 28.4]], CW, 8) }
  turned(t, x, z, [[0.2, 28.35], [2.85, 28.4], [2.85, 29], [3.15, 29.05], [3.15, 29.35], [2.8, 29.4]], CW, 20)
  turned(t, x, z, bowl(2.75, 2.9, 29.4, 6, 0.82), '#b3bfc4', 18); for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.28319 + 0.75; turned(t, x + Math.cos(a) * 2.35, z + Math.sin(a) * 2.35, [[0.5, 29.6], [0.5, 30.3], [0.05, 30.9]], '#c9d2d5', 8) }
  turned(t, x, z, [[1.15, 31.9], [1, 32.4], [0.75, 32.6], [0.75, 33.4], [0.95, 33.5], [0.6, 34], [0.2, 34.4], [0.3, 34.7], [0.1, 35], [0.04, 37.2]], '#b3bfc4', 12)
}
function bowWindows(g: Front) { // white and red, two stacks of round bays, a terrace with rails on top
  const E = g.long, W = '#f0eee6', p = brick('#a65440'), south = 7.5, y = [4.6, 7.8, 11, 14.2, 17.4, 20.6], D = BLIND
  g.storey(0, E, 0, 4.4, stone('#d9d5ca'), at(Math.max(2, Math.round(E / 3.8)), 0.2, E - 0.2).map(m => ({ m, w: 2.5, y: 0, h: 3.7, arch: 1, frame: '#2e5a48', many: 2, trim: W, wide: 0.24 }))); g.box(0, E, 4.35, 4.65, -0.02, 0.3, W)
  g.storey(0, E, 4.6, y[3], p, []); const n = Math.max(2, Math.round(E / 4)), ms = E > 14 ? at(n, 0, E) : [2, south - 2]
  for (const m of ms) g.bay(m - 1.35, m + 1.35, [y[0], y[1], y[2], y[3]], 0.75, { c: W, glass: D, n: 3, low: 1.05, foot: true })
  g.box(0, E, y[3] - 0.1, y[3] + 0.15, -0.02, 0.95, W); g.rail(0.1, E - 0.1, y[3] + 0.15, y[3] + 1.05, 0.9, { k: 0, c: IRON }, 0)
  g.storey(0, E, y[3], y[4], p, ms.map(m => ({ m, w: 1.5, y: y[3] + 0.2, h: 2.35, trim: W, wide: 0.3, frame: D, many: 2 })))
  g.box(0, E, y[4] - 0.1, y[4] + 0.12, -0.02, 0.35, W)
  g.storey(0, E, y[4], 22.6, plain(W), ms.map(m => ({ m, w: 1.35, y: y[4] + 0.75, h: 2.9, arch: 0.67, trim: '#e2dfd5', frame: D, rail: 0.6, slab: W })))
  g.cornice(0, E, 23, 0.6, W, 0.5); g.parapet(0, E, 23.22, 1, W, 'wall', 4); g.rail(0, E, 24.3, 26, -0.2, { k: 2, c: '#e9e6dd' })
}
function stoneFlats(g: Front) { // pale stone, and long balconies around the corner
  const E = g.long, S = stone('#d5c9b4'), W = '#f3f1ea', c0 = E - 13.5, c1 = E - 3.4, y0 = 7.3, n = 7, h = (g.H - y0) / n
  for (const [a, b, k] of [[0, 6, 0], [6, 12, 1], [12, 18, 2], [18, 23.9, 3], [23.9, 27, 4], [27, E, 5]] as const) g.shop(a, b, 3.6, shopOf([12, 4, 13, 2, 9, 6][k], 6 + k), 9)
  g.storey(0, E, 3.6, 4.2, stone('#c7a882')); g.storey(0, E, 4.2, y0, S, at(Math.round(E / 3.2), 0.3, E - 0.3).map((m, i) => ({ m, w: i % 4 === 3 ? 1.9 : 1.4, y: 4.95, h: 1.5, frame: i % 4 === 3 ? '#c9962f' : '#56504a', many: i % 4 === 3 ? 2 : 1 }))); g.box(0, E, y0 - 0.12, y0 + 0.08, -0.02, 0.12, '#e3d9c6')
  for (let f = 0; f < n; f++) {
    const y = y0 + f * h
    g.storey(0, E, y, y + h, S, at(11, 0.4, E - 0.4).map((m, i) => ({ m, w: i % 3 === 1 ? 1.2 : 2, y: y + (m > c0 && m < c1 ? 0.15 : 0.95), h: m > c0 && m < c1 ? 2.2 : 1.4, frame: W, many: i % 3 === 1 ? 1 : 2, cloth: undefined }))); g.panel(0, E, y, y + 0.05, 0.012, '#b5a892', 0, g.mid)
    g.box(c0, c1, y - 0.1, y + 0.1, 0, 1.15, '#e3d9c6'); for (const v of [0.3, 0.55, 0.8, 1.05]) g.box(c0, c1, y + v, y + v + 0.06, 1.05, 1.1, '#cfcac0', g.mid)
  }
  g.box(0, E, g.H, g.H + 0.25, -0.05, 0.6, '#e3d9c6'); g.parapet(0, E, g.H + 0.25, 0.8, S.c, 'wall')
}
function brownBands(g: Front) { // long parapets of brown brick, dark red columns below
  const E = g.long, B = brick('#9a7b61'), y0 = 4.6, n = Math.round((g.H - y0) / 3.05), h = (g.H - y0) / n
  g.panel(0, E, 0, y0, -2.2, '#2f2a27', 0, g.body, 0.8); g.flat(0, E, 0.02, -2.2, 0, '#a59e92', false, g.body); g.flat(0, E, y0, -2.2, 0, '#c9beac', true, g.body, 0, 0.6); for (let i = 0; i < 4; i++) g.shop(1 + i * (E / 4), (i + 1) * (E / 4) - 0.6, 3.4, shopOf([13, 5, 12, 23][i], 5 + i), 9, -2.15)
  for (let s = 0.3; s < E; s += (E - 0.6) / 6) g.box(s - 0.3, s + 0.3, 0, y0, -0.7, 0, '#7a3a33')
  for (let f = 0; f < n; f++) {
    const y = y0 + f * h
    g.panel(0, E, y, y + h, -1.1, '#8a7466', 0, g.body, 0.75); for (const [a, b] of [[0.6, 6.4], [7.4, 12.8], [14, 19.6], [20.6, E - 0.6]]) g.glass(a, b, y + 0.1, y + 2.45, -1.05, f % 2 ? '#d9d4ca' : '#57483e', 3)
    g.flat(0, E, y + h, -1.1, 0, '#c9beac', true, g.body, 0, 0.55); g.flat(0, E, y + 1, -1.1, 0, '#b5a28c', false, g.mid)
    const k = f % 2 ? 0.55 : 0.25
    for (const [a, b] of [[0, 9.2], [9.8, 17.4], [18, E]]) { g.box(a, b, y - 0.25, y + 1, 0, k, B.c, g.body, 20); g.box(a, b, y - 0.35, y - 0.25, -0.2, k, '#c9beac', g.mid) }
    for (const s of [9.5, 17.7]) g.box(s - 0.3, s + 0.3, y - 0.35, y + h, -1.1, 0.1, B.c, g.body, 20)
  }
  g.box(0, E, g.H - 0.3, g.H + 0.7, -0.3, 0.55, B.c, g.body, 20); g.back(0, E, g.H - 0.3, g.H + 0.7, -0.3, B.c)
}
const creamBlock = (cols: string, floors: number, c: string, ids: number[], o: Parameters<typeof flats>[8] = {}, b = false) => (g: Front) => {
  const E = g.long, p = b ? brick(c) : plain(c), n = Math.max(1, Math.round(E / 4.7)), T = o?.trim ?? '#ece5d6', want = Math.max(1, Math.round((E / 13) * cols.length))
  shops(g, 0, E, 4.1, Array.from({ length: n }, (_, i) => ids[i % ids.length] + (i >= ids.length ? 1 : 0)), stone('#cfc5b2'), T)
  flats(g, 0, E, 4.1, g.H, floors, cols.repeat(3).slice(0, want), p, { trim: T, ...o }); g.cornice(0, E, g.H, 0.5, T); g.parapet(0, E, g.H + 0.22, 0.75, T, 'wall', 5)
}

// ---------------------------------------------------------------- south side of the square, from right to left as you look at it

const PB = brick('#d9a686'), PS = '#dcc9a8'
/** Palace of the Pagán family, now a bank. axes: middle of each window, portal: which of them is the gate. */
const pagan = (axes: number[], portal: number | null) => (g: Front) => {
  const E = g.long, D = '#4c342a', H = 18, w = axes.map((m, i): Axis => ({ m, k: i === portal ? 'p' : 'w' })), rest = w.filter(q => q.k === 'w')
  g.box(0, E, 0, 1, 0, 0.16, PS, g.body, 17)
  g.storey(0, E, 0, 5, PB, [...rest.map(({ m }): Win => ({ m, w: 1.7, y: 1.35, h: 2.85, frame: '#5d2420', grille: true, trim: PS, wide: 0.34, deep: 0.16 })), ...(portal === null ? [] : [{ m: axes[portal], w: 2.1, y: 0, h: 4.1, dark: true, trim: PS, wide: 0.4, deep: 0.2 } as Win])])
  for (const { m } of rest) { // scrolls and a small crown over the lower windows
    g.plate([[m - 1.5, 4.55], [m + 1.5, 4.55], [m + 1.5, 4.8], [m + 0.9, 4.95], [m + 0.5, 5.45], [m - 0.5, 5.45], [m - 0.9, 4.95], [m - 1.5, 4.8]], 0.2, PS, g.body, 0.2); g.oval(m, 5, 0.3, 0.26, 0.24, '#c2a982', g.mid, 12, 0.15)
    for (const k of [-1, 1]) { g.oval(m + k * 1.32, 1.6, 0.2, 0.42, 0.18, PS, g.mid, 12); g.vase(m + k * 1.42, 4.8, 0.13, 0.1, PS) }
  }
  g.storey(0, E, 5, 8, PB, axes.map((m): Win => ({ m, w: 1.35, y: 5.7, h: 1.55, frame: '#5d2420', grille: true, trim: PS, wide: 0.22, deep: 0.12 })))
  g.box(0, E, 7.95, 8.15, -0.02, 0.22, PS); g.box(0, E, 8.15, 8.35, -0.02, 0.42, PS)
  g.storey(0, E, 8.2, 11.9, PB, axes.map((m, i): Win => ({ m, w: 1.3, y: 8.5, h: 2.6, frame: D, trim: PS, wide: 0.26, deep: 0.16, hood: 'round', rail: i === portal ? 1.35 : 0.85, long: i === portal ? 4.4 : 2.5, slab: PS })))
  g.storey(0, E, 11.9, 14.5, PB, axes.map((m, i): Win => ({ m, w: 1.05, y: 12.35, h: i === portal ? 1.9 : 1.45, frame: D, trim: PS, wide: 0.28, deep: 0.12, rail: i === portal ? 0.6 : undefined, slab: PS })))
  for (const m of axes) for (const k of [-1, 1]) g.oval(m + k * 0.88, 13.1, 0.16, 0.36, 0.14, PS, g.mid, 10)
  g.box(0, E, 14.4, 14.56, -0.02, 0.14, PS); g.box(0, E, 14.56, 14.75, -0.02, 0.28, PS)
  const n = Math.round(E / 1.85), arches = at(n, 0.2, E - 0.2)
  g.storey(0, E, 14.7, H - 0.9, PB, arches.map(m => ({ m, w: 1.12, y: 14.85, h: 1.65, arch: 0.56, frame: D, trim: PB.c, wide: 0.12, deep: 0.04 })))
  for (let i = 0; i <= n; i++) { const s = Math.min(E - 0.2, Math.max(0.2, 0.2 + (i * (E - 0.4)) / n)); g.box(s - 0.14, s + 0.14, 15.6, 16.9, 0, 0.14, PS, g.mid) }
  g.box(0, E, H - 0.9, H - 0.7, -0.02, 0.2, PS); for (let s = 0.35; s < E; s += 0.62) g.box(s - 0.11, s + 0.11, H - 0.7, H - 0.3, 0, 0.8, '#c7a57e', g.mid); g.box(0, E, H - 0.3, H, -0.02, 1, '#b98a68')
  if (portal !== null) {
    const m = axes[portal]
    for (const q of [m - 1.95, m + 1.95]) { g.box(q - 0.5, q + 0.5, 0, 1.5, 0, 0.85, PS, g.body, 17); g.column(q, 0.42, 1.5, 6.2, 0.36, '#e3d3b4', 0.9); g.column(q, 0.42, 6.2, 7, 0.34, PS, 1.4); g.box(q - 0.5, q + 0.5, 7, 7.95, 0, 0.9, PS); g.column(q * 0.45 + m * 0.55, 0.3, 11.2, 13.8, 0.17, PS) }
    g.oval(m, 4.95, 0.65, 0.5, 0.28, '#e3d3b4', g.body, 16); g.oval(m, 4.95, 0.45, 0.33, 0.31, '#b79c78', g.mid, 14); g.plate([[m - 1.5, 13.9], [m + 1.5, 13.9], [m, 14.55]], 0.4, PS, g.body, 0.4)
  }
  for (let i = 0; i + 1 < axes.length; i += 2) g.lantern((axes[i] + axes[i + 1]) / 2, 5.6, 0.02)
}
function paganSouth(g: Front) { // Calle Andrés Baquero: simpler windows, two rows of balconies
  const E = g.long, ms = at(8, 0.8, E - 0.6), D = '#4c342a', H = 18
  g.box(0, E, 0, 1, 0, 0.14, PS, g.body, 17); g.storey(0, E, 0, 8, PB, ms.flatMap((m): Win[] => [{ m, w: 1.6, y: 1.2, h: 3, frame: '#5d2420', grille: true, trim: PS }, { m, w: 1.3, y: 5.6, h: 1.6, frame: '#5d2420', grille: true, trim: PS }]))
  for (let i = 0; i <= 8; i++) { const s = Math.min(E - 0.3, Math.max(0.3, 0.8 + ((E - 1.4) * i) / 8)); g.box(s - 0.3, s + 0.3, 1, 7.9, 0, 0.12, PS, g.body, 17) }
  g.box(0, E, 7.95, 8.35, -0.02, 0.35, PS)
  for (const y of [8.2, 11.3]) g.storey(0, E, y, y === 8.2 ? 11.3 : 14.5, PB, ms.map((m): Win => ({ m, w: 1.2, y: y + 0.3, h: 2.3, frame: D, trim: PS, rail: 0.75, slab: PS })))
  g.box(0, E, 14.4, 14.75, -0.02, 0.26, PS); g.storey(0, E, 14.7, H - 0.9, PB, at(Math.round(E / 2.4), 0.2, E - 0.2).map((m): Win => ({ m, w: 1.12, y: 14.85, h: 1.65, arch: 0.56, frame: D }))); g.box(0, E, H - 0.9, H - 0.6, -0.02, 0.3, PS); g.box(0, E, H - 0.3, H, -0.02, 0.9, '#b98a68'); g.panel(0, E, H - 0.6, H - 0.3, 0.02, PS)
}
function orangeBlock(g: Front) { // orange brick, deep balconies with white edges
  const E = g.long, B = brick('#bd6b4c'), W = '#efe9dd', n = 6, y0 = 4.3, h = (g.H - y0) / n; shops(g, 0, E, 4.1, [shopOf(17, 2), shopOf(11, 4)], stone('#b7ab95'), W, 11)
  for (let f = 0; f < n; f++) { const y = y0 + f * h; g.storey(0, E, f ? y : 4.1, y + h, B, [{ m: E * 0.3, w: 2.6, y: y + 0.15, h: 2.3, frame: '#4a4f52', many: 2 }, { m: E * 0.76, w: 2.1, y: y + 0.15, h: 2.3, frame: '#4a4f52', many: 2 }]); g.box(0.1, E - 0.1, y - 0.18, y + 0.1, 0, 1.25, W); g.rail(0.1, E - 0.1, y + 0.1, y + 1.1, 1.2, { k: 0, c: '#38495a' }, 0); g.box(E * 0.53, E * 0.53 + 0.3, y, y + h, 0, 1.25, B.c, g.body, 20) }
  g.box(0, E, g.H - 0.2, g.H + 0.9, -0.3, 0.6, B.c, g.body, 20); for (let s = 0.5; s < E; s += 1.1) g.box(s - 0.07, s + 0.07, g.H + 2.6, g.H + 2.8, -3, 0.9, '#3f352d', g.mid); for (const s of [0.4, E - 0.4]) g.box(s - 0.1, s + 0.1, g.H + 0.9, g.H + 2.6, -0.3, -0.1, '#3f352d')
}
function concreteBlock(g: Front) { // two concrete ribs, bands of brick between them
  const E = g.long, C = '#d3cec2', B = brick('#b8765a'), n = 6, y0 = 4.4, h = (g.H - y0) / n; g.shop(0, E, 4.2, shopOf(16, 10), 11); g.box(0, E, 4.1, 4.5, -0.02, 0.4, C)
  for (let f = 0; f < n; f++) { const y = y0 + f * h; g.storey(0, E, y, y + h, B, [{ m: E / 2, w: E - 1.5, y: y + 1, h: 1.45, frame: '#f1f0ea', many: 3 }]); g.box(0.5, E - 0.5, y + 0.85, y + 1, 0, 0.12, C, g.mid); g.box(0.5, E - 0.5, y + 2.45, y + h, 0, 0.1, '#e2ddd2') }
  for (const s of [0.28, E - 0.28]) g.box(s - 0.28, s + 0.28, 4.2, g.H + 0.4, 0, 0.42, C); g.box(0, E, g.H, g.H + 0.45, -0.1, 0.45, C); g.parapet(0, E, g.H + 0.45, 0.8, C, 'rail', 5)
}
function wineHouse(g: Front) { // dark red with a white bay, two arches and a gable
  const E = g.long, p = plain('#7a3d45'), W = '#f1eee6', m = E / 2, y = [4.5, 7.6, 10.7, 13.8]; g.shop(0, E, 4.3, shopOf(11, 12), 11); g.box(0, E, 4.2, 4.5, -0.02, 0.3, W)
  for (let f = 0; f < 3; f++) { g.storey(0, E, y[f] - (f ? 0 : 0.1), y[f + 1], p, [-0.98, 0.98].map(k => ({ m: m + k, w: 1.6, y: y[f] + 0.85, h: 1.75, frame: W, trim: W, wide: 0.14, many: 1 }))); g.box(0.3, E - 0.3, y[f] + 0.05, y[f] + 0.3, 0, 0.16, W, g.mid) }
  g.box(0, E, 13.7, 13.95, -0.02, 0.8, W); g.parapet(0.1, E - 0.1, 13.95, 0.85, W, 'columns', 2.6, 0.75)
  g.storey(0, E, 13.8, 18.2, p, [-0.95, 0.95].map(k => ({ m: m + k, w: 1.3, y: 14.1, h: 2.8, arch: 0.65, frame: W, trim: W, wide: 0.24, deep: 0.1 })))
  for (const s of [0.2, E - 0.2]) g.box(s - 0.2, s + 0.2, 4.5, 18.2, 0, 0.14, W); g.box(0, E, 18, 18.3, -0.05, 0.4, W); g.plate([[0, 18.3], [E, 18.3], [m, 20.2]], 0.1, p.c, g.body, 0.4); g.plate([[0, 18.3], [0.45, 18.3], [m, 19.9], [E - 0.45, 18.3], [E, 18.3], [m, 20.35]], 0.22, W, g.body, 0.2)
}
function greyFlats(g: Front) { const E = g.long; shops(g, 0, E, 4.1, [shopOf(17, 7)], stone('#a59f94'), '#d9d4c9', 11); flats(g, 0, E, 4.1, g.H, 6, 'W', plain('#cfc7bb'), { trim: '#dcd6ca', frame: '#e9ecee' }); for (let f = 1; f < 6; f++) g.panel(0, E, 4.1 + f * ((g.H - 4.1) / 6), 4.15 + f * ((g.H - 4.1) / 6), 0.012, '#a79f93', 0, g.mid); g.box(0, E, g.H, g.H + 0.3, -0.05, 0.3, '#dcd6ca'); g.parapet(0, E, g.H + 0.3, 0.9, '#cfc7bb', 'rail', 4) }
function oldEaves(g: Front) { // old and low, wooden eaves
  const E = g.long, p = plain('#b5aa98'), S = '#cfc6b4', ms = at(3, 0.3, E - 0.3); shops(g, 0, E, 3.9, [shopOf(18, 6), shopOf(17, 5)], stone('#948b7e'), S, 11)
  for (let f = 0; f < 3; f++) g.storey(0, E, 3.9 + f * 3.3, 7.2 + f * 3.3, p, ms.map(m => ({ m, w: 1.2, y: 4.15 + f * 3.3, h: f === 2 ? 2 : 2.4, trim: S, frame: '#3c2d25', rail: 0.65, slab: '#8b8172' })))
  g.box(0, E, 13.8, 13.95, -0.05, 0.85, '#54392a'); for (let s = 0.3; s < E; s += 0.6) g.box(s - 0.07, s + 0.07, 13.62, 13.8, 0, 0.8, '#54392a', g.mid); g.box(0, E, 13.95, 14.1, -0.05, 0.95, '#b8744f')
}

// ---------------------------------------------------------------- Palacio Almodóvar and the corner of Calle Trapería

const AB = brick('#d6bd9c'), AS = '#c3b69f', ASH = stone('#c2b196')
/** Stone below, pale brick above, frames with small studs. gate: middle of the portal with the two giants. */
const almodovar = (ms: number[], gate: number | null, glass: number[] = [], crest?: number) => (g: Front) => {
  const E = g.long, H = 15.4, D = '#4e2f28', main = gate === null ? ms : [...ms, gate].sort((a, b) => a - b), frame = { trim: AS, wide: 0.32, deep: 0.12, frame: D, hood: 'flat' as const, slab: '#6f675b' }
  g.box(0, E, 0, 1, 0, 0.12, '#8f8c86', g.body, 17)
  g.storey(0, E, 0, 6, ASH, [...ms.filter((_, i) => !glass.includes(i)).map((m): Win => ({ m, w: 1.15, y: 0.55, h: 1.15, frame: '#39332d', set: 0.3 })), ...ms.map((m): Win => ({ m, w: 1.3, y: 2.85, h: 2.45, frame: D, trim: '#e3d7bb', wide: 0.24, deep: 0.08, rail: 0, bars: IRON })), ...(gate === null ? [] : [{ m: gate, w: 2.5, y: 0, h: 4.3, arch: 1.25, door: '#4a2f22', set: 0.6 } as Win])])
  for (const i of glass) { const m = ms[i]; g.shop(m - 1.35, m + 1.35, 2.65, shopOf([14, 12, 2][i % 3], 8 + i), 9, 0.1); g.box(m - 1.5, m - 1.35, 0, 2.8, 0, 0.2, '#e3d7bb'); g.box(m + 1.35, m + 1.5, 0, 2.8, 0, 0.2, '#e3d7bb') }
  g.box(0, E, 5.85, 6.05, -0.02, 0.18, AS); g.box(0, E, 6.05, 6.3, -0.02, 0.42, AS)
  g.storey(0, E, 6.1, 11, AB, main.map(m => ({ m, w: 1.35, y: 6.35, h: 2.95, rail: 0.75, long: m === gate ? 3.3 : 2.5, ...frame })))
  g.box(0, E, 10.75, 10.95, -0.02, 0.2, AS)
  g.storey(0, E, 11, H - 0.8, AB, main.map(m => ({ m, w: 1.2, y: 11.15, h: 2.2, rail: 0.7, long: 2.2, ...frame, wide: 0.26 })))
  for (const m of main) for (const k of [-1, 1]) for (const v of [6.9, 8, 9.1]) g.box(m + k * 0.835 - 0.09, m + k * 0.835 + 0.09, v - 0.09, v + 0.09, 0.12, 0.2, '#d9cdb6', g.fine)
  g.box(0, E, H - 0.85, H - 0.6, -0.02, 0.2, AS); g.box(0, E, H - 0.6, H - 0.25, -0.02, 0.42, AS); g.box(0, E, H - 0.25, H, -0.02, 0.72, AS)
  for (let i = 1; i + 1 < ms.length; i += 3) g.lantern((ms[i] + ms[i + 1]) / 2, 4.1, 0.02)
  if (crest !== undefined) { g.oval(crest, 7.6, 0.62, 0.85, 0.12, '#cdbfa4', g.body, 18, 0.12); g.oval(crest, 7.6, 0.42, 0.62, 0.17, '#b9a98c', g.mid, 14) }
  if (gate === null) return
  const m = gate, R = '#b9a586'
  for (const k of [-1, 1]) { // pillars of studded blocks
    for (const [q, w, d] of [[m + k * 2.05, 0.42, 0.42], [m + k * 2.85, 0.3, 0.22]]) for (let y = 0.1, i = 0; y < 5; y += 0.5, i++) { g.box(q - w, q + w, y, y + 0.44, 0, d, i % 2 ? '#c6b496' : R, g.body, 17); if (i % 2) g.plate([[q, y + 0.38], [q - 0.16, y + 0.22], [q, y + 0.06], [q + 0.16, y + 0.22]], d + 0.07, '#d9cdb6', g.mid, 0.07) }
  }
  const b = g.bow(m, 3.3, 3.05, 1.65, 10), c = g.bow(m, 2.5, 3.05, 1.25, 10)
  for (let i = 0; i < 10; i++) g.plate([c[i], c[i + 1], b[i + 1], b[i]], i % 2 ? 0.34 : 0.24, i % 2 ? '#d0bf9f' : R, g.body, 0.3)
  g.box(m - 3.2, m + 3.2, 5.05, 5.85, 0, 0.36, '#c6b496'); for (let i = -4; i <= 4; i++) (i % 2 ? g.oval(m + i * 0.68, 5.45, 0.26, 0.24, 0.4, R, g.mid, 14) : g.box(m + i * 0.68 - 0.24, m + i * 0.68 + 0.24, 5.24, 5.66, 0.36, 0.41, R, g.mid)); g.box(m - 3.35, m + 3.35, 5.85, 6.3, 0, 0.8, AS)
  for (const k of [-1, 1] as const) { g.box(m + k * 2.35 - 0.45, m + k * 2.35 + 0.45, 6.3, 6.5, 0, 0.75, AS); figure(g, m + k * 2.35, 6.5, 2.6, 0.38, '#cbb596', k); g.vase(m + k * 3.15, 6.35, 0.26, 0.35, '#c3b08f') }
  g.oval(m, 10.25, 0.55, 0.5, 0.2, '#c6b496', g.body, 16, 0.16); g.oval(m, 10.25, 0.32, 0.34, 0.27, R, g.mid, 12); for (const k of [-1, 1]) g.plate([[m + k * 1 - 0.18, 9.95], [m + k * 1 + 0.18, 9.95], [m + k * 1, 10.6]], 0.3, '#c6b496', g.mid, 0.2)
}
const CR = '#ece5d7'
function onionHouse(g: Front) { // cream, with glass around the corner and a green onion on top
  const E = g.long, a = 6.75, b = 12.8, p = plain(CR), y = [7.5, 10.9, 14.2, 17.2], D = '#4a3129', west = at(5, b + 0.5, E - 0.3), low = [1.9, 4.9]
  for (let i = 0, s = 0; i < 7; i++) { const e = [3.3, 6.4, 9.6, 12.8, 19, 26, E][i]; g.shop(s + 0.3, e - 0.3, 3.7, shopOf([4, 2, 9, 9, 21, 6, 12][i], 9 - i), 9, -0.05); for (const q of [s, e]) g.box(Math.max(0, q - 0.32), Math.min(E, q + 0.32), 0, 6.9, 0, 0.16, i > 2 ? '#c08e60' : '#9d968a', g.body, 17); s = e }
  g.storey(0, E, 3.7, 7.2, stone('#c08e60'), [...low, 8.4, 11.1, ...west].map(m => ({ m, w: 1.9, y: 4.1, h: 2.4, arch: 0.7, frame: D, rail: 0, bars: IRON, many: 2 })))
  g.box(0, E, 7, 7.3, -0.02, 0.4, CR); g.box(a - 0.1, b + 0.1, 7, 7.45, 0, 0.75, CR); g.parapet(a, b, 7.45, 0.85, CR, 'columns', 3, 0.7)
  for (let f = 0; f < 3; f++) {
    g.storey(0, a, f ? y[f] : 7.2, y[f + 1], p, low.map(m => ({ m, w: 1.25, y: y[f] + 0.2, h: 2.45, arch: f === 2 ? 0.5 : 0, trim: '#f3ede0', wide: 0.2, frame: D, rail: 0.75, slab: CR, cloth: f === 1 ? '#7d7466' : undefined })))
    g.storey(b, E, f ? y[f] : 7.2, y[f + 1], p, west.map(m => ({ m, w: 1.25, y: y[f] + 0.2, h: 2.45, trim: '#f3ede0', wide: 0.2, frame: D, rail: 0.75, slab: CR })))
    const n = 4, w = (b - a) / n
    g.storey(a, b, f ? y[f] : 7.2, y[f + 1], p, at(n, a, b).map(m => ({ m, w: w - 0.42, y: y[f] + (f ? 0.35 : 0.95), h: f ? 2.6 : 2.1, arch: f === 1 ? 0.4 : 0, frame: D, rail: f === 1 ? 0.06 : undefined })))
    for (let i = 0; i <= n; i++) { const s = a + i * w; g.column(Math.min(b - 0.16, Math.max(a + 0.16, s)), 0.1, y[f], y[f + 1] - 0.2, 0.15, '#f3ede0') }
    g.box(0, E, y[f + 1] - 0.12, y[f + 1] + 0.1, -0.02, 0.22, '#f3ede0')
  }
  g.cornice(0, a, 17.3, 0.6, '#f3ede0', 0.5); g.cornice(b, E, 17.3, 0.6, '#f3ede0', 0.5); for (const [s, e] of [[0, a], [b, E]]) g.parapet(s, e, 17.5, 0.9, CR, 'columns', 3)
  g.box(a, b, 17.1, 17.4, -0.02, 0.75, '#f3ede0'); g.parapet(a, b, 17.4, 0.85, CR, 'columns', 2, 0.65)
  g.storey(a, b, 17.3, 21.2, p, [a + 1.2, (a + b) / 2, b - 1.2].map((m, i) => ({ m, w: i === 1 ? 1.5 : 1.1, y: 17.6, h: 2.6, arch: i === 1 ? 0.75 : 0.3, trim: '#f3ede0', frame: '#6b2f2a' }))); g.cornice(a, b, 21.2, 0.7, '#f3ede0', 0.5); g.parapet(a, b, 21.42, 0.7, CR, 'wall', 2.2); for (const s of [a + 0.2, a + 2.1, b - 2.1, b - 0.2]) g.vase(s, 22.2, 0.2, -0.1, CR)
}
function onion(t: Batch) {
  const x = -96.2, z = -310.6, G = '#5d7a66'
  turned(t, x, z, [[2.9, 21], [2.9, 22.4], [3.05, 22.4], [3.05, 22.7]], CR, 20); turned(t, x, z, [[2.6, 22.7], [3, 23.3], [3.05, 24], [2.7, 24.8], [2, 25.4], [1.25, 25.8], [0.95, 26.2]], G, 20)
  turned(t, x, z, [[1.15, 26.2], [0.75, 26.5], [0.65, 27.2], [0.9, 27.35], [0.6, 27.9], [0.25, 28.3], [0.35, 28.6], [0.12, 28.9], [0.05, 31]], G, 12); for (const y of [23, 24.4, 25.45]) turned(t, x, z, [[y < 23.5 ? 2.98 : y < 25 ? 3.02 : 2.05, y], [y < 23.5 ? 3.06 : y < 25 ? 2.95 : 1.95, y + 0.1]], '#7f9a86', 20)
}
function whiteBaskets(g: Front) { // round white balconies in four rows
  const E = g.long, p = plain('#ddd0b8'), n = 6, y0 = 4.4, h = (g.H - y0) / n; shops(g, 0, E, 4.2, [shopOf(3, 6), shopOf(25, 2)], stone('#b3a894'), '#d9cdb6')
  for (let f = 0; f < n; f++) { const y = y0 + f * h; g.storey(0, E, f ? y : 4.2, y + h, p, at(4, 0.3, E - 0.3).map(m => ({ m, w: 1.15, y: y + 0.2, h: 2.2, frame: '#5a4a40', trim: '#e6dcc8', wide: 0.12, rail: 0.85, long: 2, bars: '#f3f0e8', slab: '#ddd0b8' }))) }
  g.cornice(0, E, g.H, 0.6, '#e6dcc8', 0.5); g.parapet(0, E, g.H + 0.22, 0.8, '#ddd0b8', 'wall', 3)
}
/** Yellow, and further down orange with a white bay. b: where the colour changes. */
const yellowCorner = (cut: number) => (g: Front) => {
  const E = g.long, Y = plain('#ecd592'), O = plain('#e2b384'), S = '#f3ead2', c = Math.min(cut, E), n = 4, y0 = 4.3, h = (15.9 - y0) / n, D = '#3a2e27'
  const a = at(Math.max(1, Math.round(c / 3.1)), 0.3, c - 0.3); shops(g, 0, E, 4.1, Array.from({ length: Math.max(1, Math.round(E / 4.6)) }, (_, i) => shopOf([21, 26, 27, 10][i % 4], 2 + i)), stone('#d6c8a2'), S)
  for (let f = 0; f < n; f++) {
    const y = y0 + f * h
    g.storey(0, c, f ? y : 4.1, y + h, Y, a.map((m, i) => (f === 0 && i % 2 ? { m, w: 1.6, y: y + 0.8, h: 1.55, frame: D, trim: S, many: 2 } : { m, w: 1.2, y: y + 0.15, h: 2.25, frame: D, trim: S, wide: 0.16, rail: f ? 0.8 : 0.3, slab: '#7a4a35' })))
    if (c < E) g.storey(c, E, f ? y : 4.1, y + h, O, [{ m: c + 1.5, w: 1.2, y: y + 0.15, h: 2.25, frame: D, trim: S, wide: 0.18, rail: 0.8, slab: '#7a4a35', cloth: f === 0 ? '#5d5a52' : undefined }])
  }
  if (c < E) { g.bay(E - 3.4, E - 0.5, [y0 + 0.4, y0 + h, y0 + 2 * h], 0.85, { c: '#efe7d6', n: 3, low: 0.7, foot: true }); g.parapet(E - 3.4, E - 0.5, y0 + 2 * h, 0.75, '#efe7d6', 'columns', 2.9, 0.85); g.box(c - 0.12, c + 0.12, 4.3, 15.9, 0, 0.1, S) }
  g.cornice(0, E, 16.1, 0.75, S, 0.6); g.parapet(0, E, 16.32, 0.75, '#ecd592', 'wall', 4, 0, S)
}

// ---------------------------------------------------------------- Teatro Romea

const PEACH = plain('#efae8a'), TG = '#bdb2a2', TS = stone('#bdb2a2'), SILVER = '#cbd5da'
/** Capital letters from straight strokes, s: left edge, one is 5 wide and 7 high. */
function letters(g: Front, text: string, s: number, y: number, u: number, d: number, c: string) {
  const F: Record<string, number[][]> = { T: [[0, 6, 5, 7], [2, 0, 3, 6]], E: [[0, 0, 1, 7], [1, 0, 4.4, 1], [1, 3, 3.8, 4], [1, 6, 4.4, 7]], A: [[0, 0, 1, 6], [4, 0, 5, 6], [0.6, 6, 4.4, 7], [1, 2.6, 4, 3.5]], R: [[0, 0, 1, 7], [1, 6, 4.2, 7], [4, 4, 5, 6.4], [1, 3, 4.2, 4], [3.6, 0, 4.7, 3]], O: [[0, 0.8, 1, 6.2], [4, 0.8, 5, 6.2], [0.6, 6, 4.4, 7], [0.6, 0, 4.4, 1]], D: [[0, 0, 1, 7], [1, 6, 4, 7], [1, 0, 4, 1], [4, 0.8, 5, 6.2]], M: [[0, 0, 1, 7], [4.6, 0, 5.6, 7], [1, 5, 2.3, 6.6], [3.3, 5, 4.6, 6.6], [2.2, 3.8, 3.4, 5.4]] }
  for (const ch of text) { for (const [a, b, p, q] of F[ch] ?? []) g.panel(s + a * u, s + p * u, y + b * u, y + q * u, d, c, 0, g.mid); s += (ch === ' ' ? 3.4 : ch === 'M' ? 7.1 : 6.5) * u }
}
function theatre(g: Front) {
  const E = g.long, k = E / 37.1, x = (l: number[]) => l.map(q => q * k), W = '#f4f1ea', H = 16.4, round = (m: number, y: number, h: number): Win => ({ m, w: 1.55, y, h, arch: 0.77, frame: W, many: 2, set: 0.3 })
  const upper = x([2.5, 9.4, 15, 18.5, 22, 27.6, 34.4]), piers = x([5.75, 13.3, 16.75, 20.25, 23.75, 31.2])
  g.box(0, E, 0, 1.1, 0, 0.35, '#dcc9a2', g.body, 17)
  g.storey(0, E, 0, 6.1, TS, [...x([1.8, 9.1, 27.9, 35.1]).map(m => ({ ...round(m, 1.35, 3.4), door: '#eceae2', trim: '#aaa08f', wide: 0.28 })), ...x([14.9, 18.5, 22.1]).map((m): Win => ({ m, w: 2.9, y: 0.05, h: 4.75, arch: 1.35, dark: true, trim: '#cfc6b6', wide: 0.24 }))])
  for (const m of x([14.9, 18.5, 22.1])) { g.panel(m - 1.45, m + 1.45, 0.05, 4.8, -1.35, '#8f7d6b', 0, g.body, 0.8); g.glass(m - 0.85, m + 0.85, 0.05, 3, -1.32, '#5b4030', 2); g.oval(m, 3.05, 0.85, 0.7, -1.33, '#3c332c', g.mid, 16) }
  for (const m of x([14.9, 18.5, 22.1])) g.rail(m - 1.45, m + 1.45, 0.1, 3.2, -0.5, { k: 0, c: '#33373b' })
  for (let y = 1.7; y < 6; y += 0.62) for (const [a, b] of [[0, 0.75], [3, 8], [28.95, 34.1]]) g.panel(a * k, b * k, y, y + 0.03, 0.012, '#9c9282', 0, g.fine)
  g.box(0, E, 6, 6.2, -0.02, 0.3, TG); g.storey(0, E, 6.1, 7.1, TS); for (let s = 0.6; s < E - 1; s += 1.55) g.box(s, s + 1.1, 6.4, 6.85, 0, 0.05, '#cfc6b6', g.mid); g.box(0, E, 7.05, 7.25, -0.02, 0.22, TG)
  for (const m of [upper[1], upper[5]]) { g.plate([[m - 2, 5.6], [m - 1.4, 5.4], [m - 1.2, 5.9], [m + 1.2, 5.9], [m + 1.4, 5.4], [m + 2, 5.6], [m + 1.95, 7.3], [m - 1.95, 7.3]], 0.14, PEACH.c, g.body, 0.14); g.box(m - 0.9, m + 0.9, 6.3, 6.75, 0.14, 0.2, '#f3bf9f', g.mid) }
  g.storey(0, E, 7.1, 13.5, PEACH, upper.map(m => round(m, 7.45, 3.15)))
  for (const m of upper) { // frames with studs, a crown and a face
    for (const q of [m - 1.15, m + 1.15]) { g.box(q - 0.2, q + 0.2, 7.3, 10.6, 0, 0.12, '#f0b594'); g.box(q - 0.3, q + 0.3, 10.6, 10.85, 0, 0.24, '#f0b594', g.mid) }
    const b = g.bow(m, 1.55, 9.83, 0.77, 9), c = g.bow(m, 2.15, 9.83, 1.07, 9); for (let i = 0; i < 9; i++) g.plate([b[i], b[i + 1], c[i + 1], c[i]], i % 2 ? 0.2 : 0.1, '#f0b594', g.body, 0.18)
    const side = m === upper[1] || m === upper[5], mid = m > upper[1] + 1 && m < upper[5] - 1
    if (!mid) { g.oval(m, 12.45, 0.42, 0.42, 0.14, TG, g.body, 16); g.oval(m, 12.4, 0.2, 0.28, 0.2, '#e6e0d4', g.mid, 12); g.plate([[m - 1.9, 11.5], [m - 1.9, 11.75], [m, 13.15], [m + 1.9, 11.75], [m + 1.9, 11.5], [m, 12.85]].map(q => q as P2), side ? 0.4 : 0.22, side ? TG : '#f0b594', g.body, side ? 0.4 : 0.22) }
  }
  g.box(0, E, 11.35, 11.55, -0.02, 0.12, '#f0b594', g.mid); for (let s = 0.3; s < E; s += 0.42) if (s < piers[1] || s > piers[4]) g.box(s, s + 0.18, 11.1, 11.35, 0, 0.12, '#f0b594', g.fine)
  for (const s of piers) { g.box(s - 0.44, s + 0.44, 7.2, 13.6, 0, 0.24, TG); g.box(s - 0.5, s + 0.5, 11, 11.3, 0, 0.32, '#cfc6b6', g.mid) }
  for (const [a, b] of [[0, 0.45], [E - 0.45, E]]) { g.box(a, b, 1.1, H, 0, 0.2, TG) }
  // The name between the windows and the upper row
  g.box(piers[1] + 0.5, piers[4] - 0.5, 11.75, 13.15, 0, 0.26, '#cfc6b6'); g.box(piers[1] + 0.68, piers[4] - 0.68, 11.93, 12.97, 0.26, 0.29, '#c2b9a9', g.mid); const u = 0.088, text = 'TEATRO DE ROMEA', wide = [...text].reduce((n, c) => n + (c === ' ' ? 3.4 : c === 'M' ? 7.1 : 6.5), -1.5) * u; letters(g, text, E / 2 - wide / 2, 12.14, u, 0.3, '#8f2f2a')
  g.box(0, E, 13.45, 13.7, -0.02, 0.28, TG); g.box(0, E, 13.7, 14, -0.02, 0.6, TG)
  const small = [...x([1.8, 3.2, 4.65, 7.15, 8.45, 9.7, 11, 12.3]), ...x([24.8, 26.1, 27.4, 28.65, 29.95, 32.45, 33.9, 35.3])]
  g.storey(0, E, 13.9, H, PEACH, [...small.map((m): Win => ({ m, w: 0.72, y: 14.2, h: 1.35, arch: 0.25, frame: W, trim: '#f0b594', wide: 0.08 })), ...x([15, 18.5, 22]).map((m): Win => ({ m, w: 1.05, y: 14.15, h: 1.75, arch: 0.35, frame: W, trim: '#f0b594', wide: 0.1 }))])
  for (const s of piers) { g.box(s - 0.42, s + 0.42, 13.95, H + 0.5, 0, 0.3, TG); g.plate([[s - 0.34, 16], [s + 0.34, 16], [s + 0.2, 15.1], [s, 14.8], [s - 0.2, 15.1]], 0.42, '#cfc6b6', g.mid, 0.12) }
  g.box(0, E, H, H + 0.3, -0.05, 0.55, TG); g.box(0, E, H + 0.3, H + 0.55, -0.3, 0.2, TG); g.back(0, E, H, H + 0.55, -0.3, TG); for (let s = 0.7; s < E; s += 1.45) if (s < piers[1] || s > piers[4]) g.plate([[s - 0.14, H + 0.55], [s + 0.14, H + 0.55], [s, H + 0.85]], 0.1, TG, g.mid, 0.12)
  for (const s of [0.5, piers[0], piers[5], E - 0.5]) g.plate([[s - 0.42, H + 0.5], [s + 0.42, H + 0.5], [s + 0.36, H + 1], [s, H + 1.55], [s - 0.36, H + 1]], 0.3, TG, g.body, 0.5)
  // Three silver wheels
  const a = piers[1], b = piers[4]
  g.plate([[a - 0.5, H + 0.3], [b + 0.5, H + 0.3], [b + 0.5, H + 0.9], ...[22, 18.5, 15].flatMap((q, i): P2[] => [[q * k + 1.75, H + 0.75], [q * k, H + 1.55], ...(i < 2 ? [] : [[q * k - 1.75, H + 0.75] as P2])]), [a - 0.5, H + 0.9]], 0.34, SILVER, g.body, 0.6)
  for (const m of x([15, 18.5, 22])) { g.ring(m, 2, H + 1.75, 1, 0.42, 0.42, SILVER, 0.5, g.body); g.oval(m, H + 1.75, 1.15, 1.15, 0.2, '#b7c3ca', g.body, 24); g.ring(m, 2, H + 1.75, -1, -0.3, 0.42, SILVER, 0.4, g.body); g.oval(m, H + 1.75, 0.68, 0.68, 0.36, '#dfe6e9', g.body, 20); g.oval(m, H + 1.75, 0.5, 0.5, 0.4, '#5b5049', g.mid, 18); g.oval(m, H + 1.7, 0.22, 0.32, 0.5, '#d9cdb8', g.mid, 12); g.ring(m, 3.1, H + 1.75, 1.55, 0.06, 0.12, SILVER, 0.06); for (let i = 0; i <= 6; i++) { const q = (i / 6) * Math.PI; g.oval(m + Math.cos(q) * 1.6, H + 1.75 + Math.sin(q) * 1.6, 0.1, 0.1, 0.16, SILVER, g.mid, 8) } }
  for (const m of [...x([16.75, 20.25]), a, b]) g.plate([[m - 0.42, H + 0.8], [m + 0.42, H + 0.8], [m + 0.3, H + 1.5], [m, H + 1.95], [m - 0.3, H + 1.5]], 0.5, '#e3eaed', g.body, 0.3)
  // The canopy of iron and glass
  const p = 11.8 * k, q = 25.3 * k
  g.box(p, q, 6.35, 6.6, 0, 4.1, SILVER); g.box(p, q, 6.6, 6.75, 0.2, 3.9, '#aebdc4'); for (const [s, e] of [[p, p + 0.12], [q - 0.12, q]]) g.box(s, e, 6.05, 6.95, 0, 4.1, SILVER); g.box(p, q, 6.05, 6.95, 4, 4.12, SILVER)
  for (let s = p + 0.2; s < q; s += 0.42) g.plate([[s - 0.18, 6.05], [s + 0.18, 6.05], [s, 5.72]], 4.1, SILVER, g.mid, 0.05)
  for (const s of [...x([13.3, 16.7, 20.3, 23.8])]) { g.end(s, 4.6, 6.35, 0, 0.3, '#2c3033', 1, g.body); for (let i = 0; i < 10; i++) { const o = (i / 10) ** 1.4 * 3.4, e = ((i + 1) / 10) ** 1.4 * 3.4, yy = (v: number) => 6.35 - 1.75 * (1 - v / 3.4) ** 2; g.box(s - 0.05, s + 0.05, yy(o), Math.min(6.36, yy(e) + 0.12), o, e, '#2c3033', g.mid) } }
  for (const s of x([12.2, 14.9, 18.5, 22.1, 24.9])) g.plate([[s - 0.2, 6.95], [s + 0.2, 6.95], [s + 0.16, 7.25], [s, 7.5], [s - 0.16, 7.25]], 4.12, '#e3eaed', g.mid, 0.12)
}
function theatreSide(g: Front) { // two rows of round windows, the first part in the colours of the front
  const E = g.long, first = g.H > 15, H = 13.4, p = plain('#dd8f6b'), W = '#f4f1ea', n = Math.max(1, Math.round(E / 3.25)), ms = at(n, 0.3, E - 0.3), T = '#cfc2ae'
  const top = first ? g.H : H
  g.box(0, E, 0, 1.3, 0, 0.28, '#dcc9a2', g.body, 17); g.storey(0, E, 0, 6.2, first ? TS : p, ms.map((m, i) => ({ m, w: 1.45, y: i % 5 === 2 ? 0 : 1.5, h: i % 5 === 2 ? 4.5 : 3.1, arch: 0.72, frame: W, door: i % 5 === 2 ? '#8b9aa0' : undefined, trim: first ? '#aaa08f' : '#d27f5b', wide: 0.2, grille: i % 5 !== 2, set: 0.4 })))
  g.box(0, E, 6.1, 6.4, -0.02, 0.26, T); g.storey(0, E, 6.3, H - 0.7, first ? PEACH : p, ms.map(m => ({ m, w: 1.5, y: 7.4, h: 3.6, arch: 0.75, frame: W, many: 2, trim: T, wide: 0.24, deep: 0.1, set: 0.4 })))
  g.box(0, E, H - 0.75, H - 0.5, -0.02, 0.24, T); g.box(0, E, H - 0.5, H - 0.1, -0.02, 0.5, T); g.panel(0, E, H - 0.1, H, 0.02, T)
  if (first) { g.storey(0, E, H, top, PEACH, ms.map(m => ({ m, w: 0.8, y: 14.2, h: 1.35, arch: 0.25, frame: W }))); g.box(0, E, top, top + 0.55, -0.3, 0.45, TG) }
}
function theatreRoof(t: Batch) {
  tileRing(t, [[-215.4, -364.1], [-214.1, -421.4], [-177.2, -420.4], [-178.3, -363.3]], 13.4, 0.5, 3.1, 0.9, '#8fb09c')
  gable(t, [[-209.6, -368.6], [-208.6, -421.4], [-182.6, -420.6], [-183.6, -368.8]], 17, 3.4, '#b98768', 0, '#cf9d7e')
}

// ---------------------------------------------------------------- around Plaza de Julián Romea

function campuzano(g: Front) { // dark red over cream, with a large coat of arms
  const E = g.long, C = plain('#ecd79c'), S = '#f0dda6', R = plain('#7c464a'), H = 16.6, ms = [2.9, 6.9, E / 2, E - 6.9, E - 2.9].map(q => (E > 18 ? q : q)), D = '#33272a', c = E / 2
  g.box(0, E, 0, 1, 0, 0.08, '#4c4c54', g.body, 17)
  g.storey(0, E, 0, 5.8, C, [...ms.filter((_, i) => i !== 2).flatMap((m): Win[] => [{ m, w: 1.25, y: 2.5, h: 2.35, frame: D, rail: 0.3, slab: S }, { m, w: 1.2, y: 0, h: 1.75, dark: true }]), { m: c, w: 2.1, y: 0, h: 4.4, door: '#2f2523', trim: S, wide: 0.42, deep: 0.16, set: 0.4 }]); for (let y = 1.4; y < 5.6; y += 0.6) g.panel(0, E, y, y + 0.03, 0.01, '#cdb67c', 0, g.fine)
  g.box(0, E, 5.65, 5.95, -0.02, 0.3, S); g.box(c - 2.1, c + 2.1, 5.5, 5.95, 0, 0.95, S)
  g.storey(0, E, 5.9, 11.1, R, ms.map((m, i) => ({ m, w: 1.4, y: 6.05, h: 3.5, frame: D, trim: S, wide: 0.32, deep: 0.12, hood: 'flat', rail: i === 2 ? 0.95 : 0.65, long: i === 2 ? 4 : 2.6, slab: S })))
  g.box(0, E, 11, 11.2, -0.02, 0.24, S)
  g.storey(0, E, 11.1, 14.4, R, [...ms.filter((_, i) => i !== 2).flatMap(m => [-0.95, 0.95].map((k): Win => ({ m: m + k, w: 1.12, y: 11.25, h: 2.55, arch: 0.56, frame: D, trim: S, wide: 0.2, rail: 0 }))), ...[-0.85, 0, 0.85].map((k): Win => ({ m: c + k, w: 0.56, y: 12.2, h: 1.5, arch: 0.28, frame: D, trim: S, wide: 0.12 }))])
  g.plate([[c - 0.7, 10.35], [c + 0.7, 10.35], [c + 0.95, 11.2], [c + 0.75, 12.2], [c, 12.5], [c - 0.75, 12.2], [c - 0.95, 11.2]], 0.5, '#dcc48c', g.body, 0.5); g.oval(c, 11.4, 0.6, 0.75, 0.56, '#cdb277', g.mid, 16, 0.15); for (const k of [-1, 1]) g.plate([[c + k * 0.7, 10.9], [c + k * 1.55, 11.9], [c + k * 1.45, 11.1]], 0.4, '#dcc48c', g.mid, 0.25); g.column(c, 0.3, 12.4, 12.95, 0.24, '#dcc48c', 0.8)
  g.box(0, E, 14.25, 14.45, -0.02, 0.3, S); g.box(0, E, 14.45, 14.75, -0.02, 0.6, S); g.panel(0, E, 14.7, 15.7, -0.25, '#3d444c'); g.glass(0.5, E - 0.5, 14.8, 15.65, -0.22, '#6b747c', 12)
  g.box(0, E, 15.7, 16.2, -0.3, 0.55, S); g.box(0, E, 16.2, 16.45, -0.3, 0.85, S); g.box(0, E, 16.45, H, -0.3, 0.95, '#b8744f')
}
function campuzanoSide(g: Front) { // the first part like the front, then new brick with narrow windows
  const E = g.long, a = 6, R = plain('#7c464a'), S = '#f0dda6', D = '#33272a'
  const i = E > 20 ? E - a : 0, B = plain('#d9a582') // it ends at the square on the right
  g.storey(0, i, 0, 15.6, B, at(8, 0.6, i - 0.6).flatMap(m => [1, 4.6, 8.2, 11.8].map((y): Win => ({ m, w: 0.85, y, h: 2.3, frame: '#4a3a32' })))); g.storey(i, E, 0, 5.8, plain('#ecd79c'), [{ m: i + a / 2, w: 1.25, y: 2.5, h: 2.35, frame: D, rail: 0.3, slab: S }]); g.box(i, E, 5.65, 5.95, -0.02, 0.3, S)
  g.storey(i, E, 5.9, 11.1, R, [{ m: i + a / 2, w: 1.4, y: 6.05, h: 3.5, frame: D, trim: S, wide: 0.32, hood: 'flat', rail: 0.65, slab: S }]); g.storey(i, E, 11.1, 14.4, R, [{ m: i + a / 2, w: 1.12, y: 11.25, h: 2.55, arch: 0.56, frame: D, trim: S, wide: 0.2, rail: 0.5, slab: S }]); g.panel(i, E, 14.4, 15.7, 0, S)
  g.box(0, E, 15.6, 16.2, -0.3, 0.55, S); g.box(0, E, 16.2, 16.6, -0.3, 0.85, '#b8744f')
}
function brickAndWine(g: Front) { // old brick, a dark red floor on top
  const E = g.long, B = brick('#c3a283'), O = '#a4643c', ms = at(Math.max(2, Math.round(E / 3.1)), 0.4, E - 0.4), T = '#c9ab8a'
  shops(g, 0, E, 4, Array.from({ length: Math.max(1, Math.round(E / 5)) }, (_, i) => shopOf([11, 17][i % 2], 5 + i * 2)), brick('#b08f70'), T, 11)
  g.storey(0, E, 4, 7.6, B, ms.map(m => ({ m, w: 1.3, y: 4.3, h: 2.6, frame: O, trim: T, wide: 0.18, many: 1 }))); g.box(0, E, 4.05, 4.25, 0, 0.85, '#cdbfa8'); g.rail(0.1, E - 0.1, 4.25, 5.3, 0.8, { k: 0, c: IRON }, 0)
  g.box(0, E, 7.55, 7.8, -0.02, 0.18, T); g.storey(0, E, 7.6, 10, B, ms.flatMap(m => [-0.45, 0.45].map(k => ({ m: m + k, w: 0.62, y: 8.2, h: 1, frame: O })))); g.box(0, E, 9.85, 10.1, -0.02, 0.22, T)
  g.storey(0, E, 10, 13.2, plain('#734145'), ms.map(m => ({ m, w: 1.4, y: 10.5, h: 2, frame: '#e9ecee', many: 2 }))); g.box(0, E, 13.2, 13.4, -0.05, 1, '#c9bca6'); g.box(0, E, 13.4, 13.55, -0.05, 1.1, '#b07050')
}
function vinader(g: Front) { // brick with stone corners, five windows wide, large tiled roof
  const E = g.long, B = brick('#b58a72'), S = '#dcc8a4', D = '#3a2c26', n = Math.max(2, Math.round(E / 4.1)), ms = at(n, 0.9, E - 0.9), gate = E > 15 ? Math.floor(n / 2) : -1
  g.box(0, E, 0, 1, 0, 0.12, S, g.body, 17); g.storey(0, E, 0, 4.6, B, ms.map((m, i) => (i === gate ? { m, w: 2.1, y: 0, h: 3.7, door: '#46352a', trim: S, wide: 0.4, deep: 0.16 } : { m, w: 1.35, y: 1, h: 2.6, frame: D, trim: S, wide: 0.24, grille: true })))
  g.box(0, E, 4.5, 4.75, -0.02, 0.16, S)
  g.storey(0, E, 4.6, 8.9, B, ms.map((m, i) => ({ m, w: 1.4, y: 4.95, h: 2.9, frame: D, trim: S, wide: 0.24, deep: 0.1, hood: i === gate ? 'round' : 'flat', rail: 0.7, slab: S }))); if (gate >= 0) { g.oval(ms[gate], 4.45, 0.6, 0.5, 0.3, '#cdb68c', g.body, 14, 0.12) }
  g.box(0, E, 8.8, 9, -0.02, 0.12, S); g.storey(0, E, 8.9, 12.6, B, ms.map(m => ({ m, w: 1.35, y: 9.5, h: 1.9, frame: '#8a99a5', trim: S, wide: 0.22, many: 2, rail: 0.06 })))
  g.quoins(0, 1, 12.4, 1, S, 0.5); g.quoins(E, 1, 12.4, -1, S, 0.5); g.box(0, E, 12.5, 12.75, -0.02, 0.35, S); g.box(0, E, 12.75, 13, -0.02, 0.7, S)
}
const guirao = (four: boolean) => (g: Front) => { // orange brick between grey stone pillars
  const E = g.long, B = brick('#d9744c'), S = '#b9b9b0', D = '#5a2f28', ms = at(four ? 4 : Math.round(E / 3.1), 0.9, E - 0.9), y = [4.4, 8, 11.4], H = 15.4
  g.storey(0, E, 0, 4.4, stone(S), ms.map((m, i) => ({ m, w: 2, y: 0, h: 3.4, dark: i % 2 === 0, frame: D, many: 2 }))); g.box(0, E, 4.1, 4.4, -0.02, 0.5, S)
  for (let f = 0; f < 3; f++) g.storey(0, E, y[f], f < 2 ? y[f + 1] : H - 0.9, B, ms.map(m => ({ m, w: 1.25, y: y[f] + 0.2, h: f === 2 ? 2.35 : 2.55, arch: f === 2 ? 0.62 : 0, frame: D, leaf: '#6b3a30', trim: S, wide: 0.24, deep: 0.1, hood: f === 2 ? undefined : 'flat', rail: 0.85, long: 2.3, slab: S })))
  for (const v of [6.6, 10, 13.2]) g.box(0, E, v, v + 0.14, -0.02, 0.06, S, g.mid)
  for (const s of [0.35, E - 0.35]) { g.box(s - 0.35, s + 0.35, 0, H - 0.8, 0, 0.18, S, g.body, 17); g.box(s - 0.4, s + 0.4, 10.6, 11, 0, 0.26, '#cdcdc5', g.mid) }
  g.box(0, E, H - 0.95, H - 0.75, 0, 0.1, '#2f3f7a'); g.cornice(0, E, H - 0.2, 1, S, 1.1); for (let v = H + 0.3; v < H + 2.6; v += 0.22) g.box(0.5, E - 0.5, v, v + 0.1, -1.6, -1.5, '#6b4a3a', g.mid); g.box(0.4, E - 0.4, H + 2.6, H + 2.8, -4, -1.4, '#cfd2d2')
}
function redModern(g: Front) { const E = g.long; g.storey(0, E, 0, 4, stone('#8d8478'), [{ m: E / 2, w: E - 1.2, y: 0, h: 3.2, dark: true }]); for (let f = 0; f < 4; f++) g.storey(0, E, 4 + f * 3, 7 + f * 3, plain('#a9594e'), [{ m: E / 2, w: Math.max(0.6, E - 1.8), y: 4.5 + f * 3, h: 1.9, frame: '#2f3437', trim: '#efe6da', wide: 0.08, many: 2 }]); g.box(0, E, 16, 16.3, -0.05, 0.3, '#b0483d') }
/** Brown brick with dark glass bays between concrete slabs. */
const darkBays = (c: string, floors: number, H: number, attic = false) => (g: Front) => {
  const E = g.long, B = brick(c), K = '#b9b1a4', G = '#4a3b33', y0 = 4.2, h = (H - y0) / floors, n = Math.max(1, Math.round(E / 6.2)), w = E / n
  g.panel(0, E, 0, y0, -0.9, '#2f2a27', 0, g.body); g.flat(0, E, 0.02, -0.9, 0, '#a59e92', false, g.body); g.flat(0, E, y0, -0.9, 0, K, true, g.body, 0, 0.6)
  for (let i = 0; i < n; i++) { g.shop(i * w + 0.5, (i + 1) * w - 0.5, 3.5, shopOf([11, 6, 9, 13, 8][i % 5], 1 + ((i * 3) % 11)), 9, -0.85); g.box(i * w, i * w + 0.5, 0, y0, -0.9, 0, B.c, g.body, 20); g.box((i + 1) * w - 0.5, (i + 1) * w, 0, y0, -0.9, 0, B.c, g.body, 20) }
  for (let f = 0; f < floors; f++) {
    const y = y0 + f * h
    g.storey(0, E, y, y + h, B, Array.from({ length: n }, (_, i): Win => ({ m: (i + 0.78) * w, w: 1.15, y: y + 0.5, h: 1.95, frame: G, trim: K, wide: 0.1 })))
    for (let i = 0; i < n; i++) { const a = i * w + 0.55, b = a + w * 0.48; g.box(a - 0.1, b + 0.1, y + 0.12, y + 0.42, 0, 0.95, K); g.box(a - 0.1, b + 0.1, y + 2.55, y + 2.8, 0, 0.95, K); g.glass(a, b, y + 0.42, y + 2.55, 0.85, G, 3); g.end(a, y + 0.42, y + 2.55, 0, 0.85, G, -1, g.body); g.end(b, y + 0.42, y + 2.55, 0, 0.85, G, 1, g.body) }
  }
  if (attic) { g.box(0, E, H, H + 0.25, -2, 0.4, K); g.rail(0, E, H + 0.25, H + 1.2, 0.35, { k: 0, c: '#3a3c3e' }); g.panel(0, E, H + 0.25, H + 2.7, -1.9, '#8a7466', 0, g.body, 0.8); g.glass(0.8, E - 0.8, H + 0.3, H + 2.3, -1.85, G, Math.max(2, Math.round(E / 2.4))); g.box(0, E, H + 2.7, H + 2.95, -2, 0.7, '#c4805c') } else { g.box(0, E, H, H + 0.25, -0.1, 0.75, K); g.box(0, E, H + 0.25, H + 0.4, -0.1, 0.85, '#b8744f') }
}
function rosyHouse(g: Front) { // beside the church: rosy brick and pale stone frames
  const E = g.long, B = brick('#b28672'), S = '#e3cfa4', D = '#5a3a2c', n = Math.max(1, Math.round(E / 3.6)), ms = at(n, 0.4, E - 0.4)
  g.storey(0, E, 0, 4.4, stone('#cdbb98'), ms.map((m, i) => (i % 3 === 1 ? { m, w: 1.7, y: 0, h: 3.1, door: '#5b4030', trim: S } : { m, w: 1.3, y: 1, h: 2.2, frame: D, grille: true, trim: S }))); g.box(0, E, 4.3, 4.6, -0.02, 0.2, S)
  g.storey(0, E, 4.4, 9.3, B, ms.map(m => ({ m, w: 1.35, y: 4.8, h: 3, frame: D, trim: S, wide: 0.34, deep: 0.12, hood: 'flat', rail: 0.55, slab: S }))); g.storey(0, E, 9.3, 12.2, B, ms.map(m => ({ m, w: 1.35, y: 9.9, h: 1.15, frame: D, trim: S, wide: 0.26, deep: 0.08, many: 2 })))
  g.box(0, E, 12.1, 12.6, -0.02, 0.14, S); g.box(0, E, 12.6, 12.9, -0.02, 0.55, '#d3ab63'); for (let s = 0.3; s < E; s += 0.6) g.box(s - 0.1, s + 0.1, 12.4, 12.6, 0, 0.45, '#d3ab63', g.mid); g.box(0, E, 12.9, 13.05, -0.02, 0.75, '#b98a68')
}
function brickBalconies(g: Front) { // red brick, white balconies, restaurant below
  const E = g.long, B = brick('#b0573f'), W = '#e9e4da'; shops(g, 0, E, 4.1, Array.from({ length: Math.max(1, Math.round(E / 4.6)) }, (_, i) => shopOf([16, 6, 23, 7][i % 4], 6 - (i % 4))), brick('#7a2f2a'), '#7a2f2a', 11)
  flats(g, 0, E, 4.1, g.H, 4, 'bwbwb'.repeat(3).slice(0, Math.max(2, Math.round(E / 3))), B, { trim: W, slab: W, frame: '#dfe3e3', bars: '#8b979d', reach: 0.6 }); g.box(0, E, g.H, g.H + 0.2, -0.05, 0.95, W); g.box(0, E, g.H + 0.2, g.H + 0.36, -0.05, 1.05, '#a8623f')
}
function glassHouse(g: Front) { // narrow, a white wall of glass
  const E = g.long, W = '#eef0ef', wide = E > 9; g.shop(0, wide ? 6 : E, 4.1, shopOf(5, 3), 9); if (wide) g.wall(6, E, 0, 4.1, stone('#b7ad9e')); flats(g, 0, E, 4.1, g.H, 4, wide ? 'WwWwWwWw'.slice(0, Math.round(E / 3)) : '.', plain('#c9b9a6'), { trim: W, frame: W })
  if (!wide) g.bay(0.6, E - 0.6, [4.4, 7.4, 10.4, 13.4, g.H - 0.3], 0.6, { c: W, n: 4, low: 0.55 }); g.box(0, E, g.H, g.H + 0.3, -0.05, 0.4, W)
}

export const NORTH: House[] = [
  { name: 'Santo Domingo', s: -1, at: [-112, -378], far: 22, fit: true, bare: true, h: h => (h > 15 ? LV[4] : h < 12 ? 11.6 : 14.8), side: '#c7a98a',
    fronts: [[[[-107.7, -374.9], [-102.4, -376.4]], tower('door')], [[[-102.4, -376.4], [-103.9, -381.4]], tower('front')], [[[-104.2, -381.3], [-106.5, -389.4]], chapel], [[[-106.3, -389.4], [-108, -394.8]], tower('front')], [[[-108, -394.8], [-113.2, -393.4]], tower('top')],
      [[[-103.9, -381.4], [-109.3, -379.8]], tower('top')], [[[-109.3, -379.8], [-107.7, -374.9]], tower('top')], [[[-111.5, -387.9], [-106.3, -389.4]], tower('top')], [[[-113.2, -393.4], [-111.5, -387.9]], tower('top')],
      [[[-104, -355.3], [-109, -374.6]], redHouse], [[[-121.6, -351.2], [-107.6, -354.5], [-104, -355.3]], redSide], [[[-157.6, -382.1], [-152.2, -361.9]], westFront], [[[-108, -394.8], [-109.1, -398.6], [-109.8, -399], [-110.6, -399.3], [-111.7, -399.2], [-129.1, -392]], churchWall], [[[-130.1, -390.4], [-153.7, -384.6]], churchWall]],
    roof: churchRoof, loose: (f, t) => { const e = f(ARCH_E, 11.3), w = f(ARCH_W, 11.3); arch(e, w, true, t); arch(w, null, false, t) } },
  { name: 'Colegio Cierva Peñafiel', s: 229, at: [-118, -419], far: 22, fit: true, bare: true, h: h => (h > 9 ? 13.4 : h > 5 ? 10.3 : h), side: '#cdb88c',
    fronts: [[[[-110.9, -406.2], [-112.5, -412.8], [-117.1, -431.3], [-117.8, -431.1], [-119.2, -437.6]], school], [[[-119.2, -437.6], [-130.7, -435.1]], schoolWing], [[[-122, -403.3], [-110.9, -406.2]], schoolWing]],
    roof: t => { gable(t, [[-112.5, -412.8], [-117.1, -431.3], [-128.9, -429], [-123.6, -409.5]], 13.4, 1.7, '#c4957a', 4); gable(t, [[-122, -403.3], [-110.9, -406.2], [-112.5, -412.8], [-123.6, -409.5]], 10.3, 1.3, '#c4957a', 2.5); gable(t, [[-117.8, -431.1], [-119.2, -437.6], [-130.7, -435.1], [-128.9, -429]], 10.3, 1.3, '#c4957a', 2.5) } },
  { name: 'Casa Cerdá', s: 164, at: [-85, -420], far: 18, fit: true, h: h => (h > 24 && h < 27 ? 23 : h > 27 ? 25.6 : h > 18 ? 23 : h), side: '#dcd6cb', bare: true,
    fronts: [[[[-95.5, -433], [-97.1, -430.8], [-96.4, -427.4], [-93.1, -412.9], [-92.3, -409.1], [-90.1, -407.5], [-86.2, -407.6], [-75.8, -407.9], [-71.6, -407.9]], cerdaMain], [[[-78.5, -433.8], [-95.5, -433]], cerdaBack]], roof: cerdaDome },
  { name: 'round bays', s: 14, at: [-69, -422], far: 14, fit: true, h: h => (h < 27 ? 23 : 25.6), side: '#d9d3c7', fronts: [[[[-71.6, -407.9], [-64.1, -408.4], [-62.8, -409.9]], bowWindows], [[[-62.8, -409.9], [-63.2, -426.3], [-63.3, -429.8], [-63.4, -434.7]], bowWindows]] },
  { name: 'pale stone', s: 133, at: [-54, -422], far: 14, side: '#d3c8b6', fronts: [[[[-58.3, -434.8], [-57.9, -410.9], [-55.7, -408.8], [-48.8, -408.8]], stoneFlats]] },
  { name: 'brown bands', s: 5, at: [-36, -421], far: 18, side: '#a48b74', fronts: [[[[-48.8, -408.8], [-21.9, -409]], brownBands]] },
  { name: 'cream block', s: 63, at: [-19, -416], far: 12, side: '#ddd3c1', fronts: [[[[-21.9, -409], [-13.9, -409.1]], creamBlock('Wb', 8, '#ddd3c1', [shopOf(8, 6), shopOf(24, 3)])]] },
  { name: 'Palacio de los Pagán', s: 183, at: [-70, -333], far: 24, h: h => (h > 15 ? 18 : h), side: '#d3aa8c', bare: true, fronts: [[[[-84.6, -344.4], [-83.5, -319]], pagan([3, 7.8, 12.7, 17.6, 22.4], 2)], [[[-65.3, -351.9], [-84.6, -344.4]], pagan([2.2, 6.2, 10.35, 14.5, 18.5], null)], [[[-83.5, -319], [-67.8, -320.7], [-54.2, -322.6]], paganSouth]],
    roof: (t, c) => tileRing(t, [c(-65.3, -351.9), c(-84.6, -344.4), c(-83.5, -319), c(-54.2, -322.6)], 18, 0.95, 4.2, 1.5, '#c07a55') },
  { name: 'cream with balconies', s: 16, at: [-59, -347], far: 14, side: '#ddd0b6', fronts: [[[[-58.2, -354.6], [-65.3, -351.9]], creamBlock('bnb', 4, '#e2d3b4', [shopOf(17, 9), shopOf(16, 0)], { slab: '#efe6d2', frame: '#5a4538' })]] },
  { name: 'orange block', s: 77, at: [-52, -347], far: 14, side: '#c08a70', fronts: [[[[-50.9, -357.3], [-58.2, -354.6]], orangeBlock]] },
  { name: 'concrete and brick', s: 231, at: [-45, -347], far: 14, side: '#cdc3b4', fronts: [[[[-45.3, -359.4], [-50.9, -357.3]], concreteBlock]] },
  { name: 'dark red with arches', s: 193, at: [-39, -348], far: 16, h: h => (h > 15 && h < 21 ? 18.3 : h), side: '#a3666a', fronts: [[[[-40, -361.3], [-45.3, -359.4]], wineHouse]] },
  { name: 'grey flats', s: 137, at: [-33, -352], far: 16, side: '#cfc7bb', fronts: [[[[-35.3, -363.1], [-40, -361.3]], greyFlats]] },
  { name: 'old eaves', s: 109, at: [-27, -355], far: 14, h: h => (h > 15 && h < 18 ? 13.9 : h), side: '#b5aa98', bare: true, fronts: [[[[-28.1, -365.7], [-35.3, -363.1]], oldEaves]] },
  { name: 'beige corner', s: 162, at: [-17, -360], far: 14, side: '#ddcdb0', fronts: [[[[-17.9, -369.5], [-21, -368.4], [-28.1, -365.7]], creamBlock('Bw', 4, '#e0d0b2', [shopOf(18, 9), shopOf(11, 2)], { slab: '#efe6d2' })]] },
  { name: 'Palacio Almodóvar', s: 233, at: [-112, -334], far: 20, h: h => (h > 12 ? 15.4 : h), side: '#cdb79c', bare: true,
    fronts: [[[[-95.2, -319.4], [-103.3, -351.9]], almodovar([1.9, 4.9, 8, 11.2, 20.7, 24.1, 27.6, 31], 16, [4, 6], 32.7)], [[[-103.3, -351.9], [-121.6, -347], [-129.3, -346.2]], almodovar([2.2, 6, 9.8, 13.6, 17.4, 22.6], null)], [[[-106.2, -318.7], [-95.2, -319.4]], almodovar([1.9, 5.5, 9.1], null, [0, 1, 2])]] },
  { name: 'green onion', s: 51, at: [-101, -306], far: 16, h: h => (h > 15 && h < 21 ? 17.3 : h), side: '#ddd4c4', bare: true, fronts: [[[[-90.8, -303.5], [-92.2, -310.1], [-93.3, -313.6], [-95.5, -314.6], [-98.3, -314.3], [-115.5, -312.3]], onionHouse]], roof: onion },
  { name: 'white baskets', s: 13, at: [-98, -299], far: 12, h: h => (h > 24 ? 22.4 : h), side: '#d3c7b0', fronts: [[[[-88.7, -293.4], [-90.8, -303.5]], whiteBaskets]] },
  { name: 'yellow corner', s: 207, at: [-76, -308], far: 11, h: h => (h > 15 ? 16 : h), side: '#e6d09a', fronts: [[[[-83.3, -314.5], [-82.5, -300.5]], yellowCorner(7)], [[[-67.2, -316.8], [-75.5, -315.6], [-83.3, -314.5]], yellowCorner(99)]] },
  { name: 'Teatro Romea', s: -1, at: [-196, -390], far: 40, fit: true, bare: true, h: (h, x) => (h < 12 ? 16.4 : x < -205 || x > -186 ? 13.4 : 17), side: '#d9a084',
    fronts: [[[[-215.5, -357.5], [-178.4, -356.4]], theatre], [[[-214.1, -421.4], [-215.4, -364.1]], theatreSide], [[[-215.4, -364.1], [-215.5, -357.5]], theatreSide], [[[-178.4, -356.4], [-178.3, -363.3]], theatreSide], [[[-178.3, -363.3], [-177.2, -420.4]], theatreSide], [[[-177.2, -420.4], [-182.8, -420.5], [-208.4, -421.2], [-214.1, -421.4]], theatreSide]], roof: theatreRoof },
  { name: 'beside the church', s: 118, at: [-135, -357], far: 18, h: h => (h > 12 && h < 15 ? 12.9 : h), side: '#bb9a88', bare: true, fronts: [[[[-152.2, -361.9], [-148.8, -348.8]], rosyHouse], [[[-148.8, -348.8], [-143.1, -349.5], [-121.6, -351.2]], rosyHouse]] },
  { name: 'brown bays east', s: 153, at: [-142, -331], far: 22, h: h => (h > 15 && h < 21 ? 16.6 : h), side: '#a88570', bare: true, fronts: [[[[-157.2, -343.2], [-157.6, -317.9]], darkBays('#a9826c', 4, 16.6, true)], [[[-132, -345.9], [-140.8, -344.9], [-157.2, -343.2]], darkBays('#a9826c', 4, 16.6)], [[[-157.6, -317.9], [-152.4, -317.4], [-145.4, -316.8], [-141.8, -316.4], [-133.5, -316.2], [-130.3, -316.2]], darkBays('#a9826c', 4, 16.6)]],
    roof: t => gable(t, [[-157.8, -317.5], [-157.4, -343.6], [-131.8, -346.1], [-130, -316]], 19.6, 2.6, '#c98a66', 11) },
  { name: 'rosy bays south', s: 206, at: [-161, -300], far: 18, side: '#c79a84', fronts: [[[[-154, -314], [-173.4, -316.9]], darkBays('#c98d73', 4, 16.5)], [[[-173.4, -316.9], [-170.8, -300.9], [-166.7, -276.4]], darkBays('#c98d73', 4, 16.5)]] },
  { name: 'brick with rails', s: 38, at: [-149, -306], far: 10, side: '#b98a74', fronts: [[[[-146.8, -312.9], [-154, -314]], creamBlock('bwb', 4, '#b9755c', [shopOf(18, 1)], { slab: '#e6dcc8' }, true)]] },
  { name: 'white glass', s: 171, at: [-180, -305], far: 14, side: '#c9b9a6', fronts: [[[[-176.9, -317.6], [-183.7, -318.4]], glassHouse], [[[-173.7, -292.6], [-176.9, -317.6]], glassHouse]] },
  { name: 'red brick with balconies', s: 228, at: [-187, -305], far: 14, side: '#b9806c', fronts: [[[[-183.7, -318.4], [-193.1, -319.4]], brickBalconies], [[[-193.1, -319.4], [-191.3, -296.6], [-191, -292.4]], brickBalconies]] },
  { name: 'Palacio González Campuzano', s: 22, at: [-205, -306], far: 18, h: h => (h > 15 ? 16.4 : h), side: '#d3a88a', bare: true, fronts: [[[[-196, -320.3], [-217.2, -324.6]], campuzano], [[[-194.4, -293.4], [-195.1, -305.4], [-196, -320.3]], campuzanoSide]] },
  { name: 'old brick with a red floor', s: 192, at: [-225, -320], far: 12, h: h => (h > 12 ? 13.3 : h), side: '#b8957a', bare: true, fronts: [[[[-217.2, -324.6], [-232.6, -327.8], [-233.8, -327], [-234.2, -314.2]], brickAndWine]] },
  { name: 'Palacio Vinader', s: 129, at: [-245, -353], far: 14, h: h => (h > 12 ? 13 : h), side: '#b99480', bare: true, fronts: [[[[-238.6, -336.1], [-236.8, -356.8]], vinader], [[[-264.1, -342.6], [-241.4, -336.9], [-238.6, -336.1]], vinader], [[[-237.8, -357], [-237, -360.9]], redModern]], roof: t => gable(t, [[-262, -342.4], [-238.2, -335.6], [-236.3, -357], [-258, -358.5]], 13, 2.6, '#b98a6c', 9) },
  { name: 'orange brick', s: 172, at: [-247, -368], far: 13, h: h => (h > 15 ? 15.4 : h), side: '#c98f76', bare: true, fronts: [[[[-237, -360.9], [-236.6, -373.1]], guirao(true)], [[[-236.6, -373.1], [-255.5, -378.4]], guirao(false)]] },
]
