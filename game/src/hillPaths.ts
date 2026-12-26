import type { Carver, P3 } from './carver'

/** A way up the rock, made by mapbuilder/build_hill.py: width, kind, points as x, z, x, z... and a height for each point. */
export interface HillPath { w: number; k: 'steps' | 'path'; p: number[]; h: number[] }
type Spot = { x: number; z: number; nx: number; nz: number; y: number }
const IRON = '#3d3a36'

/** The point after `s` metres on the path. nx, nz point to its left edge. */
function along(q: HillPath) {
  const n = q.h.length, run = [0], nx: number[] = [], nz: number[] = [], X = (i: number) => q.p[i * 2], Z = (i: number) => q.p[i * 2 + 1]
  for (let i = 1; i < n; i++) run.push(run[i - 1] + Math.hypot(X(i) - X(i - 1), Z(i) - Z(i - 1)))
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = X(b) - X(a), dz = Z(b) - Z(a), l = Math.hypot(dx, dz) || 1; nx.push(dz / l); nz.push(-dx / l) }
  const at = (s: number): Spot => {
    let i = 0
    while (i < n - 2 && run[i + 1] < s) i++
    const k = Math.max(0, Math.min(1, (s - run[i]) / (run[i + 1] - run[i] || 1))), m = (a: number, b: number) => a + (b - a) * k
    return { x: m(X(i), X(i + 1)), z: m(Z(i), Z(i + 1)), nx: m(nx[i], nx[i + 1]), nz: m(nz[i], nz[i + 1]), y: m(q.h[i], q.h[i + 1]) }
  }
  return { at, long: run[n - 1] }
}
/** How far a point is from the middle of a path. */
export function offPath(q: HillPath, x: number, z: number) {
  let best = 1e9
  for (let i = 0; i + 3 < q.p.length; i += 2) {
    const ax = q.p[i], az = q.p[i + 1], dx = q.p[i + 2] - ax, dz = q.p[i + 3] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t))
  }
  return best
}

/**
 * Handrails: beside all steps on the side of the valley, and wherever the ground falls away next to a path. They leave an opening where
 * another path arrives. Each one is a line of x, height, z. You cannot walk through them, so the collisions use the same lines.
 */
export function handrails(paths: HillPath[], ground: (x: number, z: number) => number): P3[][] {
  const out: P3[][] = [], STEP = 0.9
  for (const q of paths) {
    const { at, long } = along(q), n = Math.floor(long / STEP), spots = Array.from({ length: n + 1 }, (_, i) => at((i / n) * long))
    const fall = [1, -1].map(s => spots.map(o => o.y - Math.min(...[2.2, 3.2, 4.4].map(d => ground(o.x + o.nx * s * (q.w / 2 + d), o.z + o.nz * s * (q.w / 2 + d))))))
    const sum = (f: number[]) => f.reduce((a, b) => a + Math.max(-3, Math.min(3, b)), 0), valley = sum(fall[0]) > sum(fall[1]) ? 0 : 1
    for (const side of [0, 1]) {
      const want = spots.map((o, i) => o.y > 0.4 && (q.k === 'steps' && side === valley ? true : fall[side][i] > (q.k === 'steps' ? 1.2 : 1.7)))
      const runs = (value: boolean, least: number) => { for (let i = 0, from = 0; i <= n + 1; i++) if (i > n || want[i] !== want[from]) { if (want[from] === value && i - from < least && (value || (from > 0 && i <= n))) want.fill(!value, from, i); from = i } }
      runs(false, 9); runs(true, 5)
      const s = side ? -1 : 1, line = spots.map((o): P3 => [o.x + o.nx * s * (q.w / 2 + 0.14), o.y, o.z + o.nz * s * (q.w / 2 + 0.14)])
      line.forEach((p, i) => { if (paths.some(o => o !== q && offPath(o, p[0], p[2]) < o.w / 2 + 0.5)) want[i] = false })
      for (let i = 0, run: P3[] = []; i <= n + 1; i++) { if (i <= n && want[i]) run.push(line[i]); else { if (run.length > 2) out.push(run); run = [] } }
    }
  }
  return out
}
export function drawRails(f: Carver, rails: P3[][]) {
  f.colour = IRON; f.blocks = 0
  for (const line of rails) {
    for (const h of [0.52, 1]) f.bar(line.map(([x, y, z]): P3 => [x, y + h, z]), () => (h === 1 ? 0.032 : 0.022), 5)
    line.forEach(([x, y, z], i) => { if (i % 2 === 0 || i === line.length - 1) f.bar([[x, y - 0.35, z], [x, y + 1, z]], () => 0.034, 5) })
  }
}

/** Stone steps from edge to edge of the path, without gaps: each is as high as the ground needs, with closed sides that reach into the rock. */
export function drawSteps(f: Carver, paths: HillPath[]) {
  f.blocks = 0
  for (const q of paths) if (q.k === 'steps') {
    const { at, long } = along(q), cuts = [0]
    while (cuts[cuts.length - 1] < long - 0.15) {
      const from = cuts[cuts.length - 1]; let to = from
      do to += 0.05; while (to < long && Math.abs(at(to).y - at(from).y) < 0.17 && to - from < 1.5)
      cuts.push(Math.min(to, long))
    }
    cuts[cuts.length - 1] = long
    let before = at(0).y - 0.3
    cuts.forEach((s1, k) => {
      if (!k) return
      const a = at(cuts[k - 1]), b = at(s1), y = (a.y + b.y) / 2 + 0.02
      if (Math.max(a.y, b.y) < 0.06) { before = 0; return }
      const p = (o: Spot, s: number, h: number, out = 0): P3 => [o.x + o.nx * s * (q.w / 2 + out), h, o.z + o.nz * s * (q.w / 2 + out)], low = Math.min(a.y, b.y) - 0.9
      f.dim = 0.94 + 0.1 * Math.abs(Math.sin(k * 12.9898) % 1)
      f.colour = '#bdb09a'; f.quad(p(a, 1, y), p(a, -1, y), p(b, -1, y), p(b, 1, y))
      f.colour = '#9d907b'; f.quad(p(a, -1, before), p(a, 1, before), p(a, 1, y), p(a, -1, y))
      f.colour = '#a4967f'; for (const s of [1, -1]) f.quad(p(a, s, low), p(b, s, low), p(b, s, y), p(a, s, y))
      before = y
    })
    const e = at(long), p = (s: number, h: number): P3 => [e.x + e.nx * s * q.w / 2, h, e.z + e.nz * s * q.w / 2]
    f.quad(p(1, e.y - 0.9), p(-1, e.y - 0.9), p(-1, before), p(1, before))
  }
  f.dim = 1
}
