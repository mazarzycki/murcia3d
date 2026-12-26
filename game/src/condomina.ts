import * as THREE from 'three'
import type { Batch } from './chunk'
import { seeded, type Building, type Ring } from './city'
import { colour, Draw, Row, type P2 } from './granvia'
import { dark, L } from './textures'

/**
 * The land around the stadium Nueva Condomina: the shopping centre with its boat-shaped roof, the large shops beside it, car parks,
 * dry hills and two green ravines. Outlines come from the land registry and the open map, roofs, plants and paving from the official
 * aerial photograph (PNOA), some fronts from the photos of the land registry. The other fronts are only alike. Nothing is copied from the
 * photos, and the names on the shops only say what they sell.
 */
type V3 = [number, number, number]
/** Everything north of this line is dry land instead of orange groves. */
export const DRY = -5250
export const CENTRE = 'Centro Comercial Nueva Condomina'
const MALL = 10.4, SHOPS = 9, PARAPET = 0.8
/** One floor of shop windows in the north of the shopping centre. */
const ARCADE = { x0: -1952, x1: -1802, z: -6290.2, high: 4.1 }

export type Hall = 'mall' | 'north' | 'middle' | 'east' | 'thader'
const PLACES: [Hall, number, number][] = [['mall', -1907, -6116], ['north', -2007, -6549.5], ['middle', -1940, -6549.5], ['east', -1856, -6391]]
/** Which of the halls is this? Most of the city is none of them. */
export function hallOf(b: Pick<Building, 's' | 'r'>): Hall | null {
  const r = b.r[0]
  if (b.s !== -3 || r[1] > -5150 || r[0] > -1700) return null
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
  for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]) }
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2
  if (z > -5490) return x < -1750 && x1 - x0 > 100 ? 'thader' : null
  return PLACES.find(([, px, pz]) => Math.hypot(x - px, z - pz) < 8)?.[0] ?? null
}
/** Is this wall of the shopping centre the one with shops on the street? */
export const arcade = (b: Pick<Building, 's' | 'r'>, i: number) => {
  const r = b.r[0], j = (i + 2) % r.length
  return Math.abs(r[i + 1] - ARCADE.z) < 1 && Math.abs(r[j + 1] - ARCADE.z) < 1 && Math.min(r[i], r[j]) > ARCADE.x0 - 1.5 && Math.abs(r[j] - r[i]) > 50
}

// ---------------------------------------------------------------- helpers

interface Face { from: number; to: number; x: number; z: number; nx: number; nz: number; long: number }
/** The walls of a hall as one closed row, so that all corners meet. Tiny steps in the outline are left out. */
function around(r: Ring) {
  const p: P2[] = []
  for (let i = 0; i < r.length; i += 2) { const l = p[p.length - 1]; if (!l || Math.hypot(r[i] - l[0], r[i + 1] - l[1]) > 1.1) p.push([r[i], r[i + 1]]) }
  while (Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < 1.1) p.pop()
  const n = p.length, path = [p[n - 1], ...p, p[0], p[1]], row = new Row(path, path.map(() => false))
  const faces = p.map((a, i): Face => {
    const b = p[(i + 1) % n], long = Math.hypot(b[0] - a[0], b[1] - a[1])
    return { from: row.at[i + 1], to: row.at[i + 2], x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, nx: -(b[1] - a[1]) / long, nz: (b[0] - a[0]) / long, long }
  })
  return { row, faces }
}
/** Ribbed metal: each rib is two narrow strips that catch the light from different sides. */
function ribs(g: Draw, a: number, b: number, y0: number, y1: number, d: number, c: string, step = 1, deep = 0.12, t = g.body) {
  const n = Math.max(1, Math.round((b - a) / step)), w = (b - a) / n, k = colour(c), i = g.row.wall((a + b) / 2), [nx, nz] = g.row.normal((a + b) / 2, i), l = Math.hypot(1, 0.6)
  for (let q = 0; q < n; q++) for (const s of [0, 1]) {
    const f = a + (q + s / 2) * w, e = f + w / 2, p = g.row.point(f, d + (s ? deep : 0), i), r = g.row.point(e, d + (s ? 0 : deep), i), lean = s ? 0.6 : -0.6, m = [(nx + nz * lean) / l, (nz - nx * lean) / l], at = t.count
    for (const [v, y] of [[p, y0], [r, y0], [r, y1], [p, y1]] as const) t.vert(v[0], y, v[1], m[0], 0, m[1], k, 0.1, 0.1, L.plain, y === y0 && y0 < 1.2 ? 0.86 : 1)
    t.idx.push(at, at + 1, at + 2, at, at + 2, at + 3)
  }
}
/** The wall bends back and becomes the roof. */
function bow(g: Draw, a: number, b: number, y: number, high: number, deep: number, c: string, d = 0) {
  const k = colour(c), i = g.row.wall((a + b) / 2), [nx, nz] = g.row.normal((a + b) / 2, i), N = 7, t = g.body
  const at = (q: number) => { const v = (q / N) * (Math.PI / 2); return { d: d - deep * (1 - Math.cos(v)), y: y + high * Math.sin(v), out: Math.cos(v), up: Math.sin(v) } }
  for (let q = 0; q < N; q++) {
    const n = t.count
    for (const [s, o] of [[a, at(q)], [b, at(q)], [b, at(q + 1)], [a, at(q + 1)]] as const) { const p = g.row.point(s, o.d, i); t.vert(p[0], o.y, p[1], nx * o.out, o.up, nz * o.out, k, 0.1, 0.1, L.plain) }
    t.idx.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
}
/** Panels of slightly different tone, like real metal cladding. */
function cassettes(g: Draw, a: number, b: number, y0: number, y1: number, d: number, c: string, wide: number, high: number, r: () => number) {
  const n = Math.max(1, Math.round((b - a) / wide)), m = Math.max(1, Math.round((y1 - y0) / high)), w = (b - a) / n, h = (y1 - y0) / m
  for (let q = 0; q < n; q++) for (let v = 0; v < m; v++) g.panel(a + q * w, a + (q + 1) * w, y0 + v * h, y0 + (v + 1) * h, d, c, L.plain, g.body, 0.95 + r() * 0.07)
  for (let v = 1; v < m; v++) g.panel(a, b, y0 + v * h - 0.025, y0 + v * h + 0.025, d + 0.015, '#5b5e60', L.plain, g.fine)
  for (let q = 1; q < n; q++) g.panel(a + q * w - 0.02, a + q * w + 0.02, y0, y1, d + 0.015, '#5b5e60', L.plain, g.fine)
}
/** A curved surface through rows of points, seen from above. */
function skin(t: Batch, rows: V3[][], c: string, layer: number = L.plain, down = false) {
  const k = colour(c), base = t.count, w = rows[0].length, A = new THREE.Vector3(), B = new THREE.Vector3()
  rows.forEach((row, i) => row.forEach((p, j) => {
    const u0 = rows[Math.max(0, i - 1)][j], u1 = rows[Math.min(rows.length - 1, i + 1)][j], v0 = row[Math.max(0, j - 1)], v1 = row[Math.min(w - 1, j + 1)]
    A.set(u1[0] - u0[0], u1[1] - u0[1], u1[2] - u0[2]); B.set(v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2])
    A.cross(B)
    if (A.lengthSq() < 1e-9) A.set(0, 1, 0)
    A.normalize()
    if (A.y < 0 !== down) A.negate()
    t.vert(...p, A.x, A.y, A.z, k, 0.1, 0.1, layer)
  }))
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < w; j++) {
    const a = base + i * w + j, q = [a, a + 1, a + w + 1, a + w], p = q.map((_, n) => rows[i + (n > 1 ? 1 : 0)][j + (n === 1 || n === 2 ? 1 : 0)])
    const turn = (p[1][0] - p[0][0] + p[2][0] - p[3][0]) * (p[3][2] - p[0][2] + p[2][2] - p[1][2]) - (p[1][2] - p[0][2] + p[2][2] - p[3][2]) * (p[3][0] - p[0][0] + p[2][0] - p[1][0]) > 0
    if (turn !== down) t.idx.push(q[0], q[2], q[1], q[0], q[3], q[2]); else t.idx.push(q[0], q[1], q[2], q[0], q[2], q[3])
  }
}
/** An upright strip below or above a line. The outside is on the left when you follow the line with x to the right and z downwards. */
function curtain(t: Batch, line: V3[], to: number | ((p: V3) => number), c: string, dim = 1) {
  const k = colour(c)
  for (let i = 0; i + 1 < line.length; i++) {
    const p = line[i], q = line[i + 1], l = Math.hypot(q[0] - p[0], q[2] - p[2])
    if (l < 0.01) continue
    const n = [-(q[2] - p[2]) / l, (q[0] - p[0]) / l], at = t.count, e = (v: V3) => (typeof to === 'number' ? to : to(v)), y = [p[1], q[1], e(q), e(p)], up = y[2] > y[1]
    ;[p, q, q, p].forEach((v, j) => t.vert(v[0], y[j], v[2], n[0], 0, n[1], k, 0.1, 0.1, L.plain, dim))
    if (up) t.idx.push(at, at + 1, at + 2, at, at + 2, at + 3); else t.idx.push(at, at + 2, at + 1, at, at + 3, at + 2)
  }
}
/** A plain box on the roof or the ground. */
function block(t: Batch, x: number, y: number, z: number, w: number, h: number, d: number, c: string, turn = 0) {
  const k = colour(c), cs = Math.cos(turn), sn = Math.sin(turn), p = (u: number, v: number): P2 => [x + u * cs + v * sn, z - u * sn + v * cs], q = [p(-w / 2, d / 2), p(w / 2, d / 2), p(w / 2, -d / 2), p(-w / 2, -d / 2)]
  for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]); t.quad([[a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + h, b[1]], [a[0], y + h, a[1]]], [-(b[1] - a[1]) / l, 0, (b[0] - a[0]) / l], k) }
  t.quad(q.map(([u, v]) => [u, y + h, v]), [0, 1, 0], k)
}
function pole(t: Batch, x: number, z: number, y0: number, y1: number, r0: number, r1: number, c: string, n = 10, dx = 0, dz = 0) {
  const k = colour(c), at = t.count
  for (let j = 0; j <= n; j++) {
    const a = (j / n) * Math.PI * 2, cx = Math.cos(a), cz = Math.sin(a)
    t.vert(x + cx * r0, y0, z + cz * r0, cx, 0, cz, k, 0.1, 0.1, L.plain); t.vert(x + dx + cx * r1, y1, z + dz + cz * r1, cx, 0, cz, k, 0.1, 0.1, L.plain)
    if (j < n) t.idx.push(at + j * 2, at + j * 2 + 1, at + j * 2 + 2, at + j * 2 + 1, at + j * 2 + 3, at + j * 2 + 2)
  }
}
const between = (table: readonly (readonly [number, number])[], v: number) => {
  for (let i = 1; i < table.length; i++) if (v <= table[i][0] || i === table.length - 1) { const [a, p] = table[i - 1], [b, q] = table[i], k = Math.max(0, Math.min(1, (v - a) / (b - a))); return p + (q - p) * k }
  return table[0][1]
}

// ---------------------------------------------------------------- the halls

/** An entrance: glass over two floors in a white frame, and a flat roof in front of it. */
function entrance(g: Draw, s: number, wide: number, high: number, c: string, roof = 4.2) {
  const a = s - wide / 2, b = s + wide / 2, n = Math.round(wide / 2)
  g.box(a - 1, a, 0, high + 1, 0, 1.3, c); g.box(b, b + 1, 0, high + 1, 0, 1.3, c); g.box(a - 1, b + 1, high, high + 1, 0, 1.3, c)
  g.glass(a, b, 0.08, 3.1, 0.12, '#d8dcdd', n); g.panel(a, b, 3.1, 3.75, 0.2, '#e9e9e6')
  g.glass(a, b, 3.75, high, 0.12, '#d8dcdd', Math.round(wide / 3.4))
  g.box(a - 2, b + 2, 3.45, 3.72, 0.3, roof, '#efefec')
  for (const q of [a - 1.6, b + 1.6]) g.column(q, roof - 0.5, 0, 3.45, 0.13, '#e4e5e3', 1)
}

/** pick: where thin things of this place are kept, which are only drawn from nearby. */
export function drawHall(kind: Hall, b: Building, body: Batch, pick: (x: number, z: number) => Batch, rails: Batch) {
  const r = seeded(Math.round(Math.abs(b.r[0][0]))), { row, faces } = around(b.r[0]), at = (x: number, z: number) => { const m = pick(x, z); return new Draw(row, body, m, m, rails, r) }
  if (kind === 'mall') return mall(at, faces, b, r)
  if (kind === 'thader') {
    for (const f of faces) {
      const g = at(f.x, f.z)
      ribs(g, f.from, f.to, 3.6, b.h, 0, '#8d9fac', 1.2)
      g.box(f.from, f.to, b.h - 0.5, b.h + 0.5, 0, 0.22, '#c5ccd0')
      if (f.long > 60) for (let s = f.from + 18; s < f.to - 8; s += 36) { g.box(s - 1.1, s + 1.1, 5, b.h + 2.2, 0.1, 1.9, '#d3d8da'); g.box(s - 1.1, s + 1.1, b.h + 0.5, b.h + 2.2, -5, 1.9, '#d3d8da') } // big air ducts climb over the edge
    }
    return
  }
  const H = SHOPS
  for (const f of faces) {
    const g = at(f.x, f.z), front = f.long > 40 && (kind === 'east' ? f.nx < -0.7 : f.nz > 0.7)
    if (!front) {
      g.panel(f.from, f.to, 0, 0.6, 0.04, '#9b9994'); cassettes(g, f.from, f.to, 0.6, H, 0, '#cfd0cc', 6, 1.4, r); g.box(f.from, f.to, H, H + 0.7, -0.1, 0.12, '#b9bbb8')
      if (f.long > 30) for (let s = f.from + 14; s < f.to - 6; s += 24) { g.panel(s, s + 3.4, 0.1, 3.8, 0.08, '#8d9296'); for (let y = 0.5; y < 3.7; y += 0.34) g.panel(s, s + 3.4, y, y + 0.05, 0.1, '#6b7075', L.plain, g.fine); g.box(s - 0.3, s + 3.7, 3.9, 4.05, 0, 1.6, '#7c8185') }
      continue
    }
    const list = UNITS[kind], w = f.long / list.length
    list.forEach(({ c, wall }, i) => unit(g, f.from + i * w, f.from + (i + 1) * w, H, c, wall, r))
  }
  roofs(at(faces[0].x, faces[0].z), b, kind, H)
}
/** What the large shops sell, from left to right, with their colours. */
const UNITS: Record<'north' | 'middle' | 'east', { text: string; c: string; wall: string; ink?: string }[]> = {
  north: [{ text: 'BRICOLAJE', c: '#d9822b', wall: '#dcdcd8' }, { text: 'MUEBLES', c: '#2f5f8f', wall: '#e6e4de' }],
  middle: [{ text: 'MODA', c: '#3c4044', wall: '#e9e7e1' }, { text: 'ZAPATOS', c: '#8f3a44', wall: '#d8d8d4' }],
  east: [{ text: 'JUGUETES', c: '#b9302f', wall: '#e4e2dc' }, { text: 'DEPORTES', c: '#2d6a94', wall: '#d5d8d8' }, { text: 'HOGAR', c: '#d0a02c', wall: '#e6e4de', ink: '#33302a' }, { text: 'ELECTRO', c: '#a8322e', wall: '#dadad6' }],
}
/** One large shop: a coloured gate that stands above the roof, windows on both sides and a striped wall. */
function unit(g: Draw, a: number, b: number, H: number, c: string, wall: string, r: () => number) {
  const m = (a + b) / 2, G = 7.6, top = H + 1.7
  g.panel(a, b, 0, 0.5, 0.05, '#8f8d88'); cassettes(g, a, b, 0.5, H, 0, wall, 4.2, 1.42, r)
  g.box(a, b, H, H + 0.6, -0.1, 0.16, '#eceae5')
  for (const y of [5.6, 6.6]) for (const [f, e] of [[a + 0.4, m - G], [m + G, b - 0.4]]) g.panel(f, e, y, y + 0.42, 0.04, c)
  for (const [f, e] of [[a + 1.6, m - G - 1.2], [m + G + 1.2, b - 1.6]]) if (e - f > 3) { g.glass(f, e, 0.5, 3.3, 0.1, '#565b5f', Math.max(1, Math.round((e - f) / 3))); g.box(f - 0.25, e + 0.25, 3.3, 3.62, 0, 1.1, c) }
  g.box(m - G, m - G + 1.7, 0, top, 0, 1.7, c); g.box(m + G - 1.7, m + G, 0, top, 0, 1.7, c); g.box(m - G + 1.7, m + G - 1.7, 4.9, top, 0, 1.7, c)
  g.glass(m - G + 1.7, m + G - 1.7, 0.08, 3.2, 0.14, '#c9cdcf', 6); g.panel(m - G + 1.7, m + G - 1.7, 3.2, 3.5, 0.2, '#dfe1e0'); g.glass(m - G + 1.7, m + G - 1.7, 3.5, 4.9, 0.14, '#c9cdcf', 4)
  g.box(b - 0.3, b + 0.3, 0, H + 0.9, 0, 0.34, '#f0eee9')
}

/** Machines, skylights and dark roofing on the halls. */
function roofs(g: Draw, b: Building, kind: Hall, H: number) {
  const r = seeded(4), t = g.body, q = b.r[0]
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
  for (let i = 0; i < q.length; i += 2) { x0 = Math.min(x0, q[i]); x1 = Math.max(x1, q[i]); z0 = Math.min(z0, q[i + 1]); z1 = Math.max(z1, q[i + 1]) }
  for (let x = x0 + 12; x < x1 - 8; x += 17) for (let z = z0 + 12; z < z1 - 10; z += 19) block(t, x, H, z, 1.7, 0.3, 1.7, '#eef0f0')
  for (let i = 0; i < (kind === 'east' ? 5 : 3); i++) block(g.mid, x0 + 10 + r() * (x1 - x0 - 20), H, z0 + 10 + r() * (z1 - z0 - 20), 3.4, 1.7, 2.2, '#d9dbda')
}

// ---------------------------------------------------------------- the shopping centre

/** The long white roof like a boat: distance from its axis along the way from north to south. */
const BOAT = { x: -1877, z0: -6254, z1: -6034, y: 12.1, rise: 5.4, hole: 18, half: [[-6254, 34.5], [-6235, 38.4], [-6210, 41.4], [-6180, 43.3], [-6150, 43.9], [-6120, 43.2], [-6090, 41.2], [-6070, 39], [-6056, 35], [-6046, 28.5], [-6039, 19], [-6035.5, 10], [-6034, 1]] as [number, number][], open: [[-6241, -6168], [-6140, -6060]] }
/** The shorter roof across its northern end. */
const LENS = { x0: -1952.6, x1: -1814, z: -6271.5, y: 12.3, rise: 3.6, half: [[-1952.6, 13.5], [-1945, 17], [-1932, 20], [-1908, 22.3], [-1884, 22.4], [-1860, 21.4], [-1838, 16.5], [-1822, 11.5], [-1814, 9.2]] as [number, number][] }
/** The pointed roof over the western entrance. */
const POINT = { tip: [-1964, -6152] as P2, a: [-1921, -6163.6] as P2, b: [-1921, -6140.6] as P2 }
/** The tall mast with a ring, seen from the motorway. */
export const MAST = { x: -1636, z: -6027, high: 40, ring: 7.4 }
const WHITE = '#f2f2ef', GREY = '#a9aaa8'

function mall(at: (x: number, z: number) => Draw, faces: Face[], b: Building, r: () => number) {
  const H = MALL, { body: t, mid } = at(-1880, -6150)
  for (const f of faces) {
    const g = at(f.x, f.z), { from: a, to: e, long } = f, south = f.nz > 0.8 && f.z > -5945, north = f.nz < -0.8 && f.z < -6285
    if (south) { // a long front of ribbed metal that bends back into the roof
      const end = e - 11
      g.panel(a, e, 0, 1.1, 0.16, '#b3aea4'); ribs(g, a, end, 1.1, 7.6, 0, '#e0d9ca', 1.05, 0.14); bow(g, a, end, 7.6, 4.2, 3.6, '#e4ddcf', 0.05)
      g.box(end, e, 0, 12, 0, 0.5, '#4a4d50')
      for (const s of [a + long * 0.12, a + long * 0.62]) { // white lattice in front of the wall
        for (let q = 0; q <= 6; q++) g.box(s + q * 2.4 - 0.07, s + q * 2.4 + 0.07, 0, 6.4, 0.7, 0.84, WHITE, g.mid)
        for (let y = 0.4; y < 6.6; y += 0.85) g.box(s, s + 14.4, y, y + 0.16, 0.66, 0.78, WHITE, g.mid)
      }
      continue
    }
    if (north && f.x > ARCADE.x0) { // shops below, glass above, and the curved roof over it
      g.box(a, e, ARCADE.high, ARCADE.high + 0.55, 0, 1.5, WHITE)
      g.panel(a, e, ARCADE.high + 0.5, H + 1.2, 0, '#eeeeec')
      const n = Math.round(long / 5)
      for (let i = 0; i < n; i++) { const s = a + (i * long) / n; g.box(s - 0.14, s + 0.14, ARCADE.high + 0.5, H + 0.6, 0, 0.3, WHITE); for (const y of [4.75, 7.45]) g.glass(s + 0.14, s + long / n - 0.14, y, y + 2.6, 0.08, '#d5d9da', 2) }
      g.box(a, e, 7.3, 7.5, 0, 0.26, WHITE)
      continue
    }
    if (f.x < -1955) { // the dark hall in the north-west
      g.panel(a, e, 0, 0.9, 0.05, '#a19e98')
      cassettes(g, a, e, 0.9, H + 0.4, 0, '#777b7e', 7, 1.35, r); g.box(a, e, H + 0.4, H + PARAPET, -0.1, 0.14, '#63676a')
      if (long > 40 && f.nx < -0.7 && f.x < -2030) for (let s = a + 5; s < e - 5; s += 7.5) { g.panel(s, s + 4, 0.9, 4.6, 0.1, '#b9bcbd'); for (let y = 1.2; y < 4.5; y += 0.36) g.panel(s, s + 4, y, y + 0.05, 0.12, '#8a8e90', L.plain, g.fine); g.box(s - 0.3, s + 4.3, 4.6, 4.8, 0, 1.8, '#5a5e61') }
      continue
    }
    if (f.z < -6195 && f.nx > 0.35 || f.z < -6195 && f.x > -1801) { // the pointed corner in the north-east
      g.panel(a, e, 0, 0.9, 0.05, '#a19e98'); ribs(g, a, e, 0.9, H, 0, '#cfd2d1', 1.1); g.box(a, e, H, H + PARAPET, -0.1, 0.16, '#e6e7e4')
      continue
    }
    // The long sides: pale brick with piers, and large panels between them.
    g.panel(a, e, 0, 1, 0.06, '#8f8b84'); g.panel(a, e, 1, H + 0.2, 0, '#f4f3f0', L.brickwork); g.box(a, e, H + 0.2, H + PARAPET, -0.1, 0.4, '#f1efe9')
    if (long < 12) continue
    const doors = [-6151.6, -6085].filter(z => Math.abs(f.nx) > 0.8 && Math.min(f.z - long / 2, f.z + long / 2) < z && z < f.z + long / 2).map(z => (f.nx > 0 ? a + (f.z + long / 2 - z) : a + (z - (f.z - long / 2))))
    const n = Math.max(1, Math.round(long / 8.6)), w = long / n
    for (let i = 0; i <= n; i++) if (!doors.some(s => Math.abs(a + i * w - s) < 11.5)) g.box(Math.max(a, a + i * w - 0.45), Math.min(e, a + i * w + 0.45), 0, H + 0.2, 0, 0.36, '#e9e7e2')
    for (let i = 0; i < n; i++) {
      const s = a + (i + 0.5) * w, k = r()
      if (doors.some(d => Math.abs(s - d) < 14)) continue
      if (k < 0.42) ribs(g, s - w / 2 + 0.8, s + w / 2 - 0.8, 4.6, 9.4, 0.06, ['#a9adab', '#8f9ca3', '#c2b8a4'][Math.floor(r() * 3)], 0.7, 0.09)
      else if (k < 0.66) for (const [j, c] of ['#8c3a32', '#3f6c84', '#b98a3c'].entries()) g.box(s - 2.9 + j * 2.1, s - 1.3 + j * 2.1, 3.9, 9.3, 0.1, 0.2, c) // banners
      if (r() < 0.3) { g.panel(s - 1, s + 1, 0.05, 2.5, 0.1, '#5e6468'); g.box(s - 1.3, s + 1.3, 2.6, 2.75, 0, 0.9, '#c9cbc9') }
    }
    for (const s of doors) entrance(g, s, 17, 8.4, WHITE, 5.4)
  }

  // ---- roofs
  const flat = b.r[0].map((v, i, q) => (i % 2 && v > -5945 ? -5945.4 : v)), slate = '#5d6163'
  t.flat([flat], H, colour(GREY), L.roof)
  t.flat([[-2045.4, -6289.8, -1952.6, -6289.8, -1952.6, -6200.6, -1962.3, -6200.6, -1962.3, -6190.9, -2045.6, -6190.9, -2045.6, -6215.2, -2033.2, -6215.2, -2033.2, -6264.6, -2045.6, -6264.6].reduceRight<number[]>((o, _, i, q) => (i % 2 ? o : [...o, q[i], q[i + 1]]), [])], H + 0.04, colour(slate), L.roof)
  t.flat([[-1940.4, -6026, -1802.8, -6026, -1802.8, -5945.4, -1940.4, -5945.4].reduceRight<number[]>((o, _, i, q) => (i % 2 ? o : [...o, q[i], q[i + 1]]), [])], H + 0.04, colour('#6b6a67'), L.roof)
  for (let x = -1932; x < -1806; x += 10.4) for (let z = -6019; z < -5960; z += 10.4) block(t, x, H, z, 1.7, 0.35, 1.7, '#eef0f0')
  const machine = (x: number, z: number, w: number, d: number, h = 1.9) => { block(t, x, H, z, w, h, d, '#d3d6d5'); block(mid, x + w * 0.2, H + h, z, w * 0.45, 0.5, d * 0.6, '#9ba0a1') }
  for (let z = -6282; z < -6200; z += 9.6) for (const x of [-2024, -2004, -1985, -1967]) if (r() < 0.62) machine(x + r() * 3, z, 3.6 + r() * 3, 2.4)
  for (let z = -6236; z < -6070; z += 7.6) for (const x of [-1945, -1936, -1927.5, -1826, -1815]) if (r() < 0.55) machine(x + r() * 2, z + r() * 3, 2.6 + r() * 3, 2.2 + r() * 2, 1.4 + r())
  for (let x = -1938; x < -1804; x += 3.1) panel(t, x, H + 0.5, -5949.3, 2.9, 5.6, 0.3) // solar panels in front of the bend
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) panel(t, -1812 + i * 4 + j * 1.2, H + 0.4, -6268 + j * 8 + i * 5, 3.6, 5.4, 0.2)
  boat(t, mid)
  lens(t)
  const { tip, a, b: c } = POINT, y0 = 11.6, y1 = 14.2, up: V3[] = [[tip[0], y0 + 0.8, tip[1]], [c[0], y1, c[1]], [a[0], y1, a[1]]], n = t.count, k = colour(WHITE)
  for (const p of up) t.vert(...p, -0.06, 0.998, 0, k, 0.1, 0.1, L.plain)
  t.idx.push(n, n + 1, n + 2)
  const m = t.count, low = colour('#c3c8ca')
  for (const p of up) t.vert(p[0], p[1] - 0.8, p[2], -0.99, -0.1, 0, low, 0.1, 0.1, L.plain)
  t.idx.push(m, m + 2, m + 1)
  curtain(t, [up[2], up[0], up[1]].map(p => [p[0], p[1] - 0.8, p[2]] as V3), p => p[1] + 0.8, WHITE)
  pole(t, -1953.6, -6152, 0, 12, 0.32, 0.24, WHITE); pole(t, -1953.6, -6152, 4, 12.1, 0.14, 0.1, WHITE, 8, -7)
}
/** A tilted solar panel, falling to the south by `fall` per metre. */
function panel(t: Batch, x: number, y: number, z: number, w: number, d: number, fall: number) {
  const l = Math.hypot(1, fall)
  t.quad([[x - w / 2, y - (fall * d) / 2, z + d / 2], [x + w / 2, y - (fall * d) / 2, z + d / 2], [x + w / 2, y + (fall * d) / 2, z - d / 2], [x - w / 2, y + (fall * d) / 2, z - d / 2]], [0, 1 / l, fall / l], colour('#25324a'), L.plain, true)
}
function boat(t: Batch, mid: Batch) {
  const zs = [...BOAT.half.map(v => v[0]), ...BOAT.open.flat(), -6222, -6195, -6165, -6105, -6078].sort((a, b) => a - b).filter((v, i, q) => !i || v - q[i - 1] > 0.4), N = 6
  const half = (z: number) => between(BOAT.half, z), rise = (z: number) => BOAT.rise * Math.min(1, 0.62 + (z - BOAT.z0) / 60, 0.16 + (BOAT.z1 - z) / 45), high = (x: number, z: number) => BOAT.y + rise(z) * (1 - Math.min(1, Math.abs(x) / half(z)) ** 2.3)
  const at = (x: number, z: number): V3 => [BOAT.x + x, high(x, z), z], inner = (z: number) => Math.min(BOAT.hole, half(z) * 0.46), closed = (a: number, b: number) => !BOAT.open.some(([p, q]) => a >= p - 0.01 && b <= q + 0.01)
  for (const s of [-1, 1]) skin(t, zs.map(z => Array.from({ length: N + 1 }, (_, j) => at(s * (inner(z) + ((half(z) - inner(z)) * j) / N), z))), WHITE)
  for (let i = 0; i + 1 < zs.length; ) {
    let j = i
    while (j + 1 < zs.length && closed(zs[j], zs[j + 1])) j++
    if (j > i) { const part = zs.slice(i, j + 1); skin(t, part.map(z => Array.from({ length: N + 1 }, (_, q) => at(inner(z) * (-1 + (2 * q) / N), z))), WHITE); i = j } else i++
  }
  const across = (x0: number, x1: number, z: number) => Array.from({ length: 9 }, (_, i) => at(x0 + ((x1 - x0) * i) / 8, z))
  // The white edge outside, the walls of the openings inside.
  const foot = MALL
  curtain(t, zs.map(z => at(-half(z), z)), foot, WHITE); curtain(t, [...zs].reverse().map(z => at(half(z), z)), foot, WHITE); curtain(t, across(half(BOAT.z0), -half(BOAT.z0), BOAT.z0), foot, WHITE)
  for (const [a, b] of BOAT.open) {
    const l = zs.filter(z => z >= a - 0.01 && z <= b + 0.01), h = BOAT.hole
    curtain(t, [...l].reverse().map(z => at(-h, z)), foot, WHITE, 0.9); curtain(t, l.map(z => at(h, z)), foot, WHITE, 0.9); curtain(t, across(-h, h, a), foot, WHITE, 0.9); curtain(t, across(h, -h, b), foot, WHITE, 0.9)
    for (let z = a + 14; z < b - 8; z += 17) block(mid, BOAT.x - 6 + (z % 3) * 4, foot, z, 7, 2, 4.4, '#cfd2d1')
  }
  for (let z = BOAT.z0 + 9; z < BOAT.z1 - 26; z += 7.6) for (const s of [-1, 1]) { // solar panels on both sides
    const x = s * 21.6, w = Math.min(11, half(z) - 25), d = 4.6
    if (w < 4) continue
    const p = (u: number, v: number): V3 => { const q = at(x + s * u, z + v); return [q[0], q[1] + 0.22 + (v < 0 ? 0.35 : 0), q[2]] }, slope = (high(x, z) - high(x + s * w, z)) / w
    const q = [p(0, d / 2), p(w, d / 2), p(w, -d / 2), p(0, -d / 2)]
    t.quad(s > 0 ? q : [q[1], q[0], q[3], q[2]], [s * slope * 0.9, 0.97, 0.1], colour('#25324a'), L.plain, true)
  }
}
function lens(t: Batch) {
  const xs = Array.from({ length: 25 }, (_, i) => LENS.x0 + ((LENS.x1 - LENS.x0) * i) / 24), N = 10, half = (x: number) => between(LENS.half, x)
  const rise = (x: number) => LENS.rise * Math.min(1, 0.45 + Math.min(x - LENS.x0, LENS.x1 - x) / 50), at = (x: number, u: number, low = 0): V3 => [x, LENS.y - low + (low ? 0 : rise(x) * (1 - Math.abs(u) ** 2.2)), LENS.z + u * half(x)]
  skin(t, xs.map(x => Array.from({ length: N + 1 }, (_, j) => at(x, -1 + (2 * j) / N))), WHITE)
  const pale = colour('#b9c0c4') // the underside gets its light from the front, not from the ground
  for (let i = 0; i < 24; i++) { const [a, b, c, d] = [at(xs[i], -1, 0.95), at(xs[i + 1], -1, 0.95), at(xs[i + 1], 1, 0.95), at(xs[i], 1, 0.95)], n = t.count; for (const p of [a, b, c, d]) t.vert(...p, 0, -0.1, -0.99, pale, 0.1, 0.1, L.plain); t.idx.push(n, n + 1, n + 2, n, n + 2, n + 3) }
  const edge = (l: V3[]) => curtain(t, l.map(p => [p[0], LENS.y - 0.95, p[2]] as V3), LENS.y, WHITE), ends = (x: number, s: number) => { const l = Array.from({ length: 9 }, (_, i) => at(x, s * (-1 + i / 4))); curtain(t, l.map(p => [p[0], LENS.y - 0.95, p[2]] as V3), p => LENS.y + (l.find(q => q[2] === p[2])![1] - LENS.y), WHITE) }
  edge([...xs].reverse().map(x => at(x, -1))); edge(xs.map(x => at(x, 1))); ends(LENS.x0, 1); ends(LENS.x1, -1)
  for (let i = 0; i < 7; i++) for (const [j, u] of [[0, -0.32], [1, 0], [2, 0.32]]) if ((i + j) % 2 === 0 || i > 1 && i < 5) { const x = -1938 + i * 17, p = at(x, u); block(t, x, p[1] - 0.25, p[2], 2.2, 0.35, 2.2, '#4b5357') }
  for (const x of [-1938, -1918, -1898, -1878, -1858, -1838]) { const z = LENS.z - half(x) + 1; if (z < ARCADE.z - 1) pole(t, x, z, 0, LENS.y - 0.9, 0.17, 0.14, WHITE, 9) }
}
/** Where the thin columns of the front stand, so that nobody walks through them. */
export const COLUMNS: P2[] = [...[-1918, -1898, -1878, -1858].map((x): P2 => [x, LENS.z - between(LENS.half, x) + 1]), [-1953.6, -6152]]

// ---------------------------------------------------------------- letters

/** Large letters on the halls. The page draws them, because the worker that builds the city cannot write. */
export function buildLetters(buildings: Building[]) {
  const group = new THREE.Group(), halls = new Map<Hall, Building>()
  if (typeof document === 'undefined') return group
  for (const b of buildings) { const k = hallOf(b); if (k) halls.set(k, b) }
  const put = (text: string, x: number, y: number, z: number, nx: number, nz: number, high: number, ink: string, wide = 1, back = '') => {
    const c = document.createElement('canvas'), g = c.getContext('2d')!, font = '700 150px Rubik, "Arial Narrow", Arial, sans-serif'
    c.width = 2048; c.height = 200
    const map = new THREE.CanvasTexture(c), paint = () => {
      g.font = font
      try { (g as unknown as { letterSpacing: string }).letterSpacing = '10px' } catch { /* closer together then */ }
      const w = Math.min(2040, g.measureText(text).width + 40)
      g.clearRect(0, 0, 2048, 200)
      g.textAlign = 'center'; g.textBaseline = 'middle'
      if (back) { g.fillStyle = back; g.fillRect(1024 - w / 2 - 20, 0, w + 40, 200) }
      else { g.fillStyle = 'rgba(30,32,36,.3)'; g.fillText(text, 1030, 114, 2030) }
      g.fillStyle = ink; g.fillText(text, 1024, 106, 2036)
      map.needsUpdate = true
    }
    paint()
    void document.fonts?.load(font).then(paint).catch(() => {})
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
    const m = new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
    m.onBeforeCompile = s => { // lit at night
      s.uniforms.night = dark.night
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float night;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += (diffuseColor.rgb * 0.5 + vec3(0.95, 0.86, 0.68)) * night;')
    }
    const o = new THREE.Mesh(new THREE.PlaneGeometry(high * 10.24 * wide, high), m)
    o.position.set(x, y, z); o.rotation.y = Math.atan2(nx, nz); o.updateMatrix(); o.matrixAutoUpdate = false
    group.add(o)
  }
  if (halls.has('mall')) {
    put('NUEVA CONDOMINA', -1874, 5.6, -5940.75, 0, 1, 3, '#33424f'); put('HIPERMERCADO', -1826, 5.2, -5940.75, 0, 1, 1.9, '#a63a33')
    put('NUEVA CONDOMINA', -1877, 10.95, -6290.45, 0, -1, 1.15, '#33424f')
    put('NUEVA CONDOMINA', -1801.05, 8.95, -6151.6, 1, 0, 1.5, '#33424f'); put('NUEVA CONDOMINA', -1953.35, 8.95, -6151.6, -1, 0, 1.5, '#33424f')
  }
  for (const k of ['north', 'middle', 'east'] as const) {
    const b = halls.get(k)
    if (!b) continue
    const f = around(b.r[0]).faces.find(q => q.long > 40 && (k === 'east' ? q.nx < -0.7 : q.nz > 0.7))
    if (f) UNITS[k].forEach((u, i, l) => { const s = ((i + 0.5) / l.length - 0.5) * f.long; put(u.text, f.x + f.nz * s + f.nx * 1.73, 7.9, f.z - f.nx * s + f.nz * 1.73, f.nx, f.nz, 2.1, u.ink ?? '#f7f5ef') })
  }
  return group
}
