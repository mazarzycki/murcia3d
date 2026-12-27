import * as THREE from 'three'
import { seeded, type City } from './city'
import type { Collision } from './collision'
import { box, join, tinted } from './shapes'
import { dark } from './textures'

/**
 * Plaza de Santa Eulalia: the visitor centre around the medieval city wall, a folded house of upright cedar boards on a low foot of concrete,
 * the monument to the sculptor Salzillo, palms, orange trees, clipped round trees and benches. The outline of the centre was read from the
 * official aerial photograph, its boards, heights and lights from photographs of the architects.
 */
type P2 = [number, number]
/** Corners of the centre from the chapel around the square and along the street, with the height of the boards. */
const CENTRE: [number, number, number][] = [[320.5, -138.1, 7.2], [312.6, -139, 8], [315.4, -126.3, 8.9], [330.9, -134.3, 7.3], [340.8, -141, 6.1], [340.2, -145.2, 6.1]]
/** On the side towards the church stands a tall opening of dark glass, in metres from the corner. */
const DOOR: [number, number] = [3.3, 6.2]
const BUST: P2 = [290.2, -158.5]
const PALMS: [number, number, number, number][] = [[300.6, -159.8, 1.25, 0.92], [292.8, -168.6, 1.05, 0.86], [279.8, -155.4, 1.15, 0.9], [286.8, -147.9, 1.1, 0.95], [304.6, -182.4, 1.1, 1.05]]
const TREES: [number, number, number, number][] = [[283.6, -160.6, 7, 1.5], [281.6, -152.6, 7, 1.6], [289.4, -151.2, 7, 1.35], [296, -164.2, 0, 0.86], [295.8, -155.6, 0, 0.88], [301.4, -152.4, 0, 0.8], [296, -176.8, 0, 0.84], [303.6, -145.6, 0, 0.82], [312.6, -181.6, 7, 1.2]]
export const EULALIA_LAMPS: P2[] = [[298.6, -167.8], [286.4, -164.6], [303.4, -156.4], [292.8, -148.8], [306, -148.6], [277.6, -149.4], [310.4, -141.6], [300.6, -176.2]]
const BENCHES: [number, number, number][] = [[294.6, -161.4, 0.95], [301.2, -164.4, -0.62], [287.2, -155.4, 0.95], [298.8, -149.8, -0.62], [283.2, -148.2, -0.62], [306.4, -152.4, 0.95]]

export function plantEulalia(city: City) {
  const own = (city.planted ??= []); for (const [x, z, s, t] of PALMS) own.push(x, z, 1, s, t, 0); for (const [x, z, k, s] of TREES) own.push(x, z, k, s, 1, 0)
  city.street.benches = city.street.benches.filter(([x, z]) => Math.hypot(x - 300, z + 157) > 34)
}

export class EulaliaSquare {
  readonly group = new THREE.Group()
  private near: THREE.Mesh
  constructor(world: Collision) {
    const hard: THREE.BufferGeometry[] = [], wood: THREE.BufferGeometry[] = [], glow: THREE.BufferGeometry[] = [], flat = (g: THREE.BufferGeometry) => { const q = g.index ? g.toNonIndexed() : g; if (q.getAttribute('uv')) q.deleteAttribute('uv'); return q }, r = seeded(2007)
    const set = (to: THREE.BufferGeometry[], g: THREE.BufferGeometry, x: number, z: number, a = 0) => { to.push(flat(g).applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z))) }
    const square = (x: number, z: number, a: number, w: number, d: number, h = 0.9) => { const c = Math.cos(a), s = Math.sin(a); world.addRoom([[-w, -d], [w, -d], [w, d], [-w, d]].flatMap(([u, v]) => [x + c * u + s * v, z - s * u + c * v]), h) }
    // ---- the centre: boards in three rows that overlap, dark behind them
    const CEDAR = ['#8d5b38', '#9c6a43', '#7f5131', '#a97a52', '#94623d'], n = CENTRE.length, mid: P2 = [CENTRE.reduce((s, p) => s + p[0], 0) / n, CENTRE.reduce((s, p) => s + p[1], 0) / n]
    const shape = (p: number[][], c: string) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap(i => p[i]), 3)); g.computeVertexNormals(); return tinted(g, c) }
    for (let i = 0; i + 1 < n; i++) {
      const [ax, az, ah] = CENTRE[i], [bx, bz, bh] = CENTRE[i + 1], l = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / l, dz = (bz - az) / l; let nx = dz, nz = -dx; if (nx * ((ax + bx) / 2 - mid[0]) + nz * ((az + bz) / 2 - mid[1]) < 0) { nx = -nx; nz = -nz }
      const at = (s: number, d: number): P2 => [ax + dx * s + nx * d, az + dz * s + nz * d], a = Math.atan2(nx, nz), high = (s: number) => ah + ((bh - ah) * s) / l, m = Math.round(l / 0.36), side = i === 1, quad = (s0: number, s1: number, y0: number, y1: number, d: number, c: string, to = hard) => { const [p, q] = [at(s0, d), at(s1, d)]; to.push(shape([[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], c)) }
      { const [x, z] = at(l / 2, -0.18); set(hard, box(l + 0.3, 0.5, 0.62, 0, 0.25, 0, '#c6c1b6'), x, z, a) }
      const holes: [number, number][] = side ? [[0, DOOR[0]], [DOOR[1], l]] : [[0, l]]; for (const [s0, s1] of holes) { const [p, q] = [at(s0, -0.42), at(s1, -0.42)]; hard.push(shape([[p[0], 0.4, p[1]], [q[0], 0.4, q[1]], [q[0], high(s1) - 0.35, q[1]], [p[0], high(s0) - 0.35, p[1]]], '#2b211b')) }
      for (let k = 0; k < m; k++) {
        const s = ((k + 0.5) * l) / m; if (side && s > DOOR[0] - 0.1 && s < DOOR[1] + 0.1) continue
        const top = high(s) - (k % 3) * 0.07, y1 = 3.05 + ((k * 7) % 4) * 0.09, y2 = 5.55 + ((k * 5) % 4) * 0.1, t = r() * 0.02
        for (const [y0, y, d] of [[0.5, y1, 0.02], [y1 - 0.12, Math.min(y2, top), -0.07], [y2 - 0.12, top, 0.02]]) { if (y - y0 < 0.2) continue; const [x, z] = at(s, d); set(wood, box(0.115, y - y0, 0.17, t, (y + y0) / 2, 0, CEDAR[(k * 3 + (d < 0 ? 1 : 0)) % 5]), x, z, a) }
      }
      if (side) { // the door
        quad(DOOR[0], DOOR[1], 0.05, high(4.7) - 0.4, -0.3, '#12171a'); for (const s of [DOOR[0], (DOOR[0] + DOOR[1]) / 2, DOOR[1]]) { const [x, z] = at(s, -0.24); set(hard, box(0.09, 7.4, 0.12, 0, 3.7, 0, '#8b9196'), x, z, a) } for (const y of [2.6, 5]) { const [x, z] = at((DOOR[0] + DOOR[1]) / 2, -0.25); set(hard, box(DOOR[1] - DOOR[0], 0.07, 0.08, 0, y, 0, '#5d6468'), x, z, a) }
        for (let k = 0; k < 4; k++) for (let j = 0; j < 5; j++) quad(DOOR[0] + 0.1 + j * 0.54, DOOR[0] + 0.63 + j * 0.54, 0.3 + k * 0.52, 0.8 + k * 0.52, -0.28, ['#4b3f30', '#53463a', '#463a2c', '#4f4334'][(k * 3 + j) % 4], glow) // the old wall behind the glass
      }
      // Coloured light between the boards: blue at the corner, red further on
      if (i === 1) quad(l - 2.2, l - 0.2, 3.3, 7.6, -0.36, '#1c49d8', glow); if (i === 2) { quad(0.3, 4.2, 3.3, 7.4, -0.36, '#1c49d8', glow); quad(11.2, 13.4, 1.2, 4.6, -0.36, '#8c2430', glow) }
    }
    { // Flat roof, and a long box of grey metal above it with light below
      const s = new THREE.Shape(CENTRE.map(([x, z]) => new THREE.Vector2(x, -z))); hard.push(flat(tinted(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, 5.75, 0), '#8e9294')))
      const a = -Math.atan2(-8, 15.5), x = 326.4, z = -136.6; set(hard, box(14, 2.4, 3.6, 0, 8.05, 0, '#a5a9aa'), x, z, a); set(hard, box(14.1, 0.1, 3.7, 0, 9.28, 0, '#8d9193'), x, z, a); set(glow, box(13.4, 0.42, 3.2, 0, 6.65, 0, '#6e6748'), x, z, a)
      world.addRoom(CENTRE.flatMap(([px, pz]) => [px, pz]), 7)
    }
    // ---- the monument to Salzillo
    {
      const [x, z] = BUST, a = 0.62, W = '#e9e4d8', S = '#d8d2c3', b = (w: number, y0: number, y1: number, c: string, d = w) => box(w, y1 - y0, d, 0, (y0 + y1) / 2, 0, c)
      for (const g of [b(3, 0, 0.35, '#c9c2b2'), b(2.5, 0.35, 0.95, S), b(2.6, 0.95, 1.08, W), b(2, 1.08, 1.5, W), b(1.7, 1.5, 1.65, S), b(1.02, 1.65, 4.05, W), b(1.62, 4.05, 4.25, W), b(1.45, 4.25, 4.55, S), b(1.85, 4.55, 4.72, W), b(1.1, 4.72, 5.05, S), b(0.62, 5.05, 5.25, W)]) set(hard, g, x, z, a)
      for (const u of [-0.56, 0.56]) for (const v of [-0.56, 0.56]) { set(hard, tinted(new THREE.CylinderGeometry(0.17, 0.2, 2.2, 12).translate(u, 2.85, v), W), x, z, a); set(hard, box(0.5, 0.14, 0.5, u, 1.72, v, S), x, z, a); set(hard, box(0.46, 0.16, 0.46, u, 3.98, v, S), x, z, a) }
      const ball = (p: number, q: number, s: number, u: number, y: number, v: number, c = W) => tinted(new THREE.SphereGeometry(1, 14, 10).scale(p, q, s).translate(u, y, v), c); for (const g of [ball(0.42, 0.3, 0.26, 0, 5.42, 0), ball(0.14, 0.2, 0.14, 0, 5.7, 0.02), ball(0.18, 0.23, 0.2, 0, 5.95, 0.03), ball(0.24, 0.26, 0.2, 0, 5.97, -0.05, S)]) set(hard, g, x, z, a)
      for (const t of [0, Math.PI]) set(hard, box(1.5, 0.42, 0.03, 0, 0.66, 1.27, '#a9a291'), x, z, a + t); square(x, z, a, 1.5, 1.5, 3)
    }
    // ---- benches of warm wood with curled iron legs, and a long one beside the centre
    const small: THREE.BufferGeometry[] = []
    for (const [x, z, a] of BENCHES) { const W = ['#c0713a', '#cb7c42', '#b46833']; for (let i = 0; i < 5; i++) set(small, box(1.9, 0.035, 0.085, 0, 0.45 - (i ? 0 : 0.02), 0.22 - i * 0.1, W[i % 3]), x, z, a); for (let i = 0; i < 5; i++) set(small, box(1.9, 0.085, 0.03, 0, 0.52 + i * 0.095, -0.25 - i * 0.03, W[(i + 1) % 3]), x, z, a); for (const s of [-0.78, 0.78]) { set(small, box(0.05, 0.44, 0.05, s, 0.22, 0.18, '#2a2c2e'), x, z, a); set(small, box(0.05, 0.44, 0.05, s, 0.22, -0.2, '#2a2c2e'), x, z, a); set(small, box(0.05, 0.05, 0.5, s, 0.4, 0, '#2a2c2e'), x, z, a) } square(x, z, a, 1, 0.34) }
    { const [p, q] = [CENTRE[0], CENTRE[1]], a = -Math.atan2(q[1] - p[1], q[0] - p[0]), x = (p[0] + q[0]) / 2 - 1.2, z = (p[1] + q[1]) / 2 - 1.75; for (let i = 0; i < 5; i++) set(small, box(6.2, 0.05, 0.14, 0, 0.5, -0.32 + i * 0.16, i % 2 ? '#9a6a45' : '#8a5a3a'), x, z, a); set(small, box(5.9, 0.42, 0.6, 0, 0.23, 0, '#33383b'), x, z, a); for (let i = 0; i < 5; i++) set(glow, box(0.36, 0.14, 0.64, -2.4 + i * 1.2, 0.24, 0, '#5c5848'), x, z, a); square(x, z, a, 3.1, 0.42, 0.55) }

    const lit = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); lit.onBeforeCompile = s => { s.uniforms.night = dark.night; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float night;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.55 + night * 2.2;') }
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), boards = new THREE.MeshLambertMaterial({ vertexColors: true }); boards.onBeforeCompile = s => { s.uniforms.night = dark.night; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHigh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHigh = position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float night; varying float vHigh;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.74, 0.4) * night * 1.1 * exp(-max(vHigh, 0.0) * 0.28);') }
    const stone = new THREE.Mesh(join(hard), mat), slats = new THREE.Mesh(join(wood), boards), light = new THREE.Mesh(join(glow), lit); this.near = new THREE.Mesh(join(small), mat)
    for (const m of [stone, slats, this.near]) m.castShadow = m.receiveShadow = true; for (const m of [stone, slats, light, this.near]) { m.matrixAutoUpdate = false; this.group.add(m) }
  }
  draw(eye: THREE.Vector3) { const d = Math.hypot(eye.x - 305, eye.z + 150); this.group.visible = d < 320; this.near.visible = d < 110 }
}
