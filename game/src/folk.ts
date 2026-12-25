import * as THREE from 'three'
import type { Figure, Look } from './people'
import { lens } from './shapes'
import { WATER_Y } from './collision'

/**
 * People made from Microsoft's Rocketbox models (MIT, see public/people/README.md). `folk/` prepares them: three levels of detail,
 * one picture each, and short pieces of movement. Here every person gets a pose of 22 joints; the graphics chip bends the skin.
 */
export const JOINTS = 22
const PARENT = [-1, 0, 1, 2, 3, 4, 4, 6, 7, 8, 4, 10, 11, 12, 1, 14, 15, 16, 1, 18, 19, 20]
const HEAD = 5, ARM = [7, 11], LEG = [14, 18]
type Clips = 'walk' | 'walk2' | 'stroll' | 'brisk' | 'jog' | 'run' | 'sprint' | 'idle' | 'idle2' | 'look' | 'wait' | 'talk' | 'talk2' | 'listen' | 'text' | 'sit' | 'sit2'
interface Clip { fps: number; n: number; /** Metres in one round, for walking. */ dist: number; /** When the left foot is far in front, 0 to 1. */ lag: number; q: Float32Array; p: Float32Array }
interface Model {
  woman: boolean; verts: number; /** The natural colours of what can be dyed: shirt, trousers, hair. */ own: (number[] | null)[]; legs: Uint8Array; lods: number[]; step: Float32Array; bind: Float32Array
  pos: Float32Array; uv: Uint16Array; nor: Int8Array; bi: Uint8Array; bw: Uint8Array; ix: Uint16Array
}
export interface Library { people: Model[]; clips: Record<string, Clip> }

/** Reads the file made by folk/pack.mjs. */
export function unpack(raw: Uint8Array): Library {
  const n = new DataView(raw.buffer, raw.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n))), data = raw.subarray(4 + n)
  const steps = (at: number, n: number) => { const o = new Uint16Array(n); let v = 0; for (let i = 0; i < n; i++) { const d = data[at + i] | (data[at + n + i] << 8); v = (v + ((d >>> 1) ^ -(d & 1))) & 65535; o[i] = v } return o }
  const small = (at: number, n: number) => { const o = new Uint8Array(n); let v = 0; for (let i = 0; i < n; i++) { v = (v + data[at + i]) & 255; o[i] = v } return o }
  const people = head.people.map((p: Record<string, number[] & number> & { woman: boolean; shirt: number[] | null; trousers: number[] | null; hair: number[] | null; step: number[][]; bind: number[][] }): Model => {
    const N = p.verts, pos = new Float32Array(N * 3), uv = new Uint16Array(N * 2), nor = new Int8Array(N * 4), bi = new Uint8Array(N * 4), bw = new Uint8Array(N * 4)
    for (let k = 0; k < 3; k++) { const v = steps(p.pos[k], N); for (let i = 0; i < N; i++) pos[i * 3 + k] = p.lo[k] + (v[i] / 65535) * p.size[k] }
    for (let k = 0; k < 2; k++) { const v = steps(p.uv[k], N); for (let i = 0; i < N; i++) uv[i * 2 + k] = v[i] }
    for (let k = 0; k < 4; k++) { const a = small(p.bi[k], N), b = small(p.bw[k], N); for (let i = 0; i < N; i++) { bi[i * 4 + k] = a[i]; bw[i * 4 + k] = b[i] } }
    const a = small(p.oct[0], N), b = small(p.oct[1], N)
    for (let i = 0; i < N; i++) {
      let x = (a[i] / 255) * 2 - 1, y = (b[i] / 255) * 2 - 1
      const z = 1 - Math.abs(x) - Math.abs(y)
      if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)]
      const l = Math.hypot(x, y, z)
      nor[i * 4] = (x / l) * 127; nor[i * 4 + 1] = (y / l) * 127; nor[i * 4 + 2] = (z / l) * 127
    }
    return { woman: p.woman, verts: N, own: [p.shirt, p.trousers, p.hair], legs: small(p.legs, N), lods: p.lods, step: new Float32Array(p.step.flat()), bind: new Float32Array(p.bind.flat()), pos, uv, nor, bi, bw, ix: steps(p.ix, (p.lods as number[]).reduce((s, x) => s + x, 0)) }
  })
  const clips: Record<string, Clip> = {}
  for (const [name, c] of Object.entries(head.clips as Record<string, { fps: number; n: number; dist: number; q: number; p: number }>)) {
    const q = steps(c.q, c.n * JOINTS * 4), p = steps(c.p, c.n * 3), Q = new Float32Array(q.length), P = new Float32Array(p.length), sign = (v: number) => (v > 32767 ? v - 65536 : v)
    for (let k = 0; k < JOINTS; k++) for (let i = 0; i < 4; i++) for (let f = 0; f < c.n; f++) Q[(f * JOINTS + k) * 4 + i] = sign(q[(k * 4 + i) * c.n + f]) / 32767
    for (let i = 0; i < 3; i++) for (let f = 0; f < c.n; f++) P[f * 3 + i] = sign(p[i * c.n + f]) / 10000
    clips[name] = { fps: c.fps, n: c.n, dist: c.dist, lag: 0, q: Q, p: P }
  }
  // Walking and running begin with the same foot, so one can turn into the other.
  const b = new Body()
  for (const [name, c] of Object.entries(clips)) if (c.dist) {
    const m = people.find((q: Model) => q.woman === name.startsWith('f'))!
    let far = -9
    for (let f = 0; f < c.n; f++) { b.q.set(c.q.subarray(f * JOINTS * 4, (f + 1) * JOINTS * 4)); b.wp.fill(0); b.chain(m); const d = b.wp[16 * 3 + 2] - b.wp[20 * 3 + 2]; if (d > far) { far = d; c.lag = f / c.n } }
  }
  return { people, clips }
}

// ---- a few sums with turns, written out because they run thousands of times a frame
type F = Float32Array
const mul = (o: F, i: number, a: F, j: number, b: F, k: number) => { // o = a then b, like matrices
  const ax = a[j], ay = a[j + 1], az = a[j + 2], aw = a[j + 3], bx = b[k], by = b[k + 1], bz = b[k + 2], bw = b[k + 3]
  o[i] = ax * bw + aw * bx + ay * bz - az * by; o[i + 1] = ay * bw + aw * by + az * bx - ax * bz; o[i + 2] = az * bw + aw * bz + ax * by - ay * bx; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz
}
const V = new Float32Array(3), T = new Float32Array(4), ARC = new Float32Array(4)
const spin = (q: F, j: number, x: number, y: number, z: number) => { // turns a direction, the answer is in V
  const qx = q[j], qy = q[j + 1], qz = q[j + 2], qw = q[j + 3], tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x)
  V[0] = x + qw * tx + qy * tz - qz * ty; V[1] = y + qw * ty + qz * tx - qx * tz; V[2] = z + qw * tz + qx * ty - qy * tx
}
/** The shortest turn from one direction to another, both of length 1. */
const arc = (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => {
  const w = 1 + ax * bx + ay * by + az * bz, x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z, w) || 1
  ARC[0] = x / l; ARC[1] = y / l; ARC[2] = z / l; ARC[3] = w / l
}
const ease = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

/** One set of joints that is posed again and again. q: turns relative to the joint before. wq, wp: turn and place in the space of the person. */
export class Body {
  q = new Float32Array(JOINTS * 4); wq = new Float32Array(JOINTS * 4); wp = new Float32Array(JOINTS * 3)
  private low = new Map<Clip, Map<Model, number>>()
  /** Sets the joints to a moment of a clip. at: rounds, 0 to 1. mix: how much of it, over what is there. */
  sample(m: Model, c: Clip, at: number, mix = 1) {
    const f = (((at + c.lag) % 1 + 1) % 1) * c.n, i = Math.floor(f) % c.n, j = (i + 1) % c.n, t = f - Math.floor(f), { q } = this, a = i * JOINTS * 4, b = j * JOINTS * 4
    for (let k = 0; k < JOINTS * 4; k += 4) {
      const s = c.q[a + k] * c.q[b + k] + c.q[a + k + 1] * c.q[b + k + 1] + c.q[a + k + 2] * c.q[b + k + 2] + c.q[a + k + 3] * c.q[b + k + 3] < 0 ? -t : t
      for (let e = 0; e < 4; e++) T[e] = c.q[a + k + e] * (1 - t) + c.q[b + k + e] * s
      if (mix < 1) { const g = q[k] * T[0] + q[k + 1] * T[1] + q[k + 2] * T[2] + q[k + 3] * T[3] < 0 ? -mix : mix; for (let e = 0; e < 4; e++) T[e] = q[k + e] * (1 - mix) + T[e] * g }
      const l = Math.hypot(T[0], T[1], T[2], T[3]) || 1
      for (let e = 0; e < 4; e++) q[k + e] = T[e] / l
    }
    const y = this.ground(m, c)
    for (let e = 0; e < 3; e++) { const p = c.p[i * 3 + e] * (1 - t) + c.p[j * 3 + e] * t + (e === 1 ? y : 0); this.wp[e] = mix < 1 ? this.wp[e] * (1 - mix) + p * mix : p }
  }
  /** How much higher or lower the hips must be, so that the feet of this person touch the ground. */
  private ground(m: Model, c: Clip) {
    let per = this.low.get(c)
    if (!per) this.low.set(c, (per = new Map()))
    let y = per.get(m)
    if (y === undefined) {
      const keep = this.q.slice(), at = this.wp.slice(0, 3)
      y = 9
      for (let f = 0; f < c.n; f += 2) {
        this.q.set(c.q.subarray(f * JOINTS * 4, (f + 1) * JOINTS * 4)); this.wp.set(c.p.subarray(f * 3, f * 3 + 3)); this.chain(m)
        for (const k of [16, 17, 20, 21]) y = Math.min(y, this.wp[k * 3 + 1] - m.bind[k * 7 + 1])
      }
      y = -y
      per.set(m, y); this.q.set(keep); this.wp.set(at)
    }
    return y
  }
  /** From the hips outwards: where is every joint? */
  chain(m: Model, from = 1) {
    const { q, wq, wp } = this
    if (from === 1) for (let e = 0; e < 4; e++) wq[e] = q[e]
    for (let k = from; k < JOINTS; k++) {
      const p = PARENT[k]
      spin(wq, p * 4, m.step[k * 3], m.step[k * 3 + 1], m.step[k * 3 + 2])
      wp[k * 3] = wp[p * 3] + V[0]; wp[k * 3 + 1] = wp[p * 3 + 1] + V[1]; wp[k * 3 + 2] = wp[p * 3 + 2] + V[2]
      mul(wq, k * 4, wq, p * 4, q, k * 4)
    }
  }
  /** Bends an arm or a leg so that its end, the third joint, comes to x, y, z. The knee or elbow points along hx, hy, hz. */
  bend(m: Model, k: number, x: number, y: number, z: number, hx: number, hy: number, hz: number) {
    const { q, wq, wp } = this, s = m.step, len = (j: number) => Math.hypot(s[j * 3], s[j * 3 + 1], s[j * 3 + 2]), a = len(k + 1), b = len(k + 2), sx = wp[k * 3], sy = wp[k * 3 + 1], sz = wp[k * 3 + 2]
    let dx = x - sx, dy = y - sy, dz = z - sz
    const far = Math.hypot(dx, dy, dz) || 1e-4, d = Math.max(Math.abs(a - b) + 0.02, Math.min(a + b - 0.004, far))
    dx /= far; dy /= far; dz /= far
    const cos = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))), sin = Math.sqrt(1 - cos * cos), along = hx * dx + hy * dy + hz * dz
    let px = hx - dx * along, py = hy - dy * along, pz = hz - dz * along
    const pl = Math.hypot(px, py, pz) || 1
    px /= pl; py /= pl; pz /= pl
    const ex = dx * cos + px * sin, ey = dy * cos + py * sin, ez = dz * cos + pz * sin // from the first joint to the elbow
    spin(wq, k * 4, s[k * 3 + 3] / a, s[k * 3 + 4] / a, s[k * 3 + 5] / a); arc(V[0], V[1], V[2], ex, ey, ez); mul(wq, k * 4, ARC, 0, wq.slice(k * 4, k * 4 + 4), 0)
    wp[k * 3 + 3] = sx + ex * a; wp[k * 3 + 4] = sy + ey * a; wp[k * 3 + 5] = sz + ez * a
    mul(wq, k * 4 + 4, wq, k * 4, q, k * 4 + 4)
    const tx = (sx + dx * d - wp[k * 3 + 3]) / b, ty = (sy + dy * d - wp[k * 3 + 4]) / b, tz = (sz + dz * d - wp[k * 3 + 5]) / b
    spin(wq, k * 4 + 4, s[k * 3 + 6] / b, s[k * 3 + 7] / b, s[k * 3 + 8] / b); arc(V[0], V[1], V[2], tx, ty, tz); mul(wq, k * 4 + 4, ARC, 0, wq.slice(k * 4 + 4, k * 4 + 8), 0)
    wp[k * 3 + 6] = sx + dx * d; wp[k * 3 + 7] = sy + dy * d; wp[k * 3 + 8] = sz + dz * d
    mul(wq, k * 4 + 8, wq, k * 4 + 4, q, k * 4 + 8)
    if (k >= 14) { spin(wq, k * 4 + 8, s[k * 3 + 9], s[k * 3 + 10], s[k * 3 + 11]); for (let e = 0; e < 3; e++) wp[k * 3 + 9 + e] = wp[k * 3 + 6 + e] + V[e]; mul(wq, k * 4 + 12, wq, k * 4 + 8, q, k * 4 + 12) }
  }
  /** The foot stands flat, like when the model was made. */
  flat(m: Model, k: number) {
    for (let e = 0; e < 4; e++) { this.wq[k * 4 + e] = m.bind[k * 7 + 3 + e]; this.wq[k * 4 + 4 + e] = m.bind[k * 7 + 10 + e] }
    for (let e = 0; e < 3; e++) this.wp[k * 3 + 3 + e] = this.wp[k * 3 + e] + m.bind[k * 7 + 7 + e] - m.bind[k * 7 + e]
  }
  /** Turns a joint and all that hangs on it: x forward and down, in the space of the person. */
  nod(k: number, angle: number) { T[0] = Math.sin(angle / 2); T[1] = T[2] = 0; T[3] = Math.cos(angle / 2); mul(this.wq, k * 4, T, 0, this.wq.slice(k * 4, k * 4 + 4), 0) }
  /** For the graphics chip: how each joint moves the skin, three rows of four numbers. */
  write(m: Model, out: F, at: number) {
    const { wq, wp } = this, b = m.bind
    for (let k = 0; k < JOINTS; k++) {
      T[0] = -b[k * 7 + 3]; T[1] = -b[k * 7 + 4]; T[2] = -b[k * 7 + 5]; T[3] = b[k * 7 + 6]
      mul(ARC, 0, wq, k * 4, T, 0)
      const [x, y, z, w] = ARC, o = at + k * 12
      out[o] = 1 - 2 * (y * y + z * z); out[o + 1] = 2 * (x * y - z * w); out[o + 2] = 2 * (x * z + y * w)
      out[o + 4] = 2 * (x * y + z * w); out[o + 5] = 1 - 2 * (x * x + z * z); out[o + 6] = 2 * (y * z - x * w)
      out[o + 8] = 2 * (x * z - y * w); out[o + 9] = 2 * (y * z + x * w); out[o + 10] = 1 - 2 * (x * x + y * y)
      for (let r = 0; r < 3; r++) out[o + r * 4 + 3] = wp[k * 3 + r] - out[o + r * 4] * b[k * 7] - out[o + r * 4 + 1] * b[k * 7 + 1] - out[o + r * 4 + 2] * b[k * 7 + 2]
    }
  }
}

/** What stays with one person from picture to picture. */
interface Life { model: number; /** Shirt, trousers and hair: colour, and how bright they are by nature. 0 = not dyed. */ dye: F; phase: number; x: number; z: number; go: number; pace: number; walk: Clips; rest: Clips; beat: number; sit: Clips }
const REST: Clips[] = ['idle', 'idle2', 'wait', 'look', 'listen', 'text', 'idle', 'talk'], MAX = 150
/** From strolling to racing: the best movement at each speed, in metres a second. */
const GEARS: [number, Clips | null][] = [[1.6, null], [2.2, 'brisk'], [2.8, 'jog'], [4.2, 'run'], [6.4, 'sprint']], WIDE = JOINTS * 3 + 3

/** Goes up when `folk/cast.txt` changes, so that nobody gets old pictures with new people. */
export const CAST = 2
export class Folk {
  private lives = new WeakMap<Look, Life>()
  private used: number[] = []
  private bones: THREE.DataTexture; private data: F
  private crowds: { mesh: THREE.InstancedMesh; who: THREE.InstancedBufferAttribute; n: number }[][] = []
  private body = new Body(); private rows = 0; private last = 0; private near = 1
  private root = new THREE.Matrix4(); private hand = new THREE.Matrix4(); private skull = new THREE.Matrix4()
  constructor(scene: THREE.Scene, private lib: Library, pictures: THREE.Texture[]) {
    this.data = new Float32Array(WIDE * 4 * MAX)
    this.bones = new THREE.DataTexture(this.data, WIDE, MAX, THREE.RGBAFormat, THREE.FloatType)
    this.bones.needsUpdate = true
    const bones = { value: this.bones }
    const SKIN = `
      uniform highp sampler2D bones; attribute vec4 joint, grip; attribute vec3 who; attribute float legs; varying vec4 vDye;
      vec4 r0, r1, r2;
      vec3 spot_;
      void bendSkin() {
        vDye = texelFetch(bones, ivec2(${JOINTS * 3} + (uv.x > 0.6667 ? 2 : legs > 0.5 ? 1 : 0), int(who.x + 0.5)), 0);
        spot_ = position;
        if (who.y > 0.0) { vec3 c = vec3(0.0, who.y, who.z), d = position - c; if (d.y > -0.05) spot_ = c + d * min(1.0, 0.112 / length(d)); } // no hair outside the helmet
        r0 = r1 = r2 = vec4(0.0);
        for (int i = 0; i < 4; i++) { float w = grip[i]; if (w <= 0.0) continue; int x = int(joint[i] + 0.5) * 3, y = int(who.x + 0.5); r0 += w * texelFetch(bones, ivec2(x, y), 0); r1 += w * texelFetch(bones, ivec2(x + 1, y), 0); r2 += w * texelFetch(bones, ivec2(x + 2, y), 0); }
      }`
    const PLACE = 'vec4 p_ = vec4(spot_, 1.0); vec3 transformed = vec3(dot(r0, p_), dot(r1, p_), dot(r2, p_));'
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
    depth.onBeforeCompile = s => { s.uniforms.bones = bones; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + SKIN).replace('#include <begin_vertex>', 'bendSkin(); ' + PLACE) }
    lib.people.forEach((m, i) => {
      const mat = new THREE.MeshLambertMaterial({ map: pictures[i], alphaTest: 0.42 })
      mat.onBeforeCompile = s => {
        Object.assign(s.uniforms, { bones })
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + SKIN)
          .replace('#include <beginnormal_vertex>', 'bendSkin(); vec3 objectNormal = vec3(dot(r0.xyz, normal), dot(r1.xyz, normal), dot(r2.xyz, normal));').replace('#include <begin_vertex>', PLACE)
        // Shirt, trousers and hair can be dyed: the picture marks them by being slightly see-through there. Only loose hair is really cut out.
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vDye;').replace('#include <map_fragment>', `
          vec4 cloth_ = texture2D(map, vMapUv);
          bool cut_ = vMapUv.x > 0.6667 && vMapUv.y > 0.75;
          if (vDye.w > 0.0) cloth_.rgb = mix(cloth_.rgb, vDye.rgb * min(dot(cloth_.rgb, vec3(0.2126, 0.7152, 0.0722)) / vDye.w, cut_ ? 1.35 : 1.9), cut_ ? 1.0 : smoothstep(0.95, 0.72, cloth_.a));
          if (!cut_) cloth_.a = 1.0;
          cloth_.rgb = pow(cloth_.rgb, vec3(0.84)) * 1.12; // the pictures are darker than cloth and skin in the sun of Murcia
          diffuseColor *= cloth_;`)
      }
      mat.customProgramCacheKey = () => 'folk'
      const shared: Record<string, THREE.BufferAttribute> = { position: new THREE.BufferAttribute(m.pos, 3), normal: new THREE.BufferAttribute(m.nor, 4, true), uv: new THREE.BufferAttribute(m.uv, 2, true), joint: new THREE.BufferAttribute(m.bi, 4), grip: new THREE.BufferAttribute(m.bw, 4, true), legs: new THREE.BufferAttribute(m.legs, 1) }
      let at = 0
      this.used.push(0)
      this.crowds.push(m.lods.map((n, l) => {
        const g = new THREE.BufferGeometry(), size = [6, 12, 24][l], who = new THREE.InstancedBufferAttribute(new Float32Array(size * 3), 3)
        for (const [k, a] of Object.entries(shared)) g.setAttribute(k, a)
        who.setUsage(THREE.DynamicDrawUsage)
        g.setAttribute('who', who)
        g.setIndex(new THREE.BufferAttribute(m.ix.subarray(at, at + n), 1))
        at += n
        const mesh = new THREE.InstancedMesh(g, mat, size)
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
        mesh.customDepthMaterial = depth
        mesh.frustumCulled = false; mesh.castShadow = l < 2; mesh.receiveShadow = true; mesh.visible = false; mesh.count = 0
        scene.add(mesh)
        return { mesh, who, n: 0 }
      }))
    })
  }
  /** Fetches people and pictures. small: half the size, for simple phones. */
  static async load(scene: THREE.Scene, small: boolean, from = './people/') {
    // On the road the connection comes and goes, so every file gets a few chances.
    const get = async (f: string) => {
      for (let n = 0; ; n++) {
        try { const r = await fetch(`${from}${f}?v=${CAST}`); if (!r.ok) throw new Error(String(r.status)); return await r.blob() }
        catch (e) { if (n === 4) throw new Error(`${f}: ${e instanceof Error ? e.message : e}`); await new Promise(r => setTimeout(r, 700 * 2 ** n)) }
      }
    }
    const file = await get('people.bin'), start = new Uint8Array(await file.slice(0, 2).arrayBuffer()), zipped = start[0] === 0x1f && start[1] === 0x8b // some servers unpack it themselves
    const lib = unpack(new Uint8Array(await (zipped ? new Response(file.stream().pipeThrough(new DecompressionStream('gzip'))) : file).arrayBuffer()))
    const pictures = await Promise.all(lib.people.map(async (_, i) => {
      const t = new THREE.Texture(await createImageBitmap(await get(`${String(i).padStart(2, '0')}.webp`), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(small && { resizeWidth: 384, resizeHeight: 256 }) }))
      t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; t.needsUpdate = true
      return t
    }))
    return new Folk(scene, lib, pictures)
  }
  /** near: 1 = normal, less = simpler shapes begin closer by. */
  quality(near: number) { this.near = near }

  /** Which model is yours, so that nobody else in the street looks the same. */
  private mine = -1
  /** The natural colour of shirt (0), trousers (1) or hair (2) of a model, or null when it cannot be dyed. */
  natural(model: number, part: number) { const c = this.lib.people[model]?.own[part]; return c ? new THREE.Color(c[0], c[1], c[2]).getHex() : null }
  private life(p: Figure): Life {
    const l = p.look, old = this.lives.get(l)
    if (old) return old
    const mix = Math.abs(Math.round(l.size * 9973) * 31 + l.shirt + l.hair * 7 + l.skin * 3 + (l.trousers >> 3)), woman = !!l.woman
    let best = 0, score = 1e9
    this.lib.people.forEach((m, i) => { if (m.woman === woman && (!l.own || m.own[0])) { const s = (this.used[i] + (i === this.mine ? 9 : 0)) * 100 + ((mix >> 2) * (i + 3) * 7) % 97; if (s < score) { score = s; best = i } } })
    if (l.model !== undefined) best = l.model
    if (p.me) this.mine = best
    else this.used[best]++
    // In the street about half of all clothes have their natural colour, and a third has other hair.
    const dye = new Float32Array(12), c = new THREE.Color(), free = p.me || l.keep !== undefined, asks = [free ? !l.keep?.includes('s') : l.own || mix % 10 > 2, free ? !l.keep?.includes('t') : (mix >> 4) % 2 > 0, free ? !l.keep?.includes('h') : (mix >> 5) % 3 === 0]
    this.lib.people[best].own.forEach((o, k) => { if (o && asks[k]) { c.set([l.shirt, l.trousers, l.hair][k]); dye.set([c.r, c.g, c.b, o[0] * 0.2126 + o[1] * 0.7152 + o[2] * 0.0722], k * 4) } })
    const life: Life = { model: best, dye, phase: (mix % 100) / 100, x: p.x, z: p.z, go: 0, pace: 0, walk: p.me ? 'walk' : (['walk', 'walk2', 'stroll', 'walk'] as const)[mix % 4], rest: p.me ? 'idle' : REST[(mix >> 3) % REST.length], beat: (mix % 977) / 10, sit: mix % 2 ? 'sit' : 'sit2' }
    this.lives.set(l, life)
    return life
  }
  begin(now: number) {
    this.rows = 0; this.now = now; this.dt = Math.max(0, Math.min(0.1, now - this.last)); this.last = now
    for (const c of this.crowds) for (const l of c) l.n = 0
  }
  private now = 0; private dt = 0
  /** Draws one person. 0: stays a simple figure. 1: out of sight. 2: drawn, and `held` and `worn` know hand and head. */
  add(p: Figure, eye: THREE.Vector3): 0 | 1 | 2 {
    if (p.simple || this.rows >= MAX) return 0
    const far = Math.hypot(p.x - eye.x, p.z - eye.z), life = this.life(p), way = Math.hypot(p.x - life.x, p.z - life.z)
    const model = this.lib.people[life.model], clips = this.lib.clips, sex = model.woman ? 'f.' : 'm.', size = p.look.size / (model.woman ? 0.96 : 1), o = p.down > 0.02 ? null : p.pose
    life.x = p.x; life.z = p.z
    const k = Math.min(1, this.dt * 7), pace = p.pace
    life.go += (ease(0.08, 0.85, pace) - life.go) * k; life.pace += (pace - life.pace) * k
    const b = this.body, gear = Math.max(1, GEARS.findIndex(g => life.pace < g[0]) + (life.pace >= 6.4 ? GEARS.length : 0)), [v0, slow] = GEARS[gear - 1], [v1, quick] = GEARS[gear], more = ease(v0, v1, life.pace)
    const walk = clips[sex + (slow ?? life.walk)], run = clips[sex + quick!]
    if (way < 1.5) life.phase = (life.phase + way / ((walk.dist * (1 - more) + run.dist * more) * size)) % 1
    if (far > 150 || !lens.sees(p.x, p.y, p.z)) return 1
    const sits = !!o && o.drop > 0.25, rest = clips[sex + (sits ? life.sit : o || life.go > 0.5 ? 'idle' : life.rest)], time = (this.now + life.beat) * (rest.fps / rest.n)
    // ---- the movement
    if (life.go < 0.99 || o) b.sample(model, rest, time)
    if (!o && life.go > 0.01) { b.sample(model, walk, life.phase, life.go >= 0.99 ? 1 : life.go); if (more > 0.01) b.sample(model, run, life.phase, more * (life.go >= 0.99 ? 1 : life.go)) }
    if (o && !sits) { b.wp[1] = model.bind[1] - o.drop; b.wp[0] = b.wp[2] = 0 }
    if (sits) { b.wp[1] += 0.33 - o!.drop; b.wp[2] = -0.02; b.wp[0] = 0 }
    if (o?.lean) { T[0] = Math.sin(o.lean / 2); T[1] = T[2] = 0; T[3] = Math.cos(o.lean / 2); mul(b.q, 0, T.slice(), 0, b.q.slice(0, 4), 0) }
    b.chain(model)
    if (sits && o!.lean) for (const l of LEG) this.leg(model, l, b.wp[l * 3] * 1.15, 0.0, 0.42 + (l === 14 ? 0 : 0.06))
    if (o && !sits) {
      if (o.lean > 0.15) { b.nod(HEAD, -o.lean * 0.8) }
      for (const s of [0, 1]) this.leg(model, LEG[s], (s ? -1 : 1) * 0.1, o.feet[s][0] / size, o.feet[s][1] / size)
      for (const s of [0, 1]) this.arm(model, s, (s ? -1 : 1) * 0.21, o.hands[s][0] / size, o.hands[s][1] / size)
    } else if (o && o.hands[0][0] > 0.65) for (const s of [0, 1]) this.arm(model, s, (s ? -1 : 1) * (o.cup && s ? 0.1 : 0.15), o.hands[s][0] / size + 0.02, o.hands[s][1] / size) // on the table
    if (p.wave) this.arm(model, 1, -0.32 + Math.sin(this.now * 7.7) * 0.1 * p.wave, b.wp[HEAD * 3 + 1] * (0.6 + 0.55 * p.wave), 0.12)
    if (p.lead) this.arm(model, p.lead > 0 ? 0 : 1, 0.25 * p.lead, 0.94 / size, 0.03)
    const f = p.flat
    if (f > 0.02) for (const s of [0, 1]) { // the crawl: arms go round, legs kick
      const at = (p.stride * 1.6 + s * Math.PI) % (Math.PI * 2), side = s ? -1 : 1, k = ARM[s], g = LEG[s], kick = Math.sin(p.stride * 3 + s * Math.PI) * 0.16, to = (j: number, e: number, v: number) => b.wp[j * 3 + e] + (v - b.wp[j * 3 + e]) * f
      const x = b.wp[k * 3], y = b.wp[k * 3 + 1], z = b.wp[k * 3 + 2]
      b.bend(model, k, to(k + 2, 0, x + side * 0.06), to(k + 2, 1, y + Math.cos(at) * 0.48), to(k + 2, 2, z + 0.06 + Math.sin(at) * 0.34), side * 0.7, 0.1, -0.7)
      b.bend(model, g, to(g + 2, 0, side * 0.1), to(g + 2, 1, 0.12), to(g + 2, 2, kick - 0.03), side * 0.2, 0, 1)
    }
    if (f > 0.02) b.nod(HEAD, -0.5 * f)
    // ---- where the person is
    const back = p.down, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(f * 1.42 - back * 1.5, p.heading, o?.roll ?? 0, 'YXZ'))
    this.root.compose(new THREE.Vector3(p.x - Math.sin(p.heading) * f, p.y + (WATER_Y - 0.12 - p.y) * f + back * 0.14, p.z - Math.cos(p.heading) * f), q, new THREE.Vector3(size, size, size))
    const l = far < 9 * this.near ? 0 : far < 24 * this.near ? 1 : 2, set = this.crowds[life.model], c = set.slice(l).find(c => c.n < c.who.count) ?? set[2]
    if (c.n >= c.who.count) return 1
    b.write(model, this.data, this.rows * WIDE * 4)
    this.data.set(life.dye, this.rows * WIDE * 4 + JOINTS * 12)
    c.mesh.setMatrixAt(c.n, this.root)
    this.crown = model.bind[HEAD * 7 + 1] + 0.078
    c.who.setXYZ(c.n, this.rows, o?.helmet !== undefined ? this.crown + 0.012 : 0, model.bind[HEAD * 7 + 2] + 0.02)
    c.n++; this.rows++
    this.texts = !o && !back && life.rest === 'text' && life.go < 0.3
    return 2
  }
  /** x: to the side, y: height of the sole, z: forward. */
  private leg(m: Model, k: number, x: number, y: number, z: number) { this.body.bend(m, k, x, y + m.bind[(k + 2) * 7 + 1], z, x * 0.6, 0.15, 1); this.body.flat(m, k + 2) }
  private arm(m: Model, side: number, x: number, y: number, z: number) { this.body.bend(m, ARM[side], x, y, z, side ? -0.55 : 0.55, -0.75, -0.55) }
  /** Something upright in the right hand of the last person. */
  held() {
    const { wp, wq } = this.body, k = 13
    spin(wq, k * 4, 0.085, 0, 0)
    return this.hand.makeTranslation(wp[k * 3] + V[0], wp[k * 3 + 1] + V[1] - 0.045, wp[k * 3 + 2] + V[2] + 0.02).premultiply(this.root)
  }
  /** Does the last person look at a phone? */
  texts = false
  /** For a helmet that was made for the simple figures. */
  worn() {
    const o = (this.rows - 1) * WIDE * 4 + HEAD * 12, d = this.data
    return this.skull.set(d[o], d[o + 1], d[o + 2], d[o + 3], d[o + 4], d[o + 5], d[o + 6], d[o + 7], d[o + 8], d[o + 9], d[o + 10], d[o + 11], 0, 0, 0, 1).premultiply(this.root)
  }
  /** Height of the middle of the head of the last person, before any movement. */
  crown = 1.6
  end() {
    for (const c of this.crowds) for (const l of c) {
      l.mesh.count = l.n; l.mesh.visible = l.n > 0
      if (l.n) { l.mesh.instanceMatrix.needsUpdate = true; l.who.needsUpdate = true }
    }
    if (this.rows) this.bones.needsUpdate = true
  }
}
