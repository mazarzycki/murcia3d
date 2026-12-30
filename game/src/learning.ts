import type { Batch } from './chunk'
import { brick, plain, stone, tileRing, type Front, type Win } from './fronts'
import { colour as tone, type P2 } from './granvia'
import { at, gable, tiled, turned, type House } from './parts'
import { L } from './textures'

/**
 * Three old neighbours on Avenida Alfonso X el Sabio: the Archaeological Museum, built as a house of culture by Luis Moya and José Luis León, the Jesús María
 * school, and the brick church of the convent of Santa Ana with its eight-sided tower. Outlines come from the land registry, roofs from the official aerial
 * photograph, the rest was described by eye on photographs of the land registry, the city and Wikimedia Commons. See FACTS.md.
 */
const IRON = '#26282b', DARK = '#3a332d'

// ---------------------------------------------------------------- the Archaeological Museum

const LIME = plain('#efe6cf'), ST = '#cfae78', ST2 = '#bb965f', RED = brick('#b4573f'), TILES = '#b06a48', EAVES = 13.2
/** Two floors of cream plaster with stone frames, a red brick floor below wide wooden eaves on iron brackets. */
function museumWall(g: Front, a: number, b: number, n: number, rich = true) {
  const ax = at(n, a + 0.5, b - 0.5)
  g.storey(a, b, 0, 4.75, LIME, ax.map((m): Win => ({ m, w: 1.15, y: 1.35, h: 2, set: 0.3, frame: '#5b4636', trim: ST, wide: 0.24, deep: 0.08, grille: true }))); g.box(a, b, 0, 0.85, -0.02, 0.12, ST2, g.body, L.stone)
  g.storey(a, b, 4.75, 9.35, LIME, ax.map((m): Win => ({ m, w: 1.15, y: 5.7, h: 2.35, set: 0.3, frame: '#4c3b30', leaf: '#5a4334', trim: ST, wide: 0.26, deep: 0.1 }))); g.box(a, b, 4.7, 4.85, -0.02, 0.06, '#dccba6', g.mid)
  if (rich) for (const m of ax) { // curved hoods, open in the middle, and a stone sill on brackets
    g.box(m - 0.98, m + 0.98, 8.32, 8.5, 0, 0.3, ST); for (const k of [-1, 1]) { const p: P2[] = [[m + k * 0.98, 8.5], [m + k * 0.16, 8.96], [m + k * 0.2, 9.1], [m + k * 0.6, 8.98], [m + k * 1.02, 8.62]]; g.plate(k > 0 ? p : [...p].reverse(), 0.28, ST, g.mid, 0.26) } g.oval(m, 8.78, 0.15, 0.2, 0.24, ST2, g.mid, 8); g.box(m - 0.86, m + 0.86, 5.28, 5.46, 0, 0.3, ST); for (const k of [-1, 1]) g.box(m + k * 0.62 - 0.1, m + k * 0.62 + 0.1, 4.98, 5.28, 0, 0.2, ST2, g.mid)
  }
  g.storey(a, b, 9.35, 11.75, RED, ax.map((m): Win => ({ m, w: 1, y: 9.95, h: 1.25, arch: 0.14, set: 0.22, frame: '#4a3a30' }))); g.box(a, b, 9.27, 9.42, -0.02, 0.07, '#d9c7a0', g.mid); g.panel(a, b, 11.75, EAVES, 0, '#f1ead8')
}
/** Wooden rafters below the tiles, and the iron brackets that carry them. */
const rafters = (g: Front, a: number, b: number) => { g.flat(a, b, EAVES - 0.16, 0, 0.98, '#5d4030', true, g.body, L.plain, 0.8); for (let s = a + 0.2; s < b; s += 0.62) g.box(s - 0.07, s + 0.07, EAVES - 0.32, EAVES - 0.14, 0, 0.95, '#4c3326', g.mid); for (const s of at(Math.max(1, Math.round((b - a) / 3.3)), a, b)) for (let k = 0; k < 6; k++) { const t = k / 6; g.box(s - 0.025, s + 0.025, 11.6 + t * 1.3, 11.6 + (t + 0.2) * 1.3, 0.05 + t * t * 0.75, 0.12 + t * t * 0.75, IRON, g.fine) } }
/** The short sides of the middle part. */
const cheek = (g: Front) => g.wall(0, g.long, 0, 14.1, stone(ST))
/** teeth: a corner with cut stones on the left (-1), on the right (1). */
const wing = (n: number, rich = true, teeth = 0) => (g: Front) => { const E = g.long; if (E < 2) { g.wall(0, E, 0, 9.35, LIME); g.wall(0, E, 9.35, 11.75, RED); g.panel(0, E, 11.75, EAVES, 0, '#f1ead8'); g.box(0, E, 0, 0.85, -0.02, 0.12, ST2, g.body, L.stone); return } museumWall(g, 0, E, n, rich); rafters(g, 0, E); if (teeth < 0) g.quoins(0, 0.85, 9.2, 1, ST, 0.46); if (teeth > 0) g.quoins(E, 0.85, 9.2, -1, ST, 0.46) }
/** The middle of the front: columns of golden stone carry a round balcony, above it the door with volutes, three windows and the gable with the arms. */
function portal(g: Front) {
  const E = g.long, m = E / 2, T = 14.1, S = stone(ST); g.storey(0, E, 0, 5, S, [{ m, w: 2.5, y: 0.3, h: 3.5, set: 1.1, door: '#4b3427' }], 0.05); g.storey(0, E, 5, 10.4, LIME, [{ m, w: 1.5, y: 5.35, h: 3.1, set: 0.35, frame: '#5d6f78', clear: true, many: 2 }])
  g.storey(0, E, 10.4, T, S, [m - 1.75, m, m + 1.75].map((s): Win => ({ m: s, w: 1.05, y: 11.1, h: 1.35, set: 0.25, frame: DARK, many: 2, clear: true })), 0.02)
  for (const [a, b] of [[0, 0.85], [E - 0.85, E]]) { g.box(a, b, 0, T, 0, 0.2, ST, g.body, L.stone); g.box(a - 0.08, b + 0.08, 10.2, 10.5, 0, 0.34, ST2, g.mid) }
  for (let y = 0.6; y < 10; y += 0.62) for (const [a, b] of [[0, 0.85], [E - 0.85, E]]) g.panel(a, b, y, y + 0.03, 0.206, ST2, L.plain, g.fine)
  // Steps, columns and the balcony on them, swelling out in the middle
  for (let i = 0; i < 2; i++) g.step(m - 2.6 + i * 0.3, m + 2.6 - i * 0.3, i * 0.15, 0.15 + i * 0.15, 2.7 - i * 0.4, '#c9b48e'); for (const k of [-1, 1]) for (const o of [1.75, 2.55]) { g.box(m + k * o - 0.32, m + k * o + 0.32, 0.3, 1.15, 0.75, 1.45, ST2, g.mid); g.column(m + k * o, 1.1, 1.15, 4.2, 0.27, ST, 0.88); g.box(m + k * o - 0.34, m + k * o + 0.34, 4.15, 4.42, 0.76, 1.44, ST2, g.mid) }
  g.box(m - 3.05, m + 3.05, 4.42, 4.95, 0, 1.6, ST, g.body, L.stone); const n = 12, line = Array.from({ length: n + 1 }, (_, i): P2 => { const t = i / n; return [m - 3.3 + 6.6 * t, 1.55 + Math.sin(t * Math.PI) * 0.65] }); for (let i = 0; i < n; i++) { const [a, d0] = line[i], [b, d1] = line[i + 1], d = (d0 + d1) / 2; g.box(a, b, 4.95, 5.18, 0, d, '#d9bc88', g.body); g.rail(a, b, 5.18, 6.2, d - 0.08, { k: 0, c: IRON }, i === 0 || i === n - 1 ? 0 : d - 0.08) }
  // The door above: pillars, a broken gable with leaves, volutes at the sides
  for (const k of [-1, 1]) { const x = m + k * 1.05; g.box(x - 0.22, x + 0.22, 5.18, 8.5, 0, 0.3, ST, g.body, L.stone); g.box(x - 0.3, x + 0.3, 8.3, 8.6, 0, 0.4, ST2, g.mid); g.oval(m + k * 1.62, 5.9, 0.34, 0.4, 0.14, ST2, g.mid, 12); g.oval(m + k * 1.52, 6.75, 0.2, 0.55, 0.12, ST, g.mid, 10); g.oval(m + k * 1.5, 7.55, 0.24, 0.28, 0.14, ST2, g.mid, 10); const p: P2[] = [[m + k * 1.6, 8.8], [m + k * 0.42, 9.62], [m + k * 0.5, 9.86], [m + k * 1.05, 9.62], [m + k * 1.72, 9.06]]; g.plate(k > 0 ? p : [...p].reverse(), 0.42, ST, g.body, 0.36) }
  g.box(m - 1.55, m + 1.55, 8.55, 8.82, 0, 0.46, ST); g.oval(m, 9.35, 0.46, 0.62, 0.36, '#d9bc88', g.mid, 14, 0.16); g.oval(m, 9.35, 0.24, 0.34, 0.4, ST2, g.mid, 10); g.vase(m, 9.85, 0.16, 0.2, ST)
  // The gable with the coat of arms on top
  g.box(-0.25, E + 0.25, T - 0.3, T, -0.1, 0.5, ST); g.board([[-0.3, T], [E + 0.3, T], [m, T + 2.15]], 0.12, ST, 0.5, L.stone); for (const k of [-1, 1]) { const p: P2[] = [[m + k * (m + 0.45), T], [m, T + 2.3], [m, T + 2.62], [m + k * (m + 0.6), T + 0.22]]; g.plate(k > 0 ? p : [...p].reverse(), 0.5, '#d9bc88', g.body, 0.62) }
  g.oval(m, T + 0.95, 0.5, 0.5, 0.16, ST2, g.mid, 14); g.oval(m, T + 0.95, 0.34, 0.34, 0.19, '#d9bc88', g.mid, 12); g.plate([[m - 0.62, T + 2.5], [m + 0.62, T + 2.5], [m + 0.7, T + 3.4], [m + 0.3, T + 3.95], [m - 0.3, T + 3.95], [m - 0.7, T + 3.4]], 0.3, ST, g.body, 0.4); g.oval(m, T + 3.1, 0.36, 0.42, 0.34, ST2, g.mid, 10, 0.12); g.box(m - 0.3, m + 0.3, T + 3.95, T + 4.25, -0.05, 0.3, '#d9bc88', g.mid)
}

// ---------------------------------------------------------------- the Jesús María school

const ROSE = plain('#e8d6bf'), TRIM = '#d8c3a6', BLIND = '#8f8577'
/** Four floors, windows in twos with brown blinds between flat pillars, a cornice, and a low attic below thin dark eaves. */
const school = (n: number, attic = true) => (g: Front) => {
  const E = g.long, H = 14.6, h = (H - 1.2) / 4; if (E < 3) { g.wall(0, E, 0, H, ROSE); g.box(0, E, H - 0.5, H, -0.05, 0.5, '#efe3d2'); return }
  g.box(0, E, 0, 1.2, -0.02, 0.1, '#c9b79e', g.body, L.stone); const w = E / n
  for (let f = 0; f < 4; f++) { const y = 1.2 + f * h, two = f > 1; g.storey(0, E, y, y + h, ROSE, at(n, 0, E).flatMap((m): Win[] => (two ? [-0.55, 0.55] : [0]).map(o => ({ m: m + o, w: two ? 0.82 : 1.7, y: y + 0.85, h: 1.75, set: 0.2, frame: BLIND, many: two ? 1 : 2, sill: true, trim: TRIM, wide: 0.07, deep: 0.04 })))); if (f === 1 || f === 3) g.box(0, E, y - 0.12, y + 0.06, -0.02, f === 1 ? 0.16 : 0.08, '#efe3d2', g.mid) }
  for (let i = 0; i <= n; i++) g.box(Math.max(0, i * w - 0.24), Math.min(E, i * w + 0.24), 1.2 + h, H - 0.6, 0, 0.06, '#eee0cc', g.mid); g.quoins(0, 1.2, H - 0.6, 1, TRIM, 0.5); g.quoins(E, 1.2, H - 0.6, -1, TRIM, 0.5); g.box(0, E, H - 0.6, H - 0.25, -0.02, 0.32, '#efe3d2'); g.box(0, E, H - 0.25, H, -0.05, 0.62, '#f4ebdc')
  if (attic) { g.back(0, E, H, H + 0.95, -0.24, TRIM); g.box(0, E, H, H + 0.18, -0.24, 0.04, TRIM); g.rail(0, E, H + 0.18, H + 0.82, -0.08, { k: 3, c: TRIM }); g.box(0, E, H + 0.82, H + 0.95, -0.26, 0.06, TRIM) }
}
/** The set-back attic: pairs of small windows. */
const attic = (n: number) => (g: Front) => { const E = g.long, y = 14.6, H = 17.4; g.storey(0, E, y, H, ROSE, at(n, 0, E).flatMap((m): Win[] => [-0.5, 0.5].map(o => ({ m: m + o, w: 0.62, y: y + 1, h: 1.2, set: 0.14, frame: '#e9ecec' })))); g.box(-0.6, E + 0.6, H - 0.12, H + 0.06, -0.4, 0.75, '#4a3a30', g.body); g.flat(0, E, H + 0.06, -2.5, 0.75, '#9c6a50', false, g.body) }
/** The entrance: a hall of six pillars with a balcony on top, wide steps, and the flags. */
function entrance(g: Front) {
  const E = g.long, H = 7.2, n = 4, C = '#eadcc6'; g.panel(0, E, 0.9, 5.7, -2.4, '#8f7f6b', L.plain, g.body, 0.75); for (const m of at(3, 0.8, E - 0.8)) { g.panel(m - 0.95, m + 0.95, 0.9, 4.3, -2.36, '#5b4231', L.plain, g.body); g.glass(m - 0.8, m + 0.8, 2.2, 4.1, -2.32, '#4a3528', 2, true) }
  // The landing is solid. Its front shows at ground level on either side of the steps.
  g.box(0, E, 0, 0.9, -2.4, 0, '#c9bda8', g.body, L.stone)
  g.flat(0, E, 5.7, -2.4, 0, '#d9cbb4', true, g.body, L.plain, 0.75); g.box(0, E, 5.7, 6.5, -0.4, 0.1, C, g.body); g.box(-0.15, E + 0.15, 6.5, H, -0.1, 0.5, '#f1e6d4'); for (const s of [0.42, E - 0.42]) g.box(s - 0.42, s + 0.42, 0.9, 5.7, -0.5, 0.06, C, g.body); for (let i = 1; i < n; i++) { const s = 0.42 + ((E - 0.84) * i) / n; g.box(s - 0.36, s + 0.36, 0.9, 1.2, -0.62, 0.1, TRIM, g.mid); g.column(s, -0.26, 1.2, 5.35, 0.3, C, 0.88); g.box(s - 0.38, s + 0.38, 5.35, 5.7, -0.64, 0.12, TRIM, g.mid) }
  for (let i = 0; i < 5; i++) g.step(0.9, E - 0.9, i * 0.18, 0.18 + i * 0.18, 1.75 - i * 0.35, '#cbbfa9')
  g.rail(0, E, H + 0.16, H + 0.95, -0.1, { k: 3, c: C }); g.box(0, E, H, H + 0.16, -0.24, 0.08, C); g.box(0, E, H + 0.95, H + 1.1, -0.26, 0.1, C); g.back(0, E, H + 0.95, H + 1.1, -0.26, C); for (const s of [0.2, E - 0.2]) { g.box(s - 0.2, s + 0.2, H, H + 1.2, -0.3, 0.12, C); g.vase(s, H + 1.2, 0.2, -0.1, TRIM) }
  for (const [i, c] of (['#d9ab2d', '#a3203c'] as const).entries()) { const s = E * 0.4 + i * 1.5; for (let k = 0; k < 7; k++) g.box(s - 0.022 + k * 0.025, s + 0.022 + k * 0.025, H + 0.9 + k * 0.26, H + 1.2 + k * 0.26, 0.05 + k * 0.14, 0.1 + k * 0.14, '#d9d4c6', g.fine); g.plate([[s + 0.16, H + 1.1], [s + 0.55, H + 0.95], [s + 0.62, H + 2.4], [s + 0.18, H + 2.7]], 0.85, c, g.mid); if (i === 0) g.plate([[s + 0.28, H + 1.06], [s + 0.42, H + 1], [s + 0.48, H + 2.49], [s + 0.3, H + 2.62]], 0.86, '#b3202c', g.mid) }
}

// ---------------------------------------------------------------- the church of Santa Ana

const BR = brick('#c6a688'), SAND = '#d3bd97', CLAY = '#b4704e'
/** Metres along the nave to the east (u) and to the south (v), from the corner in the west. */
const O: P2 = [-105.57, -475.01], P = (u: number, v: number): P2 => [O[0] + 0.999 * u + 0.043 * v, O[1] - 0.043 * u + 0.999 * v]
/** Rough brick with stone at the corners and a ledge at the top. */
function brickWall(g: Front, y0: number, y1: number, list: Win[] = [], teeth = true, d = 0) { const E = g.long; g.storey(0, E, y0, y1, BR, list, d); if (y0 < 1) g.box(0, E, 0, 0.75, -0.02, 0.1, '#bba98b', g.body, L.stone); if (teeth && E > 2) for (const [a, b] of [[0, 0.5], [E - 0.5, E]]) g.box(a, b, Math.max(y0, 0.75), y1, 0, 0.05, SAND, g.body, L.stone); g.box(0, E, y1 - 0.42, y1 - 0.2, -0.02, 0.2, SAND); g.box(0, E, y1 - 0.2, y1, -0.05, 0.42, '#dcc9a6') }
const barred = (m: number, y: number, w = 1.05, h = 1.45): Win => ({ m, w, y, h, arch: 0.18, set: 0.28, frame: DARK, clear: true, trim: '#e6d9bb', wide: 0.2, deep: 0.05, grille: true })
/** The low corner in front, two floors of barred windows. */
const annex = (n: number) => (g: Front) => brickWall(g, 0, 8.6, at(n, 0, g.long).flatMap(m => [barred(m, 2.35), barred(m, 5.6)]))
/** A tall wall that ends in a gable with balls of stone. */
const gabled = (y0: number, y1: number, rise: number, window: boolean) => (g: Front) => {
  const E = g.long, m = E / 2; brickWall(g, y0, y1, window ? [{ m, w: 2.1, y: 7.2, h: 4.2, arch: 1.05, set: 0.45, frame: '#6a5748', clear: true, trim: '#e6d9bb', wide: 0.26, deep: 0.07, many: 3 }] : []); if (!window) g.ring(m, 4.6, y1 - 4.4, 1.9, 0.3, 0.03, '#b08f72', 0.04)
  g.board([[0, y1], [E, y1], [m, y1 + rise]], 0, BR.c, 0.4, L.brickwork); for (const k of [-1, 1]) { const p: P2[] = [[m + k * (m + 0.35), y1 - 0.05], [m, y1 + rise], [m, y1 + rise + 0.32], [m + k * (m + 0.5), y1 + 0.18]]; g.plate(k > 0 ? p : [...p].reverse(), 0.28, SAND, g.body, 0.66) } for (const s of [0.2, m, E - 0.2]) { const y = s === m ? y1 + rise + 0.3 : y1 + 0.15; g.box(s - 0.2, s + 0.2, y, y + 0.55, -0.32, 0.08, SAND, g.mid); g.oval(s, y + 0.85, 0.24, 0.3, -0.02, '#c8c3b4', g.mid, 10); g.column(s, -0.12, y + 0.55, y + 1.15, 0.2, '#c8c3b4', 0.7) }
}
const OCT: P2 = P(13.1, -6.3), eight = (i: number, r: number): P2 => { const a = ((i + 0.5) / 8) * Math.PI * 2; return [OCT[0] + Math.cos(a) * r, OCT[1] + Math.sin(a) * r] }
/** Heights: chapels, apse and transept, the drum, its roof. */
const LOW = 7.4, HIGH = 13, DRUM = 17.2

export const LEARNING: House[] = [
  { name: 'Museo Arqueológico', s: 12, at: [-205, -646], far: 26, h: () => EAVES, fit: true, side: '#eadfc6', bare: true,
    fronts: [[[[-176.51, -637.71], [-177.8, -647.12]], wing(2, true, -1)], [[[-177.8, -647.12], [-176.8, -647.28]], cheek], [[[-176.8, -647.28], [-177.69, -655.32]], portal], [[[-177.69, -655.32], [-178.75, -655.2]], cheek], [[[-178.75, -655.2], [-179.99, -664.35]], wing(2, true, 1)],
      [[[-179.99, -664.35], [-190.56, -662.92]], wing(2, true, -1)], [[[-190.56, -662.92], [-190.37, -661.5], [-191.59, -661.34], [-192.93, -662.34], [-194.07, -662.59], [-195.5, -662.43], [-196.55, -661.9], [-197.39, -660.37], [-199.02, -660.14], [-199.43, -663.52]], g => museumWall(g, 0, g.long, 3)], [[[-199.43, -663.52], [-233.17, -658.91]], wing(9)],
      [[[-233.17, -658.91], [-231.72, -648.07], [-235.15, -647.6], [-234.05, -639.53], [-230.47, -640.02], [-228.95, -628.84]], wing(7)], [[[-228.95, -628.84], [-195.21, -633.47]], wing(9)], [[[-195.21, -633.47], [-195.69, -637.01], [-187.09, -638.27], [-186.72, -636.33]], wing(3)], [[[-186.72, -636.33], [-176.51, -637.71]], wing(2, true, 1)]],
    roof: (t: Batch) => {
      tileRing(t, [[-180.05, -664.35], [-233.17, -658.91], [-228.95, -628.84], [-176.45, -636.6]], EAVES, 1, 5.4, 2.1, TILES)
      gable(t, [[-192.4, -644.2], [-193.6, -654.6], [-176.9, -655.6], [-176, -647]], 14.1, 2.1, TILES) // behind the gable of the front
    } },
  { name: 'Colegio Jesús María', s: 222, at: [-92, -582], far: 48, h: h => (h > 15 ? 14.6 : h), fit: true, side: '#e2d0b8', bare: true,
    fronts: [[[[-109, -599.44], [-116.18, -598.22]], school(2)], [[[-65.82, -606.99], [-109, -599.44]], school(12)], [[[-116.18, -598.22], [-114.03, -583.66], [-110.23, -560.97]], school(11)], [[[-110.23, -560.97], [-102.23, -562.3], [-59.63, -569.66]], school(14)], [[[-59.63, -569.66], [-55.19, -570.42]], school(1)], [[[-114.03, -583.66], [-123.36, -582.2]], g => { const E = g.long; g.wall(0, E, 0, 7.2, ROSE); g.box(0, E, 6.5, 7.2, -0.05, 0.4, '#f1e6d4') }], [[[-123.36, -582.2], [-121.78, -572.65]], entrance], [[[-121.78, -572.65], [-112.41, -574.22]], g => { const E = g.long; g.wall(0, E, 0, 7.2, ROSE); g.box(0, E, 6.5, 7.2, -0.05, 0.4, '#f1e6d4') }]],
    loose: f => { for (const [p, n] of [[[[-66, -606.4], [-108.5, -598.95]], 14], [[[-108.5, -598.95], [-107.2, -591.1]], 2], [[[-103.4, -571.2], [-102, -562.85]], 2], [[[-102, -562.85], [-60, -570.1]], 14]] as [P2[], number][]) attic(n)(f(p, 17.4)); for (const p of [[[-107.2, -591.1], [-64.6, -598.6]], [[-61.4, -578.3], [-103.4, -571.2]], [[-64.6, -598.6], [-66, -606.4]], [[-60, -570.1], [-61.4, -578.3]]] as P2[][]) { const g = f(p, 17.4); g.wall(0, g.long, 14.6, 17.4, ROSE) } },
    roof: (t: Batch) => { gable(t, [[-65.4, -607], [-109.2, -599.4], [-107.8, -590.6], [-64, -598.1]], 17.42, 1.5, '#a86f52', 4); gable(t, [[-60.8, -578.9], [-104, -571.8], [-102.6, -562.2], [-59.4, -569.6]], 17.42, 1.5, '#a86f52', 4) } },
  { name: 'church of Santa Ana, corner', s: -1, at: [-102, -472], far: 6, h: () => 8.6, side: BR.c, bare: true, fronts: [[[[-105.57, -475.01], [-104.73, -469.24]], annex(2)], [[[-104.73, -469.24], [-103.04, -468.91], [-97.93, -469.15]], annex(2)]],
    roof: (t, c) => { const a = c(-105.6, -475), b = c(-104.7, -469.2), d = c(-97.9, -469.2), e = c(-98, -475.2), up = ([x, z]: P2, y: number) => [x, y, z]; tiled(t, up([b[0] - 0.3, b[1] + 0.35], 8.6), up([d[0], d[1] + 0.35], 8.6), up(e, 10.1), up(a, 10.1), CLAY); tiled(t, up([a[0] - 0.4, a[1]], 8.6), up([b[0] - 0.4, b[1] + 0.35], 8.6), up(a, 10.1), up(a, 10.1), CLAY) } },
  { name: 'church of Santa Ana', s: -1, at: [-83, -484], far: 14, h: () => LOW, side: BR.c, bare: true,
    fronts: [[[[-109.16, -498.44], [-105.57, -475.01]], g => { const E = g.long; brickWall(g, 0, LOW, [barred(4, 3.4), barred(9.4, 3.4), barred(E - 3, 3.4)], false) }], [[[-73.55, -499.8], [-109.16, -498.44]], g => brickWall(g, 0, LOW, at(7, 0, g.long).map(m => barred(m, 3.6)))], [[[-97.93, -469.15], [-63.86, -470.76]], g => { brickWall(g, 0, LOW, [barred(16, 3.6), barred(21, 3.6), barred(31, 3.6)]); // the door of the church, with its stone frame
      const m = 26; g.panel(m - 1.15, m + 1.15, 0, 3.6, 0.03, '#5b3f2d', L.plain, g.body); g.ring(m, 2.3, 3.4, 0.7, 0.4, 0.22, SAND, 0.2, g.body); for (const k of [-1, 1]) { g.box(m + k * 1.75 - 0.3, m + k * 1.75 + 0.3, 0, 4.6, 0, 0.35, SAND, g.body, L.stone) } g.box(m - 2.3, m + 2.3, 4.6, 5.1, 0, 0.5, '#dcc9a6'); g.box(m - 0.9, m + 0.9, 5.1, 6.7, 0, 0.3, SAND, g.body, L.stone); g.panel(m - 0.45, m + 0.45, 5.3, 6.4, 0.31, '#8f7a5e', L.plain, g.mid) }]],
    loose: f => {
      // The high parts: the choir in the west, the transept with its window over the square, the nave, and the tower over the crossing
      const w = (a: P2, b: P2, draw: (g: Front) => void, high = HIGH) => draw(f([a, b], high)), flat = (y0: number, y1: number, l: Win[] = []) => (g: Front) => brickWall(g, y0, y1, l)
      const N = -11.6, S = -1, t0 = 7.65, t1 = 18.4, back = -18, front = 6.02, end = 41.6
      w(P(1.9, N), P(1.9, S), gabled(4, HIGH, 2.6, false)); w(P(1.9, S), P(t0, S), flat(LOW - 1, HIGH)); w(P(t0, N), P(1.9, N), flat(LOW - 1, HIGH))
      w(P(t0, front), P(t1, front), gabled(0, HIGH, 2.4, true)); w(P(t1, back), P(t0, back), gabled(LOW - 1, HIGH, 2.4, false)); w(P(t0, S), P(t0, front), flat(LOW - 1, HIGH)); w(P(t1, front), P(t1, S), flat(LOW - 1, HIGH)); w(P(t0, back), P(t0, N), flat(LOW - 1, HIGH)); w(P(t1, N), P(t1, back), flat(LOW - 1, HIGH))
      const lights = (g: Front) => at(4, 1.5, g.long - 1.5).map((m): Win => ({ m, w: 1.3, y: 9.3, h: 2, arch: 0.65, set: 0.35, frame: '#6a5748', clear: true, trim: '#e6d9bb', wide: 0.18, deep: 0.05 })); w(P(t1, S), P(end, S), g => brickWall(g, LOW - 1, HIGH - 0.6, lights(g))); w(P(end, N), P(t1, N), g => brickWall(g, LOW - 1, HIGH - 0.6, lights(g))); w(P(end, S), P(end, N), gabled(LOW - 1, HIGH - 0.6, 2.2, false))
      for (let i = 0; i < 8; i++) { const g = f([eight(i + 1, 5.5), eight(i, 5.5)], DRUM), E = g.long; g.storey(0, E, HIGH - 1, DRUM, BR, [{ m: E / 2, w: 1.35, y: 14.2, h: 2, arch: 0.67, set: 0.4, frame: DARK, clear: true, trim: '#e6d9bb', wide: 0.2, deep: 0.06, many: 2 }]); for (const [a, b] of [[0, 0.35], [E - 0.35, E]]) g.box(a, b, HIGH - 1, DRUM - 0.4, 0, 0.05, SAND, g.body, L.stone); g.box(0, E, DRUM - 0.4, DRUM - 0.18, -0.02, 0.2, SAND); g.box(0, E, DRUM - 0.18, DRUM, -0.05, 0.42, '#dcc9a6') }
    },
    roof: (t: Batch) => {
      const up = (p: P2, y: number) => [p[0], y, p[1]], roof = (u0: number, v0: number, u1: number, v1: number, y: number, rise: number, along: boolean) => gable(t, along ? [P(u1, v0), P(u0, v0), P(u0, v1), P(u1, v1)] : [P(u0, v0), P(u0, v1), P(u1, v1), P(u1, v0)], y, rise, CLAY)
      roof(2.2, -11.9, 7.9, -0.7, HIGH + 0.02, 2.6, true); roof(7.35, -17.7, 18.7, 5.7, HIGH + 0.02, 2.4, false); roof(18.2, -11.9, 41.4, -0.7, HIGH - 0.58, 2.2, true)
      // Low chapels beside the nave, and the wing in the north
      tiled(t, up(P(18.4, 6.3), LOW), up(P(41.9, 6.3), LOW), up(P(41.9, -1), LOW + 1.9), up(P(18.4, -1), LOW + 1.9), CLAY); tiled(t, up(P(31, -23.4), LOW), up(P(18.4, -23.4), LOW), up(P(18.4, -11.6), LOW + 2.4), up(P(31, -11.6), LOW + 2.4), CLAY); tiled(t, up(P(18.4, -23.4), LOW), up(P(-2.8, -23.4), LOW), up(P(-1.2, -11.6), LOW + 2.4), up(P(18.4, -11.6), LOW + 2.4), CLAY); tiled(t, up(P(-3.3, -23.6), LOW), up(P(-0.3, 0), LOW), up(P(1.9, -1), LOW + 1.4), up(P(1.9, -11.6), LOW + 1.4), CLAY)
      for (let i = 0; i < 8; i++) tiled(t, up(eight(i + 1, 6), DRUM), up(eight(i, 6), DRUM), up(eight(i, 0.5), DRUM + 3.1), up(eight(i + 1, 0.5), DRUM + 3.1), i % 2 ? CLAY : '#bd7a57')
      turned(t, OCT[0], OCT[1], [[0.6, DRUM + 2.95], [0.45, DRUM + 3.3], [0.3, DRUM + 3.5], [0.42, DRUM + 3.8], [0.1, DRUM + 4.1], [0.05, DRUM + 5.4]], '#a9a293', 8); const k = tone(IRON), y = DRUM + 5; t.quad([[OCT[0] - 0.4, y, OCT[1]], [OCT[0] + 0.4, y, OCT[1]], [OCT[0] + 0.4, y + 0.06, OCT[1]], [OCT[0] - 0.4, y + 0.06, OCT[1]]], [0, 0, 1], k, L.plain, true)
    } },
]
