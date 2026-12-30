import { brick, plain, stone, tileRing, type Front, type Paint, type Win } from './fronts'
import { Row, type P2 } from './granvia'
import { porch } from './nooks'
import { at, letters, shopOf, shops, type House } from './parts'
import { L } from './textures'

/**
 * The houses along Avenida Alfonso X el Sabio: flats of the nineteen-sixties and seventies with bands, wavy balconies and round corners, two public offices, and the
 * low bank with its black eaves. Outlines come from the land registry, everything else was described by eye on its photographs and on those of the city.
 * The museum, the school and the convent church are in learning.ts, trees, lamps and flower boxes in avenue.ts. See FACTS.md.
 */
type Strip = [wide: number, draw: (g: Front, a: number, b: number, y: number, high: number, f: number) => void]
/** Floors between two heights, made of upright strips from left to right. The widths are scaled to fill the wall. */
function floors(g: Front, a: number, b: number, y0: number, y1: number, n: number, strips: Strip[]) {
  const all = strips.reduce((s, q) => s + q[0], 0), high = (y1 - y0) / n
  for (let f = 0; f < n; f++) { let s = a; for (const [w, draw] of strips) { const e = s + (w / all) * (b - a); draw(g, s, e, y0 + f * high, high, f); s = e } }
}
const sheet = (p: Paint) => (p.m === 'brick' ? L.brickwork : p.m ? L.stone : L.plain)
const wall = (w: number, p: Paint): Strip => [w, (g, a, b, y, h) => g.wall(a, b, y, y + h, p)]
interface Pane { h?: number; low?: number; trim?: string; frame?: string; many?: number; n?: number; rail?: string; cloth?: string[]; grille?: boolean }
/** Windows of w metres, n of them side by side. */
const win = (wide: number, p: Paint, w = 1.3, o: Pane = {}): Strip => [wide, (g, a, b, y, h) => g.storey(a, b, y, y + h, p, at(o.n ?? 1, a, b).map((m): Win => ({
  m, w: Math.min(w, (b - a) / (o.n ?? 1) - 0.14), y: y + (o.low ?? 0.95), h: o.h ?? 1.4, set: 0.16, frame: o.frame ?? '#eceeed', trim: o.trim, wide: 0.09, deep: 0.035, many: o.many, rail: o.rail ? 0 : undefined, bars: o.rail, grille: o.grille, cloth: o.cloth && g.dice() < 0.25 ? o.cloth[Math.floor(g.dice() * o.cloth.length)] : undefined })))]
interface Deep { back: string; deep?: number; reach?: number; slab?: string; bar?: string; wall?: string; high?: number; shut?: number; cloth?: string[]; many?: number }
/** A balcony cut into the house: its rail is of bars or a solid wall, some were closed with glass, awnings hang in others. */
const recess = (wide: number, p: Paint, o: Deep): Strip => [wide, (g, a, b, y, h) => {
  const D = o.deep ?? 1.3, r = o.reach ?? 0.35, slab = o.slab ?? '#dcd8cd', top = y + h - 0.16, w = b - a, shut = g.dice() < (o.shut ?? 0.28)
  g.box(a, b, y - 0.16, y + 0.06, -0.02, r + 0.04, slab, g.body); g.panel(a, b, top, y + h - 0.14, 0, slab)
  if (shut) g.glass(a + 0.06, b - 0.06, y + (o.wall ? 0.95 : 0.1), top, Math.max(0.02, r - 0.12), '#e9ecec', o.many ?? Math.max(2, Math.round(w / 1.3)))
  else {
    g.panel(a, b, y, top, -D, o.back, L.plain, g.body, 0.66); g.glass(a + w * 0.12, a + w * 0.56, y + 0.08, y + 2.25, -D + 0.04, '#e3e5e3', 2); if (w > 4.4) g.glass(a + w * 0.68, a + w * 0.9, y + 0.95, y + 2.25, -D + 0.04, '#e3e5e3', 1)
    g.flat(a, b, top, -D, 0, '#c7c2b6', true, g.body, L.plain, 0.62); g.end(a, y, top, -D, 0, p.c, 1, g.body, sheet(p), 0.72); g.end(b, y, top, -D, 0, p.c, -1, g.body, sheet(p), 0.72)
    if (o.cloth && g.dice() < 0.5) g.drape(a + 0.08, b - 0.08, top - 0.05, y + 1.75, 0.02, r + 0.42, o.cloth[Math.floor(g.dice() * o.cloth.length)])
  }
  if (o.wall) { g.box(a, b, y + 0.06, y + (o.high ?? 0.95), r - 0.14, r + 0.02, o.wall, g.body); if (o.bar) g.box(a, b, y + (o.high ?? 0.95) + 0.08, y + (o.high ?? 0.95) + 0.14, r - 0.09, r - 0.03, o.bar, g.mid) }
  else g.rail(a + 0.03, b - 0.03, y + 0.06, y + 1.08, r, { k: 0, c: o.bar ?? '#e6e8e6' }, 0)
}]
/** The edge of a flat roof. */
const crown = (g: Front, a: number, b: number, y: number, h: number, c: string, out = 0.1) => { g.box(a, b, y, y + h, -0.28, out, c); g.back(a, b, y, y + h, -0.28, c) }
/** Kinds of shops here, without cafés: every house takes its own numbers. */
const shop = (kind: number, name: number) => shopOf(kind, name)

// ---------------------------------------------------------------- east side, from the square to the roundabout

const TAN = plain('#d2a569'), PALE = '#ecdfc4'
/** Ochre house at Plaza de Santa Ana: stone teeth at the corner, low iron rails, one long balcony. */
const ochre = (axes: number, long: boolean, way: 1 | -1, ids: number[]) => (g: Front) => {
  const E = g.long, G = 4.05, H = 19.6, h = (H - G) / 5
  shops(g, 0, E, G - 0.45, ids, plain('#e9d9b4')); g.panel(0, E, G - 0.45, G, 0, '#e0c894'); g.box(0, E, 0, 0.85, -0.02, 0.05, '#a7a199', g.mid)
  for (let f = 0; f < 5; f++) { const y = G + f * h, big = way < 0 ? axes - 1 : 0; g.storey(0, E, y, y + h, TAN, at(axes, 0.6, E - 0.6).map((m, i): Win => ({ m, w: i === big ? 1.7 : 1.05, y: y + 0.75, h: 1.75, set: 0.2, trim: PALE, wide: 0.13, deep: 0.05, many: i === big ? 2 : 1, frame: '#e9e6dc', rail: 0, bars: '#2b2b2c' }))) }
  if (long) { const y = G + 0.1, [a, b] = [E * 0.2, E * 0.8]; g.box(a, b, y - 0.14, y, 0, 0.85, PALE); g.rail(a, b, y, y + 1.05, 0.82, { k: 0, c: '#2b2b2c' }, 0) }
  g.quoins(way > 0 ? 0 : E, G, H - 0.5, way, '#bcb19c', 0.5); g.box(0, E, G - 0.08, G + 0.08, 0, 0.12, PALE); g.box(0, E, H - 0.45, H - 0.2, -0.02, 0.16, PALE); g.box(0, E, H - 0.2, H, -0.05, 0.55, '#f1ead8'); g.drape(0.4, E * 0.42, 3.45, 2.75, 0.02, 1.15, '#9b9a94')
}

const WHITE = plain('#e9e6dd'), PARA = '#efece4', YEL = ['#dcb84a', '#d6ae3c']
/** The house of the building engineers: broad white balconies around the corners, yellow awnings below them. */
const engineers = (strips: string, first: (g: Front) => void) => (g: Front) => {
  const E = g.long, G = 7.1, H = 22.7, deep: Deep = { back: '#cfc9bb', deep: 1.2, reach: 1.25, wall: PARA, high: 1.05, slab: PARA, bar: '#9fae9f', shut: 0.12, cloth: YEL }, K: Record<string, Strip> = { b: recess(5, WHITE, deep), B: recess(7.6, WHITE, deep), w: win(2.9, WHITE, 1.75, { many: 2, frame: '#c9cbc6' }), s: win(2, WHITE, 0.95, { frame: '#c9cbc6' }), x: wall(0.9, WHITE) }
  floors(g, 0, E, G, H, 5, [...strips].map(c => K[c])); g.wall(0, E, 3.75, G, WHITE, []); for (const m of at(Math.round(E / 4.4), 0, E)) { g.glass(m - 0.95, m + 0.95, 5.15, 6.35, 0.02, '#cfd2cf', 2); g.box(m - 1.02, m + 1.02, 5.07, 5.15, 0, 0.08, '#cfcabd', g.mid) }
  first(g); crown(g, 0, E, H, 1, PARA, 0.06); for (let s = 0.5; s < E - 0.4; s += 3.1) g.panel(s, s + 0.03, G, H, 0.008, '#d2cec3', L.plain, g.fine)
}
/** Its ground floor towards the avenue: small shops, the door between black and white slats, and a dark café at the corner. */
function engineersFront(g: Front) {
  const E = g.long; shops(g, 0, 9.4, 3.4, [shop(23, 3), shop(2, 8)], WHITE); g.panel(0, 9.4, 3.4, 3.75, 0, '#dcd8cd')
  g.panel(9.4, 16.6, 0, 3.75, -0.5, '#1d1f21', L.plain, g.body); g.flat(9.4, 16.6, 3.75, -0.5, 0.2, '#2a2c2e', true); for (let i = 0; i < 24; i++) g.box(9.5 + i * 0.3, 9.62 + i * 0.3, 0, 3.5 - Math.abs(Math.sin(i * 1.3)) * 0.7, -0.1, 0.12, i % 5 === 2 ? '#8f9294' : '#eceeed', g.mid); g.box(9.4, 16.6, 3.5, 3.95, 0, 0.24, '#e9ebea'); letters(g, 'APAREJADORES', 10.3, 4.12, 0.055, 0.02, '#8c8a83')
  g.panel(16.6, E, 0, 3.75, 0, '#2d2b2b'); g.shop(17, E - 0.4, 2.75, shop(18, 7), 9, 0.03); g.box(16.6, E, 2.75, 4.35, 0.02, 0.2, '#2f2a29'); g.drape(16.9, E - 0.2, 2.95, 2.55, 0.2, 1.5, '#4c4a48'); g.oval(E - 3.2, 3.6, 0.95, 0.55, 0.22, '#c9342f', g.mid, 20); g.oval(E - 3.2, 3.6, 0.85, 0.46, 0.23, '#2f2a29', g.mid, 20); letters(g, 'BULEVAR', E - 3.75, 3.44, 0.026, 0.24, '#7fd0c2')
}
const engineersSide = (g: Front) => { const E = g.long; g.panel(0, E, 0, 3.75, 0, '#2d2b2b'); shops(g, 0, E, 3.2, [shop(9, 5), shop(12, 2), shop(24, 9), shop(4, 6), shop(20, 1), shop(26, 4)], stone('#8f8b84')); g.box(0, E, 3.2, 3.85, 0, 0.16, '#3a3635') }

const CON = plain('#c1a27c'), CON2 = '#ab8d69'
/** The offices of the state: rough brown concrete, long strips of windows in steel boxes, and one floor open like a shelf with the flags. */
const offices = (H: number, base: number, open: boolean) => (g: Front) => {
  const E = g.long, n = 3, h = (H - base - 1.3) / n, a = 0.75, b = E - 0.75
  if (base) { g.wall(0, E, 0, base, plain('#e4ded0'), [], -0.02); g.box(0, E, 0, 0.9, -0.02, 0.06, '#8c5b41', g.mid, L.brickwork) }
  if (E < 6) { g.wall(0, E, base, H, CON); crown(g, 0, E, H, 0.35, CON.c, 0.02); return }
  g.wall(0, E, base, H, CON, open ? [{ a: 2.2, b: E - 2.2, y0: base + h + 0.55, y1: base + 2 * h - 0.25 }] : []); if (base) g.flat(0, E, base, -0.6, 0, CON2, true, g.body)
  for (let f = 0; f < n; f++) { const y = base + f * h + 1.05; if (open && f === 1) continue
    g.box(a, b, y, y + 1.75, 0, 0.42, '#8d8f8f', g.body); g.glass(a + 0.1, b - 0.1, y + 0.18, y + 1.68, 0.44, '#5b5550', Math.round((b - a) / 1.35), true); g.box(a, b, y - 0.1, y + 0.05, 0, 0.62, '#73706a', g.mid); for (let s = a; s < b; s += 2.7) g.box(s, s + 0.06, y + 0.18, y + 1.68, 0.44, 0.5, '#6b6863', g.fine) }
  if (open) {
    const y0 = base + h + 0.55, y1 = base + 2 * h - 0.25; g.panel(2.2, E - 2.2, y0, y1, -2.2, '#57483a', L.plain, g.body, 0.6); g.glass(3, E - 3, y0 + 0.7, y1 - 0.3, -2.15, '#4b4640', 16, true); g.flat(2.2, E - 2.2, y0, -2.2, 0, CON2, false, g.body); g.flat(2.2, E - 2.2, y1, -2.2, 0, CON2, true, g.body, L.plain, 0.6); g.end(2.2, y0, y1, -2.2, 0, CON2, 1, g.body); g.end(E - 2.2, y0, y1, -2.2, 0, CON2, -1, g.body); g.box(2.2, E - 2.2, y0, y0 + 0.5, -0.2, 0.3, CON.c)
    // Flags of the region, the country and the union
    for (const [i, c] of (['#8e1c3a', '#d8a92c', '#27418f'] as const).entries()) { const s = E * 0.36 + i * 1.5; for (let k = 0; k < 8; k++) g.box(s - 0.025 + k * 0.03, s + 0.025 + k * 0.03, y0 + 0.2 + k * 0.28, y0 + 0.5 + k * 0.28, 0.2 + k * 0.17, 0.25 + k * 0.17, '#d9d4c6', g.fine); g.plate([[s + 0.2, y0 + 0.5], [s + 0.62, y0 + 0.3], [s + 0.72, y0 + 2.1], [s + 0.24, y0 + 2.4]], 1.15, c, g.mid); if (i === 1) g.plate([[s + 0.31, y0 + 0.45], [s + 0.51, y0 + 0.36], [s + 0.6, y0 + 2.18], [s + 0.36, y0 + 2.32]].map(([x, y]): P2 => [x + 0.14, y]), 1.16, '#b3202c', g.mid) }
  }
  crown(g, 0, E, H, 0.35, CON.c, 0.02); for (const s of [0.02, E - 0.32]) g.panel(s, s + 0.3, base, H, 0.012, CON2, L.plain, g.mid)
}

const GOLD = plain('#d9ab3f'), W = '#f0ebdd', IRON = '#26282b'
/** Golden yellow, white frames, a cream floor above the café. */
const golden = (strips: string, ids: number[], cafe: boolean) => (g: Front) => {
  const E = g.long, G = 7.2, H = 25.8, K: Record<string, Strip> = { w: win(2.3, GOLD, 1.35, { trim: W, frame: '#5b4236' }), b: recess(3.7, GOLD, { back: '#b5812b', reach: 0.6, slab: W, bar: IRON, shut: 0.2, cloth: ['#2c5a45', '#c9b57e'] }), W: win(2.7, GOLD, 2, { trim: W, frame: '#5b4236', many: 2 }) }
  floors(g, 0, E, G, H, 6, [...strips].map(c => K[c])); g.wall(0, E, 3.5, G, plain('#efe3c0')); for (const m of at(Math.round(E / 3.1), 0, E)) g.storey(m - 1, m + 1, 4.55, 6.1, plain('#efe3c0'), [{ m, w: 1.5, y: 4.6, h: 1.3, set: 0.12, frame: '#4a4642', many: 2 }], 0.02)
  if (cafe) { g.panel(0, E, 0, 3.5, 0, '#8a5733'); shops(g, 0, E, 2.85, ids, plain('#8a5733'), undefined, 9, 0.03); for (let s = 0.1; s < E; s += 0.42) g.panel(s, s + 0.035, 2.85, 3.5, 0.012, '#6d4224', L.plain, g.fine) } else { shops(g, 0, E, 3.2, ids, plain('#efe3c0')); g.panel(0, E, 3.2, 3.5, 0, '#dccfa9') }
  g.box(0, E, 6.45, 7, 0, 0.18, '#2d4a3e'); g.box(0, E, 7, 7.2, 0, 0.42, W); crown(g, 0, E, H, 0.9, GOLD.c); g.box(0, E, H - 0.12, H + 0.1, 0, 0.4, W)
}
/** The round corner of the golden house: five floors of windows in four parts, and the door of the café. */
function goldenCorner(g: Front) {
  const E = g.long, G = 7.2, H = 25.8, h = (H - G) / 6, m = E / 2, a = 0.55, b = E - 0.55; g.wall(0, E, 3.5, G, plain('#efe3c0'))
  for (let f = 0; f < 6; f++) { const y = G + f * h; g.wall(0, E, y, y + h, GOLD, [{ a, b, y0: y + 0.75, y1: y + 2.5 }]); g.box(a - 0.14, b + 0.14, y + 2.5, y + 2.66, 0, 0.1, W, g.mid); g.box(a - 0.14, b + 0.14, y + 0.6, y + 0.75, 0, 0.16, W, g.mid); g.box(a - 0.14, a, y + 0.75, y + 2.5, 0, 0.1, W, g.mid); g.box(b, b + 0.14, y + 0.75, y + 2.5, 0, 0.1, W, g.mid); g.glass(a, b, y + 0.75, y + 2.5, -0.12, '#5b4236', 4); g.rail(a, b, y + 0.75, y + 1.35, 0.12, { k: 0, c: IRON }, 0) }
  g.panel(0, E, 0, 3.5, 0, '#8a5733'); g.panel(m - 1.1, m + 1.1, 0, 2.7, 0.01, '#23262a', L.plain, g.body); g.glass(m - 1, m + 1, 0.06, 2.6, 0.03, '#2a2d30', 2, true); g.drape(0.1, E - 0.1, 3.4, 2.95, 0.02, 1.5, '#efe8d4'); g.box(0, E, 6.45, 7, 0, 0.18, '#2d4a3e'); g.box(0, E, 7, 7.2, 0, 0.42, W); crown(g, 0, E, H, 0.9, GOLD.c); g.box(0, E, H - 0.12, H + 0.1, 0, 0.4, W)
}
/** Points on an arc from one corner to another that swells out by rise metres. */
export function swell(a: P2, b: P2, rise: number, n = 7): P2[] {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ex = (b[0] - a[0]) / l, ez = (b[1] - a[1]) / l
  return Array.from({ length: n + 1 }, (_, i): P2 => { const t = i / n, d = Math.sin(t * Math.PI) * rise; return [a[0] + ex * l * t - ez * d, a[1] + ez * l * t + ex * d] })
}

const RB = brick('#a55c4a'), GREYC = '#cbc7bd'
/** Red-brown brick in upright bands with white blinds between them. */
const redBrick = (strips: string, H: number, bars = true) => (g: Front) => {
  const E = g.long, G = 4.1, n = Math.round((H - G) / 3.1), K: Record<string, Strip> = { w: win(2.6, RB, 1.6, { h: 1.55, trim: '#e6e2d8', frame: '#f1f2f0' }), x: wall(1.2, RB), n: wall(0.5, RB) }
  g.storey(0, E, 0, G, RB, at(Math.max(1, Math.round(E / 3.4)), 0, E).filter(() => E > 3).map((m): Win => ({ m, w: 1.7, y: 1.35, h: 1.6, set: 0.2, frame: '#e4e3dd', many: 2, grille: bars }))); floors(g, 0, E, G, H, n, [...strips].map(c => K[c])); for (const s of [0, E - 0.45]) if (E > 6) g.box(s, s + 0.45, G, H, 0, 0.22, RB.c, g.body, L.brickwork); g.box(0, E, G - 0.1, G + 0.1, 0, 0.1, GREYC, g.mid); crown(g, 0, E, H, 0.8, RB.c, 0.22)
}

const PANEL = plain('#bfbbb0'), SLAB = '#cfccc3'
/** Long balconies behind heavy concrete walls with slots, dark behind, brown awnings here and there. */
function shelves(g: Front) {
  const E = g.long, G = 4.1, H = 28.9, n = 8, h = (H - G) / n
  shops(g, 0, E, G - 0.55, [shop(13, 5), shop(7, 9), shop(1, 7), shop(15, 6), shop(22, 3), shop(5, 10)], stone('#77756f')); g.box(0, E, G - 0.55, G, 0, 0.3, '#5f5d58')
  for (let f = 0; f < n; f++) { const y = G + f * h, D = -1.5; g.panel(0, E, y, y + h, D, '#7d705f', L.plain, g.body, 0.62); for (const m of at(9, 0, E)) if (g.dice() < 0.8) g.glass(m - 1.1, m + 1.1, y + 0.1, y + 2.35, D + 0.04, '#d9d8d2', 2); g.flat(0, E, y + h - 0.25, D, 0.1, '#b9b4a8', true, g.body, L.plain, 0.6); g.flat(0, E, y + 0.02, D, 0, '#a9a498', false, g.body)
    g.box(0, E, y - 0.25, y + 0.05, 0, 0.35, SLAB, g.body); g.box(0, E, y + 0.05, y + 0.95, 0.12, 0.35, SLAB, g.body); for (let s = 0.8; s < E - 1; s += 3.05) g.panel(s, s + 1.9, y + 0.3, y + 0.46, 0.355, '#5a564e', L.plain, g.mid); for (const s of [0, E * 0.33, E * 0.66, E - 0.25]) g.box(s, s + 0.25, y, y + h, D, 0.05, SLAB, g.body)
    if (g.dice() < 0.6) { const s = E * (0.05 + Math.floor(g.dice() * 3) * 0.32); g.drape(s, s + E * 0.24, y + h - 0.3, y + 1.5, 0.05, 0.75, '#9a5a3c') } }
  g.box(0, E, H - 0.25, H + 1.5, -0.4, 0.5, SLAB, g.body); g.back(0, E, H - 0.25, H + 1.5, -0.4, SLAB); for (let s = 0; s < E; s += 2.9) g.panel(s, s + 0.05, H - 0.25, H + 1.5, 0.505, '#a6a298', L.plain, g.mid)
}
/** Its blind side: concrete panels and one strip of slats. */
function blind(g: Front) {
  const E = g.long, G = 4.1, H = 28.9, s0 = E * 0.6; shops(g, 0, E, G - 0.55, [shop(8, 6), shop(24, 2)], stone('#77756f')); g.box(0, E, G - 0.55, G, 0, 0.12, '#5f5d58'); g.wall(0, E, G, H, PANEL); for (let y = G; y < H; y += 3.1) g.panel(0, E, y, y + 0.05, 0.01, '#9a968b', L.plain, g.mid); for (let s = 0; s < E; s += E / 7) g.panel(s, s + 0.045, G, H, 0.01, '#9a968b', L.plain, g.mid)
  g.panel(s0, s0 + 0.95, G + 0.3, H - 0.4, 0.015, '#6f6a62', L.plain, g.body); for (let y = G + 0.4; y < H - 0.5; y += 0.3) g.box(s0, s0 + 0.95, y, y + 0.1, 0.01, 0.1, '#a19b90', g.mid); g.box(0, E, H - 0.25, H + 1.5, -0.4, 0.3, SLAB, g.body); g.back(0, E, H - 0.25, H + 1.5, -0.4, SLAB); for (let k = 0; k < 6; k++) g.box(E - 0.7, E - 0.05, G + 3.2 + k * 3.1, G + 3.8 + k * 3.1, 0, 0.42, '#e4e3df', g.mid)
}

/** The low bank and shops at number 12: black glass below broad eaves that curve down, a chamfered corner, and a vault of glass over the passage. */
export const BANK: P2[] = [[-150.5, -762.4], [-152.4, -760.1], [-150.7, -750.6], [-146.2, -751.3], [-144.5, -741.9], [-133, -743.7], [-134.6, -753.8], [-130.6, -754.4], [-132.4, -764.7]]
function bank(f: (p: P2[], high?: number) => Front) {
  const K = '#17191c', H = 4.4
  BANK.forEach((p, i) => {
    const q = BANK[(i + 1) % BANK.length], g = f([p, q], H), E = g.long, street = i < 3 || i === 8
    if (E < 0.4) return
    if (i === 3 || i === 4) { shops(g, 0, E, 3.1, i === 3 ? [shop(19, 4), shop(3, 11)] : [shop(25, 7), shop(6, 5)], stone('#8d7a66')); g.box(0, E, 3.1, 3.55, 0, 0.1, '#9b8a75'); g.wall(0, E, 3.55, H + 0.5, plain('#cfc2ad')); crown(g, 0, E, H + 0.5, 0.2, '#b9ab95'); if (i === 4) g.flat(0, E, H + 0.52, -11, 0, '#b9ab95', false, g.body) }
    else if (street) { g.panel(0, E, 0, 0.4, 0, K); g.panel(0, E, 2.7, H, 0, K); if (E > 2) { g.glass(0.25, E - 0.25, 0.4, 2.7, -0.06, '#25282b', Math.max(1, Math.round(E / 1.5)), true); for (const s of [0, E - 0.25]) g.panel(s, s + 0.25, 0.4, 2.7, 0, K) } else g.panel(0, E, 0.4, 2.7, 0, K)
      const n = 7; for (let k = 0; k < n; k++) { const a0 = (k / n) * 1.5708, a1 = ((k + 1) / n) * 1.5708, d0 = 1.65 * (1 - Math.cos(a0)), d1 = 1.65 * (1 - Math.cos(a1)); g.drape(0, E, 2.75 + Math.sin(a1) * 1.05, 2.75 + Math.sin(a0) * 1.05 - 0.001, d1, d0, K) } g.box(0, E, 3.8, 4.45, 0, 1.68, '#1d2024', g.body); g.panel(0.2, E - 0.2, 4.02, 4.1, 1.69, '#3f6fa0', L.plain, g.mid); g.flat(0, E, 4.45, i === 8 ? -12.6 : -4, 1.68, '#5b5f62', false, g.body) }
    else g.wall(0, E, 0, H, plain('#d6cbb8'))
  })
  // The vault on the roof: milky glass between dark ribs
  const v = f([[-141.6, -752.2], [-147.4, -751.3]], 7), E = v.long, m = E / 2, R = 2.35, y = H + 0.3, line = v.bow(m, R * 2, y, R, 12); for (let k = 0; k < 12; k++) for (const d of [0, -4.4]) v.plate([line[k], line[k + 1], [m, y]], d, k % 2 ? '#c9d2d1' : '#d6dddb', v.body); for (let k = 0; k < 12; k++) { const b = f([[-141.6, -752.2], [-147.4, -751.3]], 7), [p, q] = [line[k], line[k + 1]]; b.plate([p, q, [q[0], q[1] + 0.1], [p[0], p[1] + 0.1]], 0.04, '#3a3733', b.mid, 4.5) } for (let k = 1; k < 5; k++) v.panel(m - R + k * 0.94 - 0.03, m - R + k * 0.94 + 0.03, y, y + Math.sqrt(R * R - (k * 0.94 - R) ** 2), 0.03, '#3a3733', L.plain, v.mid)
}

// ---------------------------------------------------------------- west side

const BRICK3 = brick('#c4674a'), CREAM = plain('#e8e3d5'), BLUE = ['#33589a', '#3b66ad', '#dcd9cf']
/** Orange brick at the corners with windows around them, white panels, deep balconies with blue awnings. */
function brickCorner(g: Front) {
  const E = g.long, S = 21.37, G = 7.2, H = 28.9, n = 7, bay: Deep = { back: '#9fb09a', reach: 0.5, slab: '#e9e6dd', bar: '#e9ebeb', shut: 0.35, cloth: BLUE, deep: 1.4 }
  const strips = (a: number, b: number, l: Strip[]) => floors(g, a, b, G, H, n, l)
  strips(0, S - 4.4, [win(4.4, CREAM, 2.7, { h: 0.95, low: 1.25, many: 3, frame: '#5a5650' }), recess(6.4, CREAM, bay), recess(4.6, CREAM, bay), wall(1.4, BRICK3)])
  strips(S + 3.4, E, [win(2.6, CREAM, 1.1), recess(5.2, CREAM, bay), win(2.4, CREAM, 1.1), win(3, BRICK3, 1.9, { many: 2 }), recess(5.2, BRICK3, { ...bay, back: '#b8a58c' }), win(2.6, BRICK3, 1.4)])
  const h = (H - G) / n; for (let f = 0; f < n; f++) { const y = G + f * h, a = S - 3.1, b = S + 2.6; g.wall(S - 4.4, S + 3.4, y, y + h, BRICK3, [{ a, b, y0: y + 0.95, y1: y + 2.4 }]); g.glass(a, S, y + 0.95, y + 2.4, -0.1, f % 3 ? '#26282a' : '#e9ebea', 3); g.glass(S, b, y + 0.95, y + 2.4, -0.1, f % 3 ? '#26282a' : '#e9ebea', 2); g.flat(a, b, y + 0.95, -0.1, 0.05, '#b98a72') }
  // Below: a dark floor with offices, and shops
  g.wall(0, E, 3.75, G, stone('#a69d8e')); for (const m of at(12, 0.6, E - 0.6)) g.glass(m - 1.25, m + 1.25, 4.75, 6.4, 0.02, '#4b4843', 2, true); g.box(0, E, G - 0.35, G, 0, 0.75, '#bcb5a6', g.body); shops(g, S, E, 3.3, [shop(0, 9), shop(12, 8), shop(5, 4), shop(20, 7), shop(2, 5)], stone('#8b8375')); g.wall(0, S, 0, 3.75, plain('#ded6c4')); g.panel(S, E, 3.3, 3.75, 0, '#7e776a')
  crown(g, 0, E, H, 0.9, BRICK3.c); for (let s = 0.4; s < E; s += 2.6) g.box(s, s + 0.12, H + 0.9, H + 2.2, -0.3, -0.18, '#e4e1d8', g.mid); g.box(0, E, H + 2.1, H + 2.25, -0.32, -0.16, '#e4e1d8', g.mid)
}

const BAND = '#e9e2cf', LATH = '#8a5038'
/** Cream bands around the house that lean outwards, and between them windows and panels of reddish wood. pattern: p panel, w window, b deep balcony. */
const bands = (pattern: string, H: number, ground: (g: Front) => void) => (g: Front) => {
  const E = g.long, G = 7.4, n = 8, h = (H - G) / n, W_: Record<string, number> = { p: 1.15, w: 2, b: 5.4, q: 0.6 }, all = [...pattern].reduce((s, c) => s + W_[c], 0)
  for (let f = 0; f < n; f++) {
    const y = G + f * h; let s = 0
    for (const c of pattern) { const e = s + (W_[c] / all) * E, y0 = y + 0.9, y1 = y + h - 0.2
      if (c === 'w') { g.glass(s, e, y0, y1, -0.05, '#eeeae0', e - s > 1.7 ? 2 : 1); if (g.dice() < 0.4) g.rail(s, e, y0, y0 + 0.4, 0.12, { k: 0, c: '#dcdcd6' }, -0.05) }
      else if (c === 'b') { g.panel(s, e, y, y1, -1.5, LATH, L.plain, g.body, 0.6); g.glass(s + 0.5, e - 0.9, y + 0.1, y + 2.4, -1.45, '#e9e6dc', 3); g.flat(s, e, y1, -1.5, 0.4, '#9a5a38', true, g.body, L.plain, 0.8); g.end(s, y, y1, -1.5, 0, LATH, 1, g.body); g.end(e, y, y1, -1.5, 0, LATH, -1, g.body); g.rail(s + 0.1, e - 0.1, y + 0.9, y + 1.25, 0.4, { k: 0, c: '#eceae2' }, 0) }
      else { g.panel(s, e, y0, y1, 0.03, LATH, L.plain, g.body); for (let q = s + 0.12; q < e - 0.05; q += 0.14) g.panel(q, q + 0.022, y0, y1, 0.036, '#5f3424', L.plain, g.fine) }
      s = e }
    g.drape(0, E, y + 0.92, y - 0.2, 0.12, 0.5, BAND); g.back(0, E, y, y + 0.92, 0.1, BAND); g.flat(0, E, y + 0.92, 0, 0.14, '#d9d2bf'); g.flat(0, E, y - 0.5, 0, 0.5, '#b9b19f', true, g.body)
  }
  ground(g); g.drape(0, E, H + 0.75, H - 0.2, 0.12, 0.5, BAND); g.back(0, E, H, H + 0.75, -0.1, BAND); g.flat(0, E, H + 0.75, -0.1, 0.14, '#d9d2bf')
}
/** White arches with shop windows and a floor of offices with a pale blue line. */
const arches = (ids: number[]) => (g: Front) => {
  const E = g.long; g.wall(0, E, 3.7, 7, stone('#59524c')); for (const m of at(Math.max(2, Math.round(E / 3.6)), 0.3, E - 0.3)) g.glass(m - 1.35, m + 1.35, 4.75, 6.5, 0.02, '#e6e3da', 3); g.flat(0, E, 7, 0, 0.5, '#a59c8a', true, g.body); g.box(0, E, 3.3, 4.2, 0, 0.42, '#eae8e1', g.body); g.panel(0, E, 4.02, 4.2, 0.43, '#7fb6d8', L.plain, g.mid)
  const n = ids.length, w = E / n; g.wall(0, E, 0, 3.3, plain('#eceae3')); ids.forEach((id, i) => { const a = i * w + 0.45, b = (i + 1) * w - 0.45, m = (a + b) / 2; g.shop(a, b, 2.55, id, 9, 0.02); g.ring(m, b - a, 2.5, 0.55, 0.2, 0.12, '#d9d6cc'); g.plate([[a, 2.55], [b, 2.55], ...g.bow(m, b - a, 2.55, 0.5, 10).reverse()], 0.03, '#4c5a62', g.mid) })
}
/** A floor of offices, a white wooden shop and the dark way in. */
const passage = (ids: number[]) => (g: Front) => { const E = g.long; g.wall(0, E, 3.6, 7, stone('#59524c')); for (const m of at(Math.max(2, Math.round(E / 3.8)), 0.3, E - 0.3)) g.glass(m - 1.45, m + 1.45, 4.7, 6.5, 0.02, '#e6e3da', 3); g.drape(0, E, 4.5, 3.5, 0.1, 0.55, BAND); g.flat(0, E, 3.3, 0, 0.5, '#a59c8a', true, g.body); g.flat(0, E, 7, 0, 0.5, '#a59c8a', true, g.body); const e = E > 16 ? E : E * 0.58; shops(g, 0, e, 3.15, ids, plain('#e9ecec')); g.panel(0, e, 3.15, 3.6, 0, '#dfe2e2'); if (e < E) { g.panel(e, E, 0, 3.6, -1.6, '#3a3430', L.plain, g.body, 0.7); g.glass(e + 0.6, E - 0.6, 0.05, 2.7, -1.55, '#4a433c', 3, true); g.flat(e, E, 3.6, -1.6, 0, '#5a524a', true, g.body); g.end(e, 0, 3.6, -1.6, 0, '#8b8274', 1, g.body); g.end(E, 0, 3.6, -1.6, 0, '#8b8274', -1, g.body) } }

const TILE = plain('#ece8dd'), RED = brick('#c5643f')
/** White tiles, a corner of red brick with broad windows, and long balconies in front of red walls. */
const corner = (left: Strip[], right: Strip[], brickAt: 'left' | 'right') => (g: Front) => {
  const E = g.long, G = 6.6, H = 25.8, n = 6, c = 3.1, [a, b] = brickAt === 'left' ? [0, c] : [E - c, E], h = (H - G) / n
  floors(g, brickAt === 'left' ? c : 0, brickAt === 'left' ? E : E - c, G, H, n, brickAt === 'left' ? right : left)
  for (let f = 0; f < n; f++) { const y = G + f * h; g.storey(a, b, y, y + h, RED, [{ m: (a + b) / 2, w: 2.35, y: y + 0.85, h: 1.65, set: 0.14, trim: '#eceae2', wide: 0.14, deep: 0.05, frame: '#dfe2e0', many: 2 }]) }
  g.storey(0, E, 3.6, G, TILE, at(Math.round(E / 2.35), 0.2, E - 0.2).map((m): Win => ({ m, w: 1.45, y: 4.35, h: 1.35, set: 0.14, frame: '#cfd3d2', many: 2 }))); g.box(0, E, G - 0.1, G + 0.04, 0, 0.1, '#d6d1c4', g.mid)
  shops(g, 0, E, 3.15, brickAt === 'left' ? [shop(23, 8), shop(13, 1), shop(7, 3), shop(26, 9), shop(22, 6)] : [shop(9, 10), shop(15, 11), shop(4, 1), shop(19, 8)], stone('#6f7173')); g.panel(0, E, 3.15, 3.6, 0, '#5f6163'); crown(g, 0, E, H, 0.9, TILE.c); for (let y = G + 0.62; y < H; y += 0.62) g.panel(0, E, y, y + 0.012, 0.004, '#d3cec1', L.plain, g.fine)
}
const TB: Deep = { back: '#b85a3c', reach: 0.95, slab: '#e4e0d6', bar: '#dfe3e6', shut: 0.08, deep: 1.1 }

const BEIGE = brick('#cdb48c'), OR = ['#d9772b', '#e2a63a', '#d8b354']
/** Beige brick with white rails and orange awnings; a floor of stone tiles and black shops below. */
const beige = (strips: string, ids: number[], short = false) => (g: Front) => {
  const E = g.long, G = 7.3, H = 32, bal: Deep = { back: '#8c7a62', reach: 0.95, slab: '#a9a294', bar: '#eef0f0', shut: 0.45, cloth: OR, deep: 1 }, K: Record<string, Strip> = { w: win(2.35, BEIGE, 1.3, { trim: '#e0d3b6', frame: '#dfe3e3', cloth: OR }), b: recess(4.7, BEIGE, bal), B: recess(3.6, BEIGE, bal), x: wall(0.8, BEIGE) }
  floors(g, 0, E, G, H, 8, [...strips].map(c => K[c])); g.storey(0, E, 3.75, G, stone('#c3b9a3'), at(Math.max(1, Math.round(E / 4.2)), 0.2, E - 0.2).map((m): Win => ({ m, w: Math.min(2.5, E - 0.6), y: 4.75, h: 1.45, set: 0.14, frame: '#ecefee', many: 3 }))); if (!short) shops(g, 0, E, 3.3, ids, stone('#c3b9a3')); else g.shop(0, E, 3.3, ids[0], 9); g.box(0, E, 3.3, 3.9, 0, 0.14, '#24262a'); crown(g, 0, E, H, 0.9, BEIGE.c)
}

const TRAV = plain('#d9cbb9'), RUST = '#8a4636'
/** Pale stone; the walls of the balconies are drawn as waves, see waves(). */
const travertine = (strips: string, ids: number[]) => (g: Front) => {
  const E = g.long, G = 7.4, H = 32, K: Record<string, Strip> = { w: win(2.2, TRAV, 1.25, { frame: '#d5d8d6' }), b: recess(5.6, TRAV, { back: RUST, reach: 0.3, slab: '#cfc3b2', bar: '#6d4a3c', wall: '#d9cbb9', high: 0.6, shut: 0.35, deep: 1.2 }), x: wall(1.1, TRAV) }
  floors(g, 0, E, G, H, 8, [...strips].map(c => K[c])); g.wall(0, E, 3.7, G, stone('#6b5b4c')); for (const m of at(Math.max(1, Math.round(E / 3.3)), 0.2, E - 0.2)) g.glass(m - 1.15, m + 1.15, 4.75, 6.6, 0.02, '#4a4038', 2, true); g.box(0, E, 3.75, 4.5, 0, 0.16, '#3465a4', g.body); g.panel(0, E, 0, 3.75, 0, '#c79d2e'); shops(g, 0, E, 3, ids, plain('#d8ad37')); crown(g, 0, E, H, 0.9, TRAV.c)
}
/** Zigzag walls in front of the balconies, all around the house, one floor above the other. */
function waves(f: (p: P2[], high?: number) => Front, line: P2[], side = 1) {
  const pts: P2[] = [], step = 2.9; let k = side
  for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / step)), ex = (b[0] - a[0]) / l, ez = (b[1] - a[1]) / l; for (let j = i ? 1 : 0; j <= n; j++) { const s = (l * j) / n, d = l < 4 ? 0.95 : k > 0 ? 1.15 : 0.5; k = -k; pts.push([a[0] + ex * s - ez * d, a[1] + ez * s + ex * d]) } }
  const g = f(pts, 32), E = g.long; for (let n = 0; n < 8; n++) { const y = 7.4 + (n * (32 - 7.4)) / 8; g.box(0, E, y - 0.22, y + 0.92, -0.14, 0, '#ddd0bf', g.body); g.back(0, E, y, y + 0.92, -0.14, '#cbbeac'); g.flat(0, E, y - 0.22, -1.4, 0, '#b3a797', true, g.body); g.flat(0, E, y + 0.02, -1.3, -0.1, '#b9ac9b', false, g.body); g.box(0, E, y + 1.02, y + 1.08, -0.1, -0.04, '#7a4b39', g.mid); g.panel(0, E, y + 0.3, y + 0.32, 0.004, '#c2b4a2', L.plain, g.fine) }
}

const METAL = plain('#e6e8ea')
// A single covered walk turns the corner and crosses the joint between two
// cadastral buildings. Move their shared vertex together, with no return wall
// across the middle of the walk. The upper storeys keep the original outline.
const ARCADE = 2
function treasuryFoot(r: number[], [side, face]: P2[][]) {
  const path = [...side.slice(0, -1), ...face], row = new Row(path, path.map(() => false))
  const out: number[] = []
  for (let i = 0; i < r.length; i += 2) {
    const k = path.findIndex(([x, z]) => x === r[i] && z === r[i + 1])
    if (k <= 0) out.push(r[i], r[i + 1])
    if (k >= 0) out.push(...row.point(row.at[k], -ARCADE, Math.min(k, path.length - 2)))
    if (k === path.length - 1) out.push(r[i], r[i + 1])
  }
  return out
}

/** The treasury of social security: white metal, strips of brown glass, steel columns around a dark ground floor. */
const treasury = (front: boolean) => (g: Front) => {
  const E = g.long, G = 4.6, H = 22.7, n = 5, h = (H - 1.6 - G) / n, m = Math.round(E / 1.9)
  // Meet just past the inside corner instead of running the glass out through the other walkway.
  const a = front ? ARCADE - 0.1 : 0, b = front ? E : E - ARCADE + 0.1
  g.panel(a, b, 0, G, -ARCADE, '#2f2c2b', L.plain, g.body, 0.8)
  g.glass(Math.max(1, a), Math.min(E - 1, b), 0.1, 3, 0.05 - ARCADE, '#4c4a48', Math.round(E / 2), true)
  g.end(front ? E : 0, 0, G, -ARCADE, 0, '#9b9a98', front ? -1 : 1, g.body)
  g.flat(0, E, G, -ARCADE, 0, '#c9ccce', true, g.body, L.plain, 0.75); g.flat(0, E, 0.04, -ARCADE, 0, '#9b9a98', false, g.body)
  for (const s of at(Math.round(E / 6), 0, E)) g.column(s, -0.55, 0, G, 0.28, '#a9adb0', 1)
  for (let f = 0; f < n; f++) { const y = G + f * h; g.panel(0, E, y, y + 1.55, 0, METAL.c); g.glass(0.35, E - 0.35, y + 1.55, y + h, -0.1, '#e4e6e8', m, true); g.panel(0, 0.35, y + 1.55, y + h, 0, METAL.c); g.panel(E - 0.35, E, y + 1.55, y + h, 0, METAL.c); g.flat(0.35, E - 0.35, y + 1.55, -0.1, 0, '#d3d6d9'); for (let i = 1; i < m; i++) g.box(0.35 + ((E - 0.7) * i) / m - 0.05, 0.35 + ((E - 0.7) * i) / m + 0.05, y + 1.55, y + h, -0.1, 0.02, '#eef0f1', g.mid); for (const v of [y + 0.02, y + 0.8]) g.panel(0, E, v, v + 0.03, 0.006, '#bfc3c7', L.plain, g.mid) }
  g.panel(0, E, H - 1.6, H, 0, METAL.c); crown(g, 0, E, H, 0.5, METAL.c, 0); for (let i = 0; i <= m / 2; i++) g.panel((E * i * 2) / m - 0.015, (E * i * 2) / m + 0.015, G, H + 0.5, 0.005, '#c6cace', L.plain, g.fine)
  if (front) for (const [i, c] of (['#a3203c', '#d9ab2d', '#2b4796'] as const).entries()) { const s = E * 0.52 + i * 0.95; g.box(s - 0.03, s + 0.03, G + 0.4, G + 3.4, 0.5, 0.56, '#e8e6e0', g.mid); g.box(s - 0.03, s + 0.03, G + 0.45, G + 0.5, 0, 0.55, '#c9c9c4', g.mid); g.plate([[s + 0.02, G + 1.2], [s + 0.4, G + 1], [s + 0.5, G + 2.6], [s + 0.02, G + 3.3]], 0.53, c, g.mid); if (i === 1) g.plate([[s + 0.14, G + 1.12], [s + 0.28, G + 1.06], [s + 0.36, G + 2.78], [s + 0.14, G + 3.1]], 0.535, '#b3202c', g.mid) }
}

export const ALFONSO: House[] = [
  { name: 'ochre house at Plaza de Santa Ana', s: 230, at: [-96, -449], far: 12, h: h => (h > 15 ? 19.6 : h), side: '#d8bd8c', bare: true,
    fronts: [[[[-88.21, -457.89], [-97.82, -456.17], [-102.46, -455.34]], ochre(5, false, -1, [shop(0, 4), shop(26, 2), shop(5, 8)])], [[[-102.46, -455.34], [-99.71, -442.09]], ochre(5, true, 1, [shop(14, 9), shop(1, 3), shop(24, 6)])], [[[-99.71, -442.09], [-97.52, -440.06]], ochre(1, false, 1, [shop(12, 11)])], [[[-97.52, -440.06], [-90.09, -440.5]], ochre(3, false, 1, [shop(6, 8), shop(2, 1)])]],
    roof: (t, c) => tileRing(t, [c(-88.2, -457.9), c(-102.5, -455.3), c(-99.7, -442.1), c(-97.5, -440.1), c(-90.1, -440.5)], 19.6, 0.55, 3.4, 1.3, '#b9805e', false) },
  { name: 'house of the building engineers', s: 120, at: [-88, -525], far: 14, side: '#dfdbd0',
    fronts: [[[[-75.06, -543.05], [-105.97, -537.92]], engineers('BwswbwsB', engineersSide)], [[[-105.97, -537.92], [-100.83, -507.11]], engineers('BsswBwwB', engineersFront)], [[[-100.83, -507.11], [-69.89, -512.28]], engineers('BwbwwbwB', engineersSide)]] },
  { name: 'offices of the state', s: 26, at: [-118, -670], far: 32, h: h => (h >= 10 ? 16 : h), fit: true, side: '#bb9f7b', bare: true,
    fronts: [[[[-126.77, -689.38], [-138.75, -687.2], [-138.68, -686.31], [-140.93, -685.85]], offices(16, 4.2, false)], [[[-140.93, -685.85], [-134.44, -648.19]], offices(16, 4.2, true)], [[[-134.44, -648.19], [-133.58, -648.36], [-132.1, -648.63]], offices(16, 4.2, false)], [[[-132.1, -648.63], [-123.83, -650.1], [-121, -650.61], [-107.5, -653.01]], offices(16, 7.2, false)], [[[-102.53, -691.78], [-126.5, -687.65], [-126.63, -688.49]], offices(16, 4.2, false)]] },
  { name: 'golden house with a round corner', s: 5, at: [-133, -707], far: 14, side: '#d5ae5e',
    fronts: [[[[-145.35, -712.52], [-143.12, -699.75]], golden('wbwW', [shop(18, 3), shop(11, 6), shop(25, 1)], true)], [[[-143.12, -699.75], [-140.53, -697.41]], g => g.wall(0, g.long, 0, 25.8, GOLD)], [[[-140.53, -697.41], [-117.7, -701.33]], golden('wbwbwbw', [shop(18, 10), shop(8, 1), shop(3, 6), shop(20, 4), shop(13, 9)], false)]],
    loose: f => goldenCorner(f(swell([-143.2, -700.2], [-140.1, -697.36], 0.95, 9), 25.8)) },
  { name: 'red brick with round balconies', s: 10, at: [-128, -720], far: 24, side: '#c9a596',
    fronts: [[[[-124.36, -731.86], [-143.12, -728.54]], redBrick('wxwxwxw', 28.9)], [[[-143.12, -728.54], [-142.5, -724.78]], redBrick('x', 28.9)], [[[-143.77, -726.13], [-147.61, -725.64], [-147.36, -724.09]], redBrick('x', 25.8)], [[[-147.36, -724.09], [-145.77, -714.95]], redBrick('xwnw', 25.8)], [[[-145.77, -714.95], [-145.35, -712.52]], redBrick('x', 25.8)]],
    loose: f => {
      // Balconies around the corner: a round wall of pale concrete with dark bars above it
      const c: P2[] = [[-140.6, -729.4], [-143.4, -729.05], [-146.6, -728.2], [-148.5, -726.4], [-148.9, -724], [-148.4, -720.8]], line = c.flatMap((p, i): P2[] => { const q = c[i + 1]; return q ? [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]] : [p] }), g = f(line, 26), E = g.long
      for (let n = 1; n < 8; n++) { const y = 4.1 + n * 3.1; g.box(0, E, y - 0.2, y + 0.85, -0.16, 0, GREYC, g.body); g.back(0, E, y, y + 0.85, -0.16, '#b5b1a7'); g.flat(0, E, y - 0.2, -2.6, 0, '#8e8a81', true, g.body); g.flat(0, E, y + 0.02, -2.6, -0.1, '#a7a299', false, g.body); for (const v of [0.97, 1.09, 1.21]) g.box(0, E, y + v, y + v + 0.04, -0.12, -0.07, '#3b2a28', g.mid); if (n % 3 === 1) g.drape(E * 0.2, E * 0.5, y + 2.8, y + 2.1, -1.2, 0.15, '#c4593b') }
      bank(f)
    } },
  { name: 'concrete shelves', s: 3, at: [-143, -793], far: 22, side: '#bdb8ac',
    fronts: [[[[-159.21, -803.17], [-154.59, -772.96]], shelves], [[[-154.59, -772.96], [-141.97, -774.97]], blind], [[[-146.37, -813.89], [-160.56, -811.61], [-159.21, -803.17]], g => { const E = g.long; shops(g, 0, E, 3.4, [shop(4, 11), shop(15, 3), shop(9, 2), shop(23, 10)], stone('#77756f')); g.panel(0, E, 3.4, 4.1, 0, '#6b6963'); crown(g, 0, E, 4.1, 0.6, SLAB) }], [[[-146.9, -805.03], [-159.21, -803.17]], g => { g.wall(0, g.long, 0, 28.9, PANEL); for (let y = 7.2; y < 28; y += 3.1) g.panel(0, g.long, y, y + 0.05, 0.01, '#9a968b', L.plain, g.mid); crown(g, 0, g.long, 28.65, 1.75, SLAB) }]] },
  { name: 'orange brick corners', s: 116, at: [-157, -547], far: 14, side: '#ded6c6', fronts: [[[[-167.16, -533.15], [-145.81, -534.01], [-149.68, -557.57], [-150.26, -560.06]], brickCorner]] },
  { name: 'cream bands and wood', s: 154, at: [-163, -562], far: 16, side: '#dcd2bd', fronts: [[[[-150.09, -560.1], [-152.08, -572.2]], bands('wpwpwpq', 32, arches([shop(2, 10), shop(19, 1), shop(0, 7)]))], [[[-152.08, -572.2], [-177.19, -567.97]], bands('qpwpwpwpwpwpw', 32, arches([shop(5, 1), shop(12, 5), shop(8, 9), shop(1, 10), shop(26, 6), shop(3, 2)]))]] },
  { name: 'cream bands with deep balconies', footprint: porch(1, 1.6, l => [l * 0.58, l]), s: 232, at: [-166, -591], far: 14, side: '#dcd2bd', fronts: [[[[-179.47, -581.98], [-154.55, -586.06]], bands('bpwpwpwpwpb', 32, passage([shop(20, 10), shop(24, 11), shop(9, 7), shop(7, 6), shop(13, 11)]))], [[[-154.55, -586.06], [-156.71, -598.17]], bands('wpwpb', 32, passage([shop(14, 2), shop(6, 1)]))]] },
  { name: 'white tiles with a red corner', s: 5, at: [-171, -606], far: 14, side: '#ddd8cb',
    fronts: [[[[-158.89, -597.82], [-161.7, -615.89]], corner([win(2.1, TILE, 1.05), recess(7.8, TILE, TB), win(2.1, TILE, 1.05), win(2.1, TILE, 1.05)], [], 'right')], [[[-161.7, -615.89], [-183.95, -612.42]], corner([], [win(2.2, TILE, 1.05), recess(8.4, TILE, TB), win(2.2, TILE, 1.05), win(2.2, TILE, 1.05), recess(4.4, TILE, TB)], 'left')]] },
  { name: 'beige brick with orange awnings', s: 0, at: [-191, -703], far: 22, side: '#cdb68f',
    fronts: [[[[-200, -678.41], [-173.4, -682.42]], beige('bwwbwwb', [shop(23, 6), shop(5, 7), shop(12, 9), shop(4, 3), shop(22, 10)])], [[[-173.4, -682.42], [-171.02, -685.59]], beige('B', [shop(15, 8)], true)], [[[-171.02, -685.59], [-178.27, -726.36]], beige('BwwwbwwwbwwwB', [shop(0, 1), shop(2, 3), shop(19, 11), shop(26, 1), shop(7, 7), shop(1, 5), shop(9, 11), shop(13, 6)])], [[[-178.27, -726.36], [-181.13, -728.41]], beige('B', [shop(25, 9)], true)], [[[-181.13, -728.41], [-207.38, -723.64]], beige('Bwbwwbw', [shop(24, 5), shop(3, 8), shop(8, 11), shop(20, 6), shop(14, 5)])]] },
  { name: 'wavy balconies', s: 237, at: [-193, -751], far: 14, side: '#d3c5b2',
    fronts: [[[[-202.25, -736.24], [-182.71, -739.73]], travertine('bwbxb', [shop(12, 1), shop(19, 6), shop(5, 5), shop(23, 1)])], [[[-182.71, -739.73], [-180.9, -742.06]], travertine('b', [shop(6, 10)])], [[[-180.9, -742.06], [-184.44, -762.38]], travertine('bwwbwb', [shop(17, 4), shop(1, 9), shop(15, 1), shop(4, 8)])], [[[-184.44, -762.38], [-186.95, -764.27]], travertine('b', [shop(17, 8)])], [[[-186.95, -764.27], [-206.27, -761]], travertine('bxbwb', [shop(22, 1), shop(2, 7), shop(8, 3), shop(13, 3)])]],
    loose: f => { waves(f, [[-196, -737.35], [-182.71, -739.73], [-180.9, -742.06], [-181.9, -747.8]]); waves(f, [[-182.9, -753.5], [-184.44, -762.38], [-186.95, -764.27], [-197, -762.57]], -1) } },
  { name: 'treasury of social security', footprint: treasuryFoot, s: 198, at: [-207, -806], far: 26, h: h => (h > 15 ? 22.7 : h), fit: true, side: '#d5d8da', bare: true, fronts: [[[[-218.46, -788.46], [-189.92, -793.16]], treasury(false)], [[[-189.92, -793.16], [-190.68, -797.61], [-194.92, -822.54]], treasury(true)]] },
]
