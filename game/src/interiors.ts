import * as THREE from 'three'
import { seeded, type City } from './city'
import type { Collision, Vec } from './collision'
import type { Navigation } from './navigation'
import { Person } from './pedestrians'
import { randomLook, type Look } from './people'
import { box, join, tinted } from './shapes'

/** Rooms stand far outside the map, so the city never shows through the walls. */
const FAR = 4000
export interface Room {
  id: string
  /** Outside, in front of the door, and the direction into the house. */
  door: Vec & { heading: number }
  /** Where you stand after coming in. The way out is there too. */
  start: Vec & { heading: number }
  fact: string
  height: number
  counter: Vec | null
  people: Person[]
}
type Paint = (g: CanvasRenderingContext2D, w: number, h: number) => void
const picture = (w: number, h: number, paint: Paint, rx = 1, ry = 1) => {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  paint(c.getContext('2d')!, w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(rx, ry)
  t.anisotropy = 8
  return t
}
const r = seeded(63)
const speckle = (g: CanvasRenderingContext2D, w: number, h: number, n: number, a = 0.06) => { for (let i = 0; i < n; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3) } }
const chequer = (a: string, b: string): Paint => (g, w, h) => {
  for (let i = 0; i < 4; i++) { g.fillStyle = i % 3 ? a : b; g.fillRect((i % 2) * w / 2, Math.floor(i / 2) * h / 2, w / 2, h / 2) }
  g.lineWidth = 1.5
  for (let i = 0; i < 16; i++) { g.strokeStyle = `rgba(120,110,100,${0.08 + r() * 0.12})`; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y) } g.stroke() }
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.strokeRect(0, 0, w / 2, h / 2); g.strokeRect(w / 2, h / 2, w / 2, h / 2)
}
const blocks: Paint = (g, w, h) => {
  g.fillStyle = '#d9c7a2'; g.fillRect(0, 0, w, h)
  for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) { const v = r() * 14; g.fillStyle = `rgb(${212 + v},${192 + v},${154 + v})`; g.fillRect(x * w / 2 + (y % 2) * w / 4 + 1.5, y * h / 4 + 1.5, w / 2 - 3, h / 4 - 3) }
  speckle(g, w, h, 900)
}
/** Painted wall tiles in the style of southern Spain. */
const tiles: Paint = (g, w, h) => {
  g.fillStyle = '#f4efe2'; g.fillRect(0, 0, w, h)
  const s = w / 2
  for (const [x, y] of [[0, 0], [s, 0], [0, s], [s, s]]) {
    g.save(); g.translate(x + s / 2, y + s / 2)
    for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.fillStyle = '#1c4694'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * 0.3, s * 0.06, s * 0.46, s * 0.46); g.quadraticCurveTo(s * 0.06, s * 0.3, 0, 0); g.fill(); g.fillStyle = '#d9912b'; g.beginPath(); g.arc(s * 0.32, 0, s * 0.055, 0, 7); g.fill() }
    g.fillStyle = '#2f7a5a'; g.beginPath(); g.arc(0, 0, s * 0.08, 0, 7); g.fill()
    g.restore(); g.strokeStyle = 'rgba(80,90,110,.5)'; g.strokeRect(x, y, s, s)
  }
}
/** Interlaced stars in red, blue and gold, like the patio of the Casino. */
const arabesque: Paint = (g, w, h) => {
  g.fillStyle = '#b98a35'; g.fillRect(0, 0, w, h)
  const s = w / 2
  for (let y = 0; y <= 2; y++) for (let x = 0; x <= 2; x++) {
    g.save(); g.translate(x * s, y * s)
    for (const [k, c] of [[0.5, '#8e2a22'], [0.4, '#e2bd62'], [0.35, '#1f4a7c'], [0.2, '#e8cf8e'], [0.14, '#2d6b55']] as const) { g.fillStyle = c; for (const a of [0, Math.PI / 4]) { g.save(); g.rotate(a); g.fillRect(-s * k * 0.72, -s * k * 0.72, s * k * 1.44, s * k * 1.44); g.restore() } }
    g.restore()
  }
  g.strokeStyle = 'rgba(250,225,150,.8)'; g.lineWidth = 2
  for (let i = -2; i < 5; i++) { g.beginPath(); g.moveTo(i * s / 2, 0); g.lineTo(i * s / 2 + h, h); g.stroke(); g.beginPath(); g.moveTo(i * s / 2 + h, 0); g.lineTo(i * s / 2, h); g.stroke() }
}
const stainedGlass = (hue: number): Paint => (g, w, h) => {
  g.fillStyle = '#1a1510'; g.fillRect(0, 0, w, h)
  for (let y = 0; y < 14; y++) for (let x = 0; x < 6; x++) { g.fillStyle = `hsl(${(hue + r() * 90 + (y % 3) * 70) % 360}, ${65 + r() * 25}%, ${52 + r() * 20}%)`; g.fillRect(x * w / 6 + 1.5, y * h / 14 + 1.5, w / 6 - 3, h / 14 - 3) }
  g.fillStyle = '#f3dfa0'; g.beginPath(); g.arc(w / 2, h * 0.3, w * 0.24, 0, 7); g.fill()
  for (let i = 0; i < 8; i++) { g.fillStyle = `hsl(${(hue + i * 45) % 360},75%,58%)`; g.beginPath(); g.moveTo(w / 2, h * 0.3); g.arc(w / 2, h * 0.3, w * 0.2, i * 0.785, i * 0.785 + 0.6); g.fill() }
}

/** Collects the parts of one room by material. */
class Builder {
  group = new THREE.Group()
  solid: THREE.BufferGeometry[] = []
  glow: THREE.BufferGeometry[] = []
  walls: { r: number[]; h: number }[] = []
  constructor(readonly x: number, readonly z: number) { this.group.position.set(x, 0, z); this.group.updateMatrix(); this.group.matrixAutoUpdate = false }
  box(w: number, h: number, d: number, x: number, y: number, z: number, c: string) { this.solid.push(box(w, h, d, x, y + h / 2, z, c)) }
  tube(r1: number, r0: number, h: number, x: number, y: number, z: number, c: string, n = 14) { this.solid.push(tinted(new THREE.CylinderGeometry(r1, r0, h, n).translate(x, y + h / 2, z), c)) }
  ball(r0: number, x: number, y: number, z: number, c: string, n = 8) { this.solid.push(tinted(new THREE.SphereGeometry(r0, n, Math.max(4, n - 2)).translate(x, y, z), c)) }
  add(g: THREE.BufferGeometry, c: string) { this.solid.push(tinted(g, c)) }
  light(g: THREE.BufferGeometry, c: string) { this.glow.push(tinted(g, c)) }
  face(g: THREE.BufferGeometry, map: THREE.Texture, bright = false) { this.group.add(new THREE.Mesh(g, bright ? new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }) : new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide }))) }
  /** A block you cannot walk through. */
  block(x: number, z: number, w: number, d: number, h = 1.1) { const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2; this.walls.push({ r: [a, c, b, c, b, e, a, e], h }) }
  /** Floor, ceiling and four walls. */
  shell(w: number, d: number, h: number, floor: THREE.Texture, wall: THREE.Texture | null, colour: string, ceiling: string | null) {
    this.face(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), floor)
    const sides: [number, number, number, number][] = [[w, 0, -d / 2, 0], [w, 0, d / 2, Math.PI], [d, -w / 2, 0, Math.PI / 2], [d, w / 2, 0, -Math.PI / 2]]
    for (const [len, x, z, a] of sides) { const g = new THREE.PlaneGeometry(len, h).rotateY(a).translate(x, h / 2, z); if (wall) { const uv = g.getAttribute('uv'); for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * len / 4, uv.getY(i) * h / 4); this.face(g, wall) } else this.add(g, colour) }
    if (ceiling) this.add(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2).translate(0, h, 0), ceiling)
    this.walls.push({ r: [-w / 2, -d / 2, w / 2, -d / 2, w / 2, d / 2, -w / 2, d / 2], h })
  }
  /** The way out: an open door with daylight. */
  exit(z: number, h = 2.6, w = 1.8) {
    this.box(w + 0.5, h + 0.3, 0.12, 0, 0, z - 0.06, '#5a3a26')
    this.light(new THREE.PlaneGeometry(w, h).rotateY(Math.PI).translate(0, h / 2, z - 0.14), '#fff3d6')
  }
  done(scene: THREE.Scene) {
    const body = new THREE.Mesh(join(this.solid), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))
    this.group.add(body)
    if (this.glow.length) this.group.add(new THREE.Mesh(join(this.glow), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false })))
    scene.add(this.group)
  }
}

function cathedral(b: Builder) {
  const L = 52, W = 24, H = 17, STONE = '#d9c8a4', TRIM = '#ebdfc4', GOLD = '#c99a3a'
  b.shell(W, L, H, picture(256, 256, chequer('#d8d2c6', '#5d5650'), W / 2.4, L / 2.4), picture(256, 256, blocks), STONE, null)
  // Pointed vaults over the nave and the two aisles
  const vault = (w: number, y: number, rise: number, x: number) => {
    const s: THREE.Vector2[] = []
    for (let i = 0; i <= 16; i++) { const t = i / 8 - 1; s.push(new THREE.Vector2((t * w) / 2, rise * (1 - Math.abs(t) ** 1.75))) }
    const pos: number[] = []
    for (let i = 0; i < 16; i++) { const [p, q] = [s[i], s[i + 1]]; pos.push(p.x, p.y, -L / 2, q.x, q.y, -L / 2, q.x, q.y, L / 2, p.x, p.y, -L / 2, q.x, q.y, L / 2, p.x, p.y, L / 2) }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals()
    b.add(g.translate(x, y, 0), '#e4d7b8')
    for (let z = -L / 2 + 4; z <= L / 2; z += 7.3) for (let i = 0; i < 16; i++) { const [p, q] = [s[i], s[i + 1]], len = p.distanceTo(q); b.add(new THREE.BoxGeometry(len + 0.05, 0.35, 0.6).rotateZ(Math.atan2(q.y - p.y, q.x - p.x)).translate((p.x + q.x) / 2 + x, (p.y + q.y) / 2 + y - 0.12, z), TRIM) }
  }
  vault(11, 11.5, 5.2, 0); vault(6.3, 7.2, 3.4, -8.7); vault(6.3, 7.2, 3.4, 8.7)
  for (const s of [-1, 1]) b.box(0.7, 5, L, s * 5.6, 9.6, 0, STONE) // upper walls of the nave
  b.add(new THREE.PlaneGeometry(W, L).rotateX(Math.PI / 2).translate(0, H, 0), '#a8987a')
  for (const s of [-1, 1]) { b.add(new THREE.PlaneGeometry(6.6, L).rotateX(Math.PI / 2).translate(s * 8.8, 10.75, 0), '#b8a888'); b.box(0.7, 3, L, s * 5.6, 14, 0, STONE) }
  const glass = [200, 20, 280, 120].map(h => picture(96, 224, stainedGlass(h)))
  for (let i = 0; i < 7; i++) {
    const z = -L / 2 + 4 + i * 7.3
    for (const s of [-1, 1]) {
      b.tube(0.95, 1.15, 0.8, s * 5.6, 0, z, TRIM, 10); b.block(s * 5.6, z, 1.7, 1.7, 9)
      b.tube(0.72, 0.72, 9, s * 5.6, 0.8, z, STONE, 16); b.tube(1.05, 0.75, 0.7, s * 5.6, 9.2, z, TRIM, 12)
      for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.28; b.tube(0.17, 0.17, 8.6, s * 5.6 + Math.cos(a) * 0.78, 0.8, z + Math.sin(a) * 0.78, TRIM, 6) }
      if (i < 6) {
        b.face(new THREE.PlaneGeometry(1.7, 4).rotateY(-s * Math.PI / 2).translate(s * (W / 2 - 0.06), 5.6, z + 3.65), glass[(i + (s > 0 ? 2 : 0)) % 4], true)
        b.face(new THREE.PlaneGeometry(1.5, 2.6).rotateY(-s * Math.PI / 2).translate(s * 5.22, 12.6, z + 3.65), glass[(i + 1) % 4], true)
        b.box(0.12, 4.5, 2.2, s * (W / 2 - 0.02), 3.35, z + 3.65, TRIM)
        if (i > 0) { // side chapels: a small altar with candles
          b.box(0.9, 1.05, 2, s * (W / 2 - 0.5), 0, z + 3.65, '#e7dcc3'); b.box(0.16, 2, 1.5, s * (W / 2 - 0.14), 1.2, z + 3.65, GOLD); b.block(s * (W / 2 - 0.5), z + 3.65, 1, 2)
          for (let k = -2; k <= 2; k++) { b.tube(0.035, 0.035, 0.28, s * (W / 2 - 0.6), 1.05, z + 3.65 + k * 0.32, '#f3ead2', 6); b.light(new THREE.SphereGeometry(0.045, 6, 5).scale(0.8, 1.5, 0.8).translate(s * (W / 2 - 0.6), 1.4, z + 3.65 + k * 0.32), '#ffc65a') }
        }
      }
    }
  }
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const z = 12 - i * 2.4; b.box(3.3, 0.08, 0.5, s * 2.75, 0.46, z, '#6b452b'); b.box(3.3, 0.55, 0.08, s * 2.75, 0.5, z + 0.27, '#6b452b'); for (const x of [1.15, 4.35]) b.box(0.09, 1, 0.55, s * x, 0, z, '#573620'); b.block(s * 2.75, z, 3.3, 0.6) }
  // High altar with a golden altarpiece
  for (let i = 0; i < 4; i++) b.box(11 - i * 0.8, 0.18, 9 - i * 0.9, 0, i * 0.18, -L / 2 + 4.5 - i * 0.45, i % 2 ? '#c9bfae' : '#e3dccd')
  b.block(0, -L / 2 + 4.5, 11, 9)
  b.box(3.4, 1.05, 1.1, 0, 0.72, -L / 2 + 5, '#f1ece0'); b.box(3.6, 0.09, 1.3, 0, 1.77, -L / 2 + 5, '#fff')
  const piece = picture(512, 640, (g, w, h) => {
    g.fillStyle = '#7a5418'; g.fillRect(0, 0, w, h)
    for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) {
      const X = 12 + x * 100, Y = 90 + y * 135, mid = x === 2
      g.fillStyle = '#d6a945'; g.fillRect(X, Y, 88, 124)
      g.fillStyle = ['#5b2a2a', '#27405e', '#36523c', '#5d4423'][(x + y) % 4]; g.beginPath(); g.moveTo(X + 10, Y + 116); g.lineTo(X + 10, Y + 44); g.arc(X + 44, Y + 44, 34, Math.PI, 0); g.lineTo(X + 78, Y + 116); g.fill()
      g.fillStyle = mid ? '#f0d9a0' : '#c99f6a'; g.beginPath(); g.arc(X + 44, Y + 46, 11, 0, 7); g.fill(); g.beginPath(); g.moveTo(X + 26, Y + 114); g.quadraticCurveTo(X + 30, Y + 56, X + 44, Y + 56); g.quadraticCurveTo(X + 58, Y + 56, X + 62, Y + 114); g.fill()
      g.strokeStyle = '#f7dd93'; g.lineWidth = 3; g.strokeRect(X, Y, 88, 124)
    }
    g.fillStyle = '#e8c364'; g.beginPath(); g.moveTo(0, 90); g.lineTo(w / 2, 4); g.lineTo(w, 90); g.fill()
    speckle(g, w, h, 1500, 0.1)
  })
  b.face(new THREE.PlaneGeometry(8.6, 10.8).translate(0, 6.2, -L / 2 + 0.7), piece)
  for (const x of [-4.6, -2.3, 2.3, 4.6]) b.tube(0.2, 0.24, 9.5, x, 0.9, -L / 2 + 1, GOLD, 10)
  for (const x of [-1.4, -0.95, 0.95, 1.4]) { b.tube(0.05, 0.08, 0.5, x, 1.86, -L / 2 + 5, GOLD, 8); b.light(new THREE.SphereGeometry(0.06, 6, 5).scale(0.8, 1.6, 0.8).translate(x, 2.45, -L / 2 + 5), '#ffc65a') }
  for (const z of [-8, 2, 12]) { b.tube(0.025, 0.025, 6.5, 0, 8.3, z, '#3a3026', 5); b.add(new THREE.TorusGeometry(1.25, 0.06, 6, 28).rotateX(Math.PI / 2).translate(0, 8.2, z), GOLD); for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283; b.light(new THREE.SphereGeometry(0.075, 6, 5).scale(0.8, 1.6, 0.8).translate(Math.cos(a) * 1.25, 8.42, z + Math.sin(a) * 1.25), '#ffd98a') } }
  b.exit(L / 2, 4.2, 2.6)
  return { size: [W, L], height: 16, start: [0, L / 2 - 2.2] as const, counter: null }
}

function bar(b: Builder) {
  const W = 10, L = 11, H = 3.5
  b.shell(W, L, H, picture(256, 256, chequer('#c98f62', '#a86a45'), W / 1.2, L / 1.2), null, '#f1e3c6', '#d9c29a')
  const az = picture(256, 256, tiles)
  for (const [len, x, z, a] of [[W, 0, -L / 2 + 0.03, 0], [L, -W / 2 + 0.03, 0, Math.PI / 2], [L, W / 2 - 0.03, 0, -Math.PI / 2]] as const) { const g = new THREE.PlaneGeometry(len, 1.25).rotateY(a).translate(x, 0.62, z), uv = g.getAttribute('uv'); for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * len * 1.7, uv.getY(i) * 2.1); b.face(g, az); b.add(new THREE.BoxGeometry(len, 0.07, 0.09).rotateY(a).translate(x, 1.27, z), '#6b452b') }
  for (let i = 0; i < 6; i++) b.box(W, 0.22, 0.2, 0, H - 0.22, -L / 2 + 1 + i * 1.8, '#6b452b') // beams
  // Bar, shelves with bottles, hams
  b.box(6.4, 1.05, 0.65, -0.6, 0, -2.4, '#7a4d2e'); b.box(6.7, 0.07, 0.85, -0.6, 1.05, -2.4, '#d8cfc0'); b.block(-0.6, -2.4, 6.7, 0.85)
  for (let i = 0; i < 8; i++) b.box(0.7, 0.8, 0.04, -3.4 + i * 0.8, 0.12, -2.06, '#8c5b38')
  for (let s = 0; s < 3; s++) { b.box(6, 0.06, 0.3, -0.6, 1.5 + s * 0.55, -L / 2 + 0.25, '#6b452b'); for (let i = 0; i < 26; i++) { const c = ['#2f5d3a', '#7a2f24', '#c99a3a', '#e6dcc0', '#3a2f28', '#93a8a0'][Math.floor(r() * 6)], h = 0.22 + r() * 0.12, x = -3.45 + i * 0.228; b.tube(0.04, 0.045, h, x, 1.56 + s * 0.55, -L / 2 + 0.25, c, 7); b.tube(0.015, 0.03, 0.1, x, 1.56 + s * 0.55 + h, -L / 2 + 0.25, c, 6) } }
  for (let i = 0; i < 6; i++) { const x = -3.1 + i * 1.05; b.add(new THREE.SphereGeometry(0.16, 9, 7).scale(0.8, 2, 0.62).translate(x, 2.65, -2.4), '#9c4a35'); b.tube(0.03, 0.05, 0.3, x, 2.9, -2.4, '#d8b98a', 6) }
  // Food on the bar: marineras, paparajotes, a tortilla
  for (let i = 0; i < 4; i++) { const x = -3 + i * 1.5; b.tube(0.26, 0.2, 0.03, x, 1.12, -2.35, '#f7f4ec', 18); if (i === 2) b.tube(0.2, 0.2, 0.07, x, 1.15, -2.35, '#e6b34c', 18); else for (let k = 0; k < 5; k++) { const a = k * 1.257; b.ball(0.055, x + Math.cos(a) * 0.13, 1.18, -2.35 + Math.sin(a) * 0.13, i % 2 ? '#d8973f' : '#efe2b8', 7) } }
  // Tables
  for (const [x, z] of [[-3.1, 1], [-3.1, 3.4], [3.2, -0.2], [3.2, 2.2], [0.1, 1.4]]) {
    b.tube(0.42, 0.42, 0.05, x, 0.72, z, '#8a5a38', 20); b.tube(0.05, 0.05, 0.72, x, 0, z, '#2d2a28', 8); b.tube(0.24, 0.26, 0.04, x, 0, z, '#2d2a28', 14); b.block(x, z, 0.72, 0.72)
    for (const [dx, dz] of [[0.75, 0], [-0.75, 0]]) { b.box(0.4, 0.05, 0.4, x + dx, 0.44, z + dz, '#b98a55'); b.box(0.05, 0.5, 0.4, x + dx * 1.24, 0.46, z + dz, '#8a5a38'); for (const [i, k] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) b.box(0.04, 0.44, 0.04, x + dx + i * 0.16, 0, z + dz + k * 0.16, '#6b452b') }
    b.tube(0.045, 0.035, 0.12, x + 0.12, 0.77, z, '#d9b04a', 9); b.tube(0.13, 0.1, 0.02, x - 0.13, 0.77, z + 0.08, '#fff', 14)
  }
  const menu = picture(320, 420, (g, w, h) => {
    g.fillStyle = '#22302a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a5a38'; g.lineWidth = 14; g.strokeRect(0, 0, w, h)
    g.textAlign = 'center'; g.fillStyle = '#ffe9b0'; g.font = '44px "Yeseva One", serif'; g.fillText('Casa Lola', w / 2, 66)
    g.font = '27px Rubik, sans-serif'; g.fillStyle = '#f3efe4'
    for (const [i, t] of ['Marinera', 'Pastel de carne', 'Zarangollo', 'Michirones', 'Paparajotes'].entries()) g.fillText(t, w / 2, 130 + i * 48)
    g.fillStyle = '#ffd23a'; g.font = '22px Rubik, sans-serif'; g.fillText('La receta de la abuela', w / 2, 388)
  })
  b.face(new THREE.PlaneGeometry(1.35, 1.77).rotateY(Math.PI / 2).translate(-W / 2 + 0.06, 2.3, -1.2), menu)
  // Grandmother keeps an eye on everything
  const portrait = picture(200, 250, (g, w, h) => { g.fillStyle = '#b98a35'; g.fillRect(0, 0, w, h); g.fillStyle = '#5d6b5f'; g.fillRect(16, 16, w - 32, h - 32); g.fillStyle = '#26262b'; g.beginPath(); g.ellipse(w / 2, h, 70, 90, 0, 0, 7); g.fill(); g.fillStyle = '#d9a985'; g.beginPath(); g.ellipse(w / 2, 112, 35, 44, 0, 0, 7); g.fill(); g.fillStyle = '#d8d6d2'; g.beginPath(); g.arc(w / 2, 84, 40, Math.PI, 0); g.fill(); g.beginPath(); g.arc(w / 2, 46, 17, 0, 7); g.fill(); g.fillStyle = '#2a1c14'; for (const x of [-13, 13]) { g.beginPath(); g.arc(w / 2 + x, 110, 3.4, 0, 7); g.fill() } g.strokeStyle = '#9c4a3c'; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, 124, 13, 0.3, 2.84); g.stroke() })
  b.face(new THREE.PlaneGeometry(0.85, 1.06).rotateY(-Math.PI / 2).translate(W / 2 - 0.05, 2.25, 0.8), portrait)
  for (const [x, z] of [[-3.1, 2.2], [3.2, 1], [0, -1.2], [0, 3]]) { b.tube(0.012, 0.012, 0.75, x, H - 0.95, z, '#2d2a28', 5); b.tube(0.05, 0.24, 0.2, x, H - 1.1, z, '#2f6b4f', 14); b.light(new THREE.SphereGeometry(0.09, 10, 8).translate(x, H - 1.12, z), '#ffe0a0') }
  b.exit(L / 2)
  return { size: [W, L], height: H, start: [0, L / 2 - 1.5] as const, counter: [0.2, -1.4] as const }
}

function market(b: Builder) {
  const W = 26, L = 34, H = 9
  b.shell(W, L, H, picture(256, 256, chequer('#cfcac0', '#b9b3a8'), W / 1.6, L / 1.6), null, '#efe6d2', null)
  for (const s of [-1, 1]) b.add(new THREE.PlaneGeometry(W / 2 + 0.7, L).rotateX(Math.PI / 2).rotateZ(-s * 0.3).translate(s * W / 4, H + 1.9, 0), '#dcd3c0')
  for (const s of [-1, 1]) b.add(new THREE.PlaneGeometry(W, 4.6).translate(0, H + 2.2, s * (L / 2 - 0.02)), '#efe6d2')
  b.light(new THREE.PlaneGeometry(2.6, L - 2).rotateX(Math.PI / 2).translate(0, H + 3.4, 0), '#eaf4fb')
  for (let i = 0; i < 6; i++) { const z = -L / 2 + 3 + i * 5.6; for (const s of [-1, 1]) { b.tube(0.13, 0.17, H, s * 6.2, 0, z, '#3f6b62', 10); b.block(s * 6.2, z, 0.4, 0.4, 9); b.add(new THREE.BoxGeometry(W / 2 + 0.6, 0.18, 0.14).rotateZ(-s * 0.3).translate(s * W / 4, H + 1.7, z), '#3f6b62') } b.box(W, 0.2, 0.16, 0, H - 0.2, z, '#3f6b62') }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.light(new THREE.PlaneGeometry(3.4, 2.4).rotateY(-s * Math.PI / 2).translate(s * (W / 2 - 0.05), 6.4, -L / 2 + 5.8 + i * 5.6), '#dcebf4')
  const names = [['Frutas Paqui', '#2f7a4a'], ['Pescados Mar Menor', '#1f5a8a'], ['Verduras de la Huerta', '#5a7a2a'], ['Carnes Pepe', '#9c2f2a'], ['Quesos y Embutidos', '#a87a2a'], ['Flores Lucía', '#8a3f6e'], ['Panadería', '#8a5a2f'], ['Encurtidos', '#4a6b3a']]
  const kinds = [['#e8892a', '#f0c83a', '#c9302c', '#8fb83a'], ['#b9c6cc', '#d98a78', '#8a98a0', '#e3b0a0'], ['#4f8a35', '#c9302c', '#e6dfc0', '#6a3f6b'], ['#a83a35', '#c9665a', '#8a2a28', '#d99a8a'], ['#e6c86a', '#d9a03a', '#a84a38', '#f0e2b0'], ['#d94f7a', '#f0c83a', '#f3efe4', '#9c5ac0'], ['#c98a45', '#d9a35a', '#a86a35', '#e6bd80'], ['#6a8a2f', '#3a3228', '#c9a03a', '#9c3a2f']]
  let n = 0
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const x = s * 9.6, z = -L / 2 + 5.5 + i * 7.2, [name, colour] = names[n], hues = kinds[n]
    n++
    b.box(2, 0.95, 5.4, x, 0, z, '#d9d4c8'); b.box(0.06, 0.8, 5.3, x - s * 1.02, 0.08, z, colour); b.block(x, z, 2.2, 5.5)
    for (let t = 0; t < 5; t++) { const tz = z - 2.1 + t * 1.05; b.add(new THREE.BoxGeometry(1.5, 0.1, 0.95).rotateZ(s * 0.24).translate(x - s * 0.18, 1.1, tz), '#8a6a45'); for (let k = 0; k < 15; k++) { const px = (k % 5) * 0.28 - 0.56, pz = (Math.floor(k / 5) - 1) * 0.28; b.ball(0.1 + r() * 0.035, x - s * 0.18 + px, 1.22 + s * px * 0.245 + r() * 0.03, tz + pz + (r() - 0.5) * 0.06, hues[(t + (k % 7 === 0 ? 1 : 0)) % 4], 7) } }
    const board = picture(512, 96, (g, w, h) => { g.fillStyle = colour; g.fillRect(0, 0, w, h); g.fillStyle = '#fff6e0'; g.font = '50px "Yeseva One", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, w / 2, h / 2 + 4, w - 30) })
    b.box(0.12, 0.98, 5.3, x - s * 0.72, 2.75, z, '#3a332c'); b.face(new THREE.PlaneGeometry(5.1, 0.9).rotateY(-s * Math.PI / 2).translate(x - s * 0.8, 3.24, z), board)
    for (const e of [-2.6, 2.6]) b.tube(0.05, 0.05, 2.8, x - s * 0.72, 0.9, z + e, '#4a443c', 6)
    b.light(new THREE.BoxGeometry(0.12, 0.05, 4.6).translate(x - s * 0.4, 2.72, z), '#fff2cf')
  }
  for (const [x, z] of [[0, -7], [0, 1]]) { // stand-up tables with a barrel
    b.tube(0.36, 0.3, 0.55, x, 0, z, '#8a5a38', 16); b.tube(0.3, 0.36, 0.5, x, 0.55, z, '#8a5a38', 16); b.tube(0.5, 0.5, 0.05, x, 1.05, z, '#6b452b', 20); b.tube(0.37, 0.37, 0.06, x, 0.5, z, '#3a332c', 16); b.block(x, z, 0.8, 0.8); b.tube(0.2, 0.15, 0.03, x, 1.1, z, '#fff', 14); for (let k = 0; k < 4; k++) b.ball(0.05, x + Math.cos(k * 1.57) * 0.08, 1.16, z + Math.sin(k * 1.57) * 0.08, '#c98a35', 6)
  }
  b.exit(L / 2, 3.2, 2.6)
  return { size: [W, L], height: H, start: [0, L / 2 - 2] as const, counter: [0, 2.4] as const }
}

function casino(b: Builder) {
  const W = 15, H = 8.6, GOLD = '#d3a544'
  b.shell(W, W + 3, H, picture(256, 256, chequer('#efe9dc', '#8a3a30'), W / 1.8, (W + 3) / 1.8), picture(256, 256, arabesque, 2.2, 2.2), GOLD, null)
  const pattern = picture(256, 256, arabesque)
  // Horseshoe arches on slim columns, on two floors
  for (const y of [0, 4]) for (let side = 0; side < 4; side++) for (let i = 0; i < 4; i++) {
    const a = side * Math.PI / 2, wide = 2.35, along = (i - 1.5) * wide, out = 4.75, s = new THREE.Shape(), high = y ? 3.4 : 4
    if (y === 0) { const p = new THREE.Vector3(along - wide / 2, 0, out).applyAxisAngle(new THREE.Vector3(0, 1, 0), a); b.tube(0.1, 0.11, 2.1, p.x, 0.25, p.z, '#f1ece0', 12); b.box(0.36, 0.25, 0.36, p.x, 0, p.z, '#cfc5b2'); b.box(0.36, 0.3, 0.36, p.x, 2.3, p.z, GOLD); if (i > 0 || side % 2 === 0) b.block(p.x, p.z, 0.34, 0.34) }
    s.moveTo(-wide / 2, 0); s.lineTo(-wide / 2, high - 2.35); s.lineTo(wide / 2, high - 2.35); s.lineTo(wide / 2, 0)
    s.lineTo(0.78, 0); s.absarc(0, 0.42, 0.88, -0.48, Math.PI + 0.48, false); s.lineTo(-wide / 2, 0)
    const g = new THREE.ShapeGeometry(s, 16), uv = g.getAttribute('uv'), q = g.getAttribute('position')
    for (let k = 0; k < uv.count; k++) uv.setXY(k, q.getX(k) * 1.15, q.getY(k) * 1.15)
    b.face(g.translate(along, y + (y ? 1.9 : 2.6), out).rotateY(a), pattern)
    b.add(new THREE.TorusGeometry(0.9, 0.05, 6, 22, Math.PI + 0.96).rotateZ(-0.48).translate(along, y + (y ? 2.32 : 3.02), out - 0.03).rotateY(a), '#f0cf7a')
    if (y) { b.add(new THREE.BoxGeometry(wide, 0.09, 0.09).translate(along, 5, out).rotateY(a), GOLD); for (let k = 0; k < 6; k++) b.add(new THREE.BoxGeometry(0.05, 0.75, 0.05).translate(along - wide / 2 + 0.2 + k * 0.39, 4.6, out).rotateY(a), GOLD); const p = new THREE.Vector3(along - wide / 2, 0, out).applyAxisAngle(new THREE.Vector3(0, 1, 0), a); b.tube(0.08, 0.08, 1.75, p.x, 4.2, p.z, '#f1ece0', 10) }
  }
  b.add(new THREE.RingGeometry(6.6, 11, 4, 1, Math.PI / 4).rotateX(Math.PI / 2).translate(0, 4.05, 0), '#9c6a35')
  // Dome of coloured glass
  const dome = picture(512, 256, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 24; x++) { g.fillStyle = ['#cfe6f2', '#f2dc9a', '#e2a08a', '#9fc9b0', '#dff0f6'][(x + y * 2) % 5]; g.fillRect(x * w / 24 + 1.5, y * h / 8 + 1.5, w / 24 - 3, h / 8 - 3) } g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#6b4a1e'; g.fillRect(0, 0, w, h) })
  b.face(new THREE.SphereGeometry(5.4, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.52, 1).translate(0, H - 0.1, 0), dome, true)
  const top = new THREE.Shape([new THREE.Vector2(-W / 2, -W / 2 - 1.5), new THREE.Vector2(W / 2, -W / 2 - 1.5), new THREE.Vector2(W / 2, W / 2 + 1.5), new THREE.Vector2(-W / 2, W / 2 + 1.5)]), hole = new THREE.Path()
  hole.absarc(0, 0, 5.3, 0, Math.PI * 2, true); top.holes.push(hole)
  b.add(new THREE.ShapeGeometry(top, 24).rotateX(Math.PI / 2).translate(0, H, 0), '#a8762f')
  // Chandelier, plants, armchairs
  b.tube(0.03, 0.03, 4, 0, 6.6, 0, GOLD, 6)
  for (const [y, q, k] of [[6.4, 0.95, 14], [6.8, 0.55, 8]]) { b.add(new THREE.TorusGeometry(q, 0.045, 6, 26).rotateX(Math.PI / 2).translate(0, y, 0), GOLD); for (let i = 0; i < k; i++) { const a = (i / k) * 6.283; b.light(new THREE.SphereGeometry(0.075, 7, 6).translate(Math.cos(a) * q, y + 0.13, Math.sin(a) * q), '#ffe3a6') } }
  for (const [x, z] of [[-3.7, -3.7], [3.7, -3.7], [-3.7, 3.7], [3.7, 3.7]]) { b.tube(0.34, 0.24, 0.55, x, 0, z, '#a5533a', 14); b.block(x, z, 0.7, 0.7); for (let k = 0; k < 11; k++) { const a = k * 2.4, up = 0.9 + (k % 3) * 0.32; b.add(new THREE.ConeGeometry(0.09, up * 1.1, 5).scale(1, 1, 0.25).translate(0, up * 0.55, 0).rotateZ(0.5).rotateY(a).translate(x, 0.5, z), k % 2 ? '#4f7a3a' : '#3c6430') } }
  for (const s of [-1, 1]) for (const z of [-1.2, 1.2]) { b.box(0.75, 0.42, 0.75, s * 2.9, 0, z, '#7a2a28'); b.box(0.16, 0.6, 0.75, s * 3.2, 0.42, z, '#8e3531'); for (const e of [-0.33, 0.33]) b.box(0.7, 0.2, 0.1, s * 2.9, 0.42, z + e, '#6b452b'); b.block(s * 2.95, z, 0.85, 0.8) }
  b.exit((W + 3) / 2, 3, 2)
  return { size: [W, W + 3], height: H, start: [0, (W + 3) / 2 - 1.6] as const, counter: null }
}

interface Plan { id: string; fact: string; build: (b: Builder) => { size: number[]; height: number; start: readonly [number, number]; counter: readonly [number, number] | null }; people: [x: number, z: number, heading: number, look?: Partial<Look>][] }
const PLANS: Plan[] = [
  { id: 'Casa Lola', fact: 'The bar of Lola’s grandmother. Her portrait still hangs on the wall, and the recipe is still a secret.', build: bar, people: [[-1.6, -3.3, 0, { shirt: 0xf1ece2 }], [1.1, -3.4, 0.3, { shirt: 0x2f6b4f }], [-3.1, 4.6, Math.PI], [4.35, 1.1, -1.2], [2.1, 3.1, 0.8], [-1.9, 0.3, 2.6]] },
  { id: 'Cathedral', fact: 'Work began in 1394, so Gothic, Renaissance and Baroque live under one roof. This interior is simplified.', build: cathedral, people: [[-9, -4, -1.6], [-8.4, -3.2, -2], [9.2, 5, 1.6], [0.2, -9.5, Math.PI], [-7.8, 14, 2.7], [8, -12, 0.4], [1, 17, Math.PI]] },
  { id: 'Mercado de Verónicas', fact: 'Fruit and vegetables from the huerta and fish from the coast. The stalls and their names are invented.', build: market, people: [[-11.6, -11, 1.57, { shirt: 0xf1ece2 }], [-11.6, -4, 1.57, { shirt: 0x2f6b4f }], [-11.6, 3.4, 1.57, { shirt: 0xf1ece2 }], [-11.6, 10.4, 1.57, { shirt: 0x8e2f2a }], [11.6, -11, -1.57, { shirt: 0xf1ece2 }], [11.6, -4, -1.57, { shirt: 0x5a3f6e }], [11.6, 3.4, -1.57, { shirt: 0xf1ece2 }], [11.6, 10.4, -1.57, { shirt: 0x4a6b3a }], [-7.4, -9.6, -1.5], [-7.2, 4.2, -1.7], [7.2, -3, 1.5], [7.4, 9.4, 1.6], [0.9, -6.6, -1.9], [-0.9, -7.6, 1], [2.6, 5, 2.4]] },
  { id: 'Real Casino', fact: 'The Arab patio was inspired by the Alhambra. The real one is far richer: more than 20,000 sheets of gold leaf.', build: casino, people: [[-1.2, -2.6, 0.6], [0.9, 0.3, -2.2], [4.9, -6.2, -0.5], [-5.4, 5, 2]] },
]
/** out: metres the light stands in front of the wall, for houses with columns or a deep front. */
const DOORS: Record<string, { place: string; at?: [number, number]; to?: [number, number]; out?: number }> = {
  Cathedral: { place: 'Catedral de Murcia', at: [-77.4, -3.4], to: [-28.6, -18.3], out: 5 },
  'Mercado de Verónicas': { place: 'Mercado de Verónicas' },
  'Real Casino': { place: 'Real Casino de Murcia' },
}

/** A blue tile plate above the door, like the street signs of the city. */
export function doorSign(name: string, hint: string) {
  const c = document.createElement('canvas')
  c.width = 512; c.height = 176
  const g = c.getContext('2d')!
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0, 0, 512, 176, 18); g.fill()
  g.fillStyle = '#1c4694'; g.beginPath(); g.roundRect(8, 8, 496, 160, 12); g.fill()
  g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillStyle = '#fff'; g.font = '56px "Yeseva One", Georgia, serif'; g.fillText(name, 256, 66, 464)
  g.fillStyle = '#ffd23a'; g.font = '600 36px Rubik, sans-serif'; g.fillText(hint, 256, 130, 464)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, toneMapped: false, transparent: true, depthTest: false }))
  s.scale.set(2.9, 1, 1)
  s.renderOrder = 5
  return s
}

/** Buildings you can walk into. */
export class Interiors {
  rooms: Room[] = []
  inside: Room | null = null
  private night = 0
  constructor(scene: THREE.Scene | null, city: City, world: Collision, net: Navigation, lola: { x: number; z: number; road: Vec }) {
    PLANS.forEach((plan, i) => {
      const door = plan.id === 'Casa Lola' ? this.beside(world, net, lola) : this.find(plan.id, city, world, net)
      if (!door) return
      const x = FAR + i * 200, z = FAR
      const b = new Builder(x, z), o = plan.build(b)
      if (scene) b.done(scene)
      for (const w of b.walls) world.addRoom(w.r.map((v, k) => v + (k % 2 ? z : x)), w.h)
      this.rooms.push({
        id: plan.id, fact: plan.fact, door, height: o.height, start: { x: x + o.start[0], z: z + o.start[1], heading: Math.PI },
        counter: o.counter ? { x: x + o.counter[0], z: z + o.counter[1] } : null,
        people: plan.people.map(([px, pz, heading, look]) => Object.assign(new Person({ ...randomLook(r), ...look }), { x: x + px, z: z + pz, heading })),
      })
    })
  }
  /** Walks from the street towards a house until the wall stops it. */
  private approach(world: Collision, from: Vec, to: Vec) {
    const d = Math.hypot(to.x - from.x, to.z - from.z), dx = (to.x - from.x) / d, dz = (to.z - from.z) / d
    if (!world.isFree(from.x, from.z, 0.4)) return null
    for (let k = 0; k < Math.min(d, 60); k += 0.25) if (!world.isFree(from.x + dx * (k + 0.25), from.z + dz * (k + 0.25), 0.55)) return { x: from.x + dx * k, z: from.z + dz * k, heading: Math.atan2(dx, dz) }
    return null
  }
  private find(id: string, city: City, world: Collision, net: Navigation) {
    const o = DOORS[id], p = city.places.find(q => q.n === o.place)
    if (!p) return null
    if (o.at) { const d = this.approach(world, { x: o.at[0], z: o.at[1] }, { x: o.to![0], z: o.to![1] }), k = o.out ?? 0; return d && { ...d, x: d.x - Math.sin(d.heading) * k, z: d.z - Math.cos(d.heading) * k } }
    // Beside the postcard and the bar, whose lights stand right in front of the building.
    const s = net.spot(p, false), l = Math.hypot(p.x - s.x, p.z - s.z) || 1, sx = -(p.z - s.z) / l, sz = (p.x - s.x) / l
    for (const k of [4, -4, 3, -3, 2.4, -2.4, 0]) {
      if (world.clear(s, { x: s.x + sx * k, z: s.z + sz * k }, 0.5) < 1) continue // not through a wall
      const d = this.approach(world, { x: s.x + sx * k, z: s.z + sz * k }, { x: p.x + sx * k, z: p.z + sz * k })
      if (d && Math.hypot(d.x - s.x, d.z - s.z) < 14) return d
    }
    return null
  }
  /** The bar is the house behind Lola, a few steps down the street. */
  private beside(world: Collision, net: Navigation, lola: { x: number; z: number; road: Vec }) {
    const s = net.spot(lola.road, true), dx = lola.x - lola.road.x, dz = lola.z - lola.road.z, l = Math.hypot(dx, dz) || 1
    for (const step of [3.2, -3.2, 4.5, -4.5]) {
      const from = { x: lola.road.x + Math.sin(s.heading) * step, z: lola.road.z + Math.cos(s.heading) * step }, d = this.approach(world, from, { x: from.x + (dx / l) * 9, z: from.z + (dz / l) * 9 })
      if (d) return d
    }
    return null
  }
  nearDoor(p: Vec) { return this.inside ? null : this.rooms.find(q => Math.hypot(q.door.x - p.x, q.door.z - p.z) < 2.6) ?? null }
  atExit(p: Vec) { return !!this.inside && Math.hypot(this.inside.start.x - p.x, this.inside.start.z - p.z) < 2.4 }
  atCounter(p: Vec) { return !!this.inside?.counter && Math.hypot(this.inside.counter.x - p.x, this.inside.counter.z - p.z) < 1.9 }
  /** People look at you when you come close, and shift their weight. */
  step(dt: number, p: Vec) {
    this.night += dt
    this.inside?.people.forEach((q, i) => {
      const d = Math.hypot(p.x - q.x, p.z - q.z)
      if (d < 2.6 && d > 0.3) { const t = Math.atan2(p.x - q.x, p.z - q.z) - q.heading; q.heading += Math.atan2(Math.sin(t), Math.cos(t)) * Math.min(1, dt * 3) }
      q.stride = Math.sin(this.night * 0.5 + i * 2) * 0.12
    })
  }
}
