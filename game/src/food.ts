import { type City } from './city'
import type { Collision, Vec } from './collision'
import { frontOf, kindOf, nameOf, unitsOf } from './shopList'

/**
 * Eating in Murcia: typical dishes of the region, and the bars, cafés, restaurants, bakeries and other shops that serve them.
 * Every shop front of these kinds has a menu, so you can eat all over the city. The shops are invented, the dishes are real. See FACTS.md.
 */
export interface Dish { id: string; name: string; price: number; about: string }
export const DISHES: Dish[] = [
  { id: 'marinera', name: 'Marinera', price: 3, about: 'Russian salad on a crunchy bread ring, with an anchovy on top. With a boquerón instead it is a marinero.' },
  { id: 'caballito', name: 'Caballito', price: 2.5, about: 'A prawn fried in crunchy batter, on a stick. People say it looks like a little horse.' },
  { id: 'michirones', name: 'Michirones', price: 4.5, about: 'Dried broad beans stewed with chorizo and ham.' },
  { id: 'zarangollo', name: 'Zarangollo', price: 5, about: 'Scrambled egg with courgette and onion.' },
  { id: 'pulpo', name: 'Pulpo al horno', price: 8, about: 'Octopus from the oven, with lemon juice.' },
  { id: 'ensalada', name: 'Ensalada murciana', price: 6.5, about: 'Tomato, tuna, boiled egg, onion and olives. Also called moje or mojete.' },
  { id: 'caldero', name: 'Caldero del Mar Menor', price: 14, about: 'The rice of the fishermen, cooked in fish broth. The fish comes on its own plate.' },
  { id: 'arroz', name: 'Arroz con conejo y caracoles', price: 13, about: 'Rice with rabbit and snails, from the countryside.' },
  { id: 'olla', name: 'Olla gitana', price: 8, about: 'A stew of chickpeas, pumpkin, green beans, pear and mint.' },
  { id: 'pastel', name: 'Pastel de carne', price: 3.5, about: 'Puff pastry filled with meat, egg and spices.' },
  { id: 'cierva', name: 'Pastel de Cierva', price: 4, about: 'A pie from the Mar Menor, sweet outside and salty inside, with chicken. People say it is named after a guest: Juan de la Cierva.' },
  { id: 'queso', name: 'Queso de Murcia al vino', price: 5, about: 'Goat’s cheese bathed in red wine. Its name is protected.' },
  { id: 'paparajote', name: 'Paparajote', price: 2.5, about: 'A lemon leaf fried in batter with sugar and cinnamon. Do not eat the leaf!' },
  { id: 'torta', name: 'Torta de Pascua', price: 2, about: 'A Christmas cake with olive oil, almonds, aniseed and orange. In Murcia, “Pascua” also means Christmas.' },
  { id: 'cordial', name: 'Cordial', price: 1.5, about: 'An almond cake for Christmas, filled with sweet pumpkin threads called cabello de ángel.' },
  { id: 'tocino', name: 'Tocino de cielo', price: 3, about: 'A soft pudding of egg yolks and syrup. In Murcia the syrup gets lemon and cinnamon.' },
  { id: 'asiatico', name: 'Café asiático', price: 3, about: 'The coffee of Cartagena, with condensed milk, brandy, a sweet liqueur and cinnamon. Leave the car, it is strong!' },
  { id: 'granizado', name: 'Granizado de limón', price: 2.5, about: 'Crushed ice with lemon, for the hot days.' },
]
/** What each kind of shop has on its menu, and how many of them one shop offers. The first one is always there. */
const MENUS: Record<number, [offer: number, dishes: string[], hint: string]> = {
  16: [4, ['marinera', 'caballito', 'michirones', 'zarangollo', 'pulpo', 'ensalada'], 'Look in a tapas bar'],
  17: [4, ['ensalada', 'caldero', 'arroz', 'olla', 'zarangollo', 'pulpo', 'paparajote'], 'Look in a restaurant'],
  11: [3, ['asiatico', 'pastel', 'torta', 'paparajote', 'marinera'], 'Look in a café'],
  0: [3, ['pastel', 'torta', 'cordial', 'cierva'], 'Look in a bakery'],
  21: [3, ['tocino', 'cierva', 'cordial', 'paparajote', 'torta'], 'Look in a cake shop'],
  15: [1, ['queso'], 'Look in a wine and cheese shop'],
  10: [1, ['granizado'], 'Look in an ice cream shop'],
}
/** Shops with a dish in their name also serve it. */
const NAMED: [RegExp, string][] = [[/arroc|arroz/i, 'arroz'], [/caldero/i, 'caldero'], [/marinera/i, 'marinera'], [/paparajote/i, 'paparajote'], [/zarangollo/i, 'zarangollo'], [/olla/i, 'olla']]
export const serves = (kind: number) => kind in MENUS
/** Where to look for a dish that you have not tried yet. */
export const whereFor = (dish: string) => Object.values(MENUS).find(m => m[1].includes(dish))![2]

export interface Eatery extends Vec { id: number; name: string; /** Out of the door, into the street. */ nx: number; nz: number; /** Half the width of its front. */ half: number }
/** The dishes of one place. It always has the same menu. */
export function menuOf(e: Pick<Eatery, 'x' | 'z' | 'id'>): Dish[] {
  const [offer, list] = MENUS[kindOf(e.id)], first = NAMED.filter(([r, d]) => r.test(nameOf(e.id)) && list.includes(d)).map(q => q[1])
  const rest = list.slice(1), turn = Math.abs(Math.round(e.x * 3 + e.z * 7)) % Math.max(1, rest.length)
  const all = [...new Set([list[0], ...first, ...rest.slice(turn), ...rest.slice(0, turn)])].slice(0, offer)
  return DISHES.filter(d => all.includes(d.id))
}
/** All places where you can eat: shop fronts with room to stand in front of them. houses: the shops of the real houses, from houseShops. */
export function eateries(city: City, world: Collision, houses: readonly (readonly [x: number, z: number, id: number, nx: number, nz: number])[]): Eatery[] {
  const out: Eatery[] = [], add = (x: number, z: number, id: number, nx: number, nz: number, half: number) => {
    if (!serves(kindOf(id))) return
    for (const d of [1, 1.8, 3]) if (world.isFree(x + nx * d, z + nz * d, 0.35)) { out.push({ id, name: nameOf(id), x: x + nx * d, z: z + nz * d, nx, nz, half }); return }
  }
  for (const [x, z, id, nx, nz] of houses) add(x, z, id, nx, nz, 2.2)
  for (const b of city.buildings) {
    if (!b.shops) continue
    let e = 0
    for (const q of b.r) for (let i = 0; i < q.length; i += 2) {
      const edge = e++, ids = b.shops[edge], j = (i + 2) % q.length, dx = q[j] - q[i], dz = q[j + 1] - q[i + 1], len = Math.hypot(dx, dz)
      if (!ids || !len || !unitsOf(b, i, b.e[edge], len) || (b.s >= 0 && [10, 12].includes(frontOf(b, i)))) continue
      ids.forEach((id, k) => { const t = (k + 0.5) / ids.length; add(q[i] + dx * t, q[i + 1] + dz * t, id, -dz / len, dx / len, len / ids.length / 2) })
    }
  }
  return out
}
/** Quick answers to "what is close to me", for the button, the lights and the maps. */
export class Food {
  private cells = new Map<string, Eatery[]>()
  constructor(readonly all: Eatery[]) { for (const e of all) { const k = this.key(e.x, e.z), l = this.cells.get(k); if (l) l.push(e); else this.cells.set(k, [e]) } }
  private key(x: number, z: number) { return `${Math.floor(x / 50)},${Math.floor(z / 50)}` }
  *near(p: Vec, r: number) { for (let i = Math.floor((p.x - r) / 50); i <= Math.floor((p.x + r) / 50); i++) for (let j = Math.floor((p.z - r) / 50); j <= Math.floor((p.z + r) / 50); j++) for (const e of this.cells.get(`${i},${j}`) ?? []) if (Math.hypot(e.x - p.x, e.z - p.z) < r) yield e }
  /** The place whose door or tables you stand at. */
  at(p: Vec): Eatery | null {
    let best: Eatery | null = null, d = 9
    for (const e of this.near(p, 6)) { const dx = p.x - e.x, dz = p.z - e.z, out = dx * e.nx + dz * e.nz, side = Math.abs(dx * e.nz - dz * e.nx); if (out < -1.2 || out > 2.6 || side > Math.max(1.6, e.half)) continue; const l = Math.hypot(out, side * 1.5); if (l < d) { d = l; best = e } }
    return best
  }
  /** For the small map: some of the places around you, so that the dots do not run into a line. */
  *around(p: Vec, r: number, apart = 24) { const seen: Eatery[] = []; for (const e of [...this.near(p, r)].sort((a, b) => a.id - b.id || a.x - b.x)) if (seen.every(q => Math.hypot(q.x - e.x, q.z - e.z) > apart)) { seen.push(e); yield e } }
  /** The closest place with something you have not tasted yet. */
  fresh(p: Vec, tasted: string[], r = 35, n = 1): Eatery[] { return [...this.near(p, r)].filter(e => menuOf(e).some(d => !tasted.includes(d.id))).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, n) }
}
