import * as THREE from 'three'
import type { Carver, P2, P3 } from './carver'
import { dark } from './textures'

/** An opening in a wall. The upper edge runs from left to right and may be sloped or bent. */
export interface Gap { a: number; b: number; y: number; top: P2[]; /** Colour of the sides. */ side?: string; deep?: number }
export const hole = (m: number, w: number, y: number, h: number, more: Partial<Gap> & { rise?: number } = {}): Gap => ({ a: m - w / 2, b: m + w / 2, y, top: more.rise ? [[m - w / 2, y + h - more.rise], [m, y + h], [m + w / 2, y + h - more.rise]] : [[m - w / 2, y + h], [m + w / 2, y + h]], ...more })

/** A wall that faces +z in the frame of the carver, with real openings. */
export function wall(c: Carver, a: number, b: number, y0: number, y1: number, z: number, gaps: Gap[] = []) {
  const cuts = [...new Set([a, b, ...gaps.flatMap(g => [g.a, g.b])])].filter(x => x >= a && x <= b).sort((p, q) => p - q), colour = c.colour
  const high = (g: Gap) => Math.max(...g.top.map(p => p[1]))
  for (let i = 0; i + 1 < cuts.length; i++) {
    const p = cuts[i], q = cuts[i + 1], m = (p + q) / 2
    let y = y0
    for (const g of gaps.filter(o => o.a < m && o.b > m).sort((s, t) => s.y - t.y)) { if (g.y > y) c.quad([p, y, z], [q, y, z], [q, g.y, z], [p, g.y, z]); y = high(g) }
    if (y < y1) c.quad([p, y, z], [q, y, z], [q, y1, z], [p, y1, z])
  }
  for (const g of gaps) {
    const h = high(g), d = z - (g.deep ?? 0.35)
    for (let i = 0; i + 1 < g.top.length; i++) { const [p, u] = g.top[i], [q, v] = g.top[i + 1]; if (u < h || v < h) c.quad([p, u, z], [q, v, z], [q, h, z], [p, h, z]) }
    c.colour = g.side ?? colour
    const l = g.top[0][1], r = g.top[g.top.length - 1][1]
    c.dim = 0.82; c.quad([g.a, g.y, z], [g.a, g.y, d], [g.a, l, d], [g.a, l, z]); c.quad([g.b, g.y, d], [g.b, g.y, z], [g.b, r, z], [g.b, r, d])
    for (let i = 0; i + 1 < g.top.length; i++) { const [p, u] = g.top[i], [q, v] = g.top[i + 1]; c.dim = 0.62; c.quad([p, u, z], [p, u, d], [q, v, d], [q, v, z]) }
    c.dim = 1; if (g.y > y0) c.quad([g.a, g.y, z], [g.b, g.y, z], [g.b, g.y, d], [g.a, g.y, d])
    c.colour = colour
  }
}
/** A flat convex shape that faces +z, points counter-clockwise, with sides if it is thick. */
export function plate(c: Carver, p: P2[], z: number, thick = 0) {
  const s = c.pos.length / 3
  for (const [x, y] of p) c.v(x, y, z, 0, 0, 1)
  for (let i = 1; i + 1 < p.length; i++) c.idx.push(s, s + i, s + i + 1)
  if (thick) p.forEach(([x, y], i) => { const [u, v] = p[(i + 1) % p.length]; c.quad([u, v, z], [x, y, z], [x, y, z - thick], [u, v, z - thick]) })
}
/** A round hole filled with darkness, and a ring of bricks around it. */
export function oculus(c: Carver, x: number, y: number, r: number, wide: number, z: number, bricks: string[], n = 16) {
  const at = (q: number, a: number): P2 => [x + Math.cos(a) * q, y + Math.sin(a) * q]
  c.colour = '#1f1a18'; plate(c, Array.from({ length: n }, (_, i) => at(r, (i / n) * 6.2832)), z + 0.012)
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; c.colour = bricks[i % bricks.length]; plate(c, [at(r, a), at(r + wide, a), at(r + wide, b), at(r, b)], z + 0.07, 0.07) }
}
/** Upright bars in an opening. */
export function bars(c: Carver, a: number, b: number, y0: number, top: (x: number) => number, z: number, step: number, colour: string, thick = 0.022) {
  c.colour = colour
  const n = Math.max(1, Math.round((b - a) / step))
  for (let i = 1; i < n; i++) { const x = a + ((b - a) * i) / n, y = top(x); c.quad([x - thick, y0, z], [x + thick, y0, z], [x + thick, y, z], [x - thick, y, z]) }
  const m = y0 + (top((a + b) / 2) - y0) * 0.5; c.quad([a, m - 0.02, z], [b, m - 0.02, z], [b, m + 0.02, z], [a, m + 0.02, z])
}
/** Ground, seen from above, between two circles or as a disc. */
export function disc(c: Carver, r0: number, r1: number, y: number, n = 72, from = 0, arc = Math.PI * 2, y1 = y) {
  for (let i = 0; i < n; i++) { const a = from + (arc * i) / n, b = from + (arc * (i + 1)) / n, p = (r: number, t: number, h: number): P3 => [Math.sin(t) * r, h, Math.cos(t) * r]; if (r0 > 0) c.quad(p(r0, a, y), p(r1, a, y1), p(r1, b, y1), p(r0, b, y)); else { const s = c.pos.length / 3; for (const q of [p(0, 0, y), p(r1, a, y1), p(r1, b, y1)]) c.v(...q, 0, 1, 0); c.idx.push(s, s + 1, s + 2) } }
}

/** Painted plaster and concrete with soft stains. flood: how much lamps light it after dark, warm: 1 for yellow light, 0 for white. */
export function plaster(flood: number, warm = 1, more: THREE.MeshLambertMaterialParameters = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.BackSide, ...more })
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { night: dark.night, flood: { value: flood }, warm: { value: warm } })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot, vUpward;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position; vUpward = normal;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float night, flood, warm; varying vec3 vSpot, vUpward;
      float speck(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float haze(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(speck(i), speck(i + vec2(1.0, 0.0)), f.x), mix(speck(i + vec2(0.0, 1.0)), speck(i + 1.0), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float up = abs(normalize(vUpward).y), along = dot(vSpot.xz, normalize(vec2(-vUpward.z, vUpward.x) + 1e-5)), big = haze(up > 0.7 ? vSpot.xz * 0.35 : vec2(along * 0.32, vSpot.y * 0.22)), run = haze(up > 0.7 ? vSpot.xz * 2.3 : vec2(along * 2.4, vSpot.y * 0.16 + 7.0));
          diffuseColor.rgb *= mix(vec3(1.05, 1.04, 1.03), vec3(0.86, 0.84, 0.81), smoothstep(0.35, 0.95, big * 0.5 + run * 0.5));
          if (up < 0.4) diffuseColor.rgb *= mix(vec3(0.8, 0.78, 0.75), vec3(1.0), smoothstep(-0.1, 0.75, vSpot.y + run * 0.3)); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * mix(vec3(0.92, 1.0, 1.06), vec3(1.0, 0.76, 0.48), warm) * night * flood;')
  }
  return m
}
export function picture(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const g = c.getContext('2d')!, t = new THREE.CanvasTexture(c)
  paint(g)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return { t, g }
}
/** Not drawn itself: it only throws the shadow of walls that are single sheets. */
export function shade(g: THREE.BufferGeometry) {
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }))
  m.castShadow = true
  return m
}
