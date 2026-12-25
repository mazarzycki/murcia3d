import * as THREE from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import type { Vec } from './collision'
import { type Builder, chequer, picture, r, speckle, tiles } from './room'

/** The bathroom of your flat, behind the wall with the wardrobe. All numbers are metres from the middle of the big room. */
const WALL = 4.5, X0 = 4.62, X1 = 8.2, Z0 = 1.4, Z1 = 5, HIGH = 2.55
export const DOOR = { from: 3.75, to: 4.85, high: 2.1 }
const TUB = { x: 7.81, z: 2.24, w: 0.78, d: 1.68, rim: 0.56, floor: 0.13 }, RAIL = 2.02, END = Z0 + TUB.d + 0.02
const WHITE = '#f7f8f7', CHROME = '#c3cbd0', GREY = '#9aa3a8', WOOD = '#a9794c'
const MIRROR = { x: 5.75, y: 1.58, w: 1.15, h: 0.86 }

/** Outline of the flat with the bathroom, so that you can walk through the door. */
export const outline = (left: number, back: number, front: number) => [left, back, WALL, back, WALL, DOOR.from, X0, DOOR.from, X0, Z0, X1, Z0, X1, Z1, X0, Z1, X0, DOOR.to, WALL, DOOR.to, WALL, front, left, front]

export function bathroom(b: Builder) {
  const W = X1 - X0, D = Z1 - Z0, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2
  const white = picture(256, 256, (g, w, h) => {
    g.fillStyle = '#c9cfd0'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 16; i++) { const v = 240 + r() * 12; g.fillStyle = `rgb(${v - 3},${v},${v})`; g.fillRect((i % 4) * 64 + 1.5, (i >> 2) * 64 + 1.5, 61, 61); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect((i % 4) * 64 + 6, (i >> 2) * 64 + 6, 26, 3) }
  }), painted = picture(256, 256, tiles)
  const sheet = (map: THREE.Texture, len: number, high: number, x: number, y: number, z: number, a: number, size: number) => {
    const g = new THREE.PlaneGeometry(len, high).rotateY(a).translate(x, y + high / 2, z), uv = g.getAttribute('uv')
    for (let i = 0; i < 4; i++) uv.setXY(i, (uv.getX(i) * len) / size, (uv.getY(i) * high) / size)
    b.face(g, map)
  }
  /** White tiles up to the height of the door, with a band of painted ones. */
  const side = (len: number, x: number, z: number, a: number) => {
    const out = (o: number): [number, number] => [x + Math.sin(a) * o, z + Math.cos(a) * o], [px, pz] = out(0.006), [qx, qz] = out(0.012)
    b.add(new THREE.PlaneGeometry(len, HIGH).rotateY(a).translate(x, HIGH / 2, z), '#f4efe2')
    sheet(white, len, DOOR.high, px, 0, pz, a, 0.64)
    sheet(painted, len, 0.2, qx, 1.02, qz, a, 0.4)
    b.add(new THREE.BoxGeometry(len, 0.03, 0.03).rotateY(a).translate(x, DOOR.high, z), '#1c4694')
  }
  const H = Math.PI / 2
  side(W, cx, Z0, 0); side(W, cx, Z1, Math.PI); side(D, X1, cz, -H)
  side(DOOR.from - Z0, X0, (DOOR.from + Z0) / 2, H); side(Z1 - DOOR.to, X0, (Z1 + DOOR.to) / 2, H)
  b.box(0.1, HIGH - DOOR.high, DOOR.to - DOOR.from, X0 - 0.05, DOOR.high, (DOOR.from + DOOR.to) / 2, '#f4efe2')
  b.face(new THREE.PlaneGeometry(W, D).rotateX(-H).translate(cx, 0.001, cz), picture(256, 256, chequer('#eef0ee', '#7fa0b4'), W / 0.6, D / 0.6))
  b.add(new THREE.PlaneGeometry(0.14, DOOR.to - DOOR.from).rotateX(-H).translate((WALL + X0) / 2, 0.004, (DOOR.from + DOOR.to) / 2), '#cfc8b8')
  b.add(new THREE.PlaneGeometry(W, D).rotateX(H).translate(cx, HIGH, cz), '#f6f3ea')
  // Door frame, and the door open against the wall
  for (const z of [DOOR.from + 0.03, DOOR.to - 0.03]) b.box(0.2, DOOR.high, 0.07, (WALL + X0) / 2, 0, z, WHITE)
  b.box(0.2, 0.08, DOOR.to - DOOR.from + 0.1, (WALL + X0) / 2, DOOR.high - 0.04, (DOOR.from + DOOR.to) / 2, WHITE)
  b.box(1.02, 2.02, 0.04, X0 + 0.58, 0.02, Z1 - 0.06, '#eee8da'); for (const y of [0.22, 1.12]) b.box(0.7, 0.72, 0.012, X0 + 0.58, y, Z1 - 0.086, '#e0d8c5')
  b.box(0.12, 0.02, 0.05, X0 + 1.02, 1, Z1 - 0.11, '#c9a15a')
  b.block(X0 + 0.55, Z1 - 0.05, 1.1, 0.1, 2)

  // Bathtub with a tiled wall at its foot, tap, shower and rail
  const t = TUB
  b.shade(t.x - 0.1, t.z, t.w + 0.5, t.d + 0.4)
  b.box(0.06, t.rim, t.d, t.x - t.w / 2 + 0.03, 0, t.z, WHITE); b.box(0.06, t.rim, t.d, t.x + t.w / 2 - 0.03, 0, t.z, WHITE)
  for (const s of [-1, 1]) b.box(t.w, t.rim, 0.07, t.x, 0, t.z + s * (t.d / 2 - 0.035), WHITE)
  b.box(0.12, 0.035, t.d, t.x - t.w / 2 + 0.05, t.rim, t.z, '#ffffff'); b.box(0.1, 0.035, t.d, t.x + t.w / 2 - 0.05, t.rim, t.z, '#ffffff'); for (const s of [-1, 1]) b.box(t.w, 0.035, 0.12, t.x, t.rim, t.z + s * (t.d / 2 - 0.06), '#ffffff')
  b.box(t.w - 0.1, 0.02, t.d - 0.12, t.x, t.floor - 0.02, t.z, '#e2e9eb'); b.tube(0.03, 0.03, 0.004, t.x, t.floor, t.z - 0.55, GREY, 12)
  b.box(t.w + 0.02, DOOR.high, 0.1, t.x, 0, END + 0.05, WHITE)
  sheet(white, t.w + 0.02, DOOR.high, t.x, 0, END + 0.104, 0, 0.64); sheet(painted, t.w + 0.02, 0.2, t.x, 1.02, END + 0.11, 0, 0.4); sheet(white, t.w, DOOR.high, t.x, 0, END - 0.004, Math.PI, 0.64)
  sheet(white, 0.1, DOOR.high, t.x - t.w / 2 - 0.016, 0, END + 0.05, -H, 0.64); b.box(t.w + 0.06, 0.03, 0.14, t.x, DOOR.high, END + 0.05, '#1c4694')
  b.block(t.x, t.z + 0.05, t.w + 0.02, t.d + 0.16, 2)
  b.box(0.22, 0.05, 0.05, t.x, 0.82, Z0 + 0.05, CHROME); b.tube(0.022, 0.022, 0.1, t.x, 0.74, Z0 + 0.12, CHROME, 8); for (const s of [-1, 1]) b.tube(0.03, 0.03, 0.05, t.x + s * 0.13, 0.82, Z0 + 0.06, CHROME, 10)
  b.tube(0.011, 0.011, 1.18, t.x, 0.86, Z0 + 0.05, CHROME, 8); b.box(0.022, 0.022, 0.34, t.x, 2.03, Z0 + 0.2, CHROME); b.tube(0.03, 0.12, 0.05, t.x, 1.97, Z0 + 0.36, CHROME, 20)
  b.add(new THREE.CylinderGeometry(0.012, 0.012, t.d + 0.02, 8).rotateX(H).translate(t.x - t.w / 2 - 0.01, RAIL, t.z), CHROME)
  b.box(0.1, 0.02, 0.3, X1 - 0.06, 1.3, t.z + 0.3, CHROME); for (const [z, c, h] of [[0.2, '#e2a63b', 0.16], [0.3, '#4f8f7a', 0.19], [0.39, '#d9698a', 0.13]] as const) b.tube(0.024, 0.032, h, X1 - 0.06, 1.32, t.z + z, c, 10)
  b.box(0.52, 0.018, 0.78, 7, 0.004, 2.72, '#2f5d8a'); b.box(0.44, 0.02, 0.7, 7, 0.006, 2.72, '#5f8fbb')

  // Washbasin on a wooden cabinet
  const v = MIRROR.x
  b.shade(v, Z0 + 0.35, 1.6, 0.9)
  b.box(1.3, 0.62, 0.46, v, 0.2, Z0 + 0.23, WOOD); for (const s of [-1, 1]) { b.box(0.6, 0.52, 0.015, v + s * 0.32, 0.25, Z0 + 0.465, '#b98a5a'); b.box(0.16, 0.014, 0.02, v + s * 0.32, 0.7, Z0 + 0.48, '#d9b566'); b.box(0.05, 0.2, 0.05, v + s * 0.58, 0, Z0 + 0.38, WOOD) }
  b.box(1.36, 0.04, 0.5, v, 0.82, Z0 + 0.25, '#f1ede4'); b.block(v, Z0 + 0.25, 1.36, 0.5)
  const bowl = (pts: number[][], sx: number, sz: number, x: number, y: number, z: number, c: string) => b.add(new THREE.LatheGeometry(pts.map(([a, h]) => new THREE.Vector2(a, h)), 26).scale(sx, 1, sz).translate(x, y, z), c)
  bowl([[0.11, 0], [0.17, 0.05], [0.2, 0.13], [0.185, 0.13], [0.15, 0.055], [0, 0.035]], 1.25, 0.95, v, 0.86, Z0 + 0.27, '#ffffff')
  b.tube(0.016, 0.02, 0.24, v, 0.86, Z0 + 0.07, CHROME, 10); b.box(0.022, 0.02, 0.16, v, 1.09, Z0 + 0.14, CHROME); b.box(0.02, 0.05, 0.02, v, 1.11, Z0 + 0.07, CHROME)
  b.tube(0.035, 0.03, 0.09, v + 0.48, 0.86, Z0 + 0.13, '#1c4694', 14); for (const [d, c] of [[-0.012, '#e8506a'], [0.014, '#4f8f7a']] as const) b.add(new THREE.CylinderGeometry(0.005, 0.005, 0.17, 6).rotateZ(d * 14).translate(v + 0.48 + d * 1.6, 1, Z0 + 0.13), c)
  b.tube(0.026, 0.034, 0.12, v - 0.44, 0.86, Z0 + 0.15, '#f1cf3c', 12); b.tube(0.008, 0.008, 0.05, v - 0.44, 0.98, Z0 + 0.15, '#fff', 6); b.box(0.012, 0.01, 0.05, v - 0.44, 1.03, Z0 + 0.17, '#fff')
  b.box(MIRROR.w + 0.08, MIRROR.h + 0.08, 0.02, v, MIRROR.y - MIRROR.h / 2 - 0.04, Z0 + 0.03, WOOD)
  b.box(MIRROR.w * 0.7, 0.05, 0.07, v, MIRROR.y + MIRROR.h / 2 + 0.07, Z0 + 0.06, CHROME); b.light(new THREE.BoxGeometry(MIRROR.w * 0.66, 0.035, 0.05).translate(v, MIRROR.y + MIRROR.h / 2 + 0.075, Z0 + 0.105), '#fff6dd')

  // Washing machine with a basket of laundry
  b.shade(6.85, Z0 + 0.35, 0.8, 0.9)
  b.box(0.58, 0.85, 0.56, 6.85, 0, Z0 + 0.29, '#fbfbfa'); b.box(0.54, 0.11, 0.01, 6.85, 0.71, Z0 + 0.575, '#e3e7e9'); b.box(0.13, 0.07, 0.014, 6.72, 0.73, Z0 + 0.575, '#f4f6f7'); b.add(new THREE.CylinderGeometry(0.026, 0.026, 0.03, 14).rotateX(H).translate(6.93, 0.765, Z0 + 0.585), CHROME); b.light(new THREE.PlaneGeometry(0.06, 0.03).translate(7.04, 0.765, Z0 + 0.582), '#7dd8a0')
  b.add(new THREE.TorusGeometry(0.175, 0.028, 8, 28).translate(6.85, 0.4, Z0 + 0.58), '#c9cfd3'); b.add(new THREE.CircleGeometry(0.165, 24).translate(6.85, 0.4, Z0 + 0.578), '#39454d'); b.add(new THREE.CircleGeometry(0.12, 18, 3.5, 2.5).translate(6.85, 0.4, Z0 + 0.581), '#b9463c'); b.block(6.85, Z0 + 0.29, 0.6, 0.6)
  b.tube(0.2, 0.16, 0.22, 6.85, 0.85, Z0 + 0.29, '#c39a63', 16); for (const [x, z, c] of [[-0.07, 0.03, '#c8372d'], [0.08, 0.05, '#f2efe6'], [0.01, -0.08, '#2f5d8a']] as const) b.add(new THREE.IcosahedronGeometry(0.1, 1).scale(1, 0.55, 1).translate(6.85 + x, 1.07, Z0 + 0.29 + z), c)

  // Toilet and bidet
  for (const [z, bidet] of [[3.72, 0], [4.46, 1]] as const) {
    b.shade(7.8, z, 0.9, 0.7)
    bowl(bidet ? [[0.12, 0], [0.1, 0.12], [0.14, 0.27], [0.19, 0.37], [0.195, 0.39], [0.16, 0.39], [0.12, 0.3], [0, 0.27]] : [[0.12, 0], [0.1, 0.12], [0.14, 0.27], [0.19, 0.38], [0.19, 0.4], [0, 0.4]], 1.32, 0.98, 7.76, 0, z, '#ffffff')
    b.box(0.2, 0.39, 0.26, 8.08, 0, z, '#ffffff'); b.block(7.86, z, 0.66, 0.42, 0.8)
    if (bidet) { b.tube(0.012, 0.015, 0.11, 8.02, 0.39, z, CHROME, 8); b.box(0.1, 0.016, 0.02, 7.98, 0.49, z, CHROME) }
    else { b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.028, 26).scale(1.3, 1, 0.98).translate(7.75, 0.42, z), '#f2f4f4'); b.box(0.18, 0.38, 0.42, 8.1, 0.4, z, '#ffffff'); b.box(0.2, 0.03, 0.44, 8.1, 0.78, z, '#f6f8f8'); b.tube(0.025, 0.025, 0.012, 8.1, 0.81, z, CHROME, 14) }
  }
  b.add(new THREE.CylinderGeometry(0.055, 0.055, 0.1, 16).rotateX(H).translate(8.11, 0.72, 4.09), '#fbfaf6'); b.box(0.02, 0.02, 0.16, 8.17, 0.72, 4.09, CHROME)
  b.tube(0.05, 0.045, 0.14, 8.08, 0, 3.4, CHROME, 12); b.tube(0.01, 0.01, 0.3, 8.08, 0.1, 3.4, CHROME, 6)
  // Towels on a warm rail, a plant and the lamp
  for (const x of [6.05, 6.55]) b.tube(0.014, 0.014, 1.15, x, 0.7, Z1 - 0.07, CHROME, 8)
  for (let i = 0; i < 7; i++) b.box(0.5, 0.02, 0.02, 6.3, 0.76 + i * 0.17, Z1 - 0.07, CHROME)
  b.box(0.42, 0.52, 0.05, 6.3, 1.27, Z1 - 0.08, '#1c4694'); b.box(0.43, 0.05, 0.055, 6.3, 1.34, Z1 - 0.08, '#e9e4d6'); b.box(0.42, 0.3, 0.05, 6.3, 0.84, Z1 - 0.08, '#e2a63b')
  b.shade(6.95, 4.72, 0.7, 0.7); b.tube(0.15, 0.11, 0.26, 6.95, 0, 4.74, '#b5633f', 14); b.block(6.95, 4.74, 0.32, 0.32)
  for (let i = 0; i < 16; i++) { const a = i * 2.4, up = 0.45 + (i % 4) * 0.12; b.add(new THREE.PlaneGeometry(0.08, up, 1, 3).translate(0, up / 2, 0).rotateX(0.12 + (i % 5) * 0.09).rotateY(a).translate(6.95, 0.24, 4.74), i % 2 ? '#4f8f4a' : '#3b7440') }
  b.add(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 24).translate(6.3, HIGH - 0.03, 3.3), '#e8e4d8'); b.light(new THREE.CylinderGeometry(0.165, 0.165, 0.02, 24).translate(6.3, HIGH - 0.06, 3.3), '#fff4d6')
}

/** What moves in the bathroom: the mirror, the curtain and the steam. */
export class Bath {
  /** Feet of someone who takes a shower. */
  stand = { x: TUB.x, y: TUB.floor, z: Z0 + 0.62, heading: -Math.PI / 2 }
  /** Where the camera waits meanwhile, and what it looks at. */
  watch = { x: X0 + 0.45, y: 1.72, z: 4.5, to: { x: 7.55, y: 1.12, z: 2.35 } }
  private mirror: Reflector
  private dull: THREE.Mesh
  private curtain: THREE.Mesh
  private steam: THREE.Sprite[] = []
  constructor(b: Builder) {
    const glass = new THREE.PlaneGeometry(MIRROR.w, MIRROR.h)
    this.mirror = new Reflector(glass, { textureWidth: 640, textureHeight: 480, color: 0x9aa09f })
    this.dull = new THREE.Mesh(glass, new THREE.MeshBasicMaterial({ color: '#b9cdd6' }))
    for (const m of [this.mirror, this.dull]) m.position.set(MIRROR.x, MIRROR.y, Z0 + 0.06)
    this.mirror.visible = false
    // Cloth in folds, with lemons from the huerta
    const N = 72, long = TUB.d - 0.04, tall = RAIL - 0.42, g = new THREE.PlaneGeometry(long, tall, N, 1).rotateY(-Math.PI / 2).translate(0, tall / 2, long / 2), p = g.getAttribute('position')
    for (let i = 0; i < p.count; i++) p.setX(i, Math.sin((p.getZ(i) / long) * Math.PI * 2 * 9) * (p.getY(i) > tall / 2 ? 0.022 : 0.04))
    g.computeVertexNormals()
    this.curtain = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, map: picture(512, 512, (c, w, h) => {
      c.fillStyle = '#f8f6ee'; c.fillRect(0, 0, w, h)
      for (let i = 0; i < 18; i++) {
        c.save(); c.translate(((i % 3) + (Math.floor(i / 3) % 2 ? 0.75 : 0.25)) * (w / 3), (Math.floor(i / 3) + 0.5) * (h / 6)); c.rotate(i * 1.9)
        c.fillStyle = '#4f8a3e'; c.beginPath(); c.ellipse(-26, -12, 20, 8, 0.5, 0, 7); c.fill()
        c.fillStyle = '#f3cf35'; c.beginPath(); c.ellipse(0, 0, 25, 17, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(24, 0, 7, 5, 0, 0, 7); c.fill()
        c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(-5, -7, 10, 4, 0, 0, 7); c.fill(); c.restore()
      }
      speckle(c, w, h, 300, 0.03)
    }) }))
    this.curtain.position.set(TUB.x - TUB.w / 2 - 0.01, 0.4, Z0 + 0.03)
    const soft = picture(64, 64, (c, w, h) => { const f = c.createRadialGradient(32, 32, 2, 32, 32, 31); f.addColorStop(0, 'rgba(255,255,255,.9)'); f.addColorStop(1, 'rgba(255,255,255,0)'); c.clearRect(0, 0, w, h); c.fillStyle = f; c.fillRect(0, 0, w, h) })
    for (let i = 0; i < 9; i++) this.steam.push(new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, transparent: true, opacity: 0, depthWrite: false })))
    b.group.add(this.mirror, this.dull, this.curtain, ...this.steam)
    this.wash(0, 0, 0)
  }
  /** shut: how far the curtain is drawn, steam: how much of it, both 0 to 1. */
  wash(shut: number, steam: number, time: number) {
    this.curtain.scale.z = 0.17 + shut * 0.83
    this.steam.forEach((m, i) => {
      const k = (time * 0.32 + i / 9) % 1, s = 0.5 + k * 0.9
      m.visible = steam > 0.01
      m.position.set(TUB.x - 0.15 - k * 0.5 + Math.sin(i * 2.1 + time) * 0.12, 1.75 + k * 0.7, Z0 + 0.35 + ((i * 0.37) % 1) * 1.3)
      m.scale.set(s, s, 1)
      m.material.opacity = steam * 0.55 * Math.sin(k * Math.PI)
    })
  }
  /** The mirror draws the room a second time, so it only works while you are near. p: your place in the flat. Says whether you are in the bathroom. */
  see(p: Vec, real: boolean) {
    const near = p.x > WALL - 1.2 && p.z > Z0 && p.z < Z1
    this.mirror.visible = near && real
    this.dull.visible = !this.mirror.visible
    return near && p.x > WALL
  }
}
