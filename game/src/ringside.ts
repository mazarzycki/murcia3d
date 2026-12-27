import * as THREE from 'three'
import { Carver, type P2 } from './carver'
import type { City } from './city'
import type { Collision, Vec } from './collision'
import { plain, type Front, type Win } from './fronts'
import { bars, picture, plaster } from './masonry'
import type { House } from './parts'

/**
 * What stands around the bullring and the old stadium: the fence with its pillars, the walls of the yard, the entrance of the car park
 * and the trees along Ronda de Garay. Places come from the official aerial photograph, shapes from photographs. See FACTS.md.
 */
const CREAM = '#ecd9b0', CAP = '#d9c196', RED = '#8c3239', BRICK = '#b48468', BLUE = '#6f8fae'
/** The fence, from the white house in the north around the front to the sheds in Calle Joselito. Gates are left open. */
const WEST: P2[] = [[484.6, -217.6], [477.5, -206.5], [471.9, -195.5], [468.9, -184], [467.9, -171.5], [468.9, -159.5], [472.3, -147.8], [477.3, -138], [483.8, -127], [488.3, -119.4], [490.35, -116.25]], SOUTH: P2[] = [[492.1, -112.9], [496.5, -105.1], [509.5, -108], [522.8, -111.6], [531.5, -115.2], [544.5, -120.3], [556.9, -125]]
/** Plain walls: line and height. */
const WALLS: [P2[], number, string][] = [
  [[[591.6, -178.8], [594.4, -185.4]], 2.7, '#e0d5bf'], [[[530.9, -236.3], [547, -243.6], [564.3, -251.4]], 2.8, '#eae5da'],
  [[[535.5, -316.5], [546, -321.5], [562, -332.8], [590, -348], [604, -354.2], [624, -357.5], [629.5, -354.5]], 2.4, '#d6cdbd'],
]
const YARDGATE: P2[] = [[591.3, -143.7], [596.2, -146]]
/** Entrance of the car park: a long sign on three posts. */
const SIGN: P2 = [500, -289.6], ALONG = Math.atan2(0.401, 0.916), LONG = 26, POSTS = [0.6, 18, 25.6], KIOSK: P2 = [506.2, -281.6]

/** Trees of the right kind, and plain walls for the sheds. */
export function addRingside(city: City) {
  if (city.sample) return false
  const own = (city.planted ??= []), keep: number[] = []
  for (let i = 0; i < city.trees.length; i += 2) {
    const x = city.trees[i], z = city.trees[i + 1]
    if (x > 462 && x < 496 && z > -222 && z < -103) own.push(x, z, 2, 0.6 + ((i * 7) % 5) * 0.03, 0.92, 0); else keep.push(x, z)
  }
  city.trees = keep
  for (const [x, z, kind, s] of [[560.7, -240, 2, 0.75], [566.5, -221, 2, 0.62], [558.4, -214.7, 2, 0.6], [634, -187.6, 1, 1.05], [618.6, -165, 1, 0.95], [623.6, -154.3, 1, 1.1], [627, -150.2, 1, 0.85], [629, -190, 1, 0.8], [656.7, -202.3, 2, 0.5], [646.5, -196.8, 2, 0.45], [618, -171.5, 4, 1.1], [620.5, -160, 4, 1.2]]) own.push(x, z, kind, s, 1, 0)
  for (const b of city.buildings) {
    const x = b.r[0][0], z = b.r[0][1]
    if (b.s === 237 && b.h < 5 && x > 510 && x < 532 && z < -230 && z > -265) { b.own = -1; b.side = '#e6e1d6'; b.bare = true }
  }
  return true
}

/** The long white house between the ring and the car park. Only its outline, its height and the colour of its roof are known; the windows are a guess. */
const white = (doors: boolean) => (g: Front) => {
  const E = g.long, n = Math.max(1, Math.round(E / 4)), w = E / n, W = plain('#efede7'), low: Win[] = [], up: Win[] = []
  if (E < 3) { g.storey(0, E, 0, g.H, W); return }
  for (let i = 0; i < n; i++) { const m = (i + 0.5) * w; low.push(doors && i % 4 === 1 ? { m, w: 2.2, y: 0.05, h: 2.7, many: 2, frame: '#3b3f44' } : { m, w: w - 1.1, y: 0.95, h: 1.85, many: 2, frame: '#3b3f44' }); up.push({ m, w: w - 0.9, y: 4.5, h: 1.5, many: 2, frame: '#3b3f44' }) }
  g.storey(0, E, 0, 3.6, W, low); g.storey(0, E, 3.6, g.H, W, up)
  g.box(0, E, 0, 0.35, -0.02, 0.05, '#c9c5bb'); g.box(0, E, 3.45, 3.7, -0.02, 0.12, '#dedbd3'); g.box(0, E, g.H - 0.3, g.H, -0.05, 0.16, '#dedbd3'); for (let i = 0; i <= n; i++) { const s = Math.min(E - 0.16, Math.max(0.16, i * w)); g.box(s - 0.16, s + 0.16, 0.35, g.H - 0.3, 0, 0.1, '#e6e3db') }
}
/** Low sheds of the yard: cream plaster, small windows high up, the edge of a clay roof. */
const shed = (g: Front) => {
  const E = g.long, n = Math.max(1, Math.floor(E / 5.5)), W = plain('#e6d3ac')
  g.storey(0, E, 0, g.H, W, E < 6 ? [] : Array.from({ length: n }, (_, i) => ({ m: ((i + 0.5) * E) / n, w: 0.95, y: 2.35, h: 0.7, grille: true, frame: '#4b3a30' })))
  g.box(0, E, 0, 0.6, -0.02, 0.05, '#cdb48a'); g.box(0, E, g.H - 0.02, g.H + 0.14, -0.1, 0.32, '#b0714f')
}
export const RONDA: House[] = [{ name: 'sheds of the bullring', s: 45, at: [592, -165], far: 45, side: '#e0ceab', bare: true, fronts: [[[[609.67, -150.75], [596.73, -180.85]], shed], [[[557.42, -124.99], [576.92, -132.85], [591.63, -143.91]], shed], [[[594.43, -185.37], [583.31, -211.67]], shed], [[[596.12, -145.95], [609.67, -150.75]], shed]] }, { name: 'White house beside the bullring', s: 198, at: [497, -240], side: '#ebe8e1', bare: true, fronts: [[[[497.73, -263.05], [481.51, -221.98]], white(true)], [[[513.99, -257.03], [497.73, -263.05]], white(false)], [[[481.51, -221.98], [490.27, -217.4]], white(false)], [[[499.8, -221.02], [513.99, -257.03]], white(false)]] }]

export class Ringside {
  readonly group = new THREE.Group()
  private fine: THREE.Mesh
  constructor(world: Collision) {
    const c = new Carver(), f = new Carver(); c.blocks = f.blocks = 0
    /** Every piece between two points, in a frame with x along it and z towards the street. */
    const pieces = (line: P2[], draw: (long: number) => void) => { for (let i = 0; i + 1 < line.length; i++) { const [ax, az] = line[i], [bx, bz] = line[i + 1], l = Math.hypot(bx - ax, bz - az), a = Math.atan2(-(bz - az), bx - ax); c.at(ax, az, a); f.at(ax, az, a); draw(l) } }
    const pillar = (x: number, z: number, h = 2.55, s = 0.34) => { c.at(x, z, 0.5); c.colour = CREAM; c.box(-s, s, 0, h, -s, s); c.colour = CAP; c.box(-s - 0.05, s + 0.05, 0, 0.45, -s - 0.05, s + 0.05); c.box(-s - 0.1, s + 0.1, h, h + 0.16, -s - 0.1, s + 0.1); c.colour = CREAM; c.lathe(0, h + 0.16, 0, [[s * 1.25, 0], [s * 0.35, 0.24], [0, 0.26]], 4, Math.PI / 4, Math.PI * 2, 1, true); world.addPost(x, z, s) }
    const rails = (line: P2[], mesh: (i: number) => boolean) => {
      let i = 0
      pieces(line, l => {
        const n = Math.max(1, Math.round(l / 4.2)), high = 2.3, red = mesh(i++)
        c.colour = red ? '#cbbfa9' : BRICK; c.box(0, l, 0, red ? 0.95 : 0.55, -0.12, 0.12); c.colour = CAP; if (!red) c.box(0, l, 0.55, 0.63, -0.16, 0.16)
        if (red) { f.colour = '#9c3d33'; for (let x = 0.07; x < l; x += 0.14) f.quad([x - 0.035, 0.95, 0], [x + 0.035, 0.95, 0], [x + 0.035, 2.75, 0], [x - 0.035, 2.75, 0]); for (let y = 1.02; y < 2.75; y += 0.14) f.quad([0, y - 0.035, 0], [l, y - 0.035, 0], [l, y + 0.035, 0], [0, y + 0.035, 0]); for (let k = 0; k <= n * 2; k++) f.box((l * k) / (n * 2) - 0.03, (l * k) / (n * 2) + 0.03, 0.9, 2.8, -0.03, 0.03) }
        else { bars(f, 0, l, 0.6, () => high, 0, 0.16, '#6b2b30', 0.014); f.colour = '#6b2b30'; for (const y of [0.8, high - 0.12]) f.box(0, l, y, y + 0.05, -0.02, 0.02) }
        for (let k = 1; k < n; k++) { const x = (l * k) / n; c.colour = CREAM; c.box(x - 0.22, x + 0.22, 0, 2.4, -0.22, 0.22); c.colour = CAP; c.box(x - 0.29, x + 0.29, 2.4, 2.54, -0.29, 0.29) }
      })
      for (const [x, z] of line) pillar(x, z)
      world.addRail(line.flat(), 2.3)
    }
    rails(WEST, i => i < 5); rails(SOUTH, () => false)
    // The two leaves of the gate stand open towards the court
    for (const [[x, z], s] of [[[490.35, -116.25], 1], [[492.1, -112.9], -1]] as [P2, number][]) { f.at(x, z, -0.503); f.colour = '#6b2b30'; const u = s * -0.05; for (let q = 0.4; q < 2.1; q += 0.16) f.box(u - 0.014, u + 0.014, 0.1, 2.4, -q - 0.014, -q + 0.014); for (const y of [0.1, 1.2, 2.35]) f.box(u - 0.02, u + 0.02, y, y + 0.05, -2.1, -0.35); world.addRail([x, z, x - Math.sin(-0.503) * 2.1, z - Math.cos(-0.503) * 2.1], 2.3) }
    // Walls of the yard, of the car park and of the lane behind the north stand
    for (const [line, h, k] of WALLS) { pieces(line, l => { c.colour = k; c.box(0, l, 0, h, -0.14, 0.14); c.colour = CAP; c.box(0, l, h, h + 0.1, -0.2, 0.2); c.colour = '#c4b79f'; c.box(0, l, 0, 0.4, -0.17, 0.17) }); world.addRail(line.flat(), h) }
    pieces(YARDGATE, l => { c.colour = RED; c.box(0, l, 0.1, 2.5, -0.05, 0.05); f.colour = '#64222a'; for (let x = 0.1; x < l; x += 0.45) f.box(x - 0.03, x + 0.03, 0.1, 2.5, 0.05, 0.09) }); world.addRail(YARDGATE.flat(), 2.4)
    // Car park: the sign over the way in, a kiosk between the lanes, raised barriers and a fence
    const on = (s: number, o = 0): P2 => [SIGN[0] + Math.sin(ALONG) * s + Math.cos(ALONG) * o, SIGN[1] + Math.cos(ALONG) * s - Math.sin(ALONG) * o]
    for (const s of POSTS) { const [x, z] = on(s); c.at(x, z, ALONG); c.colour = BLUE; c.box(-0.36, 0.36, 0, 4.1, -0.36, 0.36); c.colour = '#5b7893'; c.box(-0.4, 0.4, 0, 0.3, -0.4, 0.4); world.addPost(x, z, 0.38) }
    c.at(SIGN[0], SIGN[1], ALONG); c.colour = '#36559c'; c.box(-0.26, 0.26, 4.05, 5.2, -0.4, LONG + 0.4, true); c.colour = '#e6e9ee'; c.box(-0.28, 0.28, 5.2, 5.25, -0.42, LONG + 0.42)
    c.at(KIOSK[0], KIOSK[1], ALONG); c.colour = '#dfe5ea'; c.box(-1.1, 1.1, 0.15, 2.5, -0.75, 0.75); c.colour = '#4e6675'; for (const z of [-0.76, 0.76]) c.quad([-0.9, 1.1, z], [0.9, 1.1, z], [0.9, 2.1, z], [-0.9, 2.1, z]); c.colour = '#3f8fc4'; c.box(-1.2, 1.2, 2.5, 2.8, -0.85, 0.85); c.colour = '#b9b3a6'; c.box(-1.7, 1.7, 0, 0.15, -1, 1)
    { const w: P2[] = [[-1.25, -0.95], [1.6, -0.95], [1.6, 0.95], [-1.25, 0.95]]; world.addRoom(w.flatMap(([u, v]) => [KIOSK[0] + Math.cos(ALONG) * u + Math.sin(ALONG) * v, KIOSK[1] - Math.sin(ALONG) * u + Math.cos(ALONG) * v]), 2.5) }
    for (const v of [-1, 1]) { f.at(KIOSK[0], KIOSK[1], ALONG); f.colour = '#e6a42c'; f.box(1.25, 1.55, 0.15, 1.15, v * 0.8 - 0.14, v * 0.8 + 0.14); for (let k = 0; k < 6; k++) { f.colour = k % 2 ? '#c23a34' : '#f2f1ec'; f.bar([[1.4, 1.05 + k * 0.45, v * (0.9 + k * 0.03)], [1.4, 1.5 + k * 0.45, v * (0.93 + k * 0.03)]], () => 0.045, 5) } }
    const [m0, m1] = [on(18.4), on(LONG + 2.6)]; pieces([m0, m1], l => { bars(f, 0, l, 0.1, () => 1.95, 0, 0.12, '#a5abad', 0.007); f.colour = '#a5abad'; for (let y = 0.2; y < 2; y += 0.25) f.quad([0, y, 0], [l, y, 0], [l, y + 0.012, 0], [0, y + 0.012, 0]); for (let x = 0; x <= l; x += 2.2) f.box(x - 0.035, x + 0.035, 0, 2.05, -0.035, 0.035) }); world.addRail([...m0, ...m1], 2)
    // Umbrellas and awnings in the garden between the ring and the white house
    for (const [x, z, s, k] of [[516.4, -224.2, 3.4, '#f0eee8'], [523.4, -223.6, 2.7, '#f0eee8'], [533, -226.2, 4.2, '#41655a'], [517.4, -236, 2.6, '#f0eee8']] as [number, number, number, string][]) { c.at(x, z, 0.4); c.colour = k; c.lathe(0, 2.7, 0, [[s * 1.25, 0], [0.1, 1.3], [0, 1.35]], 4, Math.PI / 4, Math.PI * 2, 1, true); c.colour = '#c9c5bb'; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.box(u * s * 0.85 - 0.04, u * s * 0.85 + 0.04, 0, 2.75, v * s * 0.85 - 0.04, v * s * 0.85 + 0.04); const a = u * s * 0.85, b = v * s * 0.85; world.addPost(x + Math.cos(0.4) * a + Math.sin(0.4) * b, z - Math.sin(0.4) * a + Math.cos(0.4) * b, 0.06) } }

    const mat = plaster(0.1), body = new THREE.Mesh(c.geometry(), mat); this.fine = new THREE.Mesh(f.geometry(), mat)
    body.castShadow = body.receiveShadow = this.fine.castShadow = true
    const text = picture(2048, 92, g => { g.fillStyle = '#f3f3ee'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = '500 70px Rubik, Arial, sans-serif'; g.fillText('ESTADIO  LA  CONDOMINA', 1040, 50); g.beginPath(); g.roundRect(20, 8, 76, 76, 12); g.fill(); g.fillStyle = '#36559c'; g.font = '700 66px Rubik, Arial, sans-serif'; g.fillText('P', 58, 50) }).t
    const plateOf = (side: number) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(LONG, 1.12), new THREE.MeshLambertMaterial({ map: text, transparent: true, depthWrite: false })), [x, z] = on(LONG / 2, side * 0.275); p.rotation.y = ALONG + (side * Math.PI) / 2; p.position.set(x, 4.63, z); return p }
    this.group.add(body, this.fine, plateOf(-1), plateOf(1))
  }
  draw(eye: Vec) { const d = Math.hypot(eye.x - 540, eye.z + 230); this.group.visible = d < 700; this.fine.visible = d < 260 }
}
