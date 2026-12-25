import { THREE, load } from './read.mjs'
import { writeFileSync, globSync } from 'node:fs'
const [, , ROCKETBOX, WORK] = process.argv, R = ROCKETBOX + '/Assets/'
const BONES = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'L_Clavicle', 'L_UpperArm', 'L_Forearm', 'L_Hand', 'R_Clavicle', 'R_UpperArm', 'R_Forearm', 'R_Hand', 'L_Thigh', 'L_Calf', 'L_Foot', 'L_Toe0', 'R_Thigh', 'R_Calf', 'R_Foot', 'R_Toe0']
const PARENT = [-1, 0, 1, 2, 3, 4, 4, 6, 7, 8, 4, 10, 11, 12, 1, 14, 15, 16, 1, 18, 19, 20]
// name: [file, frames a second, seconds or 0 for the whole cycle]
const LIST = { walk: ['walk_neutral_01', 24, 0], walk2: ['walk_neutral_02', 24, 0], stroll: ['walk_stroll_01', 24, 0], run: ['run_neutral_01', 24, 0], brisk: ['walk_fast_01', 24, 0], jog: ['run_slow_01', 24, 0], sprint: ['run_fast_01', 24, 0], idle: ['idle_neutral_01', 8, 7], idle2: ['idle_neutral_03', 8, 7], look: ['idle_look_around_01', 8, 7], wait: ['idle_waiting_01', 8, 8], talk: ['gestic_talk_relaxed_01', 12, 7], talk2: ['gestic_talk_neutral_01', 12, 7], listen: ['gestic_listen_neutral_01', 8, 7], text: ['cell_phone_textmessage', 8, 7], sit: ['sit_chair_idle_neutral_01', 8, 7], sit2: ['sit_chair_idle_relaxed_01', 8, 7] }
const out = {}
for (const g of 'fm') for (const [name, [file, fps, long]] of Object.entries(LIST)) {
  const o = load(globSync(R + `Animations/*/${g}_${file}.max.fbx`)[0]), clip = o.animations[0], by = {}; o.traverse(b => { by[b.name] ??= b })
  const mixer = new THREE.AnimationMixer(o); mixer.clipAction(clip).play()
  const T = clip.duration, total = Math.max(2, Math.round(T * fps)), frames = []
  const wq = new THREE.Quaternion(), wp = new THREE.Vector3(), ws = new THREE.Vector3()
  for (let i = 0; i <= total; i++) {
    mixer.setTime(Math.min(T - 1e-4, (i / total) * T)); o.updateMatrixWorld(true)
    const world = BONES.map(n => { by['Bip01_' + n].matrixWorld.decompose(wp, wq, ws); return { p: wp.clone(), q: wq.clone() } })
    const q = world.map((w, k) => (PARENT[k] < 0 ? w.q.clone() : world[PARENT[k]].q.clone().invert().multiply(w.q)))
    frames.push({ p: world[0].p.clone().multiplyScalar(0.01), q, foot: Math.min(world[17].p.y, world[21].p.y) / 100 })
  }
  const apart = (a, b) => a.q.reduce((s, q, k) => s + (1 - Math.abs(q.dot(b.q[k]))) * (k < 6 ? 2 : 1), 0) + a.p.distanceTo(b.p) * 0.5
  let from = 0, n = total, best = apart(frames[0], frames[total])
  if (long) { // the stretch whose end is most like its beginning
    best = 1e9; const lo = Math.round(long * 0.75 * fps), hi = Math.min(total - 1, Math.round(long * 1.3 * fps))
    for (let a = 1; a + lo < total; a++) for (let l = lo; l <= hi && a + l < total; l++) { const d = apart(frames[a], frames[a + l]) + apart(frames[a - 1], frames[a + l - 1]) + apart(frames[a + 1], frames[a + l + 1]); if (d < best) { best = d; from = a; n = l } }
  }
  const go = frames[from + n].p.clone().sub(frames[from].p), dist = long ? 0 : Math.hypot(go.x, go.z), res = []
  for (let i = 0; i < n; i++) { // take away the way walked, and spread what is left of the difference
    const f = frames[from + i], t = i / n, p = f.p.clone(), q = f.q.map(x => x.clone())
    if (!long) { p.x -= frames[from].p.x + go.x * t; p.z -= frames[from].p.z + go.z * t }
    else { const w = Math.max(0, 1 - i / (0.6 * fps)), h = frames[from + n + i]; if (h && w > 0) { q.forEach((x, k) => { const y = h.q[k].clone(); if (x.dot(y) < 0) y.set(-y.x, -y.y, -y.z, -y.w); x.slerp(y, w) }); p.lerp(h.p, w) } }
    res.push({ p, q })
  }
  const mean = [0, 0, 0]; for (const f of res) f.p.toArray().forEach((x, k) => { mean[k] += x / n })
  for (const f of res) { f.p.x -= mean[0]; f.p.z -= mean[2] }
  out[g + '.' + name] = { fps, n, dist, frames: res.map(f => ({ p: f.p.toArray(), q: f.q.map(x => x.toArray()) })) }
  console.log(g, name.padEnd(7), 'of', T.toFixed(1), 's: from', (from / fps).toFixed(1), 'frames', n, 'seam', best.toFixed(4), 'way', dist.toFixed(2), 'm', (dist / (n / fps)).toFixed(2), 'm/s', 'dir', go.x.toFixed(2), go.z.toFixed(2), 'hip', mean[1].toFixed(2), 'foot', frames[from].foot.toFixed(2))
}
writeFileSync(WORK + '/clips.json', JSON.stringify(out))
