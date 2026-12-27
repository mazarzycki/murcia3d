import * as THREE from 'three'
import { Carver, type P2, type P3 } from './carver'
import { seeded, type City } from './city'
import type { Collision, Vec } from './collision'
import { picture, plaster, shade } from './masonry'
import { join, tinted } from './shapes'
import { Spectators } from './spectators'
import { dark } from './textures'

/**
 * La Condomina, the ground of Real Murcia from 1924 to 2006, as it looks today: the high west stand of 1978 with its roof on steel
 * lattice, the open stands in the east and north with the letters in the seats, two round corners of old terraces, and the blue cloth
 * where the south terrace stood until 2009. Outlines come from the land registry, rows and colours from the aerial photograph and from
 * photographs. See FACTS.md. In its own frame x runs along the pitch towards the south-east and z across it towards the south-west.
 */
const CX = 619.5, CZ = -275, ALONG = { x: 0.383, z: 0.9237 }, ACROSS = { x: -0.9237, z: 0.383 }
export const PITCH = { x: 50, z: 32 }, INNER = { x: 57, z: 37.4 }, OUTER = { x: 72, z: 62 }
/** The open gate to Calle Amberes, between the round corner and the blue cloth: middle and half width. */
export const GATE_Z = 27.3, GATE = 3.2
/** The way in from the car park, below the west stand. */
const DOOR = -27.07, WAY = 2.2, CEIL = 4.1
export const toWorld = (x: number, z: number): Vec => ({ x: CX + ALONG.x * x + ACROSS.x * z, z: CZ + ALONG.z * x + ACROSS.z * z })
export const toLocal = (p: Vec): Vec => ({ x: (p.x - CX) * ALONG.x + (p.z - CZ) * ALONG.z, z: (p.x - CX) * ACROSS.x + (p.z - CZ) * ACROSS.z })
/** Compass direction in the world of a direction on the pitch. */
export const headingOf = (dx: number, dz: number) => Math.atan2(ALONG.x * dx + ACROSS.x * dz, ALONG.z * dx + ACROSS.z * dz)
export const NAME = 'La Condomina'
export const gate = toWorld(OUTER.x + 2.2, GATE_Z), parkGate = toWorld(DOOR, 62)
/** No car parks in front of the way in. */
export const keepFree = (x: number, z: number) => { const p = toLocal({ x, z }); return Math.abs(p.x - DOOR) < 4.6 && p.z > 58 && p.z < 74 }

const ring = (pts: P2[]) => pts.flatMap(([x, z]) => { const p = toWorld(x, z); return [p.x, p.z] })
const W0 = -57.7, W1 = 51.2, WZ = 38.1, WB = 59.4
const SW: P2[] = [[51.2, 37.4], [52.9, 36.8], [54, 35.7], [54.8, 34.3], [54.8, 30.7], [72, 30.7], [71.2, 39.7], [69.5, 43.7], [67.3, 47.3], [62.8, 51.8], [58, 54.3], [54.4, 55], [51.2, 55]]
const SE: P2[] = [[51.1, -38.3], [53.5, -37.7], [54.6, -36.3], [54.5, -31.5], [71.6, -31.4], [71.3, -38], [69.1, -43.3], [66.9, -46.3], [62.8, -49.6], [58.8, -52.2], [56.2, -53.1], [51.1, -55]]
const NE: P2[] = [[-52.4, -38.2], [-54.8, -36.4], [-57, -33.7], [-57.9, -31], [-69.4, -31], [-70, -38.4], [-67.5, -42.7], [-62.7, -48.2], [-57.8, -51.4], [-52.4, -55]]
/** Walls and stands: outline and height. */
const SOLID: [P2[], number][] = [
  [[[W0, WZ], [DOOR - WAY, WZ], [DOOR - WAY, WB], [W0, WB]], 17], [[[DOOR + WAY, WZ], [W1, WZ], [W1, WB], [DOOR + WAY, WB]], 17], [[[-63.4, 48.9], [W0, 48.9], [W0, 61.4], [-63.4, 61.4]], 14], [[[-9.9, WB], [0.8, WB], [0.8, 66.7], [-9.9, 66.7]], 11],
  [SW, 8], [SE, 8], [NE, 6], [[[-52.4, -55], [51.1, -55], [51.1, -38.2], [-52.4, -38.2]], 8.6], [[[-69, -31], [-57.9, -31], [-57.9, 32.6], [-69, 32.6]], 5.6],
  [[[58.4, -28], [70.8, -28], [70.8, 23.6], [58.4, 23.6]], 5], [[[71.6, -57], [72.1, -57], [72.1, GATE_Z - GATE], [71.6, GATE_Z - GATE]], 3.1], [[[71.6, 38.6], [72.1, 38.6], [72.1, 57.5], [71.6, 57.5]], 3.1],
  [[[-58.3, 32.6], [-57.8, 32.6], [-57.8, WZ], [-58.3, WZ]], 3], [[[70.8, 23.6], [72.1, 23.6], [72.1, 24.1], [70.8, 24.1]], 3], [[[58.4, -31.4], [58.8, -31.4], [58.8, -28], [58.4, -28]], 2.4], [[[51.1, -57], [71.6, -57], [71.6, -56.6], [51.1, -56.6]], 3],
]
/** Swaps the plain blocks from the land registry for stands you can walk into. Only for the real city. */
export function addStadium(city: City) {
  if (city.sample || CX > city.bounds[2]) return false
  city.buildings = city.buildings.filter(b => {
    const r = b.r[0], n = r.length / 2
    let x = 0, z = 0
    for (let i = 0; i < r.length; i += 2) { x += r[i] / n; z += r[i + 1] / n }
    const p = toLocal({ x, z })
    return Math.abs(p.x) > 71 || p.z < -58 || p.z > (Math.abs(p.x) < 12 ? 63.5 : 56.5)
  })
  for (const [p, h] of SOLID) city.buildings.push({ h, s: -2, r: [ring(p)], e: Array(p.length).fill(-1) })
  city.surfaces.push({ k: 'park', mown: true, r: [ring([[INNER.x, INNER.z], [-INNER.x, INNER.z], [-INNER.x, -INNER.z], [INNER.x, -INNER.z]])] })
  city.places.push({ n: NAME, x: Math.round(gate.x), z: Math.round(gate.z), k: 0 })
  return true
}
/** Posts in both gates keep cars off the grass. */
export const closeGate = (world: Collision) => { for (const z of [-2.1, -0.7, 0.7, 2.1]) { const p = toWorld(OUTER.x - 0.6, GATE_Z + z); world.addPost(p.x, p.z, 0.1) } for (const x of [-0.75, 0.75]) { const p = toWorld(DOOR + x, WB + 0.4); world.addPost(p.x, p.z, 0.1) } for (const s of [-1, 1]) { const z = GATE_Z + s * (GATE + 0.1) - s * 0.4; world.addRail(ring([[69.2, z], [71.4, z]])) } }

/** The goals: open in front, with a net at the back and the sides that stops you. Behind them is room to walk around. */
const SEATS = 2600
export const NET = 1.7
export const closeGoals = (world: Collision) => { for (const s of [-1, 1]) world.addRail(ring([[s * PITCH.x, -3.72], [s * (PITCH.x + NET), -3.72], [s * (PITCH.x + NET), 3.72], [s * PITCH.x, 3.72]])) }
/** The two benches of the teams. */
const BENCHES = [-9, 9]
const closeBenches = (world: Collision) => { for (const x of BENCHES) world.addRail(ring([[x - 3, 34.6], [x - 3, 36], [x + 3, 36], [x + 3, 34.6]])) }

const lit = <T extends THREE.Material>(m: T) => { // floodlights after dark
  m.onBeforeCompile = s => {
    s.uniforms.night = dark.night
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float night;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(0.95, 1.0, 1.05) * night * 0.5;')
  }
  return m
}

const STONE = '#d2ccbf', PALE = '#e9e6dd', NAVY = '#36559c', BLUE = '#2f5cb0', GOLD = '#e8a93a', RUST = '#6d4534', SHEET = '#b8a98d'
interface Chair { x: number; y: number; z: number; a: number; c: string; /** Where: 0 west, 1 east, 2 north and the corners, 3 the upper west stand, which is empty. */ part: number }
/** Letters for the seats, five by seven. */
const FONT: Record<string, string[]> = { U: ['1...1', '1...1', '1...1', '1...1', '1...1', '1...1', '.111.'], C: ['.1111', '1....', '1....', '1....', '1....', '1....', '.1111'], A: ['.111.', '1...1', '1...1', '11111', '1...1', '1...1', '1...1'], M: ['1...1', '11.11', '1.1.1', '1.1.1', '1...1', '1...1', '1...1'], F: ['11111', '1....', '1....', '1111.', '1....', '1....', '1....'] }

/** Straight rows in the frame of the carver: they climb away from +z. x0 to x1, from a height and depth, with white aisles. skip leaves out what is not there. */
function rows(c: Carver, chairs: Chair[], o: { x0: number; x1: number; n: number; y: number; z: number; deep: number; rise: number; base: number; aisles: number[]; colour: (x: number, i: number) => string | null; part: number; to: (x: number, z: number) => [number, number, number]; skip?: (x: number, i: number) => boolean; stone?: string }) {
  const cuts = [...new Set([o.x0, o.x1, ...o.aisles.flatMap(a => [a - 0.55, a + 0.55]), ...(o.skip ? [DOOR - WAY - 0.25, DOOR + WAY + 0.25].map(v => -v) : [])])].filter(v => v >= o.x0 - 1e-6 && v <= o.x1 + 1e-6).sort((a, b) => a - b)
  for (let i = 0; i < o.n; i++) {
    const y = o.y + i * o.rise, z = o.z - i * o.deep, z1 = z - o.deep
    for (let k = 0; k + 1 < cuts.length; k++) {
      const a = cuts[k], b = cuts[k + 1], m = (a + b) / 2, aisle = o.aisles.some(v => Math.abs(v - m) < 0.5)
      if (o.skip?.(m, i)) continue
      c.colour = aisle ? PALE : (o.stone ?? STONE); c.quad([a, i ? y - o.rise : o.base, z], [b, i ? y - o.rise : o.base, z], [b, y, z], [a, y, z], 0.62); c.quad([a, y, z], [b, y, z], [b, y, z1], [a, y, z1])
      if (aisle) { c.quad([a, y, z1 + 0.32], [b, y, z1 + 0.32], [b, y + o.rise / 2, z1 + 0.32], [a, y + o.rise / 2, z1 + 0.32], 0.7); c.quad([a, y + o.rise / 2, z1 + 0.32], [b, y + o.rise / 2, z1 + 0.32], [b, y + o.rise / 2, z1], [a, y + o.rise / 2, z1]); continue }
      for (let x = a + 0.3; x < b - 0.2; x += 0.5) { const k = o.colour(x, i); if (!k) continue; const [X, Z, A] = o.to(x, z - 0.3); chairs.push({ x: X, y, z: Z, a: A, c: k, part: o.part }) }
    }
  }
}
/** Side of a flight of rows: closes it at x. */
function flank(c: Carver, x: number, n: number, y: number, z: number, deep: number, rise: number, base: number, under = 0) { for (let i = 0; i < n; i++) { const b = under ? Math.max(base, y + i * rise - under) : base, z0 = z - i * deep; c.quad([x, b, z0], [x, b, z0 - deep], [x, y + i * rise, z0 - deep], [x, y + i * rise, z0]) } }
/** Rows around a corner: middle, angles, first radius. */
function bend(c: Carver, chairs: Chair[], o: { x: number; z: number; from: number; to: number; r: number; n: number; deep: number; y: number; rise: number; seat: string | null; stone: string; back: number }) {
  c.place(o.x, 0, o.z, 0, () => {
    const S = 14, p = (a: number, r: number, y: number): P3 => [Math.sin(a) * r, y, Math.cos(a) * r], arc = o.to - o.from
    for (let i = 0; i < o.n; i++) for (let k = 0; k < S; k++) {
      const a = o.from + (arc * k) / S, b = o.from + (arc * (k + 1)) / S, r = o.r + i * o.deep, y = o.y + i * o.rise
      c.colour = o.stone; c.quad(p(b, r, i ? y - o.rise : 0), p(a, r, i ? y - o.rise : 0), p(a, r, y), p(b, r, y), 0.62); c.quad(p(a, r, y), p(a, r + o.deep, y), p(b, r + o.deep, y), p(b, r, y))
      if (o.seat && k % 5 !== 4) { const n = Math.floor(((b - a) * r) / 0.52); for (let j = 0; j < n; j++) { const m = a + ((b - a) * (j + 0.5)) / n; chairs.push({ x: o.x + Math.sin(m) * (r + 0.3), y, z: o.z + Math.cos(m) * (r + 0.3), a: m + Math.PI, c: o.seat, part: 2 }) } }
    }
    const R = o.r + o.n * o.deep, Y = o.y + (o.n - 1) * o.rise
    for (let k = 0; k < S; k++) { const a = o.from + (arc * k) / S, b = o.from + (arc * (k + 1)) / S; c.colour = o.stone; c.quad(p(a, R, 0), p(b, R, 0), p(b, R, Y + o.back), p(a, R, Y + o.back)); c.quad(p(b, R - 0.18, Y), p(a, R - 0.18, Y), p(a, R - 0.18, Y + o.back), p(b, R - 0.18, Y + o.back)); c.quad(p(a, R - 0.18, Y + o.back), p(a, R, Y + o.back), p(b, R, Y + o.back), p(b, R - 0.18, Y + o.back)) }
    for (const [a, w] of [[o.from, 1], [o.to, -1]] as const) for (let i = 0; i < o.n; i++) { const r = o.r + i * o.deep, y = o.y + i * o.rise; c.colour = o.stone; const q = [p(a, r, 0), p(a, r + o.deep, 0), p(a, r + o.deep, y), p(a, r, y)]; if (w > 0) c.quad(q[1], q[0], q[3], q[2]); else c.quad(q[0], q[1], q[2], q[3]) }
  })
}

/** The high stand in the west. The carver looks at it from the pitch: x runs to the north. */
function westStand(c: Carver, f: Carver, glow: Carver, chairs: Chair[]) {
  const X0 = -W1, X1 = -W0, door = -DOOR, to = (x: number, z: number): [number, number, number] => [-x, WZ - z, Math.PI], blocks = 11, step = (X1 - X0) / blocks, aisles = Array.from({ length: blocks + 1 }, (_, i) => Math.min(X1 - 0.56, Math.max(X0 + 0.56, X0 + i * step))).filter(a => Math.abs(a - door) > WAY + 1)
  const N = 15, D = 0.78, R = 0.46, CUT = 8, open = (x: number, i: number) => i < CUT && Math.abs(x - door) < WAY + 0.2
  c.place(0, 0, WZ, Math.PI, () => f.place(0, 0, WZ, Math.PI, () => glow.place(0, 0, WZ, Math.PI, () => {
    // Lower rows with blue seats, and some for guests in the middle
    rows(c, chairs, { x0: X0, x1: X1, n: N, y: 1, z: -0.3, deep: D, rise: R, base: 0, aisles, part: 0, to, skip: open, colour: (x, i) => (Math.abs(x) < 6 && i > 8 ? '#b98a4c' : (Math.floor(x * 2) * 7 + i * 3) % 11 ? BLUE : '#2a52a0') })
    c.colour = PALE; c.box(X0, door - WAY, 0, 1.35, -0.12, 0); c.box(door + WAY, X1, 0, 1.35, -0.12, 0); f.colour = BLUE; for (const [a, b] of [[X0, door - WAY], [door + WAY, X1]]) f.box(a, b, 1.35, 1.43, -0.14, 0.02)
    const top = 1 + (N - 1) * R, back = -0.3 - N * D
    c.colour = '#bcb5a6'; c.quad([X0, top, back], [X1, top, back], [X1, 8.2, back - 0.6], [X0, 8.2, back - 0.6]); c.quad([X0, top, back + 0.02], [X1, top, back + 0.02], [X1, top, -21], [X0, top, -21])
    // Upper stand: the edge with its band, faded seats, the slab below
    const u0 = -7.6, uy = 9.95, U = 16, UD = 0.8, UR = 0.5
    c.colour = '#8fb0bf'; c.box(X0, X1, 8.45, 9.85, u0 - 0.2, u0, true); c.colour = '#dc9440'; c.box(X0, X1, 8.3, 8.45, u0 - 0.22, u0 + 0.02, true); f.colour = '#55595d'; f.quad([X0, 10.6, u0 - 0.1], [X1, 10.6, u0 - 0.1], [X1, 10.66, u0 - 0.1], [X0, 10.66, u0 - 0.1]); for (let x = X0; x <= X1; x += 1.7) f.box(x - 0.02, x + 0.02, 9.85, 10.6, u0 - 0.12, u0 - 0.08)
    rows(c, chairs, { x0: X0, x1: X1, n: U, y: uy, z: u0 - 0.3, deep: UD, rise: UR, base: 9.5, aisles: Array.from({ length: 9 }, (_, i) => X0 + 0.56 + ((X1 - X0 - 1.12) * i) / 8), part: 3, to, colour: (x, i) => ((Math.floor(x * 2) * 13 + i * 7) % 17 === 0 ? null : Math.floor(x / 6.2) % 2 ? '#b7a99a' : '#c9c0b2'), stone: '#c4bdaf' })
    const ub = u0 - 0.3 - U * UD, ut = uy + (U - 1) * UR
    c.colour = '#a9a295'; c.quad([X1, 8.3, u0], [X0, 8.3, u0], [X0, ut - 1.2, ub], [X1, ut - 1.2, ub]); c.colour = '#cdc7ba'; c.quad([X0, ut, ub], [X1, ut, ub], [X1, ut + 1.1, ub], [X0, ut + 1.1, ub])
    for (const x of [X0, X1]) { c.colour = '#cbc5b8'; flank(c, x, N, 1, -0.3, D, R, 0); flank(c, x, U, uy, u0 - 0.3, UD, UR, 8.3, 1.55) }
    // Two glass boxes and the benches of the teams
    for (const x of [-31, 31]) { c.colour = PALE; c.box(x - 2.2, x + 2.2, 4.2, 6.2, -7.8, -5.9); c.colour = '#48606f'; c.quad([x - 2, 4.75, -5.88], [x + 2, 4.75, -5.88], [x + 2, 5.9, -5.88], [x - 2, 5.9, -5.88]); f.colour = '#7fb0d8'; f.box(x - 2.2, x + 2.2, 4.2, 4.6, -5.9, -5.84) }
    for (const b of BENCHES) { const x = -b; c.colour = '#e4e8ea'; c.box(x - 3, x + 3, 0, 0.12, 2.1, 3.5); c.quad([x - 3, 0.1, 2.1], [x + 3, 0.1, 2.1], [x + 3, 1.8, 2.1], [x - 3, 1.8, 2.1]); c.quad([x - 3, 1.8, 2.1], [x + 3, 1.8, 2.1], [x + 3, 2.1, 3.3], [x - 3, 2.1, 3.3]); for (const e of [x - 3, x + 3]) c.quad([e, 0.1, 3.3], [e, 0.1, 2.1], [e, 1.8, 2.1], [e, 2.1, 3.3]); f.colour = NAVY; for (let q = x - 2.7; q < x + 2.8; q += 0.6) { f.box(q - 0.22, q + 0.22, 0.42, 0.48, 2.2, 2.62); f.box(q - 0.22, q + 0.22, 0.48, 0.95, 2.15, 2.21) } }
    // The way in, below the rows
    for (const s of [-1, 1]) { const x = door + s * WAY, y = (z: number) => (z < -0.3 - CUT * D ? CEIL : 1.55 + Math.max(0, -z - 0.3) * (R / D) + 0.5); for (const [a, b] of [[0, -3.3], [-3.3, -0.3 - CUT * D], [-0.3 - CUT * D - 0.001, -14], [-14, WZ - WB]]) { c.colour = '#e6e4dd'; c.quad([x, 0, a], [x, 0, b], [x, y(b), b], [x, y(a), a]); c.colour = NAVY; f.colour = NAVY; f.quad([x - s * 0.012, 0, a], [x - s * 0.012, 0, b], [x - s * 0.012, 1.1, b], [x - s * 0.012, 1.1, a]); c.colour = '#f1efe8'; c.quad([x, y(a), a], [x, y(b), b], [x + s * 0.22, y(b), b], [x + s * 0.22, y(a), a]) } for (const z of [-9, -14, -19]) { f.colour = '#33363a'; f.box(Math.min(x, x - s * 0.1), Math.max(x, x - s * 0.1), 3, 3.3, z - 0.6, z + 0.6); glow.colour = '#ffffff'; glow.box(Math.min(x - s * 0.1, x - s * 0.13), Math.max(x - s * 0.1, x - s * 0.13), 3.03, 3.27, z - 0.56, z + 0.56) } }
    const e = -0.3 - CUT * D; c.colour = '#d9d6cd'; c.quad([door - WAY, CEIL, WZ - WB], [door + WAY, CEIL, WZ - WB], [door + WAY, CEIL, e], [door - WAY, CEIL, e]); c.colour = NAVY; c.quad([door - WAY - 0.2, CEIL, e], [door + WAY + 0.2, CEIL, e], [door + WAY + 0.2, 1 + CUT * R + 0.55, e], [door - WAY - 0.2, 1 + CUT * R + 0.55, e]); c.colour = '#8f8b83'; c.quad([door - WAY, 0.03, 0.3], [door + WAY, 0.03, 0.3], [door + WAY, 0.03, WZ - WB - 1], [door - WAY, 0.03, WZ - WB - 1])
    // The roof: high at the back third, a lighter strip and a blue board in front, steel lattice below
    const zf = 1.5, zm = -4, zb = -23, yf = 21.4, ym = 22.9, yb = 20.2
    c.colour = SHEET; c.quad([X0 - 0.5, ym, zm], [X1 + 0.5, ym, zm], [X1 + 0.5, yb, zb], [X0 - 0.5, yb, zb]); c.colour = '#d3c5a8'; c.quad([X0 - 0.5, yf, zf], [X1 + 0.5, yf, zf], [X1 + 0.5, ym, zm], [X0 - 0.5, ym, zm])
    c.colour = '#8a7a69'; c.quad([X1 + 0.5, yf - 0.12, zf - 0.1], [X0 - 0.5, yf - 0.12, zf - 0.1], [X0 - 0.5, ym - 0.15, zm], [X1 + 0.5, ym - 0.15, zm]); c.quad([X1 + 0.5, ym - 0.15, zm], [X0 - 0.5, ym - 0.15, zm], [X0 - 0.5, yb - 0.12, zb], [X1 + 0.5, yb - 0.12, zb])
    c.colour = NAVY; c.box(X0 - 0.5, X1 + 0.5, 19.1, 21.35, zf - 0.18, zf, true); c.colour = '#4a3a30'; c.quad([X0 - 0.5, yb - 0.3, zb], [X1 + 0.5, yb - 0.3, zb], [X1 + 0.5, yb + 0.02, zb], [X0 - 0.5, yb + 0.02, zb]); for (const x of [X0 - 0.5, X1 + 0.5]) { c.colour = NAVY; c.quad([x, 19.1, zf], [x, 19.1, zm], [x, ym - 0.05, zm], [x, yf, zf]) }
    f.colour = RUST; const roofY = (z: number) => (z > zm ? yf + ((ym - yf) * (zf - z)) / (zf - zm) : ym + ((yb - ym) * (zm - z)) / (zm - zb)) - 0.2, lines = [0.8, -5.5, -11.5, -17, -22.6], M = 18, w = (X1 - X0) / M
    const rod = (a: P3, b: P3, r = 0.05) => f.bar([a, b], () => r, 4)
    for (const z of lines) { const lo = 18.95; rod([X0, lo, z], [X1, lo, z], 0.07); for (let k = 0; k < M; k++) { const a = X0 + k * w; rod([a, lo, z], [a + w / 2, roofY(z), z]); rod([a + w / 2, roofY(z), z], [a + w, lo, z]) } }
    for (let k = 0; k <= M; k += 2) for (let j = 0; j + 1 < lines.length; j++) { const x = X0 + k * w, m = (lines[j] + lines[j + 1]) / 2; rod([x, 18.95, lines[j]], [x, 18.95, lines[j + 1]], 0.06); rod([x, 18.95, lines[j]], [x, roofY(m), m]); rod([x, roofY(m), m], [x, 18.95, lines[j + 1]]) }
    for (let k = 0; k <= 16; k++) { const x = X0 + ((X1 - X0) * k) / 16; rod([x, ut + 1, ub - 0.3], [x, 18.95, ub - 0.3], 0.11); rod([x, 15.5, WZ - WB - 0.3], [x, 18.95, -22.6], 0.09) }
    for (let x = X0 + 4; x < X1; x += 6) { glow.colour = '#ffffff'; glow.box(x - 0.35, x + 0.35, 18.7, 18.95, 0.55, 0.85, true) }
  })))
  // The back, towards the car park: a frame of concrete with dark openings, blue gates and a large cloth. x runs to the south here.
  c.place(0, 0, WB, 0, () => f.place(0, 0, WB, 0, () => {
    const B = 16, w = (W1 - W0) / B, cloth: [number, number] = [W0 + 0.3, -11.2]
    c.colour = '#5b554d'; c.quad([W0, 0, -1.6], [DOOR - WAY, 0, -1.6], [DOOR - WAY, 17, -1.6], [W0, 17, -1.6]); c.quad([DOOR + WAY, 0, -1.6], [W1, 0, -1.6], [W1, 17, -1.6], [DOOR + WAY, 17, -1.6]); c.quad([DOOR - WAY, CEIL, -1.6], [DOOR + WAY, CEIL, -1.6], [DOOR + WAY, 17, -1.6], [DOOR - WAY, 17, -1.6])
    for (let i = 0; i < B; i++) {
      const a = W0 + i * w, b = a + w, x0 = a + 0.42, x1 = b - 0.42, m = (a + b) / 2, way = i === 4
      c.colour = PALE; for (const [y0, y1, z] of [[5.9, 6.7, 0], [8, 9.1, -0.2], [11.2, 12.4, -0.3], [14.6, 16.2, -0.4], [17, 18.3, -0.3]]) c.box(a, b, y0, y1, -1.7, z, true)
      if (i < 2) { c.colour = '#e4e1d8'; c.box(a, b, 0, 4.3, -1.5, -0.1) }
      else if (i === 2) { c.colour = '#e4e1d8'; c.box(x0, x1, 0, 3.5, -1.5, -0.4); c.colour = NAVY; c.box(x0, x1, 3.5, 4.4, -0.6, -0.05); c.colour = '#39434a'; c.quad([m - 1.7, 0, -0.38], [m - 0.6, 0, -0.38], [m - 0.6, 2.2, -0.38], [m - 1.7, 2.2, -0.38]) }
      else if (!way && i < 7) { c.colour = i === 6 ? '#dfe4ea' : '#2b3d66'; c.quad([x0, 0, -0.9], [x1, 0, -0.9], [x1, 3.6, -0.9], [x0, 3.6, -0.9]); if (i < 6) { f.colour = '#1d2b4a'; for (let x = x0 + 0.5; x < x1; x += 0.62) f.box(x - 0.03, x + 0.03, 0, 3.6, -0.9, -0.84) } }
      else if (!way) { c.colour = '#cfc9bc'; c.quad([x0, 0, -0.9], [x1, 0, -0.9], [x1, 4.2, -0.9], [x0, 4.2, -0.9]) }
      if (way) { c.colour = '#2b3d66'; for (const [p, q] of [[x0, DOOR - WAY], [DOOR + WAY, x1]]) c.quad([p, 0, -0.9], [q, 0, -0.9], [q, 4.2, -0.9], [p, 4.2, -0.9]); c.colour = NAVY; c.box(x0, x1, 4.1, 4.75, -1.2, -0.5, true) }
      f.colour = '#8d867b'; for (let y = 4.7; y < 5.8; y += 0.36) f.quad([x0, y, -1.2], [x1, y, -1.2], [x1, y + 0.1, -1.2], [x0, y + 0.1, -1.2])
      c.colour = '#f0ede5'; if (i) { c.box(a - 0.42, a + 0.42, 0, 18.3, -1.65, 0.12); c.box(a - 0.5, a + 0.5, 5.3, 6.9, 0.1, 0.5, true) }
      if (b > -8 && i < B - 1) for (const y of [9.7, 13]) { f.colour = '#4a453f'; f.quad([x0, y, -1], [x1, y, -1], [x1, y + 0.8, -1], [x0, y + 0.8, -1]) }
    }
    for (const x of [W0, W1]) { c.colour = '#f0ede5'; c.box(Math.min(x, x + (x < 0 ? 0.7 : -0.7)), Math.max(x, x + (x < 0 ? 0.7 : -0.7)), 0, 18.3, -1.65, 0.12) }
    c.colour = NAVY; c.quad([cloth[0], 7.2, 0.72], [cloth[1], 7.2, 0.72], [cloth[1], 17.6, 0.72], [cloth[0], 17.6, 0.72]); c.colour = GOLD; c.quad([cloth[0], 7.05, 0.725], [cloth[1], 7.05, 0.725], [cloth[1], 7.3, 0.725], [cloth[0], 7.3, 0.725])
    // The white block with the lift, and the round stairs at the north end
    c.colour = '#e9e7e0'; c.box(-9.9, 0.8, 0, 7.4, 0, 7.3); c.box(-6.4, -0.4, 7.4, 12.2, 0, 6.2); f.colour = '#a9a79f'; for (const y of [3, 3.5, 4]) f.box(-9.95, -9.9, y, y + 0.2, 2, 3.4)
    for (let k = 0; k < 4; k++) { const y = 0.9 + k * 3.1; c.colour = '#efece4'; c.box(W0 - 5.7, W0 - 0.05, y, y + 1.25, -9.6, 1.9, true); c.colour = '#6e4a3a'; if (k < 3) c.quad([W0 - 5.5, y + 1.25, 1.7], [W0 - 0.1, y + 1.25, 1.7], [W0 - 0.1, y + 3.1, 1.7], [W0 - 5.5, y + 3.1, 1.7]); if (k < 3) c.quad([W0 - 5.5, y + 1.25, -9.4], [W0 - 5.5, y + 1.25, 1.7], [W0 - 5.5, y + 3.1, 1.7], [W0 - 5.5, y + 3.1, -9.4]) }
    c.colour = '#efece4'; c.box(W0 - 5.7, W0, 0, 0.9, -9.6, 1.9); f.colour = '#7a4636'; for (let x = W0 - 5.6; x < W0; x += 1.4) f.box(x - 0.03, x + 0.03, 11.4, 12.6, 1.75, 1.81); f.box(W0 - 5.6, W0, 12.5, 12.58, 1.75, 1.81)
  }))
}

/** The other sides of the ground. */
function otherSides(c: Carver, f: Carver, chairs: Chair[]) {
  // East: two flights with a path between them, and letters in the seats
  const words: (string | null)[] = ['U', 'C', 'A', 'M', null, null, 'C', 'F', null, null, null], x0 = -52.2, x1 = 51, block = (x1 - x0) / 11, aisles = Array.from({ length: 12 }, (_, i) => Math.min(x1 - 0.56, Math.max(x0 + 0.56, x0 + i * block)))
  const letter = (row: number) => (x: number) => { const b = Math.floor((x - x0) / block), l = words[b], col = Math.floor(((x - x0 - b * block - 0.9) / (block - 1.8)) * 5), r = 6 - Math.floor(row / 2); return l && col >= 0 && col < 5 && FONT[l][r]?.[col] === '1' ? GOLD : (Math.floor(x * 2) * 5 + row) % 13 ? BLUE : '#2a52a0' }
  c.place(0, 0, -38.3, 0, () => f.place(0, 0, -38.3, 0, () => {
    const to = (x: number, z: number): [number, number, number] => [x, -38.3 + z, 0], stone = '#dedace'
    rows(c, chairs, { x0, x1, n: 8, y: 1, z: -0.3, deep: 0.8, rise: 0.42, base: 0, aisles, part: 1, to, stone, colour: (x, i) => letter(i)(x) })
    c.colour = PALE; c.quad([x0, 3.94, -6.7], [x1, 3.94, -6.7], [x1, 3.94, -8.2], [x0, 3.94, -8.2])
    rows(c, chairs, { x0, x1, n: 6, y: 4.4, z: -8.2, deep: 0.8, rise: 0.42, base: 3.94, aisles, part: 1, to, stone, colour: (x, i) => letter(i + 8)(x) })
    c.colour = '#cfcabc'; c.quad([x0, 6.5, -13], [x1, 6.5, -13], [x1, 6.5, -16.5], [x0, 6.5, -16.5]); c.colour = NAVY; c.box(x0, x1, 6.5, 8.5, -14.9, -14.7); c.colour = '#c9c3b4'; c.box(x0, x1, 0, 6.5, -16.7, -16.4)
    c.colour = PALE; c.box(x0, x1, 0, 1.2, -0.12, 0); f.colour = NAVY; for (let x = x0 + 0.2, i = 0; x < x1 - 4; x += 4.7, i++) { f.colour = ['#27407f', '#e9e7e0', '#3a78b8', '#27407f', '#d9a03a'][i % 5]; f.quad([x, 0.12, 0.015], [x + 4.5, 0.12, 0.015], [x + 4.5, 1.05, 0.015], [x, 1.05, 0.015]) }
    for (let i = 0; i < 9; i++) { const x = x0 + 4 + i * 11.6; c.colour = ['#2f62a6', '#e8e5dc', '#27407f', '#3f86bd'][i % 4]; c.box(x - 4, x + 4, 8.6, 10.6, -15, -14.86); f.colour = '#5a5d60'; for (const q of [x - 3, x + 3]) f.box(q - 0.05, q + 0.05, 6.5, 10.4, -15.15, -15) }
    for (const x of [x0, x1]) { c.colour = '#cbc5b8'; flank(c, x, 8, 1, -0.3, 0.8, 0.42, 0); flank(c, x, 6, 4.4, -8.2, 0.8, 0.42, 0) }
  }))
  // North: a lower flight, a path, and four blocks above it
  c.place(-57.9, 0, 0, Math.PI / 2, () => f.place(-57.9, 0, 0, Math.PI / 2, () => {
    const to = (x: number, z: number): [number, number, number] => [-57.9 + z, -x, Math.PI / 2], a = -32.4, b = 31, stone = '#e4e1d8', cut = Array.from({ length: 8 }, (_, i) => a + 0.56 + ((b - a - 1.12) * i) / 7)
    rows(c, chairs, { x0: a, x1: b, n: 6, y: 1, z: -0.2, deep: 0.78, rise: 0.4, base: 0, aisles: cut, part: 2, to, stone, colour: () => '#3c66b4' })
    c.colour = PALE; c.quad([a, 3, -4.88], [b, 3, -4.88], [b, 3, -6.1], [a, 3, -6.1]); c.colour = '#cfcabc'; c.quad([a, 3, -6.1], [b, 3, -6.1], [b, 3, -11], [a, 3, -11]); c.box(a, b, 0, 3, -11.1, -10.9)
    for (const [p, q] of [[a, -23.5], [-20.5, -1.4], [1.4, 20], [23, b]]) { rows(c, chairs, { x0: p, x1: q, n: 6, y: 3.4, z: -6.1, deep: 0.78, rise: 0.4, base: 3, aisles: q - p > 14 ? [(p + q) / 2] : [], part: 2, to, stone, colour: () => '#3c66b4' }); c.colour = '#d9d5ca'; flank(c, p, 6, 3.4, -6.1, 0.78, 0.4, 3); flank(c, q, 6, 3.4, -6.1, 0.78, 0.4, 3); c.box(p, q, 3, 6.4, -11, -10.8) }
    c.colour = PALE; c.box(a, b, 0, 1.15, -0.1, 0); f.colour = NAVY; for (let x = a + 0.2, i = 0; x < b - 4; x += 4.7, i++) { f.colour = ['#e9e7e0', '#27407f', '#3a78b8'][i % 3]; f.quad([x, 0.12, 0.015], [x + 4.5, 0.12, 0.015], [x + 4.5, 1, 0.015], [x, 1, 0.015]) }
    for (const x of [a, b]) { c.colour = '#d9d5ca'; flank(c, x, 6, 1, -0.2, 0.78, 0.4, 0); c.quad([x, 0, -4.88], [x, 0, -11], [x, 3, -11], [x, 3, -4.88]) }
    c.colour = '#2b3d66'; c.box(-38, a, 0, 2.9, -0.45, -0.3) // gate to the yard behind it
  }))
  bend(c, chairs, { x: -52.4, z: -31, from: Math.PI, to: Math.PI * 1.5, r: 5.6, n: 13, deep: 0.86, y: 1, rise: 0.42, seat: '#3c66b4', stone: '#dedace', back: 1.1 })
  // The two old corners in the south: bare steps
  bend(c, chairs, { x: 51.2, z: 33.4, from: 0, to: Math.PI / 2, r: 3.9, n: 19, deep: 0.9, y: 0.6, rise: 0.36, seat: null, stone: '#b9b8b0', back: 1.2 })
  bend(c, chairs, { x: 51.1, z: -34.6, from: Math.PI / 2, to: Math.PI, r: 3.9, n: 18, deep: 0.9, y: 0.6, rise: 0.36, seat: null, stone: '#b1aea4', back: 1.2 })
  c.colour = '#b9b8b0'; for (let i = 0; i < 18; i++) c.box(55 + i * 0.9, 55.9 + i * 0.9, 0, 0.6 + i * 0.36, 30.7, 33.4)
  c.colour = '#b1aea4'; for (let i = 0; i < 17; i++) c.box(55 + i * 0.9, 55.9 + i * 0.9, 0, 0.6 + i * 0.36, -34.6, -31.5)
  // South: the blue cloth on the slope where the terrace stood, and the wall to Calle Amberes
  c.colour = '#cbc3b2'; c.quad([58.4, 0, 23.6], [70.8, 0, 23.6], [70.8, 4.9, 23.6], [58.4, 0.7, 23.6]); c.quad([70.8, 0, -28], [58.4, 0, -28], [58.4, 0.7, -28], [70.8, 4.9, -28]); c.quad([58.4, 0, -28], [58.4, 0, 23.6], [58.4, 0.7, 23.6], [58.4, 0.7, -28]); c.quad([70.8, 0, 23.6], [70.8, 0, -28], [70.8, 4.9, -28], [70.8, 4.9, 23.6])
  c.colour = '#3458ac'; c.quad([58.4, 0.72, -28], [58.4, 0.72, 23.6], [70.8, 4.92, 23.6], [70.8, 4.92, -28])
  for (const [a, b] of [[-57, GATE_Z - GATE], [30.6, 57.5]]) { c.colour = '#dfb294'; c.box(71.6, 72.1, 0, 3, a, b); c.colour = '#c99a7c'; c.box(71.52, 72.18, 3, 3.16, a, b); c.box(71.56, 72.16, 0, 0.5, a, b); for (let z = a + 0.3; z < b; z += 5.4) { c.colour = '#e6bea2'; c.box(71.5, 72.24, 0, 3.4, z - 0.25, z + 0.25) } }
  for (const s of [-1, 1]) { const z = GATE_Z + s * (GATE + 0.1); c.colour = PALE; c.box(71.4, 72.3, 0, 4.2, z - 0.4, z + 0.4); c.colour = NAVY; c.box(69.2, 71.3, 0.1, 2.9, z - s * 0.32 - 0.04, z - s * 0.32 + 0.04) } c.colour = NAVY; c.box(71.55, 72.15, 4.2, 5.3, GATE_Z - GATE - 0.5, GATE_Z + GATE + 0.5, true)
  c.colour = '#dcd8cc'; c.box(58.4, 58.8, 0, 2.4, -31.4, -28); c.box(70.8, 71.8, 0, 3, 23.6, 24.1); c.box(51.1, 71.6, 0, 3, -57, -56.6)
}

export class Stadium {
  group = new THREE.Group()
  private board: ReturnType<typeof picture>
  private shown = ''
  private fine: THREE.Mesh
  private crowd: Spectators
  private ballMesh: THREE.Mesh
  private aim: THREE.Mesh

  private chairs: THREE.InstancedMesh

  constructor(scene: THREE.Scene, world: Collision) {
    closeGate(world); closeGoals(world); closeBenches(world)
    this.group.matrix.makeBasis(new THREE.Vector3(ALONG.x, 0, ALONG.z), new THREE.Vector3(0, 1, 0), new THREE.Vector3(ACROSS.x, 0, ACROSS.z)).setPosition(CX, 0, CZ)
    this.group.matrixAutoUpdate = false
    const c = new Carver(), f = new Carver(), g = new Carver(), chairs: Chair[] = []; for (const m of [c, f, g]) m.blocks = 0
    westStand(c, f, g, chairs); otherSides(c, f, chairs)
    // Two masts with floodlights behind the east side, two more in the west corners
    for (const [px, pz, h] of [[-62, -56, 31], [57, -57.5, 31], [-66, 45, 26], [62, 57.5, 26]]) {
      const turn = Math.atan2(-px, -pz); c.colour = '#a9adb0'; c.lathe(px, 0, pz, [[0.5, 0], [0.24, h]], 8)
      c.place(px, h, pz, turn, () => { f.place(px, h, pz, turn, () => { for (let r = 0; r < 5; r++) { f.colour = '#7b8084'; f.box(-2.2, 2.2, r * 0.95 - 0.04, r * 0.95 + 0.04, 0.1, 0.2) } for (const x of [-2.1, 0, 2.1]) f.box(x - 0.06, x + 0.06, -0.4, 4.2, 0, 0.1) }); g.place(px, h, pz, turn, () => { for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { g.colour = '#ffffff'; g.box(-2 + i * 0.8 - 0.26, -2 + i * 0.8 + 0.26, r * 0.95 + 0.12, r * 0.95 + 0.66, 0.2, 0.42) } }) })
    }
    // Every seat is a small shell of plastic
    const shell = join([[0.42, 0.05, 0.38, 0, 0.36, 0], [0.42, 0.38, 0.05, 0, 0.56, -0.2]].map(([w, h, d, x, y, z]) => tinted(new THREE.BoxGeometry(w, h, d).translate(x, y - 0.06, z), '#fff')))
    this.chairs = new THREE.InstancedMesh(shell, lit(new THREE.MeshLambertMaterial({ vertexColors: true })), chairs.length); this.chairs.receiveShadow = true
    const one = new THREE.Matrix4(), hue = new THREE.Color(); chairs.forEach((q, i) => { this.chairs.setMatrixAt(i, one.makeRotationY(q.a).setPosition(q.x, q.y, q.z)); this.chairs.setColorAt(i, hue.set(q.c)) }); this.group.add(this.chairs)
    const goal: THREE.BufferGeometry[] = []
    for (const s of [-1, 1]) {
      for (const z of [-3.72, 3.72]) goal.push(tinted(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 10).translate(s * PITCH.x, 1.25, z), '#fff'))
      goal.push(tinted(new THREE.CylinderGeometry(0.06, 0.06, 7.5, 10).rotateX(Math.PI / 2).translate(s * PITCH.x, 2.5, 0), '#fff'))
    }
    const solid = lit(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), stone = plaster(0.34, 0), body = new THREE.Mesh(c.geometry(), stone), fine = new THREE.Mesh(f.geometry(), stone)
    body.castShadow = body.receiveShadow = fine.receiveShadow = true; this.fine = fine
    this.lamps = new THREE.MeshBasicMaterial({ color: '#dfe6e8', toneMapped: false })
    this.group.add(shade(new THREE.BoxGeometry(W1 - W0, 13, 0.2).translate((W0 + W1) / 2, 11, WB - 1.8)), body, fine, new THREE.Mesh(g.geometry(), this.lamps), new THREE.Mesh(join(goal), solid))
    // Nets
    const net = picture(64, 64, g => { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2.5; g.strokeRect(0, 0, 64, 64) }).t
    net.wrapS = net.wrapT = THREE.RepeatWrapping
    const nets = new THREE.MeshBasicMaterial({ map: net, transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.6 })
    const panel = (w: number, h: number) => { const g = new THREE.PlaneGeometry(w, h), uv = g.getAttribute('uv'); for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * w * 5, uv.getY(i) * h * 5); return g }
    for (const s of [-1, 1]) {
      const back = new THREE.Mesh(panel(7.4, 2.5).rotateY(Math.PI / 2).translate(s * (PITCH.x + NET), 1.25, 0), nets), roof = new THREE.Mesh(panel(7.4, NET).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(s * (PITCH.x + NET / 2), 2.5, 0), nets)
      this.group.add(back, roof, ...[-3.7, 3.7].map(z => new THREE.Mesh(panel(NET, 2.5).translate(s * (PITCH.x + NET / 2), 1.25, z), nets)))
    }
    // Mown grass with lines
    const px = 10, W = INNER.x * 2 * px, H = INNER.z * 2 * px, grass = picture(W, H, g => {
      const r = seeded(77)
      for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? '#55803f' : '#608b47'; g.fillRect((W / 20) * i, 0, W / 20 + 1, H) }
      for (let i = 0; i < 26000; i++) { g.fillStyle = r() > 0.5 ? 'rgba(190,220,120,.12)' : 'rgba(20,50,10,.13)'; g.fillRect(r() * W, r() * H, 2, 3) }
      g.fillStyle = 'rgba(150,120,70,.16)'; for (let i = 0; i < 16; i++) { g.beginPath(); g.ellipse(r() * W, r() * H, 20 + r() * 46, 14 + r() * 26, r() * 3, 0, 7); g.fill() } // worn spots
      g.translate(W / 2, H / 2)
      g.strokeStyle = g.fillStyle = '#f4f6ee'
      g.lineWidth = 1.4
      const X = PITCH.x * px, Z = PITCH.z * px
      g.strokeRect(-X, -Z, X * 2, Z * 2)
      g.beginPath(); g.moveTo(0, -Z); g.lineTo(0, Z); g.stroke()
      g.beginPath(); g.arc(0, 0, 9.15 * px, 0, 7); g.stroke()
      for (const s of [-1, 1]) {
        g.strokeRect(s > 0 ? X - 165 : -X, -201.6, 165, 403.2); g.strokeRect(s > 0 ? X - 55 : -X, -91.6, 55, 183.2)
        g.beginPath(); g.arc(s * (X - 110), 0, 2.4, 0, 7); g.fill()
        g.beginPath(); g.arc(s * (X - 110), 0, 91.5, s > 0 ? Math.PI - 0.925 : -0.925, s > 0 ? Math.PI + 0.925 : 0.925); g.stroke()
      }
      g.beginPath(); g.arc(0, 0, 2.4, 0, 7); g.fill()
    }).t
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(INNER.x * 2, INNER.z * 2).rotateX(-Math.PI / 2).translate(0, 0.03, 0), lit(new THREE.MeshLambertMaterial({ map: grass })))
    lawn.receiveShadow = true
    // Names on the roof, on the cloths and above the gate, and the scoreboard at the far end
    const words = (text: string, w: number, h: number, back: string, front: string, font = '600 120px Rubik, sans-serif', px = 1400) => picture(px, Math.round((px * h) / w), q => { const k = (px * h) / w; if (back) { q.fillStyle = back; q.fillRect(0, 0, px, k) } q.fillStyle = front; q.font = font.replace(/\d+px/, `${Math.round(k * 0.66)}px`); q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(text, px / 2, k * 0.54, px * 0.96) }).t
    const board_ = (t: THREE.Texture, w: number, h: number) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit(new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false })))
    const roof = board_(words('ESTADIO LA CONDOMINA', 52, 1.9, '', '#f3f1ea'), 52, 1.9); roof.rotation.y = Math.PI; roof.position.set(-3, 20.2, WZ - 1.53)
    const cloth = board_(words('LA CONDOMINA', 30, 5, '', '#f3f1ea'), 30, 5); cloth.position.set(-34.5, 12.6, WB + 0.74)
    const lying = board_(words('MURCIA', 30, 6.4, '', '#e9ecf4'), 30, 6.4); lying.matrixAutoUpdate = false; lying.matrix.makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0.947, 0.321, 0), new THREE.Vector3(-0.321, 0.947, 0)).setPosition(64.5, 2.84, -2.2)
    const over = board_(words('LA CONDOMINA', 6.8, 0.9, '', '#f3f1ea'), 6.8, 0.9); over.rotation.y = Math.PI / 2; over.position.set(72.17, 4.75, GATE_Z)
    const office = board_(words('OFICINAS', 4.4, 0.7, '', '#f3f1ea', '600 100px Rubik, sans-serif', 512), 4.4, 0.7); office.position.set(W0 + 6.806 * 2.5, 3.95, WB - 0.04)
    const way = board_(words('TRIBUNA', 3.4, 0.5, '', '#f3f1ea', '600 100px Rubik, sans-serif', 512), 3.4, 0.5); way.position.set(DOOR, 4.42, WB - 0.48)
    this.board = picture(512, 224, () => {})
    const board = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 4.65).rotateY(Math.PI / 2).translate(-69.4, 9.6, 0), new THREE.MeshBasicMaterial({ map: this.board.t, toneMapped: false }))
    const frameBox = new THREE.Mesh(join([tinted(new THREE.BoxGeometry(0.4, 5, 11).translate(-69.7, 9.6, 0), '#2a2d30'), ...[-3.6, 3.6].map(z => tinted(new THREE.BoxGeometry(0.35, 8, 0.35).translate(-69.75, 4, z), '#55595c'))]), solid)
    this.group.add(lawn, roof, cloth, lying, over, office, way, board, frameBox)

    // Spectators sit on the seats and look at the pitch.
    const r = seeded(19), COLOURS = ['#b3262b', '#b3262b', '#a92a2c', '#8e1f22', '#c4483f', '#f1ece2', '#e6dccb', '#2f4a66', '#c9a04a', '#3a3f45', '#6f8f7a', '#8fb0c4'], free = [0, 1, 2].map(k => chairs.filter(q => q.part === k)), seats: ConstructorParameters<typeof Spectators>[1] = []
    for (let i = 0; i < SEATS; i++) {
      const l = free[r() < 0.5 ? 0 : r() < 0.72 ? 1 : 2], q = l.length ? l.splice(Math.floor(r() * l.length), 1)[0] : null
      if (q) seats.push({ x: q.x, z: q.z, m: new THREE.Matrix4().makeRotationY(q.a + (r() - 0.5) * 0.3).setPosition(q.x, q.y + 0.36, q.z), c: new THREE.Color(COLOURS[Math.floor(r() * COLOURS.length)]) })
    }
    this.crowd = new Spectators(this.group, seats, dark.night)
    this.ballMesh = new THREE.Mesh(tinted(new THREE.IcosahedronGeometry(0.13, 2), '#f7f7f4'), solid)
    this.ballMesh.castShadow = true
    this.aim = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.34, 28).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23a', side: THREE.DoubleSide, toneMapped: false, depthTest: false, transparent: true }))
    this.aim.visible = this.ballMesh.visible = false
    this.group.add(this.ballMesh, this.aim)
    scene.add(this.group)
  }
  private lamps: THREE.MeshBasicMaterial

  /** full: how many seats are taken, 0 to 1. Ball and aim are positions on the pitch. */
  draw(o: { eye: Vec & { y: number }; time: number; full: number; cheer: number; ball: { x: number; y: number; z: number } | null; aim: { y: number; z: number } | null; board: string[] }) {
    const p = toLocal(o.eye), away = Math.hypot(p.x, p.z), near = away < 900
    this.group.visible = near; this.fine.visible = away < 260; this.chairs.visible = away < 300
    if (!near) return
    this.crowd.draw({ ...p, y: o.eye.y }, o.time, Math.hypot(p.x, p.z) < 230 ? Math.round(SEATS * o.full) : 0, o.cheer, o.ball ?? { x: 0, z: 0 })
    this.lamps.color.set('#c8cfd2').lerp(new THREE.Color('#fffdf2'), dark.night.value)
    this.ballMesh.visible = !!o.ball
    if (o.ball) { this.ballMesh.position.set(o.ball.x, o.ball.y + 0.15, o.ball.z); this.ballMesh.rotation.set(o.ball.z * 6, 0, -o.ball.x * 6) }
    this.aim.visible = !!o.aim
    if (o.aim) this.aim.position.set(-PITCH.x + 0.15, o.aim.y, o.aim.z)
    const key = o.board.join('|')
    if (key === this.shown) return
    this.shown = key
    const g = this.board.g
    g.fillStyle = '#0d1512'; g.fillRect(0, 0, 512, 224)
    g.textAlign = 'center'; g.fillStyle = '#ffd98a'
    g.font = '600 34px Rubik, sans-serif'; g.fillText(o.board[0], 256, 48, 490)
    g.fillStyle = '#fff'; g.font = '700 92px Rubik, sans-serif'; g.fillText(o.board[1], 256, 142, 490)
    g.fillStyle = '#9fd0a8'; g.font = '500 30px Rubik, sans-serif'; g.fillText(o.board[2], 256, 198, 490)
    this.board.t.needsUpdate = true
  }
}
