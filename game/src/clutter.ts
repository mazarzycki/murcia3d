import { inGarden } from './floridablanca'
import { ownBenches } from './gardens'
import { onAvenue } from './avenue'
import { paintSmall } from './fans'
import { furnished } from './places'
import { onGlorieta } from './glorieta'
import { KICK, MOTORCYCLE, parked, SCOOTER } from './bikes'
import * as THREE from 'three'
import { seeded, type City } from './city'
import type { Collision, Vec } from './collision'
import type { Navigation } from './navigation'
import { inTheWay } from './signs'
import { indoors } from './indoors'
import { box, Copies, join, tinted } from './shapes'
import { frontOf, hasTables, kindOf } from './shopList'
import type { Sidewalks } from './sidewalks'
import type { Vehicle } from './vehicle'

/**
 * Everything that stands around in the streets: café terraces, planters, bins, benches, scooters, posters, signs, containers and the
 * goods in front of some shops. Light things fly away when a car hits them, heavy ones are solid.
 */
type Kind = 'table' | 'parasol' | 'chair' | 'board' | 'planter' | 'tree' | 'bin' | 'bench' | 'scooter' | 'motorbike' | 'kick' | 'container' | 'crates' | 'pots' | 'poster0' | 'poster1' | 'poster2' | 'poster3' | 'poster4' | 'poster5' | 'parking' | 'noentry' | 'speed'
export interface Item { kind: Kind; x: number; z: number; a: number; c: THREE.Color | null; fly: Flight | null; /** Chairs belong to a table. */ table?: Item }
interface Flight { x: number; y: number; z: number; vx: number; vy: number; vz: number; turn: THREE.Quaternion; axis: THREE.Vector3; spin: number; still: boolean }
/** max: how many are drawn at once. size: for bumping into it. solid: does not move. */
const TRAITS: Record<Kind, { max: number; size: number; solid?: boolean; printed?: boolean; low: number }> = {
  table: { max: 90, size: 0.4, low: 0.35 }, parasol: { max: 50, size: 0.4, low: 0.9 }, chair: { max: 160, size: 0.28, low: 0.3 }, board: { max: 40, size: 0.3, low: 0.2 },
  planter: { max: 90, size: 0.42, low: 0.3 }, tree: { max: 60, size: 0.32, low: 0.4 }, bin: { max: 70, size: 0.26, low: 0.25 }, bench: { max: 60, size: 0.6, low: 0.25 }, scooter: { max: 60, size: 0.45, low: 0.35 }, motorbike: { max: 40, size: 0.45, low: 0.35 }, kick: { max: 40, size: 0.3, low: 0.12 },
  container: { max: 40, size: 0.72, solid: true, low: 0.5 }, crates: { max: 24, size: 0.6, low: 0.35 }, pots: { max: 24, size: 0.6, low: 0.25 },
  poster0: { max: 16, size: 0.5, solid: true, printed: true, low: 1 }, poster1: { max: 16, size: 0.5, solid: true, printed: true, low: 1 }, poster2: { max: 16, size: 0.5, solid: true, printed: true, low: 1 }, poster3: { max: 16, size: 0.5, solid: true, printed: true, low: 1 }, poster4: { max: 16, size: 0.5, solid: true, printed: true, low: 1 }, poster5: { max: 16, size: 0.5, solid: true, printed: true, low: 1 },
  parking: { max: 24, size: 0.12, printed: true, low: 0.2 }, noentry: { max: 24, size: 0.12, printed: true, low: 0.2 }, speed: { max: 24, size: 0.12, printed: true, low: 0.2 },
}
const CELL = 40, REACH = 135
/** How far a parked one reaches: to the left and right, back and front. They are much longer than the circle for bumping into them. */
const LONG: Partial<Record<Kind, [number, number, number, number]>> = { scooter: [-0.25, 0.46, -0.95, 0.98], motorbike: [-0.25, 0.56, -1.02, 1.1], kick: [-0.14, 0.4, -0.56, 0.57] }

const cyl = (r1: number, r0: number, h: number, x: number, y: number, z: number, c: string, n = 10) => tinted(new THREE.CylinderGeometry(r1, r0, h, n).translate(x, y + h / 2, z), c)
const leaves = (n: number, x: number, y: number, z: number, wide: number, tall: number, size: number, hues: string[], seed: number) => {
  const r = seeded(seed), out: THREE.BufferGeometry[] = []
  for (let i = 0; i < n; i++) { const a = r() * 6.28, u = r() * 2 - 1, q = Math.sqrt(1 - u * u) * (0.7 + r() * 0.3); out.push(tinted(new THREE.IcosahedronGeometry(size * (0.7 + r() * 0.6), 0).rotateY(r() * 3).scale(1, 0.75, 1).translate(x + Math.cos(a) * q * wide, y + u * tall, z + Math.sin(a) * q * wide), hues[i % hues.length])) }
  return out
}
function shapes(christmas: boolean): Partial<Record<Kind, THREE.BufferGeometry>> {
  const steel = '#8d969b', dark = '#2b2f33', wood = '#9a6b42', green = ['#4b7f3a', '#3c6b30', '#5f9447'], bloom = christmas ? ['#c8202c', '#b3161f', '#e04a40'] : ['#e8506a', '#f5d23a', '#f3f0ea']
  const table = [cyl(0.36, 0.36, 0.035, 0, 0.71, 0, '#e4e6e5', 20), cyl(0.028, 0.028, 0.7, 0, 0.02, 0, steel, 8), cyl(0.2, 0.22, 0.03, 0, 0, 0, dark, 14), cyl(0.036, 0.028, 0.06, 0.13, 0.745, 0.05, '#ffffff', 10), cyl(0.028, 0.026, 0.12, -0.12, 0.745, 0.08, '#d9b04a', 8), box(0.1, 0.09, 0.05, 0, 0.79, -0.13, '#c8372d')]
  const cloth: THREE.BufferGeometry[] = [cyl(0.022, 0.022, 2.35, 0, 0, 0, '#d8d4c8', 8), cyl(0.28, 0.3, 0.09, 0, 0, 0, '#a7a49c', 14)]
  for (let i = 0; i < 8; i++) { // eight panels, pale and coloured in turns: the colour comes from the café
    const a = (i / 8) * 6.2832, b = ((i + 1) / 8) * 6.2832, g = new THREE.BufferGeometry(), R = 1.32
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 2.42, 0, Math.cos(b) * R, 2, Math.sin(b) * R, Math.cos(a) * R, 2, Math.sin(a) * R, Math.cos(a) * R, 2, Math.sin(a) * R, Math.cos(b) * R, 2, Math.sin(b) * R, Math.cos(b) * R, 1.84, Math.sin(b) * R, Math.cos(a) * R, 2, Math.sin(a) * R, Math.cos(b) * R, 1.84, Math.sin(b) * R, Math.cos(a) * R, 1.84, Math.sin(a) * R], 3))
    g.computeVertexNormals()
    cloth.push(tinted(g, i % 2 ? '#ffffff' : '#efe8d6'))
  }
  return {
    table: join(table),
    parasol: join(cloth),
    chair: join([box(0.4, 0.035, 0.4, 0, 0.45, 0, '#ffffff'), box(0.4, 0.36, 0.03, 0, 0.72, -0.2, '#ffffff'), ...[[-1, -1], [1, 1], [-1, 1], [1, -1]].map(([i, k]) => box(0.026, 0.45, 0.026, i * 0.175, 0.225, k * 0.175, steel)), ...[-1, 1].map(i => box(0.03, 0.025, 0.36, i * 0.2, 0.64, 0, steel))]),
    board: join([-1, 1].flatMap(s => [tinted(new THREE.BoxGeometry(0.58, 0.95, 0.03).rotateX(s * 0.2).translate(0, 0.47, s * -0.1), '#7a4d2e'), tinted(new THREE.BoxGeometry(0.5, 0.8, 0.012).rotateX(s * 0.2).translate(0, 0.49, s * -0.122), '#26352f'), ...[0.68, 0.56, 0.46, 0.36].map((y, i) => tinted(new THREE.BoxGeometry(i ? 0.34 : 0.24, i ? 0.018 : 0.04, 0.012).rotateX(s * 0.2).translate(i ? -0.03 : 0, y, s * -(0.128 + (0.49 - y) * 0.2)), i ? '#e9e6da' : '#f2c14e'))])),
    planter: join([box(1.05, 0.46, 0.42, 0, 0.23, 0, '#ffffff'), box(0.97, 0.03, 0.34, 0, 0.455, 0, '#4a3626'), ...leaves(26, 0, 0.6, 0, 0.42, 0.13, 0.1, green, 5).map(g => g.scale(1.1, 1, 0.42)), ...leaves(15, 0, 0.7, 0, 0.42, 0.09, 0.055, bloom, 6).map(g => g.scale(1.1, 1, 0.42))]),
    tree: join([tinted(new THREE.CylinderGeometry(0.27, 0.19, 0.44, 14).translate(0, 0.22, 0), '#ffffff'), cyl(0.24, 0.24, 0.02, 0, 0.42, 0, '#4a3626', 12), cyl(0.026, 0.034, 0.75, 0, 0.42, 0, '#7a6650', 6), ...leaves(44, 0, 1.42, 0, 0.34, 0.36, 0.13, green, 7), ...leaves(9, 0, 1.42, 0, 0.42, 0.42, 0.045, [christmas ? '#e8b93a' : '#f28a1e'], 8)]),
    bin: join([cyl(0.2, 0.17, 0.62, 0, 0.18, 0, '#2f5d46', 14), cyl(0.225, 0.225, 0.05, 0, 0.8, 0, '#24483a', 14), cyl(0.21, 0.21, 0.035, 0, 0.98, 0, '#24483a', 14), ...[0, 2.09, 4.19].map(a => cyl(0.012, 0.012, 0.16, Math.cos(a) * 0.18, 0.84, Math.sin(a) * 0.18, dark, 5)), cyl(0.05, 0.07, 0.2, 0, 0, 0, dark, 8), cyl(0.202, 0.196, 0.08, 0, 0.55, 0, '#e8e4d4', 14)]),
    bench: join([...[-0.15, 0, 0.15].map(z => box(1.6, 0.04, 0.12, 0, 0.45, z, wood)), ...[0.6, 0.76].map((y, i) => box(1.6, 0.11, 0.03, 0, y, -0.23 - i * 0.03, wood)), ...[-0.65, 0.65].flatMap(x => [box(0.05, 0.44, 0.42, x, 0.22, 0, dark), box(0.05, 0.5, 0.05, x, 0.65, -0.21, dark)])]),
    scooter: parked(SCOOTER), motorbike: parked(MOTORCYCLE), kick: parked(KICK),
    container: join([box(1.3, 1.12, 1, 0, 0.7, 0, '#ffffff'), box(1.36, 0.1, 1.06, 0, 1.3, 0, '#ffffff'), tinted(new THREE.CylinderGeometry(0.5, 0.5, 1.28, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.55, 1).translate(0, 1.33, 0), '#ffffff'), box(0.42, 0.16, 0.05, 0, 1.12, 0.51, '#1d1f22'), box(0.36, 0.3, 0.03, 0, 0.72, 0.51, '#f4f4ee'), ...[[-1, -1], [1, 1], [-1, 1], [1, -1]].map(([i, k]) => cyl(0.09, 0.09, 0.07, i * 0.52, 0.02, k * 0.38, '#1d1f22', 9))]),
    crates: join([...[[-0.42, 0.5, 0], [0.42, 0.5, 1], [-0.42, 0.88, 2], [0.42, 0.88, 3]].flatMap(([x, y, k]) => { const z = y > 0.6 ? -0.24 : 0.2, r = seeded(k + 3); return [box(0.74, 0.18, 0.46, x, y, z, '#b98a55'), ...Array.from({ length: 17 }, (_, i) => tinted(new THREE.IcosahedronGeometry(0.066, 1).translate(x - 0.28 + (i % 6) * 0.112, y + 0.1 + r() * 0.02, z - 0.15 + Math.floor(i / 6) * 0.14), ['#f28a1e', '#f5d23a', '#c8312b', '#6fa83a'][k]))] }), box(1.66, 0.4, 0.42, 0, 0.2, 0.2, '#7a5636'), box(1.66, 0.78, 0.42, 0, 0.39, -0.24, '#6a4a2e')]),
    pots: join([[-0.55, 0.1, 0], [0, 0.2, 1], [0.55, 0.05, 2], [-0.28, -0.25, 3], [0.3, -0.28, 4]].flatMap(([x, z, k]) => { const h = k > 2 ? 0.42 : 0.24; return [cyl(0.17, 0.13, h, x, 0, z, ['#b5633f', '#8f9aa0', '#c97a50'][k % 3], 12), ...leaves(12, x, h + 0.14, z, 0.17, 0.1, 0.07, green, k + 20), ...leaves(10, x, h + 0.2, z, 0.17, 0.09, 0.05, [['#e8506a', '#ffd3dc'], ['#f5d23a', '#fff3b0'], ['#8f5bd0', '#d9c4f5'], ['#c8202c', '#f0665a'], ['#ffffff', '#f3e9d2']][k], k + 30)] })),
  }
}
const SMALL = ['vamos', 'pepper', 'match', 'kids'] as const
/** Where each poster is in the shared picture: the game, four times Real Murcia, and the market. */
const PICTURES: [number, number, number, number][] = [[0, 0, 256, 384], [0, 512, 256, 384], [512, 0, 256, 384], [256, 512, 256, 384], [512, 512, 256, 384], [768, 512, 256, 384]]
/** Posters and road signs share one picture. */
function printed() {
  const c = document.createElement('canvas')
  c.width = 1024; c.height = 1024
  const g = c.getContext('2d')!, words = (t: string, x: number, y: number, size: number, colour: string, face = '"Yeseva One", Georgia, serif', wide = 220) => { g.font = `${size}px ${face}`; g.fillStyle = colour; g.textAlign = 'center'; g.fillText(t, x, y, wide) }
  const paint = () => {
    g.clearRect(0, 0, 1024, 1024)
    SMALL.forEach((k, i) => paintSmall(g, k, i * 256, 512)) // Real Murcia
    const sky = g.createLinearGradient(0, 0, 0, 384); sky.addColorStop(0, '#2f6fb0'); sky.addColorStop(0.6, '#ffb36b'); sky.addColorStop(1, '#f7e0b0')
    g.fillStyle = sky; g.fillRect(0, 0, 256, 384) // the game itself
    g.fillStyle = '#7a4a30'; g.fillRect(108, 120, 40, 210); g.beginPath(); g.arc(128, 122, 22, Math.PI, 0); g.fill(); g.fillRect(125, 74, 6, 30); g.fillStyle = '#5a3524'; for (let i = 0; i < 9; i++) g.fillRect(i * 30, 262 + ((i * 37) % 40), 31, 130)
    words('MURCIA', 128, 50, 50, '#fff'); words('Mundo abierto', 128, 356, 27, '#ffe79a')
    g.fillStyle = '#f7e9b8'; g.fillRect(512, 0, 256, 384); g.fillStyle = '#f3cf35'; for (const [x, y, r] of [[600, 170, 58], [690, 220, 48]]) { g.beginPath(); g.ellipse(x, y, r, r * 0.76, -0.4, 0, 7); g.fill() } g.fillStyle = '#3f7a34'; g.beginPath(); g.ellipse(650, 118, 46, 17, 0.5, 0, 7); g.fill()
    words('La huerta', 640, 66, 46, '#2f6b3a'); words('en tu mesa', 640, 316, 34, '#2f6b3a'); words('Mercado de Verónicas', 640, 356, 22, '#7a4a30')
    const disc = (x: number, r: number, k: string) => { g.fillStyle = k; g.beginPath(); g.arc(x, 64, r, 0, 7); g.fill() }
    g.fillStyle = '#1d4fa0'; g.fillRect(772, 8, 112, 112); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(778, 14, 100, 100); words('P', 828, 100, 96, '#fff', 'Rubik, Arial, sans-serif')
    disc(956, 58, '#c8202c'); g.fillStyle = '#fff'; g.fillRect(914, 53, 84, 22)
    g.save(); g.translate(0, 128); disc(828, 58, '#c8202c'); disc(828, 44, '#fff'); words('30', 828, 86, 58, '#1b1c1e', 'Rubik, Arial, sans-serif'); g.restore()
    g.fillStyle = '#4a5258'; g.fillRect(900, 140, 120, 100); g.fillStyle = '#9aa3a8'; g.fillRect(772, 260, 120, 100) // plain metal
  }
  paint()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  void document.fonts?.load('44px "Yeseva One"').then(() => { paint(); t.needsUpdate = true }).catch(() => {})
  const uv = (g_: THREE.BufferGeometry, x: number, y: number, w: number, h: number) => { const a = g_.getAttribute('uv'); for (let i = 0; i < a.count; i++) a.setXY(i, (x + a.getX(i) * w) / 1024, 1 - (y + (1 - a.getY(i)) * h) / 1024); return g_.index ? g_.toNonIndexed() : g_ }
  const metal = (g_: THREE.BufferGeometry, dark = true) => uv(g_, dark ? 920 : 790, dark ? 160 : 280, 60, 50)
  const poster = (k: number) => join([metal(new THREE.BoxGeometry(1.1, 1.78, 0.14).translate(0, 1.6, 0)), metal(new THREE.BoxGeometry(0.5, 0.74, 0.1).translate(0, 0.36, 0)), uv(new THREE.PlaneGeometry(1.02, 1.6).translate(0, 1.6, 0.075), ...PICTURES[k]), uv(new THREE.PlaneGeometry(1.02, 1.6).rotateY(Math.PI).translate(0, 1.6, -0.075), ...PICTURES[(k + 1) % 6])])
  const sign = (x: number, y: number, round: boolean) => { const face = () => (round ? new THREE.CircleGeometry(0.31, 20) : new THREE.PlaneGeometry(0.58, 0.58)); return join([metal(new THREE.CylinderGeometry(0.03, 0.03, 2.55, 7).translate(0, 1.27, 0), false), uv(face().translate(0, 2.3, 0.045), x, y, 128, 128), metal(face().rotateY(Math.PI).translate(0, 2.3, 0.035), false)]) }
  return { t, geo: { poster0: poster(0), poster1: poster(1), poster2: poster(2), poster3: poster(3), poster4: poster(4), poster5: poster(5), parking: sign(764, 0, false), noentry: sign(892, 0, true), speed: sign(764, 128, true) } as Partial<Record<Kind, THREE.BufferGeometry>> }
}

const SCOOTERS = ['#c8372d', '#f4f3ef', '#2f5d8a', '#e0a526', '#1f2124', '#7fb0a0'], WASTE = ['#2f7d4a', '#e2b326', '#2a6fb0', '#7a5a3c'], PARASOLS = ['#b3262e', '#f3ead2', '#1f6b4a', '#e2a63b', '#2f5d8a'], CHAIRS = ['#f1eee6', '#b98a55', '#3b4146', '#c8372d'], POTS = ['#a9a49a', '#b5633f', '#6f777b', '#e6e0d2']

export class Clutter {
  /** By square of the city. */
  readonly cells = new Map<string, Item[]>()
  count = 0
  private copies: Partial<Record<Kind, Copies>> = {}
  private flying: Item[] = []
  private at: Vec | null = null
  private reach = REACH
  private you = { value: new THREE.Vector2() }

  /** avoid: doors, lights and stops that must stay clear, with the distance to keep. tables: places that are known. */
  constructor(scene: THREE.Object3D | null, city: City, private world: Collision, private net: Navigation, walks: Sidewalks, cars: Vec[], avoid: [number, number, number][], christmas = false, tables: { x: number; z: number; a: number }[] = []) {
    this.place(city, walks, cars, avoid, tables)
    if (!scene) return
    const { t, geo } = printed(), all = { ...shapes(christmas), ...geo }, plain = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), print = new THREE.MeshLambertMaterial({ map: t })
    // Only the white parts take the colour of the copy: the pot, not the leaves.
    const tint = (s: { vertexShader: string }) => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', 'vColor = vec4(color.rgb, 1.0);\n#ifdef USE_INSTANCING_COLOR\nif (min(color.r, min(color.g, color.b)) > 0.995) vColor.rgb = instanceColor.rgb;\n#endif') }
    // Things right in front of the camera disappear, and parasols fold away when they are between the camera and you.
    const shy = (s: { vertexShader: string; uniforms: Record<string, unknown> }, gap: string) => {
      s.uniforms.you = this.you
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 you;').replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec2 at = instanceMatrix[3].xz, eye = cameraPosition.xz, way = you - eye; ${gap} }`)
    }
    plain.onBeforeCompile = s => { tint(s); shy(s, 'transformed *= smoothstep(0.75, 1.0, distance(at, eye));') }
    print.onBeforeCompile = s => shy(s, 'transformed *= smoothstep(0.9, 1.2, distance(at, eye)) + 0.0;')
    const cloth = plain.clone()
    cloth.onBeforeCompile = s => { tint(s); shy(s, 'float t = clamp(dot(at - eye, way) / max(dot(way, way), 0.01), 0.0, 1.0); transformed.xz *= smoothstep(1.35, 1.75, distance(at, eye + way * t));') }
    for (const k of Object.keys(TRAITS) as Kind[]) this.copies[k] = new Copies(scene, all[k]!, k === 'parasol' ? cloth : TRAITS[k].printed ? print : plain, TRAITS[k].max)
  }
  private place(city: City, walks: Sidewalks, cars: Vec[], avoid: [number, number, number][], tables: { x: number; z: number; a: number }[]) {
    const r = seeded(88), more = seeded(89), two = () => (more() < 0.3 ? 'motorbike' : 'scooter'), { net, world } = this
    // Where people walk, in small squares
    const W = 6, lines = new Map<string, [number, number, number, number][]>()
    walks.points.forEach((p, i) => { for (const l of p.to) { if (l.n < i) continue; const q = walks.points[l.n], n = Math.max(1, Math.ceil(l.d / 3)), seen = new Set<string>(); for (let k = 0; k <= n; k++) { const key = `${Math.floor((p.x + ((q.x - p.x) * k) / n) / W)},${Math.floor((p.z + ((q.z - p.z) * k) / n) / W)}`; if (seen.has(key)) continue; seen.add(key); const list = lines.get(key); if (list) list.push([p.x, p.z, q.x, q.z]); else lines.set(key, [[p.x, p.z, q.x, q.z]]) } } })
    const walked = (x: number, z: number, gap: number) => {
      const cx = Math.floor(x / W), cz = Math.floor(z / W)
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [ax, az, bx, bz] of lines.get(`${cx + a},${cz + b}`) ?? []) {
        const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
        if (Math.hypot(x - ax - dx * t, z - az - dz * t) < gap) return true
      }
      return false
    }
    const keep = new Map<string, [number, number, number][]>(), mark = (x: number, z: number, d: number) => { const k = `${Math.floor(x / 10)},${Math.floor(z / 10)}`, l = keep.get(k); if (l) l.push([x, z, d]); else keep.set(k, [[x, z, d]]) }
    for (const c of cars) mark(c.x, c.z, 2.7)
    for (const [x, z, d] of avoid) mark(x, z, d)
    const kept = (x: number, z: number, size: number) => { const cx = Math.floor(x / 10), cz = Math.floor(z / 10); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [px, pz, d] of keep.get(`${cx + a},${cz + b}`) ?? []) if (Math.hypot(px - x, pz - z) < d + size) return true; return false }
    // Nothing stands on tram tracks, fields and car parks.
    const bare = new Map<string, number[][][]>()
    for (const s of city.surfaces) {
      if (s.k !== 'tram' && s.k !== 'field' && s.k !== 'lot') continue
      const xs = s.r[0].filter((_, i) => i % 2 === 0), zs = s.r[0].filter((_, i) => i % 2)
      for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.floor(Math.max(...xs) / CELL); i++) for (let j = Math.floor(Math.min(...zs) / CELL); j <= Math.floor(Math.max(...zs) / CELL); j++) { const k = `${i},${j}`, l = bare.get(k); if (l) l.push(s.r); else bare.set(k, [s.r]) }
    }
    const isBare = (x: number, z: number) => (bare.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []).some(rings => {
      let inside = false
      for (const q of rings) for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) if (q[i + 1] > z !== q[j + 1] > z && x < ((q[j] - q[i]) * (z - q[i + 1])) / (q[j + 1] - q[i + 1]) + q[i]) inside = !inside
      return inside
    })
    /** Posters are thin. While the streets are being filled they count as a square, so that nothing else stands too close. */
    const posters: [number, number, number][] = [], free = (x: number, z: number, size: number) => world.isFree(x, z, size) && !posters.some(([px, pz]) => {
      const u = Math.abs(x - px), v = Math.abs(z - pz), q = 0.4
      return u < 2 && v < 2 && (u < q && v < q ? q - Math.max(u, v) : Math.hypot(Math.max(0, u - q), Math.max(0, v - q))) < size
    })
    // A place behind a wall is far enough from the wall too, so it has to be asked separately.
    const inside = indoors(city)
    /** Does a wall go through it? */
    const cutBy = (kind: Kind, x: number, z: number, a: number) => {
      const size = LONG[kind]
      if (!size) return false
      const [l, m, b, f] = size, at = (u: number, v: number): Vec => ({ x: x + u * Math.cos(a) + v * Math.sin(a), z: z - u * Math.sin(a) + v * Math.cos(a) })
      const [p, q, s, t] = [at(l, b), at(m, b), at(m, f), at(l, f)]
      return [[p, q], [q, s], [s, t], [t, p], [p, s], [q, t]].some(([v, w]) => world.clear(v, w, 0.4) < 1)
    }
    const stands = (kind: Kind, x: number, z: number, a: number) => !inside(x, z) && !cutBy(kind, x, z, a)
    let below = true // first the tables below the awnings, then everything else
    /** gap: distance to the line where people walk. */
    const fits = (x: number, z: number, size: number, gap: number) => free(x, z, size) && !net.onRoad(x, z, size * 0.8) && !walked(x, z, gap) && !kept(x, z, size) && !world.onBridge(x, z) && !isBare(x, z) && !isBare(x + size, z) && !isBare(x - size, z) && !isBare(x, z + size) && !isBare(x, z - size)
    const put = (kind: Kind, x: number, z: number, a: number, c: string | null = null, own = true) => {
      const key = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`, item: Item = { kind, x, z, a, c: c ? new THREE.Color(c) : null, fly: null }, l = this.cells.get(key)
      if (inGarden(x, z) || (!below && (onGlorieta(x, z) || furnished(x, z) || onAvenue(x, z))) || ((kind === 'bench' || kind === 'planter') && ownBenches(x, z))) return item // these places have their own furniture
      if (!stands(kind, x, z, a)) return item
      if (l) l.push(item); else this.cells.set(key, [item])
      this.count++
      if (own) mark(x, z, TRAITS[kind].size)
      if (kind.startsWith('poster')) posters.push([x, z, a])
      else if (TRAITS[kind].solid) world.addPost(x, z, TRAITS[kind].size * 0.8)
      return item
    }
    const pick = <T,>(l: T[]) => l[Math.floor(r() * l.length)]

    // Under the awnings of the squares around the Cathedral
    for (const t of tables) {
      if (!free(t.x, t.z, 0.7)) continue
      const table = put('table', t.x, t.z, t.a), seat = CHAIRS[Math.floor(Math.abs(t.x) / 9) % 3], n = more() < 0.4 ? 4 : 3, turn = t.a + more() * 0.4
      for (let m = 0; m < n; m++) { const a = turn + (m * 6.2832) / n; put('chair', t.x + Math.sin(a) * 0.72, t.z + Math.cos(a) * 0.72, a + Math.PI + (more() - 0.5) * 0.4, seat, false).table = table }
    }
    below = false
    // In front of the shops: terraces, goods, menus and plants
    for (const b of city.buildings) {
      if (b.s < 0) continue
      let e = 0
      for (const q of b.r) for (let i = 0; i < q.length; i += 2) {
        const ids = b.shops?.[e], kind = b.e[e++], j = (i + 2) % q.length, len = Math.hypot(q[j] - q[i], q[j + 1] - q[i + 1])
        if (kind !== -1 || len < 2) continue
        const front = frontOf(b, i), units = Math.max(1, Math.round(len / 4.4)), dx = (q[j] - q[i]) / len, dz = (q[j + 1] - q[i + 1]) / len, nx = -dz, nz = dx, out = Math.atan2(nx, nz)
        const spot = (along: number, o: number): [number, number] => [q[i] + dx * along + nx * o, q[i + 1] + dz * along + nz * o]
        for (let k = 0; k < units; k++) {
          const wide = len / units, mid = (k + 0.5) * wide
          if (front === 10 || front === 12) { if (front === 10 && r() < 0.16) { const [x, z] = spot(mid - wide * 0.28, 0.42); if (fits(x, z, 0.32, 0.55)) put('tree', x, z, r() * 6, pick(POTS)) } continue } // front doors and garages
          if (!ids) continue
          const shop = kindOf(ids[k])
          if (hasTables(shop, front)) {
            const c = PARASOLS[(b.s + k) % 5], seat = CHAIRS[(b.s >> 2) % 4]
            for (const row of [1.55, 3.9]) for (const s of wide > 3.6 ? [-1, 1] : [0]) {
              const [x, z] = spot(mid + s * wide * 0.25, row)
              if (!fits(x, z, 0.95, 1.25) || net.onStreet(x, z, -1.6)) continue
              const table = put('table', x, z, r() * 6)
              if (row > 3 || s >= 0) put('parasol', x, z, r() * 6, c, false)
              const turn = r() * 6, hidden = inside(x, z) // no chairs without their table
              for (let m = 0; m < 2 + Math.floor(r() * 2); m++) { const a = turn + m * 2.09, X = x + Math.sin(a) * 0.68, Z = z + Math.cos(a) * 0.68; if (!free(X, Z, 0.25)) continue; const facing = a + Math.PI + (r() - 0.5) * 0.5; if (!hidden) put('chair', X, Z, facing, seat, false).table = table }
            }
            if (r() < 0.6) { const [x, z] = spot(mid - wide * 0.42, 1); if (fits(x, z, 0.35, 0.6)) put('board', x, z, out + (r() - 0.5) * 0.7) }
          } else if (shop === 1 || shop === 6) { const [x, z] = spot(mid - wide * 0.14, 0.62); if (fits(x, z, 0.5, 0.95)) put(shop === 1 ? 'crates' : 'pots', x, z, out) }
          else if (r() < 0.2) { const [x, z] = spot(mid + wide * 0.44, 0.42); if (fits(x, z, 0.3, 0.55)) put('tree', x, z, r() * 6, pick(POTS)) }
        }
      }
    }
    // Along the kerbs of the streets for cars
    for (const o of city.roads) {
      if (!o.c || o.w < 3) continue
      for (const s of [-1, 1]) {
        let next = 5 + r() * 8
        for (let i = 0; i + 3 < o.p.length; i += 2) {
          const [ax, az, bx, bz] = o.p.slice(i, i + 4), len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len
          for (; next < len; next += 7 + r() * 9) {
            const at = (d: number, off: number): [number, number] => [ax + dx * (next + d) - dz * (o.w / 2 + off) * s, az + dz * (next + d) + dx * (o.w / 2 + off) * s], road = Math.atan2(dz * s, -dx * s) // looks at the street
            const [hx, hz] = at(0, 0.3), [fx, fz] = at(0, 16), town = world.clear({ x: hx, z: hz }, { x: fx, z: fz }, 2.5) < 1 // houses on this side?
            const luck = r(), small = o.w < 5
            if (!town && r() < 0.6) continue
            if (luck < 0.2) { const [x, z] = at(0, 0.42); if (fits(x, z, 0.24, 0.42)) put('bin', x, z, road) }
            else if (luck < 0.36) { const [x, z] = at(0, 0.5); if (fits(x, z, 0.4, 0.55)) put('planter', x, z, road, pick(POTS)) }
            else if (luck < 0.5) { for (const off of [2.5, 3.4, 0.55]) { const [x, z] = at(0, off); if (!fits(x, z, 0.75, off < 1 ? 0.6 : 0.8)) continue; put('bench', x, z, road + (off > 1 ? 0 : Math.PI)); break } }
            else if (luck < 0.62 && town) {
              const n = 1 + Math.floor(r() * r() * 5), along = Math.atan2(dx * s, dz * s)
              for (let k = 0; k < n; k++) { // side by side, or one behind the other along the kerb where a wall is too close
                const [x, z] = at(k * 0.95, 1.15), [X, Z] = at(k * 2, 0.5)
                const square = fits(x, z, 0.42, 0.62) && free(...at(k * 0.95, 1.8), 0.3) && !net.onRoad(...at(k * 0.95, 0.3), 0)
                if (!square && !fits(X, Z, 0.4, 0.55)) continue
                const kind = two(), colour = pick(SCOOTERS)
                if (square && stands(kind, x, z, road + 0.25)) put(kind, x, z, road + 0.25, colour)
                else if (fits(X, Z, 0.4, 0.55)) put(kind, X, Z, along, colour)
              }
              // Sometimes an electric scooter stands next to them.
              if (more() < 0.4) {
                const places = [-0.95, n * 0.95 + 0.1, -1.6].filter(d => !net.onRoad(...at(d, 0.3), 0))
                const spot = [...places.map(d => [...at(d, 1), road + 0.4]), ...places.map(d => [...at(d, 0.45), along])].find(([x, z, a]) => fits(x, z, 0.3, 0.55) && stands('kick', x, z, a))
                if (spot) put('kick', spot[0], spot[1], spot[2], SCOOTERS[Math.floor(more() * SCOOTERS.length)])
              }
            }
            else if (luck < 0.7 && !small && town) { const first = Math.floor(r() * 4); for (let k = 0; k < 3; k++) { const [x, z] = at(k * 1.6, 0.85); if (fits(x, z, 0.75, 0.95)) put('container', x, z, road, WASTE[(first + k) % 4]) } }
            else if (luck < 0.79 && !small) {
              const [x, z] = at(0, 0.6)
              if (!fits(x, z, 0.55, 0.6)) continue
              const k = (['poster1', 'poster3', 'poster0', 'poster4', 'poster5', 'poster2'] as const)[Math.floor(r() * 6)]
              // The centre fits, but the 1.1 m panel can still cut across a pavement.
              // Try turning it along the kerb. Keep the tested position for the mesh and rail.
              const facing = [road + Math.PI / 2, road].find(a => [-0.55, 0.55].every(d =>
                !walked(x + d * Math.cos(a), z - d * Math.sin(a), 0.51)))
              if (facing !== undefined) put(k, x, z, facing)
            }
            else if (luck < 0.88) { const [x, z] = at(0, 0.35); if (fits(x, z, 0.12, 0.35)) put(small ? 'speed' : r() < 0.6 ? 'parking' : 'speed', x, z, Math.atan2(-dx * s, -dz * s)) }
          }
          next -= len
        }
      }
    }
    // At the wrong end of a one-way street
    for (const o of city.roads) {
      if (!o.c || !o.o || o.p.length < 4 || r() > 0.5) continue
      const p = o.o === 1 ? o.p.slice(-4) : [o.p[2], o.p[3], o.p[0], o.p[1]], len = Math.hypot(p[2] - p[0], p[3] - p[1])
      if (len < 9) continue
      const dx = (p[2] - p[0]) / len, dz = (p[3] - p[1]) / len, x = p[2] - dx * 6 - dz * (o.w / 2 + 0.35), z = p[3] - dz * 6 + dx * (o.w / 2 + 0.35)
      if (fits(x, z, 0.12, 0.35)) put('noentry', x, z, Math.atan2(dx, dz))
    }
    for (const l of this.cells.values()) for (const o of l) if (o.kind.startsWith('poster')) world.addRail([o.x - Math.cos(o.a) * 0.5, o.z + Math.sin(o.a) * 0.5, o.x + Math.cos(o.a) * 0.5, o.z - Math.sin(o.a) * 0.5], 2.6) // you get past its ends
    // You can read the name of every shop: a parasol that hides it from all sides goes, its table stays.
    if (city.signs) {
      const near = this.near.bind(this), gone = inTheWay(city.signs.all, function* (x, z) { for (const o of near(x, z, 5)) if (o.kind === 'parasol') yield o }, world)
      for (const l of this.cells.values()) for (let i = l.length - 1; i >= 0; i--) if (gone.has(l[i])) { l.splice(i, 1); this.count-- }
    }
    // A poster can come to stand beside a bike that was there first.
    for (const l of this.cells.values()) for (let i = l.length - 1; i >= 0; i--) if (cutBy(l[i].kind, l[i].x, l[i].z, l[i].a)) { l.splice(i, 1); this.count-- }
  }

  private *near(x: number, z: number, reach: number) {
    for (let i = Math.floor((x - reach) / CELL); i <= Math.floor((x + reach) / CELL); i++) for (let j = Math.floor((z - reach) / CELL); j <= Math.floor((z + reach) / CELL); j++) yield* this.cells.get(`${i},${j}`) ?? []
  }
  /** The nearest scooter or motorcycle that you can take. */
  bike(me: Vec, reach = 1.9): Item | null {
    let best: Item | null = null
    for (const o of this.near(me.x, me.z, reach)) {
      if ((o.kind !== 'scooter' && o.kind !== 'motorbike' && o.kind !== 'kick') || (o.fly && !o.fly.still)) continue
      const d = Math.hypot((o.fly?.x ?? o.x) - me.x, (o.fly?.z ?? o.z) - me.z)
      if (d < reach) { reach = d; best = o }
    }
    return best
  }
  /** Takes something away for good. */
  remove(o: Item) {
    for (const l of this.cells.values()) { const i = l.indexOf(o); if (i >= 0) { l.splice(i, 1); break } }
    this.flying = this.flying.filter(f => f !== o)
    this.at = null
  }
  /** All chairs with a table, and the benches. */
  seats() { return [...this.cells.values()].flatMap(l => l.filter(o => o.table || o.kind === 'bench')) }
  /** Low graphics show less of it. */
  quality(high: boolean) { this.reach = high ? REACH : 55; this.at = null }

  /** Where you stood a moment ago. */
  private was = { x: 0, z: 0 }
  /** One fixed step. Returns how hard the car hit something, for the sound. */
  step(dt: number, me: Vec | null, car: Vehicle | null) {
    let bang = 0
    if (me) for (const o of this.near(me.x, me.z, 1.2)) { // you walk around things
      if (o.fly || TRAITS[o.kind].solid) continue
      const dx = me.x - o.x, dz = me.z - o.z, d = Math.hypot(dx, dz), min = TRAITS[o.kind].size + 0.28
      if (d < min && d > 1e-4) { const x = me.x + (dx / d) * (min - d), z = me.z + (dz / d) * (min - d); if (this.world.isFree(x, z, 0.3)) { me.x = x; me.z = z; continue }
        if (Math.hypot(me.x - this.was.x, me.z - this.was.z) < 0.6 && Math.hypot(this.was.x - o.x, this.was.z - o.z) >= d) { me.x = this.was.x; me.z = this.was.z } } // it stands against a wall: stop
    }
    if (me) this.was = { x: me.x, z: me.z }
    if (car && car.y === 0) {
      const v = Math.hypot(car.vx, car.vz)
      if (v > 0.6) for (const o of this.near(car.x, car.z, 3.2)) {
        if ((o.fly && !o.fly.still) || TRAITS[o.kind].solid) continue
        const px = o.fly?.x ?? o.x, pz = o.fly?.z ?? o.z, dx = px - car.x, dz = pz - car.z, sn = Math.sin(car.heading), cs = Math.cos(car.heading), along = dx * sn + dz * cs, side = dx * cs - dz * sn, size = TRAITS[o.kind].size
        if (Math.abs(along) > car.long - 0.1 + size || Math.abs(side) > car.half - 0.03 + size) continue
        const k = 0.75 + Math.random() * 0.5
        o.fly = { x: px, y: o.fly ? o.fly.y : 0, z: pz, vx: car.vx * k + (Math.random() - 0.5) * 2 + cs * Math.sign(side) * 1.2, vz: car.vz * k + (Math.random() - 0.5) * 2 - sn * Math.sign(side) * 1.2, vy: Math.min(6.5, 1.1 + v * 0.2) * (0.7 + Math.random() * 0.6), turn: o.fly?.turn ?? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.a), axis: new THREE.Vector3(Math.random() - 0.5, (Math.random() - 0.5) * 0.4, Math.random() - 0.5).normalize(), spin: Math.min(14, 2 + v * 0.45), still: false }
        if (!this.flying.includes(o)) this.flying.push(o)
        const slow = car.bike && size > 0.35 ? 0.8 : 0.97 // on two wheels you feel it
        car.vx *= slow; car.vz *= slow
        bang = Math.max(bang, Math.min(5, 1 + v * 0.18))
      }
    }
    for (const o of this.flying) {
      const f = o.fly!
      if (f.still) continue
      f.vy -= 9.81 * dt
      f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt
      f.turn.premultiply(new THREE.Quaternion().setFromAxisAngle(f.axis, f.spin * dt))
      const p = { x: f.x, z: f.z }, hit = this.world.push(p, 0.2)
      if (hit.x || hit.z) { f.x = p.x; f.z = p.z; f.vx *= -0.3; f.vz *= -0.3 }
      if (f.y <= 0 && f.vy < 0) {
        f.y = 0
        f.vy = f.vy < -1.6 ? -f.vy * 0.32 : 0
        f.vx *= 0.55; f.vz *= 0.55; f.spin *= 0.5
        if (!f.vy && Math.hypot(f.vx, f.vz) < 0.35) f.still = true
      }
    }
    return bang
  }
  draw(eye: THREE.Vector3, me: Vec) {
    this.you.value.set(me.x, me.z)
    if (!this.at && !this.copies.bin) return
    const busy = this.flying.some(o => !o.fly!.still)
    if (this.flying.length && this.flying.some(o => Math.hypot(o.x - eye.x, o.z - eye.z) > 170 && Math.hypot(o.fly!.x - eye.x, o.fly!.z - eye.z) > 170)) { // someone has tidied up
      this.flying = this.flying.filter(o => { const gone = Math.hypot(o.x - eye.x, o.z - eye.z) > 170 && Math.hypot(o.fly!.x - eye.x, o.fly!.z - eye.z) > 170; if (gone) o.fly = null; return !gone })
      this.at = null
    }
    if (!busy && this.at && Math.hypot(this.at.x - eye.x, this.at.z - eye.z) < 6) return
    this.at = { x: eye.x, z: eye.z }
    const list: { o: Item; d: number }[] = []
    for (const o of this.near(eye.x, eye.z, this.reach)) { const d = Math.hypot(o.x - eye.x, o.z - eye.z); if (d < this.reach) list.push({ o, d }) }
    list.sort((a, b) => a.d - b.d)
    const m = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), white = new THREE.Color('#fff')
    for (const c of Object.values(this.copies)) c.begin()
    for (const { o } of list) {
      const f = o.fly, c = this.copies[o.kind]!
      // Lying things rest on their side, so they are lifted by their half width.
      if (f) c.add(m.compose(p.set(f.x, f.y + (1 - Math.abs(new THREE.Vector3(0, 1, 0).applyQuaternion(f.turn).y)) * TRAITS[o.kind].low, f.z), f.turn, one), o.c ?? white)
      else c.add(m.makeRotationY(o.a).setPosition(o.x, 0, o.z), o.c ?? white)
    }
    for (const c of Object.values(this.copies)) c.end()
  }
}
