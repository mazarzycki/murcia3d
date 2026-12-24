import * as THREE from 'three'
import { WATER_Y } from './collision'

/** Drops and a spreading ring where something hits the river. */
export class Splash {
  private drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.12, 0), new THREE.MeshBasicMaterial({ color: '#eaf6f4' }), 40)
  private ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#eaf6f4', transparent: true, depthWrite: false }))
  private speed: THREE.Vector3[] = []
  private age = 9
  private size = 1
  constructor(scene: THREE.Scene) {
    this.drops.frustumCulled = false
    this.drops.visible = this.ring.visible = false
    scene.add(this.drops, this.ring)
  }
  at(x: number, z: number, size: number) {
    this.age = 0
    this.size = size
    this.drops.position.set(x, WATER_Y, z)
    this.ring.position.set(x, WATER_Y + 0.05, z)
    this.speed = Array.from({ length: 40 }, () => {
      const a = Math.random() * 7, r = (0.6 + Math.random() * 2.2) * size
      return new THREE.Vector3(Math.cos(a) * r, (3 + Math.random() * 4) * size, Math.sin(a) * r)
    })
  }
  update(dt: number) {
    this.age += dt
    const t = this.age, on = t < 1.6
    this.drops.visible = this.ring.visible = on
    if (!on) return
    const m = new THREE.Matrix4()
    this.speed.forEach((v, i) => this.drops.setMatrixAt(i, m.makeTranslation(v.x * t, v.y * t - 8 * t * t, v.z * t)))
    this.drops.instanceMatrix.needsUpdate = true
    this.ring.scale.setScalar((0.6 + t * 3) * this.size)
    ;(this.ring.material as THREE.MeshBasicMaterial).opacity = 0.7 * (1 - t / 1.6)
  }
}
