import type { City, Ring } from './city'

const SHEET = 400, FINE = 1.8, ROUGH = 0.35, KEEP = 26 // metres per sheet, pixels per metre, sheets in memory
const COLOURS = { pave: '#dccbab', path: '#efe0c2', park: '#9dbb6c', road: '#fffaf0', water: '#6fb0b5', lot: '#e9e2d6', tram: '#a9bf83', field: '#d3bf8c', slab: '#d9d6d0', pool: '#6fb0b5' }
type Shape = { r: Ring[]; c: string }

/** The drawn map: a rough picture of everything, and sharp sheets that are drawn when they are needed. */
export class MapSheets {
  private rough = document.createElement('canvas')
  private sheets = new Map<string, HTMLCanvasElement>()
  private index = new Map<string, { far: Shape[]; near: Shape[] }>()
  private extra: { line: number[]; c: string; w: number }[]
  constructor(private city: City) {
    for (const key of ['far', 'near'] as const) {
      const from = key === 'far' ? city.outer : city
      for (const s of from.surfaces) this.file(key, { r: s.r, c: COLOURS[s.k] })
      if (key === 'near' && city.hill) { for (const r of city.hill.low) this.file(key, { r: [r], c: '#c6b07f' }); for (const r of city.hill.high) this.file(key, { r: [r], c: '#b2986c' }) }
      for (const b of from.buildings) this.file(key, { r: b.r, c: b.s !== -2 ? '#b98f6c' : b.h < 2 ? '#cfb27f' : '#b5483a' })
    }
    this.extra = [...city.motorway.map(line => ({ line, c: '#e39a5a', w: 11 })), ...city.tram.map(line => ({ line, c: '#3f9b4f', w: 1.6 })), ...(city.hill?.paths ?? []).map(q => ({ line: q.p, c: '#f1e4c8', w: q.w }))]
    const [x0, z0, x1, z1] = city.outer.bounds
    this.rough.width = (x1 - x0) * ROUGH
    this.rough.height = (z1 - z0) * ROUGH
    const all = [...this.index.values()]
    this.paint(this.rough, x0, z0, ROUGH, new Set(all.flatMap(s => s.far)), new Set(all.flatMap(s => s.near)))
  }
  private file(key: 'far' | 'near', s: Shape) {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
    const r = s.r[0]
    for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]) }
    for (let i = Math.floor(x0 / SHEET); i <= Math.floor(x1 / SHEET); i++) for (let j = Math.floor(z0 / SHEET); j <= Math.floor(z1 / SHEET); j++) {
      const id = `${i},${j}`
      let l = this.index.get(id)
      if (!l) this.index.set(id, (l = { far: [], near: [] }))
      l[key].push(s)
    }
  }
  private paint(to: HTMLCanvasElement, x0: number, z0: number, k: number, far: Iterable<Shape>, near: Iterable<Shape>) {
    const g = to.getContext('2d')!
    g.setTransform(k, 0, 0, k, -x0 * k, -z0 * k)
    const fill = (s: Shape) => {
      g.fillStyle = s.c
      g.beginPath()
      for (const r of s.r) { g.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) g.lineTo(r[i], r[i + 1]); g.closePath() }
      g.fill('evenodd')
    }
    const lines = (l: typeof this.extra) => { for (const e of l) { g.strokeStyle = e.c; g.lineWidth = Math.max(e.w, 1 / k); g.beginPath(); for (let i = 0; i < e.line.length; i += 2) g.lineTo(e.line[i], e.line[i + 1]); g.stroke() } }
    lines(this.extra.filter(e => e.w > 5))
    for (const s of far) fill(s)
    g.fillStyle = 'rgba(201,180,141,.5)' // the surroundings are paler: you cannot go there
    g.fillRect(x0, z0, to.width / k, to.height / k)
    for (const s of near) fill(s)
    lines(this.extra.filter(e => e.w < 5))
  }
  /** Draws the part from (x0, z0) to (x1, z1). The canvas has to be set up in metres. sharp: pixels per metre on the screen. */
  draw(g: CanvasRenderingContext2D, x0: number, z0: number, x1: number, z1: number, sharp: number, fresh = 1) {
    const [ax, az, bx, bz] = this.city.outer.bounds
    g.drawImage(this.rough, ax, az, bx - ax, bz - az)
    if (sharp < 0.6) return
    for (let i = Math.floor(x0 / SHEET); i <= Math.floor(x1 / SHEET); i++) for (let j = Math.floor(z0 / SHEET); j <= Math.floor(z1 / SHEET); j++) {
      const id = `${i},${j}`, shapes = this.index.get(id)
      if (!shapes) continue
      let s = this.sheets.get(id)
      if (!s) {
        if (fresh-- <= 0) continue // the rough picture is there until the next frame
        const old = this.sheets.size >= KEEP ? this.sheets.keys().next().value! : ''
        s = this.sheets.get(old) ?? document.createElement('canvas')
        this.sheets.delete(old)
        s.width = s.height = SHEET * FINE
        this.paint(s, i * SHEET, j * SHEET, FINE, shapes.far, shapes.near)
      } else this.sheets.delete(id) // to the end of the list: used last
      this.sheets.set(id, s)
      g.drawImage(s, i * SHEET, j * SHEET, SHEET + 0.3, SHEET + 0.3)
    }
  }
}
