import * as THREE from 'three'
import type { P2 } from './granvia'
import { join, tinted } from './shapes'
import type { Seat } from './squares'

/**
 * Calle Trapería has no lamp posts: black lanterns hang on curved arms on the walls of both sides, some with a basket of ferns and red flowers.
 * Each place is given by two corners of a wall, from left to right as you stand in front of it, and the metres from the first one. See FACTS.md.
 */
type Spot = [a: P2, b: P2, s: number, out?: number]
const place = ([a, b, s, out = 0.05]: Spot, more = 0): [x: number, z: number, turn: number] => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, d = out + more; return [a[0] + dx * s - dz * d, a[1] + dz * s + dx * d, Math.atan2(-dz, dx)] }
const W: Record<string, [P2, P2]> = {
  w21: [[-87.17, -286.14], [-88.72, -293.45]], w19: [[-81.69, -263.98], [-87.17, -286.14]], w17: [[-77.02, -245.09], [-81.69, -263.98]], w15: [[-73.22, -228.85], [-75.4, -238.31]], w13: [[-68.33, -207.78], [-72.09, -223.96]], w11: [[-60.91, -174.76], [-67.66, -202.59]], w9: [[-54.84, -149.75], [-60.91, -174.76]], w5: [[-52.13, -137.28], [-54.56, -148.44]],
  e34: [[-82.28, -297.26], [-78.89, -276.86]], e32: [[-78.89, -276.86], [-76.61, -264.14]], e28: [[-69.98, -240.74], [-68.23, -231.26]], e26: [[-68.23, -231.26], [-66.3, -222.93]], e24: [[-66.3, -222.93], [-63.47, -211.3]], e22: [[-62.01, -205.22], [-60.21, -197.25]], e20: [[-60.21, -197.25], [-57.91, -187.86]], e16: [[-53.37, -169.95], [-48.92, -152.43]], e14: [[-47.86, -148.61], [-45.31, -137.97]], e12: [[-45.31, -137.97], [-41.43, -121.72]], e8: [[-39.92, -116.37], [-38.61, -111.49]],
}
const on = (list: [string, number, number?][]) => list.map(([k, s, out]): Spot => [...W[k], s, out])
/** At the height of the first floor, below the long balconies, and above the red awnings. */
const HIGH = on([['w17', 5.55], ['w17', 14.05], ['w15', 3.3], ['w15', 9.2], ['w11', 3.5], ['w11', 12.75], ['w11', 21.95], ['w9', 5.05], ['w9', 16.3], ['w9', 23.05], ['e28', 0.35], ['e28', 9.4], ['e20', 0.24], ['e20', 9.4], ['e14', 0.35]])
const LOW = on([['w21', 6.98, 0.14], ['w19', 4.77, 0.2], ['w19', 17.5, 0.2], ['w13', 2.9, 0.15], ['w13', 13.9, 0.15], ['w5', 7.9], ['e34', 4.14, 0.18], ['e34', 16.54, 0.18], ['e32', 2.82, 0.12], ['e24', 3.99, 0.15], ['e24', 11.5, 0.15], ['e22', 3.79, 0.15], ['e12', 3.33, 0.14], ['e12', 6.65, 0.14], ['e8', 2.6, 0.02]])
const TOP = on([['e16', 3.67], ['e16', 10.4]])
export const LANTERNS: [list: [number, number, number][], y: number, flowers: boolean][] = [[TOP.map(p => place(p)), 5.15, false], [HIGH.map(p => place(p)), 4.62, true], [LOW.map(p => place(p)), 2.72, false]]
/** Tables along the walls: in front of the red house below its awnings, and at the blue house. */
export const traperiaTables = (): Seat[] => on([['e16', 6.6], ['e16', 9], ['e16', 11.4], ['e16', 13.8], ['e28', 3.2], ['e28', 6]]).map(p => { const [x, z, a] = place(p, 0.88); return { x, z, a: a + 0.4 } })
/** Along the street itself: no lamp posts here. */
export const onTraperia = (x: number, z: number) => { if (z > -104 || z < -300) return false; const LINE: P2[] = [[-85.8, -298.3], [-73.5, -242.4], [-65.1, -207.1], [-51.2, -149.2], [-48, -134.1], [-38.7, -99.4]]; for (let i = 0; i + 1 < LINE.length; i++) { const [p, q] = [LINE[i], LINE[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.max(0, Math.min(1, ((x - p[0]) * (q[0] - p[0]) + (z - p[1]) * (q[1] - p[1])) / (l * l))); if (Math.hypot(x - p[0] - (q[0] - p[0]) * t, z - p[1] - (q[1] - p[1]) * t) < 7) return true } return false }

/** The lantern with its arm, y: height of the arm on the wall, +z: away from it. */
export function lantern(y: number, flowers: boolean): [iron: THREE.BufferGeometry, glass: THREE.BufferGeometry, at: THREE.Vector3] {
  const C = '#1f2123', z = 0.86, lathe = (p: [number, number][], n = 6) => tinted(new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), n).translate(0, y, z), C), flat = (g: THREE.BufferGeometry) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q }
  const curve = new THREE.CatmullRomCurve3([[0, -0.3, 0], [0, -0.36, 0.16], [0, -0.18, 0.4], [0, -0.16, 0.64], [0, -0.02, 0.84], [0, 0.1, z]].map(([a, b, c]) => new THREE.Vector3(a, b + y, c))), parts = [tinted(new THREE.TubeGeometry(curve, 14, 0.035, 6), C), tinted(new THREE.BoxGeometry(0.1, 0.36, 0.04).translate(0, y - 0.22, 0.01), C)]
  for (const [v, w, r] of [[-0.3, 0.2, 0.09], [-0.1, 0.56, 0.07]]) parts.push(tinted(new THREE.TorusGeometry(r, 0.018, 5, 10).rotateY(Math.PI / 2).translate(0, y + v + 0.05, w), C)) // curls
  parts.push(lathe([[0.02, 0.02], [0.09, 0.06], [0.05, 0.12], [0.13, 0.18], [0.14, 0.2]]), lathe([[0.235, 0.66], [0.25, 0.69], [0.2, 0.75], [0.11, 0.85], [0.1, 0.93], [0.04, 0.97], [0.05, 1.02], [0, 1.08]]))
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); parts.push(tinted(new THREE.BoxGeometry(0.022, 0.5, 0.022).rotateX(0.18 * c).rotateZ(-0.18 * s).translate(s * 0.19, y + 0.43, z + c * 0.19), C), tinted(new THREE.ConeGeometry(0.03, 0.1, 4).translate(s * 0.225, y + 0.73, z + c * 0.225), C)) }
  if (flowers) for (let i = 0; i < 34; i++) { // a round basket: ferns hang down, red flowers between them
    const a = i * 2.4, k = i / 34, r = 0.06 + Math.sqrt(k) * 0.17, v = -0.42 - (1 - k) * 0.12 - (i % 3) * 0.05, g = i % 4 === 1 ? new THREE.IcosahedronGeometry(0.05 + (i % 3) * 0.012, 0) : new THREE.ConeGeometry(0.045, 0.3 + (i % 5) * 0.05, 4).rotateX(Math.PI * 0.86).translate(0, -0.06, 0.04)
    parts.push(tinted(g.rotateY(a).translate(Math.sin(a) * r, y + v, 0.5 + Math.cos(a) * r), i % 4 === 1 ? ['#a8323a', '#c24a52'][i % 2] : ['#4f7f38', '#6a9a45', '#3f6b31', '#7fa94f'][i % 4 === 0 ? 0 : (i % 3) + 1]))
  }
  return [join(parts.map(flat)), tinted(new THREE.LatheGeometry([[0.125, 0.2], [0.225, 0.66]].map(([a, b]) => new THREE.Vector2(a, b)), 6).translate(0, y, z)), new THREE.Vector3(0, y + 0.45, z)]
}
