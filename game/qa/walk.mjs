// Runs against a fully built ?manual game, not a second approximation of its map.
export const RADIUS = 0.35 // player on foot, main.ts
const STEP = 0.3, LANES = 4 // look up to 1.2 m either side of the centre line

export function displaced(world, p, mask) {
  // At exactly zero separation Collision.push has no normal. Probe just off that line.
  const shift = world.push({ x: p.x + 0.00001, z: p.z + 0.00002 }, RADIUS, mask)
  return !!(shift.x || shift.z)
}

// A gap in each row isn't enough: a walker must be able to get from one gap to the next.
// A clear centre line is the common case; only search the sides if it is blocked.
export function walkEdge(a, b, obstacle, canStep) {
  const x = b.x - a.x, z = b.z - a.z, d = Math.hypot(x, z)
  const n = Math.max(1, Math.ceil(d / STEP)), side = STEP / (d || 1)
  const at = (i, j) => ({ x: a.x + x * i / n - z * side * j, z: a.z + z * i / n + x * side * j })
  let last, hit
  for (let i = 0; i <= n; i++) {
    const p = at(i, 0), cause = obstacle(p) || (last && !canStep(last, p) && 'step')
    if (cause) { hit = { ...p, cause }; break }
    last = p
  }
  if (!hit) return null
  let prev
  for (let i = 0; i <= n; i++) {
    const row = Array.from({ length: 2 * LANES + 1 }, (_, j) => at(i, j - LANES))
    let open = false
    for (let k = 0; k < row.length;) {
      if (obstacle(row[k])) { row[k++] = null; continue }
      const start = k
      let connected = !prev
      do {
        if (prev?.[k] && canStep(prev[k], row[k])) connected = true
        k++
      } while (k < row.length && !obstacle(row[k]) && canStep(row[k - 1], row[k]))
      if (connected) open = true
      else row.fill(null, start, k)
    }
    if (!open) return { ...at(i, 0), cause: hit.cause, blocked: true }
    prev = row
  }
  return { ...hit, blocked: false }
}

export function scanWalks(g, report, inspect) {
  const { world, audit, rock } = g, { points } = g.walkers.walks, mask = audit.STREET | audit.THINGS
  const obstacle = p => displaced(world, p, mask) ? 'collision' : world.overWater(p.x, p.z) ? 'water' : null
  const canStep = (a, b) => {
    if (world.clear(a, b, 0, mask) < 1) return false
    if (!rock?.covers(b.x, b.z)) return true
    const to = { ...b }
    rock.walk(a, to)
    return Math.hypot(to.x - b.x, to.z - b.z) < 0.02
  }
  for (const [i, a] of points.entries()) for (const link of a.to) {
    if (link.n <= i) continue // the graph has both directions
    const b = points[link.n], name = link.kind
    report.count(name)
    const hit = walkEdge(a, b, obstacle, canStep)
    if (hit) report.add(hit.blocked ? 'blocked' : 'detour', hit, name + ': ' + hit.cause)
    inspect?.(a, b, name === 'along' ? 'pavement' : name === 'cross' ? 'crossing' : name)
  }
  for (const { id, door } of g.interiors.rooms) {
    report.count('doors')
    const outside = { x: door.x - 1.5 * Math.sin(door.heading), z: door.z - 1.5 * Math.cos(door.heading) }
    inspect?.(door, outside, 'door')
    const hit = walkEdge(door, outside, obstacle, canStep)
    if (hit) report.add(hit.blocked ? 'blocked door' : 'door detour', hit, id)
  }
}
