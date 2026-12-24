import * as THREE from 'three'
import { groupRings, seeded, type City, type Ring } from './city'
import { WATER_Y } from './collision'
import { buildLandmarks } from './landmarks'

const TILE = 200, BASE = 4
const WALLS = ['#e9d3a6', '#dfae78', '#e8c4a8', '#cf8f6a', '#f0e2c6', '#d9b98c', '#c9785a', '#ece3d4', '#e3bf7a', '#d8c9b4']
const ROOFS = ['#b56a48', '#c27a55', '#a9907a', '#b8a48e']
const GROUND = { road: '#5b5a5e', path: '#cdb591', park: '#7fa253', pave: '#bdb0a0', water: '#4f8a83' }

class Batch {
  pos: number[] = []
  nor: number[] = []
  col: number[] = []
  uv: number[] = []
  idx: number[] = []
  get count() { return this.pos.length / 3 }
  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, c: THREE.Color, u = 0, v = 0) {
    this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.col.push(c.r, c.g, c.b); this.uv.push(u, v)
  }
  wall(ax: number, az: number, bx: number, bz: number, y0: number, y1: number, c: THREE.Color, unitU: number, unitV: number) {
    const len = Math.hypot(bx - ax, bz - az)
    if (len < 0.05) return
    const nx = -(bz - az) / len, nz = (bx - ax) / len, n = this.count
    // Whole windows only: a very short wall gets the plain strip at the texture's edge.
    const u = len < 2 ? 0.08 : Math.max(1, Math.round(len / unitU)), v = (y1 - y0) / unitV
    this.vert(ax, y0, az, nx, 0, nz, c, 0, 0); this.vert(bx, y0, bz, nx, 0, nz, c, u, 0)
    this.vert(bx, y1, bz, nx, 0, nz, c, u, v); this.vert(ax, y1, az, nx, 0, nz, c, 0, v)
    this.idx.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  flat(rings: Ring[], y: number, c: THREE.Color, down = false) {
    const pts = rings.map(r => {
      const out: THREE.Vector2[] = []
      for (let i = 0; i < r.length; i += 2) out.push(new THREE.Vector2(r[i], r[i + 1]))
      return out
    })
    const n = this.count, all = pts.flat()
    for (const p of all) this.vert(p.x, y, p.y, 0, down ? -1 : 1, 0, c, p.x / 4, p.y / 4)
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(pts[0], pts.slice(1))) {
      const a = all[i], b = all[j], d = all[k]
      const up = (b.y - a.y) * (d.x - a.x) - (b.x - a.x) * (d.y - a.y) > 0 !== down
      this.idx.push(n + i, n + (up ? j : k), n + (up ? k : j))
    }
  }
  mesh(m: THREE.Material) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.idx)
    const mesh = new THREE.Mesh(g, m)
    mesh.matrixAutoUpdate = false
    return mesh
  }
}

function texture(draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#fff'
  g.fillRect(0, 0, 128, 128)
  draw(g)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** One window with shutters and a small balcony, repeated over every upper floor. */
const windows = () => texture(g => {
  g.fillStyle = '#e4ddd2'; g.fillRect(0, 122, 128, 6)
  g.fillStyle = '#6f5b48'; g.fillRect(34, 26, 60, 76)
  g.fillStyle = '#3f4f5c'; g.fillRect(40, 32, 48, 70)
  g.fillStyle = '#8aa3b0'; g.fillRect(40, 32, 22, 26)
  g.fillStyle = '#c9b79c'; g.fillRect(40, 32, 48, 14)
  g.fillStyle = '#4a4440'
  g.fillRect(26, 78, 76, 3); g.fillRect(26, 104, 76, 5)
  for (let x = 27; x < 102; x += 7) g.fillRect(x, 78, 2, 28)
})
/** Shop front for the ground floor: awning, glass and door. */
const shops = () => texture(g => {
  g.fillStyle = '#cfc4b4'; g.fillRect(0, 112, 128, 16)
  g.fillStyle = '#54483f'; g.fillRect(12, 34, 104, 90)
  g.fillStyle = '#52707c'; g.fillRect(18, 48, 56, 62)
  g.fillStyle = '#7fa0aa'; g.fillRect(18, 48, 20, 62)
  g.fillStyle = '#7a4b32'; g.fillRect(82, 46, 28, 78)
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f3e7d2' : '#a9583f'; g.fillRect(10 + i * 13.5, 24, 13.5, 18) }
})

export function buildCity(city: City): THREE.Group {
  const group = new THREE.Group(), tint = new THREE.Color()
  type Tile = { upper: Batch; base: Batch; plain: Batch }
  const tiles = new Map<string, Tile>()
  const tileAt = (x: number, z: number) => {
    const key = `${Math.floor(x / TILE)},${Math.floor(z / TILE)}`
    let t = tiles.get(key)
    if (!t) tiles.set(key, (t = { upper: new Batch(), base: new Batch(), plain: new Batch() }))
    return t
  }
  const middle = (r: Ring) => {
    let x = 0, z = 0
    for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1] }
    return tileAt((x * 2) / r.length, (z * 2) / r.length)
  }

  for (const b of city.buildings) {
    const t = middle(b.r[0]), wall = new THREE.Color(WALLS[b.s % WALLS.length])
    if (b.s < 0) { // churches and other monuments
      wall.set('#d8bd8c')
      for (const r of b.r) for (let i = 0; i < r.length; i += 2) {
        const j = (i + 2) % r.length
        t.plain.wall(r[i], r[i + 1], r[j], r[j + 1], 0, b.h, wall, 4, 4)
      }
      t.plain.flat(b.r, b.h, tint.set('#b97a54'))
      continue
    }
    const split = Math.min(BASE + 0.1, b.h)
    for (const r of b.r) for (let i = 0; i < r.length; i += 2) {
      const j = (i + 2) % r.length
      t.base.wall(r[i], r[i + 1], r[j], r[j + 1], 0, split, wall, 4.5, split)
      if (b.h > split) t.upper.wall(r[i], r[i + 1], r[j], r[j + 1], split, b.h, wall, 3.2, 3.1)
    }
    t.plain.flat(b.r, b.h, tint.set(ROOFS[(b.s >> 3) % ROOFS.length]))
  }
  for (const s of city.surfaces) middle(s.r[0]).plain.flat(s.r, s.k === 'water' ? WATER_Y : 0, tint.set(GROUND[s.k]))
  tint.set('#a08c74') // river walls face the water, so they run the other way round
  for (const r of city.river) for (let i = 0; i < r.length; i += 2) {
    const j = (i + 2) % r.length
    tileAt(r[i], r[i + 1]).plain.wall(r[j], r[j + 1], r[i], r[i + 1], WATER_Y, 0, tint, 4, 4)
  }

  tint.set('#c9b597')
  for (const line of city.rails) for (let i = 0; i + 3 < line.length; i += 2) {
    const [ax, az, bx, bz] = line.slice(i, i + 4), b = tileAt(ax, az).plain
    const len = Math.hypot(bx - ax, bz - az) || 1, nx = (-(bz - az) / len) * 0.12, nz = ((bx - ax) / len) * 0.12
    b.wall(ax + nx, az + nz, bx + nx, bz + nz, -0.7, 0.95, tint, 4, 4)
    b.wall(bx - nx, bz - nz, ax - nx, az - nz, -0.7, 0.95, tint, 4, 4)
    b.flat([[ax + nx, az + nz, bx + nx, bz + nz, bx - nx, bz - nz, ax - nx, az - nz]], 0.95, tint)
  }
  tint.set('#8d7c69')
  for (const rings of groupRings(city.deck)) middle(rings[0]).plain.flat(rings, -0.6, tint, true)

  // Open ground around the map, so the city does not end in mid-air.
  const [x0, z0, x1, z1] = city.bounds, far = 900, edge = new Batch()
  tint.set('#c4b08a')
  for (const [a, b, c, d] of [[x0 - far, z0 - far, x1 + far, z0], [x0 - far, z1, x1 + far, z1 + far], [x0 - far, z0, x0, z1], [x1, z0, x1 + far, z1]])
    edge.flat([[a, b, c, b, c, d, a, d]], 0, tint)
  group.add(edge.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })))

  const upperMat = new THREE.MeshLambertMaterial({ map: windows(), vertexColors: true })
  const baseMat = new THREE.MeshLambertMaterial({ map: shops(), vertexColors: true })
  const plainMat = new THREE.MeshLambertMaterial({ vertexColors: true })
  for (const t of tiles.values())
    for (const [batch, mat] of [[t.upper, upperMat], [t.base, baseMat], [t.plain, plainMat]] as const)
      if (batch.count) group.add(batch.mesh(mat))

  group.add(roadLines(city), ...trees(city), ...buildLandmarks(city))
  return group
}

function roadLines(city: City) {
  const b = new Batch(), c = new THREE.Color('#efe6d2')
  for (const r of city.roads) {
    if (!r.c || r.w < 7) continue
    for (let i = 0; i + 3 < r.p.length; i += 2) {
      const [ax, az, bx, bz] = r.p.slice(i, i + 4), len = Math.hypot(bx - ax, bz - az)
      const dx = (bx - ax) / len, dz = (bz - az) / len, w = 0.09
      for (let d = 1; d + 2 < len; d += 6) {
        const x = ax + dx * d, z = az + dz * d, ex = x + dx * 2, ez = z + dz * 2
        b.flat([[x - dz * w, z + dx * w, ex - dz * w, ez + dx * w, ex + dz * w, ez - dx * w, x + dz * w, z - dx * w]], 0.02, c)
      }
    }
  }
  return b.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
}

function trees(city: City) {
  const n = city.trees.length / 2, rnd = seeded(7)
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.2, 1, 5), new THREE.MeshLambertMaterial({ color: '#7c5b3f' }), n)
  const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: '#ffffff' }), n)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color()
  for (let i = 0; i < n; i++) {
    const x = city.trees[i * 2], z = city.trees[i * 2 + 1], h = 2.2 + rnd() * 1.6, s = 1.4 + rnd()
    trunk.setMatrixAt(i, m.compose(new THREE.Vector3(x, h / 2, z), q, new THREE.Vector3(1, h, 1)))
    crown.setMatrixAt(i, m.compose(new THREE.Vector3(x, h + s * 0.6, z), q, new THREE.Vector3(s, s * 0.9, s)))
    crown.setColorAt(i, c.setHSL(0.24 + rnd() * 0.06, 0.4, 0.3 + rnd() * 0.08))
  }
  return [trunk, crown]
}
