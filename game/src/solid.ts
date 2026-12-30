import type { City } from './city'
import type { Collision, Vec } from './collision'
import { Batch } from './chunk'
import { drawHall, hallOf } from './condomina'
import { drawFronts, heightOf, lookOf } from './granvia'
import { drawHouse } from './oldtown'

/** Height above the ground where a model is cut to see where it stands in your way. */
const HIP = 0.8

/**
 * Columns, porches and stone bases stand in front of the plain outline of a building. This cuts the drawn model at the height of a hip,
 * and makes every line of the cut that lies outside the walls solid. So you cannot walk into anything that you can see.
 */
export function cut(world: Collision, pos: ArrayLike<number>, idx: ArrayLike<number> | null) {
  const n = idx ? idx.length : pos.length / 3, done = new Set<string>()
  for (let t = 0; t + 2 < n; t += 3) {
    const v = [0, 1, 2].map(k => (idx ? idx[t + k] : t + k) * 3), y = v.map(i => pos[i + 1] - HIP), at: number[] = []
    if ((y[0] > 0) === (y[1] > 0) && (y[1] > 0) === (y[2] > 0)) continue
    for (let k = 0; k < 3; k++) {
      const a = v[k], b = v[(k + 1) % 3], p = y[k], q = y[(k + 1) % 3]
      if (p > 0 !== q > 0) { const s = p / (p - q); at.push(pos[a] + (pos[b] - pos[a]) * s, pos[a + 2] + (pos[b + 2] - pos[a + 2]) * s) }
    }
    if (at.length !== 4 || Math.hypot(at[2] - at[0], at[3] - at[1]) < 0.04) continue
    const key = at.map(q => Math.round(q * 10)), one = `${key[0]},${key[1]}`, two = `${key[2]},${key[3]}`, name = one < two ? one + two : two + one
    if (done.has(name)) continue
    done.add(name)
    // Lines along the wall are the wall itself. One that only crosses it, like the slanted side of a pier, still stands in your way.
    const long = Math.hypot(at[2] - at[0], at[3] - at[1]), along = long < 0.6 ? [0.5] : [0.15, 0.5, 0.85]
    if (along.every(s => { const off = world.push({ x: at[0] + (at[2] - at[0]) * s + 0.003, z: at[1] + (at[3] - at[1]) * s + 0.002 }, 0.12); return off.x || off.z })) continue
    world.addThing(at)
  }
}

/** The fronts that are drawn piece by piece near you: their columns become solid when you come close. */
export class Solids {
  private jobs: { x: number; z: number; draw: () => Batch[] }[] = []
  constructor(city: City, private world: Collision) {
    for (const b of city.buildings) {
      const hall = hallOf(b), look = lookOf(b), r = b.r[0], n = r.length / 2
      if (!hall && !look?.temple && !look?.pillars && b.f === undefined) continue
      let x = 0, z = 0
      for (let i = 0; i < r.length; i += 2) { x += r[i] / n; z += r[i + 1] / n }
      this.jobs.push({ x, z, draw: () => {
        const body = new Batch(), mid = new Batch(), rest = new Batch()
        if (b.f !== undefined) drawHouse(b, body, mid, rest, rest, undefined, world)
        else if (hall) drawHall(hall, b, body, () => mid, rest)
        else drawFronts(look!.tall ? { ...b, h: heightOf(b, look!), e: b.e.map(k => (k > 0 ? k * look!.tall! : k)) } : b, look!, body, mid, rest, rest)
        return [body, mid]
      } })
    }
  }
  step(me: Vec) {
    const i = this.jobs.findIndex(j => Math.hypot(j.x - me.x, j.z - me.z) < 190)
    if (i >= 0) for (const b of this.jobs.splice(i, 1)[0].draw()) cut(this.world, b.pos, b.idx)
  }
}
