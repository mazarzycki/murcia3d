import * as THREE from 'three'
import { box, Copies, join, tinted } from './shapes'
import type { Vehicle } from './vehicle'

/** The main lines of a car, all lengths in metres from the middle of the car. */
interface Design {
  nose: number; hood: number; belt: number; roof: number
  /** Cabin along the car: windscreen foot and top, rear window top and foot. */
  screen: [number, number]; back: [number, number]
  width: number; doors: [number, number]; van?: boolean; taxi?: boolean; police?: boolean
}
const DESIGNS: Design[] = [
  { nose: 2.05, hood: 0.88, belt: 0.98, roof: 1.49, screen: [1.12, 0.3], back: [-1.4, -1.92], width: 1.8, doors: [0.7, -0.34] },                  // hatchback
  { nose: 2.32, hood: 0.86, belt: 0.96, roof: 1.44, screen: [1.12, 0.3], back: [-0.95, -1.75], width: 1.82, doors: [0.7, -0.34] },                // saloon
  { nose: 2.2, hood: 1.02, belt: 1.1, roof: 1.68, screen: [1.15, 0.42], back: [-1.66, -2.08], width: 1.9, doors: [0.74, -0.34] },                 // SUV
  { nose: 2.3, hood: 1.08, belt: 1.18, roof: 1.98, screen: [1.75, 0.98], back: [-2.14, -2.24], width: 1.94, doors: [1.12, 0.05], van: true },     // van
  { nose: 2.32, hood: 0.86, belt: 0.96, roof: 1.46, screen: [1.12, 0.3], back: [-1.05, -1.85], width: 1.82, doors: [0.7, -0.34], taxi: true },    // taxi
  { nose: 2.24, hood: 0.92, belt: 1.02, roof: 1.56, screen: [1.14, 0.34], back: [-1.56, -2.06], width: 1.86, doors: [0.7, -0.34], police: true }, // police
  { nose: 2.25, hood: 0.72, belt: 0.86, roof: 1.2, screen: [0.85, -0.12], back: [-0.8, -1.95], width: 1.92, doors: [0.55, -0.6] },                // sports car
  { nose: 1.8, hood: 0.86, belt: 0.93, roof: 1.42, screen: [0.82, 0.3], back: [-0.9, -1.55], width: 1.54, doors: [0.52, -0.42] },                 // small classic
]
export const KINDS = DESIGNS.length, TAXI = 4, STREET_KINDS = 4
const AXLE = 1.3, WHEEL = 0.335, ARCH = 0.4, SILL = 0.24
const lampY = (d: Design) => Math.min(0.72, d.hood - 0.17), tailY = (d: Design) => d.belt - 0.2
const ease = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }

/** Joins rows of points into one smooth skin. pane says where the windows may be. */
function skin(rows: number[][][], pane?: number[][][], closed = false) {
  const n = rows[0].length, g = new THREE.BufferGeometry(), idx: number[] = []
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < (closed ? n : n - 1); j++) {
    const a = i * n + j, b = i * n + ((j + 1) % n), c = a + n, d = b + n
    idx.push(a, c, b, b, c, d)
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat(2), 3))
  g.setAttribute('pane', new THREE.Float32BufferAttribute(pane ? pane.flat(2) : rows.flat(2).map(() => 0), 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return tinted(g)
}
/** The body: rounded in every direction, like pressed sheet metal. */
function body(d: Design, coarse = false) {
  const P = 7, W = d.width / 2, n = d.nose, stations: [z: number, w: number][] = []
  for (let k = 0; k <= 9; k++) { const f = 0.476 + (1 - k / 9) * (Math.PI / 2 - 0.476); stations.push([-n * Math.sin(f) ** (2 / P), W * Math.max(0, Math.cos(f)) ** (2 / P)]) }
  for (let k = 1; k < 16; k++) { const z = n * (-0.8 + k * 0.1); stations.push([z, W * (1 - Math.abs(z / n) ** P) ** (1 / P)]) }
  for (let k = 0; k <= 9; k++) { const f = 0.476 + (k / 9) * (Math.PI / 2 - 0.476); stations.push([n * Math.sin(f) ** (2 / P), W * Math.max(0, Math.cos(f)) ** (2 / P)]) }
  const rows = stations.map(([z, w]) => {
    const front = z > 0, hood = d.hood + (d.belt - d.hood) * (1 - ease(d.screen[0] - 0.1, n - 0.35, z))
    const top = front ? hood - (d.hood - 0.6) * 0.8 * ease(n - 0.62, n + 0.12, z) : d.belt - 0.16 * ease(n - 0.4, n + 0.1, -z)
    const bottom = SILL + 0.07 * ease(n - 0.7, n, Math.abs(z)), mid = Math.min(0.6, top - 0.12), half: number[][] = []
    for (let k = 0; k <= 5; k++) { const t = 1 - k / 5; half.push([w * (1 - 0.075 * t * t), mid - (mid - bottom) * t, z]) }
    for (let k = 1; k <= 10; k++) { const a = (k / 10) * (Math.PI / 2), e = 2 / 4.2; half.push([w * Math.max(0, Math.cos(a)) ** e, mid + (top - mid) * Math.sin(a) ** e, z]) }
    return [...half, ...half.slice(0, -1).reverse().map(([x, y, q]) => [-x, y, q])].reverse()
  })
  const some = <T>(l: T[]) => (coarse ? l.filter((_, i) => i % 2 === 0 || i === l.length - 1) : l)
  return skin(some(rows).map(some))
}
/** The cabin: windscreen, sides and roof in one skin. Pillars and roof are painted, the rest is glass. */
function cabin(d: Design, shrink = 0) {
  const base = d.belt - 0.13, round = 0.1, eaves = d.roof - round, W = d.width / 2, rows: number[][][] = [], panes: number[][][] = []
  const ring = (y: number, w: number, f: number, r: number, v: number) => {
    const c = Math.min(0.15, w * 0.3), pts: number[][] = [], info: number[][] = [], mid = (f + r) / 2
    const put = (x: number, z: number, u: number, kind: number) => {
      const bow = ease(mid, f, z) * 0.16 - ease(-mid, -r, -z) * 0.09
      pts.push([x, y, z - bow * (x / w) ** 2]); info.push([u, v, kind])
    }
    const side = (n: number, a: [number, number], b: [number, number], kind: number) => { for (let k = 0; k <= n; k++) put(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, k / n, kind) }
    const corner = (x: number, z: number, from: number) => { for (let k = 1; k < 4; k++) { const a = from + (k / 4) * (Math.PI / 2); put(x + Math.cos(a) * c, z + Math.sin(a) * c, -9, 0) } }
    side(6, [w, r + c], [w, f - c], 1); corner(w - c, f - c, 0)
    side(6, [w - c, f], [-w + c, f], 2); corner(-w + c, f - c, Math.PI / 2)
    side(6, [-w, f - c], [-w, r + c], 3); corner(-w + c, r + c, Math.PI)
    side(6, [-w + c, r], [w - c, r], 4); corner(w - c, r + c, Math.PI * 1.5)
    rows.push(pts); panes.push(info)
  }
  const wb = W - 0.07 - shrink, wt = W - (d.van ? 0.16 : 0.25) - shrink
  const at = (v: number) => ({ w: wb + (wt - wb) * v ** 1.25, f: d.screen[0] + (d.screen[1] - d.screen[0]) * v - shrink, r: d.back[1] + (d.back[0] - d.back[1]) * v ** 1.15 + shrink })
  for (let k = 0; k <= 7; k++) { const v = k / 7, o = at(v); ring(base + (eaves - base) * v, o.w, o.f, o.r, v) }
  const o = at(1), lean = 0.12
  for (let k = 1; k <= 4; k++) { const a = (k / 4) * (Math.PI / 2), i = lean * (1 - Math.cos(a)); ring(eaves + (round - 0.035) * Math.sin(a) - shrink, o.w - i, o.f - i * 2, o.r + i * 1.4, 2) }
  for (const k of [0.7, 0.35, 0.02]) { const w = (o.w - lean) * k, m = (o.f + o.r) / 2, l = ((o.f - o.r) / 2 - lean * 1.7) * k; ring(d.roof - 0.035 * k * k - shrink, w, m + l, m - l, 2) }
  return skin(rows, panes, true)
}
function details(d: Design) {
  const n = d.nose, w = d.width / 2, parts = [
    box(0.5, 0.11, 0.03, 0, 0.42, n + 0.012, '#f3f3ee'), box(0.5, 0.11, 0.03, 0, d.van ? 0.62 : 0.6, -n - 0.012, '#f3f3ee'),
    box(0.05, 0.11, 0.032, 0.23, 0.42, n + 0.013, '#234a9c'), box(0.05, 0.11, 0.032, -0.23, d.van ? 0.62 : 0.6, -n - 0.013, '#234a9c'),
    box(d.width - 0.5, 0.12, n * 2 - 0.5, 0, 0.27, 0, '#151617'),
  ]
  for (const s of [-1, 1]) {
    const arm = d.screen[0] - 0.34
    parts.push(tinted(new THREE.SphereGeometry(0.1, 10, 8).scale(1.05, 0.72, 0.62).translate(s * (w + 0.08), d.belt + 0.08, arm), '#1d1e20'), box(0.14, 0.03, 0.05, s * (w - 0.02), d.belt + 0.03, arm, '#1d1e20'))
    for (const z of [-AXLE, AXLE]) { // inside of the wheel arch, and its dark edge
      parts.push(tinted(new THREE.CylinderGeometry(ARCH + 0.015, ARCH + 0.015, 0.42, 16, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).translate(s * (w - 0.25), WHEEL, z), '#0c0c0d'))
      parts.push(box(0.03, 0.62, 0.78, s * (w - 0.42), 0.5, z, '#0c0c0d'))
    }
  }
  if (d.taxi) parts.push(tinted(new THREE.CapsuleGeometry(0.085, 0.4, 4, 10).rotateZ(Math.PI / 2).scale(1, 0.9, 1).translate(0, d.roof + 0.06, -0.2), '#6fdc6a'))
  if (d.police) parts.push(tinted(new THREE.CapsuleGeometry(0.06, 1, 4, 10).rotateZ(Math.PI / 2).scale(1, 0.8, 1.9).translate(0, d.roof + 0.05, -0.15), '#1c2b4a'))
  return join(parts)
}
function wheel() {
  const turn = (g: THREE.BufferGeometry) => g.rotateZ(Math.PI / 2), v = (x: number, y: number) => new THREE.Vector2(x, y)
  const tyre = new THREE.LatheGeometry([v(0.2, -0.1), v(0.3, -0.112), v(0.325, -0.095), v(WHEEL, -0.06), v(WHEEL, 0.06), v(0.325, 0.095), v(0.3, 0.112), v(0.2, 0.1)], 26)
  const rim = new THREE.LatheGeometry([v(0.225, -0.106), v(0.21, -0.112), v(0.2, -0.1), v(0.19, -0.05), v(0.19, 0.05), v(0.2, 0.1), v(0.21, 0.112), v(0.225, 0.106)], 26)
  const parts = [tinted(turn(tyre), '#161617'), tinted(turn(rim), '#c5c8cb'), tinted(turn(new THREE.CylinderGeometry(0.19, 0.19, 0.1, 20)), '#2b2d30')]
  for (let i = 0; i < 5; i++) for (const o of [-0.13, 0.13]) parts.push(tinted(new THREE.BoxGeometry(0.2, 0.19, 0.034).translate(0, 0.1, 0).rotateX((i / 5) * Math.PI * 2 + o), '#cfd2d5'))
  parts.push(tinted(turn(new THREE.CylinderGeometry(0.045, 0.05, 0.216, 12)), '#e4e6e8'))
  return join(parts)
}

/** Paint that knows where the lights, grille, door gaps, wheel arches and windows are, so they follow every curve. */
function paintwork(d: Design, reflections: THREE.Texture) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0, envMap: reflections, envMapIntensity: 0.5 })
  const u = {
    size: { value: new THREE.Vector4(d.width / 2, d.nose, lampY(d), tailY(d)) },
    lines: { value: new THREE.Vector4(d.doors[0], d.doors[1], d.doors[1] - 0.92, d.belt) },
    kind: { value: new THREE.Vector3(d.van ? 1 : 0, d.taxi ? 1 : 0, d.police ? 1 : 0) },
  }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pane;\nvarying vec3 vAt, vPane, vOut;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vPane = pane; vOut = normal;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec4 size, lines; uniform vec3 kind; varying vec3 vAt, vPane, vOut;
        float plate(vec2 p, vec2 c, vec2 h, float r){ vec2 q = abs(p - c) - h + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
        float inside(float d){ return 1.0 - smoothstep(-0.004, 0.004, d); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float gloss = 0.0;
        {
          vec2 side = vec2(vAt.z, vAt.y), face = vec2(abs(vAt.x), vAt.y);
          float flank = step(0.55, abs(normalize(vOut).x)), w = size.x, n = size.y;
          if (abs(vAt.x) > w - 0.42 && length(vec2(abs(vAt.z) - ${AXLE.toFixed(2)}, vAt.y - ${WHEEL.toFixed(3)})) < ${ARCH.toFixed(2)}) discard;
          float k = vPane.z, v = vPane.y;
          if (k > 0.5 && v < 1.01 && abs(k - floor(k + 0.5)) < 0.02) {
            float e = 1.0, low = 0.27, high = 0.97;
            if (k < 1.5 || (k > 2.5 && k < 3.5)) {
              float z = k < 1.5 ? 1.0 - vPane.x : vPane.x; // 0 at the windscreen
              vec2 p = vec2(z * 2.4, v * 0.6);
              if (kind.x > 0.5) e = plate(p, vec2(0.42, 0.37), vec2(0.36, 0.2), 0.05);
              else e = min(plate(p, vec2(0.65, (low + high) * 0.3), vec2(0.56, (high - low) * 0.3), 0.06), plate(p, vec2(1.77, (low + high) * 0.3), vec2(0.5, (high - low) * 0.3), 0.06));
            } else if (k < 2.5) e = plate(vec2(vPane.x * 1.5, v * 0.7), vec2(0.75, 0.44), vec2(0.735, 0.24), 0.07);
            else e = plate(vec2(vPane.x * 1.4, v * 0.6), vec2(0.7, 0.4), vec2(0.62, 0.17), 0.07);
            if (e < 0.0) discard;
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012), 1.0 - smoothstep(0.012, 0.02, e)); // rubber seal
          }
          if (k < 0.5 && v < 0.5) {
            vec3 black = vec3(0.014);
            if (kind.z > 0.5 && flank > 0.5 && vAt.y > 0.5 && vAt.y < 0.8) diffuseColor.rgb = vec3(0.016, 0.075, 0.33);
            if (kind.z > 0.5 && flank > 0.5 && vAt.y > 0.8 && vAt.y < 0.84) diffuseColor.rgb = vec3(0.8, 0.75, 0.05);
            if (kind.y > 0.5 && flank > 0.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.03, 0.025), inside(plate(side, vec2(0.18, 0.68), vec2(0.36, 0.09), 0.02)));
            float sill = vAt.y < 0.33 ? 1.0 : 0.0;
            diffuseColor.rgb = mix(diffuseColor.rgb, black, sill);
            // Gaps of doors, bonnet and boot.
            if (flank > 0.5 && vAt.y > 0.36) for (int i = 0; i < 3; i++) diffuseColor.rgb *= 1.0 - 0.75 * (1.0 - smoothstep(0.004, 0.011, abs(vAt.z - lines[i])));
            if (flank > 0.5 && vAt.z < lines.x && vAt.z > lines.z) diffuseColor.rgb *= 1.0 - 0.35 * (1.0 - smoothstep(0.004, 0.012, abs(vAt.y - lines.w + 0.21)));
            for (int i = 0; i < 2; i++) { float q = inside(plate(side, vec2(lines[i] - 0.86, lines.w - 0.155), vec2(0.09, 0.015), 0.014)) * flank; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5), q); }
            if (vAt.z > n - 0.7) {
              float lamp = inside(plate(face, vec2(w - 0.31, size.z), vec2(0.24, 0.062), 0.045)) * step(n - 0.55, vAt.z);
              float grille = inside(plate(face, vec2(0.0, size.z - 0.03), vec2(0.36, 0.055), 0.03)) * step(n - 0.2, vAt.z), intake = inside(plate(face, vec2(0.0, 0.42), vec2(w - 0.26, 0.075), 0.05)) * step(n - 0.3, vAt.z);
              diffuseColor.rgb = mix(diffuseColor.rgb, black * (1.0 + 2.5 * step(0.5, fract(vAt.y * 38.0))), max(grille, intake));
              float ring = length(face - vec2(w - 0.3, size.z));
              diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.17, 0.18, 0.2), vec3(0.95), 1.0 - smoothstep(0.036, 0.05, ring)), lamp);
              gloss = lamp;
            } else if (vAt.z < -n + 0.6) {
              float lamp = inside(plate(face, vec2(w - 0.21, size.w), kind.x > 0.5 ? vec2(0.1, 0.19) : vec2(0.23, 0.075), 0.04)) * step(vAt.z, -n + 0.34);
              float low = inside(plate(face, vec2(0.0, 0.42), vec2(w - 0.2, 0.07), 0.04)) * step(vAt.z, -n + 0.3);
              diffuseColor.rgb = mix(diffuseColor.rgb, black, low);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.003, 0.003), lamp);
              gloss = lamp;
            }
          }
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(vAt.y < 0.33 ? 0.8 : roughnessFactor, 0.08, gloss);')
  }
  return m
}

/** Draws every car in the city with a handful of draw calls. */
export class CarFleet {
  private kinds: { paint: Copies; far: Copies; glass: Copies; parts: Copies }[]
  private wheels: Copies
  private flash: Copies
  private ground: Copies
  private roll = new WeakMap<Vehicle, number>()
  private paints: THREE.MeshStandardMaterial[]
  private glass: THREE.MeshStandardMaterial
  /** Reflections of the sky, weaker at night. */
  shine(v: number) { for (const p of this.paints) p.envMapIntensity = 0.5 * v; this.glass.envMapIntensity = 1.15 * v }
  /** Where the lights sit: distance to the front, height in front and behind. */
  static lens(c: Vehicle): [number, number, number] { const d = DESIGNS[c.kind]; return [d.nose + 0.01, lampY(d), tailY(d)] }
  constructor(scene: THREE.Scene, reflections: THREE.Texture) {
    this.glass = new THREE.MeshStandardMaterial({ color: '#161d22', roughness: 0.05, metalness: 0.4, envMap: reflections, envMapIntensity: 1.15 })
    const parts = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
    this.paints = DESIGNS.map(d => paintwork(d, reflections))
    this.kinds = DESIGNS.map((d, i) => ({
      paint: new Copies(scene, join([body(d), cabin(d)]), this.paints[i], 60),
      far: new Copies(scene, join([body(d, true), cabin(d)]), this.paints[i], 120), // simpler shape for distant cars
      glass: new Copies(scene, cabin(d, 0.014), this.glass, 130, false),
      parts: new Copies(scene, details(d), parts, 130, false),
    }))
    this.flash = new Copies(scene, tinted(new THREE.SphereGeometry(0.16, 8, 6).scale(1.5, 0.75, 0.8)), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), 40, false)
    this.wheels = new Copies(scene, wheel(), parts, 760)
    // Soft shade below the car, so it stands on the road instead of floating above it.
    const c = document.createElement('canvas')
    c.width = 64; c.height = 128
    const g = c.getContext('2d')!
    g.filter = 'blur(7px)'
    g.fillStyle = '#000'
    g.fillRect(13, 14, 38, 100)
    this.ground = new Copies(scene, new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.72, depthWrite: false }), 420, false)
    this.ground.mesh.receiveShadow = false
  }
  draw(cars: Vehicle[], eye: THREE.Vector3, dt: number, alarm: (c: Vehicle) => boolean = () => false) {
    const all = [...this.kinds.flatMap(k => [k.paint, k.far, k.glass, k.parts]), this.wheels, this.flash, this.ground]
    all.forEach(c => c.begin())
    const m = new THREE.Matrix4(), w = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), colour = new THREE.Color(), at = new THREE.Vector3(), size = new THREE.Vector3()
    for (const c of cars) {
      const away = Math.hypot(c.x - eye.x, c.z - eye.z)
      if (away > 280 || c.y < -6 || c.kind >= KINDS) continue // two wheels are drawn in bikes.ts
      const d = DESIGNS[c.kind]
      if (c.y === 0 && away < 160) this.ground.add(w.compose(at.set(c.x, 0.035, c.z), q.setFromEuler(e.set(0, c.heading, 0)), size.set(d.width * 1.5, 1, d.nose * 2.5)))
      m.compose(at.set(c.x, c.y, c.z), q.setFromEuler(e.set(Math.min(0.5, -c.y * 0.12) - c.lean.pitch, c.heading, c.lean.roll)), one)
      const k = this.kinds[c.kind]
      ;(away < 35 ? k.paint : k.far).add(m, colour.set(c.colour)); k.glass.add(m); k.parts.add(m)
      if (d.police && alarm(c)) {
        const beat = Math.floor(performance.now() / 130) % 4
        for (const x of [-0.38, 0.38]) this.flash.add(w.makeTranslation(x, d.roof + 0.1, -0.15).premultiply(m), colour.set((x < 0) === beat < 2 && beat % 2 === 0 ? '#5fa8ff' : '#0b2a66'))
      }
      if (away > 100) continue
      const r = ((this.roll.get(c) ?? 0) + (c.speed * dt) / WHEEL) % (Math.PI * 2), half = d.width / 2 - 0.135
      this.roll.set(c, r)
      for (const z of [AXLE, -AXLE]) for (const x of [-half, half]) {
        w.makeRotationFromEuler(e.set(r, z > 0 ? -c.steer * 0.42 : 0, 0)).setPosition(x, WHEEL, z).premultiply(m)
        this.wheels.add(w)
      }
    }
    all.forEach(c => c.end())
  }
}
