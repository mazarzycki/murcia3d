import * as THREE from 'three'
import type { City, Ring } from './city'
import { WATER_Y } from './collision'
import { LEVEL } from './seda'
import { isCathedral } from './cathedral'
import { drawHall, hallOf } from './condomina'
import { drawFronts, heightOf, lookOf, SPLIT } from './granvia'
import { drawHouse } from './oldtown'
import { DEEP, LAWN, RAISED } from './places'
import { hipRoof } from './roofs'
import { frontOf } from './shopList'
import { L } from './textures'
import { wearDown, type Traces } from './wear'

/** Builds the 3D shapes for one square piece of the city. Runs in a worker, so it must not touch the page. */
export const TILE = 200
export const NEAR = 100
const BASE = 4, FLOOR = 3.1
const WARM = ['#f1e2c2', '#e8c9a0', '#efd6c2', '#dbae90', '#f5ecda', '#e6d0aa', '#d49c86', '#ecd09a', '#e9dac6', '#dcb5aa']
const MODERN = ['#f1ece2', '#e3d8c6', '#d9cbb4', '#cda288', '#bd8068', '#e9dfcd', '#cfc6ba']
const BRICK = ['#b57a60', '#c08a6a', '#a86d56', '#c79c7c']
const ROOFS = ['#bd8064', '#c6937a', '#b09a88', '#c1b1a0']
const CLAY = ['#c4805c', '#cf8f68', '#b8734f', '#c99a78']
const AWNINGS = ['#2f6b4f', '#8e2f22', '#c98a2e', '#2f5575', '#e8dcc2', '#7b3b52']
const GROUND = { road: '#878688', path: '#b9ae9e', park: '#8fab66', pave: '#aca69f', water: '#4f8a83', lot: '#929194', tram: '#93a673', field: '#b3a07c', slab: '#a3a4a6', pool: '#a3a4a6' }
const GROUND_LAYER = { road: L.asphalt, path: L.paving, park: L.grass, pave: L.paving, water: L.plain, lot: L.asphalt, tram: L.grass, field: L.grass, slab: L.paving, pool: L.paving }

/** The stones of the squares in the old town: colour, texture, and metres of one picture along and across. */
const STONES: Record<string, [colour: string, layer: number, along?: number, across?: number]> = {
  setts: ['#8c8a86', L.setts, 4, 4], planks: ['#d5cab4', L.planks, 3.6, 3.6], granite: ['#9a9996', L.paving], slate: ['#918f8b', L.paving], pebble: ['#e6dcc8', L.setts, 1.5, 1.5], dark: ['#6e6d6b', L.setts, 1.5, 1.5], red: ['#9a7466', L.asphalt], scroll: ['#c6bba6', L.scroll, 4.4, 2.2], drain: ['#5a5248', L.asphalt], under: ['#77746e', L.plain],
  pavers: ['#aaa59d', L.paving, 3, 3], slabs: ['#b3b3b1', L.slabs, 4.8, 4.8], marble: ['#e2dfd7', L.paving, 3, 3], soil: ['#6b5540', L.asphalt],
  walk: ['#a7acad', L.paving, 4.2, 3], sand: ['#d3bd93', L.asphalt, 5, 5], bed: ['#76675a', L.asphalt, 2.2, 2.2], rubber: ['#d3aa98', L.plain], edging: ['#cbbfa8', L.plain],
  light: ['#a19e97', L.paving, 4.4, 3], field: ['#87776d', L.paving, 2.6, 2.6], rose: ['#a88a80', L.paving, 5, 5], clay: ['#a17a6b', L.paving, 1.7, 1.7],
  rubble: ['#b7b7b3', L.rubble], ochre: ['#c4a277', L.asphalt, 5, 5], dug: ['#c9b391', L.asphalt, 7, 7],
  redonda: ['#b4bac1', L.slabs, 4.8, 4.8], tiles: ['#c7b68f', L.paving, 1.6, 1.6], cycle: ['#a9a69c', L.asphalt, 6, 6], rosy: ['#c09a8c', L.paving, 2, 2], lawn: ['#8fab66', L.grass],
  deck: ['#cdbfa6', L.paving, 3, 3], deckgrey: ['#9f9b94', L.paving, 3, 3], deckred: ['#b48e7c', L.paving, 3, 3], deckslate: ['#8a9094', L.slabs, 4.4, 4.4], deckpale: ['#e2ddd0', L.paving, 3, 3], plano: ['#c9b69b', L.paving, 3, 3], play: ['#5d8656', L.asphalt, 6, 6],
  avenue: ['#b3b4b1', L.paving, 4.6, 4.6], guide: ['#a99c7f', L.paving, 0.8, 0.8], lane: ['#969a9d', L.paving, 4.6, 4.6],
}

export interface Arrays { pos: Float32Array; nor: Int8Array; col: Uint8Array; sur: Float32Array; idx: Uint16Array | Uint32Array }
/** Copies of one shape: 16 numbers for the place of each, 3 for its colour. */
export interface Many { x: number; z: number; m: Float32Array; c: Float32Array | null }
/** buildings and streets can be reached, far and rest are only looked at. around: streets of the neighbours, for the kerbs. */
export interface ChunkData { key: string; buildings: City['buildings']; far: City['buildings']; streets: Ring[][]; /** Streets without kerbs. */ level: Ring[][]; around: Ring[][]; ground: City['surfaces']; roads: City['roads']; area: Ring; bays: number[]; x: number; z: number }
export interface Chunk { key: string; body: Arrays | null; water: Arrays | null; lines: Arrays | null; wear: Traces | null; shade: { pos: Float32Array; col: Float32Array } | null; spill: { pos: Float32Array; sur: Float32Array } | null; balconies: Many[]; awnings: Many[]; tops: Many[]; rails: Arrays | null; fine: { x: number; z: number; r: number; a: Arrays }[] }

const channel = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 255)

export class Batch {
  pos: number[] = []
  // Pack these as we build. Otherwise a busy tile holds millions of JS numbers
  // alongside the final buffers. Keep positions unrounded for collision cuts.
  private nor = new Int8Array(0)
  private col = new Uint8Array(0)
  private sur = new Float32Array(0)
  idx: number[] = []
  get count() { return this.pos.length / 3 }
  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, c: THREE.Color, u: number, v: number, layer: number, dim = 1) {
    const i = this.pos.length
    if (i === this.nor.length) {
      const n = Math.max(768, i * 2)
      const nor = new Int8Array(n), col = new Uint8Array(n), sur = new Float32Array(n)
      nor.set(this.nor); col.set(this.col); sur.set(this.sur)
      this.nor = nor; this.col = col; this.sur = sur
    }
    this.pos.push(x, y, z)
    this.nor[i] = Math.round(nx * 127); this.nor[i + 1] = Math.round(ny * 127); this.nor[i + 2] = Math.round(nz * 127)
    this.col[i] = channel(c.r * dim); this.col[i + 1] = channel(c.g * dim); this.col[i + 2] = channel(c.b * dim)
    this.sur[i] = u; this.sur[i + 1] = v; this.sur[i + 2] = layer
  }
  /** both: seen from either side. */
  quad(p: number[][], n: number[], c: THREE.Color, layer = 0, both = false) {
    const i = this.count
    for (const q of p) this.vert(q[0], q[1], q[2], n[0], n[1], n[2], c, 0.1, 0.1, layer)
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
    if (both) this.idx.push(i, i + 2, i + 1, i, i + 3, i + 2)
  }
  wall(ax: number, az: number, bx: number, bz: number, y0: number, y1: number, c: THREE.Color, layer: number, u: number, v: number, dim = 1, u0 = 0) {
    const len = Math.hypot(bx - ax, bz - az)
    if (len < 0.05 || y1 - y0 < 0.05) return
    const nx = -(bz - az) / len, nz = (bx - ax) / len, n = this.count
    this.vert(ax, y0, az, nx, 0, nz, c, u0, 0, layer, dim); this.vert(bx, y0, bz, nx, 0, nz, c, u0 + u, 0, layer, dim)
    this.vert(bx, y1, bz, nx, 0, nz, c, u0 + u, v, layer); this.vert(ax, y1, az, nx, 0, nz, c, u0, v, layer)
    this.idx.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  flat(rings: Ring[], y: number, c: THREE.Color, layer: number, down = false, uv = (x: number, z: number) => [x / 4, z / 4]) {
    const pts = rings.map(r => {
      const out: THREE.Vector2[] = []
      for (let i = 0; i < r.length; i += 2) out.push(new THREE.Vector2(r[i], r[i + 1]))
      return out
    })
    const n = this.count, all = pts.flat()
    for (const p of all) { const [u, v] = uv(p.x, p.y); this.vert(p.x, y, p.y, 0, down ? -1 : 1, 0, c, u, v, layer) }
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(pts[0], pts.slice(1))) {
      const a = all[i], b = all[j], d = all[k]
      const up = (b.y - a.y) * (d.x - a.x) - (b.x - a.x) * (d.y - a.y) > 0 !== down
      this.idx.push(n + i, n + (up ? j : k), n + (up ? k : j))
    }
  }
  get arrays(): Arrays | null {
    if (!this.count) return null
    const n = this.pos.length
    // Index 65535 is reserved for primitive restart in WebGL 2.
    const idx = this.count <= 65535 ? new Uint16Array(this.idx) : new Uint32Array(this.idx)
    return { pos: new Float32Array(this.pos), nor: this.nor.slice(0, n), col: this.col.slice(0, n), sur: this.sur.slice(0, n), idx }
  }
}

/** The middle of a flat roof, how much room there is, and which way the building faces. */
function roofSpot(rings: Ring[]) {
  const r = rings[0]
  let x = 0, z = 0, area = 0, long = 0, a = 0
  for (let i = 0; i < r.length; i += 2) {
    const j = (i + 2) % r.length, c = r[i] * r[j + 1] - r[j] * r[i + 1], len = Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1])
    area += c; x += (r[i] + r[j]) * c; z += (r[i + 1] + r[j + 1]) * c
    if (len > long) { long = len; a = -Math.atan2(r[j + 1] - r[i + 1], r[j] - r[i]) }
  }
  if (Math.abs(area) < 24) return null
  x /= 3 * area; z /= 3 * area
  let inside = false, room = Infinity
  for (const q of rings) for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) {
    if (q[i + 1] > z !== q[j + 1] > z && x < ((q[j] - q[i]) * (z - q[i + 1])) / (q[j + 1] - q[i + 1]) + q[i]) inside = !inside
    const dx = q[j] - q[i], dz = q[j + 1] - q[i + 1], k = Math.max(0, Math.min(1, ((x - q[i]) * dx + (z - q[i + 1]) * dz) / (dx * dx + dz * dz || 1)))
    room = Math.min(room, Math.hypot(x - q[i] - dx * k, z - q[i + 1] - dz * k))
  }
  return inside ? { x, z, a, room } : null
}
/** Cuts the city into pieces of TILE metres. */
export function partition(city: City, bays: number[]) {
  const all = new Map<string, ChunkData>()
  const at = (x: number, z: number) => {
    const i = Math.floor(x / TILE), j = Math.floor(z / TILE), key = `${i},${j}`
    let c = all.get(key)
    if (!c) all.set(key, (c = { key, buildings: [], far: [], streets: [], level: [], around: [], ground: [], roads: [], area: city.area, bays: [], x: i * TILE, z: j * TILE }))
    return c
  }
  const middle = (r: Ring) => {
    let x = 0, z = 0
    for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1] }
    return at((x * 2) / r.length, (z * 2) / r.length)
  }
  for (const b of city.buildings) if (b.s !== -2) middle(b.r[0]).buildings.push(b)
  for (const b of city.outer.buildings) middle(b.r[0]).far.push(b)
  for (const s of city.surfaces) { const c = middle(s.r[0]); c.ground.push(s); if (s.k === 'road') (s.m ? c.level : c.streets).push(s.r) }
  for (const s of city.outer.surfaces) middle(s.r[0]).ground.push(s)
  for (const c of [...all.values()]) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) { const o = all.get(`${c.x / TILE + a},${c.z / TILE + b}`); if (o) c.around.push(...o.streets, ...o.level) }
  for (const r of city.roads) {
    const seen = new Set<ChunkData>()
    for (let i = 0; i + 3 < r.p.length; i += 2) {
      const [ax, az, bx, bz] = r.p.slice(i, i + 4), n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 90))
      for (let k = 0; k <= n; k++) seen.add(at(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n))
    }
    for (const c of seen) c.roads.push(r)
  }
  for (let i = 0; i < bays.length; i += 3) at(bays[i], bays[i + 1]).bays.push(...bays.slice(i, i + 3))
  return all
}

/** Is this short line on the border of the playable area? */
function onEdge(area: Ring, x: number, z: number) {
  for (let i = 0; i < area.length; i += 2) {
    const ax = area[i], az = area[i + 1], dx = area[(i + 2) % area.length] - ax, dz = area[(i + 3) % area.length] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
    if (Math.hypot(x - ax - dx * t, z - az - dz * t) < 0.3) return true
  }
  return false
}

export function buildChunk(o: ChunkData): Chunk {
  const t = new Batch(), tint = new THREE.Color(), turn = new THREE.Quaternion(), upAxis = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4()
  type Pile = Map<string, { m: number[]; c: number[] }>
  const spill: number[] = [], spilled: number[] = [] // light from shop windows on the pavement
  const balconies: Pile = new Map(), awnings: Pile = new Map(), tops = Array.from({ length: 5 }, () => ({ m: [] as number[], c: [] as number[] }))
  const put = (p: Pile, x: number, z: number, m: THREE.Matrix4, c?: THREE.Color) => {
    const key = `${Math.floor(x / NEAR)},${Math.floor(z / NEAR)}`
    let l = p.get(key)
    if (!l) p.set(key, (l = { m: [], c: [] }))
    l.m.push(...m.elements)
    if (c) l.c.push(c.r, c.g, c.b)
  }

  const rails = new Batch(), fine = new Map<string, [mid: Batch, fine: Batch]>()
  for (const real of [...o.buildings, ...o.far]) {
    if (real.s === -2 || isCathedral(real)) continue // these have their own models
    const own = lookOf(real), b = own?.tall ? { ...real, h: heightOf(real, own), e: real.e.map(k => (k > 0 ? k * own.tall! : k)) } : real
    const stone = b.s < 0, shed = b.s === -3, seed = Math.max(0, b.s)
    // Tall blocks are mostly modern, low houses mostly traditional.
    const look = stone ? 'stone' : b.h > 20 ? ['modern', 'modern', 'brick', 'small', 'office', 'bay'][seed % 6] : ['classic', 'ornate', 'classic', 'small', 'bay', 'brick', 'modern'][seed % 7]
    const set = look === 'brick' ? BRICK : look === 'modern' || look === 'office' ? MODERN : WARM
    const wall = new THREE.Color(b.side ? b.side : own ? own.wall.c : shed ? '#dfdcd4' : stone ? '#e4d0a6' : set[(seed >> 2) % set.length]), layer = L[look as keyof typeof L]
    const pitched = stone || own || b.bare ? null : hipRoof(b)
    const top = b.h + (stone ? 0 : pitched ? 0.12 : 0.7)
    let e = 0
    /** One piece of wall for each shop. Its number is part of the texture layer, see shopOf in shops.ts. */
    const row = (ids: number[], ax: number, az: number, bx: number, bz: number, high: number, sheet: number, i: number, dim: number) => ids.forEach((id, k) => {
      const n = ids.length, at = (o: number): [number, number] => [ax + ((bx - ax) * o) / n, az + ((bz - az) * o) / n]
      t.wall(...at(k), ...at(k + 1), 0, high, wall, sheet + (id + 0.5) / 1000, 0.998, 1, dim, ((seed + i + k) % 16) + 0.001)
    })
    const lamp = (cx: number, cz: number, ex: number, ez: number, u: number, code: number, nx = -(ez - cz) / Math.hypot(ex - cx, ez - cz), nz = (ex - cx) / Math.hypot(ex - cx, ez - cz)) => {
      const near = [cx, cz, u, 0], far = [ex + nx * 3, ez + nz * 3, u + 0.998, 0.999]
      for (const [x, z, a, v] of [near, [ex, ez, u + 0.998, 0], far, near, far, [cx + nx * 3, cz + nz * 3, u, 0.999]]) { spill.push(x, 0.035, z); spilled.push(a, v, code) }
    }
    /** The light of the shop windows on the pavement. */
    const light = (ids: number[] | null | undefined, ax: number, az: number, bx: number, bz: number, i: number, front: number) => ids?.forEach((id, k) => {
      const w = 1 / Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 4.4)), len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len
      const cx = ax + (bx - ax) * w * k, cz = az + (bz - az) * w * k
      lamp(cx, cz, cx + (bx - ax) * w, cz + (bz - az) * w, ((seed + i + k) % 16) + 0.001, front + (id + 0.5) / 1000, nx, nz)
    })
    const hall = hallOf(b)
    if (hall) { // the shopping centre and the large shops around it have their own shapes
      let q = 0
      for (const r of b.r) for (let i = 0; i < r.length; i += 2) {
        const ids = b.shops?.[q++], j = (i + 2) % r.length
        if (!ids) { if (hall === 'thader') t.wall(r[i], r[i + 1], r[j], r[j + 1], 0, 3.6, tint.set('#97a3ab'), L.plain, 1, 1, 0.85); continue }
        wall.set('#e9e6df'); row(ids, r[i], r[i + 1], r[j], r[j + 1], hall === 'mall' ? 4.1 : 3.6, L.shopGlass, i, 0.85)
        light(ids, r[i], r[i + 1], r[j], r[j + 1], i, L.shopGlass)
      }
      drawHall(hall, b, t, (x, z) => {
        const key = `${Math.floor(x / NEAR)},${Math.floor(z / NEAR)}`
        if (!fine.has(key)) fine.set(key, [new Batch(), new Batch()])
        return fine.get(key)![0]
      }, rails)
      if (hall === 'thader') t.flat(b.r, b.h, tint.set('#8f9498'), L.roof)
      continue
    }
    const code = (l: number, i: number) => l + (((seed * 7 + i * 5) % 44) + 0.5) / 100 // so neighbours do not light the same windows
    for (const r of b.r) for (let i = 0; i < r.length; i += 2) {
      const edge = e, ids = b.shops?.[e], kind = b.e[e++], j = (i + 2) % r.length, ax = r[i], az = r[i + 1], bx = r[j], bz = r[j + 1]
      if (b.g) for (let k = 0; k < b.g.length; k += 4) if (b.g[k] === edge) { // the neighbour leaves this piece open
        const [, from, to, up] = b.g.slice(k, k + 4), all = Math.hypot(bx - ax, bz - az), end = kind >= b.h ? top : kind, y0 = up * (own?.tall ?? 1), w = to - from
        const [px, pz, qx, qz] = [ax + ((bx - ax) * from) / all, az + ((bz - az) * from) / all, ax + ((bx - ax) * to) / all, az + ((bz - az) * to) / all], first = y0 ? y0 : Math.min(BASE + 0.1, end)
        if (stone) { t.wall(px, pz, qx, qz, y0, end, wall, shed ? L.plain : L.stone, w / 4, (end - y0) / 4, 0.85); continue }
        if (!y0) t.wall(px, pz, qx, qz, 0, first, wall, w < 2 ? L.plain : L.side, w < 2 ? w / 4 : Math.max(1, Math.round(w / 4.4)), 1, 0.8)
        if (end - first > 0.05) t.wall(px, pz, qx, qz, first, end, wall, w < 2 ? L.plain : L.side, w < 2 ? w / 4 : Math.max(1, Math.round(w / 3.2)), (end - first) / FLOOR)
      }
      if (kind >= b.h || kind === -2) continue // completely behind a neighbour, or drawn by oldtown.ts
      const len = Math.hypot(bx - ax, bz - az), bays = Math.max(1, Math.round(len / 3.2)), street = kind === -1
      if (own && (street || (kind > 0 && b.h - kind > 2))) { // a real front: only the shops are drawn here
        if (own.temple || !street) continue
        const w = len > 1.8 ? 3 : 1
        if (ids) { wall.set('#c8c1b4'); row(ids, ax, az, bx, bz, SPLIT, frontOf(b, i), i, 0.8); wall.set(own.wall.c) }
        else t.wall(ax, az, bx, bz, 0, SPLIT, tint.set(own.base?.[0].c ?? own.wall.c), L.plain, w, 1, 0.8)
        light(ids, ax, az, bx, bz, i, frontOf(b, i))
        continue
      }
      if (shed) { // shops and warehouses: plain walls with a coloured band, windows towards the street
        const y = Math.max(0, kind), glass = ids ? 3.6 : 0
        if (ids) row(ids, ax, az, bx, bz, glass, L.shopGlass, i, 0.85)
        t.wall(ax, az, bx, bz, Math.max(y, glass), b.h - 1.2, wall, L.plain, len / 4, 1, glass ? 1 : 0.85)
        t.wall(ax, az, bx, bz, Math.max(y, b.h - 1.2), b.h - 0.5, tint.set(['#a33531', '#2f5575', '#3f6b5a', '#c98a2e'][(Math.round(Math.abs(b.r[0][0] / 37)) + b.r.length) % 4]), L.plain, 1, 0.2)
        t.wall(ax, az, bx, bz, Math.max(y, b.h - 0.5), b.h + 0.4, wall, L.plain, 1, 0.2)
        continue
      }
      if (b.own !== undefined && (kind >= 0 || b.own < 0)) { t.wall(ax, az, bx, bz, Math.max(0, kind), b.h + (b.bare ? 0 : 0.7), wall, b.own < 0 ? L.stone : len < 2 ? L.plain : L.side, Math.max(1, bays), (b.h - kind) / FLOOR, kind ? 1 : 0.8); continue }
      if (stone) { t.wall(ax, az, bx, bz, Math.max(0, kind), top, wall, L.stone, len / 4, (top - Math.max(0, kind)) / 4, 0.85); continue }
      if (len < 2 || kind > 0) { // short pieces and walls above a lower neighbour
        const y = Math.max(0, kind)
        t.wall(ax, az, bx, bz, y, top, wall, len < 2 || seed % 3 ? L.side : code(layer, i), len < 2 ? len / 3.2 : bays, (top - y) / FLOOR, kind > 0 ? 1 : 0.78)
        continue
      }
      const split = Math.min(BASE + 0.1, b.h), front = street ? frontOf(b, i) : L.side
      const units = Math.max(1, Math.round(len / 4.4))
      if (ids) row(ids, ax, az, bx, bz, split, front, i, 0.8)
      else t.wall(ax, az, bx, bz, 0, split, wall, code(front, i), units, 1, 0.8)
      const floors = Math.round((b.h - split) / FLOOR)
      if (floors > 0) t.wall(ax, az, bx, bz, split, b.h, wall, code(layer, i), bays, floors)
      t.wall(ax, az, bx, bz, b.h, top, wall, L.plain, 1, 0.2)
      if (!street) continue

      // Cornice and the ledge above the shops stand out from the wall and throw shadows.
      const dx = (bx - ax) / len, dz = (bz - az) / len, nx = -dz, nz = dx
      tint.copy(wall).lerp(new THREE.Color('#fff7e6'), 0.55)
      for (const [y, h, d] of floors > 0 ? [[b.h - 0.15, 0.45, 0.42], [split - 0.12, 0.26, 0.2]] : [[b.h - 0.15, 0.45, 0.35]]) {
        const p = (x: number, z: number, o: number, yy: number) => [x + nx * o, yy, z + nz * o]
        t.quad([p(ax, az, d, y), p(bx, bz, d, y), p(bx, bz, d, y + h), p(ax, az, d, y + h)], [nx, 0, nz], tint)
        t.quad([p(ax, az, 0, y), p(bx, bz, 0, y), p(bx, bz, d, y), p(ax, az, d, y)], [0, -1, 0], tint)
        t.quad([p(ax, az, d, y + h), p(bx, bz, d, y + h), p(bx, bz, 0, y + h), p(ax, az, 0, y + h)], [0, 1, 0], tint)
      }
      turn.setFromAxisAngle(upAxis, Math.atan2(nx, nz))
      const wide = len / bays, has = look === 'classic' || look === 'ornate' ? 1 : look === 'modern' ? 1.7 : 0
      if (has) for (let k = 0; k < bays; k++) for (let f = 0; f < floors; f++) {
        if (look === 'classic' && (k + f + seed) % 3 === 2) continue
        const at = (k + (look === 'modern' ? 0.36 : 0.5)) * wide, x = ax + dx * at, z = az + dz * at
        put(balconies, x, z, M.compose(new THREE.Vector3(x, split + f * FLOOR + 0.06, z), turn, new THREE.Vector3(has, 1, 1)))
      }
      light(ids, ax, az, bx, bz, i, front)
      // The top of the awning stays below the name of the shop.
      if (front === L.shopAwning || front === L.cafe) for (let k = 0; k < units; k++) {
        const w = len / units, at = (k + 0.5) * w, x = ax + dx * at, z = az + dz * at
        put(awnings, x, z, M.compose(new THREE.Vector3(x, split * 0.72, z), turn, new THREE.Vector3(w * 0.86, 1, 1)), new THREE.Color(AWNINGS[(seed >> 3) % AWNINGS.length]))
      }
    }
    if (own || b.f !== undefined) {
      const key = `${Math.floor(b.r[0][0] / NEAR)},${Math.floor(b.r[0][1] / NEAR)}`
      if (!fine.has(key)) fine.set(key, [new Batch(), new Batch()])
      if (own) drawFronts(real, own, t, ...fine.get(key)!, rails)
      else for (const l of drawHouse(b, t, ...fine.get(key)!, rails)) lamp(l.ax, l.az, l.bx, l.bz, l.u, l.front + (l.id + 0.5) / 1000)
    }
    if (pitched) {
      tint.set(CLAY[(seed >> 3) & 3])
      for (const f of pitched) {
        const n = t.count
        for (const [x, y, z, u, v] of f.p) t.vert(x, y, z, f.n[0], f.n[1], f.n[2], tint, u, v, L.tiles)
        for (let k = 1; k + 1 < f.p.length; k++) t.idx.push(n, n + k, n + k + 1)
      }
      continue
    }
    t.flat(b.r, b.h, tint.set(ROOFS[(b.s >> 3) & 3]), L.roof)
    if (stone || b.h < 5 || b.bare) continue
    // Stairwells, air conditioners, tanks, chimneys and aerials on flat roofs.
    const spot = roofSpot(b.r)
    if (!spot || spot.room < 1.6) continue
    const kind = spot.room > 3.4 ? seed % 3 : spot.room > 2.2 ? 1 + (seed % 3) : 3 + (seed % 2)
    M.compose(new THREE.Vector3(spot.x, b.h, spot.z), turn.setFromAxisAngle(upAxis, spot.a), new THREE.Vector3(1, 1, 1))
    tops[kind].m.push(...M.elements)
    const c = wall.clone().lerp(new THREE.Color('#fff'), 0.35)
    tops[kind].c.push(c.r, c.g, c.b)
  }

  // Soft shade where walls meet the ground, and kerbs along the streets.
  const shade: number[] = [], dimness: number[] = []
  for (const b of o.buildings) {
    let e = 0
    for (const r of b.r) for (let i = 0; i < r.length; i += 2) {
      if (b.e[e++] > 0) continue
      const j = (i + 2) % r.length, ax = r[i], az = r[i + 1], bx = r[j], bz = r[j + 1], len = Math.hypot(bx - ax, bz - az)
      if (len < 0.4) continue
      const nx = (-(bz - az) / len) * 1.5, nz = ((bx - ax) / len) * 1.5, y = 0.016
      shade.push(ax, y, az, bx, y, bz, bx + nx, y, bz + nz, ax, y, az, bx + nx, y, bz + nz, ax + nx, y, az + nz)
      for (const v of [0.42, 0.42, 0, 0.42, 0, 0]) dimness.push(0.05, 0.04, 0.03, v)
    }
  }
  const boxed = (r: Ring[]) => {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
    for (let i = 0; i < r[0].length; i += 2) { x0 = Math.min(x0, r[0][i]); x1 = Math.max(x1, r[0][i]); z0 = Math.min(z0, r[0][i + 1]); z1 = Math.max(z1, r[0][i + 1]) }
    return { r, x0, z0, x1, z1 }
  }
  const own = o.streets.map(boxed), streets = [...own, ...o.around.map(boxed).filter(s => s.x1 > o.x - 60 && s.x0 < o.x + TILE + 60 && s.z1 > o.z - 60 && s.z0 < o.z + TILE + 60)]
  const within = (list: ReturnType<typeof boxed>[], x: number, z: number) => list.some(s => {
    if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) return false
    let inside = false
    for (const r of s.r) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) inside = !inside
    return inside
  })
  const level = o.level.map(boxed), isStreet = (x: number, z: number) => within(streets, x, z) || within(level, x, z), isAsphalt = (x: number, z: number) => within(streets, x, z) && !within(level, x, z), paved = o.ground.filter(s => s.k === 'pave' || s.k === 'path').map(s => boxed(s.r))
  const kerb = new THREE.Color('#c9c2b6'), riser = new THREE.Color('#7d7870'), KERB = 0.09
  for (const s of own) for (const r of s.r) for (let i = 0; i < r.length; i += 2) {
    const j = (i + 2) % r.length, len = Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1])
    if (len < 0.05) continue
    const dx = (r[j] - r[i]) / len, dz = (r[j + 1] - r[i + 1]) / len, n = Math.max(1, Math.round(len / 3))
    for (let k = 0; k < n; k++) { // in short pieces, because a side street may join halfway
      const ax = r[i] + (dx * len * k) / n, az = r[i + 1] + (dz * len * k) / n, bx = r[i] + (dx * len * (k + 1)) / n, bz = r[i + 1] + (dz * len * (k + 1)) / n, mx = (ax + bx) / 2, mz = (az + bz) / 2
      const left = isStreet(mx + dz * 0.35, mz - dx * 0.35), right = isStreet(mx - dz * 0.35, mz + dx * 0.35)
      if (left === right || onEdge(o.area, mx, mz)) continue
      const q = left ? -1 : 1, ox = dz * q * 0.2, oz = -dx * q * 0.2 // away from the street
      t.quad([[ax, KERB, az], [bx, KERB, bz], [bx + ox, KERB, bz + oz], [ax + ox, KERB, az + oz]], [0, 1, 0], kerb, L.plain, true)
      t.quad([[ax, 0, az], [bx, 0, bz], [bx, KERB, bz], [ax, KERB, az]], [-ox * 5, 0, -oz * 5], riser, L.plain, true)
      // Dust and dirt gather in the gutter.
      const y = 0.018, gx = -ox * 3.4, gz = -oz * 3.4
      shade.push(ax, y, az, bx, y, bz, bx + gx, y, bz + gz, ax, y, az, bx + gx, y, bz + gz, ax + gx, y, az + gz)
      for (const v of [0.4, 0.4, 0, 0.4, 0, 0]) dimness.push(0.055, 0.045, 0.035, v)
    }
  }
  const water = new Batch()
  for (const s of o.ground) {
    if (s.k === 'pool') continue // a fountain with its own model, only drawn on the map
    if (s.k === 'water') water.flat(s.r, s.m === 'pond' ? LEVEL : WATER_Y, tint.set('#fff'), 0)
    else if (s.m && STONES[s.m]) {
      const [c, layer, along = 4, across = 4] = STONES[s.m], [x0, z0, a] = s.t ?? [0, 0, 0], cos = Math.cos(a), sin = Math.sin(a)
      t.flat(s.r, s.m === 'under' ? -0.04 : s.m === 'dug' ? DEEP : s.m === 'lawn' ? LAWN : s.m.startsWith('deck') ? RAISED : 0, tint.set(c), layer, false, (x, z) => [((x - x0) * cos + (z - z0) * sin) / along, ((z - z0) * cos - (x - x0) * sin) / across])
    }
    else t.flat(s.r, 0, tint.set(GROUND[s.k]), GROUND_LAYER[s.k] + (s.k === 'field' ? 0.2 : 0))
  }
  const many = (p: Pile): Many[] => [...p].map(([key, l]) => { const [cx, cz] = key.split(',').map(Number); return { x: (cx + 0.5) * NEAR, z: (cz + 0.5) * NEAR, m: new Float32Array(l.m), c: l.c.length ? new Float32Array(l.c) : null } })
  return {
    key: o.key, body: t.arrays, water: water.arrays, lines: roadLines(o).arrays,
    wear: wearDown(o.roads, o.bays, (x, z) => x >= o.x && x < o.x + TILE && z >= o.z && z < o.z + TILE, isAsphalt, (x, z) => within(paved, x, z)),
    shade: shade.length ? { pos: new Float32Array(shade), col: new Float32Array(dimness) } : null,
    spill: spill.length ? { pos: new Float32Array(spill), sur: new Float32Array(spilled) } : null,
    rails: rails.arrays, fine: [...fine].flatMap(([key, l]) => { const [cx, cz] = key.split(',').map(Number); return l.flatMap((q, k) => { const a = q.arrays; return a ? [{ x: (cx + 0.5) * NEAR, z: (cz + 0.5) * NEAR, r: k ? 0 : 170, a }] : [] }) }),
    balconies: many(balconies), awnings: many(awnings), tops: tops.map(l => ({ x: 0, z: 0, m: new Float32Array(l.m), c: new Float32Array(l.c) })),
  }
}

function roadLines(o: ChunkData) {
  const b = new Batch(), c = new THREE.Color('#f4eddc'), y = 0.025, seen = new Set<string>(), mine = (x: number, z: number) => x >= o.x && x < o.x + TILE && z >= o.z && z < o.z + TILE
  const paint = (x: number, z: number, dx: number, dz: number, len: number, w: number) => {
    const ex = x + dx * len, ez = z + dz * len
    b.flat([[x - dz * w, z + dx * w, ex - dz * w, ez + dx * w, ex + dz * w, ez - dx * w, x + dz * w, z - dx * w]], y, c, 0)
  }
  // Footpaths that meet a car street get a zebra crossing.
  const car = new Map<string, { w: number; dx: number; dz: number }>()
  for (const r of o.roads) if (r.c) for (let i = 0; i < r.p.length; i += 2) {
    const k = i + 3 < r.p.length ? i : i - 2, dx = r.p[k + 2] - r.p[k], dz = r.p[k + 3] - r.p[k + 1], l = Math.hypot(dx, dz) || 1
    car.set(`${r.p[i]},${r.p[i + 1]}`, { w: r.w, dx: dx / l, dz: dz / l })
  }
  /** Lines between lanes stop where another street crosses. */
  const crossed = (own: City['roads'][number], x: number, z: number, dx: number, dz: number) => o.roads.some(r => {
    if (r === own || !r.c) return false
    for (let i = 0; i + 3 < r.p.length; i += 2) {
      const ax = r.p[i], az = r.p[i + 1], ex = r.p[i + 2] - ax, ez = r.p[i + 3] - az, l = Math.hypot(ex, ez)
      if (l < 0.5 || Math.abs(ex * dz - ez * dx) / l < 0.4) continue
      const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (l * l)))
      if (Math.hypot(x - ax - ex * t, z - az - ez * t) < r.w / 2 + 1) return true
    }
    return false
  })
  for (const r of o.roads) {
    if (!r.c) {
      for (let i = 0; i < r.p.length; i += 2) {
        const key = `${r.p[i]},${r.p[i + 1]}`, s = car.get(key)
        if (!s || s.w < 5 || seen.has(key) || !mine(r.p[i], r.p[i + 1])) continue
        seen.add(key)
        for (let q = -s.w / 2 + 0.5; q < s.w / 2 - 0.2; q += 0.95) paint(r.p[i] - s.dz * q - s.dx * 1.4, r.p[i + 1] + s.dx * q - s.dz * 1.4, s.dx, s.dz, 2.8, 0.25)
      }
      continue
    }
    if (r.w < 7) continue
    const lanes = r.o ? Math.max(1, Math.round(r.w / 3.2)) : 2
    for (let i = 0; i + 3 < r.p.length; i += 2) {
      const [ax, az, bx, bz] = r.p.slice(i, i + 4), len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len
      for (let n = 1; n < lanes; n++) {
        const q = (n / lanes - 0.5) * r.w
        for (let d = 1; d + 2 < len; d += 6) if (mine(ax + dx * d, az + dz * d) && !crossed(r, ax + dx * (d + 1) - dz * q, az + dz * (d + 1) + dx * q, dx, dz)) paint(ax + dx * d - dz * q, az + dz * d + dx * q, dx, dz, 2, 0.08)
      }
    }
  }
  // Parking bays: a line on each side of the car
  for (let i = 0; i < o.bays.length; i += 3) {
    const [x, z, a] = o.bays.slice(i, i + 3), dx = Math.sin(a), dz = Math.cos(a)
    for (const s of [-1.3, 1.3]) paint(x + dz * s - dx * 2.4, z - dx * s - dz * 2.4, dx, dz, 4.8, 0.06)
  }
  return b
}
