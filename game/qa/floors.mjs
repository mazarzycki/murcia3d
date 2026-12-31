import { Ground, indexMesh, meshArrays } from './geometry.mjs'
import { displaced } from './walk.mjs'

// Scan horizontal spans, not the bounding rectangle: some squares surround a building or garden.
export function spans(rings, visit, spacing = 1.5) {
  let lo = Infinity, hi = -Infinity
  for (const r of rings) for (let k=1; k<r.length; k+=2) { lo = Math.min(lo,r[k]); hi = Math.max(hi,r[k]) }
  const rows = Math.max(1, Math.ceil((hi-lo)/spacing))
  for (let row=0; row<rows; row++) {
    const z = lo + (row + 0.5)*(hi-lo)/rows, xs = []
    for (const r of rings) for (let i=0, j=r.length-2; i<r.length; j=i,i+=2) {
      if ((r[i+1]>z) !== (r[j+1]>z)) xs.push(r[i]+(z-r[i+1])*(r[j]-r[i])/(r[j+1]-r[i+1]))
    }
    xs.sort((a,b)=>a-b)
    for (let k=0; k+1<xs.length; k+=2) visit({x:xs[k],z},{x:xs[k+1],z})
  }
}

export function support(feet, surface, limit = 0.2) {
  if (surface === null) return 'missing floor'
  if (feet-surface > limit) return 'floating'
  if (surface-feet > limit) return 'sinking'
  return null
}

// Map vertices are rounded to centimetres. A split edge can miss its
// neighbour by half a grid cell, and so can the neighbour: up to 1 cm.
// Require level paving on *both* sides.
function pavingSeam(ground,x,z) {
  const d = Math.SQRT1_2
  for (const [dx,dz] of [[1,0],[0,1],[d,d],[d,-d]]) for (const t of [0.005,0.003,0.007,0.001,0.009]) { // the point can lie nearer to one side
    const a = ground.below(x-dx*t,z-dz*t,0.5), b = ground.below(x+dx*(0.01-t),z+dz*(0.01-t),0.5)
    if (a !== null && b !== null && Math.abs(a-b) <= 0.01 && !support(0,a) && !support(0,b)) return true
  }
  return false
}

export function checkFloors(g, ground, report) {
  const { world, audit, rock } = g, mask = audit.STREET | audit.THINGS
  const land = new Ground(), steps = new Ground(), wall = new Ground()
  for (const place of [audit.malecon, audit.silk]) for (const mesh of place?.group.children ?? []) if (mesh.geometry?.attributes.position) indexMesh(meshArrays(mesh),wall)
  if (rock) for (const mesh of rock.group.children) indexMesh(meshArrays(mesh),mesh.userData.reach ? steps : land)
  // Only keep the first bad point per small patch, even when several routes cross it.
  const seen = new Set()
  function issue(kind, p, where) {
    const id = [kind, Math.floor(p.x/4), Math.floor(p.z/4)].join('/')
    if (!seen.has(id)) { seen.add(id); report.add(kind,p,where) }
  }
  function line(a,b,kind) {
    const square = kind === 'square', d = Math.hypot(b.x-a.x,b.z-a.z)
    const n = Math.max(1,Math.ceil(d/(square ? 1.5 : 0.6)))
    let open = 0
    for (let i=0; i<n; i++) {
      const t = (i+0.5)/n, x = a.x+(b.x-a.x)*t, z = a.z+(b.z-a.z)*t, p = {x,z}
      if (rock?.covers(x,z) || world.overWater(x,z) || displaced(world,p,mask)) continue
      open++
      report.count('floor probes')
      const y = g.rise(p)
      // The first steps extend beyond the hill mask onto the pavement. Use
      // the highest surface underfoot, not just the soil beneath the stairs.
      let surface = ground.below(x,z,y+0.5)
      if (rock && y > 0) for (const mesh of [land,steps]) {
        const h = mesh.below(x,z,y+0.5)
        if (h !== null && (surface === null || h > surface)) surface = h
      }
      if (y > 0) { // stairs of the Malecón, stage in the Jardín de la Seda
        const h = wall.below(x,z,y+0.05)
        if (h !== null && (surface === null || h > surface)) surface = h
      }
      if (surface === null && y === 0 && pavingSeam(ground,x,z)) {
        report.count('paving seams')
        continue
      }
      const problem = support(y,surface)
      if (problem && !world.atEdge(p)) issue(problem,p,kind)
    }
    return open
  }
  for (const s of g.city.surfaces) {
    if ((s.k !== 'pave' && s.k !== 'path') || s.m === 'dug') continue
    report.count('paved areas')
    let open = 0, middle, area = 0
    spans(s.r, (a,b) => {
      open += line(a,b,'square')
      if (b.x-a.x>2) {
        area += b.x-a.x
        middle = {x:(a.x+b.x)/2,z:a.z}
      }
    })
    // Don't report a flowerbed, a narrow kerb or a single bench in an otherwise open plaza.
    if (!open && area >= 8 && (!s.m || s.m === 'walk') && !world.atEdge(middle)
      && !rock?.covers(middle.x,middle.z) && !world.overWater(middle.x,middle.z))
      issue('blocked paving',middle,s.k)

  }
  if (rock) {
    for (const path of rock.paths) {
      const stair = path.k === 'steps'
      report.count(stair ? 'hill stairways' : 'hill paths')
      const q = path.p
      for (let j=2; j<q.length; j+=2) {
        const a = {x:q[j-2], z:q[j-1]}, dx = q[j]-a.x, dz = q[j+1]-a.z
        const n = Math.max(1,Math.ceil(Math.hypot(dx,dz)/0.1))
        let prev = a
        for (let i=1; i<=n; i++) {
          // Sample inside each interval: the very last vertex can belong to the adjoining path.
          const t = (i-0.5)/n, x = a.x+dx*t, z = a.z+dz*t, p = {x,z}, to = {...p}
          const y = rock.at(x,z), tread = stair && y > 0.1
          rock.walk(prev,to)
          if (Math.hypot(to.x-x,to.z-z) > 0.02 || displaced(world,p,mask)) issue('blocked hill path',p,path.k)
          const h = (tread ? steps : land).below(x,z,y+0.5)
          if (tread || y > 0.1) {
            const problem = support(y,h,tread ? 0.15 : 0.2)
            if (problem) issue(tread && h === null ? 'missing stair' : problem,p,'Monteagudo: '+path.k)
          }
          report.count('hill probes')
          prev = p
        }
      }
    }
  }
  if (audit.segura) {
    const quay = new Ground(), c = Math.cos(-0.239), s = Math.sin(-0.239)
    for (const mesh of audit.segura.group.children.slice(0,2)) indexMesh(meshArrays(mesh),quay)
    // An independent route from the bank to the floating stage and back, in 5 cm steps.
    let y = 0, misses = 0
    for (let i=0; i<=428; i++) {
      const u = -8.2 + Math.min(i,428-i)*0.05, v = -1.45
      const p = { x:-157.6+c*u+s*v, z:121.7-s*u+c*v, y, vy:0 }
      const floor = audit.segura.quay.floor(p)
      report.count('quay probes')
      if (floor === null || Math.abs(floor-y) > 0.2) issue('missing stair',p,'Segura: floor discontinuity')
      if (floor === null) continue
      y = floor
      if (displaced(world,p,y < -0.6 ? audit.QUAY : mask)) issue('blocked stair',p,'Segura')
      // At a stone lip a single point can hit the neighbouring tread. A gap must persist for 10 cm.
      misses = support(y,quay.below(p.x,p.z,y+0.25),0.12) ? misses+1 : 0
      if (misses === 3) issue('missing stair',p,'Segura: tread mismatch')
    }
  }
  return line
}
