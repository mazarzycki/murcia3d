import * as THREE from 'three'
import { seeded, type City } from './city'
import type { Collision } from './collision'
import { air } from './horizon'
import { buildCastle } from './castle'
import { handrails, type HillPath } from './hillPaths'
import type { P3 } from './carver'
import { M, PHOTO_CODE, photos } from './materials'
import { dark } from './textures'

/** hill.bin is made by mapbuilder/build_hill.py from the official heights: the rock of Monteagudo, and a low hill west of it. */
interface Info { step: number; x: number; z: number; columns: number; rows: number; sea: number; paths: HillPath[] }
/** The middle of the rock. */
export const SUMMIT = { x: 2621, z: -4098 }
/** Up to this distance the rock is a real thing in the city. From further away it is drawn behind everything, like the mountains. */
const NEAR = 780
/** You can walk up slopes up to this steepness (height for each metre). */
const STEEP = 0.95
/** Beside the paths each square of the ground is cut into FINE x FINE smaller ones, so the drawn ground is level from edge to edge. */
const FINE = 3

/** Makes a material fade in the air like the mountains, not in the fog of the city, and lets it be seen from everywhere. */
export function seenFromFar<T extends THREE.Material>(mat: T): T {
  const before = mat.onBeforeCompile
  ;(mat as unknown as { fog: boolean }).fog = false
  mat.onBeforeCompile = (s, r) => {
    before.call(mat, s, r)
    Object.assign(s.uniforms, { airHaze: air.haze, airLow: air.low, airFar: air.far })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float airFar; varying float vAirWay, vAirRise;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec3 way_ = (modelMatrix * vec4(transformed, 1.0)).xyz - cameraPosition; vAirWay = length(way_); vAirRise = way_.y / vAirWay;
        if (airFar > 0.5) { gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + way_ / vAirWay * 600.0, 1.0); gl_Position.z = gl_Position.w * (0.99990 + 0.00008 * clamp((vAirWay - 400.0) / 8000.0, 0.0, 1.0)); } }`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 airHaze, airLow; varying float vAirWay, vAirRise;').replace('#include <opaque_fragment>', `{
        float k_ = smoothstep(160.0, 1100.0, vAirWay);
        outgoingLight = mix(outgoingLight, airHaze, k_ * clamp((1.0 - exp(-vAirWay / 21000.0)) * 0.92 + 0.12, 0.0, 0.9));
        outgoingLight = mix(outgoingLight, airLow, smoothstep(900.0, 2200.0, vAirWay) * (1.0 - smoothstep(-0.009, 0.009, vAirRise))); }
      #include <opaque_fragment>`)
  }
  return mat
}

function ground() {
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff' }), night = { value: 0 }
  mat.userData.night = night
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { colours: photos.colours, bumps: photos.bumps, relief: dark.relief, night })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float path; varying float vPath; varying vec3 vSpot, vWorldUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position; vWorldUp = normal; vPath = path;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray;
      uniform float night, relief; varying vec3 vSpot, vWorldUp; varying float vPath;
      ${PHOTO_CODE}
      float hash_(vec2 p){ p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float noise_(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash_(i), hash_(i + vec2(1.0, 0.0)), f.x), mix(hash_(i + vec2(0.0, 1.0)), hash_(i + 1.0), f.x), f.y); }
      float hash3_(vec3 p){ p = fract(p * vec3(0.1031, 0.1130, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
      float noise3_(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash3_(i), hash3_(i + vec3(1.0, 0.0, 0.0)), f.x), mix(hash3_(i + vec3(0.0, 1.0, 0.0)), hash3_(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
          mix(mix(hash3_(i + vec3(0.0, 0.0, 1.0)), hash3_(i + vec3(1.0, 0.0, 1.0)), f.x), mix(hash3_(i + vec3(0.0, 1.0, 1.0)), hash3_(i + 1.0), f.x), f.y), f.z); }
      // Broken rock: every block has its own direction and shade. xyz: how it leans, w: distance to the crack beside it.
      vec4 blocks_(vec3 p){ p.y *= 0.62; p += (vec3(noise3_(p * 1.3), noise3_(p * 1.3 + 11.0), noise3_(p * 1.3 + 23.0)) - 0.5) * 0.7 + (vec3(noise3_(p * 5.0 + 31.0), noise3_(p * 5.0 + 43.0), noise3_(p * 5.0 + 57.0)) - 0.5) * 0.34; vec3 i = floor(p - 0.5); float a = 9.0, b = 9.0; vec3 id_ = i;
        for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) for (int z = 0; z < 2; z++) { vec3 c = i + vec3(float(x), float(y), float(z)), q = c + 0.5 + (vec3(hash3_(c), hash3_(c + 17.0), hash3_(c + 31.0)) - 0.5) * 0.85 - p; float d = dot(q, q); if (d < a) { b = a; a = d; id_ = c; } else if (d < b) b = d; }
        return vec4(hash3_(id_ + 3.0) - 0.5, hash3_(id_ + 5.0) - 0.5, hash3_(id_ + 9.0) - 0.5, sqrt(b) - sqrt(a)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 up_ = normalize(vWorldUp);
        float big_ = noise_(vSpot.xz / 21.0), mid_ = noise_(vSpot.xz / 5.5 + 3.0), small_ = noise_(vSpot.xz / 1.1), steep_ = 1.0 - up_.y;
        float rock_ = smoothstep(0.30, 0.46, steep_ + (mid_ - 0.5) * 0.18), fine_ = 1.0 - smoothstep(50.0, 190.0, vAirWay), here_ = relief * (1.0 - smoothstep(14.0, 60.0, vAirWay)); // relief: 0 on low graphics
        vec4 tiny_b = vec4(0.0, 0.0, 0.0, 0.5); if (rock_ > 0.01 && here_ > 0.01) tiny_b = blocks_(vSpot * vec3(2.6, 3.4, 2.6) + 90.0);
        vec4 big_b = vec4(0.0, 0.0, 0.0, 0.5), small_b = big_b;
        if (rock_ > 0.01) { big_b = blocks_(vSpot / 4.2); if (fine_ > 0.01) small_b = blocks_(vSpot / 1.35 + 40.0); }
        float close_ = 1.0 - smoothstep(60.0, 260.0, vAirWay);
        vec3 soil_ = mix(vec3(0.165, 0.138, 0.102), vec3(0.262, 0.222, 0.166), big_ * 0.6 + mid_ * 0.4) * (0.86 + 0.26 * small_);
        soil_ = mix(soil_, vec3(0.205, 0.205, 0.125), smoothstep(0.52, 0.72, noise_(vSpot.xz / 2.6 + 11.0) * 0.6 + big_ * 0.45) * (0.8 - 0.45 * close_)); // shrubs seen from afar
        vec3 face_ = mix(vec3(0.40, 0.325, 0.25), vec3(0.47, 0.315, 0.215), smoothstep(0.5, 0.8, noise3_(vSpot / 6.0)));
        face_ = mix(face_, vec3(0.375, 0.345, 0.305), smoothstep(0.42, 0.75, noise3_(vSpot / 10.0 + 5.0)));
        face_ *= (0.88 + 0.24 * (big_b.x + big_b.y * 0.6)) * mix(0.8, 1.0, smoothstep(0.0, 0.04 + 0.3 * mid_, big_b.w)) * mix(1.0, (0.96 + 0.2 * small_b.x) * mix(0.86, 1.0, smoothstep(0.0, 0.12, small_b.w)), fine_) * (0.72 + 0.34 * noise3_(vSpot * 1.4) + 0.24 * noise3_(vSpot * vec3(0.5, 0.35, 0.5)));
        face_ *= mix(1.0, (0.93 + 0.2 * tiny_b.x) * mix(0.84, 1.0, smoothstep(0.0, 0.1, tiny_b.w)) * (0.8 + 0.4 * noise3_(vSpot * 9.0)), here_);
        vec3 track_ = vec3(0.345, 0.305, 0.245) * (0.88 + 0.24 * small_);
        vec2 on_ = onSurface(vSpot, up_); float stones_ = mix(1.0, dot(photoOf(${M.asphalt}, on_ * 2.1), vec3(0.42)) * 0.8 + 0.1, fine_ * 0.9);
        soil_ *= stones_ * (0.8 + 0.45 * noise_(vSpot.xz * 2.7)); track_ *= mix(1.0, stones_, 0.75); face_ *= mix(vec3(1.0), photoOf(${M.stone}, on_ * 0.8), fine_ * 0.85);
        diffuseColor.rgb = mix(mix(soil_, face_, rock_), track_, smoothstep(0.35, 0.65, vPath + (small_ - 0.5) * 0.25));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.74, 0.46) * night * 0.3 * rock_ * smoothstep(40.0, 88.0, vSpot.y) * (0.5 - 0.5 * normalize(vWorldUp).x);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 n_ = normalize(vWorldUp), slope_ = big_b.xyz * 0.85 + small_b.xyz * 0.6 * fine_ + (vec3(noise3_(vSpot * 0.55), noise3_(vSpot * 0.55 + 19.0), noise3_(vSpot * 0.55 + 37.0)) - 0.5) * 1.1 + (vec3(noise3_(vSpot * 2.1), noise3_(vSpot * 2.1 + 19.0), noise3_(vSpot * 2.1 + 37.0)) - 0.5) * 0.9 * fine_ + (tiny_b.xyz * 0.7 + (vec3(noise3_(vSpot * 7.0), noise3_(vSpot * 7.0 + 19.0), noise3_(vSpot * 7.0 + 37.0)) - 0.5) * 0.9) * here_; float r_ = rock_;
          vec3 lump_ = vec3(noise_(vSpot.xz * 1.3) - 0.5, 0.0, noise_(vSpot.zx * 1.3 + 9.0) - 0.5) * 0.5 * (1.0 - r_);
          normal = normalize(mat3(viewMatrix) * normalize(n_ + slope_ * r_ + lump_)); if (fine_ > 0.01) normal = normalize(mix(normal, mat3(viewMatrix) * bumpOf(${M.stone}, onSurface(vSpot, n_) * 0.8, normalize(n_ + slope_ * r_), 1.1), fine_ * (0.25 + 0.4 * r_))); }`)
  }
  return seenFromFar(mat)
}

export class Hill {
  readonly group = new THREE.Group()
  /** Lines of the paths, for the maps. */
  readonly paths: HillPath[]
  /** Lines you cannot walk through, as x, height, z. */
  readonly rails: P3[][]
  private info: Info
  private cm: Int16Array
  // The ground you see is also the ground you walk on: one net of triangles, found through the squares of the grid.
  private pos: number[] = []; private nor: number[] = []; private path: number[] = []; private idx: number[] = []
  private first: Int32Array; private list: Int32Array
  private beside = new Map<number, [HillPath, number][]>()
  constructor(data: ArrayBuffer) {
    const n = new Int32Array(data, 0, 1)[0]
    this.info = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, n)))
    this.cm = new Int16Array(data, 4 + n, this.info.columns * this.info.rows)
    this.paths = this.info.paths
    for (const q of this.paths) q.h.slice(1).forEach((_, k) => { // which pieces of path lie near each square
      const [ax, az, bx, bz] = q.p.slice(k * 2, k * 2 + 4), { step, x, z } = this.info, r = q.w / 2 + 4.5
      for (let i = Math.floor((Math.min(az, bz) - r - z) / step); i <= Math.floor((Math.max(az, bz) + r - z) / step); i++) for (let j = Math.floor((Math.min(ax, bx) - r - x) / step); j <= Math.floor((Math.max(ax, bx) + r - x) / step); j++) {
        const key = i * 4096 + j, l = this.beside.get(key)
        if (l) l.push([q, k]); else this.beside.set(key, [[q, k]])
      }
    })
    this.lay()
    const { step, x: x0, z: z0, rows, columns } = this.info, count = new Int32Array(rows * columns + 1), pos = this.pos, idx = this.idx
    const over = (t: number, each: (cell: number) => void) => {
      const X = [0, 1, 2].map(k => (pos[idx[t + k] * 3] - x0) / step), Z = [0, 1, 2].map(k => (pos[idx[t + k] * 3 + 2] - z0) / step)
      for (let i = Math.floor(Math.min(...Z) + 1e-6); i <= Math.floor(Math.max(...Z) - 1e-6); i++) for (let j = Math.floor(Math.min(...X) + 1e-6); j <= Math.floor(Math.max(...X) - 1e-6); j++) if (i >= 0 && j >= 0 && i < rows && j < columns) each(i * columns + j)
    }
    for (let t = 0; t < idx.length; t += 3) over(t, c => count[c + 1]++)
    for (let i = 0; i < rows * columns; i++) count[i + 1] += count[i]
    this.first = count.slice(); this.list = new Int32Array(count[rows * columns])
    for (let t = 0; t < idx.length; t += 3) over(t, c => { this.list[count[c]++] = t })
    this.rails = handrails(this.paths, (x, z) => this.at(x, z))
  }
  private cell(i: number, j: number) { return i < 0 || j < 0 || i >= this.info.rows || j >= this.info.columns ? -1 : this.cm[i * this.info.columns + j] }
  /** Height in the official grid, without the paths. */
  private rough(x: number, z: number) {
    const { step, x: x0, z: z0 } = this.info, u = (x - x0) / step, v = (z - z0) / step, j = Math.floor(u), i = Math.floor(v), s = u - j, t = v - i, h = (i: number, j: number) => Math.max(0, this.cell(i, j))
    return ((h(i, j) * (1 - s) + h(i, j + 1) * s) * (1 - t) + (h(i + 1, j) * (1 - s) + h(i + 1, j + 1) * s) * t) / 100
  }
  /** The nearest path within a few metres: distance to its edge (negative on the path), and its height there. */
  private track(x: number, z: number) {
    const { step, x: x0, z: z0 } = this.info
    let edge = 99, y = 0, steps = false
    for (const [q, k] of this.beside.get(Math.floor((z - z0) / step) * 4096 + Math.floor((x - x0) / step)) ?? []) {
      const ax = q.p[k * 2], az = q.p[k * 2 + 1], dx = q.p[k * 2 + 2] - ax, dz = q.p[k * 2 + 3] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), e = Math.hypot(x - ax - dx * t, z - az - dz * t) - q.w / 2
      if (e < edge) { edge = e; y = q.h[k] + (q.h[k + 1] - q.h[k]) * t; steps = q.k === 'steps' }
    }
    return { edge, y, steps }
  }
  /** Height of the drawn ground at a corner of the net: level across the paths, a little lower under the steps. */
  private soil(x: number, z: number) {
    const o = this.track(x, z), k = Math.max(0, Math.min(1, (o.edge - 1.42) / 1.6)), h = this.rough(x, z)
    return o.edge > 3 ? h : (o.y - (o.steps ? 0.16 : 0)) * (1 - k) + h * k
  }
  private lay() {
    const { step, x: x0, z: z0, rows, columns } = this.info, small = step / FINE, wide = columns * FINE + 1, index = new Map<number, number>(), odd = (i: number, j: number, k: number) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s) - 0.5 }
    const fine = new Uint8Array(rows * columns)
    for (const key of this.beside.keys()) { const i = Math.floor(key / 4096), j = key % 4096; if (i >= 0 && j >= 0 && i < rows - 1 && j < columns - 1) { let e = 99; for (const a of [0, 0.5, 1]) for (const b of [0, 0.5, 1]) e = Math.min(e, this.track(x0 + (j + b) * step, z0 + (i + a) * step).edge); if (e < 3.1) fine[i * columns + j] = 1 } }
    const isFine = (i: number, j: number) => i >= 0 && j >= 0 && fine[i * columns + j] === 1
    /** A corner of the net, counted in small squares. */
    const point = (I: number, J: number): number => {
      const key = I * wide + J, known = index.get(key)
      if (known !== undefined) return known
      const i = I / FINE, j = J / FINE, a = Math.floor(i), b = Math.floor(j), corner = I % FINE === 0 && J % FINE === 0
      let x = x0 + J * small, z = z0 + I * small, y: number
      const touches = corner ? isFine(a, b) || isFine(a - 1, b) || isFine(a, b - 1) || isFine(a - 1, b - 1) : true, d = touches ? small : step
      const nx = this.soil(x - d, z) - this.soil(x + d, z), nz = this.soil(x, z - d) - this.soil(x, z + d), l = Math.hypot(nx, d * 2, nz), t = this.track(x, z)
      const seam = !corner && ((I % FINE === 0 && !(isFine(a, b) && isFine(a - 1, b))) || (J % FINE === 0 && !(isFine(a, b) && isFine(a, b - 1))))
      if (seam) { // on the border with a large square: exactly on its edge, or there would be gaps
        const [p, q, k] = I % FINE === 0 ? [point(I, b * FINE), point(I, b * FINE + FINE), j - b] : [point(a * FINE, J), point(a * FINE + FINE, J), i - a]
        y = this.pos[p * 3 + 1] * (1 - k) + this.pos[q * 3 + 1] * k
      } else {
        y = this.soil(x, z)
        if (y < 0.015) y = -0.2
        const loose = Math.min(1, Math.max(0, (0.7 - (d * 2) / l) * 4)) * 0.5 * (corner && touches ? 0 : touches ? (t.edge > 1.6 ? small : 0) : step) // corners in steep rock are moved aside, at most a quarter, so no triangle turns over
        x += odd(I, J, 1) * loose; z += odd(I, J, 2) * loose
      }
      this.pos.push(x, y, z); this.nor.push(nx / l, (d * 2) / l, nz / l); this.path.push(y > 0 ? Math.min(1, Math.max(0, 0.95 - t.edge * 0.5)) : 0)
      const at = this.pos.length / 3 - 1
      index.set(key, at)
      return at
    }
    const two = (I: number, J: number, n: number) => { const a = point(I, J), b = point(I, J + n), c = point(I + n, J), d = point(I + n, J + n); if (Math.max(this.pos[a * 3 + 1], this.pos[b * 3 + 1], this.pos[c * 3 + 1], this.pos[d * 3 + 1]) > 0) this.idx.push(a, c, b, b, c, d) }
    for (let i = 0; i + 1 < rows; i++) for (let j = 0; j + 1 < columns; j++) {
      if (isFine(i, j)) for (let a = 0; a < FINE; a++) for (let b = 0; b < FINE; b++) two(i * FINE + a, j * FINE + b, 1)
      else if (Math.max(this.cell(i, j), this.cell(i, j + 1), this.cell(i + 1, j), this.cell(i + 1, j + 1)) > 0) two(i * FINE, j * FINE, FINE)
    }
  }
  /** Height of the ground above the streets, in metres: exactly where it is drawn. */
  at(x: number, z: number) {
    const { step, x: x0, z: z0, rows, columns } = this.info, j = Math.floor((x - x0) / step), i = Math.floor((z - z0) / step)
    if (i < 0 || j < 0 || i >= rows || j >= columns) return 0
    const c = i * columns + j, { pos, idx, list } = this
    let y = 0
    for (let n = this.first[c]; n < this.first[c + 1]; n++) {
      const t = list[n], a = idx[t] * 3, b = idx[t + 1] * 3, d = idx[t + 2] * 3, ux = pos[b] - pos[a], uz = pos[b + 2] - pos[a + 2], vx = pos[d] - pos[a], vz = pos[d + 2] - pos[a + 2], px = x - pos[a], pz = z - pos[a + 2], den = ux * vz - uz * vx
      if (Math.abs(den) < 1e-9) continue
      const s = (px * vz - pz * vx) / den, w = (ux * pz - uz * px) / den
      if (s > -1e-6 && w > -1e-6 && s + w < 1 + 1e-6) y = Math.max(y, pos[a + 1] + (pos[b + 1] - pos[a + 1]) * s + (pos[d + 1] - pos[a + 1]) * w)
    }
    const o = this.track(x, z)
    if (o.steps && o.edge < 0.35 && o.y > 0.03) y = Math.max(y, o.y + (y - o.y) * Math.max(0, o.edge) / 0.35) // on the steps
    return y
  }
  /** On the hill, where no car can go? */
  covers(x: number, z: number) { const { step, x: x0, z: z0 } = this.info; return this.cell(Math.round((z - z0) / step), Math.round((x - x0) / step)) >= 0 }
  /** Holds somebody on foot back where the rock is too steep: slides along it, or stops. */
  walk(from: { x: number; z: number }, p: { x: number; z: number }) {
    if (!this.covers(p.x, p.z) && !this.covers(from.x, from.z)) return
    const steep = this.track(p.x, p.z).edge < 0 && this.track(from.x, from.z).edge < 0 ? 2 : STEEP // steps may be steeper
    const ok = (x: number, z: number) => { const d = Math.hypot(x - from.x, z - from.z); return d < 1e-6 || Math.abs(this.at(x, z) - this.at(from.x, from.z)) <= d * steep + 0.002 }
    if (ok(p.x, p.z)) return
    const dx = p.x - from.x, dz = p.z - from.z
    for (const a of [0.5, -0.5, 1, -1, 1.35, -1.35]) { // a little to the side
      const x = from.x + (dx * Math.cos(a) - dz * Math.sin(a)) * Math.cos(a), z = from.z + (dx * Math.sin(a) + dz * Math.cos(a)) * Math.cos(a)
      if (ok(x, z)) { p.x = x; p.z = z; return }
    }
    p.x = from.x; p.z = from.z
  }
  /** Tells the city about the rock: where cars must stop, and what the maps show. */
  join(city: City, world: Collision) {
    const { step, x: x0, z: z0, rows, columns } = this.info, low: number[][] = [], high: number[][] = [], on = (i: number, j: number) => this.cell(i, j) >= 0
    for (let i = 0; i < rows; i++) {
      const x = (j: number) => x0 + (j - 0.5) * step, z = z0 + (i - 0.5) * step
      for (const [to, least] of [[low, 0], [high, 3000]] as const) for (let j = 0, from = -1; j <= columns; j++) {
        const here = this.cell(i, j) >= least
        if (here && from < 0) from = j
        if (!here && from >= 0) { to.push([x(from), z - 0.2, x(j), z - 0.2, x(j), z + step + 0.2, x(from), z + step + 0.2]); from = -1 }
      }
      for (let j = 0; j < columns; j++) if (on(i, j)) {
        if (!on(i - 1, j)) world.addSlope([x(j), z, x(j + 1), z])
        if (!on(i + 1, j)) world.addSlope([x(j), z + step, x(j + 1), z + step])
        if (!on(i, j - 1)) world.addSlope([x(j), z, x(j), z + step])
        if (!on(i, j + 1)) world.addSlope([x(j + 1), z, x(j + 1), z + step])
      }
    }
    for (const r of this.rails) world.addRail(r.flatMap(([x, , z]) => [x, z]))
    city.hill = { low, high, paths: this.paths }
  }
  /** Shrubs on the slopes, before the plants of the city are drawn. */
  plant(city: City) {
    const own = (city.planted ??= []), r = seeded(83), { step, x: x0, z: z0, rows, columns } = this.info
    for (let i = 1; i < rows - 1; i++) for (let j = 1; j < columns - 1; j++) {
      if (this.cell(i, j) < 30) continue
      const x = x0 + (j + r() - 0.5) * step, z = z0 + (i + r() - 0.5) * step, k = r(), size = r(), y = this.at(x, z)
      const slope = Math.hypot(this.at(x + 1.5, z) - this.at(x - 1.5, z), this.at(x, z + 1.5) - this.at(x, z - 1.5)) / 3
      if (slope > 1.25 || k > 0.55 || Math.hypot(x - SUMMIT.x, z - SUMMIT.z) < 30 || this.track(x, z).edge < 0.9 || this.paths.some(q => Math.hypot(q.p[q.p.length - 2] - x, q.p[q.p.length - 1] - z) < 4.5)) continue
      own.push(x, z, size > 0.86 ? 8 : 6, size > 0.86 ? 0.7 + r() * 0.7 : 0.9 + r() * 0.9, 0.85 + r() * 0.4, y - 0.05 - slope * 0.3)
    }
  }
  build(world: Collision) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('path', new THREE.Float32BufferAttribute(this.path, 1))
    g.setIndex(this.idx)
    const land = new THREE.Mesh(g, ground())
    for (const m of [land, ...buildCastle(this.info.sea, (x, z) => this.at(x, z), this.paths, this.rails, (ring, top) => world.addRoom(ring, top))]) {
      m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = true; m.frustumCulled = false
      this.group.add(m)
    }
  }
  draw(camera: THREE.PerspectiveCamera, show: boolean, night: number) {
    this.group.visible = show
    for (const m of this.group.children) { const n = ((m as THREE.Mesh).material as THREE.Material).userData.night; if (n) n.value = night }
    const d = Math.hypot(camera.position.x - SUMMIT.x, camera.position.z - SUMMIT.z), sight = d > NEAR ? 700 : 1150
    air.far.value = d > NEAR ? 1 : 0
    if (camera.far !== sight) { camera.far = sight; camera.updateProjectionMatrix() }
    for (const m of this.group.children) if (m.userData.reach) m.visible = d < m.userData.reach
  }
}
export async function loadHill() {
  try {
    const res = await fetch('./world/hill.bin')
    return res.ok ? new Hill(await res.arrayBuffer()) : null
  } catch { return null }
}
