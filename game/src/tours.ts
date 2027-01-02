import type { Vec } from './collision'

/** One place of a walk. id is a postcard, or any name if `at` says where it is. text is what the guide tells you there. */
export interface Stop { id: string; text: string; at?: [x: number, z: number] }
/** Something the guide points at while you walk past. */
export interface Aside { x: number; z: number; near: number; title: string; text: string }
export interface Tour { id: string; about: string; /** Metres from the first stop to the last one, on foot. */ metres: number; /** The last part is a ride on the tram and does not count. */ tram?: boolean; stops: Stop[]; asides?: Aside[] }

/**
 * The guided walks. Each one follows streets that you can really walk in this order. Every postcard belongs to at least one of them.
 * All facts are in FACTS.md with their sources.
 */
export const TOURS: Tour[] = [
  { id: 'The heart of the old town', about: 'From the town hall to the theatre, past the Cathedral', metres: 810, stops: [
    { id: 'Town Hall', text: 'We start at the town hall, with the river at your back. This front is almost 47 metres wide. Now follow the green arrows on the ground, they lead to the next stop.' },
    { id: 'Palacio Episcopal', text: 'The palace of the bishops went up between 1748 and 1768. Now look across to the building at the end of the square: Rafael Moneo designed it for the town hall in 1998, 230 years later.' },
    { id: 'Cathedral', text: 'This front is 36 metres wide and carved from top to bottom. The church behind it is much older and mainly Gothic: work began in 1394. The blue sign marks the door, go in if you like.' },
    { id: 'Real Casino', text: 'A casino for its members, since 1847. Pedro Cerdán drew this entrance, finished in 1902. The two big windows beside the steps are called “peceras”, fish tanks.' },
    { id: 'Calle Trapería', text: 'Look for number 17, the Edificio Alegría de la Huerta. The architect José Antonio Rodríguez designed it in 1920. Remember his name, we will meet him again.' },
    { id: 'Plaza de Santo Domingo', text: 'Find the Palacio Almodóvar beside the arch: two giants carry the frame of its door. The great ficus has stood here since 1893.' },
    { id: 'Casa Cerdá', text: 'Here he is again: José Antonio Rodríguez, the architect from Calle Trapería. This house came later, from 1934 to 1936, with a round tower to turn the corner.' },
    { id: 'Teatro Romea', text: 'Our last stop. Queen Isabel II came to the opening in 1862. And in 1933 Federico García Lorca brought his travelling student theatre, La Barraca, to this stage.' },
  ] },
  { id: 'From the river to the flowers', about: 'Bridges, mills, a sardine and the market', metres: 2140, stops: [
    { id: 'Puente del Hospital', text: 'We start between two white arches by Santiago Calatrava, on the old bridge in the middle. Each arch rises to 11.2 metres, and each of the new roads is 53.5 metres long. He also designed a footbridge about 300 metres down the river, beyond our map. Now follow the green arrows up the river.' },
    { id: 'Puente Nuevo', text: 'This iron bridge was once 152 metres long. You see only 54 of them: the parts on both sides are under the ground today. Let us cross to the garden.' },
    { id: 'Jardín de Floridablanca', text: 'Ten giant ficus trees stand in this garden. Look for the old stone portal too: it belonged to a slaughterhouse of the 18th century and moved here in 1986.' },
    { id: 'Molinos del Río', text: 'The mills are from the 18th century. The architect Juan Navarro Baldeweg turned them into a museum, which opened in 1989. The stables beside it, with walls of rough stone, are from 1776.' },
    { id: 'Puente Viejo', text: 'They began to build this bridge in 1718 and finished it 24 years later. On the small temple of the Virgin you can read “Salus in periculis”: safety in danger. Now over the river.' },
    { id: 'Entierro de la Sardina', text: 'From the mouth to the tail the sardine measures about 23 metres. Its fountain was dry for ten years. Since May 2023 it spouts water again.' },
    { id: 'Palacio Almudí', text: 'An explosion destroyed the old grain store in 1612, and this one was finished in 1629. The relief on its front is older than the house. Count the crowns on the two shields: six on each one.' },
    { id: 'Mercado de Verónicas', text: 'The market hall is about 110 metres long. During the repairs of 2025 its old stone base came to light again. If you are hungry, go in.' },
    { id: 'Plaza de las Flores', text: 'The walk ends where people sit down. José Fuentes Aynat made the flower girl and gave her to the city. The church behind the terraces is San Pedro. Time for a marinera?' },
  ] },
  { id: 'Islamic Murcia', about: 'City walls, a fortress and a lost quarter', metres: 2060, stops: [
    { id: 'Muralla de Santa Eulalia', text: 'This wall is from the 12th century, when Murcia had its own king: Ibn Mardanis, called the Wolf King. Its material is a kind of medieval concrete. The way through the later gate had a bend, which made it hard to storm.' },
    { id: 'San Juan de Dios', text: 'Below this oval church lies the Alcázar Mayor, the fortress of the rulers. Archaeologists found 30 metres of its wall, a small oratory and a royal burial place.' },
    { id: 'Arab baths', at: [-285.4, -49.2], text: 'Arab baths stood where the cars drive now, half below the ground, under a house in Calle Madre de Dios. They were probably from the 11th or 12th century, and a protected monument since 1931. Before dawn on 7 February 1953 workers began to pull them down. By the end of the day nothing was left.' },
    { id: 'Muralla de Verónicas', text: 'This wall and its tower stood hidden in a convent until 1985. Look down over the railing: the city of that time lay lower than our streets.' },
    { id: 'San Esteban', text: 'An underground car park was planned here. In 2009 the diggers found a whole quarter of the Arrixaca instead, about 10,000 square metres. A garden that floats above it is planned.' },
    { id: 'Santa Clara la Real', text: 'Our last stop. The nuns have lived here since 1365, on the ground of an Islamic palace of the 13th century. Part of the convent is a museum, so you can see both worlds in one house.' },
  ], asides: [
    { x: -290, z: 20, near: 55, title: 'On the way: Gran Vía', text: 'Two royal academies were asked about the baths, and both wanted to keep them. The report of the Academy of History was approved on 13 February 1953, six days too late.' },
  ] },
  { id: 'Four houses of art', about: 'Painting, sculpture and a prison that changed', metres: 2570, stops: [
    { id: 'Museo Ramón Gaya', text: 'Ramón Gaya was still alive when his museum opened in 1990. It is in the Casa Palarea, a mansion of the 19th century. The church beside it, Santa Catalina, is one of the oldest of the city.' },
    { id: 'San Juan de Dios', text: 'A church as a museum: it belongs to the Museo de Bellas Artes and shows religious sculpture. Look at its shape, it is an oval. It took 18 years to build, from 1764 to 1782.' },
    { id: 'Museo de Bellas Artes', text: 'Look into the courtyard: the two old portals come from the Contraste de la Seda. It once stood on Plaza de Santa Catalina, where our walk began.' },
    { id: 'Cárcel Vieja', text: 'Contemporary art lives in this old prison today. Take a quiet moment here. After the Civil War thousands of political prisoners were held in it, and hundreds of them were shot.' },
  ] },
  { id: 'Silk, saints and a flood wall', about: 'To the west, from the Malecón to the garden of silk', metres: 1380, stops: [
    { id: 'Paseo del Malecón', text: 'We start at the white steps in front of the Malecón. Go up if you like: on one side you see the city, on the other the garden that was once orchards. Then follow the green arrows to the north.' },
    { id: 'San Nicolás', text: 'This is the side door. Look up at the round stone: that is Saint Nicholas. The friar Antonio de San José began the church, and José Pérez Descalzo, an architect of the king, finished both fronts.' },
    { id: 'Casa Díaz Cassou', text: 'José Antonio Rodríguez designed this house long before the Casa Cerdá and the Alegría de la Huerta. Pedro García del Bosque painted its rooms in 1907 and 1908.' },
    { id: 'Museo Salzillo', text: 'The museum opened in 1960 beside the church of Jesús. The figures of Salzillo stand there all year. On the morning of Good Friday they are carried through the streets.' },
    { id: 'Jardín de la Seda', text: 'The end of our walk, and of the silk. Before the factory a convent of San Diego stood here. Walk around the lake, cross the bridge and look for the ducks.' },
  ] },
  { id: 'Evening walk past two theatres', about: 'From the Teatro Romea to the cloister of La Merced', metres: 540, stops: [
    { id: 'Teatro Romea', text: 'This walk is nicest at dusk, when the lamps come on. The theatre behind you burned twice, and the architect Justo Millán helped it back to life. Remember his name, and follow the green arrows.' },
    { id: 'Teatro Circo', text: 'Here he is again: Justo Millán designed this theatre for the businessman Enrique Villar, and the street is named after him. You only see the entrance here. The round hall with its red roof is hidden behind the houses.' },
    { id: 'Iglesia de la Merced', at: [108, -405.6], text: 'This front was carved from 1711 to 1713. The friars of La Merced collected money to free Christian prisoners. In the upper niche stands the Virgen de los Remedios. Now go through the open door of the university.' },
    { id: 'Campus de la Merced', text: 'Listen, how quiet it is. Pedro Monte designed this courtyard, with columns of marble from the Sierra de los Filabres. In the Civil War the house was a hospital of the International Brigades. Our walk ends here.' },
  ] },
  { id: 'South of the river', about: 'The Barrio del Carmen, from the garden to the old barracks', metres: 930, stops: [
    { id: 'Jardín de Floridablanca', text: 'The Carmelites had a monastery on this side of the river, until the flood of 14 October 1651 destroyed it. Follow the green arrows to the church that came after it.' },
    { id: 'Iglesia del Carmen', text: 'On Wednesday of Holy Week the brotherhood of this church walks through the city in red robes. People call them “los Coloraos”, the red ones. Their museum beside the church opened in September 1994.' },
    { id: 'Museo de la Ciencia y el Agua', text: 'This low block with its leaning walls held water for the whole city. The real walls are painted too, with plants and animals. The picture you see here is our own. Walk around it and look for the fish.' },
    { id: 'Cuartel de Artillería', text: 'The engineer Tomás Moreno Lázaro planned these barracks, and up to 355 workers built them. In 1924 he also worked on plans for La Condomina, the football ground. The white tower was for water. Our walk ends here.' },
  ] },
  { id: 'The Real Murcia route', about: 'Three grounds of the club. Take the tram to the last one', metres: 2100, tram: true, stops: [
    { id: 'Plaza de Toros', text: 'The bullring is from 1887. In 1924 football moved in next door. Follow the green arrows to the old ground, it is only a few steps.' },
    { id: 'La Condomina', text: 'Real Murcia opened this ground at Christmas 1924, against Martinenc of Barcelona. The last match was in November 2006. The name comes from a drain that ran to the Segura beside the pitch.' },
    { id: 'Cárcel Vieja', text: 'Before La Condomina the club played here, on the field Torre de la Marquesa. In December 1924 it said goodbye with a 2-0 against Natación de Alicante. Then the land became this prison and part of a railway station.' },
    { id: 'Plaza Circular', text: 'The club was founded on 6 December 1919. King Alfonso XIII gave it the word “Real” in 1923. People call the team “los pimentoneros”, after the paprika of Murcia. Take the tram from here to the last stop.' },
    { id: 'Nueva Condomina', text: 'The home of Real Murcia since 2006. No other club has won the second division of Spain more often: eight times. Buy a ticket at the red light and cheer with us!' },
  ] },
  { id: 'Up to the Christ', about: 'The rock and the castle of Monteagudo', metres: 180, stops: [
    { id: 'Monteagudo', text: 'We start at the visitor centre of 2010, with its boxes of rusty steel. The castle on the rock is thought to go back to Ibn Mardanis, the Wolf King, who ruled Murcia from 1147 to 1172. Now up the steps!' },
    { id: 'Cristo de Monteagudo', text: 'Well climbed! In real life the top is closed to visitors, so this is the best view of the Christ. Now turn around: the tower of the Cathedral is almost 5 kilometres away, in the south-west.' },
  ] },
]
/** The tour as the About page lists it: every postcard once, in the walk where it comes first. */
export const WALKS: [title: string, ids: string[]][] = (() => {
  const seen = new Set<string>()
  return TOURS.map(t => [t.id, t.stops.filter(s => !s.at).map(s => s.id).filter(id => !seen.has(id) && !!seen.add(id))] as [string, string[]])
})()

export interface Leg { /** Number of the walk in TOURS. */ tour: Tour; /** The stop you are heading for, from 0. */ n: number }
/** What is kept between games. */
export interface Walked { walk: { id: string; n: number } | null }

/** The guide: knows which stop comes next and tells its story when you get there. */
export class Guide {
  /** Not heading for the next stop now, but the walk is kept. */
  resting = false
  private told = new Set<Aside>()
  onStop: (leg: Leg, stop: Stop, last: boolean) => void = () => {}
  onAside: (a: Aside) => void = () => {}
  onTarget: () => void = () => {}
  private spots = new Map<string, Vec & { name: string }>()
  constructor(places: (Vec & { id: string })[], private saved: () => Walked, name = (id: string) => id) {
    for (const t of TOURS) for (const s of t.stops) { const p = s.at ? { x: s.at[0], z: s.at[1] } : places.find(q => q.id === s.id); if (p) this.spots.set(s.id, { x: p.x, z: p.z, name: name(s.id) }) }
  }
  /** Walks whose stops are all there. The small test city has none. */
  get tours() { return TOURS.filter(t => t.stops.every(s => this.spots.has(s.id))) }
  get leg(): Leg | null {
    const w = this.saved().walk, tour = w && this.tours.find(t => t.id === w.id)
    return tour && w.n >= 0 && w.n < tour.stops.length ? { tour, n: w.n } : null
  }
  /** Where to go now, always the same object for the same stop. */
  get target() { const l = this.resting ? null : this.leg; return l ? this.spots.get(l.tour.stops[l.n].id)! : null }
  at(s: Stop) { return this.spots.get(s.id)! }
  start(t: Tour, again = false) {
    const s = this.saved()
    if (again || s.walk?.id !== t.id) { s.walk = { id: t.id, n: 0 }; this.told.clear() }
    this.resting = false
    this.onTarget()
  }
  rest() { this.resting = true }
  stop() { this.saved().walk = null }
  /** Called a few times per second while nothing else is going on. */
  step(me: Vec, reach: number) {
    const l = this.resting ? null : this.leg, to = this.target
    if (!l || !to) return
    for (const a of l.tour.asides ?? []) if (!this.told.has(a) && l.n > 0 && Math.hypot(a.x - me.x, a.z - me.z) < a.near) { this.told.add(a); this.onAside(a) }
    if (Math.hypot(to.x - me.x, to.z - me.z) > reach) return
    const s = this.saved(), last = l.n + 1 >= l.tour.stops.length
    if (last) s.walk = null; else s.walk = { id: l.tour.id, n: l.n + 1 }
    this.onStop(l, l.tour.stops[l.n], last)
    if (!last) this.onTarget()
  }
}

/** Places for the arrows on the ground: along the way, counted from its end, so that they stay where they are while you walk. */
export function arrows(points: Vec[], gap = 3.2, far = 46): { x: number; z: number; a: number }[] {
  const out: { x: number; z: number; a: number }[] = []
  let whole = 0
  for (let i = 1; i < points.length; i++) whole += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z)
  let done = 0, next = whole % gap
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1], q = points[i], l = Math.hypot(q.x - p.x, q.z - p.z)
    for (; next <= done + l && next < far; next += gap) if (next > 1.6 && next < whole - 1.2 && l > 0.01) out.push({ x: p.x + ((q.x - p.x) * (next - done)) / l, z: p.z + ((q.z - p.z) * (next - done)) / l, a: Math.atan2(q.x - p.x, q.z - p.z) })
    done += l
    if (next >= far) break
  }
  return out
}
