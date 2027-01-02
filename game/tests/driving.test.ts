import { furniture } from '../src/street'
import { NOOKS, nooked } from '../src/nooks'
import { buildCathedral, FEET, inFront, isCathedral } from '../src/cathedral'
import { DRY, hallOf } from '../src/condomina'
import { addDryland, plantLots } from '../src/dryland'
import { bays, lookOf, LOOKS } from '../src/granvia'
import { addOldTown, HOUSES, houseShops } from '../src/oldtown'
import { Squares, tables } from '../src/squares'
import { Gardens, plantSquares, noLamps } from '../src/gardens'
import { Florida, gardenLamps, gardenSeats, inGarden, plantGarden } from '../src/floridablanca'
import { BEDS, Glorieta, GLORIETA_LAMPS, GLORIETA_SEATS, plantGlorieta } from '../src/glorieta'
import { plantBanks, River as Segura } from '../src/river'
import { settle, type Diver } from '../src/quay'
import { addPlaza, wallOff } from '../src/plaza'
import { lantern, LANTERNS, onTraperia, traperiaTables } from '../src/lanterns'
import { TRAPERIA } from '../src/traperia'
import { ALFONSO, BANK } from '../src/alfonso'
import { LEARNING } from '../src/learning'
import { along, Avenue, avenueBenches, AVENUE_LAMPS, avenueTables, onAvenue, plantAvenue } from '../src/avenue'
import { CIRCULAR, inside as within, LAWNS, near } from '../src/circular'
import { guardRedonda, Redonda, redondaTables, RING_LAMPS } from '../src/redonda'
import { Hill, SUMMIT } from '../src/hill'
import { cut, Solids } from '../src/solid'
import { Cab } from '../src/cab'
import { Coach, STEPS } from '../src/coach'
import { download } from '../src/loading'
import { Pace } from '../src/pace'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { ShapeUtils, Vector2, Vector3, type Matrix4, type Mesh } from 'three'
import { expect, test } from 'vitest'
import { seeded, type Building, type City } from '../src/city'
import { Collision, QUAY, RIVER, SLOPE, STREET, WATER_Y, THINGS } from '../src/collision'
import { Navigation } from '../src/navigation'
import { Delivery, payment } from '../src/delivery'
import { medal, Race, tracks } from '../src/races'
import { Pedestrians } from '../src/pedestrians'
import { addArena, toArena, fromArena, arenaHeading, door as arenaDoor, lettered } from '../src/arena'
import { FIELD, GUESTS, League } from '../src/league'
import { Clutter } from '../src/clutter'
import { Grass } from '../src/grass'
import { asMan, become, likeness, PERSONS, randomLook, reach, STYLES, WOMEN } from '../src/people'
import { Dogs } from '../src/dogs'
import { KICK, MOTORCYCLE, SCOOTER } from '../src/bikes'
import { Riders } from '../src/riders'
import { busyAt, Terraces } from '../src/terraces'
import { assignShops, kindOf, KINDS, LIVELY, NAMES, SHOPS, unitsOf } from '../src/shopList'
import { parkingBays } from '../src/lots'
import { buildChunk, partition } from '../src/chunk'
import { Match } from '../src/match'
import { Interiors } from '../src/interiors'
import { Sidewalks } from '../src/sidewalks'
import { Penalties, SHOTS } from '../src/penalties'
import { addStadium, gate, GATE_Z, INNER, keepFree, NET, OUTER, parkGate, PITCH, toLocal, toWorld, closeGate, closeGoals } from '../src/stadium'
import { addBullring, closeRing, ringCeiling, ringGate, ringMiddle } from '../src/bullring'
import { addRingside } from '../src/ringside'
import { addRampart, Rampart } from '../src/rampart'
import { MARKET_GATE, PILLARS, PLANO } from '../src/veronicas'
import { FLORES } from '../src/flores'
import { FLORES_FOUNTAIN, FLORES_LAMPS, floresTables, FlowerSquare, plantFlores } from '../src/flowersquare'
import { ABOVE, alongRedonda, furnished, jail, LAWN, MALECON as GROUND, onFlores, SEDA } from '../src/places'
import { archAt, hospital, HospitalBridge } from '../src/hospital'
import { BATHS, BathSign, WIDE } from '../src/banos'
import { BRIDGE_LAMPS, Bridges, nuevo, widenBridge } from '../src/puentes'
import { CATALINA_LAMPS, CatalinaSquare, catalinaTables, plantCatalina, VIRGIN } from '../src/catalinasquare'
import { CATALINA } from '../src/catalina'
import { CLARA, GATE } from '../src/clara'
import { ClaraSquare, plantClara } from '../src/clarasquare'
import { EULALIA } from '../src/eulalia'
import { EULALIA_LAMPS, EulaliaSquare, plantEulalia } from '../src/eulaliasquare'
import { plantCentre, VisitCentre } from '../src/visitcentre'
import { guardJuan, JUAN_LAMPS, SANJUAN } from '../src/sanjuan'
import { BRIDGES as SEDA_BRIDGES, LAMPS as SEDA_LAMPS, plantSeda, seat, SEATS as SEDA_SEATS, SHORE, TERRACE } from '../src/seda'
import { SilkGarden } from '../src/sedapark'
import { NICOLAS } from '../src/nicolas'
import { at as bay, DOWN, down, guardMalecon, LAMPS as MALECON_LAMPS, plantMalecon, SEATS, spot, STAIRS } from '../src/embankment'
import { Malecon } from '../src/malecon'
import { SALZILLO } from '../src/salzillo'
import { ESTEBAN, guardEsteban } from '../src/sanesteban'
import { addDig, Dig, DIG_LAMPS } from '../src/dig'
import { addMerced, Cloister, merced, MERCED, plantMerced } from '../src/merced'
import { addAgua, AGUA } from '../src/agua'
import { addCuartel, CUARTEL, plantCuartel, TOWER } from '../src/cuartel'
import { MERCED_CHURCH } from '../src/mercedchurch'
import { CIRCO } from '../src/circo'
import { addMuseum, guardMuseum, MUBAM, MUSEUM_LAMPS, plantMuseum } from '../src/mubam'
import { guardPrison, JAIL_LAMPS, plantPrison, PRISON } from '../src/prison'
import { follow } from '../src/follow'
import { advance, Daylight } from '../src/daylight'
import { easter, isHolyWeek, nextWeek } from '../src/calendar'
import { company, FLOAT, LONG, Silencio, VIEWS } from '../src/silencio'
import { missing, translate } from '../src/i18n'
import { AGAIN, isIPhone } from '../src/iphone'
import { DISHES, eateries, Food, menuOf, serves, whereFor } from '../src/food'
import { cards, spots, VIEW } from '../src/murcia'
import { BOARD, BOARDS, SHEETS } from '../src/fans'
import { arrows, Guide, TOURS, WALKS } from '../src/tours'
import { streetAt } from '../src/minimap'
import { Police } from '../src/police'
import { Signals } from '../src/signals'
import { MISSIONS, Story } from '../src/story'
import { layers, surfaceAt, surroundings } from '../src/sound'
import { HITS, LOOPS } from '../src/soundList'
import { bill, Taxi } from '../src/taxi'
import { steerTo, Traffic } from '../src/traffic'
import { STATS, Vehicle } from '../src/vehicle'
import { Wallet } from '../src/wallet'
import { packed } from '../src/wear'
import { Body, JOINTS, unpack } from '../src/folk'

const square = (x: number, z: number, s: number) => [x, z, x + s, z, x + s, z + s, x, z + s]
const city = (buildings: City['buildings'] = []): City => ({
  formatVersion: 8, name: '', sample: true, bounds: [-500, -500, 500, 500], area: [-500, -500, 500, -500, 500, 500, -500, 500], cut: [], motorway: [], tram: [], spawn: [0, 0, 0], deck: [], rails: [], landmarks: [], places: [], street: { signals: [], taxis: [], stops: [], benches: [], fountains: [] }, police: [], outer: { area: [], bounds: [-800, -800, 800, 800], surfaces: [], buildings: [], river: [], trees: [], roads: [] },
  buildings, surfaces: [], river: [], roads: [], trees: [], groves: [], attribution: [],
})
const gas = { throttle: 1, steer: 0, handbrake: false }

test('accelerates forward and stays under top speed', () => {
  const w = new Collision(city()), v = new Vehicle(0, -400, 0, 0)
  for (let i = 0; i < 60 * 10; i++) v.step(1 / 60, gas, w)
  expect(v.speed).toBeGreaterThan(30)
  expect(v.speed).toBeLessThanOrEqual(36)
  expect(v.x).toBeCloseTo(0)
})
test('steering right turns right', () => {
  const w = new Collision(city()), v = new Vehicle(0, 0, 0, 0)
  for (let i = 0; i < 60; i++) v.step(1 / 60, { ...gas, steer: 1 }, w)
  expect(v.x).toBeLessThan(-0.5) // facing south (+z), right is west (-x)
})
test('reverses, and brakes to a stop first', () => {
  const w = new Collision(city()), v = new Vehicle(0, 0, 0, 0)
  for (let i = 0; i < 120; i++) v.step(1 / 60, { ...gas, throttle: -1 }, w)
  expect(v.speed).toBeLessThan(-5)
})
test('a car at full speed cannot pass through a building', () => {
  const w = new Collision(city([{ h: 10, s: 0, r: [square(-20, 50, 40)], e: [] }])), v = new Vehicle(0, -200, 0, 0)
  for (let i = 0; i < 60 * 12; i++) v.step(1 / 60, gas, w)
  expect(v.z).toBeLessThan(50)
})
test('nobody gets out into a wall', () => {
  const w = new Collision(city([{ h: 9, s: 0, r: [[1.2, -20, 20, -20, 20, 20, 1.2, 20]], e: [] }, { h: 9, s: 0, r: [[-20, -20, -1.2, -20, -1.2, 20, -20, 20]], e: [] }]))
  expect(new Vehicle(0, 0, 0, 0).exitSpot(w)).toBeNull()
  expect(new Vehicle(100, 0, 0, 0).exitSpot(w)).not.toBeNull()
})
const riverCity = (): City => ({ ...city(), river: [[-500, 20, 500, 20, 500, 70, -500, 70]],
  deck: [[-5, 20, 5, 20, 5, 70, -5, 70]], rails: [[-5, 20, -5, 70], [5, 20, 5, 70]] })

test('a tree stops a car', () => {
  const w = new Collision({ ...city(), trees: [0, 40] }), v = new Vehicle(0, 0, 0, 0)
  for (let i = 0; i < 240; i++) v.step(1 / 60, gas, w)
  expect(v.z).toBeLessThan(40)
})
test('a car falls into the river, sinks and returns to its parking place', () => {
  const w = new Collision(riverCity()), v = new Vehicle(100, 0, 0, 0)
  for (let i = 0; i < 400 && !v.wet; i++) v.step(1 / 60, gas, w)
  expect(v.y).toBeLessThan(WATER_Y)
  expect(v.wet).toBeGreaterThan(0)
  for (let i = 0; i < 300; i++) v.step(1 / 60, gas, w)
  expect(v.z).toBeLessThan(70) // the far bank holds it
  v.recover()
  expect([v.x, v.y, v.z, v.wet]).toEqual([100, 0, 0, 0])
})
test('a car crosses the bridge and the rails keep it on', () => {
  const w = new Collision(riverCity()), v = new Vehicle(0, 0, 0, 0)
  for (let i = 0; i < 60 * 8 && v.z < 90; i++) v.step(1 / 60, { ...gas, steer: i > 60 && i < 110 ? 0.5 : 0 }, w)
  expect(v.y).toBe(0)
  expect(v.z).toBeGreaterThan(22)
})
test('a swimmer is held by the bank and can climb out onto it', () => {
  const w = new Collision(riverCity()), p = { x: 50, z: 20.1 }
  w.push(p, 0.35, RIVER)
  expect(p.z).toBeGreaterThan(20.3)
  expect(w.climbSpot(p)!.z).toBeLessThan(20)
  expect(w.climbSpot({ x: 50, z: 45 })).toBeNull()
})
test('routes follow streets, and cars avoid footpaths', () => {
  const roads: City['roads'] = [
    { n: '', w: 6, c: 1, o: 0, j: 0, p: [0, 0, 0, 100, 100, 100] }, { n: '', w: 6, c: 1, o: 0, j: 0, p: [100, 100, 100, 0] },
    { n: '', w: 2, c: 0, o: 0, j: 0, p: [0, 0, 100, 0] }, { n: '', w: 6, c: 1, o: 0, j: 0, p: [300, 300, 310, 300] },
  ]
  const n = new Navigation({ ...city(), roads })
  expect(n.route({ x: 0, z: 0 }, { x: 100, z: 0 }, false)!.metres).toBeCloseTo(100)
  expect(n.route({ x: 0, z: 0 }, { x: 100, z: 0 }, true)!.metres).toBeCloseTo(300)
  expect(n.route({ x: 0, z: 10 }, { x: 0, z: 60 }, true)!.metres).toBeCloseTo(50) // same street
})
test('cars obey one-way streets, people on foot do not', () => {
  const roads: City['roads'] = [ // a one-way square: 0,0 > 100,0 > 100,100 > 0,100 > 0,0
    { n: '', w: 6, c: 1, o: 1, j: 0, p: [0, 0, 100, 0, 100, 100, 0, 100, 0, 0] }, { n: '', w: 6, c: 1, o: 1, j: 0, p: [0, 0, -80, 0] },
  ]
  const n = new Navigation({ ...city(), roads })
  expect(n.route({ x: 0, z: 0 }, { x: 0, z: 90 }, false)!.metres).toBeCloseTo(90)
  expect(n.route({ x: 50, z: 0 }, { x: 10, z: 0 }, true)!.metres).toBeCloseTo(360)
  expect(n.main.car.size).toBe(4) // the dead end is not used by traffic
})
test('traffic keeps moving, stays out of buildings and drives around by itself', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  addMerced(c); addCuartel(c); addAgua(c) // the way into its cloister, and the science museum
  const w = new Collision(c), cars: Vehicle[] = [], rnd = seeded(3), net = new Navigation(c)
  const t = new Traffic(net, w, cars, rnd, () => ({ colour: 0, kind: 0 })), p = new Pedestrians(net, w, rnd, 40)
  t.resize(24)
  const me = { x: c.spawn[0], y: 0, z: c.spawn[1] }
  let moving = 0, seen = 0, fallen = 0
  for (let i = 0; i < 60 * 90; i++) {
    t.step(1 / 60, me, p.list, () => true)
    p.step(1 / 60, me, true, cars, () => true)
    for (let a = 0; a < cars.length; a++) for (let b = 0; b < cars.length; b++) if (a !== b) cars[a].bump(cars[b])
    if (i > 600 && i % 30 === 0) for (const v of cars) if (v.x < 1e5) { seen++; if (Math.abs(v.speed) > 0.5) moving++; if (v.y < 0) fallen++ }
  }
  expect(cars.filter(v => v.x < 1e5).length).toBeGreaterThan(15)
  expect(p.list.filter(v => v.x < 1e5).length).toBeGreaterThan(30)
  expect(moving / seen).toBeGreaterThan(0.6)
  expect(fallen).toBe(0)
})
test('ground pieces are triangulated without overlaps, which would flicker', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  const area = (r: number[]) => r.reduce((a, _, i) => i % 2 ? a : a + r[i] * r[(i + 3) % r.length] - r[(i + 2) % r.length] * r[i + 1], 0) / 2
  let wrong = 0
  for (const s of c.surfaces) {
    expect(s.r.length).toBe(1)
    const p = s.r[0].flatMap((v, i, r) => (i % 2 ? [] : [new Vector2(v, r[i + 1])]))
    let got = 0
    for (const [i, j, k] of ShapeUtils.triangulateShape([...p], [])) got += Math.abs((p[j].x - p[i].x) * (p[k].y - p[i].y) - (p[k].x - p[i].x) * (p[j].y - p[i].y)) / 2
    wrong += Math.max(0, got - Math.abs(area(s.r[0])))
  }
  expect(wrong).toBeLessThan(5) // square metres in the whole city
})
test('streets are never over water, not even at the seam between bank and bridge', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City, w = new Collision(c)
  let wet = 0
  for (const r of c.roads) if (r.c) for (let i = 0; i + 3 < r.p.length; i += 2) {
    const [ax, az, bx, bz] = r.p.slice(i, i + 4), n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.004)
    if (!c.river.some(q => q.some((v, k) => k % 2 === 0 && Math.hypot(v - ax, q[k + 1] - az) < 60 + n * 0.004))) continue
    for (let k = 0; k <= n; k++) if (w.overWater(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n)) wet++
  }
  expect(wet).toBe(0)
}, 60000)
test('a knock is remembered for the crash sound, and footsteps know the ground', () => {
  const w = new Collision(city([{ h: 10, s: 0, r: [square(-20, 50, 40)], e: [] }])), v = new Vehicle(0, 0, 0, 0)
  for (let i = 0; i < 300; i++) v.step(1 / 60, gas, w)
  expect(v.impact).toBeGreaterThan(5)
  const c: City = { ...city(), surfaces: [{ k: 'park', r: [square(0, 0, 10)] }], ...{ river: [square(0, 100, 50)], trees: [5, 5] } }
  expect([surfaceAt(c, 5, 5), surfaceAt(c, 20, 5)]).toEqual(['grass', 'hard'])
  expect(surroundings(c, 10, 80).river).toBeCloseTo(20)
})
const life = (seed = 3) => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  const w = new Collision(c), cars: Vehicle[] = [], rnd = seeded(seed), net = new Navigation(c), sig = new Signals(net, c)
  const t = new Traffic(net, w, cars, rnd, () => ({ colour: 0, kind: 0 }), sig, c)
  return { c, w, cars, rnd, net, sig, t }
}
test('fares grow with distance, tips shrink with time and rough driving', () => {
  expect(bill(1000, 50, 100, 1, false).fare).toBeGreaterThan(bill(300, 50, 100, 1, false).fare)
  expect(bill(500, 90, 100, 1, false).tip).toBeGreaterThan(bill(500, 10, 100, 1, false).tip)
  expect(bill(500, 90, 100, 0.3, false).tip).toBeLessThan(bill(500, 90, 100, 1, false).tip)
  expect(bill(500, -1, 100, 1, false).tip).toBe(0)
})
/** A careful driver for the tests: brakes before bends and wiggles out of corners. */
const careful = (car: Vehicle, path: { x: number; z: number }[], i: number, top: number) => {
  let from = { x: car.x, z: car.z }, far = 0
  for (let j = i; j + 1 < path.length && far < 18; j++) {
    const a = path[j], b = path[j + 1], u = Math.atan2(a.x - from.x, a.z - from.z), v = Math.atan2(b.x - a.x, b.z - a.z), turn = Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u)))
    far += Math.hypot(a.x - from.x, a.z - from.z)
    if (turn > 0.6 && Math.hypot(b.x - a.x, b.z - a.z) > 1) top = Math.min(top, 3.5 + far * 0.35)
    from = a
  }
  return top
}
test('an autopilot can work a taxi shift: passengers are reachable and the time is fair', () => {
  let rides = 0, tooLate = 0
  for (const seed of [1, 2, 3, 4]) { // the driver is clumsy, so one shift alone says little
  const { c, w, net, rnd } = life(seed), wallet = new Wallet('test'), taxi = new Taxi(net, w, c, wallet, rnd)
  const s = net.spot({ x: c.spawn[0], z: c.spawn[1] }, true), car = new Vehicle(s.x, s.z, s.heading, 0, 4), late: boolean[] = []
  let path: { x: number; z: number }[] = [], i = 0, tick = 0, still = 0, back = 0, tries = 0
  taxi.onTarget = t => { path = t ? net.route(car, t, true)!.points : []; i = 0 }
  taxi.onPaid = b => late.push(b.tip === 0)
  taxi.start(car)
  for (; tick < 60 * 1200 && taxi.rides < 5; tick++) {
    taxi.step(1 / 60, car, car)
    const t = taxi.target
    if (tick % 300 === 0 && t && taxi.state !== 'boarding') { path = net.route(car, t, true)!.points; i = 0 }
    while (i < path.length - 1 && Math.hypot(path[i].x - car.x, path[i].z - car.z) < 4) i++
    const d = t ? Math.hypot(t.x - car.x, t.z - car.z) : 0
    still = d > 12 && Math.abs(car.speed) < 0.3 ? still + 1 : 0
    if (still > 90 || (back < 0 && [2.5, 4].some(q => w.overWater(car.x + Math.sin(car.heading) * q, car.z + Math.cos(car.heading) * q)))) { still = 0; back = 80; tries++ }
    if (back-- > 0) { car.step(1 / 60, { throttle: -1, steer: tries % 2 ? 0.7 : -0.7, handbrake: false }, w); continue }
    steerTo(car, path[i] ?? car, !t || taxi.state === 'boarding' || d < 7 ? 0 : careful(car, path, i, Math.min(9, 2 + d * 0.5, i < path.length - 1 ? 9 : 5)), 1 / 60, w)
  }
  expect([seed, taxi.rides > 0, wallet.p.money > 25]).toEqual([seed, true, true])
  rides += taxi.rides; tooLate += late.filter(Boolean).length
  }
  expect(rides).toBeGreaterThanOrEqual(10)
  expect(tooLate).toBeLessThanOrEqual(rides / 2) // careful driving at 32 km/h is mostly in time
}, 120000)
test('police find and arrest someone who stands still, and lose someone they cannot see', () => {
  const { c, w, cars, net, t } = life(), p = new Police(net, w, cars, t), s = net.spot({ x: c.spawn[0], z: c.spawn[1] }, true)
  let level = 0
  p.onArrest = l => { level = l; p.clear() }
  const car = new Vehicle(s.x, s.z, s.heading, 0)
  cars.push(car)
  p.crime(24)
  expect(p.stars).toBe(1)
  for (let i = 0; i < 60 * 150 && !level; i++) p.step(1 / 60, car, car, () => true)
  expect(level).toBe(1)
  expect(p.stars).toBe(0)
  p.crime(50)
  expect(p.units.length).toBeLessThanOrEqual(1)
  expect(p.stars).toBe(2)
  for (let i = 0; i < 60 * 70; i++) p.step(1 / 60, { x: 1e5, y: 0, z: 1e5 }, null, () => true)
  expect(p.heat).toBe(0)
  expect(p.units.length).toBe(0)
}, 60000)
test('lights never show green to crossing streets at the same time', () => {
  const { sig } = life(), all = [...sig.approaches.values()]
  expect(sig.junctions.length).toBeGreaterThan(0)
  for (sig.time = 0; sig.time < 60; sig.time += 0.25) for (const a of all) for (const b of all)
    if (a.shift === b.shift && a.group !== b.group && Math.hypot(a.x - b.x, a.z - b.z) < 60 && sig.light(a) !== 'red') expect(sig.light(b)).toBe('red')
})
test('every postcard, bar and garage can be reached on foot', () => {
  const { c, w, net } = life(), all = [...cards(c, net), ...spots(c, net)]
  for (const p of all) expect([p, w.isFree(p.x, p.z, 0.4)]).toEqual([p, true])
  if (!c.sample) { expect(cards(c, net).length).toBe(39); expect(spots(c, net).length).toBeGreaterThanOrEqual(5) }
})
test('the tour lists every postcard once, and the signs on the map do not cover each other', () => {
  const { c, net } = life(), all = cards(c, net), ids = WALKS.flatMap(([, l]) => l)
  expect(new Set(ids).size).toBe(ids.length)
  expect(ids.length).toBe(41) // two of them come with the stadiums
  for (const p of all) expect(ids).toContain(p.id)
  for (const t of [...WALKS.map(([n]) => n), '7 found', '23 to discover', 'You have found 7 of 30 postcards.']) translate(t)
  expect([...missing]).toEqual(expect.not.arrayContaining(WALKS.map(([n]) => n)))
  if (!c.sample) for (const a of all) for (const b of all) if (a !== b) expect([a.id, b.id, Math.hypot(a.x - b.x, a.z - b.z) > 25]).toEqual([a.id, b.id, true])
})
test('traffic never turns back in a dead end, and some of it leaves the map', () => {
  const { c, t, net, cars, sig } = life(6), me = { x: c.sample ? c.bounds[2] - 90 : 654, z: c.spawn[1] } // near a street that leaves the map
  t.resize(24)
  let turns = 0, left = 0
  const at = new Map<Vehicle, { x: number; z: number }>()
  const last = new Map<Vehicle, [number, number]>(), was = new Set<Vehicle>()
  for (let i = 0; i < 60 * 150; i++) {
    sig.time += 1 / 60
    t.step(1 / 60, me, [], () => true)
    for (let a = 0; a < cars.length; a++) for (let b = 0; b < cars.length; b++) if (a !== b) cars[a].bump(cars[b])
    for (const p of t.pilots) {
      const l = last.get(p.car)
      const jumped = Math.hypot(p.car.x - (at.get(p.car)?.x ?? 1e6), p.car.z - (at.get(p.car)?.z ?? 1e6)) > 5 // a new car, not a turn
      at.set(p.car, { x: p.car.x, z: p.car.z })
      if (!jumped && l && l[0] === p.e.n && l[1] === p.a) turns++
      last.set(p.car, [p.a, p.e.n])
      if (p.car.out && !was.has(p.car)) { was.add(p.car); left++ } else if (!p.car.out) was.delete(p.car)
    }
  }
  expect(turns).toBe(0)
  expect(left).toBeGreaterThan(2)
  expect(net.nodes.length).toBeGreaterThan(0)
}, 60000)
test('Spanish texts keep every changing part and never fall back for known sentences', () => {
  expect(translate('“To Teatro Romea, please!”')).toBe('«¡A Teatro Romea, por favor!»')
  expect(translate('Your small classic')).toBe('Tu pequeño clásico')
  expect(translate('Fare €12, tip €6. “Great ride!”')).toBe('Carrera €12, propina €6. «¡Qué buen viaje!»')
  expect(translate('Postcard 3 of 30, +€15')).toBe('Postal 3 de 30, +€15')
  for (const d of DISHES) { translate(d.about); translate(whereFor(d.id)) }
  const { c, net } = life()
  for (const k of cards(c, net)) translate(k.fact)
  for (const s of STATS) translate(s.name)
  // Every quoted sentence in the code that is shown to the player.
  for (const f of ['main', 'taxi', 'delivery', 'story']) for (const m of readFileSync(`src/${f}.ts`, 'utf8').matchAll(/(?:say|toast|tr|complain|fail)\('([^'$]+)'|(?:title|text|label|button): '([^'$]+)'/g)) translate(m[1] ?? m[2])
  expect([...missing]).toEqual(['¡Qué rico!'].filter(t => missing.has(t)))
})
test('league matches: goals from play, both halves, players on the pitch, and no two games alike', () => {
  const results = new Set<string>()
  let goals = 0, shots = 0, home = 0
  for (let g = 0; g < 14; g++) {
    const l = new League(GUESTS[g % GUESTS.length], seeded(g * 13 + 5), fromArena, arenaHeading), kinds = new Set<string>()
    l.onEvent = e => { kinds.add(e) }
    let n = 0, away = 0
    while (!l.over && n++ < 30000) {
      l.step(1 / 60)
      if (l.running) for (const m of l.men) if (Math.abs(m.x) > FIELD.x + 6 || Math.abs(m.z) > FIELD.z + 4 || !Number.isFinite(m.x)) away++
    }
    expect([l.phase, away, kinds.has('kick'), kinds.has('shot'), kinds.has('over')]).toEqual(['end', 0, true, true, true])
    expect(l.score[0] + l.score[1]).toBe(l.goals.length)
    results.add(l.score.join('-'))
    goals += l.goals.length
    shots += l.shots[0] + l.shots[1]
    if (l.score[0] > l.score[1]) home++
  }
  expect(goals / 14).toBeGreaterThan(1.3)
  expect(goals / 14).toBeLessThan(5.5)
  expect(shots / 14).toBeGreaterThan(5)
  expect(results.size).toBeGreaterThan(4)
  expect(home).toBeLessThan(14)
}, 60000)
test('the city falls into pieces without losing anything, and every piece can be built', () => {
  const { c, w, net } = life(), bays = parkingBays(c, net, w), parts = [...partition(c, bays).values()]
  expect(parts.reduce((s, p) => s + p.buildings.length, 0)).toBe(c.buildings.filter(b => b.s !== -2).length)
  expect(parts.reduce((s, p) => s + p.ground.length, 0)).toBe(c.surfaces.length + c.outer.surfaces.length)
  expect(parts.reduce((s, p) => s + p.bays.length, 0)).toBe(bays.length)
  for (const p of parts.slice(0, 40)) {
    const o = buildChunk(p)
    if (o.body) { expect(o.body.pos.every(Number.isFinite)).toBe(true); expect(Math.max(...o.body.idx.slice(0, 5000))).toBeLessThan(o.body.pos.length / 3) }
  }
  if (c.sample) return
  // From the Cathedral you can drive all the way to the ticket office, and walk the last steps.
  const far = net.route({ x: c.spawn[0], z: c.spawn[1] }, arenaDoor, true)!
  expect(far.metres).toBeGreaterThan(6500)
  expect(far.metres).toBeLessThan(12000)
  expect(Math.hypot(toArena(arenaDoor).x, toArena(arenaDoor).z)).toBeLessThan(95)
  expect(addArena({ ...c, buildings: structuredClone(c.buildings) })).toBe(true)
  expect(w.isFree(arenaDoor.x, arenaDoor.z, 0.5)).toBe(true)
}, 60000)
test('traces of use lie on hard ground, once, and always in the same place', () => {
  expect(packed()).toBe(true)
  const { c, w, net } = life(), bays = parkingBays(c, net, w), parts = [...partition(c, bays).values()].filter(p => p.roads.length).slice(0, 30), seen = new Set<string>()
  let all = 0, soft = 0
  for (const p of parts) {
    const a = buildChunk(p).wear
    if (!a) continue
    if (all < 500) expect(buildChunk(p).wear!.pos).toEqual(a.pos)
    expect(a.pos.length).toBe(a.spot.length)
    for (let i = 0; i < a.pos.length; i += 18) {
      const x = (a.pos[i] + a.pos[i + 6]) / 2, z = (a.pos[i + 2] + a.pos[i + 8]) / 2, key = `${x.toFixed(3)},${z.toFixed(3)},${a.spot[i].toFixed(4)}`
      expect(Number.isFinite(x + z)).toBe(true)
      expect(seen.has(key)).toBe(false)
      seen.add(key); all++
      if (surfaceAt(c, x, z) !== 'hard') soft++
    }
  }
  expect(all).toBeGreaterThan(c.sample ? 20 : 2000)
  expect(soft / all).toBeLessThan(0.05)
}, 60000)
test('it gets dark at night and the sun always lights from above', () => {
  const d = new Daylight()
  let h = 0, jumps = 0, last = 0
  for (let i = 0; i < 24 * 60; i++) {
    h = i / 60
    d.set(h)
    expect(d.dir.y).toBeGreaterThan(0.1)
    if (i) jumps = Math.max(jumps, Math.abs(d.night - last))
    last = d.night
  }
  expect(jumps).toBeLessThan(0.03) // no sudden darkness
  d.set(19); expect(d.golden).toBeGreaterThan(0.5)
  d.set(13); expect(d.golden).toBe(0)
  d.set(12); expect(d.night).toBe(0)
  d.set(23); expect(d.night).toBe(1)
  expect(advance(23.999, 1)).toBeLessThan(1)
})
test('traffic lights stand beside the street, never on it', () => {
  const { sig, net } = life()
  const poles = [...sig.approaches.values()].map(a => a.pole).filter(p => p !== null)
  expect(poles.length).toBeGreaterThan(sig.approaches.size * 0.8)
  for (const [x, z] of poles) expect(net.onStreet(x, z, 0.1)).toBe(false)
})
test('an autopilot delivers warm food, and cold or shaken food pays less', () => {
  expect(payment(500, 1, false)).toBeGreaterThan(payment(500, 0.2, false))
  expect(payment(500, 1, true)).toBeGreaterThan(payment(500, 1, false))
  let good = 0
  for (const seed of [1, 2, 3, 4]) {
  const { c, w, net, rnd } = life(seed), wallet = new Wallet('test2'), job = new Delivery(net, w, wallet, rnd), at = spots(c, net).find(s => s.kind === 'delivery')!
  const s = net.spot(at, true), car = new Vehicle(s.x, s.z, s.heading, 0, 3)
  let ended = false, all = false, path: { x: number; z: number }[] = [], i = 0, still = 0, back = 0, tries = 0
  job.onTarget = t => { path = t ? net.route(car, t, true)!.points : []; i = 0 }
  job.onDone = (_, a) => { ended = true; all = a }
  job.start(car)
  expect(job.left).toBeGreaterThanOrEqual(3)
  let warm = 1
  for (let k = 0; k < 60 * 900 && !ended; k++) {
    warm = job.warm
    job.step(1 / 60, car)
    if (!job.target) continue
    if (k % 300 === 0) { path = net.route(car, job.target, true)!.points; i = 0 }
    while (i < path.length - 1 && Math.hypot(path[i].x - car.x, path[i].z - car.z) < 4) i++
    const d = Math.hypot(job.target.x - car.x, job.target.z - car.z)
    still = d > 12 && Math.abs(car.speed) < 0.3 ? still + 1 : 0
    if (still > 90 || (back < 0 && [2.5, 4].some(q => w.overWater(car.x + Math.sin(car.heading) * q, car.z + Math.cos(car.heading) * q)))) { still = 0; back = 80; tries++ }
    if (back-- > 0) { car.step(1 / 60, { throttle: -1, steer: tries % 2 ? 0.6 : -0.6, handbrake: false }, w); continue }
    steerTo(car, path[i] ?? car, d < 7 ? 0 : careful(car, path, i, Math.min(10, 2 + d * 0.5, i < path.length - 1 ? 10 : 5)), 1 / 60, w)
  }
  if (ended && all && warm > 0.02 && wallet.p.money > 35) good++ // 36 km/h is enough to arrive before the food is cold
  }
  expect(good).toBeGreaterThanOrEqual(3)
}, 120000)
test('races: three courses with fair medals, checkpoints in order and a clean finish', () => {
  const { net, w } = life(), all = tracks(net)
  expect(all.length).toBe(3)
  for (const t of all) {
    expect(t.times[0]).toBeLessThan(t.times[1])
    expect(t.metres / t.times[0]).toBeLessThan(25) // gold is possible without flying
    const race = new Race(), car = new Vehicle(0, 0, 0, 0, 6)
    let time = 0, i = 1
    race.onFinish = (_, s) => { time = s }
    race.begin(t, car)
    for (let k = 0; k < 60 * 200 && race.running; k++) {
      race.step(1 / 60, car)
      if (race.held) { expect(Math.abs(car.speed)).toBe(0); continue }
      while (i < t.path.length - 1 && Math.hypot(t.path[i].x - car.x, t.path[i].z - car.z) < 3.5 + car.speed * 0.28) i++
      const p = t.path[i], n = t.path[i + 1], left = Math.hypot(p.x - car.x, p.z - car.z)
      let goal = 14
      if (n) { const a = Math.atan2(p.x - car.x, p.z - car.z), b = Math.atan2(n.x - p.x, n.z - p.z), turn = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); goal = Math.min(goal, Math.sqrt(Math.max(4, 13 - turn * 9) ** 2 + 18 * Math.max(0, left - 3))) }
      steerTo(car, p, goal, 1 / 60, w, 2.6)
    }
    expect([t.id, time > 0, medal(t, time) >= 1]).toEqual([t.id, true, true])
  }
}, 60000)
test('the whole story can be played: six missions, a van to follow, police to lose', () => {
  const { c, w, cars, net, t } = life(6), wallet = new Wallet('test3'), story = new Story(net, w, cars, wallet), me = { x: story.home.x, y: 0, z: story.home.z }
  const car = new Vehicle(story.home.road.x, story.home.road.z, 0, 0, 1), log: string[] = [], said: string[] = []
  cars.push(car)
  t.resize(14)
  let path: { x: number; z: number }[] = [], i = 0, still = 0, back = 0, stars = 0, wins = 0, clock = 0
  story.onFail = (why, m) => log.push(`${m.title}: ${why}`)
  story.onWin = () => { wins++ }
  story.onAlarm = () => { stars = 2; clock = 0 }
  story.onTalk = (l, then) => { said.push(...l.map(x => x[1])); then() }
  for (const m of MISSIONS) {
    story.begin(car)
    expect(story.mission).toBe(m)
    for (let k = 0; k < 60 * 600 && story.mission; k++) {
      clock += 1 / 60
      if (stars && clock > 5) stars = 0
      const s = story.now!, follow = s.do === 'follow'
      const hop = !!s.foot
      if (story.riddle) story.help()
      if (hop) { me.x = story.target!.x; me.z = story.target!.z } else { me.x = car.x; me.z = car.z }
      story.step(1 / 60, hop ? null : car, me, stars, () => true)
      t.guest = car
      t.step(1 / 60, me, [], () => true)
      if (!story.target) continue
      if (k % 60 === 0) { path = net.route(car, story.target, true)?.points ?? [story.target]; i = 0 }
      while (i < path.length - 1 && Math.hypot(path[i].x - car.x, path[i].z - car.z) < 6) i++
      const d = Math.hypot(story.target.x - car.x, story.target.z - car.z)
      still = d > 14 && Math.abs(car.speed) < 0.3 && !follow ? still + 1 : 0
      if (still > 90) { still = 0; back = 80 }
      if (back-- > 0) { car.step(1 / 60, { throttle: -1, steer: 0.6, handbrake: false }, w); continue }
      const v = follow ? (d < 24 ? 0 : Math.min(13, (d - 20) * 0.5)) : d < 8 ? 0 : Math.min(13, 2 + d * 0.5, i < path.length - 1 ? 13 : 6)
      const p = path[i] ?? car, n = path[i + 1]
      const turn = n ? Math.abs(Math.atan2(Math.sin(Math.atan2(n.x - p.x, n.z - p.z) - car.heading), Math.cos(Math.atan2(n.x - p.x, n.z - p.z) - car.heading))) : 0
      steerTo(car, p, Math.min(v, Math.sqrt((9 - Math.min(5, turn * 4)) ** 2 + 13 * Math.max(0, Math.hypot(p.x - car.x, p.z - car.z) - 4))), 1 / 60, w, 2.6)
    }
    expect([m.title, log, story.mission]).toEqual([m.title, [], null])
  }
  expect([wins, story.finished, story.nextUp]).toEqual([MISSIONS.length, true, null])
  expect(said.length).toBeGreaterThan(20)
  expect(wallet.p.money).toBe(20 + MISSIONS.reduce((n, m) => n + m.prize, 0)) // no bonus for riddles solved with help
  expect(c.name).toBeDefined()
}, 90000)
test('story people stand on dry, free ground, and every story text has a Spanish version', () => {
  const { c, w, cars, net } = life(), story = new Story(net, w, cars, new Wallet('test4'))
  expect(w.isFree(story.home.x, story.home.z, 0.4)).toBe(true)
  const place = (story as unknown as { place(at: [number, number], who: string): { x: number; z: number; road: { x: number; z: number } } }).place.bind(story)
  for (const m of MISSIONS) for (const s of m.steps) if (s.at) {
    const p = place(s.at, 'Lola')
    expect([s.who, w.clear(p.road, p, 0.5), Math.hypot(p.x - p.road.x, p.z - p.road.z) > 1]).toEqual([s.who, 1, true]) // beside the road, not inside a house
  }
  const others = c.sample ? [] : spots(c, net)
  for (const s of [story.home.road, ...MISSIONS.flatMap(m => m.steps.flatMap(q => (q.at ? [net.spot({ x: q.at[0], z: q.at[1] }, true)] : [])))]) for (const q of others) expect([q.name, Math.hypot(q.x - s.x, q.z - s.z) > 12]).toEqual([q.name, true]) // lights do not overlap
  const before = missing.size
  for (const m of MISSIONS) {
    for (const x of [m.title, ...m.intro.flat(), ...m.outro.flat(), ...m.steps.flatMap(s => [s.task, s.name ?? '', s.who ?? '', s.carry ?? '', ...(s.talk ?? []).flat()])]) translate(x)
    for (const s of m.steps) if (s.at) expect(net.route(story.home.road, net.spot({ x: s.at[0], z: s.at[1] }, true), true)).not.toBeNull()
  }
  expect([...missing].slice(before)).toEqual([])
})
test('on foot the camera swings behind the player, without spinning when stepping back', () => {
  const after = (heading: number, pace: number, seconds: number) => { let yaw = 0; for (let i = 0; i < seconds * 60; i++) yaw = follow(yaw, heading, pace, 1 / 60); return yaw }
  expect(after(1.2, 3, 2)).toBeCloseTo(1.2, 1) // a corner to the left
  expect(after(-1.2, 3, 2)).toBeCloseTo(-1.2, 1)
  expect(after(1.2, 3, 0.1)).toBeLessThan(0.3) // softly, not at once
  expect(after(Math.PI, 3, 3)).toBe(0) // straight towards the camera
  expect(after(1.2, 0, 3)).toBe(0) // standing still
  expect(follow(3.1, -3.1, 3, 1)).toBeGreaterThan(3.1) // takes the short way round
})
test('the red seats of Tribuna Lateral spell the name of the club, in the middle of the stand', () => {
  const row = (i: number) => Array.from({ length: 112 }, (_, k) => (lettered(55.5 - k, i) ? '#' : '.')).join('') // from the north end to the south end, as seen from the other side
  expect([row(0), row(15)].join('')).not.toContain('#') // the first and the last row stay white
  const first = row(14).indexOf('#'), last = row(14).lastIndexOf('#')
  expect(Math.abs(first + last - 111)).toBeLessThan(6)
  expect(row(13).slice(first).startsWith('####')).toBe(true) // the R begins in the north, with its bow on top
  expect(row(2).slice(first, first + 6)).toMatch(/^#+\.+#/) // and has two legs at the bottom
})
test('things in the streets leave room to walk and drive, and fly when a car hits them', () => {
  const { c, w, net } = life(), walks = new Sidewalks(net, w), door = c.spawn
  assignShops(c.buildings, c.places.filter(p => LIVELY.includes(p.n)))
  const clutter = new Clutter(null, c, w, net, walks, [], [[door[0], door[1], 4]]), all = [...clutter.cells.values()].flat()
  expect(all.length).toBeGreaterThan(c.sample ? 40 : 15000)
  const wrong = all.filter(o => (o.kind !== 'chair' && net.onRoad(o.x, o.z, 0)) || Math.hypot(o.x - door[0], o.z - door[1]) < 4)
  expect(wrong.map(o => [o.kind, o.x, o.z])).toEqual([])
  // Nobody has to walk through a table.
  const near = (x: number, z: number) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].flatMap(([a, b]) => clutter.cells.get(`${Math.floor(x / 40) + a},${Math.floor(z / 40) + b}`) ?? [])
  let inWay = 0, steps = 0
  for (const s of walks.stretches.filter((_, i) => i % (c.sample ? 1 : 12) === 0)) {
    const p = walks.points[s.a], q = walks.points[s.b], n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / 2)
    for (let k = 0; k <= n; k++) { steps++; const x = p.x + ((q.x - p.x) * k) / n, z = p.z + ((q.z - p.z) * k) / n; if (near(x, z).some(o => Math.hypot(o.x - x, o.z - z) < 0.34)) inWay++ }
  }
  expect(inWay / steps).toBeLessThan(0.002)
  // A car into a bin
  const bin = all.find(o => ['bin', 'planter', 'tree'].includes(o.kind))!, car = new Vehicle(bin.x, bin.z - 2.3, 0, 0)
  car.vz = 12
  expect(clutter.step(1 / 60, null, car)).toBeGreaterThan(1)
  expect(bin.fly).not.toBeNull()
  for (let i = 0; i < 60 * 12; i++) clutter.step(1 / 60, null, null)
  expect([bin.fly!.still, bin.fly!.y, w.isFree(bin.fly!.x, bin.fly!.z, 0.1)]).toEqual([true, 0, true])
  // On foot you go around.
  const other = all.find(o => o.kind === 'tree' && !o.fly && w.isFree(o.x + 0.8, o.z, 0.35) && w.isFree(o.x + 0.3, o.z, 0.35))
  if (other) { const me = { x: other.x + 0.1, z: other.z }; for (let i = 0; i < 5; i++) clutter.step(1 / 60, me, null); expect(Math.hypot(me.x - other.x, me.z - other.z)).toBeGreaterThan(0.55) }
}, 60000)
test('every shop has its own name, and equal shops are not next to each other', () => {
  expect(new Set(SHOPS.flatMap(q => q[2])).size).toBe(KINDS * NAMES)
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City, at: [number, number, number][] = [], t0 = performance.now()
  assignShops(c.buildings, c.places.filter(p => LIVELY.includes(p.n)))
  const took = performance.now() - t0
  for (const b of c.buildings) {
    let e = 0
    for (const q of b.r) for (let i = 0; i < q.length; i += 2) {
      const edge = e++, j = (i + 2) % q.length, len = Math.hypot(q[j] - q[i], q[j + 1] - q[i + 1]), ids = b.shops?.[edge] ?? []
      expect(ids.length).toBe(unitsOf(b, i, b.e[edge], len))
      ids.forEach((id, k) => { expect(kindOf(id)).toBeLessThan(KINDS); at.push([q[i] + ((q[j] - q[i]) * (k + 0.5)) / ids.length, q[i + 1] + ((q[j + 1] - q[i + 1]) * (k + 0.5)) / ids.length, id]) })
    }
  }
  let close = 0, name = 0, kind = 0
  for (let i = 0; i < at.length; i++) for (let k = i + 1; k < at.length; k++) {
    const dx = Math.abs(at[i][0] - at[k][0]), dz = Math.abs(at[i][1] - at[k][1])
    if (dx > 120 || dz > 120) continue
    const d = Math.hypot(dx, dz), c = kindOf(at[i][2])
    if (d < 120 && at[i][2] === at[k][2]) { name++; if (d < 40) close++ }
    if (d < 20 && c === kindOf(at[k][2]) && ![11, 16, 17].includes(c)) kind++ // bars may stand side by side
  }
  console.log(Math.round(took), 'ms, shops', at.length, 'same name within 40 m', close, 'within 120 m', name, 'same kind within 20 m', kind)
  expect(close).toBeLessThanOrEqual(at.length * 0.001)
  expect(name).toBeLessThanOrEqual(at.length * 0.1)
  expect(kind).toBeLessThanOrEqual(at.length * 0.01)
}, 60000)
test('a match goes on at the same score and minute after the page was closed', () => {
  const make = () => new League(GUESTS[0], seeded(3), fromArena, arenaHeading), l = make()
  expect(l.remember(1)).toEqual({ place: 1, score: [0, 0], second: false, time: 0 }) // before kick-off
  while (l.minute < 30) l.step(1 / 60)
  l.score = [2, 1]
  const back = make()
  back.resume(JSON.parse(JSON.stringify(l.remember(1))))
  expect([back.phase, back.minute, back.score]).toEqual(['first', 30, [2, 1]])
  while (l.phase !== 'second') l.step(1 / 60)
  const late = make()
  late.resume(l.remember(1))
  expect([late.phase, late.minute]).toEqual(['second', 46])
  for (let i = 0; i < 60 * 200 && late.phase !== 'end'; i++) late.step(1 / 60)
  expect(late.phase).toBe('end')
  const odd = make()
  odd.resume({ place: 0, score: ['x', -4], second: true, time: 1e9 } as never) // a broken save does no harm
  expect([odd.score, odd.minute]).toEqual([[0, 0], 90])
})
test('the old ground: a full match with goals, fans who arrive, and fair penalties', () => {
  const p = toWorld(12, -7), q = toLocal(p)
  expect([Math.round(q.x), Math.round(q.z)]).toEqual([12, -7])
  const { c, w, net, rnd } = life(9), match = new Match(net, new Sidewalks(net, w), w, rnd), seen = new Set<string>(), centre = toWorld(0, 0)
  let goals = 0, out = 0
  match.onGoal = () => { goals++ }
  for (let i = 0; i < 60 * 1450; i++) { // three matches
    match.step(1 / 60, centre, true, false, () => true)
    seen.add(match.phase)
    if (match.phase === 'play') for (const o of match.players) if (Math.abs(o.x) > 56 || Math.abs(o.z) > 36) out++
  }
  expect([...seen].sort()).toEqual(['after', 'before', 'play'])
  expect([goals, goals >= 1 && goals <= 30, out]).toEqual([goals, true, 0])
  let total = 0
  const shoot = new Penalties(rnd)
  shoot.onDone = n => { total += n }
  for (let k = 0; k < 40; k++) { shoot.start(); for (let i = 0; i < 60 * 60 && shoot.on; i++) { if ((shoot.stage === 'side' && Math.abs(shoot.aim.z) < 3.3 && rnd() < 0.03) || (shoot.stage === 'height' && shoot.aim.y < 2.2 && rnd() < 0.05)) shoot.tap(); shoot.step(1 / 60) } }
  expect([total / 40 / SHOTS > 0.45, total / 40 / SHOTS < 0.9]).toEqual([true, true])
  if (c.sample) return
  // The real map: you can walk from the street through the gate to the pitch, cars cannot.
  expect(addStadium(c)).toBe(true)
  const real = new Collision(c)
  closeGate(real)
  const walk = (radius: number) => {
    const o = { ...toWorld(OUTER.x + 3, GATE_Z) }, way = toWorld(1, 0), zero = toWorld(0, 0)
    for (let i = 0; i < 800; i++) { o.x -= (way.x - zero.x) * 0.05; o.z -= (way.z - zero.z) * 0.05; real.push(o, radius) }
    return toLocal(o).x
  }
  expect(walk(0.35)).toBeLessThan(50)
  expect(walk(0.9)).toBeGreaterThan(65)
  expect(real.isFree(gate.x, gate.z, 0.4)).toBe(true)
  // The second way in, from the car park below the west stand: also only for people, and nobody parks in front of it.
  const enter = (radius: number) => { const o = { ...parkGate }, a = toWorld(0, 0), b = toWorld(0, 1); for (let i = 0; i < 700; i++) { o.x -= (b.x - a.x) * 0.05; o.z -= (b.z - a.z) * 0.05; real.push(o, radius) } return toLocal(o).z }
  expect(enter(0.35)).toBeLessThan(34)
  expect(enter(0.95)).toBeGreaterThan(58)
  const spots = parkingBays(c, new Navigation(c), real, keepFree)
  for (let i = 0; i < spots.length; i += 3) { const p = toLocal({ x: spots[i], z: spots[i + 1] }); expect(Math.abs(p.x + 27) < 3.4 && p.z > 58 && p.z < 70).toBe(false) }
}, 60000)
test('the bullring: one open gate, a closed ring of walls, and a fence that leaves the pavement free', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  if (c.sample) { expect(addBullring(c)).toBe(false); return }
  const before = c.buildings.length
  expect(addBullring(c) && addRingside(c)).toBe(true)
  expect(c.buildings.length).toBe(before) // the flat block is gone, a ring with a way in is there
  const w = new Collision(c)
  closeRing(w)
  const { x: mx, z: mz } = ringMiddle, run = (x: number, z: number, tx: number, tz: number, r = 0.35) => { const p = { x, z }, d = Math.hypot(tx - x, tz - z); for (let i = 0; i < d / 0.05 + 60; i++) { const e = Math.hypot(tx - p.x, tz - p.z); if (e < 0.06) break; p.x += ((tx - p.x) / e) * 0.05; p.z += ((tz - p.z) / e) * 0.05; w.push(p, r) } return p }
  const inside = run(ringGate.x, ringGate.z, mx, mz)
  expect(Math.hypot(inside.x - mx, inside.z - mz)).toBeLessThan(1)
  for (let k = 2; k < 71; k++) { // from every other side the wall holds, also around the main front
    const a = Math.atan2(ringGate.x - mx, ringGate.z - mz) + (k * Math.PI) / 36, p = run(mx + Math.sin(a) * 60, mz + Math.cos(a) * 60, mx, mz)
    expect(Math.hypot(p.x - mx, p.z - mz), `side ${k}`).toBeGreaterThan(29)
  }
  const along = (r: number) => ({ x: mx + ((ringGate.x - mx) * r) / 58.5, z: mz + ((ringGate.z - mz) * r) / 58.5 })
  expect([ringCeiling(along(45)), ringCeiling(along(20)), ringCeiling(along(58))]).toEqual([4.2, null, null]) // the camera stays below the ceiling of the passage only
  const card = cards(c, new Navigation(c)).find(q => q.id === 'Plaza de Toros')!
  expect(Math.hypot(card.x - ringGate.x, card.z - ringGate.z)).toBeLessThan(25)
}, 60000)
test('people keep to pavements and cross only where streets meet', () => {
  const { c, w, net, rnd } = life(5), ped = new Pedestrians(net, w, rnd, 70), s = net.spot({ x: -298, z: -200 }, true)
  let road = 0, all = 0
  for (let i = 0; i < 60 * 60; i++) {
    ped.step(1 / 60, { ...s, y: 0 }, false, [], () => true)
    if (i > 300 && i % 30 === 0) for (const p of ped.list) if (p.x < 1e5) { all++; if (!p.crossing && net.onRoad(p.x, p.z, -0.5)) road++ }
  }
  expect(all).toBeGreaterThan(3000)
  expect(road / all).toBeLessThan(c.sample ? 0.08 : 0.05)
}, 60000)
test('the Real Casino opens on Calle Trapería, in the middle of its front', () => {
  const { c, w, cars, net } = life()
  if (c.sample) return
  const g = new Proxy({}, { get: (_, k) => (String(k).endsWith('Gradient') ? () => ({ addColorStop() {} }) : () => {}), set: () => true })
  ;(globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => g }) }
  const story = new Story(net, w, cars, new Wallet('test8')), door = new Interiors(null, c, w, net, story.home).rooms.find(q => q.id === 'Real Casino')!.door
  const card = cards(c, net).find(q => q.id === 'Real Casino')!
  for (const p of [door, card]) expect(streetAt(c, p.x, p.z)).toBe('Calle Trapería')
  expect(Math.hypot(door.x + 55.65, door.z + 178.9)).toBeLessThan(1.6)
  expect(Math.hypot(door.x - card.x, door.z - card.z)).toBeGreaterThan(5)
  // Nothing stands between the street and the door.
  const things = new Clutter(null, c, w, net, new Sidewalks(net, w), [], []), all = [...things.cells.values()].flat()
  expect(all.filter(q => Math.hypot(q.x - door.x, q.z - door.z) < 2.2).map(q => q.kind)).toEqual([])
}, 60000)
test('every open building has a door on the street, room to walk and a way out', () => {
  // Pictures need a browser, so here the drawing is a stand-in.
  const g = new Proxy({}, { get: (_, k) => (String(k).endsWith('Gradient') ? () => ({ addColorStop() {} }) : () => {}), set: () => true })
  ;(globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => g }) }
  const { c, w, cars, net } = life(), story = new Story(net, w, cars, new Wallet('test7')), inside = new Interiors(null, c, w, net, story.home)
  expect(inside.rooms.map(q => q.id)).toEqual(c.sample ? ['Casa Lola'] : ['Casa Lola', 'Cathedral', 'Mercado de Verónicas', 'Real Casino', 'Home'])
  for (const q of inside.rooms) {
    expect([q.id, w.isFree(q.door.x, q.door.z, 0.4), w.isFree(q.start.x, q.start.z, 0.4)]).toEqual([q.id, true, true])
    expect([q.id, inside.nearDoor(q.door)?.id]).toEqual([q.id, q.id])
    // The door is really outside: the street can be reached from it in a straight line.
    const near = net.spot(q.door, false)
    expect([q.id, Math.hypot(near.x - q.door.x, near.z - q.door.z) < 30 && w.clear(near, q.door, 0.5)]).toEqual([q.id, 1])
    inside.inside = q
    expect(inside.atExit(q.start)).toBe(true)
    // From the entrance you can reach the bar, or at least ten steps, without passing through anything.
    const seen = new Set(['0,0']), todo: [number, number][] = [[0, 0]]
    let counter = !q.counter
    while (todo.length && seen.size < 9000) {
      const [i, k] = todo.shift()!
      if (inside.atCounter({ x: q.start.x + i * 0.4, z: q.start.z + k * 0.4 })) counter = true
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = `${i + a},${k + b}`, x = q.start.x + 0.07 + (i + a) * 0.4, z = q.start.z - 0.07 + (k + b) * 0.4; if (!seen.has(n) && w.isFree(x, z, 0.33)) { seen.add(n); todo.push([i + a, k + b]) } }
    }
    expect([q.id, counter, seen.size > 120, seen.size < 9000]).toEqual([q.id, true, true, true]) // and the walls have no holes
    for (const s of q.home?.spots ?? []) {
      expect([s.id, w.isFree(s.x, s.z, 0.33)]).toEqual([s.id, true])
      const reached = [...seen].some(n => { const [i, k] = n.split(',').map(Number); return q.home!.near({ x: q.start.x + 0.07 + i * 0.4, z: q.start.z - 0.07 + k * 0.4 })?.id === s.id })
      expect([s.id, reached]).toEqual([s.id, true]) // also in the bathroom, through its door
    }
    for (const p of q.people) expect([q.id, w.isFree(p.x, p.z, 0.2)]).toEqual([q.id, true])
    inside.inside = null
  }
})
test('random driving never enters a building in the built city', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  const w = new Collision(c), v = new Vehicle(c.spawn[0], c.spawn[1], 0, 0)
  const inside = (r: number[]) => {
    let hit = false
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
      if (r[i + 1] > v.z !== r[j + 1] > v.z && v.x < ((r[j] - r[i]) * (v.z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) hit = !hit
    return hit
  }
  for (let i = 0; i < 60 * 120; i++) {
    v.step(1 / 60, { throttle: i % 400 < 330 ? 1 : -1, steer: Math.sin(i / 47) + Math.sin(i / 170), handbrake: i % 900 > 860 }, w)
    if (i % 20 === 0) for (const b of c.buildings) if (inside(b.r[0])) expect(b.r.slice(1).some(inside)).toBe(true)
  }
})
test('grass grows in parks and fields only, and never on a football pitch', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  addStadium(c)
  const g = new Grass(null, c), lawn = c.surfaces.find(s => s.k === 'park' && !s.mown)!, inside = (rings: number[][], x: number, z: number) => rings.reduce((n, q) => { for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) if (q[i + 1] > z !== q[j + 1] > z && x < ((q[j] - q[i]) * (z - q[i + 1])) / (q[j + 1] - q[i + 1]) + q[i]) n = !n; return n }, false)
  const [x, z] = lawn.r[0]
  g.draw({ x, z }, { x, z }, 0.5)
  expect(g.count).toBe(0) // nothing on Low
  g.quality('high')
  g.draw({ x, z }, { x, z }, 0.5)
  expect(g.count).toBeGreaterThan(20)
  expect(g.count).toBeLessThanOrEqual(10000)
  const at = g.mesh.geometry.getAttribute('place').array, green = c.surfaces.filter(s => (s.k === 'park' || s.k === 'field') && !s.mown)
  for (let i = 0; i < g.count; i += 7) expect(green.some(s => inside(s.r, at[i * 4], at[i * 4 + 1]))).toBe(true)
  for (const s of c.surfaces.filter(q => q.mown)) { const xs = s.r[0].filter((_, i) => i % 2 === 0), zs = s.r[0].filter((_, i) => i % 2); expect(g.on((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2)).toBe(0) }
})
test('people have a figure, a hairstyle and never a beard that does not fit', () => {
  const r = seeded(9), all = Array.from({ length: 600 }, () => randomLook(r)), women = all.filter(l => l.woman)
  expect(women.length).toBeGreaterThan(200)
  expect(women.length).toBeLessThan(400)
  expect(women.some(l => l.beard)).toBe(false)
  expect(all.every(l => STYLES.includes(l.style!))).toBe(true)
  for (const l of all.slice(0, 50).map(asMan)) expect([l.woman, l.style === 'short' || l.style === 'curls']).toEqual([false, true])
})
test('a new game begins with an empty wallet and without a character', () => {
  const w = new Wallet('test')
  Object.assign(w.p, { money: 900, story: 4, cards: ['Cathedral'], look: { skin: 1 } })
  w.erase()
  expect([w.p.money, w.p.story, w.p.cards, w.p.look, w.p.cars]).toEqual([20, 0, [], {}, []])
})
test('arms and legs reach the point where the hand or foot should be', () => {
  for (const [down, out] of [[0.45, 0.2], [0.3, 0.4], [0.1, 0.5]]) for (const knee of [true, false]) {
    const [a, b] = reach(down, out, 0.32, 0.3, knee)
    // An angle turns a limb that hangs down: positive is backwards.
    expect(Math.cos(a) * 0.32 + Math.cos(a + b) * 0.3).toBeCloseTo(down, 2)
    expect(-(Math.sin(a) * 0.32 + Math.sin(a + b) * 0.3)).toBeCloseTo(out, 2)
  }
})
test('guests sit at the terraces when it is time to eat, run from a car and come back', () => {
  const { c, w, net } = life(), walks = new Sidewalks(net, w)
  assignShops(c.buildings, c.places.filter(p => LIVELY.includes(p.n)))
  const clutter = new Clutter(null, c, w, net, walks, [], []), seats = clutter.seats().filter(s => s.table)
  expect(seats.length).toBeGreaterThan(8)
  expect(seats.every(s => Math.hypot(s.x - s.table!.x, s.z - s.table!.z) < 1.5)).toBe(true)
  expect(busyAt(4)).toBe(0); expect(busyAt(14)).toBeGreaterThan(0.7); expect(busyAt(21.5)).toBeGreaterThan(busyAt(17))
  const full = (a: { x: number; z: number }) => seats.filter(s => Math.hypot(s.x - a.x, s.z - a.z) < 30).length, some = seats.filter((_, i) => i % Math.ceil(seats.length / 60) === 0).map(s => ({ s, n: full(s) }))
  const spot = some.sort((a, b) => b.n - a.n)[0].s, me = { x: spot.x, z: spot.z }
  const from = performance.now(), t = new Terraces(clutter, w)
  expect(performance.now() - from).toBeLessThan(1500)
  t.step(1 / 60, me, 14, []); const lunch = t.people.length
  t.step(1 / 60, me, 4, []); const night = t.people.length
  t.step(1 / 60, me, 14, [])
  expect(lunch).toBeGreaterThan(2)
  expect(night).toBeLessThan(lunch / 4) // somebody may still sit on a bench
  const p = t.people.find(p => p.pose && Math.hypot(p.x - me.x, p.z - me.z) < 30)!, home = { x: p.x, z: p.z }
  const car = Object.assign(new Vehicle(p.x, p.z - 7, 0, 0), { vz: 8 })
  let far = 0
  for (let i = 0; i < 90; i++) { t.step(1 / 60, me, 14, [car]); far = Math.max(far, Math.hypot(p.x - home.x, p.z - home.z)) }
  expect(far).toBeGreaterThan(1)
  for (let i = 0; i < 60 * 25; i++) t.step(1 / 60, me, 14, [])
  expect(Math.hypot(p.x - home.x, p.z - home.z)).toBeLessThan(0.5)
  expect(p.pose).toBeTruthy()
}, 60000)
test('dogs stay on the lead and never step into the road alone', () => {
  const { w, net, rnd } = life(5), ped = new Pedestrians(net, w, rnd, 70), dogs = new Dogs(null, w, net), s = net.spot({ x: -298, z: -200 }, true)
  dogs.resize(8)
  let all = 0, road = 0, far = 0
  for (let i = 0; i < 60 * 60; i++) {
    ped.step(1 / 60, { ...s, y: 0 }, false, [], () => true)
    dogs.step(1 / 60, ped.list, null)
    if (i > 300 && i % 20 === 0) for (const d of dogs.list) if (d.owner) { all++; far = Math.max(far, Math.hypot(d.x - d.owner.x, d.z - d.owner.z)); if (!d.owner.crossing && net.onRoad(d.x, d.z, -0.4)) road++ }
  }
  expect(all).toBeGreaterThan(500)
  expect(far).toBeLessThan(2.2)
  expect(road / all).toBeLessThan(0.03)
}, 60000)
test('cyclists ride in the street with the cars, without falls or jams', () => {
  const { w, net, rnd, sig, t, cars, c } = life(4), riders = new Riders(null, net, w, sig, rnd, e => t.leads(e)), me = { ...net.spot({ x: c.spawn[0], z: c.spawn[1] }, true), y: 0 }
  t.resize(20); riders.resize(8)
  let falls = 0, all = 0, off = 0, moving = 0, still = 0
  riders.onFall = () => falls++
  riders.taken = (n, last, h) => t.taken(n, last, h)
  for (let i = 0; i < 60 * 120; i++) {
    sig.step(1 / 60, null)
    t.riders = riders.list.map(p => ({ x: p.bike.x, z: p.bike.z, heading: p.bike.heading, v: p.v, still: p.still, to: p.to, dist: p.dist, last: p.last }))
    t.step(1 / 60, me, [], () => true)
    riders.step(1 / 60, me, cars, [], () => true)
    if (i > 300 && i % 20 === 0) for (const p of riders.list) if (p.x < 1e5) { all++; if (!net.onRoad(p.bike.x, p.bike.z, 0.3)) off++; if (p.v > 1) moving++; still = Math.max(still, p.still) }
  }
  expect(all).toBeGreaterThan(800)
  expect(falls).toBeLessThan(4)
  expect(off / all).toBeLessThan(0.02)
  expect(moving / all).toBeGreaterThan(0.6)
}, 90000)
test('nobody drives in circles, and no car waits forever', () => {
  const { net, rnd, sig, t, cars, w, c } = life(8), riders = new Riders(null, net, w, sig, rnd, e => t.leads(e)), me = { ...net.spot({ x: c.spawn[0], z: c.spawn[1] }, true), y: 0 }
  t.resize(24); riders.resize(8)
  riders.taken = (n, last, h) => t.taken(n, last, h)
  const spun = new Map<object, { x: number; z: number; h: number; i: number }>(), still = new Map<object, number>()
  let circles = 0, all = 0, waits = 0
  for (let i = 0; i < 60 * 150; i++) {
    sig.step(1 / 60, null)
    t.riders = riders.list.map(p => ({ x: p.bike.x, z: p.bike.z, heading: p.bike.heading, v: p.v, still: p.still, to: p.to, dist: p.dist, last: p.last }))
    t.step(1 / 60, me, [], () => true)
    riders.step(1 / 60, me, cars, [], () => true)
    if (i < 600 || i % 30) continue
    for (const p of [...cars, ...riders.list.map(r => r.bike)]) {
      if (p.x > 1e5) { spun.delete(p); continue }
      const a = spun.get(p)
      // A full turn within a few metres.
      if (!a || i - a.i > 60 * 12 || Math.hypot(p.x - a.x, p.z - a.z) > 9) spun.set(p, { x: p.x, z: p.z, h: p.heading, i })
      else if (Math.abs(p.heading - a.h) > 6.2) { circles++; spun.delete(p) }
    }
    for (const p of t.pilots) if (p.car.x < 1e5) { const s = Math.abs(p.car.speed) < 0.4 ? (still.get(p) ?? 0) + 0.5 : 0; still.set(p, s); all++; if (s > 25) waits++ }
  }
  expect(circles).toBeLessThan(3)
  expect(waits / all).toBeLessThan(0.02)
}, 120000)
test('drivers go round you when you stand in their lane', () => {
  const { net, w, t, cars } = life(4)
  // A straight two-way street, wide enough to pass.
  const N = net.nodes
  let best: { a: number; e: (typeof N)[0]['to'][0] } | null = null
  N.forEach((n, a) => { for (const e of n.to) if (t.leads(e) && !e.one && e.w >= 6 && (!best || e.d > best.e.d)) best = { a, e } })
  const { a, e } = best!, p = N[a], q = N[e.n], dx = (q.x - p.x) / e.d, dz = (q.z - p.z) / e.d, o = Math.min(e.w / 4, 2.4), me = { x: p.x + dx * e.d * 0.6 - dz * o, y: 0, z: p.z + dz * e.d * 0.6 + dx * o, pace: 0, heading: 0 }
  t.resize(1)
  const one = t.pilots[0]
  Object.assign(one, { a, e, next: null, after: null, lane: 0, out: null })
  const from = Math.max(4, e.d * 0.6 - 45)
  Object.assign(one.car, { x: p.x + dx * from - dz * o, z: p.z + dz * from + dx * o, heading: Math.atan2(dx, dz) })
  let near = 99, passed = false
  for (let i = 0; i < 60 * 30 && !passed; i++) {
    t.step(1 / 60, me, [me], () => false)
    const x = one.car.x - me.x, z = one.car.z - me.z
    near = Math.min(near, Math.hypot(x, z))
    passed = x * dx + z * dz > 4
  }
  expect(passed).toBe(true)
  expect(near).toBeGreaterThan(1.3)
  expect(cars.length).toBe(1)
  expect(w.isFree(one.car.x, one.car.z, 0.9)).toBe(true)
})
test('scooters and motorcycles ride like two wheels: quick, narrow, and you can fall off', () => {
  const open = new Collision({ ...JSON.parse(readFileSync('public/world/city.json', 'utf8')), buildings: [], river: [], surfaces: [], trees: [] } as City), at = { x: 0, z: 0 }
  const top = (kind: number) => { const v = new Vehicle(at.x, at.z, 0, 0, kind); let best = 0; for (let i = 0; i < 60 * 25; i++) { v.step(1 / 60, { throttle: 1, steer: 0, handbrake: false }, open); v.x = at.x; v.z = at.z; best = Math.max(best, v.speed) } return best * 3.6 }
  expect(top(KICK)).toBeGreaterThan(20); expect(top(KICK)).toBeLessThan(27)
  expect(top(SCOOTER)).toBeGreaterThan(65); expect(top(SCOOTER)).toBeLessThan(90)
  expect(top(MOTORCYCLE)).toBeGreaterThan(top(0))
  // It turns in a smaller circle than a car, and leans into the bend.
  const turn = (kind: number) => { const v = new Vehicle(at.x, at.z, 0, 0, kind); v.vz = 4; for (let i = 0; i < 60; i++) { v.vx = Math.sin(v.heading) * 4; v.vz = Math.cos(v.heading) * 4; v.step(1 / 60, { throttle: 0.02, steer: 1, handbrake: false }, open) } return v }
  expect(Math.abs(turn(SCOOTER).heading)).toBeGreaterThan(Math.abs(turn(0).heading))
  expect(turn(SCOOTER).heading).toBeLessThan(0) // to the right
  expect(turn(SCOOTER).lean.roll).toBeGreaterThan(0.1)
  // A car pushes a motorcycle away, not the other way round, and a hard knock throws the rider off.
  const bike = new Vehicle(0, 0, 0, 0, MOTORCYCLE), car = new Vehicle(0, -3, 0, 0, 0)
  car.vz = 12
  for (let i = 0; i < 20; i++) { car.z += car.vz / 60; bike.z += bike.vz / 60; car.bump(bike) }
  expect(bike.thrown).toBeGreaterThan(7)
  expect(car.speed).toBeGreaterThan(6)
  expect(bike.speed).toBeGreaterThan(car.speed - 0.5)
})
test('parked scooters can be taken from the street', () => {
  const { c, w, net } = life(), walks = new Sidewalks(net, w)
  assignShops(c.buildings, c.places.filter(p => LIVELY.includes(p.n)))
  const clutter = new Clutter(null, c, w, net, walks, [], []), of = (k: string) => [...clutter.cells.values()].flat().filter(o => o.kind === k)
  for (const k of ['scooter', 'motorbike', 'kick']) if (!c.sample) expect(of(k).length).toBeGreaterThan(100)
  const one = of('scooter')[0], n = of('scooter').length
  const found = clutter.bike({ x: one.x + 0.5, z: one.z })!
  expect(['scooter', 'motorbike', 'kick']).toContain(found.kind)
  clutter.remove(one)
  expect(of('scooter').length).toBe(n - 1)
  expect(clutter.bike({ x: one.x + 500, z: one.z + 900 }, 0.01)).toBe(null)
})

test('engines glide from one recording to the next, and no sound runs into another', () => {
  for (const kind of ['car', 'scooter', 'motorcycle'] as const) for (let f = 20; f < 260; f++) {
    const w = layers(kind, f), power = w.reduce((a, b) => a + b * b, 0)
    expect(power).toBeGreaterThan(0.95)
    expect(power).toBeLessThan(1.05)
  }
  for (const list of [Object.values(LOOPS).map(l => [l.at, l.long]), Object.values(HITS).flat()]) {
    for (let i = 1; i < list.length; i++) expect(list[i][0]).toBeGreaterThan(list[i - 1][0] + list[i - 1][1])
  }
})

test('the real people arrive whole, stand on the ground, and their hands reach what they hold', () => {
  const at = new URL('../public/people/', import.meta.url), lib = unpack(gunzipSync(readFileSync(new URL('people.bin', at)))), b = new Body()
  expect(readdirSync(at).filter(f => /^\d+\.webp$/.test(f)).length).toBe(lib.people.length)
  expect(readdirSync(at).reduce((s, f) => s + statSync(new URL(f, at)).size, 0)).toBeLessThan(8e6)
  for (const m of lib.people) {
    const g = m.woman ? 'f.' : 'm.', tall = Math.max(...m.pos.filter((_, i) => i % 3 === 1))
    expect(tall).toBeGreaterThan(1.6)
    expect(tall).toBeLessThan(1.95)
    expect(m.ix.length).toBe(m.lods.reduce((a, c) => a + c, 0))
    expect(Math.max(...m.ix)).toBeLessThan(m.verts)
    for (let i = 0; i < m.verts; i += 97) expect(m.bw[i * 4] + m.bw[i * 4 + 1] + m.bw[i * 4 + 2] + m.bw[i * 4 + 3]).toBe(255)
    for (const name of ['idle', 'walk', 'run', 'text', 'talk', 'brisk', 'jog', 'sprint']) { // some foot is always near the ground, and none far below it
      const c = lib.clips[g + name]
      let low = 9
      for (let k = 0; k < 12; k++) { b.sample(m, c, k / 12); b.chain(m); low = Math.min(low, ...[16, 17, 20, 21].map(j => b.wp[j * 3 + 1] - m.bind[j * 7 + 1])) }
      expect(Math.abs(low)).toBeLessThan(0.03)
    }
    expect(lib.clips[g + 'walk'].dist).toBeGreaterThan(1)
    b.sample(m, lib.clips[g + 'idle'], 0.3); b.chain(m)
    b.bend(m, 11, -0.2, 1.05, 0.28, -0.5, -0.7, -0.5)
    expect(Math.hypot(b.wp[39] + 0.2, b.wp[40] - 1.05, b.wp[41] - 0.28)).toBeLessThan(0.01)
    for (const [k, c] of [[11, 12], [12, 13]]) expect(Math.hypot(b.wp[c * 3] - b.wp[k * 3], b.wp[c * 3 + 1] - b.wp[k * 3 + 1], b.wp[c * 3 + 2] - b.wp[k * 3 + 2])).toBeCloseTo(Math.hypot(m.step[c * 3], m.step[c * 3 + 1], m.step[c * 3 + 2]), 3) // arms keep their length
    const out = new Float32Array(JOINTS * 12)
    b.write(m, out, 0)
    expect(out.every(Number.isFinite)).toBe(true)
  }
}, 60000)
test('you can be any of the real people, and an old character becomes someone alike', () => {
  const lib = unpack(gunzipSync(readFileSync(new URL('../public/people/people.bin', import.meta.url))))
  expect(PERSONS.length).toBe(lib.people.length)
  PERSONS.forEach((p, i) => { // only what the pictures allow can get another colour
    expect([i, i < WOMEN]).toEqual([i, lib.people[i].woman])
    expect([i, [...'sth'].filter((_, k) => lib.people[i].own[k]).join('')]).toEqual([i, [...'sth'].filter(c => p.dye.includes(c)).join('')])
    expect(become(i)).toMatchObject({ model: i, woman: i < WOMEN, keep: 'sth' })
  })
  const r = seeded(4)
  for (let i = 0; i < 200; i++) { const l = randomLook(r), m = likeness(l); expect([m < WOMEN, m >= 0 && m < PERSONS.length]).toEqual([!!l.woman, true]) }
  const light = likeness({ shirt: 0, trousers: 0, skin: 0xf0c8a8, hair: 0xd8b060, long: false, size: 1 }), dark = likeness({ shirt: 0, trousers: 0, skin: 0x5a3a28, hair: 0x181010, long: false, size: 1 })
  const lum = (c: number) => (c >> 16) + ((c >> 8) & 255) + (c & 255)
  expect(lum(PERSONS[light].skin)).toBeGreaterThan(lum(PERSONS[dark].skin))
})
test('the real fronts of Gran Vía stand on their own buildings and have no holes in their numbers', () => {
  expect(bays('(Pssss)*P', 96.9)).toMatch(/^(Pssss){8}P$/)
  expect(bays('wwB', 14)).toBe('wwB')
  expect(bays('w*', 1)).toBe('w')
  const { c: town } = life(), mine = town.buildings.filter(b => lookOf(b)), found = new Set(mine.map(b => lookOf(b)))
  if (town.sample) return // the small test city has no Gran Vía
  assignShops(town.buildings)
  expect(LOOKS.filter(l => !found.has(l)).map(l => l.name)).toEqual([])
  for (const l of found) { // one building each, not two with the same number
    const all = mine.filter(b => lookOf(b) === l)
    for (const b of all) expect([l!.name, Math.hypot(b.r[0][0] - all[0].r[0][0], b.r[0][1] - all[0].r[0][1]) < 110]).toEqual([l!.name, true])
    if (l!.temple) expect(all.every(b => !b.shops?.some(s => s?.length))).toBe(true)
  }
  let walls = 0
  for (const c of partition(town, []).values()) if (c.buildings.some(b => lookOf(b))) {
    const o = buildChunk(c)
    expect(o.rails && o.fine.length).toBeTruthy()
    for (const a of [o.body!, o.rails!, ...o.fine.map(f => f.a)]) {
      expect(a.pos.every(Number.isFinite) && a.sur.every(Number.isFinite)).toBe(true)
      expect(a.idx.every(v => v < a.pos.length / 3)).toBe(true)
      walls += a.idx.length / 3
    }
  }
  expect(walls).toBeGreaterThan(100000)
  expect(walls).toBeLessThan(1550000) // all tiles with such houses together; what is close by is far less
})
test('the land around Nueva Condomina has car parks instead of halls, and nothing grows on a street', () => {
  const { c: shared } = life(), town = structuredClone(shared) as City
  town.planted = []
  expect(addDryland(town)).toBe(!town.sample)
  if (town.sample) return // the small test city has no shopping centre
  const halls = town.buildings.filter(b => hallOf(b))
  expect(halls.map(b => hallOf(b)).sort()).toEqual(['east', 'mall', 'middle', 'north', 'thader'])
  const w = new Collision(town), n = new Navigation(town), spots = parkingBays(town, n, w), before = town.planted.length
  for (const [x, z] of [[-1735, -6100], [-1998, -6120], [-1960, -6420], [-1680, -6350]]) expect([x, z, w.isFree(x, z, 1.5)]).toEqual([x, z, true]) // the middle of four car parks
  plantLots(town, spots, n, w)
  expect(town.planted.length).toBeGreaterThan(before + 100 * 6)
  expect(town.masts!.length).toBeGreaterThan(50 * 3)
  for (let i = 0; i < town.planted.length; i += 6) if (town.planted[i + 1] < DRY) expect([town.planted[i], town.planted[i + 1], n.onRoad(town.planted[i], town.planted[i + 1], 0)]).toEqual([town.planted[i], town.planted[i + 1], false])
  assignShops(town.buildings)
  let fine = 0
  for (const c of partition(town, []).values()) if (c.buildings.some(b => hallOf(b))) {
    const o = buildChunk(c)
    for (const a of [o.body!, ...o.fine.map(f => f.a)]) {
      expect(a.pos.every(Number.isFinite) && a.nor.every(Number.isFinite) && a.sur.every(Number.isFinite)).toBe(true)
      expect(a.idx.every(v => v < a.pos.length / 3)).toBe(true)
    }
    fine += o.fine.length
  }
  expect(fine).toBeGreaterThan(5)
})
test('a wall that a neighbour covers only partly has no hole', () => {
  const house = (g?: number[]): Building => ({ h: 22.7, s: 30, r: [[0, 0, 40, 0, 40, 10, 0, 10]], e: [0, 0, 4.1, 0], ...(g && { g }) }) // the wall at z = 10 runs from x = 40 to x = 0
  const covered = (b: Building, x: number, y: number) => {
    const o = buildChunk([...partition({ ...life().c, buildings: [b], surfaces: [], trees: [], groves: [] } as City, []).values()][0]).body!
    for (let i = 0; i < o.idx.length; i += 3) {
      const p = [0, 1, 2].map(k => [0, 1, 2].map(a => o.pos[o.idx[i + k] * 3 + a]))
      if (p.some(v => Math.abs(v[2] - 10) > 0.01)) continue
      const s = p.map((v, k) => { const w = p[(k + 1) % 3]; return (w[0] - v[0]) * (y - v[1]) - (w[1] - v[1]) * (x - v[0]) })
      if (s.every(v => v >= 0) || s.every(v => v <= 0)) return true
    }
    return false
  }
  expect([covered(house(), 38, 2), covered(house(), 38, 10)]).toEqual([false, true]) // the hole that Marek found
  const mended = house([2, 0, 4.8, 0])
  expect([covered(mended, 38, 2), covered(mended, 36, 3.9), covered(mended, 38, 10), covered(mended, 30, 2)]).toEqual([true, true, true, false])
}, 60000)
test('the Cathedral has its own model instead of a plain block', () => {
  const { c } = life(), church = c.buildings.find(isCathedral)
  expect(!!church).toBe(!c.sample)
  const parts = buildCathedral(c)
  expect(parts.length).toBe(c.sample ? 0 : 2)
  if (!church) return // the small test city has no Cathedral
  let top = 0, count = 0
  for (const { mesh } of parts) {
    const g = mesh.geometry, p = g.getAttribute('position').array as Float32Array, i = g.index!.array as Uint32Array
    expect(p.every(Number.isFinite) && (g.getAttribute('normal').array as Float32Array).every(Number.isFinite)).toBe(true)
    expect(i.reduce((m, v) => Math.max(m, v), 0)).toBeLessThan(p.length / 3)
    for (let k = 1; k < p.length; k += 3) top = Math.max(top, p[k])
    count += i.length / 3
  }
  expect(top).toBeCloseTo(98, 0) // with the weather vane
  expect(count).toBeLessThan(260000)
  // The old 15 m block is not drawn any more, but you still cannot walk through the church.
  const drawn = (buildings: Building[]) => [...partition({ ...c, buildings, surfaces: [], trees: [], groves: [] } as City, []).values()].reduce((n, q) => n + (buildChunk(q).body?.idx.length ?? 0), 0)
  expect(drawn([church])).toBe(drawn([]))
  const w = new Collision(c)
  for (const [x, z, r] of FEET) w.addPost(x, z, r)
  expect(w.isFree(...inFront(4), 0.35)).toBe(true) // before the middle door
  expect(w.clear({ x: inFront(6)[0], z: inFront(6)[1] }, { x: inFront(-12)[0], z: inFront(-12)[1] }, 1.5)).toBeLessThan(0.7)
})
test('you walk around benches, columns and the goals, not through them', () => {
  const { c } = life(), w = new Collision(c), x = c.spawn[0], z = c.spawn[1]
  expect(w.push({ x, z }, 0.35, STREET | THINGS)).toEqual({ x: 0, z: 0 })
  cut(w, [x - 1, 0, z + 1, x + 1, 0, z + 1, x + 1, 2, z + 1, x - 1, 0, z + 1, x + 1, 2, z + 1, x - 1, 2, z + 1], null) // a panel as high as a man
  const p = { x, z }
  for (let i = 0; i < 40; i++) { p.z += 0.1; w.push(p, 0.35, STREET | THINGS) }
  expect(p.z).toBeLessThan(z + 0.7)
  expect(w.isFree(x, z + 1, 0.3)).toBe(true) // the walkers keep to their own lines
  closeGoals(w)
  const { x: gx, z: gz } = toWorld(PITCH.x + NET + 1, 0), way = toWorld(-1, 0), zero = toWorld(0, 0), q = { x: gx, z: gz }
  for (let i = 0; i < 80; i++) { q.x += (way.x - zero.x) * 0.1; q.z += (way.z - zero.z) * 0.1; w.push(q, 0.35) }
  expect(toLocal(q).x).toBeGreaterThan(PITCH.x + NET) // held by the net
  expect(INNER.x - PITCH.x - NET).toBeGreaterThan(2) // and there is room to walk around it
})
test('a taxi takes you anywhere: you get out at a free spot close to the place, and can afford the way', () => {
  const { c, net } = life(), w = new Collision(c), cab = new Cab(c, net, w), [x0, z0, x1, z1] = c.bounds, r = seeded(12)
  let tried = 0
  for (let i = 0; i < 160; i++) {
    const to = { x: x0 + r() * (x1 - x0), z: z0 + r() * (z1 - z0) }
    if (w.push({ ...to }, 0.4).x || w.overWater(to.x, to.z)) continue
    const s = net.spot(to, false)
    if (Math.hypot(s.x - to.x, s.z - to.z) > 25) continue
    for (const at of [cab.stop(to), cab.exact(to)]) {
      expect(w.overWater(at.x, at.z)).toBe(false)
      expect(Math.hypot(...Object.values(w.push({ x: at.x, z: at.z }, 0.35)))).toBeLessThan(0.5)
      expect(Math.hypot(at.x - to.x, at.z - to.z)).toBeLessThan(95)
    }
    tried++
  }
  expect(tried).toBeGreaterThan(15)
  expect(cab.fare(cab.way({ x: 0, z: 0 }, { x: 2600, z: -4050 }), false)).toBeLessThan(20) // from the centre to Monteagudo with the first money
  expect(cab.fare(2000, true)).toBeGreaterThan(cab.fare(2000, false))
})
test('you can climb the rock of Monteagudo on its paths, and cars stay below', () => {
  const file = readFileSync('public/world/hill.bin'), hill = new Hill(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer)
  const high = hill.at(SUMMIT.x, SUMMIT.z), view = hill.at(VIEW.x, VIEW.z)
  expect(high).toBeGreaterThan(80); expect(high).toBeLessThan(100)
  expect(view).toBeGreaterThan(28); expect(view).toBeLessThan(42)
  expect(hill.at(0, 0)).toBe(0)
  const [north, south, gate] = hill.paths, line = (p: number[]) => Array.from({ length: p.length / 2 }, (_, i) => ({ x: p[i * 2], z: p[i * 2 + 1] }))
  const climb = (way: { x: number; z: number }[]) => { // with the steps of a running player
    const p = { ...way[0] }
    for (const to of way.slice(1)) for (let i = 0; i < 4000 && Math.hypot(to.x - p.x, to.z - p.z) > 0.5; i++) {
      const from = { ...p }, d = Math.hypot(to.x - p.x, to.z - p.z)
      p.x += ((to.x - p.x) / d) * 0.12; p.z += ((to.z - p.z) / d) * 0.12
      hill.walk(from, p)
    }
    return p
  }
  for (const way of [[...line(south.p), VIEW], [...line(north.p), VIEW], [VIEW, ...line(gate.p)]]) { const end = way[way.length - 1], p = climb(way); expect(Math.hypot(p.x - end.x, p.z - end.z)).toBeLessThan(0.6) }
  expect(hill.at(line(gate.p).at(-1)!.x, line(gate.p).at(-1)!.z)).toBeGreaterThan(65)
  // You stand on the steps, not in them or above them, and the handrails stop you.
  const rock = new Collision(Object.assign({ ...life().c, planted: [] as number[] }) as City)
  for (const r of hill.rails) rock.addRail(r.flatMap(([x, , z]) => [x, z]))
  for (const q of [south, gate]) q.h.forEach((h, i) => { if (h > 0.1) expect(Math.abs(hill.at(q.p[i * 2], q.p[i * 2 + 1]) - h)).toBeLessThan(0.12) })
  expect(hill.rails.length).toBeGreaterThan(3)
  const turn = (a: number[], b: number[], c: number[]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), rails = hill.rails.flatMap(r => r.slice(1).map((q, i) => [[r[i][0], r[i][2]], [q[0], q[2]]]))
  for (const q of hill.paths) for (let i = 1; i < q.h.length - 1; i += 6) for (const side of [1.4, -1.4]) { // run to both sides from every part of the paths
    const p = { x: q.p[i * 2], z: q.p[i * 2 + 1] }, a = Math.atan2(q.p[i * 2 + 2] - p.x, q.p[i * 2 + 3] - p.z) + side
    for (let n = 0; n < 40; n++) {
      const from = { ...p }
      p.x += Math.sin(a) * 0.15; p.z += Math.cos(a) * 0.15; rock.push(p, 0.35); hill.walk(from, p)
      const u = [from.x, from.z], v = [p.x, p.z]
      expect(rails.some(([c, d]) => Math.hypot(c[0] - p.x, c[1] - p.z) < 3 && turn(u, v, c) * turn(u, v, d) < 0 && turn(c, d, u) * turn(c, d, v) < 0)).toBe(false)
    }
  }
  // The cliff in the south-west cannot be climbed.
  const wall = climb([{ x: 2560, z: -4068 }, { x: SUMMIT.x, z: SUMMIT.z }])
  expect(hill.at(wall.x, wall.z)).toBeLessThan(75)
  const { c, net } = life(), town = { ...c, planted: [] as number[] } as City, w = new Collision(town)
  hill.join(town, w)
  expect(town.hill!.low.length).toBeGreaterThan(100)
  let kept = 0
  for (let a = 0; a < 40; a++) { // drive at it from all sides
    const p = { x: SUMMIT.x + Math.cos(a * 0.157) * 330, z: SUMMIT.z + Math.sin(a * 0.157) * 330 }
    if (hill.covers(p.x, p.z)) continue
    for (let i = 0; i < 1200; i++) { p.x -= Math.cos(a * 0.157) * 0.4; p.z -= Math.sin(a * 0.157) * 0.4; w.push(p, 0.95, STREET | SLOPE) }
    expect(hill.at(p.x, p.z)).toBeLessThan(1.2)
    kept++
  }
  expect(kept).toBeGreaterThan(20)
  hill.plant(town)
  expect(town.planted!.length / 6).toBeGreaterThan(2000)
  for (let i = 0; i < town.planted!.length; i += 6) expect(Math.abs(hill.at(town.planted![i], town.planted![i + 1]) - town.planted![i + 5])).toBeLessThan(0.6)
  if (c.sample) return
  for (const b of c.buildings) if (b.r[0][0] > 2150 && b.r[0][1] < -3900) for (let i = 0; i < b.r[0].length; i += 2) expect(hill.at(b.r[0][i], b.r[0][i + 1])).toBeLessThan(0.5)
  for (let i = 0; i < c.trees.length; i += 2) expect(hill.at(c.trees[i], c.trees[i + 1])).toBeLessThan(0.5)
  const way = net.route({ x: c.spawn[0], z: c.spawn[1] }, { x: 2600, z: -3985 }, true)!
  expect(way.metres).toBeGreaterThan(4500); expect(way.metres).toBeLessThan(8000)
  const album = cards(c, net)
  expect(album.map(q => q.id)).toEqual(expect.arrayContaining(['Cristo de Monteagudo', 'Monteagudo']))
}, 60000)

test('the guide for new players waits for each step, goes on by itself and can be skipped', () => {
  const c = new Coach(), seen: string[] = [], ends: boolean[] = []
  c.onStep = s => seen.push(s.name); c.onEnd = f => ends.push(f)
  const p = { at: { x: 0, z: 0 }, looked: 0, driving: false, map: false, lola: 300, busy: false }
  const run = (s: number, change: () => void = () => {}) => { for (let t = 0; t < s; t += 0.1) { change(); c.update({ ...p, at: { ...p.at } }, 0.1) } }
  c.start(); run(20)
  expect(c.at).toBe(0) // nobody hurries you
  run(4, () => { p.at.x += 0.2 }); expect(c.step!.name).toBe('look')
  run(3, () => { p.looked += 0.06 }); expect(c.step!.name).toBe('car')
  p.driving = true; run(1); expect(c.step!.name).toBe('drive')
  p.driving = false; run(2); expect(c.step!.name).toBe('car') // got out too early
  p.driving = true; run(1); run(6, () => { p.at.x += 1 }); expect(c.step!.name).toBe('map')
  p.map = true; c.update(p, 0); p.map = false
  expect(c.step!.name).toBe('lola')
  p.lola = 20; run(2)
  expect(c.on).toBe(false)
  expect(ends).toEqual([true])
  expect(seen).toEqual(['walk', 'look', 'car', 'drive', 'car', 'drive', 'map', 'lola'])
  c.start(); c.stop(); expect(ends).toEqual([true, false])
  c.start(false); expect(c.count).toBe(STEPS.length - 1) // you already know Lola
  p.busy = true; run(0.2); expect(c.on).toBe(false) // the police come first
  for (const s of STEPS) for (const t of [s.touch, s.keys]) expect(translate(t)).not.toBe(t)
})
test('slow phones get lighter graphics by themselves, but nobody loses a setting they chose', () => {
  /** Plays for a while. `cost`: milliseconds of one picture with these settings. */
  const play = (cost: (q: string, ratio: number) => number, q: 'low' | 'high' | 'ultra' = 'high', chosen = false) => {
    const pace = new Pace(), MOST = { low: 1.3, high: 2.5, ultra: 2.5 }
    let ratio = MOST[q], steps = 0
    for (let i = 0; i < 30; i++) {
      const c = pace.next(cost(q, ratio), q, ratio, MOST[q], chosen)
      if (c === 'high' || c === 'low') { q = c; ratio = MOST[c]; chosen = false } else if (c === 'back') ratio = MOST[q]
      else if (c === 'less') ratio = Math.max(q === 'low' ? 0.8 : 1, ratio * 0.8)
      if (c) steps = i + 1
    }
    return { q, ratio: +ratio.toFixed(2), steps }
  }
  expect(play(() => 13)).toEqual({ q: 'high', ratio: 2.5, steps: 0 }) // a fast phone
  expect(play((q, r) => (q === 'low' ? 18 : 30 + r * 16))).toMatchObject({ q: 'low', ratio: 1.3 }) // a weak one
  expect(play((q, r) => (q === 'low' ? 18 : 30 + r * 16)).steps).toBeLessThan(4)
  expect(play((q, r) => (q === 'low' ? 18 : 30 + r * 16), 'high', true).q).toBe('high') // chosen by the player: only fewer pixels
  expect(play((_, r) => 8 + r * 12).q).toBe('high') // fewer pixels are enough
  expect(play(() => 33.3)).toMatchObject({ q: 'high', ratio: 2.5 }) // saving battery at 30 pictures a second
  expect(play((q, r) => (q === 'ultra' ? 40 : 6 + r * 7), 'ultra', true).q).toBe('high')
})
test('the loading bar follows the download', async () => {
  const seen: number[] = [], bytes = new Uint8Array(300_000).map((_, i) => i % 251)
  const got = await download(new Response(bytes), bytes.length, n => seen.push(n))
  expect(got).toEqual(bytes)
  expect(seen[seen.length - 1]).toBe(1)
  expect(seen.every((n, i) => !i || n >= seen[i - 1])).toBe(true)
})

test('the real houses around the Cathedral stand on their own buildings, and you can still walk everywhere', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  addMuseum(c); addMerced(c); addCuartel(c); addAgua(c) // the gate in its courtyard is not in the map, nor the way into the cloister
  expect(addOldTown(c)).toBe(!c.sample)
  if (c.sample) return // the small test city has no Cathedral square
  expect(HOUSES.filter((_, i) => !c.buildings.some(b => b.f === i)).map(h => h.name)).toEqual([])
  for (const b of c.buildings) if (b.f !== undefined) { // every front follows walls of the map
    const h = HOUSES[b.f], long = b.line!.map(l => l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0))
    let marked = 0
    for (const q of c.buildings) if (q.own === b.f) { let e = 0; for (const r of q.r) for (let i = 0; i < r.length; i += 2) if (q.e[e++] === -2) marked += Math.hypot(r[(i + 2) % r.length] - r[i], r[(i + 3) % r.length] - r[i + 1]) }
    expect([h.name, marked > long.reduce((s, v) => s + v, 0) * 0.8]).toEqual([h.name, true])
  }
  const fixed = houseShops(c)
  expect(fixed.length).toBeGreaterThan(80)
  for (const [, , id] of fixed) expect(id >= 0 && id < KINDS * NAMES && Number.isInteger(id)).toBe(true)
  for (const [i, a] of fixed.entries()) for (const b of fixed.slice(i + 1)) if (a[2] === b[2]) expect([a, b, Math.hypot(a[0] - b[0], a[1] - b[1]) > 60]).toEqual([a, b, true]) // the same name is never close by
  assignShops([...c.buildings, ...c.outer.buildings], c.places.filter(p => LIVELY.includes(p.n)), fixed)
  let walls = 0
  for (const o of partition(c, []).values()) if (o.buildings.some(b => b.own !== undefined)) {
    const q = buildChunk(o)
    for (const a of [q.body!, q.rails, ...q.fine.map(f => f.a)]) if (a) {
      expect(a.pos.every(Number.isFinite) && a.sur.every(Number.isFinite)).toBe(true)
      expect(a.idx.every(v => v < a.pos.length / 3)).toBe(true)
      walls += a.idx.length / 3
    }
  }
  expect(walls).toBeLessThan(1800000) // all tiles with such houses together; what is close by is far less
  // Awnings, cross, fountain and pots: nobody walks into them, and the player gets around them.
  const w = new Collision(c), before = new Collision(c), squares = new Squares(w), clear = (x: number, z: number) => w.isFree(x, z, 0.4)
  expect(squares.group.children.length).toBe(3)
  for (const t of tables()) expect([t.x, t.z, before.isFree(t.x, t.z, 0.7)]).toEqual([t.x, t.z, true])
  const solid = new Solids(c, w)
  for (let i = 0; i < 80; i++) solid.step({ x: -40, z: -25 })
  const seen = new Set<string>(), todo: [number, number][] = [[-98, -6]], key = (x: number, z: number) => `${Math.round(x * 2)},${Math.round(z * 2)}`
  while (todo.length) { const [x, z] = todo.pop()!, k = key(x, z); if (seen.has(k) || x < -190 || x > 110 || z < -150 || z > 70 || !clear(x, z)) continue; seen.add(k); todo.push([x + 0.5, z], [x - 0.5, z], [x, z + 0.5], [x, z - 0.5]) }
  const reach = (x: number, z: number) => { for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) if (seen.has(key(x + a / 2, z + b / 2))) return true; return false }
  for (const [x, z] of [[-55, -7], [-147, -15], [-114, 66], [-20, -58], [-18, -92], [-44, -110], [2, -80], [30, -50], [60, -30], [90, -18], [0, 10], [4, 48], [-122, 30], [-68, -50], [-86, -70], [-27, -56]]) expect([x, z, reach(x, z)]).toEqual([x, z, true])
}, 120000)

test('on Plaza de Santo Domingo and Plaza de Julián Romea nothing stands in the way of people on foot or of cars', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  if (!addOldTown(c)) return
  const trees = c.trees.length / 2, planted = (c.planted ?? []).length / 6
  plantSquares(c)
  expect(c.trees.length / 2).toBeLessThan(trees - 60)
  expect(c.planted!.length / 6).toBeGreaterThan(planted + 100)
  expect(c.planted!.filter((_, i) => i % 6 === 2).every(k => k >= 0 && k <= 13)).toBe(true)
  const w = new Collision(c); wallOff(c, w)
  const g = new Gardens(w)
  for (const m of g.group.children as Mesh[]) { const a = m.geometry.getAttribute('position').array; expect(a.length).toBeGreaterThan(300); expect(a.every(Number.isFinite)).toBe(true) }
  expect(noLamps(-196, -330)).toBe(true)
  const inside = (x: number, z: number) => (x > -105 && x < -25 && z > -408 && z < -345) || (x > -238 && x < -158 && z > -432 && z < -318)
  // Every path and street there stays free along its middle line.
  let checked = 0; const blocked: number[][] = []
  for (const { p: l } of c.roads) for (let i = 0; i + 3 < l.length; i += 2) {
    const n = Math.ceil(Math.hypot(l[i + 2] - l[i], l[i + 3] - l[i + 1]) / 0.5)
    for (let k = 0; k <= n; k++) { const x = l[i] + ((l[i + 2] - l[i]) * k) / n, z = l[i + 1] + ((l[i + 3] - l[i + 1]) * k) / n; if (!inside(x, z)) continue; checked++; if (!w.isFree(x, z, 0.4)) blocked.push([x, z]) }
  }
  expect(blocked).toEqual([]); expect(checked).toBeGreaterThan(600)
  const seen = new Set<string>(), todo: [number, number][] = [[-100, -374]], key = (x: number, z: number) => `${Math.round(x * 2)},${Math.round(z * 2)}`
  while (todo.length) { const [x, z] = todo.pop()!, k = key(x, z); if (seen.has(k) || x < -250 || x > -10 || z < -440 || z > -300 || !w.isFree(x, z, 0.4)) continue; seen.add(k); todo.push([x + 0.5, z], [x - 0.5, z], [x, z + 0.5], [x, z - 0.5]) }
  for (const [x, z] of [[-85.5, -391], [-70, -374], [-62, -396], [-30, -378], [-112, -351.6], [-125, -347.5], [-196, -335], [-217, -372], [-171, -400], [-228, -345], [-55, -360], [-95, -410], [-83, -369]]) { let on = false; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) on ||= seen.has(key(x + a / 2, z + b / 2)); expect([x, z, on]).toEqual([x, z, true]) }
  for (const [x, z] of [[-45, -391], [-83, -395], [-88, -387], [-70, -385], [-84.7, -372.4], [-67, -400.2], [-167.4, -325.6]]) expect([x, z, seen.has(key(x, z))]).toEqual([x, z, false])
}, 120000)

const inRing = (r: number[], x: number, z: number) => { let on = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) on = !on; return on }
test('Jardín de Floridablanca: every path is free, every gate is open, and nobody walks through its railings', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  if (!addOldTown(c)) return
  plantSquares(c); plantGarden(c)
  expect(c.planted!.filter((k, i) => i % 6 === 2 && k === 9 && inGarden(c.planted![i - 2], c.planted![i - 1])).length).toBe(10)
  expect(c.planted!.every(Number.isFinite)).toBe(true)
  const w = new Collision(c); wallOff(c, w)
  const g = new Florida(w, c)
  for (const m of g.group.children as Mesh[]) { const a = m.geometry.getAttribute('position').array; expect(a.length).toBeGreaterThan(300); expect(a.every(Number.isFinite)).toBe(true) }
  const near = (x: number, z: number) => x > -200 && x < -38 && z > 262 && z < 468 && !(x < -188 && z < 272), blocked: number[][] = []
  let checked = 0
  for (const { p: l } of c.roads) for (let i = 0; i + 3 < l.length; i += 2) {
    const n = Math.ceil(Math.hypot(l[i + 2] - l[i], l[i + 3] - l[i + 1]) / 0.5)
    for (let k = 0; k <= n; k++) { const x = l[i] + ((l[i + 2] - l[i]) * k) / n, z = l[i + 1] + ((l[i + 3] - l[i + 1]) * k) / n; if (!near(x, z)) continue; checked++; if (!w.isFree(x, z, 0.4)) blocked.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10]) }
  }
  expect(blocked).toEqual([]); expect(checked).toBeGreaterThan(3000)
  expect(gardenLamps(c).length).toBeGreaterThan(30)
  // Benches and lamps stand beside the slabs, not on them, and every bench looks at a path.
  const paved = (x: number, z: number) => c.surfaces.some(q => { if (q.m !== 'walk') return false; let on = false; for (const r of q.r) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) on = !on; return on })
  const seats = gardenSeats(c), lamps = gardenLamps(c), wrong: number[][] = []
  for (let i = 0; i < c.planted!.length; i += 6) { const [x, z, kind] = c.planted!.slice(i, i + 3); if (inGarden(x, z) && (paved(x, z) || (kind !== 9 && seats.some(q => Math.hypot(q.x - x, q.z - z) < 1.4)))) wrong.push([x, z, kind]) }
  expect(wrong).toEqual([])
  expect(seats.length).toBeGreaterThan(18)
  expect(c.street.benches.filter(([x, z]) => inGarden(x, z))).toEqual([])
  for (const [x, z] of lamps) expect([x, z, paved(x, z)]).toEqual([x, z, false])
  for (const [n, q] of seats.entries()) {
    const u = Math.cos(q.a), v = Math.sin(q.a)
    expect([q.x, q.z, [-0.95, 0.95].some(k => [-0.1, 0.5].some(o => paved(q.x + u * k + v * o, q.z - v * k + u * o)))]).toEqual([q.x, q.z, false])
    expect([q.x, q.z, Math.min(...[0.8, 1.2, 1.6, 2, 2.6, 3.2].map(d => (paved(q.x + v * d, q.z + u * d) || c.surfaces.some(e => e.m === 'sand' && inRing(e.r[0], q.x + v * d, q.z + u * d)) ? d : 9)))].at(-1)).toBeLessThan(4)
    for (const o of seats.slice(n + 1)) expect(Math.hypot(o.x - q.x, o.z - q.z)).toBeGreaterThan(4)
    for (const l of lamps) expect(Math.hypot(l[0] - q.x, l[1] - q.z)).toBeGreaterThan(1.4)
  }
  // The roots of the big ficus stop you from every side.
  for (let i = 0; i < c.planted!.length; i += 6) { const [x, z, kind, size] = c.planted!.slice(i, i + 4); if (kind !== 9 || !inGarden(x, z)) continue; for (let k = 0; k < 48; k++) { const a = k * 0.1309, open = w.clear({ x: x + Math.cos(a) * 6, z: z + Math.sin(a) * 6 }, { x, z }, 0.9); expect([x, z, k, 6 * (1 - open) > 1.85 * size]).toEqual([x, z, k, true]) } }
  // From the middle of the garden you reach the street only through the gates.
  const reach = (shut: boolean) => {
    const seen = new Set<string>(), todo: [number, number][] = [[-119.3, 381.4]], key = (x: number, z: number) => `${Math.round(x * 2)},${Math.round(z * 2)}`, gates = [[-182.2, 278.5], [-176.1, 275.6], [-164.8, 346], [-121.4, 328.3], [-62.9, 409.5], [-58.4, 445.2], [-128.6, 441.6], [-133.9, 439.6]]
    while (todo.length) { const [x, z] = todo.pop()!, k = key(x, z); if (seen.has(k) || !near(x, z) || (shut && gates.some(q => Math.hypot(q[0] - x, q[1] - z) < 3.2)) || !w.isFree(x, z, 0.3)) continue; seen.add(k); todo.push([x + 0.5, z], [x - 0.5, z], [x, z + 0.5], [x, z - 0.5]) }
    return (x: number, z: number) => { for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (seen.has(key(x + a / 2, z + b / 2))) return true; return false }
  }
  const all = reach(false), closed = reach(true)
  for (const [x, z] of [[-184, 275], [-168, 347], [-118.5, 326], [-60, 408], [-56.5, 448.5], [-135.5, 444], [-109.6, 370.6], [-90, 428], [-88, 388], [-150, 366], [-140, 410], [-157, 306], [-104, 436], [-75, 416]]) expect([x, z, all(x, z)]).toEqual([x, z, true])
  for (const [x, z] of [[-184, 275], [-168.5, 348], [-117.5, 325], [-59.5, 406.5], [-56, 450], [-140, 446]]) expect([x, z, closed(x, z)]).toEqual([x, z, false])
}, 120000)
test('Glorieta de España: the paths are free, benches and lamps stand beside the flower beds, and the town hall is as wide as in real life', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  if (!addOldTown(c)) return
  const hall = c.buildings.find(b => b.f !== undefined && HOUSES[b.f].name === 'town hall')!.line![0]
  expect(Math.abs(Math.hypot(hall[hall.length - 1][0] - hall[0][0], hall[hall.length - 1][1] - hall[0][1]) - 46.7)).toBeLessThan(0.4)
  plantSquares(c); plantGarden(c); plantGlorieta(c); plantBanks(c)
  expect(c.planted!.every(Number.isFinite)).toBe(true)
  const w = new Collision(c); wallOff(c, w); new Squares(w)
  for (const g of [new Glorieta(w), new Segura(w)]) g.group.traverse(o => { const m = o as Mesh; if (m.geometry) expect([...m.geometry.getAttribute('position').array].every(Number.isFinite)).toBe(true) })
  const blocked: number[][] = []
  let checked = 0
  for (const { p: l } of c.roads) for (let i = 0; i + 3 < l.length; i += 2) {
    const n = Math.ceil(Math.hypot(l[i + 2] - l[i], l[i + 3] - l[i + 1]) / 0.5)
    for (let k = 0; k <= n; k++) { const x = l[i] + ((l[i + 2] - l[i]) * k) / n, z = l[i + 1] + ((l[i + 3] - l[i + 1]) * k) / n; if (x < -245 || x > -62 || z < 40 || z > 190 || w.overWater(x, z)) continue; checked++; for (const q of GLORIETA_LAMPS) if (Math.hypot(q[0] - x, q[1] - z) < 0.75) blocked.push([x, z]); if (!w.isFree(x, z, 0.4)) blocked.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10]) }
  }
  expect(blocked.map(q => q.join(' ')).join(' | ')).toBe(''); expect(checked).toBeGreaterThan(1500)
  const bed = (x: number, z: number) => BEDS.some(b => inRing(b.flat(), x, z))
  for (const [i, [x, z]] of GLORIETA_LAMPS.entries()) { expect([x, z, bed(x, z), w.isFree(x, z, 0.2)]).toEqual([x, z, false, true]); for (const o of GLORIETA_LAMPS.slice(i + 1)) expect(Math.hypot(o[0] - x, o[1] - z)).toBeGreaterThan(5) }
  for (const [x, z, a] of GLORIETA_SEATS) { // in front of each bench there is room to walk, and no lamp stands in it
    expect([x, z, w.isFree(x + Math.sin(a) * 1.1, z + Math.cos(a) * 1.1, 0.4)]).toEqual([x, z, true])
    for (const [u, v] of GLORIETA_LAMPS) expect(Math.hypot(u - x, v - z)).toBeGreaterThan(1.4)
  }
  for (let i = 0; i < c.planted!.length; i += 6) { const [x, z, kind] = c.planted!.slice(i, i + 3); if (kind > 18) expect([x, z, bed(x, z)]).toEqual([x, z, true]) }
  // You can walk along the whole square, between the beds and the town hall and between the beds and the hedge.
  for (const [a, b] of [[[-160, 58], [-121.5, 61.5]], [[-209, 71.5], [-128, 79]], [[-162.2, 60], [-163.6, 78]], [[-146.5, 61], [-148, 80]], [[-196, 58], [-197, 73]]]) { const n = 80; for (let k = 0; k <= n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[1] + ((b[1] - a[1]) * k) / n; expect([x, z, w.isFree(x, z, 0.35)]).toEqual([x, z, true]) } }
}, 60000)
test('the sardine in the Segura: swimmers go around it, and nobody climbs out on it', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  if (c.sample) return
  const w = new Collision(c); new Segura(w)
  for (const [x, z] of [[-189, 136.1], [-173, 139.8], [-157.6, 121.7]]) for (let k = 0; k < 24; k++) {
    const a = k * 0.2618, p = { x: x + Math.cos(a) * 9, z: z + Math.sin(a) * 9 }
    if (!w.overWater(p.x, p.z)) continue
    let near = 99
    for (let i = 0; i < 400; i++) { p.x -= Math.cos(a) * 0.05; p.z -= Math.sin(a) * 0.05; w.push(p, 0.35, RIVER); near = Math.min(near, Math.hypot(p.x - x, p.z - z)); const up = w.climbSpot(p); if (up) expect(w.overWater(up.x, up.z)).toBe(false) }
    expect(near).toBeGreaterThan(0.5)
  }
  // From the railing of the old mills nobody falls into the water.
  for (let k = 1; k < 60; k++) { const x = -213 + (92 * k) / 60, z = 151.73 + ((x + 214.85) / 96.21) * 24.89; expect(w.clear({ x: x - 0.4, z: z + 1.6 }, { x: x + 0.4, z: z - 1.6 }, 0.5)).toBeLessThan(1) }
}, 60000)

test('the landing stage in the Segura: stairs down, solid floors, boats to stand in, and a way out of the water', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  if (c.sample) return
  const w = new Collision(c), { quay } = new Segura(w), C = Math.cos(-0.239), S = Math.sin(-0.239)
  const at = (u: number, v: number, y = 0): Diver => ({ x: -157.6 + C * u + S * v, z: 121.7 - S * u + C * v, y, vy: 0 })
  // Down the stairs and up again: never more than one step at a time, and no gap.
  let y = 0
  for (let u = -8.5; u < 2.8; u += 0.05) { const f = quay.floor(at(u, -1.45, y)); expect(f).not.toBeNull(); expect(Math.abs(f! - y)).toBeLessThan(0.2); y = f! }
  expect(y).toBeCloseTo(-2.82, 2)
  for (let u = 2.8; u > -8.5; u -= 0.05) { const f = quay.floor(at(u, -1.45, y)); expect(f).not.toBeNull(); expect(f! - y).toBeLessThan(0.2); y = f! }
  expect(y).toBe(0)
  // From the stage into each boat without touching the water, and through the air onto the stage.
  for (const [u, v] of [[-2.2, 4.4], [-0.6, 4.5], [1, 4.4], [2.6, 4.5], [3.78, 0.4]]) for (let k = 0; k <= 40; k++) {
    const e = Math.max(-2.5, Math.min(2.5, u)), g = v > 2 ? 2 : 0.4, f = quay.floor(at(e + ((u - e) * k) / 40, g + ((v - g) * k) / 40, -2.82))
    expect(f, `boat ${u} ${v}, ${k}`).not.toBeNull(); expect(f).toBeLessThan(-2.8)
  }
  for (const [u, v, h] of [[0, 0, -2.82], [1, 4.4, -3.14]]) {
    const p = at(u, v, -0.01); let how = ''
    for (let i = 0; i < 120 && how !== 'land'; i++) how = settle(p, quay.floor(p), 1 / 60, -4.52)
    expect(how).toBe('land')
    for (let i = 0; i < 20; i++) expect(settle(p, quay.floor(p), 1 / 60, -4.52)).toBe('stand')
    expect(p.y).toBeCloseTo(h, 2)
  }
  // Railings, and the wall of the bank.
  const stop = (a: Diver, u: number, v: number, level: number) => { const b = at(u, v), d = Math.hypot(b.x - a.x, b.z - a.z), q = { x: a.x, z: a.z }; for (let i = 0; i < d / 0.05 + 40; i++) { q.x += ((b.x - a.x) / d) * 0.05; q.z += ((b.z - a.z) / d) * 0.05; w.push(q, 0.35, level) } return { u: C * (q.x + 157.6) - S * (q.z - 121.7), v: S * (q.x + 157.6) + C * (q.z - 121.7) } }
  expect(stop(at(-5, -1.45), -5, 3, STREET).v).toBeLessThan(-0.7)
  expect(stop(at(-5, -1.45), -5, 3, QUAY).v).toBeLessThan(-0.7)
  expect(stop(at(-5, -4), -5, 0, STREET).v).toBeLessThan(-2.3)
  expect(stop(at(0, 0), 0, -5, QUAY).v).toBeGreaterThan(-2)
  expect(stop(at(0, 1), -6, 1, QUAY).u).toBeGreaterThan(-3)
  expect(stop(at(-7.85, -5), -7.85, -1.5, STREET).v).toBeGreaterThan(-1.7) // the way to the stairs is open
  // Swimmers reach the stage from the river and climb out, not in the middle of the water.
  for (const [u, v] of [[-3.5, 1.5], [0.2, 7], [5.6, 0.4], [2.6, 7]]) { const p = at(u, v, -4.52), up = quay.climb(p); expect(up).not.toBeNull(); expect(quay.floor({ ...up!, vy: 0 })).toBe(up!.y) }
  expect(quay.climb(at(0, 10, -4.52))).toBeNull()
  // Nothing of it stands on a footpath, and people in the street do not notice the floors.
  expect(quay.floor(at(-7.85, -3.5))).toBeNull()
  for (let u = -12; u < 6; u += 0.5) expect(w.isFree(at(u, -4).x, at(u, -4).z, 0.4), `path ${u}`).toBe(true)
}, 60000)

test('the market of Verónicas, the Almudí and the old city wall: real houses, a gate towards the square, and a pit nobody falls into', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  if (c.sample) return
  expect(addOldTown(c)).toBe(true); expect(addRampart(c)).toBe(true)
  // Every house of the square is found, with its fronts, and the hall has its real height.
  const first = HOUSES.indexOf(PLANO[0])
  PLANO.forEach((o, i) => { const mine = c.buildings.filter(b => b.own === first + i); expect([o.name, mine.length > 0, mine.filter(b => b.f !== undefined).length]).toEqual([o.name, true, 1]); expect(mine.flatMap(b => b.e).filter(e => e === -2).length).toBeGreaterThanOrEqual(o.fronts.length) })
  const hall = c.buildings.find(b => b.own === first)!, r = hall.r[0]
  expect(hall.h).toBeCloseTo(7.2, 1); expect(Math.hypot(r[0] - r[2], r[1] - r[3])).toBeCloseTo(108.7, 0)
  const w = new Collision(c); new Rampart(w)
  // The gate looks at the square: you come up to it from the street, and the pillars beside it do not stand in the way.
  for (let k = 0; k <= 20; k++) { const t = (k / 20) * 5.2, dx = MARKET_GATE.to[0] - MARKET_GATE.at[0], dz = MARKET_GATE.to[1] - MARKET_GATE.at[1], l = Math.hypot(dx, dz), x = MARKET_GATE.at[0] + (dx / l) * t, z = MARKET_GATE.at[1] + (dz / l) * t; expect([k, w.isFree(x, z, 0.35)]).toEqual([k, true]) }
  expect(PILLARS.length).toBe(44 + 8 + 4)
  // From all sides the railing of the pit stops you, and the ways around it stay open.
  for (const [a, b] of [[[-449, 22], [-462, 8]], [[-444, 6], [-455, 9]], [[-466, 16], [-470, 4]], [[-470, -6], [-468, 3]]]) { const p = { x: a[0], z: a[1] }, d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let i = 0; i < d / 0.05 + 60; i++) { p.x += ((b[0] - a[0]) / d) * 0.05; p.z += ((b[1] - a[1]) / d) * 0.05; w.push(p, 0.35) } expect(Math.hypot(p.x - b[0], p.z - b[1])).toBeGreaterThan(2) }
  for (const line of [[[-449, 24.6], [-466, 16.6], [-486, 7.2]], [[-442, 7], [-446, 4.8], [-462, -1.9], [-474, -9]]]) for (let i = 0; i + 1 < line.length; i++) for (let k = 0; k <= 30; k++) { const x = line[i][0] + ((line[i + 1][0] - line[i][0]) * k) / 30, z = line[i][1] + ((line[i + 1][1] - line[i][1]) * k) / 30; expect([x, z, w.isFree(x, z, 0.35)]).toEqual([x, z, true]) }
  // There is no ground above the pit, and there is ground all around it.
  const covered = (x: number, z: number) => c.surfaces.some(s => s.r.reduce((n, q) => { let inside = false; for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) if (q[i + 1] > z !== q[j + 1] > z && x < ((q[j] - q[i]) * (z - q[i + 1])) / (q[j + 1] - q[i + 1]) + q[i]) inside = !inside; return n !== inside }, false))
  for (const [x, z] of [[-465, 6], [-475, -2], [-456, 13], [-450, 10]]) expect([x, z, covered(x, z)]).toEqual([x, z, false])
  for (const [x, z] of [[-470, 13.5], [-448, 22], [-444, 5], [-462, -2.5], [-440, 46], [-452, 36]]) expect([x, z, covered(x, z)]).toEqual([x, z, true])
}, 60000)

test('Plaza de las Flores: real houses, a fountain and stalls you walk around, free paths, and a closed plot', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  if (c.sample) return
  expect(addOldTown(c)).toBe(true)
  const first = HOUSES.indexOf(FLORES[0]), before = c.street.fountains.length
  FLORES.forEach((o, i) => { const mine = c.buildings.filter(b => b.own === first + i); expect([o.name, mine.length > 0, mine.filter(b => b.f !== undefined).length]).toEqual([o.name, true, 1]) })
  plantFlores(c); expect(c.street.fountains.length).toBe(before - 1) // the plain one made room for the real one
  const w = new Collision(c); new FlowerSquare(w)
  const free = (line: number[][], r = 0.35) => { for (let i = 0; i + 1 < line.length; i++) for (let k = 0; k <= 40; k++) { const x = line[i][0] + ((line[i + 1][0] - line[i][0]) * k) / 40, z = line[i][1] + ((line[i + 1][1] - line[i][1]) * k) / 40; expect([x, z, w.isFree(x, z, r)]).toEqual([x, z, true]) } }
  free([[-396.6, -97.1], [-390.3, -77.2]]); free([[-415.4, -67.6], [-421, -78.3], [-429, -96.3], [-426.4, -104.4]]); free([[-393.3, -70.6], [-412.6, -62.5]], 0.25); free([[-404.6, -108.9], [-415.4, -107.2]]) // around the square
  free([[-407.3, -91.3], [-408.6, -94.6], [-411.8, -95.9], [-415.1, -94.6]].slice(0, 3)) // past the fountain
  // You cannot walk into the water, through the stalls or into the empty plot.
  const walk = (a: number[], b: number[]) => { const p = { x: a[0], z: a[1] }, d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let i = 0; i < d / 0.05 + 40; i++) { const l = Math.hypot(b[0] - p.x, b[1] - p.z) || 1; p.x += ((b[0] - p.x) / l) * 0.05; p.z += ((b[1] - p.z) / l) * 0.05; w.push(p, 0.35) } return Math.hypot(p.x - b[0], p.z - b[1]) }
  expect(walk([-405, -96], [...FLORES_FOUNTAIN])).toBeGreaterThan(3); expect(walk([-406, -75], [-408.5, -69.4])).toBeGreaterThan(1); expect(walk([-414, -71], [-424, -70])).toBeGreaterThan(4); expect(walk([-419, -62.8], [-423, -70])).toBeGreaterThan(3)
  for (const t of floresTables()) expect([t.x, t.z, w.isFree(t.x, t.z, 0.45), onFlores(t.x, t.z)]).toEqual([t.x, t.z, true, true])
  for (const [x, z] of FLORES_LAMPS) expect([x, z, w.isFree(x, z, 0.2)]).toEqual([x, z, true])
}, 60000)

test('the two old bridges, Santa Catalina, Santa Clara, Santa Eulalia and the centre of Monteagudo: solid where they should be, open where you walk', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  if (!addOldTown(c)) return
  for (const list of [CATALINA, CLARA, EULALIA]) list.forEach(o => { const n = HOUSES.indexOf(o); expect([o.name, c.buildings.filter(b => b.own === n && b.f !== undefined).length]).toEqual([o.name, 1]) })
  const before = c.buildings.length
  plantCatalina(c); plantClara(c); plantEulalia(c); plantCentre(c); widenBridge(c)
  expect(before - c.buildings.length).toBe(2) // two old houses made room for the centre of Monteagudo
  const w = new Collision(c); for (const o of [new Bridges(w), new CatalinaSquare(w), new ClaraSquare(w), new EulaliaSquare(w), new VisitCentre(w)]) for (const m of o.group.children as Mesh[]) if (m.geometry) expect(m.geometry.getAttribute('position').array.every(Number.isFinite)).toBe(true)
  const free = (line: number[][], r = 0.35) => { for (let i = 0; i + 1 < line.length; i++) for (let k = 0; k <= 40; k++) { const x = line[i][0] + ((line[i + 1][0] - line[i][0]) * k) / 40, z = line[i][1] + ((line[i + 1][1] - line[i][1]) * k) / 40; expect([x, z, w.isFree(x, z, r)]).toEqual([x, z, true]) } }
  const walk = (a: number[], b: number[]) => { const p = { x: a[0], z: a[1] }, d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let i = 0; i < d / 0.05 + 40; i++) { const l = Math.hypot(b[0] - p.x, b[1] - p.z) || 1; p.x += ((b[0] - p.x) / l) * 0.05; p.z += ((b[1] - p.z) / l) * 0.05; w.push(p, 0.35) } return Math.hypot(p.x - b[0], p.z - b[1]) }
  // Bridges: three ways over the iron one, both sides of the stone one, and no way through the railings, the lattice or the walls by the river
  for (const s of [-4.8, 0, 4.8]) free([nuevo(-3, s), nuevo(45, s)]); free([[-280.4, 101], [-269.4, 141]]); free([[-270, 97], [-269.2, 106], [-259.4, 139]])
  expect(walk(nuevo(20, 0), nuevo(20, 5))).toBeGreaterThan(1); expect(walk(nuevo(20, 5), nuevo(20, 8))).toBeGreaterThan(2); expect(walk([-275, 120], [-280, 121.5])).toBeGreaterThan(2); expect(walk([-300, 151], [-299, 145])).toBeGreaterThan(2)
  // Santa Catalina
  free([[-383.3, -127], [-381.6, -122.6], [-377.4, -121.8], [-373, -124]]); expect(walk([-370, -126], VIRGIN)).toBeGreaterThan(3); for (const t of catalinaTables()) expect([t.x, t.z, w.isFree(t.x, t.z, 0.45), furnished(t.x, t.z)]).toEqual([t.x, t.z, true, true])
  // Santa Clara: in through the gate, but not over the wall
  const [p, q] = GATE; free([[(p[0] + q[0]) / 2 + 2.3, (p[1] + q[1]) / 2 + 2], [(p[0] + q[0]) / 2 - 2.6, (p[1] + q[1]) / 2 - 2.3], [-148.4, -450.3], [-148.4, -454]]); expect(walk([-147, -440], [-149, -448])).toBeGreaterThan(4); expect(walk([-148.4, -453], [-148.4, -459])).toBeGreaterThan(3)
  // Santa Eulalia: around the centre, not into it
  free([[309, -116], [311, -130], [309, -138], [314, -146]]); expect(walk([311, -132], [325, -135])).toBeGreaterThan(9)
  // Monteagudo: from the street below the steel boxes into the courtyard
  free([[2587.6, -3966.4], [2594, -3966.6], [2600.5, -3966.6], [2603, -3968], [2604.6, -3974.4], [2603.5, -3982], [2597, -3988.6]]); expect(walk([2600, -3946.6], [2601, -3954])).toBeGreaterThan(3)
  for (const [x, z] of [...CATALINA_LAMPS, ...EULALIA_LAMPS]) expect([x, z, w.isFree(x, z, 0.2)]).toEqual([x, z, true]); expect(BRIDGE_LAMPS.length).toBe(6)
}, 60000)
test('San Juan de Dios, San Esteban, the museum and the old prison: solid where they should be, open where you walk', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  addMuseum(c); if (!addOldTown(c)) return
  for (const list of [SANJUAN, ESTEBAN, MUBAM, PRISON]) list.forEach(o => { const n = HOUSES.indexOf(o); expect([o.name, c.buildings.filter(b => b.own === n && b.f !== undefined).length]).toEqual([o.name, 1]) })
  const before = c.buildings.length; addDig(c); expect(before - c.buildings.length).toBeGreaterThan(0) // two old buildings are gone, the pit is new
  plantMuseum(c); plantPrison(c)
  const w = new Collision(c); for (const m of new Dig(w).group.children as Mesh[]) if (m.geometry) expect(m.geometry.getAttribute('position').array.every(Number.isFinite)).toBe(true)
  for (const guard of [guardJuan, guardEsteban, guardMuseum, guardPrison]) guard(w)
  const free = (line: number[][], r = 0.35) => { for (let i = 0; i + 1 < line.length; i++) for (let k = 0; k <= 40; k++) { const x = line[i][0] + ((line[i + 1][0] - line[i][0]) * k) / 40, z = line[i][1] + ((line[i + 1][1] - line[i][1]) * k) / 40; expect([x, z, w.isFree(x, z, r)]).toEqual([x, z, true]) } }
  const walk = (a: number[], b: number[]) => { const p = { x: a[0], z: a[1] }, d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let i = 0; i < d / 0.05 + 40; i++) { const l = Math.hypot(b[0] - p.x, b[1] - p.z) || 1; p.x += ((b[0] - p.x) / l) * 0.05; p.z += ((b[1] - p.z) / l) * 0.05; w.push(p, 0.35) } return Math.hypot(p.x - b[0], p.z - b[1]) }
  // San Juan de Dios: along its front, not through the gate
  free([[14, 54], [28.9, 49.4], [41, 43]]); expect(walk([28.9, 49.4], [33, 60])).toBeGreaterThan(3)
  // San Esteban: along the fence, in through its gate, around the pit but not into it
  free([[-450.8, -429], [-450.4, -434.6]]); free([[-436, -470.5], [-424, -469.4], [-410, -466]]); free([[-392.6, -484], [-392.9, -504]], 0.25); expect(walk([-424, -469.4], [-426, -490])).toBeGreaterThan(9); expect(walk([-443, -431], [-444, -436])).toBeGreaterThan(2)
  // Museum: from the street through the courtyard and the gate to the square
  free([[370.2, -359], [372.7, -354.6], [374, -351.1], [376.6, -350.3], [381.2, -353.6], [403.4, -361.6], [412.4, -357.8], [420.2, -348.6]]); expect(walk([412.4, -357.8], [426, -355])).toBeGreaterThan(2)
  // Prison: over the square, through both gates behind the front building, not in at the front door
  free([jail(40, -2), jail(40, 20), jail(42.5, 22), jail(42.1, 25.3), jail(27, 25.5), jail(9.9, 25.3), jail(-4.2, 24.6)]); free([jail(-10.6, 26), jail(-10.6, 34.2), jail(-21, 34.1)]); expect(walk(jail(18.6, -3), jail(18.6, 8))).toBeGreaterThan(4); expect(walk(jail(-20, 60), jail(-10, 60))).toBeGreaterThan(5)
  for (const [x, z] of [...JUAN_LAMPS, ...DIG_LAMPS, ...MUSEUM_LAMPS, ...JAIL_LAMPS.map(([u, v]) => jail(u, v))]) expect([x, z, w.isFree(x, z, 0.15)]).toEqual([x, z, true])
}, 60000)

test('Plaza Circular: the paths, the café and the wires are free, the lawns are not, and nobody walks on the rails', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  if (!addOldTown(c)) return
  for (const o of CIRCULAR) { const n = HOUSES.indexOf(o); expect([o.name, c.buildings.filter(b => b.f === n).length]).toEqual([o.name, 1]) }
  const ways = c.roads.length; expect(addPlaza(c)).toBe(true); expect(c.roads.length).toBe(ways + 3) // four new paths, one old one is gone
  const R = (x: number, z: number) => Math.hypot(x + 198.2, z + 937.6), w = new Collision(c); wallOff(c, w); guardRedonda(w)
  for (const m of new Redonda(new Collision(c), c).group.children as Mesh[]) expect(m.geometry.getAttribute('position').array.every(Number.isFinite)).toBe(true)
  // Every footpath stays free along its middle line, and none crosses a lawn.
  let checked = 0; const bad: number[][] = []
  for (const o of c.roads) if (!o.c) for (let i = 0; i + 3 < o.p.length; i += 2) { const [a, b, p, q] = o.p.slice(i, i + 4), n = Math.ceil(Math.hypot(p - a, q - b) / 0.5); for (let k = 0; k <= n; k++) { const x = a + ((p - a) * k) / n, z = b + ((q - b) * k) / n; if (R(x, z) > 66) continue; checked++; if (!w.isFree(x, z, 0.4) || LAWNS.some(l => within(l, x + 198.2, z + 937.6))) bad.push([x, z]) } }
  expect(bad).toEqual([]); expect(checked).toBeGreaterThan(1000)
  // From the fountain you reach the café, the benches on the sand, the shades and all four sides, but not the grass.
  const seen = new Set<string>(), todo: [number, number][] = [[-14, 14]], key = (x: number, z: number) => `${Math.round(x * 2)},${Math.round(z * 2)}`
  while (todo.length) { const [x, z] = todo.pop()!, k = key(x, z); if (seen.has(k) || Math.hypot(x, z) > 60 || !w.isFree(...near(x + 0.13, z + 0.07), 0.35)) continue; seen.add(k); todo.push([x + 0.5, z], [x - 0.5, z], [x, z + 0.5], [x, z - 0.5]) }
  for (const [x, z] of [[42, 17], [36, 20], [-10, 38], [38, -21], [-30, -22], [-57.5, 0], [57.5, 0], [6, 57.5], [-7, -57.5], [1.6, -14.5]]) expect([x, z, seen.has(key(x, z))]).toEqual([x, z, true])
  for (const [x, z] of [[24, 27], [-28, 24], [30, -32], [-45, 0], [-47, -28], [-24, -48], [45, 13], [-0.5, 0]]) expect([x, z, seen.has(key(x, z))]).toEqual([x, z, false])
  for (const t of redondaTables()) expect([t.x, t.z, w.isFree(t.x, t.z, 0.7)]).toEqual([t.x, t.z, true])
  // Plants on the grass stand at its height, and trams fit between the columns.
  const P = c.planted!; for (let i = 0; i < P.length; i += 6) { const [x, z, kind] = P.slice(i, i + 3); if (kind === 24) expect(P[i + 5]).toBe(LAWN); if (R(x, z) < 57 && LAWNS.some(l => within(l, x + 198.2, z + 937.6))) expect([x, z, P[i + 5] >= LAWN]).toEqual([x, z, true]) }
  for (const l of c.tram) for (let i = 0; i + 3 < l.length; i += 2) if (R(l[i], l[i + 1]) < 200 && R(l[i + 2], l[i + 3]) < 200) for (let k = 0; k <= 20; k++) { const x = l[i] + ((l[i + 2] - l[i]) * k) / 20, z = l[i + 1] + ((l[i + 3] - l[i + 1]) * k) / 20; if (R(x, z) < 72) expect([x, z, w.isFree(x, z, 1.25)]).toEqual([x, z, true]) }
  // People cross the rails on the footpaths only, and still get from the fountain to the houses on every side.
  const walks = new Sidewalks(new Navigation(c), w)
  for (const e of walks.stretches) { const a = walks.points[e.a], b = walks.points[e.b]; if (alongRedonda(a.x, a.z) && alongRedonda(b.x, b.z)) expect([a.x, a.z, b.x, b.z, Math.abs(R(a.x, a.z) - R(b.x, b.z)) > 0.5 * Math.hypot(a.x - b.x, a.z - b.z)]).toEqual([a.x, a.z, b.x, b.z, true]) }
  for (const [x, z] of [[-8, -80], [15, 80], [104, 40], [-88, 48], [-70, -82]]) { const [u, v] = near(x, z); expect([x, z, walks.route({ x: near(-15, 18)[0], z: near(-15, 18)[1] }, { x: u, z: v }, 700) !== null]).toEqual([x, z, true]) }
  expect(RING_LAMPS.length).toBe(24)
}, 60000)

test('Calle Trapería is free from the square to the Cathedral, and its lanterns hang on the walls', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  if (!addOldTown(c)) return
  for (const o of TRAPERIA) { const n = HOUSES.indexOf(o); expect([o.name, c.buildings.filter(b => b.f === n).length]).toEqual([o.name, 1]) }
  const w = new Collision(c), tables = traperiaTables()
  for (const [x, z] of LANTERNS.flatMap(l => l[0])) expect([x, z, onTraperia(x, z), w.isFree(x, z, 0.9)]).toEqual([x, z, true, false]) // close to a wall
  for (const [list, y, flowers] of LANTERNS) { for (const [x, z, a] of list) expect([x, z, w.isFree(x + Math.sin(a) * 1.4, z + Math.cos(a) * 1.4, 0.5)]).toEqual([x, z, true]); const [iron, glass, at] = lantern(y, flowers); expect(at.y).toBeGreaterThan(3); for (const g of [iron, glass]) expect(g.getAttribute('position').array.every(Number.isFinite)).toBe(true) }
  for (const t of tables) { expect([t.x, t.z, w.isFree(t.x, t.z, 0.7)]).toEqual([t.x, t.z, true]); w.addPost(t.x, t.z, 1) } // with people on the chairs
  let checked = 0; const bad: number[][] = []
  for (const o of c.roads) if (!o.c) for (let i = 0; i + 3 < o.p.length; i += 2) { const [a, b, p, q] = o.p.slice(i, i + 4), n = Math.ceil(Math.hypot(p - a, q - b) / 0.5); for (let k = 0; k <= n; k++) { const x = a + ((p - a) * k) / n, z = b + ((q - b) * k) / n; if (!onTraperia(x, z)) continue; checked++; if (!w.isFree(x, z, 0.5)) bad.push([x, z]) } }
  expect(bad).toEqual([]); expect(checked).toBeGreaterThan(400)
}, 60000)

test('Avenida Alfonso X belongs to people on foot, and trees, boxes, benches and statues leave their paths free', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  if (!addOldTown(c)) return
  for (const o of [...ALFONSO, ...LEARNING]) { const n = HOUSES.indexOf(o); expect([o.name, c.buildings.filter(b => b.f === n).length > 0]).toEqual([o.name, true]) }
  plantAvenue(c); const w = new Collision(c), planes = c.planted!.flatMap((k, i, l) => (i % 6 === 2 && k === 25 ? [[l[i - 2], l[i - 1]]] : []))
  new Avenue(w); for (const { list } of AVENUE_LAMPS) for (const [x, z] of list) { expect([x, z, w.isFree(x, z, 0.12)]).toEqual([x, z, true]); w.addPost(x, z, 0.12) }
  expect(planes.length).toBe(114); for (const [x, z] of planes) expect([x, z, w.isFree(x, z, 0.35)]).toEqual([x, z, false])
  // You cannot walk through the pavilion, the king, the sardinero, the wall of the school and the fence of the museum
  for (const [x, z] of [[(BANK[1][0] + BANK[2][0]) / 2 - 0.2, (BANK[1][1] + BANK[2][1]) / 2], [-181.4, -845.9], along(-737.4, 1.8), [-126.6, -602.2], [-166.9, -662]]) expect([x, z, w.isFree(x, z, 0.3)]).toEqual([x, z, false])
  for (const t of avenueTables()) expect([t.x, t.z, w.isFree(t.x, t.z, 0.35)]).toEqual([t.x, t.z, true])
  for (const b of avenueBenches()) expect([b.x, b.z, w.isFree(b.x + Math.sin(b.a) * 0.95, b.z + Math.cos(b.a) * 0.95, 0.3)]).toEqual([b.x, b.z, true]) // room for the legs
  // Cars only cross it, in Calle Jaime I
  let checked = 0; const bad: number[][] = [], cars: number[][] = []
  for (const o of c.roads) for (let i = 0; i + 3 < o.p.length; i += 2) {
    const [a, b, p, q] = o.p.slice(i, i + 4), n = Math.ceil(Math.hypot(p - a, q - b) / 0.5)
    for (let k = 0; k <= n; k++) { const x = a + ((p - a) * k) / n, z = b + ((q - b) * k) / n; if (!onAvenue(x, z) || z < -842) continue; if (o.c) { if ((z > -622 || z < -641) && Math.abs(x - along(z, 0)[0]) < 14.5) cars.push([x, z]); if (!w.isFree(x, z, 1)) bad.push([x, z]); continue } checked++; if (!w.isFree(x, z, 0.5)) bad.push([x, z]) }
  }
  expect(cars).toEqual([]); expect(bad).toEqual([]); expect(checked).toBeGreaterThan(2500)
  for (const [x, z] of [along(-700, 0), along(-560, -11), along(-480, 5)]) expect(furnished(x, z) || onAvenue(x, z)).toBe(true)
}, 60000)

test('you can eat all over the city, every dish is easy to find, and every place keeps its menu', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City, real = addOldTown(c), doors = real ? houseShops(c) : []
  assignShops([...c.buildings, ...c.outer.buildings], c.places.filter(p => LIVELY.includes(p.n)), doors)
  const w = new Collision(c), all = eateries(c, w, doors), food = new Food(all)
  expect(all.length).toBeGreaterThan(real ? 500 : 8); expect(new Set(DISHES.map(d => d.id)).size).toBe(DISHES.length)
  for (const e of all) {
    expect(w.isFree(e.x, e.z, 0.3)).toBe(true); expect(serves(kindOf(e.id))).toBe(true)
    const menu = menuOf(e); expect(menu.length).toBeGreaterThan(0); expect(menuOf(e)).toEqual(menu)
    expect(food.at(e)).not.toBe(null) // standing at the door is enough
  }
  if (!real) return
  for (const d of DISHES) expect([d.id, all.filter(e => menuOf(e).some(q => q.id === d.id)).length > 25]).toEqual([d.id, true])
  // From every bigger square in the centre there is something to eat within a short walk
  for (const [x, z] of [[-76, -8], [-57, -361], [-425, -87], [-191, -915], [-73, -239], [-150, -640], [-121, 378], [404, -361]]) expect([x, z, [...food.near({ x, z }, 160)].length > 2]).toEqual([x, z, true])
  expect(food.fresh({ x: -73, z: -239 }, DISHES.map(d => d.id))).toEqual([]) // no lights when you have tasted everything
}, 60000)

test('you can step into a deep entrance, and into no other wall', () => {
  // A wall of 60 m with the entrance of the museum in it, in both directions around
  const q = NOOKS[0], dx = q.b[0] - q.a[0], dz = q.b[1] - q.a[1], l = Math.hypot(dx, dz), at = (s: number, d: number) => [q.a[0] + (dx / l) * s + (dz / l) * d, q.a[1] + (dz / l) * s - (dx / l) * d]
  const house = [...at(-10, 0), ...at(l + 10, 0), ...at(l + 10, 8), ...at(-10, 8)], back = [0, 1, 2, 3].reverse().flatMap(i => house.slice(i * 2, i * 2 + 2))
  for (const r of [house, back]) {
    const n = nooked(r)
    expect(n.length).toBe(r.length + 8)
    const deep = (s: number, d: number) => { const [x, z] = at(s, d); let hit = false; for (let i = 0, j = n.length - 2; i < n.length; j = i, i += 2) if (n[i + 1] > z !== n[j + 1] > z && x < ((n[j] - n[i]) * (z - n[i + 1])) / (n[j + 1] - n[i + 1]) + n[i]) hit = !hit; return hit }
    expect([deep(l / 2, 1), deep(l / 2, q.deep + 0.3), deep(-1, 1), deep(l + 1, 1)]).toEqual([false, true, true, true])
  }
  expect(nooked([0, 0, 10, 0, 10, 10, 0, 10])).toEqual([0, 0, 10, 0, 10, 10, 0, 10])
})

test('guided walks: every stop is there, the way is as long as the menu says, and the guide leads from one to the next', () => {
  const { c, net, w } = life(), all = cards(c, net).map(({ id, x, z }) => ({ id, x, z })), S = new Sidewalks(net, w)
  if (c.sample) { expect(new Guide(all, () => ({ walk: null })).tours).toEqual([]); return } // no real places there
  for (const p of [{ id: 'Plaza de Toros', x: 483.7, z: -109 }, { id: 'La Condomina', x: 624.5, z: -192.3 }, { id: 'Nueva Condomina', x: -1459.9, z: -6454 }]) if (!all.some(q => q.id === p.id)) all.push(p) // they come with the stadiums
  const saved: { walk: { id: string; n: number } | null } = { walk: null }, g = new Guide(all, () => saved), heard: string[] = []
  expect(TOURS.flatMap(t => t.stops).filter(q => !q.at && !all.some(a => a.id === q.id)).map(q => q.id)).toEqual([])
  g.onStop = (l, s, last) => heard.push(`${l.n + 1} ${s.id}${last ? ', end' : ''}`)
  for (const t of TOURS) {
    let way = 0
    for (let i = 1; i < t.stops.length; i++) { if (t.tram && i === t.stops.length - 1) break; const r = S.walk(g.at(t.stops[i - 1]), g.at(t.stops[i])); expect([t.id, t.stops[i].id, !!r]).toEqual([t.id, t.stops[i].id, true]); way += r!.metres }
    expect([t.id, Math.round(way), Math.abs(way - t.metres) < t.metres * 0.05]).toEqual([t.id, Math.round(way), true])
    g.start(t, true)
    heard.length = 0
    for (const s of t.stops) { const to = g.target!; expect(to).toBe(g.at(s)); g.step({ x: to.x + 40, z: to.z }, 2.9); g.step({ x: to.x + 1, z: to.z }, 2.9) }
    expect(heard).toEqual(t.stops.map((s, i) => `${i + 1} ${s.id}${i === t.stops.length - 1 ? ', end' : ''}`))
    expect(g.target).toBe(null)
  }
  // On pavements: hardly ever on the roadway of the wide avenue
  const hop = S.walk({ x: 317, z: -122 }, { x: 27, z: 45 })!, inside = (p: { x: number; z: number }, q: { x: number; z: number }) => { let n = 0; for (let k = 0; k <= 20; k++) if (net.onRoad(p.x + ((q.x - p.x) * k) / 20, p.z + ((q.z - p.z) * k) / 20, -0.3)) n += Math.hypot(q.x - p.x, q.z - p.z) / 21; return n }
  expect(hop.points.slice(1).reduce((n, q, i) => n + inside(hop.points[i], q), 0)).toBeLessThan(hop.metres * 0.4)
  // A rest keeps the place in the walk
  g.start(TOURS[0], true); g.step(g.target!, 2.9); g.rest()
  expect(g.target).toBe(null); expect(g.leg!.n).toBe(1)
  g.start(TOURS[0]); expect(g.target).toBe(g.at(TOURS[0].stops[1]))
})
test('the texts of the walks exist in Spanish and fit into the box', () => {
  expect(translate('End the walk')).toBe('Terminar') // not the finish line of a race
  for (const t of TOURS) for (const s of [t.id, t.about, ...t.stops.map(q => q.text), ...(t.asides ?? []).flatMap(a => [a.title, a.text])]) { const es = translate(s); expect([s, missing.has(s), es !== s]).toEqual([s, false, true]); expect([s, s.length < 240, es.length < 240]).toEqual([s, true, true]) }
})
test('the arrows on the ground stay in place while you walk towards the stop', () => {
  const way = [{ x: 0, z: 0 }, { x: 10, z: 0 }, { x: 10, z: 30 }], a = arrows(way), b = arrows([{ x: 1.5, z: 0 }, ...way.slice(1)])
  expect(a.length).toBeGreaterThan(8)
  for (const p of b) expect(a.some(q => Math.hypot(p.x - q.x, p.z - q.z) < 0.01)).toBe(true)
  for (const p of a) expect(Math.abs(p.a - (p.z === 0 ? Math.PI / 2 : 0))).toBeLessThan(0.01)
  expect(arrows([])).toEqual([]); expect(arrows([{ x: 0, z: 0 }])).toEqual([])
})
test('billboards stand on free ground: not on a road, a footpath or the tram, and the sheets hang on real walls', () => {
  const { c, net, w } = life()
  if (c.sample) return
  const S = new Sidewalks(net, w), tracks = c.surfaces.filter(s => s.k === 'tram'), inside = (r: number[], x: number, z: number) => { let hit = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) hit = !hit; return hit }
  for (const [x, z, a] of BOARDS) {
    for (let u = -BOARD.w / 2; u <= BOARD.w / 2; u += 1) { const X = x + Math.cos(a) * u, Z = z - Math.sin(a) * u; expect([x, z, u, net.onRoad(X, Z, 0.3), w.isFree(X, Z, 0.3), tracks.some(t => inside(t.r[0], X, Z))]).toEqual([x, z, u, false, true, false]) }
    for (const s of [-2.6, 2.6]) { const X = x + Math.cos(a) * s, Z = z - Math.sin(a) * s; for (const e of S.stretches) { const p = S.points[e.a], q = S.points[e.b], dx = q.x - p.x, dz = q.z - p.z, t = Math.max(0, Math.min(1, ((X - p.x) * dx + (Z - p.z) * dz) / (dx * dx + dz * dz || 1))); expect(Math.hypot(X - p.x - dx * t, Z - p.z - dz * t)).toBeGreaterThan(0.6) } }
  }
  for (const [x, y, z, a, wide, high] of SHEETS) { // a house right behind, high enough
    const X = x - Math.sin(a) * 0.4, Z = z - Math.cos(a) * 0.4
    const h = Math.max(0, ...c.buildings.filter(b => inside(b.r[0], X, Z)).map(b => b.h))
    expect([x, z, h > y + high / 2 - 0.1, wide > 5]).toEqual([x, z, true, true])
  }
})

test('only iPhones are asked again after the page closed, in both languages', () => {
  expect(isIPhone('Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0 Mobile/15E148 Safari/604.1')).toBe(true)
  expect(isIPhone('Mozilla/5.0 (Linux; Android 16; SM-S938B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Mobile Safari/537.36')).toBe(false)
  expect(isIPhone('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15')).toBe(false)
  for (const t of Object.values(AGAIN)) expect(translate(t)).not.toBe(t)
})
test('the west: every street is wide enough for a car, and you can walk there from the old town', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  if (c.sample) return
  const w = new Collision(c), net = new Navigation(c), tight: string[] = []
  let metres = 0
  for (const r of c.roads) if (r.c) for (let i = 0; i + 3 < r.p.length; i += 2) {
    const [ax, az, bx, bz] = r.p.slice(i, i + 4), l = Math.hypot(bx - ax, bz - az)
    for (let d = 0; d < l; d++) {
      const x = ax + ((bx - ax) * d) / l, z = az + ((bz - az) * d) / l
      if (x > -537 || x < -1300 || Math.abs(z) > 700 || w.atEdge({ x, z }, 6)) continue
      metres++
      if (![0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2].some(o => w.isFree(x - ((bz - az) / l) * o, z + ((bx - ax) / l) * o, 1))) tight.push(`${r.n} ${x.toFixed(1)} ${z.toFixed(1)}`)
    }
  }
  expect(tight).toEqual([])
  expect(metres).toBeGreaterThan(12000)
  for (const [x, z] of [[-868, -300], [-1000, -500], [-594, -322], [-560, -215], [-700, 190], [-1160, -200]]) { // Museo Salzillo, Jardín de la Seda, Casa Díaz Cassou, San Nicolás, Malecón, the flats by the motorway
    const way = net.route({ x: -430, z: -80 }, { x, z }, false)
    expect([x, z, !!way && way.metres < 1.7 * Math.hypot(x + 430, z + 80) + 150]).toEqual([x, z, true])
  }
}, 60000)

test('a new house far away leaves the shops of the others alone', () => {
  const town = () => { const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City; return c.buildings.slice(0, 1500) }
  const a = town(), b = town(), far = JSON.parse(JSON.stringify(a.find(h => h.s >= 0 && h.e.includes(-1))!)) as (typeof a)[number]
  far.r = far.r.map(q => q.map(v => v + 9000))
  assignShops(a); assignShops([far, ...b])
  expect(a.some(h => h.shops)).toBe(true)
  expect(b.map(h => h.shops)).toEqual(a.map(h => h.shops))
}, 60000)
test('no bus shelter and no pole of a bus stop stands in the road', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City, net = new Navigation(c), group = furniture(c, net, new Collision(c), false), bad: string[] = []
  const all = group.userData.shelters as Matrix4[], v = new Vector3()
  for (const m of all) for (const [x, z] of [[2.1, 0.4], [-1.6, 0.35], [1.6, 0.35]]) { v.set(x, 0, z).applyMatrix4(m); if (net.onRoad(v.x, v.z)) bad.push(`${v.x.toFixed(1)} ${v.z.toFixed(1)}`) }
  if (!c.sample) expect(all.length).toBeGreaterThan(80)
  expect(bad).toEqual([])
}, 60000)

test('Malecón: you go up and down only on the steps, every path is free, and nothing stands on them', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  if (!addOldTown(c)) return
  plantMalecon(c); const w = new Collision(c); guardMalecon(w)
  for (const [x, z, h] of [[-520, 140, 1.5], [-700, 211, 1.5], [-850, 238, 1.5], [-600, 110, 0], [-520, 158, 0], [-436, 100, 0], [-463, 120, 1.5]]) expect([x, z, w.stepHeight({ x, z })]).toEqual([x, z, h])
  // Walk everywhere from the square in front of the market: a step is never higher than two of the real ones.
  const D = 0.2, seen = new Map<string, number>(), key = (x: number, z: number) => `${Math.round(x / D)},${Math.round(z / D)}`, todo: [number, number][] = [[-436, 100]], high: number[][] = []
  seen.set(key(-436, 100), 0)
  while (todo.length) {
    const [x, z] = todo.pop()!, h = seen.get(key(x, z))!
    for (const [u, v] of [[D, 0], [-D, 0], [0, D], [0, -D]]) {
      const p = x + u, q = z + v; if (p < -866 || p > -428 || q < 76 || q > 270 || !w.isFree(p, q, 0.3)) continue
      const g = w.stepHeight({ x: p, z: q }); if (Math.abs(g - h) > 0.34) high.push([Math.round(p * 10) / 10, Math.round(q * 10) / 10, h, g])
      if (!seen.has(key(p, q))) { seen.set(key(p, q), g); todo.push([p, q]) }
    }
  }
  expect(high.slice(0, 12)).toEqual([])
  const been = (x: number, z: number) => [[0, 0], [D, 0], [-D, 0], [0, D], [0, -D]].some(([a, b]) => seen.has(key(x + a, z + b)))
  for (const [x, z] of [[-520, 140], [-700, 211], [-600, 110], spot(3, 0)]) expect([x, z, been(x, z)]).toEqual([x, z, true])
  // Each stair works alone: from the opening in the wall up to the promenade
  for (const x of STAIRS) { let last = 0; for (let s = 0; s <= 3.85; s += 0.1) { const [p, q] = bay(x, 0.4 + s, 1.3), h = w.stepHeight({ x: p, z: q }); expect([x, s, h >= last && h - last < 0.2, w.isFree(p, q, 0.3)]).toEqual([x, s, true, true]); last = h } expect([x, last]).toEqual([x, 1.5]); expect(w.isFree(...bay(x, 0, 0.2), 0.3)).toBe(true) }
  for (const g of DOWN) { let last = 1.5; for (let d = -1; d < 9 * g.deep + 0.5; d += 0.1) { const [p, q] = down(g, d, 0), h = w.stepHeight({ x: p, z: q }); if (d > -0.2) expect([g.x, d, h <= last && last - h < 0.2, w.isFree(p, q, 0.3)]).toEqual([g.x, d, true, true]); last = h } expect([g.x, last]).toEqual([g.x, 0]) }
  // Footpaths
  let checked = 0; const bad: number[][] = []
  for (const o of c.roads) if (!o.c) for (let i = 0; i + 3 < o.p.length; i += 2) { const [a, b, p, q] = o.p.slice(i, i + 4), n = Math.max(1, Math.ceil(Math.hypot(p - a, q - b) / 0.5)); for (let k = 0; k <= n; k++) { const x = a + ((p - a) * k) / n, z = b + ((q - b) * k) / n; if (!((x < -455 && x > -866 && z > 76 && z < 262) || (x < -505 && x > -565 && z > 20 && z < 52)) || !within(GROUND, x, z) && !within(ABOVE, x, z)) continue; checked++; if (!w.isFree(x, z, 0.35)) bad.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10]) } }
  expect(bad).toEqual([]); expect(checked).toBeGreaterThan(1500)
  for (const [x, z] of SEATS) expect([x, z, w.isFree(x, z, 0.35)]).toEqual([x, z, false])
  expect(MALECON_LAMPS.length).toBe(2)
  for (const m of new Malecon(w).group.children as Mesh[]) expect(m.geometry.getAttribute('position').array.every(Number.isFinite)).toBe(true)
}, 120000)

test('Plaza de San Agustín: the museum, its church and San Andrés are drawn in full, and their doors are free', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  if (!addOldTown(c)) return
  const w = new Collision(c)
  for (const [o, parts, walls] of [[SALZILLO[0], 3, 4], [SALZILLO[1], 1, 1]] as const) {
    const n = HOUSES.indexOf(o), mine = c.buildings.filter(b => b.own === n); expect([o.name, mine.length, mine.find(b => b.f === n)!.line!.length]).toEqual([o.name, parts, walls])
    // No plain wall is left on the square or in the side street
    for (const b of mine) { let e = 0; for (const r of b.r) for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length, x = (r[i] + r[j]) / 2, z = (r[i + 1] + r[j + 1]) / 2, k = b.e[e++], [ax, az, bx, bz] = o === SALZILLO[0] ? [-854.96, -287.88, -862.41, -324.39] : [-848.21, -262.24, -854.37, -287.94], l = Math.hypot(bx - ax, bz - az), off = Math.abs((x - ax) * (bz - az) - (z - az) * (bx - ax)) / l, s = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l; if (off < 1 && s > 0 && s < l) expect([o.name, x, z, k]).toEqual([o.name, x, z, -2]) } }
  }
  for (const [x, z] of [[-855.6, -298], [-858.7, -314.8], [-849.9, -275]]) expect([x, z, w.isFree(x, z, 0.4)]).toEqual([x, z, true])
}, 60000)

test('Jardín de la Seda: the water cannot be entered, bridges, terrace and stage can, and every path is free', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  if (!addOldTown(c)) return
  const before = c.trees.length, planted = c.planted?.length ?? 0; plantSeda(c); expect(c.trees.length).toBe(before); const w = new Collision(c); new SilkGarden(w)
  const D = 0.25, seen = new Set<string>(), key = (x: number, z: number) => `${Math.round(x / D)},${Math.round(z / D)}`, todo: [number, number][] = [[-928, -529]], wet: number[][] = []
  // A walk to every place, looking only at the walls: nobody may get into the water
  const free = (x: number, z: number) => { const m = w.push({ x, z }, 0.3); return !m.x && !m.z }
  const p0 = (p: [number, number][]) => p[0], inLake = (x: number, z: number) => within(SHORE, x, z) && !within(TERRACE, x, z)
  seen.add(key(...p0(todo)))
  while (todo.length) {
    const [x, z] = todo.pop()!; if (inLake(x, z) && !w.isFree(x, z, 0.3)) wet.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10])
    for (const [u, v] of [[D, 0], [-D, 0], [0, D], [0, -D]]) { const p = x + u, q = z + v; if (p < -1240 || p > -900 || q < -595 || q > -385 || seen.has(key(p, q)) || !free(p, q)) continue; seen.add(key(p, q)); todo.push([p, q]) }
  }
  expect(wet.map(String).slice(0, 12)).toEqual([])
  const been = (x: number, z: number) => [[0, 0], [D, 0], [-D, 0], [0, D], [0, -D], [D, D]].some(([a, b]) => seen.has(key(x + a, z + b)))
  for (const [x, z] of [...SEDA_BRIDGES.map(([a, b]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), [-1168, -459.6], [-1177.5, -453.4], seat(0, 0), seat(0.6, 13), seat(-15, 20), [-970, -506], [-1015, -494.2]]) expect([x, z, been(x, z)]).toEqual([x, z, true])
  for (const [x, z] of [[-962, -545], [-1175, -470], [-1100, -456.8], [-1192, -447], [-951, -530.4]]) expect([x, z, been(x, z)]).toEqual([x, z, false])
  let last = 0; for (let t = 13; t >= 0; t -= 0.1) { const [x, z] = seat(0.6, t), h = w.stepHeight({ x, z }); expect(h >= last && h - last < 0.2).toBe(true); last = h } expect(last).toBe(0.34)
  let checked = 0; const bad: number[][] = []
  for (const o of c.roads) if (!o.c) for (let i = 0; i + 3 < o.p.length; i += 2) { const [a, b, p, q] = o.p.slice(i, i + 4), n = Math.max(1, Math.ceil(Math.hypot(p - a, q - b) / 0.5)); for (let k = 0; k <= n; k++) { const x = a + ((p - a) * k) / n, z = b + ((q - b) * k) / n; if (!within(SEDA, x, z)) continue; checked++; if (!w.isFree(x, z, 0.4)) bad.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10]) } }
  expect(bad.map(String)).toEqual([]); expect(checked).toBeGreaterThan(1500)
  expect([SEDA_LAMPS.length > 25, SEDA_SEATS.length > 25]).toEqual([true, true])
  for (const [x, z] of [...SEDA_LAMPS, ...SEDA_SEATS]) expect([x, z, within(SEDA, x, z), w.isFree(x, z, 0.35), within(SHORE, x, z)]).toEqual([x, z, true, false, false])
  const own = c.planted!.slice(planted); expect(own.length / 6).toBeGreaterThan(200); for (let i = 0; i < own.length; i += 6) if (within(SHORE, own[i], own[i + 1])) throw new Error(`a plant in the water: ${own[i]} ${own[i + 1]}`)
  for (let i = 0; i < c.trees.length; i += 2) if (within(SHORE, c.trees[i], c.trees[i + 1])) throw new Error(`a tree in the water: ${c.trees[i]} ${c.trees[i + 1]}`)
  for (const m of new SilkGarden(new Collision(c)).group.children as Mesh[]) expect(m.geometry.getAttribute('position').array.every(Number.isFinite)).toBe(true)
}, 120000)

test('San Nicolás and Casa Díaz Cassou are drawn, and you can stand in front of them', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
  if (!addOldTown(c)) return
  const w = new Collision(c), net = new Navigation(c), walks = new Sidewalks(net, w)
  for (const [o, walls] of [[NICOLAS[0], 6], [NICOLAS[1], 2]] as const) { const n = HOUSES.indexOf(o), mine = c.buildings.filter(b => b.own === n); expect([o.name, mine.length > 0, mine.find(b => b.f === n)!.line!.length]).toEqual([o.name, true, walls]) }
  for (const [x, z] of [[-566, -196], [-583.6, -350], [-594, -203], [-583.8, -338], [-596, -348]]) expect([x, z, w.isFree(x, z, 0.35)]).toEqual([x, z, true])
  // The streets south of the church are narrow, but people walk there
  const way = walks.walk({ x: -480, z: -60 }, { x: -586, z: -200 }); expect(way && way.metres < 330).toBe(true)
}, 60000)

test('La Merced: the open door leads into the cloister, its low walls have one gap on each side, and every path is free', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City, trees = c.trees.length, roads = c.roads.length
  addMerced(c); if (!addOldTown(c)) { expect(c.roads.length).toBe(roads); return }
  plantMerced(c); expect(c.trees.length).toBe(trees); expect(c.roads.length).toBe(roads + 4)
  const w = new Collision(c), yard = new Cloister(w), net = new Navigation(c), walks = new Sidewalks(net, w), solid = new Solids(c, w)
  for (let i = 0; i < 80; i++) solid.step({ x: 120, z: -440 })
  for (const [o, walls] of [[MERCED[0], 14], [MERCED_CHURCH[0], 2], [CIRCO[0], 3], [CIRCO[1], 3]] as const) { const n = HOUSES.indexOf(o), mine = c.buildings.filter(b => b.own === n); expect([o.name, mine.length > 1, mine.find(b => b.f === n)!.line!.length]).toEqual([o.name, true, walls]) }
  // A walk to every place that you can get to from the street
  const D = 0.2, seen = new Set<string>(), key = (x: number, z: number) => `${Math.round(x / D)},${Math.round(z / D)}`, start = merced(-2, 0), todo = [start], free = (x: number, z: number) => { const m = w.push({ x, z }, 0.3, 1 | 32); return !m.x && !m.z }
  seen.add(key(...start))
  while (todo.length) { const [x, z] = todo.pop()!; for (const [u, v] of [[D, 0], [-D, 0], [0, D], [0, -D]]) { const p = x + u, q = z + v; if (p < 104 || p > 156 || q < -470 || q > -412 || seen.has(key(p, q)) || !free(p, q)) continue; seen.add(key(p, q)); todo.push([p, q]) } }
  const been = (e: number, n: number) => { const [x, z] = merced(e, n); return [[0, 0], [D, 0], [-D, 0], [0, D], [0, -D]].some(([a, b]) => seen.has(key(x + a, z + b))) }
  for (const [e, n] of [[3, 0], [8.3, 10.8], [8.3, 24.9], [36.2, 24.9], [36.2, -3.9], [22.2, 20.9], [22.2, 13.4], [11.3, 10.8], [32.9, 10.8]]) expect([e, n, been(e, n)]).toEqual([e, n, true])
  for (const [e, n] of [[10.3, 5], [10.3, 17], [22.24, 10.78], [3, 3], [3, -3], [15, 3], [22, -7.6], [2, 20], [30, 30], [42, 10]]) expect([e, n, been(e, n)]).toEqual([e, n, false]) // low wall, well, rooms, lawn
  const bad: string[] = []
  for (const o of c.roads.slice(roads)) for (let i = 0; i + 3 < o.p.length; i += 2) { const [a, b, p, q] = o.p.slice(i, i + 4), n = Math.ceil(Math.hypot(p - a, q - b) / 0.4); for (let k = 0; k <= n; k++) { const x = a + ((p - a) * k) / n, z = b + ((q - b) * k) / n; if (!w.isFree(x, z, 0.45)) bad.push(`${x.toFixed(1)} ${z.toFixed(1)}`) } }
  expect(bad).toEqual([])
  const way = walks.walk({ x: 17, z: -442 }, { x: merced(8.3, 10.8)[0], z: merced(8.3, 10.8)[1] }); expect(way && way.metres < 260).toBe(true)
  for (const [x, z] of [[18, -442.9], [108, -405.6], [104.9, -430]]) expect([x, z, w.isFree(x, z, 0.35)]).toEqual([x, z, true])
  for (const m of yard.group.children as Mesh[]) expect(m.geometry.getAttribute('position').array.every(Number.isFinite)).toBe(true)
}, 60000)

test('Barrio del Carmen: the barracks stand around a free square, and nobody walks through the science museum', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City, trees = c.trees.length, n = c.buildings.length
  addCuartel(c); addAgua(c); expect(c.buildings.length).toBe(c.sample ? n : n - 2) // five parts of the arts centre became one; the museum and a staircase are new
  if (!addOldTown(c)) return
  plantCuartel(c); expect(c.trees.length).toBe(trees)
  for (const o of [...CUARTEL, ...AGUA]) { const i = HOUSES.indexOf(o), mine = c.buildings.filter(b => b.own === i); expect([o.name, mine.length]).toEqual([o.name, 1]); expect([o.name, mine[0].line?.length ?? 0]).toEqual([o.name, o.fronts.length]) }
  const w = new Collision(c), net = new Navigation(c), walks = new Sidewalks(net, w), solid = new Solids(c, w)
  for (let i = 0; i < 80; i++) solid.step({ x: -540, z: 600 })
  expect(c.buildings.filter(b => [...CUARTEL, ...AGUA].some(o => HOUSES.indexOf(o) === b.own)).flatMap(b => b.e).every(e => e === -2)).toBe(true) // no shops of ordinary houses in these walls
  for (const [x, z] of [[-527.5, 594], [-441, 354.6], [-127.3, 477.4], [-560, 592], [-500, 570], [-592, 618], [-545, 655]]) expect([x, z, w.isFree(x, z, 0.35)]).toEqual([x, z, true])
  for (const [x, z] of [[-491, 561], [-561, 626], [-589, 650], [-498, 625], [-554, 562], [-425, 375], [-603, 607], TOWER]) for (let k = 0; k < 12; k++) expect([x, z, k, w.clear({ x: x + Math.sin(k * 0.5236) * 45, z: z + Math.cos(k * 0.5236) * 45 }, { x, z }, 0.5) < 1]).toEqual([x, z, k, true]) // walls all around
  for (const [a, b] of [[[-527.5, 594], [-441, 354.6]], [[-588, 618], [-460, 575]]]) { const way = walks.walk({ x: a[0], z: a[1] }, { x: b[0], z: b[1] }); expect([a, !!way && way.metres < 440]).toEqual([a, true]) }
  const own = c.planted!; for (let i = 0; i < own.length; i += 6) if (own[i] < -470 && own[i] > -625 && own[i + 1] > 500) expect([own[i], own[i + 1], c.buildings.some(b => { let hit = false; const r = b.r[0]; for (let k = 0, j = r.length - 2; k < r.length; j = k, k += 2) if ((r[k + 1] > own[i + 1]) !== (r[j + 1] > own[i + 1]) && own[i] < ((r[j] - r[k]) * (own[i + 1] - r[k + 1])) / (r[j + 1] - r[k + 1]) + r[k]) hit = !hit; return hit })]).toEqual([own[i], own[i + 1], false]) // no tree in a house
}, 60000)
test('Puente del Hospital: people cross the old bridge, cars the new ones, and nobody walks through a railing or an arch', () => {
  const { c, net } = life()
  if (c.sample) return // no real places there
  const w = new Collision(c), plain = new Collision(c), bridge = new HospitalBridge(w)
  for (const m of bridge.group.children as Mesh[]) expect(m.geometry.getAttribute('position').array.every(Number.isFinite)).toBe(true)
  const free = (line: number[][], r = 0.35) => { for (let i = 0; i + 1 < line.length; i++) for (let k = 0; k <= 60; k++) { const x = line[i][0] + ((line[i + 1][0] - line[i][0]) * k) / 60, z = line[i][1] + ((line[i + 1][1] - line[i][1]) * k) / 60; expect([x, z, w.isFree(x, z, r), w.overWater(x, z)]).toEqual([x, z, true, false]) } }
  const left = (a: number[], b: number[]) => { const p = { x: a[0], z: a[1] }, d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let i = 0; i < d / 0.05 + 40; i++) { const l = Math.hypot(b[0] - p.x, b[1] - p.z) || 1; p.x += ((b[0] - p.x) / l) * 0.05; p.z += ((b[1] - p.z) / l) * 0.05; w.push(p, 0.35) } return Math.hypot(p.x - b[0], p.z - b[1]) }
  // On foot: three ways over the old bridge, and both new pavements
  for (const u of [-3, 0, 3, -13.6, 13.6]) free([hospital(-25, u), hospital(25, u)])
  // A car fits on both roads, in the middle and on each lane
  for (const k of [-1, 1]) { for (const t of [-10, 0, 10]) expect(net.onRoad(...hospital(t, k * 17.8))).toBe(true); for (const u of [16.4, 17.8, 19.2]) free([hospital(-25, k * u), hospital(25, k * u)], 1.05) }
  // Railings on both sides of the two openings and across their ends, and the white base of each arch
  for (const k of [-1, 1]) for (const s of [-15, 0, 15]) { expect(left(hospital(s, k * 4), hospital(s, k * 9))).toBeGreaterThan(2); expect(left(hospital(s, k * 14), hospital(s, k * 9))).toBeGreaterThan(2); expect(left(hospital(s, k * 20), hospital(s, k * 27))).toBeGreaterThan(5) }
  for (const k of [-1, 1]) for (const s of [-1, 1]) expect(left(hospital(s * 22, k * 9), hospital(s * 15, k * 9))).toBeGreaterThan(3)
  for (const u of [9, -9]) expect([u, plain.overWater(...hospital(0, u))]).toEqual([u, true]) // the river can be seen between the bridges
  // The arch: 11.2 metres along its slope, as the architect says, and both feet on land
  const [, top, high] = archAt(0), [, foot, low] = archAt(1); expect(Math.hypot(top - foot, high - low)).toBeCloseTo(11.2, 1)
  for (const k of [-1, 1]) for (const t of [-1, 1]) { const [s, u] = archAt(t); expect(plain.overWater(...hospital(s, k * u))).toBe(false) }
}, 60000)
test('the sign for the Arab baths stands beside its stop, in nobody’s way', () => {
  const { c, net } = life()
  if (c.sample) return
  const w = new Collision(c), stop = TOURS.flatMap(t => t.stops).find(s => s.id === 'Arab baths')!
  for (const u of [-WIDE / 2, 0, WIDE / 2]) { const x = BATHS.x + Math.cos(BATHS.a) * u, z = BATHS.z - Math.sin(BATHS.a) * u; expect([x, z, w.isFree(x, z, 0.3), net.onRoad(x, z, 0.1)]).toEqual([x, z, true, false]) }
  new BathSign(w)
  for (const side of [-1, 1]) for (const u of [-0.7, 0, 0.7]) { // nobody walks through the board, from the pavement or from the street
    const p = { x: BATHS.x + u, z: BATHS.z + side * 1.2 }
    for (let i = 0; i < 60; i++) { p.z -= side * 0.05; w.push(p, 0.35, STREET | THINGS) }
    expect([side, u, (p.z - BATHS.z) * side > 0.35]).toEqual([side, u, true])
  }
  expect(w.isFree(stop.at![0], stop.at![1], 0.4)).toBe(true)
  for (let x = BATHS.x - 3; x <= BATHS.x + 3; x += 0.1) { const o = w.push({ x, z: BATHS.z - 0.9 }, 0.4, STREET | THINGS); expect([x, o.x, o.z]).toEqual([x, 0, 0]) } // room to walk past
  expect(Math.hypot(stop.at![0] - BATHS.x, stop.at![1] - BATHS.z)).toBeLessThan(4)
  expect(translate('Arab baths')).toBe('Baños árabes')
})
test('Holy Week starts and ends on the right day', () => {
  const day = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
  expect([2024, 2025, 2026, 2027, 2028, 2038].map(y => day(easter(y)))).toEqual(['2024-3-31', '2025-4-20', '2026-4-5', '2027-3-28', '2028-4-16', '2038-4-25'])
  for (const [m, d, h, on] of [[3, 18, 23, false], [3, 19, 0, true], [3, 25, 22, true], [3, 28, 23, true], [3, 29, 0, false], [1, 2, 12, false]] as const) expect([m, d, isHolyWeek(new Date(2027, m - 1, d, h))]).toEqual([m, d, on])
  // The page tells when the next one is: also during the week itself, and right after it
  for (const [now, from, thursday] of [[new Date(2027, 0, 2), '2027-3-19', '2027-3-25'], [new Date(2027, 2, 28, 23), '2027-3-19', '2027-3-25'], [new Date(2027, 2, 29), '2028-4-7', '2028-4-13'], [new Date(2027, 11, 31), '2028-4-7', '2028-4-13']] as const) { const n = nextWeek(now); expect([day(n.from), day(n.thursday)]).toEqual([from, thursday]) }
})
test('the silence procession fits in its streets, and nobody stands in its way', () => {
  const { c, net } = life()
  if (c.sample) return // no real streets there
  const w = new Collision(c), m = new Silencio(w), S = m.stations
  expect(m.long).toBeGreaterThan(950); expect(m.long).toBeLessThan(1180)
  for (let i = 0; i < S.length; i++) {
    const a = S[i], b = S[(i + 1) % S.length]
    expect([i, Math.hypot(a.x - b.x, a.z - b.z) < 1.1]).toEqual([i, true]) // no jumps
    for (const o of [-a.wide, 0, a.wide]) expect([i, o, w.isFree(a.x + a.dz * o, a.z - a.dx * o, 0.22)]).toEqual([i, o, true])
  }
  // The whole procession at every metre: nobody in a wall, and the float does not touch a house.
  m.out = true
  for (m.head = 0; m.head < m.long; m.head += 3) {
    for (const p of m.people) { const q = m.place(p); expect([m.head, p.role, p.back, w.isFree(q.x, q.z, 0.12)]).toEqual([m.head, p.role, p.back, true]) }
    const f = m.float(), s = Math.sin(f.heading), k = Math.cos(f.heading)
    for (const [x, z] of [[-1.05, -1.6], [1.05, -1.6], [-1.05, 1.6], [1.05, 1.6], [-1.05, 0], [1.05, 0], [1.02, 4], [-1.02, 4], [1.02, -4], [-1.02, -4]]) expect([m.head, x, z, w.isFree(f.x + x * k + z * s, f.z - x * s + z * k, 0.04)]).toEqual([m.head, x, z, true])
  }
  expect(m.watchers.length).toBeGreaterThan(150)
  for (const p of m.watchers) { expect([p.n, w.isFree(p.x, p.z, 0.2)]).toEqual([p.n, true]); expect(S.every(s => Math.hypot(s.x - p.x, s.z - p.z) > s.wide + 0.3)).toBe(true) }
  for (const v of VIEWS) expect([v.name, w.isFree(v.x, v.z, 0.35), S.some(s => Math.hypot(s.x - v.x, s.z - v.z) < 9), S.every(s => Math.hypot(s.x - v.x, s.z - v.z) > s.wide + 0.5)]).toEqual([v.name, true, true, true])
  const shut = m.closed(net)
  expect(shut.size).toBeGreaterThan(0)
  // Cars do not choose a closed street, and everything opens again.
  const t = new Traffic(net, w, [], Math.random, () => ({ colour: 0, kind: 0 })), had = () => (t as unknown as { good: Set<unknown> }).good.size, all = had()
  t.close(shut); expect(had()).toBeLessThan(all); expect(had()).toBeGreaterThan(all * 0.9); t.close(null); expect(had()).toBe(all)
})
test('the silence procession comes at night, walks, rests and goes away unseen', () => {
  const { c } = life()
  if (c.sample) return
  const w = new Collision(c), m = new Silencio(w), me = { ...VIEWS[0] }, run = (s: number, night: boolean, hide = true) => { for (let i = 0; i < s * 60; i++) m.step(1 / 60, me, night, true, () => hide) }
  let bells = 0, drums = 0
  m.onBell = () => bells++; m.onDrum = () => drums++
  run(20, false); expect([m.out, bells, drums]).toEqual([false, 0, 0])
  run(1, true); expect(m.out).toBe(true); expect(m.far(me)).toBeGreaterThan(18)
  let least = 99, rested = false
  for (let k = 0; k < 220; k++) { run(1, true, false); least = Math.min(least, m.far(me)); rested ||= m.down > 0.9 }
  expect(least).toBeLessThan(6); expect(rested).toBe(true); expect(bells).toBeGreaterThan(3); expect(drums).toBeGreaterThan(80)
  // You cannot walk through it, from both sides
  for (const side of [-1, 1]) { const p = m.at(m.head - FLOAT, side * 3), goal = m.at(m.head - FLOAT, -side * 3); for (let i = 0; i < 300; i++) { const d = Math.hypot(goal.x - p.x, goal.z - p.z); p.x += ((goal.x - p.x) / d) * 0.05; p.z += ((goal.z - p.z) / d) * 0.05; m.push(p, 0.3) } expect(Math.hypot(goal.x - p.x, goal.z - p.z)).toBeGreaterThan(3.5) }
  const seen = m.at(m.head - 20); me.x = seen.x + 5; me.z = seen.z
  run(3, false, false); expect(m.out).toBe(true) // not while you look at it
  me.x += 900; run(1, false); expect(m.out).toBe(false)
  // "See it now": at every good place the drums are already close, and then they pass
  for (const v of VIEWS) {
    const n = new Silencio(w), look = n.come(v)
    expect([v.name, n.out, n.far(v) > 9 && n.far(v) < 20, w.clear(v, look, 1.6) === 1]).toEqual([v.name, true, true, true])
    let near = 99; for (let i = 0; i < 60 * 60; i++) { n.step(1 / 60, v, true, true, () => false); near = Math.min(near, n.far(v)) }
    expect([v.name, near < 6]).toEqual([v.name, true])
  }
  const all = company(); expect([all.filter(p => p.role === 'bearer').length, all.filter(p => p.role === 'lantern').length, all.filter(p => p.role === 'drum').length]).toEqual([32, 14, 6]); expect(Math.max(...all.map(p => p.back))).toBeLessThanOrEqual(LONG)
})
test('every text of the menu exists in Spanish', () => {
  const code = readFileSync('src/main.ts', 'utf8'), page = code.slice(code.indexOf("$('settings').onclick"), code.indexOf("$('story').onclick = () => page")) + code.slice(code.indexOf('function tiles()'), code.indexOf("$('tours').onclick"))
  const before = new Set(missing), texts = [...page.matchAll(/(?:title|text|button|label|head|low|high|ultra|auto|day|night|\?|:|,)\s*'([A-Z][^'\n]{2,})'/g)].map(m => m[1]).filter(t => t !== 'Semana Santa')
  expect(texts.length).toBeGreaterThan(35)
  for (const t of texts) translate(t)
  expect([...missing].filter(t => !before.has(t))).toEqual([])
  for (const t of ['Mission 2 of 7', '3 of 9 done', '6 of 41 postcards', 'Every night of Holy Week, from 22:00. The next one: 19 de marzo to 28 de marzo de 2027.']) expect(translate(t)).not.toBe(t)
  const html = readFileSync('index.html', 'utf8')
  for (const id of ['story', 'tours', 'week', 'album', 'settings', 'help', 'about', 'send', 'language']) expect([id, html.split(`id="${id}"`).length]).toEqual([id, 2])
})
