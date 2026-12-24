import * as THREE from 'three'

const mat = (color: number | string) => new THREE.MeshLambertMaterial({ color })
function box(parent: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}
const shadowMat = new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.28, depthWrite: false })
function shadow(parent: THREE.Object3D, w: number, d: number) {
  const s = new THREE.Mesh(new THREE.CircleGeometry(1, 20), shadowMat)
  s.rotation.x = -Math.PI / 2
  s.scale.set(w, d, 1)
  s.position.y = 0.04
  parent.add(s)
  return s
}

const glass = mat('#27343c'), tyre = mat('#1d1b1c'), hub = mat('#c9c5bd'), lamp = mat('#fff3c4'), tail = mat('#a3201b'), dark = mat('#2c2a2b')
const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 14).rotateZ(Math.PI / 2)
const hubGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.28, 8).rotateZ(Math.PI / 2)

/** A car side drawn as an outline and given width, narrower for the cabin. */
function shell(points: [number, number][], width: number, m: THREE.Material) {
  const s = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)))
  const g = new THREE.ExtrudeGeometry(s, { depth: width - 0.12, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1 })
  g.translate(0, 0, -(width - 0.12) / 2).rotateY(-Math.PI / 2)
  return new THREE.Mesh(g, m)
}

export function carModel(colour: number) {
  const g = new THREE.Group(), paint = mat(colour)
  g.add(shell([[-2, 0.4], [2, 0.4], [2.05, 0.72], [1.85, 0.86], [0.95, 0.98], [-1.9, 1.0], [-2.05, 0.8]], 1.78, paint))
  g.add(shell([[-1.75, 0.98], [0.95, 0.98], [0.25, 1.46], [-1.35, 1.48]], 1.56, glass))
  g.add(shell([[-1.38, 1.46], [0.24, 1.44], [0.15, 1.52], [-1.3, 1.54]], 1.48, paint))
  for (const s of [-1, 1]) {
    box(g, 0.36, 0.15, 0.06, s * 0.62, 0.72, 2.09, lamp)
    box(g, 0.34, 0.15, 0.06, s * 0.64, 0.8, -2.08, tail)
    box(g, 0.08, 0.46, 0.1, s * 0.77, 1.2, -0.45, paint)
  }
  box(g, 1.7, 0.16, 0.12, 0, 0.42, 2.06, dark)
  box(g, 1.7, 0.16, 0.12, 0, 0.42, -2.06, dark)
  const wheels: THREE.Group[] = []
  for (const z of [1.28, -1.28]) for (const x of [-0.8, 0.8]) {
    const w = new THREE.Group(), roll = new THREE.Group()
    roll.add(new THREE.Mesh(wheelGeo, tyre), new THREE.Mesh(hubGeo, hub))
    w.add(roll)
    w.position.set(x, 0.36, z)
    g.add(w)
    wheels.push(w)
  }
  return { group: g, wheels, shade: shadow(g, 1.15, 2.35) }
}

export function personModel() {
  const g = new THREE.Group()
  const skin = mat('#c98d66'), shirt = mat('#f2ead8'), jeans = mat('#34506b'), hair = mat('#2a1c15'), shoe = mat('#8e2f22')
  box(g, 0.46, 0.6, 0.26, 0, 1.13, 0, shirt)
  box(g, 0.42, 0.14, 0.25, 0, 0.8, 0, jeans)
  box(g, 0.25, 0.28, 0.25, 0, 1.6, 0, skin)
  box(g, 0.28, 0.12, 0.28, 0, 1.76, -0.01, hair)
  box(g, 0.28, 0.2, 0.08, 0, 1.64, -0.12, hair)
  const limb = (x: number, y: number, len: number, w: number, m: THREE.Material, end: THREE.Material, foot: boolean) => {
    const p = new THREE.Group()
    p.position.set(x, y, 0)
    box(p, w, len, w, 0, -len / 2, 0, m)
    box(p, w * 1.02, 0.12, foot ? 0.3 : w, 0, -len, foot ? 0.05 : 0, end)
    g.add(p)
    return p
  }
  const limbs = [
    limb(-0.12, 0.8, 0.72, 0.17, jeans, shoe, true), limb(0.12, 0.8, 0.72, 0.17, jeans, shoe, true),
    limb(0.31, 1.4, 0.52, 0.13, shirt, skin, false), limb(-0.31, 1.4, 0.52, 0.13, shirt, skin, false),
  ]
  g.rotation.order = 'YXZ'
  return { group: g, limbs, shade: shadow(g, 0.42, 0.42) }
}
