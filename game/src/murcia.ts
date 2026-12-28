import type { City, Place } from './city'
import type { Vec } from './collision'
import type { Navigation } from './navigation'

/** Postcards for the album. Every fact has a source in FACTS.md; add one there before you change a text here. */
const CARDS: [find: string, title: string, fact: string, /** For sights that the map does not know, or where another side is nicer. */ at?: [x: number, z: number]][] = [
  ['Catedral de Murcia', 'Cathedral', 'Its bell tower is about 93 metres tall, or 98 with the weather vane. It is known as the second tallest cathedral tower in Spain, after the Giralda in Seville.'],
  ['Real Casino de Murcia', 'Real Casino', 'A social club founded in 1847. More than 20,000 sheets of gold leaf decorate its Arab patio.'],
  ['Teatro Romea', 'Teatro Romea', 'Opened in 1862 and burned twice, in 1877 and 1899. It is said that one seat is always left empty, to be on the safe side.'],
  ['', 'Calle Trapería', 'King Jaime I of Aragon had this street opened after he took the city in 1266. It led from the main church to the market, past furriers, money changers and cloth merchants. A chronicler already called it one of the most beautiful streets anywhere. The cream house with white glass bays, at the corner of Calle Platería, is the Alegría de la Huerta, designed in 1920 by the architect of the Casa Cerdá.', [-72.8, -239]],
  ['', 'Plaza de Santo Domingo', 'The market square of the Middle Ages: the first papers about trade here are from 1272. The great ficus was planted in 1893. Part of it collapsed in 2017, but it lives on.', [-58, -366]],
  ['', 'Casa Cerdá', 'One of the best-known houses of Murcia, with a round tower and a dome on its corner. José Antonio Rodríguez designed it, and it went up between 1934 and 1936.', [-86, -405]],
  ['Puente Viejo', 'Puente Viejo', 'The oldest bridge in the city, finished in 1742. It is also called Puente de los Peligros, after the Virgin in the small temple at its southern end.'],
  ['Puente Nuevo', 'Puente Nuevo', 'An iron bridge finished in 1903, also called Puente de Hierro. In spite of its name, it is the second oldest bridge in the city. Since 2001 it has been only for people on foot.'],
  ['Mercado de Verónicas', 'Mercado de Verónicas', 'A market hall by the architect Pedro Cerdán, finished in 1916. The vegetables of the huerta and the fish of the coast meet here.'],
  ['Muralla de Verónicas', 'Muralla de Verónicas', 'The city wall of Islamic Murcia, from the 11th to the 13th century. It was found in 1985, when the old convent of Verónicas was pulled down.'],
  ['Centro de Arte Palacio Almudí', 'Palacio Almudí', 'Once the public grain store of the city. The relief of 1575 on its front shows the Matron of Murcia with her children. Today its hall of columns holds exhibitions.'],
  ['Plaza de las Flores', 'Plaza de las Flores', 'Butchers had their stalls here from the Middle Ages, and later flower sellers. The square got its name in 1968, and the bronze flower girl came in 2011. Now it is a favourite place for tapas.'],
  ['Jardín de Floridablanca', 'Jardín de Floridablanca', 'It is thought to be one of the first public gardens in Spain. It honours José Moñino, Count of Floridablanca, a statesman from Murcia.'],
  ['Monasterio de Santa Clara la Real', 'Santa Clara la Real', 'A convent since 1365. It was built on a 13th-century Islamic palace, the Alcázar Seguir, and part of it is now a museum.', [-136.4, -445.4]],
  ['Museo los Molinos del Río', 'Molinos del Río', 'Old watermills beside Puente Viejo that ground grain with the power of the Segura. Now a museum.'],
  ['Museo Ramón Gaya', 'Museo Ramón Gaya', 'Dedicated to the painter Ramón Gaya, who was born in Murcia in 1910. It opened in 1990 in the Casa Palarea, a mansion of the 19th century.', [-369.3, -141.6]],
  ['Palacio Episcopal de Murcia', 'Palacio Episcopal', 'The bishop’s palace from the 18th century, facing the Cathedral across Plaza del Cardenal Belluga.', [-100, 2]],
  ['Ayuntamiento de Murcia', 'Town Hall', 'Designed by Juan José Belmonte and built from 1846 to 1848, on the ruins of the old Palacio del Príncipe. It looks out over the Segura.', [-146, 66]],
  ['', 'Entierro de la Sardina', 'This bronze sardine by Miguel Llamas came to the river in 2007. It honours the Burial of the Sardine, a wild night of floats and fire in spring. Students started it around 1850.', [-188, 110]],
  ['La Condomina', 'La Condomina', 'Real Murcia played here from 1924 to 2006. Today the club plays at Nueva Condomina, in the north of the city, and UCAM Murcia uses the old ground.'],
  ['Plaza de Toros', 'Plaza de Toros', 'The bullring by the architect Justo Millán opened on 6 September 1887. No other in Spain had more seats at that time. Today concerts take place here too.'],
  ['Nueva Condomina', 'Nueva Condomina', 'The home of Real Murcia, opened in October 2006, with about 32,000 seats. Its name today is Estadio Enrique Roca. The matches in this game are invented.'],
  ['Cristo de Monteagudo', 'Cristo de Monteagudo', 'The statue on the castle is 14 metres tall and stands on a pedestal of 20 metres. It was unveiled in 1951. The first one, from 1926, was destroyed in the Civil War.'],
  ['Centro de Visitantes de Monteagudo', 'Monteagudo', 'The rock rises to 149 metres above the sea, with an Islamic castle on top. Remains of Bronze Age houses were found at its foot, and the visitor centre shows them.', [2602.6, -3972.6]],
  ['Plaza Circular', 'Plaza Circular', 'People call this square La Redonda. The fountain was inaugurated in 1970, and the red letters came with the renovation of 2021. The building with the clock is the old Zaraiche station, where the trains to Caravaca began their journey.'],
  ['Muralla de Santa Eulalia', 'Muralla de Santa Eulalia', 'A piece of the city wall of the 12th century, with the remains of a gate from the 15th. The visitor centre of cedar wood was built around them.', [308.8, -136.2]],
  ['Iglesia San Juan de Dios', 'San Juan de Dios', 'An oval church by Martín Solera, begun in 1764. Below its floor lie 30 metres of the wall of the Alcázar Mayor, the fortress of Islamic Murcia. Now it is a museum of religious sculpture.', [28.9, 49.4]],
  ['Palacio de San Esteban', 'San Esteban', 'A Jesuit college founded in 1555, now the seat of the regional government. Beside it lies the Arrixaca, a quarter of Islamic Murcia. It was found in 2009, during work on an underground car park.', [-424, -469.4]],
  ['Museo de Bellas Artes de Murcia', 'Museo de Bellas Artes', 'The building by Pedro Cerdán opened in 1910 where a convent had stood. The two old portals in its courtyard come from the Contraste de la Seda, which stood on Plaza de Santa Catalina.', [404, -361.4]],
  ['Centro de Cultura Contemporánea Cárcel Vieja', 'Cárcel Vieja', 'The old provincial prison, in use from 1929 to 1981. After the Civil War thousands of people were held here, and hundreds were shot. Since 2025 it has been a Place of Democratic Memory. Today it shows contemporary art.', [-335.2, -908.7]],
]
/** The tour as the About page lists it. Every postcard belongs to one walk. */
export const WALKS: [title: string, ids: string[]][] = [
  ['Around the Cathedral', ['Cathedral', 'Palacio Episcopal', 'San Juan de Dios', 'Town Hall', 'Real Casino', 'Calle Trapería']],
  ['Squares of the old town', ['Plaza de las Flores', 'Plaza de Santo Domingo', 'Casa Cerdá', 'Teatro Romea']],
  ['Along the Segura', ['Puente Viejo', 'Entierro de la Sardina', 'Molinos del Río', 'Puente Nuevo', 'Jardín de Floridablanca', 'Palacio Almudí', 'Mercado de Verónicas']],
  ['Medieval walls and Monteagudo', ['Muralla de Verónicas', 'Muralla de Santa Eulalia', 'San Esteban', 'Santa Clara la Real', 'Monteagudo', 'Cristo de Monteagudo']],
  ['Art and memory', ['Museo de Bellas Artes', 'Museo Ramón Gaya', 'Cárcel Vieja']],
  ['Sport and the newer city', ['Plaza de Toros', 'La Condomina', 'Plaza Circular', 'Nueva Condomina']],
]
export interface Dish { id: string; name: string; price: number; about: string }
export const DISHES: Dish[] = [
  { id: 'marinera', name: 'Marinera', price: 3, about: 'Russian salad on a crunchy bread ring, with an anchovy on top. With a boquerón instead it is a marinero.' },
  { id: 'pastel', name: 'Pastel de carne', price: 3.5, about: 'Puff pastry filled with meat, egg and spices.' },
  { id: 'zarangollo', name: 'Zarangollo', price: 5, about: 'Scrambled egg with courgette and onion.' },
  { id: 'michirones', name: 'Michirones', price: 4.5, about: 'Dried broad beans stewed with chorizo and ham.' },
  { id: 'paparajote', name: 'Paparajote', price: 2.5, about: 'A lemon leaf fried in batter with sugar and cinnamon. Do not eat the leaf!' },
]
export interface Card extends Vec { id: string; fact: string; /** Its name in the map data. */ place: string }
export interface Spot extends Vec { name: string; kind: 'garage' | 'food' | 'delivery' | 'race'; id?: string }

/** The terrace below the castle, at the end of the steps. */
export const VIEW = { x: 2597, z: -4057 }
/** Finds a place to stand at each sight, on the footpath closest to it. */
export function cards(city: City, net: Navigation): Card[] {
  const result: Card[] = []
  for (const [find, id, fact, own] of CARDS) {
    if (own && city.sample) continue // the test city has other streets
    let at: Vec | undefined = own ? { x: own[0], z: own[1] } : city.places.find(p => p.n === find)
    if (!at) { // bridges are only known as streets
      const r = city.roads.find(o => o.n === find)
      if (r) { const i = Math.floor(r.p.length / 4) * 2; at = { x: r.p[i], z: r.p[i + 1] } }
    }
    if (!at) continue
    const s = id === 'Cathedral' ? { x: city.spawn[0] + 22, z: city.spawn[1] - 2 } : id === 'Cristo de Monteagudo' ? VIEW : net.spot(at, false)
    result.push({ id, fact, place: find, x: s.x, z: s.z })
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
