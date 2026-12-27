import * as THREE from 'three'
import type { Building } from './city'
import type { Batch } from './chunk'
import { L } from './textures'

/**
 * The real fronts of Gran Vía Escultor Francisco Salzillo. Each building has a short description, made by looking at
 * the photos of the land registry (Catastro) and Wikimedia Commons. Nothing is copied from the photos.
 *
 * A front is a row of bays, one letter each, from left to right as you look at it. (ab)* repeats what is in the brackets.
 *   w window   n narrow window   t wide window   T wide window in a corner   v tall window with a small rail
 *   s strip of windows above a parapet   S the same with piers   h half parapet, half rail   g curtain wall   d window above a dark panel
 *   q window above a brick panel   x window in the lattice   X two of them   y open recess in the lattice
 *   b balcony with a rail   B balcony with a parapet   l open recess with a rail   G glazed balcony   r round bay
 *   P wide pier   p thin rib   I red stripe   . plain wall   o like w and R like w, in the second and third colour
 */
type Paint = { c: string; m?: 'brick' | 'stone' }
interface Zone { floors: number; main?: string; side?: string; corner?: string; wall?: Paint; frame?: string; parapet?: string; rail?: Rail; line?: string }
interface Rail { k: 0 | 1 | 2 | 3; c: string } // upright bars, tubes, glass, small stone columns
interface Base { k: 'win' | 'rib' | 'gallery' | 'glass' | 'slit'; c: string; band?: string }
export interface Look {
  /** Somewhere in the building, and its number in the map. */
  at: [number, number]; s: number; name: string
  wall: Paint; alt?: Paint; third?: Paint; pier?: Paint
  trim: string; frame?: string; parapet?: string; deep?: string
  /** Fronts towards Gran Vía by least length, longest first. */
  main: [number, string][]
  side: string; corner?: string[]; upper?: string; attic?: Paint
  round?: boolean; jut?: number; reach?: number
  base?: Base[]; canopy?: [number, string]; rail?: Rail; awning?: string[]; sunshade?: string
  cornice?: [depth: number, height: number, colour: string]
  /** Colour of the top floor, thin lines between the floors, coloured bands at these floors. */
  top?: Paint; line?: string; bands?: [string, number[]]
  zones?: Zone[]; first?: boolean; brackets?: boolean; pergola?: string; rustic?: boolean
  /** Classical buildings with columns are drawn apart. */
  temple?: 'bank' | 'treasury'; tall?: number
  /** Two pillars over two floors at the rounded corner. */
  pillars?: boolean
}
const BARS: Rail = { k: 0, c: '#2b2c2e' }, WHITE: Rail = { k: 0, c: '#eceae4' }
const brick = (c: string): Paint => ({ c, m: 'brick' }), stone = (c: string): Paint => ({ c, m: 'stone' }), plain = (c: string): Paint => ({ c })

export const LOOKS: Look[] = [
  // East side, from north to south
  { name: 'long block', at: [-312, -497], s: 193, wall: brick('#8d7a6e'), pier: brick('#7f6c61'), trim: '#e9e2d2', parapet: '#e6dfce', main: [[50, '(Pssss)*P'], [0, 's*']], side: 's..ww..ww', upper: '(ww.)*', base: [{ k: 'rib', c: '#a9937c', band: '#efeae0' }, { k: 'gallery', c: '#8f7f72' }], canopy: [1.3, '#4b443f'], awning: ['#b5432c', '#c8602f', '#a8382c'], jut: 0.5, cornice: [0.5, 0.35, '#e6dfce'] },
  { name: 'cream bands', at: [-311, -421], s: 180, wall: plain('#e6dac8'), third: brick('#9c4a3a'), trim: '#efe6d6', parapet: '#e8dccb', main: [[0, 'S*']], side: '(SSSb)*Rp', base: [{ k: 'win', c: '#5a5450' }], canopy: [0.5, '#4a4643'], rail: WHITE, jut: 0.45, cornice: [0.75, 0.4, '#e4d9c7'], frame: '#5b5852' },
  { name: 'burgundy', at: [-315, -408], s: 146, wall: plain('#7c2c32'), trim: '#f1ebe0', main: [[0, 'twww']], side: '(wtw)*', corner: ['T'], round: true, rail: WHITE, cornice: [0.6, 0.45, '#f1ebe0'], attic: plain('#7c2c32'), upper: 'w*' },
  { name: 'white piers', at: [-310, -376], s: 168, wall: plain('#ebe4d3'), pier: plain('#f2eee4'), trim: '#efe8d8', parapet: '#eadfc8', main: [[0, 'sssPsssPsss']], side: '(dp)*', corner: ['s'], deep: '#51616b', base: [{ k: 'slit', c: '#aab0b2' }, { k: 'slit', c: '#aab0b2' }], jut: 0.7, cornice: [0.4, 0.4, '#efe8d8'] },
  { name: 'pink grid', at: [-314, -342], s: 16, wall: plain('#e2d2b8'), alt: brick('#b05e4f'), trim: '#e9dcc6', main: [[10, 'bqqqqqb'], [0, 'q*']], side: '(qq)*', corner: ['b'], upper: 'q*', rail: BARS, base: [{ k: 'win', c: '#dccdb3', band: '#24427c' }, { k: 'win', c: '#dccdb3', band: '#24427c' }], jut: 0.35, reach: 1.1, attic: plain('#e2d2b8'), cornice: [0.35, 0.3, '#e9dcc6'] },
  { name: 'round bays', at: [-310, -308], s: 25, wall: brick('#bb7065'), alt: plain('#d6b088'), trim: '#f4eee0', frame: '#24453c', main: [[0, 'owowrowowrowo']], side: '(wowr)*o', corner: ['r'], round: true, rail: WHITE, base: [{ k: 'win', c: '#ece4d2', band: '#ece4d2' }], rustic: true, top: plain('#d6b088'), cornice: [0.7, 0.5, '#f4eee0'], attic: plain('#d6b088') },
  { name: 'Banco de España', at: [-294, -267], s: 137, wall: stone('#d9c8a4'), trim: '#e2d3b2', main: [[0, 'w*']], side: 'w*', temple: 'bank', tall: 1.36 },
  { name: 'yellow balconies', at: [-305, -236], s: 92, wall: plain('#ead6a4'), alt: plain('#eceae2'), trim: '#efe2bd', main: [[0, 'bbbo']], side: 'b*', corner: ['b'], rail: { k: 1, c: '#efece4' }, base: [{ k: 'glass', c: '#1f3d33' }], jut: 0.3, reach: 1.25, cornice: [0.4, 0.35, '#efe2bd'], upper: 't*', attic: plain('#eceae2') },
  { name: 'ochre parapets', at: [-306, -217], s: 229, wall: brick('#8f4636'), alt: plain('#e0c48e'), trim: '#d9bd89', parapet: '#dcbd85', deep: '#8f4636', main: [[12, 'hlhh'], [0, 'hhh']], side: 'w*', base: [{ k: 'slit', c: '#dfc596' }], canopy: [1, '#33373f'], rail: BARS, jut: 0.8, cornice: [0.3, 0.3, '#d9bd89'], upper: 'l*', attic: brick('#8f4636') },
  { name: 'white bars', at: [-303, -191], s: 90, wall: plain('#e2dfd7'), trim: '#e9e6df', main: [[12, 'Ibbbbb'], [0, 'b*']], side: 'b*', corner: ['b'], rail: WHITE, base: [{ k: 'win', c: '#a89c89' }], canopy: [0.4, '#8f8676'], jut: 0.5, reach: 1, upper: 't*', cornice: [0.3, 0.3, '#e9e6df'] },
  { name: 'orange brick', at: [-299, -159], s: 112, wall: brick('#b4583c'), alt: plain('#e8dcc4'), trim: '#ecdfc6', main: [[0, 'wwwwlwww']], side: 'w*', corner: ['b', 'o'], round: true, rail: BARS, base: [{ k: 'glass', c: '#1d2022' }], canopy: [0.6, '#17191b'], jut: 0.7, reach: 1.15, cornice: [0.6, 0.3, '#e8dcc4'], deep: '#c9beac', upper: 't*', attic: plain('#ddd0ba') },
  { name: 'grey chamfers', at: [-294, -130], s: 149, wall: stone('#cfc2aa'), trim: '#d8ccb6', main: [[0, 'b']], side: 'bwwb', corner: ['T', 'T'], rail: WHITE, base: [{ k: 'win', c: '#6f5442' }], canopy: [0.4, '#e6e3dd'], jut: 0.7, line: '#b9ac95', cornice: [0.3, 0.3, '#d8ccb6'], upper: 'w*' },
  { name: 'tan brick', at: [-284, -85], s: 9, wall: brick('#b0936c'), trim: '#ece3d2', parapet: '#e9e4d8', main: [[13, 'wwB'], [8, 'Bww'], [0, 'B*']], side: 'w*', corner: ['B', 'B'], rail: BARS, base: [{ k: 'win', c: '#4a423c', band: '#2b6da3' }], canopy: [0.8, '#d9cfbd'], jut: 0.6, reach: 1.2, awning: ['#2d3a4e', '#4a4b52'], upper: 'B*', attic: brick('#b0936c'), cornice: [0.6, 0.45, '#d8c6a5'] },
  { name: 'dark red brick', at: [-274, -28], s: 110, wall: brick('#8a4438'), alt: plain('#d8ccb8'), trim: '#e3d8c4', main: [[0, 'wwwwwwb']], side: '(wwww)*', corner: ['b'], round: true, rail: WHITE, base: [{ k: 'win', c: '#4b4a48', band: '#1f3d7a' }], canopy: [0.4, '#8c8c8a'], jut: 0.4, reach: 1.35, sunshade: '#2f8f86', cornice: [0.6, 0.35, '#ddd1bd'], upper: 't*', attic: plain('#d8ccb8') },
  { name: 'curved brick', at: [-276, -9], s: 13, wall: brick('#b9623f'), trim: '#e6dccb', main: [[0, 'wbt']], side: 'bww', corner: ['T'], round: true, rail: BARS, base: [{ k: 'glass', c: '#e8e8e6' }], jut: 0.4, reach: 1.1, cornice: [0.45, 0.5, '#e6dccb'], upper: 't*', attic: plain('#e0d3bf') },
  { name: 'red eaves', at: [-264, 20], s: 103, wall: brick('#b58d68'), trim: '#a47d5b', frame: '#5c2226', main: [[0, 't*']], side: 't*', zones: [{ floors: 4 }, { floors: 9, main: 'l*', side: 'l*', rail: { k: 2, c: '#8fa6a6' } }], deep: '#6d5a4c', cornice: [1.7, 0.3, '#6e2628'], upper: 't*' },
  // West side, from north to south
  { name: 'corner terraces', at: [-352, -478], s: 129, wall: brick('#ab9f8e'), pier: plain('#e2dbcd'), trim: '#e6e0d4', parapet: '#e2ddd2', main: [[20, '(wbwwbwp)*bbb'], [0, 'b*']], side: '(ww)*b', corner: ['b'], rail: { k: 0, c: '#5d6b7b' }, base: [{ k: 'win', c: '#cdbfa8' }, { k: 'win', c: '#cdbfa8' }], canopy: [1.1, '#6b737b'], awning: ['#a8352b', '#b5402c', '#c26a34'], jut: 0.4, reach: 1.15, cornice: [0.5, 0.4, '#e6e0d4'], upper: '(ww.)*' },
  { name: 'Delegación de Hacienda', at: [-361, -414], s: 2, wall: stone('#dcc391'), trim: '#e3cda0', main: [[0, 'w*']], side: 'w*', temple: 'treasury', tall: 1.42 },
  { name: 'glass tower', at: [-357, -367], s: 171, wall: plain('#e8e6df'), trim: '#eceae4', frame: '#dfe0de', deep: '#59666a', main: [[8, 'g*'], [0, 'G']], side: '(gg)*G', corner: ['G', 'G'], bands: ['#c9942f', [5, 10]], base: [{ k: 'win', c: '#d8cfbd', band: '#4d2f2a' }], canopy: [0.4, '#4d2f2a'], jut: 0.8, cornice: [0.25, 0.35, '#e8e6df'], upper: 'w*' },
  { name: 'narrow tower', at: [-358, -339], s: 89, wall: plain('#e6ddcd'), pier: plain('#efe8db'), trim: '#efe8db', main: [[0, 'pwpwp']], side: '(ww.)*', upper: 'w*', base: [{ k: 'win', c: '#56504c', band: '#2a66a8' }], canopy: [0.5, '#7c2a22'], cornice: [0.25, 0.3, '#efe8db'], jut: 0.2 },
  { name: 'metal balconies', at: [-351, -316], s: 215, wall: plain('#d9a892'), alt: plain('#d39a84'), pier: plain('#f0ece4'), trim: '#f0ece4', parapet: '#dcdedd', main: [[14.5, 'BBBpqpqp'], [10, 'bbbw'], [0, 'B*']], side: 'B*', corner: ['B'], rail: WHITE, base: [{ k: 'win', c: '#5e4b41', band: '#1f7d74' }], canopy: [1, '#5a4a42'], jut: 0.4, reach: 1.35, awning: ['#1f7a5e', '#23806a'], upper: 'B*', attic: plain('#d9a892'), cornice: [1, 0.25, '#ecebe6'] },
  { name: 'teal glass', at: [-335, -203], s: 218, wall: plain('#7f6a5e'), trim: '#e4dac8', parapet: '#e3d9c6', frame: '#e6e8e8', deep: '#1f6470', main: [[0, 's*']], side: '(WW)*s', corner: ['s'], zones: [{ floors: 5, main: 'g*', side: 'g*', corner: 'g', wall: plain('#e2e4e2') }, { floors: 40 }], base: [{ k: 'win', c: '#b9a78f', band: '#a8262a' }], canopy: [0.3, '#2c2c2e'], jut: 0.5, awning: ['#a8412c'], cornice: [0.3, 0.3, '#e4dac8'], pergola: '#e4dac8', upper: 'w*', attic: plain('#7f6a5e') },
  { name: 'diamond lattice', at: [-327, -186], s: 130, wall: stone('#d4b480'), trim: '#cfae79', parapet: '#4d7499', deep: '#8c4534', main: [[0, 'yxyX']], side: 'x*', corner: ['s'], round: true, rail: { k: 0, c: '#d9d3c4' }, base: [{ k: 'win', c: '#3b3734', band: '#8f9499' }], jut: 0.75, brackets: true, cornice: [0.65, 0.25, '#a98953'], upper: 't*', attic: plain('#cdb184') },
  { name: 'stone joints', at: [-321, -150], s: 228, wall: stone('#d2bf9b'), trim: '#c6b28d', main: [[0, 'wbwwwwwwwbw']], side: 'w*', corner: ['w', 'w'], rail: BARS, line: '#a89573', top: plain('#b8553c'), base: [{ k: 'win', c: '#3a3330' }], canopy: [0.3, '#cbb48c'], jut: 0.85, awning: ['#1f8f7e'], cornice: [0.3, 0.3, '#c6b28d'], upper: 'w*', attic: plain('#d2bf9b') },
  { name: 'former Banco Exterior', pillars: true, at: [-332, -109], s: 238, wall: stone('#ece2d2'), alt: plain('#c0623f'), trim: '#efe6d8', main: [[0, 'wwlw']], side: 'wwlllwww', corner: ['w', 'w'], rail: { k: 2, c: '#5b87a5' }, base: [{ k: 'win', c: '#dbd0bd' }], rustic: true, top: plain('#c0623f'), cornice: [0.75, 0.6, '#ece2d2'], canopy: [0.55, '#dccfb9'], deep: '#d9cfc0', upper: 'w*', attic: stone('#ece2d2') },
  { name: 'cream lines', at: [-319, -94], s: 26, wall: plain('#eee0c4'), trim: '#efe4cd', frame: '#d9d9d5', main: [[0, 'GtttG']], side: 't*', line: '#57524d', base: [{ k: 'win', c: '#7b7670' }], canopy: [0.4, '#6d6a66'], rail: WHITE, jut: 0.35, cornice: [0.35, 0.2, '#6d6a66'], upper: 't*' },
  { name: 'former Banco Rural', at: [-315, -65], s: 100, wall: stone('#8d8167'), pier: stone('#a99b7e'), alt: brick('#96604a'), trim: '#a99b7e', parapet: '#e6e2d8', main: [[0, '(Pv)*P']], side: '(Pv)*P', corner: ['b'], round: true, rail: BARS, first: true, rustic: true, base: [{ k: 'win', c: '#8f8369' }], reach: 0.75, zones: [{ floors: 5 }, { floors: 9, main: 'b*', side: 'b*', corner: 'b', wall: brick('#96604a'), rail: { k: 0, c: '#ece8de' }, line: '#8d8167' }], cornice: [1, 0.35, '#96785f'], upper: 't*', attic: brick('#96604a') },
  { name: 'grey stucco', at: [-304, -34], s: 29, wall: plain('#948c7c'), pier: plain('#cfc3a8'), third: brick('#93463a'), trim: '#c9bda4', main: [[0, 'RpwwwpRpwp']], side: 'pwpwp', corner: ['T'], round: true, rail: BARS, base: [{ k: 'win', c: '#7d766a', band: '#23808a' }], cornice: [0.9, 0.35, '#bfb399'], upper: 'w*', attic: plain('#948c7c'), jut: 0.15 },
  { name: 'stone ribs', at: [-301, -17], s: 15, wall: stone('#cdbf9f'), pier: stone('#d9ccad'), trim: '#ddd0b2', deep: '#3d4142', main: [[0, '(pd)*p']], side: '(pd)*p', corner: ['b'], round: true, rail: { k: 0, c: '#ded3bb' }, base: [{ k: 'win', c: '#a69779' }], reach: 1.3, jut: 0.25, cornice: [0.6, 0.45, '#d8caab'], upper: 'd*', attic: stone('#cdbf9f') },
  { name: 'blue glass balconies', at: [-295, 13], s: 177, wall: stone('#e3d6bb'), alt: brick('#b2583c'), trim: '#e3d6bb', parapet: '#4a8fc0', main: [[0, '.bbb.']], side: 'o*', corner: ['R', 'R'], third: brick('#b2583c'), rail: { k: 2, c: '#2f86c6' }, line: '#d8c9ab', base: [{ k: 'win', c: '#33383a' }], canopy: [0.7, '#e2d6c0'], jut: 0.5, reach: 0.9, cornice: [0.4, 0.3, '#e3d6bb'], pergola: '#c98a72', upper: 'o*', attic: brick('#b2583c') },
]
/** The first sixteen stand on the east side, so their fronts look west. */
const east = (l: Look) => LOOKS.indexOf(l) < 16
const NEAR = 80
/** Which of the real buildings is this? Most of the city is none of them. */
export function lookOf(b: Pick<Building, 's' | 'r' | 'own'>): Look | null {
  if (b.own !== undefined) return null // has its own front, see oldtown.ts
  const x = b.r[0][0], z = b.r[0][1]
  if (b.s < 0 || x < -420 || x > -220 || z < -580 || z > 70) return null
  return LOOKS.find(l => l.s === b.s && Math.hypot(l.at[0] - x, l.at[1] - z) < NEAR) ?? null
}
/** Heights in the land registry are counted in floors. The two classical buildings have much higher ones. */
export const heightOf = (b: Building, l: Look) => b.h * (l.tall ?? 1)

// ---------------------------------------------------------------- shapes along a front

export type P2 = [number, number]
/** A row of walls. Places are given in metres along it, and metres in front of it. */
export class Row {
  at: number[] = [0]
  private n: P2[] = []
  private corner: P2[] = []
  constructor(private p: P2[], private soft: boolean[]) {
    for (let i = 0; i + 1 < p.length; i++) {
      const dx = p[i + 1][0] - p[i][0], dz = p[i + 1][1] - p[i][1], l = Math.hypot(dx, dz) || 1
      this.at.push(this.at[i] + l)
      this.n.push([-dz / l, dx / l])
    }
    p.forEach((_, i) => {
      const a = this.n[Math.max(0, i - 1)], b = this.n[Math.min(this.n.length - 1, i)], k = 1 / Math.max(0.5, 1 + a[0] * b[0] + a[1] * b[1])
      this.corner.push([(a[0] + b[0]) * k, (a[1] + b[1]) * k])
    })
  }
  get length() { return this.at[this.at.length - 1] }
  /** Straight pieces between a and b: where they begin and end, and which wall they belong to. */
  pieces(a: number, b: number) {
    const out: [number, number, number][] = []
    for (let i = 0; i < this.n.length; i++) {
      const from = Math.max(a, this.at[i]), to = Math.min(b, this.at[i + 1])
      if (to - from > 1e-3) out.push([from, to, i])
    }
    return out
  }
  point(s: number, d: number, i: number): P2 {
    for (const k of [i, i + 1]) if (Math.abs(s - this.at[k]) < 1e-3) return [this.p[k][0] + this.corner[k][0] * d, this.p[k][1] + this.corner[k][1] * d]
    const [nx, nz] = this.n[i], t = s - this.at[i]
    return [this.p[i][0] + nz * t + nx * d, this.p[i][1] - nx * t + nz * d]
  }
  normal(s: number, i: number): P2 {
    for (const k of [i, i + 1]) if (this.soft[k] && Math.abs(s - this.at[k]) < 1e-3) { const [x, z] = this.corner[k], l = Math.hypot(x, z); return [x / l, z / l] }
    return this.n[i]
  }
  wall(s: number) { let i = 0; while (i + 1 < this.n.length && s > this.at[i + 1] - 1e-3) i++; return i }
}
const memo = new Map<string, THREE.Color>()
/** The film-like colours of the game make everything stronger, so these are taken back a little. */
export const colour = (c: string) => {
  let k = memo.get(c)
  if (!k) { const o = { h: 0, s: 0, l: 0 }; memo.set(c, (k = new THREE.Color(c))); k.getHSL(o, THREE.SRGBColorSpace); k.setHSL(o.h, o.s * 0.62, Math.min(0.97, o.l * 1.04 + 0.01), THREE.SRGBColorSpace) }
  return k
}
/** Undersides only get light from the street, which is grey. */
const below = new Map<string, string>()
export const under = (c: string) => { let k = below.get(c); if (!k) below.set(c, (k = '#' + new THREE.Color(c).lerp(new THREE.Color('#a9a7a2'), 0.7).getHexString())); return k }
const sheet = (p: Paint) => (p.m === 'brick' ? L.brickwork : p.m ? L.stone : L.plain)

/** Draws on a row. body is always seen, mid holds edges and frames that are too thin from far away, fine is for close by, rails are half open. */
export class Draw {
  cell = 0
  constructor(readonly row: Row, readonly body: Batch, readonly mid: Batch, readonly fine: Batch, readonly rails: Batch, readonly dice: () => number) {}
  panel(a: number, b: number, y0: number, y1: number, d: number, c: string, layer: number = L.plain, t = this.body, dim = 1) {
    if (b - a < 0.01 || y1 - y0 < 0.01) return
    const k = colour(c)
    for (const [f, e, i] of this.row.pieces(a, b)) {
      const p = this.row.point(f, d, i), q = this.row.point(e, d, i), m = this.row.normal(f, i), n = this.row.normal(e, i), at = t.count
      t.vert(p[0], y0, p[1], m[0], 0, m[1], k, 0.1, 0.1, layer, dim); t.vert(q[0], y0, q[1], n[0], 0, n[1], k, 0.1, 0.1, layer, dim)
      t.vert(q[0], y1, q[1], n[0], 0, n[1], k, 0.1, 0.1, layer, dim); t.vert(p[0], y1, p[1], m[0], 0, m[1], k, 0.1, 0.1, layer, dim)
      t.idx.push(at, at + 1, at + 2, at, at + 2, at + 3)
    }
  }
  /** Glass with its frame. Each has its own number, so blinds and lights differ. clear: never a blind. */
  glass(a: number, b: number, y0: number, y1: number, d: number, frame: string, many = 1, clear = false) {
    const k = colour(frame), t = this.body
    for (let w = 0; w < many; w++) {
      const f0 = a + ((b - a) * w) / many, e0 = a + ((b - a) * (w + 1)) / many, u0 = 1 + ((this.cell * 7) % 89), v0 = (this.cell++ % 61) + (clear ? 100 : 0), layer = ((e0 - f0) / (y1 - y0) > 1.15 ? L.pane3 : L.pane2) + (((this.cell * 5) % 44) + 0.5) / 100 // the rest says which lights are on
      for (const [f, e, i] of this.row.pieces(f0, e0)) {
        const p = this.row.point(f, d, i), q = this.row.point(e, d, i), m = this.row.normal(f, i), n = this.row.normal(e, i), at = t.count, u = u0 + ((f - f0) / (e0 - f0)) * 0.998 + 0.001, w1 = u0 + ((e - f0) / (e0 - f0)) * 0.998 + 0.001
        t.vert(p[0], y0, p[1], m[0], 0, m[1], k, u, v0 + 0.001, layer); t.vert(q[0], y0, q[1], n[0], 0, n[1], k, w1, v0 + 0.001, layer)
        t.vert(q[0], y1, q[1], n[0], 0, n[1], k, w1, v0 + 0.999, layer); t.vert(p[0], y1, p[1], m[0], 0, m[1], k, u, v0 + 0.999, layer)
        t.idx.push(at, at + 1, at + 2, at, at + 2, at + 3)
      }
    }
  }
  /** A level strip between two depths. */
  flat(a: number, b: number, y: number, d0: number, d1: number, c: string, down = false, t = this.mid, layer: number = L.plain, dim = 1) {
    if (b - a < 0.01) return
    const k = colour(c)
    for (const [f, e, i] of this.row.pieces(a, b)) {
      const q = [this.row.point(f, d1, i), this.row.point(e, d1, i), this.row.point(e, d0, i), this.row.point(f, d0, i)], at = t.count
      for (const p of down ? [q[3], q[2], q[1], q[0]] : q) t.vert(p[0], y, p[1], 0, down ? -1 : 1, 0, k, 0.1, 0.1, layer, dim)
      t.idx.push(at, at + 1, at + 2, at, at + 2, at + 3)
    }
  }
  /** An upright end, seen from further along (1) or from before it (-1). */
  end(s: number, y0: number, y1: number, d0: number, d1: number, c: string, side: 1 | -1, t = this.mid, layer: number = L.plain, dim = 1) {
    if (y1 - y0 < 0.01 || d1 - d0 < 0.005) return
    const i = side > 0 ? Math.max(0, this.row.wall(s - 0.01)) : this.row.wall(s + 0.01), p = this.row.point(s, d1, i), q = this.row.point(s, d0, i), l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1
    const n = [((p[1] - q[1]) / l) * side, (-(p[0] - q[0]) / l) * side], k = colour(c), at = t.count, [f, e] = side > 0 ? [p, q] : [q, p]
    for (const [r, y] of [[f, y0], [e, y0], [e, y1], [f, y1]] as const) t.vert(r[0], y, r[1], n[0], 0, n[1], k, 0.1, 0.1, layer, dim)
    t.idx.push(at, at + 1, at + 2, at, at + 2, at + 3)
  }
  box(a: number, b: number, y0: number, y1: number, d0: number, d1: number, c: string, t = this.body, layer: number = L.plain) {
    this.panel(a, b, y0, y1, d1, c, layer, t)
    const e = t === this.body && d1 - d0 < 0.7 ? this.mid : t // big ledges are always seen whole
    this.flat(a, b, y1, d0, d1, c, false, e, layer)
    this.flat(a, b, y0, d0, d1, under(c), true, e, layer, 0.85)
    this.end(a, y0, y1, d0, d1, c, -1, e, layer)
    this.end(b, y0, y1, d0, d1, c, 1, e, layer)
  }
  rail(a: number, b: number, y0: number, y1: number, d: number, r: Rail, d0 = d) {
    const k = colour(r.c), t = this.rails
    const quad = (p: P2, q: P2, n: P2, u0: number, u1: number) => {
      const at = t.count
      t.vert(p[0], y0, p[1], n[0], 0, n[1], k, u0, 0, r.k); t.vert(q[0], y0, q[1], n[0], 0, n[1], k, u1, 0, r.k); t.vert(q[0], y1, q[1], n[0], 0, n[1], k, u1, 1, r.k); t.vert(p[0], y1, p[1], n[0], 0, n[1], k, u0, 1, r.k)
      t.idx.push(at, at + 1, at + 2, at, at + 2, at + 3)
    }
    const all = this.row.pieces(a, b)
    for (const [f, e, i] of all) quad(this.row.point(f, d, i), this.row.point(e, d, i), this.row.normal((f + e) / 2, i), f, e)
    if (d - d0 > 0.1) for (const [s, i, w] of [[a, all[0][2], -1], [b, all[all.length - 1][2], 1]] as const) {
      const n = this.row.normal(s, i)
      quad(this.row.point(s, d0, i), this.row.point(s, d, i), [-n[1] * w, n[0] * w], 0, d - d0)
    }
  }
  /** A round column in front of the wall. */
  column(s: number, d: number, y0: number, y1: number, r: number, c: string, slim = 0.86) {
    const i = this.row.wall(s), [x, z] = this.row.point(s, d, i), t = this.body, k = colour(c), n = 12, at = t.count
    for (let j = 0; j <= n; j++) {
      const a = (j / n) * Math.PI * 2, cx = Math.cos(a), cz = Math.sin(a)
      t.vert(x + cx * r, y0, z + cz * r, cx, 0, cz, k, 0.1, 0.1, L.plain); t.vert(x + cx * r * slim, y1, z + cz * r * slim, cx, 0, cz, k, 0.1, 0.1, L.plain)
      if (j < n) t.idx.push(at + j * 2, at + j * 2 + 1, at + j * 2 + 2, at + j * 2 + 1, at + j * 2 + 3, at + j * 2 + 2)
    }
  }
}

// ---------------------------------------------------------------- bays

const WIDE: Record<string, number> = { w: 2.9, o: 2.9, R: 2.9, n: 2.1, t: 3.5, T: 3.4, W: 3.5, v: 2.6, s: 2.5, S: 3.6, h: 3.4, g: 1.75, d: 1.9, q: 2.4, x: 3, X: 4.6, y: 3.1, b: 3.7, B: 3.9, l: 3.6, G: 3.4, r: 3.1, P: 1.5, p: 0.7, I: 1.2, '.': 1.8 }
interface Bay { k: string; a: number; b: number }
/** Fits a pattern on a front: what is in brackets, or the letter before the star, is repeated as often as it fits. */
export function bays(pattern: string, long: number): string {
  const m = pattern.match(/^(.*?)(?:\(([^)]*)\)|(.))\*(.*)$/)
  if (!m) return pattern
  const [, before, group, one, after] = m, part = group ?? one, wide = (s: string) => [...s].reduce((n, c) => n + (WIDE[c] ?? 3), 0)
  return before + part.repeat(Math.max(before || after ? 0 : 1, Math.round((long - wide(before + after)) / wide(part)))) + after
}
function spread(pattern: string, a: number, b: number): Bay[] {
  const all = [...bays(pattern, b - a)].filter(c => c !== ' '), total = all.reduce((n, c) => n + (WIDE[c] ?? 3), 0)
  // Ribs and piers keep their width, the rest shares what is left.
  const fixed = all.filter(c => 'PpI'.includes(c)).reduce((n, c) => n + WIDE[c], 0), k = fixed < (b - a) * 0.5 && total > fixed ? (b - a - fixed) / (total - fixed) : 0
  let s = a
  return all.map(c => { const w = k ? WIDE[c] * ('PpI'.includes(c) ? 1 : k) : (WIDE[c] / total) * (b - a), bay = { k: c, a: s, b: s + w }; s += w; return bay })
}

function band(g: Draw, l: Look, list: Bay[], y0: number, floors: number, high: number, J: number, wall: Paint, z: Zone, from: number, last: boolean) {
  const yt = y0 + floors * high, trim = l.trim, frame = z.frame ?? l.frame ?? '#e4e4e0', rail = z.rail ?? l.rail ?? BARS, parapet = z.parapet ?? l.parapet ?? l.trim, reach = l.reach ?? 1.05, deep = l.deep ?? wall.c, dice = g.dice
  const hang = (a: number, b: number, y: number, d: number, chance: number) => {
    if (!l.awning || dice() > chance) return
    const c = l.awning[Math.floor(dice() * l.awning.length)], out = 0.75 + dice() * 0.35, k = colour(c), t = g.fine
    for (const [f, e, i] of g.row.pieces(a + 0.1, b - 0.1)) {
      const p = g.row.point(f, d, i), q = g.row.point(e, d, i), p1 = g.row.point(f, d + out, i), q1 = g.row.point(e, d + out, i), n = g.row.normal(f, i)
      t.quad([[p1[0], y - 0.6, p1[1]], [q1[0], y - 0.6, q1[1]], [q[0], y, q[1]], [p[0], y, p[1]]], [n[0] * 0.5, 0.86, n[1] * 0.5], k, L.plain, true)
    }
    g.panel(a + 0.1, b - 0.1, y - 0.8, y - 0.6, d + out, c, L.plain, g.fine)
  }
  const cooler = (s: number, y: number, d: number, chance: number) => {
    if (dice() > chance) return
    g.box(s, s + 0.78, y, y + 0.54, d, d + 0.3, '#dcdad4', g.fine)
    g.panel(s + 0.08, s + 0.52, y + 0.06, y + 0.48, d + 0.31, '#77787a', L.plain, g.fine)
  }
  const lit = (f: number, p: Paint): Paint => (l.top && last && f === floors - 1 ? l.top : p)
  /** Wall of one bay with a window on every floor. */
  const windows = (a: number, b: number, w: number, sill: number, tall: number, p: Paint, many = 1, set = 0.2, framed = true, small = false) => {
    const m = (a + b) / 2, x0 = Math.max(a + 0.12, m - w / 2), x1 = Math.min(b - 0.12, m + w / 2)
    for (const [f0, f1] of l.top && last && floors > 1 ? [[0, floors - 1], [floors - 1, floors]] : [[0, floors]]) { const q = lit(f0, p); g.panel(a, x0, y0 + f0 * high, y0 + f1 * high, J, q.c, sheet(q)); g.panel(x1, b, y0 + f0 * high, y0 + f1 * high, J, q.c, sheet(q)) }
    for (let f = 0; f < floors; f++) {
      const y = y0 + f * high, q = lit(f, p), s = sheet(q), w0 = y + sill, w1 = Math.min(y + high - 0.25, w0 + tall)
      g.panel(x0, x1, y, w0, J, q.c, s); g.panel(x0, x1, w1, y + high, J, q.c, s)
      g.glass(x0, x1, w0, w1, J - set, frame, many)
      g.end(x0, w0, w1, J - set, J, trim, 1, g.mid, L.plain, 0.86); g.end(x1, w0, w1, J - set, J, trim, -1, g.mid, L.plain, 0.86)
      g.flat(x0, x1, w0, J - set, J, trim); g.flat(x0, x1, w1, J - set, J, trim, true, g.mid, L.plain, 0.7)
      if (framed) { // a light frame stands a little out of the wall
        const e = 0.13, d = J + 0.05
        g.panel(x0 - e, x0, w0 - e, w1 + e, d, trim, L.plain, g.mid); g.panel(x1, x1 + e, w0 - e, w1 + e, d, trim, L.plain, g.mid)
        g.panel(x0, x1, w1, w1 + e, d, trim, L.plain, g.mid); g.box(x0 - e, x1 + e, w0 - e, w0, J, J + 0.12, trim, g.mid)
      }
      if (small) g.rail(x0 - 0.05, x1 + 0.05, w0 + 0.02, w0 + 0.85, J + 0.12, rail, J)
      if (l.sunshade && framed && dice() < 0.4) {
        const n = g.row.normal(x0, g.row.wall(m)), i = g.row.wall(m), p0 = g.row.point(x0, J + 0.06, i), q0 = g.row.point(x1, J + 0.06, i), p1 = g.row.point(x0, J + 0.55, i), q1 = g.row.point(x1, J + 0.55, i)
        g.fine.quad([[p1[0], w1 - 0.75, p1[1]], [q1[0], w1 - 0.75, q1[1]], [q0[0], w1, q0[1]], [p0[0], w1, p0[1]]], [n[0] * 0.6, 0.8, n[1] * 0.6], colour(l.sunshade), L.plain, true)
      }
      cooler(x0 + 0.1, w0 - 0.78, J, framed ? 0.06 : 0)
    }
  }
  /** Parts next to each other share one balcony, also around a corner. */
  const runs = (kinds: string) => {
    const out: { a: number; b: number; k: string }[] = []
    for (const y of list) if (kinds.includes(y.k)) { const o = out[out.length - 1]; if (o && o.k === y.k && Math.abs(o.b - y.a) < 0.01) o.b = y.b; else out.push({ ...y }) }
    return out
  }
  for (const { a, b, k } of list) {
    const w = b - a, m = (a + b) / 2
    if (k === 'w') windows(a, b, 1.25, 0.95, 1.4, wall)
    else if (k === 'o') windows(a, b, 1.25, 0.95, 1.4, l.alt ?? wall)
    else if (k === 'R') windows(a, b, 1.35, 0.95, 1.4, l.third ?? wall)
    else if (k === 'n') windows(a, b, 0.8, 0.95, 1.4, wall)
    else if (k === 't' || k === 'W') windows(a, b, w * 0.72, 0.9, 1.45, wall, 1, 0.2, k === 't')
    else if (k === 'T') windows(a, b, w * 0.86, 0.9, 1.55, wall, 2, 0.18, true, l.rail === BARS)
    else if (k === 'v') windows(a, b, 1.25, 0.5, 2.05, wall, 1, 0.22, true, true)
    else if (k === 'P') { g.box(a, b, y0, yt, J - 0.1, J + 0.22, (l.pier ?? wall).c, g.body, sheet(l.pier ?? wall)) }
    else if (k === 'p') { g.box(a, b, y0, yt, J - 0.1, J + 0.16, (l.pier ?? wall).c, g.body, sheet(l.pier ?? wall)) }
    else if (k === 'I') g.box(a, b, y0, yt, J, J + reach, '#a8443a')
    else if (k === '.') for (let f = 0; f < floors; f++) { const q = lit(f, wall); g.panel(a, b, y0 + f * high, y0 + (f + 1) * high, J, q.c, sheet(q)) }
    else if (k === 'q') { // brick between the windows, in a light grid
      const p = l.alt ?? wall
      for (let f = 0; f < floors; f++) {
        const y = y0 + f * high, x0 = a + 0.28, x1 = b - 0.28
        g.panel(a, x0, y, y + high, J, wall.c, sheet(wall)); g.panel(x1, b, y, y + high, J, wall.c, sheet(wall))
        g.panel(x0, x1, y, y + 0.22, J, wall.c, sheet(wall)); g.panel(x0, x1, y + 0.22, y + 1.02, J - 0.06, p.c, sheet(p))
        g.glass(x0, x1, y + 1.02, y + high, J - 0.14, frame)
        g.flat(x0, x1, y + 1.02, J - 0.14, J - 0.06, trim); g.flat(x0, x1, y + 0.22, J - 0.06, J, wall.c)
        g.end(x0, y + 0.22, y + high, J - 0.14, J, wall.c, 1, g.mid, L.plain, 0.86); g.end(x1, y + 0.22, y + high, J - 0.14, J, wall.c, -1, g.mid, L.plain, 0.86)
        g.flat(x0, x1, y + high, J - 0.14, J, wall.c, true, g.mid, L.plain, 0.7)
      }
    } else if (k === 'd') { // windows and dark panels in a tall groove
      const x0 = a + 0.08, x1 = b - 0.08, d = J - 0.12
      g.end(a, y0, yt, d, J, wall.c, 1, g.mid, L.plain, 0.86); g.end(b, y0, yt, d, J, wall.c, -1, g.mid, L.plain, 0.86)
      for (let f = 0; f < floors; f++) {
        const y = y0 + f * high
        g.panel(a, b, y, y + 0.12, d + 0.04, trim); g.panel(a, b, y + 0.12, y + 1.05, d + 0.02, (f + g.cell) % 5 ? deep : '#7a6a55')
        g.glass(x0, x1, y + 1.05, y + high, d, frame); g.panel(a, x0, y + 1.05, y + high, d + 0.02, trim); g.panel(x1, b, y + 1.05, y + high, d + 0.02, trim)
      }
    } else if (k === 'g') { // curtain wall
      for (let f = 0; f < floors; f++) {
        const y = y0 + f * high, at = from + f, gold = l.bands?.[1].includes(at)
        g.panel(a, b, y, y + 0.95, J, gold ? l.bands![0] : deep); g.glass(a, b, y + 0.95, y + high, J, frame)
        g.panel(a, b, y + 0.92, y + 0.98, J + 0.03, trim); g.panel(a, b, y - 0.03, y + 0.05, J + 0.03, trim)
      }
      g.box(a - 0.045, a + 0.045, y0, yt, J - 0.02, J + 0.1, trim)
      if (Math.abs(b - list[list.length - 1].b) < 0.01) g.box(b - 0.045, b + 0.045, y0, yt, J - 0.02, J + 0.1, trim)
    } else if (k === 'x' || k === 'X' || k === 'y') { // lattice of stone with points like diamonds
      const e = 0.42, parts: [number, number][] = k === 'X' ? [[a + e, m - 0.12], [m + 0.12, b - e]] : [[a + e, b - e]], back = k === 'y' ? 1.35 : 0.22
      for (let f = 0; f < floors; f++) {
        const y = y0 + f * high, w0 = y + 0.52, w1 = y + high
        g.panel(a, a + e, y, y + high, J, wall.c, L.stone); g.panel(b - e, b, y, y + high, J, wall.c, L.stone); g.panel(a + e, b - e, y, w0, J, wall.c, L.stone)
        if (k === 'X') g.panel(m - 0.12, m + 0.12, w0, w1, J - 0.05, l.parapet ?? trim)
        for (const [x0, x1] of parts) {
          if (k === 'y') { g.panel(x0, x1, w0, w1, J - back, deep, L.brickwork, g.body, 0.75); g.glass(x0 + 0.25, x1 - 0.7, w0, w1 - 0.35, J - back + 0.04, frame) }
          else g.glass(x0, x1, w0, w1 - 0.05, J - back, frame)
          g.end(x0, w0, w1, J - back, J, k === 'y' ? deep : wall.c, 1, g.mid, L.plain, 0.8); g.end(x1, w0, w1, J - back, J, k === 'y' ? deep : wall.c, -1, g.mid, L.plain, 0.8)
          g.flat(x0, x1, w0, J - back, J, trim); g.flat(x0, x1, w1, J - back, J, trim, true, g.mid, L.plain, 0.7)
          g.rail(x0, x1, w0, w0 + 0.62, J - 0.03, rail)
        }
        const n = Math.max(2, Math.round((b - a) / 0.55)), t = g.fine, tone = colour(wall.c) // the points
        const pyramid = (s0: number, s1: number, p0: number, p1: number) => {
          const i = g.row.wall((s0 + s1) / 2), A = g.row.point(s0, J, i), B = g.row.point(s1, J, i), C = g.row.point((s0 + s1) / 2, J + 0.17, i), nn = g.row.normal((s0 + s1) / 2, i), mid = (p0 + p1) / 2, tx = nn[1], tz = -nn[0]
          const v = [[A[0], p0, A[1]], [B[0], p0, B[1]], [B[0], p1, B[1]], [A[0], p1, A[1]]], ns = [[nn[0] * 0.75, -0.66, nn[1] * 0.75], [nn[0] * 0.75 + tx * 0.66, 0, nn[1] * 0.75 + tz * 0.66], [nn[0] * 0.75, 0.66, nn[1] * 0.75], [nn[0] * 0.75 - tx * 0.66, 0, nn[1] * 0.75 - tz * 0.66]]
          for (let j = 0; j < 4; j++) {
            const at = t.count
            for (const q of [v[j], v[(j + 1) % 4], [C[0], mid, C[1]]]) t.vert(q[0], q[1], q[2], ns[j][0], ns[j][1], ns[j][2], tone, 0.1, 0.1, L.plain)
            t.idx.push(at, at + 1, at + 2)
          }
        }
        for (let j = 0; j < n; j++) pyramid(a + ((b - a) * j) / n, a + ((b - a) * (j + 1)) / n, y, y + 0.5)
        for (let j = 0; j < 5; j++) for (const s of [a, b - e]) pyramid(s + 0.01, s + e - 0.01, y + 0.52 + j * 0.51, y + 0.52 + (j + 1) * 0.51)
      }
    } else if (k === 'l') { // open recess with a rail
      const e = 0.12, back = 1.3
      for (let f = 0; f < floors; f++) {
        const y = y0 + f * high, shut = dice() < 0.4, q = lit(f, wall)
        g.panel(a, a + e, y, y + high, J, q.c, sheet(q)); g.panel(b - e, b, y, y + high, J, q.c, sheet(q)); g.panel(a + e, b - e, y, y + 0.2, J, trim)
        if (shut) { // many families closed theirs with glass
          g.panel(a + e, b - e, y + 0.2, y + 0.95, J - 0.08, parapet); g.glass(a + e, b - e, y + 0.95, y + high, J - 0.1, frame, 2)
          g.flat(a + e, b - e, y + 0.95, J - 0.1, J - 0.08, trim)
        } else {
          g.panel(a + e, b - e, y + 0.2, y + high, J - back, deep, L.plain, g.body, 0.7); g.glass(a + 0.7, b - 0.7, y + 0.2, y + 2.4, J - back + 0.04, frame, 2)
          g.end(a + e, y + 0.2, y + high, J - back, J, deep, 1, g.mid, L.plain, 0.72); g.end(b - e, y + 0.2, y + high, J - back, J, deep, -1, g.mid, L.plain, 0.72)
          g.flat(a + e, b - e, y + 0.2, J - back, J, '#a59a8a'); g.flat(a + e, b - e, y + high, J - back, J, trim, true, g.mid, L.plain, 0.6)
          hang(a + e, b - e, y + high - 0.1, J - 0.1, 0.35)
        }
        g.rail(a + e, b - e, y + 0.2, y + 1.18, J - 0.03, rail)
      }
    } else if (k === 'h') { // half of the parapet is a rail
      for (let f = 0; f < floors; f++) {
        const y = y0 + f * high, left = (f + Math.round(a)) % 2, x0 = left ? a : m, x1 = left ? m : b
        g.box(a, b, y - 0.08, y + 0.16, J - 0.4, J + 0.08, trim)
        g.panel(x0, x1, y + 0.16, y + 0.95, J, parapet); g.flat(x0, x1, y + 0.95, J - 0.1, J, parapet); g.rail(left ? m : a, left ? b : m, y + 0.16, y + 1, J, rail)
        g.glass(a, b, y + 0.16, y + high - 0.08, J - 0.12, frame, 2)
      }
      g.box(a - 0.07, a + 0.07, y0, yt, J - 0.2, J + 0.06, deep)
    } else if (k === 's' || k === 'S') { // strips of windows between parapets
      const e = k === 'S' ? 0.36 : 0, ribbed = l.name === 'long block'
      for (let f = 0; f < floors; f++) {
        const y = y0 + f * high, h0 = y + (ribbed ? 1.1 : 0.98), q = lit(f, { c: parapet })
        g.panel(a, b, y - 0.12, h0, J + 0.12, q.c); g.flat(a, b, h0, J - 0.2, J + 0.12, trim); g.flat(a, b, y - 0.12, J - 0.2, J + 0.12, q.c, true, g.mid, L.plain, 0.7)
        if (ribbed) for (const o of [0.12, 0.62]) g.box(a, b, y + o, y + o + 0.12, J + 0.1, J + 0.26, '#f3eee2')
        if (e) { g.panel(a, a + e, h0, y + high - 0.12, J, wall.c, sheet(wall)); g.panel(b - e, b, h0, y + high - 0.12, J, wall.c, sheet(wall)) }
        if (!ribbed && e === 0 && dice() < 0.14 && a > list[0].a) { // still an open terrace
          g.panel(a, b, h0, y + high - 0.12, J - 1.3, '#8b5a48', L.plain, g.body, 0.6); g.flat(a, b, y + high - 0.12, J - 1.3, J - 0.2, '#b8a894', true, g.mid, L.plain, 0.6)
          g.end(a, h0, y + high - 0.12, J - 1.3, J - 0.1, '#8b5a48', 1, g.mid, L.plain, 0.6); g.end(b, h0, y + high - 0.12, J - 1.3, J - 0.1, '#8b5a48', -1, g.mid, L.plain, 0.6)
        } else g.glass(a + e, b - e, h0, y + high - 0.12, J - 0.12, frame)
        hang(a, b, y + high - 0.14, J, 0.22)
      }
      if (rail.k === 0 && l.round && parapet !== trim) for (let f = 0; f < floors; f++) g.rail(a, b, y0 + f * high + 0.98, y0 + f * high + 1.5, J + 0.1, rail)
    } else if (k === 'b' || k === 'B') { // the wall behind the balconies
      for (let f = 0; f < floors; f++) {
        const y = y0 + f * high, wide_ = w * 0.78, x0 = m - wide_ / 2, x1 = m + wide_ / 2, w1 = y + 2.35
        g.panel(a, x0, y, y + high, J, wall.c, sheet(wall)); g.panel(x1, b, y, y + high, J, wall.c, sheet(wall)); g.panel(x0, x1, w1, y + high, J, wall.c, sheet(wall))
        g.glass(x0, x1, y + 0.05, w1, J - 0.12, frame, 2)
        g.end(x0, y, w1, J - 0.12, J, trim, 1, g.mid, L.plain, 0.86); g.end(x1, y, w1, J - 0.12, J, trim, -1, g.mid, L.plain, 0.86); g.flat(x0, x1, w1, J - 0.12, J, trim, true, g.mid, L.plain, 0.7)
      }
    } else if (k === 'G') { // balconies closed with glass
      const d = J + 0.85, e = 0.18
      for (let f = 0; f < floors; f++) {
        const y = y0 + f * high
        g.panel(a, b, y, y + high, J, wall.c, sheet(wall), g.body, 0.8)
        g.box(a + e, b - e, y - 0.1, y + 0.1, J, d + 0.05, '#6f6c68'); g.panel(a + e, b - e, y + 0.1, y + 0.95, d, trim); g.glass(a + e, b - e, y + 0.95, y + high - 0.1, d, frame, 2)
        for (const [s, o] of [[a + e, -1], [b - e, 1]] as const) { g.end(s, y + 0.1, y + 0.95, J, d, trim, o); g.end(s, y + 0.95, y + high - 0.1, J, d, '#7f8c93', o) }
        g.rail(a + e, b - e, y + 0.1, y + 1.05, d + 0.06, rail)
      }
    } else if (k === 'r') { // round bay with a curved window
      const n = 6, mid = g.row.wall(m), half = w / 2 - 0.12, alt = l.alt ?? wall, t = g.body, on = (j: number): [P2, P2] => {
        const q = (j / n) * Math.PI, s = m - Math.cos(q) * half, d = Math.sin(q) * 0.75, i = Math.abs(b - a) > 0.1 ? g.row.wall(s) : mid, N = g.row.normal(m, mid), T: P2 = [N[1], -N[0]], c = -Math.cos(q) * 0.75, o = Math.sin(q)
        const l_ = Math.hypot(c, o); return [g.row.point(s, J + d, i), [(T[0] * c + N[0] * o) / l_, (T[1] * c + N[1] * o) / l_]]
      }
      g.panel(a, b, y0, yt, J, alt.c, sheet(alt))
      const strip = (f0: number, f1: number, c: string, layer: number, glass = false) => {
        const u0 = 1 + ((g.cell * 7) % 89), v0 = g.cell++ % 61, kk = colour(c)
        for (let j = 0; j < n; j++) {
          const [p, pn] = on(j), [q, qn] = on(j + 1), at = t.count, ua = glass ? u0 + 0.001 + (j / n) * 0.998 : 0.1, ub = glass ? u0 + 0.001 + ((j + 1) / n) * 0.998 : 0.1, va = glass ? v0 + 0.001 : 0.1, vb = glass ? v0 + 0.999 : 0.1
          t.vert(p[0], f0, p[1], pn[0], 0, pn[1], kk, ua, va, layer); t.vert(q[0], f0, q[1], qn[0], 0, qn[1], kk, ub, va, layer); t.vert(q[0], f1, q[1], qn[0], 0, qn[1], kk, ub, vb, layer); t.vert(p[0], f1, p[1], pn[0], 0, pn[1], kk, ua, vb, layer)
          t.idx.push(at, at + 1, at + 2, at, at + 2, at + 3)
        }
      }
      const cap = (y: number, c: string, down: boolean) => {
        const kk = colour(c), at = t.count, [x, z] = g.row.point(m, J, mid)
        t.vert(x, y, z, 0, down ? -1 : 1, 0, kk, 0.1, 0.1, L.plain, down ? 0.7 : 1)
        for (let j = 0; j <= n; j++) { const [p] = on(j); t.vert(p[0], y, p[1], 0, down ? -1 : 1, 0, kk, 0.1, 0.1, L.plain, down ? 0.7 : 1) }
        for (let j = 0; j < n; j++) t.idx.push(at, at + 1 + (down ? j + 1 : j), at + 1 + (down ? j : j + 1))
      }
      for (let f = 0; f < floors - 1; f++) { const y = y0 + f * high; strip(y, y + 0.85, alt.c, sheet(alt)); strip(y + 0.85, y + 2.55, frame, L.pane3 + (((g.cell * 5) % 44) + 0.5) / 100, true); strip(y + 2.55, y + high, alt.c, sheet(alt)) }
      const y = y0 + (floors - 1) * high
      cap(y0, alt.c, true); cap(y, trim, false); strip(y, y + 0.14, trim, L.plain); strip(y + 0.78, y + 0.92, trim, L.plain); cap(y + 0.92, trim, false)
      for (let j = 0; j <= n * 2; j++) { const [p] = on(j / 2), kk = colour(trim); for (const [dx, dz, nx, nz] of [[0.05, 0, 1, 0], [-0.05, 0, -1, 0], [0, 0.05, 0, 1], [0, -0.05, 0, -1]]) g.fine.quad([[p[0] + dx - Math.abs(dz) , y + 0.14, p[1] + dz - Math.abs(dx)], [p[0] + dx + Math.abs(dz), y + 0.14, p[1] + dz + Math.abs(dx)], [p[0] + dx + Math.abs(dz), y + 0.78, p[1] + dz + Math.abs(dx)], [p[0] + dx - Math.abs(dz), y + 0.78, p[1] + dz - Math.abs(dx)]], [nx, 0, nz], kk, L.plain, true) }
      g.glass(m - 0.65, m + 0.65, y + 0.2, y + 2.2, J + 0.03, frame)
    }
  }
  for (const o of runs('bB')) for (let f = 0; f < floors; f++) {
    const y = y0 + f * high, d = J + reach, solid = o.k === 'B', e = 0.1
    g.box(o.a + e, o.b - e, y - 0.12, y + 0.06, J - 0.02, d, trim)
    if (solid) {
      g.panel(o.a + e, o.b - e, y - 0.12, y + 0.82, d + 0.02, parapet); g.flat(o.a + e, o.b - e, y + 0.82, d - 0.1, d + 0.02, parapet)
      g.end(o.a + e, y - 0.12, y + 0.82, J, d + 0.02, parapet, -1); g.end(o.b - e, y - 0.12, y + 0.82, J, d + 0.02, parapet, 1)
      g.panel(o.b - e, o.b - e, 0, 0, 0, trim)
      g.rail(o.a + e, o.b - e, y + 0.82, y + 1.1, d - 0.02, { k: 1, c: rail.c }, J)
    } else g.rail(o.a + e, o.b - e, y + 0.06, y + 1.05, d - 0.03, rail, J)
    // Some are closed with glass or blinds, some have an awning.
    const n = Math.max(1, Math.round((o.b - o.a) / 3.6))
    for (let j = 0; j < n; j++) {
      const s0 = o.a + e + ((o.b - o.a - 2 * e) * j) / n, s1 = o.a + e + ((o.b - o.a - 2 * e) * (j + 1)) / n, what = dice()
      if (what < 0.34 && rail.k !== 2) {
        const h0 = y + (solid ? 0.82 : 0.08), h1 = y + high - 0.12
        g.glass(s0, s1, h0, h1, d - 0.09, frame, 2)
        g.end(s0, h0, h1, J, d - 0.09, '#8d979c', -1); g.end(s1, h0, h1, J, d - 0.09, '#8d979c', 1); g.end(s0, h0, h1, J, d - 0.09, '#8d979c', 1); g.end(s1, h0, h1, J, d - 0.09, '#8d979c', -1)
      } else hang(s0, s1, y + high - 0.14, J + 0.05, 0.4)
      cooler(s0 + 0.2, y + 1.7, J, 0.05)
    }
  }
  const lines = z.line ?? l.line
  if (lines) for (let f = 0; f <= floors; f++) for (const o of list) if (!'PpIbBlG'.includes(o.k)) g.panel(o.a, o.b, y0 + f * high - 0.05, y0 + f * high + 0.05, J + 0.03, lines)
}

// ---------------------------------------------------------------- one building

export const SPLIT = 4.1
const FLOOR = 3.1
export interface Edge { ax: number; az: number; bx: number; bz: number; kind: number; i: number }

/** Joins the walls along the streets into rows. Round corners take the place of cut ones. */
function rowsOf(b: Building, l: Look, covered: number) {
  const rows: { p: P2[]; soft: boolean[]; faces: { from: number; to: number; k: 'main' | 'side' | 'corner' }[] }[] = []
  let e = 0
  for (const r of b.r) {
    const n = r.length / 2, kinds = b.e.slice(e, e + n)
    e += n
    const open = (i: number) => kinds[(i + n) % n] === covered
    if (!kinds.some((_, i) => open(i))) continue
    let start = 0
    while (start < n && !(open(start) && !open(start - 1))) start++
    if (start === n) start = 0
    for (let k = 0; k < n;) {
      let i = (start + k) % n
      if (!open(i)) { k++; continue }
      const p: P2[] = [[r[2 * i], r[2 * i + 1]]]
      while (k < n && open(i)) { const j = (i + 1) % n; p.push([r[2 * j], r[2 * j + 1]]); k++; i = (start + k) % n }
      const len = (q: number) => Math.hypot(p[q + 1][0] - p[q][0], p[q + 1][1] - p[q][1]), dir = (q: number) => Math.atan2(p[q + 1][1] - p[q][1], p[q + 1][0] - p[q][0])
      const bend = (q: number) => { const t = dir(q) - dir(q - 1); return Math.abs(Math.atan2(Math.sin(t), Math.cos(t))) }
      const out: P2[] = [p[0]], soft = [false], faces: typeof rows[number]['faces'] = []
      const face = (from: number, to: number, corner: boolean) => {
        const t = dir(from), nx = -Math.sin(t), towards = nx * (east(l) ? -1 : 1)
        faces.push({ from: 0, to: 0, k: corner ? 'corner' : towards > 0.75 ? 'main' : 'side' }); void to
      }
      const marks: number[] = [0]
      for (let q = 0; q + 1 < p.length; q++) {
        const cut = len(q) < 5 && ((q > 0 && bend(q) > 0.35) || q === 0) && (q + 2 < p.length ? bend(q + 1) > 0.35 : true) && p.length > 2 && (q > 0 || len(q) < 3.6)
        const between = cut && q > 0 && q + 2 < p.length && len(q - 1) > 5 && len(q + 1) > 5
        if (between && l.round) { // from a cut corner to a round one that touches it
          const A = p[q - 1], B = p[q], C = p[q + 1], D = p[q + 2], d1x = B[0] - A[0], d1z = B[1] - A[1], d2x = C[0] - D[0], d2z = C[1] - D[1], det = d1x * d2z - d1z * d2x
          const u = ((C[0] - B[0]) * d2z - (C[1] - B[1]) * d2x) / det, X: P2 = [B[0] + d1x * u, B[1] + d1z * u], c1 = Math.hypot(X[0] - B[0], X[1] - B[1]), c2 = Math.hypot(X[0] - C[0], X[1] - C[1]), l1 = Math.hypot(d1x, d1z), l2 = Math.hypot(d2x, d2z)
          const from: P2 = [B[0] - (d1x / l1) * c1, B[1] - (d1z / l1) * c1], to: P2 = [C[0] - (d2x / l2) * c2, C[1] - (d2z / l2) * c2]
          out[out.length - 1] = from; soft[soft.length - 1] = true
          for (let j = 1; j <= 7; j++) { const t = j / 7, a = (1 - t) * (1 - t), m = 2 * t * (1 - t), z = t * t; out.push([from[0] * a + X[0] * m + to[0] * z, from[1] * a + X[1] * m + to[1] * z]); soft.push(true) }
          face(q, q + 1, true); marks.push(out.length - 1)
          continue
        }
        out.push(p[q + 1]); soft.push(q + 2 < p.length && bend(q + 1) < 0.5 && len(q) < 3 && len(q + 1) < 3)
        // Short pieces of a curve that is already in the map belong together.
        if (q > 0 && len(q) < 3 && len(q - 1) < 3 && bend(q) < 0.5) marks[marks.length - 1] = out.length - 1
        else { face(q, q + 1, !!cut); marks.push(out.length - 1) }
      }
      const row = { p: out, soft, faces }
      let s = 0
      const at = [0]
      for (let q = 0; q + 1 < out.length; q++) { s += Math.hypot(out[q + 1][0] - out[q][0], out[q + 1][1] - out[q][1]); at.push(s) }
      faces.forEach((f, j) => { f.from = at[marks[j]]; f.to = at[marks[j + 1]] })
      rows.push(row)
    }
  }
  return rows
}

/** Draws every wall above the shops that looks at a street, and what stands back above a lower part. */
export function drawFronts(b: Building, l: Look, body: Batch, mid: Batch, fine: Batch, rails: Batch) {
  const h = heightOf(b, l)
  let seed = Math.round(Math.abs(b.r[0][0] * 31 + b.r[0][1] * 17 + b.h)) % 9973
  const dice = () => { seed = (seed * 16807 + 11) % 2147483647; return (seed % 10007) / 10007 }
  let cell = Math.floor(dice() * 400)
  for (const o of rowsOf(b, l, -1)) {
    const g = new Draw(new Row(o.p, o.soft), body, mid, fine, rails, dice), J = l.jut ?? 0.12, end = g.row.length
    g.cell = cell
    if (l.temple) { temple(g, l, o.faces, h); cell = g.cell; continue }
    const low = l.base?.length ?? 0, total = Math.max(1, Math.round((h - SPLIT) / FLOOR)), high = (h - SPLIT) / total, bases = Math.min(low, total - 1), y1 = SPLIT + bases * high
    if (l.canopy) g.box(0, end, SPLIT - 0.1, SPLIT + 0.22, 0, l.canopy[0], l.canopy[1])
    for (let q = 0; q < bases; q++) base(g, l, l.base![q], SPLIT + q * high, high, o.faces)
    // Above the shops the building stands a little further out.
    g.flat(0, end, y1, -0.9, J, under(l.trim), true, body, L.plain, 0.7)
    g.panel(0, end, y1 - 0.12, y1 + 0.1, J + 0.06, l.trim); g.flat(0, end, y1 + 0.1, J - 0.02, J + 0.06, l.trim); g.flat(0, end, y1 - 0.12, -0.02, J + 0.06, under(l.trim), true, body, L.plain, 0.7)
    if (l.brackets) for (let s = 0.4; s < end; s += 0.85) g.box(s, s + 0.14, y1 - 0.5, y1 - 0.12, 0, J + 0.02, '#d9d2c2')
    const zones = l.zones ?? [{ floors: 99 }], all = total - bases
    let done = 0
    zones.forEach((z, q) => {
      const floors = Math.min(z.floors, all - done)
      if (floors <= 0) return
      let turn = 0
      const list = o.faces.flatMap(f => {
        const long = f.to - f.from, pattern = f.k === 'corner' ? (z.corner ?? l.corner?.[Math.min(turn++, l.corner.length - 1)] ?? 'w') : f.k === 'main' ? (z.main ?? l.main.find(([m]) => long >= m)![1]) : (z.side ?? l.side)
        return long < 1.3 && f.k !== 'corner' ? [{ k: '.', a: f.from, b: f.to }] : spread(long < 5 && f.k !== 'corner' && pattern.length > 2 ? pattern[0] : pattern, f.from, f.to)
      })
      const y = y1 + done * high
      band(g, l, list, y, floors, high, J, z.wall ?? l.wall, z, done, done + floors >= all)
      if (q > 0 && z.wall) g.box(0, end, y - 0.2, y + 0.12, J - 0.05, J + 0.45, l.trim)
      done += floors
    })
    if (l.first) { // a long balcony with vases on the first floor
      g.box(0, end, y1 - 0.05, y1 + 0.16, 0, J + 0.75, l.trim); g.rail(0, end, y1 + 0.16, y1 + 1.1, J + 0.7, BARS, J)
      for (let s = 1.4; s < end - 0.5; s += 5.2) { g.box(s - 0.22, s + 0.22, y1 + 0.16, y1 + 1.05, J + 0.45, J + 0.88, l.trim); g.column(s, J + 0.66, y1 + 1.05, y1 + 1.5, 0.17, l.trim, 1.35) }
    }
    // The ends of the row, where it stands out from the neighbour.
    g.end(0, y1, h, -0.02, J, l.wall.c, -1, body, sheet(l.wall)); g.end(end, y1, h, -0.02, J, l.wall.c, 1, body, sheet(l.wall))
    if (l.pillars && end < 14) { // the open corner of the bank, two floors high
      const s = [end * 0.3, end * 0.7]
      g.panel(0, end, 0.02, SPLIT + 0.2, 0.03, '#2a2c2e'); g.glass(0.3, end - 0.3, 0.1, 3.4, 0.06, '#4a4038', 3); g.box(0, end, 3.5, 4, 0, 0.5, '#b58b4e')
      for (const q of s) { g.box(q - 0.5, q + 0.5, 0, 0.9, 0.05, 1, l.trim, body, L.stone); g.column(q, 0.52, 0.9, y1 - 0.9, 0.4, l.trim, 0.92); g.column(q, 0.52, y1 - 0.95, y1 - 0.25, 0.42, l.trim, 1.4) }
      g.box(-0.02, end + 0.02, y1 - 0.25, y1 + 0.35, -0.1, 1.25, l.trim, body, L.stone)
    }
    crown(g, l, h, J)
    cell = g.cell
  }
  // Floors that stand back, above a lower part of the same building.
  const heights = [...new Set(b.e.filter(k => k > 0 && k * (l.tall ?? 1) < h - 2))]
  for (const k of heights) for (const o of rowsOf(b, l, k)) {
    const g = new Draw(new Row(o.p, o.soft), body, mid, fine, rails, dice), y = k * (l.tall ?? 1), floors = Math.max(1, Math.round((h - y) / FLOOR)), paint = l.attic ?? l.wall
    g.cell = cell
    for (const f of o.faces) {
      const long = f.to - f.from
      if (l.temple || long < 2.2 || f.k === 'side') { g.panel(f.from, f.to, y, h, 0, paint.c, sheet(paint)); continue }
      band(g, { ...l, first: false, top: undefined, sunshade: undefined }, spread(long < 4.5 ? 't' : l.upper ?? 'w*', f.from, f.to), y, floors, (h - y) / floors, 0.02, paint, { floors }, 0, false)
    }
    if (o.faces.some(f => f.k === 'main') && !l.temple) g.box(0, g.row.length, h, h + 0.25, -0.2, 0.4, l.trim)
    else g.panel(0, g.row.length, h, h + 0.5, 0, paint.c)
    cell = g.cell
  }
}

function base(g: Draw, l: Look, o: Base, y: number, high: number, faces: { from: number; to: number }[]) {
  const mat = l.wall.m === 'stone' ? L.stone : L.plain, frame = l.frame ?? '#d9d9d5'
  for (const { from, to } of faces) {
    const long = to - from, n = Math.max(1, Math.round(long / 3.3)), w = long / n
    if (o.k === 'rib') {
      g.panel(from, to, y, y + high, 0.25, o.c)
      for (let s = from + 0.3; s < to; s += 0.95) g.box(s, s + 0.13, y, y + high, 0.24, 0.42, '#6d5b4c', g.fine)
    } else if (o.k === 'gallery') {
      g.panel(from, to, y, y + high, -1.6, '#6b6058', L.plain, g.body, 0.5); g.flat(from, to, y, -1.6, 0.42, '#8a8076')
      g.panel(from, to, y - 0.35, y + 0.75, 0.42, '#efeae0'); g.flat(from, to, y + 0.75, 0.3, 0.42, '#efeae0')
      for (let s = from + 0.5; s < to; s += 4.6) g.box(s, s + 0.6, y, y + high, -0.4, 0.25, o.c)
    } else for (let k = 0; k < n; k++) {
      const a = from + k * w, b = a + w, e = o.k === 'glass' ? 0.14 : o.k === 'slit' ? w / 2 - 0.55 : 0.42, sill = o.k === 'glass' ? 0.12 : o.k === 'slit' ? 0.75 : 0.8, top = o.k === 'slit' ? 2.4 : high - 0.45
      const d = o.k === 'glass' ? 0.06 : 0.02, back = o.k === 'slit' ? 0.4 : 0.18
      g.panel(a, a + e, y, y + high, d, o.c, mat); g.panel(b - e, b, y, y + high, d, o.c, mat); g.panel(a + e, b - e, y, y + sill, d, o.c, mat); g.panel(a + e, b - e, y + top, y + high, d, o.c, mat)
      g.glass(a + e, b - e, y + sill, y + top, d - back, o.k === 'glass' ? '#33383a' : frame)
      g.end(a + e, y + sill, y + top, d - back, d, o.c, 1, g.mid, L.plain, 0.8); g.end(b - e, y + sill, y + top, d - back, d, o.c, -1, g.mid, L.plain, 0.8)
      g.flat(a + e, b - e, y + sill, d - back, d, o.c); g.flat(a + e, b - e, y + top, d - back, d, o.c, true, g.mid, L.plain, 0.6)
      if (l.rustic) { g.box(a - 0.28, a + 0.28, y - (y > SPLIT + 1 ? 0 : 0.1), y + high - 0.1, 0, 0.2, l.trim, g.body, mat) }
    }
    if (o.band) g.box(from, to, y + high - 0.42, y + high + 0.12, 0, 0.32, o.band)
  }
}

/** What closes the building at the top. */
function crown(g: Draw, l: Look, h: number, J: number) {
  const [d, t, c] = l.cornice ?? [0.35, 0.35, l.trim], end = g.row.length
  g.box(0, end, h - 0.1, h - 0.1 + t, -0.3, J + d, c)
  if (d > 0.55 && d < 1.5) g.box(0, end, h - 0.42, h - 0.1, J - 0.1, J + d * 0.45, c)
  g.panel(0, end, h - 0.1 + t, h + 0.75, J * 0.5, l.wall.c); g.flat(0, end, h + 0.75, J * 0.5 - 0.25, J * 0.5, l.trim)
  if (l.pergola) {
    for (let s = 0.4; s < end; s += 1.5) g.box(s, s + 0.16, h + 2.4, h + 2.62, -2.2, J + 0.35, l.pergola, g.fine)
    g.box(0, end, h + 2.62, h + 2.84, J + 0.1, J + 0.4, l.pergola); g.box(0, end, h + 2.62, h + 2.84, -2.2, -1.95, l.pergola)
    for (let s = 0.3; s < end; s += 4.4) g.box(s, s + 0.24, h, h + 2.62, J - 0.1, J + 0.14, l.pergola)
  }
}

/** Banco de España and Delegación de Hacienda: cut stone, columns and cornices. */
function temple(g: Draw, l: Look, faces: { from: number; to: number; k: string }[], h: number) {
  const bank = l.temple === 'bank', c = l.wall.c, t = l.trim, end = g.row.length, S = L.stone, y1 = bank ? 5.7 : 7.2, y3 = bank ? 14.4 : 14.2, dark = '#3a342c'
  const middle = faces.filter(f => f.k === 'main').sort((a, b) => b.to - b.from - (a.to - a.from))[0]
  const hole = (a: number, b: number, y0: number, y1_: number, d: number, frame = '#4c4338', many = 1) => {
    g.glass(a, b, y0, y1_, d - 0.35, frame, many)
    g.end(a, y0, y1_, d - 0.35, d, c, 1, g.mid, S, 0.8); g.end(b, y0, y1_, d - 0.35, d, c, -1, g.mid, S, 0.8); g.flat(a, b, y0, d - 0.35, d, t); g.flat(a, b, y1_, d - 0.35, d, c, true, g.mid, S, 0.65)
  }
  /** A wall from y0 to y1 with one row of openings. */
  const storey = (from: number, to: number, y0: number, y2: number, n: number, w: number, sill: number, top: number, d: number, frame: boolean, skip = (_: number) => false) => {
    const step = (to - from) / n
    for (let k = 0; k < n; k++) {
      const a = from + k * step, b = a + step, m = (a + b) / 2, x0 = m - w / 2, x1 = m + w / 2
      if (skip(k)) { g.panel(a, b, y0, y2, d, c, S); continue }
      g.panel(a, x0, y0, y2, d, c, S); g.panel(x1, b, y0, y2, d, c, S); g.panel(x0, x1, y0, y0 + sill, d, c, S); g.panel(x0, x1, y0 + top, y2, d, c, S)
      hole(x0, x1, y0 + sill, y0 + top, d)
      if (frame) { const e = 0.22; g.box(x0 - e, x0, y0 + sill - 0.1, y0 + top + e, d, d + 0.1, t); g.box(x1, x1 + e, y0 + sill - 0.1, y0 + top + e, d, d + 0.1, t); g.box(x0 - e, x1 + e, y0 + top, y0 + top + e, d, d + 0.12, t); g.box(x0 - e - 0.08, x1 + e + 0.08, y0 + sill - 0.26, y0 + sill, d, d + 0.22, t) }
    }
  }
  const gable = (m: number, y: number, w: number, d: number, open: boolean) => { // little roof above a window
    g.box(m - w / 2, m + w / 2, y, y + 0.16, d, d + 0.38, t)
    const i = g.row.wall(m), k = colour(t), N = g.row.normal(m, i)
    for (const side of [-1, 1]) {
      const s0 = m + side * (w / 2), s1 = m + side * (open ? w * 0.16 : 0), p = g.row.point(s0, d + 0.38, i), q = g.row.point(s1, d + 0.38, i), p0 = g.row.point(s0, d, i), q0 = g.row.point(s1, d, i), top = y + 0.16 + (Math.abs(s0 - s1) / w) * 1.3
      g.body.quad([[p[0], y + 0.16, p[1]], [q[0], y + 0.16, q[1]], [q[0], top, q[1]], [p[0], y + 0.3, p[1]]], [N[0], 0, N[1]], k, L.plain, true)
      g.body.quad([[p[0], y + 0.3, p[1]], [q[0], top, q[1]], [q0[0], top, q0[1]], [p0[0], y + 0.3, p0[1]]], [0, 1, 0], k, L.plain, true)
    }
  }
  const joints = (from: number, to: number, y0: number, y2: number, d: number) => { for (let y = y0; y < y2; y += 0.62) g.panel(from, to, y, y + 0.05, d + 0.012, '#8f7f5e', L.plain) }
  for (const f of faces) {
    const long = f.to - f.from, front = f === middle, n = Math.max(1, Math.round(long / (bank ? 4.6 : 3.7)))
    if (long < 2.6) { g.panel(f.from, f.to, 0, h, 0, c, S); continue }
    if (bank && front) {
      const m = (f.from + f.to) / 2, wide = 13.4, a = m - wide / 2, b = m + wide / 2, step = wide / 3, d = 0.5 // the ends stand out like towers
      g.box(f.from, f.to, 0, 1.15, -0.05, d + 0.25, t, g.body, S)
      storey(f.from, a, 1.15, y1, 1, 0.01, 1, 1.1, d, false, () => true); storey(b, f.to, 1.15, y1, 1, 0.01, 1, 1.1, d, false, () => true)
      storey(a, m - step / 2, 1.15, y1, 1, 1.7, 0.55, 3.6, d, true); storey(m + step / 2, b, 1.15, y1, 1, 1.7, 0.55, 3.6, d, true)
      joints(f.from, m - 2.2, 1.6, y1 - 0.4, d); joints(m + 2.2, f.to, 1.6, y1 - 0.4, d)
      g.panel(m - step / 2, m - 1.35, 0.3, y1, d, c, S); g.panel(m + 1.35, m + step / 2, 0.3, y1, d, c, S); g.panel(m - 1.35, m + 1.35, 4.7, y1, d, c, S)
      g.panel(m - 1.35, m + 1.35, 0.3, 4.7, d - 0.7, dark); g.end(m - 1.35, 0.3, 4.7, d - 0.7, d, t, 1, g.mid, S, 0.8); g.end(m + 1.35, 0.3, 4.7, d - 0.7, d, t, -1, g.mid, S, 0.8); g.flat(m - 1.35, m + 1.35, 4.7, d - 0.7, d, t, true, g.mid, S, 0.6)
      for (let s = m - 1.2; s < m + 1.3; s += 0.3) g.box(s, s + 0.05, 0.3, 4.7, d - 0.7, d - 0.62, '#6b5a3a')
      for (const s of [m - 1.75, m + 1.35]) g.box(s, s + 0.4, 0.3, 5.1, d, d + 0.18, t, g.body, S)
      g.box(m - 2, m + 2, 5.05, 5.45, d, d + 0.75, t, g.body, S)
      for (let q = 0; q < 3; q++) g.box(m - 2.6 - q * 0.35, m + 2.6 + q * 0.35, 0, 0.36 - q * 0.12, d, d + 0.6 + q * 0.36, '#cfc3ab')
      g.box(f.from, f.to, y1, y1 + 0.35, 0, d + 0.45, t, g.body, S)
      // Four columns two floors high, with windows between them
      for (const [p, q] of [[f.from, a], [b, f.to]]) { g.panel(p, q, y1, y3 - 1.7, d, c, S); g.end(q, y1, y3 - 1.7, -0.3, d, c, 1, g.mid, S, 0.85); g.end(p, y1, y3 - 1.7, -0.3, d, c, -1, g.mid, S, 0.85) }
      storey(a, b, y1, 9.6, 3, 1.5, 1.2, 3.3, -0.3, true); storey(a, b, 9.6, y3 - 1.7, 3, 1.5, 0.75, 2.5, -0.3, true)
      for (let k = 0; k < 3; k++) { gable(a + step * (k + 0.5), 9.35, 2.6, -0.3, false); g.box(a + step * k + 0.5, a + step * (k + 1) - 0.5, y1 + 1.12, y1 + 1.28, 0.1, 0.45, t); for (let s = a + step * k + 0.65; s < a + step * (k + 1) - 0.6; s += 0.32) g.box(s, s + 0.15, y1 + 0.35, y1 + 1.12, 0.18, 0.36, t, g.fine) }
      for (let k = 0; k < 4; k++) {
        const s = Math.min(b - 0.55, Math.max(a + 0.55, a + step * k))
        g.box(s - 0.62, s + 0.62, y1 + 0.35, y1 + 0.75, -0.3, 0.72, t, g.body, S); g.column(s, 0.12, y1 + 0.75, y3 - 2.2, 0.5, t); g.box(s - 0.55, s + 0.55, y3 - 1.95, y3 - 1.7, -0.3, 0.68, t, g.body, S)
        for (const o of [-0.46, 0.46]) g.column(s + o, 0.36, y3 - 2.3, y3 - 1.92, 0.2, t, 1)
      }
      g.panel(f.from, f.to, y3 - 1.7, y3 - 0.35, d + 0.12, t, S); g.flat(f.from, f.to, y3 - 1.7, -0.3, d + 0.12, t, true, g.mid, S, 0.6)
      g.box(f.from, f.to, y3 - 0.35, y3 + 0.1, -0.3, d + 0.95, t, g.body, S); for (let s = f.from + 0.2; s < f.to; s += 0.5) g.box(s, s + 0.24, y3 - 0.55, y3 - 0.35, d + 0.1, d + 0.5, t, g.fine)
      storey(f.from, f.to, y3 + 0.1, h - 0.3, 5, 2.1, 0.5, h - y3 - 1.3, 0.1, false, k => k === 0 || k === 4)
      for (let k = 0; k <= 5; k++) { const s = f.from + 0.4 + ((long - 0.8) * k) / 5; g.box(s - 0.35, s + 0.35, y3 + 0.1, h - 0.3, 0.1, 0.3, t, g.body, S) }
      g.box(f.from, f.to, h - 0.3, h + 0.1, -0.4, 0.6, t, g.body, S); g.box(f.from, f.to, h + 0.1, h + 1, -0.6, 0.05, c, g.body, S)
      // The coat of arms and the two towers
      for (const [o, y, w, z] of [[0, 1, 4.4, 0.5], [0, 1.5, 3.2, 0.7], [0, 2.2, 2, 0.9], [0, 3.1, 1.1, 0.45]] as const) g.box(m + o - w / 2, m + o + w / 2, h + y, h + y + z, -0.55, 0.12, t, g.body, S)
      g.column(m, 0.1, h + 1.35, h + 2.9, 0.75, t, 0.7)
      for (const s of [f.from + 1.4, f.to - 1.4]) { g.box(s - 0.75, s + 0.75, h + 0.1, h + 1.5, -0.7, 0.2, t, g.body, S); g.column(s, -0.25, h + 1.5, h + 2.3, 0.6, t, 0.55) }
      continue
    }
    if (bank) {
      g.box(f.from, f.to, 0, 1.15, -0.05, 0.3, t, g.body, S)
      storey(f.from, f.to, 1.15, y1, n, 1.5, 0.6, 3.4, 0.05, true); joints(f.from, f.to, 1.6, 1.8, 0.05)
      g.box(f.from, f.to, y1, y1 + 0.35, 0, 0.45, t, g.body, S)
      storey(f.from, f.to, y1, 9.6, n, 1.4, 1.1, 3.2, 0, true); storey(f.from, f.to, 9.6, y3 - 1.7, n, 1.4, 0.75, 2.4, 0, true)
      for (let k = 0; k <= n; k++) { const s = Math.min(f.to - 0.45, Math.max(f.from + 0.45, f.from + (long * k) / n)); g.box(s - 0.42, s + 0.42, y1 + 0.35, y3 - 1.7, 0, 0.26, t, g.body, S) }
      g.panel(f.from, f.to, y3 - 1.7, y3 - 0.35, 0.3, t, S); g.flat(f.from, f.to, y3 - 1.7, 0, 0.3, t, true, g.mid, S, 0.6); g.box(f.from, f.to, y3 - 0.35, y3 + 0.1, 0, 0.9, t, g.body, S)
      storey(f.from, f.to, y3 + 0.1, h, n, 1.5, 0.5, h - y3 - 0.9, -0.1, false); g.box(f.from, f.to, h - 0.2, h + 0.3, -0.4, 0.4, t, g.body, S)
      continue
    }
    // Treasury: rough stone below, windows with little roofs, a gallery with pairs of columns under the eaves
    const m = (f.from + f.to) / 2, porch = 5.4
    if (front) {
      const k = Math.max(1, Math.round((long / 2 - porch) / 3.7))
      for (const [p, q] of [[f.from, m - porch], [m + porch, f.to]]) { storey(p, q, 0, y1 - 0.4, k, 1.9, 1, 5.2, 0.05, false); joints(p, q, 0.6, 0.9, 0.05); joints(p, q, 5.6, y1 - 0.5, 0.05) }
      storey(m - porch, m + porch, 0, y1 - 1.6, 3, 1.8, 0.15, 4.4, -0.35, true)
      g.panel(m - porch, m + porch, y1 - 1.6, y1 - 0.4, 0.05, c, S)
      for (let q = 0; q < 4; q++) { const s = m - porch + 0.65 + (q * (porch * 2 - 1.3)) / 3; g.box(s - 0.62, s + 0.62, 0, 0.3, -0.3, 1.25, t, g.body, S); g.column(s, 0.6, 0.3, y1 - 2.1, 0.5, t, 0.84); g.column(s, 0.6, y1 - 2.1, y1 - 1.8, 0.46, t, 1.3); g.box(s - 0.65, s + 0.65, y1 - 1.8, y1 - 1.6, 0, 1.25, t, g.body, S) }
      g.box(m - porch, m + porch, y1 - 1.6, y1 - 0.35, -0.3, 1.1, t, g.body, S); g.box(m - porch - 0.25, m + porch + 0.25, y1 - 0.35, y1 + 0.1, 0, 1.45, t, g.body, S)
      g.box(m - porch, m + porch, y1 + 0.1, y1 + 0.5, 0.75, 1.05, t, g.body, S)
    } else { storey(f.from, f.to, 0, y1 - 0.4, n, 1.7, 1, 5, 0.05, false); joints(f.from, f.to, 0.6, 0.9, 0.05); joints(f.from, f.to, 5.4, y1 - 0.5, 0.05) }
    g.box(f.from, f.to, y1 - 0.4, y1, 0, 0.42, t, g.body, S)
    storey(f.from, f.to, y1, y1 + 3.6, n, 1.35, 0.55, 2.75, 0, true)
    storey(f.from, f.to, y1 + 3.6, y3, n, 1.35, 0.75, 2.4, 0, true)
    for (let k = 0; k < n; k++) { const s = f.from + (long * (k + 0.5)) / n; if (front) gable(s, y1 + 2.98, 2.3, 0, true); else g.rail(s - 0.8, s + 0.8, y1 + 0.5, y1 + 1.4, 0.3, BARS, 0) }
    g.box(f.from, f.to, y3, y3 + 0.35, 0, 0.4, t, g.body, S)
    storey(f.from, f.to, y3 + 0.35, h - 0.3, n, 1.7, 0.3, h - y3 - 1, -0.45, false)
    for (let k = 0; k <= n; k++) { // pairs of small columns in front of the gallery
      const s = f.from + (long * k) / n
      for (const o of [-0.3, 0.3]) if (s + o > f.from + 0.1 && s + o < f.to - 0.1) g.column(s + o, -0.12, y3 + 0.35, h - 0.45, 0.19, t, 0.9)
    }
    g.box(f.from, f.to, h - 0.45, h + 0.05, -0.5, 1.15, t, g.body, S)
    for (let s = f.from + 0.3; s < f.to; s += 0.8) g.box(s, s + 0.24, h - 0.68, h - 0.45, -0.1, 0.9, t, g.fine)
    g.box(f.from, f.to, h + 0.05, h + 0.5, -0.8, 0.5, '#b8734f')
  }
  void end
}

// ---------------------------------------------------------------- on the page

/** Rails are drawn as a pattern: bars, tubes or tinted glass. From far away they fade to their average. */
export function railMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 surface;\nvarying vec3 vRail;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRail = surface;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRail;
      float line_(float x, float every, float wide) { // share of the pixel covered by lines
        float f = max(fwidth(x), 1e-5), d = abs(fract(x / every + 0.5) - 0.5) * every;
        return mix(clamp((wide * 0.5 - d) / f + 0.5, 0.0, 1.0), wide / every, smoothstep(0.3, 0.9, f / every));
      }`).replace('#include <color_fragment>', `#include <color_fragment>
      float edge_ = max(smoothstep(0.94, 0.95, vRail.y), 1.0 - smoothstep(0.03, 0.04, vRail.y));
      if (vRail.z < 0.5) diffuseColor.a = max(edge_, line_(vRail.x, 0.125, 0.026));
      else if (vRail.z < 1.5) diffuseColor.a = max(max(edge_, line_(vRail.y, 0.33, 0.07)), line_(vRail.x, 1.5, 0.05));
      else if (vRail.z < 2.5) diffuseColor.a = max(max(edge_, line_(vRail.x, 1.2, 0.05)), 0.62);
      else diffuseColor.a = line_(vRail.x, 0.26, 0.1 + 0.07 * sin(vRail.y * 9.0 - 0.9));
      if (diffuseColor.a < 0.02) discard;`)
  }
  return m
}

/** The names cut in the stone of the two classical buildings. */
export function buildNames(buildings: Building[]) {
  const group = new THREE.Group()
  if (typeof document === 'undefined') return group
  for (const [name, text, y, high, out] of [['Banco de España', 'BANCO DE ESPAÑA', 13.36, 0.95, 0.65], ['Delegación de Hacienda', 'DELEGACION DE HACIENDA', 6.22, 0.78, 1.13]] as const) {
    const l = LOOKS.find(q => q.name === name)!, west = east(l)
    let best: { x: number; z: number; nx: number; nz: number; len: number } | null = null
    for (const b of buildings) if (lookOf(b) === l) {
      let e = 0
      for (const r of b.r) for (let i = 0; i < r.length; i += 2) {
        const j = (i + 2) % r.length, len = Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1]), nx = -(r[j + 1] - r[i + 1]) / len, nz = (r[j] - r[i]) / len
        if (b.e[e++] === -1 && nx * (west ? -1 : 1) > 0.75 && len > (best?.len ?? 8)) best = { x: (r[i] + r[j]) / 2, z: (r[i + 1] + r[j + 1]) / 2, nx, nz, len }
      }
    }
    if (!best) continue
    const c = document.createElement('canvas'), g = c.getContext('2d')!
    c.width = 1024; c.height = 96
    g.font = '700 74px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
    try { (g as unknown as { letterSpacing: string }).letterSpacing = '9px' } catch { /* closer together then */ }
    g.fillStyle = 'rgba(255,246,220,.75)'; g.fillText(text, 514, 53, 1000); g.fillStyle = '#54452c'; g.fillText(text, 512, 50, 1000)
    const map = new THREE.CanvasTexture(c)
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4
    const o = new THREE.Mesh(new THREE.PlaneGeometry(high * (1024 / 96), high), new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
    o.position.set(best.x + best.nx * out, y, best.z + best.nz * out)
    o.rotation.y = Math.atan2(best.nx, best.nz)
    o.updateMatrix(); o.matrixAutoUpdate = false
    group.add(o)
  }
  return group
}
