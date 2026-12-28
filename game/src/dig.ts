import * as THREE from 'three'
import { Carver, type P2, type P3 } from './carver'
import type { City } from './city'
import type { Collision, Vec } from './collision'
import { plaster } from './masonry'
import { DEEP, DIG } from './places'

/**
 * The excavation of San Esteban: streets and houses of the Arrixaca, the northern quarter of the Islamic city. Every wall here was traced on the
 * official aerial photograph; how high they stand is a guess, and the floor lies 2.2 metres below the street. You look into it over a fence. See FACTS.md.
 */
/** One picture of the aerial photograph: place of its corner, metres for one point. Then the walls as pairs of points. */
type Sheet = [x: number, z: number, px: number, py: number, step: number, walls: number[][]]
const SHEETS: Sheet[] = [
  [-530, -572, 9, 12, 0.06006, [[212, 465, 228, 555], [250, 630, 272, 770], [100, 828, 240, 785, 345, 760], [472, 325, 495, 450], [503, 485, 530, 635], [530, 605, 610, 605], [628, 495, 648, 695], [545, 715, 650, 690], [598, 575, 625, 575, 625, 610, 598, 610, 598, 575], [668, 330, 670, 690], [685, 345, 880, 312, 1180, 240],
    [790, 375, 680, 385, 690, 680, 945, 635], [790, 375, 792, 480, 692, 488], [855, 470, 835, 352, 1095, 298, 1290, 275], [870, 355, 878, 435, 975, 410, 975, 375], [1045, 335, 1068, 445], [1035, 450, 1270, 405], [1145, 440, 1155, 470], [1185, 330, 1195, 370, 1250, 365, 1245, 290], [1292, 310, 1280, 160, 1342, 148], [690, 600, 745, 600, 750, 665], [755, 605, 865, 583], [795, 525, 803, 585],
    [1060, 525, 1095, 520, 1098, 555, 1065, 558], [1205, 520, 1170, 525, 1175, 580], [1205, 520, 1210, 578], [1010, 630, 1285, 570], [1235, 490, 1272, 487, 1275, 520], [1285, 600, 1240, 612, 1235, 645], [350, 825, 520, 775, 630, 760], [205, 873, 290, 840], [390, 868, 530, 838, 540, 878], [470, 855, 475, 878], [585, 828, 618, 828, 618, 862, 585, 862, 585, 828], [830, 725, 850, 820], [850, 780, 1090, 735], [1022, 690, 1037, 778],
    [1000, 795, 1010, 850], [1080, 740, 1095, 815], [1040, 790, 1055, 878], [1230, 665, 1260, 745, 1285, 870], [1215, 775, 1245, 850]]],
  [-470, -572, 9, 12, 0.06006, [[380, 200, 395, 280], [295, 292, 455, 275], [462, 200, 467, 225], [472, 378, 490, 530, 695, 497], [615, 330, 625, 475], [345, 380, 425, 370], [408, 755, 385, 610, 670, 553], [600, 570, 605, 635, 440, 665], [620, 610, 628, 642, 688, 632, 683, 605], [697, 597, 805, 573, 815, 640], [270, 645, 342, 630, 358, 770], [290, 782, 380, 765], [375, 775, 385, 878], [345, 878, 330, 815, 372, 812], [515, 700, 540, 795], [495, 840, 508, 878],
    [750, 740, 780, 745, 800, 835, 835, 850], [865, 735, 885, 878], [885, 840, 1160, 808], [905, 690, 918, 780], [1000, 640, 1008, 705], [1115, 595, 1140, 810], [1155, 705, 1170, 878]]],
  [-460, -520, 9, 1, 0.05405, [[290, 50, 380, 30, 380, 0], [435, 30, 445, 95], [320, 88, 415, 68, 447, 232], [303, 210, 300, 180, 430, 150], [380, 160, 385, 210], [560, 123, 485, 130, 497, 265, 603, 253, 603, 205], [530, 258, 600, 175, 670, 60, 748, 40, 745, 0], [805, 0, 815, 130], [980, 0, 985, 90], [1090, 10, 1098, 110], [215, 125, 222, 280], [155, 165, 165, 250], [95, 345, 280, 285], [282, 340, 285, 395], [370, 328, 325, 330, 328, 392, 352, 390], [195, 410, 355, 403],
    [440, 315, 442, 370], [480, 295, 482, 370], [562, 292, 570, 358], [400, 455, 455, 428, 425, 380], [705, 252, 650, 255, 655, 350], [706, 272, 672, 272, 675, 318, 706, 316], [212, 700, 190, 450, 335, 450, 380, 680], [215, 515, 430, 488], [250, 578, 245, 550, 310, 548, 325, 595, 355, 590], [298, 620, 250, 612, 260, 690, 330, 680, 330, 650], [150, 405, 152, 492], [150, 535, 170, 655, 140, 655], [120, 575, 165, 572], [490, 420, 550, 410, 560, 490, 605, 485, 600, 435], [500, 425, 505, 475],
    [415, 535, 555, 517], [390, 525, 415, 680], [450, 655, 590, 665, 690, 650, 700, 520], [640, 660, 635, 600, 660, 590], [590, 410, 700, 370], [615, 500, 690, 490], [195, 745, 245, 738], [410, 740, 515, 735, 518, 775, 430, 775], [550, 738, 650, 725], [700, 715, 703, 765],
    [720, 185, 800, 180, 805, 110], [850, 130, 890, 160, 900, 205], [985, 180, 1100, 155], [1055, 165, 1070, 230, 1110, 180], [820, 325, 1015, 290, 1185, 290], [770, 390, 772, 487, 720, 490], [815, 330, 830, 440, 935, 440, 930, 360, 870, 360], [830, 440, 865, 810, 1030, 820, 1035, 885], [1020, 290, 1030, 450], [970, 460, 1180, 475], [1087, 460, 1085, 425, 1140, 360], [985, 480, 985, 550, 915, 545], [1105, 490, 1005, 490, 1010, 540, 1100, 545], [860, 605, 890, 605, 893, 675], [865, 690, 1010, 665], [1000, 610, 1030, 800, 1155, 785, 1160, 640, 1040, 640, 1045, 670],
    [760, 700, 860, 705], [725, 760, 860, 770], [820, 705, 822, 745], [880, 735, 940, 730, 945, 790], [1045, 855, 1180, 850], [1170, 690, 1230, 700]]],
]
/** White roofs over the most delicate parts: corners, and one more over the baths of light. */
const ROOFS: P2[][] = [[[-516.9, -539], [-508.9, -540.6], [-508.3, -537], [-516.6, -535]], [[-490.4, -529.4], [-482, -530.9], [-480.8, -522.3], [-489.8, -521.4]]]
/** Darker earth where the archaeologists went deeper. */
const DARKER: P2[][] = [[[-464.6, -532], [-457.8, -533.2], [-457, -526.6], [-463.8, -525.4]], [[-441.7, -530.6], [-435.6, -531.2], [-434.8, -524.4], [-440.6, -523.4]], [[-453, -514], [-447.6, -515], [-447.8, -505], [-455, -503.6]], [[-515.5, -546.5], [-500, -549.5], [-498, -531], [-508, -529.5]]]
/** Tall cypresses along the college, plane trees between the pit and the two buildings. */
const CYPRESS: P2[] = [[-457.5, -466.8], [-458, -471.5], [-459, -476.4], [-460.8, -484.2], [-462.2, -490.6]], PLANES: P2[] = [[-447, -474.2], [-438.5, -474.6], [-430, -474.4], [-505.5, -502.2], [-496.5, -503.6], [-487.5, -505.2], [-478.5, -506.6], [-470.8, -509]]

/** Lamps along the walks around the pit. */
export const DIG_LAMPS: P2[] = [[-455.2, -484.6], [-460.4, -505.6], [-442.6, -471.6], [-421.6, -474.4], [-404.4, -467.4], [-391.7, -482], [-391.9, -507], [-392.3, -533], [-408.6, -560.2]]
/** The pit stops everybody; two buildings from the old map that are gone; the trees. */
export function addDig(city: City) {
  if (city.sample) return
  city.buildings = city.buildings.filter(b => !(b.s === 241 && Math.hypot(b.r[0][0] + 402, b.r[0][1] + 506) < 60))
  city.buildings.push({ h: 1.3, s: -2, r: [DIG.flat()], e: Array(DIG.length).fill(-1) })
  const keep: number[] = []; for (let i = 0; i < city.trees.length; i += 2) if (Math.hypot(city.trees[i] + 457.5, city.trees[i + 1] + 471.5) > 6) keep.push(city.trees[i], city.trees[i + 1]); city.trees = keep
  const own = (city.planted ??= []); for (const [i, [x, z]] of CYPRESS.entries()) own.push(x, z, 3, 0.8, 1.35 + (i % 3) * 0.12, 0); for (const [i, [x, z]] of PLANES.entries()) own.push(x, z, 13, 0.72 + (i % 3) * 0.08, 1.05, 0)
}

const dice = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
const EARTH = ['#c3ab85', '#b99f79', '#cbb48f', '#bfa680', '#d0bb98'], TOP = ['#d6c3a2', '#ccb892', '#dccbab']

export class Dig {
  readonly group = new THREE.Group()
  private fine: THREE.Mesh
  constructor(world: Collision) {
    const c = new Carver(), f = new Carver(); c.blocks = f.blocks = 0
    // Sides of the pit: sprayed concrete that leans back, with a kerb
    const mid: P2 = [-455, -522], n = DIG.length, inner = DIG.map((p, i): P2 => { const a = DIG[(i + n - 1) % n], b = DIG[(i + 1) % n], d1 = Math.hypot(p[0] - a[0], p[1] - a[1]), d2 = Math.hypot(b[0] - p[0], b[1] - p[1]), nx = -(p[1] - a[1]) / d1 - (b[1] - p[1]) / d2, nz = (p[0] - a[0]) / d1 + (b[0] - p[0]) / d2, l = Math.hypot(nx, nz), k = 1 / Math.max(0.5, l / 2); return [p[0] + (nx / l) * k, p[1] + (nz / l) * k] })
    DIG.forEach((p, i) => {
      const q = DIG[(i + 1) % n], a = inner[i], b = inner[(i + 1) % n], m = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2.6)), at = (s: P2, e: P2, t: number, y: number): P3 => [s[0] + (e[0] - s[0]) * t, y, s[1] + (e[1] - s[1]) * t]
      for (let j = 0; j < m; j++) { const y = [j, j + 1].map(k => (k && k < m ? -0.9 - dice(i * 31 + k) * 0.5 : -1.1)), t0 = j / m, t1 = (j + 1) / m, h = (t: number, u: number): P3 => { const o = at(p, q, t, 0), w = at(a, b, t, 0); return [o[0] + (w[0] - o[0]) * 0.35, u, o[2] + (w[2] - o[2]) * 0.35] }; c.colour = ['#b9b2a4', '#aea798', '#c1baac'][Math.floor(dice(i * 17 + j) * 3)]; both(c, h(t0, y[0]), h(t1, y[1]), at(p, q, t1, 0), at(p, q, t0, 0)); c.colour = ['#a99e8b', '#b3a792', '#9f947f'][Math.floor(dice(i * 13 + j * 3) * 3)]; both(c, at(a, b, t0, DEEP), at(a, b, t1, DEEP), h(t1, y[1]), h(t0, y[0])) }
    })
    // Walls: each piece has its own height and its own shade of earth
    let k = 0
    for (const [x0, z0, px, py, step, walls] of SHEETS) for (const w of walls) {
      const p: P2[] = []; for (let i = 0; i < w.length; i += 2) p.push([x0 + (w[i] - px) * step, z0 + (w[i + 1] - py) * step])
      const high = 0.45 + dice(k * 7.7) * 0.85, wide = 0.22 + dice(k * 3.3) * 0.12; k++
      for (let i = 0; i + 1 < p.length; i++) {
        const [a, b] = [p[i], p[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, m = Math.max(1, Math.round(l / 1.1)), y = Array.from({ length: m + 1 }, (_, j) => DEEP + high * (0.55 + 0.45 * dice(k * 13 + i * 5 + j)) * (dice(k * 3 + i * 11 + j * 7) < 0.1 ? 0.35 : 1))
        const at = (j: number, o: number, h: number): P3 => { const s = (l * j) / m, e = o * (1 + (dice(k + j * 9) - 0.5) * 0.25); return [a[0] + dx * s - dz * e, h, a[1] + dz * s + dx * e] }
        for (let j = 0; j < m; j++) { c.colour = EARTH[Math.floor(dice(k * 5 + j * 3 + i) * 5)]; both(c, at(j + 1, -wide, DEEP), at(j, -wide, DEEP), at(j, -wide, y[j]), at(j + 1, -wide, y[j + 1])); both(c, at(j, wide, DEEP), at(j + 1, wide, DEEP), at(j + 1, wide, y[j + 1]), at(j, wide, y[j])); c.colour = TOP[Math.floor(dice(k * 9 + j) * 3)]; both(c, at(j, wide, y[j]), at(j + 1, wide, y[j + 1]), at(j + 1, -wide, y[j + 1]), at(j, -wide, y[j])) }
        c.colour = EARTH[k % 5]; both(c, at(0, -wide, DEEP), at(0, wide, DEEP), at(0, wide, y[0]), at(0, -wide, y[0])); both(c, at(m, wide, DEEP), at(m, -wide, DEEP), at(m, -wide, y[m]), at(m, wide, y[m]))
      }
    }
    for (const p of DARKER) { c.colour = '#a18865'; c.floor(p, DEEP + 0.02) }
    // Roofs on thin posts
    for (const p of ROOFS) { const m: P2 = [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2]; for (const q of p) { c.colour = '#8e9599'; c.bar([[q[0], DEEP, q[1]], [q[0], 0.7, q[1]]], () => 0.045, 6) } const e = (a: P2, b: P2): P3 => [(a[0] + b[0]) / 2, 1.25, (a[1] + b[1]) / 2], r = [e(p[0], p[3]), e(p[1], p[2])], g = (q: P2): P3 => [q[0] + (q[0] - m[0]) * 0.06, 0.65, q[1] + (q[1] - m[1]) * 0.06]; c.colour = '#e6e8e6'; both(c, g(p[0]), g(p[1]), r[1], r[0]); both(c, g(p[2]), g(p[3]), r[0], r[1]) }
    // The fence: posts, a handrail, and thin bars that you can look through
    DIG.forEach((p, i) => { const q = DIG[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.round(l / 2.2), at = (t: number, y: number): P3 => [p[0] + (q[0] - p[0]) * t + (mid[0] - p[0]) * 0.0008, y, p[1] + (q[1] - p[1]) * t]; c.colour = '#7f888d'; for (let j = 0; j < m; j++) c.bar([at(j / m, 0), at(j / m, 1.12)], () => 0.03, 5); c.bar([at(0, 1.13), at(1, 1.13)], () => 0.035, 6); f.colour = '#8a9398'; for (const y of [0.18, 0.4, 0.62, 0.84]) f.bar([at(0, y), at(1, y)], () => 0.012, 4); c.colour = '#b7b0a2'; const d = l || 1, ox = ((q[1] - p[1]) / d) * 0.12, oz = (-(q[0] - p[0]) / d) * 0.12; both(c, [p[0] + ox, 0.05, p[1] + oz], [q[0] + ox, 0.05, q[1] + oz], [q[0] - ox, 0.05, q[1] - oz], [p[0] - ox, 0.05, p[1] - oz]) })
    world.addRail([...DIG, DIG[0]].flat(), 1.2)
    const mat = plaster(0.05, 1, { side: THREE.DoubleSide }), body = new THREE.Mesh(c.geometry(), mat); this.fine = new THREE.Mesh(f.geometry(), mat); body.receiveShadow = body.castShadow = true
    for (const m of [body, this.fine]) { m.matrixAutoUpdate = false; this.group.add(m) }
  }
  draw(eye: Vec) { const d = Math.hypot(eye.x + 455, eye.z + 520); this.group.visible = d < 380; this.fine.visible = d < 150 }
}
const both = (c: Carver, a: P3, b: P3, d: P3, e: P3) => c.quad(a, b, d, e)
