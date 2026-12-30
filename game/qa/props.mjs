import { RADIUS } from './walk.mjs'

// A capsule around the seat is a better fit than a circle around the middle of a bench.
function distanceTo(a,b,p) {
  const x = b.x-a.x, z = b.z-a.z
  const t = Math.max(0, Math.min(1, ((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z || 1)))
  return Math.hypot(p.x-a.x-t*x,p.z-a.z-t*z)
}

export function overlaps(a,b,o) {
  const r = RADIUS+o.radius
  if (!o.half) return distanceTo(a,b,o) < r
  const dx = Math.cos(o.a)*o.half, dz = -Math.sin(o.a)*o.half
  const s = {x:o.x-dx,z:o.z-dz}, t = {x:o.x+dx,z:o.z+dz}
  const side = (p,q,r) => (q.x-p.x)*(r.z-p.z)-(q.z-p.z)*(r.x-p.x)
  return (side(a,b,s)*side(a,b,t)<0 && side(s,t,a)*side(s,t,b)<0)
    || Math.min(distanceTo(s,t,a),distanceTo(s,t,b),distanceTo(a,b,s),distanceTo(a,b,t)) < r
}

class Grid {
  cells = new Map()
  cell(x) { return Math.floor(x/10) }
  add(o) {
    const k = this.cell(o.x)*65536+this.cell(o.z)
    if (!this.cells.has(k)) this.cells.set(k,[])
    this.cells.get(k).push(o)
  }
  *near(a,b,gap) {
    for (let i=this.cell(Math.min(a.x,b.x)-gap); i<=this.cell(Math.max(a.x,b.x)+gap); i++)
      for (let j=this.cell(Math.min(a.z,b.z)-gap); j<=this.cell(Math.max(a.z,b.z)+gap); j++)
        yield* this.cells.get(i*65536+j) ?? []
  }
}

function collect(g, report) {
  const { Matrix4, things, avenueBenches } = g.audit
  const objects = new Grid()
  const put = o => { objects.add(o); report.count('props') }
  for (const [x,z] of g.lights.spots) put({kind:'lamp',x,z,radius:0.1})
  for (const mesh of things.children) if (mesh.name === 'bench' || mesh.name === 'taxi sign') {
    for (let i=0; i<mesh.count; i++) {
      const m = new Matrix4()
      mesh.getMatrixAt(i,m)
      const [x,,z] = m.elements.slice(12)
      const bench = mesh.name === 'bench'
      put({x,z,kind:mesh.name,a:Math.atan2(m.elements[8],m.elements[0]),radius:bench?0.23:0.05,half:bench?0.62:0})
    }
  }
  for (const seat of avenueBenches()) put({...seat,kind:'bench',radius:0.24,half:0.48})
  // Use the nearby tree models rather than counting both levels of detail. Each copy
  // keeps just a transform and a reference to its shared mesh, not a copy of the vertices.
  const trees = g.scenery.distantTrees.concat(g.scenery.near.map(o=>o.mesh).filter(m=>m.isInstancedMesh && m.parent === g.scenery.group))
  for (const mesh of trees) {
    if (mesh.userData.beyond) continue
    const geo = mesh.geometry
    if (!geo.boundingBox) geo.computeBoundingBox()
    for (let i=0; i<mesh.count; i++) {
      const m = new Matrix4()
      mesh.getMatrixAt(i,m)
      const [x,y,z] = m.elements.slice(12)
      if (geo.boundingBox.max.y*m.elements[5] < 1.65 || Math.abs(y)>0.6) continue
      put({kind:'tree',x,z,radius:0.2,m,mesh})
    }
  }
  for (const list of g.clutter.cells.values()) for (const {kind,x,z,a} of list) {
    if (kind === 'parasol' || kind === 'tree') {
      put({kind,x,z,radius:kind==='tree'?0.28:0.05,mesh:g.clutter.copies[kind].mesh,
        m:new Matrix4().makeRotationY(a).setPosition(x,0,z)})
    } else if (kind === 'bench') put({kind,x,z,a,radius:0.23,half:0.58})
    else if (kind.startsWith('poster')) put({kind:'poster',x,z,a,radius:0.07,half:0.48})
    else if (['board','parking','noentry','speed'].includes(kind)) put({kind,x,z,radius:kind==='board'?0.28:0.04})
  }
  return objects
}

// Five rays across the shop's name from eye level. Foliage cutouts and the game's
// camera fade are shader effects: a hit on the mesh is a reason to look, not proof.
export function obstruction(audit, eye, shop, objects) {
  const ray = new audit.Raycaster(), {x,z,nx,nz,width} = shop
  const mesh = new audit.Mesh()
  ray.ray.origin.set(eye.x,1.65,eye.z)
  let hits = 0, last
  for (const u of [-0.32,-0.16,0,0.16,0.32]) {
    ray.ray.direction.set(x+u*width*nz,3.45,z-u*width*nx).sub(ray.ray.origin)
    ray.far = ray.ray.direction.length()
    ray.ray.direction.normalize()
    for (const o of objects) {
      // At this distance the shader folds the parasol away even if the player is behind the camera.
      if (o.kind === 'parasol' && Math.hypot(o.x-eye.x,o.z-eye.z) <= 1.35) continue
      mesh.geometry = o.mesh.geometry
      mesh.material = o.mesh.material
      mesh.matrixWorld.copy(o.m)
      if (ray.intersectObject(mesh,false).length) { hits++; last = o.kind; break }
    }
  }
  return hits >= 3 ? last : null
}

// The middle of the door in each picture of a shop front, as a share of its 256 pixels.
const DOORS = {8:204/256, 9:209/256, 11:64/256}

function* shops(g) {
  for (const [x,z,id,nx,nz] of g.audit.houseDoors) yield {x,z,id,nx,nz,width:4.4}
  for (const b of g.city.buildings) {
    if (!b.shops) continue
    let edge = 0
    for (const r of b.r) for (let i=0; i<r.length; i+=2,edge++) {
      const ids = b.shops[edge]
      if (!ids?.length) continue
      const j = (i+2)%r.length, dx = r[j]-r[i], dz = r[j+1]-r[i+1], length = Math.hypot(dx,dz)
      if (!length || !g.audit.unitsOf(b,i,b.e[edge],length)) continue
      for (const [k,id] of ids.entries()) {
        const t = (k+0.5)/ids.length
        const width = length/ids.length, door = ((DOORS[b.s === -3 ? 9 : g.audit.frontOf?.(b,i)] ?? 0.5)-0.5)*width
        yield {x:r[i]+dx*t,z:r[i+1]+dz*t,id,nx:-dz/length,nz:dx/length,width,door}
      }
    }
  }
}

// The middle of a house is far from every wall, so distance alone calls it free. Look at the whole drawn
// outline of long things: a scooter can stand outside with its back wheel in a shop window.
export function checkWalls(g, report) {
  // An older build used for comparing may not have this yet.
  const inside = g.audit.indoors?.(g.city) ?? (() => false)
  const bikes = ['scooter','motorbike','kick']
  for (const list of g.clutter.cells.values()) for (const {kind,x,z,a} of list) {
    report.count('standing things')
    if (inside(x,z)) { report.add('prop in building',{x,z},kind); continue }
    if (!bikes.includes(kind)) continue
    const geo = g.clutter.copies[kind].mesh.geometry
    if (!geo.boundingBox) geo.computeBoundingBox()
    const {min,max} = geo.boundingBox
    const at = (u,v) => ({x:x+u*Math.cos(a)+v*Math.sin(a),z:z-u*Math.sin(a)+v*Math.cos(a)})
    const [p,q,s,t] = [at(min.x,min.z),at(max.x,min.z),at(max.x,max.z),at(min.x,max.z)]
    if ([[p,q],[q,s],[s,t],[t,p],[p,s],[q,t]].some(([v,w]) => g.world.clear(v,w,0.4) < 1)) report.add('prop in wall',{x,z},kind)
  }
  for (const c of g.cars ?? []) if (inside(c.x,c.z)) report.add('prop in building',c,'car')
}

export function checkProps(g, report) {
  const objects = collect(g,report)
  function check(a,b,kind) {
    for (const o of objects.near(a,b,1.6)) if (overlaps(a,b,o))
      report.add('prop on '+kind,o,o.kind)
  }
  for (const shop of shops(g)) {
    report.count('shops')
    const at = d => ({x:shop.x+shop.nx*d,z:shop.z+shop.nz*d})
    const door = d => { const p = at(d), s = shop.door ?? 0; return {x:p.x+s*shop.nz,z:p.z-s*shop.nx} }
    check(door(0.35),door(1.5),'shop approach')
    const clear = p => g.world.clear(at(0.25),p,1.6)===1 && g.world.isFree(p.x,p.z,RADIUS)
    const eye = [4.5,3.5,2.5].map(at).find(clear)
    if (!eye) { report.count('no viewpoint'); continue }
    const nearby = [...objects.near(eye,shop,9)].filter(o=>o.mesh)
    report.count('sign views')
    if (!nearby.length) continue
    const kind = obstruction(g.audit,eye,shop,nearby)
    if (!kind) continue
    const alternatives = [-1.25,1.25].map(d=>({x:eye.x+d*shop.nz,z:eye.z-d*shop.nx})).filter(clear)
    if (alternatives.some(other=>!obstruction(g.audit,other,shop,nearby))) report.count('readable from side')
    else report.add('obscured sign',shop,kind+': '+g.audit.nameOf(shop.id))
  }
  return check
}
