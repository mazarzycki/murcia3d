import * as THREE from 'three'
import { seeded, type City } from './city'

/**
 * Traces of use on the streets: wheel tracks, repairs, cracks, oil, manhole covers and drains. They lie on the ground as thin pictures
 * that make it darker or lighter, so they need no light or shadow of their own.
 */
const PX = [2048, 640] as const
/** Size of each picture in pixels, and in metres on the street. The first number runs along the street. */
const PICTURES = {
  lane: [640, 160, 12, 3], trench: [560, 84, 7, 0.95], seam: [560, 72, 8, 1], skid: [420, 150, 6, 2.1],
  cracks: [320, 320, 2.7, 2.7], dark: [300, 200, 2.7, 1.8], pale: [340, 200, 3.4, 2],
  oil: [150, 150, 1.5, 1.5], drip: [150, 150, 1.1, 1.1], waffle: [190, 190, 1.15, 1.15], rings: [190, 190, 1.15, 1.15],
  drain: [190, 110, 1, 0.58], box: [130, 130, 0.78, 0.78], pair: [190, 110, 1.15, 0.67], gum: [240, 240, 2.6, 2.6], damp: [240, 200, 2.4, 2],
} as const
export type Trace = keyof typeof PICTURES
const NAMES = Object.keys(PICTURES) as Trace[], GAP = 12
/** Left, top, width and height of each picture. Packed in rows, tall ones first. */
const PLACE = (() => {
  const out = {} as Record<Trace, [number, number, number, number]>
  let x = GAP, y = GAP, row = 0
  for (const n of [...NAMES].sort((a, b) => PICTURES[b][1] - PICTURES[a][1])) {
    const [w, h] = PICTURES[n]
    if (x + w + GAP > PX[0]) { x = GAP; y += row + GAP; row = 0 }
    out[n] = [x, y, w, h]
    x += w + GAP; row = Math.max(row, h)
  }
  return out
})()
/** Do all pictures fit, and does none lie on another? Only for the tests. */
export const packed = () => NAMES.every(n => PLACE[n][0] + PLACE[n][2] <= PX[0] && PLACE[n][1] + PLACE[n][3] <= PX[1])

export interface Traces { pos: Float32Array; spot: Float32Array }
type Test = (x: number, z: number) => boolean

/** Leaves traces on the streets of one piece of the city. The same street always gets the same ones. */
export function wearDown(roads: City['roads'], bays: number[], mine: Test, asphalt: Test, paving: Test): Traces | null {
  const pos: number[] = [], spot: number[] = [], Y = 0.03
  /** Four corners: start left, start right, end right, end left. */
  const quad = (n: Trace, c: number[], a0 = 1, a1 = a0, flip = false) => {
    const [px, py, w, h] = PLACE[n], u0 = (px + (flip ? w : 0)) / PX[0], u1 = (px + (flip ? 0 : w)) / PX[0], v0 = 1 - py / PX[1], v1 = 1 - (py + h) / PX[1]
    const p = [[c[0], c[1], u0, v0, a0], [c[2], c[3], u0, v1, a0], [c[4], c[5], u1, v1, a1], [c[6], c[7], u1, v0, a1]]
    for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(p[i][0], Y, p[i][1]); spot.push(p[i][2], p[i][3], p[i][4]) }
  }
  /** One picture with its middle at x, z, turned along dx, dz. */
  const lay = (n: Trace, x: number, z: number, dx: number, dz: number, long = 1, wide = 1, power = 1, flip = false) => {
    const a = (PICTURES[n][2] / 2) * long, b = (PICTURES[n][3] / 2) * wide
    quad(n, [x - dx * a + dz * b, z - dz * a - dx * b, x - dx * a - dz * b, z - dz * a + dx * b, x + dx * a - dz * b, z + dz * a + dx * b, x + dx * a + dz * b, z + dz * a - dx * b], power, power, flip)
  }
  for (const r of roads) {
    const p = r.p, n = p.length / 2, w = r.w, seg: { dx: number; dz: number; len: number; at: number }[] = []
    let total = 0
    for (let i = 0; i + 1 < n; i++) {
      const dx = p[i * 2 + 2] - p[i * 2], dz = p[i * 2 + 3] - p[i * 2 + 1], len = Math.hypot(dx, dz) || 0.01
      seg.push({ dx: dx / len, dz: dz / len, len, at: total })
      total += len
    }
    const dice = seeded(Math.abs(Math.round(p[0] * 13 + p[1] * 7 + p[p.length - 2] * 3 + total * 11)) + 1)
    /** A place some metres along the street and q metres to its side. */
    const along = (d: number, q: number) => {
      let k = 0
      while (k + 1 < seg.length && seg[k + 1].at <= d) k++
      const s = seg[k], e = d - s.at
      return { x: p[k * 2] + s.dx * e - s.dz * q, z: p[k * 2 + 1] + s.dz * e + s.dx * q, dx: s.dx, dz: s.dz, left: Math.min(e, s.len - e) }
    }
    /** Every so many metres, sometimes. All dice are thrown for the whole street, so its pieces agree. */
    const scatter = (step: number, chance: number, put: (o: ReturnType<typeof along>, d: number, a: number, b: number) => void, side: (a: number) => number) => {
      for (let d = step * dice(); d < total; d += step * (0.6 + dice() * 0.8)) {
        const yes = dice() < chance, a = dice(), b = dice(), o = along(d, side(a))
        if (yes && mine(o.x, o.z)) put(o, d, a, b)
      }
    }
    if (!r.c) { // for walking: lids and spots
      scatter(17, 0.6, (o, _, a, b) => { if (paving(o.x, o.z)) lay(b < 0.6 ? 'box' : 'pair', o.x, o.z, o.dx, o.dz, 1, 1, 0.9, a > 0.5) }, a => (a - 0.5) * w * 0.7)
      scatter(8, 0.7, (o, _, a, b) => { if (paving(o.x, o.z)) lay(b < 0.7 ? 'gum' : 'damp', o.x, o.z, Math.sin(a * 40), Math.cos(a * 40), 1, 1, 0.55 + b * 0.4) }, a => (a - 0.5) * w * 0.8)
      continue
    }
    const lanes = w < 7 ? 1 : r.o ? Math.max(1, Math.round(w / 3.2)) : 2, middle = (k: number) => ((k + 0.5) / lanes - 0.5) * w, lane = (a: number) => middle(Math.floor(a * lanes * 0.9999))
    // Wheel tracks: one long ribbon per lane that follows the bends and fades out at both ends.
    const side = (i: number) => { // sideways at a corner of the street, longer in sharp bends
      const a = seg[Math.max(0, i - 1)], b = seg[Math.min(seg.length - 1, i)], x = -(a.dz + b.dz), z = a.dx + b.dx, l = Math.hypot(x, z) || 1, k = 1 / Math.max(0.6, (x * -b.dz + z * b.dx) / l)
      return [(x / l) * k, (z / l) * k]
    }
    const half = Math.min(1.5, (w / lanes) * 0.48)
    for (let k = 0; k < lanes; k++) {
      const m = middle(k)
      for (let i = 0; i < seg.length; i++) {
        const s = seg[i], pieces = Math.max(1, Math.round(s.len / 11)), A = side(i), B = side(i + 1)
        for (let j = 0; j < pieces; j++) {
          const edge = (t: number, q: number) => { const nx = A[0] + (B[0] - A[0]) * t, nz = A[1] + (B[1] - A[1]) * t; return [p[i * 2] + s.dx * s.len * t + nx * q, p[i * 2 + 1] + s.dz * s.len * t + nz * q] }
          const t0 = j / pieces, t1 = (j + 1) / pieces, mid = edge((t0 + t1) / 2, m), power = (t: number) => Math.min(1, Math.min(s.at + s.len * t, total - s.at - s.len * t) / 7)
          if (mine(mid[0], mid[1])) quad('lane', [...edge(t0, m - half), ...edge(t0, m + half), ...edge(t1, m + half), ...edge(t1, m - half)], power(t0), power(t1))
        }
      }
    }
    const track = (a: number) => lane(a) + (a * 97 % 1 < 0.5 ? -0.8 : 0.8) * Math.min(1, half / 1.4)
    scatter(26, 0.42, (o, _, a, b) => { if (o.left > 2 && asphalt(o.x, o.z)) lay('cracks', o.x, o.z, o.dx, o.dz, 0.8 + b * 0.8, 0.6 + a * 0.5, 0.6 + b * 0.4, a > 0.5) }, track)
    scatter(19, 0.5, (o, _, a, b) => { if (o.left > 1 && asphalt(o.x, o.z)) lay('seam', o.x + o.dx * b, o.z + o.dz * b, -o.dz, o.dx, (w * 0.96) / 8, 0.8 + b * 0.5, 0.55 + a * 0.45, b > 0.5) }, () => 0)
    scatter(38, 0.42, (o, _, a, b) => { if (o.left > 2.2 && asphalt(o.x, o.z) && asphalt(o.x + o.dx * 1.6, o.z + o.dz * 1.6)) lay(b < 0.55 ? 'dark' : 'pale', o.x, o.z, o.dx, o.dz, 0.7 + a * 0.9, Math.min(1, w / 6) * (0.7 + b * 0.4), 0.85, a > 0.5) }, a => (a - 0.5) * Math.max(0, w - 3))
    scatter(47, 0.5, (o, _, a, b) => { if (o.left > 4 && asphalt(o.x, o.z)) for (let k = 0; k < 1 + Math.floor(b * 2.9); k++) if (o.left > 4 + k * 3.5) lay('trench', o.x + o.dx * 6.9 * k, o.z + o.dz * 6.9 * k, o.dx, o.dz, 1, 0.8 + a * 0.3, 0.9) }, a => (a - 0.5) * Math.max(0, w - 2.4))
    scatter(34, 0.75, (o, _, a, b) => { if (asphalt(o.x, o.z)) lay(b < 0.6 ? 'waffle' : 'rings', o.x, o.z, Math.sin(a * 60), Math.cos(a * 60), 0.86, 0.86) }, a => lane(a) + ((a * 53) % 1 - 0.5) * 0.9)
    scatter(11, 0.42, (o, d, a, b) => { if (asphalt(o.x, o.z) && (b < 0.6 || Math.min(d, total - d) < 22)) lay(a * 31 % 1 < 0.5 ? 'oil' : 'drip', o.x, o.z, Math.sin(b * 50), Math.cos(b * 50), 0.7 + b * 0.6, 0.6 + b * 0.6, 0.5 + b * 0.5) }, a => lane(a) + ((a * 71) % 1 - 0.5) * 0.7)
    if (total > 40) scatter(80, 0.35, (o, _, a, b) => { if (o.left > 3.5 && asphalt(o.x, o.z)) lay('skid', o.x, o.z, o.dx, o.dz, 0.7 + b * 0.8, 1, 0.35 + a * 0.45, b > 0.5) }, lane)
    // Drains lie at the kerb, lids in the pavement.
    for (const s of [-1, 1]) {
      scatter(36, 0.8, o => { if (asphalt(o.x, o.z) && !asphalt(o.x - o.dz * s * 0.6, o.z + o.dx * s * 0.6)) lay('drain', o.x, o.z, o.dx, o.dz) }, () => s * (w / 2 - 0.32))
      scatter(15, 0.6, (o, _, a, b) => { if (paving(o.x, o.z)) lay(b < 0.6 ? 'box' : 'pair', o.x, o.z, o.dx, o.dz, 1, 1, 0.9, a > 0.5) }, a => s * (w / 2 + 0.9 + a * 1.1))
      scatter(9, 0.7, (o, _, a, b) => { if (paving(o.x, o.z)) lay(b < 0.72 ? 'gum' : 'damp', o.x, o.z, Math.sin(a * 40), Math.cos(a * 40), 1, 1, 0.5 + b * 0.4) }, a => s * (w / 2 + 1.4 + a * 1.4))
    }
  }
  for (let i = 0; i < bays.length; i += 3) { // cars drip where they park
    const [x, z, a] = bays.slice(i, i + 3), dice = seeded(Math.abs(Math.round(x * 31 + z * 17)) + 1)
    if (dice() < 0.6) { const f = dice() * 1.6; lay(dice() < 0.5 ? 'oil' : 'drip', x + Math.sin(a) * f, z + Math.cos(a) * f, Math.sin(a), Math.cos(a), 1, 1, 0.5 + dice() * 0.5) }
  }
  return pos.length ? { pos: new Float32Array(pos), spot: new Float32Array(spot) } : null
}

// ---- the pictures. 128 leaves the street as it is, 64 makes it half as bright.
function paint() {
  const c = document.createElement('canvas')
  c.width = PX[0]; c.height = PX[1]
  const g = c.getContext('2d', { willReadFrequently: true })!, r = seeded(77)
  g.fillStyle = 'rgb(128,128,128)'; g.fillRect(0, 0, PX[0], PX[1])
  /** Smooth noise from 0 to 1 that starts again after px by py cells. */
  const field = (px: number, py: number) => {
    const v = Array.from({ length: px * py }, () => r()), s = (t: number) => t * t * (3 - 2 * t)
    return (x: number, y: number) => {
      const i = Math.floor(x), j = Math.floor(y), a = s(x - i), b = s(y - j), at = (m: number, n: number) => v[(((n % py) + py) % py) * px + (((m % px) + px) % px)]
      return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
    }
  }
  /** Colours every point of a picture: f gets the place from 0 to 1 and gives a brightness, 1 = unchanged. */
  const each = (n: Trace, f: (u: number, v: number, x: number, y: number) => number | [number, number, number]) => {
    const [x0, y0, w, h] = PLACE[n], d = g.createImageData(w, h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const q = f((x + 0.5) / w, (y + 0.5) / h, x, y), o = (y * w + x) * 4, e = typeof q === 'number' ? [q, q, q] : q
      for (let k = 0; k < 3; k++) d.data[o + k] = Math.max(0, Math.min(255, e[k] * 128))
      d.data[o + 3] = 255
    }
    g.putImageData(d, x0, y0)
  }
  const inside = (n: Trace, draw: (w: number, h: number) => void) => { const [x, y, w, h] = PLACE[n]; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.lineCap = g.lineJoin = 'round'; draw(w, h); g.restore() }
  const ramp = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  const bump = (x: number, wide: number) => Math.exp(-((x / wide) ** 2))

  { // Tyres polish two tracks. Oil from the engines lies between them.
    const long = field(9, 7), fine = field(80, 20), blot = field(26, 10)
    each('lane', (u, v) => {
      const m = (v - 0.5) * 3, a = long(u * 9, v * 7), b = blot(u * 26, v * 10)
      const tracks = bump(Math.abs(m) - 0.78, 0.23) * (0.1 + a * 0.04), oil = bump(m + (a - 0.5) * 0.24, 0.17) * (0.07 + 0.07 * ramp(0.3, 0.8, b)), dust = bump(Math.abs(m) - 1.3, 0.16) * 0.05
      return 1 + (0.035 + dust - tracks - oil + (fine(u * 80, v * 20) - 0.5) * 0.05) * ramp(1.5, 1.2, Math.abs(m))
    })
  }
  const grain = field(64, 64)
  /** A piece of new asphalt, cut with a saw and closed with tar. */
  const patch = (n: Trace, tone: number, rough: number) => {
    const wave = field(8, 8), [, , w, h] = PLACE[n], tar = 3.2
    each(n, (u, v, x, y) => {
      const j = (wave(u * 8, v * 8) - 0.5) * 3, e = Math.min(x, w - x, y, h - y) - 7 + j
      if (e < -1) return 1
      const body = tone + (grain(x * 0.45, y * 0.45) - 0.5) * rough + (wave(u * 5 + 3, v * 5) - 0.5) * 0.12, seam = 0.46 + (grain(x * 0.2, y * 0.2) - 0.5) * 0.2
      const inner = e < tar ? seam : body
      return 1 + (inner - 1) * ramp(-1, 0.6, e)
    })
  }
  patch('dark', 0.7, 0.16); patch('pale', 1.17, 0.2); patch('trench', 0.76, 0.18)
  /** A crooked line. */
  const crawl = (x: number, y: number, a: number, len: number, wild: number, step = 5) => {
    g.beginPath(); g.moveTo(x, y)
    let turn = 0
    for (let d = 0; d < len; d += step) { turn = turn * 0.72 + (r() - 0.5) * wild; x += Math.cos(a + turn) * step; y += Math.sin(a + turn) * step; g.lineTo(x, y) }
  }
  inside('seam', (w, h) => { // a crack across the street that was filled with tar, with a finer one that was not
    for (const [col, wide] of [['rgba(150,150,150,.35)', 6.5], ['rgba(52,51,50,.9)', 4]] as const) {
      const keep = seeded(5); g.strokeStyle = col; g.lineWidth = wide; g.beginPath(); g.moveTo(0, h * 0.5)
      let y = h * 0.5, v = 0
      for (let x = 0; x <= w + 6; x += 7) { v = v * 0.8 + (keep() - 0.5) * 3.2; y = Math.max(12, Math.min(h - 12, y + v)); g.lineTo(x, y) }
      g.stroke()
    }
    g.strokeStyle = 'rgba(66,64,62,.7)'; g.lineWidth = 1.2
    for (let i = 0; i < 6; i++) { crawl(40 + r() * (w - 80), h * (0.3 + r() * 0.4), (r() < 0.5 ? 1 : -1) * (0.7 + r()), 16 + r() * 20, 0.9); g.stroke() }
  })
  { // Old asphalt breaks up like dry mud.
    const n = 13, px = Array.from({ length: n * n }, () => [r(), r(), r()]), edge = field(6, 6)
    each('cracks', (u, v) => {
      const x = u * n + (grain(u * 30, v * 30) - 0.5) * 0.35, y = v * n + (grain(v * 30 + 9, u * 30) - 0.5) * 0.35, i = Math.floor(x), j = Math.floor(y)
      let a = 9, b = 9, tone = 0
      for (let q = -1; q <= 1; q++) for (let s = -1; s <= 1; s++) {
        const c = px[(((j + s) % n + n) % n) * n + (((i + q) % n + n) % n)], d = Math.hypot(i + q + 0.12 + c[0] * 0.76 - x, j + s + 0.12 + c[1] * 0.76 - y)
        if (d < a) { b = a; a = d; tone = c[2] } else if (d < b) b = d
      }
      const mask = ramp(0.47, 0.26, Math.hypot(u - 0.5, v - 0.5) + (edge(u * 6, v * 6) - 0.5) * 0.24), line = ramp(0.085, 0.02, b - a)
      return 1 + (-0.52 * line * ramp(0.1, 0.5, mask) + (tone - 0.6) * 0.14) * mask
    })
  }
  const blot = (n: Trace, spots: [number, number, number, number][]) => { const ragged = field(11, 11), fine = field(31, 31); each(n, (u, v) => {
    let k = 0
    for (const [x, y, s, p] of spots) k = 1 - (1 - k) * (1 - p * ramp(s, s * 0.35, Math.hypot(u - x, v - y) + ((ragged(u * 11, v * 11) - 0.5) * 0.7 + (fine(u * 31, v * 31) - 0.5) * 0.45) * s))
    return [1 - k * 0.5, 1 - k * 0.51, 1 - k * 0.52]
  }) }
  blot('oil', [[0.48, 0.5, 0.24, 0.55], [0.47, 0.49, 0.13, 0.6], [0.68, 0.34, 0.07, 0.6], [0.24, 0.7, 0.05, 0.6], [0.6, 0.72, 0.03, 0.7]])
  blot('drip', Array.from({ length: 11 }, () => { const a = r() * 6.28, d = r() * 0.32; return [0.5 + Math.cos(a) * d, 0.5 + Math.sin(a) * d, 0.02 + r() * 0.07, 0.5 + r() * 0.4] as [number, number, number, number] }))
  { // Two black lines where somebody braked hard.
    const s = field(3, 60)
    each('skid', (u, v) => { const m = (v - 0.5) * 2.1, t = ramp(0.095, 0.06, Math.abs(Math.abs(m) - 0.76)); return 1 - t * ramp(0, 0.4, u) * ramp(1, 0.86, u) * (0.16 + s(u * 3, v * 60) * 0.42) * (0.8 + grain(u * 60, v * 40) * 0.4) })
  }
  /** A round cast-iron cover in a ring of newer asphalt. */
  const cover = (n: Trace, raised: (x: number, y: number, d: number) => boolean) => {
    const rust = field(10, 10), cm = PLACE[n][2] / 115
    each(n, (u, v, x, y) => {
      const q = (x - PLACE[n][2] / 2) / cm, s = (y - PLACE[n][3] / 2) / cm, d = Math.hypot(q, s), old = rust(u * 10, v * 10)
      if (d > 53) return 1
      if (d > 41) return 1 + (0.72 + (grain(x * 0.5, y * 0.5) - 0.5) * 0.18 - 1) * ramp(53, 49, d) // mended around the frame
      const seam = Math.abs(d - 33.5) < 0.9, high = d > 34.4 || d > 30 || raised(q, s, d)
      const e = seam ? 0.25 : high ? 0.98 + (s < 0 ? 0.06 : 0) : 0.52
      return [e * (0.95 + old * 0.18), e * (0.92 + old * 0.07), e * (0.92 - old * 0.03)]
    })
  }
  cover('waffle', (x, y) => Math.abs(((x + 60) / 5) % 1 - 0.5) < 0.31 && Math.abs(((y + 60) / 5) % 1 - 0.5) < 0.31)
  cover('rings', (x, y, d) => d < 4 || Math.abs((d / 5.4) % 1 - 0.5) < 0.3 || Math.abs((((Math.atan2(y, x) / 6.2832) * 8 + 8) % 1) - 0.5) * d * 0.78 < 1.1)
  { // A grate at the kerb, with dirt around it.
    const [, , w, h] = PLACE.drain, dirt = field(8, 6)
    each('drain', (u, v, x, y) => {
      const a = Math.min(x, w - x) - 16, b = Math.min(y, h - y) - 14, e = Math.min(a, b)
      if (e < 0) return 1 - 0.3 * ramp(-16, 0, e) * (0.4 + dirt(u * 8, v * 6) * 0.8)
      if (e < 6) return 0.92
      return Math.abs((x / 11.4) % 1 - 0.5) < 0.26 ? 0.14 : 0.84 + (y < h / 2 ? 0.05 : 0)
    })
  }
  /** Square lids for water, light and telephone. */
  const lid = (n: Trace, parts: number) => {
    const [, , w, h] = PLACE[n], old = field(9, 9)
    each(n, (u, v, x, y) => {
      const p = w / parts, a = x % p, e = Math.min(Math.min(x, w - x), Math.min(y, h - y)) - 8, s = Math.min(a, p - a)
      if (e < 0) return 1 - 0.1 * ramp(-8, 0, e)
      const o = old(u * 9, v * 9), seam = e < 1.6 || (e > 7 && e < 9) || (s < 5 && s > 3), rim = e < 7 || s < 4
      if (seam) return 0.34
      const k = Math.floor(x / 9) + Math.floor(y / 9), bar = k % 2 ? Math.abs((x / 9) % 1 - 0.5) < 0.2 : Math.abs((y / 9) % 1 - 0.5) < 0.2, t = rim ? 0.72 : bar ? 0.74 : 0.55
      return [t * (0.94 + o * 0.2), t * (0.92 + o * 0.1), t * (0.93 + o * 0.03)]
    })
  }
  lid('box', 1); lid('pair', 2)
  inside('gum', (w, h) => { // chewing gum, trodden flat
    for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.44, s = 1.6 + r() * 2.4; g.fillStyle = r() < 0.75 ? `rgba(74,72,70,${0.4 + r() * 0.4})` : `rgba(168,165,160,${0.3 + r() * 0.3})`; g.beginPath(); g.ellipse(w * (0.5 + Math.cos(a) * d), h * (0.5 + Math.sin(a) * d), s, s * (0.7 + r() * 0.3), r() * 3, 0, 6.3); g.fill() }
  })
  { const f = field(7, 7), k = field(20, 20); each('damp', (u, v) => 1 - 0.2 * ramp(0.46, 0.3, Math.hypot(u - 0.5, v - 0.5) + (f(u * 7, v * 7) - 0.5) * 0.3) * (0.7 + k(u * 20, v * 20) * 0.6)) }
  return c
}

/** Makes what lies below darker or lighter. No light, no shadow, one picture. */
export function wearMaterial() {
  const t = new THREE.CanvasTexture(paint())
  t.colorSpace = THREE.NoColorSpace
  t.anisotropy = 8
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: t } }, side: THREE.DoubleSide, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: 'attribute vec3 spot; varying vec3 vSpot; void main(){ vec4 p = viewMatrix * vec4(position, 1.0); vSpot = vec3(spot.xy, spot.z * (1.0 - smoothstep(70.0, 150.0, -p.z))); gl_Position = projectionMatrix * p; if (-p.z > 165.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }',
    fragmentShader: 'uniform sampler2D map; varying vec3 vSpot; void main(){ gl_FragColor = vec4(mix(vec3(0.5), texture2D(map, vSpot.xy).rgb, vSpot.z), 1.0); }',
  })
}
