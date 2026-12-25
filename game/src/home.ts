import * as THREE from 'three'
import { Bath, bathroom, DOOR, outline } from './bath'
import { Builder, picture, r, speckle, tiles } from './room'
import type { Vec } from './collision'
import { box, join, tinted } from './shapes'

export type Thing = 'bed' | 'wardrobe' | 'shelf' | 'keys' | 'coffee' | 'shower' | 'basin' | 'toilet'
export interface Keepsakes { medals: number[]; penalties: number; story: boolean; album: boolean; cards: boolean[] }

const W = 9, L = 10, H = 2.9, DEEP = 2.9, WOOD = '#a9794c', DARK = '#6b452b', WHITE = '#f3efe6'
/** How wide the painted view beyond the terrace is, seen from its middle. */
const FAR = 12, WIDE = Math.tan((55 * Math.PI) / 180) * FAR * 2, ASPECT = 16 / 9
const MEDAL = ['#5d564d', '#b9773a', '#c9cdd2', '#e9bd3f']

/** Lets the upper part and the sides of the picture melt into the real sky behind it. */
function faded(g: THREE.PlaneGeometry) {
  const uv = g.getAttribute('uv'), c = new Float32Array(uv.count * 4).fill(1), soft = (v: number) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t) }
  for (let i = 0; i < uv.count; i++) c[i * 4 + 3] = soft((1 - uv.getY(i)) / 0.17) * soft(Math.min(uv.getX(i), 1 - uv.getX(i)) / 0.09)
  return g.setAttribute('color', new THREE.BufferAttribute(c, 4))
}

/** Your flat: what stands where, and the parts that change with your progress. */
export class HomeParts {
  spots: (Vec & { id: Thing; r: number })[] = [
    { id: 'bed', x: 1.55, z: -3.1, r: 1.25 }, { id: 'wardrobe', x: 3, z: 2.2, r: 1.05 }, { id: 'shelf', x: 3.2, z: -0.25, r: 1.1 }, { id: 'keys', x: 2.3, z: 4.05, r: 0.95 }, { id: 'coffee', x: -2.95, z: 2.3, r: 1.1 },
    { id: 'shower', x: 7, z: 2.55, r: 0.75 }, { id: 'basin', x: 5.75, z: 2.45, r: 0.85 }, { id: 'toilet', x: 7.1, z: 3.75, r: 0.7 },
  ]
  /** Feet of someone who lies in bed, with the head on the pillow. */
  bed = { x: 2.35, y: 0.47, z: -3.1, heading: -Math.PI / 2 }
  readonly bath: Bath
  private at = { x: 0, z: 0 }
  private group = new THREE.Group()
  private things: THREE.Mesh | null = null
  private canvas = document.createElement('canvas')
  private view = new THREE.CanvasTexture(this.canvas)
  private board = document.createElement('canvas')
  private boardMap = new THREE.CanvasTexture(this.board)
  constructor(b: Builder) {
    this.bath = new Bath(b)
    this.canvas.width = 1280; this.canvas.height = 720
    this.board.width = 640; this.board.height = 360
    this.view.colorSpace = this.boardMap.colorSpace = THREE.SRGBColorSpace
    this.view.generateMipmaps = false
    this.view.minFilter = THREE.LinearFilter
    this.group.add(
      new THREE.Mesh(faded(new THREE.PlaneGeometry(WIDE, WIDE / ASPECT, 12, 12)).translate(0, 1.55, -L / 2 - DEEP / 2 - FAR), new THREE.MeshBasicMaterial({ map: this.view, vertexColors: true, transparent: true, depthWrite: false, fog: false, toneMapped: false })),
      new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.4).rotateY(Math.PI / 2).translate(-W / 2 + 0.05, 1.72, -2.4), new THREE.MeshLambertMaterial({ map: this.boardMap })))
    b.group.add(this.group)
  }
  moved(x: number, z: number) {
    this.at = { x, z }
    for (const s of [...this.spots, this.bed, this.bath.stand, this.bath.watch, this.bath.watch.to]) { s.x += x; s.z += z }
    return this
  }
  near(p: Vec) {
    const far = (s: Vec) => Math.hypot(s.x - p.x, s.z - p.z)
    return this.spots.filter(s => far(s) < s.r).sort((a, b) => far(a) - far(b))[0] ?? null
  }
  /** real: does the mirror reflect, or is that too much for this phone? */
  see(p: Vec, real: boolean) { return this.bath.see({ x: p.x - this.at.x, z: p.z - this.at.z }, real) }
  /** Aims a camera from the roof, so that its picture fits behind the terrace. */
  static aim(camera: THREE.PerspectiveCamera, from: number[], to: number[]) {
    camera.position.set(from[0], from[1], from[2])
    camera.lookAt(to[0], from[1], to[1])
    camera.aspect = ASPECT
    camera.fov = (Math.atan(WIDE / ASPECT / 2 / FAR) * 360) / Math.PI
    camera.updateProjectionMatrix()
  }
  /** Copies the picture the game has just drawn. */
  look(from: HTMLCanvasElement) {
    this.canvas.getContext('2d')!.drawImage(from, 0, 0, this.canvas.width, this.canvas.height)
    this.view.needsUpdate = true
  }
  /** Medals, cups and postcards you have earned so far. */
  arrange(k: Keepsakes) {
    const out: THREE.BufferGeometry[] = [], X = W / 2 - 0.2
    k.medals.forEach((m, i) => { // one stand for each race
      const z = -0.95 + i * 0.7
      out.push(box(0.2, 0.05, 0.4, X, 1.075, z, DARK), box(0.03, 0.42, 0.34, X + 0.05, 1.3, z, '#2a3f66'))
      if (!m) { out.push(tinted(new THREE.TorusGeometry(0.09, 0.008, 5, 20).rotateY(Math.PI / 2).translate(X + 0.03, 1.26, z), '#7d8aa3')); return }
      out.push(box(0.012, 0.16, 0.05, X + 0.03, 1.42, z, '#c8372d'), tinted(new THREE.CylinderGeometry(0.095, 0.095, 0.025, 24).rotateZ(Math.PI / 2).translate(X + 0.025, 1.26, z), MEDAL[m]), tinted(new THREE.CylinderGeometry(0.06, 0.06, 0.034, 24).rotateZ(Math.PI / 2).translate(X + 0.025, 1.26, z), m === 1 ? '#d39355' : '#fbe7a6'))
    })
    const cup = (z: number, colour: string, s: number) => out.push(box(0.16 * s, 0.1 * s, 0.16 * s, X, 1.65 + 0.05 * s, z, '#3a2a20'), tinted(new THREE.LatheGeometry([[0, 0], [0.06, 0], [0.02, 0.05], [0.02, 0.1], [0.08, 0.16], [0.11, 0.32], [0.1, 0.32], [0.06, 0.18], [0, 0.17]].map(([a, y]) => new THREE.Vector2(a * s, y * s)), 20).translate(X, 1.65 + 0.1 * s, z), colour),
      ...[-1, 1].map(e => tinted(new THREE.TorusGeometry(0.05 * s, 0.012 * s, 6, 14).rotateY(Math.PI / 2).translate(X, 1.65 + 0.33 * s, z + e * 0.125 * s), colour)))
    if (k.album) cup(-0.95, MEDAL[2], 0.85)
    if (k.story) cup(-0.25, MEDAL[3], 1.1)
    if (k.penalties >= 5) { // the ball of a perfect round
      out.push(tinted(new THREE.TorusGeometry(0.07, 0.015, 6, 18).rotateX(Math.PI / 2).translate(X, 1.665, 0.45), DARK), tinted(new THREE.IcosahedronGeometry(0.13, 2).translate(X, 1.8, 0.45), '#f6f4ee'))
      const p = new THREE.IcosahedronGeometry(1, 0).getAttribute('position'), seen = new Set<string>()
      for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), id = v.toArray().map(n => n.toFixed(2)).join(); if (seen.has(id)) continue; seen.add(id); out.push(tinted(new THREE.CylinderGeometry(0.036, 0.036, 0.012, 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v)).translate(X + v.x * 0.128, 1.8 + v.y * 0.128, 0.45 + v.z * 0.128), '#22242a')) }
    }
    if (this.things) { this.things.geometry.dispose(); this.group.remove(this.things) }
    this.things = new THREE.Mesh(join(out.map(g => { const o = g.index ? g.toNonIndexed() : g; o.deleteAttribute('uv'); return o })), MATTE)
    this.group.add(this.things)

    const g = this.board.getContext('2d')!, n = k.cards.length, cols = Math.max(4, Math.ceil(Math.sqrt(n * 1.9))), rows = Math.max(1, Math.ceil(n / cols)), w = 604 / cols, h = 324 / rows, rnd = [0.03, -0.04, 0.02, -0.02, 0.05]
    g.fillStyle = DARK; g.fillRect(0, 0, 640, 360)
    g.fillStyle = '#c79a66'; g.fillRect(12, 12, 616, 336)
    for (let i = 0; i < 700; i++) { g.fillStyle = i % 2 ? 'rgba(90,55,25,.16)' : 'rgba(255,235,200,.14)'; g.fillRect(12 + ((i * 97.3) % 612), 12 + ((i * 53.7) % 332), 3, 3) }
    k.cards.forEach((have, i) => {
      const cw = w - 14, ch = Math.min(h - 14, cw * 0.72)
      g.save(); g.translate(18 + (i % cols) * w + w / 2, 18 + Math.floor(i / cols) * h + h / 2)
      if (!have) { g.setLineDash([5, 5]); g.strokeStyle = 'rgba(70,40,15,.45)'; g.lineWidth = 2; g.strokeRect(-cw / 2, -ch / 2, cw, ch); g.restore(); return }
      g.rotate(rnd[i % 5])
      g.fillStyle = '#fffdf6'; g.fillRect(-cw / 2, -ch / 2, cw, ch)
      const x = -cw / 2 + 4, y = -ch / 2 + 4, a = cw - 8, b = ch - 8, sky = g.createLinearGradient(0, y, 0, y + b)
      sky.addColorStop(0, ['#3d7fc0', '#e08a4e', '#5a9bc9', '#7a6fb0'][i % 4]); sky.addColorStop(1, '#f7e3bd')
      g.fillStyle = sky; g.fillRect(x, y, a, b)
      g.fillStyle = ['#b9804e', '#9c5a3f', '#c99a5a'][i % 3] // roofs and a tower
      for (let q = 0; q < 6; q++) { const t = b * (0.2 + ((i * 7 + q * 5) % 6) * 0.06); g.fillRect(x + (q * a) / 6, y + b - t, a / 6 + 1, t) }
      g.fillStyle = '#7a4a30'; g.fillRect(x + a * (0.2 + (i % 5) * 0.13), y + b * 0.22, a * 0.12, b * 0.78)
      g.fillStyle = '#c8372d'; g.beginPath(); g.arc(0, -ch / 2 + 3, 4.5, 0, 7); g.fill()
      g.restore()
    })
    this.boardMap.needsUpdate = true
  }
}
const MATTE = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })

/** A flat under the roof: one room with bed, sofa and kitchen, a bathroom and a terrace. */
export function home(b: Builder) {
  const floor = picture(256, 256, (g, w, h) => { // patterned cement tiles
    g.fillStyle = '#ded2ba'; g.fillRect(0, 0, w, h)
    for (const [x, y] of [[0, 0], [128, 0], [0, 128], [128, 128]]) {
      g.save(); g.translate(x + 64, y + 64)
      for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.fillStyle = '#b96f4d'; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 26); g.quadraticCurveTo(36, 36, 26, 64); g.fill(); g.fillStyle = '#6d8790'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(12, 26, 0, 46); g.quadraticCurveTo(-12, 26, 0, 0); g.fill() }
      g.fillStyle = '#ded2ba'; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill()
      g.restore(); g.strokeStyle = 'rgba(80,60,40,.35)'; g.strokeRect(x, y, 128, 128)
    }
    speckle(g, w, h, 1200, 0.05)
  }, W / 0.9, L / 0.9)
  const Z = -L / 2, E = Z - DEEP
  b.face(new THREE.PlaneGeometry(W, L).rotateX(-Math.PI / 2), floor)
  b.add(new THREE.PlaneGeometry(W, L).rotateX(Math.PI / 2).translate(0, H, 0), '#efe6d6')
  b.add(new THREE.PlaneGeometry(W, H).rotateY(Math.PI).translate(0, H / 2, -Z), '#f2e7d2')
  b.add(new THREE.PlaneGeometry(L, H).rotateY(Math.PI / 2).translate(-W / 2, H / 2, 0), '#f2e7d2')
  for (const [from, to, y] of [[-L / 2, DOOR.from, 0], [DOOR.to, L / 2, 0], [DOOR.from, DOOR.to, DOOR.high]]) b.add(new THREE.PlaneGeometry(to - from, H - y).rotateY(-Math.PI / 2).translate(W / 2, (H + y) / 2, (from + to) / 2), '#c9d3cb') // around the door of the bathroom
  for (let i = 0; i < 5; i++) b.box(0.16, 0.18, L, -3.6 + i * 1.8, H - 0.18, 0, WOOD)
  b.box(0.03, 0.12, L, -W / 2 + 0.02, 0, 0, WHITE); b.box(0.03, 0.12, DOOR.from + L / 2, W / 2 - 0.02, 0, (DOOR.from - L / 2) / 2, WHITE)
  b.walls.push({ r: outline(-W / 2, E, -Z), h: H })
  bathroom(b)
  // Glass front: wall on both sides, folded doors, thin curtains
  for (const s of [-1, 1]) {
    b.box(1.9, H, 0.2, s * 3.55, 0, Z, '#f2e7d2'); b.block(s * 3.55, Z, 1.9, 0.24, H)
    b.box(0.09, 2.55, 0.14, s * 2.56, 0, Z, WHITE)
    for (let k = 0; k < 7; k++) b.add(new THREE.CylinderGeometry(0.055, 0.075, 2.45, 7).translate(s * (2.5 - k * 0.075), 1.3, Z + 0.2 + (k % 2) * 0.05), k % 2 ? '#f7f2e6' : '#e9e0cd')
  }
  b.box(5.2, H - 2.55, 0.2, 0, 2.55, Z, '#f2e7d2'); b.box(5.2, 0.09, 0.14, 0, 2.5, Z + 0.02, WHITE)
  b.add(new THREE.CylinderGeometry(0.022, 0.022, 5.8, 8).rotateZ(Math.PI / 2).translate(0, 2.6, Z + 0.22), DARK)

  // Bed with a striped blanket, bedside table and lamp
  const bz = -3.1
  b.shade(3.3, bz, 2.9, 2.5)
  b.box(2.2, 0.26, 1.75, 3.35, 0.06, bz, WOOD); b.box(2.1, 0.22, 1.66, 3.36, 0.32, bz, '#fbf8f0'); b.box(0.09, 1.1, 1.85, 4.44, 0, bz, DARK)
  for (let i = 0; i < 7; i++) b.box(0.2, 0.245, 1.74, 2.37 + i * 0.2, 0.315, bz, ['#1c4694', '#e8dcc0', '#c8553d', '#e8dcc0'][i % 4])
  for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(0.3, 14, 9).scale(0.72, 0.3, 1.2).translate(4.1, 0.6, bz + s * 0.42), '#ffffff')
  b.block(3.4, bz, 2.2, 1.8, 0.6)
  b.box(0.42, 0.5, 0.42, 4.24, 0, bz + 1.2, WOOD); b.tube(0.03, 0.07, 0.24, 4.24, 0.5, bz + 1.2, '#c9a15a', 10); b.light(new THREE.CylinderGeometry(0.09, 0.15, 0.2, 16, 1, true).translate(4.24, 0.83, bz + 1.2), '#ffe2ab'); b.block(4.24, bz + 1.2, 0.45, 0.45)
  // Shelf for what you have won
  b.shade(4.2, -0.25, 1.1, 2.7)
  for (const y of [0, 1, 1.6, 2.2]) b.box(0.42, 0.05, 2.2, W / 2 - 0.22, y || 0.02, -0.25, WOOD)
  for (const z of [-1.37, 0.87]) b.box(0.42, 2.25, 0.05, W / 2 - 0.22, 0, z, WOOD)
  b.box(0.03, 2.25, 2.2, W / 2 - 0.02, 0, -0.25, '#8a6038')
  b.block(W / 2 - 0.22, -0.25, 0.46, 2.3)
  for (let i = 0; i < 26; i++) { const h = 0.24 + r() * 0.13, two = i > 12; b.box(0.24, h, 0.055, W / 2 - 0.2, two ? 0.55 : 0.07, -1.28 + (i % 13) * 0.066 + (two ? 0.9 : 0), ['#7a2f24', '#2f5d8a', '#d8b45a', '#3f6b5a', '#e7dfcc'][Math.floor(r() * 5)]) }
  b.box(0.4, 0.04, 2.2, W / 2 - 0.22, 0.51, -0.25, WOOD)
  b.tube(0.11, 0.08, 0.16, W / 2 - 0.22, 2.25, 0.5, '#a5533a', 12); for (let k = 0; k < 9; k++) b.add(new THREE.SphereGeometry(0.07, 7, 5).scale(0.7, 1.5, 0.5).translate(W / 2 - 0.22 + Math.cos(k * 2.4) * 0.13, 2.45 - (k % 3) * 0.13, 0.5 + Math.sin(k * 2.4) * 0.13), k % 2 ? '#5b8a45' : '#47743a')
  // Wardrobe with a mirror
  b.shade(4.1, 2.2, 1.5, 2.3)
  b.box(0.62, 2.25, 1.8, W / 2 - 0.32, 0, 2.2, '#e8e0cf'); b.box(0.04, 2.1, 0.86, W / 2 - 0.64, 0.08, 1.76, '#d9cfba'); b.box(0.05, 2.1, 0.86, W / 2 - 0.645, 0.08, 2.65, DARK); b.box(0.02, 1.98, 0.74, W / 2 - 0.675, 0.14, 2.65, '#b9cdd6')
  for (const [a, c] of [[0.35, 0.9], [0.62, 0.5]]) b.add(new THREE.PlaneGeometry(0.06, c).rotateZ(0.6).rotateY(-Math.PI / 2).translate(W / 2 - 0.69, 0.9 + a, 2.6 + a * 0.15), '#e4eff3')
  b.tube(0.018, 0.018, 0.2, W / 2 - 0.68, 1, 2.13, '#c9a15a', 6); b.block(W / 2 - 0.32, 2.2, 0.68, 1.85, 2.2)
  // Small table with the car keys, and a coat rack
  b.shade(2.3, 4.7, 1.3, 0.9); b.box(0.95, 0.05, 0.36, 2.3, 0.82, -Z - 0.2, WOOD); for (const x of [-0.42, 0.42]) for (const z of [0.07, 0.33]) b.box(0.05, 0.82, 0.05, 2.3 + x, 0, -Z - z, WOOD); b.block(2.3, -Z - 0.2, 1, 0.4)
  b.tube(0.15, 0.08, 0.07, 2.12, 0.87, -Z - 0.2, '#1c4694', 18); b.add(new THREE.TorusGeometry(0.035, 0.008, 5, 14).rotateX(1.2).translate(2.1, 0.96, -Z - 0.2), '#d9dde0'); b.box(0.03, 0.012, 0.09, 2.17, 0.95, -Z - 0.2, '#23252a')
  b.box(0.5, 0.36, 0.03, 2.4, 1.45, -Z - 0.03, DARK); b.add(new THREE.PlaneGeometry(0.42, 0.28).rotateY(Math.PI).translate(2.4, 1.63, -Z - 0.05), '#e2a63b')

  // Kitchen along the left wall
  const wall = picture(256, 256, tiles), back = new THREE.PlaneGeometry(3.1, 0.75).rotateY(Math.PI / 2).translate(-W / 2 + 0.03, 1.3, 2.35), uv = back.getAttribute('uv')
  for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * 1.2)
  b.face(back, wall)
  b.shade(-4, 2.5, 1.5, 4.2)
  b.box(0.62, 0.86, 3.1, -W / 2 + 0.31, 0, 2.35, '#4f7a72'); b.box(0.68, 0.05, 3.14, -W / 2 + 0.34, 0.86, 2.35, '#efe9dd')
  for (let i = 0; i < 5; i++) { b.box(0.02, 0.7, 0.58, -W / 2 + 0.63, 0.1, 1.11 + i * 0.62, '#5c8a81'); b.box(0.03, 0.02, 0.2, -W / 2 + 0.65, 0.72, 1.11 + i * 0.62, '#d9b566') }
  b.box(0.7, 2, 0.72, -W / 2 + 0.36, 0, 4.3, '#f0eee8'); b.box(0.02, 0.5, 0.04, -W / 2 + 0.73, 1.1, 4.02, '#9aa0a4'); b.block(-W / 2 + 0.35, 2.75, 0.74, 3.95)
  b.box(0.4, 0.02, 0.5, -W / 2 + 0.34, 0.905, 1.35, '#22252a'); for (const z of [-0.12, 0.13]) b.add(new THREE.RingGeometry(0.06, 0.085, 20).rotateX(-Math.PI / 2).translate(-W / 2 + 0.34, 0.928, 1.35 + z), '#6a6f76')
  b.box(0.36, 0.015, 0.5, -W / 2 + 0.34, 0.907, 3.2, '#aeb6ba'); b.box(0.26, 0.02, 0.38, -W / 2 + 0.34, 0.91, 3.2, '#7f888d'); b.tube(0.015, 0.015, 0.26, -W / 2 + 0.12, 0.91, 3.2, '#c9cfd2', 8); b.box(0.16, 0.02, 0.025, -W / 2 + 0.2, 1.16, 3.2, '#c9cfd2')
  b.tube(0.055, 0.075, 0.12, -W / 2 + 0.36, 0.91, 2.25, '#b9bfc4', 8); b.tube(0.075, 0.055, 0.12, -W / 2 + 0.36, 1.03, 2.25, '#c9cfd4', 8); b.ball(0.018, -W / 2 + 0.36, 1.17, 2.25, '#23252a', 6); b.box(0.03, 0.12, 0.05, -W / 2 + 0.36, 1.02, 2.36, '#23252a') // moka pot
  for (const [z, c] of [[2.5, '#c8553d'], [2.63, '#1c4694']] as const) b.tube(0.04, 0.032, 0.075, -W / 2 + 0.36, 0.91, z, c, 12)
  b.tube(0.17, 0.09, 0.09, -W / 2 + 0.36, 0.91, 1.86, '#f3efe6', 18); for (let k = 0; k < 6; k++) b.add(new THREE.SphereGeometry(0.055, 9, 7).scale(1, 0.85, 1.2).translate(-W / 2 + 0.36 + Math.cos(k * 1.05) * 0.08 * (k < 5 ? 1 : 0), k < 5 ? 1.02 : 1.09, 1.86 + Math.sin(k * 1.05) * 0.08 * (k < 5 ? 1 : 0)), '#f1cf3c') // lemons
  b.box(0.26, 0.04, 2.6, -W / 2 + 0.15, 1.82, 2.35, WOOD); for (let k = 0; k < 11; k++) { const z = 1.2 + k * 0.23, h = 0.13 + r() * 0.12; b.tube(0.05, 0.055, h, -W / 2 + 0.15, 1.86, z, ['#f3efe6', '#1c4694', '#c99a3a', '#4f7a72', '#b5533c'][k % 5], 10) }

  // Sofa facing the terrace, rug and low table
  b.add(new THREE.PlaneGeometry(3, 2.3).rotateX(-Math.PI / 2).translate(-2.2, 0.012, -2.4), '#8f3b2f'); b.add(new THREE.PlaneGeometry(2.7, 2).rotateX(-Math.PI / 2).translate(-2.2, 0.016, -2.4), '#e3cfa6'); for (let k = 0; k < 5; k++) b.add(new THREE.CircleGeometry(0.17, 4).rotateX(-Math.PI / 2).translate(-3.2 + k * 0.5, 0.02, -2.4), k % 2 ? '#1c4694' : '#8f3b2f')
  b.shade(-2.4, -0.75, 2.9, 1.6)
  b.box(2.3, 0.4, 0.9, -2.4, 0.06, -0.8, '#5d7f8c'); b.box(2.3, 0.5, 0.24, -2.4, 0.4, -0.45, '#557683'); for (const s of [-1, 1]) { b.box(0.24, 0.62, 0.92, -2.4 + s * 1.15, 0.04, -0.8, '#557683'); b.add(new THREE.BoxGeometry(1, 0.16, 0.72, 4, 2, 4).translate(-2.4 + s * 0.52, 0.52, -0.9), '#6f929e') }
  for (const [x, c, a] of [[-3.2, '#e2a63b', 0.3], [-1.65, '#c8553d', -0.35]] as const) b.add(new THREE.SphereGeometry(0.24, 12, 9).scale(1, 0.95, 0.42).rotateX(-0.3).rotateY(a).translate(x, 0.78, -0.72), c)
  b.block(-2.4, -0.75, 2.55, 1.05)
  b.tube(0.42, 0.42, 0.05, -2.3, 0.36, -2.4, WOOD, 26); for (let k = 0; k < 3; k++) b.tube(0.025, 0.02, 0.36, -2.3 + Math.cos(k * 2.09) * 0.28, 0, -2.4 + Math.sin(k * 2.09) * 0.28, DARK, 6); b.block(-2.3, -2.4, 0.7, 0.7, 0.5); b.shade(-2.3, -2.4, 1.2, 1.2)
  b.box(0.2, 0.03, 0.28, -2.4, 0.41, -2.45, '#1c4694'); b.box(0.19, 0.03, 0.27, -2.4, 0.44, -2.45, '#e9e2cf'); b.tube(0.04, 0.03, 0.07, -2.13, 0.41, -2.32, '#fff', 12)
  // Floor lamp and hanging lamp
  b.tube(0.13, 0.15, 0.03, -4.05, 0, -4.4, '#2d2a28', 16); b.tube(0.014, 0.014, 1.5, -4.05, 0, -4.4, '#2d2a28', 6); b.light(new THREE.CylinderGeometry(0.15, 0.24, 0.28, 18, 1, true).translate(-4.05, 1.6, -4.4), '#ffe6b8')
  b.tube(0.01, 0.01, 0.5, 0, H - 0.5, 1.3, '#2d2a28', 5); b.add(new THREE.SphereGeometry(0.27, 18, 9, 0, 6.3, 0, 1.6).translate(0, H - 0.72, 1.3), '#c99a5a'); b.light(new THREE.SphereGeometry(0.085, 10, 8).translate(0, H - 0.7, 1.3), '#fff0cc')

  // Terrace: clay tiles, neighbours' walls, railing, table, lemon tree and geraniums
  b.face(new THREE.PlaneGeometry(W, DEEP).rotateX(-Math.PI / 2).translate(0, 0.002, Z - DEEP / 2), picture(128, 128, (g, w, h) => { g.fillStyle = '#7a4630'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { g.fillStyle = ['#bd7650', '#b36b47', '#c5805a', '#b8714c'][i]; g.fillRect((i % 2) * 64 + 2, (i >> 1) * 64 + 2, 60, 60) } speckle(g, w, h, 300, 0.07) }, W / 0.6, DEEP / 0.6))
  for (const s of [-1, 1]) { b.box(0.2, 2.1, DEEP + 0.3, s * (W / 2 + 0.08), 0, Z - DEEP / 2 - 0.15, '#ecdcbc'); b.box(0.3, 0.08, DEEP + 0.36, s * (W / 2 + 0.08), 2.1, Z - DEEP / 2 - 0.15, '#b5683f') }
  b.box(W, 0.1, 0.16, 0, 0, E + 0.06, '#d8c7a4'); b.box(W, 0.05, 0.07, 0, 1.02, E + 0.06, '#22262b'); for (let i = 0; i < 60; i++) b.box(0.016, 0.93, 0.016, -W / 2 + 0.1 + i * 0.149, 0.1, E + 0.06, '#22262b')
  const leaf = (x: number, y: number, z: number, n: number, w: number, d: number, hues: string[], bloom?: string[]) => { for (let k = 0; k < n; k++) { const a = r() * 6.28, q = Math.sqrt(r()); b.add(new THREE.IcosahedronGeometry(0.06 + r() * 0.05, 0).scale(1, 0.75, 1).translate(x + Math.cos(a) * q * w, y + r() * 0.16, z + Math.sin(a) * q * d), bloom && k % 3 === 0 ? bloom[k % bloom.length] : hues[k % hues.length]) } }
  for (const x of [-3.1, 0, 3.1]) { b.box(1.5, 0.24, 0.26, x, 0.7, E - 0.12, '#a5533a'); leaf(x, 0.98, E - 0.12, 60, 0.75, 0.15, ['#4f8a3e', '#3f7434', '#65a04c'], ['#d9304a', '#e8506a', '#f2f0ea']) }
  b.shade(-2.9, Z - 1.5, 2.2, 1.6); b.tube(0.4, 0.4, 0.04, -2.9, 0.72, Z - 1.5, '#1c4694', 26); b.tube(0.03, 0.03, 0.72, -2.9, 0, Z - 1.5, '#22262b', 8); b.tube(0.2, 0.22, 0.03, -2.9, 0, Z - 1.5, '#22262b', 14); b.block(-2.9, Z - 1.5, 0.7, 0.7)
  for (const s of [-1, 1]) { b.box(0.4, 0.04, 0.4, -2.9 + s * 0.78, 0.45, Z - 1.5, '#e9e2d0'); b.box(0.04, 0.48, 0.4, -2.9 + s * 0.97, 0.47, Z - 1.5, '#e9e2d0'); for (const [i, k] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) b.box(0.03, 0.45, 0.03, -2.9 + s * 0.78 + i * 0.17, 0, Z - 1.5 + k * 0.17, '#22262b') }
  b.tube(0.1, 0.07, 0.2, -2.9, 0.76, Z - 1.5, '#cfe3e6', 12); b.tube(0.04, 0.03, 0.09, -2.68, 0.76, Z - 1.38, '#f2dc7a', 10)
  b.shade(3.3, Z - 1.6, 1.4, 1.4); b.tube(0.34, 0.24, 0.5, 3.3, 0, Z - 1.6, '#b5633f', 16); b.block(3.3, Z - 1.6, 0.6, 0.6, 1.5); b.tube(0.035, 0.05, 0.85, 3.3, 0.48, Z - 1.6, '#6b5238', 8)
  for (let k = 0; k < 95; k++) { const a = r() * 6.28, u = r() * 2 - 1, q = Math.sqrt(1 - u * u) * 0.55; b.add(new THREE.IcosahedronGeometry(0.1 + r() * 0.06, 0).scale(1, 0.7, 1).translate(3.3 + Math.cos(a) * q, 1.65 + u * 0.48, Z - 1.6 + Math.sin(a) * q), ['#3f7a34', '#4f8f3f', '#2f6429'][k % 3]) }
  for (let k = 0; k < 13; k++) { const a = k * 2.4, u = -0.7 + k * 0.11, q = Math.sqrt(1 - u * u) * 0.63; b.add(new THREE.SphereGeometry(0.06, 9, 7).scale(1, 1.25, 1).translate(3.3 + Math.cos(a) * q, 1.62 + u * 0.5, Z - 1.6 + Math.sin(a) * q), '#f5d23a') }
  for (let k = 0; k <= 18; k++) { const t = k / 18, x = -W / 2 + 0.1 + t * (W - 0.2), y = 2.42 - Math.sin(((t * 3) % 1) * Math.PI) * 0.22; b.light(new THREE.SphereGeometry(0.035, 7, 6).translate(x, y, Z - 1.4), '#ffe6a3'); if (k < 18) { const t2 = (k + 1) / 18, y2 = 2.42 - Math.sin((k + 1) % 6 ? ((t2 * 3) % 1) * Math.PI : 0) * 0.22, len = Math.hypot((W - 0.2) / 18, y2 - y); b.add(new THREE.BoxGeometry(len, 0.008, 0.008).rotateZ(Math.atan2(y2 - y, (W - 0.2) / 18)).translate(x + (W - 0.2) / 36, (y + y2) / 2 + 0.03, Z - 1.4), '#2d2a28') } }
  b.exit(-Z, 2.15, 1)
  return { size: [W, L], height: H, start: [0, 3.4] as const, counter: null, home: new HomeParts(b) }
}
