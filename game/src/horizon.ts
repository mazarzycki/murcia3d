import * as THREE from 'three'
import type { Daylight } from './daylight'

/**
 * The land around Murcia, from real heights (Terrain Tiles): Cresta del Gallo and Carrascoy in the south, the mountains of Orihuela in the
 * north-east, and the rock of Monteagudo with its castle and statue. Everything keeps its true direction and size on the screen,
 * but it is drawn behind the city, however far away it is.
 */
/** Air between you and far things, shared with the rock of Monteagudo. `far` is 1 while the rock is drawn behind the city. */
export const air = { haze: { value: new THREE.Color() }, low: { value: new THREE.Color() }, far: { value: 1 } }
const TALLER = 1.25 // a little higher than real, because a phone screen makes mountains look small
const PINE = new THREE.Color('#66714c'), ROCK = new THREE.Color('#a98f74'), DRY = new THREE.Color('#b9a985'), WALL = new THREE.Color('#b79c74'), WHITE = new THREE.Color('#e9e4d8')

export class Horizon {
  readonly mesh: THREE.Mesh
  private u = {
    sunColour: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, sky: { value: new THREE.Color() }, haze: air.haze, low: air.low, night: { value: 0 },
  }
  /** `alone`: with a simple rock of Monteagudo, because the real one (hill.ts) could not be loaded. */
  constructor(data: ArrayBuffer, alone = false) {
    const [cx, cy, turns, rings, near, far, mx, my, half, side] = new Int32Array(data, 0, 10)
    const ring = new Int16Array(data, 40, turns * rings), rock = new Int16Array(data, 40 + turns * rings * 2, side * side)
    const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = []
    const put = (x: number, y: number, z: number, n: number[], c: THREE.Color) => { pos.push(x, y, z); nor.push(n[0], n[1], n[2]); col.push(c.r, c.g, c.b) }
    const radius = (k: number) => near * (far / near) ** (k / (rings - 1)), h = (k: number, t: number) => ring[k * turns + ((t + turns) % turns)] * TALLER
    const c = new THREE.Color(), v = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3()
    for (let k = 0; k < rings; k++) for (let t = 0; t < turns; t++) {
      const a = (t / turns) * Math.PI * 2, r = radius(k), sn = Math.sin(a), cs = Math.cos(a), r0 = radius(Math.max(0, k - 1)), r1 = radius(Math.min(rings - 1, k + 1)), wide = (r * Math.PI * 4) / turns
      // Slope outwards and along the ring
      p.set(sn, (h(Math.min(rings - 1, k + 1), t) - h(Math.max(0, k - 1), t)) / (r1 - r0), -cs); q.set(cs, (h(k, t + 1) - h(k, t - 1)) / wide, sn)
      v.crossVectors(q, p).normalize()
      if (v.y < 0) v.negate()
      const steep = 1 - v.y, north = Math.cos(a) > 0.2
      c.copy(north ? DRY : PINE).lerp(ROCK, Math.min(1, steep * 5 + (((t * 7 + k * 13) % 11) / 11) * 0.25))
      put(cx + sn * r, h(k, t), -(cy + cs * r), [v.x, v.y, v.z], c)
    }
    for (let k = rings - 2; k >= 0; k--) for (let t = 0; t < turns; t++) { // from far to near, so nearer mountains cover the others
      const s = (t + 1) % turns, A = k * turns + t, B = k * turns + s, C = A + turns, D = B + turns
      if (Math.max(h(k, t), h(k, s), h(k + 1, t), h(k + 1, s)) < 18) continue
      idx.push(C, A, B, C, B, D)
    }
    if (alone) {
    // Monteagudo. The heights are too coarse for its crest, so the top is made as high as the real one: 149 metres above the sea.
    const first = pos.length / 3, top = Math.max(...rock) / 10, X = mx, Z = -my
    const y = (i: number, j: number) => { const e = rock[Math.max(0, Math.min(side - 1, i)) * side + Math.max(0, Math.min(side - 1, j))] / 10, k = e / top; return e * (1 + (104 / top - 1) * k * k) }
    const step = (half * 2) / (side - 1)
    for (let i = 0; i < side; i++) for (let j = 0; j < side; j++) {
      v.set(-(y(i, j + 1) - y(i, j - 1)) / (step * 2), 1, (y(i + 1, j) - y(i - 1, j)) / (step * 2)).normalize()
      c.copy(DRY).lerp(ROCK, Math.min(1, (1 - v.y) * 3 + ((i * 7 + j * 5) % 9) / 30))
      put(X - half + j * step, y(i, j), Z + half - i * step, [v.x, v.y, v.z], c)
    }
    for (let i = side - 2; i >= 0; i--) for (let j = 0; j + 1 < side; j++) { const A = first + i * side + j; idx.push(A, A + 1, A + side, A + 1, A + side + 1, A + side) }
    const solid = (g: THREE.BufferGeometry, x: number, up: number, z: number, colour: THREE.Color) => {
      const n = pos.length / 3, P = g.getAttribute('position'), N = g.getAttribute('normal')
      for (let i = 0; i < P.count; i++) put(X + x + P.getX(i), up + P.getY(i), Z + z + P.getZ(i), [N.getX(i), N.getY(i), N.getZ(i)], colour)
      for (const i of g.index!.array) idx.push(n + i)
    }
    const block = (w: number, tall: number, d: number, x: number, up: number, z: number, colour = WALL) => solid(new THREE.BoxGeometry(w, tall, d).translate(0, tall / 2, 0), x, up, z, colour)
    block(64, 22, 26, 0, 88, 0); for (const [x, z] of [[-30, -11], [-10, -14], [12, -14], [30, -10], [-30, 11], [-8, 14], [14, 14], [30, 10]]) block(9, 27, 9, x, 86, z)
    block(11, 16, 11, 0, 108, 0, WHITE)
    solid(new THREE.CylinderGeometry(1.7, 2.7, 11, 8).translate(0, 5.5, 0), 0, 124, 0, WHITE); solid(new THREE.SphereGeometry(1.25, 8, 6), 0, 136.4, 0, WHITE)
    block(12.5, 1.5, 1.6, 0, 131.6, 0, WHITE) // open arms
    }

    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.setIndex(idx)
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u, depthWrite: false, side: THREE.DoubleSide, vertexColors: true, fog: false,
      vertexShader: `varying vec3 vNor, vCol, vAt; varying float vFar, vRise;
        void main(){
          vec3 way = position - cameraPosition; vFar = length(way); vRise = way.y / vFar;
          vNor = normal; vCol = color; vAt = position;
          gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + way / vFar * 600.0, 1.0);
          gl_Position.z = gl_Position.w * 0.99999; // behind everything else
        }`,
      fragmentShader: `uniform vec3 sunColour, sun, sky, haze, low; uniform float night; varying vec3 vNor, vCol, vAt; varying float vFar, vRise;
        float dot_(vec2 p){ p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
        float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dot_(i), dot_(i + vec2(1, 0)), f.x), mix(dot_(i + vec2(0, 1)), dot_(i + vec2(1, 1)), f.x), f.y); }
        void main(){
          vec2 q = vAt.xz + vAt.y * vec2(0.7, 1.3);
          float rough = noise(q / 260.0) * 0.5 + noise(q / 90.0) * 0.3 + noise(q / 34.0) * 0.2;
          vec3 n = normalize(vNor + vec3(rough - 0.5, 0.0, noise(q.yx / 150.0) - 0.5) * 0.9);
          vec3 c = vCol * (0.72 + 0.56 * rough);
          c *= sunColour * max(dot(n, sun), 0.0) * 0.95 + sky * 0.62;
          float air = 1.0 - exp(-vFar / 21000.0);
          c = mix(c, haze, clamp(air * 0.92 + 0.12, 0.0, 0.9));
          c = mix(low, c, smoothstep(-0.009, 0.009, vRise)); // the foot is lost in the haze over the plain
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }))
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = -0.5
    this.mesh.matrixAutoUpdate = false
  }
  draw(d: Daylight, show: boolean) {
    this.mesh.visible = show
    const u = this.u
    u.sunColour.value.copy(d.sun).multiplyScalar(Math.min(1, d.power / 2.6)); u.sun.value.copy(d.dir); u.night.value = d.night
    u.sky.value.copy(d.sky).multiplyScalar(1 - d.night * 0.85)
    u.haze.value.copy(d.low).lerp(d.top, 0.38); u.low.value.copy(d.low)
  }
}
/** The game works without it, for example in the invented test city. */
export async function loadHorizon(alone: boolean) {
  try {
    const res = await fetch('./world/horizon.bin')
    return res.ok ? new Horizon(await res.arrayBuffer(), alone) : null
  } catch { return null }
}
