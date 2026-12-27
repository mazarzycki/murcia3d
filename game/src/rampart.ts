import * as THREE from 'three'
import { Carver, type P2, type P3 } from './carver'
import type { City } from './city'
import type { Collision, Vec } from './collision'
import { plaster } from './masonry'
import { PILLARS } from './veronicas'

/**
 * The open pit beside the market: a tower and a long piece of the wall of the 11th to 13th century, found in 1985 when the convent of
 * Verónicas was pulled down. The outline comes from OpenStreetMap; heights and shapes were measured and described on photographs.
 * The floor lies three metres below the street. You look into it over a railing, you cannot walk in. See FACTS.md.
 */
/** Corners of the hole in the ground, the same as PIT in mapbuilder/plano.py. */
const PIT: P2[] = [[-484, 3.45], [-477.35, -8.75], [-457.75, 2.9], [-446.6, 8.55], [-452.25, 20.8]]
/** x runs along the old wall to the east, z towards the market. */
const X0 = -477.7, Z0 = -9.4, TURN = -0.5404, C = Math.cos(TURN), S = Math.sin(TURN), DEEP = -3
const world_ = (x: number, z: number): P2 => [X0 + x * C + z * S, Z0 - x * S + z * C], local = ([x, z]: P2): P2 => [(x - X0) * C - (z - Z0) * S, (x - X0) * S + (z - Z0) * C]
const OCHRE = ['#bda58b', '#bba389', '#bfa78d', '#b9a087', '#bca48a'], ROSE = '#d3b19e', STONES = ['#ac9c8a', '#b1a18f', '#a69684', '#b6a694', '#a29180'], STEEL = '#8e9599', CONCRETE = '#c0bbb0'
/** Black posts along the kerb in front of the market. */
const POSTS: P2[] = [[-453.9, 41.1], [-452.75, 39.6], [-451.7, 38], [-450.85, 36.3], [-450.25, 34.5], [-449.9, 32.7]]

/** The pit is an obstacle, palms stand in it, and there are trees again in front of the grey house. Only in the real city. */
export function addRampart(city: City) {
  if (city.sample) return false
  city.buildings.push({ h: 2.4, s: -2, r: [PIT.flat()], e: Array(PIT.length).fill(-1) })
  const own = (city.planted ??= [])
  for (const [x, z, kind, size, tall] of [[9.5, 3.4, 17, 0.34, 0.5], [15.5, 3.5, 17, 0.42, 0.45], [22.5, 3.4, 3, 0.3, 0.55]]) { const [a, b] = world_(x, z); own.push(a, b, kind, size, tall, DEEP) }
  for (const [x, z, s] of [[-437.9, 32.4, 0.78], [-428.2, 37.3, 0.72]]) own.push(x, z, 0, s, 1.1, 0)
  return true
}

const dice = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
/** Old masonry: a block whose sides and top are uneven. top: height of the upper edge along x. */
function rough(c: Carver, x0: number, x1: number, z0: number, z1: number, y0: number, top: (x: number) => number, colours: string[], bump = 0.07, step = 0.55, seed = 1) {
  const n = Math.max(1, Math.round((x1 - x0) / step)), high = Math.max(...Array.from({ length: n + 1 }, (_, i) => top(x0 + ((x1 - x0) * i) / n))), m = Math.max(1, Math.round((high - y0) / step)), w = Math.max(1, Math.round((z1 - z0) / step))
  const y = (x: number, j: number) => { const t = top(x); return y0 + ((t - y0) * j) / m }, off = (i: number, j: number, k: number) => (dice(i * 7.3 + j * 31.7 + k * 113 + seed) - 0.5) * 2 * bump
  const side = (z: number, out: 1 | -1, k: number) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = (a: number, b: number): P3 => { const x = x0 + ((x1 - x0) * a) / n; return [x + (a && a < n ? off(a, b, 5) : 0), y(x, b) + (b === m ? off(a, 3, 9) : 0), z + out * off(a, b, k)] }; c.colour = colours[Math.floor(dice(i * 3.1 + j * 17.9 + k + seed) * colours.length)]; if (out > 0) c.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)); else c.quad(p(i + 1, j), p(i, j), p(i, j + 1), p(i + 1, j + 1)) } }
  side(z1, 1, 1); side(z0, -1, 2)
  for (const [x, out, k] of [[x0, -1, 0], [x1, 1, n]] as const) for (let i = 0; i < w; i++) for (let j = 0; j < m; j++) { const p = (a: number, b: number): P3 => { const edge = a === 0 ? -off(k, b, 2) : a === w ? off(k, b, 1) : 0; return [x, y(x, b) + (b === m ? off(k, 3, 9) : 0), z0 + ((z1 - z0) * a) / w + edge] }; c.colour = colours[Math.floor(dice(i * 5.1 + j * 13.9 + k * 3 + seed) * colours.length)]; if (out > 0) c.quad(p(i + 1, j), p(i, j), p(i, j + 1), p(i + 1, j + 1)); else c.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)) }
  for (let i = 0; i < n; i++) for (let q = 0; q < w; q++) { const p = (a: number, b: number): P3 => { const x = x0 + ((x1 - x0) * a) / n, rim = b === 0 || b === w; return [x + (a && a < n && rim ? off(a, m, 5) : 0), top(x) + off(a, 3, 9) + (rim ? 0 : off(a, b, 21) * 2), z0 + ((z1 - z0) * b) / w + (b === 0 ? -off(a, m, 2) : b === w ? off(a, m, 1) : 0)] }; c.colour = colours[Math.floor(dice(i * 11.1 + q * 3.7 + seed) * colours.length)]; c.quad(p(i, q + 1), p(i + 1, q + 1), p(i + 1, q), p(i, q)) }
}

export class Rampart {
  readonly group = new THREE.Group()
  private fine: THREE.Mesh
  constructor(world: Collision) {
    const c = new Carver(), f = new Carver(); c.blocks = f.blocks = 0
    c.at(X0, Z0, TURN); f.at(X0, Z0, TURN)
    // Floor: red tiles between the walls, white gravel along them, and a ramp that comes down from the east
    const ring = PIT.map(local); c.colour = '#b8a88f'; c.floor(ring, DEEP)
    for (let i = 0; i < 37; i++) for (let j = 0; j < 8; j++) { c.colour = ['#b0714f', '#a86848', '#b97c58', '#a4684c'][Math.floor(dice(i * 3.3 + j * 7.7) * 4)]; c.quad([6.3 + i * 0.66, DEEP + 0.03, 3.2 + j * 0.66], [6.3 + i * 0.66, DEEP + 0.03, 2.56 + j * 0.66], [6.94 + i * 0.66, DEEP + 0.03, 2.56 + j * 0.66], [6.94 + i * 0.66, DEEP + 0.03, 3.2 + j * 0.66]) }
    c.colour = '#dcdbd6'; c.quad([5.9, DEEP + 0.02, 2.62], [31, DEEP + 0.02, 2.62], [31, DEEP + 0.02, 2.2], [5.9, DEEP + 0.02, 2.2]); c.quad([3, DEEP + 0.02, 11.4], [33.5, DEEP + 0.02, 11.4], [33.5, DEEP + 0.02, 9.7], [3, DEEP + 0.02, 9.7])
    c.colour = '#b7b1a4'; c.quad([5, DEEP + 0.05, 12.9], [34, -0.4, 12.9], [34, -0.4, 11.4], [5, DEEP + 0.05, 11.4]); c.colour = '#a8a294'; c.quad([5, DEEP, 11.4], [34, DEEP, 11.4], [34, -0.4, 11.4], [5, DEEP + 0.05, 11.4])
    // Walls that hold the street, with a kerb on top
    ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n: P2 = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; c.colour = CONCRETE; c.quad([p[0], DEEP, p[1]], [q[0], DEEP, q[1]], [q[0], 0.1, q[1]], [p[0], 0.1, p[1]]); if (i) { const o = (r: P2, d: number): P3 => [r[0] + n[0] * d, 0.1, r[1] + n[1] * d]; c.quad(o(p, 0), o(q, 0), o(q, 0.24), o(p, 0.24)); c.quad(o(p, 0.24), o(q, 0.24), [o(q, 0.24)[0], -0.02, o(q, 0.24)[2]], [o(p, 0.24)[0], -0.02, o(p, 0.24)[2]]) } })
    // The great wall: old stones and bricks below, pressed earth in bands above, broken off in steps at its eastern end
    const E = 22; rough(c, 5.6, E + 1, 0.62, 2.2, DEEP, () => 0.55, STONES, 0.05, 0.5, 3)
    for (let k = 0; k < 9; k++) { f.colour = '#b58f76'; f.box(6, E, -0.9 + k * 0.17, -0.82 + k * 0.17, 2.2, 2.27) }
    for (let k = 0; k < 5; k++) { const y = 0.55 + k * 1.02, e = E - Math.max(0, k - 2) * 1.5; c.colour = k % 2 ? ROSE : '#c8a491'; c.box(5.6, e, y, y + 1.02, 0.7, 2.12); f.colour = '#8a6f60'; f.box(5.6, e, y - 0.015, y + 0.02, 2.12, 2.135); for (let x = 6.1; x < e - 0.2; x += 0.62) { f.colour = '#6e5546'; f.box(x - 0.045, x + 0.045, y - 0.05, y + 0.03, 2.12, 2.26); f.box(x - 0.045, x + 0.045, y - 0.05, y + 0.03, 0.56, 0.7) } }
    c.colour = '#cbb39d'; c.box(5.6, E - 3, 5.65, 6, 0.66, 2.16)
    for (const [a, b, h, s] of [[E - 3, E - 1.5, 5.2, 11], [E - 1.5, E, 4.2, 12], [E, E + 1.3, 3, 13], [E + 1.3, E + 2.8, 2, 14], [E + 2.8, E + 4.6, 1.1, 15]]) rough(c, a, b, 0.66, 2.16, s > 12 ? DEEP : 2, x => h - (x - a) * 0.35, OCHRE, 0.09, 0.42, s)
    // The tower that leans on the church
    rough(c, 0.85, 5.6, 0.4, 6.1, DEEP, () => 7.35, OCHRE, 0.05, 0.6, 5); rough(c, 0.7, 5.75, 0.3, 6.25, DEEP, () => DEEP + 0.8, STONES, 0.05, 0.6, 8); c.colour = '#cdbba2'; c.box(0.83, 5.63, 7.35, 8.55, 0.36, 6.14); c.colour = '#bfab90'; c.box(0.8, 5.68, 8.5, 8.68, 0.32, 6.2)
    f.colour = '#2a231d'; f.box(2.9, 3.2, 6.3, 6.95, 6.05, 6.17); f.box(4.6, 5.4, 5.95, 7.3, 6.05, 6.165); f.box(5.55, 5.66, 5.9, 7.25, 4.2, 5.1); f.colour = '#8a5a42'; f.box(4.5, 5.5, 7.3, 7.42, 6.05, 6.19)
    for (let j = 0; j < 9; j++) for (let i = 0; i < 8; i++) { const x = 1.2 + i * 0.58 + (j % 2) * 0.2, y = -1.8 + j * 0.9; if (x > 5.3 || dice(i * 9 + j * 5) < 0.3) continue; f.colour = '#4b3d32'; f.box(x - 0.055, x + 0.055, y, y + 0.1, 6.02, 6.19) }
    // The lower wall in front of the great one, and what is left of a gate in the east
    rough(c, 6.4, 33.5, 8.15, 9.75, DEEP, x => -1.05 + Math.sin(x * 0.7) * 0.12 + Math.sin(x * 2.3) * 0.08 - (x > 30 ? 0.5 : 0), STONES, 0.1, 0.55, 21); rough(c, 28.6, 33.2, 5.9, 8.2, DEEP, x => -0.7 - Math.abs(x - 30.5) * 0.18, STONES, 0.12, 0.5, 33); rough(c, 2.4, 4.4, 8.4, 10.2, DEEP, () => -1.9, STONES, 0.1, 0.5, 41)
    // A wooden deck at the height of the street
    const [d0, d1, dz] = [27, 35.6, 5.5]; for (let i = 0; i < 22; i++) { const a = d0 + ((d1 - d0) * i) / 22; c.colour = ['#a08a70', '#94806a', '#a99478'][i % 3]; c.box(a + 0.01, a + (d1 - d0) / 22 - 0.01, -0.12, 0.02, 0.2 - (a - d0) * 0.02, dz) }
    for (let i = 0; i < 30; i++) { const a = d0 + ((d1 - d0) * i) / 30; f.colour = ['#8b7761', '#7d6b57', '#94806a'][i % 3]; f.box(a + 0.01, a + (d1 - d0) / 30 - 0.01, -1.3, -0.1, dz, dz + 0.05) } for (let i = 0; i < 16; i++) { const a = 0.5 + (i * (dz - 0.5)) / 16; f.colour = ['#8b7761', '#7d6b57'][i % 2]; f.box(d0 - 0.05, d0, -1.3, -0.1, a + 0.01, a + 0.3) }
    // Pots for the palms
    for (const x of [9.5, 15.5, 22.5]) { c.colour = '#d8cba9'; c.lathe(x, DEEP, 3.45, [[0.34, 0], [0.42, 0.55], [0.46, 0.58], [0.44, 0.66], [0.3, 0.66]], 10) }
    // Railings: round posts, a handrail and four thin bars
    const rail = (p: P2, q: P2, y0 = 0.08, y1 = y0) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 1.7)), at = (t: number, h: number): P3 => [p[0] + (q[0] - p[0]) * t, y0 + (y1 - y0) * t + h, p[1] + (q[1] - p[1]) * t]; c.colour = STEEL; for (let i = 0; i <= n; i++) c.bar([at(i / n, 0), at(i / n, 1.02)], () => 0.028, 5); c.bar([at(0, 1.04), at(1, 1.04)], () => 0.036, 6); f.colour = STEEL; for (const h of [0.2, 0.42, 0.64, 0.86]) f.bar([at(0, h), at(1, h)], () => 0.012, 4) }
    const inset = ring.map((p, i): P2 => { const m = [18, 6.5], l = Math.hypot(m[0] - p[0], m[1] - p[1]); return i ? [p[0] + ((m[0] - p[0]) / l) * 0.12, p[1] + ((m[1] - p[1]) / l) * 0.12] : p })
    rail([ring[0][0] + 0.3, ring[0][1] - 0.1], inset[4]); rail(inset[4], inset[3]); rail(inset[3], [E + 4.9, 0.3]); rail([d0, 0.4], [d0, dz], 0.02); rail([d0, dz], [d1, dz], 0.02); rail([d1, dz], [d1, 0.2], 0.02); rail([5.2, 11.45], [33.8, 11.45], DEEP + 0.05, -0.4)
    for (const p of PILLARS) world.addRoom(p.flat(), 2.4)
    // Posts in front of the market
    for (const [x, z] of POSTS) { c.at(x, z, 0); c.colour = '#2a2c2e'; c.lathe(0, 0, 0, [[0.14, 0], [0.14, 0.08], [0.115, 0.12], [0.115, 0.62], [0.14, 0.66], [0.13, 0.78], [0.06, 0.86], [0, 0.87]], 10); world.addPost(x, z, 0.14) }

    const mat = plaster(0.16), body = new THREE.Mesh(c.geometry(), mat); this.fine = new THREE.Mesh(f.geometry(), mat)
    body.castShadow = body.receiveShadow = this.fine.receiveShadow = true
    this.group.add(body, this.fine)
  }
  draw(eye: Vec) { const d = Math.hypot(eye.x + 465, eye.z - 6); this.group.visible = d < 480; this.fine.visible = d < 130 }
}
