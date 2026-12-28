import type { City, Place } from './city'
import { tr } from './i18n'
import type { Vec } from './collision'
import type { Food } from './food'
import type { Minimap } from './minimap'
import type { Route } from './navigation'
import type { Vehicle } from './vehicle'

/** A sight with a postcard. place: its name in the map data, got: already in the album. */
export interface Sight extends Vec { id: string; place: string; readonly got: boolean }
export interface MapState { me: Vec & { heading: number }; cars: Vehicle[]; goal: Goal | null; route: Route | null }
export interface Goal extends Vec { name: string }

/** The full map: drag to move, pinch or scroll to zoom, tap to choose a destination. */
export class BigMap {
  private g: CanvasRenderingContext2D
  private x = 0
  private z = 0
  private scale = 1 // screen pixels per metre
  private touches = new Map<number, { x: number; y: number }>()
  private moved = 0
  private streets: { n: string; x: number; z: number; a: number; len: number }[]
  open = false
  state: MapState = { me: { x: 0, z: 0, heading: 0 }, cars: [], goal: null, route: null }
  onPick = (_: Goal) => {}

  constructor(private root: HTMLElement, private canvas: HTMLCanvasElement, private city: City, private base: Minimap, private sights: Sight[], private food: Food) {
    this.g = canvas.getContext('2d')!
    // One label per street, on its longest straight piece.
    const best = new Map<string, { n: string; x: number; z: number; a: number; len: number }>()
    for (const r of city.roads) if (r.n) for (let i = 0; i + 3 < r.p.length; i += 2) {
      const [ax, az, bx, bz] = r.p.slice(i, i + 4), len = Math.hypot(bx - ax, bz - az)
      if (len <= (best.get(r.n)?.len ?? 0)) continue
      let a = Math.atan2(bz - az, bx - ax)
      if (Math.abs(a) > Math.PI / 2) a += Math.PI
      best.set(r.n, { n: r.n, x: (ax + bx) / 2, z: (az + bz) / 2, a, len })
    }
    this.streets = [...best.values()].sort((a, b) => b.len - a.len)

    canvas.addEventListener('pointerdown', e => {
      canvas.setPointerCapture(e.pointerId)
      this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
      this.moved = this.touches.size > 1 ? 99 : 0
    })
    canvas.addEventListener('pointermove', e => {
      const p = this.touches.get(e.pointerId)
      if (!p) return
      const other = [...this.touches].find(([id]) => id !== e.pointerId)?.[1]
      const dx = e.clientX - p.x, dy = e.clientY - p.y
      if (other) {
        const before = Math.hypot(p.x - other.x, p.y - other.y), now = Math.hypot(e.clientX - other.x, e.clientY - other.y)
        this.zoom(now / (before || 1), (e.clientX + other.x) / 2, (e.clientY + other.y) / 2)
      }
      this.moved += Math.abs(dx) + Math.abs(dy)
      const share = other ? 0.5 : 1
      this.x -= (dx * share) / this.scale
      this.z -= (dy * share) / this.scale
      p.x = e.clientX; p.y = e.clientY
      this.draw()
    })
    canvas.addEventListener('pointerup', e => {
      if (this.touches.delete(e.pointerId) && !this.touches.size && this.moved < 12) this.pick(e.clientX, e.clientY)
    })
    canvas.addEventListener('pointercancel', e => this.touches.delete(e.pointerId))
    canvas.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY); this.draw() }, { passive: false })
    addEventListener('resize', () => this.open && this.draw())
  }

  show() {
    this.open = true
    this.root.hidden = false
    this.scale = 1.1
    this.x = this.state.me.x
    this.z = this.state.me.z
    this.draw()
  }
  hide() {
    this.open = false
    this.root.hidden = true
    this.touches.clear()
  }
  step(factor: number) { this.zoom(factor, innerWidth / 2, innerHeight / 2); this.draw() }

  private least() {
    const [x0, z0, x1, z1] = this.city.bounds
    return Math.min(innerWidth / (x1 - x0), innerHeight / (z1 - z0))
  }
  private zoom(f: number, sx: number, sy: number) {
    const next = Math.max(this.least(), Math.min(6, this.scale * f)), k = 1 / this.scale - 1 / next
    this.x += (sx - innerWidth / 2) * k
    this.z += (sy - innerHeight / 2) * k
    this.scale = next
  }
  private pick(sx: number, sy: number) {
    const x = this.x + (sx - innerWidth / 2) / this.scale, z = this.z + (sy - innerHeight / 2) / this.scale
    const [x0, z0, x1, z1] = this.city.bounds
    if (x < x0 || x > x1 || z < z0 || z > z1 || !inArea(this.city.area, x, z)) return
    const near = this.shown.map(p => ({ p, d: Math.hypot(p.x - x, p.z - z) * this.scale })).filter(o => o.d < 34).sort((a, b) => a.d - b.d)[0]?.p
    this.onPick(near ? { x: near.x, z: near.z, name: near.shop ? tr(near.n) : near.n } : { x, z, name: '' })
    this.draw()
  }

  private shown: Place[] = []
  draw() {
    const g = this.g, w = innerWidth, h = innerHeight, r = Math.min(devicePixelRatio, 3), s = this.scale
    const [x0, z0, x1, z1] = this.city.bounds
    this.x = Math.max(x0, Math.min(x1, this.x))
    this.z = Math.max(z0, Math.min(z1, this.z))
    if (this.canvas.width !== Math.round(w * r) || this.canvas.height !== Math.round(h * r)) {
      this.canvas.width = Math.round(w * r)
      this.canvas.height = Math.round(h * r)
    }
    const at = (x: number, z: number): [number, number] => [w / 2 + (x - this.x) * s, h / 2 + (z - this.z) * s]
    g.setTransform(r, 0, 0, r, 0, 0)
    g.fillStyle = '#c9b48d'
    g.fillRect(0, 0, w, h)
    g.imageSmoothingQuality = 'high'
    g.save()
    g.translate(w / 2, h / 2)
    g.scale(s, s)
    g.translate(-this.x, -this.z)
    this.base.sheets.draw(g, this.x - w / 2 / s, this.z - h / 2 / s, this.x + w / 2 / s, this.z + h / 2 / s, s, 99)
    g.restore()

    const { me, cars, goal, route } = this.state
    if (route && goal) drawRoute(g, route, goal, at, 6)
    g.fillStyle = '#2f5d8a'
    for (const c of cars) if (c.y === 0) { const [x, y] = at(c.x, c.z); g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill() }

    // Places to eat: orange dots, and their names when you look closely
    const eat = s < 1.6 ? [] : [...this.food.near({ x: this.x, z: this.z }, Math.hypot(w, h) / 2 / s)]
    for (const e of eat) { const [x, y] = at(e.x, e.z); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.fillStyle = '#f08a1d'; g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill() }

    // Labels: the important ones first, each only if there is room.
    const used: [number, number, number, number][] = [[0, 0, w, 72]]
    const fits = (x: number, y: number, hw: number, hh: number) => {
      const b: [number, number, number, number] = [x - hw, y - hh, x + hw, y + hh]
      if (b[2] < 0 || b[0] > w || b[3] < 0 || b[1] > h) return false
      if (used.some(u => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1])) return false
      used.push(b)
      return true
    }
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.lineJoin = 'round'
    this.shown = []
    // Signs of the postcards are always there, small when you look from far away. Your home and Lola come first.
    const R = Math.max(7, Math.min(13, 6 + s * 9)), first = this.city.places.filter(p => p.k < 1 && p.shop || p.n === 'Lola' && s >= 0.4)
    const signs = this.sights.map(p => ({ p, at: at(p.x, p.z) })).filter(({ at: [x, y] }) => x > -R && x < w + R && y > 72 - R && y < h + R)
    const mark = (p: Place) => {
      const [x, y] = at(p.x, p.z), name = p.shop ? tr(p.n) : p.n, text = name.length > 30 ? name.slice(0, 28) + '…' : name
      g.font = `700 ${p.k < 1 ? 16 : 14}px "Rubik Variable",system-ui,sans-serif`
      if (!fits(x, y + 7, g.measureText(text).width / 2 + 5, 17)) return
      this.shown.push(p)
      g.fillStyle = p.shop ? '#1d62a8' : '#b8452b'
      g.beginPath(); g.arc(x, y - 3, p.k < 1 ? 6 : 4.5, 0, 7); g.fill()
      label(g, text, x, y + 13, p.shop ? '#123f6e' : '#6d2415')
    }
    first.forEach(mark)
    for (const { p, at: [x, y] } of signs) { this.shown.push({ n: p.id, x: p.x, z: p.z, k: 1, shop: true }); used.push([x - R - 2, y - R - 2, x + R + 2, y + R + 2]) }
    if (s >= 0.7) for (const { p, at: [x, y] } of signs) {
      g.font = '700 14px "Rubik Variable",system-ui,sans-serif'
      const text = tr(p.id), half = g.measureText(text).width / 2 + 4, side = [R + 12, -R - 12].find(d => fits(x, y + d, half, 9))
      if (side) label(g, text, x, y + side, p.got ? '#74500a' : '#123272')
    }
    for (const p of this.city.places) {
      if (first.includes(p) || this.sights.some(q => q.place === p.n)) continue
      if (p.k >= 1 && s < 0.4 || p.k >= 2 && s < 1.6 || p.k >= 4 && s < 2.6) continue
      mark(p)
    }
    if (s > 1.5) for (const t of this.streets) {
      g.font = '600 13px "Rubik Variable",system-ui,sans-serif'
      const half = g.measureText(t.n).width / 2
      if (half * 2 > t.len * s * 1.5) continue
      const [x, y] = at(t.x, t.z), c = Math.abs(Math.cos(t.a)), n = Math.abs(Math.sin(t.a))
      if (!fits(x, y, half * c + 8 * n, half * n + 8 * c)) continue
      g.save()
      g.translate(x, y)
      g.rotate(t.a)
      label(g, t.n, 0, 0, '#4b4038')
      g.restore()
    }
    if (s >= 3) for (const e of eat) {
      const [x, y] = at(e.x, e.z); g.font = '600 12px "Rubik Variable",system-ui,sans-serif'
      if (!fits(x, y + 14, g.measureText(e.name).width / 2 + 3, 8)) continue
      this.shown.push({ n: e.name, x: e.x, z: e.z, k: 5 }); label(g, e.name, x, y + 14, '#a4520a')
    }
    for (const { p, at: [x, y] } of signs) badge(g, x, y, R, p.got)
    if (goal) {
      const [x, y] = at(goal.x, goal.z)
      if (signs.some(({ p }) => Math.hypot(p.x - goal.x, p.z - goal.z) < 1)) { g.beginPath(); g.roundRect(x - R - 4, y - R - 4, R * 2 + 8, R * 2 + 8, 9); g.strokeStyle = '#7a2bbf'; g.lineWidth = 4; g.stroke() } else pin(g, x, y, 1.5)
    }
    const [x, y] = at(me.x, me.z)
    arrow(g, x, y, me.heading, 1.5)
  }
}

function inArea(r: number[], x: number, z: number) {
  let inside = false
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) inside = !inside
  return inside
}
function label(g: CanvasRenderingContext2D, text: string, x: number, y: number, colour: string) {
  g.strokeStyle = 'rgba(255,248,232,.92)'
  g.lineWidth = 4
  g.strokeText(text, x, y)
  g.fillStyle = colour
  g.fillText(text, x, y)
}
export function arrow(g: CanvasRenderingContext2D, x: number, y: number, heading: number, size: number) {
  g.save()
  g.translate(x, y)
  g.rotate(-heading)
  g.scale(size, size)
  g.fillStyle = '#b8452b'
  g.strokeStyle = '#fff'
  g.lineWidth = 2
  g.beginPath()
  g.moveTo(0, 11); g.lineTo(7, -7); g.lineTo(0, -3); g.lineTo(-7, -7)
  g.closePath(); g.fill(); g.stroke()
  g.restore()
}
/** The sign of a sight with a postcard: a blue one to discover, a gold one with a tick when it is in the album. */
export function badge(g: CanvasRenderingContext2D, x: number, y: number, R: number, got: boolean) {
  const f = R / 13
  g.save()
  g.translate(x, y)
  g.scale(f, f)
  g.beginPath(); g.roundRect(-14.5, -14.5, 29, 29, 7); g.fillStyle = '#fff'; g.shadowColor = 'rgba(40,25,10,.5)'; g.shadowBlur = 4; g.shadowOffsetY = 1.5; g.fill()
  g.shadowColor = 'transparent'
  g.beginPath(); g.roundRect(-12, -12, 24, 24, 5); g.fillStyle = got ? '#d8981a' : '#1c4694'; g.fill()
  g.fillStyle = g.strokeStyle = '#fff'
  if (got) { g.lineWidth = 3.4; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(-5.5, 0.6); g.lineTo(-1.6, 4.6); g.lineTo(6, -4.6); g.stroke() } else {
    g.beginPath(); g.moveTo(-8.2, -3); g.lineTo(0, -8.6); g.lineTo(8.2, -3); g.fill()
    for (const c of [-5.5, 0, 5.5]) g.fillRect(c - 1.3, -1.6, 2.6, 6.2)
    g.fillRect(-7.7, 5.5, 15.4, 2.5)
  }
  g.restore()
}
export function pin(g: CanvasRenderingContext2D, x: number, y: number, size: number) {
  g.beginPath()
  g.arc(x, y, 6 * size, 0, 7)
  g.fillStyle = '#7a2bbf'
  g.fill()
  g.strokeStyle = '#fff'
  g.lineWidth = 2.5
  g.stroke()
}
export function drawRoute(g: CanvasRenderingContext2D, route: Route, goal: Vec, at: (x: number, z: number) => [number, number], width: number) {
  g.lineJoin = g.lineCap = 'round'
  const line = () => { g.beginPath(); for (const p of route.points) g.lineTo(...at(p.x, p.z)); g.stroke() }
  g.strokeStyle = '#fff'; g.lineWidth = width + 3; line()
  g.strokeStyle = '#7a2bbf'; g.lineWidth = width; line()
  const end = route.points.at(-1)!
  g.setLineDash([2, width * 1.8]) // the last bit on foot
  g.beginPath(); g.moveTo(...at(end.x, end.z)); g.lineTo(...at(goal.x, goal.z)); g.stroke()
  g.setLineDash([])
}
