import * as THREE from 'three'
import { join } from './shapes'

/** What a piece of a person is, so the shader can colour and move it. */
const SHIRT = 0, SKIN = 1, HAIR = 2, TROUSERS = 3, SHOES = 4, SCARF = 5, LONG = 6, DARK = 7
type Kind = typeof SHIRT | typeof SKIN | typeof HAIR | typeof TROUSERS | typeof SHOES | typeof SCARF | typeof LONG | typeof DARK

/** joint: 0 still, 1 head (turns to the ball), 2 and 3 arms (go up at a goal). */
function piece(g: THREE.BufferGeometry, kind: Kind, joint = 0) {
  const o = g.index ? g.toNonIndexed() : g, n = o.getAttribute('position').count
  o.deleteAttribute('uv')
  o.setAttribute('part', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [kind, joint]).flat(), 2))
  return o
}
/** A limb between two points. */
function limb(a: [number, number, number], b: [number, number, number], r0: number, r1: number, sides: number) {
  const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p)
  return new THREE.CylinderGeometry(r1, r0, d.length(), sides, 1, sides > 6).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())).translate(...p.add(q).multiplyScalar(0.5).toArray())
}
const ball = (r: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, n: number, m = Math.max(4, n - 2)) => new THREE.SphereGeometry(r, n, m).scale(sx, sy, sz).translate(x, y, z)

/** Someone on a seat, looking along +z. The seat is at height 0. level 2 is for close by, 0 for the far side. */
function seated(level: 0 | 1 | 2) {
  const s = [5, 6, 12][level], parts: THREE.BufferGeometry[] = []
  const torso = new THREE.LatheGeometry([[0, -0.02], [0.155, 0], [0.145, 0.14], [0.165, 0.32], [0.17, 0.42], [0.13, 0.5], [0.05, 0.54]].filter((_, i) => level || i % 2 === 0 || i === 1).map(([r, y]) => new THREE.Vector2(r, y)), s).scale(1.08, 1, 0.68)
  parts.push(piece(torso, SHIRT))
  parts.push(piece(ball(0.105, 0, 0.7, 0.01, 0.9, 1.18, 0.98, [6, 7, 14][level]), SKIN, 1), piece(new THREE.SphereGeometry(0.115, [6, 7, 14][level], [3, 4, 8][level], 0, Math.PI * 2, 0, 1.5).scale(0.95, 1.16, 1.05).rotateX(-0.55).translate(0, 0.71, 0), HAIR, 1))
  parts.push(piece(ball(0.09, 0, 0.6, -0.055, 1, 1.5, 0.55, [5, 6, 10][level], [3, 4, 7][level]), LONG, 1))
  for (const x of [-1, 1]) {
    parts.push(piece(limb([x * 0.085, 0.06, 0], [x * 0.1, 0.07, 0.42], 0.085, 0.066, level ? s : 4), TROUSERS))
    parts.push(piece(limb([x * 0.1, 0.09, 0.42], [x * 0.1, -0.34, 0.4], 0.064, 0.046, level ? s : 4), TROUSERS))
    if (level > 1) parts.push(piece(ball(0.0665, x * 0.1, 0.07, 0.42, 1, 1, 1, 12), TROUSERS))
    if (level) {
      const arm = x < 0 ? 2 : 3
      parts.push(piece(limb([x * 0.185, 0.45, 0], [x * 0.215, 0.2, 0.05], 0.054, 0.045, s), SHIRT, arm), piece(limb([x * 0.215, 0.21, 0.05], [x * 0.09, 0.14, 0.29], 0.038, 0.029, s), SKIN, arm))
      parts.push(piece(ball(0.036, x * 0.085, 0.145, 0.31, 0.8, 0.7, 1.2, s), SKIN, arm), piece(ball(0.05, x * 0.1, -0.36, 0.45, 0.85, 0.6, 1.7, s), SHOES))
    } else parts.push(piece(limb([x * 0.19, 0.46, 0], [x * 0.12, 0.14, 0.24], 0.05, 0.035, 4), SHIRT, x < 0 ? 2 : 3))
  }
  if (level) parts.push(piece(new THREE.TorusGeometry(0.075, 0.034, level > 1 ? 7 : 4, level > 1 ? 14 : 7).rotateX(Math.PI / 2 - 0.25).translate(0, 0.545, 0.012), SCARF), piece(limb([0.05, 0.53, 0.075], [0.06, 0.24, 0.125], 0.036, 0.038, level > 1 ? 8 : 4).scale(1, 1, 1), SCARF))
  if (level > 1) {
    parts.push(piece(limb([0, 0.52, 0], [0, 0.62, 0.005], 0.048, 0.044, 10), SKIN), piece(ball(0.017, 0, 0.685, 0.112, 0.85, 1.2, 1, 7), SKIN, 1), piece(ball(0.02, 0, 0.645, 0.097, 1.3, 0.25, 0.5, 8), DARK, 1))
    for (const x of [-1, 1]) {
      parts.push(piece(ball(0.0095, x * 0.036, 0.715, 0.1, 1, 1, 0.6, 7), DARK, 1), piece(ball(0.02, x * 0.037, 0.742, 0.094, 1.1, 0.2, 0.5, 7), HAIR, 1), piece(ball(0.022, x * 0.096, 0.7, 0, 0.4, 1.2, 0.8, 7), SKIN, 1))
      parts.push(piece(ball(0.06, x * 0.155, 0.455, 0, 1.05, 0.9, 0.9, 10), SHIRT))
    }
  }
  const g = join(parts), n = g.getAttribute('position').count
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3))
  return g
}

const SKINS = ['#f0c8a4', '#e0ac84', '#d49c74', '#c98d64', '#9a6544', '#6b4430'], HAIRS = ['#1d1512', '#2a1c14', '#3a2618', '#6b4526', '#9c7440', '#b9b6b0'], LEGS = ['#2f4a66', '#24262b', '#3b4a5c', '#8a7458', '#5b5f66', '#44523f']
const list = (l: string[]) => l.map(c => { const k = new THREE.Color(c); return `vec3(${[k.r, k.g, k.b].map(v => v.toFixed(3)).join(', ')})` }).join(', ')

/** Everyone in the stands. Only the people near the camera get faces, hands and shoes. */
export class Spectators {
  private meshes: THREE.InstancedMesh[]
  private cheer = { value: 0 }
  private time = { value: 0 }
  private ball = { value: new THREE.Vector2() }
  private wait = 0
  private last = -1
  constructor(group: THREE.Group, private seats: { m: THREE.Matrix4; c: THREE.Color; x: number; y?: number; z: number }[], night: { value: number }, private reach?: [number, number]) {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, { night, cheer: this.cheer, time: this.time, ball: this.ball })
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec2 part; uniform float cheer, time; uniform vec2 ball;
        const vec3 skins[6] = vec3[6](${list(SKINS)}); const vec3 hairs[6] = vec3[6](${list(HAIRS)}); const vec3 legs[6] = vec3[6](${list(LEGS)});
        float luck(float n) { return fract(sin(dot(instanceMatrix[3].xz, vec2(12.98, 78.23)) + n * 37.7) * 43758.5); }
        /** Turns a point or a direction with the joint it belongs to. */
        vec3 moved(vec3 p, float solid) {
          if (part.y > 1.5) { // arms: on the lap, clapping, or up in the air
            float side = part.y < 2.5 ? -1.0 : 1.0, keen = luck(4.0);
            float up = smoothstep(0.15, 0.6, cheer) * (0.5 + 0.5 * step(0.2, keen)) * (2.5 + 0.35 * sin(time * 9.0 + keen * 20.0 + side)) + (keen > 0.86 ? 0.5 + 0.12 * sin(time * 8.0 + keen * 90.0) : 0.0);
            vec3 pivot = vec3(side * 0.185, 0.46, 0.0) * solid;
            p -= pivot;
            float c = cos(-up), s = sin(-up);
            p = vec3(p.x + side * length(p.yz) * 0.3 * min(up, 1.0), c * p.y - s * p.z, s * p.y + c * p.z) + pivot;
          } else if (part.y > 0.5) { // heads follow the ball, some people look elsewhere
            vec2 front = normalize(instanceMatrix[2].xz), to = normalize(ball - instanceMatrix[3].xz + vec2(0.01));
            float a = clamp(atan(to.x * front.y - to.y * front.x, dot(to, front)), -1.15, 1.15) * step(0.1, luck(5.0)) + (luck(6.0) - 0.5) * 0.35 + 0.07 * sin(time * 0.8 + luck(7.0) * 40.0);
            float c = cos(a), s = sin(a);
            p = vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
          }
          return p;
        }`)
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = moved(objectNormal, 0.0);')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          if (part.x > 4.5 && part.x < 5.5 && luck(1.0) > 0.42) transformed = vec3(0.0, 0.3, 0.0); // no scarf
          if (part.x > 5.5 && part.x < 6.5 && luck(2.0) > 0.42) transformed = vec3(0.0, 0.68, 0.0); // short hair
          transformed = moved(transformed, 1.0);
          transformed.y += max(0.0, sin(time * (6.5 + luck(3.0) * 3.0) + luck(8.0) * 9.0)) * 0.38 * cheer * step(-0.3, transformed.y);
          transformed *= 0.94 + luck(9.0) * 0.12;`)
        .replace('#include <color_vertex>', `#include <color_vertex>
          if (part.x > 0.5 && part.x < 1.5) vColor.rgb = skins[int(luck(10.0) * luck(11.0) * 5.99)];
          else if (part.x > 1.5 && part.x < 2.5 || part.x > 5.5 && part.x < 6.5) vColor.rgb = hairs[int(luck(12.0) * 5.99)];
          else if (part.x > 2.5 && part.x < 3.5) vColor.rgb = legs[int(luck(13.0) * 5.99)];
          else if (part.x > 3.5 && part.x < 4.5) vColor.rgb = vec3(0.05);
          else if (part.x > 6.5) vColor.rgb = vec3(0.09, 0.03, 0.025);
          else if (part.x > 4.5) vColor.rgb = fract(position.y * 9.0 + position.x * 3.0) < 0.5 ? vec3(0.45, 0.02, 0.03) : vec3(0.85);`)
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float night;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(0.95, 1.0, 1.05) * night * 0.5;')
    }
    this.meshes = ([2, 1, 0] as const).map((level, i) => {
      const m = new THREE.InstancedMesh(seated(level), mat, reach ? [100, 760, 1][i] : [260, 900, seats.length][i])
      m.setColorAt(0, new THREE.Color())
      m.count = 0
      m.frustumCulled = false
      group.add(m)
      return m
    })
  }
  /** eye and ball in the frame of the pitch, count: seats that are taken. */
  draw(eye: { x: number; y: number; z: number }, time: number, count: number, cheer: number, ball: { x: number; z: number }, not: { x: number; z: number } | null = null) {
    this.time.value = time % 1000
    this.cheer.value = cheer
    this.ball.value.lerp(new THREE.Vector2(ball.x, ball.z), 0.06)
    if (count === this.last && time - this.wait < 0.3 && time >= this.wait) return
    this.wait = time
    this.last = count
    const used = [0, 0, 0]
    for (let i = 0; i < count; i++) {
      const s = this.seats[i], d = Math.hypot(s.x - eye.x, s.z - eye.z, (eye.y - (s.y ?? 0)) * 0.7)
      if (this.reach && (d >= this.reach[1] || (not && Math.hypot(s.x - not.x, s.z - not.z) < 0.7))) continue // far away: someone else draws them. Your own seat is free.
      const [a, b] = this.reach ?? [17, 48], k = d < a && used[0] < (this.reach ? 100 : 260) ? 0 : d < b && used[1] < (this.reach ? 760 : 900) ? 1 : 2, m = this.meshes[k]
      if (this.reach && k === 2) continue
      const at = used[k]++
      m.setMatrixAt(at, s.m)
      m.setColorAt(at, s.c)
    }
    this.meshes.forEach((m, k) => {
      m.count = used[k]
      m.visible = used[k] > 0
      m.instanceMatrix.needsUpdate = m.instanceColor!.needsUpdate = true
    })
  }
}
