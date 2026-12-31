import { seeded, type Building } from './city'
import { arcade, hallOf } from './condomina'
import { lookOf } from './granvia'

export type Shop = [plate: string, letters: string, names: string[]]
/** Kinds of shops with their colours and invented names. The order is also the order of the displays in shops.ts. */
export const SHOPS: Shop[] = [
  ['#5b3219', '#ffe6b0', ['Panadería La Espiga', 'Horno del Sol', 'Pan y Miel', 'Horno Amapola', 'La Tahona Vieja', 'Pan de Trigo', 'Horno La Aurora', 'Migas y Corteza', 'La Hogaza', 'Pan Candeal', 'El Obrador', 'Masa y Miga']],
  ['#1f6b3a', '#fff3c4', ['Frutas La Acequia', 'El Limonero', 'Frutería Amparo', 'Huerta Fresca', 'La Granada', 'Frutas Perico', 'El Bancal', 'Frutería Nori', 'La Calabaza', 'Frutas Celia', 'El Níspero', 'Verde Huerta']],
  ['#f3efe8', '#26262b', ['Modas Carmela', 'Azul y Sal', 'La Percha', 'Tela Marinera', 'Lino y Luna', 'El Armario', 'Moda Violeta', 'Hilo Fino', 'El Ropero', 'Modas Irene', 'Botón y Seda', 'La Costura']],
  ['#7a1f2b', '#fbeee0', ['Zapatos Nilo', 'El Cordón', 'Paso a Paso', 'Calzados Vega', 'La Suela', 'Zapatería Rubí', 'Tacón y Punta', 'Buen Pie', 'Zapatillas Pin', 'El Tacón', 'Calzados Mora', 'La Alpargata']],
  ['#1c4694', '#ffffff', ['Papel y Tinta', 'El Cuento', 'Librería Alba', 'La Página', 'Punto y Aparte', 'Librería Faro', 'Tinta China', 'El Marcapáginas', 'El Tintero', 'Librería Quijote', 'Letra Pequeña', 'Hoja en Blanco']],
  ['#f6faf7', '#12894a', ['Farmacia', 'Farmacia del Río', 'Farmacia La Palmera', 'Farmacia Central', 'Farmacia Norte', 'Farmacia del Sol', 'Farmacia Moreras', 'Farmacia 24 h', 'Farmacia del Barrio', 'Farmacia La Rosa', 'Farmacia El Olmo', 'Farmacia Luz']],
  ['#e9d7e4', '#6b2752', ['Flores Azahar', 'La Maceta', 'Jazmín', 'Flores Nieves', 'El Geranio', 'Pétalos', 'Floristería Lila', 'Verde Vivo', 'La Margarita', 'Floristería Iris', 'El Clavel', 'Buganvilla']],
  ['#22252a', '#f2c14e', ['Peluquería Rizos', 'Corte y Color', 'Barbería Lino', 'Las Tijeras', 'El Flequillo', 'Barbería Navaja', 'Salón Melena', 'A Tu Aire', 'Rulos y Risas', 'Barbería Bigote', 'El Peine', 'Peluquería Alma']],
  ['#c9402b', '#ffffff', ['Ferretería Tuerca', 'Mil Tornillos', 'La Llave', 'Ferretería Sur', 'El Martillo', 'Pinturas Iris', 'La Bombilla', 'Todo Hogar', 'La Escalera', 'Ferretería Norte', 'El Taladro', 'Brocha Gorda']],
  ['#ffd02e', '#b3262e', ['Juguetes Trompo', 'La Peonza', 'Cometa Azul', 'El Trenecito', 'El Osito', 'La Canica', 'Juguetes Pipo', 'Caja Mágica', 'La Marioneta', 'El Caballito', 'Juguetes Tris', 'Peluches Bimba']],
  ['#f7d3dc', '#9b2f52', ['Heladería Polo', 'Helados Limón', 'La Cuchara', 'Frío Frío', 'Helados Nube', 'El Cucurucho', 'Copo de Nieve', 'La Horchata', 'Dos Bolas', 'La Fresa Helada', 'Barquillo', 'Helados Brisa']],
  ['#7c4a22', '#ffe9c0', ['Café Azahar', 'Cafetería Luna', 'Café del Puente', 'El Cortado', 'Café Palmera', 'La Tacita', 'Cafetería Marisol', 'Buenos Días', 'Café Sirena', 'El Azucarillo', 'Café Con Alma', 'La Media Mañana']],
  ['#e6eef3', '#1d4e79', ['Óptica Lince', 'Buena Vista', 'Óptica Mira', 'Gafas y Sol', 'Óptica Claro', 'El Monóculo', 'Ojo de Buey', 'Óptica Nítida', 'Óptica Prisma', 'La Lupa', 'Vista Alegre', 'Óptica Iris']],
  ['#10323f', '#7fe0ff', ['Móviles y Más', 'El Enchufe', 'La Pantalla', 'Radio Luz', 'Punto Móvil', 'Cable y Clic', 'Electro Vega', 'Byte a Byte', 'El Altavoz', 'Telefonía Sol', 'Todo Pilas', 'La Antena']],
  ['#2b2440', '#e7cf9a', ['Joyería Perla', 'Relojes Tictac', 'El Quilate', 'Joyas Nácar', 'La Esmeralda', 'Relojería Cuco', 'Joyería Ámbar', 'Plata Fina', 'El Anillo', 'La Turquesa', 'Tic y Tac', 'Joyería Coral']],
  ['#4a2331', '#f3dcae', ['Quesos y Vinos', 'La Bodega', 'La Despensa', 'Ultramarinos Rosa', 'El Tonel', 'Vinos La Parra', 'Colmado Julia', 'La Quesera', 'La Alacena', 'El Corcho', 'Sabores Viejos', 'Vinos del Sur']],
  ['#8f2320', '#ffe2a0', ['Bar La Marinera', 'Bar Paparajote', 'Taberna El Olivo', 'Bar El Zagal', 'La Tapería', 'Bar Los Arcos', 'Taberna Quisquilla', 'Bar Perejil', 'Bar El Puerto', 'La Aceituna', 'Taberna Cuatro Gatos', 'Bar Zarangollo']],
  ['#24382f', '#f0dca6', ['Casa Fermina', 'Mesón La Noria', 'Restaurante Acequia', 'Arrocería Azafrán', 'El Caldero', 'Asador La Brasa', 'Casa Matías', 'La Cuchara de Palo', 'Casa Encarna', 'El Arroz', 'Mesón Los Olmos', 'La Olla Alegre']],
  ['#f4efe0', '#b3261e', ['Pizzería Vesubio', 'Pizza y Pasta', 'La Masa Madre', 'Trattoria Nonna', 'Horno Napolitano', 'Pizzería Tomate', 'Pizzería Albahaca', 'La Porción', 'La Mozzarella', 'Pizzería Orégano', 'Pizza Redonda', 'Fuego de Leña']],
  ['#0f5a78', '#eafaff', ['Pescadería La Lonja', 'Pescados Mar Menor', 'El Boquerón', 'Pescadería Ancla', 'La Gamba', 'Mariscos Ola', 'El Salmonete', 'Pescados Salinas', 'La Sardina', 'Pescadería Nemesio', 'El Pulpo', 'La Caracola']],
  ['#fff4ec', '#a3242b', ['Carnicería El Chato', 'La Longaniza', 'Carnes La Dehesa', 'Embutidos Blas', 'Carnicería Rosario', 'El Jamón', 'La Morcilla', 'Carnicería Marcial', 'La Chuleta', 'Carnes Paquita', 'El Solomillo', 'La Sobrasada']],
  ['#f3e3f0', '#7b3b1e', ['Confitería Canela', 'Dulce Nombre', 'Pastelería Merengue', 'El Suspiro', 'La Milhojas', 'Bombones Cacao', 'Pastelería Nata', 'Azúcar y Clavo', 'El Hojaldre', 'Tartas Rosita', 'La Magdalena', 'El Bizcocho']],
  ['#e8c93a', '#1c2a30', ['Bicis La Cadena', 'Dos Ruedas', 'El Pedal', 'Ciclos Malecón', 'Taller El Radio', 'Bicis Viento', 'Pedaladas', 'El Sillín', 'La Rueda', 'Bici y Café', 'El Manillar', 'Ciclos Pepa']],
  ['#16324f', '#ffb03a', ['Deportes Meta', 'El Balón', 'Deportes Cumbre', 'Tiro Libre', 'La Raqueta', 'La Mochila', 'Punto de Salida', 'Deportes Marea', 'El Silbato', 'Deportes Ras', 'La Zancada', 'Deportes Nieve']],
  ['#3a1f3f', '#ffd9f0', ['Música Compás', 'La Púa', 'Guitarras Duende', 'Discos Vinilo', 'El Acorde', 'Do Re Mi', 'Casa Arpegio', 'La Pandereta', 'El Metrónomo', 'La Corchea', 'Teclas y Cuerdas', 'El Tamboril']],
  ['#5f8f3a', '#fffbe0', ['Mascotas Toby', 'El Hueso', 'Patas y Colas', 'La Pecera', 'Gato Feliz', 'Mascotas Lupa', 'Huellas', 'El Canario', 'El Ladrido', 'La Madriguera', 'Mascotas Coco', 'Pelo y Pluma']],
  ['#d8eef2', '#165a72', ['Lavandería Burbuja', 'Tintorería Blanca', 'La Plancha', 'Arreglos Dedal', 'El Ojal', 'Lavandería Espuma', 'Sastrería Hilván', 'Limpio y Seco', 'La Colada', 'Costuras Mari', 'El Alfiler', 'Lavandería Jabón']],
  ['#1f5f8b', '#fff1cf', ['Regalos Sardina', 'Cerámica Barro', 'Recuerdos de Murcia', 'El Botijo', 'Artesanía Esparto', 'La Postal', 'Abanicos Brisa', 'El Azulejo', 'El Souvenir', 'Barro y Color', 'La Guitarrita', 'El Farolillo']],
]
export const KINDS = SHOPS.length, NAMES = 12
const CAFE = 11, TAPAS = 16, RESTAURANT = 17, PIZZA = 18
/** Ground floors in turn: awning, glass, front door, café, glass, garage, awning, front door. The numbers are layers of the wall textures. */
export const FRONTS = [8, 9, 10, 11, 9, 12, 8, 10]
/** Where the door is drawn, as a share of the width of the shop from the left. See textures.ts. */
export const doorOf = (front: number) => ({ 8: 0.8, 9: 0.82, 10: 0.7, 11: 0.25 })[front] ?? 0.5
/** On Gran Vía there are shops all along, mostly with large windows. */
const MAIN = [9, 9, 8, 9, 11, 9]
/** In the village below Monteagudo most ground floors are homes: front doors and garages. */
const VILLAGE = [10, 12, 10, 9, 10, 10, 12, 10, 8, 10, 10]
export const frontOf = (b: Pick<Building, 's' | 'r'>, i: number) => (lookOf(b) ? MAIN[(b.s + i) % MAIN.length] : b.r[0][0] > 2150 && b.r[0][1] < -3400 ? VILLAGE[(b.s + i) % VILLAGE.length] : FRONTS[(b.s + i) % FRONTS.length])
export const kindOf = (id: number) => Math.floor(id / NAMES)
export const nameOf = (id: number) => SHOPS[kindOf(id)][2][id % NAMES]
/** Places with tables outside. Ice cream and cakes only where the wall is made for a café. */
export const hasTables = (kind: number, front: number) => kind === CAFE || kind === TAPAS || kind === RESTAURANT || kind === PIZZA || (front === 11 && (kind === 10 || kind === 21))
/** Pieces of one ground floor, or 0 for a wall without shops. */
export const unitsOf = (b: Building, i: number, open: number, len: number) => {
  if (open !== -1 || (b.s < 0 && b.s !== -3)) return 0
  const hall = b.s === -3 && hallOf(b)
  if (hall && hall !== 'thader') return hall === 'mall' && arcade(b, i) ? Math.round(len / 5) : 0
  if (b.s === -3) return len > 6 ? Math.max(1, Math.round(len / 5)) : 0
  if (lookOf(b)?.temple) return 0
  const front = frontOf(b, i)
  return len < 2 || front === 10 || front === 12 ? 0 : Math.max(1, Math.round(len / 4.4))
}

type Weights = [kind: number, weight: number][]
const STREET: Weights = SHOPS.map((_, k) => [k, k === CAFE || k === PIZZA ? 0.6 : k === TAPAS || k === RESTAURANT ? 0.9 : 1])
const TABLES = new Map([[TAPAS, 1.2], [CAFE, 1], [RESTAURANT, 1.1], [PIZZA, 0.7], [10, 0.6], [21, 0.6], [0, 0.4]])
const TERRACE: Weights = SHOPS.map((_, k) => [k, TABLES.get(k) ?? 0.12])
const HALLS: Weights = SHOPS.map((_, k) => [k, [2, 3, 8, 9, 13, 22, 23, 25, 27].includes(k) ? 1 : 0.4])
const CELL = 60, NEAR = 180, FAR = NEAR * NEAR
/** Squares with many bars in real life. */
export const LIVELY = ['Plaza de las Flores', 'Catedral de Murcia', 'Teatro Romea', 'Centro de Arte Palacio Almudí', 'Iglesia de San Juan Bautista', 'Iglesia de Santa Catalina', 'Arco de Santo Domingo']

/**
 * Gives every shop front its shop, so that the same kind is not next door and the same name is far away.
 * lively: squares that are known for their bars. fixed: shops of the houses in oldtown.ts. The result stands in `shops` of each building: one list per wall, one number per shop (kind times NAMES plus name).
 */
export function assignShops(buildings: Building[], lively: { x: number; z: number }[] = [], fixed: readonly (readonly [x: number, z: number, id: number, ...rest: number[]])[] = []) {
  const cells = new Map<number, number[]>(), byKind = new Float64Array(KINDS), byName = new Float64Array(KINDS * NAMES)
  const cell = (x: number, z: number) => (Math.floor(x / CELL) + 2048) * 4096 + Math.floor(z / CELL) + 2048
  for (const [x, z, id] of fixed) { const key = cell(x, z), l = cells.get(key); if (l) l.push(x, z, id); else cells.set(key, [x, z, id]) } // shops that have their place already
  for (const b of buildings) {
    if (b.s < 0 && b.s !== -3) continue
    let e = 0, lists: (number[] | null)[] | undefined
    const r = seeded(Math.round(b.r[0][0] * 100) * 7919 + Math.round(b.r[0][1] * 100)) // every house has its own dice, so a change somewhere else leaves its shops alone
    for (const q of b.r) for (let i = 0; i < q.length; i += 2) {
      const edge = e++, j = (i + 2) % q.length, len = Math.hypot(q[j] - q[i], q[j + 1] - q[i + 1]), units = unitsOf(b, i, b.e[edge], len)
      if (!units) continue
      const front = b.s === -3 ? 9 : frontOf(b, i), choice = b.s === -3 ? HALLS : front === 11 ? TERRACE : STREET, ids: number[] = []
      for (let k = 0; k < units; k++) {
        const x = q[i] + ((q[j] - q[i]) * (k + 0.5)) / units, z = q[i + 1] + ((q[j + 1] - q[i + 1]) * (k + 0.5)) / units, busy = lively.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < 85 * 85)
        byKind.fill(FAR); byName.fill(FAR) // squares of the distances
        for (let u = -3; u <= 3; u++) for (let v = -3; v <= 3; v++) {
          const l = cells.get(cell(x + u * CELL, z + v * CELL))
          if (l) for (let n = 0; n < l.length; n += 3) { const dx = l[n] - x, dz = l[n + 1] - z, d = dx * dx + dz * dz, id = l[n + 2]; if (d < byName[id]) { byName[id] = d; const c = Math.floor(id / NAMES); if (d < byKind[c]) byKind[c] = d } }
        }
        let id = 0, top = -1
        for (const [c, weight] of choice) {
          const bar = c === CAFE || c === TAPAS || c === RESTAURANT, d = Math.min(1, (Math.sqrt(byKind[c]) * (bar ? (busy ? 4 : 1.3) : 1)) / NEAR)
          let name = 0, away = -1
          for (let n = 0; n < NAMES; n++) { const o = byName[c * NAMES + n] * (0.9 + r() * 0.1); if (o > away) { away = o; name = n } }
          const score = d * Math.sqrt(d) * (away / FAR) * weight * (busy && bar ? 2.2 : 1) * (0.7 + r() * 0.6)
          if (score > top) { top = score; id = c * NAMES + name }
        }
        ids.push(id)
        const key = cell(x, z), l = cells.get(key)
        if (l) l.push(x, z, id); else cells.set(key, [x, z, id])
      }
      lists ??= new Array<number[] | null>(b.e.length).fill(null)
      lists[edge] = ids
    }
    if (lists) b.shops = lists
  }
}
