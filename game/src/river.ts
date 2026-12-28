import * as THREE from 'three'
import { seeded, type City } from './city'
import { WATER_Y, type Collision } from './collision'
import { plain, stone, type Front, type Win } from './fronts'
import { bar } from './gardens'
import { Jets, NOISE } from './jets'
import { gable, letters, type House } from './parts'
import { Quay } from './quay'
import { box, join, tinted } from './shapes'
import { dark, L } from './textures'

/**
 * The Segura between Puente Viejo and the footbridge: the monument to the Burial of the Sardine, the old mills, rowing boats and reeds.
 * Places come from the official aerial photograph, shapes were measured on photographs. See FACTS.md.
 */
type P2 = [number, number]
const seconds = { value: 0 }

/** The water of the whole river: murky green, with small waves that drift with the stream. */
export function riverWater(reflections: THREE.Texture) {
  const m = new THREE.MeshStandardMaterial({ color: '#59644a', roughness: 0.2, metalness: 0.05, envMap: reflections, envMapIntensity: 0.8 })
  m.onBeforeCompile = s => {
    s.uniforms.flow = seconds
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRiver;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRiver = (modelMatrix * vec4(position, 1.0)).xyz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRiver; uniform float flow;\n${NOISE}
      float wave(vec2 p) { return noise(p * vec2(0.55, 1.1) + flow * vec2(-0.35, 0.12)) * 0.62 + noise(p * vec2(1.9, 3.1) + flow * vec2(-0.8, -0.35)) * 0.3; }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.9 + 0.22 * noise(vRiver.xz * 0.045 + flow * vec2(-0.012, 0.004));')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float away = distance(vRiver, cameraPosition), e = 0.12 + away * 0.004, k = 0.25 / (1.0 + away * 0.032), h = wave(vRiver.xz);
        vec3 tilt = vec3(h - wave(vRiver.xz + vec2(e, 0.0)), 0.0, h - wave(vRiver.xz + vec2(0.0, e))) / e * k;
        normal = normalize(normal + (viewMatrix * vec4(tilt, 0.0)).xyz); }`)
  }
  return m
}

/** Boxes with shrubs in front of the museum: metres along its wall from the west. */
const POTS = [4.6, 11, 20.6, 36.2, 41.2, 46.4], WALL: P2[] = [[-197.76, 169.38], [-180.59, 174.34], [-152.18, 181.57]]
/** A point of that wall, and the way along it to the east. */
function before(m: number): [x: number, z: number, dx: number, dz: number] { let i = 0, l = Math.hypot(WALL[1][0] - WALL[0][0], WALL[1][1] - WALL[0][1]); if (m > l) { m -= l; i = 1; l = Math.hypot(WALL[2][0] - WALL[1][0], WALL[2][1] - WALL[1][1]) } const dx = (WALL[i + 1][0] - WALL[i][0]) / l, dz = (WALL[i + 1][1] - WALL[i][1]) / l; return [WALL[i][0] + dx * m, WALL[i][1] + dz * m, dx, dz] }
/** Outside of the northern bank, from west to east: where reeds and bushes stand in the water. */
const BANK: P2[] = [[-243, 103.7], [-227.1, 104.6], [-193, 110.8], [-126.4, 127], [-107.5, 132.6], [-88, 137.7]], SOUTH: P2[] = [[-92.5, 181.4], [-102.4, 183.8], [-117.5, 190.3]]
export function plantBanks(city: City) {
  const own = (city.planted ??= []), r = seeded(917)
  for (const [line, gap] of [[BANK, 0.95], [SOUTH, 1.3]] as [P2[], number][]) for (let i = 0; i + 1 < line.length; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1], l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l, side = line === BANK ? 1 : -1
    for (let s = 0; s < l; s += gap * (0.7 + r() * 0.6)) {
      const x = ax + dx * s, z = az + dz * s, wild = Math.sin(x * 0.21) + Math.sin(x * 0.083 + 1.3), seen = x > -206 && x < -166 // lower in front of the sardine
      if (line === BANK && x > -168 && x < -146.5) continue // the landing stage
      if (wild < -1.35) continue
      const o = 0.55 + r() * (seen ? 1.1 : 2.2), px = x - dz * o * side, pz = z + dx * o * side
      if (r() < 0.62) own.push(px, pz, 5, (seen ? 0.86 : 1.18) + r() * 0.42, 1, WATER_Y - 0.15); else own.push(px, pz, 8, (seen ? 1.15 : 1.5) + r() * 0.7, 1.15, WATER_Y - 0.25)
    }
  }
  for (const m of POTS) { const [x, z, dx, dz] = before(m); own.push(x - dz * 0.85, z + dx * 0.85, 4, 0.62, 1.7, 0.45) } // shrubs in the boxes of stone
  for (const [x, z, s] of [[-216, 109.2, 1.7], [-142.5, 126.2, 1.5], [-101.2, 181.2, 1.35]]) own.push(x, z, 2, s, 0.95, WATER_Y - 0.1)
}

// ---------------------------------------------------------------- the old mills: Museo Hidráulico Los Molinos del Río Segura

/** Joints of large slabs of sandstone: long courses, and upright ones that change from course to course. gaps: windows and doors. */
function slabs(g: Front, a: number, b: number, y0: number, y1: number, h: number, w: number, line: string, tones: string[], gaps: { a: number; b: number; y0: number; y1: number }[] = []) {
  const n = Math.max(1, Math.round((y1 - y0) / h)), step = (y1 - y0) / n
  for (let j = 0; j < n; j++) {
    const y = y0 + j * step, free = (f: number, e: number) => !gaps.some(q => q.a < e && q.b > f && q.y0 < y + step && q.y1 > y)
    for (let s = a - ((j * 0.62) % 1) * w; s < b; s += w) { const f = Math.max(a, s), e = Math.min(b, s + w); if (e - f < 0.1 || !free(f, e)) continue; const k = Math.floor(g.dice() * 7); if (k < tones.length) g.panel(f, e, y, y + step, 0.004, tones[k], L.stone, g.mid); if (s > a) g.panel(s - 0.008, s + 0.008, y, y + step, 0.009, line, 0, g.fine) }
    let from = a; for (const q of [...gaps.filter(q => q.y0 < y + 0.02 && q.y1 > y).sort((p, r) => p.a - r.a), { a: b, b }]) { if (j && q.a > from) g.panel(from, q.a, y - 0.008, y + 0.008, 0.009, line, 0, g.fine); from = Math.max(from, q.b) }
  }
}
const PALE = stone('#d4ccbc'), SAND = stone('#d6c49d'), JOINT = '#a99c82', STEEL = '#3d4a49'
const PALES = ['#cbc2b0', '#dcd5c6', '#d0c6b0'], SANDS = ['#cfba8e', '#dccca8', '#d2c09a'], hole = (m: number, w: number, y: number, h: number) => ({ a: m - w / 2, b: m + w / 2, y0: y, y1: y + h })
/** The sides of an opening, as deep as the wall. */
const sides = (g: Front, o: { a: number; b: number; y0: number; y1: number }, d: number, c: string) => { const w = 0.03; g.box(o.a - w, o.a, o.y0, o.y1, -d, 0, c, g.body); g.box(o.b, o.b + w, o.y0, o.y1, -d, 0, c, g.body); g.box(o.a - w, o.b + w, o.y1, o.y1 + w, -d, 0, c, g.body); if (o.y0 > 0) g.box(o.a - w, o.b + w, o.y0 - w, o.y0, -d, 0, c, g.body) }
/** Windows without a frame of stone: a hole in the slabs with a thin steel edge and dark glass. */
const pane = (g: Front, o: { a: number; b: number; y0: number; y1: number }) => { sides(g, o, 0.2, '#b5aa93'); g.glass(o.a, o.b, o.y0, o.y1, -0.16, STEEL, 1, true); g.box(o.a - 0.04, o.b + 0.04, o.y0 - 0.05, o.y0, -0.05, 0.03, STEEL, g.mid) }
/** The museum towards its square, by Juan Navarro Baldeweg. Seen from here: windows and the café in the west, the deep entrance under a row of windows, and the name in letters of metal. */
function museum(g: Front) {
  const E = g.long, H = g.H, S = 2.55, up = [3.2, 8.4, 13.6, 18.4, 26.3, 27.75, 29.2, 30.65, 32.1, 42.9, 45.6].map((m, i) => hole(m, i < 4 ? 0.8 : i < 9 ? 1.05 : 0.8, 2.95, 0.72)), low = [6, 15.8, 39.4, 42.9, 45.6].map(m => hole(m, 0.62, 0.55, 1.55)), door = { a: 25.4, b: 33, y0: 0, y1: 2.45 }
  g.wall(0, E, 0, S, PALE, [door, ...low]); g.wall(0, E, S, H, SAND, up); slabs(g, 0, E, 0, S, 0.51, 2.3, JOINT, PALES, [door, ...low]); slabs(g, 0, E, S, H, 0.5, 2.1, JOINT, SANDS, up); for (const o of [...up, ...low]) pane(g, o)
  // The entrance: a hall without a front wall, dark doors at its back
  const D = -2.4; g.panel(door.a, door.b, 0, door.y1, D, '#b9ae98', L.stone, g.body); g.flat(door.a, door.b, 0.02, D, 0, '#8f8b82', false, g.body); g.flat(door.a, door.b, door.y1, D, 0, '#a89d88', true, g.body); g.box(door.a - 0.02, door.a, 0, door.y1, D, 0, '#bdb29c', g.body); g.box(door.b, door.b + 0.02, 0, door.y1, D, 0, '#bdb29c', g.body)
  g.glass(door.a + 0.9, door.a + 3.5, 0, 2.2, D + 0.06, STEEL, 2, true); g.panel(door.a + 4.4, door.a + 6.3, 0, 2.15, D + 0.05, '#2f3b3b', L.plain, g.body); g.panel(door.a + 5.33, door.a + 5.37, 0, 2.15, D + 0.07, '#7f8a88', L.plain, g.mid)
  letters(g, 'MUSEO HIDRAULICO', 33.45, 1.72, 0.05, 0.05, '#8a6f3f')
  g.box(0, E, H - 0.12, H, -0.1, 0.07, '#8d8f88', g.body)
  for (const m of POTS) { g.box(m - 0.55, m + 0.55, 0, 0.52, 0.55, 1.15, '#c8b896', g.body, L.stone); g.flat(m - 0.47, m + 0.47, 0.525, 0.63, 1.07, '#5a4636', false, g.mid) }
}
/** Its library: a closed box of stone with few windows, a banner, and a brass plate at the corner. */
function library(g: Front) {
  const E = g.long, H = g.H, S = 2.9, up = [hole(2.2, 0.85, 5.35, 0.8), hole(2.2, 0.85, 3.65, 0.75)], low = [hole(2.2, 0.62, 0.7, 1.4), hole(E - 1.9, 0.85, 0.6, 1.55)]
  g.wall(0, E, 0, S, PALE, low); g.wall(0, E, S, H, SAND, up); slabs(g, 0, E, 0, S, 0.48, 2.3, JOINT, PALES, low); slabs(g, 0, E, S, H, 0.47, 2.2, JOINT, SANDS, up); for (const o of [...up, ...low]) pane(g, o)
  g.box(0, E, H - 0.1, H + 0.04, -0.1, 0.16, STEEL, g.body); g.box(E - 1.2, E - 0.55, 1.45, 1.95, 0.02, 0.06, '#9b8347')
  g.panel(7.2, 8.25, 2.6, 4.75, 0.05, '#eceae4', L.plain, g.mid); for (const [y, h, w] of [[4.2, 0.18, 0.72], [3.95, 0.1, 0.5], [2.85, 0.07, 0.6]]) g.panel(7.725 - w / 2, 7.725 + w / 2, y, y + h, 0.06, '#7a3d63', L.plain, g.fine)
}
/** The narrow end towards the east, with two square windows. */
function libraryEnd(g: Front) {
  const E = g.long, H = g.H, up = [hole(E * 0.58, 1, 4.9, 1.05), hole(E * 0.58, 1, 3.05, 0.95)]
  g.wall(0, E, 0, H, stone('#cfc5af'), up); slabs(g, 0, E, 0, H, 0.48, 2, JOINT, PALES, up); for (const o of up) pane(g, o); g.box(0, E, H - 0.1, H + 0.04, -0.1, 0.16, STEEL, g.body)
}
/** The stables of 1776: rubble between corners of cut stone, windows under flat arches of brick. */
const stable = (kind: 'east' | 'north' | 'plain') => (g: Front) => {
  const E = g.long, H = g.H, C = '#cdb88f', ms = kind === 'east' ? [3.2, 7.4, 14.6] : kind === 'north' ? [E * 0.3] : [E * 0.5], wins = ms.map(m => hole(m, 0.95, 1.55, 1.15)), door = kind === 'east' ? [hole(11, 1.5, 0, 2.45)] : kind === 'north' ? [hole(E * 0.68, 1.6, 0, 2.45)] : [], all = [...wins, ...door]
  g.wall(0, E, 0, H, stone('#b7a78a'), all)
  const xs = [...new Set([0, E, ...all.flatMap(o => [o.a, o.b])])].sort((p, q) => p - q) // rubble around the openings
  for (let i = 0; i + 1 < xs.length; i++) { let y = 0; for (const o of [...all.filter(q => q.a <= xs[i] + 0.01 && q.b >= xs[i + 1] - 0.01), { y0: H - 0.28, y1: H }]) { if (o.y0 > y + 0.02) g.panel(xs[i], xs[i + 1], y, o.y0, 0.012, '#c3b498', L.rubble, g.body); y = o.y1 } }
  g.quoins(0, 0, H - 0.3, 1, C, 0.4); g.quoins(E, 0, H - 0.3, -1, C, 0.4); g.box(0, E, H - 0.28, H, -0.1, 0.16, '#c9b48c', g.body, L.stone)
  for (const o of all) { const m = (o.a + o.b) / 2, w = (o.b - o.a) / 2 + 0.22; for (let i = -4; i <= 4; i++) g.plate([[m + (i - 0.46) * w * 0.222, o.y1], [m + (i + 0.46) * w * 0.222, o.y1], [m + (i + 0.46) * w * 0.25, o.y1 + 0.36], [m + (i - 0.46) * w * 0.25, o.y1 + 0.36]], 0.03, i % 2 ? '#a9583a' : '#b56a48', g.mid) }
  for (const o of all) sides(g, o, 0.34, '#9c8a68')
  for (const o of wins) { g.glass(o.a, o.b, o.y0, o.y1, -0.3, '#4b3a2c', 2, true); for (let i = 1; i < 6; i++) { const s = o.a + ((o.b - o.a) * i) / 6; g.box(s - 0.012, s + 0.012, o.y0, o.y1, -0.06, -0.03, '#26282a', g.fine) } g.box(o.a - 0.08, o.b + 0.08, o.y0 - 0.12, o.y0, -0.1, 0.06, C) }
  for (const o of door) { g.panel(o.a, o.b, 0, o.y1, -0.28, '#5a4029', L.plain, g.body); const m = (o.a + o.b) / 2; g.panel(m - 0.015, m + 0.015, 0, o.y1, -0.26, '#2b1f15', 0, g.mid) }
}
const RENDER = plain('#d9cbb2'), OCHRE = '#c08a4e', GREY = '#b3a68e'
const mill = (small: number) => (g: Front) => {
  const E = g.long, H = g.H, n = Math.max(1, Math.round(E / 4.2)), list: Win[] = []
  for (let i = 0; i < n; i++) { const m = ((i + 0.5) * E) / n; if (E < 1.6) break; list.push({ m, w: small, y: H > 5 ? 3.9 : 1.5, h: small * 1.1, frame: '#2e2f30', set: 0.28 }); if (H > 5) list.push({ m: m + (i % 2 ? 0.5 : -0.3), w: small, y: 1.2, h: small * 1.1, frame: '#2e2f30', set: 0.28 }) }
  g.storey(0, E, 0, H, RENDER, list); g.box(0, E, 0, 0.5, -0.02, 0.05, GREY, g.body, 17); g.box(0, E, H - 0.22, H, -0.1, 0.18, '#cfc0a4'); for (let y = 0.95; y < H - 0.4; y += 0.62) g.panel(0, E, y, y + 0.02, 0.006, '#b8a98d', 0, g.fine)
}
/** The long wall in the water: rough stone below, ochre above, with flat pillars and small windows. */
function millWall(g: Front) {
  const E = g.long, n = 24, w = E / n, y = WATER_Y - 0.4, d = 0.1
  g.panel(0, E, y, -1.62, d, '#a8987c', 17); g.box(0, E, -1.68, -1.52, 0, d + 0.12, '#b9a98a'); g.panel(0, E, -1.52, -0.16, d, OCHRE); g.box(0, E, -0.18, 0.04, -0.05, d + 0.22, '#b5a485', g.body); g.box(0, E, 0.04, 0.12, -0.3, d + 0.3, '#c6b899')
  for (let i = 0; i <= n; i++) { const s = Math.min(E - 0.16, Math.max(0.16, i * w)); g.box(s - 0.15, s + 0.15, -1.52, -0.18, d, d + 0.09, '#cbb48c'); g.box(s - 0.2, s + 0.2, -0.34, -0.18, d, d + 0.14, '#d3c09c', g.mid) }
  for (let i = 0; i < n; i++) {
    const m = (i + 0.5) * w; if (i % 6 !== 4) { g.panel(m - 0.36, m + 0.36, -1.22, -0.42, d + 0.02, '#8f7a5a', 0, g.mid); g.panel(m - 0.28, m + 0.28, -1.14, -0.5, d + 0.03, i % 7 === 3 ? '#c9cdca' : '#2b2f31', 0, g.mid) }
    // Old openings of the water wheels, and dark stains where water runs down
    const k = (i * 7) % 5, h = [0.85, 0.5, 1, 0.62, 0.9][k]; if (k !== 1) g.plate([[m - 0.3 + k * 0.1, -3.2], [m + 0.22 + k * 0.1, -3.2], ...g.bow(m - 0.04 + k * 0.1, 0.52, -3.2 + h, 0.22, 6).reverse()], d + 0.02, '#3d382f', g.mid); else g.panel(m - 0.25, m + 0.3, -2.35, -2.05, d + 0.02, '#3d382f', 0, g.mid)
    g.panel(i * w + 0.18, i * w + 0.42 + (i % 3) * 0.1, -3.2, -1.68, d + 0.008, '#7d705a', 0, g.fine); g.panel(m - 0.9, m - 0.7, -3.2, -1.9 - (i % 4) * 0.2, d + 0.008, '#8b7d65', 0, g.fine)
  }
  g.panel(0, E, y, -2.85, d + 0.012, '#6f6a50', 17, g.mid) // green at the water line
  g.rail(0.1, E - 0.1, 0.12, 1.08, -0.2, { k: 0, c: '#d5d8d6' })
}
const QUAY: P2[] = [[-118.64, 176.62], [-214.85, 151.73]]
export const RIVERSIDE: House[] = [
  { name: 'old mills', s: 26, at: [-160, 172], far: 28, h: h => (h > 6 ? 6.7 : 4.1), side: '#d3c4a8', bare: true, fit: true,
    fronts: [[[[-132.04, 179.07], [-136.85, 176.57], [-139.08, 175.9], [-142.15, 175.4], [-146.8, 175.53], [-150.28, 174.54]], mill(0.8)], [[[-150.28, 174.54], [-176.36, 167.91]], mill(1.05)], [[[-176.07, 167.03], [-179.84, 166.02], [-180.24, 167.06], [-183.01, 166.31], [-183.73, 168.46], [-188.64, 167.12], [-188.28, 164.92], [-191.13, 164.16], [-190.94, 163.19], [-195.87, 162.02]], mill(0.6)],
      [WALL, museum], [[[-152.18, 181.57], [-133.95, 186.2]], library], [[[-133.95, 186.2], [-132.04, 179.07]], libraryEnd], [[[-195.87, 162.02], [-197.76, 169.38]], mill(0.7)]],
    loose: f => { millWall(f(QUAY)); const e = f([[-122.33, 182.3], [-118.64, 176.62]]); e.panel(0, e.long, WATER_Y - 0.4, 0.05, 0.08, '#a8987c', 17); e.rail(0.1, e.long - 0.1, 0.05, 1.08, -0.2, { k: 0, c: '#d5d8d6' }) },
    roof: t => { gable(t, [[-131.6, 178.4], [-150.6, 173.6], [-152.6, 182.1], [-133.6, 186.9]], 6.7, 1.7, '#d3b27a', 4); gable(t, [[-176.4, 166.6], [-196.2, 161.4], [-198.2, 169.8], [-180.9, 174.8]], 4.1, 1.5, '#d3b27a', 2.5) } },
  { name: 'old stables', s: 26, at: [-213, 175], far: 12, h: () => 4.3, side: '#b7a78a', bare: true,
    fronts: [[[[-206.41, 184.6], [-206.99, 166.72]], stable('east')], [[[-206.99, 166.72], [-219.93, 162.99]], stable('north')], [[[-219.17, 187.12], [-206.41, 184.6]], stable('plain')]] },
]

// ---------------------------------------------------------------- the sardine

/** Outline of the head and back from the side: share of the length from the back to the mouth, height of the top, of the lower side, half width. */
const LINE: [number, number, number, number][] = [[0, -0.12, -1.2, 0.72], [0.06, 0.16, -1.4, 0.86], [0.15, 0.55, -1.5, 0.98], [0.27, 1.03, -1.5, 1.07], [0.4, 1.5, -1.5, 1.13], [0.52, 1.92, -1.5, 1.17], [0.555, 2.02, -1.5, 1.19], [0.57, 2.14, -1.5, 1.27], [0.63, 2.24, -1.45, 1.27], [0.72, 2.33, -1.25, 1.2], [0.8, 2.4, -0.85, 1.04], [0.87, 2.43, -0.25, 0.8], [0.93, 2.4, 0.45, 0.53], [0.975, 2.3, 1.1, 0.3], [1, 2.14, 1.5, 0.13]]
const LONG = 8.9, BACK_X = -184.7, MID_Z = 136.1
const shapeAt = (s: number) => { let i = 0; while (i + 2 < LINE.length && LINE[i + 1][0] < s) i++; const a = LINE[i], b = LINE[i + 1], t = Math.max(0, Math.min(1, (s - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * t) }
/** A point on the skin: s from the back to the mouth, a from the south side (0) over the top to the north side (π). out: metres above the skin. */
function skin(s: number, a: number, out = 0): [number, number, number] {
  const [top, low, wide] = shapeAt(s), c = Math.cos(a), n = Math.sin(a), e = (v: number, p: number) => Math.sign(v) * Math.abs(v) ** p
  return [BACK_X - s * LONG, WATER_Y + (top + low) / 2 + ((top - low) / 2 + out) * e(n, 0.9), MID_Z + (wide + out) * e(c, 0.8)]
}
function sardine() {
  const pos: number[] = [], col: number[] = [], r = seeded(7), base = new THREE.Color('#b0b5ab'), pale = new THREE.Color('#ced1c8'), teal = new THREE.Color('#739a96'), deep = new THREE.Color('#7f877e'), c = new THREE.Color()
  const paint = (p: number[], k: THREE.Color) => { pos.push(...p); col.push(k.r, k.g, k.b) }
  const N = 52, M = 36, tone = (s: number, a: number) => { // streaks run down the face, teal around the mouth
    const streak = Math.sin(s * 95 + Math.sin(a * 3) * 1.4) * 0.5 + Math.sin(s * 41 + 1) * 0.5; c.copy(base).lerp(streak > 0 ? pale : deep, Math.abs(streak) * (s > 0.57 ? 0.55 : 0.15)); if (s > 0.55) c.lerp(teal, Math.max(0, Math.min(0.75, (s - 0.86) * 5 + (Math.sin(s * 60) > 0.55 ? 0.35 : 0)))); return c.clone() }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const s0 = i / N, s1 = (i + 1) / N, a0 = -1.5708 + (j / M) * 6.2832, a1 = -1.5708 + ((j + 1) / M) * 6.2832, q = [[s0, a0], [s1, a0], [s1, a1], [s0, a1]]
    for (const k of [0, 2, 1, 0, 3, 2]) paint(skin(q[k][0], q[k][1]), tone(q[k][0], q[k][1]))
  }
  // Scales in rows; each one lies over the next towards the tail
  for (let row = 0; row < 15; row++) {
    const s = 0.545 - row * 0.0355, [top, low, wide] = shapeAt(s), round = Math.PI * 0.5 * (wide + (top - low) / 2), n = Math.max(5, Math.round(round / 0.4))
    for (let k = 0; k <= n; k++) {
      const a = 0.02 + ((k + (row % 2) * 0.5) / n) * 3.1, half = (3.1 / n) * 0.62, l = 0.062, hue = base.clone().lerp(r() < 0.5 ? pale : deep, r() * 0.4), under = deep.clone().lerp(base, 0.25)
      const mid = skin(s, a, 0.03), rim: [number, number, number][] = [-1, -0.72, -0.3, 0.3, 0.72, 1].map(t => skin(s - l * Math.sqrt(1 - t * t * 0.92), a + half * t, 0.085))
      for (let t = 0; t + 1 < rim.length; t++) { paint(mid, hue); paint(rim[t], hue); paint(rim[t + 1], hue); const u = [skin(s - l * 1.02, a + half * (-1 + (2 * t) / 5), 0), skin(s - l * 1.02, a + half * (-1 + (2 * (t + 1)) / 5), 0)]; paint(rim[t], under); paint(u[0], under); paint(u[1], under); paint(rim[t], under); paint(u[1], under); paint(rim[t + 1], under) }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals()
  const parts = [g], G = '#a6aca3', tube = (line: number[][], w: number, k: string) => { for (let i = 0; i + 1 < line.length; i++) parts.push(bar(line[i], line[i + 1], w, k, 6)) }
  for (const m of [0, 1]) {
    const f = (a: number) => (m ? Math.PI - a : a)
    // Edge of the gills, and a second fold before it
    tube(Array.from({ length: 13 }, (_, i) => skin(0.565 + Math.sin((i / 12) * 2.6) * 0.03, f(-0.35 + (i / 12) * 1.92), 0.02)), 0.075, '#b4b9b0'); tube(Array.from({ length: 11 }, (_, i) => skin(0.6 + Math.sin((i / 10) * 2.8) * 0.045, f(-0.2 + (i / 10) * 1.3), 0)), 0.045, G)
    tube(Array.from({ length: 9 }, (_, i) => skin(0.86 + Math.sin((i / 8) * 3.1) * 0.03, f(-0.1 + (i / 8) * 1.45), 0)), 0.05, '#86a19c'); tube(Array.from({ length: 9 }, (_, i) => skin(0.92 + Math.sin((i / 8) * 3.1) * 0.022, f(0.15 + (i / 8) * 1.25), 0)), 0.045, '#7b9a96')
    // The eye: two rings and a dome
    const a = f(0.3), e = skin(0.735, a, 0.02), o = skin(0.735, a, 0.5), way = new THREE.Vector3(o[0] - e[0], o[1] - e[1], o[2] - e[2]).normalize(), turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), way), set = (q: THREE.BufferGeometry, k: string) => parts.push(tinted(q.applyQuaternion(turn).translate(e[0], e[1], e[2]), k))
    set(new THREE.TorusGeometry(0.6, 0.075, 6, 26), '#b0b6ad'); set(new THREE.TorusGeometry(0.42, 0.06, 6, 24), '#8d958d'); set(new THREE.SphereGeometry(0.36, 14, 8).scale(1, 1, 0.42), '#b9beb4'); set(new THREE.CircleGeometry(0.58, 24).translate(0, 0, 0.02), '#7f8880')
  }
  // The open mouth: lips above, and the lower jaw a little further out
  const [mx, my, mz] = [BACK_X - LONG, WATER_Y + 1.98, MID_Z]
  parts.push(tinted(new THREE.SphereGeometry(0.2, 10, 8).scale(0.9, 0.55, 1).translate(mx + 0.1, my + 0.17, mz), '#6f938f'), tinted(new THREE.SphereGeometry(0.17, 10, 8).scale(1.5, 0.55, 1).rotateZ(-0.6).translate(mx - 0.02, my - 0.32, mz), '#a58d62'), tinted(new THREE.SphereGeometry(0.12, 8, 6).translate(mx + 0.02, my - 0.08, mz), '#2c2f2b'))
  tube(Array.from({ length: 9 }, (_, i) => skin(1 - i * 0.022, -1.5708, -0.02)), 0.09, '#a9a58c')
  parts.push(tinted(new THREE.ConeGeometry(0.2, 0.85, 6).scale(0.5, 1, 1).rotateZ(-0.5).translate(-179.9, WATER_Y + 0.22, 137.1), '#8f978f')) // the tip of the fin on its back

  // The tail: it lies in the water and turns up
  const A: P2 = [-176.1, 138], B: P2 = [-170.1, 141.7], len = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / len, uz = (B[1] - A[1]) / len
  const at = (t: number, h: number, o: number): [number, number, number] => { const b = Math.sin((t / len) * Math.PI) * 0.28; return [A[0] + ux * t - uz * (o - b), WATER_Y + h, A[1] + uz * t + ux * (o - b)] }
  const tail: number[] = [], shade: number[] = [], put = (p: number[], k: THREE.Color) => { tail.push(...p); shade.push(k.r, k.g, k.b) }, body = (t: number) => { const k = t / 5.4; return [0.1 + 0.62 * Math.sin(Math.min(1, k * 1.15) * 2.3), 0.12 + 0.36 * Math.sin(Math.min(1, k) * 2.7 + 0.2)] }
  for (let i = 0; i < 16; i++) for (let j = 0; j < 12; j++) { const p = (k: number, q: number) => { const t = (k / 16) * 5.4, a = (q / 12) * 6.2832, [h, w] = body(t); return at(t, -0.05 + Math.sin(a) * h, Math.cos(a) * w) }, k = base.clone().lerp(r() < 0.5 ? pale : deep, r() * 0.22); for (const v of [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j), p(i + 1, j + 1), p(i, j + 1)]) put(v, k) }
  for (let row = 0; row < 11; row++) for (let k = 0; k < 8; k++) {
    const t = 0.5 + row * 0.36, [h, w] = body(t), a = -0.15 + ((k + (row % 2) * 0.5) / 8) * 3.4, half = 0.27, hue = base.clone().lerp(r() < 0.5 ? pale : deep, r() * 0.4), on = (u: number, b: number, o: number) => { const [p, q] = body(Math.min(5.3, Math.max(0.05, u))); return at(u, -0.05 + Math.sin(b) * (p + o), Math.cos(b) * (q + o)) }
    if (h < 0.15 || w < 0.1) continue
    const mid = on(t, a, 0.015), rim = [-1, -0.6, 0, 0.6, 1].map(v => on(t + 0.42 * Math.sqrt(1 - v * v * 0.9), a + half * v, 0.05)); for (let v = 0; v + 1 < rim.length; v++) { put(mid, hue); put(rim[v + 1], hue); put(rim[v], hue) }
  }
  const ribs = 13, edge = (k: number): P2 => { const v = k / ribs, up = v * 3.1 - 0.35; return [6.35 + Math.abs(v - 0.28) * 0.95 + (k % 2 ? 0.1 : 0), up] }, root = (k: number): P2 => [3.5 + (k / ribs) * 1.05, -0.15 + (k / ribs) * 0.85]
  for (let k = 0; k < ribs; k++) for (const o of [-1, 1]) { // a fan of ribs, thick at the root
    const [t0, h0] = root(k), [t1, h1] = root(k + 1), [t2, h2] = edge(k + 1), [t3, h3] = edge(k), w = (o * (k % 2 ? 0.13 : 0.18)), hue = base.clone().lerp(k % 2 ? deep : pale, 0.35), q = [at(t0, h0, w), at(t1, h1, w), at(t2, h2, o * 0.035), at(t3, h3, o * 0.035)]
    for (const v of o > 0 ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]]) put(v, hue)
  }
  { const [t0, h0] = root(ribs), [t1, h1] = edge(ribs); parts.push(bar(at(t0, h0, 0), at(t1, h1, 0), 0.1, '#b4b9b0', 7)) }
  const fin = new THREE.BufferGeometry(); fin.setAttribute('position', new THREE.Float32BufferAttribute(tail, 3)); fin.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3)); fin.computeVertexNormals(); parts.push(fin)
  const edgeOf = (f: (t: number) => number, n: number): P2[] => [...Array.from({ length: n + 1 }, (_, i): P2 => { const t = (i / n) * 6.3, q = at(t, 0, f(t)); return [q[0], q[2]] }), ...Array.from({ length: n + 1 }, (_, i): P2 => { const t = (1 - i / n) * 6.3, q = at(t, 0, -f(t)); return [q[0], q[2]] })]
  return { parts, mouth: [mx - 0.05, my + 0.02, mz] as const, head: [...Array.from({ length: 10 }, (_, i): P2 => { const p = skin((i / 9) * 0.96, 0); return [p[0], p[2]] }), ...Array.from({ length: 10 }, (_, i): P2 => { const p = skin((1 - i / 9) * 0.96, Math.PI); return [p[0], p[2]] })], tail: edgeOf(t => 0.45 - Math.abs(t - 3) * 0.06, 6) }
}

export class River {
  readonly group = new THREE.Group()
  readonly quay: Quay
  private jets = new Jets()
  private stream: THREE.Mesh
  private foam: THREE.ShaderMaterial
  private afloat: THREE.Mesh
  constructor(world: Collision) {
    const hard: THREE.BufferGeometry[] = [], loose: THREE.BufferGeometry[] = [], flat = (g: THREE.BufferGeometry) => { const q = g.index ? g.toNonIndexed() : g; if (q.getAttribute('uv')) q.deleteAttribute('uv'); return q }
    const place = (to: THREE.BufferGeometry[], g: THREE.BufferGeometry[], x: number, y: number, z: number, a: number) => { to.push(join(g.map(flat)).applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z))) }
    this.quay = new Quay(world, hard, loose)
    for (const m of POTS) { const [x, z, dx, dz] = before(m); world.addRoom([[-0.55, 0.55], [0.55, 0.55], [0.55, 1.15], [-0.55, 1.15]].flatMap(([u, v]) => [x + dx * u - dz * v, z + dz * u + dx * v]), 0.52) }

    const fish = sardine(); hard.push(...fish.parts.map(flat)); world.addIsland(fish.head.flat(), -0.8); world.addIsland(fish.tail.flat(), -0.8)
    const [mx, my, mz] = fish.mouth
    this.stream = this.jets.streams([0, 1, 2, 3].map(i => ({ x: mx, y: my, z: mz + (i - 1.5) * 0.03, vx: -7.3 - i * 0.12, vy: 3.5 + i * 0.05, vz: (i - 1.5) * 0.06, end: WATER_Y, wide: 0.05, more: 0.13 })), 18)
    const fall = (3.5 + Math.sqrt(3.5 * 3.5 + 19.62 * (my - WATER_Y))) / 9.81
    this.foam = new THREE.ShaderMaterial({ // white water where the stream falls, with rings around it
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), flow: seconds, night: dark.night }, fog: true, transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 vAt;\n#include <fog_pars_vertex>\nvoid main(){ vAt = uv * 2.0 - 1.0; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: `uniform float flow, night; varying vec2 vAt;
        #include <common>
        #include <fog_pars_fragment>
        ${NOISE}
        void main(){ float r = length(vAt), n = noise(vAt * 7.0 + flow * vec2(1.4, -1.1)) * 0.6 + noise(vAt * 17.0 - flow * 2.6) * 0.4;
          float a = smoothstep(0.42, 0.05, r) * smoothstep(0.25, 0.6, n) + 0.22 * smoothstep(0.75, 1.0, sin(r * 26.0 - flow * 7.0)) * (1.0 - smoothstep(0.35, 1.0, r));
          if (a < 0.02) discard;
          gl_FragColor = vec4(vec3(0.86, 0.89, 0.87) * (1.0 - night * 0.72), a * 0.85);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    })
    const splash = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 5.5).rotateX(-Math.PI / 2).translate(mx - 7.5 * fall, WATER_Y + 0.03, mz), this.foam)

    // Mounds of earth below the trees that stand in the water
    for (const [x, z, w] of [[-216, 108.6, 2.3], [-142.5, 125.4, 2], [-101.2, 182, 1.8]]) hard.push(flat(tinted(new THREE.SphereGeometry(1, 14, 8).scale(w, 0.55, w * 0.8).translate(x, WATER_Y - 0.1, z), '#6b5f48')))
    // Boxes with geraniums on the railing of the mills
    {
      const [b, a] = QUAY, l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = -Math.atan2(b[1] - a[1], b[0] - a[0]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, n = Math.floor(l / 1.5), r = seeded(88)
      for (let i = 0; i < n; i++) { const s = 0.8 + i * 1.5, g: THREE.BufferGeometry[] = [box(0.8, 0.2, 0.2, 0, 1.05, 0, '#b5714c')]; for (let k = 0; k < 5; k++) g.push(tinted(new THREE.OctahedronGeometry(0.15 + r() * 0.05, 0).scale(1.1, 0.75, 1).translate(-0.32 + k * 0.16, 1.22 + (k % 2) * 0.05, (r() - 0.5) * 0.12), ['#c22340', '#4f7a3a', '#d23a5a', '#c22340', '#b81f3c'][k])); place(hard, g, a[0] + dx * s - dz * 0.2, 0, a[1] + dz * s + dx * 0.2, t) }
      world.addRail([a[0] - dz * 0.2, a[1] + dx * 0.2, b[0] - dz * 0.2, b[1] + dx * 0.2], 1); world.addRail([b[0] - dz * 0.2, b[1] + dx * 0.2, -122.5, 182.1], 1)
    }
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), stoneMesh = new THREE.Mesh(join(hard), mat); this.afloat = new THREE.Mesh(join(loose), mat)
    for (const m of [stoneMesh, this.afloat]) { m.castShadow = m.receiveShadow = true }
    stoneMesh.matrixAutoUpdate = splash.matrixAutoUpdate = false
    this.group.add(stoneMesh, this.afloat, this.stream, splash)
  }
  draw(eye: THREE.Vector3, time: number) {
    seconds.value = time % 3600
    const d = Math.hypot(eye.x + 165, eye.z - 140); this.group.visible = d < 520; if (!this.group.visible) return
    this.stream.visible = d < 300; this.jets.step(time); this.afloat.position.y = Math.sin(time * 0.9) * 0.025
  }
}
