import * as THREE from 'three'

/** Green arrows on the ground that lead to the next stop of a guided walk. */
export class Trail {
  readonly mesh: THREE.InstancedMesh
  private m = new THREE.Matrix4()
  constructor(scene: THREE.Object3D, private max = 18) {
    // Two bent bars: a white one below, a green one on top, so that you see it on dark and on pale ground
    const pos: number[] = [], col: number[] = []
    for (const [w, y, c, s] of [[0.36, 0, new THREE.Color('#ffffff'), 0.06], [0.27, 0.006, new THREE.Color('#0c9a50'), 0]] as [number, number, THREE.Color, number][]) for (const side of [-1, 1]) {
      const X = side * (0.46 + s), tip = 0.62 + s * 1.5, end = -0.02 + s * 0.4, q = [[0, tip], [X, end], [X, end - w * 1.25], [0, tip - w * 1.25]]
      for (const i of side > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { pos.push(q[i][0], y, q[i][1]); col.push(c.r, c.g, c.b) }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    this.mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), max)
    this.mesh.frustumCulled = false
    this.mesh.count = 0
    scene.add(this.mesh)
  }
  draw(list: { x: number; z: number; a: number }[], rise: (p: { x: number; z: number }) => number, time: number) {
    const n = Math.min(this.max, list.length), up = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion(), at = new THREE.Vector3(), size = new THREE.Vector3()
    for (let i = 0; i < n; i++) {
      const p = list[i], k = (1.05 + 0.16 * Math.max(0, Math.sin(time * 4 - i * 0.9))) * Math.min(1, (n - i) / 4)
      this.mesh.setMatrixAt(i, this.m.compose(at.set(p.x, rise(p) + 0.05, p.z), turn.setFromAxisAngle(up, p.a), size.set(k, 1, k)))
    }
    this.mesh.count = n
    this.mesh.visible = n > 0
    this.mesh.instanceMatrix.needsUpdate = true
  }
}
