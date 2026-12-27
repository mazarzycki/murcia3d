import * as THREE from 'three'
import { Carver, type P2, type P3 } from './carver'
import type { Vec } from './collision'
import { plaster } from './masonry'

/**
 * Carved stone on the front of the Almudí: the Matron of Murcia by Hernando de Torquemada (1575), the royal arms and the two shields of
 * the city. Modelled by eye after photographs, with much less detail than the real ones. See FACTS.md.
 */
/** The front has two straight parts. Each: where it begins, and its direction. */
const part = (a: P2, b: P2): [P2, number] => [a, -Math.atan2(b[1] - a[1], b[0] - a[0])]
const WEST = part([-425.78, 31.51], [-403.14, 42.68]), EAST = part([-403.14, 42.68], [-384.78, 50.56])
const PALE = '#ebdebd', MID = '#e0d0aa', LOW = '#d2c19a'

export class Carvings {
  readonly group = new THREE.Group()
  constructor() {
    const c = new Carver(); c.blocks = 0
    /** Moves to a place on the front: metres along it and height. */
    const on = ([[x, z], a]: [P2, number], s: number, y: number) => c.at(x + Math.cos(a) * s, z - Math.sin(a) * s, a, y)
    const ball = (x: number, y: number, z: number, rx: number, ry = rx, rz = rx, n = 8, m = 5) => c.ball(x, y, z, rx, ry, rz, n, m), limb = (p: P3[], a: number, b = a, n = 6) => c.bar(p, k => a + (b - a) * k, n)
    this.matron(c, on, ball, limb); this.royal(c, on, ball, limb)
    for (const s of [6.35, 12.75]) this.city(c, on, ball, limb, s)
    const body = new THREE.Mesh(c.geometry(), plaster(0.1)); body.castShadow = body.receiveShadow = true
    this.group.add(body)
  }
  /** A seated woman with three children on a shield, an angel on each side, and a pelican on its nest above. */
  private matron(c: Carver, on: (w: [P2, number], s: number, y: number) => unknown, ball: (x: number, y: number, z: number, rx: number, ry?: number, rz?: number, n?: number, m?: number) => void, limb: (p: P3[], a: number, b?: number, n?: number) => void) {
    on(WEST, 11.9, 2.45)
    c.colour = LOW; limb([[-0.2, 1.95, 0.06], [-0.35, 1.78, 0.06], [-0.68, 1.75, 0.06], [-0.62, 1.2, 0.06], [-0.72, 0.4, 0.06], [-0.3, 0.05, 0.06], [0, 0.02, 0.06], [0.3, 0.05, 0.06], [0.72, 0.4, 0.06], [0.62, 1.2, 0.06], [0.68, 1.75, 0.06], [0.35, 1.78, 0.06], [0.2, 1.95, 0.06], [-0.2, 1.95, 0.06]], 0.06); for (const k of [-1, 1]) for (const [x, y] of [[0.68, 1.78], [0.7, 0.36], [0.22, 1.97], [0.28, 0.03]]) ball(k * x, y, 0.09, 0.09, 0.09, 0.06)
    c.colour = PALE // the woman
    ball(0, 1.52, 0.17, 0.115, 0.145, 0.11); c.colour = LOW; ball(0, 1.57, 0.13, 0.15, 0.15, 0.1); c.colour = PALE
    limb([[0, 1.42, 0.13], [0, 1.25, 0.14], [0, 0.98, 0.15]], 0.15, 0.2, 8); for (const k of [-1, 1]) limb([[k * 0.17, 1.34, 0.14], [k * 0.36, 1.1, 0.2], [k * 0.2, 0.96, 0.27]], 0.065, 0.05)
    c.colour = MID; for (const [a, b, d] of [[-0.24, -0.2, 0.12], [-0.12, -0.1, 0.1], [0, 0.02, 0.11], [0.12, 0.1, 0.1], [0.24, 0.17, 0.12]]) limb([[a * 0.6, 0.98, 0.12], [a, 0.76, 0.26], [b, 0.5, 0.2], [b * 1.3, 0.2, 0.1]], d, 0.075); c.colour = PALE; for (const k of [-1, 1]) ball(k * 0.16, 0.17, 0.16, 0.08, 0.05, 0.12)
    // One child at her breast, one standing at her neck, one at her knee
    ball(-0.2, 1.1, 0.3, 0.085, 0.09, 0.085); limb([[-0.25, 1.02, 0.29], [-0.45, 0.84, 0.25], [-0.55, 0.66, 0.18]], 0.085, 0.05); limb([[-0.42, 0.86, 0.26], [-0.5, 0.6, 0.24], [-0.58, 0.46, 0.14]], 0.055, 0.035)
    ball(0.2, 1.46, 0.24, 0.085, 0.095, 0.085); limb([[0.24, 1.36, 0.24], [0.29, 1.12, 0.26], [0.26, 0.98, 0.26]], 0.085, 0.07); limb([[0.23, 1.0, 0.27], [0.16, 0.82, 0.32]], 0.05, 0.035); limb([[0.3, 1.0, 0.26], [0.38, 0.8, 0.24]], 0.05, 0.035); limb([[0.24, 1.32, 0.27], [0.08, 1.36, 0.28]], 0.04, 0.03)
    ball(0.42, 0.95, 0.22, 0.08, 0.09, 0.08); limb([[0.43, 0.86, 0.2], [0.45, 0.66, 0.2], [0.44, 0.52, 0.2]], 0.075, 0.07); limb([[0.42, 0.54, 0.2], [0.4, 0.24, 0.16]], 0.05, 0.035); limb([[0.48, 0.54, 0.18], [0.52, 0.26, 0.12]], 0.05, 0.035)
    for (const [x, y] of [[-0.47, 1.52], [0.47, 1.52], [-0.53, 1.06], [0.56, 1.16], [-0.52, 0.28], [0.56, 0.18]]) { c.colour = MID; c.box(x - 0.11, x + 0.11, y - 0.04, y + 0.02, 0.05, 0.13); for (const e of [-0.09, 0, 0.09]) ball(x + e, y + 0.05, 0.1, 0.03, 0.05, 0.03, 6, 4) } // six crowns
    for (const k of [-1, 1]) { // angels with ribbons
      c.colour = PALE; ball(k * 1.12, 1.53, 0.17, 0.11, 0.13, 0.11); c.colour = LOW; ball(k * 1.15, 1.58, 0.13, 0.13, 0.12, 0.1); c.colour = PALE
      limb([[k * 1.14, 1.4, 0.13], [k * 1.18, 1.16, 0.16], [k * 1.22, 0.96, 0.15]], 0.15, 0.14, 8); limb([[k * 1.05, 1.32, 0.17], [k * 0.88, 1.2, 0.2], [k * 0.72, 1.28, 0.14]], 0.055, 0.04); limb([[k * 1.26, 1.32, 0.16], [k * 1.48, 1.16, 0.18], [k * 1.55, 1.36, 0.16]], 0.055, 0.04)
      c.colour = MID; for (const [x, f, r] of [[1.12, 1.02, 0.1], [1.2, 1.16, 0.11], [1.28, 1.32, 0.11], [1.36, 1.46, 0.09]]) limb([[k * x, 1.0, 0.13], [k * (x + 0.05), 0.72, 0.18], [k * f, 0.42, 0.1]], r, 0.06); c.colour = PALE; limb([[k * 1.14, 0.62, 0.17], [k * 1.08, 0.36, 0.15], [k * 1.16, 0.12, 0.1]], 0.08, 0.045); limb([[k * 1.32, 0.6, 0.15], [k * 1.44, 0.34, 0.12], [k * 1.6, 0.16, 0.08]], 0.08, 0.045)
      c.colour = LOW; for (let i = 0; i < 6; i++) limb([[k * 1.26, 1.38, 0.08], [k * (1.32 + i * 0.03), 1.62 + (5 - i) * 0.03, 0.1], [k * (1.24 + i * 0.09), 2.04 - i * 0.09, 0.07]], 0.05, 0.03, 5)
      c.colour = MID; c.loft([[k * 1.56, 1.3, 0.14], [k * 1.42, 1.02, 0.2], [k * 1.1, 0.84, 0.24], [k * 0.88, 0.62, 0.2], [k * 0.9, 0.38, 0.16], [k * 1.06, 0.36, 0.16], [k * 1.06, 0.5, 0.18]], [[0.08, 0.03], [0.09, 0.03], [0.09, 0.03], [0.09, 0.03], [0.08, 0.03], [0.07, 0.03], [0.05, 0.02]], 8)
    }
    c.colour = LOW; ball(0, 2.1, 0.12, 0.3, 0.11, 0.16); for (let i = 0; i < 9; i++) ball(-0.28 + i * 0.07, 2.02 + ((i * 5) % 3) * 0.02, 0.2, 0.06, 0.035, 0.05, 6, 4); c.colour = MID; ball(0, 2.36, 0.13, 0.2, 0.27, 0.15); limb([[0, 2.55, 0.14], [0.04, 2.72, 0.17], [0.02, 2.66, 0.28], [0.0, 2.5, 0.29]], 0.075, 0.03)
    for (const k of [-1, 1]) for (let i = 0; i < 7; i++) limb([[k * 0.14, 2.5 - i * 0.02, 0.11], [k * (0.32 + i * 0.02), 2.62 - i * 0.05, 0.13], [k * (0.72 - i * 0.055), 2.52 - i * 0.09, 0.07]], 0.05, 0.026, 5)
  }
  /** The crown, the raised edge and the chain of the Golden Fleece around the royal shield. */
  private royal(c: Carver, on: (w: [P2, number], s: number, y: number) => unknown, ball: (x: number, y: number, z: number, rx: number, ry?: number, rz?: number, n?: number, m?: number) => void, limb: (p: P3[], a: number, b?: number, n?: number) => void) {
    on(EAST, 9.55, 7.95)
    const w = 0.86, edge: P3[] = [[-w, 1.05, 0.27], ...Array.from({ length: 13 }, (_, i): P3 => { const a = Math.PI + (i / 12) * Math.PI; return [Math.cos(a) * w, -0.2 + Math.sin(a) * 0.9, 0.27] }), [w, 1.05, 0.27], [-w, 1.05, 0.27]]
    c.colour = PALE; limb(edge, 0.05)
    for (let i = 0; i < 34; i++) { const a = -0.72 - (i / 33) * (Math.PI * 2 - 1.7) + Math.PI / 2 - 0.13, x = Math.cos(a) * 1.13, y = 0.02 + Math.sin(a) * 1.3; c.colour = i % 2 ? PALE : LOW; if (i % 2) ball(x, y, 0.16, 0.085, 0.085, 0.1, 7, 4); else { ball(x, y, 0.13, 0.06, 0.06, 0.07, 6, 4); ball(x * 1.05, y * 1.04, 0.11, 0.045, 0.045, 0.06, 6, 4) } }
    c.colour = MID; ball(0, -1.4, 0.18, 0.17, 0.09, 0.09); ball(0.17, -1.36, 0.18, 0.06, 0.07, 0.06); for (const x of [-0.12, 0.1]) limb([[x, -1.45, 0.18], [x - 0.01, -1.6, 0.16]], 0.028, 0.02)
    c.colour = PALE; limb([[-0.72, 1.18, 0.22], [-0.36, 1.13, 0.34], [0, 1.11, 0.38], [0.36, 1.13, 0.34], [0.72, 1.18, 0.22]], 0.085); c.colour = LOW; for (let i = -4; i < 5; i++) ball(i * 0.165, 1.14 + Math.abs(i) * 0.012, 0.43 - Math.abs(i) * 0.04, 0.045, 0.045, 0.04, 6, 4)
    c.colour = PALE; for (let i = -2; i < 3; i++) { const x = i * 0.32, z = 0.34 - Math.abs(i) * 0.05; limb([[x, 1.2, z], [x * 1.08, 1.5, z + 0.02]], 0.06, 0.04); for (const [u, v] of [[-0.08, 1.46], [0.08, 1.46], [0, 1.58]]) ball(x * 1.08 + u, v, z + 0.03, 0.06, 0.06, 0.05, 7, 4) } for (const i of [-1.5, -0.5, 0.5, 1.5]) { limb([[i * 0.32, 1.2, 0.32], [i * 0.34, 1.38, 0.32]], 0.035, 0.025); ball(i * 0.34, 1.42, 0.32, 0.045, 0.045, 0.045, 6, 4) }
  }
  /** Scrolls, shells and a small mask around an oval shield. */
  private city(c: Carver, on: (w: [P2, number], s: number, y: number) => unknown, ball: (x: number, y: number, z: number, rx: number, ry?: number, rz?: number, n?: number, m?: number) => void, limb: (p: P3[], a: number, b?: number, n?: number) => void, s: number) {
    on(EAST, s, 8.6)
    c.colour = PALE; limb(Array.from({ length: 19 }, (_, i): P3 => { const a = (i / 18) * Math.PI * 2; return [Math.cos(a) * 0.4, Math.sin(a) * 0.6, 0.2] }), 0.045)
    const curl = (x: number, y: number, r: number, from: number, way: number) => limb(Array.from({ length: 9 }, (_, i): P3 => { const a = from + way * (i / 8) * 4.4, q = r * (1 - i * 0.085); return [x + Math.cos(a) * q, y + Math.sin(a) * q, 0.14 + i * 0.006] }), 0.055, 0.035)
    for (const k of [-1, 1]) { c.colour = MID; curl(k * 0.42, 0.6, 0.2, k > 0 ? -1.2 : 4.34, k); curl(k * 0.55, 0.05, 0.19, k > 0 ? 1.9 : 1.24, -k); curl(k * 0.4, -0.55, 0.19, k > 0 ? 1.4 : 1.74, -k); c.colour = LOW; limb([[k * 0.56, 0.48, 0.12], [k * 0.66, 0.28, 0.13], [k * 0.58, 0.18, 0.12]], 0.06, 0.04); limb([[k * 0.62, -0.1, 0.12], [k * 0.62, -0.32, 0.13], [k * 0.5, -0.46, 0.12]], 0.06, 0.04) }
    c.colour = PALE; for (let i = -2; i < 3; i++) limb([[i * 0.05, 0.66, 0.16], [i * 0.11, 0.88 - Math.abs(i) * 0.05, 0.18]], 0.04, 0.05); ball(0, -0.76, 0.17, 0.13, 0.16, 0.12); c.colour = LOW; ball(0, -0.68, 0.14, 0.17, 0.12, 0.1); for (const k of [-1, 1]) ball(k * 0.05, -0.74, 0.28, 0.02, 0.016, 0.015, 5, 3); ball(0, -0.82, 0.28, 0.035, 0.014, 0.014, 5, 3)
  }
  draw(eye: Vec) { this.group.visible = Math.hypot(eye.x + 405, eye.z - 41) < 170 }
}
