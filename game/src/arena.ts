import * as THREE from 'three'
import { seeded, type City } from './city'
import type { Collision, Vec } from './collision'
import { FIELD } from './league'
import { box, join, tinted } from './shapes'
import { Spectators } from './spectators'
import { dark } from './textures'

/**
 * Nueva Condomina, the ground of Real Murcia since 2006. Place, outline and size come from the map; the number of rows, their depth and
 * the distance to the pitch follow the published plans; colours and facade follow photographs. Details are simplified.
 * In its own frame x runs along the pitch to the north and z across it to the east. Tribuna Preferente is in the west.
 */
const CX = -1554.5, CZ = -6457.5
export const ARENA = 'Nueva Condomina'
export const toArena = (p: Vec): Vec => ({ x: -(p.z - CZ), z: p.x - CX })
export const fromArena = (x: number, z: number): Vec => ({ x: CX + z, z: CZ - x })
/** Compass direction in the world of a direction on the pitch. */
export const arenaHeading = (dx: number, dz: number) => Math.atan2(dz, -dx)

// The opening above the pitch, its round corners, and what lies how far behind the first row (o) and how high (y).
const A = 63.8, B = 44.5, R = 8, SIDE_A = A - R, SIDE_B = B - R
const LOW = { rows: 16, o: 1, y: 1.18, deep: 0.81, rise: 0.4 }, HIGH = { rows: 19, o: 15.6, y: 9.6, deep: 0.81, rise: 0.52 }
const BACK = HIGH.o + HIGH.rows * HIGH.deep, TOP = HIGH.y + HIGH.rows * HIGH.rise, WALL = 39.5, ROOF = { in: 12.5, out: 41, high: 26.2, low: 22.4 }, HEIGHT = 21
const RED = '#b01e26', DEEP = '#8e1a20', PALE = '#e9e7e1', GREY = '#b4b7b8', CONCRETE = '#a7a49d', DARK = '#23272b', STEEL = '#dfe2e3'
/** Along the ring one block of seats and its stairs take this many metres. */
const BLOCK = 12.6, AISLE = 1.25

/** The official names, by side: west, north, east, south. */
export const STANDS = ['Tribuna Preferente', 'Fondo Norte', 'Tribuna Lateral', 'Fondo Sur'] as const

/** "REAL MURCIA" in red seats on the lower tier of Tribuna Lateral, read from the other side: seven lines from top to bottom, two rows each. */
const GLYPHS: Record<string, string> = {
  R: '11110 10001 10001 11110 10100 10010 10001', E: '11111 10000 10000 11110 10000 10000 11111', A: '01110 10001 10001 11111 10001 10001 10001', L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001', U: '10001 10001 10001 10001 10001 10001 01110', C: '01111 10000 10000 10000 10000 10000 01111', I: '11111 00100 00100 00100 00100 00100 11111', ' ': '000 000 000 000 000 000 000',
}
const LINES = Array.from({ length: 7 }, (_, i) => [...'REAL MURCIA'].map(c => GLYPHS[c].split(' ')[i]).join('0')), DOT = 1.12
/** Is this seat red? x: metres along the pitch, row: counted from the grass. */
export const lettered = (x: number, row: number) => LINES[6 - Math.floor((row - 1) / 2)]?.[Math.floor(LINES[0].length / 2 - x / DOT)] === '1'

interface Post { cx: number; cz: number; nx: number; nz: number; s: number; side: 0 | 1 | 2 | 3 | -1; along: number }
/** Points around the pitch with the direction outwards. side: 0 west, 1 north, 2 east, 3 south, -1 a corner. */
function ring(): Post[] {
  const out: Post[] = [], add = (cx: number, cz: number, a: number, side: Post['side'], along: number) => out.push({ cx, cz, nx: Math.cos(a), nz: Math.sin(a), s: 0, side, along })
  const line = (x0: number, z0: number, x1: number, z1: number, a: number, side: Post['side']) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 6.2); for (let i = 0; i <= n; i++) add(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, a, side, (i / n - 0.5) * Math.hypot(x1 - x0, z1 - z0)) }
  const bend = (cx: number, cz: number, a: number) => { for (let i = 1; i < 10; i++) add(cx, cz, a + (i / 10) * (Math.PI / 2), -1, i / 10) }
  const H = Math.PI / 2
  line(-SIDE_A, -SIDE_B, SIDE_A, -SIDE_B, -H, 0); bend(SIDE_A, -SIDE_B, -H)
  line(SIDE_A, -SIDE_B, SIDE_A, SIDE_B, 0, 1); bend(SIDE_A, SIDE_B, 0)
  line(SIDE_A, SIDE_B, -SIDE_A, SIDE_B, H, 2); bend(-SIDE_A, SIDE_B, H)
  line(-SIDE_A, SIDE_B, -SIDE_A, -SIDE_B, 2 * H, 3); bend(-SIDE_A, -SIDE_B, 2 * H)
  return out
}
const at = (p: Post, o: number): [number, number] => [p.cx + p.nx * (R + o), p.cz + p.nz * (R + o)]
/** Distance along the ring, measured in the middle of a tier so that the stairs run straight up. */
function lengths(posts: Post[], o: number) {
  let s = 0
  const l = [0]
  for (let i = 1; i <= posts.length; i++) { const [x, z] = at(posts[i - 1], o), [u, v] = at(posts[i % posts.length], o); l.push((s += Math.hypot(u - x, v - z))) }
  return l
}
const outline = (o: number) => ring().flatMap(p => { const [x, z] = at(p, o), w = fromArena(x, z); return [w.x, w.z] })

/** Beds with palm trees and shrubs on both sides, beyond the paved square. */
const LAWNS = [[-62, -10], [10, 62]]
export interface Place { name: string; about: string; price: number; x: number; y: number; z: number; face: number }
/** Swaps the plain outline of the map for the real shape, and marks the ground. Only for the real city. */
export function addArena(city: City) {
  const b = city.buildings.find(q => q.s === -2 && Math.hypot(q.r[0][0] - CX, q.r[0][1] - CZ) < 200)
  if (!b) return false
  b.r = [outline(WALL)]
  b.h = HEIGHT
  b.e = Array(b.r[0].length / 2).fill(-1)
  city.palms = []
  for (const [x0, x1] of LAWNS) for (let x = x0 + 5; x < x1 - 3; x += 8.5) for (const z of [-137, -148]) { const p = fromArena(x + (z < -140 ? 3 : 0), z); city.palms.push(p.x, p.z) }
  return true
}
/** The columns in front of the main entrance, the posts of its canopy, the beds and the round columns at the corners. */
export function closeFront(world: Collision) {
  const front = -(B + WALL), quad = (x: number, z: number, w: number, d: number) => world.addThing([[-w, -d], [w, -d], [w, d], [-w, d]].flatMap(([a, b]) => { const p = fromArena(x + a, z + b); return [p.x, p.z] }), true)
  for (let x = -25; x <= 25; x += 10) quad(x, front - 0.3, 0.28, 0.45)
  for (const x of [-6.6, 6.6]) quad(x, front - 4.3, 0.15, 0.15)
}
/** Where you buy a ticket and go in: the main entrance in the west. */
export const door = fromArena(0, -(B + WALL + 3.4))

const lit = <T extends THREE.Material>(m: T, power = 0.55) => { // under floodlights after dark
  m.onBeforeCompile = s => {
    s.uniforms.night = dark.night
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float night;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(0.95, 1.0, 1.05) * night * ${power.toFixed(2)};`)
  }
  return m
}
function picture(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void, repeat = false) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const g = c.getContext('2d')!, t = new THREE.CanvasTexture(c)
  paint(g)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  return { t, g }
}

/** Surfaces that follow the ring around the pitch. */
class Loft {
  pos: number[] = []; col: number[] = []; uv: number[] = []
  constructor(private posts: Post[], private s: number[]) {}
  /** A strip from (o0, y0) to (o1, y1). u runs along the ring in units of `unit` metres, v from 0 to 1 across. */
  strip(o0: number, y0: number, o1: number, y1: number, colour: string, keep: (p: Post, q: Post) => boolean = () => true, unit = BLOCK, v0 = 0, v1 = 1) {
    const c = new THREE.Color(colour), n = this.posts.length
    for (let i = 0; i < n; i++) {
      const p = this.posts[i], q = this.posts[(i + 1) % n]
      if (!keep(p, q)) continue
      const [ax, az] = at(p, o0), [bx, bz] = at(q, o0), [cx, cz] = at(q, o1), [dx, dz] = at(p, o1), u0 = this.s[i] / unit, u1 = this.s[i + 1] / unit
      this.pos.push(ax, y0, az, bx, y0, bz, cx, y1, cz, ax, y0, az, cx, y1, cz, dx, y1, dz)
      this.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1)
      for (let k = 0; k < 6; k++) this.col.push(c.r, c.g, c.b)
    }
    return this
  }
  /** A piece of a row on the straight east side, from x0 down to x1. s: distance along the ring at x = 0. */
  piece(x0: number, x1: number, o0: number, y0: number, o1: number, y1: number, colour: string, s: number, unit: number, v0: number, v1: number) {
    const c = new THREE.Color(colour), u0 = (s - x0) / unit, u1 = (s - x1) / unit
    this.pos.push(x0, y0, B + o0, x1, y0, B + o0, x1, y1, B + o1, x0, y0, B + o0, x1, y1, B + o1, x0, y1, B + o1)
    this.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1)
    for (let k = 0; k < 6; k++) this.col.push(c.r, c.g, c.b)
  }
  geometry() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3))
    g.computeVertexNormals()
    return g
  }
}

const SHIRTS = ['#b3161f', '#b3161f', '#b3161f', '#a01a20', '#c42a30', '#c9363a', '#f1ece2', '#f1ece2', '#e6dccb', '#2f3a48', '#23262b', '#59616a', '#7d8f9c']
/** Everyone further away: a body and a head each, always there, so thousands cost very little. */
class FarCrowd {
  readonly mesh: THREE.InstancedMesh
  private u = { eye: { value: new THREE.Vector3() }, cheer: { value: 0 }, sad: { value: 0 }, time: { value: 0 } }
  constructor(seats: { m: THREE.Matrix4; c: THREE.Color }[], near: number) {
    const part = (g: THREE.BufferGeometry, kind: number) => { const o = tinted(g), n = o.getAttribute('position').count; o.setAttribute('part', new THREE.Float32BufferAttribute(new Float32Array(n).fill(kind), 1)); return o }
    const shape = join([part(new THREE.CylinderGeometry(0.17, 0.2, 0.55, 5, 1, true).scale(1.15, 1, 0.72).translate(0, 0.26, 0), 0), part(new THREE.OctahedronGeometry(0.13).scale(0.9, 1.15, 0.95).translate(0, 0.7, 0), 1)])
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true })
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u, { night: dark.night })
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute float part; uniform vec3 eye; uniform float cheer, sad, time;
        float luck(float n) { return fract(sin(dot(instanceMatrix[3].xz, vec2(12.98, 78.23)) + n * 37.7) * 43758.5); }`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          { vec3 d = instanceMatrix[3].xyz - eye;
            if (length(vec3(d.x, d.y * 0.7, d.z)) < ${near.toFixed(1)}) transformed *= 0.0; // the detailed people take over
            float wave = cheer * (0.55 + 0.45 * luck(1.0));
            transformed.y += max(0.0, sin(time * (7.0 + luck(3.0) * 3.0) + luck(8.0) * 9.0)) * 0.42 * wave + step(0.35, cheer) * 0.34 * step(0.12, luck(2.0));
            transformed.y -= sad * 0.06; }`)
        .replace('#include <color_vertex>', `#include <color_vertex>
          if (part > 0.5) vColor.rgb = mix(vec3(0.72, 0.42, 0.27), vec3(0.09, 0.055, 0.04), step(0.0, position.y - 0.735 + luck(5.0) * 0.03));`)
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float night;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(0.95, 1.0, 1.05) * night * 0.45;')
    }
    this.mesh = new THREE.InstancedMesh(shape, mat, seats.length)
    seats.forEach((q, i) => { this.mesh.setMatrixAt(i, q.m); this.mesh.setColorAt(i, q.c) })
    this.mesh.frustumCulled = false
    this.mesh.matrixAutoUpdate = false
  }
  draw(eye: THREE.Vector3, time: number, count: number, cheer: number, sad: number) {
    this.u.eye.value.copy(eye); this.u.time.value = time % 1000; this.u.cheer.value = cheer; this.u.sad.value = sad
    this.mesh.count = count
    this.mesh.visible = count > 0
  }
}

export interface ArenaState { eye: THREE.Vector3; time: number; full: number; cheer: number; sad: number; ball: { x: number; y: number; z: number } | null; board: { left: string; right: string; score: string; line: string; a: number; b: number }; seat: Place | null }

export class Arena {
  readonly group = new THREE.Group()
  /** Places you can buy a ticket for. */
  places: Place[] = []
  private inside = new THREE.Group()
  private board: ReturnType<typeof picture>
  private shown = ''
  private far: FarCrowd
  private close: Spectators
  private seats = 0
  private ball: THREE.Mesh
  private shadow: THREE.Mesh
  private lamps = new THREE.MeshBasicMaterial({ color: '#e8edf0', toneMapped: false })
  private adverts: THREE.Texture
  private flags: THREE.ShaderMaterial | null = null

  constructor(scene: THREE.Scene, private count = 1) {
    this.group.matrix.makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)).setPosition(CX, 0, CZ)
    this.group.matrixAutoUpdate = false
    this.group.add(this.inside)
    const posts = ring(), mid = (LOW.o + BACK) / 2, s = lengths(posts, mid), long = s[s.length - 1], blocks = Math.round(long / BLOCK), unit = long / blocks
    const solid = lit(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), extra: THREE.BufferGeometry[] = []
    const put = (g: THREE.BufferGeometry, p: Post, o: number, y: number, colour: string) => { const [x, z] = at(p, o); extra.push(tinted(g.rotateY(Math.atan2(p.nx, p.nz)).translate(x, y, z), colour)) } // local z points outwards
    /** A point on the ring at a distance along it. */
    const along = (d: number): Post => {
      let i = 0
      while (i < s.length - 2 && s[i + 1] < d) i++
      const p = posts[i], q = posts[(i + 1) % posts.length], k = (d - s[i]) / (s[i + 1] - s[i] || 1), nx = p.nx + (q.nx - p.nx) * k, nz = p.nz + (q.nz - p.nz) * k, l = Math.hypot(nx, nz)
      return { cx: p.cx + (q.cx - p.cx) * k, cz: p.cz + (q.cz - p.cz) * k, nx: nx / l, nz: nz / l, s: d, side: p.side === q.side ? p.side : -1, along: p.along + (q.along - p.along) * k }
    }

    // ---- stands
    const body = new Loft(posts, s), chairs = new Loft(posts, s), box_ = (p: Post) => p.side === 0 && Math.abs(p.along) < 40 // the boxes of Tribuna Preferente
    body.strip(0, 0, 0, LOW.y, PALE).strip(0, LOW.y, LOW.o, LOW.y, CONCRETE)
    const east = s[posts.findIndex(p => p.side === 2)] + SIDE_A
    const tier = (t: typeof LOW, seat: string) => {
      const keep = (p: Post, q: Post) => t !== LOW || p.side !== 2 || q.side !== 2 // those rows come below, with the letters
      for (let i = 0; i < t.rows; i++) {
        const o = t.o + i * t.deep, y = t.y + i * t.rise
        body.strip(o, y, o + t.deep, y, CONCRETE).strip(o + t.deep, y, o + t.deep, y + t.rise, '#948f87')
        chairs.strip(o + 0.3, y + 0.27, o + 0.62, y + 0.25, seat, keep, unit, 0, 0.42).strip(o + 0.62, y + 0.25, o + 0.72, y + 0.62, seat, keep, unit, 0.42, 1)
        if (t !== LOW) continue
        for (let x = SIDE_A; x > -SIDE_A + 0.01;) { // seats of one colour in one piece
          const red = lettered(x - 0.01, i)
          let end = x
          do end -= DOT / 2; while (end > -SIDE_A && lettered(end - 0.01, i) === red)
          end = Math.max(-SIDE_A, end)
          // Letters begin and end between two dots.
          const c = red ? '#c21f29' : seat
          chairs.piece(x, end, o + 0.3, y + 0.27, o + 0.62, y + 0.25, c, east, unit, 0, 0.42)
          chairs.piece(x, end, o + 0.62, y + 0.25, o + 0.72, y + 0.62, c, east, unit, 0.42, 1)
          x = end
        }
      }
    }
    tier(LOW, '#f2f1ec')
    tier(HIGH, '#c21f29')
    const lowTop = LOW.y + LOW.rows * LOW.rise, lowBack = LOW.o + LOW.rows * LOW.deep
    body.strip(lowBack, lowTop, HIGH.o, lowTop, CONCRETE).strip(HIGH.o, lowTop, HIGH.o, HIGH.y, PALE).strip(HIGH.o - 0.06, HIGH.y - 0.02, HIGH.o - 0.06, HIGH.y + 0.7, '#c9cdd0')
    body.strip(BACK, TOP, BACK + 2.6, TOP, CONCRETE).strip(BACK + 2.6, 0, BACK + 2.6, TOP + 1.3, PALE)
    // Stairs between the blocks, and dark ways out under the upper tier
    const steps: THREE.Matrix4[] = []
    for (let k = 0; k < blocks; k++) {
      const p = along((k + 0.5) * unit), a = Math.atan2(p.nx, p.nz)
      for (const t of [LOW, HIGH]) for (let i = 0; i < t.rows; i++) { const [x, z] = at(p, t.o + i * t.deep + t.deep * 0.72); steps.push(new THREE.Matrix4().makeRotationY(a).setPosition(x, t.y + i * t.rise + t.rise * 0.25, z)) }
      if (k % 2 === 0) { put(new THREE.BoxGeometry(2.5, 1.95, 0.12), p, HIGH.o - 0.04, lowTop + 0.98, '#16181b'); put(new THREE.BoxGeometry(2.9, 0.22, 0.3), p, HIGH.o - 0.1, lowTop + 2.08, RED) }
      put(new THREE.BoxGeometry(0.05, 0.9, HIGH.rows * HIGH.deep * 1.18).rotateX(-Math.atan2(HIGH.rise, HIGH.deep)).translate(0.62, 0, 0), p, HIGH.o + (HIGH.rows * HIGH.deep) / 2, (HIGH.y + TOP) / 2 + 0.55, '#8b9094')
    }
    const step = new THREE.InstancedMesh(tinted(new THREE.BoxGeometry(AISLE - 0.1, 0.24, 0.42), '#d5d2ca'), solid, steps.length)
    steps.forEach((m, i) => step.setMatrixAt(i, m))
    step.frustumCulled = false
    // Boxes with glass above Tribuna Preferente
    body.strip(BACK - 1.4, TOP - 0.4, BACK - 1.4, TOP + 2.9, '#6f8791', box_).strip(BACK - 2, TOP + 2.9, BACK + 2.6, TOP + 2.9, PALE, box_).strip(BACK - 2, TOP + 2.7, BACK - 2, TOP + 3.3, RED, box_)
    for (let x = -40; x <= 40; x += 4) extra.push(box(0.16, 3.3, 0.2, x, TOP + 1.25, -(B + BACK - 1.45), PALE))

    // ---- roof: a white ring on steel trusses with a red edge, open in the middle
    const up = (o: number) => ROOF.low + ((ROOF.out - o) / (ROOF.out - ROOF.in)) * (ROOF.high - ROOF.low)
    const cover = new Loft(posts, s)
    cover.strip(ROOF.in, ROOF.high, ROOF.out, ROOF.low, '#cfd3d4').strip(ROOF.in, ROOF.high - 0.35, ROOF.out, ROOF.low - 0.3, '#a9aeb0')
    cover.strip(ROOF.in, ROOF.high - 0.75, ROOF.in, ROOF.high + 0.3, RED).strip(ROOF.out, ROOF.low - 1, ROOF.out, ROOF.low + 0.25, RED)
    const beam = (p: Post, o0: number, y0: number, o1: number, y1: number, w: number, c = STEEL) => { const l = Math.hypot(o1 - o0, y1 - y0); put(new THREE.BoxGeometry(w, w, l).rotateX(-Math.atan2(y1 - y0, o1 - o0)), p, (o0 + o1) / 2, (y0 + y1) / 2, c) }
    const lamps: THREE.BufferGeometry[] = []
    const n = Math.round(long / 8.4)
    for (let k = 0; k < n; k++) {
      const p = along(((k + 0.25) * long) / n)
      beam(p, ROOF.in, up(ROOF.in) - 0.6, ROOF.out - 1, up(ROOF.out - 1) - 0.6, 0.26)
      beam(p, ROOF.in + 1, up(ROOF.in) - 1.6, BACK + 2, up(BACK + 2) - 3, 0.22)
      for (let q = 0; q < 6; q++) { const o = ROOF.in + 1 + q * 3.1; beam(p, o, up(o) - 1.7 - q * 0.2, o + (q % 2 ? -1.5 : 1.5), up(o) - 0.6, 0.12) }
      put(new THREE.CylinderGeometry(0.24, 0.24, up(BACK + 2) - TOP - 1, 10), p, BACK + 2.2, (up(BACK + 2) + TOP + 1) / 2 - 0.3, STEEL)
      for (let q = -1; q <= 1; q++) { const [x, z] = at(along(((k + 0.25) * long) / n + q * 2.1), ROOF.in + 1.2); lamps.push(tinted(new THREE.BoxGeometry(1.5, 0.12, 0.6).rotateY(Math.atan2(p.nx, p.nz)).translate(x, ROOF.high - 1.35, z))) }
    }
    for (const [o, y] of [[ROOF.in + 1, ROOF.high - 1.6], [ROOF.in + 9, up(ROOF.in + 9) - 2]]) cover.strip(o, y - 0.13, o, y + 0.13, STEEL)

    // ---- outside: grey panels, open corners with floors, red balconies above the main entrance
    const wall = new Loft(posts, lengths(posts, WALL)), straight = (p: Post, q: Post) => p.side >= 0 && p.side === q.side, centre = (p: Post, q: Post) => p.side === 0 && q.side === 0 && Math.abs((p.along + q.along) / 2) < 25
    wall.strip(WALL, 0, WALL, 4.4, '#ffffff', (p, q) => straight(p, q) && !centre(p, q), 12, 0, 0.22).strip(WALL, 4.4, WALL, HEIGHT - 0.6, '#ffffff', (p, q) => straight(p, q) && !centre(p, q), 12, 0.22, 1)
    body.strip(WALL, HEIGHT - 0.6, WALL, HEIGHT, RED, straight).strip(WALL, HEIGHT, BACK + 2.6, HEIGHT, GREY)
    body.strip(WALL - 1.2, 0, WALL - 1.2, HEIGHT - 0.4, '#39424a', centre)
    const corner = (p: Post, q: Post) => !straight(p, q)
    for (const y of [0.02, 4.4, 9.2, 14, 18.6]) body.strip(WALL, y, BACK + 2.6, y, CONCRETE, corner).strip(WALL, y - 0.3, WALL, y + 0.12, PALE, corner)
    for (const y of [5.5, 10.3, 15.1]) body.strip(WALL, y, WALL, y + 0.08, '#6c7276', corner).strip(WALL, y - 0.55, WALL, y - 0.49, '#6c7276', corner)
    body.strip(BACK + 2.9, 0, BACK + 2.9, HEIGHT, '#7f878b', corner)
    for (const p of posts) if (p.side < 0) put(new THREE.CylinderGeometry(0.32, 0.32, HEIGHT - 1, 10), p, WALL - 0.7, (HEIGHT - 1) / 2, PALE)
    const front = -(B + WALL)
    for (let f = 0; f < 4; f++) for (let k = 0; k < 5; k++) { // balconies behind red slats
      const x = -20 + k * 10, y = 3.6 + f * 3.9
      extra.push(box(9.4, 0.18, 1.7, x, y, front - 0.35, PALE), box(8.8, 2.3, 0.1, x, y + 2.4, front + 0.75, '#5c7683'))
      for (let i = 0; i < 9; i++) extra.push(box(9.2, 0.1, 0.05, x, y + 0.2 + i * 0.2, front - 1.2 + Math.abs(i - 4) * 0.02, i % 2 ? RED : DEEP))
    }
    for (let x = -25; x <= 25; x += 10) extra.push(box(0.55, HEIGHT - 1.2, 0.9, x, (HEIGHT - 1.2) / 2, front - 0.3, PALE))
    extra.push(box(52, 2.3, 0.6, 0, HEIGHT - 1, front - 0.7, '#4b545b'), box(14, 0.4, 4.4, 0, 3.4, front - 2.4, RED), box(0.3, 3.4, 0.3, -6.6, 1.7, front - 4.3, PALE), box(0.3, 3.4, 0.3, 6.6, 1.7, front - 4.3, PALE), box(12, 2.9, 0.1, 0, 1.5, front + 0.6, '#87a3ad'))
    const panel = lit(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: picture(1024, 1024, g => {
      g.fillStyle = '#b9bdbf'; g.fillRect(0, 0, 1024, 1024)
      const r = seeded(4), H = 1024 / HEIGHT
      for (let y = 0; y < 16; y++) for (let x = 0; x < 5; x++) { const v = 176 + r() * 16; g.fillStyle = `rgb(${v},${v + 4},${v + 6})`; g.fillRect(x * 205 + 2, y * 64 + 2, 201, 60) }
      g.fillStyle = 'rgba(160,40,45,.75)'; for (let y = 1; y < 5; y++) g.fillRect(0, y * 192, 1024, 5)
      for (const x of [150, 760]) for (let k = 0; k < 6; k++) { g.fillStyle = '#33434d'; g.fillRect(x, 90 + k * 110, 58, 84); g.fillStyle = 'rgba(190,215,230,.35)'; g.fillRect(x + 6, 96 + k * 110, 20, 70) }
      const ground = 1024 - 4.4 * H // doors at the foot
      g.fillStyle = '#8f9497'; g.fillRect(0, ground, 1024, 1024 - ground)
      for (const x of [330, 560]) { g.fillStyle = '#a5222a'; g.fillRect(x, 1024 - 3.1 * H, 180, 3.1 * H); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 88, 1024 - 3.1 * H, 4, 3.1 * H); for (let i = 0; i < 9; i++) g.fillRect(x, 1024 - 3 * H + i * 16, 180, 2) }
    }, true).t }), 0.12)
    const outside = new THREE.Mesh(wall.geometry(), panel)

    for (const [x0, x1] of LAWNS) {
      const w = x1 - x0
      extra.push(box(w, 0.05, 17, (x0 + x1) / 2, 0.03, -142.5, '#8f8672'))
      for (const z of [-134, -151]) extra.push(box(w + 0.5, 0.16, 0.25, (x0 + x1) / 2, 0.08, z, PALE))
      for (const x of [x0, x1]) extra.push(box(0.25, 0.16, 17, x, 0.08, -142.5, PALE))
    }
    // ---- pitch side: goals, benches, tunnel, corner flags
    for (const e of [-1, 1]) {
      for (const z of [-3.72, 3.72]) extra.push(tinted(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 10).translate(e * FIELD.x, 1.25, z), '#fff'))
      extra.push(tinted(new THREE.CylinderGeometry(0.06, 0.06, 7.5, 10).rotateX(Math.PI / 2).translate(e * FIELD.x, 2.5, 0), '#fff'))
      for (const z of [-FIELD.z, FIELD.z]) extra.push(tinted(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 6).translate(e * FIELD.x, 0.75, z), '#fff'), box(0.32, 0.22, 0.02, e * FIELD.x + 0.16, 1.38, z, RED))
      extra.push(box(9, 0.1, 1.9, e * 13, 2.2, -FIELD.z - 5.6, '#9fb6bf'), box(9, 2.1, 0.08, e * 13, 1.1, -FIELD.z - 6.5, '#9fb6bf'), box(8.4, 0.45, 0.6, e * 13, 0.5, -FIELD.z - 6, RED))
    }
    extra.push(box(4.6, 2.4, 0.2, 0, 1.2, -(B + 0.05), '#111'), box(5.2, 0.25, 3, 0, 2.5, -(B - 1.4), RED))
    const concrete = new THREE.Mesh(join([body.geometry(), cover.geometry(), ...extra].map(g => { const o = g.index ? g.toNonIndexed() : g; o.deleteAttribute('uv'); if (!o.getAttribute('normal')) o.computeVertexNormals(); return o })), solid)
    concrete.castShadow = concrete.receiveShadow = outside.castShadow = outside.receiveShadow = true
    const seatPicture = picture(1024, 64, g => {
      g.clearRect(0, 0, 1024, 64)
      const k = 1024 / unit, from = AISLE / 2 * k, wide = 0.5 * k // stairs in the middle of the block
      const row = (x0: number, x1: number) => { const c = Math.floor((x1 - x0) / wide), w = (x1 - x0) / c; for (let i = 0; i < c; i++) { const x = x0 + i * w; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x + 2.5, 0, w - 5, 38, [10, 10, 0, 0]); g.fill(); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x + 2.5, 30, w - 5, 8); g.fillStyle = '#d6d6d6'; g.fillRect(x + 2.5, 38, w - 5, 26); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 2.5, 60, w - 5, 4) } }
      row(0, 512 - from); row(512 + from, 1024)
    }, true).t
    const chair = new THREE.Mesh(chairs.geometry(), lit(new THREE.MeshLambertMaterial({ map: seatPicture, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.4 }), 0.5))
    this.inside.add(chair, step)
    this.group.add(concrete, outside, new THREE.Mesh(join(lamps), this.lamps))

    // ---- grass
    const px = 9, W = A * 2 * px, D = B * 2 * px
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(A * 2 + 1, B * 2 + 1).rotateX(-Math.PI / 2).translate(0, 0.03, 0), lit(new THREE.MeshLambertMaterial({ map: picture(W, D, g => {
      const r = seeded(78), X = FIELD.x * px, Z = FIELD.z * px
      g.fillStyle = '#4e773c'; g.fillRect(0, 0, W, D)
      for (let i = 0; i < 18; i++) { g.fillStyle = i % 2 ? '#48703a' : '#567f44'; g.fillRect(W / 2 - X + (X * 2 * i) / 18, D / 2 - Z - 20, (X * 2) / 18 + 1, Z * 2 + 40) }
      for (let i = 0; i < 30000; i++) { g.fillStyle = r() > 0.5 ? 'rgba(190,225,120,.12)' : 'rgba(15,50,10,.13)'; g.fillRect(r() * W, r() * D, 2, 3) }
      g.translate(W / 2, D / 2)
      g.strokeStyle = g.fillStyle = '#f6f8f1'
      g.lineWidth = 1.35
      g.strokeRect(-X, -Z, X * 2, Z * 2)
      g.beginPath(); g.moveTo(0, -Z); g.lineTo(0, Z); g.stroke()
      g.beginPath(); g.arc(0, 0, 9.15 * px, 0, 7); g.stroke()
      for (const e of [-1, 1]) {
        g.strokeRect(e > 0 ? X - 16.5 * px : -X, -20.16 * px, 16.5 * px, 40.32 * px); g.strokeRect(e > 0 ? X - 5.5 * px : -X, -9.16 * px, 5.5 * px, 18.32 * px)
        g.beginPath(); g.arc(e * (X - 11 * px), 0, 2.2, 0, 7); g.fill()
        g.beginPath(); g.arc(e * (X - 11 * px), 0, 9.15 * px, e > 0 ? Math.PI - 0.925 : -0.925, e > 0 ? Math.PI + 0.925 : 0.925); g.stroke()
        for (const f of [-1, 1]) { g.beginPath(); g.arc(e * X, f * Z, px, 0, 7); g.save(); g.clip(); g.beginPath(); g.arc(e * X, f * Z, px - 0.7, 0, 7); g.stroke(); g.restore() }
      }
      g.beginPath(); g.arc(0, 0, 2.2, 0, 7); g.fill()
    }).t }), 0.62))
    lawn.receiveShadow = true
    this.inside.add(lawn)
    const net = picture(64, 64, g => { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.strokeRect(0, 0, 64, 64) }, true).t, nets = new THREE.MeshBasicMaterial({ map: net, transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.6 })
    const mesh_ = (w: number, h: number) => { const g = new THREE.PlaneGeometry(w, h), uv = g.getAttribute('uv'); for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * w * 5, uv.getY(i) * h * 5); return g }
    for (const e of [-1, 1]) this.inside.add(new THREE.Mesh(mesh_(7.4, 2.5).rotateY(Math.PI / 2).translate(e * (FIELD.x + 1.9), 1.25, 0), nets), new THREE.Mesh(mesh_(7.4, 1.9).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(e * (FIELD.x + 0.95), 2.5, 0), nets), ...[-3.7, 3.7].map(z => new THREE.Mesh(mesh_(1.9, 2.5).translate(e * (FIELD.x + 0.95), 1.25, z), nets)))

    // ---- light boards around the pitch
    const ads = picture(2048, 64, g => {
      const l: [string, string, string][] = [['REAL MURCIA', '#b01e26', '#fff'], ['NubeCode', '#0f2f63', '#fff'], ['CASA LOLA', '#ffd23a', '#7a1d12'], ['¡VAMOS, MURCIA!', '#fff', '#b01e26'], ['Mercado de Verónicas', '#1f6b4a', '#fff'], ['MURCIA OPEN WORLD', '#1c4694', '#ffd23a']]
      l.forEach(([t, b, c], i) => { const w = 2048 / l.length; g.fillStyle = b; g.fillRect(i * w, 0, w + 1, 64); g.fillStyle = c; g.font = '700 38px Rubik, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, (i + 0.5) * w, 34, w - 24) })
    }, true).t
    this.adverts = ads
    const boards: THREE.BufferGeometry[] = [], sheet = (len: number, x: number, z: number, a: number) => { const g = new THREE.PlaneGeometry(len, 0.95).rotateX(-0.12).rotateY(a).translate(x, 0.52, z), uv = g.getAttribute('uv'); for (let i = 0; i < 4; i++) uv.setX(i, (uv.getX(i) * len) / 30); boards.push(g) }
    sheet(100, 0, FIELD.z + 4.2, Math.PI); for (const e of [-1, 1]) { sheet(24, e * 38, -FIELD.z - 4.2, 0); for (const f of [-1, 1]) sheet(24, e * (FIELD.x + 5), f * 17, e > 0 ? -Math.PI / 2 : Math.PI / 2) }
    const board = new THREE.MeshBasicMaterial({ map: ads, toneMapped: false }), rear = new THREE.MeshLambertMaterial({ color: '#2a2e33', side: THREE.BackSide })
    for (const g of boards) this.inside.add(new THREE.Mesh(g, board), new THREE.Mesh(g, rear))

    // ---- name above the entrance, and two screens
    const sign = picture(2048, 96, g => { g.fillStyle = '#4b545b'; g.fillRect(0, 0, 2048, 96); g.fillStyle = '#fff'; g.font = '700 74px Rubik, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ESTADIO NUEVA CONDOMINA', 1024, 52, 1900) }).t
    this.group.add(new THREE.Mesh(new THREE.PlaneGeometry(46, 2.1).rotateY(Math.PI).translate(0, HEIGHT - 1, front - 1.02), lit(new THREE.MeshLambertMaterial({ map: sign }), 0.8)))
    this.board = picture(1024, 576, () => {})
    const screen = new THREE.MeshBasicMaterial({ map: this.board.t, toneMapped: false })
    const corners = posts.map((p, i) => ({ p, i })).filter(o => o.p.side < 0 && Math.abs(o.p.along - 0.5) < 0.05)
    for (const { p } of [corners[1], corners[3]]) { // two of the four corners
      const [x, z] = at(p, 25), a = Math.atan2(-p.nx, -p.nz)
      this.inside.add(new THREE.Mesh(new THREE.PlaneGeometry(13.3, 7.5).rotateX(0.1).rotateY(a).translate(x, 19.4, z), screen))
      extra.length = 0
      put(new THREE.BoxGeometry(13.9, 8.1, 0.5).rotateX(-0.1), p, 25.45, 19.35, DARK)
      for (const e of [-5, 5]) put(new THREE.BoxGeometry(0.35, 6, 0.35).translate(e, 0, 0), p, 25.6, 14, '#4a4f54')
      this.inside.add(new THREE.Mesh(join([...extra]), solid))
    }

    // ---- people on the seats: whole rows, block by block
    const r = seeded(41), all: { x: number; y: number; z: number; m: THREE.Matrix4; c: THREE.Color; keen: number }[] = [], low = lengths(posts, 0)
    void low
    for (const t of [LOW, HIGH]) for (let i = 0; i < t.rows; i++) {
      const o = t.o + (i + 0.62) * t.deep, y = t.y + i * t.rise + 0.27
      for (let k = 0; k < blocks; k++) for (const half of [0, 1]) {
        const seats = Math.floor(((1 - AISLE / unit) / 2) * unit / 0.5), w = (unit - AISLE) / 2 / seats
        for (let q = 0; q < seats; q++) {
          const d = (k * unit + (half ? unit / 2 + AISLE / 2 : 0) + (q + 0.5) * w) % long, p = along(d), [x, z] = at(p, o)
          if (t === HIGH && p.side === 0 && Math.abs(p.along) < 41 && i > t.rows - 3) continue // boxes
          if (p.side < 0 && t === HIGH && i > 5 && corners.some((c, j) => j % 2 === 1 && Math.hypot(at(c.p, 25)[0] - x, at(c.p, 25)[1] - z) < 9)) continue // behind the screens
          const away = t === HIGH && p.side === 1 && p.along > 18 // guests sit in the north-east
          const keen = r() + (p.side === 3 ? -0.45 : 0) + (t === LOW ? -0.12 : 0) + (i / t.rows) * 0.25 + (p.side < 0 ? 0.12 : 0) + (away ? (r() < 0.4 ? 0 : 9) : 0) // Fondo Sur fills first
          all.push({ x, y, z, m: new THREE.Matrix4().makeRotationY(Math.atan2(-p.nx, -p.nz) + (r() - 0.5) * 0.35).setPosition(x, y, z), c: new THREE.Color(away ? ['#2456a6', '#e8e6df', '#24406b'][Math.floor(r() * 3)] : t === LOW && p.side === 2 && r() < 0.85 ? (lettered(x, i) ? '#b3161f' : '#f1ece2') : SHIRTS[Math.floor(r() * SHIRTS.length)]), keen }) // on Tribuna Lateral the shirts keep the letters readable
        }
      }
    }
    const taken = all.filter(q => q.keen < 0.76).sort((p, q) => p.keen - q.keen)
    this.seats = taken.length
    const NEAR = 13
    this.far = new FarCrowd(taken, NEAR)
    this.close = new Spectators(this.inside, taken, dark.night, [4.6, NEAR])
    this.inside.add(this.far.mesh)

    // ---- places you can choose: the middle of a block, not on the stairs
    const seat = (name: string, about: string, price: number, side: Post['side'], along_: number, t: typeof LOW, row: number) => {
      let best = 0, d = Infinity
      for (let k = 0; k < blocks; k++) for (const h of [0.22, 0.78]) { const q = (k + h) * unit, p = along(q), e = Math.abs(p.along - along_); if (p.side === side && e < d) { d = e; best = q } }
      const p = along(best), [x, z] = at(p, t.o + (row + 0.62) * t.deep)
      this.places.push({ name, about, price, x, y: t.y + row * t.rise + 0.27, z, face: Math.atan2(-p.nx, -p.nz) })
    }
    // Saved matches remember the number of the place, so new ones go at the end.
    seat('Fondo Sur', 'Behind the goal, with the loudest fans', 12, 3, 5, LOW, 12)
    seat('Tribuna Lateral', 'Close to the grass, on the halfway line', 20, 2, -4, LOW, 9)
    seat('Tribuna Preferente', 'High up in the west, the best view', 32, 0, 5, HIGH, 6)
    seat('Fondo Norte', 'Behind the other goal, near the guest fans', 12, 1, -6, HIGH, 3)

    // ---- names of the stands: on the wall between the tiers, and outside above the doors
    STANDS.forEach((name, i) => {
      const plate = (dark_: boolean) => lit(new THREE.MeshLambertMaterial({ map: picture(1024, 96, g => { g.fillStyle = dark_ ? RED : PALE; g.fillRect(0, 0, 1024, 96); g.fillStyle = dark_ ? '#fff' : RED; g.font = '700 78px Rubik, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name.toUpperCase(), 512, 52, 990) }).t }), 0.7)
      const put_ = (where: number, wide: number, high: number, o: number, y: number, out: boolean, m: THREE.Material) => {
        let p = posts[0], d = Infinity
        for (let k = 0; k < 400; k++) { const q = along((k / 400) * long), e = Math.abs(q.along - where); if (q.side === i && e < d) { d = e; p = q } }
        const [x, z] = at(p, o)
        ;(out ? this.group : this.inside).add(new THREE.Mesh(new THREE.PlaneGeometry(wide, high).rotateY(Math.atan2(out ? p.nx : -p.nx, out ? p.nz : -p.nz)).translate(x, y, z), m))
      }
      // Between two of the dark ways out, which are at every second flight of stairs
      const inner = plate(false), outer = plate(true), exits: number[] = []
      for (let k = 0; k < blocks; k += 2) { const p = along((k + 0.5) * unit); if (p.side === i) exits.push(p.along) }
      exits.sort((a, b) => a - b)
      const gaps = exits.slice(1).map((e, k) => (e + exits[k]) / 2)
      for (const w of gaps) put_(w, 17, 1.6, HIGH.o - 0.09, (lowTop + HIGH.y) / 2, false, inner)
      for (const w of i ? [-20, 20] : [-39, 39]) put_(w, 20, 1.88, WALL + 0.12, 5.4, true, outer)
    })

    // Big flags in Fondo Sur
    const wave = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { time: { value: 0 }, night: dark.night, up: { value: 0 } },
      vertexShader: `uniform float time, up; varying vec2 at; varying float bend; void main(){ at = uv; vec3 p = position; float t = time * 5.0 + instanceMatrix[3].z * 0.7; float a = sin(t * 0.45) * (0.35 + up * 0.5);
        bend = sin(uv.x * 7.0 - t * 1.4); p.z += bend * 0.22 * uv.x; float c = cos(a), s = sin(a); p.xy = vec2(c * p.x - s * p.y, s * p.x + c * p.y); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float night; varying vec2 at; varying float bend; void main(){ if (at.x < 0.0) discard; vec3 c = fract(at.y * 2.5) < 0.5 ? vec3(0.62, 0.03, 0.05) : vec3(0.92, 0.9, 0.86); if (at.x < 0.015) c = vec3(0.6); gl_FragColor = vec4(c * (0.82 + bend * 0.16) * mix(1.0, 0.8, night), 1.0); #include <colorspace_fragment>
      }`.replace('; #include', ';\n#include'),
    })
    const cloth = new THREE.PlaneGeometry(2.4, 1.6, 12, 3).translate(1.2, 2.1, 0), flags = new THREE.InstancedMesh(cloth, wave, 9)
    for (let i = 0; i < 9; i++) { const p = along(((s[posts.findIndex(q => q.side === 3)] + 8 + i * 6.6) % long)), [x, z] = at(p, LOW.o + (4 + (i * 5) % 9) * LOW.deep); flags.setMatrixAt(i, new THREE.Matrix4().makeRotationY(Math.atan2(-p.nx, -p.nz)).setPosition(x, LOW.y + (4 + (i * 5) % 9) * LOW.rise + 0.4, z)) }
    flags.frustumCulled = false
    this.flags = wave
    this.inside.add(flags)

    this.ball = new THREE.Mesh(tinted(new THREE.IcosahedronGeometry(0.11, 2), '#fbfbf8'), new THREE.MeshBasicMaterial({ vertexColors: true }))
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.2, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0c1a08', transparent: true, opacity: 0.45, depthWrite: false }))
    this.ball.visible = this.shadow.visible = false
    this.inside.add(this.ball, this.shadow)
    scene.add(this.group)
  }
  quality(share: number) { this.count = share }

  draw(o: ArenaState) {
    const p = toArena(o.eye), away = Math.hypot(p.x, p.z)
    this.group.visible = away < 760
    if (!this.group.visible) return
    this.inside.visible = away < 320
    const eye = new THREE.Vector3(p.x, o.eye.y, p.z), n = away < 300 ? Math.round(this.seats * o.full * this.count) : 0
    this.lamps.color.set('#cfd5d8').lerp(new THREE.Color('#ffffff'), dark.night.value)
    if (!this.inside.visible) return
    this.far.draw(eye, o.time, n, o.cheer, o.sad)
    this.close.draw(eye, o.time, away < 130 ? n : 0, o.cheer, o.ball ?? { x: 0, z: 0 }, o.seat)
    if (this.flags) { this.flags.uniforms.time.value = o.time % 1000; this.flags.uniforms.up.value = o.cheer }
    this.adverts.offset.x = Math.floor(o.time / 7) / 6
    this.ball.visible = this.shadow.visible = !!o.ball
    if (o.ball) {
      const d = Math.hypot(o.ball.x - eye.x, o.ball.y - eye.y, o.ball.z - eye.z), k = Math.max(1, Math.min(2.3, d / 32)) // so it can be followed from the stands
      this.ball.position.set(o.ball.x, o.ball.y * 1 + 0.11 * (k - 1), o.ball.z)
      this.ball.scale.setScalar(k)
      this.shadow.position.set(o.ball.x, 0.05, o.ball.z)
      this.shadow.scale.setScalar(k * (1 + o.ball.y * 0.12))
    }
    const b = o.board, key = Object.values(b).join('|')
    if (key === this.shown) return
    this.shown = key
    const g = this.board.g, colour = (c: number) => `#${c.toString(16).padStart(6, '0')}`
    g.fillStyle = '#0b1118'; g.fillRect(0, 0, 1024, 576)
    g.fillStyle = '#b01e26'; g.fillRect(0, 0, 1024, 14); g.fillRect(0, 562, 1024, 14)
    g.textAlign = 'center'; g.textBaseline = 'middle'
    g.fillStyle = '#fff'; g.font = '700 220px Rubik, sans-serif'; g.fillText(b.score, 512, 260, 460)
    for (const [t, c, x] of [[b.left, b.a, 150], [b.right, b.b, 874]] as const) { g.fillStyle = colour(c); g.fillRect(x - 95, 110, 190, 120); g.fillStyle = '#fff'; g.font = '700 88px Rubik, sans-serif'; g.fillText(t, x, 310, 250) }
    g.fillStyle = '#ffd98a'; g.font = '600 74px Rubik, sans-serif'; g.fillText(b.line, 512, 470, 980)
    this.board.t.needsUpdate = true
  }
}
