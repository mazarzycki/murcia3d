import * as THREE from 'three'
import { groupRings, type City, type Ring } from './city'
import { Batch, buildChunk, partition, TILE, type Arrays, type Chunk, type ChunkData, type Many } from './chunk'
import { WATER_Y } from './collision'
import { onHospital } from './hospital'
import { bridgeStone, isBridge } from './puentes'
import { riverWater } from './river'
import { buildCathedral } from './cathedral'
import { buildLetters } from './condomina'
import { buildDryland } from './dryland'
import { buildNames, railMaterial } from './granvia'
import { box, join, tinted } from './shapes'
import { ROOFTOPS } from './roofs'
import { cityMaterial, dark, L, spillLight } from './textures'
import { buildTrees } from './trees'
import { CUT_Y } from './motorway'
import { wearMaterial } from './wear'

/** Load ahead of the fog, and keep a margin behind to avoid rebuilding tiles at every turn.
 * The menu camera orbits up to 235 m away from the point we load around. */
const FULL = { fog: 640, flyover: 640, load: 690, drop: 900 }
const LOW = { fog: 300, flyover: 490, load: 350, drop: 460 }
interface Loaded { group: THREE.Group; near: Scenery['near']; own: THREE.BufferGeometry[] }

/** Shows the pieces of the city around the player. Their shapes are made in a worker, one after the other. */
export class Scenery {
  readonly group = new THREE.Group()
  readonly water: THREE.MeshStandardMaterial
  /** Balconies and awnings are only shown close by, or within r metres if that is given. */
  /** beyond: only drawn from further away. */
  private near: { x: number; z: number; mesh: THREE.Mesh; r?: number; beyond?: boolean }[] = []
  private readonly distantTrees: THREE.InstancedMesh[]
  private range = FULL
  /** Models that stand out from the outline of their building, see cut in solid.ts. */
  readonly standOut: THREE.Mesh[]
  private parts: Map<string, ChunkData>
  private loaded = new Map<string, Loaded>()
  private asked = new Set<string>()
  private arrived: Chunk[] = []
  private worker: Worker | null = null
  /** The A-7 uses the same surface and shop textures as every other street. */
  private readonly surfaces = cityMaterial()
  get material() { return this.surfaces.material }
  private soft = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })
  private spill = spillLight()
  private wear = wearMaterial()
  private railing = railMaterial()
  private solid = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
  private shapes = { balcony: balconyShape(), awning: awningShape(), tops: ROOFTOPS.map(f => f()) }

  constructor(city: City, bays: number[], reflections: THREE.Texture) {
    this.parts = partition(city, bays)
    this.water = riverWater(reflections)
    const church = buildCathedral(city)
    for (const { mesh, reach } of church) if (reach) { mesh.geometry.computeBoundingSphere(); const c = mesh.geometry.boundingSphere!.center; mesh.visible = false; this.near.push({ x: c.x, z: c.z, mesh, r: reach }) }
    const plants = buildTrees(city)
    this.distantTrees = plants.filter(t => !t.userData.reach || t.userData.beyond)
    for (const mesh of plants) if (mesh.userData.reach) { const c = mesh.boundingSphere!.center; mesh.visible = false; this.near.push({ x: c.x, z: c.z, mesh, r: mesh.userData.reach as number, beyond: mesh.userData.beyond as boolean | undefined }) }
    this.standOut = church.map(c => c.mesh)
    this.group.add(...banks(city, this.material), ...plants, ...church.map(c => c.mesh), buildNames(city.buildings), buildLetters(city.buildings), buildDryland(city))
    try {
      this.worker = new Worker(new URL('./chunk.worker.ts', import.meta.url), { type: 'module' })
      this.worker.onmessage = e => { this.arrived.push(e.data as Chunk) }
      this.worker.onerror = () => { this.worker = null; this.asked.clear() } // then the page does the work itself
    } catch { /* no worker: the page does the work itself */ }
  }
  quality(low: boolean) {
    this.range = low ? LOW : FULL
    this.surfaces.quality(low)
    if (!low) for (const tree of this.distantTrees) tree.visible = true
  }
  fog(flying: boolean) { return flying ? this.range.flyover : this.range.fog }
  detail(x: number, z: number, reach: number) {
    for (const n of this.near) {
      const far = (n.r || reach) + 50
      n.mesh.visible = (Math.abs(n.x - x) < far && Math.abs(n.z - z) < far) !== !!n.beyond
    }
    // Trees are grouped separately from the street tiles. Keep the whole group until its last tree is out of sight.
    if (this.range === LOW) for (const tree of this.distantTrees) {
      if (tree.userData.beyond && !tree.visible) continue // its close-up version is on
      const { center, radius } = tree.boundingSphere!
      tree.visible = (center.x - x) ** 2 + (center.z - z) ** 2 < (this.range.fog + radius) ** 2
    }
  }
  private far(c: { x: number; z: number }, x: number, z: number) { return Math.hypot(Math.max(c.x - x, 0, x - c.x - TILE), Math.max(c.z - z, 0, z - c.z - TILE)) }
  /** Share of the pieces within r metres that are there, 0 to 1. */
  ready(x: number, z: number, r = this.range.load) {
    let all = 0, there = 0
    for (const c of this.parts.values()) if (this.far(c, x, z) < r) { all++; if (this.loaded.has(c.key)) there++ }
    return all ? there / all : 1
  }
  /** Fetches what comes into view and drops what is far behind. */
  update(x: number, z: number, hurry = false) {
    this.spill.visible = dark.night.value > 0.02
    for (let n = hurry ? 6 : 1; n && this.arrived.length; n--) {
      const c = this.arrived.shift()!, p = this.parts.get(c.key)!
      this.asked.delete(c.key)
      if (this.far(p, x, z) < this.range.drop && !this.loaded.has(c.key)) this.show(c)
    }
    for (const key of this.loaded.keys()) if (this.far(this.parts.get(key)!, x, z) > this.range.drop) this.drop(key)
    while (this.asked.size < (this.worker ? 3 : 1)) {
      let best: ChunkData | null = null, d = this.range.load
      for (const c of this.parts.values()) { if (this.loaded.has(c.key) || this.asked.has(c.key)) continue; const e = this.far(c, x, z); if (e < d) { d = e; best = c } }
      if (!best) break
      this.asked.add(best.key)
      if (this.worker) this.worker.postMessage(best)
      else { this.arrived.push(buildChunk(best)); break }
    }
  }
  private drop(key: string) {
    const l = this.loaded.get(key)!
    this.group.remove(l.group)
    l.own.forEach(g => g.dispose())
    l.group.traverse(o => { if (o instanceof THREE.InstancedMesh) o.dispose() })
    this.near = this.near.filter(n => !l.near.includes(n))
    this.loaded.delete(key)
  }
  private show(c: Chunk) {
    const group = new THREE.Group(), own: THREE.BufferGeometry[] = [], near: Scenery['near'] = []
    const body = (a: Arrays | null, m: THREE.Material, shadow: boolean) => { if (a) { const o = mesh(a, m, shadow); own.push(o.geometry); group.add(o) } }
    body(c.body, this.material, true)
    body(c.water, this.water, false)
    body(c.lines, this.material, false)
    body(c.rails, this.railing, false)
    for (const l of c.fine) { const o = mesh(l.a, this.material, true); o.visible = false; own.push(o.geometry); group.add(o); near.push({ x: l.x, z: l.z, mesh: o, r: l.r }) }
    if (c.shade) {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(c.shade.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(c.shade.col, 4))
      const o = new THREE.Mesh(g, this.soft)
      own.push(g)
      group.add(o)
    }
    if (c.wear) {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(c.wear.pos, 3)); g.setAttribute('spot', new THREE.BufferAttribute(c.wear.spot, 3))
      own.push(g)
      group.add(new THREE.Mesh(g, this.wear))
    }
    if (c.spill) {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(c.spill.pos, 3)); g.setAttribute('surface', new THREE.BufferAttribute(c.spill.sur, 3))
      const o = new THREE.Mesh(g, this.spill)
      o.renderOrder = 1
      own.push(g)
      group.add(o)
    }
    const copies = (geo: THREE.BufferGeometry, l: Many) => {
      const n = l.m.length / 16, o = new THREE.InstancedMesh(geo, this.solid, n)
      o.instanceMatrix.set(l.m)
      if (l.c) o.instanceColor = new THREE.InstancedBufferAttribute(l.c, 3)
      o.castShadow = o.receiveShadow = true
      o.computeBoundingSphere()
      group.add(o)
      return o
    }
    c.tops.forEach((l, k) => { if (l.m.length) copies(this.shapes.tops[k], l) })
    for (const [list, geo] of [[c.balconies, this.shapes.balcony], [c.awnings, this.shapes.awning]] as const) for (const l of list) {
      const o = copies(geo, l)
      o.visible = false
      near.push({ x: l.x, z: l.z, mesh: o })
    }
    group.traverse(o => { o.matrixAutoUpdate = false })
    this.group.add(group)
    this.near.push(...near)
    this.loaded.set(c.key, { group, near, own })
  }
}

export function mesh(a: Arrays, m: THREE.Material, shadow = true) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(a.pos, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(a.nor, 3, true))
  g.setAttribute('color', new THREE.BufferAttribute(a.col, 3, true))
  g.setAttribute('surface', new THREE.BufferAttribute(a.sur, 3))
  g.setIndex(new THREE.BufferAttribute(a.idx, 1))
  const o = new THREE.Mesh(g, m)
  o.matrixAutoUpdate = false
  o.castShadow = shadow
  o.receiveShadow = true
  return o
}

/** What exists only once: river banks, bridges, the motorway cutting and the land far around the map. */
function banks(city: City, mat: THREE.Material) {
  const b = new Batch(), tint = new THREE.Color('#b7a184'), edges = [city.area, city.outer.area]
  const onBorder = (x: number, z: number) => edges.some(r => { // the river flows on here
    for (let i = 0; i < r.length; i += 2) {
      const ax = r[i], az = r[i + 1], dx = r[(i + 2) % r.length] - ax, dz = r[(i + 3) % r.length] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < 0.4) return true
    }
    return false
  })
  const steps = (rings: Ring[], bottom: number, dim: number) => { // walls that face the inside
    for (const r of rings) for (let i = 0; i < r.length; i += 2) {
      const j = (i + 2) % r.length, len = Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1])
      if (onBorder(r[i] * 0.7 + r[j] * 0.3, r[i + 1] * 0.7 + r[j + 1] * 0.3) && onBorder(r[i] * 0.3 + r[j] * 0.7, r[i + 1] * 0.3 + r[j + 1] * 0.7)) continue
      b.wall(r[j], r[j + 1], r[i], r[i + 1], bottom, 0, tint, L.stone, len / 4, -bottom / 4, dim)
    }
  }
  steps([...city.river, ...city.outer.river], WATER_Y, 0.6)
  tint.set('#a9a096')
  steps(city.cut, CUT_Y, 0.75)
  tint.set('#d6c3a4')
  if (!city.sample) bridgeStone(b)
  for (const line of city.rails) if (city.sample || !(isBridge(line) || onHospital(line))) for (let i = 0; i + 3 < line.length; i += 2) {
    const [ax, az, bx, bz] = line.slice(i, i + 4)
    const len = Math.hypot(bx - ax, bz - az) || 1, nx = (-(bz - az) / len) * 0.12, nz = ((bx - ax) / len) * 0.12
    b.wall(ax + nx, az + nz, bx + nx, bz + nz, -0.7, 0.95, tint, L.stone, len / 4, 0.4)
    b.wall(bx - nx, bz - nz, ax - nx, az - nz, -0.7, 0.95, tint, L.stone, len / 4, 0.4)
    b.flat([[ax + nx, az + nz, bx + nx, bz + nz, bx - nx, bz - nz, ax - nx, az - nz]], 0.95, tint, 0)
  }
  tint.set('#8d7c69')
  for (const rings of groupRings(city.deck)) b.flat(rings, -0.6, tint, 0, true)
  // Open ground around the map, so the city does not end in mid-air.
  const [x0, z0, x1, z1] = city.outer.bounds, far = 900, edge = new Batch()
  tint.set('#cdb98f')
  edge.flat([[x0 - far, z0 - far, x1 + far, z0 - far, x1 + far, z1 + far, x0 - far, z1 + far], city.outer.area], 0, tint, 0)
  return [mesh(b.arrays!, mat), mesh(edge.arrays!, mat, false)]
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
