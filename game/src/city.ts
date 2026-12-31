import { download } from './loading'
/** Shape of world/city.json, written by mapbuilder/build_city.py. */
export type Ring = number[] // x, z, x, z...
export interface Place { n: string; x: number; z: number; k: number; shop?: boolean }
/** s = style, -1 is plain stone. e = walls: -1 street, 0 open, else covered up to that height. shops = what assignShops found, one list per wall. */
export interface Building { h: number; s: number; r: Ring[]; e: number[]; /** Open parts of walls that a neighbour covers only partly: wall, from, to (metres along it), lower end. */ g?: number[]; shops?: (number[] | null)[];
  /** Walls at street level where the upper storeys overhang a recessed front. Only for collisions. */
  foot?: Ring[]
  /** A real house of the old town: its number, the colour of its plain walls, and on one part the lines and heights of its fronts and its shops. See oldtown.ts. Its walls have -2 in e. */
  own?: number; side?: string; bare?: boolean; f?: number; line?: [number, number][][]; tops?: number[]; ids?: number[] }
export interface City {
  formatVersion: 8
  name: string
  sample: boolean
  bounds: [number, number, number, number] // around the whole area
  area: Ring // where you can go
  cut: Ring[] // the motorway runs down here
  motorway: number[][]
  highway?: number[][] // the MU-33 outside the western edge, at the height of the streets
  tram: number[][]
  spawn: [number, number, number] // x, z, heading
  buildings: Building[]
  surfaces: { k: 'road' | 'path' | 'park' | 'pave' | 'water' | 'lot' | 'tram' | 'field' | 'slab' | 'pool'; r: Ring[]; /** A football pitch. */ mown?: true; /** Real stones, see STONES in chunk.ts, and how their pattern lies: x, z, angle. */ m?: string; t?: [number, number, number] }[]
  river: Ring[] // whole river, also below bridges
  deck: Ring[]
  rails: number[][]
  landmarks: { k: string; x: number; z: number; a: number; tower: [number, number] }[]
  places: Place[]
  street: Record<'signals' | 'taxis' | 'stops' | 'benches' | 'fountains', [number, number][]>
  police: [number, number] | []
  roads: { n: string; w: number; c: 0 | 1; o: -1 | 0 | 1; j: 0 | 1; p: number[] }[]
  trees: number[]
  groves: number[] // citrus trees in the fields
  palms?: number[] // in front of the stadium
  hill?: { low: number[][]; high: number[][]; paths: { w: number; p: number[] }[] } // the rock of Monteagudo, for the maps
  planted?: number[] // x, z, kind, size, height, level: trees placed by hand
  /** The names above the shops, see signs.ts. */
  signs?: import('./signs').Signs
  /** Doors of the houses, churches and palaces that are drawn by hand. */
  doors?: import('./recess').Door[]
  masts?: number[] // x, z, direction: tall lamps on the car parks in the north
  /** Real surroundings, only to look at. */
  outer: {
    bounds: City['bounds']; area: Ring; surfaces: City['surfaces']; buildings: City['buildings']; river: Ring[]; trees: number[]
    roads: { w: number; p: number[] }[]
  }
  attribution: string[]
}

/** Size of the map file in bytes, see vite.config.ts. */
declare const MAP_SIZE: number
export async function loadCity(progress: (share: number) => void = () => {}): Promise<City> {
  const get = async (cache: RequestCache) => {
    const res = await fetch('./world/city.json', { cache })
    if (!res.ok) throw new Error(`City file missing (${res.status})`)
    return JSON.parse(new TextDecoder().decode(await download(res, MAP_SIZE, progress))) as City
  }
  let city = await get('default')
  if (city.formatVersion !== 8) city = await get('reload') // the browser still had the map of an older version
  if (city.formatVersion !== 8) throw new Error('City file has an unknown format')
  return city
}

/** Outlines followed by their holes, told apart by the direction they run in. */
export function groupRings(rings: Ring[]): Ring[][] {
  const out: Ring[][] = []
  for (const r of rings) {
    let area = 0
    for (let i = 0; i < r.length; i += 2) {
      const j = (i + 2) % r.length
      area += r[i] * r[j + 1] - r[j] * r[i + 1]
    }
    if (area < 0 || !out.length) out.push([r])
    else out[out.length - 1].push(r)
  }
  return out
}

/** Repeatable random numbers, so the city looks the same every time. */
export function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
