import { scanWalks } from './walk.mjs'
import { cityGeometry } from './geometry.mjs'
import { checkFloors } from './floors.mjs'
import { checkProps, checkWalls } from './props.mjs'

export function scan(g) {
  const { audit, city } = g
  if (city.sample || !audit) throw Error('Build the real map and the game with the manual audit hooks first')
  const counts = {}, findings = [], seen = new Set()
  const report = {
    count(key, n = 1) { counts[key] = (counts[key] ?? 0) + n },
    add(kind, { x, z }, detail) {
      if (!Number.isFinite(x + z)) throw Error('Invalid location: ' + kind)
      const id = [kind, Math.round(x), Math.round(z), detail].join('|')
      if (seen.has(id)) return
      seen.add(id)
      findings.push({ kind, x: +x.toFixed(2), z: +z.toFixed(2), detail, street: audit.streetAt(city, x, z) })
    },
  }
  // The game normally finishes only one nearby front per frame. Visit all of them before walking.
  const { solids } = audit
  for (let n = solids.jobs.length; n > 0; n--) {
    solids.step(solids.jobs[0])
    if (solids.jobs.length !== n - 1) throw Error('Could not prepare building collisions')
  }
  const ground = cityGeometry(g, report)
  const floor = checkFloors(g, ground, report), props = checkProps(g, report)
  checkWalls(g, report)
  scanWalks(g, report, (a,b,kind) => { floor(a,b,kind); props(a,b,kind) })
  for (const key of ['along','corner','cross','doors','fronts','paved areas','floor probes','hill stairways','hill probes','quay probes','props','standing things','sign views']) {
    if (!counts[key]) throw Error('Incomplete city audit: no '+key)
  }
  return { counts, findings }
}
