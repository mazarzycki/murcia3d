import * as THREE from 'three'
import { M, PHOTO_CODE, photos } from './materials'
import { dark } from './textures'

export type P2 = [number, number]
export type P3 = [number, number, number]
const cache = new Map<string, THREE.Color>()
/** Colours a little greyer than written, because the film look of the game makes them stronger again. */
const tone = (c: string) => {
  let o = cache.get(c)
  if (!o) { const h = { h: 0, s: 0, l: 0 }; o = new THREE.Color(c); o.getHSL(h); o.setHSL(h.h, h.s * 0.66, h.l); cache.set(c, o) }
  return o
}

/** How high a pointed arch rises for each metre of half its width. */
const GOTHIC = 1.45, OFF = (GOTHIC ** 2 - 1) / 2, SWEEP = Math.acos(OFF / (1 + OFF))
/** A pointed arch made of two arcs, from left (0) to right (1), one unit wide on each side. */
export const gothic = (t: number): P2 => { const s = t < 0.5 ? -1 : 1, a = SWEEP * 2 * Math.min(t, 1 - t); return [s * ((1 + OFF) * Math.cos(a) - OFF), (1 + OFF) * Math.sin(a)] }

/** Builds carved stone: straight pieces, turned columns, mouldings that run along a wall, figures. All sizes in metres. */
export class Carver {
  pos: number[] = []; nor: number[] = []; col: number[] = []; idx: number[] = []
  colour = '#dccdb0'
  /** Makes everything darker, for deep corners. */
  dim = 1
  /** 1 shows the blocks of the wall, 0 smooth stone, 2 rows of roof tiles. Round pieces are always smooth. */
  blocks = 1
  /** For pieces far above the ground: ornaments with fewer edges. */
  coarse = false
  private ca = 1; private sa = 0; private ox = 0; private oy = 0; private oz = 0
  /** Everything after this is drawn around this point, turned by `a` (radians, counter-clockwise from above). */
  at(x: number, z: number, a: number, y = 0) { this.ox = x; this.oz = z; this.oy = y; this.ca = Math.cos(a); this.sa = Math.sin(a); return this }
  /** The same for a piece on a wall or a roof: moves inside the current frame, draws, and goes back. */
  place(x: number, y: number, z: number, a: number, draw: () => void) {
    const [ca, sa, ox, oy, oz] = [this.ca, this.sa, this.ox, this.oy, this.oz]
    this.ox = ox + x * ca + z * sa; this.oz = oz - x * sa + z * ca; this.oy = oy + y
    this.ca = ca * Math.cos(a) - sa * Math.sin(a); this.sa = sa * Math.cos(a) + ca * Math.sin(a)
    draw()
    Object.assign(this, { ca, sa, ox, oy, oz })
  }
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, dim = 1, blocks = 0) {
    const { ca, sa } = this, c = tone(this.colour), k = this.dim * dim
    this.pos.push(this.ox + x * ca + z * sa, this.oy + y, this.oz - x * sa + z * ca)
    this.nor.push(nx * ca + nz * sa, ny, -nx * sa + nz * ca)
    this.col.push(c.r * k, c.g * k, c.b * k, blocks)
    return this.pos.length / 3 - 1
  }
  /** Four corners, counter-clockwise seen from outside. */
  quad(a: P3, b: P3, c: P3, d: P3, low = 1) {
    const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], wx = d[0] - b[0], wy = d[1] - b[1], wz = d[2] - b[2]
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = Math.hypot(nx, ny, nz)
    if (l < 1e-7) return
    const i = this.v(...a, nx / l, ny / l, nz / l, low, this.blocks); this.v(...b, nx / l, ny / l, nz / l, low, this.blocks); this.v(...c, nx / l, ny / l, nz / l, 1, this.blocks); this.v(...d, nx / l, ny / l, nz / l, 1, this.blocks)
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, bottom = false) {
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1])
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0])
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0])
    if (bottom) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1])
  }
  /** Turned on a lathe: pairs of radius and height. `from` and `arc` cut out a part, `squash` makes it flatter towards x. */
  lathe(x: number, y: number, z: number, profile: P2[], n = 12, from = 0, arc = Math.PI * 2, squash = 1, flat = false) {
    for (let i = 0; i + 1 < profile.length; i++) {
      const [r0, h0] = profile[i], [r1, h1] = profile[i + 1], l = Math.hypot(r1 - r0, h1 - h0)
      if (l < 1e-6) continue
      const out = (h1 - h0) / l, up = (r0 - r1) / l
      if (flat) { // with edges, for eight-sided towers
        for (let j = 0; j < n; j++) {
          const a = from + (arc * j) / n, b = from + (arc * (j + 1)) / n, p = (r: number, t: number, h: number): P3 => [x + Math.cos(t) * r * squash, y + h, z - Math.sin(t) * r]
          this.quad(p(r0, a, h0), p(r0, b, h0), p(r1, b, h1), p(r1, a, h1))
        }
        continue
      }
      const s = this.pos.length / 3
      for (let j = 0; j <= n; j++) {
        const a = from + (arc * j) / n, c = Math.cos(a), d = -Math.sin(a)
        this.v(x + c * r0 * squash, y + h0, z + d * r0, c * out, up, d * out); this.v(x + c * r1 * squash, y + h1, z + d * r1, c * out, up, d * out)
        if (j < n) this.idx.push(s + j * 2, s + j * 2 + 2, s + j * 2 + 3, s + j * 2, s + j * 2 + 3, s + j * 2 + 1)
      }
    }
  }
  ball(x: number, y: number, z: number, rx: number, ry: number, rz: number, n = 7, m = 4) {
    const s = this.pos.length / 3
    for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) {
      const t = (i / m) * Math.PI, a = (j / n) * Math.PI * 2, nx = Math.sin(t) * Math.cos(a), ny = Math.cos(t), nz = Math.sin(t) * Math.sin(a), l = Math.hypot(nx / rx, ny / ry, nz / rz)
      this.v(x + nx * rx, y + ny * ry, z + nz * rz, nx / rx / l, ny / ry / l, nz / rz / l)
      if (i < m && j < n) { const q = s + i * (n + 1) + j; this.idx.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1) }
    }
  }
  /** A round bar through points. `r` may change along the way. */
  bar(p: P3[], r: (k: number) => number, n = 5) {
    const s = this.pos.length / 3, d = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3()
    p.forEach((q, i) => {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]
      d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); u.set(1, 0, 0); if (Math.abs(d.x) > 0.9) u.set(0, 1, 0); w.crossVectors(d, u).normalize(); u.crossVectors(w, d)
      const k = r(i / (p.length - 1))
      for (let j = 0; j <= n; j++) {
        const t = (j / n) * Math.PI * 2, nx = u.x * Math.cos(t) + w.x * Math.sin(t), ny = u.y * Math.cos(t) + w.y * Math.sin(t), nz = u.z * Math.cos(t) + w.z * Math.sin(t)
        this.v(q[0] + nx * k, q[1] + ny * k, q[2] + nz * k, nx, ny, nz)
        if (i + 1 < p.length && j < n) { const m = s + i * (n + 1) + j; this.idx.push(m, m + n + 2, m + n + 1, m, m + 1, m + n + 2) }
      }
    })
  }
  /** A round shape with an oval cross-section along points: half height and half width at each of them. */
  loft(p: P3[], r: P2[], n = 12) {
    const s = this.pos.length / 3, d = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3()
    p.forEach((q, i) => {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]
      d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); w.crossVectors(d, u.set(0, 1, 0)).normalize(); u.crossVectors(w, d)
      for (let j = 0; j <= n; j++) {
        const t = (j / n) * Math.PI * 2, c = Math.cos(t), e = Math.sin(t), [h, k] = r[i]
        this.v(q[0] + u.x * c * h + w.x * e * k, q[1] + u.y * c * h + w.y * e * k, q[2] + u.z * c * h + w.z * e * k, u.x * c / h + w.x * e / k, u.y * c / h + w.y * e / k, u.z * c / h + w.z * e / k)
        if (i + 1 < p.length && j < n) { const m = s + i * (n + 1) + j; this.idx.push(m, m + n + 2, m + n + 1, m, m + 1, m + n + 2) }
      }
    })
  }
  /** A moulding along a wall. The path runs in x and z with the outside on its left-hand side when you look along it from above with z to the right and -x ahead. Profile: pairs of distance from the wall and height. */
  run(path: P2[], profile: P2[], closed = false) {
    const n = path.length, off = path.map((p, i): P2 => {
      const a = i || closed ? path[(i + n - 1) % n] : null, b = i < n - 1 || closed ? path[(i + 1) % n] : null, side = (q: P2, r: P2): P2 => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [-(r[1] - q[1]) / l, (r[0] - q[0]) / l] }
      const s = a && side(a, p), t = b && side(p, b)
      if (!s || !t) return (s ?? t)!
      const x = s[0] + t[0], z = s[1] + t[1], d = Math.max(0.5, (x * s[0] + z * s[1]))
      return [x / d, z / d]
    })
    for (let i = 0; i < (closed ? n : n - 1); i++) for (let j = 0; j + 1 < profile.length; j++) {
      const k = (i + 1) % n, q = (m: number, [o, y]: P2): P3 => [path[m][0] + off[m][0] * o, y, path[m][1] + off[m][1] * o]
      this.quad(q(i, profile[j]), q(k, profile[j]), q(k, profile[j + 1]), q(i, profile[j + 1]))
    }
  }
  /** A polygon lying flat, seen from above. */
  floor(ring: P2[], y: number) {
    const v = ring.map(([x, z]) => new THREE.Vector2(x, z)), t = THREE.ShapeUtils.triangulateShape(v, []), s = this.pos.length / 3
    for (const [x, z] of ring) this.v(x, y, z, 0, 1, 0, 1, this.blocks)
    for (const [a, b, c] of t) { const up = (v[b].x - v[a].x) * (v[c].y - v[a].y) - (v[b].y - v[a].y) * (v[c].x - v[a].x) < 0; this.idx.push(...(up ? [s + a, s + b, s + c] : [s + a, s + c, s + b])) }
  }
  /** Wall facing -x with an arched opening: a frame from r to r + w that stands out, and a dark field behind. */
  arch(x: number, y: number, z: number, half: number, high: number, w: number, out: number, field: string | null, pointed = false, n = 10) {
    const spring = high - half * (pointed ? GOTHIC : 1), at = (r: number): P2[] => {
      const p: P2[] = [[-r, 0], [-r, spring]]
      for (let i = 1; i < n * 2; i++) { const t = i / (n * 2), [u, v] = pointed ? gothic(t) : [-Math.cos(Math.PI * t), Math.sin(Math.PI * t)]; p.push([u * r, spring + v * r]) }
      return [...p, [r, spring], [r, 0]]
    }
    const inner = at(half), outer = at(half + w), c = this.colour
    for (let i = 0; i + 1 < inner.length; i++) {
      const [a, b, d, e] = [inner[i], inner[i + 1], outer[i + 1], outer[i]]
      this.quad([x - out, y + a[1], z + a[0]], [x - out, y + b[1], z + b[0]], [x - out, y + d[1], z + d[0]], [x - out, y + e[1], z + e[0]])
      this.quad([x - out, y + e[1], z + e[0]], [x - out, y + d[1], z + d[0]], [x + 0.02, y + d[1], z + d[0]], [x + 0.02, y + e[1], z + e[0]])
      this.quad([x + 0.3, y + a[1], z + a[0]], [x + 0.3, y + b[1], z + b[0]], [x - out, y + b[1], z + b[0]], [x - out, y + a[1], z + a[0]], 0.8)
    }
    if (field) {
      this.colour = field
      const s = this.pos.length / 3
      this.v(x - 0.03, y + spring, z, -1, 0, 0)
      inner.forEach(p => this.v(x - 0.03, y + p[1], z + p[0], -1, 0, 0))
      for (let i = 1; i <= inner.length; i++) this.idx.push(s, s + (i % inner.length) + 1, s + i)
      this.colour = c
    }
  }
  /** A flat shape on a wall facing -x: points are z and y. With `deep` it gets sides. */
  face(ring: P2[], x: number, deep = 0) {
    const v = ring.map(([z, y]) => new THREE.Vector2(z, y)), t = THREE.ShapeUtils.triangulateShape(v, []), s = this.pos.length / 3, turned = THREE.ShapeUtils.isClockWise(v)
    for (const [z, y] of ring) this.v(x, y, z, -1, 0, 0, 1, this.blocks)
    for (const [a, b, c] of t) { const up = (v[b].x - v[a].x) * (v[c].y - v[a].y) - (v[b].y - v[a].y) * (v[c].x - v[a].x) > 0; this.idx.push(...(up ? [s + a, s + b, s + c] : [s + a, s + c, s + b])) }
    if (deep) for (let i = 0; i < ring.length; i++) { const a = ring[turned ? (i + 1) % ring.length : i], b = ring[turned ? i : (i + 1) % ring.length]; this.quad([x, a[1], a[0]], [x + deep, a[1], a[0]], [x + deep, b[1], b[0]], [x, b[1], b[0]]) }
  }
  /** A moulding along a curve on a wall facing -x, running from left to right with the outside above. Profile: out of the wall, away from the curve. */
  hood(line: P2[], x: number, profile: P2[]) {
    const n = line.map((_, i): P2 => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] })
    for (let i = 0; i + 1 < line.length; i++) for (let j = 0; j + 1 < profile.length; j++) {
      const q = (k: number, [o, u]: P2): P3 => [x - o, line[k][1] + n[k][1] * u, line[k][0] + n[k][0] * u]
      this.quad(q(i, profile[j]), q(i + 1, profile[j]), q(i + 1, profile[j + 1]), q(i, profile[j + 1]))
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 4))
    g.setIndex(this.idx)
    return g
  }
}

/** Old pale sandstone: fine blocks, soft stains, grey streaks on the upper sides, and floodlights from below after dark. */
export function carvedStone(glow = 1) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { glow: { value: glow }, night: dark.night, relief: dark.relief, colours: photos.colours, bumps: photos.bumps })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot, vWorldUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position; vWorldUp = normal;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray;
      uniform float night, relief, glow;
      varying vec3 vSpot, vWorldUp;
      ${PHOTO_CODE}
      float dot_(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float cloud(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dot_(i), dot_(i + vec2(1.0, 0.0)), f.x), mix(dot_(i + vec2(0.0, 1.0)), dot_(i + 1.0), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 wn = normalize(vWorldUp);
        vec2 spot_ = onSurface(vSpot, wn);
        float stone_ = smoothstep(1.08, 1.3, diffuseColor.r / max(diffuseColor.b, 0.01)); // not the marble, the wood and the blue tiles
        float side_ = abs(wn.y) < 0.6 ? 1.0 : 0.0, along_ = vColor.a > 0.5 ? dot(vSpot.xz, vec2(-wn.z, wn.x)) : vSpot.x + vSpot.z;
        vec3 photo_ = photoOf(${M.stone}, spot_ * 1.35);
        diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(1.0), photo_, 0.42 * min(vColor.a, 1.0)), stone_);
        float big_ = cloud(vec2(along_ * 0.16, vSpot.y * 0.1)), run_ = cloud(vec2(along_ * 1.1, vSpot.y * 0.07 + 4.0));
        diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(1.05, 1.03, 1.0), vec3(0.8, 0.78, 0.76), smoothstep(0.45, 0.95, big_ * 0.55 + run_ * 0.55) * side_), stone_);
        float tiled_ = step(1.5, vColor.a);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.72, 0.73), stone_ * (1.0 - tiled_) * smoothstep(0.55, 0.95, wn.y) * 0.8);
        if (tiled_ > 0.5) { // round tiles in rows that run down the slope
          vec2 fall_ = length(wn.xz) > 0.02 ? normalize(wn.xz) : vec2(1.0, 0.0);
          float row_ = dot(vSpot.xz, vec2(-fall_.y, fall_.x)) / 0.42, down_ = dot(vSpot.xz, fall_) / 0.5, fine_ = 1.0 - smoothstep(0.25, 0.7, fwidth(row_));
          diffuseColor.rgb *= mix(1.0, 0.72 + 0.42 * abs(sin(row_ * 3.14159)), fine_) * mix(1.0, 0.9 + 0.2 * dot_(vec2(floor(row_), floor(down_))), fine_) * (0.86 + 0.3 * cloud(vSpot.xz * 0.35));
        }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (relief > 0.5) normal = normalize(mix(normal, normalize(mat3(viewMatrix) * bumpOf(${M.stone}, spot_ * 1.35, wn, 0.6) * faceDirection), stone_ * min(vColor.a, 1.0) * (1.0 - step(1.5, vColor.a))));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.72, 0.42) * night * glow * (0.35 + 0.65 * exp(-max(vSpot.y, 0.0) * 0.03)) * (0.13 + 0.26 * max(-wn.y, 0.0) + 0.4 * pow(0.5 + 0.5 * dot(wn, normalize(vec3(-0.75, -0.35, 0.56))), 2.0)) * (1.0 - 0.8 * step(1.5, vColor.a));')
  }
  return mat
}
