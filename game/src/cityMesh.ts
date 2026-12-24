import * as THREE from 'three'
import { groupRings, type City, type Ring } from './city'
import { WATER_Y } from './collision'
import { buildLandmarks } from './landmarks'
import { box, join, tinted } from './shapes'
import { hipRoof, ROOFTOPS } from './roofs'
import { cityMaterial, L } from './textures'
import { buildTrees } from './trees'

const TILE = 200, NEAR = 100, BASE = 4, FLOOR = 3.1
const WARM = ['#f1e2c2', '#e8c9a0', '#efd6c2', '#dbae90', '#f5ecda', '#e6d0aa', '#d49c86', '#ecd09a', '#e9dac6', '#dcb5aa']
const MODERN = ['#f1ece2', '#e3d8c6', '#d9cbb4', '#cda288', '#bd8068', '#e9dfcd', '#cfc6ba']
const BRICK = ['#b57a60', '#c08a6a', '#a86d56', '#c79c7c']
const ROOFS = ['#bd8064', '#c6937a', '#b09a88', '#c1b1a0']
const CLAY = ['#c4805c', '#cf8f68', '#b8734f', '#c99a78']
const AWNINGS = ['#2f6b4f', '#8e2f22', '#c98a2e', '#2f5575', '#e8dcc2', '#7b3b52']
const GROUND = { road: '#8b8783', path: '#bdae97', park: '#8fab66', pave: '#aea69b', water: '#4f8a83' }
const GROUND_LAYER = { road: L.asphalt, path: L.paving, park: L.grass, pave: L.paving, water: L.plain }

class Batch {
  pos: number[] = []
  nor: number[] = []
  col: number[] = []
  sur: number[] = []
  idx: number[] = []
  get count() { return this.pos.length / 3 }
  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, c: THREE.Color, u: number, v: number, layer: number, dim = 1) {
    this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.col.push(c.r * dim, c.g * dim, c.b * dim); this.sur.push(u, v, layer)
  }
  /** both: seen from either side. */
  quad(p: number[][], n: number[], c: THREE.Color, layer = 0, both = false) {
    const i = this.count
    for (const q of p) this.vert(q[0], q[1], q[2], n[0], n[1], n[2], c, 0.1, 0.1, layer)
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
    if (both) this.idx.push(i, i + 2, i + 1, i, i + 3, i + 2)
  }
  wall(ax: number, az: number, bx: number, bz: number, y0: number, y1: number, c: THREE.Color, layer: number, u: number, v: number, dim = 1) {
    const len = Math.hypot(bx - ax, bz - az)
    if (len < 0.05 || y1 - y0 < 0.05) return
    const nx = -(bz - az) / len, nz = (bx - ax) / len, n = this.count
    this.vert(ax, y0, az, nx, 0, nz, c, 0, 0, layer, dim); this.vert(bx, y0, bz, nx, 0, nz, c, u, 0, layer, dim)
    this.vert(bx, y1, bz, nx, 0, nz, c, u, v, layer); this.vert(ax, y1, az, nx, 0, nz, c, 0, v, layer)
    this.idx.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  flat(rings: Ring[], y: number, c: THREE.Color, layer: number, down = false) {
    const pts = rings.map(r => {
      const out: THREE.Vector2[] = []
      for (let i = 0; i < r.length; i += 2) out.push(new THREE.Vector2(r[i], r[i + 1]))
      return out
    })
    const n = this.count, all = pts.flat()
    for (const p of all) this.vert(p.x, y, p.y, 0, down ? -1 : 1, 0, c, p.x / 4, p.y / 4, layer)
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(pts[0], pts.slice(1))) {
      const a = all[i], b = all[j], d = all[k]
      const up = (b.y - a.y) * (d.x - a.x) - (b.x - a.x) * (d.y - a.y) > 0 !== down
      this.idx.push(n + i, n + (up ? j : k), n + (up ? k : j))
    }
  }
  mesh(m: THREE.Material, shadow = true) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3))
    g.setAttribute('surface', new THREE.Float32BufferAttribute(this.sur, 3))
    g.setIndex(this.idx)
    const mesh = new THREE.Mesh(g, m)
    mesh.matrixAutoUpdate = false
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    return mesh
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
/** Is this line on the border of the map? */
const onEdge = (city: City, ax: number, az: number, bx: number, bz: number) => {
  const [x0, z0, x1, z1] = city.bounds, same = (a: number, b: number, c: number) => Math.abs(a - c) < 0.4 && Math.abs(b - c) < 0.4
  return same(ax, bx, x0) || same(ax, bx, x1) || same(az, bz, z0) || same(az, bz, z1)
}
/** Balconies and awnings are only shown close by. */
export interface Scenery { water: THREE.MeshStandardMaterial; group: THREE.Group; near: { x: number; z: number; mesh: THREE.InstancedMesh }[] }

export function buildCity(city: City, reflections: THREE.Texture): Scenery {
  const group = new THREE.Group(), tint = new THREE.Color(), mat = cityMaterial()
  const tiles = new Map<string, Batch>(), balconies = new Map<string, THREE.Matrix4[]>(), awnings = new Map<string, [THREE.Matrix4, THREE.Color][]>()
  const tileAt = (x: number, z: number) => {
    const key = `${Math.floor(x / TILE)},${Math.floor(z / TILE)}`
    let t = tiles.get(key)
    if (!t) tiles.set(key, (t = new Batch()))
    return t
  }
  const middle = (r: Ring) => {
    let x = 0, z = 0
    for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1] }
    return tileAt((x * 2) / r.length, (z * 2) / r.length)
  }
  const put = <T>(m: Map<string, T[]>, x: number, z: number, v: T) => {
    const key = `${Math.floor(x / NEAR)},${Math.floor(z / NEAR)}`, l = m.get(key)
    if (l) l.push(v)
    else m.set(key, [v])
  }
  const tops = ROOFTOPS.map(() => new Map<string, [THREE.Matrix4, THREE.Color][]>())
  const turn = new THREE.Quaternion(), upAxis = new THREE.Vector3(0, 1, 0)

  for (const b of [...city.buildings, ...city.outer.buildings]) {
    if (b.s === -2) continue // the stadium has its own model
    const t = middle(b.r[0]), stone = b.s < 0, seed = Math.max(0, b.s)
    // Tall blocks are mostly modern, low houses mostly traditional.
    const look = stone ? 'stone' : b.h > 20 ? ['modern', 'modern', 'brick', 'small', 'office', 'bay'][seed % 6] : ['classic', 'ornate', 'classic', 'small', 'bay', 'brick', 'modern'][seed % 7]
    const set = look === 'brick' ? BRICK : look === 'modern' || look === 'office' ? MODERN : WARM
    const wall = new THREE.Color(stone ? '#e4d0a6' : set[(seed >> 2) % set.length]), layer = L[look as keyof typeof L]
    const pitched = stone ? null : hipRoof(b)
    const top = b.h + (stone ? 0 : pitched ? 0.12 : 0.7), shop = [L.shopAwning, L.shopGlass, L.portal, L.cafe, L.shopGlass, L.garage, L.shopAwning, L.portal]
    let e = 0
    const code = (l: number, i: number) => l + (((seed * 7 + i * 5) % 44) + 0.5) / 100 // so neighbours do not light the same windows
    for (const r of b.r) for (let i = 0; i < r.length; i += 2) {
      const kind = b.e[e++], j = (i + 2) % r.length, ax = r[i], az = r[i + 1], bx = r[j], bz = r[j + 1]
      if (kind >= b.h) continue // completely behind a neighbour
      const len = Math.hypot(bx - ax, bz - az), bays = Math.max(1, Math.round(len / 3.2)), street = kind === -1
      if (stone) { t.wall(ax, az, bx, bz, Math.max(0, kind), top, wall, L.stone, len / 4, (top - Math.max(0, kind)) / 4, 0.85); continue }
      if (len < 2 || kind > 0) { // short pieces and walls above a lower neighbour
        const y = Math.max(0, kind)
        t.wall(ax, az, bx, bz, y, top, wall, len < 2 || seed % 3 ? L.side : code(layer, i), len < 2 ? len / 3.2 : bays, (top - y) / FLOOR, kind > 0 ? 1 : 0.78)
        continue
      }
      const split = Math.min(BASE + 0.1, b.h), front = street ? shop[(seed + i) % shop.length] : L.side
      const units = Math.max(1, Math.round(len / 4.4))
      t.wall(ax, az, bx, bz, 0, split, wall, code(front, i), units, 1, 0.8)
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
        put(balconies, x, z, new THREE.Matrix4().compose(new THREE.Vector3(x, split + f * FLOOR + 0.06, z), turn, new THREE.Vector3(has, 1, 1)))
      }
      if (front === L.shopAwning || front === L.cafe) for (let k = 0; k < units; k++) {
        const w = len / units, at = (k + 0.5) * w, x = ax + dx * at, z = az + dz * at
        put(awnings, x, z, [new THREE.Matrix4().compose(new THREE.Vector3(x, 3.1, z), turn, new THREE.Vector3(w * 0.86, 1, 1)), new THREE.Color(AWNINGS[(seed >> 3) % AWNINGS.length])])
      }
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
    if (stone || b.h < 5) continue
    // Stairwells, air conditioners, tanks, chimneys and aerials on flat roofs.
    const spot = roofSpot(b.r)
    if (!spot || spot.room < 1.6) continue
    const kind = spot.room > 3.4 ? seed % 3 : spot.room > 2.2 ? 1 + (seed % 3) : 3 + (seed % 2)
    const key = `${Math.floor(spot.x / TILE)},${Math.floor(spot.z / TILE)}`, list = tops[kind].get(key) ?? []
    list.push([new THREE.Matrix4().compose(new THREE.Vector3(spot.x, b.h, spot.z), turn.setFromAxisAngle(upAxis, spot.a), new THREE.Vector3(1, 1, 1)), wall.clone().lerp(new THREE.Color('#fff'), 0.35)])
    tops[kind].set(key, list)
  }

  // Soft shade where walls meet the ground, and kerbs along the streets.
  const shade: number[] = [], dimness: number[] = []
  for (const b of city.buildings) {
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
  const soft = new THREE.BufferGeometry()
  soft.setAttribute('position', new THREE.Float32BufferAttribute(shade, 3))
  soft.setAttribute('color', new THREE.Float32BufferAttribute(dimness, 4))
  const contact = new THREE.Mesh(soft, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }))
  contact.matrixAutoUpdate = false
  group.add(contact)
  const streets = city.surfaces.filter(s => s.k === 'road').map(s => {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
    for (let i = 0; i < s.r[0].length; i += 2) { x0 = Math.min(x0, s.r[0][i]); x1 = Math.max(x1, s.r[0][i]); z0 = Math.min(z0, s.r[0][i + 1]); z1 = Math.max(z1, s.r[0][i + 1]) }
    return { r: s.r, x0, z0, x1, z1 }
  })
  const isStreet = (x: number, z: number) => streets.some(s => {
    if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) return false
    let inside = false
    for (const r of s.r) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) inside = !inside
    return inside
  })
  const kerb = new THREE.Color('#c9c2b6'), riser = new THREE.Color('#7d7870'), KERB = 0.09
  for (const s of streets) for (const r of s.r) for (let i = 0; i < r.length; i += 2) {
    const j = (i + 2) % r.length, len = Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1])
    if (len < 0.05 || onEdge(city, r[i], r[i + 1], r[j], r[j + 1])) continue
    const dx = (r[j] - r[i]) / len, dz = (r[j + 1] - r[i + 1]) / len, n = Math.max(1, Math.round(len / 3))
    for (let k = 0; k < n; k++) { // in short pieces, because a side street may join halfway
      const ax = r[i] + (dx * len * k) / n, az = r[i + 1] + (dz * len * k) / n, bx = r[i] + (dx * len * (k + 1)) / n, bz = r[i + 1] + (dz * len * (k + 1)) / n, mx = (ax + bx) / 2, mz = (az + bz) / 2
      const left = isStreet(mx + dz * 0.35, mz - dx * 0.35), right = isStreet(mx - dz * 0.35, mz + dx * 0.35)
      if (left === right) continue
      const o = left ? -1 : 1, ox = dz * o * 0.2, oz = -dx * o * 0.2, t = tileAt(mx, mz) // away from the street
      t.quad([[ax, KERB, az], [bx, KERB, bz], [bx + ox, KERB, bz + oz], [ax + ox, KERB, az + oz]], [0, 1, 0], kerb, L.plain, true)
      t.quad([[ax, 0, az], [bx, 0, bz], [bx, KERB, bz], [ax, KERB, az]], [-ox * 5, 0, -oz * 5], riser, L.plain, true)
    }
  }

  const water = new Batch()
  for (const s of [...city.surfaces, ...city.outer.surfaces]) {
    if (s.k === 'water') water.flat(s.r, WATER_Y, tint.set('#fff'), 0)
    else middle(s.r[0]).flat(s.r, 0, tint.set(GROUND[s.k]), GROUND_LAYER[s.k])
  }
  tint.set('#b7a184') // river walls face the water, so they run the other way round
  const [bx0, bz0, bx1, bz1] = city.bounds, same = (a: number, b: number, c: number) => Math.abs(a - c) < 0.4 && Math.abs(b - c) < 0.4
  for (const r of [...city.river, ...city.outer.river]) for (let i = 0; i < r.length; i += 2) {
    const j = (i + 2) % r.length, len = Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1])
    if (same(r[i], r[j], bx0) || same(r[i], r[j], bx1) || same(r[i + 1], r[j + 1], bz0) || same(r[i + 1], r[j + 1], bz1)) continue // the river flows on here
    tileAt(r[i], r[i + 1]).wall(r[j], r[j + 1], r[i], r[i + 1], WATER_Y, 0, tint, L.stone, len / 4, 0.8, 0.6)
  }
  tint.set('#d6c3a4')
  for (const line of city.rails) for (let i = 0; i + 3 < line.length; i += 2) {
    const [ax, az, bx, bz] = line.slice(i, i + 4), b = tileAt(ax, az)
    const len = Math.hypot(bx - ax, bz - az) || 1, nx = (-(bz - az) / len) * 0.12, nz = ((bx - ax) / len) * 0.12
    b.wall(ax + nx, az + nz, bx + nx, bz + nz, -0.7, 0.95, tint, L.stone, len / 4, 0.4)
    b.wall(bx - nx, bz - nz, ax - nx, az - nz, -0.7, 0.95, tint, L.stone, len / 4, 0.4)
    b.flat([[ax + nx, az + nz, bx + nx, bz + nz, bx - nx, bz - nz, ax - nx, az - nz]], 0.95, tint, 0)
  }
  tint.set('#8d7c69')
  for (const rings of groupRings(city.deck)) middle(rings[0]).flat(rings, -0.6, tint, 0, true)

  // Open ground around the map, so the city does not end in mid-air.
  const [x0, z0, x1, z1] = city.outer.bounds, far = 900, edge = new Batch()
  tint.set('#cdb98f')
  for (const [a, b, c, d] of [[x0 - far, z0 - far, x1 + far, z0], [x0 - far, z1, x1 + far, z1 + far], [x0 - far, z0, x0, z1], [x1, z0, x1 + far, z1]])
    edge.flat([[a, b, c, b, c, d, a, d]], 0, tint, 0)
  group.add(edge.mesh(mat, false))
  for (const t of tiles.values()) if (t.count) group.add(t.mesh(mat))
  const wet = new THREE.MeshStandardMaterial({ color: '#3f8078', roughness: 0.12, metalness: 0.1, envMap: reflections, envMapIntensity: 0.8 })
  if (water.count) group.add(water.mesh(wet, false))
  group.add(roadLines(city, mat), ...buildTrees(city), ...buildLandmarks(city))

  const solid = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
  tops.forEach((cells, k) => {
    const geo = ROOFTOPS[k]()
    for (const list of cells.values()) {
      const mesh = new THREE.InstancedMesh(geo, solid, list.length)
      list.forEach(([m, c], i) => { mesh.setMatrixAt(i, m); mesh.setColorAt(i, c) })
      mesh.castShadow = mesh.receiveShadow = true
      mesh.computeBoundingSphere()
      group.add(mesh)
    }
  })

  const near: Scenery['near'] = []
  const cell = (key: string, geo: THREE.BufferGeometry, m: THREE.Material, list: [THREE.Matrix4, THREE.Color?][]) => {
    const mesh = new THREE.InstancedMesh(geo, m, list.length), [cx, cz] = key.split(',').map(Number)
    list.forEach(([mx, c], i) => { mesh.setMatrixAt(i, mx); if (c) mesh.setColorAt(i, c) })
    mesh.castShadow = mesh.receiveShadow = true
    mesh.visible = false
    group.add(mesh)
    near.push({ x: (cx + 0.5) * NEAR, z: (cz + 0.5) * NEAR, mesh })
  }
  const parts = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
  const balcony = balconyShape(), awning = awningShape()
  for (const [key, list] of balconies) cell(key, balcony, parts, list.map(m => [m]))
  for (const [key, list] of awnings) cell(key, awning, parts, list)
  return { group, near, water: wet }
}

function balconyShape() {
  const iron = '#2b2a2b', bars = [box(1.5, 0.1, 0.62, 0, 0, 0.31, '#d9cdb8'), box(1.5, 0.05, 0.05, 0, 0.98, 0.6, iron)]
  for (const x of [-0.73, 0.73]) bars.push(box(0.05, 0.05, 0.6, x, 0.98, 0.3, iron))
  for (let i = 0; i < 9; i++) bars.push(tinted(new THREE.PlaneGeometry(0.035, 0.95).translate(-0.72 + i * 0.18, 0.5, 0.6), iron))
  for (const x of [-0.73, 0.73]) for (const z of [0.15, 0.4]) bars.push(tinted(new THREE.PlaneGeometry(0.035, 0.95).rotateY(Math.PI / 2).translate(x, 0.5, z), iron))
  return join(bars)
}
function awningShape() {
  const top = new THREE.PlaneGeometry(1, 1.35).rotateX(-1.12).translate(0, 0.02, 0.62), flap = new THREE.PlaneGeometry(1, 0.22).translate(0, -0.38, 1.23)
  return join([tinted(top, '#fff'), tinted(flap, '#ddd')])
}

function roadLines(city: City, mat: THREE.Material) {
  const b = new Batch(), c = new THREE.Color('#f4eddc'), y = 0.025, seen = new Set<string>()
  const paint = (x: number, z: number, dx: number, dz: number, len: number, w: number) => {
    const ex = x + dx * len, ez = z + dz * len
    b.flat([[x - dz * w, z + dx * w, ex - dz * w, ez + dx * w, ex + dz * w, ez - dx * w, x + dz * w, z - dx * w]], y, c, 0)
  }
  // Footpaths that meet a car street get a zebra crossing.
  const car = new Map<string, { w: number; dx: number; dz: number }>()
  for (const r of city.roads) if (r.c) for (let i = 0; i < r.p.length; i += 2) {
    const k = i + 3 < r.p.length ? i : i - 2, dx = r.p[k + 2] - r.p[k], dz = r.p[k + 3] - r.p[k + 1], l = Math.hypot(dx, dz) || 1
    car.set(`${r.p[i]},${r.p[i + 1]}`, { w: r.w, dx: dx / l, dz: dz / l })
  }
  for (const r of city.roads) {
    if (!r.c) {
      for (let i = 0; i < r.p.length; i += 2) {
        const key = `${r.p[i]},${r.p[i + 1]}`, s = car.get(key)
        if (!s || s.w < 5 || seen.has(key)) continue
        seen.add(key)
        for (let o = -s.w / 2 + 0.5; o < s.w / 2 - 0.2; o += 0.95) paint(r.p[i] - s.dz * o - s.dx * 1.4, r.p[i + 1] + s.dx * o - s.dz * 1.4, s.dx, s.dz, 2.8, 0.25)
      }
      continue
    }
    if (r.w < 7) continue
    const lanes = r.o ? Math.max(1, Math.round(r.w / 3.2)) : 2
    for (let i = 0; i + 3 < r.p.length; i += 2) {
      const [ax, az, bx, bz] = r.p.slice(i, i + 4), len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len
      for (let n = 1; n < lanes; n++) {
        const o = (n / lanes - 0.5) * r.w
        for (let d = 1; d + 2 < len; d += 6) paint(ax + dx * d - dz * o, az + dz * d + dx * o, dx, dz, 2, 0.08)
      }
    }
  }
  return b.mesh(mat, false)
}
