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

export function buildLandmarks(city: City): THREE.Mesh[] {
  return [...bridges(city), ...theatre(city), ...city.landmarks.filter(l => l.k === 'cathedral').map(l => {
    const k = new Kit(), turn = THREE.MathUtils.degToRad(l.a)
    // In this frame +x runs from the west front to the apse and z = 0 is the middle of the nave.
    k.frame.makeRotationY(turn).setPosition(l.x, 0, l.z)
    church(k)
    k.frame.makeRotationY(THREE.MathUtils.degToRad(21)).setPosition(l.tower[0], 0, l.tower[1])
    tower(k)
    return k.mesh()
  })]
}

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
  return [k.mesh()]
}

function church(k: Kit) {
  k.box(62, 21, 27, 34, 0, 0)            // aisles
  k.box(64, 27, 13, 35, 0, 0)            // nave
  k.roof(14, 3, 64, 35, 27, 0)
  k.box(13, 26, 38, 50, 0, 0)            // transept
  k.box(13.8, 0.8, 38.8, 50, 26, 0, TRIM)
  k.round(12, 12, 20, 12, 66, 0, 0)      // ambulatory
  k.round(12.5, 12.5, 0.7, 12, 66, 20, 0, TRIM)
  k.round(6.5, 6.5, 27, 10, 67, 0, 0)
  k.round(0.4, 7.2, 3.4, 10, 67, 27, 0, ROOF)
  for (const x of [10, 19, 28, 37]) for (const s of [-1, 1]) { // buttresses with pinnacles
    k.box(1.4, 24, 1.8, x, 0, s * 13.6, SHADE)
    k.round(0.1, 0.8, 3, 4, x, 24, s * 13.6, TRIM, Math.PI / 4)
    k.box(1.8, 5, 0.3, x + 4.5, 21.6, s * 6.5, DARK)
  }
  k.round(7, 7, 8, 8, 50, 27, 0, STONE, Math.PI / 8) // crossing dome
  k.round(7.6, 7.6, 0.8, 8, 50, 35, 0, TRIM, Math.PI / 8)
  k.dome(6.9, 0.95, 16, 50, 35.8, 0)
  k.round(1.3, 1.5, 3, 8, 50, 42, 0, TRIM)
  k.dome(1.5, 1, 8, 50, 45, 0)

  // West front: a carved stone screen, wide below and rising to a curved crown.
  k.box(3, 24, 46, 0.2, 0, 0)
  k.box(3.6, 1.1, 47, 0, 11.5, 0, TRIM)
  k.box(3.8, 1.3, 47.4, 0, 23.6, 0, TRIM)
  k.box(3.4, 16, 19, -0.1, 24, 0)
  k.box(4, 1.2, 20.4, -0.2, 39.4, 0, TRIM)
  k.add(new THREE.CylinderGeometry(8.6, 8.6, 3.2, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), STONE, -0.1, 40.4, 0)
  k.box(1, 4.6, 1, -0.2, 48.4, 0, TRIM)
  k.box(0.5, 0.5, 2.6, -0.2, 51.2, 0, TRIM)
  k.arch(6.4, 11, -1.35, 0, 0, SHADE, 0.7)       // doors
  k.arch(4.6, 9, -1.95, 0, 0, '#5d3a24', 0.4)
  k.arch(7.4, 13.4, -1.7, 25, 0, SHADE, 0.5)     // great window
  k.arch(5, 11, -2.1, 26, 0, '#3d4e5c', 0.3)
  for (const s of [-1, 1]) {
    k.arch(4.4, 8, -1.35, 0, s * 13.4, SHADE, 0.5)
    k.arch(3, 6.4, -1.75, 0, s * 13.4, '#5d3a24', 0.3)
    k.arch(3, 6, -1.35, 14.4, s * 13.4, '#3d4e5c', 0.4)
    for (const z of [5.2, 7.6, 18.6, 21.4]) {    // paired columns on two levels
      k.round(0.65, 0.7, 10.6, 10, -1.9, 0.9, s * z, TRIM)
      k.box(1.8, 0.9, 1.8, -1.9, 0, s * z, SHADE)
      k.round(0.55, 0.6, 10.6, 10, -1.8, 12.6, s * z, TRIM)
    }
    for (const z of [5.4, 8.2]) k.round(0.55, 0.6, 14, 10, -2, 25, s * z, TRIM)
    for (const [z, y, h] of [[7.6, 2.5, 5], [6.4, 15, 5], [21, 14.6, 5]]) { // saints in their niches
      k.box(0.8, h * 0.62, 0.8, -2.5, y, s * z, TRIM)
      k.round(0.35, 0.35, 0.7, 6, -2.5, y + h * 0.62, s * z, TRIM)
    }
    for (let i = 0; i < 6; i++) k.box(3, 7.6 - i * 1.4, 2, 0.1, 24.6, s * (10.4 + i * 2), i % 2 ? STONE : TRIM) // side scrolls
    for (const z of [10.2, 21.6]) {
      k.box(1.3, 1.6, 1.3, -0.2, z < 15 ? 40.6 : 24.9, s * (z < 15 ? 9 : z), TRIM)
      k.round(0.15, 0.6, 3, 6, -0.2, z < 15 ? 42.2 : 26.5, s * (z < 15 ? 9 : z), TRIM)
    }
  }
}

/** Bell tower: five stages, 93 m to the top of the lantern. */
function tower(k: Kit) {
  const faces = (fn: (turn: THREE.Matrix4) => void) => {
    const base = k.frame.clone()
    for (let i = 0; i < 4; i++) {
      k.frame.copy(base).multiply(new THREE.Matrix4().makeRotationY((i * Math.PI) / 2))
      fn(k.frame)
    }
    k.frame.copy(base)
  }
  const stage = (side: number, y: number, h: number) => {
    k.box(side, h, side, 0, y, 0)
    k.box(side + 1.6, 1.1, side + 1.6, 0, y + h - 1.1, 0, TRIM)
  }
  stage(18.6, 0, 22); stage(17.4, 22, 16); stage(16.6, 38, 14)
  stage(11, 52, 18)
  faces(() => {
    k.arch(4, 9, -9.25, 7, 0, SHADE, 0.3); k.arch(2, 5.4, -9.5, 8.4, 0)
    k.arch(4, 9, -8.65, 25, 0, SHADE, 0.3); k.arch(2.4, 6, -8.9, 26, 0)
    for (const z of [-4.6, 4.6]) { k.arch(2.6, 6.6, -8.25, 41, z, SHADE, 0.3); k.arch(1.6, 5, -8.5, 41.6, z) }
    for (const z of [-7.6, -2.9, 2.9, 7.6]) {
      k.box(0.7, 19, 1, -9.4, 1, z, TRIM); k.box(0.7, 13.6, 0.9, -8.8, 22.6, z, TRIM); k.box(0.7, 11.6, 0.9, -8.4, 38.6, z, TRIM)
    }
    k.arch(4, 11.6, -5.45, 54.4, 0, DARK, 0.3)   // bells
    k.round(0.5, 1.3, 1.9, 10, -5.3, 59, 0, '#8a6a34')
    for (const z of [-4.4, 4.4]) k.box(0.7, 16, 1.2, -5.6, 52.4, z, TRIM)
    for (const z of [-5.8, -2, 2, 5.8]) { k.box(1, 1.6, 1, -7.9, 52, z, TRIM); k.round(0.1, 0.4, 1.6, 4, -7.9, 53.6, z, TRIM) }
    // corner pavilions around the bell stage
    k.box(3.4, 5.4, 3.4, -6.6, 52, 6.6); k.box(3.9, 0.5, 3.9, -6.6, 57.4, 6.6, TRIM)
    k.round(0.2, 2.4, 3.8, 4, -6.6, 57.9, 6.6, ROOF, Math.PI / 4)
  })
  k.round(5.1, 5.4, 8, 8, 0, 70, 0, STONE, Math.PI / 8)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    k.add(new THREE.BoxGeometry(0.3, 4.6, 1.5), DARK, Math.cos(a) * 4.95, 74, Math.sin(a) * 4.95, -a)
  }
  k.round(5.9, 5.9, 0.9, 8, 0, 77.6, 0, TRIM, Math.PI / 8)
  k.dome(5.2, 1.35, 16, 0, 78.4, 0)
  k.round(1.5, 1.7, 4.6, 8, 0, 85, 0, TRIM)
  k.dome(1.7, 1.9, 8, 0, 89.6, 0)
  k.round(0.08, 0.14, 5, 5, 0, 92.6, 0, DARK)
  k.box(1.6, 0.5, 0.1, 0.5, 95.6, 0, DARK)
}
