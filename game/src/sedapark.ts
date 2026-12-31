import * as THREE from 'three'
import { seeded } from './city'
import type { Collision } from './collision'
import { railings } from './floridablanca'
import { bar, cyl } from './gardens'
import { Pieces } from './malecon'
import { BANK, BENCHES, BRIDGES, CAFE, CHIMNEY, deck, FENCES, guardSeda, HOUSE, LEVEL, LOUNGERS, O, PERGOLAS, PLAY, SAILS, seat, SEATS, SHORE, shrink, STAGE, TABLES, TERRACE, TURN, WINGS, wing, PIER, type P2 } from './seda'
import { box, join, tinted } from './shapes'

/**
 * What stands in the Jardín de la Seda: the brick chimney of the old silk factory on the shore of the eastern lake, stones along the water, bridges, the
 * auditorium with its sails and pergolas, the café over the western lake, wooden beds to lie on, the playground and the ducks. Seen on photographs and on
 * the official aerial photograph. The height of the chimney, the back of the stage and the playground are a guess. See FACTS.md.
 */
const BLUE = '#3f6f9c', DARK = '#2f3437', PALE = '#d9dad5', WHITE = '#ecebe5', WOOD = '#9b7146', SLAT = '#a98256', ORANGE = '#cf7a3d', TILE = ['#2f6f9e', '#e9e4d4', '#d9a43c', '#4c8a63']
const lathe = (p: P2[], c: string, n = 24) => tinted(new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n), c)
const mid = (a: P2, b: P2, t = 0.5): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

function chimney(o: Pieces) {
  const { x, z, a, w } = CHIMNEY, r = seeded(1770), m: THREE.BufferGeometry[] = [box(w * 2, 0.9, w * 2, 0, 0, 0, '#b9aa8f'), box(w * 2 + 0.16, 0.12, w * 2 + 0.16, 0, 0.45, 0, '#cfc2a8')]
  m.push(box(3.9, 0.5, 3.9, 0, 0.7, 0, '#cdbb98'), box(3.4, 3.1, 3.4, 0, 2.5, 0, '#dcc9a4'), box(3.75, 0.2, 3.75, 0, 4.1, 0, '#c9b48d'), box(4, 0.2, 4, 0, 4.3, 0, '#d8c6a2'), box(3.1, 0.5, 3.1, 0, 4.65, 0, '#cdb68f'))
  for (let k = 0; k < 4; k++) m.push(box(2.3, 1.9, 0.06, 0, 2.5, 1.71, '#d0bb93').rotateY((k * Math.PI) / 2))
  // The round shaft in courses of brick, a little slimmer at every step
  const y0 = 4.9, y1 = 21.4, n = 44, at = (y: number) => 1.32 - (0.52 * (y - y0)) / (y1 - y0), hues = ['#b98458', '#b27c50', '#c08c60', '#b58153', '#ad774d']
  for (let i = 0; i < n; i++) { const a0 = y0 + ((y1 - y0) * i) / n, b0 = y0 + ((y1 - y0) * (i + 1)) / n; m.push(tinted(new THREE.CylinderGeometry(at(b0), at(a0), b0 - a0, 22, 1, true).translate(0, (a0 + b0) / 2, 0), hues[Math.floor(r() * 5)])) }
  m.push(lathe([[1.62, y0], [1.62, y0 + 0.25], [1.36, y0 + 0.5]], '#c6a878'), lathe([[0.8, 20.2], [0.92, 20.3], [0.92, 20.5], [0.8, 20.6]], '#a06f48'), lathe([[0.8, 21.3], [1.02, 21.55], [1.06, 21.9], [0.98, 22], [0.98, 22.3], [0.6, 22.32], [0.6, 21.6]], '#4b4340'))
  o.add(x, z, a, 0, ...m)
}

/** Upright banks, a row of round stones, and the bridges. */
function water(o: Pieces) {
  const r = seeded(6121990), stones = ['#d8d3c6', '#c9c3b4', '#e2ddd1', '#bdb6a6']
  for (let i = 0; i < SHORE.length; i++) { const a = SHORE[i], b = SHORE[(i + 1) % SHORE.length]; o.sides([a, b], LEVEL - 0.35, 0, '#8d8470') }
  for (const line of BANK) for (const [x, z] of line) { const s = 0.32 + r() * 0.16, q = new THREE.IcosahedronGeometry(s, 1).scale(1.12 + r() * 0.3, 0.72 + r() * 0.24, 0.8 + r() * 0.2); o.add(x, z, r() * 6.28, 0.12, tinted(q, stones[Math.floor(r() * 4)])) }
  BRIDGES.forEach((q, i) => {
    const { a, b, n } = deck(q), long = Math.hypot(b[0] - a[0], b[1] - a[1]), wood = i === 1, c = wood ? SLAT : PALE
    for (const s of [-1.45, 1.45]) {
      const p: P2 = [a[0] + n[0] * s, a[1] + n[1] * s], e: P2 = [b[0] + n[0] * s, b[1] + n[1] * s]; o.run(p, e, -0.3, 0.09, -0.08, 0.08, wood ? '#7c5a3b' : '#b8b6ad')
      for (const y of wood ? [0.5, 0.98] : [0.34, 0.6, 0.98]) o.run(p, e, y - 0.03, y + 0.03, -0.035, 0.035, c)
      const k = Math.max(1, Math.round(long / 1.3)); for (let j = 0; j <= k; j++) o.add(...mid(p, e, j / k), 0, 0, box(0.08, 1, 0.08, 0, 0.5, 0, c))
    }
  })
}

/** A piece of cloth between four corners, drawn in between them. */
function sail(p: number[][], c: string) {
  const n = 8, at = (u: number, v: number) => { const e = (t: number) => Math.sin(t * Math.PI), u1 = u + (0.5 - u) * 0.2 * e(v), v1 = v + (0.5 - v) * 0.2 * e(u), w = [(1 - u1) * (1 - v1), u1 * (1 - v1), u1 * v1, (1 - u1) * v1]; return [0, 1, 2].map(k => w.reduce((s, q, i) => s + q * p[i][k], 0) - (k === 1 ? 0.35 * e(u) * e(v) : 0)) }
  const pos: number[] = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const [a, b, d, e] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([u, v]) => at(u / n, v / n)); pos.push(...a, ...b, ...d, ...a, ...d, ...e) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const l = g.getAttribute('normal'); for (let v = 0; v < l.count; v++) if (l.getY(v) < 0) l.setXYZ(v, -l.getX(v), -l.getY(v), -l.getZ(v)); return tinted(g, c)
}

function auditorium(o: Pieces, cloth: THREE.BufferGeometry[]) {
  const ring = (r: number, y0: number, y1: number, c: string) => o.add(...O, 0, 0, tinted(new THREE.CylinderGeometry(r, r, y1 - y0, 44).translate(0, (y0 + y1) / 2, 0), c)); ring(STAGE + 0.4, 0, 0.17, '#bdb7a8'); ring(STAGE, 0.1, 0.34, '#d2ccbd')
  for (const w of WINGS) { const a = wing(w, STAGE), n = a.length - 1; for (let i = 0; i < n; i++) o.run(a[i], a[i + 1], 0, 2.5, -0.17, 0.17, WHITE, 0.08); for (let i = 0; i < n; i++) o.run(a[i], a[i + 1], 2.5, 2.6, -0.24, 0.24, '#b9bdbd', 0.1) }
  { // The small house behind the stage: blue, an orange wall to the front, a white railing and a roof of white bars
    const { c, t, w, d } = HOUSE, p = seat(c, t), m = [box(w * 2, 3.5, d * 2, 0, 1.75, 0, BLUE), box(w * 2 - 1.4, 2.9, 0.08, 0, 1.5, d + 0.02, ORANGE), box(1.1, 2.1, 0.06, -2.6, 1.05, d + 0.08, '#3c3f45'), box(1.1, 2.1, 0.06, 2.6, 1.05, d + 0.08, '#3c3f45'), box(w * 2 + 0.2, 0.14, d * 2 + 0.2, 0, 3.57, 0, WHITE)]
    for (const s of [-1, 1]) for (const f of [-1, 1]) m.push(box(0.1, 1.7, 0.1, s * (w - 0.1), 4.4, f * (d - 0.1), WHITE)); for (let i = 0; i < 17; i++) m.push(box(0.16, 0.08, d * 2 + 1.4, -w - 0.2 + (i * (w * 2 + 0.4)) / 16, 5.3, 0, WHITE)); for (const f of [-1, 1]) m.push(box(w * 2 + 0.6, 0.12, 0.12, 0, 5.2, f * (d - 0.1), WHITE))
    for (const y of [3.95, 4.2, 4.5]) for (const f of [-1, 1]) m.push(box(w * 2, 0.04, 0.04, 0, y, f * (d - 0.02), WHITE)); o.add(...p, -TURN, 0, ...m)
  }
  for (const s of SAILS) {
    const p = s.p.map(([c, t, h]) => { const [x, z] = seat(c, t); return [x - O[0], h, z - O[1]] }); cloth.push(sail(p, s.c).translate(O[0], 0, O[1]))
    s.p.forEach(([c, t], i) => { const f = seat(c + (c > 0 ? 0.45 : -0.45), t); o.add(...O, 0, 0, bar([f[0] - O[0], 0, f[1] - O[1]], [p[i][0] + (f[0] - O[0] - p[i][0]) * -0.15, p[i][1] + 0.35, p[i][2]], 0.085, DARK, 8)) })
  }
  for (const t of BENCHES) for (const s of [-1, 1]) o.add(...seat(s * 4.8 + 0.6, t), -TURN, 0, box(7.2, 0.08, 0.42, 0, 0.45, 0, SLAT), ...[-3, 0, 3].map(u => box(0.3, 0.42, 0.34, u, 0.21, 0, '#c4beb0')))
  for (const { c0, c1, t, n, bench } of PERGOLAS) {
    const m = (c0 + c1) / 2, w = Math.abs(c1 - c0), long = (n - 1) * 4.4
    for (let i = 0; i < n; i++) for (const c of [c0, c1]) o.add(...seat(c, t + i * 4.4), -TURN, 0, box(0.14, 2.9, 0.14, 0, 1.45, 0, BLUE)); for (const c of [c0, c1]) o.add(...seat(c, t + long / 2), -TURN, 0, box(0.12, 0.2, long + 0.8, 0, 2.95, 0, BLUE))
    for (let s = -0.3; s < long + 0.4; s += 0.6) o.add(...seat(m, t + s), -TURN, 0, box(w + 1, 0.12, 0.08, 0, 3.1, 0, '#e4e2da'))
    const r = seeded(33 + n); for (let i = 0; i < n * 7; i++) { const g = new THREE.IcosahedronGeometry(0.5 + r() * 0.5, 1).scale(1.5, 0.45, 1.2); o.add(...seat(m + (r() - 0.5) * w * 1.1, t + r() * long), r() * 6, 3.22 + r() * 0.12, tinted(g, ['#6f8f45', '#5e7f3c', '#83a052', '#b04a7c'][Math.floor(r() * 3.25)])) }
    for (let i = 0; i + 1 < n; i += 2) { const g: THREE.BufferGeometry[] = [box(0.5, 0.44, 3.2, 0, 0.22, 0, '#e9e4d4'), box(0.54, 0.06, 3.24, 0, 0.47, 0, TILE[0])]; for (let k = 0; k < 10; k++) for (const s of [-1, 1]) g.push(box(0.01, 0.26, 0.26, s * 0.255, 0.22, -1.44 + k * 0.32, TILE[(k + (s > 0 ? 1 : 0)) % 4])); o.add(...seat(bench, t + i * 4.4 + 2.2), -TURN, 0, ...g) }
  }
}

/** Glass under a wide grey roof, with a terrace of nine small tents: both over the water. */
function cafe(o: Pieces, tents: THREE.BufferGeometry[]) {
  const p = CAFE.map(q => shrink(q, 0.985)), roof = CAFE.map(q => shrink(q, 1.07)), top = CAFE.map(q => shrink(q, 0.2)), up = (q: P2, y: number) => [q[0], y, q[1]]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, a = p[i], b = p[j]
    o.sides([a, b], 0, 0.45, '#8b8a84'); o.sides([a, b], 0.45, 2.85, '#6f8d9a'); o.sides([a, b], 2.85, 3.5, BLUE); for (let k = 0; k <= 8; k++) o.add(...mid(a, b, k / 8), 0, 0, box(0.14, 3.4, 0.14, 0, 1.7, 0, k % 4 ? '#e6e6e1' : BLUE)); o.run(a, b, 1, 1.08, -0.06, 0.06, '#e6e6e1')
    o.quad(up(roof[j], 3.45), up(roof[i], 3.45), up(top[i], 6.3), up(top[j], 6.3), i % 2 ? '#9a9fa0' : '#a7acac'); o.run(roof[i], roof[j], 3.3, 3.5, -0.08, 0.08, '#c9cccb', 0.1); const q0 = CAFE.map(q => shrink(q, 0.24)); o.sides([top[i], top[j]], 6.2, 6.9, '#7f9aa6'); const tip: P2 = [-1192.3, -446.9]; o.quad(up(q0[j], 6.85), up(q0[i], 6.85), up(tip, 7.9), up(tip, 7.9), i % 2 ? '#a3a8a8' : '#b0b5b5')
    o.sides([CAFE[i], CAFE[j]], LEVEL - 0.3, 0, '#7d7a72')
  }
  { const a = p[2], b = p[3], m = mid(a, b), t = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); o.add(...m, t, 0, box(2.2, 2.4, 0.24, 0, 1.2, 0, '#3f5663'), box(2.6, 0.16, 1.3, 0, 2.6, 0, BLUE)) } // the door on the side of the street
  const [a, b, c, d] = TERRACE, at = (u: number, v: number) => mid(mid(a, b, u), mid(d, c, u), v), cloth = ['#ece4cd', '#5f8a74', '#f1efe8']
  for (const [q, e] of [[a, b], [b, c], [c, d]] as [P2, P2][]) o.sides([q, e], LEVEL - 0.3, 0.02, BLUE)
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const q = [at(i / 3, j / 3), at((i + 1) / 3, j / 3), at((i + 1) / 3, (j + 1) / 3), at(i / 3, (j + 1) / 3)], m = at((i + 0.5) / 3, (j + 0.5) / 3); for (let k = 0; k < 4; k++) { const e = q[(k + 1) % 4]; { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...up(e, 2.6), ...up(q[k], 2.6), ...up(m, 3.75)], 3)); g.computeVertexNormals(); if (g.getAttribute('normal').getY(0) < 0) { const l = g.getAttribute('normal'); for (let v = 0; v < 3; v++) l.setXYZ(v, -l.getX(v), -l.getY(v), -l.getZ(v)) }; tents.push(tinted(g, cloth[(i + 2 * j) % 3])) } } }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i === 0 || i === 3 || j === 0 || j === 3)) o.add(...at(0.015 + (i / 3) * 0.97, 0.015 + (j / 3) * 0.97), 0, 0, box(0.08, 2.65, 0.08, 0, 1.32, 0, WHITE))
  for (const line of FENCES) for (let i = 0; i + 1 < line.length; i++) o.rail(line[i], line[i + 1], 0, 1)
  { const { a: s, b: e, n } = deck(PIER, 0.4); for (const k of [-1.46, 1.46]) o.run([s[0] + n[0] * k, s[1] + n[1] * k], [e[0] + n[0] * k, e[1] + n[1] * k], -0.3, 0.05, -0.06, 0.06, '#7c5a3b') }
  TABLES.forEach(([x, z], i) => o.add(x, z, i, 0, cyl(0.38, 0.38, 0.04, 0, 0.72, 0, WHITE, 14), cyl(0.04, 0.05, 0.72, 0, 0, 0, '#8f9494', 6), cyl(0.2, 0.2, 0.03, 0, 0, 0, '#8f9494', 10), ...[0, 2.1, 4.2].flatMap(t => { const u = Math.cos(t) * 0.68, v = Math.sin(t) * 0.68; return [box(0.4, 0.04, 0.4, u, 0.45, v, WHITE), box(0.05, 0.45, 0.05, u, 0.22, v, '#8f9494'), box(Math.abs(Math.sin(t)) > 0.5 ? 0.4 : 0.05, 0.36, Math.abs(Math.sin(t)) > 0.5 ? 0.05 : 0.4, u * 1.27, 0.7, v * 1.27, WHITE)] })))
}

function furniture(o: Pieces) {
  for (const [x, z, a] of SEATS) { const m: THREE.BufferGeometry[] = []; for (let i = 0; i < 4; i++) m.push(box(1.8, 0.04, 0.1, 0, 0.45, 0.2 - i * 0.12, WOOD)); for (let i = 0; i < 3; i++) m.push(box(1.8, 0.1, 0.035, 0, 0.6 + i * 0.13, -0.24 - i * 0.03, WOOD)); for (const s of [-0.75, 0.75]) m.push(box(0.05, 0.45, 0.46, s, 0.22, 0, DARK), bar([s, 0.42, -0.2], [s, 0.92, -0.32], 0.025, DARK)); o.add(x, z, a, 0, ...m) }
  // Beds of slats in the form of a wave
  for (const [x, z, a] of LOUNGERS) { const m: THREE.BufferGeometry[] = []; for (let i = 0; i < 20; i++) { const u = -1.25 + i * 0.13, y = 0.34 + 0.22 * Math.sin(i * 0.36 + 2.2); m.push(box(0.1, 0.05, 1.6, u, y, 0, i % 2 ? SLAT : '#b28d60')); if (i % 5 === 2) for (const s of [-0.7, 0.7]) m.push(box(0.08, y, 0.08, u, y / 2, s, '#7c5a3b')) } o.add(x, z, a, 0, ...m) }
  // The playground
  const { x, z } = PLAY, R = '#c4623f', Y = '#d9a93a', tower: THREE.BufferGeometry[] = [box(2.2, 0.12, 2.2, 0, 1.3, 0, WOOD), tinted(new THREE.ConeGeometry(1.9, 1.2, 4).rotateY(Math.PI / 4).translate(0, 3.6, 0), '#4c8a63')]
  for (const s of [-1, 1]) for (const f of [-1, 1]) tower.push(box(0.12, 3.1, 0.12, s, 1.55, f, WOOD)); for (const y of [1.7, 2.1]) tower.push(box(2, 0.06, 0.06, 0, y, -1, WOOD), box(0.06, 0.06, 2, 1, y, 0, WOOD)); tower.push(tinted(new THREE.BoxGeometry(0.7, 0.05, 1.9).rotateX(0.72).translate(0, 0.72, 1.55), '#b9bec0')); for (let i = 0; i < 4; i++) tower.push(box(0.05, 0.05, 1, -1.05, 0.25 + i * 0.3, 0, Y)); o.add(x + 3.4, z + 3.2, 0.4 + Math.PI, 0, ...tower)
  const swing: THREE.BufferGeometry[] = [bar([-2, 2.3, 0], [2, 2.3, 0], 0.06, WOOD)]; for (const s of [-2, 2]) for (const f of [-1, 1]) swing.push(bar([s, 2.3, 0], [s, 0, f * 0.85], 0.06, WOOD)); for (const s of [-0.9, 0.9]) { for (const k of [-0.22, 0.22]) swing.push(bar([s + k, 2.28, 0], [s + k, 0.52, 0], 0.012, '#5c6265', 4)); swing.push(box(0.5, 0.05, 0.22, s, 0.5, 0, R)) } o.add(x - 3.2, z + 3.8, 0.4, 0, ...swing)
  const wire: THREE.BufferGeometry[] = []; for (const s of [-1, 1]) { for (const f of [-1, 1]) wire.push(bar([s * 5.4, 2.6, 0], [s * 5.4, 0, f * 0.9], 0.08, WOOD)) } wire.push(bar([-5.4, 2.5, 0], [0, 2.32, 0], 0.014, DARK, 4), bar([0, 2.32, 0], [5.4, 2.5, 0], 0.014, DARK, 4), bar([1.2, 2.34, 0], [1.2, 1.05, 0], 0.014, DARK, 4), cyl(0.2, 0.2, 0.06, 1.2, 1, 0, R, 12)); o.add(x - 0.6, z - 3.2, 0.1107, 0, ...wire)
}

/** A duck that swims to +x: dark ones with a red face, and white ones. */
const duck = (body: string, wing: string, face: string) => { const e = (sx: number, sy: number, sz: number, x: number, y: number, z: number, c: string, n = 9) => tinted(new THREE.SphereGeometry(1, n, 6).scale(sx, sy, sz).translate(x, y, z), c); return join([e(0.3, 0.15, 0.17, 0, 0.06, 0, body), e(0.22, 0.09, 0.19, -0.05, 0.12, 0, wing), e(0.14, 0.05, 0.08, -0.3, 0.13, 0, body, 7), bar([0.2, 0.1, 0], [0.27, 0.3, 0], 0.055, body), e(0.095, 0.08, 0.075, 0.29, 0.33, 0, face, 8), box(0.12, 0.03, 0.06, 0.4, 0.31, 0, '#d9973a')]) }
/** Middle and size of the slow loops the ducks swim. */
const LOOPS: [number, number, number, number][] = [[-966, -545, 4.6, 0], [-960, -541, 3.4, 2], [-969, -549, 2.6, 4], [-1179, -466, 4.4, 1], [-1176, -471, 3.2, 3], [-1182, -468, 5.2, 5], [-1167.6, -440.6, 2.6, 2.4], [-1173, -438.4, 3.4, 0.6]]

export class SilkGarden {
  readonly group = new THREE.Group()
  private parts: { m: THREE.Mesh; at: THREE.Vector3; r: number }[]
  private ducks: THREE.Mesh[]
  constructor(world: Collision) {
    guardSeda(world)
    const o = new Pieces(), stone = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), sails: THREE.BufferGeometry[] = [], tents: THREE.BufferGeometry[] = []; chimney(o); water(o); auditorium(o, sails); cafe(o, tents); furniture(o)
    // Light shines through cloth: from below it is nearly as bright as from above
    const cloth = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); cloth.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);').replace('#include <color_fragment>', '#include <color_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb *= 0.86;') }
    this.parts = [...o.meshes(stone, railings()), ...[sails, tents].map(g => { const m = new THREE.Mesh(join(g), cloth); m.castShadow = true; return m })].map(m => { m.matrixAutoUpdate = false; this.group.add(m); m.geometry.computeBoundingSphere(); const b = m.geometry.boundingSphere!; return { m, at: b.center, r: b.radius } })
    const kinds = [duck('#3a3d38', '#5b5f52', '#b8463a'), duck('#e8e6df', '#f1efe9', '#e8e6df'), duck('#6b6150', '#8a7d66', '#2f5a45')]; this.ducks = LOOPS.map((_, i) => { const m = new THREE.Mesh(kinds[i % 3], stone); this.group.add(m); return m })
  }
  draw(eye: THREE.Vector3, time: number) {
    for (const p of this.parts) p.m.visible = Math.hypot(eye.x - p.at.x, eye.z - p.at.z) < 330 + p.r
    this.ducks.forEach((m, i) => { const [x, z, r, from] = LOOPS[i]; if (!(m.visible = Math.hypot(eye.x - x, eye.z - z) < 110)) return; const s = i % 2 ? 1 : -1, a = from + (s * time * 0.32) / r; m.position.set(x + Math.cos(a) * r, LEVEL + 0.02 + Math.sin(time * 1.7 + from) * 0.012, z + Math.sin(a) * r * 0.7); m.rotation.y = Math.atan2(-Math.cos(a) * 0.7 * s, -Math.sin(a) * s) })
  }
}
