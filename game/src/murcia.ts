import type { City, Place } from './city'
import type { Vec } from './collision'
import type { Navigation } from './navigation'

/** Postcards for the album. Every fact has a source in FACTS.md; add one there before you change a text here. */
const CARDS: [find: string, title: string, fact: string][] = [
  ['Catedral de Murcia', 'Cathedral', 'Its bell tower is about 93 metres tall, or 98 with the weather vane. It is known as the second tallest cathedral tower in Spain, after the Giralda in Seville.'],
  ['Real Casino de Murcia', 'Real Casino', 'A social club founded in 1847. More than 20,000 sheets of gold leaf decorate its Arab patio.'],
  ['Teatro Romea', 'Teatro Romea', 'Opened in 1862 and burned twice, in 1877 and 1899. It is said that one seat is always left empty, to be on the safe side.'],
  ['Puente Viejo', 'Puente Viejo', 'The oldest bridge in the city, finished in 1742. It is also called Puente de los Peligros, after the Virgin in its small shrine.'],
  ['Puente Nuevo', 'Puente Nuevo', 'An iron bridge finished in 1903, also called Puente de Hierro. In spite of its name, it is the second oldest bridge in the city.'],
  ['Mercado de Verónicas', 'Mercado de Verónicas', 'A market hall by the architect Pedro Cerdán, finished in 1916. The vegetables of the huerta and the fish of the coast meet here.'],
  ['Centro de Arte Palacio Almudí', 'Palacio Almudí', 'Once the public grain store of the city. The relief of 1575 on its front shows the Matron of Murcia with her children. Today its hall of columns holds exhibitions.'],
  ['Plaza de las Flores', 'Plaza de las Flores', 'Butchers had their stalls here from the Middle Ages, and later flower sellers. The square got its name in 1968, and the bronze flower girl came in 2011. Now it is a favourite place for tapas.'],
  ['Jardín de Floridablanca', 'Jardín de Floridablanca', 'It is thought to be one of the first public gardens in Spain. It honours José Moñino, Count of Floridablanca, a statesman from Murcia.'],
  ['Monasterio de Santa Clara la Real', 'Santa Clara la Real', 'A convent since 1365. It was built on a 13th-century Islamic palace, the Alcázar Seguir, and part of it is now a museum.'],
  ['Museo los Molinos del Río', 'Molinos del Río', 'Old watermills beside Puente Viejo that ground grain with the power of the Segura. Now a museum.'],
  ['Museo Ramón Gaya', 'Museo Ramón Gaya', 'Dedicated to the painter Ramón Gaya, who was born in Murcia in 1910.'],
  ['Palacio Episcopal de Murcia', 'Palacio Episcopal', 'The bishop’s palace from the 18th century, facing the Cathedral across Plaza del Cardenal Belluga.'],
  ['La Condomina', 'La Condomina', 'Real Murcia played here from 1924 to 2006. Today the club plays at Nueva Condomina, in the north of the city, and UCAM Murcia uses the old ground.'],
  ['Plaza de Toros', 'Plaza de Toros', 'The bullring by the architect Justo Millán opened on 6 September 1887. No other in Spain had more seats at that time. Today concerts take place here too.'],
  ['Nueva Condomina', 'Nueva Condomina', 'The home of Real Murcia, opened in October 2006, with about 32,000 seats. Its name today is Estadio Enrique Roca. The matches in this game are invented.'],
  ['Cristo de Monteagudo', 'Cristo de Monteagudo', 'The statue on the castle is 14 metres tall and stands on a pedestal of 20 metres. It was unveiled in 1951. The first one, from 1926, was destroyed in the Civil War.'],
  ['Centro de Visitantes de Monteagudo', 'Monteagudo', 'The rock rises to 149 metres above the sea, with an Islamic castle on top. Remains of Bronze Age houses were found at its foot, and the visitor centre shows them.'],
  ['Plaza Circular', 'Plaza Circular', 'People call this square La Redonda. The fountain was inaugurated in 1970, and the red letters came with the renovation of 2021.'],
  ['Muralla de Santa Eulalia', 'Muralla de Santa Eulalia', 'A preserved piece of the medieval city wall, with the remains of one of its gates. There is a visitor centre around it.'],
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

/** The terrace below the castle, at the end of the steps. */
export const VIEW = { x: 2597, z: -4057 }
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
    const s = id === 'Cathedral' ? { x: city.spawn[0] + 22, z: city.spawn[1] - 2 } : id === 'Cristo de Monteagudo' ? VIEW : net.spot(at, false)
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
