import * as THREE from 'three'
import { seeded } from './city'
import type { Collision } from './collision'
import { box, join, tinted } from './shapes'
import { dark } from './textures'

/**
 * What stands on the squares around the Cathedral, and the wide awnings of the terraces on all squares of the old town: the stone cross with its posts and chains, a small
 * fountain and large pots. Their places come from the official aerial photograph and 360° pictures on Wikimedia Commons.
 */
type P2 = [number, number]
/** Is this place on one of these squares? Its trees are orange trees, and there are no lamp posts in the middle. */
export const onSquares = (x: number, z: number) => x > -150 && x < 104 && z > -112 && z < 26 && !(x < -76 && z < -58) && !(x > 40 && z < -56)
export const noPosts = (x: number, z: number) => (x > -128 && x < -56 && z > -30 && z < 12 && z > -22 - (x + 123) * 0.22 + 4) || Math.hypot(x + 24, z + 72) < 20 || Math.hypot(x + 13.6, z - 17) < 5

/** Rows of awnings: first and last middle, how many, width, depth, colours of cloth and stripe. */
const ROWS: { from: P2; to: P2; n: number; wide: number; deep: number; cloth: string; stripe: string }[] = [
  { from: [-119.4, -14.4], to: [-107.4, -17.1], n: 3, wide: 4.9, deep: 5.2, cloth: '#cfc3ac', stripe: '#a89a80' },
  { from: [-101.6, -18.6], to: [-82.6, -22.8], n: 5, wide: 4.7, deep: 5, cloth: '#b9a98c', stripe: '#8d7c62' },
  { from: [-77.4, -23.6], to: [-70, -25.2], n: 2, wide: 5.2, deep: 5, cloth: '#d8cfbb', stripe: '#b3a489' },
  { from: [46.4, -32.2], to: [54.6, -36.6], n: 2, wide: 5, deep: 3.4, cloth: '#cdb893', stripe: '#a4604a' },
  // Plaza de Santo Domingo, beside the palace of the Pagán family, and Plaza de Julián Romea
  { from: [-76.2, -359.9], to: [-65.9, -363], n: 3, wide: 4.9, deep: 4, cloth: '#ece8dd', stripe: '#6f7472' },
  { from: [-57.4, -365.6], to: [-57.3, -365.63], n: 1, wide: 4.8, deep: 3.8, cloth: '#ece8dd', stripe: '#6f7472' },
  { from: [-189.6, -327.4], to: [-189.6, -332.7], n: 2, wide: 5.1, deep: 5.4, cloth: '#d6c5a2', stripe: '#a98f66' },
  { from: [-179.4, -326.8], to: [-179.4, -332.1], n: 2, wide: 5.1, deep: 5.4, cloth: '#d6c5a2', stripe: '#a98f66' },
  // Glorieta de España, between the town hall and the first long pool
  { from: [-188, 59.5], to: [-168.6, 61.15], n: 4, wide: 5.3, deep: 4.1, cloth: '#5a4138', stripe: '#46322b' },
  { from: [-227.2, -335.7], to: [-222.3, -334.7], n: 2, wide: 4.8, deep: 3.3, cloth: '#efe9da', stripe: '#9a4b43' },
]
const CROSS: P2 = [-18.9, -80.2], FOUNTAIN: P2 = [-13.6, 17]
const POTS: P2[] = [[-113.7, 3.2], [-109, 2.5], [-125.6, 6.2], [-75.6, 9.1], [-72, 8.4]]
/** Eight posts around the cross; chains hang between those that belong together. */
const posts = Array.from({ length: 8 }, (_, i): P2 => { const a = ((i * 45 + 12) * Math.PI) / 180; return [CROSS[0] + Math.cos(a) * 7.3, CROSS[1] - Math.sin(a) * 7.3] })

export interface Seat { x: number; z: number; a: number }
const spots = () => ROWS.flatMap(r => Array.from({ length: r.n }, (_, i) => { const t = r.n > 1 ? i / (r.n - 1) : 0, dx = r.to[0] - r.from[0], dz = r.to[1] - r.from[1]; return { ...r, x: r.from[0] + dx * t, z: r.from[1] + dz * t, a: -Math.atan2(dz, dx) } }))
/** Tables under the awnings. */
export const tables = (): Seat[] => spots().flatMap(s => { const c = Math.cos(s.a), n = Math.sin(s.a), rows = s.deep > 4 ? [-1.45, 1.3] : [0]; return [-1.25, 1.25].flatMap(u => rows.map(v => ({ x: s.x + c * u + n * v, z: s.z - n * u + c * v, a: s.a }))) })

/** Cloth above a terrace. It fades where it would hide you. */
export function canopy(you: { value: THREE.Vector3 }) {
  const thin = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
  thin.onBeforeCompile = s => {
    s.uniforms.you = you; s.uniforms.night = dark.night
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPlace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = position;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPlace;\nuniform vec3 you;\nuniform float night;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.7, 0.4) * night * 0.55; // small lamps below').replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 way = you - cameraPosition; float t = clamp(dot(vPlace - cameraPosition, way) / max(dot(way, way), 0.01), 0.0, 1.0), off = distance(vPlace, cameraPosition + way * t);
        float veil = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453);
        if (off < 1.0 + veil * 0.9 && t < 0.98) discard; }`)
  }
  return thin
}

export class Squares {
  readonly group = new THREE.Group()
  private you = { value: new THREE.Vector3() }
  private jets: THREE.Mesh

  constructor(world: Collision) {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), hard: THREE.BufferGeometry[] = [], cloth: THREE.BufferGeometry[] = []
    const set = (g: THREE.BufferGeometry, x: number, z: number, a = 0) => g.applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z))
    const solid = (x: number, z: number, a: number, w: number, d: number) => { const c = Math.cos(a), s = Math.sin(a); world.addThing([[-w, -d], [w, -d], [w, d], [-w, d]].flatMap(([u, v]) => [x + c * u + s * v, z - s * u + c * v]), true) }
    for (const s of spots()) { // two sloping wings on a beam, on two posts in blocks of concrete
      const w = s.wide / 2 - 0.08, d = s.deep / 2, top = 3.1, low = 2.42, n = 8
      for (const v of [-d + 0.25, d - 0.25]) {
        hard.push(set(join([box(0.86, 0.5, 0.52, 0, 0.25, v, '#cbbfa8'), box(0.14, top, 0.14, 0, top / 2, v, '#c9b48e'), box(w * 1.7, 0.06, 0.06, 0, 2.62, v, '#8f8878')]), s.x, s.z, s.a))
        solid(s.x + Math.sin(s.a) * v, s.z + Math.cos(s.a) * v, s.a, 0.43, 0.26)
      }
      hard.push(set(box(0.5, 0.16, s.deep + 0.1, 0, top, 0, '#bba987'), s.x, s.z, s.a))
      const pos: number[] = [], col: number[] = [], a = new THREE.Color(s.cloth), b = new THREE.Color(s.stripe)
      const quad = (p: number[][], c: THREE.Color) => { for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...p[k]); col.push(c.r, c.g, c.b) } }
      for (const k of [-1, 1]) {
        for (let i = 0; i < n; i++) { const v0 = -d + (s.deep * i) / n, v1 = -d + (s.deep * (i + 1)) / n, sag = 0.07; for (let j = 0; j < 3; j++) { const f = j / 3, e = (j + 1) / 3, y = (t: number) => top + 0.05 - (top - low) * t - Math.sin(t * Math.PI) * sag; quad([[k * w * f, y(f), v0], [k * w * e, y(e), v0], [k * w * e, y(e), v1], [k * w * f, y(f), v1]], i % 2 ? a : a.clone().lerp(b, 0.22)) } }
        for (let i = 0; i < n * 2; i++) { const v0 = -d + (s.deep * i) / (n * 2), v1 = -d + (s.deep * (i + 1)) / (n * 2); quad([[k * w, low + 0.05, v0], [k * w, low + 0.05, v1], [k * w, low - 0.2, v1], [k * w, low - 0.2, v0]], i % 2 ? a : b) }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals()
      cloth.push(set(g, s.x, s.z, s.a))
    }

    // The cross: two steps, a foot of dark marble with red panels, and a round shaft
    const cyl = (r1: number, r0: number, h: number, y: number, c: string, n = 8, turn = Math.PI / 8) => tinted(new THREE.CylinderGeometry(r1, r0, h, n).rotateY(turn).translate(0, y + h / 2, 0), c)
    const M = '#7d8288', S = '#c4b9a3'
    const cross = [cyl(2.3, 2.3, 0.17, 0, S), cyl(1.85, 1.85, 0.17, 0.17, '#cbc1ad'), cyl(1.05, 1.18, 0.5, 0.34, M), cyl(0.92, 0.92, 1.35, 0.84, '#8d9196'), cyl(1.12, 0.95, 0.12, 2.19, M), cyl(1.2, 1.2, 0.1, 2.31, '#a9a28f'), cyl(0.86, 1.02, 0.2, 2.41, S), cyl(0.5, 0.78, 0.16, 2.61, S),
      ...[0, 1, 2, 3].map(i => tinted(new THREE.BoxGeometry(0.62, 1.05, 0.05).translate(0, 1.5, 0.86).rotateY((i * Math.PI) / 2), '#8c665c')),
      cyl(0.17, 0.21, 2.75, 2.77, '#9a9d9b', 14), tinted(new THREE.CylinderGeometry(0.14, 0.14, 1.5, 12).rotateZ(Math.PI / 2).translate(0, 4.75, 0), '#9a9d9b'), ...[-1, 1].map(k => tinted(new THREE.CylinderGeometry(0.18, 0.18, 0.2, 12).rotateZ(Math.PI / 2).translate(k * 0.68, 4.75, 0), M)), tinted(new THREE.SphereGeometry(0.1, 10, 8).translate(0, 5.6, 0), '#3b3c3e')]
    hard.push(set(join(cross), ...CROSS, 0.25))
    world.addThing(Array.from({ length: 16 }, (_, i) => [CROSS[0] + Math.cos((i / 16) * 6.2832) * 2.3, CROSS[1] + Math.sin((i / 16) * 6.2832) * 2.3]).flat(), true)
    for (const [x, z] of posts) { hard.push(set(join([cyl(0.36, 0.4, 0.78, 0, '#c9c2b3'), cyl(0.45, 0.45, 0.1, 0.78, '#d3ccbd'), cyl(0.12, 0.44, 0.16, 0.88, '#d3ccbd')]), x, z)); world.addPost(x, z, 0.3) }
    for (let i = 0; i < 8; i += 2) {
      const [ax, az] = posts[i], [bx, bz] = posts[i + 1], n = 14
      for (let j = 0; j < n; j++) { const t = (j + 0.5) / n, y = 0.72 - Math.sin(t * Math.PI) * 0.34; hard.push(set(tinted(new THREE.TorusGeometry(0.1, 0.022, 4, 8).scale(2.1, 1, 1).rotateX(j % 2 ? 1.2 : -0.3).translate(0, y, 0), '#3a3b3d'), ax + (bx - ax) * t, az + (bz - az) * t, -Math.atan2(bz - az, bx - ax))) }
      world.addThing([ax, az, bx, bz])
    }

    // The low round fountain in front of the seminary
    hard.push(set(join([cyl(1.25, 1.3, 0.12, 0, '#b8ab93', 28), cyl(1.12, 1.12, 0.42, 0.12, '#cdbfa3', 28), cyl(1.18, 1.18, 0.08, 0.5, '#d9ccb1', 28), cyl(0.98, 0.98, 0.04, 0.56, '#5f7f86', 28), cyl(0.1, 0.16, 0.5, 0.58, '#46403a', 12), cyl(0.2, 0.08, 0.1, 1.05, '#46403a', 12)]), ...FOUNTAIN))
    world.addThing(Array.from({ length: 14 }, (_, i) => [FOUNTAIN[0] + Math.cos((i / 14) * 6.2832) * 1.25, FOUNTAIN[1] + Math.sin((i / 14) * 6.2832) * 1.25]).flat(), true)
    const drops: THREE.BufferGeometry[] = []
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) { const a = (i / 7) * 6.2832, t = j / 6; drops.push(tinted(new THREE.SphereGeometry(0.022 + t * 0.012, 5, 4).translate(Math.cos(a) * t * 0.62, 1.14 + t * 0.5 - t * t * 1.05, Math.sin(a) * t * 0.62), '#dcebf0')) }
    this.jets = new THREE.Mesh(join(drops), new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.8 }))
    this.jets.position.set(FOUNTAIN[0], 0, FOUNTAIN[1])

    // Large pots with laurel at the doors
    const r = seeded(12), hues = ['#3f6a35', '#4f7d40', '#335a2c']
    for (const [x, z] of POTS) {
      const leaf = Array.from({ length: 60 }, () => { const a = r() * 6.28, u = r() * 2 - 1, q = Math.sqrt(1 - u * u); return tinted(new THREE.IcosahedronGeometry(0.15 * (0.7 + r() * 0.6), 0).rotateY(r() * 3).scale(1, 0.7, 1).translate(Math.cos(a) * q * 0.5, 1.45 + u * 0.55, Math.sin(a) * q * 0.5), hues[Math.floor(r() * 3)]) })
      hard.push(set(join([cyl(0.42, 0.28, 0.62, 0, '#6b5a4c', 16), cyl(0.46, 0.46, 0.08, 0.58, '#7a6858', 16), cyl(0.04, 0.05, 0.5, 0.6, '#6f5c46', 6), ...leaf]), x, z)); world.addPost(x, z, 0.32)
    }
    const stone = new THREE.Mesh(join(hard), mat)
    const thin = canopy(this.you)
    const roof = new THREE.Mesh(join(cloth), thin)
    for (const m of [stone, roof]) { m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false }
    this.group.add(stone, roof, this.jets)
  }
  draw(eye: THREE.Vector3, you: { x: number; y: number; z: number }, time: number) {
    this.group.visible = Math.hypot(eye.x + 40, eye.z + 25) < 420 || Math.hypot(eye.x + 130, eye.z + 350) < 300 || Math.hypot(eye.x + 178, eye.z - 60) < 300
    this.you.value.set(you.x, you.y + 1.3, you.z)
    this.jets.scale.set(1, 1 + Math.sin(time * 5) * 0.03, 1); this.jets.rotation.y = time * 0.7
  }
}
