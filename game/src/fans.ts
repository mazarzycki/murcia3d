import * as THREE from 'three'
import type { City } from './city'
import type { Collision } from './collision'
import { box, join, tinted } from './shapes'

/**
 * Real Murcia all over the city: posters in the glass of the bus shelters, banners on the lamps of the avenue that leads to the stadium,
 * billboards beside the wide roads and big sheets on blind walls. The pictures are our own: red and white, no crest and no sponsors.
 */

/** Pictures in the shared texture: x, y, width, height. */
export const ART = {
  scarf: [0, 0, 1024, 384], tram: [1024, 0, 1024, 384], town: [0, 384, 1024, 384], hundred: [1024, 384, 1024, 384],
  vamos: [0, 768, 256, 384], pepper: [256, 768, 256, 384], match: [512, 768, 256, 384], kids: [768, 768, 256, 384],
  long: [1024, 768, 128, 336], longer: [1152, 768, 128, 336], tall: [1280, 768, 384, 512], tower: [1664, 768, 384, 512],
} satisfies Record<string, [number, number, number, number]>
export type Art = keyof typeof ART
const W = 2048, H = 1280, RED = '#b3131f', DEEP = '#7a0a14', CREAM = '#f7f1e6', GOLD = '#ffce3a', INK = '#1c1216'

/** Billboards on two legs: x, z, direction they look at, picture. Chosen beside wide roads and squares, with room around them. */
export const BOARDS: [x: number, z: number, a: number, art: Art][] = [
  [280.2, 711, 0.627, 'scarf'], [439.1, 469.9, 1.412, 'town'], [595.7, 218.4, -1.773, 'tram'], [740.7, -755.9, -2.295, 'hundred'],
  [959.3, -1025.8, -0.963, 'hundred'], [-396.3, -1147, -2.911, 'scarf'], [230.5, -1431.6, -0.043, 'town'], [1171.9, -1422.7, 2.17, 'tram'],
  [-28.2, -1935.5, 3.124, 'tram'], [1664.1, -2197.9, -0.967, 'hundred'], [-105.3, -2562.6, 2.405, 'scarf'], [2035.2, -2812.4, -0.972, 'town'],
  [-217.4, -3010, -0.025, 'town'], [2361.6, -3404.6, 2.158, 'tram'], [-739.1, -3460.4, -0.114, 'hundred'], [2590.5, -3735.9, -0.984, 'scarf'],
  [-995.5, -4057.7, -1.241, 'scarf'], [-1197.8, -4353.2, -3.059, 'town'], [-1391.7, -4598.2, 1.762, 'tram'], [-2040.5, -5892.8, -1.928, 'hundred'],
]
/** Sheets on blind walls: x, height of the middle, z, direction, width, height, picture. */
export const SHEETS: [x: number, y: number, z: number, a: number, w: number, h: number, art: Art][] = [
  [237.29, 21.60, -849.29, -3.039, 9.30, 12.40, 'tall'], [438.25, 15.67, -816.1, -1.970, 8.90, 11.87, 'tower'],
  [622.79, 17.10, 164.4, 0.274, 24.00, 9.00, 'town'], [280.1, 19.90, 576.15, 1.045, 7.20, 9.60, 'tower'],
  [-261.15, 19.57, -1098.88, 0.435, 7.70, 10.27, 'tall'], [189.59, 10.73, -1366.43, 1.960, 7.00, 9.33, 'tower'],
  [228.54, 15.14, -660.77, -1.403, 17.90, 6.71, 'hundred'], [721.89, 20.20, 126.33, 1.213, 24.00, 9.00, 'scarf'],
  [-155.51, 13.77, -2249.15, -2.955, 7.10, 9.47, 'tall'], [406.96, 19.18, 183.62, 1.424, 12.90, 4.84, 'tram'],
  [-179.12, 24.70, -1043.3, -1.768, 9.30, 12.40, 'tower'], [122.54, 18.50, -700.46, -1.525, 9.30, 12.40, 'tall'],
  [94.33, 10.73, -1380.96, -2.738, 7.00, 9.33, 'tall'], [-43.03, 14.00, 608.6, -2.817, 18.72, 7.02, 'hundred'],
  [-274.93, 12.30, 404.87, 2.843, 9.30, 12.40, 'tower'],
]

type G = CanvasRenderingContext2D
const serif = '"Yeseva One", Georgia, serif', sans = 'Rubik, Arial, sans-serif'
const words = (g: G, t: string, x: number, y: number, size: number, c: string, face = serif, wide = 9999, align: CanvasTextAlign = 'center') => { g.font = `${face === sans ? '600 ' : ''}${size}px ${face}`; g.fillStyle = c; g.textAlign = align; g.fillText(t, x, y, wide) }
/** Red cloth with softer and stronger stripes. */
function cloth(g: G, w: number, h: number, stripe = 46) {
  const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#c81a28'); k.addColorStop(1, DEEP)
  g.fillStyle = k; g.fillRect(0, 0, w, h)
  g.fillStyle = 'rgba(255,255,255,.055)'; for (let x = -h; x < w; x += stripe * 2) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + stripe, h); g.lineTo(x + stripe + h * 0.45, 0); g.lineTo(x + h * 0.45, 0); g.fill() }
}
function ball(g: G, x: number, y: number, r: number) {
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip()
  const s = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05); s.addColorStop(0, '#fff'); s.addColorStop(0.7, '#ece7dd'); s.addColorStop(1, '#a99f92'); g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2)
  const five = (cx: number, cy: number, q: number, t: number) => { g.beginPath(); for (let i = 0; i < 5; i++) { const a = t + i * 1.2566; g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q) } g.closePath() }
  g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = r * 0.045
  five(x, y, r * 0.32, -1.571); g.fill()
  for (let i = 0; i < 5; i++) { const a = -1.571 + i * 1.2566, X = x + Math.cos(a), b = a + 0.6283; g.beginPath(); g.moveTo(X + Math.cos(a) * r * 0.31, y + Math.sin(a) * r * 0.32); g.lineTo(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62); g.lineTo(x + Math.cos(b) * r * 0.78, y + Math.sin(b) * r * 0.78); g.moveTo(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62); g.lineTo(x + Math.cos(a - 0.6283) * r * 0.78, y + Math.sin(a - 0.6283) * r * 0.78); g.stroke(); five(x + Math.cos(b) * r * 0.98, y + Math.sin(b) * r * 0.98, r * 0.3, b + Math.PI); g.fill() }
  g.restore()
}
/** People from behind, arms up. The same crowd every time. */
function crowd(g: G, w: number, y: number, size: number, c: string, seed: number) {
  let n = seed; const r = () => { n = (n * 16807) % 2147483647; return n / 2147483647 }
  g.fillStyle = c; g.strokeStyle = c; g.lineCap = 'round'
  for (let x = -size; x < w + size; x += size * (0.82 + r() * 0.35)) {
    const Y = y + r() * size * 0.5, k = size * (0.92 + r() * 0.2)
    g.beginPath(); g.arc(x, Y, k * 0.25, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, Y + k * 0.98, k * 0.46, k * 0.72, 0, 0, 7); g.fill()
    if (r() < 0.62) { g.lineWidth = k * 0.15; for (const s of [-1, 1]) if (r() < 0.8) { const a = 0.12 + r() * 0.3; g.beginPath(); g.moveTo(x + s * k * 0.36, Y + k * 0.5); g.lineTo(x + s * k * (0.4 + a), Y - k * 0.12); g.lineTo(x + s * k * (0.3 + a * 0.8), Y - k * (0.62 + r() * 0.2)); g.stroke() } }
  }
}
/** A scarf held up, a little bent. */
function scarf(g: G, x: number, y: number, w: number, h: number, text: string) {
  const bend = h * 0.32, top = (t: number) => y + bend * 4 * t * (1 - t), at = (t: number) => x + w * t, n = 40
  for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n + 0.002, c = Math.min(i, n - 1 - i); g.fillStyle = c < 7 ? (Math.floor(c / 1.75) % 2 ? RED : CREAM) : CREAM; g.beginPath(); g.moveTo(at(a), top(a)); g.lineTo(at(b), top(b)); g.lineTo(at(b), top(b) + h); g.lineTo(at(a), top(a) + h); g.fill() }
  g.strokeStyle = CREAM; g.lineWidth = Math.max(1.5, h * 0.035); for (const s of [0, 1]) for (let i = 0; i < 9; i++) { const Y = top(s) + (h * (i + 0.5)) / 9; g.beginPath(); g.moveTo(at(s), Y); g.lineTo(at(s) + (s ? 1 : -1) * h * 0.24, Y + h * 0.05); g.stroke() }
  g.font = `${h * 0.78}px ${serif}`; g.textAlign = 'center'; g.fillStyle = RED
  const long = g.measureText(text).width, k = Math.min(1, (w * 0.6) / long); let X = 0
  for (const ch of text) { const l = g.measureText(ch).width * k, t = 0.5 + (X + l / 2 - (long * k) / 2) / w; g.save(); g.translate(at(t), top(t) + h * 0.77); g.rotate(Math.atan((bend * 4 * (1 - 2 * t)) / w)); g.scale(k, 1); g.fillText(ch, 0, 0); g.restore(); X += l }
}
/** The skyline: tower and domes of the Cathedral between roofs. */
function skyline(g: G, w: number, y: number, k: number, c: string) {
  g.fillStyle = c; g.fillRect(0, y, w, 400)
  for (let i = 0, x = 0; x < w; i++) { const b = k * (0.28 + ((i * 37) % 23) / 60), h = k * (0.16 + ((i * 53) % 29) / 90); g.fillRect(x, y - h, b + 1, h + 2); x += b }
  const X = w * 0.3; for (const [a, b, h] of [[0.2, 0, 0.62], [0.16, 0.62, 0.42], [0.12, 1.04, 0.26]]) g.fillRect(X - k * a, y - k * (b + h), k * a * 2, k * h + 2)
  g.beginPath(); g.ellipse(X, y - k * 1.3, k * 0.13, k * 0.17, 0, Math.PI, 0); g.fill(); g.fillRect(X - k * 0.035, y - k * 1.62, k * 0.07, k * 0.18); g.fillRect(X - k * 0.008, y - k * 1.78, k * 0.016, k * 0.2)
  for (const [d, q] of [[0.55, 0.2], [0.98, 0.15]]) { g.beginPath(); g.ellipse(X + k * d, y - k * 0.38, k * q, k * q * 1.05, 0, Math.PI, 0); g.fill(); g.fillRect(X + k * (d - q), y - k * 0.39, k * q * 2, k * 0.4); g.fillRect(X + k * d - k * 0.02, y - k * (0.42 + q * 1.35), k * 0.04, k * 0.2) }
}
function pepper(g: G, x: number, y: number, k: number) {
  g.save(); g.translate(x, y); g.scale(k, k)
  const s = g.createLinearGradient(-40, -30, 50, 60); s.addColorStop(0, '#ff5a3c'); s.addColorStop(0.5, '#e0202a'); s.addColorStop(1, '#8c0d18'); g.fillStyle = s
  g.beginPath(); g.moveTo(-34, -48); g.bezierCurveTo(-64, -40, -60, 10, -42, 44); g.bezierCurveTo(-30, 70, -10, 84, 6, 92); g.bezierCurveTo(26, 84, 44, 52, 50, 14); g.bezierCurveTo(56, -28, 46, -52, 22, -50); g.bezierCurveTo(8, -58, -14, -58, -34, -48); g.fill()
  g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-40, -22); g.quadraticCurveTo(-46, 6, -34, 34); g.stroke()
  g.strokeStyle = 'rgba(80,0,8,.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(4, -48); g.quadraticCurveTo(16, 10, 6, 74); g.stroke()
  g.fillStyle = '#3f8a3a'; g.beginPath(); g.ellipse(-4, -51, 34, 11, 0, 0, 7); g.fill(); g.strokeStyle = '#3f8a3a'; g.lineWidth = 11; g.beginPath(); g.moveTo(-4, -54); g.quadraticCurveTo(-2, -78, 18, -86); g.stroke(); g.restore()
}
/** The pitch at night, seen from the top of the stand. */
function ground(g: G, x: number, y: number, w: number) {
  g.save(); g.translate(x, y); const e = (r: number, c: string, d = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(0, d, w * r, w * r * 0.42, 0, 0, 7); g.fill() }
  for (const s of [-1, 1]) for (const [a, b] of [[0.44, -0.2], [0.3, -0.33]]) { const X = s * w * a, Y = w * b; g.fillStyle = '#d9dee6'; g.fillRect(X - 2, Y, 4, w * 0.16); const l = g.createRadialGradient(X, Y, 0, X, Y, w * 0.17); l.addColorStop(0, 'rgba(255,250,225,.95)'); l.addColorStop(0.15, 'rgba(255,246,205,.5)'); l.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = l; g.fillRect(X - w * 0.2, Y - w * 0.2, w * 0.4, w * 0.4) }
  e(0.5, '#2c0d14'); e(0.47, '#c62231'); e(0.42, '#8c1420', w * 0.012); e(0.37, '#d23b46', w * 0.02); e(0.31, '#30080e', w * 0.028); e(0.295, '#3f9a48', w * 0.03)
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = w * 0.005; g.beginPath(); g.ellipse(0, w * 0.03, w * 0.05, w * 0.022, 0, 0, 7); g.moveTo(0, -w * 0.075); g.lineTo(0, w * 0.135); g.stroke(); g.strokeRect(-w * 0.21, -w * 0.045, w * 0.42, w * 0.15); g.restore()
}

/** One of the small pictures alone, for the posters in the streets. */
export function paintSmall(g: G, art: Art, x: number, y: number) { g.save(); g.beginPath(); g.rect(x, y, ART[art][2], ART[art][3]); g.clip(); g.translate(x - ART[art][0], y - ART[art][1]); paintArt(g, art); g.restore() }
/** Draws all pictures, or one. The names of the club and of the ground are just written, in the letters of the game. */
export function paintArt(g: G, only?: Art) {
  const on = (k: Art, draw: (w: number, h: number) => void) => { if (only && only !== k) return; const [x, y, w, h] = ART[k]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(w, h); g.restore() }
  if (!only) { g.fillStyle = '#4a5258'; g.fillRect(0, 0, W, H) }
  on('scarf', (w, h) => { cloth(g, w, h); const l = g.createRadialGradient(w / 2, 40, 20, w / 2, 60, 620); l.addColorStop(0, 'rgba(255,214,150,.6)'); l.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h); crowd(g, w, 268, 66, '#5a0710', 11); scarf(g, 122, 96, 780, 112, 'REAL MURCIA'); crowd(g, w, 318, 84, '#2a0408', 5); words(g, '¡Siempre con el equipo!', w / 2, 66, 46, CREAM) })
  on('tram', (w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#0d1a38'); k.addColorStop(0.7, '#3b2145'); k.addColorStop(1, '#7a1a2a'); g.fillStyle = k; g.fillRect(0, 0, w, h); ground(g, 760, 226, 480); words(g, '¡Todos a', 40, 112, 74, CREAM, serif, 520, 'left'); words(g, 'Nueva Condomina!', 40, 190, 62, GOLD, serif, 470, 'left'); g.fillStyle = RED; g.fillRect(40, 232, 384, 58); words(g, 'En tranvía o en coche', 60, 272, 32, '#fff', sans, 350, 'left'); words(g, 'Real Murcia te espera', 40, 336, 32, CREAM, sans, 440, 'left') })
  on('town', (w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#d11d2b'); k.addColorStop(0.62, '#f0693f'); k.addColorStop(1, '#ffc56b'); g.fillStyle = k; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,236,190,.85)'; g.beginPath(); g.arc(w * 0.3, 214, 96, 0, 7); g.fill(); skyline(g, w, 326, 168, '#4a0a14'); words(g, 'Una ciudad,', 716, 118, 74, CREAM); words(g, 'un color', 716, 200, 82, '#fff'); words(g, 'REAL MURCIA', 716, 254, 34, CREAM, sans) })
  on('hundred', (w, h) => { cloth(g, w, h, 60); ball(g, 176, 192, 122); words(g, 'Más de 100 años', 648, 138, 82, CREAM, serif, 640); words(g, 'de grana', 648, 232, 92, GOLD); words(g, 'REAL MURCIA, DESDE 1919', 648, 310, 34, '#fff', sans, 620) })
  on('vamos', (w, h) => { cloth(g, w, h, 26); words(g, '¡Vamos,', w / 2, 62, 50, CREAM); words(g, 'Murcia!', w / 2, 116, 56, GOLD); ball(g, w / 2, 222, 80); words(g, 'REAL MURCIA', w / 2, 352, 27, '#fff', sans) })
  on('pepper', (w, h) => { g.fillStyle = CREAM; g.fillRect(0, 0, w, h); g.fillStyle = RED; g.fillRect(0, 290, w, 94); pepper(g, w / 2, 176, 1.02); words(g, 'Pimentoneros', w / 2, 50, 34, RED, serif, w - 24); words(g, 'desde 1919', w / 2, 334, 38, CREAM); words(g, 'REAL MURCIA', w / 2, 364, 20, '#fff', sans) })
  on('match', (w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#0d1a38'); k.addColorStop(1, '#7a1a2a'); g.fillStyle = k; g.fillRect(0, 0, w, h); ground(g, w / 2, 176, 236); words(g, 'Hoy, 20:30', w / 2, 58, 44, GOLD); words(g, 'Nueva', w / 2, 292, 40, CREAM); words(g, 'Condomina', w / 2, 330, 40, CREAM); words(g, 'REAL MURCIA', w / 2, 364, 22, '#fff', sans) })
  on('kids', (w, h) => { cloth(g, w, h, 30); scarf(g, 34, 118, 188, 44, 'MURCIA'); crowd(g, w, 212, 58, '#4a0610', 21); crowd(g, w, 262, 74, '#23030a', 9); words(g, 'Ven con', w / 2, 52, 42, CREAM); words(g, 'los tuyos', w / 2, 94, 42, CREAM); g.fillStyle = RED; g.fillRect(0, 334, w, 50); words(g, 'REAL MURCIA', w / 2, 368, 26, '#fff', sans) })
  for (const [k, text, a, b] of [['long', 'REAL MURCIA', RED, CREAM], ['longer', '¡VAMOS, MURCIA!', CREAM, RED]] as [Art, string, string, string][]) on(k, (w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; g.fillRect(12, 0, 7, h); g.fillRect(w - 19, 0, 7, h); g.save(); g.translate(w / 2, h / 2); g.rotate(-Math.PI / 2); words(g, text, 0, 16, 44, b, serif, h - 34); g.restore() })
  on('tall', (w, h) => { cloth(g, w, h, 40); words(g, 'Más de', w / 2, 74, 58, CREAM); words(g, '100', w / 2, 212, 160, GOLD); words(g, 'años de grana', w / 2, 270, 48, CREAM, serif, w - 40); crowd(g, w, 372, 66, '#5a0710', 31); crowd(g, w, 420, 84, '#2a0408', 17); words(g, 'REAL MURCIA', w / 2, 492, 34, '#fff', sans) })
  on('tower', (w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#c81a28'); k.addColorStop(0.7, '#f0693f'); k.addColorStop(1, '#ffc56b'); g.fillStyle = k; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,236,190,.85)'; g.beginPath(); g.arc(w * 0.3, 330, 86, 0, 7); g.fill(); skyline(g, w, 452, 146, '#4a0a14'); words(g, 'Una ciudad,', w / 2, 74, 56, CREAM, serif, w - 30); words(g, 'un color', w / 2, 134, 60, '#fff'); words(g, 'REAL MURCIA', w / 2, 488, 34, '#fff', sans) })
}

/** Wide streets whose lamps carry banners: the way to the stadium, the ring roads and around the old ground. */
const PROUD = ['Avenida Juan Carlos I', 'Avenida Don Juan de Borbón', 'Avenida General Primo de Rivera', 'Avenida Parque-Churra Thader', 'Avenida Princesa Doña Letizia', 'Ronda Norte', 'Ronda de Levante', 'Ronda de Garay', 'Paseo de Garay', 'Avenida de la Constitución', 'Avenida de la Libertad', 'Avenida Río Segura', 'Avenida Primero de Mayo', 'Avenida Infante Juan Manuel', 'Avenida Intendente Jorge Palacios', 'Avenida Teniente Flomesta', 'Avenida Alejandro Valverde', 'Avenida Pío Baroja', 'Avenida Marina Española', 'Avenida Reino de Murcia', 'Avenida Ibn Mardanis', 'Avenida de La Flota', 'Avenida Abenarabi']
/** Every third lamp along these streets, turned so that the drivers read it. */
export function proudLamps(city: City, lamps: [number, number, number, number][]): [x: number, z: number, a: number][] {
  const out: [number, number, number][] = [], roads = city.roads.filter(r => PROUD.includes(r.n))
  let n = 0
  for (const [x, z, turn, reach] of lamps) {
    if (!reach || !roads.some(({ p, w }) => { for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - p[i] - dx * t, z - p[i + 1] - dz * t) < w / 2 + 1.4) return true } return false })) continue
    if (n++ % 3 === 0) out.push([x, z, Math.atan2(Math.cos(turn), -Math.sin(turn))])
  }
  return out
}

/** One picture on a flat sheet, looking at +z. */
function sheet(art: Art, w: number, h: number) {
  const g = new THREE.PlaneGeometry(w, h), [x, y, aw, ah] = ART[art], uv = g.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + 2 + uv.getX(i) * (aw - 4)) / W, 1 - (y + 2 + (1 - uv.getY(i)) * (ah - 4)) / H)
  return g.toNonIndexed()
}
function glue(parts: THREE.BufferGeometry[]) {
  const out = new THREE.BufferGeometry()
  for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]] as const) out.setAttribute(k, new THREE.Float32BufferAttribute(parts.flatMap(p => Array.from(p.getAttribute(k).array)), n))
  return out
}
const put = (g: THREE.BufferGeometry, x: number, y: number, z: number, a: number) => g.applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z))
/** Size of the picture of a billboard, and how high its lower edge is. */
export const BOARD = { w: 8, h: 3, up: 2.5 }

export class Fans {
  readonly group = new THREE.Group()
  /** shelters: where the bus shelters stand. lamps: x, z and direction of the lamps that carry a banner, and how high. */
  constructor(scene: THREE.Object3D, world: Collision, shelters: THREE.Matrix4[], lamps: [x: number, z: number, a: number][], real: boolean) {
    const c = document.createElement('canvas')
    c.width = W; c.height = H
    const g = c.getContext('2d')!
    paintArt(g)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    void Promise.all(['44px "Yeseva One"', '600 30px Rubik'].map(f => document.fonts?.load(f))).then(() => { paintArt(g); t.needsUpdate = true }).catch(() => { /* other letters */ })
    const print = new THREE.MeshLambertMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0 }), steel = new THREE.MeshLambertMaterial({ vertexColors: true })
    this.print = print
    const faces: THREE.BufferGeometry[] = [], frames: THREE.BufferGeometry[] = []
    // In the glass at the end of each bus shelter, on both sides
    const small: Art[] = ['vamos', 'pepper', 'match', 'kids'], q = new THREE.Vector3()
    shelters.forEach((m, i) => {
      q.setFromMatrixPosition(m)
      const a = Math.atan2(m.elements[8], m.elements[10]), one = small[(i * 7 + 1) % 4], two = small[(i * 7 + 2) % 4]
      const at = (x: number, z: number): [number, number] => [q.x + Math.cos(a) * x + Math.sin(a) * z, q.z - Math.sin(a) * x + Math.cos(a) * z]
      for (const [s, art] of [[-1, one], [1, two]] as [number, Art][]) { const [x, z] = at(-1.6 + s * 0.045, -0.2); faces.push(put(sheet(art, 1, 1.5), x, 1.36, z, a + (s * Math.PI) / 2)) }
    })
    // Banners on lamps
    lamps.forEach(([x, z, a], i) => {
      const dx = Math.cos(a), dz = -Math.sin(a), k = i % 2 ? 'longer' : 'long', X = x + dx * 0.42, Z = z + dz * 0.42
      faces.push(put(sheet(k, 0.62, 1.63), X, 3.1, Z, a), put(sheet(k, 0.62, 1.63), X, 3.1, Z, a + Math.PI))
      frames.push(...[2.27, 3.93].map(y => put(tinted(new THREE.BoxGeometry(0.76, 0.03, 0.03), '#8d969b'), x + dx * 0.38, y, z + dz * 0.38, a)))
    })
    if (real) {
      for (const [x, z, a, art] of BOARDS) {
        const { w, h, up } = BOARD
        faces.push(put(sheet(art, w, h).translate(0, up + h / 2, 0.12), x, 0, z, a))
        frames.push(put(join([box(w + 0.24, h + 0.24, 0.16, 0, up + h / 2, 0, '#3a4247'), ...[-2.6, 2.6].flatMap(s => [box(0.2, up + 0.3, 0.2, s, up / 2 + 0.1, -0.05, '#565f65'), box(0.5, 0.12, 0.7, s, 0.06, -0.05, '#9a958a')]), ...[-3, 0, 3].flatMap(s => [box(0.05, 0.05, 0.75, s, up + h + 0.2, 0.42, '#3a4247'), box(0.34, 0.09, 0.14, s, up + h + 0.18, 0.8, '#d9dcd8')]), ...[-1.3, 1.3].map(s => box(0.06, h, 0.1, s * 2, up + h / 2, -0.12, '#565f65'))]), x, 0, z, a))
        for (const s of [-2.6, 2.6]) world.addPost(x + Math.cos(a) * s, z - Math.sin(a) * s, 0.16)
      }
      for (const [x, y, z, a, w, h, art] of SHEETS) {
        const nx = Math.sin(a), nz = Math.cos(a)
        faces.push(put(sheet(art, w, h), x + nx * 0.14, y, z + nz * 0.14, a))
        frames.push(put(tinted(new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.09), '#d8d2c6'), x + nx * 0.06, y, z + nz * 0.06, a))
      }
    }
    const add = (parts: THREE.BufferGeometry[], m: THREE.Material, uv: boolean) => { if (!parts.length) return; const mesh = new THREE.Mesh(uv ? glue(parts) : join(parts), m); mesh.castShadow = !uv; mesh.receiveShadow = true; this.group.add(mesh) }
    add(faces, print, true); add(frames, steel, false)
    scene.add(this.group)
  }
  private print: THREE.MeshLambertMaterial
  /** Lit from inside or by small lamps after dark. */
  draw(night: number) { this.print.emissiveIntensity = night * 0.62 }
}
