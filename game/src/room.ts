import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { seeded } from './city'
import { box, join, tinted } from './shapes'

export type Paint = (g: CanvasRenderingContext2D, w: number, h: number) => void
export const picture = (w: number, h: number, paint: Paint, rx = 1, ry = 1) => {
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
export const r = seeded(63)
export const speckle = (g: CanvasRenderingContext2D, w: number, h: number, n: number, a = 0.06) => { for (let i = 0; i < n; i++) { g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3) } }
export const chequer = (a: string, b: string): Paint => (g, w, h) => {
  for (let i = 0; i < 4; i++) { g.fillStyle = i % 3 ? a : b; g.fillRect((i % 2) * w / 2, Math.floor(i / 2) * h / 2, w / 2, h / 2) }
  g.lineWidth = 1.5
  for (let i = 0; i < 16; i++) { g.strokeStyle = `rgba(120,110,100,${0.08 + r() * 0.12})`; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y) } g.stroke() }
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.strokeRect(0, 0, w / 2, h / 2); g.strokeRect(w / 2, h / 2, w / 2, h / 2)
}
export const blocks: Paint = (g, w, h) => {
  g.fillStyle = '#d9c7a2'; g.fillRect(0, 0, w, h)
  for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) { const v = r() * 14; g.fillStyle = `rgb(${212 + v},${192 + v},${154 + v})`; g.fillRect(x * w / 2 + (y % 2) * w / 4 + 1.5, y * h / 4 + 1.5, w / 2 - 3, h / 4 - 3) }
  speckle(g, w, h, 900)
}
/** Painted wall tiles in the style of southern Spain. */
export const tiles: Paint = (g, w, h) => {
  g.fillStyle = '#f4efe2'; g.fillRect(0, 0, w, h)
  const s = w / 2
  for (const [x, y] of [[0, 0], [s, 0], [0, s], [s, s]]) {
    g.save(); g.translate(x + s / 2, y + s / 2)
    for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.fillStyle = '#1c4694'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * 0.3, s * 0.06, s * 0.46, s * 0.46); g.quadraticCurveTo(s * 0.06, s * 0.3, 0, 0); g.fill(); g.fillStyle = '#d9912b'; g.beginPath(); g.arc(s * 0.32, 0, s * 0.055, 0, 7); g.fill() }
    g.fillStyle = '#2f7a5a'; g.beginPath(); g.arc(0, 0, s * 0.08, 0, 7); g.fill()
    g.restore(); g.strokeStyle = 'rgba(80,90,110,.5)'; g.strokeRect(x, y, s, s)
  }
}
/** Collects the parts of one room by material. */
export class Builder {
  group = new THREE.Group()
  solid: THREE.BufferGeometry[] = []
  glow: THREE.BufferGeometry[] = []
  shades: THREE.BufferGeometry[] = []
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
  /** Soft shade on the floor below furniture. */
  shade(x: number, z: number, w: number, d: number) { this.shades.push(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, 0.006 + this.shades.length * 0.0004, z)) }
  done(scene: THREE.Scene) {
    if (this.shades.length) {
      const map = picture(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.filter = 'blur(5px)'; g.fillStyle = '#1c100a'; g.fillRect(9, 9, w - 18, h - 18) })
      this.group.add(new THREE.Mesh(mergeGeometries(this.shades)!, new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.5, depthWrite: false })))
    }
    const body = new THREE.Mesh(join(this.solid), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))
    this.group.add(body)
    if (this.glow.length) this.group.add(new THREE.Mesh(join(this.glow), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false })))
    scene.add(this.group)
  }
}
