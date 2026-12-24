import * as THREE from 'three'
import { seeded, type City } from './city'
import { join, tinted } from './shapes'

/** Soft, uneven ball of leaves, darker below. */
function leaves(r: number, x: number, y: number, z: number, light: string, dark: string, seed: number, tall = 1, detail = 1) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.getAttribute('position'), rnd = seeded(seed)
  const bump = new Map<string, number>(), a = new THREE.Color(light), b = new THREE.Color(dark), c = new THREE.Color()
  const col = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join()
    if (!bump.has(key)) bump.set(key, 0.84 + rnd() * 0.32)
    const k = bump.get(key)!, ny = p.getY(i)
    c.copy(b).lerp(a, Math.max(0, Math.min(1, ny * 0.5 + 0.5 + (k - 1) * 0.9)))
    col.set([c.r, c.g, c.b], i * 3)
    p.setXYZ(i, p.getX(i) * k * r + x, ny * k * r * tall + y, p.getZ(i) * k * r + z)
  }
  g.deleteAttribute('uv')
  g.computeVertexNormals()
  // Rounded shading: mix the flat normals with the direction from the centre.
  const n = g.getAttribute('normal'), v = new THREE.Vector3(), o = new THREE.Vector3()
  for (let i = 0; i < n.count; i++) {
    v.set(p.getX(i) - x, (p.getY(i) - y) / tall, p.getZ(i) - z).normalize()
    v.lerp(o.fromBufferAttribute(n, i), 0.35).normalize()
    n.setXYZ(i, v.x, v.y, v.z)
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  return g
}
const trunk = (r1: number, r0: number, h: number, colour: string, sides = 6) => tinted(new THREE.CylinderGeometry(r1, r0, h, sides, 1, true).translate(0, h / 2, 0), colour)

function palm() {
  const parts = [trunk(0.17, 0.27, 8, '#8d7355', 7), leaves(0.42, 0, 8, 0, '#8a6b45', '#5d4630', 3, 1.2, 0)], rnd = seeded(8)
  for (let i = 0; i < 17; i++) {
    const turn = (i / 17) * Math.PI * 2 + rnd() * 0.3, rise = 0.95 - (i % 3) * 0.55, len = 2.9 + rnd() * 0.7
    const pos: number[] = [], col: number[] = [], c = new THREE.Color()
    let r = 0.1, y = 8.1, angle = rise
    const at: [number, number, number][] = [[r, y, 0.06]]
    for (let k = 1; k <= 5; k++) {
      r += Math.cos(angle) * (len / 5); y += Math.sin(angle) * (len / 5); angle -= 0.42
      at.push([r, y, [0, 0.4, 0.5, 0.44, 0.28, 0.03][k]])
    }
    for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { // two halves, folded like a real frond
      const [r0, y0, w0] = at[k], [r1, y1, w1] = at[k + 1]
      const q = [[r0, y0, 0], [r1, y1, 0], [r1, y1 - w1 * 0.55, w1 * s], [r0, y0, 0], [r1, y1 - w1 * 0.55, w1 * s], [r0, y0 - w0 * 0.55, w0 * s]]
      for (const v of q) { pos.push(...v); c.set(v[2] ? '#7f9c46' : '#4f7434'); col.push(c.r, c.g, c.b) }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, j) => (j % 3 === 1 ? 1 : 0)), 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    parts.push(g.rotateY(turn))
  }
  return join(parts)
}
function orange() {
  const parts = [trunk(0.09, 0.13, 1.8, '#6f5a45'), leaves(1.25, 0, 2.7, 0, '#5f8a35', '#24451f', 5, 0.95, 2)], rnd = seeded(12)
  for (let i = 0; i < 16; i++) {
    const a = rnd() * 6.3, e = rnd() * 1.5 - 0.6, r = 1.22
    parts.push(tinted(new THREE.OctahedronGeometry(0.085).translate(Math.cos(a) * Math.cos(e) * r, 2.7 + Math.sin(e) * r * 0.95, Math.sin(a) * Math.cos(e) * r), '#f08a1c'))
  }
  return join(parts)
}
function plane() {
  const limb = (a: number) => tinted(new THREE.CylinderGeometry(0.06, 0.12, 2.2, 5, 1, true).translate(0, 1.1, 0).rotateZ(0.6).rotateY(a).translate(0, 3.1, 0), '#a89a80')
  return join([trunk(0.18, 0.26, 3.6, '#b3a58b', 7), limb(0.3), limb(2.4), limb(4.4),
    leaves(1.75, 0, 6.1, 0, '#93ad4c', '#4c6b2c', 21), leaves(1.35, 1.2, 5.1, 0.5, '#86a346', '#456428', 22),
    leaves(1.3, -1.0, 5.2, 0.9, '#8ba848', '#456428', 23), leaves(1.25, 0, 5.0, -1.3, '#7f9c42', '#3e5b25', 24)])
}
const cypress = () => join([trunk(0.14, 0.18, 1, '#6a5642'), leaves(0.95, 0, 4.4, 0, '#4a6b3c', '#1f3a23', 31, 3.9)])

/** Streets keep one kind of tree, like in the real city. Returned per block, so unseen ones cost nothing. */
export function buildTrees(city: City): THREE.InstancedMesh[] {
  const kinds = [orange(), palm(), plane(), cypress()], cells = new Map<string, { kind: number; m: THREE.Matrix4; c: THREE.Color }[]>()
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), rnd = seeded(7)
  const spin = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
  const all = [...city.trees, ...city.outer.trees]
  for (let i = 0; i < all.length; i += 2) {
    const x = all[i], z = all[i + 1], zone = seeded(Math.floor(x / 70) * 91 + Math.floor(z / 70) * 7)()
    let kind = zone < 0.36 ? 0 : zone < 0.62 ? 1 : 2
    if (rnd() < 0.05) kind = 3
    const s = [0.95, 0.85, 0.9, 0.85][kind] + rnd() * 0.35, key = `${kind},${Math.floor(x / 200)},${Math.floor(z / 200)}`
    spin.setFromAxisAngle(up, rnd() * 6.3)
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), spin, new THREE.Vector3(s, s * (0.92 + rnd() * 0.16), s))
    const c = new THREE.Color().setScalar(0.88 + rnd() * 0.2), l = cells.get(key)
    if (l) l.push({ kind, m, c })
    else cells.set(key, [{ kind, m, c }])
  }
  return [...cells.values()].map(list => {
    const mesh = new THREE.InstancedMesh(kinds[list[0].kind], mat, list.length)
    list.forEach((t, i) => { mesh.setMatrixAt(i, t.m); mesh.setColorAt(i, t.c) })
    mesh.castShadow = mesh.receiveShadow = true
    mesh.computeBoundingSphere()
    return mesh
  })
}
