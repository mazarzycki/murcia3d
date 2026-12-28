import * as THREE from 'three'
import { seeded, type City, type Ring } from './city'
import { DRY } from './condomina'
import { dark } from './textures'
import { blow, WIND_CODE } from './wind'

const CELL = 4, BLOCK = 40, FIELDS = 6 // numbers for each tuft: x, z, turn, height, brightness, kind
/** Tufts for each square metre, and how far away the first and the last of them disappear. */
const LEVELS = { low: null, high: { park: 4.5, field: 1.3, near: 11, far: 32, max: 10000 }, ultra: { park: 6, field: 1.7, near: 13, far: 38, max: 16000 } }
export type Level = keyof typeof LEVELS

/** A handful of blades between 0 and 1 high, and two small flowers that most tufts do not show. */
function tuft() {
  const pos: number[] = [], part: number[] = [], r = seeded(77)
  const v = (x: number, y: number, z: number, flower = 0) => { pos.push(x, y, z); part.push(flower) }
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4 + r(), out = 0.02 + Math.sqrt(r()) * 0.3, x = Math.cos(a) * out, z = Math.sin(a) * out, tall = 0.62 + r() * 0.38, lean = 0.05 + r() * 0.13, turn = a + 1.57 + (r() - 0.5), w = 0.012 + r() * 0.007
    const wx = Math.cos(turn) * w, wz = Math.sin(turn) * w, mx = x + Math.cos(a) * lean * 0.4, mz = z + Math.sin(a) * lean * 0.4, tx = x + Math.cos(a) * lean, tz = z + Math.sin(a) * lean
    v(x - wx, 0, z - wz); v(x + wx, 0, z + wz); v(mx + wx * 0.8, tall * 0.6, mz + wz * 0.8)
    v(x - wx, 0, z - wz); v(mx + wx * 0.8, tall * 0.6, mz + wz * 0.8); v(mx - wx * 0.8, tall * 0.6, mz - wz * 0.8)
    v(mx - wx * 0.8, tall * 0.6, mz - wz * 0.8); v(mx + wx * 0.8, tall * 0.6, mz + wz * 0.8); v(tx, tall, tz)
    if (i < 2) for (const [dx, dz] of [[0.028, 0], [0, 0.028]]) { v(tx - dx, tall, tz - dz, 1); v(tx, tall + 0.12, tz, 1); v(tx + dx, tall, tz + dz, 1); v(tx - dx, tall, tz - dz, 1); v(tx + dx, tall, tz + dz, 1); v(tx, tall - 0.12, tz, 1) }
  }
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('flower', new THREE.Float32BufferAttribute(part, 1))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  return g
}

/** Real grass in the parks and dry tufts in the fields, only around the camera. One draw call. */
export class Grass {
  mesh: THREE.Mesh
  count = 0
  private geo = tuft(); private place!: THREE.InstancedBufferAttribute; private kind!: THREE.InstancedBufferAttribute
  private blocks = new Map<string, { park: boolean; r: Ring[] }[]>(); private cells = new Map<string, Float32Array>()
  private level: (typeof LEVELS)[Level] = null
  private at = { x: 1e9, z: 1e9 }
  private me = { value: new THREE.Vector3(0, 0, 0.6) }; private range = { value: new THREE.Vector2(11, 30) }

  constructor(scene: THREE.Object3D | null, city: City) {
    for (const s of city.surfaces) {
      if ((s.k !== 'park' && s.k !== 'field') || s.mown) continue
      const xs = s.r[0].filter((_, i) => i % 2 === 0), zs = s.r[0].filter((_, i) => i % 2)
      for (let i = Math.floor(Math.min(...xs) / BLOCK); i <= Math.floor(Math.max(...xs) / BLOCK); i++) for (let j = Math.floor(Math.min(...zs) / BLOCK); j <= Math.floor(Math.max(...zs) / BLOCK); j++) {
        const key = `${i},${j}`, l = this.blocks.get(key), o = { park: s.k === 'park', r: s.r }
        if (l) l.push(o); else this.blocks.set(key, [o])
      }
    }
    const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })
    mat.onBeforeCompile = s => {
      blow(s)
      s.uniforms.me = this.me; s.uniforms.range = this.range; s.uniforms.night = dark.night
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        ${WIND_CODE}
        uniform vec3 me; uniform vec2 range;
        attribute float flower; attribute vec4 place; attribute vec3 kind; // kind: brightness, rank, 0 grass, 1 dry, 2 and more with flowers
        varying vec3 vTint;`)
        .replace('#include <begin_vertex>', `
        float lost = mix(range.y, range.x, sqrt(kind.y)), size_ = place.w * (1.0 - smoothstep(lost * 0.72, lost, distance(cameraPosition.xz, place.xy)));
        if (flower > 0.5 && kind.z < 1.5) size_ = 0.0;
        vec2 turned = mat2(cos(place.z), sin(place.z), -sin(place.z), cos(place.z)) * position.xz * (0.55 + place.w * 2.4);
        vec3 transformed = vec3(place.x + turned.x, position.y * size_, place.y + turned.y);
        transformed.y += step(distance(place.xy, vec2(-198.2, -937.6)), 57.5) * 0.33; // the raised lawns of Plaza Circular
        if (size_ <= 0.0) transformed = vec3(place.x, -1.0, place.y);
        float free_ = position.y * position.y;
        transformed.xz += gust(place.xy) * free_ * size_ * 0.75;
        vec2 away = transformed.xz - me.xy; // it bends away from feet and wheels
        float near_ = 1.0 - smoothstep(me.z * 0.45, me.z, length(away));
        transformed.xz += away / max(length(away), 0.05) * near_ * position.y * size_ * 0.8;
        transformed.y *= 1.0 - near_ * 0.6 * step(57.5, distance(place.xy, vec2(-198.2, -937.6)));
        vec3 low_ = mix(vec3(0.19, 0.3, 0.075), vec3(0.4, 0.31, 0.15), step(0.5, kind.z) * step(kind.z, 1.5)), high_ = mix(vec3(0.4, 0.55, 0.15), vec3(0.78, 0.63, 0.33), step(0.5, kind.z) * step(kind.z, 1.5));
        if (place.y < ${DRY.toFixed(1)} && kind.z > 0.5 && kind.z < 1.5) { low_ = vec3(0.27, 0.235, 0.17); high_ = vec3(0.52, 0.475, 0.36); } // paler on the dry hills
        vTint = mix(low_, high_, position.y) * kind.x;
        if (flower > 0.5) vTint = kind.z < 2.5 ? vec3(0.95, 0.93, 0.85) : kind.z < 3.5 ? vec3(0.95, 0.68, 0.06) : vec3(0.78, 0.09, 0.07);`)
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTint;\nuniform float night;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vTint;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.7, 0.4) * night * 0.46; // street lamps, like on the ground')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
    }
    this.mesh = new THREE.Mesh(this.geo, mat)
    this.mesh.frustumCulled = false
    this.mesh.receiveShadow = true
    this.mesh.visible = false
    scene?.add(this.mesh)
  }
  quality(q: Level) {
    if (this.level === LEVELS[q]) return
    this.level = LEVELS[q]
    this.cells.clear()
    this.at.x = 1e9
    this.count = 0
    this.mesh.visible = false
    if (!this.level) return
    this.geo.dispose()
    this.geo = tuft()
    this.geo.setAttribute('place', (this.place = new THREE.InstancedBufferAttribute(new Float32Array(this.level.max * 4), 4).setUsage(THREE.DynamicDrawUsage)))
    this.geo.setAttribute('kind', (this.kind = new THREE.InstancedBufferAttribute(new Float32Array(this.level.max * 3), 3).setUsage(THREE.DynamicDrawUsage)))
    this.mesh.geometry = this.geo
    this.range.value.set(this.level.near, this.level.far)
  }
  /** What grows here: 1 park, 2 field, 0 nothing. */
  on(x: number, z: number) {
    for (const s of this.blocks.get(`${Math.floor(x / BLOCK)},${Math.floor(z / BLOCK)}`) ?? []) {
      let inside = false
      for (const q of s.r) for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) if (q[i + 1] > z !== q[j + 1] > z && x < ((q[j] - q[i]) * (z - q[i + 1])) / (q[j + 1] - q[i + 1]) + q[i]) inside = !inside
      if (inside) return s.park ? 1 : 2
    }
    return 0
  }
  private cell(i: number, j: number) {
    const key = `${i},${j}`, known = this.cells.get(key)
    if (known) return known
    const out: number[] = [], l = this.level!
    if (this.blocks.has(`${Math.floor((i * CELL) / BLOCK)},${Math.floor((j * CELL) / BLOCK)}`)) {
      const r = seeded(i * 7919 + j * 104729), meadow = seeded(Math.floor(i / 3) * 31 + Math.floor(j / 3) * 17)(), n = Math.round(l.park * CELL * CELL)
      for (let k = 0; k < n; k++) {
        const x = (i + r()) * CELL, z = (j + r()) * CELL, turn = r() * 6.3, luck = r(), tall = r(), light = r(), what = this.on(x, z)
        if (!what || (what === 2 && luck > (l.field / l.park) * (z < DRY ? 0.5 : 1))) continue
        // Flowers stand together: a few patches have many, most have none.
        const bloom = what === 1 && meadow > 0.72 && luck < 0.2 ? 2 + Math.floor((meadow - 0.72) * 10.7) : what === 2 ? 1 : 0
        out.push(x, z, turn, what === 2 ? 0.2 + tall * 0.28 : 0.08 + tall * tall * 0.13, 0.84 + light * 0.32, bloom)
      }
    }
    const a = new Float32Array(out)
    if (this.cells.size > 3000) this.cells.clear()
    this.cells.set(key, a)
    return a
  }
  /** me: who bends the grass, and how wide. */
  draw(eye: { x: number; z: number }, me: { x: number; z: number }, wide: number) {
    if (!this.level) return
    this.me.value.set(me.x, me.z, wide)
    if (Math.hypot(eye.x - this.at.x, eye.z - this.at.z) < 1.5) return
    this.at.x = eye.x; this.at.z = eye.z
    const { near, far, max } = this.level, reach = far + 1.5, p = this.place.array as Float32Array, q = this.kind.array as Float32Array
    let n = 0
    const from = (v: number) => Math.floor((v - reach) / CELL), to = (v: number) => Math.floor((v + reach) / CELL)
    for (let i = from(eye.x); i <= to(eye.x); i++) for (let j = from(eye.z); j <= to(eye.z); j++) {
      const d = Math.max(0, Math.hypot((i + 0.5) * CELL - eye.x, (j + 0.5) * CELL - eye.z) - CELL * 0.71 - 1.5)
      if (d > far) continue
      const a = this.cell(i, j), all = a.length / FIELDS, rank = Math.min(1, ((far - d) / (far - near)) ** 2)
      for (let k = 0; k < all && k / all <= rank && n < max; k++, n++) {
        const o = k * FIELDS
        p[n * 4] = a[o]; p[n * 4 + 1] = a[o + 1]; p[n * 4 + 2] = a[o + 2]; p[n * 4 + 3] = a[o + 3]
        q[n * 3] = a[o + 4]; q[n * 3 + 1] = k / all; q[n * 3 + 2] = a[o + 5]
      }
    }
    this.count = n
    this.geo.instanceCount = n
    this.mesh.visible = n > 0
    this.place.clearUpdateRanges(); this.place.addUpdateRange(0, n * 4); this.kind.clearUpdateRanges(); this.kind.addUpdateRange(0, n * 3)
    this.place.needsUpdate = this.kind.needsUpdate = true
  }
}
