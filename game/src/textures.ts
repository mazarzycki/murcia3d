import * as THREE from 'three'
import { DRY } from './condomina'
import { seeded } from './city'
import { M, PHOTO_CODE, photos } from './materials'
import { SHOP_CODE, shopPictures } from './shops'

/** Every surface of the city is one layer of a single texture, so a whole block is one draw call. */
export const L = {
  plain: 0, classic: 1, modern: 2, brick: 3, bay: 4, small: 5, ornate: 6, office: 7,
  shopAwning: 8, shopGlass: 9, portal: 10, cafe: 11, garage: 12,
  asphalt: 13, paving: 14, grass: 15, roof: 16, stone: 17, side: 18, tiles: 19,
  brickwork: 20, pane2: 21, pane3: 22, // walls without windows, and windows without a wall, for fronts with real depth
  setts: 23, planks: 24, scroll: 25, slabs: 26, rubble: 27, // the squares of the old town, see STONES in chunk.ts
}
const DRAWN = 256 // design grid; High and Ultra paint at double resolution
const FLAT = 128 // height of the wall in the relief map: lower is set back, higher stands out

/** Draws colour and, separately, where the building's own colour shows through. */
class Painter {
  c = document.createElement('canvas')
  m = document.createElement('canvas')
  l = document.createElement('canvas')
  a: CanvasRenderingContext2D
  b: CanvasRenderingContext2D
  n: CanvasRenderingContext2D
  speck: [amount: number, seed: number, size: number][] = []
  private level = -1 // relief while a window is being drawn
  constructor(size: number) {
    this.c.width = this.c.height = this.m.width = this.m.height = this.l.width = this.l.height = size
    this.n = this.l.getContext('2d', { willReadFrequently: true })!
    this.a = this.c.getContext('2d', { willReadFrequently: true })!
    this.b = this.m.getContext('2d', { willReadFrequently: true })!
    for (const g of [this.a, this.b, this.n]) g.scale(size / DRAWN, size / DRAWN)
  }
  wall(colour = '#fff', noise = 5, seed = 1) {
    this.a.fillStyle = colour
    this.a.fillRect(0, 0, DRAWN, DRAWN)
    this.b.fillStyle = '#fff'
    this.b.fillRect(0, 0, DRAWN, DRAWN)
    this.n.fillStyle = `rgb(0,0,${FLAT})`
    this.n.fillRect(0, 0, DRAWN, DRAWN)
    this.speck = []
    this.grain(noise, seed, 1)
  }
  grain(amount: number, seed: number, size = 2) {
    this.speck.push([amount, seed, size]) // added when the texture is put together
  }
  /** tint = true keeps the building's colour below this shape. */
  r(x: number, y: number, w: number, h: number, colour: string, tint = false) {
    this.a.fillStyle = colour
    this.a.fillRect(x, y, w, h)
    if (colour.startsWith('rgba')) return
    this.b.fillStyle = tint ? '#fff' : '#000'
    this.b.fillRect(x, y, w, h)
    this.shine(x, y, w, h, 0, this.level >= 0 ? this.level : tint ? 160 : FLAT)
  }
  /** How strongly this part shines when someone has the lights on. */
  shine(x: number, y: number, w: number, h: number, v: number, level = FLAT) {
    this.n.fillStyle = `rgb(${v * 255},0,${level})`
    this.n.fillRect(x, y, w, h)
  }
  /** A window with frame, reflection of the sky and shadow under the lintel. */
  window(x: number, y: number, w: number, h: number, frame: string, panes = 2, blind = 0, blindColour = '#d9cfbd') {
    this.r(x - 5, y - 5, w + 10, h + 9, '#f4efe6', true)
    this.level = 26
    this.r(x, y, w, h, frame)
    const pw = (w - 4 * (panes + 1)) / panes
    for (let i = 0; i < panes; i++) {
      const px = x + 4 + i * (pw + 4), g = this.a.createLinearGradient(px, y, px + pw, y + h)
      g.addColorStop(0, '#3b4a52'); g.addColorStop(1, '#1d262c')
      this.a.fillStyle = g
      this.a.fillRect(px, y + 4, pw, h - 8)
      const lamp = this.n.createLinearGradient(0, y, 0, y + h)
      lamp.addColorStop(0, 'rgb(255,255,0)'); lamp.addColorStop(1, 'rgb(120,255,0)')
      this.n.fillStyle = lamp
      this.n.fillRect(px, y + 4, pw, h - 8)
    }
    if (blind) {
      this.r(x, y, w, h * blind, blindColour)
      this.shine(x, y, w, h * blind, 0.12, 44)
      for (let l = 4; l < h * blind; l += 5) this.r(x, y + l, w, 1, 'rgba(0,0,0,.18)')
    }
    this.level = -1
  }
  shutters(x: number, y: number, w: number, h: number, colour: string) {
    for (const sx of [x - 24, x + w + 4]) {
      this.r(sx, y, 20, h, colour)
      for (let l = 5; l < h - 4; l += 6) this.r(sx + 3, y + l, 14, 2, 'rgba(0,0,0,.28)')
      this.r(sx + 20, y + 4, 3, h, 'rgba(0,0,0,.18)')
    }
  }
}

function paint(SIZE: number): Record<number, (p: Painter) => void> {
  const slab = (p: Painter) => { p.r(0, 246, 256, 10, '#e9e3d8', true); p.r(0, 0, 256, 5, 'rgba(0,0,0,.2)') }
  /** Only a window, from edge to edge. The frame takes the colour of the building. */
  const sashes = (p: Painter, n: number) => {
    p.wall('#fff', 2, 34)
    const e = n > 2 ? 7 : 11, w = (256 - e * (n + 1)) / n, high = n > 2 ? 11 : 9
    for (let i = 0; i < n; i++) {
      const x = e + i * (w + e), g = p.a.createLinearGradient(x, 0, x + w, 256)
      g.addColorStop(0, '#3b4a52'); g.addColorStop(1, '#1d262c')
      p.r(x, high, w, 256 - high * 2, '#000')
      p.a.fillStyle = g; p.a.fillRect(x, high, w, 256 - high * 2)
      const lamp = p.n.createLinearGradient(0, 0, 0, 256)
      lamp.addColorStop(0, 'rgb(255,255,128)'); lamp.addColorStop(1, 'rgb(120,255,128)')
      p.n.fillStyle = lamp; p.n.fillRect(x, high, w, 256 - high * 2)
    }
  }
  const front = (p: Painter) => { p.wall('#fff', 5, 3); p.r(0, 226, 256, 30, '#b9b0a4'); p.r(0, 224, 256, 3, 'rgba(0,0,0,.3)') }
  return {
    [L.plain]: p => p.wall('#fff', 5),
    [L.side]: p => { p.wall('#fff', 6, 9); p.r(0, 250, 256, 6, 'rgba(0,0,0,.08)') },
    [L.classic]: p => { p.wall(); slab(p); p.window(86, 44, 84, 196, '#6b4a33', 2); p.shutters(86, 44, 84, 196, '#5e7363') },
    [L.modern]: p => {
      p.wall('#fff', 4); slab(p)
      p.window(22, 62, 132, 176, '#e8e8e6', 3, 0.34)
      p.window(186, 92, 48, 88, '#e8e8e6', 1, 0.6)
    },
    [L.brick]: p => {
      p.wall('#fff', 9, 5)
      p.r(0, 240, 256, 16, '#efe8da'); p.window(76, 70, 104, 130, '#f6f3ec', 2, 0.25)
    },
    [L.bay]: p => {
      p.wall(); slab(p)
      p.r(52, 14, 152, 232, '#fbf8f1')
      for (const y of [30, 112]) for (const x of [64, 110, 156]) p.window(x, y, 36, y === 30 ? 70 : 82, '#fbf8f1', 1)
      p.r(60, 206, 136, 30, '#ebe5d8'); p.r(204, 14, 8, 232, 'rgba(0,0,0,.25)')
    },
    [L.small]: p => {
      p.wall('#fff', 7, 8); slab(p); p.window(94, 78, 68, 104, '#7b5b43', 2, 0.45, '#c9b691')
      p.r(182, 176, 50, 34, '#dedbd4'); p.r(188, 181, 26, 24, '#8d8b87') // air conditioner
    },
    [L.ornate]: p => {
      p.wall(); slab(p)
      p.r(68, 20, 120, 14, '#fffaf0', true); p.r(74, 34, 108, 5, 'rgba(0,0,0,.25)')
      p.r(66, 40, 12, 204, '#fffaf0', true); p.r(178, 40, 12, 204, '#fffaf0', true)
      p.window(88, 46, 80, 196, '#4d3b30', 2)
    },
    [L.office]: p => {
      p.wall('#fff', 3); p.r(0, 206, 256, 50, '#d8d4cb', true)
      for (const x of [6, 90, 174]) p.window(x + 2, 34, 74, 168, '#3e4347', 1)
    },
    [L.shopAwning]: p => { front(p); p.r(16, 16, 224, 37, '#40352d'); p.window(26, 72, 132, 150, '#3a2f28', 2); p.window(176, 72, 56, 184, '#54382a', 1) },
    [L.shopGlass]: p => {
      front(p); p.r(6, 18, 244, 34, '#26323a')
      p.window(10, 60, 150, 172, '#cfd3d5', 2); p.window(172, 60, 74, 196, '#cfd3d5', 1)
    },
    [L.portal]: p => {
      front(p); p.window(24, 84, 60, 74, '#6d5443', 2)
      for (let x = 26; x < 84; x += 9) p.r(x, 84, 2, 74, '#2d2926')
      p.r(128, 40, 100, 216, '#f1e6d0', true); p.r(140, 52, 76, 204, '#5a3a26')
      p.r(177, 52, 2, 204, '#2f1d13')
      for (const x of [147, 184]) for (const y of [66, 130, 194]) { p.r(x, y, 25, 50, '#6d4830'); p.r(x, y, 25, 3, 'rgba(0,0,0,.35)') }
    },
    [L.cafe]: p => {
      front(p); p.r(0, 16, 256, 36, '#7c2f22')
      p.window(12, 66, 104, 190, '#5c3b28', 2); p.window(132, 66, 112, 130, '#5c3b28', 3); p.r(132, 196, 112, 32, '#6d4830')
    },
    [L.garage]: p => {
      front(p); p.r(28, 52, 200, 204, '#a4a39e')
      for (let y = 56; y < 256; y += 13) p.r(28, y, 200, 2, 'rgba(0,0,0,.22)')
      p.r(28, 52, 200, 9, 'rgba(0,0,0,.4)')
    },
    // The rest gets its look from photographed materials.
    [L.asphalt]: p => p.wall('#fff', 8, 21),
    [L.paving]: p => p.wall('#fff', 2, 23),
    [L.grass]: p => { p.wall('#fff', 6, 25); p.grain(8, 30, 20) },
    [L.roof]: p => p.wall('#fff', 3, 27),
    [L.tiles]: p => p.wall('#fff', 3, 31),
    [L.stone]: p => p.wall('#fff', 3, 28),
    [L.brickwork]: p => p.wall('#fff', 3, 33),
    [L.pane2]: p => sashes(p, 2),
    [L.pane3]: p => sashes(p, 4),
    // Small dark stones in rows, 4 metres wide
    [L.setts]: p => {
      const r = seeded(61); p.wall('#77787a', 6, 35)
      for (let y = 0; y < 32; y++) { const o = r() * 12; for (let x = 0; x < 20; x++) { const v = 176 + Math.floor(r() * r() * 76), w = 11.7; for (const s of [0, -256]) p.r(x * 12.8 + o + s, y * 8 + 0.5, w, 7.1, `rgb(${v},${v},${v + 3})`, true) } }
    },
    // Pale slabs side by side across a line, 8 of them in 3.6 metres
    [L.planks]: p => {
      const r = seeded(62); p.wall('#fff', 4, 36)
      for (let x = 0; x < 8; x++) { const v = 224 + Math.floor(r() * 31); p.r(x * 32, 0, 32, 256, `rgb(${v},${v - 3},${v - 9})`, true); for (let k = 0; k < 9; k++) p.r(x * 32 + r() * 28, r() * 240, 0.7 + r() * 1.6, 14 + r() * 40, 'rgba(120,100,70,.13)'); p.r(x * 32, 0, 1.1, 256, 'rgba(60,52,40,.55)') }
    },
    // Long slabs of slate, sand and white marble, laid like bricks, 4.8 metres wide
    [L.slabs]: p => {
      const r = seeded(64), kinds = ['#a9b0b6', '#b9bdc0', '#c9c7c2', '#d6d1c8', '#bab3aa', '#9ea6ae', '#c8bba9', '#c3c6c8']; p.wall('#8e8f90', 3, 38)
      for (let y = 0; y < 8; y++) { const o = r() * 60; let x = -o; while (x < 256) { const w = 34 + r() * 44, c = kinds[Math.floor(r() * kinds.length)], e = Math.min(w, 256 - x); p.r(x, y * 32 + 0.5, x + w > 250 ? 256 - x : e - 0.9, 31, c, true); for (let k = 0; k < 5; k++) p.r(x + r() * w * 0.8, y * 32 + 2 + r() * 26, 6 + r() * 18, 0.6 + r() * 1.2, 'rgba(90,96,104,.12)'); x += w } p.r(-o + 256, y * 32, 0.9, 32, '#8e8f90', true) }
    },
    // Rough stones of all shapes in mortar, 2.1 metres wide: old walls and the paving made of them
    [L.rubble]: p => {
      const r = seeded(65), N = 9, cells: [number, number, number, number, number][] = [], q = p.a.createImageData(SIZE, SIZE), h = p.n.createImageData(SIZE, SIZE); p.wall('#fff', 4, 39)
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = 196 + r() * 52, warm = r(); cells.push([(i + 0.14 + r() * 0.72) / N, (j + 0.14 + r() * 0.72) / N, v + warm * 16, v + warm * 3, v - warm * 22 + 4]) }
      for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
        const u = x / SIZE, v = y / SIZE, ci = Math.floor(u * N), cj = Math.floor(v * N); let a = 9, b = 9, at = 0
        for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const k = ((cj + dj + N) % N) * N + ((ci + di + N) % N), c = cells[k]; let dx = Math.abs(u - c[0]), dy = Math.abs(v - c[1]); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const d = Math.hypot(dx, dy * 1.25); if (d < a) { b = a; a = d; at = k } else if (d < b) b = d }
        const e = (b - a) * N, m = Math.min(1, Math.max(0, (e - 0.06) / 0.09)), c = cells[at], s = (y * SIZE + x) * 4, tone = 0.9 + 0.1 * Math.min(1, e * 1.6)
        for (let k = 0; k < 3; k++) q.data[s + k] = [196, 187, 172][k] * (1 - m) + c[2 + k] * tone * m
        q.data[s + 3] = 255; h.data[s] = 0; h.data[s + 1] = 0; h.data[s + 2] = 104 + m * 40; h.data[s + 3] = 255
      }
      p.a.putImageData(q, 0, 0); p.n.putImageData(h, 0, 0)
    },
    // Dark curls in a field of pebbles, along a border
    [L.scroll]: p => {
      const r = seeded(63), g = p.a, dark = '#4b4a4c'; p.wall('#f4f0e6', 9, 37)
      for (let i = 0; i < 2600; i++) { const v = 190 + Math.floor(r() * 65); p.r(r() * 254, r() * 254, 2.1, 1.7, `rgb(${v},${v - 4},${v - 12})`, true) }
      g.strokeStyle = g.fillStyle = dark; g.lineCap = 'round'
      const curl = (cx: number, cy: number, way: number) => { g.beginPath(); for (let i = 0; i <= 60; i++) { const a = way * (i / 60) * 9.2 + (way > 0 ? 0 : Math.PI), q = 46 * (1 - (i / 60) * 0.86); g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q) } g.lineWidth = 8; g.stroke(); g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.fill() }
      curl(64, 128, 1); curl(192, 128, -1)
      g.lineWidth = 7
      for (const [x, y, k] of [[0, 128, 1], [128, 128, 1], [256, 128, 1]]) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10 * k, y + s * 60, x + 34 * k, y + s * 88); g.stroke(); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 10 * k, y + s * 60, x - 34 * k, y + s * 88); g.stroke() }
      for (const x of [64, 192]) for (const y of [36, 220]) { g.beginPath(); g.moveTo(x - 22, y); g.quadraticCurveTo(x, y + (y < 128 ? 26 : -26), x + 22, y); g.quadraticCurveTo(x, y + (y < 128 ? -10 : 10), x - 22, y); g.fill() }
      for (const y of [3, 246]) p.r(0, y, 256, 7, dark, true)
    },
  }
}

export function cityTexture(SIZE = 512) {
  const lights = new Uint8Array(SIZE * SIZE * 4 * Object.keys(L).length)
  const painters = paint(SIZE), n = Object.keys(L).length, data = new Uint8Array(SIZE * SIZE * 4 * n), p = new Painter(SIZE)
  for (let layer = 0; layer < n; layer++) {
    painters[layer](p)
    const c = p.a.getImageData(0, 0, SIZE, SIZE).data, m = p.b.getImageData(0, 0, SIZE, SIZE).data, l = p.n.getImageData(0, 0, SIZE, SIZE).data
    const at = layer * SIZE * SIZE * 4, noise = new Float32Array(SIZE * SIZE)
    for (const [amount, seed, size] of p.speck) {
      const r = seeded(seed), n = Math.ceil(SIZE / size), g = new Float32Array(n * n).map(() => (r() * 2 - 1) * amount * 0.01)
      for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) noise[y * SIZE + x] += g[Math.floor(y / size) * n + Math.floor(x / size)]
    }
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { // upside down, as WebGL expects
      const s = ((SIZE - 1 - y) * SIZE + x) * 4, d = at + (y * SIZE + x) * 4
      const k = l[s + 1] > 100 ? 1 : 1 + noise[s / 4] // no grain on glass
      data[d] = Math.min(255, c[s] * k); data[d + 1] = Math.min(255, c[s + 1] * k); data[d + 2] = Math.min(255, c[s + 2] * k); data[d + 3] = m[s]
      lights[d] = l[s]; lights[d + 1] = l[s + 1]; lights[d + 2] = l[s + 2]
    }
  }
  const t = new THREE.DataArrayTexture(data, SIZE, SIZE, n), g = new THREE.DataArrayTexture(lights, SIZE, SIZE, n)
  t.format = THREE.RGBAFormat
  t.colorSpace = THREE.SRGBColorSpace
  g.format = THREE.RGBAFormat
  g.wrapS = g.wrapT = THREE.RepeatWrapping
  g.minFilter = THREE.LinearMipmapLinearFilter
  g.magFilter = THREE.LinearFilter
  g.generateMipmaps = true
  g.anisotropy = 4
  g.needsUpdate = true
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.generateMipmaps = true
  t.anisotropy = 8
  t.needsUpdate = true
  return { t, g }
}

/** Shared by everything that changes after dark: night 0 to 1, and the share of flats with the lights on. */
export const dark = { night: { value: 0 }, awake: { value: 0.5 }, high: { value: new THREE.Color('#5b8fd0') }, low: { value: new THREE.Color('#d3dcd8') }, relief: { value: 1 } }

/** Lit material that picks a texture layer per surface. Alpha says how much of the tint to use. */
export function cityMaterial() {
  // Allocate only the requested resolution. Keep the same uniforms when the player switches settings.
  const layers = new THREE.Uniform<THREE.DataArrayTexture | null>(null), lamps = new THREE.Uniform<THREE.DataArrayTexture | null>(null)
  const shopSigns = new THREE.Uniform<THREE.CanvasTexture | null>(null), shopGoods = new THREE.Uniform<THREE.CanvasTexture | null>(null)
  function quality(low: boolean) {
    const size = low ? DRAWN : DRAWN * 2
    if (layers.value?.image.width === size) return
    for (const uniform of [layers, lamps, shopSigns, shopGoods]) uniform.value?.dispose()
    const made = cityTexture(size), shops = shopPictures(low)
    layers.value = made.t; lamps.value = made.g
    shopSigns.value = shops.signs; shopGoods.value = shops.goods
  }
  const m = new THREE.MeshLambertMaterial({ vertexColors: true })
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { shopSigns, shopGoods, layers, lamps, night: dark.night, awake: dark.awake, skyHigh: dark.high, skyLow: dark.low, relief: dark.relief, colours: photos.colours, bumps: photos.bumps })
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 surface;\nvarying vec3 vSurface;\nvarying float vHigh;\nvarying vec2 vPlan;\nvarying vec3 vWorldUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurface = surface;\nvHigh = position.y;\nvPlan = position.xz;\nvWorldUp = normal;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;\nuniform sampler2DArray layers, lamps;\nuniform float night, awake, relief;\nuniform vec3 skyHigh, skyLow;\nvarying vec3 vSurface;\nvarying float vHigh;\nvarying vec2 vPlan;\nvarying vec3 vWorldUp;\n' + PHOTO_CODE + SHOP_CODE + '\nfloat dice(vec3 p){ p = fract(p * vec3(0.1031, 0.1137, 0.1379)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }\nfloat blot(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(vec3(i, 1.0)), dice(vec3(i + vec2(1.0, 0.0), 1.0)), f.x), mix(dice(vec3(i + vec2(0.0, 1.0), 1.0)), dice(vec3(i + 1.0, 1.0)), f.x), f.y); }')
      .replace('#include <color_fragment>', `
        float sheet = floor(vSurface.z + 0.5), glass = 0.0, reveal = 0.0, shown = 0.0, plate = 0.0, blind = 0.0;
        bool pane = sheet > 20.5 && sheet < 22.5; // a window of a front with real depth
        vec3 room = vec3(1.0);
        vec2 lean = vec2(0.0); // how far the view shifts sideways per metre behind the wall
        vec2 uv = vSurface.xy, ux = dFdx(uv), uy = dFdy(uv);
        vec3 facing = normalize(vNormal), toEye = normalize(vViewPosition);
        bool front = (sheet > 0.5 && sheet < 12.5) || pane;
        if (front) {
          // Windows and doors are set back: walk along the view ray until it meets the wall or the glass.
          float near = relief * (1.0 - smoothstep(35.0, 60.0, vViewPosition.z));
          if (near > 0.0) {
            vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, facing), r2 = cross(facing, px);
            float det = dot(px, r1);
            if (abs(det) > 1e-9) {
              vec2 along = vec2(dot((ux.x * r1 + uy.x * r2) / det, toEye), dot((ux.y * r1 + uy.y * r2) / det, toEye)) / max(0.22, dot(facing, toEye));
              lean = along;
              float deep = 0.0;
              vec2 at = uv;
              if (!pane) for (int i = 1; i <= 8; i++) {
                float d = float(i) / 8.0 * 0.2 * near;
                vec2 q = uv - along * d;
                float floor_ = (0.5 - textureGrad(lamps, vec3(q, sheet), ux, uy).b) * 0.5 * near;
                if (floor_ < d - 0.012) {
                  float far = d;
                  for (int j = 0; j < 5; j++) { // close in on the corner, so the edge stays straight
                    float half_ = (deep + far) * 0.5;
                    vec2 h = uv - along * half_;
                    if ((0.5 - textureGrad(lamps, vec3(h, sheet), ux, uy).b) * 0.5 * near < half_ - 0.012) far = half_; else { deep = half_; at = h; }
                  }
                  vec2 past = uv - along * far - along / max(length(along), 0.001) * 0.007; // just behind the corner: is that the wall?
                  if (deep > 0.02 && (0.5 - textureGrad(lamps, vec3(past, sheet), ux, uy).b) * 0.5 * near < 0.05) { reveal = 1.0; at = past; }
                  break;
                }
                deep = d; at = q;
              }
              uv = at;
            }
          }
          glass = smoothstep(0.4, 0.6, textureGrad(lamps, vec3(uv, sheet), ux, uy).g) * (1.0 - reveal);
          if (pane) { // every window has its blind at another height
            float die = dice(vec3(floor(uv) + 5.0, 3.0)), down = die < 0.34 || floor(uv.y) > 99.0 ? 0.0 : die < 0.68 ? (die - 0.34) * 2.4 : die < 0.93 ? 1.0 : 0.12;
            vec2 in_ = fract(uv);
            blind = step(1.0 - down, in_.y) * step(0.018, in_.x) * step(in_.x, 0.982);
            glass *= 1.0 - blind;
          }
          if (glass > 0.01 && near > 0.0) {
            // A simple room behind each window: follow the view to the first wall, floor, ceiling or the back.
            bool shop_ = sheet > 7.5 && !pane;
            vec2 cell = floor(uv), in_ = fract(uv), go = -lean;
            float back = shop_ ? 4.6 : 3.4, tx = go.x > 0.0 ? (1.0 - in_.x) / max(go.x, 1e-4) : in_.x / max(-go.x, 1e-4);
            float top_ = shop_ ? 0.86 : 0.97, ty = go.y > 0.0 ? max(0.0, top_ - in_.y) / max(go.y, 1e-4) : in_.y / max(-go.y, 1e-4);
            float reach = min(back, min(tx, ty));
            vec2 hit = in_ + go * reach;
            float which = dice(vec3(cell + 11.0, floor(fract(vSurface.z + 0.5) * 100.0) + sheet)), more = fract(which * 17.3);
            vec3 paint_ = mix(vec3(0.78, 0.66, 0.5), mix(vec3(0.62, 0.7, 0.68), vec3(0.8, 0.52, 0.42), more), step(0.45, which));
            if (reach >= back - 0.001) { // back wall: shelves with goods in a shop, a picture and a cupboard in a flat
              room = paint_;
              if (shop_) {
                vec2 s = vec2(hit.x * 14.0, hit.y * 9.0);
                float good = dice(vec3(floor(s) + 3.0, which * 90.0));
                if (hit.y > 0.12 && hit.y < 0.72) room = fract(s.y) < 0.14 ? vec3(0.32, 0.22, 0.15) : fract(s.x) < 0.12 + good * 0.3 || fract(s.y) > 0.45 + good * 0.45 ? paint_ * 0.45 : mix(vec3(0.75, 0.35, 0.22), vec3(0.4, 0.55, 0.42), good) * (0.7 + 0.6 * fract(good * 7.0));
              } else {
                vec2 f = abs(hit - vec2(0.35 + more * 0.3, 0.62));
                if (f.x < 0.09 && f.y < 0.08) room = f.x < 0.08 && f.y < 0.066 ? vec3(0.35, 0.45, 0.5) : vec3(0.2, 0.14, 0.1);
                if (hit.y < 0.3 && abs(hit.x - more) < 0.2) room = vec3(0.34, 0.22, 0.15);
              }
            } else if (reach == tx) room = paint_ * 0.78;
            else room = go.y > 0.0 ? vec3(0.95) * (0.75 + 0.5 * exp(-8.0 * pow(length(vec2(hit.x - 0.5, (reach / back - 0.5) * 1.2)), 2.0))) : vec3(0.42, 0.31, 0.22) * (0.85 + 0.3 * step(0.5, fract(hit.x * 6.0)));
            room *= 1.15 - 0.6 * reach / back;
            if (sheet == 8.0 || sheet == 9.0 || sheet == 11.0) { // the display stands a little behind the glass, and goes on if you look at it from the side
              vec4 pane = paneOf(sheet);
              vec2 size_ = pane.zw - pane.xy, at_ = (in_ + go * 0.32 - pane.xy) / size_;
              if (in_.x < pane.z + 0.03 && in_.x > pane.x - 0.03 && at_.y > 0.0 && at_.y < 1.0) {
                float kind = shopOf(sheet, vSurface.z).x;
                vec4 good_ = textureGrad(shopGoods, goodsAt(kind, vec2(clamp(fract(at_.x), 0.01, 0.99), clamp(at_.y, 0.01, 0.99))), ux / size_ / vec2(7.0, 4.0), uy / size_ / vec2(7.0, 4.0));
                shown = good_.a;
                room = mix(room, good_.rgb / max(good_.a, 0.01), shown);
              }
            }
          }
        }
        vec2 rough_ = onSurface(vec3(vPlan.x, vHigh, vPlan.y), normalize(vWorldUp)) * 0.47, rx_ = dFdx(rough_), ry_ = dFdy(rough_);
        vec4 look = sheet > 26.5 ? textureGrad(layers, vec3(rough_, sheet), rx_, ry_) : textureGrad(layers, vec3(uv, sheet), ux, uy);
        if (sheet == 8.0 || sheet == 9.0 || sheet == 11.0) { // the name of the shop
          vec4 sign_ = plateOf(sheet);
          vec2 size_ = sign_.zw - sign_.xy, at_ = (fract(vSurface.xy) - sign_.xy) / size_;
          if (at_.x > 0.0 && at_.x < 1.0 && at_.y > 0.0 && at_.y < 1.0) {
            look = vec4(textureGrad(shopSigns, signAt(shopOf(sheet, vSurface.z), vec2(clamp(at_.x, 0.004, 0.996), clamp(at_.y, 0.03, 0.97))), ux / size_ / vec2(8.0, 42.0), uy / size_ / vec2(8.0, 42.0)).rgb, 0.0);
            plate = 1.0; glass = 0.0; reveal = 0.0;
          }
        }
        if (blind > 0.0) {
          float die = dice(vec3(floor(uv) + 9.0, 5.0)), slat = fract(uv.y * 26.0), soft = clamp(fwidth(uv.y) * 26.0, 0.0, 1.0);
          look = vec4(mix(mix(vec3(0.71, 0.69, 0.64), vec3(0.58, 0.55, 0.49), step(0.62, die)), vec3(0.42, 0.35, 0.27), step(0.93, die)) * (1.0 - 0.2 * mix(step(slat, 0.22), 0.22, soft)), 0.0);
        }
        diffuseColor.rgb *= look.rgb * mix(vec3(1.0), vColor.rgb, look.a);
        float dry_ = sheet == 15.0 && vSurface.z > 15.1 ? smoothstep(${(-DRY - 100).toFixed(1)}, ${(-DRY + 150).toFixed(1)}, -vPlan.y) : 0.0;
        if (dry_ > 0.0) { // open land in the north: pale earth, stones and thin dry plants
          float big_ = blot(vPlan * 0.021) * 0.65 + blot(vPlan * 0.083 + 7.0) * 0.35, small_ = blot(vPlan * 0.46 + 3.0) * 0.6 + blot(vPlan * 1.7) * 0.4;
          vec3 earth_ = mix(vec3(0.45, 0.39, 0.31), vec3(0.3, 0.25, 0.195), smoothstep(0.3, 0.72, big_)) * (0.86 + 0.28 * small_);
          earth_ = mix(earth_, vec3(0.215, 0.205, 0.14), smoothstep(0.5, 0.72, big_ * 0.45 + small_ * 0.55) * 0.55);
          diffuseColor.rgb = mix(diffuseColor.rgb, earth_, dry_);
        }
        diffuseColor.rgb *= 1.0 - reveal * 0.42;
        vec3 wn = normalize(vWorldUp);
        vec2 spot_ = onSurface(vec3(vPlan.x, vHigh, vPlan.y), wn);
        int kind_ = pane ? -1 : sheet == 3.0 || sheet == 20.0 ? ${M.brick} : sheet == 13.0 ? ${M.asphalt} : sheet == 14.0 ? ${M.slabs} : sheet == 15.0 ? (dry_ > 0.5 ? ${M.asphalt} : ${M.grass}) : sheet == 16.0 ? ${M.terrace} : sheet == 17.0 ? ${M.stone} : sheet == 19.0 ? ${M.clay} : sheet == 24.0 ? ${M.stone} : sheet > 22.5 ? ${M.asphalt} : abs(wn.y) > 0.8 ? -1 : ${M.plaster};
        if (sheet == 19.0) spot_ = vec2(vSurface.x * 1.9, vSurface.y * 2.4);
        float worn = look.a * (1.0 - glass) * (1.0 - reveal * 0.5);
        if (kind_ >= 0) diffuseColor.rgb *= mix(vec3(1.0), photoOf(kind_, spot_), worn);
        // Large soft stains, so walls, asphalt and paving do not repeat.
        vec2 wide = (sheet > 12.5 && sheet < 16.5) || sheet > 22.5 ? vPlan * 0.021 : vec2(vPlan.x + vPlan.y, vHigh * 0.7) * 0.03;
        float stain = texture(layers, vec3(wide, 13.0), 5.0).g + texture(layers, vec3(wide * 3.7, 13.0), 5.0).g;
        diffuseColor.rgb *= 1.0 + (stain - 1.86) * 1.5 * (1.0 - glass);
        diffuseColor.rgb = mix(diffuseColor.rgb, room * mix(0.3, 0.8, shown), room == vec3(1.0) ? 0.0 : glass);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (kind_ >= 0 && relief > 0.5) normal = normalize(mix(normal, normalize(mat3(viewMatrix) * bumpOf(kind_, spot_, wn, 1.0)), worn));`)
      .replace('#include <opaque_fragment>', `
        if (glass > 0.01) { // the sky above and the street below, mirrored in the glass
          vec2 cell = floor(uv * vec2(3.0, 2.0));
          vec3 wobble = (vec3(dice(vec3(cell, 3.0)), dice(vec3(cell, 7.0)), 0.5) - 0.5) * 0.07;
          vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), ray = reflect(-toEye, normalize(facing + wobble));
          float rise = dot(ray, up), edge = pow(1.0 - max(dot(facing, toEye), 0.0), 4.0);
          vec3 seen = mix(mix(vec3(0.2, 0.17, 0.14), skyLow * 0.55, smoothstep(-0.12, 0.2, rise)), mix(skyLow, skyHigh, clamp(rise * 1.5, 0.0, 1.0)), smoothstep(0.05, 0.3, rise));
          outgoingLight = mix(outgoingLight, seen, glass * clamp(mix(0.3, 0.17, shown) + 0.7 * edge, 0.0, 1.0) * (1.0 - night * 0.75));
        }
        #include <opaque_fragment>`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (night > 0.01) {
          float layer = sheet, seed = floor((vSurface.z - layer) * 100.0);
          float shine = textureGrad(lamps, vec3(uv, layer), ux, uy).r * (1.0 - blind * 0.88);
          vec3 flat_ = vec3(floor(vSurface.xy) + 7.0, seed + layer * 3.0 + 1.0);
          float chance = dice(flat_), on = step(chance, layer >= 8.0 && !pane ? shopLit(awake) : awake);
          vec3 warm = mix(vec3(1.0, 0.62, 0.28), vec3(1.0, 0.86, 0.62), dice(flat_ + 5.0));
          totalEmissiveRadiance += warm * mix(vec3(1.0), room * mix(1.45, 1.1, shown), glass) * shine * on * night * (layer >= 8.0 && !pane ? 0.62 : 0.72);
          totalEmissiveRadiance += look.rgb * plate * night * 0.85; // names are lit at night
          if (sheet < 0.5 && vSurface.z > 0.2) totalEmissiveRadiance += vec3(1.0, 0.72, 0.4) * night * 1.5; // lanterns on the walls
          if (sheet == 8.0 || sheet == 9.0 || sheet == 11.0) { // and shine on the wall around them
            vec4 sign_ = plateOf(sheet);
            vec2 in_ = fract(vSurface.xy), off_ = max(max(sign_.xy - in_, in_ - sign_.zw), 0.0) * vec2(4.4, 4.1);
            vec3 tone = textureLod(shopSigns, signAt(shopOf(sheet, vSurface.z), vec2(0.5)), 5.0).rgb;
            totalEmissiveRadiance += diffuseColor.rgb * (tone * 1.6 + 0.1) * exp(-length(off_) * 2.6) * night * 0.75 * (1.0 - plate) * (1.0 - glass);
          }
          // Light of the street lamps, strongest near the ground.
          totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.7, 0.4) * night * 0.4 * exp(-max(vHigh, 0.0) * 0.17) * step(-0.5, vHigh);
        }`)
  }
  return { material: m, quality }
}

/** Warm light that falls from lit shop windows on the pavement. It uses the same dice as the windows, so dark shops give no light. */
export function spillLight() {
  const m = new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, toneMapped: false,
    uniforms: { night: dark.night, awake: dark.awake },
    vertexShader: 'attribute vec3 surface; varying vec3 vSurface; varying float vFar; void main(){ vSurface = surface; vec4 p = viewMatrix * vec4(position, 1.0); vFar = -p.z; gl_Position = projectionMatrix * p; if (vFar > 260.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }',
    fragmentShader: `uniform float night, awake; varying vec3 vSurface; varying float vFar;
      float dice(vec3 p){ p = fract(p * vec3(0.1031, 0.1137, 0.1379)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
      float shopLit(float awake) { return min(0.88, awake * 1.4 + 0.22); }
      void main(){
        if (night < 0.02) discard;
        float layer = floor(vSurface.z + 0.5), seed = floor((vSurface.z - layer) * 100.0), x = fract(vSurface.x);
        vec3 flat_ = vec3(floor(vSurface.x) + 7.0, 7.0, seed + layer * 3.0 + 1.0);
        if (dice(flat_) > shopLit(awake)) discard;
        vec3 warm = mix(vec3(1.0, 0.62, 0.28), vec3(1.0, 0.86, 0.62), dice(flat_ + 5.0));
        float y = vSurface.y, wide = 0.12 + y * 0.12, a = smoothstep(0.0, wide, x) * smoothstep(1.0, 1.0 - wide, x) * pow(1.0 - y, 1.5) * smoothstep(0.0, 0.05, y + 0.02);
        gl_FragColor = vec4(warm * a * night * 0.34 * (1.0 - smoothstep(140.0, 250.0, vFar)), 1.0);
      }`,
  })
  return m
}
