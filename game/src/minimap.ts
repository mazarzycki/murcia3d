import type { City } from './city'
import { arrow, drawRoute, pin } from './bigmap'
import type { Vec } from './collision'
import type { Route } from './navigation'
import type { Vehicle } from './vehicle'

/** Draws the whole map once, then shows a turning window onto it. */
export class Minimap {
  readonly map = document.createElement('canvas')
  private g: CanvasRenderingContext2D
  /** The part of the world on the picture, with its surroundings. */
  readonly area: City['bounds']
  private k = 1.8 // map pixels per metre
  constructor(private view: HTMLCanvasElement, city: City) {
    this.area = city.outer.bounds
    const [x0, z0, x1, z1] = this.area, k = this.k
    this.map.width = (x1 - x0) * k
    this.map.height = (z1 - z0) * k
    const g = this.map.getContext('2d')!
    g.setTransform(k, 0, 0, k, -x0 * k, -z0 * k)
    const fill = (rings: number[][], c: string) => {
      g.fillStyle = c
      g.beginPath()
      for (const r of rings) {
        g.moveTo(r[0], r[1])
        for (let i = 2; i < r.length; i += 2) g.lineTo(r[i], r[i + 1])
        g.closePath()
      }
      g.fill('evenodd')
    }
    const colours = { pave: '#dccbab', path: '#efe0c2', park: '#9dbb6c', road: '#fffaf0', water: '#6fb0b5' }
    for (const s of city.outer.surfaces) fill(s.r, colours[s.k])
    for (const b of city.outer.buildings) fill(b.r, '#b98f6c')
    g.fillStyle = 'rgba(201,180,141,.5)' // the surroundings are paler: you cannot go there
    g.fillRect(x0, z0, x1 - x0, z1 - z0)
    for (const s of city.surfaces) fill(s.r, colours[s.k])
    for (const b of city.buildings) fill(b.r, '#b98f6c')
    this.g = view.getContext('2d')!
  }

  draw(x: number, z: number, yaw: number, heading: number, cars: Vehicle[], goal: Vec | null, route: Route | null) {
    const g = this.g, s = this.view.width, [x0, z0, x1, z1] = this.area, k = 1.2
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.fillStyle = '#c9b48d'
    g.fillRect(0, 0, s, s)
    g.translate(s / 2, s / 2)
    g.rotate(yaw + Math.PI) // the direction you look at is up
    g.drawImage(this.map, -(x - x0) * k, -(z - z0) * k, (x1 - x0) * k, (z1 - z0) * k)
    if (route && goal) drawRoute(g, route, goal, (px, pz) => [(px - x) * k, (pz - z) * k], 5)
    g.fillStyle = '#2f5d8a'
    for (const c of cars) {
      const dx = (c.x - x) * k, dz = (c.z - z) * k
      if ((dx || dz) && dx * dx + dz * dz < (s * s) / 4) { g.fillStyle = c.kind === 5 ? '#1d4fff' : c.kind === 4 ? '#e0a526' : '#5f7f9c'; g.beginPath(); g.arc(dx, dz, c.kind === 5 ? 5 : 3, 0, 7); g.fill() }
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
