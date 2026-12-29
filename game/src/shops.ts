import * as THREE from 'three'
import { seeded } from './city'
import { KINDS, NAMES, SHOPS } from './shopList'

/** Displays in the picture: 7 columns and 4 rows. */
const COLS = 7, ROWS = 4, SIDE = 8, LINES = (KINDS * NAMES) / SIDE
type G = CanvasRenderingContext2D
const FONTS = ['"Yeseva One", Georgia, serif', '700 Rubik, Arial, sans-serif', 'italic Georgia, serif', '600 Rubik, Arial, sans-serif']
function drawSigns(g: G) {
  SHOPS.forEach(([plate, ink, names], row) => names.forEach((name, n) => {
    const col = (row * NAMES + n) % SIDE, x = col * 512, y = Math.floor((row * NAMES + n) / SIDE) * 64, f = FONTS[(row + col * 3) % 4], [style, face] = f.startsWith('"') ? ['', f] : [f.slice(0, f.indexOf(' ') + 1), f.slice(f.indexOf(' ') + 1)]
    const swap = n % 3 === 2 && row !== 5 // some signs the other way round, so a street has more colours
    g.fillStyle = swap ? ink : plate; g.fillRect(x, y, 512, 64)
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x, y, 512, 4)
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, y + 59, 512, 5)
    g.fillStyle = swap ? plate : ink
    g.textAlign = 'center'; g.textBaseline = 'middle'
    g.font = `${style}${col % 2 ? 40 : 44}px ${face}`
    g.fillText((col + row) % 5 === 1 ? name.toUpperCase() : name, x + 256, y + 33, row === 5 ? 410 : 470)
    if (row === 5) for (const o of [26, 486]) { g.fillStyle = '#12a052'; g.fillRect(x + o - 7, y + 12, 14, 40); g.fillRect(x + o - 20, y + 25, 40, 14) } // the green cross
  }))
}
/** What stands in the window of each kind, on a square of 256: the bottom is the floor of the display. */
const WINDOWS: ((g: G, r: () => number) => void)[] = (() => {
  const box = (g: G, x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
  const dot = (g: G, x: number, y: number, a: number, c: string, b = a, turn = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, turn, 0, 7); g.fill() }
  const ball = (g: G, x: number, y: number, a: number, c: string, b = a) => { dot(g, x, y, a, c, b); dot(g, x - a * 0.3, y - b * 0.35, a * 0.35, 'rgba(255,255,255,.45)', b * 0.3) }
  const shelf = (g: G, y: number, c = '#c79a66') => { box(g, 0, y, 256, 7, c); box(g, 0, y + 7, 256, 5, 'rgba(0,0,0,.35)') }
  const pick = <T,>(l: T[], r: () => number) => l[Math.floor(r() * l.length)]
  const bottle = (g: G, x: number, y: number, c: string, h = 62) => { box(g, x - 8, y - h * 0.68, 16, h * 0.68, c); box(g, x - 3.5, y - h, 7, h * 0.36, c); box(g, x - 8, y - h * 0.44, 16, h * 0.24, '#f3e8cf'); box(g, x - 6, y - h * 0.66, 3, h * 0.6, 'rgba(255,255,255,.35)') }
  const pot = (g: G, x: number, y: number, c: string) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - 17, y - 30); g.lineTo(x + 17, y - 30); g.lineTo(x + 12, y); g.lineTo(x - 12, y); g.fill() }
  return [
    (g, r) => { // bread
      for (const y of [92, 168, 244]) { shelf(g, y); for (let x = 18; x < 246; x += 34) { const c = pick(['#c98a43', '#b87434', '#dba55d', '#a9652c'], r); if (y === 92) { dot(g, x, y - 13, 17, c, 13); for (const k of [-6, 0, 6]) box(g, x + k, y - 22, 2, 12, '#f0cf95') } else if (y === 168) { g.save(); g.translate(x, y - 4); g.rotate(-0.22); box(g, -5, -58, 11, 58, c); for (const k of [-48, -34, -20]) box(g, -3, k, 7, 3, '#f0cf95'); g.restore() } else { ball(g, x, y - 13, 15, c, 11); dot(g, x, y - 20, 8, '#f6e6c6', 3) } } }
    },
    (g, r) => { // fruit in crates
      const fruit = ['#f28a1e', '#f5d23a', '#c8312b', '#6fa83a', '#8e2f5f', '#e8b04a']
      for (let row = 0; row < 3; row++) for (let k = 0; k < 3; k++) { const x = k * 86 + 2, y = 82 + row * 72, c = fruit[(row * 3 + k) % 6]; for (let i = 0; i < 26; i++) ball(g, x + 10 + (i % 7) * 10.6 + r() * 3, y - 6 - Math.floor(i / 7) * 10 + r() * 3, 8.5, c); box(g, x, y, 82, 26, '#b98a55'); box(g, x, y + 10, 82, 3, 'rgba(0,0,0,.25)'); box(g, x + 24, y - 44, 32, 17, '#fffbe8'); box(g, x + 29, y - 38, 22, 3, '#333'); box(g, x + 29, y - 32, 14, 3, '#c8312b') }
    },
    (g, r) => { // clothes on dolls
      for (const [x, c, skirt] of [[52, '#1c4694', 1], [128, '#c8372d', 0], [204, '#e2a63b', 1]] as const) {
        dot(g, x, 42, 12, '#e8dccb', 16); box(g, x - 5, 54, 10, 14, '#e8dccb'); g.fillStyle = c; g.beginPath(); g.moveTo(x - 25, 68); g.lineTo(x + 25, 68); g.lineTo(x + 17, 132); g.lineTo(skirt ? x + 36 : x + 20, skirt ? 206 : 140); g.lineTo(skirt ? x - 36 : x - 20, skirt ? 206 : 140); g.lineTo(x - 17, 132); g.fill()
        if (!skirt) { box(g, x - 18, 140, 16, 82, '#2a3f66'); box(g, x + 2, 140, 16, 82, '#2a3f66') } else box(g, x - 2, 206, 4, 36, '#777')
        box(g, x - 18, 128, 36, 5, 'rgba(0,0,0,.4)'); dot(g, x, 246, 26, '#555', 5); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 12, 74); g.lineTo(x - 9, 128); g.stroke()
      }
      void r
    },
    (g, r) => { // shoes and bags
      for (const y of [80, 162, 246]) { shelf(g, y, '#e8e2d4'); for (let x = 16; x < 230; x += 58) { const c = pick(['#7a2f24', '#22252a', '#c8372d', '#d8b487', '#2f5d8a', '#f1ece2'], r); if ((x + y) % 4 < 2) { box(g, x + 4, y - 34, 38, 34, c); g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); g.arc(x + 23, y - 34, 12, Math.PI, 0); g.stroke(); box(g, x + 19, y - 24, 8, 6, '#e8c97a') } else for (const k of [0, 9]) { g.fillStyle = c; g.beginPath(); g.moveTo(x + k, y - 24); g.lineTo(x + 12 + k, y - 24); g.quadraticCurveTo(x + 18 + k, y - 12, x + 40 + k, y - 8); g.lineTo(x + 40 + k, y); g.lineTo(x + k, y); g.fill(); box(g, x + k, y - 3, 40, 3, '#efe9dc') } } }
    },
    (g, r) => { // books
      for (const y of [84, 166, 246]) { shelf(g, y, '#8a5a38'); for (let x = 6; x < 246;) { const w = 7 + r() * 9, h = 42 + r() * 26, c = pick(['#c8372d', '#1c4694', '#2f7d4a', '#e2a63b', '#efe6d2', '#5a2f5f', '#22252a'], r); if (r() < 0.12 && x < 206) { box(g, x, y - 56, 40, 56, c); box(g, x + 5, y - 48, 30, 14, '#fff7e0'); dot(g, x + 20, y - 18, 9, 'rgba(255,255,255,.6)'); x += 46 } else { box(g, x, y - h, w, h, c); box(g, x + 1, y - h + 8, w - 2, 3, 'rgba(255,255,255,.55)'); x += w + 1 } } }
    },
    (g, r) => { // chemist
      box(g, 88, 16, 80, 80, '#eafff2'); box(g, 117, 24, 22, 64, '#12a052'); box(g, 96, 45, 64, 22, '#12a052')
      for (const y of [168, 246]) { shelf(g, y, '#dfe9e6'); for (let x = 14; x < 240; x += 27) { const c = pick(['#8fd0b5', '#f0f4f2', '#7fb6d8', '#f3c6cf', '#e8e07a'], r); if (r() < 0.5) { box(g, x, y - 44, 18, 44, c); box(g, x + 3, y - 52, 12, 9, '#fff'); box(g, x + 2, y - 30, 14, 10, '#fff') } else { box(g, x, y - 30, 22, 30, c); box(g, x + 3, y - 22, 16, 5, '#2a6f56') } } }
    },
    (g, r) => { // flowers
      for (const [y, n] of [[150, 4], [250, 5]]) for (let k = 0; k < n; k++) { const x = (k + 0.5) * (256 / n), c = pick([['#e8506a', '#ffd3dc'], ['#f5d23a', '#fff3b0'], ['#8f5bd0', '#d9c4f5'], ['#ffffff', '#f3e9d2'], ['#ff8a3a', '#ffd0a0']], r); for (let i = 0; i < 26; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 25; dot(g, x + Math.cos(a) * q, y - 54 + Math.sin(a) * q * 0.9, 8, '#3f7a34', 4, a) } for (let i = 0; i < 17; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 24, X = x + Math.cos(a) * q, Y = y - 60 + Math.sin(a) * q * 0.85; dot(g, X, Y, 7, c[0]); dot(g, X, Y, 2.8, c[1]) } pot(g, x, y, k % 2 ? '#8f9aa0' : '#b5633f') }
    },
    (g, r) => { // hairdresser
      for (const [x, c, hair] of [[52, '#e9c9a8', '#3a2216'], [204, '#c98f68', '#c98a2e']] as const) { box(g, x - 40, 14, 80, 108, '#f4f1ea'); box(g, x - 36, 18, 72, 100, '#9fc3d3'); dot(g, x, 72, 28, hair, 34); dot(g, x, 74, 17, c, 22); dot(g, x, 52, 20, hair, 12); box(g, x - 22, 98, 44, 20, '#22252a') }
      for (let i = 0; i < 5; i++) { g.save(); g.translate(128 + Math.sin(i) * 3, 24 + i * 20); g.rotate(-0.5); box(g, -14, 0, 28, 8, ['#c8372d', '#fff', '#1c4694'][i % 3]); g.restore() }
      shelf(g, 246, '#d8d3c8'); for (let x = 14; x < 246; x += 24) { const c = pick(['#e8506a', '#22252a', '#f2c14e', '#6fb0c8', '#fff'], r), h = 40 + r() * 34; box(g, x, 246 - h, 15, h, c); box(g, x + 4, 238 - h, 7, 9, '#444') }
    },
    (g, r) => { // tools and paint
      box(g, 6, 8, 244, 128, '#a98a5e'); for (let i = 0; i < 90; i++) dot(g, 14 + (i % 15) * 16.4, 18 + Math.floor(i / 15) * 21, 1.5, '#6d5434')
      for (let k = 0; k < 6; k++) { const x = 28 + k * 40, c = ['#c8372d', '#2f5d8a', '#e2a63b'][k % 3]; if (k % 3 === 0) { box(g, x - 4, 40, 8, 72, c); box(g, x - 16, 26, 32, 16, '#8d9498') } else if (k % 3 === 1) { box(g, x - 3, 24, 6, 50, '#a9b0b4'); box(g, x - 7, 74, 14, 40, c) } else { box(g, x - 6, 48, 12, 62, '#8d9498'); dot(g, x, 38, 14, '#8d9498'); dot(g, x, 34, 7, '#a98a5e') } }
      shelf(g, 246, '#8d9498'); for (let k = 0; k < 6; k++) { const x = 6 + k * 42, c = pick(['#1c4694', '#c8372d', '#2f7d4a', '#e2a63b', '#fff'], r); for (const y of [246, 200]) { if (y === 200 && k % 2) continue; box(g, x, y - 44, 36, 44, '#c9ced1'); box(g, x, y - 34, 36, 22, c); dot(g, x + 18, y - 44, 18, '#e2e6e8', 4) } }
    },
    (g, r) => { // toys
      ball(g, 60, 206, 30, '#9b6b3f', 34); ball(g, 60, 150, 26, '#a97a4c'); for (const s of [-1, 1]) { dot(g, 60 + s * 21, 130, 10, '#9b6b3f'); dot(g, 60 + s * 26, 232, 14, '#9b6b3f', 11); dot(g, 60 + s * 9, 146, 3, '#1c1410') } dot(g, 60, 158, 10, '#e2c49c', 8); dot(g, 60, 154, 4, '#1c1410', 3)
      for (let i = 0; i < 9; i++) { const c = ['#c8372d', '#1c4694', '#ffd02e', '#2f7d4a'][i % 4], row = i < 4 ? 0 : i < 7 ? 1 : 2, x = 112 + row * 16 + (i - [0, 4, 7][row]) * 32; box(g, x, 214 - row * 32, 30, 30, c); box(g, x + 9, 223 - row * 32, 12, 12, 'rgba(255,255,255,.7)') }
      g.save(); g.translate(196, 62); g.rotate(0.3); g.fillStyle = '#c8372d'; g.beginPath(); g.moveTo(0, -46); g.lineTo(32, 0); g.lineTo(0, 46); g.lineTo(-32, 0); g.fill(); g.fillStyle = '#ffd02e'; g.beginPath(); g.moveTo(0, -46); g.lineTo(32, 0); g.lineTo(0, 0); g.fill(); g.restore()
      ball(g, 112, 70, 30, '#1c4694'); box(g, 82, 64, 60, 11, '#ffd02e'); box(g, 0, 246, 256, 10, '#ffd9a0'); void r
    },
    (g, r) => { // ice cream
      box(g, 0, 176, 256, 80, '#fbf4ea'); for (let k = 0; k < 8; k++) box(g, k * 32, 200, 16, 56, '#f3a9bb')
      const taste = ['#f6e27a', '#f3a9bb', '#6b3f28', '#bfe3b0', '#fff6e0', '#e8506a', '#b9d9ee', '#d9a05c']
      for (let k = 0; k < 8; k++) { const x = 16 + k * 32; for (let i = 0; i < 3; i++) ball(g, x + (i - 1) * 7, 168 - (i % 2) * 9, 12, taste[k]) } box(g, 0, 174, 256, 5, '#c3cbd0')
      for (let k = 0; k < 4; k++) { const x = 36 + k * 62; g.fillStyle = '#d9a05c'; g.beginPath(); g.moveTo(x - 17, 78); g.lineTo(x + 17, 78); g.lineTo(x, 138); g.fill(); ball(g, x, 66, 19, taste[(k * 3) % 8]); ball(g, x, 40, 16, taste[(k * 3 + 1) % 8]); dot(g, x, 23, 5, '#c8312b') } void r
    },
    (g, r) => { // bar
      box(g, 0, 170, 256, 86, '#6b4227'); for (let k = 0; k < 5; k++) box(g, 6 + k * 50, 184, 44, 64, '#7d5033'); box(g, 0, 162, 256, 10, '#d8cfc0')
      box(g, 20, 104, 84, 58, '#b9c0c4'); box(g, 20, 104, 84, 14, '#c8372d'); for (const x of [40, 72]) { box(g, x, 134, 16, 6, '#33383c'); box(g, x + 3, 148, 11, 13, '#fff') } for (let k = 0; k < 6; k++) box(g, 24 + k * 13, 94, 10, 10, '#fff')
      for (let k = 0; k < 7; k++) bottle(g, 130 + k * 18, 92, pick(['#2f5d3a', '#7a2f24', '#c99a3a', '#e6dcc0', '#93a8a0'], r), 54); shelf(g, 92); for (let k = 0; k < 4; k++) { box(g, 134 + k * 30, 140, 14, 22, 'rgba(240,210,120,.95)'); box(g, 134 + k * 30, 138, 14, 5, '#fff') }
      for (const x of [60, 180]) { box(g, x - 1, 0, 2, 26, '#222'); g.fillStyle = '#e2a63b'; g.beginPath(); g.moveTo(x - 7, 26); g.lineTo(x + 7, 26); g.lineTo(x + 20, 46); g.lineTo(x - 20, 46); g.fill(); dot(g, x, 47, 9, '#fff3c0', 5) }
    },
    (g, r) => { // glasses
      for (const y of [64, 124, 184, 246]) { shelf(g, y, '#e4eaee'); for (let x = 34; x < 246; x += 62) { const c = pick(['#22252a', '#7a2f24', '#1c4694', '#c99a3a'], r), sun = r() < 0.5; for (const s of [-1, 1]) { dot(g, x + s * 13, y - 14, 12, c, 10); dot(g, x + s * 13, y - 14, 9, sun ? '#3a4a3f' : '#d9eef5', 7) } box(g, x - 4, y - 17, 8, 3, c) } }
    },
    (g, r) => { // screens and phones
      for (const [x, y, w, h, c] of [[10, 18, 142, 88, '#1f6fb0'], [164, 34, 82, 54, '#2f7d4a']] as const) { box(g, x, y, w, h, '#15181b'); const f = g.createLinearGradient(x, y, x + w, y + h); f.addColorStop(0, c); f.addColorStop(1, '#ffd9a0'); g.fillStyle = f; g.fillRect(x + 4, y + 4, w - 8, h - 8); g.fillStyle = 'rgba(20,50,30,.6)'; g.beginPath(); g.moveTo(x + 4, y + h - 4); g.lineTo(x + w * 0.4, y + h * 0.5); g.lineTo(x + w - 4, y + h - 4); g.fill(); box(g, x + w / 2 - 14, y + h, 28, 8, '#15181b') }
      shelf(g, 116, '#dfe4e8'); shelf(g, 180, '#dfe4e8'); shelf(g, 246, '#dfe4e8'); for (let x = 14; x < 240; x += 30) { const c = pick(['#7fe0ff', '#ff9d6a', '#c9a0ff', '#9fe3a0'], r); box(g, x, 142, 18, 36, '#15181b'); box(g, x + 2, 145, 14, 29, c) } for (let k = 0; k < 4; k++) { box(g, 10 + k * 62, 206, 48, 38, ['#fff', '#22252a', '#c8372d', '#e6e9ec'][k]); dot(g, 34 + k * 62, 226, 10, '#8d9498') }
    },
    (g, r) => { // jewels and clocks
      box(g, 0, 0, 256, 256, 'rgba(43,36,64,.55)')
      for (let k = 0; k < 3; k++) { const x = 46 + k * 82; g.fillStyle = '#efe6da'; g.beginPath(); g.moveTo(x - 9, 116); g.lineTo(x + 9, 116); g.quadraticCurveTo(x + 11, 140, x + 32, 150); g.lineTo(x + 22, 208); g.lineTo(x - 22, 208); g.lineTo(x - 32, 150); g.quadraticCurveTo(x - 11, 140, x - 9, 116); g.fill(); for (let i = 0; i < 11; i++) { const a = Math.PI * (0.1 + i * 0.08); dot(g, x + Math.cos(a) * 22, 144 + Math.sin(a) * 28, i === 5 ? 6 : 3.4, k % 2 ? '#fff' : '#e8c364') } dot(g, x, 60, 27, '#e8c364'); dot(g, x, 60, 22, '#fffdf4'); g.strokeStyle = '#222'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 44 + k * 3); g.lineTo(x, 60); g.lineTo(x + 11, 66); g.stroke() }
      shelf(g, 214, '#5a4a80'); for (let x = 16; x < 250; x += 28) { box(g, x, 236, 18, 14, '#7a1f2b'); dot(g, x + 9, 234, 6, '#e8c364'); dot(g, x + 9, 229, 3, pick(['#fff', '#7fe0ff', '#ff6a7a'], r)) }
    },
    (g, r) => { // cheese and wine
      for (let k = 0; k < 4; k++) { const x = 40 + k * 60; box(g, x - 1.5, 0, 3, 22, '#caa'); ball(g, x, 58, 17, '#9c4a35', 38); dot(g, x + 3, 24, 5, '#e6cfa8', 10) }
      shelf(g, 176, '#8a5a38'); for (let k = 0; k < 10; k++) bottle(g, 18 + k * 25, 176, pick(['#3a1420', '#2f4a2c', '#d9c06a', '#5a1a2c'], r), 66)
      shelf(g, 248, '#8a5a38'); for (let k = 0; k < 4; k++) { const x = 34 + k * 62; box(g, x - 25, 220, 50, 26, ['#e8b04a', '#5a4632', '#f0d890', '#c98a3a'][k]); dot(g, x, 220, 25, ['#f3cd74', '#7a6248', '#fbeab4', '#dba55d'][k], 7); g.fillStyle = '#fff3c8'; g.beginPath(); g.moveTo(x, 220); g.lineTo(x + 24, 215); g.lineTo(x + 14, 226); g.fill() }
    },
    (g, r) => { // tapas bar: hams, a blackboard and a counter full of plates
      box(g, 0, 0, 256, 256, '#e9cf9a'); box(g, 0, 0, 256, 14, '#5a3a22')
      for (let k = 0; k < 4; k++) { const x = 28 + k * 30; box(g, x - 1, 10, 2, 18, '#444'); g.save(); g.translate(x, 26); g.rotate(0.12); g.fillStyle = '#7a3020'; g.beginPath(); g.moveTo(-4, 0); g.lineTo(4, 0); g.quadraticCurveTo(24, 46, 5, 74); g.quadraticCurveTo(-20, 62, -4, 0); g.fill(); dot(g, 3, 58, 7, '#c9694f', 11); g.restore() }
      box(g, 156, 24, 88, 84, '#5a3a22'); box(g, 161, 29, 78, 74, '#22302b'); for (let k = 0; k < 6; k++) { box(g, 168, 38 + k * 11, 30 + ((k * 17) % 18), 3, '#f1efe4'); box(g, 224, 38 + k * 11, 9, 3, '#ffd02e') }
      box(g, 0, 178, 256, 78, '#7a2320'); for (let k = 0; k < 8; k++) box(g, 4 + k * 32, 190, 24, 60, '#8f2f2a'); box(g, 0, 170, 256, 10, '#e6dcc8')
      for (let k = 0; k < 5; k++) { const x = 28 + k * 50; dot(g, x, 168, 22, '#fff', 5); for (const s of [-9, 9]) { dot(g, x + s, 161, 9, '#c98a43', 5); dot(g, x + s, 156, 8, '#f6e9b8', 6); g.save(); g.translate(x + s, 151); g.rotate(-0.25); box(g, -8, -1.5, 16, 3.5, k % 2 ? '#8a5a3a' : '#c9d3d8'); g.restore() } }
      for (let k = 0; k < 4; k++) { const x = 176 + k * 20; box(g, x, 126, 13, 34, 'rgba(240,196,84,.95)'); box(g, x, 122, 13, 7, '#fff') } void r
    },
    (g, r) => { // restaurant: laid tables, candles and a pan of rice
      box(g, 0, 0, 256, 256, '#d9b98a'); box(g, 0, 150, 256, 106, '#6e452a')
      box(g, 86, 18, 84, 58, '#5a3a22'); box(g, 92, 24, 72, 46, '#7fb0c8'); dot(g, 128, 74, 46, '#5f8f4a', 14); box(g, 92, 66, 72, 4, '#5a3a22')
      for (const x of [40, 216]) { box(g, x - 1, 0, 2, 30, '#333'); g.fillStyle = '#c8372d'; g.beginPath(); g.moveTo(x - 6, 30); g.lineTo(x + 6, 30); g.lineTo(x + 19, 50); g.lineTo(x - 19, 50); g.fill(); dot(g, x, 51, 9, '#fff3c0', 5) }
      for (const [x, y, w] of [[62, 158, 58], [194, 158, 58], [128, 206, 80]] as const) {
        g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(x - w, y); g.lineTo(x + w, y); g.lineTo(x + w * 0.9, y + 44); g.lineTo(x - w * 0.9, y + 44); g.fill(); dot(g, x, y, w, '#fffdf6', 9)
        for (const s of [-1, 1]) { dot(g, x + s * w * 0.55, y - 1, 13, '#e6e0d2', 4); dot(g, x + s * w * 0.55, y - 2, 9, '#fff', 2.6); box(g, x + s * w * 0.27 - 1, y - 16, 2, 14, '#dfe9ee'); dot(g, x + s * w * 0.27, y - 21, 6, 'rgba(140,30,44,.9)', 7) }
        box(g, x - 2.5, y - 24, 5, 22, '#f4ead0'); dot(g, x, y - 29, 3, '#ffb03a', 5)
      }
      dot(g, 128, 232, 34, '#2a2a2c', 8); dot(g, 128, 230, 30, '#eab03a', 6); for (let k = 0; k < 9; k++) dot(g, 104 + k * 6, 228 + (k % 3) * 2, 2.6, ['#c8312b', '#3f7a34', '#f7d98a'][k % 3]); void r
    },
    (g, r) => { // pizza: the oven and the counter
      box(g, 0, 0, 256, 256, '#efe2c6'); for (let y = 0; y < 6; y++) for (let x = -1; x < 9; x++) box(g, x * 32 + (y % 2) * 16, y * 24, 30, 22, ['#b8583c', '#a94c33', '#c46a4a'][(x + y * 2 + 3) % 3])
      g.fillStyle = '#d8c7a4'; g.beginPath(); g.arc(128, 126, 76, Math.PI, 0); g.fill(); g.fillStyle = '#1f1512'; g.beginPath(); g.arc(128, 126, 58, Math.PI, 0); g.fill()
      for (let k = 0; k < 9; k++) { const x = 86 + k * 10.5, h = 18 + r() * 24; g.fillStyle = k % 2 ? '#ffb03a' : '#e8562a'; g.beginPath(); g.moveTo(x - 8, 126); g.quadraticCurveTo(x - 4, 126 - h * 0.6, x, 126 - h); g.quadraticCurveTo(x + 4, 126 - h * 0.6, x + 8, 126); g.fill() }
      box(g, 0, 126, 256, 10, '#e9dcc0'); box(g, 0, 196, 256, 60, '#2f6b3c'); box(g, 0, 236, 256, 20, '#b3261e'); box(g, 0, 188, 256, 9, '#f4efe0')
      for (let k = 0; k < 4; k++) { const x = 34 + k * 63; dot(g, x, 178, 29, '#c98a43', 13); dot(g, x, 176, 25, k % 2 ? '#e8b84a' : '#d8452c', 10); for (let i = 0; i < 9; i++) { const a = r() * 6.28, q = r(); dot(g, x + Math.cos(a) * q * 21, 176 + Math.sin(a) * q * 7.5, 3.4, ['#fff6da', '#3f7a34', '#8e1f1c'][i % 3], 2.2) } }
    },
    (g, r) => { // fish on ice
      box(g, 0, 0, 256, 256, '#dff0f5'); for (let k = 0; k < 17; k++) for (let y = 0; y < 5; y++) box(g, k * 16, y * 16, 15, 15, (k + y) % 2 ? '#c2dfe9' : '#eef8fb')
      g.fillStyle = '#1f6f94'; for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(14 + k * 29, 84, 14.5, 0, Math.PI); g.fill() }
      const fish = (x: number, y: number, l: number, c: string, belly: string, turn: number) => { g.save(); g.translate(x, y); g.rotate(turn); dot(g, 0, 0, l, c, l * 0.3); dot(g, 2, l * 0.1, l * 0.8, belly, l * 0.16); g.fillStyle = c; g.beginPath(); g.moveTo(-l * 0.85, 0); g.lineTo(-l * 1.35, -l * 0.32); g.lineTo(-l * 1.35, l * 0.32); g.fill(); dot(g, l * 0.68, -l * 0.06, 3.4, '#fff'); dot(g, l * 0.68, -l * 0.06, 1.8, '#111'); g.restore() }
      for (const [y, n] of [[122, 4], [170, 4], [218, 4]] as const) {
        box(g, 0, y - 12, 256, 44, '#f4fbfd'); for (let i = 0; i < 70; i++) box(g, r() * 256, y - 12 + r() * 40, 6, 4, r() < 0.5 ? '#d5ebf2' : '#fff'); box(g, 0, y + 30, 256, 5, '#8fa9b3')
        for (let k = 0; k < n; k++) { const x = 36 + k * 62; if (y === 170) fish(x, y + 8, 25, '#e0705a', '#f8c9b8', -0.12); else if (y === 122) fish(x, y + 8, 26, '#7f97a5', '#e6eef1', 0.1); else for (let i = 0; i < 5; i++) { g.strokeStyle = '#f08a5a'; g.lineWidth = 6; g.beginPath(); g.arc(x - 20 + i * 10, y + 8 + (i % 2) * 7, 7, 0.4, 3.9); g.stroke() } }
      }
      for (const [x, y] of [[66, 134], [190, 182], [128, 230]]) { dot(g, x, y, 8, '#f5d23a'); dot(g, x, y, 5.5, '#fff6b8') }
    },
    (g, r) => { // butcher
      box(g, 0, 0, 256, 256, '#fbf3ea'); for (let k = 0; k < 16; k++) for (let y = 0; y < 2; y++) box(g, k * 16, 224 + y * 16, 16, 16, (k + y) % 2 ? '#b3261e' : '#fff')
      box(g, 0, 16, 256, 5, '#8d9498')
      for (let k = 0; k < 9; k++) { const x = 18 + k * 27.5, c = pick(['#9c3324', '#7a231c', '#b8583c', '#4a1c18'], r); box(g, x - 1, 16, 2, 9, '#666'); if (k % 3 === 2) { g.fillStyle = '#b06a4a'; g.beginPath(); g.moveTo(x - 4, 24); g.lineTo(x + 4, 24); g.quadraticCurveTo(x + 21, 68, x, 98); g.quadraticCurveTo(x - 21, 68, x - 4, 24); g.fill(); dot(g, x, 80, 7, '#e8b09a', 9) } else for (let i = 0; i < 4; i++) dot(g, x, 35 + i * 19, 7.5, c, 9.5) }
      box(g, 0, 122, 256, 102, '#e8eef0'); box(g, 0, 122, 256, 7, '#b9c4c9')
      for (let row = 0; row < 2; row++) for (let k = 0; k < 4; k++) { const x = 34 + k * 63, y = 154 + row * 44; box(g, x - 28, y - 9, 56, 24, '#fff'); if ((row + k) % 3 === 0) for (let i = 0; i < 3; i++) { dot(g, x - 14 + i * 14, y + 1, 11, '#c0392b', 8, 0.4); dot(g, x - 12 + i * 14, y, 5, '#f3c9bd', 3) } else if ((row + k) % 3 === 1) for (let i = 0; i < 5; i++) dot(g, x - 20 + i * 10, y + 2, 4.6, '#b5533a', 10, 0.5); else for (let i = 0; i < 12; i++) dot(g, x - 20 + r() * 40, y - 3 + r() * 11, 6, '#c9574a', 4.5); box(g, x + 14, y - 20, 14, 11, '#ffd02e') }
    },
    (g, r) => { // cakes
      box(g, 0, 0, 256, 256, '#f9e6ee'); for (let k = 0; k < 8; k++) box(g, k * 32, 0, 16, 256, '#f4d6e2')
      const cake = (x: number, y: number, w: number, c: string, top: string) => { box(g, x - 3, y - 14, 6, 14, '#d8d3cc'); dot(g, x, y, w * 0.6, '#d8d3cc', 4); dot(g, x, y - 14, w + 5, '#fff', 6); box(g, x - w, y - 44, w * 2, 28, c); dot(g, x, y - 16, w, c, 6); dot(g, x, y - 44, w, top, 7); box(g, x - w, y - 33, w * 2, 5, '#fff6e6'); for (let i = 0; i < 6; i++) { const X = x - w + 6 + (i * (w * 2 - 12)) / 5; dot(g, X, y - 47 - (i % 2) * 2, 5, '#fff', 4); dot(g, X, y - 51 - (i % 2) * 2, 3.2, '#c8312b') } for (let i = 0; i < 5; i++) dot(g, x - w + 6 + (i * (w * 2 - 12)) / 4, y - 40, 5, top, 8) }
      shelf(g, 96, '#e8c7d4'); cake(48, 96, 28, '#6b3f28', '#4a281a'); cake(128, 96, 34, '#f7dfa8', '#f3a9bb'); cake(208, 96, 28, '#fbeee0', '#e8506a')
      for (const y of [172, 246]) { shelf(g, y, '#e8c7d4'); for (let x = 16; x < 250; x += 28) { const k = Math.floor(r() * 4); if (k === 0) { box(g, x - 10, y - 22, 20, 22, '#d9a05c'); box(g, x - 10, y - 15, 20, 5, '#fff6da'); box(g, x - 10, y - 24, 20, 4, '#6b3f28') } else if (k === 1) { g.fillStyle = '#c98a43'; g.beginPath(); g.moveTo(x - 11, y - 12); g.lineTo(x + 11, y - 12); g.lineTo(x + 7, y); g.lineTo(x - 7, y); g.fill(); dot(g, x, y - 16, 10, '#fff', 8); dot(g, x, y - 26, 4, '#c8312b') } else if (k === 2) { ball(g, x, y - 9, 10, '#e2b06a', 8); dot(g, x, y - 14, 8, '#6b3f28', 4) } else { dot(g, x, y - 8, 11, '#e8b04a', 7); dot(g, x, y - 10, 7, '#c8312b', 4) } } }
    },
    (g, r) => { // bicycles
      box(g, 0, 0, 256, 256, '#e8ecea'); box(g, 0, 214, 256, 42, '#8f7a5e'); for (let k = 0; k < 6; k++) { const x = 24 + k * 42; box(g, x, 10, 4, 20, '#8d9498'); g.strokeStyle = '#2a2d30'; g.lineWidth = 4; g.beginPath(); g.arc(x + 2, 44, 17, 0, 7); g.stroke(); g.strokeStyle = '#aab3b8'; g.lineWidth = 1; for (let i = 0; i < 5; i++) { const a = i * 0.63; g.beginPath(); g.moveTo(x + 2 - Math.cos(a) * 15, 44 - Math.sin(a) * 15); g.lineTo(x + 2 + Math.cos(a) * 15, 44 + Math.sin(a) * 15); g.stroke() } }
      for (const [x, y, c, s] of [[70, 182, '#c8372d', 1], [186, 198, '#1c6f94', 1.06]] as const) {
        const line = (w: number, col: string, ...p: number[]) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x + p[0] * s, y + p[1] * s); for (let i = 2; i < p.length; i += 2) g.lineTo(x + p[i] * s, y + p[i + 1] * s); g.stroke() }
        for (const w of [-34, 34]) { g.strokeStyle = '#202326'; g.lineWidth = 5; g.beginPath(); g.arc(x + w * s, y, 25 * s, 0, 7); g.stroke(); for (let i = 0; i < 6; i++) { const a = i * 0.52; line(0.8, '#9aa4a9', w - Math.cos(a) * 23, -Math.sin(a) * 23, w + Math.cos(a) * 23, Math.sin(a) * 23) } }
        line(5, c, -34, 0, -14, -40, 24, -42, 0, 0, -34, 0); line(5, c, 0, 0, -16, -48); line(5, c, 34, 0, 23, -50); line(4, '#333', 23, -50, 34, -56, 40, -48); line(6, '#222', -26, -50, -8, -50); dot(g, x, y, 6 * s, '#444')
      } void r
    },
    (g, r) => { // sports
      box(g, 0, 0, 256, 256, '#dfe7ec'); shelf(g, 176, '#8d9498'); shelf(g, 248, '#8d9498')
      for (const [x, c, n] of [[44, '#b01e26', '9'], [128, '#f3efe8', '7'], [212, '#1c6f94', '10']] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(x - 16, 22); g.lineTo(x + 16, 22); g.lineTo(x + 38, 40); g.lineTo(x + 28, 58); g.lineTo(x + 21, 52); g.lineTo(x + 21, 104); g.lineTo(x - 21, 104); g.lineTo(x - 21, 52); g.lineTo(x - 28, 58); g.lineTo(x - 38, 40); g.fill(); dot(g, x, 22, 9, '#dfe7ec', 5); g.fillStyle = n === '7' ? '#22252a' : '#fff'; g.font = '700 34px Rubik, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x, 72) }
      for (let k = 0; k < 5; k++) { const x = 28 + k * 50; if (k % 3 === 0) { ball(g, x, 155, 20, '#fff'); for (const [a, b] of [[0, 0], [-13, -8], [12, -10], [-6, 14], [12, 9]]) dot(g, x + a, 155 + b, 4.6, '#22252a') } else if (k % 3 === 1) { ball(g, x, 155, 20, '#d8702a'); g.strokeStyle = '#4a2a18'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 20, 155); g.lineTo(x + 20, 155); g.moveTo(x, 135); g.lineTo(x, 175); g.stroke() } else { g.strokeStyle = '#c8372d'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, 140, 13, 18, 0.2, 0, 7); g.stroke(); box(g, x - 7, 157, 5, 19, '#333'); ball(g, x + 17, 168, 7, '#d7e04a') } }
      for (let x = 10; x < 232; x += 46) { const c = pick(['#e8506a', '#1c4694', '#22252a', '#2f9a6a', '#f2c14e'], r); g.fillStyle = c; g.beginPath(); g.moveTo(x, 222); g.lineTo(x + 13, 222); g.quadraticCurveTo(x + 22, 234, x + 38, 238); g.lineTo(x + 38, 244); g.lineTo(x, 244); g.fill(); box(g, x, 243, 39, 5, '#fff'); box(g, x + 12, 231, 10, 3, '#fff') }
    },
    (g, r) => { // guitars, records and a drum
      box(g, 0, 0, 256, 256, '#e9d3b4'); box(g, 0, 8, 256, 8, '#6b4a32')
      const guitar = (x: number, y: number, c: string, dark_: string) => { box(g, x - 4, y - 96, 8, 78, '#3a2418'); box(g, x - 7, y - 110, 14, 18, '#22140e'); dot(g, x, y - 14, 19, c, 17); dot(g, x, y + 16, 26, c, 23); box(g, x - 15, y - 12, 30, 18, c); dot(g, x, y - 2, 9, dark_); for (const o of [-2, 0, 2]) box(g, x + o - 0.4, y - 96, 0.9, 118, '#f3ead2'); box(g, x - 11, y + 18, 22, 4, dark_) }
      guitar(40, 124, '#c98a43', '#3a2418'); guitar(104, 124, '#8e2f22', '#2a1410'); guitar(168, 124, '#e2b06a', '#4a2f1c'); guitar(228, 124, '#22252a', '#c9a24a')
      shelf(g, 246, '#8a5a38'); dot(g, 54, 240, 40, '#b01e26', 9); box(g, 14, 196, 80, 44, '#c8372d'); dot(g, 54, 196, 40, '#f6efe2', 9); for (let k = 0; k < 5; k++) box(g, 18 + k * 18, 200, 3, 40, '#e8c97a')
      for (let k = 0; k < 4; k++) { const x = 118 + k * 34, c = pick(['#1c4694', '#e2a63b', '#2f7d4a', '#8e2f5f'], r); box(g, x, 200, 32, 44, c); dot(g, x + 16, 222, 12, '#15181b'); dot(g, x + 16, 222, 4, '#f2c14e') }
    },
    (g, r) => { // pets
      box(g, 0, 0, 256, 256, '#dcebc8'); shelf(g, 116, '#a97a4c'); shelf(g, 246, '#a97a4c')
      box(g, 12, 34, 116, 80, '#1f7fa8'); box(g, 12, 34, 116, 10, '#7fd0ea'); box(g, 12, 102, 116, 12, '#e2c98f'); for (const [x, y, c] of [[40, 62, '#ff8a2a'], [86, 78, '#ffd02e'], [62, 90, '#e8506a'], [104, 56, '#ff8a2a']] as const) { dot(g, x, y, 9, c, 5.5); g.fillStyle = c; g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x - 15, y - 6); g.lineTo(x - 15, y + 6); g.fill(); dot(g, x + 5, y - 1, 1.4, '#111') } for (const x of [24, 74, 116]) { g.strokeStyle = '#3f9a4a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, 104); g.quadraticCurveTo(x + 8, 86, x, 68); g.stroke() }
      g.strokeStyle = '#8d7a3a'; g.lineWidth = 2; for (let k = 0; k <= 7; k++) { g.beginPath(); g.moveTo(160 + k * 10, 114); g.lineTo(160 + k * 10, 50); g.quadraticCurveTo(160 + k * 10, 34, 195, 24); g.stroke() } box(g, 156, 108, 78, 6, '#8d7a3a'); dot(g, 194, 82, 10, '#ffd02e', 13); dot(g, 198, 68, 7, '#ffd02e'); box(g, 178, 95, 34, 3, '#8a5a38'); dot(g, 200, 67, 1.6, '#111')
      dot(g, 66, 214, 30, '#b5834f', 32); dot(g, 66, 170, 24, '#b5834f', 21); for (const s of [-1, 1]) { dot(g, 66 + s * 23, 172, 8, '#7a5230', 17, s * 0.2); dot(g, 66 + s * 9, 166, 3.2, '#1c1410'); dot(g, 66 + s * 16, 240, 11, '#b5834f', 6) } dot(g, 66, 178, 12, '#ecd3ad', 9); dot(g, 66, 173, 5, '#1c1410', 3.6); box(g, 46, 190, 40, 6, '#c8372d')
      for (let k = 0; k < 3; k++) { const x = 112 + k * 46, c = pick(['#1c4694', '#c8372d', '#2f7d4a', '#e2a63b'], r); box(g, x, 176, 40, 70, c); box(g, x, 176, 40, 9, 'rgba(255,255,255,.35)'); dot(g, x + 20, 214, 14, '#fff'); for (const s of [-6, 0, 6]) dot(g, x + 20 + s, 208 + Math.abs(s) * 0.4, 2.6, c); dot(g, x + 20, 218, 5, c, 4) }
    },
    (g, r) => { // laundry
      box(g, 0, 0, 256, 256, '#eef6f7'); box(g, 0, 20, 256, 5, '#8d9498')
      for (let k = 0; k < 7; k++) { const x = 24 + k * 35, c = pick(['#fff', '#8fc3dc', '#f3c6cf', '#f2dc8f', '#b7d8b0', '#1c4694'], r); g.strokeStyle = '#8d9498'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 24); g.lineTo(x - 13, 36); g.lineTo(x + 13, 36); g.closePath(); g.stroke(); g.fillStyle = c; g.beginPath(); g.moveTo(x - 13, 34); g.lineTo(x + 13, 34); g.lineTo(x + 16, 100); g.lineTo(x - 16, 100); g.fill(); box(g, x - 0.8, 38, 1.6, 60, 'rgba(0,0,0,.18)'); box(g, x + 9, 36, 5, 62, 'rgba(0,0,0,.08)') }
      for (let k = 0; k < 3; k++) { const x = 6 + k * 83; box(g, x, 132, 78, 114, '#fff'); box(g, x, 132, 78, 20, '#cfdde2'); dot(g, x + 14, 142, 5, '#165a72'); box(g, x + 28, 137, 40, 10, '#8fd0b5'); dot(g, x + 39, 200, 33, '#aab8be'); dot(g, x + 39, 200, 27, '#1f4a5c'); for (let i = 0; i < 9; i++) dot(g, x + 24 + r() * 30, 200 + r() * 18, 7, pick(['#e8506a', '#fff', '#f2c14e', '#7fb6d8'], r), 5); dot(g, x + 31, 188, 9, 'rgba(255,255,255,.35)', 6) } box(g, 0, 246, 256, 10, '#9fb4bb')
    },
    (g, r) => { // painted plates, water jugs and fans
      box(g, 0, 0, 256, 256, '#fbf1da')
      for (let row = 0; row < 2; row++) for (let k = 0; k < 4; k++) { const x = 34 + k * 63, y = 36 + row * 62, c = ['#1c4694', '#2f7d4a', '#c8721f', '#1c6f94'][(k + row) % 4]; dot(g, x, y, 27, '#e8dcc2'); dot(g, x, y, 25, '#fffdf6'); g.strokeStyle = c; g.lineWidth = 3.5; g.beginPath(); g.arc(x, y, 21, 0, 7); g.stroke(); for (let i = 0; i < 6; i++) { const a = i * 1.047; dot(g, x + Math.cos(a) * 10, y + Math.sin(a) * 10, 6, c, 3, a) } dot(g, x, y, 4, '#f2c14e') }
      shelf(g, 190, '#8a5a38'); for (let k = 0; k < 4; k++) { const x = 34 + k * 63, c = k % 2 ? '#c9764a' : '#e9dcc4'; ball(g, x, 170, 19, c, 20); box(g, x - 5, 142, 10, 12, c); g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.arc(x, 146, 11, Math.PI, 0); g.stroke(); g.save(); g.translate(x + 15, 158); g.rotate(0.6); box(g, -3, -13, 6, 14, c); g.restore() }
      shelf(g, 248, '#8a5a38'); for (let k = 0; k < 3; k++) { const x = 44 + k * 84, c = pick(['#c8312b', '#1c4694', '#22252a', '#e2a63b'], r); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? c : '#f7ecd6'; g.beginPath(); g.moveTo(x, 246); g.arc(x, 246, 38, Math.PI + 0.25 + i * 0.293, Math.PI + 0.25 + (i + 1) * 0.293); g.fill() } dot(g, x, 246, 5, '#6b4a32') }
    },
  ]
})()

/** Two pictures for all shops: names one after the other in rows of 8, displays in 7 columns and 4 rows. */
export function shopPictures(low: boolean) {
  const make = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { g: c.getContext('2d')!, t } }
  const size = low ? 256 : 384
  const signs = make(SIDE * size, LINES * size / 8), goods = make(COLS * size, ROWS * size)
  signs.g.scale(size / 512, size / 512)
  goods.g.scale(size / 256, size / 256)
  drawSigns(signs.g)
  WINDOWS.forEach((draw, i) => { const g = goods.g; const x = (i % COLS) * 256, y = Math.floor(i / COLS) * 256; g.save(); g.beginPath(); g.rect(x, y, 256, 256); g.clip(); g.translate(x, y); draw(g, seeded(i + 70)); g.restore() })
  // The letters of the game may still be on their way.
  void Promise.all(['44px "Yeseva One"', '700 44px Rubik', '600 44px Rubik'].map(f => document.fonts?.load(f, 'Ñañú'))).then(() => { drawSigns(signs.g); signs.t.needsUpdate = true }).catch(() => {})
  return { signs: signs.t, goods: goods.t }
}

/** Shader part: which shop, and where its name and its window are on one piece of wall (0 to 1). */
export const SHOP_CODE = `
  float shopLit(float awake) { return min(0.88, awake * 1.4 + 0.22); } // share of the shops with the lights on
  uniform sampler2D shopSigns, shopGoods;
  vec2 shopOf(float sheet, float code) { // kind and one of its names, see shopList.ts
    float id = floor((code - sheet) * 1000.0);
    return vec2(floor(id / ${NAMES}.0), mod(id, ${NAMES}.0));
  }
  vec2 goodsAt(float kind, vec2 at) { return vec2((mod(kind, ${COLS}.0) + at.x) / ${COLS}.0, (${ROWS - 1}.0 - floor(kind / ${COLS}.0) + at.y) / ${ROWS}.0); }
  vec2 signAt(vec2 shop, vec2 at) { float n = shop.x * ${NAMES}.0 + shop.y; return vec2((mod(n, ${SIDE}.0) + at.x) / ${SIDE}.0, (${LINES - 1}.0 - floor(n / ${SIDE}.0) + at.y) / ${LINES}.0); }
  vec4 plateOf(float sheet) { return sheet == 8.0 ? vec4(0.07, 0.803, 0.93, 0.932) : sheet == 9.0 ? vec4(0.023, 0.797, 0.977, 0.93) : vec4(0.02, 0.805, 0.98, 0.932); }
  vec4 paneOf(float sheet) { return sheet == 8.0 ? vec4(0.1, 0.133, 0.617, 0.72) : sheet == 9.0 ? vec4(0.04, 0.094, 0.625, 0.766) : vec4(0.516, 0.234, 0.953, 0.742); }`
