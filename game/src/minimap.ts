import type { City } from './city'
import { arrow, badge, drawRoute, pin, type Sight } from './bigmap'
import { MapSheets } from './mapSheets'
import type { Vec } from './collision'
import type { Food } from './food'
import type { Route } from './navigation'
import type { Vehicle } from './vehicle'

/** A turning window onto the map. */
export class Minimap {
  readonly sheets: MapSheets
  private g: CanvasRenderingContext2D
  constructor(private view: HTMLCanvasElement, city: City, private sights: Sight[], private food: Food) {
    this.sheets = new MapSheets(city)
    this.g = view.getContext('2d')!
  }

  draw(x: number, z: number, yaw: number, heading: number, cars: Vehicle[], goal: Vec | null, route: Route | null) {
    const g = this.g, s = this.view.width, k = 1.2, r = (s / k) * 0.71
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.fillStyle = '#c9b48d'
    g.fillRect(0, 0, s, s)
    g.translate(s / 2, s / 2)
    g.rotate(yaw + Math.PI) // the direction you look at is up
    g.save()
    g.scale(k, k)
    g.translate(-x, -z)
    this.sheets.draw(g, x - r, z - r, x + r, z + r, k)
    g.restore()
    if (route && goal) drawRoute(g, route, goal, (px, pz) => [(px - x) * k, (pz - z) * k], 5)
    g.fillStyle = '#2f5d8a'
    for (const c of cars) {
      const dx = (c.x - x) * k, dz = (c.z - z) * k
      if ((dx || dz) && dx * dx + dz * dz < (s * s) / 4) { g.fillStyle = c.kind === 5 ? '#1d4fff' : c.kind === 4 ? '#e0a526' : '#5f7f9c'; g.beginPath(); g.arc(dx, dz, c.kind === 5 ? 5 : 3, 0, 7); g.fill() }
    }
    for (const e of this.food.around({ x, z }, s / 2 / k)) { g.fillStyle = '#fff'; g.beginPath(); g.arc((e.x - x) * k, (e.z - z) * k, 4.2, 0, 7); g.fill(); g.fillStyle = '#f08a1d'; g.beginPath(); g.arc((e.x - x) * k, (e.z - z) * k, 3, 0, 7); g.fill() } // places to eat
    for (const p of this.sights) { // upright, however the map turns
      const dx = (p.x - x) * k, dz = (p.z - z) * k
      if (dx * dx + dz * dz > (s * s) / 2) continue
      g.save(); g.translate(dx, dz); g.rotate(-yaw - Math.PI); badge(g, 0, 0, 11, p.got); g.restore()
    }
    if (goal) { // keep the destination visible at the rim
      const dx = (goal.x - x) * k, dz = (goal.z - z) * k, f = Math.min(1, (s / 2 - 12) / (Math.hypot(dx, dz) || 1))
      pin(g, dx * f, dz * f, 1.1)
    }
    arrow(g, 0, 0, heading, 1)
  }
}

export function streetAt(city: City, x: number, z: number) {
  let best = 14, name = ''
  for (const r of city.roads) {
    if (!r.n) continue
    for (let i = 0; i + 3 < r.p.length; i += 2) {
      const ax = r.p[i], az = r.p[i + 1], dx = r.p[i + 2] - ax, dz = r.p[i + 3] - az
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
      const d = Math.hypot(x - ax - dx * t, z - az - dz * t) - r.w / 2
      if (d < best) { best = d; name = r.n }
    }
  }
  return name
}
