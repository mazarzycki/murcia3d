import { readFileSync } from 'node:fs'
import { Batch } from '../src/chunk'
import { Front } from '../src/fronts'
import { addOldTown, drawHouse, HOUSES } from '../src/oldtown'
import { addMuseum } from '../src/mubam'
import { cut, Solids } from '../src/solid'
import { expect, test } from 'vitest'
import { porch } from '../src/nooks'
import { indoors } from '../src/indoors'
import { inTheWay, Signs } from '../src/signs'
import { carve, setBack } from '../src/recess'
import { Collision, STREET, THINGS } from '../src/collision'
import { Navigation } from '../src/navigation'
import { Sidewalks } from '../src/sidewalks'
import { Clutter } from '../src/clutter'
import { furniture } from '../src/street'
import { Tram } from '../src/tram'
import { Lights } from '../src/lamps'
import { FLORES_LAMPS } from '../src/flowersquare'
import { CATALINA_LAMPS } from '../src/catalinasquare'
import { EULALIA_LAMPS } from '../src/eulaliasquare'
import { JUAN_LAMPS } from '../src/sanjuan'
import { DIG_LAMPS } from '../src/dig'
import { displaced, walkEdge, scanWalks } from '../qa/walk.mjs'
import { Ground, front, indexMesh } from '../qa/geometry.mjs'
import { spans, support, checkFloors } from '../qa/floors.mjs'
import * as THREE from 'three'
import { obstruction, overlaps } from '../qa/props.mjs'

const street = () => new Collision({ area: [-10,-10, 10,-10, 10,10, -10,10], buildings: [], trees: [], groves: [], rails: [], river: [], deck: [] })
const a = {x:-4,z:0}, b = {x:4,z:0}
const check = w => walkEdge(a,b, p => displaced(w,p,STREET | THINGS) && 'collision', (s,t) => w.clear(s,t,0,STREET | THINGS) === 1)

test('a pole needs a detour, a missing passage blocks the pavement', () => {
  const w = street()
  expect(check(w)).toBeNull()
  w.addPost(0,0)
  expect(check(w)).toMatchObject({blocked:false})
  w.addThing([2,-2,2,2])
  expect(check(w)).toMatchObject({blocked:true})
})

test('an opening that jumps through a wall is not a continuous route', () => {
  const pass = p => p.x < 0 ? p.z < 0.5 : p.z > -0.5
  expect(walkEdge(a,b,pass,()=>true).blocked).toBe(true)
})

test('a crossing is scanned once, even when both directions are in the graph', () => {
  const world = street(), counts = [], issues = []
  world.addRail([0,-3,0,3])
  const points = [a,b].map((p,i) => ({...p,to:[{n:1-i,kind:'cross'}]}))
  scanWalks({world,audit:{STREET,THINGS},walkers:{walks:{points}},interiors:{rooms:[]}},
    {count:k=>counts.push(k),add:k=>issues.push(k)})
  expect(counts).toEqual(['cross'])
  expect(issues).toEqual(['blocked'])
})

test('footpaths end inside the map without losing the usable part or joining beyond the border', () => {
  const world = street(), net = new Navigation({roads:[
    {p:[-5,0, 0,0, 15,0, 15,4, 0,4],w:2,c:0},
    {p:[0,0, 0,4],w:2,c:0},
  ]})
  const walks = new Sidewalks(net,world)
  const route = walks.walk({x:9,z:0},{x:9,z:4})
  expect(route.metres).toBeCloseTo(22)
  for (const p of walks.points) if (p.to.length) {
    expect(world.atEdge(p,0.35)).toBe(false)
    for (const t of p.to) expect(walks.points[t.n].to).toContainEqual({...t,n:walks.points.indexOf(p)})
  }
  const found = []
  scanWalks({world,audit:{STREET,THINGS},walkers:{walks},interiors:{rooms:[]}},
    {count(){},add:k=>found.push(k)})
  expect(found).toEqual([])
})

test('a projecting wall between pavement samples moves the walk towards the kerb, not through the wall', () => {
  const world = street(), net = new Navigation({roads:[{p:[-8,0,8,0],w:5,c:1}]})
  world.addRail([2,3.1,2,7],4)
  const walks = new Sidewalks(net,world)
  const route = walks.walk({x:-7,z:3.75},{x:7,z:3.75})
  expect(route.points[0].z).toBeGreaterThanOrEqual(2.5)
  expect(route.points[0].z).toBeLessThanOrEqual(2.75)
  expect(route.points[1].x).toBeCloseTo(7)
  expect(walks.points.some(p=>p.z===-3.75)).toBe(true)
})

test('footpaths that share a bend leave room to turn in front of a wall', () => {
  const world = street(), net = new Navigation({roads:[{p:[-5,-2, 0,0, 5,-2],w:2,c:0}]})
  world.addRail([-3,0.12,3,0.12],4)
  const walks = new Sidewalks(net,world)
  expect(walks.points.length).toBe(4)
  const turn = walks.points.filter(p=>Math.abs(p.x)<0.1)
  expect(turn).toHaveLength(2)
  expect(turn[0].z).toBeCloseTo(turn[1].z)
  expect(turn[0].z).toBeLessThan(-0.23)
  expect(walks.walk({x:-5,z:-2},{x:5,z:-2})).not.toBeNull()
  for (const p of walks.points) expect(displaced(world,p,STREET | THINGS)).toBe(false)
})

test('street posters leave room for a walker at both ends of the panel', () => {
  const city = {area:[1000,1180, 1500,1180, 1500,1220, 1000,1220],
    roads:[{p:[1010,1200, 1490,1200],w:7,c:1}],buildings:[],surfaces:[],trees:[],groves:[],rails:[],river:[],deck:[]}
  const world = new Collision(city), net = new Navigation(city)
  for (const z of [1192,1208]) world.addRail([1000,z,1500,z],4)
  const walks = new Sidewalks(net,world)
  const clutter = new Clutter(null,city,world,net,walks,[],[])
  const posters = [...clutter.cells.values()].flat().filter(o=>o.kind.startsWith('poster'))
  expect(posters.length).toBeGreaterThan(0)
  for (const o of posters) for (const p of walks.points) for (const link of p.to)
    expect(overlaps(p,walks.points[link.n],{...o,half:0.55,radius:0.07})).toBe(false)
})

test('a bus stop stays on its own street, even when cars cannot route back from it', () => {
  const city = {roads:[{p:[-9,6,0,6,9,6],w:4,c:1},{p:[-9,-5,9,-5],w:4,c:1,o:1}],
    street:{stops:[[0,-2]],taxis:[],benches:[],fountains:[]}}
  const world = street(), net = new Navigation(city)
  expect(net.spot({x:0,z:-2},true).z).toBe(6) // car routing still uses the connected network
  const shelters = furniture(city,net,world,false).userData.shelters
  expect(shelters).toHaveLength(1)
  expect(shelters[0].elements[14]).toBeCloseTo(-1.1)
  expect(displaced(world,{x:0,z:2.1},STREET|THINGS)).toBe(false)
})

test('a removed wall is detected on either side of the visible/solid comparison', () => {
  const solid = street(), drawn = street(), missing = street()
  solid.addRail([-4,0,4,0])
  const pos = [-4,0,0, 4,0,0, 4,3,0, -4,3,0]
  indexMesh({pos,idx:new Uint16Array([0,1,2,0,2,3])},null,drawn)
  indexMesh({pos,idx:[]},null,missing) // remove only the triangles, leave the outline
  const compare = (mesh,world) => {
    const found = []
    front(a,b,mesh,world,STREET|THINGS,{count(){},add:k=>found.push(k)},'test front')
    return found
  }
  expect(compare(drawn,solid)).toEqual([])
  expect(compare(missing,solid)).toEqual(['invisible wall'])
  expect(compare(drawn,street())).toEqual(['walk-through wall'])
  const inset = street()
  inset.addRail([-4,-0.8,4,-0.8])
  expect(compare(drawn,inset)).toEqual(['front offset'])
})

test('a window behind a low sill and a fence before the wall are no hidden walls', () => {
  const at = z => { const w = street(); w.addRail([-4,z,4,z],3); return w }
  const compare = (mesh,world,help) => {
    const found = []
    front(a,b,mesh,world,STREET|THINGS,{count(){},add:k=>found.push(k)},'test front',undefined,help)
    return found
  }
  expect(compare(at(-0.7),at(0),{low:at(-0.7)})).toEqual(['front offset'])
  expect(compare(at(-0.7),at(0),{low:at(0)})).toEqual([])
  expect(compare(at(0),at(0.8),{low:at(0),visibleThing:()=>false})).toEqual(['front offset'])
  expect(compare(at(0),at(0.8),{low:at(0),visibleThing:()=>true})).toEqual([])
  // Neither excuse holds when you can walk into the drawn stone.
  expect(compare(at(0.8),at(0),{low:at(0),visibleThing:()=>true})).toEqual(['front offset'])
})

test('a long slanted side of a pier is solid although its middle touches the wall', () => {
  const world = street()
  world.addRail([-6,0,6,0],3)
  const pos = [-2,0,-0.8, 2,0,0.8, 2,3,0.8, -2,3,-0.8]
  cut(world,pos,[0,1,2,0,2,3])
  expect(displaced(world,{x:1.8,z:0.9},STREET|THINGS)).toBe(true)
})

test('interpolate drawn ground, preserve holes and choose the floor below the probe', () => {
  const g = new Ground()
  indexMesh({pos:[-10,0,0, 10,2,0, 0,1,10, -10,4,0, 10,4,0, 0,4,10]},g)
  expect(g.below(-2,1,2)).toBeCloseTo(0.8)
  expect(g.below(-2,1,5)).toBe(4)
  expect(g.below(9,8,2)).toBeNull()
  expect(()=>indexMesh({pos:[0,0,0],idx:[0,1,2]},g)).toThrow('Invalid triangle')
})

test('paved probes exclude holes, visit thin strips and distinguish a missing floor, floating and sinking', () => {
  const rows = []
  spans([[-4,-1,4,-1,4,1,-4,1],[-1,-1,1,-1,1,1,-1,1]],(a,b)=>rows.push([a.x,b.x]),3)
  expect(rows).toEqual([[-4,-1],[1,4]])
  expect(support(0,0.04)).toBeNull()
  expect(support(0,null)).toBe('missing floor')
  expect(support(0,-0.5)).toBe('floating')
  expect(support(0,0.5)).toBe('sinking')
})

test('only two level surfaces within a centimetre form a rounding seam, not a ledge or a hole', () => {
  const check = (gap, next, off = 0) => {
    const ground = new Ground(), found = [], counts = []
    const slab = (x,h) => indexMesh({pos:[x,h,-1, x,h,1, Math.sign(x),h,0]},ground)
    slab(-gap/2,0)
    if (next !== null) slab(gap/2,next)
    const line = checkFloors({world:street(),audit:{STREET,THINGS},city:{surfaces:[]},rise:()=>0},
      ground,{count:k=>counts.push(k),add:k=>found.push(k)})
    line({x:off,z:-0.1},{x:off,z:0.1},'pavement')
    return {found,counts}
  }
  expect(check(0.004,0)).toEqual({found:[],counts:['floor probes','paving seams']})
  expect(check(0.0055,0,0.0025).found).toEqual([]) // close to one side of the seam
  for (const [gap,h,off] of [[0.004,null],[0.004,-0.4],[0.012,0],[0.012,0,0.005],[0.02,0],[0.31,0]])
    expect(check(gap,h,off).found).toEqual(['missing floor'])
})

test('a hole in a flight of stairs is reported even when the player still climbs', () => {
  const found = [], world = street(), g = {world,audit:{STREET,THINGS},city:{surfaces:[]},
    rock:{paths:[{k:'steps',p:[-1,0,1,0]}], group:{children:[]}, at:()=>1, walk(){}}}
  checkFloors(g,new Ground(),{count(){},add:k=>found.push(k)})
  expect(found).toContain('missing stair')
})

test('where the hill starts, pavement and the first tread can support the player above the soil', () => {
  const ground = new Ground(), found = []
  const slab = (x,h) => new THREE.Mesh(new THREE.PlaneGeometry(1,2).rotateX(-Math.PI/2).translate(x,h,0))
  const pavement = slab(-1,0), first = slab(0,0.19), soil = slab(0,-0.2)
  first.userData.reach = 100
  indexMesh({pos:pavement.geometry.attributes.position.array,idx:pavement.geometry.index.array},ground)
  const rock = {paths:[], group:{children:[soil,first]}, covers:()=>false, at:()=>0.12}
  const line = checkFloors({world:street(),audit:{STREET,THINGS},city:{surfaces:[]},rock,rise:()=>0.12},
    ground,{count(){},add:k=>found.push(k)})
  for (const x of [-1,0]) line({x,z:0},{x,z:0.1},'pavement')
  expect(found).toEqual([])
  line({x:1,z:0},{x:1,z:0.1},'pavement')
  expect(found).toEqual(['missing floor'])
})

test('a bench end across a crossing is in the way, but the same bench turned along it is clear', () => {
  const bench = {x:0,z:0.93,radius:0.23,half:0.62,a:Math.PI/2}
  expect(overlaps(a,b,bench)).toBe(true)
  expect(overlaps(a,b,{...bench,a:0})).toBe(false)
  expect(overlaps(a,b,{x:4.1,z:0,radius:0.08})).toBe(true)
  expect(overlaps(a,b,{x:5,z:0,radius:0.08})).toBe(false)
})

test('only report a sign when most of the name is obscured, not by something behind it', () => {
  const eye = {x:0,z:4}, shop = {x:0,z:0,nx:0,nz:1,width:4}
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2,0.2,1.3))
  const check = (x,z) => obstruction(THREE,eye,shop,[{kind:'parasol',x,z,mesh,m:new THREE.Matrix4().makeTranslation(x,2.55,z)}])
  expect(check(0,2)).toBe('parasol')
  expect(check(0,2.7)).toBeNull() // folded away by the camera
  expect(check(1.6,2)).toBeNull()
  expect(check(0,-2)).toBeNull()
  expect(check(0,5)).toBeNull()
})

test('paving that has no free space at all is flagged, not just skipped', () => {
  const found = [], world = street(), g = {world,audit:{STREET,THINGS},city:{surfaces:[{k:'pave', r:[[-4,-2,4,-2,4,2,-4,2]]}]}}
  for (let z=-2; z<=2; z+=0.5) world.addRail([-5,z,5,z])
  checkFloors(g,new Ground(),{count(){},add:k=>found.push(k)})
  expect(found).toEqual(['blocked paving'])
})

test('judge projecting stone from the street and check both faces of recessed doors', () => {
  const world = street(), drawn = street(), checks = []
  const scan = (parts) => {
    checks.length = 0
    front(a,b,drawn,world,STREET|THINGS,{count(){},add:k=>checks.push(k)},'test front',parts)
    return checks
  }
  world.addRail([-4,0,4,0])
  const upper = {r:[[-4,0,4,0,4,4,-4,4]]}, lower = {r:[[-4,0,4,0,4,-4,-4,-4]]}
  expect(scan([lower,upper])).toEqual([]) // internal joint below a tower
  expect(scan([lower])).toEqual(['invisible wall'])
  drawn.addRail([-4,2,4,2])
  expect(scan()).toEqual(['invisible wall']) // a projection without matching collision is not a pass
  world.addRail([-4,2,4,2])
  expect(scan()).toEqual([])
  const wall = street(), blank = street()
  wall.addRail([-4,-2.5,4,-2.5])
  for (const [view,physical,expected] of [[wall,blank,'walk-through wall'],[blank,wall,'invisible wall']]) {
    checks.length = 0
    front(a,b,view,physical,STREET|THINGS,{count(){},add:k=>checks.push(k)},'test front')
    expect(checks).toEqual([expected])
  }
})

test('a colonnade can use the full width of a wall without moving its neighbours or the upper floor', () => {
  const wall = [-4,0,4,0,4,-5,-4,-5]
  const cut = porch(0,2)
  const lines = [[[-4,0],[4,0]]]
  expect(cut(wall,lines)).toEqual([-4,0,-4,-2,4,-2,4,0,4,-5,-4,-5])
  expect(cut([-4,1,4,1,4,3,-4,3],lines)).toEqual([-4,1,4,1,4,3,-4,3])
  expect(cut([-4,-5,4,-5,4,0,-4,0],lines)).toEqual([-4,-5,4,-5,4,0,4,-2,-4,-2,-4,0])
  expect(wall).toEqual([-4,0,4,0,4,-5,-4,-5])
})

test('the school landing has a visible stone front on both sides of the steps', () => {
  const [, entrance] = HOUSES.find(h=>h.name==='Colegio Jesús María').fronts[6]
  const body = new Batch(), rest = new Batch(), drawn = street()
  entrance(new Front([[0,0],[10,0]],body,rest,rest,rest,()=>0.5,{lit:[],asked:[]}))
  indexMesh(body,null,drawn)
  // The steps end 35 cm in front of the landing at hip height.
  for (const [x,depth] of [[0.45,0],[5,0.35],[9.55,0]]) {
    const hit = drawn.clear({x,z:1.5},{x,z:-1.5},0.8)
    expect(1.5-3*hit).toBeCloseTo(depth,2)
  }
})

test('stone steps carry the feet up and down, including across grid lines, but end at their sides', () => {
  const world = street(), sink = new Batch()
  const stairs = new Front([[-4,1],[4,1]],sink,sink,sink,sink,()=>0.5,{lit:[],asked:[]},0,world)
  for (let i=0; i<5; i++) stairs.step(1,7,i*0.18,(i+1)*0.18,2-i*0.4,'#aaa')
  const heights = [3.2,2.8,2.4,2,1.6,1.2].map(z=>Math.round(world.stepHeight({x:-0.1,z})*100))
  expect(heights).toEqual([0,18,36,54,72,90])
  expect(world.stepHeight({x:0.1,z:1.2})).toBeCloseTo(0.9)
  expect(world.stepHeight({x:3.1,z:1.2})).toBe(0)
  expect(sink.count).toBe(0) // no risers in the hip-height collision cut
})

test('the Los Cubos crossing stays open without losing any tram stops', () => {
  const city = JSON.parse(readFileSync('public/world/city.json','utf8'))
  if (city.sample) return
  const world = new Collision(city), tram = new Tram(city,world,new Navigation(city))
  expect(new Set(tram.stops.map(s=>s.name)).size).toBe(12)
  expect(tram.stops.some(s=>s.name==='Los Cubos')).toBe(true)
  const start = {x:-348.7,z:-3139.8}, end = {x:-344.2,z:-3143.9}
  expect(walkEdge(start,end,p=>displaced(world,p,STREET|THINGS) && 'collision',
    (a,b)=>world.clear(a,b,0,STREET|THINGS)===1)).toBeNull()
},60000)

test('the five real staircases support the player at the drawn height; the shrine remains solid', () => {
  const city = JSON.parse(readFileSync('public/world/city.json','utf8'))
  if (city.sample) return
  addMuseum(city)
  addOldTown(city)
  const names = ['San Juan de Dios','Colegio Jesús María','Colegio Andrés Baquero','Museo Arqueológico',
    'Museo de Bellas Artes','house with the shrine of the Virgen de los Peligros']
  const buildings = city.buildings.filter(b=>names.includes(HOUSES[b.own]?.name))
  const world = new Collision({...city,buildings}), solids = new Solids({...city,buildings},world)
  const ground = new Ground()
  for (const b of buildings.filter(b=>b.line)) {
    const body = new Batch(), rest = new Batch()
    drawHouse(b,body,rest,rest,rest)
    indexMesh(body,ground,null,true)
  }
  for (let n=solids.jobs.length; n>0; n--) solids.step(solids.jobs[0])
  for (const [x,z] of [[30.88,54.7],[32.34,54.67],[391.67,-351.85],[393.87,-353.08],
    [390.93,-358.3],[392.19,-358.3],[-122.87,-574.89],[-123.68,-579.81],[-123.89,-581.07],
    [-175.68,-650.53],[-175.87,-652.01]]) {
    const top = ground.below(x,z,0.91)
    expect(top).toBeGreaterThan(0.2)
    expect(world.stepHeight({x,z})).toBeCloseTo(top,3)
  }
  for (const [x,z] of [[-267.7,149.81],[-270.67,149.81],[-274.87,151.29]]) {
    expect(world.clear({x,z:z-3},{x,z},0.8,STREET|THINGS)).toBeLessThan(1)
    expect(ground.below(x,z,0.5)).toBe(0)
  }
},60000)

test('walk under the real arcades without walking through a column, shop or gate', () => {
  const city = JSON.parse(readFileSync('public/world/city.json','utf8'))
  if (city.sample) return
  expect(addOldTown(city)).toBe(true)
  const buildings = city.buildings.filter(b=>b.foot)
  const world = new Collision({...city, buildings}), solids = new Solids({...city, buildings},world)
  for (let n=solids.jobs.length; n>0; n--) solids.step(solids.jobs[0])
  expect(solids.jobs).toHaveLength(0)
  const mask = STREET|THINGS
  function wall(name, index, segment=0) {
    const b = buildings.find(b=>HOUSES[b.f]?.name===name)
    const line = b.line[index], [x,z] = line[segment], [bx,bz] = line[segment+1]
    const dx = bx-x, dz = bz-z, length = Math.hypot(dx,dz)
    const at = (s,depth) => ({x:x+(s*dx+depth*dz)/length,z:z+(s*dz-depth*dx)/length})
    return {length, at}
  }
  function free(a,b) {
    for (let i=0; i<=60; i++) {
      const p = {x:a.x+(b.x-a.x)*i/60,z:a.z+(b.z-a.z)*i/60}
      expect(displaced(world,p,mask), JSON.stringify(p)).toBe(false)
    }
  }
  function enter(w,s,depth) {
    const start = w.at(s,-0.6)
    free(start,w.at(s,depth-0.45))
    const hit = world.clear(start,w.at(s,depth+1),0.8,mask)
    expect(Math.abs(hit*(depth+1.6)-0.6-depth)).toBeLessThan(0.12)
  }
  const row = wall('brown bands',0), bay = (row.length-0.6)/6
  for (let i=0; i<6; i++) {
    enter(row,0.3+(i+0.5)*bay,2.2)
    expect(displaced(world,row.at(0.3+i*bay,-0.2),mask)).toBe(true)
  }
  free(row.at(1,1.4),row.at(row.length-1,1.4))
  const yellow = wall('yellow house at Puente Viejo',1)
  enter(yellow,yellow.length-3,2.5)
  const cream = wall('cream bands with deep balconies',1)
  enter(cream,cream.length*0.8,1.6)
  const prison = wall('Cárcel Vieja',3,1)
  enter(prison,prison.length/2+0.75,2.6)
  // The door covers half of the mouth, not half of the whole passage.
  free(prison.at(prison.length/2+0.75,1.5),prison.at(prison.length/2-0.75,1.5))
  enter(prison,prison.length/2-0.75,0.3)
  // Follow the turn, including the seam between the two map polygons.
  const treasury = 'treasury of social security'
  const side = wall(treasury,0), first = wall(treasury,1), last = wall(treasury,1,1)
  const route = [side.at(1,1.35),side.at(side.length-1.35,1.35),first.at(1.35,1.35),
    first.at(first.length,1.35),last.at(0,1.35),last.at(last.length-1,1.35)]
  for (let i=1; i<route.length; i++) free(route[i-1],route[i])
  for (let i=1; i<5; i++) enter(side,side.length*i/5,2)
  for (let i=1; i<5; i++) enter(last,(first.length+last.length)*i/5-first.length,2)
},60000)

test('nothing stands inside a building, and no parked bike sticks through a wall', () => {
  // On one side the house begins just behind the kerb, on the other there is room.
  const house = (z0,z1) => ({h:9,s:1,e:[-1,-1,-1,-1],r:[[-200,z0, 200,z0, 200,z1, -200,z1]]})
  const city = {buildings:[house(3.1,30),house(-30,-9)],surfaces:[],roads:[{n:'',p:[-190,0,190,0],w:5,c:1,o:0,j:0}],
    area:[-250,-50, 250,-50, 250,50, -250,50],trees:[],groves:[],rails:[],river:[],deck:[]}
  const world = new Collision(city), net = new Navigation(city), inside = indoors(city)
  expect(world.isFree(0,15,0.5)).toBe(true) // why the distance to a wall is not enough
  expect(inside(0,15)).toBe(true)
  expect(inside(0,0)).toBe(false)
  const all = [...new Clutter(null,city,world,net,new Sidewalks(net,world),[],[]).cells.values()].flat()
  expect(all.length).toBeGreaterThan(0)
  expect(all.filter(o => inside(o.x,o.z))).toEqual([])
  for (const o of all) if (['scooter','motorbike','kick'].includes(o.kind)) for (const v of [-0.9,0.9])
    expect(inside(o.x+v*Math.sin(o.a),o.z+v*Math.cos(o.a))).toBe(false)
})

test('a covered walk is no place for a bench, a courtyard is', () => {
  const r = [0,0, 10,0, 10,10, 0,10], foot = [0,2, 10,2, 10,10, 0,10]
  const inside = indoors({buildings:[{r:[r],foot:[foot]}]})
  expect(inside(5,1)).toBe(true)
  expect(inside(5,-1)).toBe(false)
  expect(inside(5,5)).toBe(true)
  expect(indoors({buildings:[{r:[r,[4,4, 6,4, 6,6, 4,6]]}]})(5,5)).toBe(false) // courtyard
})

test('an opening moves the wall back, around a corner and across the joint of two houses', () => {
  const area = r => { let s = 0; for (let i=0; i<r.length; i+=2) { const j=(i+2)%r.length; s += r[i]*r[j+1]-r[j]*r[i+1] } return Math.abs(s/2) }
  // The city's outlines run this way round, with the street on the left of each wall.
  const square = [0,0, 0,10, 10,10, 10,0], path = [[0,10],[10,10]]
  const door = carve(square,{path,from:4,to:6,deep:1.5})
  expect(area(door)).toBeCloseTo(97)
  expect(carve(square,{path:[[50,50],[60,50]],from:0,to:5,deep:1})).toEqual(square)
  // Two sides that meet at a corner: no wall is left standing across the covered walk.
  const round = setBack(1,[0,1])(square,[[[0,0],[0,10]],[[0,10],[10,10]]])
  expect(area(round)).toBeCloseTo(81)
  // Two houses share the opening: each gives up its own part.
  const left = [0,0, 0,10, 5,10, 5,0], right = [5,0, 5,10, 10,10, 10,0], wide = {path,from:3,to:7,deep:2}
  expect(area(carve(left,wide))).toBeCloseTo(46)
  expect(area(carve(right,wide))).toBeCloseTo(46)
  // A map outline that bulges out follows the drawn front.
  expect(area(setBack(0,[0],0.8)([0,0, 0,10, 5,10.6, 10,10, 10,0],[path]))).toBeCloseTo(100)
})

test('trees and parasols leave the shop names readable, and only the parasols in the way go', () => {
  const sign = {x:0,z:0,nx:0,nz:1,wide:4.4}, signs = new Signs([sign])
  expect(signs.before(0,2.5)).toBe(true)
  expect(signs.before(3,2.5)).toBe(true) // the crown is wide
  for (const [x,z] of [[0,-2],[0,7],[6,2.5]]) expect(signs.before(x,z)).toBe(false)
  const world = {clear:()=>1,isFree:()=>true}, gone = list => [...inTheWay([sign],()=>list,world)]
  const front = {x:0,z:3}, left = {x:-1.9,z:3}, right = {x:1.9,z:3}, side = {x:5,z:3}, wall = {x:0,z:0.5}
  expect(gone([])).toEqual([])
  expect(gone([side,wall])).toEqual([]) // beside the shop, or below the name
  const removed = gone([left,right,side,front])
  expect(removed.length).toBeGreaterThan(0)
  expect(removed).not.toContain(side)
  expect(gone([left,right,side,front].filter(p=>!removed.includes(p)))).toEqual([])
})

test('people pass beside a row of trees where there is room, but not behind a railing', () => {
  const net = new Navigation({roads:[{p:[-9,0,9,0],w:5,c:1}]})
  const rows = w => [...new Set(new Sidewalks(net,w).points.map(p => +p.z.toFixed(2)))].sort((p,q) => p-q)
  expect(rows(street())).toEqual([-3.75,3.75])
  const trees = street()
  for (const x of [-6,-3,0,3,6]) trees.addPost(x,3.75,0.2)
  const [far,near] = rows(trees)
  expect(far).toBe(-3.75)
  expect(Math.abs(near-3.75)).toBeGreaterThan(0.3)
  const w = street()
  for (const x of [-6,-3,0,3,6]) w.addPost(x,3.4,0.2)
  w.addRail([-9,4,9,4],1)
  expect(rows(w)[1]).toBeLessThan(4)
})

test('the distance to the walking lines is right on both sides of a line', () => {
  const walks = new Sidewalks(new Navigation({roads:[{p:[-9,0,9,0],w:5,c:1}]}),street())
  expect(walks.near(0,3.75,0.1)).toBe(true)
  expect(walks.near(0,4.2,0.5)).toBe(true)
  expect(walks.near(0,4.2,0.4)).toBe(false)
  expect(walks.near(0,3.3,0.4)).toBe(false)
})

test('street lamps stand beside the people who walk there, not in front of them', () => {
  const city = {area:[-200,-30, 200,-30, 200,30, -200,30],roads:[{n:'',p:[-190,0,190,0],w:7,c:1,o:0,j:0}],
    buildings:[],surfaces:[],trees:[],groves:[],rails:[],river:[],deck:[]}
  const world = new Collision(city), net = new Navigation(city), walks = new Sidewalks(net,world)
  // There is no canvas here to draw the glow of a lamp on.
  const pen = {createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),fillRect(){}}
  globalThis.document ??= {createElement:()=>({getContext:()=>pen})}
  const {spots} = new Lights(new THREE.Scene(),city,world,net,walks)
  expect(spots.length).toBeGreaterThan(8)
  for (const [x,z] of spots) {
    expect(walks.near(x,z,0.45)).toBe(false)
    expect(net.onRoad(x,z)).toBe(false)
  }
})

test('the way to a shop door stays free, beside the door there is room', () => {
  const signs = new Signs([{x:0,z:0,nx:0,nz:1,wide:4.4,door:1.3}])
  expect(signs.atDoor(1.3,1,0.3)).toBe(true)
  expect(signs.atDoor(-1.3,1,0.3)).toBe(false)
  expect(signs.atDoor(1.3,2.4,0.3)).toBe(false)
  // The same door, on a house that looks the other way.
  expect(new Signs([{x:0,z:0,nx:0,nz:-1,wide:4.4,door:1.3}]).atDoor(-1.3,-1,0.3)).toBe(true)
})

test('no stone base runs across a door or a shop, in any of the real houses', () => {
  const city = JSON.parse(readFileSync('public/world/city.json','utf8'))
  if (city.sample) return
  addMuseum(city)
  addOldTown(city)
  const none = () => ({count:0,vert(){},quad(){},idx:{push(){}}}), P = Front.prototype, {open,shop} = P, parent = Object.getPrototypeOf(P), {box} = parent
  let fronts = new Map(), bases = 0, doors = 0
  const crossed = [], of = f => { if (!fronts.has(f)) fronts.set(f,{boxes:[],ways:[]}); return fronts.get(f) }
  try {
    parent.box = function(...o) { of(this).boxes.push(o); return box.apply(this,o) }
    P.open = function(list,p,d=0) { for (const o of list) if (o.y < 0.45 && o.h > 1.9) of(this).ways.push([o.m,o.w,o.y,d-(o.dark ? 1.4 : o.set ?? 0.22)]); return open.call(this,list,p,d) }
    P.shop = function(a,b,...r) { of(this).ways.push([(a+b)/2,b-a,0,r[3] ?? 0]); return shop.call(this,a,b,...r) }
    for (const b of city.buildings) if (b.f !== undefined) {
      fronts = new Map()
      drawHouse(b,none(),none(),none(),none(),{lit:[],asked:[],got:b.ids})
      for (const {boxes,ways} of fronts.values()) {
        bases += boxes.filter(o => o[2] < 0.1 && o[3] >= 0.4 && o[3] <= 1.6 && o[1]-o[0] > 1.2).length
        doors += ways.length
        for (const [m,w,y,d] of ways) for (const [a,e,y0,y1,,out] of boxes)
          if (a < m-w/4 && e > m+w/4 && y0 < 0.1 && y1 > y+0.5 && y1 <= 1.6 && out > 0 && out > d) crossed.push(HOUSES[b.f].name)
      }
    }
  } finally { parent.box = box; P.open = open; P.shop = shop }
  expect(bases).toBeGreaterThan(100) // the bases are still there
  expect(doors).toBeGreaterThan(100)
  expect(crossed).toEqual([])
},60000)

test('nothing stands before a door that is drawn by hand', () => {
  const doors = [{x:0,z:0,nx:0,nz:1,half:1.3}], signs = new Signs([],doors)
  expect(signs.inEntrance(0,3,0.4,6)).toBe(true)
  expect(signs.inEntrance(1.6,3,0.4,6)).toBe(true)
  expect(signs.inEntrance(2,3,0.4,6)).toBe(false) // beside the door
  expect(signs.inEntrance(0,7,0.4,6)).toBe(false) // across the street
  expect(signs.inEntrance(0,-2,0.4,6)).toBe(false) // behind the wall
  const city = JSON.parse(readFileSync('public/world/city.json','utf8'))
  if (city.sample) return
  addMuseum(city)
  addOldTown(city)
  expect(city.doors.length).toBeGreaterThan(100)
  const real = new Signs([],city.doors)
  for (const [x,z] of [...FLORES_LAMPS,...CATALINA_LAMPS,...EULALIA_LAMPS,...JUAN_LAMPS,...DIG_LAMPS])
    expect([x,z,real.inEntrance(x,z,0.1,6)]).toEqual([x,z,false])
},60000)
