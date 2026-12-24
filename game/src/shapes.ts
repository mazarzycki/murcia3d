import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/** Gives a shape one colour and joins shapes into a single geometry. */
export function tinted(g: THREE.BufferGeometry, colour: THREE.ColorRepresentation = '#fff') {
  const geo = g.index ? g.toNonIndexed() : g, c = new THREE.Color(colour)
  geo.deleteAttribute('uv')
  const n = geo.getAttribute('position').count, a = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3)
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3))
  return geo
}
export const join = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts)!
export const box = (w: number, h: number, d: number, x: number, y: number, z: number, c?: THREE.ColorRepresentation) =>
  tinted(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c)

/** Many copies of one shape. Call begin, then add for each visible copy, then end. */
export class Copies {
  mesh: THREE.InstancedMesh
  private n = 0
  constructor(scene: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, private max: number, shadow = true) {
    this.mesh = new THREE.InstancedMesh(geo, mat, max)
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    this.mesh.setColorAt(0, new THREE.Color('#fff'))
    this.mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage)
    this.mesh.frustumCulled = false
    this.mesh.castShadow = shadow
    this.mesh.receiveShadow = true
    scene.add(this.mesh)
  }
  begin() { this.n = 0 }
  add(m: THREE.Matrix4, c?: THREE.Color) {
    if (this.n >= this.max) return
    this.mesh.setMatrixAt(this.n, m)
    if (c) this.mesh.setColorAt(this.n, c)
    this.n++
  }
  end() {
    this.mesh.count = this.n
    this.mesh.visible = this.n > 0
    this.mesh.instanceMatrix.needsUpdate = true
    this.mesh.instanceColor!.needsUpdate = true
  }
}
