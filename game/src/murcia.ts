import type { City, Place } from './city'
import type { Vec } from './collision'
import type { Navigation } from './navigation'

/** Postcards for the album. The facts come from tourist offices, universities and the places themselves. */
const CARDS: [find: string, title: string, fact: string][] = [
  ['Catedral de Murcia', 'Cathedral', 'Its bell tower stands 93 metres tall. Among Spanish cathedrals, only the Giralda in Seville is higher.'],
  ['Real Casino de Murcia', 'Real Casino', 'A social club founded in 1847. More than 20,000 sheets of gold leaf decorate its Arab patio.'],
  ['Teatro Romea', 'Teatro Romea', 'Opened in 1862 and burned twice, in 1877 and 1899. It is said that one seat is always left empty, to be on the safe side.'],
  ['Puente Viejo', 'Puente Viejo', 'The oldest bridge in the city, finished in 1742. It is also called Puente de los Peligros, after the Virgin in its small shrine.'],
  ['Puente Nuevo', 'Puente Nuevo', 'An iron bridge that looks made for trains. It opened in 1903 as the second bridge over the Segura.'],
  ['Mercado de Verónicas', 'Mercado de Verónicas', 'The covered market from the early 20th century, where the vegetables of the huerta and the fish of the coast meet.'],
  ['Centro de Arte Palacio Almudí', 'Palacio Almudí', 'Once the public grain store of the city. Today its hall of columns holds exhibitions.'],
  ['Plaza de las Flores', 'Plaza de las Flores', 'Butchers worked here from the Middle Ages, then flower sellers. Now it is one of the best squares for tapas.'],
  ['Jardín de Floridablanca', 'Jardín de Floridablanca', 'One of the first public gardens in Spain. It is named after José Moñino, Count of Floridablanca, born in Murcia.'],
  ['Monasterio de Santa Clara la Real', 'Santa Clara la Real', 'Nuns moved in in 1365. Beneath it are the remains of a 13th-century Arab palace, the Alcázar Seguir.'],
  ['Museo los Molinos del Río', 'Molinos del Río', 'Old watermills beside Puente Viejo that ground grain with the power of the Segura. Now a museum.'],
  ['Museo Ramón Gaya', 'Museo Ramón Gaya', 'Dedicated to the painter Ramón Gaya, who was born in Murcia in 1910.'],
  ['Palacio Episcopal de Murcia', 'Palacio Episcopal', 'The bishop’s palace from the 18th century, facing the Cathedral across Plaza del Cardenal Belluga.'],
  ['La Condomina', 'La Condomina', 'Real Murcia played here from 1924 to 2006. Today the club plays at Nueva Condomina, in the north of the city, and UCAM Murcia uses the old ground.'],
  ['Nueva Condomina', 'Nueva Condomina', 'The home of Real Murcia since October 2006, with more than 31,000 seats. The official name is Estadio Enrique Roca. The matches in this game are invented.'],
  ['Plaza Circular', 'Plaza Circular', 'People call this big roundabout La Redonda. The red letters beside the fountain are three metres tall.'],
  ['Muralla de Santa Eulalia', 'Muralla de Santa Eulalia', 'A preserved piece of the wall that protected medieval Murcia.'],
]
export interface Dish { id: string; name: string; price: number; about: string }
export const DISHES: Dish[] = [
  { id: 'marinera', name: 'Marinera', price: 3, about: 'Russian salad on a crunchy bread ring, with an anchovy on top. With a boquerón instead it is a marinero.' },
  { id: 'pastel', name: 'Pastel de carne', price: 3.5, about: 'Puff pastry filled with meat, egg and spices.' },
  { id: 'zarangollo', name: 'Zarangollo', price: 5, about: 'Scrambled egg with courgette and onion.' },
  { id: 'michirones', name: 'Michirones', price: 4.5, about: 'Dried broad beans stewed with chorizo and ham.' },
  { id: 'paparajote', name: 'Paparajote', price: 2.5, about: 'A lemon leaf fried in batter with sugar and cinnamon. Do not eat the leaf!' },
]
export interface Card extends Vec { id: string; fact: string }
export interface Spot extends Vec { name: string; kind: 'garage' | 'food' | 'delivery' | 'race'; id?: string }

/** Finds a place to stand at each sight, on the footpath closest to it. */
export function cards(city: City, net: Navigation): Card[] {
  const result: Card[] = []
  for (const [find, id, fact] of CARDS) {
    let at: Vec | undefined = city.places.find(p => p.n === find)
    if (!at) { // bridges are only known as streets
      const r = city.roads.find(o => o.n === find)
      if (r) { const i = Math.floor(r.p.length / 4) * 2; at = { x: r.p[i], z: r.p[i + 1] } }
    }
    if (!at) continue
    const s = id === 'Cathedral' ? { x: city.spawn[0] + 22, z: city.spawn[1] - 2 } : net.spot(at, false)
    result.push({ id, fact, x: s.x, z: s.z })
  }
  return result
}

/** Bars at real food squares, garages at invented spots by the road. */
export function spots(city: City, net: Navigation): Spot[] {
  const list: Spot[] = []
  for (const [find, name] of [['Plaza de las Flores', 'Tapas, Plaza de las Flores'], ['Mercado de Verónicas', 'Bar at Verónicas'], ['Catedral de Murcia', 'Terrace by the Cathedral'], ['Plaza de Abastos El Carmen', 'Bar at El Carmen market'], ['Plaza Mayor', 'Tapas, Plaza Mayor']]) {
    const p = city.places.find(o => o.n === find)
    if (p) { const s = find.startsWith('Catedral') ? { x: city.spawn[0] - 12, z: city.spawn[1] + 3 } : net.spot(p, false); list.push({ name, kind: 'food', x: s.x, z: s.z }) }
  }
  // Orders are loaded at the kerb closest to the real kitchens.
  for (const find of ['Mercado de Verónicas', 'Plaza de las Flores', 'Plaza de Abastos El Carmen', 'Plaza Mayor']) {
    const p = city.places.find(o => o.n === find)
    if (!p) continue
    const s = net.spot(p, true), o = Math.max(0, s.w / 2 - 1.2)
    const at = { x: s.x - Math.cos(s.heading) * o, z: s.z + Math.sin(s.heading) * o }
    if (!list.some(q => q.kind === 'delivery' && Math.hypot(q.x - at.x, q.z - at.z) < 60)) list.push({ name: `Delivery, ${find}`, kind: 'delivery', ...at })
  }
  for (const [name, x, z] of [['Garage Norte', 150, -240], ['Garage del Carmen', -190, 330]] as const) {
    const s = net.spot({ x, z }, true), o = s.w / 2 - 1.2
    list.push({ name, kind: 'garage', x: s.x - Math.cos(s.heading) * Math.max(0, o), z: s.z + Math.sin(s.heading) * Math.max(0, o) })
  }
  return list
}
export const asPlaces = (s: Spot[]): Place[] => s.map(p => ({ n: p.name, x: Math.round(p.x), z: Math.round(p.z), k: p.kind === 'food' ? 2 : 1, shop: true }))
/** The city hangs its Christmas lights from December until Epiphany. */
export const isChristmas = (d: Date) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6)
