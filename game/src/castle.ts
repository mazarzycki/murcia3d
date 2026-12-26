import * as THREE from 'three'
import { Carver, type P2, type P3 } from './carver'
import { seeded } from './city'
import { seenFromFar } from './hill'

/**
 * The castle of Monteagudo and the statue of Christ on top. The plan follows the official aerial photograph (PNOA), the heights and the towers
 * were measured on photographs from Wikimedia Commons against the known height of the statue (14 m). No photograph is used in the game.
 * Numbers are metres east and north of the middle of the city, and metres above the sea, like on the plans.
 */
const EARTH = '#cbb193', EDGE = '#b59a7a', BRICK = '#a86f52', CREAM = '#d5cab4', WHITE = '#ece8de', IRON = '#3d3a36', STONE = '#a8987f'
/** The statue looks over the plain to the city: south-west. */
export const LOOKS = THREE.MathUtils.degToRad(215)
export const STATUE = { east: 2620, north: 4087 }

/** Walls of rammed earth: layers as high as an arm, holes of the old scaffolding, rain marks. */
function rammed(glow: number) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
  const night = { value: 0 }
  mat.userData.night = night
  mat.onBeforeCompile = s => {
    s.uniforms.night = night
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot, vWorldUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position; vWorldUp = normal;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float night; varying vec3 vSpot, vWorldUp;
      float hash_(vec2 p){ p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float noise_(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash_(i), hash_(i + vec2(1.0, 0.0)), f.x), mix(hash_(i + vec2(0.0, 1.0)), hash_(i + 1.0), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 up_ = normalize(vWorldUp); float along_ = abs(up_.x) > abs(up_.z) ? vSpot.z : vSpot.x, wall_ = step(abs(up_.y), 0.6);
        float near_ = 1.0 - smoothstep(40.0, 240.0, vAirWay);
        if (vColor.a > 0.5 && vColor.a < 1.5) {
          float row_ = vSpot.y / 0.86, layer_ = floor(row_), seam_ = 1.0 - smoothstep(0.0, 0.09, min(fract(row_), 1.0 - fract(row_)));
          float hole_ = 1.0 - smoothstep(0.05, 0.075, length(vec2((fract(along_ / 1.15 + 0.37 * layer_) - 0.5) * 1.15, (fract(row_) - 0.12) * 0.86)));
          float worn_ = noise_(vec2(along_ * 0.32, vSpot.y * 0.2)), rain_ = noise_(vec2(along_ * 1.3, vSpot.y * 0.09 + 3.0)), grain_ = noise_(vec2(along_, vSpot.y) * 4.0);
          diffuseColor.rgb *= (0.8 + 0.34 * worn_) * (0.95 + 0.09 * hash_(vec2(layer_, floor(along_ / 7.0)))) * (0.9 + 0.2 * grain_);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.7, 0.68, 0.66), smoothstep(0.6, 0.9, rain_) * 0.45 * wall_);
          diffuseColor.rgb *= 1.0 - wall_ * near_ * (seam_ * 0.17 + hole_ * 0.36);
        } else if (vColor.a > 1.5) { // brick
          float row_ = vSpot.y / 0.115, off_ = mod(floor(row_), 2.0) * 0.5, joint_ = max(1.0 - smoothstep(0.0, 0.16, min(fract(row_), 1.0 - fract(row_))), 1.0 - smoothstep(0.0, 0.07, min(fract(along_ / 0.26 + off_), 1.0 - fract(along_ / 0.26 + off_))));
          float sharp_ = 1.0 - smoothstep(12.0, 70.0, vAirWay);
          diffuseColor.rgb *= (0.86 + 0.26 * noise_(vec2(along_, vSpot.y) * 0.7)) * mix(1.0, mix(0.9 + 0.2 * hash_(floor(vec2(along_ / 0.26 + off_, row_))), 1.35, joint_ * 0.6), sharp_);
        } else diffuseColor.rgb *= 0.92 + 0.13 * noise_(vec2(along_ * 0.7, vSpot.y * 0.35));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.78, 0.52) * night * ${glow.toFixed(2)} * (0.4 + 0.6 * pow(0.5 + 0.5 * dot(normalize(vWorldUp), normalize(vec3(-0.5, -0.5, 0.7))), 2.0));`)
  }
  return seenFromFar(mat)
}

type Ground = (x: number, z: number) => number

export function buildCastle(sea: number, at: Ground, paths: { w: number; k: 'steps' | 'path'; p: number[] }[]): THREE.Mesh[] {
  const c = new Carver(), f = new Carver(), y = (alt: number) => alt - sea, r = seeded(17)
  const low = (e: number, n: number, d = 5) => { let q = 1e9; for (const a of [-d, 0, d]) for (const b of [-d, 0, d]) q = Math.min(q, at(e + a, -(n + b))); return q - 1.5 }
  /** A tower with a square plan: middle, half widths, turn, height above the sea. Its top is worn away unevenly. */
  const tower = (e: number, n: number, w: number, d: number, top: number, turn = 0, worn = 1) => {
    const foot = low(e, n, Math.max(w, d))
    c.blocks = 1
    c.place(e, 0, -n, turn, () => {
      const cut = w > 3 ? [-w, -w * 0.25, w * 0.45, w] : [-w, w * 0.2, w]
      for (let i = 0; i + 1 < cut.length; i++) {
        const t = y(top) - r() * 1.5 * worn, x0 = cut[i], x1 = cut[i + 1], k = 0.45 // a little wider at the foot
        c.colour = EARTH; c.dim = 0.93 + r() * 0.12
        const q = (x: number, z: number, h: number): P3 => { const o = h < t - 0.1 ? k : 0; return [x + (x === -w ? -o : x === w ? o : 0), h, z + Math.sign(z) * o] }
        c.quad(q(x0, d, foot), q(x1, d, foot), q(x1, d, t), q(x0, d, t)); c.quad(q(x1, -d, foot), q(x0, -d, foot), q(x0, -d, t), q(x1, -d, t))
        c.quad(q(x0, -d, foot), q(x0, d, foot), q(x0, d, t), q(x0, -d, t)); c.quad(q(x1, d, foot), q(x1, -d, foot), q(x1, -d, t), q(x1, d, t))
        c.colour = EDGE; const m = t + 0.25 + r() * 0.5; for (const [a, b] of [[[x0, d], [x1, d]], [[x1, d], [x1, -d]], [[x1, -d], [x0, -d]], [[x0, -d], [x0, d]]] as [P2, P2][]) c.quad([a[0], t, a[1]], [b[0], t, b[1]], [(x0 + x1) / 2, m, 0], [(x0 + x1) / 2, m, 0])
      }
    })
    c.dim = 1
  }
  /** A wall between two places. */
  const wall = (a: P2, b: P2, top0: number, top1: number, thick = 1) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 3.2)), ux = (b[0] - a[0]) / l, un = (b[1] - a[1]) / l, sx = -un * thick, sn = ux * thick
    c.blocks = 1
    for (let i = 0; i < n; i++) {
      const p: P2 = [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n], q: P2 = [a[0] + (b[0] - a[0]) * (i + 1) / n, a[1] + (b[1] - a[1]) * (i + 1) / n], t = y(top0 + (top1 - top0) * (i + 0.5) / n) - r() * 1.1, foot = Math.min(low(p[0], p[1], 2), low(q[0], q[1], 2))
      c.colour = EARTH; c.dim = 0.9 + r() * 0.1
      const v = (g: P2, s: number, h: number): P3 => [g[0] + sx * s, h, -(g[1] + sn * s)]
      c.quad(v(p, -1, foot), v(q, -1, foot), v(q, -1, t), v(p, -1, t)); c.quad(v(q, 1, foot), v(p, 1, foot), v(p, 1, t), v(q, 1, t))
      c.quad(v(p, 1, foot), v(p, -1, foot), v(p, -1, t), v(p, 1, t)); c.quad(v(q, -1, foot), v(q, 1, foot), v(q, 1, t), v(q, -1, t))
      c.colour = EDGE; c.quad(v(p, -1, t), v(q, -1, t), v(q, 1, t), v(p, 1, t))
    }
    c.dim = 1
  }
  // ---- the upper castle: a high block of rooms filled with earth, with towers all around
  const TOP: P2[] = [[2598, 4084], [2597, 4106], [2607, 4110], [2630, 4110], [2645, 4107], [2647, 4096], [2637, 4087], [2627, 4082], [2611, 4081]]
  const RIM = [146.8, 148.4, 149.4, 149.4, 149.4, 147.4, 146.4, 146.4, 146.4]
  TOP.forEach((p, i) => { const k = (i + 1) % TOP.length; wall(p, TOP[k], RIM[i], RIM[k], 0.9) })
  c.colour = '#b7a489'; c.blocks = 0; c.floor(TOP.map(([e, n]): P2 => [e, -n]), y(145.6))
  tower(2643, 4107.5, 6.4, 4.4, 151, -0.12, 0.6)
  tower(2629, 4112, 2.8, 2.6, 150); tower(2619.6, 4112.4, 3, 2.7, 149.6); tower(2610.6, 4112, 3, 2.6, 150)
  tower(2601.4, 4109, 2.9, 3, 149.6, 0.2); tower(2596.4, 4100, 2.6, 3.1, 148.8, 0.1); tower(2599.5, 4085.5, 2.8, 2.8, 147, 0.2, 0.5)
  tower(2648, 4097, 3, 3, 148, -0.3)
  // ---- the lower castle: a line of towers in the north and east
  const LOW: [number, number, number, number, number][] = [[2604.8, 4128.5, 3.8, 3.4, 130.6], [2616.6, 4133.5, 4, 3, 129.2], [2625.4, 4137, 3.6, 2.8, 124], [2644.8, 4136.5, 3.8, 2.8, 122.8], [2664.5, 4130.5, 3.4, 3, 123.6], [2675.8, 4123, 3.4, 3.2, 122]]
  LOW.forEach(([e, n, w, d, top], i) => { tower(e, n, w, d, top, [0.35, 0.3, 0.1, -0.15, -0.45, -0.7][i]); if (i) wall([LOW[i - 1][0], LOW[i - 1][1] - 1.5], [e, n - 1.5], Math.min(LOW[i - 1][4], top) - 1, Math.min(LOW[i - 1][4], top) - 1.2) })
  wall([2601, 4126], [2598, 4111], 131, 137); wall([2676, 4121], [2681, 4112], 118.5, 114); wall([2681, 4112], [2674, 4101], 113.5, 113); wall([2674, 4101], [2664, 4097], 113, 114.5)
  tower(2688.6, 4115, 1.9, 1.5, 118.6, -0.9, 2.6) // one tower stands alone and broken
  // ---- the pedestal: brick edges and pale fields, on a low building of brick
  const s = STATUE
  c.place(s.east, 0, -s.north, Math.PI * 1.5 - LOOKS, () => f.place(s.east, 0, -s.north, Math.PI * 1.5 - LOOKS, () => { // in this frame -x is where the statue looks
    const b0 = y(145.5), b1 = y(154.4), t = y(166.6)
    c.blocks = 2; c.colour = BRICK
    for (const [a, q] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) c.box(a * 3.7 - 1.5, a * 3.7 + 1.5, b0, b1 - (a < 0 ? 1.4 : 0), q * 3.7 - 1.5, q * 3.7 + 1.5)
    c.box(-4.4, 4.4, b0, b1 - 2.4, -4.4, 4.4)
    for (const [a, q] of [[1, -1], [1, 1], [-1, -1], [-1, 1]]) { c.colour = BRICK; c.box(a * 3.7 - 1.62, a * 3.7 + 1.62, b1 - 1.9, b1 - 1.6, q * 3.7 - 1.62, q * 3.7 + 1.62, true) }
    c.colour = '#3a322b'; c.blocks = 0
    for (const q of [-3.7, 3.7]) c.box(5.18, 5.24, b0 + 3.6, b0 + 4.5, q - 0.8, q + 0.8)
    const W = (h: number) => 3.75 - ((h - b0) / (t - b0)) * 0.85, edge = 0.95
    const side = (turn: number, draw: () => void) => c.place(0, 0, 0, turn, () => f.place(0, 0, 0, turn, draw))
    for (let k = 0; k < 4; k++) side((k * Math.PI) / 2, () => {
      const p = (h: number, z: number, out = 0): P3 => [-W(h) - out, h, z]
      c.blocks = 2; c.colour = BRICK
      for (const q of [-1, 1]) { const z = (h: number, e: number) => q * (W(h) - e); const l: P3[] = q < 0 ? [p(b0, z(b0, 0)), p(b0, z(b0, edge)), p(t, z(t, edge)), p(t, z(t, 0))] : [p(b0, z(b0, edge)), p(b0, z(b0, 0)), p(t, z(t, 0)), p(t, z(t, edge))]; c.quad(l[0], l[1], l[2], l[3]) }
      c.blocks = 0; c.colour = CREAM
      c.quad(p(b0, -W(b0) + edge, -0.18), p(b0, W(b0) - edge, -0.18), p(t, W(t) - edge, -0.18), p(t, -W(t) + edge, -0.18))
      c.colour = '#c3b69d'; c.quad(p(t - 1, -W(t) + edge, -0.02), p(t - 1, W(t) - edge, -0.02), p(t, W(t) - edge, -0.02), p(t, -W(t) + edge, -0.02))
      if (k === 0) { // the relief on the front: a seated figure with a child
        f.colour = WHITE
        const x = -W(y(160)) + 0.05, m = y(157.6)
        f.bar([[x, m - 0.4, -0.7], [x - 0.35, m + 0.5, 0.2], [x - 0.3, m + 1.9, 0.3], [x - 0.2, m + 3.1, 0.25]], q => 1.05 - q * 0.62, 9)
        f.bar([[x, m - 0.6, 0.8], [x - 0.4, m + 0.8, 0.7], [x - 0.3, m + 2, 0.4]], q => 0.7 - q * 0.3, 8); f.ball(x - 0.25, m + 3.75, 0.2, 0.42, 0.5, 0.42, 9, 7)
        f.bar([[x - 0.3, m + 0.9, -0.5], [x - 0.5, m + 1.7, -0.45], [x - 0.45, m + 2.3, -0.4]], q => 0.42 - q * 0.16, 7); f.ball(x - 0.45, m + 2.65, -0.4, 0.26, 0.3, 0.26, 8, 6)
        for (let i = 0; i < 12; i++) f.ball(x + 0.1, m - 0.9 + r() * 0.8, -1.4 + r() * 2.8, 0.35, 0.3 + r() * 0.25, 0.4 + r() * 0.3, 6, 4)
      }
    })
    c.colour = CREAM; c.blocks = 0; c.box(-3.25, 3.25, t, t + 0.35, -3.25, 3.25, true)
    f.colour = IRON
    for (let i = 0; i < 4; i++) f.place(0, 0, 0, (i * Math.PI) / 2, () => { for (const h of [0.55, 1.05]) f.bar([[-3.15, t + 0.35 + h, -3.15], [-3.15, t + 0.35 + h, 3.15]], () => 0.035, 4); for (let k = 0; k <= 4; k++) f.bar([[-3.15, t + 0.35, -3.15 + k * 1.575], [-3.15, t + 1.42, -3.15 + k * 1.575]], () => 0.04, 4); f.box(-3.6, -3.1, t + 1.5, t + 1.95, -2.7, -2.0, true) })
    christ(c, f, t + 0.35)
  }))
  // ---- the terrace below the cliff, and handrails beside the steps
  f.colour = STONE; f.blocks = 0
  const TERRACE: P2[] = [[2573, 4054.5], [2588, 4052.4], [2612, 4053], [2617, 4056], [2616, 4066]]
  for (let i = 0; i + 1 < TERRACE.length; i++) {
    const [a, b] = [TERRACE[i], TERRACE[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3))
    for (let k = 0; k < n; k++) { const p = [k / n, (k + 1) / n].map((q): P2 => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]), g = p.map(([e, m]) => at(e, -m)); f.colour = IRON; for (const h of [0.5, 1]) f.bar([[p[0][0], g[0] + h, -p[0][1]], [p[1][0], g[1] + h, -p[1][1]]], () => 0.03, 4); f.bar([[p[0][0], g[0] - 0.2, -p[0][1]], [p[0][0], g[0] + 1.04, -p[0][1]]], () => 0.04, 4) }
  }
  for (const q of paths) if (q.k === 'steps') {
    for (let i = 0; i + 3 < q.p.length; i += 2) {
      const [ax, az, bx, bz] = q.p.slice(i, i + 4), l = Math.hypot(bx - ax, bz - az), n = Math.floor(l / 0.42)
      f.place(ax, 0, az, Math.atan2(bx - ax, bz - az), () => {
        for (let k = 0; k < n; k++) { const d = ((k + 0.5) / n) * l, g = at(ax + ((bx - ax) * d) / l, az + ((bz - az) * d) / l); if (g < 0.05) continue; f.colour = k % 2 ? '#b3a68f' : '#beb29c'; f.box(-q.w / 2, q.w / 2, g - 0.35, g + 0.07, d - l / n / 2, d + l / n / 2) }
        f.colour = IRON
        for (let k = 0; k < Math.floor(l / 2.4); k++) { const g = (d: number) => at(ax + ((bx - ax) * d) / l, az + ((bz - az) * d) / l), d0 = k * 2.4, d1 = Math.min(l, d0 + 2.4); if (g(d0) < 0.05) continue; f.bar([[-q.w / 2, g(d0), d0], [-q.w / 2, g(d0) + 0.95, d0], [-q.w / 2, g(d1) + 0.95, d1]], () => 0.028, 4) }
      })
    }
  }
  const walls = new THREE.Mesh(c.geometry(), rammed(0.42)), fine = new THREE.Mesh(f.geometry(), rammed(0.42))
  fine.userData.reach = 520
  return [walls, fine]
}

/** The statue: 14 m high, with open arms, looking towards -x. */
function christ(c: Carver, f: Carver, y0: number) {
  const s = 13 / 13, up = (h: number) => y0 + h * s
  c.blocks = 0; c.colour = '#e4e0d6'
  c.lathe(0, y0, 0, [[2.1, 0], [1.95, 0.35], [1.6, 0.7], [1.45, 1]], 14)
  c.colour = WHITE
  // The robe: wide at the feet, narrow at the waist, wide shoulders.
  const N = 30, rows: [number, number, number][] = [[1, 1.32, 1.42], [1.6, 1.18, 1.3], [3.4, 1.06, 1.22], [5.6, 1.02, 1.24], [7.4, 0.98, 1.22], [8.6, 1.02, 1.36], [9.7, 1.06, 1.62], [10.5, 0.98, 1.72], [11, 0.74, 1.28], [11.3, 0.46, 0.56]], at = c.pos.length / 3
  rows.forEach(([h, a, b], i) => {
    for (let j = 0; j <= N; j++) {
      const t = (j / N) * Math.PI * 2, deep = i < 7 ? 0.075 * (1 - i / 9) : 0.02, fold = 1 + deep * Math.cos(t * 11 + Math.sin(h * 0.5) * 0.8) + deep * 0.6 * Math.cos(t * 5 + 1), x = Math.cos(t) * a * fold, z = Math.sin(t) * b * fold
      const k = 1 - Math.max(0, -Math.cos(t * 11 + Math.sin(h * 0.5) * 0.8)) * deep * 3.4
      c.v(x, up(h), z, Math.cos(t) / a, 0.12, Math.sin(t) / b, k)
      if (i && j < N) { const q = at + (i - 1) * (N + 1) + j; c.idx.push(q, q + N + 1, q + N + 2, q, q + N + 2, q + 1) }
    }
  })
  // The cloak lies over his left shoulder, crosses the body and hangs down in front.
  c.bar([[-0.5, up(10.7), 1.05], [-1.12, up(9.4), 0.85], [-1.24, up(7.8), 0.35], [-1.2, up(6.6), -0.5], [-0.95, up(6.1), -1.05]], k => 0.36 - k * 0.1, 7)
  c.bar([[-0.62, up(10.7), 0.75], [-1.16, up(9), 0.5], [-1.26, up(6.6), 0.42], [-1.28, up(4), 0.55], [-1.22, up(2.6), 0.6]], k => 0.27 + 0.05 * Math.sin(k * 9), 7)
  for (const z of [-0.95, -0.55, -0.1, 0.95]) c.bar([[-1.0 - 0.25 * (1 - Math.abs(z)), up(1.1), z * 1.05], [-0.92 - 0.25 * (1 - Math.abs(z)), up(3.6), z], [-0.88 - 0.25 * (1 - Math.abs(z)), up(6), z * 0.92]], k => 0.17 - k * 0.1, 6)
  for (const q of [-1, 1]) {
    // Arms open, a little raised, with wide sleeves that hang down.
    const e = (d: number, h: number, o = 0): P3 => [-0.12 - o, up(h), q * d]
    c.loft([e(0.6, 9.95, -0.05), e(1.7, 9.85, 0.08), e(2.8, 9.8, 0.2), e(3.8, 10.05, 0.34), e(4.55, 10.55, 0.48)], [[0.95, 0.72], [0.86, 0.66], [0.8, 0.58], [0.66, 0.5], [0.42, 0.38]], 14)
    for (const k of [0, 1, 2]) c.bar([e(1.2, 9.4 - k * 0.12, 0.5 - k * 0.2), e(2.6, 9.15 - k * 0.1, 0.55 - k * 0.16), e(3.9, 9.75 - k * 0.1, 0.6 - k * 0.12)], () => 0.13, 6) // folds of the sleeve
    c.bar([e(4.4, 10.62, 0.46), e(5, 10.9, 0.56)], k => 0.25 - k * 0.06, 8)
    c.ball(-0.72, up(11.0), q * 5.2, 0.16, 0.24, 0.32, 8, 6) // palm
    for (let i = 0; i < 4; i++) f.colour = WHITE, f.bar([[-0.74, up(10.9 + i * 0.09), q * 5.4], [-0.8, up(10.98 + i * 0.12), q * (5.78 - Math.abs(i - 1.5) * 0.06)]], k => 0.06 - k * 0.02, 5)
    f.bar([[-0.74, up(11.1), q * 5.1], [-0.88, up(11.38), q * 5.2]], () => 0.06, 5)
  }
  // Head with long hair and a beard.
  c.lathe(-0.05, up(11.1), 0, [[0.36, 0], [0.32, 0.5]], 10)
  c.ball(-0.12, up(12.1), 0, 0.5, 0.68, 0.46, 14, 10)
  c.colour = '#e2dccf'
  c.ball(0.1, up(12.3), 0, 0.53, 0.62, 0.55, 12, 9)
  for (const q of [-1, 1]) c.bar([[-0.02, up(12.45), q * 0.46], [0.02, up(11.8), q * 0.56], [-0.08, up(11.1), q * 0.6], [-0.25, up(10.6), q * 0.62]], k => 0.24 - k * 0.09, 7)
  c.bar([[0.42, up(12.3), 0], [0.5, up(11.4), 0], [0.6, up(10.4), 0]], k => 0.42 - k * 0.12, 8)
  c.bar([[-0.42, up(11.85), 0], [-0.52, up(11.5), 0], [-0.46, up(11.15), 0]], k => 0.27 - k * 0.12, 7)
  f.colour = WHITE; f.bar([[-0.6, up(12.18), 0], [-0.68, up(12.02), 0]], k => 0.055 + k * 0.03, 5)
  for (const q of [-1, 1]) f.bar([[-0.56, up(12.27), q * 0.09], [-0.55, up(12.29), q * 0.28]], () => 0.045, 4)
  // Three dark rays behind the head.
  f.colour = IRON
  for (const a of [-1.15, 0, 1.15]) for (const o of [-0.12, 0, 0.12]) f.bar([[0.1, up(12.5) + Math.cos(a + o) * 0.45, Math.sin(a + o) * 0.45], [0.12, up(12.5) + Math.cos(a + o * 1.6) * (o ? 0.98 : 1.2), Math.sin(a + o * 1.6) * (o ? 0.98 : 1.2)]], k => 0.07 - k * 0.03, 4)
}
