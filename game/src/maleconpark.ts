import * as THREE from 'three'
import { BED, BOMBAS, BOXES, DOMES, KIOSK, PLANTERS, POOL, POOL_TURN, POTS, RAMPS, RING, SAINT, SEATS, type P2 } from './embankment'
import { bar, cyl, person } from './gardens'
import { urn, type Pieces } from './malecon'
import { RAISED } from './places'
import { box, tinted } from './shapes'

/**
 * What stands in the garden of the Malecón, on the slate square and in the small park above the car park: the old stone gate of the Huerto de las Bombas,
 * two other old gates, the pool, Saint Francis with the dove, the kiosk, the playground, planters and benches. Seen on photographs and on the official
 * aerial photograph. The playground, the kiosk and the glass boxes are only known from above, so their looks are a guess. See FACTS.md.
 */
const GOLD = '#c9a873', GOLD2 = '#b8955f', GOLD3 = '#d8bb8a', GREY = '#a7a6a2', PINK = '#c3a08f', BRONZE = '#5b5a45', IRON = '#24282b', WOOD = '#8a4a33'
const ball = (r: number, x: number, y: number, z: number, c: string, sx = 1, sy = 1, sz = 1, n = 10) => tinted(new THREE.SphereGeometry(r, n, Math.max(6, n - 3)).scale(sx, sy, sz).translate(x, y, z), c)
const plate = (p: P2[], depth: number, z: number, c: string, holes: P2[][] = []) => { const s = new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y))); for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y)))); return tinted(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, z), c) }
const arch = (w: number, spring: number, n = 14): P2[] => [[w, 0], ...Array.from({ length: n + 1 }, (_, i): P2 => { const a = (i / n) * Math.PI; return [Math.cos(a) * w, spring + Math.sin(a) * w] }), [-w, 0]]
const both = (g: () => THREE.BufferGeometry[]) => [...g(), ...g().map(q => q.rotateY(Math.PI))]

/** A golden gate of the 18th century, set into a plain slab of concrete. */
function bombas(o: Pieces) {
  const m: THREE.BufferGeometry[] = [box(8.8, 0.16, 2.6, 0, 0.08, 0, '#b9b5ab'), plate([[-4.2, 0.16], [-1.5, 0.16], [-1.5, 6], [1.5, 6], [1.5, 0.16], [4.2, 0.16], [4.2, 8.9], [-4.2, 8.9]], 0.5, -0.25, GREY)]
  for (let y = 1.6; y < 8.8; y += 1.45) for (const s of [-1, 1]) m.push(box(2.6, 0.02, 0.51, s * 2.85, y, 0, '#8f8e8a')) // joints of the concrete
  m.push(plate([[-2.75, 0.16], [-1.25, 0.16], ...arch(1.25, 2.75).slice(1, -1).reverse(), [1.25, 0.16], [2.75, 0.16], [2.75, 5.1], [-2.75, 5.1]], 0.9, -0.45, GOLD))
  m.push(...both(() => {
    const g: THREE.BufferGeometry[] = []
    for (const s of [-1, 1]) {
      const x = s * 2.05; g.push(box(0.95, 1.25, 0.55, x, 0.78, 0.62, GOLD2), box(1.1, 0.14, 0.7, x, 0.22, 0.64, GOLD3), box(1.1, 0.14, 0.7, x, 1.44, 0.64, GOLD3), box(0.6, 0.7, 0.05, x, 0.82, 0.91, GOLD3))
      for (let k = 0; k < 22; k++) { const a = k * 0.62, y = 1.62 + k * 0.105; g.push(ball(0.2, x + Math.cos(a) * 0.055, y, 0.68 + Math.sin(a) * 0.055, k % 2 ? GOLD : GOLD3, 1, 0.52, 1, 9)) } // twisted
      g.push(box(0.5, 0.12, 0.5, x, 1.56, 0.68, GOLD3), cyl(0.27, 0.19, 0.26, x, 3.92, 0.68, GOLD3, 8), box(0.62, 0.12, 0.62, x, 4.24, 0.68, GOLD2), box(0.7, 0.55, 0.6, x, 4.56, 0.66, GOLD))
    }
    for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI; g.push(box(0.34, 0.42, 0.14, 0, 0, 0, k % 2 ? GOLD2 : GOLD3).rotateZ(a - Math.PI / 2).translate(Math.cos(a) * 1.45, 2.75 + Math.sin(a) * 1.45, 0.48)) }
    g.push(box(0.42, 0.7, 0.24, 0, 4.4, 0.52, GOLD3), box(5.7, 0.2, 1, 0, 4.94, 0.3, GOLD2), box(6, 0.16, 1.2, 0, 5.12, 0.32, GOLD3))
    // The arms: a shield with a crown between two wild men and two lions
    g.push(plate([[-0.75, 7.3], [-0.8, 6.3], [-0.5, 5.75], [0, 5.5], [0.5, 5.75], [0.8, 6.3], [0.75, 7.3]], 0.3, 0.25, GOLD3), box(0.05, 1.6, 0.04, 0, 6.45, 0.57, GOLD2), box(1.45, 0.05, 0.04, 0, 6.5, 0.57, GOLD2), ball(0.22, -0.37, 6.9, 0.55, GOLD2, 1, 1, 0.4), ball(0.22, 0.37, 6.05, 0.55, GOLD2, 1, 1, 0.4), box(1.5, 0.2, 0.44, 0, 7.42, 0.4, GOLD2))
    for (let k = -2; k < 3; k++) g.push(bar([k * 0.33, 7.5, 0.42], [k * 0.2, 8.05 - Math.abs(k) * 0.06, 0.42], 0.06, GOLD3)); g.push(ball(0.16, 0, 8.2, 0.42, GOLD3))
    for (const s of [-1, 1]) { g.push(person(s * 1.35, 0.42, 5.2, 1.95, 0, GOLD, false, false, s), ball(0.17, s * 1.35, 6.92, 0.52, GOLD2, 1, 1.3, 0.7), bar([s * 1.72, 5.25, 0.5], [s * 1.6, 7.6, 0.5], 0.06, GOLD2), ball(0.3, s * 2.25, 5.5, 0.42, GOLD, 1.35, 0.85, 0.8), ball(0.21, s * 2.52, 5.86, 0.46, GOLD3), box(0.5, 0.16, 0.4, s * 2.4, 5.26, 0.44, GOLD2)) }
    return g
  }))
  o.add(BOMBAS.x, BOMBAS.z, BOMBAS.a, 0, ...m)
}

/** Two gates of former orchards on the garden side of the walk, both closed. */
function orchards(o: Pieces) {
  { // Los Cipreses: a plastered arch with three vases
    const a = Math.atan2(0.32, 0.947), Y = '#e8d6a2', W = '#f1ead6', m = [plate([[-2.1, -1.5], [-1.15, -1.5], ...arch(1.15, 1.95).slice(1, -1).reverse(), [1.15, -1.5], [2.1, -1.5], [2.1, 3.9], [-2.1, 3.9]], 0.6, -0.3, Y), box(4.5, 0.16, 0.86, 0, 3.98, 0, W), box(4.8, 0.12, 1, 0, 4.12, 0, W), box(1.9, 0.5, 0.6, 0, 4.42, 0, Y), box(2.1, 0.1, 0.72, 0, 4.7, 0, W)]
    for (const s of [-1, 1]) for (const f of [-1, 1]) m.push(box(0.46, 3.7, 0.1, s * 1.68, 1.95, f * 0.34, W)); for (const s of [-1, 1]) m.push(urn(W, 0.75).translate(s * 1.9, 4.18, 0), box(0.7, 3, 0.7, s * 2.9, 0, 0, Y), box(0.86, 0.12, 0.86, s * 2.9, 1.55, 0, W), ball(0.24, s * 2.9, 1.86, 0, W)); m.push(urn(W, 0.8).translate(0, 4.75, 0))
    for (const s of [-1, 1]) m.push(box(1.02, 0.7, 0.05, s * 0.58, 0.36, 0, IRON)); for (let k = -5; k <= 5; k++) m.push(bar([k * 0.21, 0.05, 0], [k * 0.21, 1.95 + Math.sqrt(Math.max(0, 1.2 - (k * 0.21) ** 2)), 0], 0.014, IRON, 4)); m.push(box(2.3, 0.05, 0.04, 0, 1.95, 0, IRON), box(1.5, 0.22, 0.03, 0, 3.55, 0.32, '#cdbd8e'))
    o.add(-687.95, 203.05, a, RAISED, ...m)
  }
  { // The botanical garden: two pillars and an iron gate
    const a = Math.atan2(0.4, 0.916), m: THREE.BufferGeometry[] = []; for (const s of [-1, 1]) m.push(box(0.8, 3, 0.7, s * 1.6, 1.5, 0, '#e2c069'), box(1, 0.14, 0.9, s * 1.6, 3.05, 0, '#efe3bb'), urn('#efe3bb', 0.8).translate(s * 1.6, 3.12, 0)); for (let k = -5; k <= 5; k++) m.push(bar([k * 0.21, 0.02, 0], [k * 0.21, 2.35 + 0.25 * Math.cos(k * 0.3), 0], 0.015, IRON, 4)); m.push(box(2.4, 0.05, 0.04, 0, 0.5, 0, IRON), box(2.4, 0.05, 0.04, 0, 2.1, 0, IRON))
    o.add(-545.9, 144.25, a, RAISED, ...m)
  }
}

/** Saint Francis lets a dove fly, beside a square pillar with a cross. */
function saint(o: Pieces) {
  const [x, z] = SAINT, m: THREE.BufferGeometry[] = [box(1.5, 0.95, 1.2, 0.35, 0.47, 0.2, PINK), box(0.78, 4.6, 0.78, -0.85, 2.3, -0.3, PINK), box(0.9, 0.1, 0.9, -0.85, 4.65, -0.3, '#d2b3a3'), box(0.09, 1, 0.09, -0.85, 5.2, -0.3, BRONZE), box(0.55, 0.09, 0.09, -0.85, 5.35, -0.3, BRONZE)]
  for (const y of [1.6, 2.6, 3.6]) m.push(box(0.5, 0.62, 0.03, -0.85, y, 0.1, BRONZE)); m.push(person(0.35, 0.2, 0.95, 1.95, 0, BRONZE, false, true, 1), ball(0.2, 0.35, 2.42, 0.1, '#4e4d3b', 1, 0.8, 1), ball(0.09, 0.78, 3.28, 0.2, '#6a6950', 1, 0.8, 1.7), bar([0.6, 3.3, 0.16], [0.96, 3.42, 0.2], 0.03, '#6a6950'))
  o.add(x, z, 1.35, 0, ...m); const e: P2[] = [[-2.2, -2.2], [2.2, -2.2], [2.2, 2.2], [-2.2, 2.2], [-2.2, -2.2]].map(([u, v]): P2 => [x + u, z + v]); for (let i = 0; i < 4; i++) { o.rail(e[i], e[i + 1], 0.02, 0.5); o.run(e[i], e[i + 1], 0, 0.1, -0.06, 0.06, '#c9c0ae') }
}

function kiosk(o: Pieces) { // a glass house and a darker half
  const { x, z, w, d, a } = KIOSK, m: THREE.BufferGeometry[] = [box(w * 2, 0.35, d * 2, 0, 0.17, 0, '#b8b1a4'), box(w - 0.3, 2.75, d * 2 - 0.5, -w / 2, 1.55, 0, '#a9c2b4'), box(w - 0.3, 2.75, d * 2 - 0.5, w / 2, 1.55, 0, '#4c5b4f')]
  for (let i = 0; i <= 8; i++) { const v = -d + 0.2 + (i / 8) * (d * 2 - 0.4); for (const s of [-1, 1]) m.push(box(0.12, 2.8, 0.12, s * (w - 0.12), 1.6, v, '#3d4743')); m.push(box(w * 2, 0.12, 0.1, 0, 3.02, v, '#3d4743')) }
  for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) m.push(box(0.12, 2.8, 0.12, -w + 0.12 + (i / 6) * (w * 2 - 0.24), 1.6, s * (d - 0.2), '#3d4743'))
  for (const s of [-1, 1]) m.push(plate([[-0.1, 0], [w + 0.1, 0], [w / 2, 0.85]], d * 2 + 0.2, -d - 0.1, s < 0 ? '#b8d2c3' : '#33453a').translate(s < 0 ? -w : 0, 3.05, 0)); m.push(box(2.6, 1.1, 0.06, -w / 2, 1.7, d - 0.12, '#2a3330'), box(3, 0.1, 0.5, -w / 2, 1.1, d + 0.05, '#7c5a3e'))
  o.add(x, z, -a, 0, ...m)
}

function games(o: Pieces) { // a wooden tower with a slide, a swing and soft half balls
  const W = '#9b7146', R = '#8d4a35', Y = '#d9a93a', m: THREE.BufferGeometry[] = [box(3, 0.12, 3, 0, 1.4, 0, W), tinted(new THREE.ConeGeometry(2.5, 1.7, 8).translate(0, 4.4, 0), R), tinted(new THREE.ConeGeometry(1.1, 1.1, 8).translate(0, 5.6, 0), '#a0573f')]
  for (let k = 0; k < 8; k++) { const t = k * 0.785 + 0.39; m.push(cyl(0.09, 0.1, 3.6, Math.cos(t) * 1.75, 0, Math.sin(t) * 1.75, W, 7)); if (k % 2) m.push(bar([Math.cos(t) * 1.75, 2.2, Math.sin(t) * 1.75], [Math.cos(t + 0.785) * 1.75, 2.2, Math.sin(t + 0.785) * 1.75], 0.05, W)) }
  m.push(tinted(new THREE.BoxGeometry(0.7, 0.05, 3).rotateX(0.5).translate(0, 0.78, 3.1), '#b9bec0')); for (const s of [-0.38, 0.38]) m.push(bar([s, 1.6, 1.75], [s, 0.18, 4.4], 0.05, Y)); for (let k = 0; k < 4; k++) m.push(box(0.9, 0.06, 0.2, 0, 0.28 + k * 0.3, -2.4 + k * 0.2, W))
  o.add(-804, 197, 0.3, 0, ...m)
  const g: THREE.BufferGeometry[] = [bar([-2, 2.5, 0], [2, 2.5, 0], 0.06, W)]; for (const s of [-2, 2]) for (const f of [-1, 1]) g.push(bar([s, 2.5, 0], [s, 0, f * 0.95], 0.06, W)); for (const s of [-0.9, 0.9]) { for (const k of [-0.22, 0.22]) g.push(bar([s + k, 2.48, 0], [s + k, 0.52, 0], 0.012, '#5c6265', 4)); g.push(box(0.5, 0.05, 0.22, s, 0.5, 0, R)) }
  o.add(-812.6, 203.4, 0.5, 0, ...g); DOMES.forEach(([x, z], i) => o.add(x, z, 0, 0, ball(0.55, 0, 0, 0, ['#d9a93a', '#c4623f', '#5b87a8'][i % 3], 1, 0.9, 1)))
}

/** Everything in the garden. Returns the water of the pool. */
export function park(o: Pieces) {
  bombas(o); orchards(o); saint(o); kiosk(o); games(o)
  { // The pool in its square bed
    const [x, z] = POOL, c = Math.cos(POOL_TURN), s = Math.sin(POOL_TURN), e: P2[] = [[-6, -6], [6, -6], [6, 6], [-6, 6], [-6, -6]].map(([u, v]): P2 => [x + c * u - s * v, z + s * u + c * v])
    for (let i = 0; i < 4; i++) { o.rail(e[i], e[i + 1], 0.12, 0.6); o.run(e[i], e[i + 1], 0, 0.14, -0.1, 0.1, '#cfc7b6') }
    o.add(x, z, 0, 0, tinted(new THREE.CylinderGeometry(3.75, 3.8, 0.55, 36, 1, true).translate(0, 0.27, 0), '#dcd8cc'), tinted(new THREE.RingGeometry(3.35, 3.78, 36).rotateX(-Math.PI / 2).translate(0, 0.55, 0), '#e9e6dc'), tinted(new THREE.CylinderGeometry(3.36, 3.36, 0.3, 36, 1, true).translate(0, 0.4, 0), '#a9dadd'), cyl(0.12, 0.2, 0.55, 0, 0.1, 0, '#d5d2c8'))
  }
  const seat = (x: number, z: number, a: number) => { const m: THREE.BufferGeometry[] = []; for (let i = 0; i < 4; i++) m.push(box(1.8, 0.04, 0.1, 0, 0.45, 0.2 - i * 0.12, WOOD)); for (let i = 0; i < 3; i++) m.push(box(1.8, 0.1, 0.035, 0, 0.6 + i * 0.13, -0.24 - i * 0.03, WOOD)); for (const s of [-0.75, 0.75]) m.push(box(0.05, 0.45, 0.46, s, 0.22, 0, IRON), bar([s, 0.42, -0.2], [s, 0.92, -0.32], 0.025, IRON)); o.add(x, z, a, 0, ...m) }
  for (const q of SEATS) seat(...q)
  // The slate square: white planters with a wooden seat around them. Round white pots at the entrance from the avenue.
  for (const [x, z, w, d, a] of PLANTERS) o.add(x, z, a, 0, box(w * 2 - 0.5, 0.62, d * 2 - 0.5, 0, 0.31, 0, '#efece4'), box(w * 2 - 0.8, 0.04, d * 2 - 0.8, 0, 0.63, 0, '#5d4a3a'), box(w * 2 + 0.5, 0.36, d * 2 + 0.5, 0, 0.2, 0, '#8f8b84'), ...[-1, 1].flatMap(s => [0, 1, 2].map(i => box(w * 2 + 0.6, 0.05, 0.12, 0, 0.42, s * (d + 0.22 - i * 0.14), WOOD))), ...[-1, 1].flatMap(s => [0, 1, 2].map(i => box(0.12, 0.05, d * 2 + 0.2, s * (w + 0.22 - i * 0.14), 0.42, 0, WOOD))))
  for (const [x, z] of POTS) o.add(x, z, 0, 0, cyl(0.85, 0.55, 0.85, 0, 0, 0, '#f2f0ea', 20), cyl(0.7, 0.7, 0.03, 0, 0.83, 0, '#5d4a3a', 16))
  // Above the car park: glass boxes with a white roof, and stairs that go down behind a railing
  for (const [x, z, w, d, h] of BOXES) { if (h < 2) { o.add(x, z, 0, 0, box(w * 2, h, d * 2, 0, h / 2, 0, '#e6e3da'), ...[0, 1, 2, 3].map(i => box(w * 2 + 0.02, 0.05, d * 2 + 0.02, 0, 0.3 + i * 0.2, 0, '#8f8f8b')), box(w * 1.3, 0.05, d * 1.3, 0, h, 0, '#55585a')); continue }
    const m = [box(w * 2 - 0.2, h - 0.2, d * 2 - 0.2, 0, h / 2, 0, '#7f9aa0'), box(w * 2 + 0.3, 0.26, d * 2 + 0.3, 0, h + 0.05, 0, '#efede6'), box(w * 1.2, 0.16, d * 1.2, 0, h + 0.24, 0, '#a9adad'), box(1.1, 2.1, 0.06, 0, 1.05, d - 0.08, '#4b5a60')]; for (const u of [-1, -0.33, 0.33, 1]) for (const s of [-1, 1]) m.push(box(0.07, h, 0.07, u * (w - 0.06), h / 2, s * (d - 0.06), '#c9cccb'), box(0.07, h, 0.07, s * (w - 0.06), h / 2, u * (d - 0.06), '#c9cccb')); o.add(x, z, 0, 0, ...m) }
  for (const q of RAMPS) {
    const [a, b, c, d] = q, l = b[0] - a[0], lerp = (p: P2, r: P2, t: number): P2 => [p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t]
    for (let i = 0; i < 4; i++) { const p = q[i], r = q[(i + 1) % 4]; o.sides([p, r], -3.2, 0, i === 1 ? '#3a3f42' : '#b5a48c'); o.run(p, r, 0, 0.16, -0.12, 0.12, '#d8cbb2'); o.rail(p, r, 0.16, 0.86) }
    const n = 18; for (let k = 0; k < n; k++) { const y = -(k + 1) * 0.17, p = lerp(a, b, k / (n + 3)), r = lerp(d, c, k / (n + 3)), w = l / (n + 3); o.add(p[0] + w / 2, (p[1] + r[1]) / 2, 0, 0, box(w, 0.2, Math.abs(r[1] - p[1]) - 0.02, 0, y, 0, k % 2 ? '#a39a8b' : '#aca394')) }
    o.flat([lerp(a, b, 0.8), b, c, lerp(d, c, 0.8)], -3.1, '#5a5a58')
  }
  { const p = Array.from({ length: 29 }, (_, i): P2 => [RING.x + Math.cos(i * 0.2244) * RING.a, RING.z + Math.sin(i * 0.2244) * RING.b]); for (const line of [p, BED]) for (let i = 0; i + 1 < line.length; i++) o.run(line[i], line[i + 1], 0, 0.45, -0.16, 0.16, i % 2 ? '#d9cbb2' : '#d5c6ac', 0.08) }
  return new THREE.CircleGeometry(3.37, 36).rotateX(-Math.PI / 2).translate(POOL[0], 0.42, POOL[1])
}
