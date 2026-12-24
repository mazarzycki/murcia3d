import * as THREE from 'three'
import { seeded, type City } from './city'
import type { Collision, Vec } from './collision'
import { box, join, tinted } from './shapes'
import { dark } from './textures'

/**
 * La Condomina, the old ground of Real Murcia (1924 to 2006). Place and size come from the map, the stands are simplified.
 * In its own frame x runs along the pitch and z across it. The gate is at the +x end, on Calle Amberes.
 */
const CX = 619.5, CZ = -275, ALONG = { x: 0.383, z: 0.9237 }, ACROSS = { x: -0.9237, z: 0.383 }
export const PITCH = { x: 50, z: 32 }, INNER = { x: 52, z: 35 }, OUTER = { x: 70, z: 56 }, GATE = 3.4, SEATS = 2600, ROWS = 14, RISE = 0.52
export const toWorld = (x: number, z: number): Vec => ({ x: CX + ALONG.x * x + ACROSS.x * z, z: CZ + ALONG.z * x + ACROSS.z * z })
export const toLocal = (p: Vec): Vec => ({ x: (p.x - CX) * ALONG.x + (p.z - CZ) * ALONG.z, z: (p.x - CX) * ACROSS.x + (p.z - CZ) * ACROSS.z })
/** Compass direction in the world of a direction on the pitch. */
export const headingOf = (dx: number, dz: number) => Math.atan2(ALONG.x * dx + ACROSS.x * dz, ALONG.z * dx + ACROSS.z * dz)
export const NAME = 'La Condomina'
export const gate = toWorld(OUTER.x + 3, 0)

const ring = (pts: [number, number][]) => pts.flatMap(([x, z]) => { const p = toWorld(x, z); return [p.x, p.z] })
/** Swaps the plain blocks from the land registry for stands you can walk into. Only for the real city. */
export function addStadium(city: City) {
  if (city.sample || CX > city.bounds[2]) return false
  city.buildings = city.buildings.filter(b => {
    const r = b.r[0], n = r.length / 2
    let x = 0, z = 0
    for (let i = 0; i < r.length; i += 2) { x += r[i] / n; z += r[i + 1] / n }
    const p = toLocal({ x, z })
    return Math.abs(p.x) > OUTER.x || Math.abs(p.z) > OUTER.z
  })
  const { x: a, z: b } = OUTER, { x: c, z: d } = INNER, g = GATE
  const stands = ring([[a, g], [a, b], [-a, b], [-a, -b], [a, -b], [a, -g], [c, -g], [c, -d], [-c, -d], [-c, d], [c, d], [c, g]])
  city.buildings.push({ h: 9, s: -2, r: [stands], e: Array(12).fill(-1) })
  city.surfaces.push({ k: 'park', r: [ring([[c, d], [-c, d], [-c, -d], [c, -d]])] })
  city.places.push({ n: NAME, x: Math.round(gate.x), z: Math.round(gate.z), k: 0 })
  return true
}
/** Posts in the gate keep cars off the grass. */
export const closeGate = (world: Collision) => { for (const z of [-1.7, 0, 1.7]) { const p = toWorld(OUTER.x - 1, z); world.addPost(p.x, p.z, 0.1) } }

const lit = <T extends THREE.Material>(m: T) => { // floodlights after dark
  m.onBeforeCompile = s => {
    s.uniforms.night = dark.night
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float night;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(0.95, 1.0, 1.05) * night * 0.5;')
  }
  return m
}
function picture(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const g = c.getContext('2d')!, t = new THREE.CanvasTexture(c)
  paint(g)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return { t, g }
}

export class Stadium {
  group = new THREE.Group()
  private board: ReturnType<typeof picture>
  private shown = ''
  private crowd: THREE.InstancedMesh
  private cheer = { value: 0 }
  private time = { value: 0 }
  private ballMesh: THREE.Mesh
  private aim: THREE.Mesh

  constructor(scene: THREE.Scene, world: Collision) {
    closeGate(world)
    this.group.matrix.makeBasis(new THREE.Vector3(ALONG.x, 0, ALONG.z), new THREE.Vector3(0, 1, 0), new THREE.Vector3(ACROSS.x, 0, ACROSS.z)).setPosition(CX, 0, CZ)
    this.group.matrixAutoUpdate = false
    const { x: ax, z: az } = OUTER, { x: ix, z: iz } = INNER, parts: THREE.BufferGeometry[] = [], RED = '#a92a2c', PALE = '#ded6c8', WALL = '#ece0c8', GREY = '#8d8a84'
    // Rows of seats climb outwards. Each row is a frame of four strips, open at the gate.
    const strip = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, c: string) => { if (x1 - x0 > 0.01 && z1 - z0 > 0.01) parts.push(box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, c)) }
    const frame = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, c: string, far = c) => {
      strip(-x1, z0, x1, z1, y0, y1, c); strip(-x1, -z1, x1, -z0, y0, y1, c); strip(-x1, -z0, -x0, z0, y0, y1, far)
      strip(x0, GATE, x1, z0, y0, y1, far); strip(x0, -z0, x1, -GATE, y0, y1, far)
    }
    const dx = (ax - ix - 1) / ROWS, dz = (az - iz - 1) / ROWS
    for (let i = 0; i < ROWS; i++) {
      const y = 1.1 + i * RISE, x0 = ix + 0.5 + i * dx, z0 = iz + 0.5 + i * dz
      frame(x0, z0, x0 + dx, z0 + dz, 0, y, GREY)
      frame(x0 + dx * 0.45, z0 + dz * 0.45, x0 + dx * 0.95, z0 + dz * 0.95, y, y + 0.2, i % 7 === 3 ? PALE : RED)
    }
    frame(ix + 0.2, iz + 0.2, ix + 0.5, iz + 0.5, 0, 1.25, PALE, RED)
    const top = 1.1 + ROWS * RISE + 0.9
    frame(ax - 0.5, az - 0.5, ax, az, 0, top, WALL)
    frame(ax - 0.55, az - 0.55, ax + 0.15, az + 0.15, top - 0.5, top - 0.1, RED)
    for (let x = -ax + 5; x < ax - 2; x += 6) for (const s of [-1, 1]) { strip(x - 0.35, s * az - 0.2, x + 0.35, s * az + 0.2, 0, top - 0.5, PALE); strip(x + 1.7, s * az - 0.06, x + 4.3, s * az + 0.06, 1.2, 4.2, '#6d5a48') }
    for (let z = -az + 5; z < az - 2; z += 6) for (const s of [-1, 1]) if (s < 0 || Math.abs(z) > GATE + 3.5) strip(s * ax - 0.2, z - 0.35, s * ax + 0.2, z + 0.35, 0, top - 0.5, PALE)
    // Gate house, roof over the main stand and four masts with lights.
    for (const s of [-1, 1]) parts.push(box(3, top + 1.6, 2.4, ax - 0.6, (top + 1.6) / 2, s * (GATE + 1.3), WALL))
    parts.push(box(2.6, 3.2, GATE * 2 + 0.4, ax - 0.6, top, 0, WALL), box(3.4, 0.3, GATE * 2 + 5.6, ax - 0.6, top + 1.75, 0, RED))
    parts.push(box(92, 0.35, 15, 0, 13.4, az - 8, '#cfd3d4').rotateX(0), box(92, 0.9, 0.3, 0, 13.3, az - 15.5, RED))
    for (let x = -44; x <= 44; x += 11) parts.push(box(0.35, 13.4, 0.35, x, 6.7, az - 1, GREY), box(0.2, 0.2, 14, x, 13, az - 8, GREY))
    const lamps: THREE.BufferGeometry[] = []
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const px = x * (ax - 3), pz = z * (az - 3), turn = Math.atan2(-px, -pz)
      parts.push(tinted(new THREE.CylinderGeometry(0.22, 0.45, 28, 8).translate(px, 14, pz), '#a9adb0'), tinted(new THREE.BoxGeometry(6, 3.4, 0.3).rotateX(0.35).rotateY(turn).translate(px, 28.5, pz), '#777c80'))
      for (let i = 0; i < 12; i++) lamps.push(tinted(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 10).rotateX(Math.PI / 2).translate(-2.3 + (i % 4) * 1.53, 1.05 - Math.floor(i / 4) * 1.05, 0.24).rotateX(0.35).rotateY(turn).translate(px, 28.5, pz)))
    }
    const goal: THREE.BufferGeometry[] = []
    for (const s of [-1, 1]) {
      for (const z of [-3.72, 3.72]) goal.push(tinted(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 10).translate(s * PITCH.x, 1.25, z), '#fff'))
      goal.push(tinted(new THREE.CylinderGeometry(0.06, 0.06, 7.5, 10).rotateX(Math.PI / 2).translate(s * PITCH.x, 2.5, 0), '#fff'))
    }
    const solid = lit(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), body = new THREE.Mesh(join([...parts, ...goal]), solid)
    body.castShadow = body.receiveShadow = true
    this.lamps = new THREE.MeshBasicMaterial({ color: '#dfe6e8', toneMapped: false })
    this.group.add(body, new THREE.Mesh(join(lamps), this.lamps))
    // Nets
    const net = picture(64, 64, g => { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2.5; g.strokeRect(0, 0, 64, 64) }).t
    net.wrapS = net.wrapT = THREE.RepeatWrapping
    const nets = new THREE.MeshBasicMaterial({ map: net, transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.6 })
    const panel = (w: number, h: number) => { const g = new THREE.PlaneGeometry(w, h), uv = g.getAttribute('uv'); for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * w * 5, uv.getY(i) * h * 5); return g }
    for (const s of [-1, 1]) {
      const back = new THREE.Mesh(panel(7.4, 2.5).rotateY(Math.PI / 2).translate(s * (PITCH.x + 1.7), 1.25, 0), nets), roof = new THREE.Mesh(panel(7.4, 1.7).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(s * (PITCH.x + 0.85), 2.5, 0), nets)
      this.group.add(back, roof, ...[-3.7, 3.7].map(z => new THREE.Mesh(panel(1.7, 2.5).translate(s * (PITCH.x + 0.85), 1.25, z), nets)))
    }
    // Mown grass with lines
    const px = 10, W = INNER.x * 2 * px, H = INNER.z * 2 * px, grass = picture(W, H, g => {
      const r = seeded(77)
      for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? '#55803f' : '#608b47'; g.fillRect((W / 20) * i, 0, W / 20 + 1, H) }
      for (let i = 0; i < 26000; i++) { g.fillStyle = r() > 0.5 ? 'rgba(190,220,120,.12)' : 'rgba(20,50,10,.13)'; g.fillRect(r() * W, r() * H, 2, 3) }
      g.translate(W / 2, H / 2)
      g.strokeStyle = g.fillStyle = '#f4f6ee'
      g.lineWidth = 1.4
      const X = PITCH.x * px, Z = PITCH.z * px
      g.strokeRect(-X, -Z, X * 2, Z * 2)
      g.beginPath(); g.moveTo(0, -Z); g.lineTo(0, Z); g.stroke()
      g.beginPath(); g.arc(0, 0, 9.15 * px, 0, 7); g.stroke()
      for (const s of [-1, 1]) {
        g.strokeRect(s > 0 ? X - 165 : -X, -201.6, 165, 403.2); g.strokeRect(s > 0 ? X - 55 : -X, -91.6, 55, 183.2)
        g.beginPath(); g.arc(s * (X - 110), 0, 2.4, 0, 7); g.fill()
        g.beginPath(); g.arc(s * (X - 110), 0, 91.5, s > 0 ? Math.PI - 0.925 : -0.925, s > 0 ? Math.PI + 0.925 : 0.925); g.stroke()
      }
      g.beginPath(); g.arc(0, 0, 2.4, 0, 7); g.fill()
    }).t
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(INNER.x * 2, INNER.z * 2).rotateX(-Math.PI / 2).translate(0, 0.03, 0), lit(new THREE.MeshLambertMaterial({ map: grass })))
    lawn.receiveShadow = true
    // Name above the gate, and the scoreboard at the far end
    const sign = picture(1024, 128, g => { g.fillStyle = '#ece0c8'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#8e1f22'; g.font = '92px "Yeseva One", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LA CONDOMINA', 512, 70, 980) }).t
    const name = new THREE.Mesh(new THREE.PlaneGeometry(GATE * 2 + 3.4, 1.35).rotateY(Math.PI / 2).translate(ax + 0.95, top + 0.55, 0), lit(new THREE.MeshLambertMaterial({ map: sign })))
    this.board = picture(512, 224, () => {})
    const board = new THREE.Mesh(new THREE.PlaneGeometry(13, 5.7).rotateY(Math.PI / 2).translate(-ax + 1.6, 13.4, 0), new THREE.MeshBasicMaterial({ map: this.board.t, toneMapped: false }))
    const frameBox = new THREE.Mesh(join([box(0.4, 6.1, 13.4, -ax + 1.35, 13.4, 0, '#2a2d30'), box(0.4, 10.5, 0.4, -ax + 1.3, 5.2, -4, '#55595c'), box(0.4, 10.5, 0.4, -ax + 1.3, 5.2, 4, '#55595c')]), solid)
    this.group.add(lawn, name, board, frameBox)

    // Spectators: one simple shape, drawn many times.
    const seat = join([tinted(new THREE.CapsuleGeometry(0.17, 0.42, 1, 6).scale(1.15, 1, 0.8).translate(0, 0.48, 0)), tinted(new THREE.SphereGeometry(0.115, 6, 4).scale(0.95, 1.15, 1).translate(0, 0.98, 0), '#c99a74')])
    const cloth = lit(new THREE.MeshLambertMaterial({ vertexColors: true })), flood = cloth.onBeforeCompile
    cloth.onBeforeCompile = (s, r) => {
      flood.call(cloth, s, r)
      Object.assign(s.uniforms, { cheer: this.cheer, time: this.time })
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float cheer, time;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat own = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3;\ntransformed.y += max(0.0, sin(time * (7.0 + fract(own) * 3.0) + own)) * (0.025 + 0.42 * cheer);')
    }
    const r = seeded(19), m = new THREE.Matrix4(), c = new THREE.Color(), COLOURS = ['#b3262b', '#b3262b', '#b3262b', '#8e1f22', '#f1ece2', '#f1ece2', '#2f4a66', '#c9a04a', '#3a3f45']
    this.crowd = new THREE.InstancedMesh(seat, cloth, SEATS)
    for (let i = 0; i < SEATS; i++) {
      const row = Math.floor(r() * ROWS), y = 1.1 + row * RISE + 0.12, side = r(), x0 = ix + 0.5 + (row + 0.62) * dx, z0 = iz + 0.5 + (row + 0.62) * dz
      let x = 0, z = 0
      if (side < 0.44) { z = z0; x = (r() * 2 - 1) * (x0 - 2) } else if (side < 0.76) { z = -z0; x = (r() * 2 - 1) * (x0 - 2) } else if (side < 0.89) { x = -x0; z = (r() * 2 - 1) * (z0 - 2) } else { x = x0; z = (r() < 0.5 ? -1 : 1) * (GATE + 2 + r() * (z0 - GATE - 3)) }
      this.crowd.setMatrixAt(i, m.makeRotationY(Math.atan2(-x, -z)).setPosition(x, y, z))
      this.crowd.setColorAt(i, c.set(COLOURS[Math.floor(r() * COLOURS.length)]))
    }
    this.crowd.count = 0
    this.crowd.frustumCulled = false
    this.group.add(this.crowd)
    this.ballMesh = new THREE.Mesh(tinted(new THREE.IcosahedronGeometry(0.13, 2), '#f7f7f4'), solid)
    this.ballMesh.castShadow = true
    this.aim = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.34, 28).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23a', side: THREE.DoubleSide, toneMapped: false, depthTest: false, transparent: true }))
    this.aim.visible = this.ballMesh.visible = false
    this.group.add(this.ballMesh, this.aim)
    scene.add(this.group)
  }
  private lamps: THREE.MeshBasicMaterial

  /** full: how many seats are taken, 0 to 1. Ball and aim are positions on the pitch. */
  draw(o: { eye: Vec; time: number; full: number; cheer: number; ball: { x: number; y: number; z: number } | null; aim: { y: number; z: number } | null; board: string[] }) {
    const p = toLocal(o.eye), near = Math.hypot(p.x, p.z) < 420
    this.group.visible = near
    if (!near) return
    this.time.value = o.time % 1000
    this.cheer.value = o.cheer
    this.crowd.count = Math.hypot(p.x, p.z) < 230 ? Math.round(SEATS * o.full) : 0
    this.crowd.visible = this.crowd.count > 0
    this.lamps.color.set('#c8cfd2').lerp(new THREE.Color('#fffdf2'), dark.night.value)
    this.ballMesh.visible = !!o.ball
    if (o.ball) { this.ballMesh.position.set(o.ball.x, o.ball.y + 0.15, o.ball.z); this.ballMesh.rotation.set(o.ball.z * 6, 0, -o.ball.x * 6) }
    this.aim.visible = !!o.aim
    if (o.aim) this.aim.position.set(-PITCH.x + 0.15, o.aim.y, o.aim.z)
    const key = o.board.join('|')
    if (key === this.shown) return
    this.shown = key
    const g = this.board.g
    g.fillStyle = '#0d1512'; g.fillRect(0, 0, 512, 224)
    g.textAlign = 'center'; g.fillStyle = '#ffd98a'
    g.font = '600 34px Rubik, sans-serif'; g.fillText(o.board[0], 256, 48, 490)
    g.fillStyle = '#fff'; g.font = '700 92px Rubik, sans-serif'; g.fillText(o.board[1], 256, 142, 490)
    g.fillStyle = '#9fd0a8'; g.font = '500 30px Rubik, sans-serif'; g.fillText(o.board[2], 256, 198, 490)
    this.board.t.needsUpdate = true
  }
}
