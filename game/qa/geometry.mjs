// Look at the actual indexed triangles, not just the building footprints that made the collisions.
const HIP = 0.8, CELL = 8
const bin = x => Math.floor(x / CELL)
const key = (i, j) => i * 65536 + j

// Store the planes and their XZ projections, not the whole city's vertex buffers.
export class Ground {
  cells = new Map()
  triangle(p, a, b, c) {
    const x = p[a], z = p[a+2], y = p[a+1]
    const ux = p[b]-x, uz = p[b+2]-z, vx = p[c]-x, vz = p[c+2]-z
    const det = ux * vz - vx * uz
    if (Math.abs(det) < 1e-8) return
    const face = { x, z, y, ux: ux/det, uz: uz/det, vx: vx/det, vz: vz/det, uy: p[b+1]-y, vy: p[c+1]-y }
    for (let i = bin(Math.min(x,p[b],p[c])); i <= bin(Math.max(x,p[b],p[c])); i++) {
      for (let j = bin(Math.min(z,p[b+2],p[c+2])); j <= bin(Math.max(z,p[b+2],p[c+2])); j++) {
        const k = key(i,j)
        if (!this.cells.has(k)) this.cells.set(k, [])
        this.cells.get(k).push(face)
      }
    }
  }
  below(x,z,top) {
    let y = null
    for (const f of this.cells.get(key(bin(x),bin(z))) ?? []) {
      const dx = x - f.x, dz = z - f.z
      const u = dx*f.vz - dz*f.vx, v = dz*f.ux - dx*f.uz
      if (u < -1e-6 || v < -1e-6 || u+v > 1.000001) continue
      const h = f.y + u*f.uy + v*f.vy
      if (h <= top && (y === null || h > y)) y = h
    }
    return y
  }
}

// An independent horizontal slice. Unlike solid.cut this keeps even the parts already
// covered by the collision outline: that's exactly where invisible walls can occur.
export function indexMesh({pos:p, idx}, ground, slice, street = false) {
  const size = idx ? idx.length : p.length / 3
  for (let i = 0; i < size; i += 3) {
    const a = 3*(idx ? idx[i] : i), b = 3*(idx ? idx[i+1] : i+1), c = 3*(idx ? idx[i+2] : i+2)
    const lo = Math.min(p[a+1],p[b+1],p[c+1]), hi = Math.max(p[a+1],p[b+1],p[c+1])
    if (!Number.isFinite(lo + hi + p[a] + p[b] + p[c] + p[a+2] + p[b+2] + p[c+2])) throw Error('Invalid triangle')
    // Include all the treads up to the 90 cm school landing, not just the first few.
    if (ground && (!street || hi <= 0.91)) ground.triangle(p,a,b,c)
    if (!slice || lo > HIP || hi <= HIP) continue
    const line = []
    const cut = (j,k) => {
      if ((p[j+1] > HIP) === (p[k+1] > HIP)) return
      const t = (HIP - p[j+1]) / (p[k+1] - p[j+1])
      line.push(p[j] + t*(p[k]-p[j]), p[j+2] + t*(p[k+2]-p[j+2]))
    }
    cut(a,b); cut(b,c); cut(c,a)
    if (Math.hypot(line[0]-line[2],line[1]-line[3]) > 0.001) slice.addRail(line)
  }
}

export function meshArrays(mesh) {
  return { pos: mesh.geometry.attributes.position.array, idx: mesh.geometry.index?.array }
}

// Two parts of one building can share a wall at street level. A tower drawn
// above their joint is not an entrance. Check both sides, respecting courtyards.
function inside(rings, x, z) {
  let hit = false
  for (const r of rings) for (let i=0, j=r.length-2; i<r.length; j=i,i+=2) {
    if ((r[i+1]>z) !== (r[j+1]>z) && x < (r[j]-r[i])*(z-r[i+1])/(r[j+1]-r[i+1])+r[i]) hit = !hit
  }
  return hit
}

function shared(parts, x, z, nx, nz) {
  if (!parts || parts.length < 2) return false
  const outward = parts.find(b => inside(b.r,x+nx*0.2,z+nz*0.2))
  return outward && parts.some(b => b !== outward && inside(b.r,x-nx*0.2,z-nz*0.2))
}

// Cast perpendicular to a street-facing front. Require a player-wide mismatch:
// an inset shop window, a thin cornice or a gap at a shared vertex is not a doorway.
export function front(a, b, drawn, world, mask, report, name, parts) {
  const dx = b.x-a.x, dz = b.z-a.z, length = Math.hypot(dx,dz)
  if (length < 0.7) return
  report.count('fronts')
  const n = Math.ceil(length / 0.3), nx = -dz/length, nz = dx/length
  let run = 0, last, issue = false
  for (let i = 0; i < n; i++) {
    const x = a.x + dx*(i+0.5)/n, z = a.z + dz*(i+0.5)/n
    const at = d => ({ x:x+nx*d, z:z+nz*d })
    const from = at(1.5), to = at(-1.5)
    let solid = world.clear(from,to,HIP,mask), visible = drawn.clear(from,to,HIP), reach = 3
    if (solid === 1 && visible === 1) {
      // A recessed shop or passage still needs a solid back wall.
      const back = at(-3.5)
      solid = world.clear(to,back,HIP,mask)
      visible = drawn.clear(to,back,HIP)
      reach = 2
    } else if (visible === 1) {
      // The short ray can *start inside* a projecting buttress or plinth.
      // Check the approach from the street, before judging the hidden outline.
      const street = at(3.5)
      const face = drawn.clear(street,from,HIP), barrier = world.clear(street,from,HIP,mask)
      if (face < 1 && barrier < 1 && Math.abs(face-barrier)*2 < 0.12) {
        report.count('projecting stone probes')
        solid = barrier
        visible = face
        reach = 2
      }
    }
    let kind = null
    if (solid !== visible && !shared(parts,x,z,nx,nz)) {
      if (solid === 1) kind = 'walk-through wall'
      else if (visible === 1) kind = 'invisible wall'
      else if (Math.abs(solid-visible)*reach > 0.5) kind = 'front offset'
    }
    if (kind !== last) run = 0
    run++
    if (kind && run === Math.ceil(0.65*n/length)) {
      report.add(kind,{x,z},name)
      issue = true
    }
    last = kind
  }
  return issue
}

function emptyWorld(g) {
  return new g.world.constructor({area:[],buildings:[],trees:[],groves:[],rails:[],river:[],deck:[]})
}

export function scanFronts(g, report, drawn) {
  const { audit, city, world } = g, mask = audit.STREET | audit.THINGS
  // Positive control: on a matching real front remove the drawing and then the barrier
  // from the comparison, never from the game. Fail the audit if either regression slips by.
  const blank = emptyWorld(g)
  let control = false
  const parts = new Map()
  for (const b of city.buildings) if (b.own !== undefined) {
    if (!parts.has(b.own)) parts.set(b.own,[])
    parts.get(b.own).push(b)
  }
  function check(a,b,name,house) {
    const issue = front(a,b,drawn,world,mask,report,name,house)
    if (control || issue !== false) return
    const found = new Set(), test = {count(){},add:kind=>found.add(kind)}
    front(a,b,blank,world,mask,test,name,house)
    front(a,b,drawn,blank,mask,test,name,house)
    control = found.has('invisible wall') && found.has('walk-through wall')
  }
  for (const b of city.buildings) {
    if (b.line) {
      for (const line of b.line) for (let i=1; i<line.length; i++) {
        const [x,z] = line[i-1], [xx,zz] = line[i]
        check({x,z},{x:xx,z:zz},audit.HOUSES[b.f].name,parts.get(b.f))
      }
    } else {
      const name = audit.isCathedral(b) ? 'Cathedral' : audit.hallOf(b) || (audit.lookOf(b) && 'detailed building')
      if (!name) continue
      let k = 0
      for (const ring of b.r) for (let i=0; i<ring.length; i+=2) {
        const j = (i+2)%ring.length
        if (b.e[k++] === -1) check({x:ring[i],z:ring[i+1]}, {x:ring[j],z:ring[j+1]},name)
      }
    }
  }
  if (!control) throw Error('Failed to detect a deliberately removed real front')
  report.count('wall controls',2)
}

export function cityGeometry(g, report) {
  const ground = new Ground()
  const drawn = emptyWorld(g)
  for (const part of g.scenery.parts.values()) {
    if (!part.ground.length && !part.buildings.length) continue
    const chunk = g.audit.buildChunk(part)
    if (chunk.body) indexMesh(chunk.body,ground,drawn,true)
    for (const item of chunk.fine) indexMesh(item.a,null,drawn)
    report.count('tiles')
  }
  for (const mesh of g.scenery.standOut) indexMesh(meshArrays(mesh),null,drawn)
  scanFronts(g,report,drawn)
  return ground
}
