import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { City } from './city'
import { M, PHOTO_CODE, photos } from './materials'
import { dark } from './textures'

const STONE = '#e0cba4', TRIM = '#f0e3c8', SHADE = '#c0a67e', DARK = '#4a3b2f', ROOF = '#bd8064', DOME = '#7f8f9c'

/** Collects simple shapes and joins them into one mesh. */
export class Kit {
  parts: THREE.BufferGeometry[] = []
  frame = new THREE.Matrix4()
  add(g: THREE.BufferGeometry, colour: string, x: number, y: number, z: number, turn = 0) {
    const geo = g.index ? g.toNonIndexed() : g
    geo.deleteAttribute('uv')
    geo.rotateY(turn).translate(x, y, z).applyMatrix4(this.frame)
    const c = new THREE.Color(colour), n = geo.getAttribute('position').count, a = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3)
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3))
    this.parts.push(geo)
  }
  /** Box standing on height y. */
  box(w: number, h: number, d: number, x: number, y: number, z: number, colour = STONE) {
    this.add(new THREE.BoxGeometry(w, h, d), colour, x, y + h / 2, z)
  }
  round(r1: number, r0: number, h: number, sides: number, x: number, y: number, z: number, colour = STONE, turn = 0) {
    this.add(new THREE.CylinderGeometry(r1, r0, h, sides), colour, x, y + h / 2, z, turn)
  }
  dome(r: number, tall: number, sides: number, x: number, y: number, z: number, colour = DOME, turn = 0) {
    this.add(new THREE.SphereGeometry(r, sides, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, tall, 1), colour, x, y, z, turn)
  }
  roof(w: number, h: number, len: number, x: number, y: number, z: number) {
    const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)])
    this.add(new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-len / 2, 0, 0), ROOF, x, y, z)
  }
  /** Flat panel with a round top, facing -x (the west front). */
  arch(w: number, h: number, x: number, y: number, z: number, colour = DARK, deep = 0.3) {
    const s = new THREE.Shape()
    s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2)
    s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false)
    s.lineTo(-w / 2, 0)
    this.add(new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: false, curveSegments: 8 }).rotateY(-Math.PI / 2), colour, x, y, z)
  }
  /** glow: how strong the floodlights are. */
  mesh(glow = 1) {
    const g = mergeGeometries(this.parts)!
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
    mat.onBeforeCompile = s => { // floodlights from below after dark
      Object.assign(s.uniforms, { glow: { value: glow }, night: dark.night, relief: dark.relief, colours: photos.colours, bumps: photos.bumps })
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHigh;\nvarying vec3 vSpot, vWorldUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHigh = position.y;\nvSpot = position; vWorldUp = normal;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;\nuniform float night, relief, glow;\nvarying float vHigh;\nvarying vec3 vSpot, vWorldUp;\n' + PHOTO_CODE)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 wn = normalize(vWorldUp);
          vec2 spot_ = onSurface(vSpot, wn);
          float worn = smoothstep(1.12, 1.4, diffuseColor.r / max(diffuseColor.b, 0.01)); // only the sandstone, not the blue tiles
          diffuseColor.rgb *= mix(vec3(1.0), photoOf(${M.stone}, spot_), worn);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          if (relief > 0.5) normal = normalize(mix(normal, normalize(mat3(viewMatrix) * bumpOf(${M.stone}, spot_, wn, 1.0) * faceDirection), worn));`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.72, 0.4) * night * glow * (0.34 + 0.5 * exp(-max(vHigh, 0.0) * 0.03)) * (0.8 + 0.2 * sin(vHigh * 0.55));')
    }
    const m = new THREE.Mesh(g, mat)
    m.matrixAutoUpdate = false
    m.castShadow = m.receiveShadow = true
    return m
  }
}

export const buildLandmarks = (city: City): THREE.Mesh[] => [...bridges(city), ...theatre(city)]

/** The sides of a named bridge, as pairs of points above the water. */
function sides(city: City, name: string) {
  const roads = city.roads.filter(r => r.n === name)
  return city.rails.filter(r => roads.some(o => { for (let i = 0; i < o.p.length; i += 2) if (Math.hypot(o.p[i] - (r[0] + r[r.length - 2]) / 2, o.p[i + 1] - (r[1] + r[r.length - 1]) / 2) < 30) return true; return false }))
    .map(r => [r[0], r[1], r[r.length - 2], r[r.length - 1]]).filter(r => Math.hypot(r[2] - r[0], r[3] - r[1]) > 20)
}
function bridges(city: City) {
  const out: THREE.Mesh[] = []
  for (const [ax, az, bx, bz] of sides(city, 'Puente Viejo').slice(0, 2)) { // stone, two arches, a pier in the river
    const k = new Kit(), len = Math.hypot(bx - ax, bz - az), s = new THREE.Shape()
    k.frame.makeRotationY(-Math.atan2(bz - az, bx - ax)).setPosition(ax, 0, az)
    s.moveTo(0, -3.4); s.lineTo(0, 0.1); s.lineTo(len, 0.1); s.lineTo(len, -3.4)
    const pier = 3.4, span = (len - pier) / 2 - 1.2
    for (const c of [len - 1.2 - span / 2, 1.2 + span / 2]) { s.lineTo(c + span / 2, -3.4); s.absellipse(c, -3.4, span / 2, 2.75, 0, Math.PI, false, 0); s.lineTo(c - span / 2, -3.4) }
    s.lineTo(0, -3.4)
    k.add(new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false, curveSegments: 14 }), STONE, 0, 0, -0.3)
    k.round(1.1, 1.3, 3.5, 6, len / 2, -3.4, 0, SHADE)
    k.box(len, 0.25, 0.9, len / 2, 0, 0, TRIM)
    out.push(k.mesh())
  }
  const old = sides(city, 'Puente Viejo')[0]
  if (old) { // the shrine of the Virgen de los Peligros, at the south end
    const south = old[1] > old[3] ? [old[0], old[1], old[2], old[3]] : [old[2], old[3], old[0], old[1]], k = new Kit()
    k.frame.makeRotationY(-Math.atan2(south[3] - south[1], south[2] - south[0]) + Math.PI).setPosition(south[0], 0, south[1])
    k.box(2.6, 4.2, 2, 1.2, 0, 0); k.box(3, 0.35, 2.4, 1.2, 4.2, 0, TRIM); k.roof(2.4, 1.1, 3, 1.2, 4.55, 0)
    for (const f of [-1, 1]) { k.box(1.3, 2.2, 0.08, 1.2, 1.4, f * 1.01, '#4e6f86'); k.box(0.45, 1.3, 0.1, 1.2, 1.5, f * 1.04, '#f3efe4'); k.box(0.3, 0.3, 0.12, 1.2, 2.8, f * 1.04, '#e2b64a') }
    out.push(k.mesh())
  }
  for (const [ax, az, bx, bz] of sides(city, 'Puente Nuevo').slice(0, 2)) { // iron lattice, like a railway bridge
    const k = new Kit(), len = Math.hypot(bx - ax, bz - az), iron = '#5d7f86', n = Math.round(len / 3.2), step = len / n
    k.frame.makeRotationY(-Math.atan2(bz - az, bx - ax)).setPosition(ax, 0, az)
    for (const y of [0.1, 3.3]) k.box(len, 0.28, 0.34, len / 2, y, 0, iron)
    for (let i = 0; i <= n; i++) k.box(0.2, 3.4, 0.24, i * step, 0, 0, iron)
    for (let i = 0; i < n; i++) for (const f of [-1, 1]) k.add(new THREE.BoxGeometry(Math.hypot(step, 3.1), 0.13, 0.12).rotateZ(f * Math.atan2(3.1, step)), iron, (i + 0.5) * step, 1.8, f * 0.06)
    out.push(k.mesh())
  }
  return out
}
/** Front of Teatro Romea, towards its square. */
function theatre(city: City) {
  const p = city.places.find(o => o.n === 'Teatro Romea')
  if (!p) return []
  const b = city.buildings.filter(o => o.s === -1 && Math.abs(o.r[0][0] - p.x) < 60 && Math.abs(o.r[0][1] - p.z) < 60).map(o => {
    const xs = o.r[0].filter((_, i) => i % 2 === 0), zs = o.r[0].filter((_, i) => i % 2)
    return { x0: Math.min(...xs), x1: Math.max(...xs), z1: Math.max(...zs), h: o.h, a: (Math.max(...xs) - Math.min(...xs)) * (Math.max(...zs) - Math.min(...zs)) }
  }).filter(o => o.x1 - o.x0 > 15 && o.x0 < p.x + 10 && o.x1 > p.x - 10).sort((q, w) => w.z1 - q.z1)[0] // the part on the square
  if (!b) return []
  const k = new Kit(), w = Math.min(26, b.x1 - b.x0 - 4), wall = '#d9a384', h = 15.5
  k.frame.makeRotationY(Math.PI / 2 - 0.05).setPosition((b.x0 + b.x1) / 2, 0, b.z1 - 0.2) // looks south
  k.box(1.6, h, w, 0.2, 0, 0, wall)
  for (const y of [5, 10.4]) k.box(2, 0.5, w + 0.6, 0.1, y, 0, TRIM)
  k.box(2.4, 0.8, w + 1, 0.1, h, 0, TRIM)
  k.box(1.2, 2.2, 9, 0.1, h + 0.8, 0, wall); k.box(1.6, 0.4, 9.6, 0.1, h + 3, 0, TRIM)
  for (let i = -2; i <= 2; i++) {
    const z = i * (w / 5.4)
    k.arch(2.6, 4.3, -0.6, 0.1, z, TRIM, 0.2); k.arch(1.9, 3.7, -0.8, 0.1, z, '#5a3420', 0.2)
    k.arch(2.2, 4, -0.6, 5.9, z, TRIM, 0.2); k.arch(1.6, 3.5, -0.8, 6, z, '#3d4e5c', 0.2)
    k.box(0.3, 2.6, 1.8, -0.65, 11.6, z, TRIM); k.box(0.32, 2, 1.3, -0.7, 11.9, z, '#3d4e5c')
  }
  for (let i = -3; i <= 2; i++) k.box(0.5, h - 5.6, 0.7, -0.7, 5.5, (i + 0.5) * (w / 5.4), TRIM)
  const m = k.mesh()
  m.userData.solid = true
  return [m]
}
