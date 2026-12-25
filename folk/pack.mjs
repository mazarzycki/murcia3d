// Packs people and movements into one small file: every number as the step from the one before, then gzip.
import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { MeshoptEncoder } from 'meshoptimizer'
await MeshoptEncoder.ready
const WORK = process.argv[2], OUT = WORK + '/out/', names = readFileSync(new URL('./cast.txt', import.meta.url), 'utf8').trim().split('\n').map(a => a.split('/')[1]), dyes = JSON.parse(readFileSync(WORK + '/dyes.json')), clips = JSON.parse(readFileSync(WORK + '/clips.json'))
const parts = [], head = { people: [], clips: {} }; let at = 0
const put = b => { const o = at; parts.push(b); at += b.length; return o }
/** Whole numbers from 0 to 65535, as steps, low bytes first and then high bytes. */
const steps = v => { const n = v.length, b = Buffer.alloc(n * 2); let last = 0; for (let i = 0; i < n; i++) { let d = (v[i] - last) & 65535; d = ((d << 1) ^ (d & 32768 ? 65535 : 0)) & 65535; last = v[i]; b[i] = d & 255; b[n + i] = d >> 8 } return b }
const small = v => { const b = Buffer.alloc(v.length); let last = 0; for (let i = 0; i < v.length; i++) { b[i] = (v[i] - last) & 255; last = v[i] } return b }
const every = (v, w, k, f = x => x) => { const o = []; for (let i = k; i < v.length; i += w) o.push(f(v[i])); return o }
const SLOT = [[0, 0, 512, 512], [512, 0, 256, 384], [512, 384, 256, 128]]
for (const name of names) {
  const d = JSON.parse(readFileSync(OUT + name + '.json')), first = new Uint32Array(d.lods[0].ix), [remap, count] = MeshoptEncoder.reorderMesh(first, true, true), flat = [...first, ...d.lods.slice(1).flatMap(l => { return l.ix.map(i => remap[i]) })]
  if (flat.some(i => i >= count)) throw new Error(name)
  const pos = new Array(count * 3), uv = new Array(count * 2), oct = new Array(count * 2), bi = new Array(count * 4), bw = new Array(count * 4), lo = [9, 9, 9], hi = [-9, -9, -9]
  remap.forEach((to, from) => {
    if (to === 0xffffffff) return
    for (let k = 0; k < 3; k++) { const x = d.pos[from * 3 + k]; pos[to * 3 + k] = x; lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x) }
    const [x0, y0, w, h] = SLOT[d.pt[from]], u = Math.max(0, Math.min(1, d.uv[from * 2])), v = Math.max(0, Math.min(1, 1 - d.uv[from * 2 + 1]))
    uv[to * 2] = Math.round(((x0 + 0.75 + u * (w - 1.5)) / 768) * 65535); uv[to * 2 + 1] = Math.round(((y0 + 0.75 + v * (h - 1.5)) / 512) * 65535)
    let [x, y, z] = d.nor.slice(from * 3, from * 3 + 3); const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= s; y /= s
    if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)]
    oct[to * 2] = Math.round((x * 0.5 + 0.5) * 255); oct[to * 2 + 1] = Math.round((y * 0.5 + 0.5) * 255)
    const ws = [0, 1, 2, 3].map(k => Math.round(d.bw[from * 4 + k] * 255)); ws[0] += 255 - ws.reduce((a, b) => a + b, 0)
    for (let k = 0; k < 4; k++) { bi[to * 4 + k] = ws[k] ? d.bi[from * 4 + k] : 0; bw[to * 4 + k] = ws[k] }
  })
  const o = { woman: d.woman, verts: count, lo: lo.map(x => +x.toFixed(4)), size: hi.map((x, k) => +(x - lo[k]).toFixed(4)), shirt: dyes[name].shirt, trousers: dyes[name].trousers, hair: dyes[name].hair, lods: d.lods.map(l => l.ix.length), step: d.local.map(l => l.t.map(x => +x.toFixed(5))), bind: d.world.map(w => [...w.t, ...w.q].map(x => +x.toFixed(5))) }
  const legs = new Array(count).fill(0); for (const v of dyes[name].legs) if (remap[v] !== 0xffffffff) legs[remap[v]] = 1
  o.legs = put(small(legs))
  o.pos = [0, 1, 2].map(k => put(steps(every(pos, 3, k, x => Math.round(((x - lo[k]) / (hi[k] - lo[k])) * 65535)))))
  o.uv = [0, 1].map(k => put(steps(every(uv, 2, k)))); o.oct = [0, 1].map(k => put(small(every(oct, 2, k)))); o.bi = [0, 1, 2, 3].map(k => put(small(every(bi, 4, k)))); o.bw = [0, 1, 2, 3].map(k => put(small(every(bw, 4, k)))); o.ix = put(steps([...flat]))
  head.people.push(o)
}
for (const [name, c] of Object.entries(clips)) {
  const q = [], p = []
  const last = Array.from({ length: 22 }, () => null)
  for (const f of c.frames) f.q.forEach((x, k) => { if (last[k] && x.reduce((s, y, i) => s + y * last[k][i], 0) < 0) x = x.map(y => -y); last[k] = x; f.q[k] = x })
  for (let k = 0; k < 22; k++) for (let i = 0; i < 4; i++) for (const f of c.frames) q.push(Math.round(f.q[k][i] * 32767) & 65535)
  for (let i = 0; i < 3; i++) for (const f of c.frames) p.push(Math.round(f.p[i] * 10000) & 65535)
  head.clips[name] = { fps: c.fps, n: c.n, dist: +c.dist.toFixed(3), q: put(steps(q)), p: put(steps(p)) }
}
const json = Buffer.from(JSON.stringify(head)), len = Buffer.alloc(4); len.writeUInt32LE(json.length)
const all = Buffer.concat([len, json, ...parts]), gz = gzipSync(all, { level: 9 })
writeFileSync(new URL('../game/public/people/people.bin', import.meta.url), gz); console.log('raw', (all.length / 1e6).toFixed(2), 'MB, packed', (gz.length / 1e6).toFixed(2), 'MB, clips', Object.keys(clips).length)
