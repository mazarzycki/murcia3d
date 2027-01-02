import type { City, Place } from './city'
import type { Vec } from './collision'
import type { Navigation } from './navigation'

/** Postcards for the album. Every fact has a source in FACTS.md; add one there before you change a text here. */
const CARDS: [find: string, title: string, fact: string, /** For sights that the map does not know, or where another side is nicer. */ at?: [x: number, z: number]][] = [
  ['Catedral de Murcia', 'Cathedral', 'Its bell tower is about 93 metres tall, or 98 with the weather vane. It is known as the second tallest cathedral tower in Spain, after the Giralda in Seville.'],
  ['Real Casino de Murcia', 'Real Casino', 'A social club founded in 1847. More than 20,000 sheets of gold leaf decorate its Arab patio.'],
  ['Teatro Romea', 'Teatro Romea', 'Opened in 1862 and burned twice, in 1877 and 1899. It is said that one seat is always left empty, to be on the safe side.', [-197, -344]],
  ['', 'Calle Trapería', 'King Jaime I of Aragon had this street opened after he took the city in 1266. It led from the main church to the market, past furriers, money changers and cloth merchants. A chronicler already called it one of the most beautiful streets anywhere. The cream house with white glass bays, at the corner of Calle Platería, is the Alegría de la Huerta, designed in 1920 by the architect of the Casa Cerdá.', [-72.8, -239]],
  ['', 'Plaza de Santo Domingo', 'The market square of the Middle Ages: the first papers about trade here are from 1272. The great ficus was planted in 1893. Part of it collapsed in 2017, but it lives on.', [-58, -366]],
  ['', 'Casa Cerdá', 'One of the best-known houses of Murcia, with a round tower and a dome on its corner. José Antonio Rodríguez designed it, and it went up between 1934 and 1936.', [-86, -405]],
  ['Puente Viejo', 'Puente Viejo', 'The oldest bridge in the city, finished in 1742. It is also called Puente de los Peligros, after the Virgin in the small temple at its southern end.'],
  ['Puente Nuevo', 'Puente Nuevo', 'An iron bridge finished in 1903, also called Puente de Hierro. In spite of its name, it is the second oldest bridge in the city. Since 2001 it has been only for people on foot.'],
  ['Puente del Hospital', 'Puente del Hospital', 'The old bridge in the middle is now only for people on foot. In the 1990s the architect Santiago Calatrava was asked to double its width. He put a road on each side, carried by a white steel arch that leans outwards.', [607.5, 245.8]],
  ['Mercado de Verónicas', 'Mercado de Verónicas', 'A market hall by the architect Pedro Cerdán, finished in 1916. The vegetables of the huerta and the fish of the coast meet here.'],
  ['Muralla de Verónicas', 'Muralla de Verónicas', 'The city wall of Islamic Murcia, from the 11th to the 13th century. It was found in 1985, when the old convent of Verónicas was pulled down.'],
  ['Centro de Arte Palacio Almudí', 'Palacio Almudí', 'Once the public grain store of the city. The relief of 1575 on its front shows the Matron of Murcia with her children. Today its hall of columns holds exhibitions.'],
  ['Plaza de las Flores', 'Plaza de las Flores', 'Butchers had their stalls here from the Middle Ages, and later flower sellers. The square got its name in 1968, and the bronze flower girl came in 2011. Now it is a favourite place for tapas.'],
  ['Jardín de Floridablanca', 'Jardín de Floridablanca', 'It is thought to be one of the first public gardens in Spain. It honours José Moñino, Count of Floridablanca, a statesman from Murcia.'],
  ['Monasterio de Santa Clara la Real', 'Santa Clara la Real', 'A convent since 1365. It was built on a 13th-century Islamic palace, the Alcázar Seguir, and part of it is now a museum.', [-136.4, -445.4]],
  ['Museo los Molinos del Río', 'Molinos del Río', 'Old watermills beside Puente Viejo that ground grain with the power of the Segura. Now a museum.', [-170.5, 182]],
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
  ['', 'Paseo del Malecón', 'The top of a wall that kept the floods of the Segura out of the city. Old papers mention it since the 15th century. Today it is a walk between the houses and the old orchards, protected as a monument since 1982.', [-447, 103]],
  ['Iglesia de San Nicolás de Bari', 'San Nicolás', 'A baroque church built from 1736 to 1743. Diego Mateo Zapata, a physician from Murcia, paid for it. The Inquisition had put him on trial, and the church was to clear his name.', [-566, -196]],
  ['Casa Díaz Cassou', 'Casa Díaz Cassou', 'The house of the writer Pedro Díaz Cassou, with a round corner of glass and iron. Work began in 1900, but a dispute with the town hall held it up until 1906.', [-583.6, -350]],
  ['Teatro Circo', 'Teatro Circo', 'A round theatre by the architect Justo Millán, opened in November 1892. Later it became a cinema, which closed in 1984. It stood empty for 27 years and opened again in 2011.', [18, -442.9]],
  ['Campus de la Merced', 'Campus de la Merced', 'The cloister of an old convent. In 1604 a mason got the order for its 72 marble columns. The University of Murcia has been in this house since 1935.', [116.5, -442.1]],
  ['Museo Salzillo', 'Museo Salzillo', 'The museum of the sculptor Francisco Salzillo, who was born in Murcia in 1707. It keeps the groups of figures that he carved for the procession of Good Friday, and a nativity scene with more than 500 small figures.', [-851, -300]],
  ['', 'Jardín de la Seda', 'A large silk factory worked here until the middle of the 20th century. Its brick chimney still stands beside the lake. The garden opened in 1990, with two lakes, a stream and many kinds of trees.', [-940, -529]],
  ['Iglesia del Carmen', 'Iglesia del Carmen', 'Work on this church began in 1721 and ended in 1769. The museum next door belongs to a brotherhood, the Archicofradía de la Sangre. It keeps the Cristo de la Sangre, carved by Nicolás de Bussy in 1693.', [-127.3, 477.4]],
  ['Museo de la Ciencia y el Agua', 'Museo de la Ciencia y el Agua', 'The water for the city was once kept here. The old tanks became a museum in stages, from 1996 to 1998, with a planetarium and a room about water.', [-441, 354.6]],
  ['Cuartel de Artillería', 'Cuartel de Artillería', 'These barracks were built from 1921 to 1925. The artillery stayed until 1995, and three years later the city got the land and the houses. Today they hold museums, a library and a centre for new art.', [-527.5, 594]],
]
export interface Card extends Vec { id: string; fact: string; /** Its name in the map data. */ place: string }
export interface Spot extends Vec { name: string; kind: 'garage' | 'delivery' | 'race'; id?: string }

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
    const s = id === 'Cathedral' ? { x: city.spawn[0] + 22, z: city.spawn[1] - 2 } : id === 'Cristo de Monteagudo' ? VIEW : id === 'Teatro Circo' ? at : net.spot(at, false) // the theatre: on the pavement at its doors, not in the street
    result.push({ id, fact, place: find, x: s.x, z: s.z })
  }
  return result
}

/** Kitchens with orders for the delivery job, garages at invented spots by the road. */
export function spots(city: City, net: Navigation): Spot[] {
  const list: Spot[] = []
  // Orders are loaded at the kerb closest to the real kitchens.
  for (const find of ['Mercado de Verónicas', 'Plaza de las Flores', 'Plaza de Abastos El Carmen', 'Plaza Mayor']) {
    const p = city.places.find(o => o.n === find)
    if (!p) continue
    const s = net.spot(find === 'Plaza de las Flores' ? { x: -367, z: -87 } : p, true), o = Math.max(0, s.w / 2 - 1.2) // Calle Riquelme is nearer, but too narrow to stop
    const at = { x: s.x - Math.cos(s.heading) * o, z: s.z + Math.sin(s.heading) * o }
    if (!list.some(q => q.kind === 'delivery' && Math.hypot(q.x - at.x, q.z - at.z) < 60)) list.push({ name: `Delivery, ${find}`, kind: 'delivery', ...at })
  }
  for (const [name, x, z] of [['Garage Norte', 150, -240], ['Garage del Carmen', -190, 330]] as const) {
    const s = net.spot({ x, z }, true), o = s.w / 2 - 1.2
    list.push({ name, kind: 'garage', x: s.x - Math.cos(s.heading) * Math.max(0, o), z: s.z + Math.sin(s.heading) * Math.max(0, o) })
  }
  return list
}
export const asPlaces = (s: Spot[]): Place[] => s.map(p => ({ n: p.name, x: Math.round(p.x), z: Math.round(p.z), k: 1, shop: true }))
/** The city hangs its Christmas lights from December until Epiphany. */
export const isChristmas = (d: Date) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6)
