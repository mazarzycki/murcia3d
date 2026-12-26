import * as THREE from 'three'
import { seeded, type City, type Ring } from './city'
import type { Collision } from './collision'
import { COLUMNS, DRY, hallOf, MAST } from './condomina'
import { Kit } from './landmarks'
import type { Navigation } from './navigation'

/**
 * What grows and lies on the ground around Nueva Condomina. The ravines, the planted slopes, the palm trees of the boulevard, the trees
 * between the parked cars and the diamond paving in front of the stadium stand where the official aerial photograph shows them.
 */
type Line = [number, number][]
/** Kinds of plants, see buildTrees. */
const PALM = 1, BUSH = 4, REED = 5, SCRUB = 6, BALL = 7, WILD = 8
/** The bottom of the ravines, and half of their width. They are dry most of the year, but everything there is green. */
const RAVINES: [wide: number, line: Line][] = [
  [6, [[-2094, -6651], [-2074, -6638], [-2054, -6620], [-2008, -6617], [-1957, -6622], [-1921, -6627], [-1900, -6613], [-1880, -6606]]],
  [8, [[-1855, -6692], [-1852, -6646], [-1870, -6603], [-1875, -6570], [-1880, -6544], [-1872, -6521], [-1847, -6506], [-1824, -6490]]],
  [12, [[-1824, -6490], [-1801, -6457], [-1793, -6416], [-1792, -6370], [-1786, -6322]]],
  [10, [[-1773, -6292], [-1765, -6261], [-1737, -6226], [-1704, -6192], [-1676, -6149], [-1648, -6111], [-1623, -6067]]],
  [10, [[-2094, -6226], [-2072, -6192], [-2061, -6154], [-2064, -6118], [-2059, -6083], [-2051, -6044], [-2041, -6006], [-2023, -5965], [-2003, -5937]]],
  [9, [[-1967, -5889], [-1911, -5874], [-1885, -5843], [-1860, -5820]]],
]
/** Slopes with small shrubs in rows. */
const SLOPES: [wide: number, line: Line][] = [
  [7, [[-2010, -6604], [-1957, -6604], [-1902, -6600], [-1888, -6569], [-1895, -6534], [-1871, -6502], [-1826, -6472], [-1815, -6437], [-1815, -6396], [-1813, -6345]]],
  [4, [[-1786, -6287], [-1748, -6213], [-1686, -6118], [-1637, -6040]]],
]
const ROUNDABOUTS = [[-2071, -6302, 7.5], [-1694, -6303, 7], [-1727, -5921, 11], [-1778, -6706, 10], [-2060, -6706, 9], [-1235.5, -6334, 15], [-1537, -6059, 13]]
/** A small round garden beside the ravine, with a walk to the north. */
const GARDEN = { x: -1808, z: -6567 }
const BOULEVARD = { z: -6306.8, x0: -2046, x1: -1800 }
/** The square in front of the stadium: two fields of pale diamonds. */
const DIAMONDS = [[-1698, -6518, -1638, -6463], [-1698, -6453, -1638, -6394]]

/** Looks up what the ground is, but only in the north. */
class Ground {
  private cells = new Map<string, { k: string; r: Ring[] }[]>()
  constructor(city: City) {
    for (const s of city.surfaces) {
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
      for (let i = 0; i < s.r[0].length; i += 2) { x0 = Math.min(x0, s.r[0][i]); x1 = Math.max(x1, s.r[0][i]); z0 = Math.min(z0, s.r[0][i + 1]); z1 = Math.max(z1, s.r[0][i + 1]) }
      if (z0 > DRY) continue
      for (let i = Math.floor(x0 / 40); i <= Math.floor(x1 / 40); i++) for (let j = Math.floor(z0 / 40); j <= Math.floor(z1 / 40); j++) { const k = `${i},${j}`, l = this.cells.get(k), o = { k: s.k, r: s.r }; if (l) l.push(o); else this.cells.set(k, [o]) }
    }
  }
  at(x: number, z: number) {
    for (const s of this.cells.get(`${Math.floor(x / 40)},${Math.floor(z / 40)}`) ?? []) {
      let inside = false
      for (const r of s.r) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) inside = !inside
      if (inside) return s.k
    }
    return ''
  }
  /** Only open land within this distance? */
  open(x: number, z: number, gap: number) { return this.at(x, z) === 'field' && (gap === 0 || [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => ['field', 'pave'].includes(this.at(x + a * gap, z + b * gap)))) }
}
const along = (line: Line, step: number, visit: (x: number, z: number, nx: number, nz: number, share: number) => void) => {
  let next = step / 2, done = 0
  const all = line.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0)
  for (let i = 0; i + 1 < line.length; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1], l = Math.hypot(bx - ax, bz - az)
    for (; next < done + l; next += step) { const k = (next - done) / l; visit(ax + (bx - ax) * k, az + (bz - az) * k, -(bz - az) / l, (bx - ax) / l, next / all) }
    done += l
  }
}

/** Plants the dry land. Only for the real city. */
export function addDryland(city: City) {
  if (city.sample || !city.buildings.some(b => hallOf(b) === 'mall')) return false
  for (const s of city.surfaces) if (s.k === 'tram' && s.r[0][1] < -5950) s.k = 'slab' // up here the rails lie in pale concrete
  const own = (city.planted ??= []), ground = new Ground(city), r = seeded(61), put = (x: number, z: number, kind: number, size: number, tall = 1) => own.push(x, z, kind, size, tall, 0)
  const taken = new Set<string>(), free = (x: number, z: number, gap: number) => { const k = `${Math.round(x / gap)},${Math.round(z / gap)}`; if (taken.has(k)) return false; taken.add(k); return true }
  for (const [wide, line] of RAVINES) along(line, 2.3, (x, z, nx, nz) => {
    for (let i = 0; i < 3; i++) {
      const o = (r() + r() - 1) * wide * 1.25, px = x + nx * o, pz = z + nz * o, k = r(), mid = Math.abs(o) < wide * 0.45
      if (!ground.open(px, pz, 1.6) || !free(px, pz, 1.8)) continue
      if (mid && k < 0.45) put(px, pz, REED, 0.85 + r() * 0.5, 0.8 + r() * 0.5)
      else if (k < 0.62) put(px, pz, WILD, 0.9 + r() * r() * 1.5, 0.8 + r() * 0.5)
      else put(px, pz, SCRUB, 0.9 + r() * 0.9)
    }
  })
  for (const [wide, line] of SLOPES) along(line, 3.5, (x, z, nx, nz) => {
    for (let o = -wide; o <= wide; o += 3.5) { const px = x + nx * o + (r() - 0.5) * 0.5, pz = z + nz * o + (r() - 0.5) * 0.5; if (ground.open(px, pz, 0.7) && free(px, pz, 1.4)) put(px, pz, SCRUB, 0.8 + r() * 0.35, 1.1) }
  })
  // Low bushes all over the dry land, in groups.
  const [bx0, bz0, bx1] = city.bounds, blot = (x: number, z: number) => Math.sin(x * 0.031 + Math.sin(z * 0.017) * 2) * Math.sin(z * 0.027 + Math.sin(x * 0.021) * 2)
  for (let x = bx0; x < bx1; x += 7.5) for (let z = bz0; z < DRY - 40; z += 7.5) {
    const px = x + r() * 7, pz = z + r() * 7, k = r(), size = r()
    if (k > 0.13 + Math.max(0, blot(px, pz)) * 0.42 || Math.hypot(px + 1555, pz + 6457) < 135) continue
    if (ground.open(px, pz, 1.2) && free(px, pz, 1.8)) put(px, pz, size > 0.93 ? WILD : SCRUB, 0.75 + size * 0.6, 0.8 + r() * 0.4)
  }
  for (let x = BOULEVARD.x0; x < BOULEVARD.x1; x += 8.6) if (ground.at(x, BOULEVARD.z) !== 'road') put(x, BOULEVARD.z, PALM, 0.84 + r() * 0.1, 0.92 + r() * 0.16)
  for (let i = 0; i < 12; i++) put(-1938 + i * 5.2 + (i > 5 ? 46 : 0), -5937.4, PALM, 0.62 + r() * 0.12, 0.9 + r() * 0.2) // in front of the lattice in the south
  for (const [x, z, wide] of ROUNDABOUTS) {
    for (let i = 0; i < wide * 1.6; i++) { const a = i * 2.4, d = Math.sqrt((i + 0.5) / (wide * 1.6)) * wide * 0.62; put(x + Math.cos(a) * d, z + Math.sin(a) * d, i % 3 ? BUSH : WILD, 0.9 + r() * 0.5) }
    for (let i = 0; i < (wide > 9 ? 4 : 3); i++) { const a = i * 2.1 + 0.4; put(x + Math.cos(a) * wide * 0.4, z + Math.sin(a) * wide * 0.4, PALM, 0.9 + r() * 0.15) }
  }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; put(GARDEN.x + Math.cos(a) * 7.6, GARDEN.z + Math.sin(a) * 7.6, BUSH, 0.8); if (i % 4 === 0) put(GARDEN.x + Math.cos(a) * 13.5, GARDEN.z + Math.sin(a) * 13.5, BALL, 1.15) }
  put(GARDEN.x, GARDEN.z, PALM, 0.9)
  return true
}

/** Trees between the parked cars and tall lamps above them. The places of the lamps are kept in `masts`: x, z and direction. */
export function plantLots(city: City, bays: number[], net: Navigation, world: Collision) {
  const own = (city.planted ??= []), masts: number[] = (city.masts = []), r = seeded(77), trees: number[][] = []
  const near = (l: number[][], x: number, z: number, d: number) => l.some(p => Math.abs(p[0] - x) < d && Math.abs(p[1] - z) < d && Math.hypot(p[0] - x, p[1] - z) < d), lamps: number[][] = []
  const cells = new Map<string, number[][]>()
  for (let i = 0; i < bays.length; i += 3) if (bays[i + 1] <= DRY) { const k = `${Math.floor(bays[i] / 6)},${Math.floor(bays[i + 1] / 6)}`, l = cells.get(k), b = bays.slice(i, i + 3); if (l) l.push(b); else cells.set(k, [b]) }
  const inBay = (x: number, z: number) => { // where a car would stand
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [bx, bz, h] of cells.get(`${Math.floor(x / 6) + a},${Math.floor(z / 6) + b}`) ?? []) {
      const ex = x - bx, ez = z - bz
      if (Math.abs(ex * Math.sin(h) + ez * Math.cos(h)) < 2.4 && Math.abs(ex * Math.cos(h) - ez * Math.sin(h)) < 1.15) return true
    }
    return false
  }
  for (let i = 0; i < bays.length; i += 3) {
    const [x, z, h] = bays.slice(i, i + 3)
    if (z > DRY) continue
    const px = x + Math.sin(h) * 2.45 + Math.cos(h) * 1.3, pz = z + Math.cos(h) * 2.45 - Math.sin(h) * 1.3 // on the line between two cars
    if (net.onRoad(px, pz, 0.5) || !world.isFree(px, pz, 0.5) || inBay(px, pz)) continue
    if (!near(lamps, px, pz, 31)) { lamps.push([px, pz]); masts.push(px, pz, h); world.addPost(px, pz, 0.15); continue }
    const shops = x > -2052 && x < -1880 && z < -6316 && z > -6512
    if (near(lamps, px, pz, 2.4) || near(trees, px, pz, shops ? 5.1 : 17)) continue
    if (!shops && z > -6225 && x < -1610) continue // no trees on the decks of the shopping centre
    trees.push([px, pz]); own.push(px, pz, BALL, 0.9 + r() * 0.25, 0.95 + r() * 0.15, 0); world.addPost(px, pz, 0.16)
  }
  for (const [x, z] of [...COLUMNS, [MAST.x, MAST.z]]) world.addPost(x, z, x === MAST.x ? 1.1 : 0.22)
  for (let i = 0; i < own.length; i += 6) if (own[i + 1] < DRY && own[i + 2] === PALM) world.addPost(own[i], own[i + 1], 0.24)
}

/** Green strips below the ravines, pale paving, and the tall mast of the shopping centre. */
export function buildDryland(city: City) {
  const group = new THREE.Group()
  if (typeof document === 'undefined' || !city.masts) return group
  const pos: number[] = [], col: number[] = [], soft = (p: [number, number, number][], c: THREE.Color) => { for (const j of [0, 1, 2, 0, 2, 3]) { pos.push(p[j][0], 0.012, p[j][1]); col.push(c.r, c.g, c.b, p[j][2]) } }
  const green = new THREE.Color('#4b5232'), earth = new THREE.Color('#8f7f62')
  const strip = (line: Line, wide: number, c: THREE.Color, dark_: number) => {
    const n: [number, number][] = line.map((_, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] })
    const at = (i: number, o: number, v: number): [number, number, number] => [line[i][0] + n[i][0] * o, line[i][1] + n[i][1] * o, i === 0 || i === line.length - 1 ? 0 : v]
    for (let i = 0; i + 1 < line.length; i++) for (const [o0, v0, o1, v1] of [[-wide * 1.5, 0, -wide * 0.6, dark_], [-wide * 0.6, dark_, wide * 0.6, dark_], [wide * 0.6, dark_, wide * 1.5, 0]]) soft([at(i, o0, v0), at(i + 1, o0, v0), at(i + 1, o1, v1), at(i, o1, v1)], c)
  }
  for (const [wide, line] of RAVINES) strip(line, wide, green, 0.72)
  for (const [wide, line] of SLOPES) strip(line, wide, earth, 0.45)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  const over = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }
  const low = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, ...over }))

  // Paving: diamonds, the red strip of the boulevard and the round garden.
  const c = document.createElement('canvas'), q = c.getContext('2d')!, S = 256
  c.width = c.height = S
  q.fillStyle = '#a49a8a'; q.fillRect(0, 0, S, S)
  q.strokeStyle = '#ded8cc'; q.lineWidth = 24; q.beginPath()
  for (const o of [-S, 0, S]) { q.moveTo(o - 20, -20); q.lineTo(o + S + 20, S + 20); q.moveTo(o + S + 20, -20); q.lineTo(o - 20, S + 20) }
  q.stroke()
  q.fillStyle = '#857b6b'; q.save(); q.translate(S / 2, 0); for (const y of [0, S]) { q.save(); q.translate(0, y); q.rotate(Math.PI / 4); q.fillRect(-24, -24, 48, 48); q.restore() } q.restore()
  q.save(); for (const x of [0, S]) { q.save(); q.translate(x, S / 2); q.rotate(Math.PI / 4); q.fillRect(-24, -24, 48, 48); q.restore() } q.restore()
  q.fillStyle = 'rgba(70,64,54,.22)'; for (let i = 0; i < S; i += 32) { q.fillRect(i, 0, 1.2, S); q.fillRect(0, i, S, 1.2) }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping
  const paved = DIAMONDS.map(([x0, z0, x1, z1]) => {
    const o = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0.02, (z0 + z1) / 2), uv = o.getAttribute('uv'), p = o.getAttribute('position')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 9, p.getZ(i) / 9)
    return new THREE.Mesh(o, new THREE.MeshLambertMaterial({ map: t, ...over }))
  })
  const k = new Kit(), flat = (w: number, d: number, x: number, z: number, colour: string) => k.add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), colour, x, 0.022, z)
  flat(BOULEVARD.x1 - BOULEVARD.x0 + 6, 2.6, (BOULEVARD.x0 + BOULEVARD.x1) / 2, BOULEVARD.z, '#a58d84')
  for (const [a, b] of [[2.2, 6.2], [9, 12.2]]) k.add(new THREE.RingGeometry(a, b, 40).rotateX(-Math.PI / 2), '#cfc3aa', GARDEN.x, 0.022, GARDEN.z)
  flat(3.4, 86, GARDEN.x + 3, GARDEN.z - 55, '#cfc3aa')
  const plain = k.mesh(0.1)
  for (const o of [low, ...paved, plain]) { o.receiveShadow = true; o.castShadow = false; o.renderOrder = -1; o.updateMatrix(); o.matrixAutoUpdate = false; group.add(o) }
  group.add(mast())
  return group
}
/** A white mast with a ring of light at the top, higher than everything around it. */
function mast() {
  const k = new Kit(), { x, z, high, ring } = MAST, white = '#eceeee'
  k.round(1.5, 1.7, 0.7, 20, x, 0, z, '#a9a7a2'); k.round(0.42, 0.85, high, 14, x, 0.6, z, white)
  for (const [y, r, w] of [[high - 1.2, ring, 0.34], [high - 2.6, ring * 0.94, 0.2]]) k.add(new THREE.TorusGeometry(r, w, 8, 48).rotateX(Math.PI / 2), white, x, y, z)
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; k.add(new THREE.CylinderGeometry(0.07, 0.07, ring, 5).rotateZ(Math.PI / 2).translate(ring / 2, 0, 0), white, x, high - 1.2, z, a); k.add(new THREE.CylinderGeometry(0.045, 0.045, Math.hypot(ring, 3.4), 5).rotateZ(Math.PI / 2 + Math.atan2(3.4, ring)).translate(ring / 2, 1.7, 0), white, x, high - 1.2, z, a) }
  k.round(0.1, 0.42, 3.4, 8, x, high + 0.4, z, white)
  return k.mesh(0.5)
}
