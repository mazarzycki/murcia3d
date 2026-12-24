/** Shape of world/city.json, written by mapbuilder/build_city.py. */
export type Ring = number[] // x, z, x, z...
export interface City {
  formatVersion: 1
  name: string
  sample: boolean
  bounds: [number, number, number, number]
  spawn: [number, number]
  buildings: { h: number; s: number; r: Ring[] }[]
  surfaces: { k: 'road' | 'path' | 'park' | 'pave' | 'water'; r: Ring[] }[]
  river: Ring[]
  roads: { n: string; w: number; c: 0 | 1; p: number[] }[]
  trees: number[]
  attribution: string[]
}

export async function loadCity(): Promise<City> {
  const res = await fetch('./world/city.json')
  if (!res.ok) throw new Error(`City file missing (${res.status})`)
  const city = (await res.json()) as City
  if (city.formatVersion !== 1) throw new Error('City file has an unknown format')
  return city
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
