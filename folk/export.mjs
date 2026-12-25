// Reads the chosen Rocketbox people and movements and writes them in one small raw form for pack.mjs.
import { THREE, load } from './read.mjs'
import { MeshoptSimplifier } from 'meshoptimizer'
import { readFileSync, writeFileSync, mkdirSync, globSync } from 'node:fs'
await MeshoptSimplifier.ready
const [, , ROCKETBOX, WORK] = process.argv, R = ROCKETBOX + '/Assets/', OUT = WORK + '/out/'; mkdirSync(OUT, { recursive: true })
export const BONES = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'L_Clavicle', 'L_UpperArm', 'L_Forearm', 'L_Hand', 'R_Clavicle', 'R_UpperArm', 'R_Forearm', 'R_Hand', 'L_Thigh', 'L_Calf', 'L_Foot', 'L_Toe0', 'R_Thigh', 'R_Calf', 'R_Foot', 'R_Toe0']
const PARENT = [-1, 0, 1, 2, 3, 4, 4, 6, 7, 8, 4, 10, 11, 12, 1, 14, 15, 16, 1, 18, 19, 20]
const short = n => n.replace(/^Bip01_?/, '')
const cast = readFileSync(new URL('./cast.txt', import.meta.url), 'utf8').trim().split('\n')
const clipFile = n => globSync(R + 'Animations/*/' + n + '.max.fbx')[0]
// fingers at rest, from somebody who stands and waits
const rest = {}
for (const g of 'fm') { const o = load(clipFile(g + '_idle_neutral_01')), q = {}; for (const t of o.animations[0].tracks) { const [b, k] = t.name.split('.'); if (/Finger/.test(b) && k === 'quaternion') q[b] = new THREE.Quaternion().fromArray(t.values, 0) } rest[g] = q }
const info = []
for (const a of cast) {
  const name = a.split('/')[1], g = /Female/.test(name) ? 'f' : 'm', o = load(R + `Avatars/${a}/Export/${name}.fbx`)
  o.updateMatrixWorld(true)
  let mesh; o.traverse(m => { if (m.isSkinnedMesh) { if (mesh) console.log('second mesh', name, m.name); mesh = m } })
  const sk = mesh.skeleton, geo = mesh.geometry, P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight
  // where each bone is when the model was bound
  const bind = sk.bones.map((_, i) => sk.boneInverses[i].clone().invert()), idx = new Map(sk.bones.map((b, i) => [b.name, i]))
  const keep = BONES.map(n => idx.get('Bip01_' + n)), into = sk.bones.map(b => { let q = b; while (q && !BONES.includes(short(q.name))) q = q.parent?.isBone ? q.parent : null; return q ? BONES.indexOf(short(q.name)) : 0 })
  if (keep.some(k => k === undefined)) console.log(name, 'misses', BONES.filter((_, i) => keep[i] === undefined))
  // fingers bend, everything else stays
  const now = bind.map(m => m.clone()), order = []; o.traverse(b => { if (b.isBone && idx.has(b.name)) order.push(b) })
  for (const b of order) if (/Finger/.test(b.name)) { const i = idx.get(b.name), p = idx.get(b.parent.name), local = bind[p].clone().invert().multiply(bind[i]), t = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); local.decompose(t, q, s); now[i].copy(now[p]).multiply(new THREE.Matrix4().compose(t, rest[g][b.name] ?? q, s)) }
  const move = now.map((m, i) => m.clone().multiply(sk.boneInverses[i]).multiply(mesh.bindMatrix)), v = new THREE.Vector3(), n = new THREE.Vector3(), sum = new THREE.Matrix4(), nm = new THREE.Matrix3()
  const mats = [].concat(mesh.material).map(m => m.name), part = k => /head/.test(k) ? 1 : /opacity/.test(k) ? 2 : 0
  const seen = new Map(), pos = [], nor = [], uv = [], bi = [], bw = [], pt = [], tri = [[], [], []]
  let umin = 9, umax = -9
  for (const grp of geo.groups) for (let i = grp.start; i < grp.start + grp.count; i++) {
    const w = new Map(); let all = 0
    sum.elements.fill(0)
    for (let k = 0; k < 4; k++) { const x = SW.getComponent(i, k), b = SI.getComponent(i, k); if (!x) continue; all += x; w.set(into[b], (w.get(into[b]) ?? 0) + x); for (let e = 0; e < 16; e++) sum.elements[e] += move[b].elements[e] * x }
    for (let e = 0; e < 16; e++) sum.elements[e] /= all
    v.fromBufferAttribute(P, i).applyMatrix4(sum); n.fromBufferAttribute(N, i).applyMatrix3(nm.setFromMatrix4(sum)).normalize()
    const top = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), s = top.reduce((q, x) => q + x[1], 0), p = part(mats[grp.materialIndex]), uu = U.getX(i), vv = U.getY(i)
    umin = Math.min(umin, uu, vv); umax = Math.max(umax, uu, vv)
    const key = [v.x, v.y, v.z].map(x => x.toFixed(3)).join() + '|' + [n.x, n.y, n.z].map(x => x.toFixed(2)).join() + '|' + uu.toFixed(4) + ',' + vv.toFixed(4) + '|' + p
    let id = seen.get(key)
    if (id === undefined) { id = pos.length / 3; seen.set(key, id); pos.push(v.x / 100, v.y / 100, v.z / 100); nor.push(n.x, n.y, n.z); uv.push(uu, vv); pt.push(p); for (let k = 0; k < 4; k++) { bi.push(top[k]?.[0] ?? 0); bw.push((top[k]?.[1] ?? 0) / s) } }
    tri[p].push(id)
  }
  const index = new Uint32Array(tri.flat()), F = new Float32Array(pos), attr = new Float32Array((pos.length / 3) * 5)
  for (let i = 0; i < pos.length / 3; i++) attr.set([nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2], uv[i * 2], uv[i * 2 + 1]], i * 5)
  const lods = []; let from = index
  for (const t of [4200, 1300, 380]) { const [ix, err] = MeshoptSimplifier.simplifyWithAttributes(from, F, 3, attr, 5, [0.35, 0.35, 0.35, 1.2, 1.2], null, Math.min(from.length, t * 3), 1, t < 1000 ? ['Permissive'] : []); lods.push({ ix: [...ix], err }); from = new Uint32Array(ix) }
  const eye = new THREE.Vector3().setFromMatrixPosition(bind[idx.get('Bip01_LEye')]), head = new THREE.Vector3().setFromMatrixPosition(bind[idx.get('Bip01_Head')])
  const local = keep.map((k, j) => { const m = PARENT[j] < 0 ? bind[k].clone() : bind[keep[PARENT[j]]].clone().invert().multiply(bind[k]), t = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(t, q, s); return { t: t.toArray().map(x => x / 100), q: q.toArray() } })
  const world = keep.map(k => { const t = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); bind[k].decompose(t, q, s); return { t: t.toArray().map(x => x / 100), q: q.toArray(), s: s.x } })
  const tex = ['body', 'head', 'opacity'].map(k => globSync(R + `Avatars/${a}/Textures/*_${k}_color.tga`)[0] ?? null)
  let hi = -9, lo = 9; for (let i = 1; i < pos.length; i += 3) { hi = Math.max(hi, pos[i]); lo = Math.min(lo, pos[i]) }
  info.push(name); writeFileSync(OUT + name + '.json', JSON.stringify({ name, woman: g === 'f', local, world, pos, nor, uv, pt, bi, bw, lods, tex, full: index.length / 3 }))
  console.log(name.padEnd(20), 'verts', pos.length / 3, 'tris', index.length / 3, '->', lods.map(l => `${l.ix.length / 3} (${(l.err * 100).toFixed(1)} cm)`).join(', '), 'uv', umin.toFixed(2), umax.toFixed(2), 'height', lo.toFixed(2), hi.toFixed(2), 'eye-head', eye.sub(head).toArray().map(x => x.toFixed(1)).join(), 'mats', mats.length, 'scale', world[0].s.toFixed(2))
}
