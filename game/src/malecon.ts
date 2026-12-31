import * as THREE from 'three'
import { seeded } from './city'
import type { Collision } from './collision'
import { along, at, DEEP, DOWN, down, edge, FAN, fan, GAPS, GATE, guardMalecon, lengths, NORTH, OPEN, PILLAR, PLATFORM, RUN, SOUTH, spot, STAIRS, STEPS, stretches, WALL, type P2 } from './embankment'
import { railings } from './floridablanca'
import { bar, cyl } from './gardens'
import { park } from './maleconpark'
import { RAISED } from './places'
import { box, join, tinted } from './shapes'
import { dark } from './textures'

/**
 * Paseo del Malecón: the wall that kept the floods of the Segura out of the city, today a raised walk. White steps, a terrace of slate and the yellow gate
 * at its beginning, a low wall with benches on the street side, railings on the garden side, and stairs on both. Lines come from OpenStreetMap, the
 * rest from the official aerial photograph and photographs of the walk. The places of all this are in embankment.ts. See FACTS.md.
 */
const YELLOW = '#e2c069', CREAM = '#e9d9a6', WHITE = '#eeeadd', IRON = '#24282b', MARBLE = '#dedcd5', DARKER = '#b9b6ae', ROCK = ['#b4a488', '#a99a80', '#bfb095', '#9f9179', '#b8a98f', '#ada08a']

/** Shapes in pieces of 60 metres, so that what is far away or behind you costs nothing. */
export class Pieces {
  private cells = new Map<string, { hard: THREE.BufferGeometry[]; pos: number[]; uv: number[]; nor: number[] }>()
  private cell(x: number, z: number) { const k = `${Math.floor(x / 60)},${Math.floor(z / 60)}`; let c = this.cells.get(k); if (!c) this.cells.set(k, (c = { hard: [], pos: [], uv: [], nor: [] })); return c }
  /** Shapes around zero, turned by a and set down here. */
  add(x: number, z: number, a: number, y: number, ...g: THREE.BufferGeometry[]) {
    const m = new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z), to = this.cell(x, z).hard
    for (const o of g) { const q = o.index ? o.toNonIndexed() : o; if (q.getAttribute('uv')) q.deleteAttribute('uv'); to.push(q.applyMatrix4(m)) }
  }
  /** A box from one point to another. in: how far it reaches to the right of that way, out: to the left. */
  run(a: P2, b: P2, y0: number, y1: number, from: number, to: number, c: string, more = 0) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, m = (from + to) / 2
    this.add((a[0] + b[0]) / 2 + nx * m, (a[1] + b[1]) / 2 + nz * m, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0, box(l + more, y1 - y0, to - from, 0, (y0 + y1) / 2, 0, c))
  }
  /** A flat shape at a height, or a ring of upright sides below it. */
  flat(p: P2[], y: number, c: string) { const s = new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z))); this.raw(tinted(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, y, 0), c), p[0]) }
  /** Shapes that are already in their place. */
  raw(g: THREE.BufferGeometry, [x, z]: P2) { const q = g.index ? g.toNonIndexed() : g; if (q.getAttribute('uv')) q.deleteAttribute('uv'); this.cell(x, z).hard.push(q) }
  sides(p: P2[], y0: number, y1: number, c: string) { for (let i = 0; i + 1 < p.length; i++) this.quad([p[i][0], y0, p[i][1]], [p[i + 1][0], y0, p[i + 1][1]], [p[i + 1][0], y1, p[i + 1][1]], [p[i][0], y1, p[i][1]], c) }
  quad(a: number[], b: number[], c: number[], d: number[], colour: string) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals(); this.cell(a[0], a[2]).hard.push(tinted(g, colour)) }
  /** Railings on a see-through picture. */
  rail(a: P2, b: P2, y: number, h: number, y2 = y) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = l / 1.2, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, o = this.cell(a[0], a[1])
    for (const [p, up, s] of [[a, 0, 0], [b, 0, u], [b, 1, u], [a, 0, 0], [b, 1, u], [a, 1, 0]] as [P2, number, number][]) { o.pos.push(p[0], (p === a ? y : y2) + up * h, p[1]); o.uv.push(s, up ? 0.46 : 0.01); o.nor.push(nx, 0, nz) }
  }
  meshes(stone: THREE.Material, iron: THREE.Material) {
    return [...this.cells.values()].flatMap(c => {
      const out: THREE.Mesh[] = []
      if (c.hard.length) { const m = new THREE.Mesh(join(c.hard), stone); m.castShadow = m.receiveShadow = true; out.push(m) }
      if (c.pos.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(c.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(c.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(c.uv, 2)); const m = new THREE.Mesh(g, iron); m.receiveShadow = true; out.push(m) }
      for (const m of out) m.matrixAutoUpdate = false
      return out
    })
  }
}
const lathe = (p: P2[], c: string, n = 12) => tinted(new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n), c)
/** A vase of stone with a flame, on pillars. */
export const urn = (c: string, s = 1) => lathe(([[0.2, 0], [0.2, 0.06], [0.08, 0.14], [0.08, 0.2], [0.26, 0.38], [0.3, 0.56], [0.22, 0.68], [0.26, 0.74], [0.12, 0.84], [0.1, 1.02], [0, 1.16]] as P2[]).map(([x, y]) => [x * s, y * s]), c)

/** The walls of the walk with everything on them. */
function walls(o: Pieces) {
  const r = seeded(1737)
  for (const [line, gaps, south] of [[SOUTH, GAPS.south, true], [NORTH, GAPS.north, false]] as const) {
    const inn = south ? 1 : -1 // the walk is to the right of the way to the west, or to the left
    for (const [a, b] of stretches(line, gaps)) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, p = (s: number): P2 => [a[0] + dx * s, a[1] + dz * s], q = (from: number, to: number): [number, number] => inn > 0 ? [from, to] : [-to, -from]
      if (south) { // rubble below, plaster above
        o.run(a, b, 0, RAISED - 0.02, ...q(0.04, WALL), '#a5967c', 0.02)
        for (let y = 0, row = 0; row < 4; row++) { const h = [0.42, 0.36, 0.4, 0.3][row]; for (let s = row % 2 ? -0.35 : 0; s < l;) { const w = 0.55 + r() * 0.55, s0 = Math.max(0, s) + 0.015, s1 = Math.min(l, s + w) - 0.015; if (s1 - s0 > 0.06) { const u = p(s0), v = p(s1), f = 0.012 + r() * 0.02, e: P2 = [dz * f, -dx * f]; o.quad([u[0] + e[0], y + 0.015, u[1] + e[1]], [v[0] + e[0], y + 0.015, v[1] + e[1]], [v[0] + e[0], y + h - 0.015, v[1] + e[1]], [u[0] + e[0], y + h - 0.015, u[1] + e[1]], ROCK[Math.floor(r() * ROCK.length)]) } s += w } y += h }
      } else o.run(a, b, 0, RAISED - 0.02, ...q(0.02, WALL), '#cdbb93', 0.02)
      o.run(a, b, RAISED - 0.02, RAISED + 0.42, ...q(0, WALL), south ? CREAM : '#e6d296', 0.02); o.run(a, b, RAISED + 0.42, RAISED + 0.5, ...q(-0.04, WALL + 0.04), WHITE, 0.04)
      if (!south) { const e = (WALL / 2) * inn, m = (c: P2): P2 => [c[0] - dz * e, c[1] + dx * e]; o.rail(m(a), m(b), RAISED + 0.5, 0.55) }
    }
    // Square posts, and between every second pair a seat of stone with an iron back
    const long = lengths(line).at(-1)!, free = (s: number, d: number) => !gaps.some(g => s > g[0] - d && s < g[1] + d)
    for (let s = 1.2, i = 0; s < long; s += 7.8, i++) {
      if (free(s, 0.3)) { const { x, z, d } = along(line, s), a = -Math.atan2(d[1], d[0]), v = (WALL / 2) * inn; o.add(x - d[1] * v, z + d[0] * v, a, RAISED - 0.02, box(0.56, 0.86, 0.5, 0, 0.43, 0, YELLOW), box(0.68, 0.1, 0.62, 0, 0.91, 0, WHITE)) }
      if (!south || i % 2) continue
      const m = s + 3.9; if (m > long - 3 || !free(m, 5.6)) continue
      const { x, z, d } = along(line, m), a = -Math.atan2(d[1], d[0]); o.add(x, z, a, RAISED, box(3, 0.4, 0.5, 0, 0.2, 0.62, '#cfc4a8'), box(3.1, 0.08, 0.58, 0, 0.44, 0.62, WHITE))
      const e = (s: number): P2 => [x + d[0] * s - d[1] * 0.18, z + d[1] * s + d[0] * 0.18]; o.rail(e(-1.5), e(1.5), RAISED + 0.5, 0.42)
    }
  }
  // Where the map ends
  o.run(NORTH.at(-1)!, SOUTH.at(-1)!, 0, RAISED + 0.42, -0.1, 0.25, CREAM); o.run(NORTH.at(-1)!, SOUTH.at(-1)!, RAISED + 0.42, RAISED + 0.5, -0.14, 0.29, WHITE)
}

/** Stairs to the street and down to the garden. */
function stairs(o: Pieces) {
  for (const x of STAIRS) {
    const { d } = edge(x), a = -Math.atan2(d[1], d[0]), w = DEEP - WALL, m = (WALL + DEEP) / 2, tread = RUN / (STEPS - 1)
    for (let k = 1; k <= STEPS; k++) { const y = (RAISED * k) / STEPS; if (k === STEPS) { const [u, v] = at(x, OPEN + RUN + 0.01, m); o.add(u, v, a, 0, box(0.04, RAISED, w, 0, RAISED / 2, 0, DARKER)); continue } const s = OPEN + (k - 0.5) * tread, [u, v] = at(x, s, m); o.add(u, v, a, 0, box(tread, y, w, 0, y / 2, 0, '#a9a49a'), box(tread + 0.04, 0.05, w, -0.02, y - 0.025, 0, '#c9c3b6')) }
    { const [u, v] = at(x, 0, m); o.add(u, v, a, 0, box(OPEN * 2, 0.03, w + WALL, 0, 0.005, -WALL / 2, '#b7b1a5')) }
    // Its sides below the floor of the walk, with a rail above
    const c: P2[] = [at(x, -OPEN, 0), at(x, -OPEN, DEEP), at(x, OPEN + RUN, DEEP)]; o.sides(c, -0.02, RAISED, '#c7b48c'); o.run(c[0], c[1], RAISED, RAISED + 0.1, -0.12, 0.06, WHITE); o.run(c[1], c[2], RAISED, RAISED + 0.1, -0.12, 0.06, WHITE); o.rail(c[0], c[1], RAISED + 0.1, 0.92); o.rail(c[1], c[2], RAISED + 0.1, 0.92)
    o.run(at(x, OPEN, 0), at(x, OPEN + RUN, 0), 0, 0.01, 0.1, 0.2, CREAM); const h = (s: number, y: number): number[] => { const q = at(x, s, WALL + 0.12); return [q[0], y, q[1]] }; for (const g of [bar(h(OPEN, 0.95), h(OPEN + RUN, RAISED + 0.9), 0.025, IRON), bar(h(OPEN, 0), h(OPEN, 0.95), 0.025, IRON)]) o.raw(g, at(x, 0, 0))
    for (const s of [-OPEN - 0.05, OPEN + 0.05]) { const [u, v] = at(x, s, WALL / 2); o.add(u, v, a, 0, box(0.5, RAISED + 0.8, 0.5, 0, (RAISED + 0.8) / 2, 0, YELLOW), box(0.62, 0.1, 0.62, 0, RAISED + 0.85, 0, WHITE)) }
  }
  for (const g of DOWN) {
    const a = Math.atan2(g.dx, g.dz), long = (STEPS - 1) * g.deep, c = g.white ? MARBLE : '#b6b0a3'
    for (let k = 1; k < STEPS; k++) { const y = (RAISED * k) / STEPS, [u, v] = down(g, (STEPS - k - 0.5) * g.deep, 0); o.add(u, v, a, 0, box(g.half * 2, y, g.deep, 0, y / 2, 0, g.white ? '#bfbdb5' : '#a29c90'), box(g.half * 2, 0.05, g.deep + 0.04, 0, y - 0.025, 0.02, c)) }
    { const [u, v] = down(g, 0.02, 0); o.add(u, v, a, 0, box(g.half * 2, RAISED - 0.01, 0.06, 0, (RAISED - 0.01) / 2, 0, DARKER)) }
    for (const s of [-1, 1]) { // cheeks that go down with the steps
      const p = down(g, 0, s * (g.half + 0.12)), q = down(g, long + 0.2, s * (g.half + 0.12)); for (const t of [0, 1, 2, 3]) { const f = (k: number): P2 => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], y = RAISED * (1 - t / 4) + 0.3; o.run(f(t / 4), f((t + 1) / 4), 0, y, -0.12, 0.12, g.white ? '#d5d2c8' : CREAM); o.run(f(t / 4), f((t + 1) / 4), y, y + 0.06, -0.15, 0.15, WHITE) }
      const m = (d: number): P2 => down(g, d, s * (g.half - 0.02)); o.rail(m(0), m(long), RAISED + 0.1, 0.85, 0.1)
      const [u, v] = down(g, -WALL / 2, s * (g.half + 0.2)); o.add(u, v, a, RAISED - 0.02, box(0.56, 0.95, 0.5, 0, 0.47, 0, YELLOW), box(0.68, 0.1, 0.62, 0, 1, 0, WHITE))
      if (g.gate) o.add(u, v, a, RAISED, box(0.62, 2.7, 0.62, 0, 1.35, 0, '#e4d8b4'), box(0.8, 0.14, 0.8, 0, 2.7, 0, WHITE), tinted(new THREE.SphereGeometry(0.26, 12, 9).translate(0, 3.05, 0), '#e8dfc4')) // old gate of the Huerto del Cura
    }
  }
}

/** The white steps, the terrace and the two yellow pillars of the gate. */
function start(o: Pieces) {
  for (let k = 0; k < FAN.n; k++) { const y = PLATFORM - (RAISED * k) / STEPS, p = fan(k); o.flat([...p, spot(0, FAN.wide), spot(0, -FAN.wide)], y, k ? MARBLE : '#e6e4dd'); o.sides(p, y - 0.045, y, '#efede7'); o.sides(p, y - RAISED / STEPS, y - 0.045, DARKER) }
  const a = -Math.atan2(0.278, -0.96) // along the axis, to the west
  for (let k = 1; k <= STEPS - FAN.n; k++) { const y = PLATFORM + (RAISED * k) / STEPS, n = STEPS - FAN.n - k, s = -0.4 * n, [x, z] = spot(s / 2 + 0.06, 0); if (n) o.add(x, z, a, 0, box(-s + 0.12, y - 0.5, 10.8, 0, (y + 0.5) / 2, 0, DARKER), box(-s + 0.15, 0.045, 10.8, -0.02, y - 0.02, 0, MARBLE)); else { const [u, v] = spot(0.03, 0); o.add(u, v, a, 0, box(0.06, RAISED - 0.51, 10.8, 0, (RAISED + 0.49) / 2, 0, DARKER)) } }
  for (const s of [-1, 1]) {
    { const [x, z] = spot(-0.8, s * 5.65); o.add(x, z, a, 0, box(1.7, 1.75, 0.5, 0, 0.87, 0, YELLOW), box(1.82, 0.12, 0.62, 0, 1.8, 0, CREAM), box(0.62, 0.3, 0.62, -0.7, 1.98, 0, YELLOW), tinted(new THREE.CylinderGeometry(0.31, 0.31, 0.62, 12, 1, false, 0, Math.PI).rotateX(Math.PI / 2).translate(-0.7, 2.12, 0), CREAM)) }
    const wall = (p: P2, q: P2, side: number) => { const [f, t] = side > 0 ? [-0.02, 0.33] : [-0.33, 0.02]; o.run(p, q, 0, RAISED - 0.02, f, t, '#a9a59b'); o.run(p, q, RAISED - 0.02, RAISED + 0.42, f, t, YELLOW); o.run(p, q, RAISED + 0.42, RAISED + 0.52, f - 0.05, t + 0.05, CREAM, 0.08) }
    wall(spot(0, s * 5.6), spot(0, s * 7.3), -s); wall(spot(0, s * 7.2), s < 0 ? NORTH[0] : SOUTH[0], s < 0 ? -1 : 1)
    // The gate: a tall pillar with a vase, a wall with a rolled edge that leans against it, and a small pinnacle
    const [x, z] = spot(GATE, s * PILLAR), H = 4.3, m: THREE.BufferGeometry[] = [box(1.3, 0.5, 1.3, 0, 0.25, 0, '#d3b25c'), box(1.05, H - 0.5, 1.05, 0, H / 2 + 0.25, 0, YELLOW), box(0.7, H - 1.7, 1.13, 0, H / 2 + 0.15, 0, '#ecd083'), box(1.13, H - 1.7, 0.7, 0, H / 2 + 0.15, 0, '#ecd083')]
    for (const [w, y, h, c] of [[1.2, H, 0.12, CREAM], [1.42, H + 0.12, 0.14, CREAM], [1.55, H + 0.26, 0.1, '#f0e3b8'], [1, H + 0.36, 0.34, YELLOW], [1.14, H + 0.7, 0.1, CREAM]] as [number, number, number, string][]) m.push(box(w, h, w, 0, y + h / 2, 0, c))
    m.push(urn('#ecd68e', 1.25).translate(0, H + 0.8, 0)); for (const t of [0, 1, 2, 3]) m.push(tinted(new THREE.TorusGeometry(0.17, 0.05, 6, 12).translate(0, H + 0.5, 0.55).rotateY((t * Math.PI) / 2), CREAM))
    const curve: P2[] = [[0.5, 0], [2.15, 0], [2.15, 1.75], [1.75, 1.8], [1.62, 2], [1.4, 2.5], [1.05, 2.95], [0.78, 3.15], [0.5, 3.2]], side = new THREE.ExtrudeGeometry(new THREE.Shape(curve.map(([u, v]) => new THREE.Vector2(u, v))), { depth: 0.6, bevelEnabled: false }).translate(0, 0, -0.3).rotateY(s > 0 ? -Math.PI / 2 : Math.PI / 2)
    m.push(tinted(side, YELLOW), box(0.76, 0.12, 0.9, 0, 1.86, s * 1.92, CREAM), box(0.5, 0.6, 0.5, 0, 2.2, s * 1.95, YELLOW), tinted(new THREE.ConeGeometry(0.32, 1.05, 4).rotateY(Math.PI / 4).translate(0, 3.02, s * 1.95), '#ecd68e'), tinted(new THREE.SphereGeometry(0.11, 8, 6).translate(0, 3.6, s * 1.95), CREAM))
    o.add(x, z, a, RAISED, ...m)
  }
}

/** The black lamp of the walk and the garden: a post with two arms, and lanterns that stand on them. */
export function maleconLamp(): [THREE.BufferGeometry, THREE.BufferGeometry, THREE.Vector3] {
  const flat = (g: THREE.BufferGeometry) => { const q = g.index ? g.toNonIndexed() : g; if (q.getAttribute('uv')) q.deleteAttribute('uv'); return q }, m = [lathe([[0.2, 0], [0.2, 0.12], [0.14, 0.2], [0.14, 0.7], [0.09, 0.8], [0.07, 1], [0.05, 3.5], [0.08, 3.54], [0.05, 3.6], [0.04, 3.95], [0, 4.12]], IRON, 8), bar([-0.6, 3.62, 0], [0.6, 3.62, 0], 0.028, IRON)], glass: THREE.BufferGeometry[] = []
  for (const s of [-1, 1]) { m.push(bar([s * 0.05, 3.2, 0], [s * 0.42, 3.6, 0], 0.022, IRON, 5), cyl(0.05, 0.05, 0.12, s * 0.6, 3.6, 0, IRON, 6), tinted(new THREE.CylinderGeometry(0.03, 0.22, 0.2, 6).translate(s * 0.6, 4.3, 0), IRON), tinted(new THREE.CylinderGeometry(0.13, 0.1, 0.05, 6).translate(s * 0.6, 3.74, 0), IRON), cyl(0.02, 0.03, 0.14, s * 0.6, 4.38, 0, IRON, 5)); glass.push(tinted(new THREE.CylinderGeometry(0.19, 0.11, 0.44, 6).translate(s * 0.6, 3.98, 0))) }
  return [join(m.map(flat)), join(glass.map(flat)), new THREE.Vector3(0, 3.98, 0)]
}

export class Malecon {
  readonly group = new THREE.Group()
  private parts: { m: THREE.Mesh; at: THREE.Vector3; r: number }[]
  constructor(world: Collision) {
    guardMalecon(world)
    const o = new Pieces(), stone = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); walls(o); stairs(o); start(o)
    const water = new THREE.MeshLambertMaterial({ color: '#8fd0d6' }); water.onBeforeCompile = s => { s.uniforms.night = dark.night; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float night;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.1, 0.3, 0.34) * night;') }
    const pool = park(o), meshes = [...o.meshes(stone, railings()), new THREE.Mesh(pool, water)]
    this.parts = meshes.map(m => { m.matrixAutoUpdate = false; this.group.add(m); m.geometry.computeBoundingSphere(); const b = m.geometry.boundingSphere!; return { m, at: b.center, r: b.radius } })
  }
  draw(eye: THREE.Vector3) { for (const p of this.parts) p.m.visible = Math.hypot(eye.x - p.at.x, eye.z - p.at.z) < 330 + p.r }
}
