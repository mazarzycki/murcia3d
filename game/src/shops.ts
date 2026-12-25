import * as THREE from 'three'
import { seeded } from './city'

/** Kinds of shops with their colours and invented names. The order is also the order of the displays below. */
const SHOPS: [plate: string, letters: string, names: [string, string, string, string]][] = [
  ['#5b3219', '#ffe6b0', ['Panadería La Espiga', 'Horno del Sol', 'Pan y Miel', 'Horno Amapola']],
  ['#1f6b3a', '#fff3c4', ['Frutas La Acequia', 'El Limonero', 'Frutería Amparo', 'Huerta Fresca']],
  ['#f3efe8', '#26262b', ['Modas Carmela', 'Azul y Sal', 'La Percha', 'Tela Marinera']],
  ['#7a1f2b', '#fbeee0', ['Zapatos Nilo', 'El Cordón', 'Paso a Paso', 'Calzados Vega']],
  ['#1c4694', '#ffffff', ['Papel y Tinta', 'El Cuento', 'Librería Alba', 'La Página']],
  ['#f6faf7', '#12894a', ['Farmacia', 'Farmacia', 'Farmacia', 'Farmacia']],
  ['#e9d7e4', '#6b2752', ['Flores Azahar', 'La Maceta', 'Jazmín', 'Flores Nieves']],
  ['#22252a', '#f2c14e', ['Peluquería Rizos', 'Corte y Color', 'Barbería Lino', 'Las Tijeras']],
  ['#c9402b', '#ffffff', ['Ferretería Tuerca', 'Mil Tornillos', 'La Llave', 'Ferretería Sur']],
  ['#ffd02e', '#b3262e', ['Juguetes Trompo', 'La Peonza', 'Cometa Azul', 'El Trenecito']],
  ['#f7d3dc', '#9b2f52', ['Heladería Polo', 'Helados Limón', 'La Cuchara', 'Frío Frío']],
  ['#7c2f22', '#ffe2a0', ['Café Azahar', 'Bar La Marinera', 'Cafetería Luna', 'Bar Paparajote']],
  ['#e6eef3', '#1d4e79', ['Óptica Lince', 'Buena Vista', 'Óptica Mira', 'Gafas y Sol']],
  ['#10323f', '#7fe0ff', ['Móviles y Más', 'El Enchufe', 'La Pantalla', 'Radio Luz']],
  ['#2b2440', '#e7cf9a', ['Joyería Perla', 'Relojes Tictac', 'El Quilate', 'Joyas Nácar']],
  ['#4a2331', '#f3dcae', ['Quesos y Vinos', 'La Bodega', 'La Despensa', 'Ultramarinos Rosa']],
]
/** Ground floors in turn: awning, glass, front door, café, glass, garage, awning, front door. The numbers are layers of the wall textures. */
export const FRONTS = [8, 9, 10, 11, 9, 12, 8, 10]
/** Which shop is behind this piece of wall. The shader below counts in the same way. */
export const shopKind = (cafe: boolean, code: number, unit: number) => (cafe ? [11, 11, 10, 0][(code + unit) % 4] : (code * 3 + unit * 5) % 16)

type G = CanvasRenderingContext2D
const FONTS = ['"Yeseva One", Georgia, serif', '700 Rubik, Arial, sans-serif', 'italic Georgia, serif', '600 Rubik, Arial, sans-serif']
function drawSigns(g: G) {
  SHOPS.forEach(([plate, ink, names], row) => names.forEach((name, col) => {
    const x = col * 512, y = row * 64, f = FONTS[(row + col * 3) % 4], [style, face] = f.startsWith('"') ? ['', f] : [f.slice(0, f.indexOf(' ') + 1), f.slice(f.indexOf(' ') + 1)]
    g.fillStyle = plate; g.fillRect(x, y, 512, 64)
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x, y, 512, 4)
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, y + 59, 512, 5)
    g.fillStyle = ink
    g.textAlign = 'center'; g.textBaseline = 'middle'
    g.font = `${style}${col % 2 ? 40 : 44}px ${face}`
    g.fillText(col === 1 && row % 3 === 0 ? name.toUpperCase() : name, x + 256, y + 33, 470)
    if (row === 5) for (const o of [46, 466]) { g.fillStyle = '#12a052'; g.fillRect(x + o - 7, y + 12, 14, 40); g.fillRect(x + o - 20, y + 25, 40, 14) } // the green cross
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
  ]
})()

/** Two pictures for all shops: names in 4 columns and 16 rows, displays in 4 columns and 4 rows. */
export function shopPictures() {
  const make = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { g: c.getContext('2d')!, t } }
  const signs = make(2048, 1024), goods = make(2048, 2048)
  drawSigns(signs.g)
  WINDOWS.forEach((draw, i) => { const g = goods.g; g.save(); g.scale(2, 2); g.beginPath(); g.rect((i % 4) * 256, (i >> 2) * 256, 256, 256); g.clip(); g.translate((i % 4) * 256, (i >> 2) * 256); draw(g, seeded(i + 70)); g.restore() })
  // The letters of the game may still be on their way.
  void Promise.all(['44px "Yeseva One"', '700 44px Rubik', '600 44px Rubik'].map(f => document.fonts?.load(f, 'Ñañú'))).then(() => { drawSigns(signs.g); signs.t.needsUpdate = true }).catch(() => {})
  return { signs: signs.t, goods: goods.t }
}

/** Shader part: which shop, and where its name and its window are on one piece of wall (0 to 1). */
export const SHOP_CODE = `
  float shopLit(float awake) { return min(0.88, awake * 1.4 + 0.22); } // share of the shops with the lights on
  uniform sampler2D shopSigns, shopGoods;
  vec2 shopOf(float sheet, float code, float unit) { // kind and one of its four names
    float k = mod(code * 3.0 + unit * 5.0, 16.0), n = mod(code + unit * 3.0, 4.0);
    if (sheet == 11.0) { float c = mod(code + unit, 4.0); k = c < 1.5 ? 11.0 : c < 2.5 ? 10.0 : 0.0; }
    return vec2(k, n);
  }
  vec4 plateOf(float sheet) { return sheet == 8.0 ? vec4(0.07, 0.803, 0.93, 0.932) : sheet == 9.0 ? vec4(0.023, 0.797, 0.977, 0.93) : vec4(0.02, 0.805, 0.98, 0.932); }
  vec4 paneOf(float sheet) { return sheet == 8.0 ? vec4(0.1, 0.133, 0.617, 0.72) : sheet == 9.0 ? vec4(0.04, 0.094, 0.625, 0.766) : vec4(0.516, 0.234, 0.953, 0.742); }`
