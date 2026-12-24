import { readFileSync } from 'node:fs'
import { ShapeUtils, Vector2 } from 'three'
import { expect, test } from 'vitest'
import { seeded, type City } from '../src/city'
import { Collision, RIVER, WATER_Y } from '../src/collision'
import { Navigation } from '../src/navigation'
import { Pedestrians } from '../src/pedestrians'
import { surfaceAt, surroundings } from '../src/sound'
import { Traffic } from '../src/traffic'
import { Vehicle } from '../src/vehicle'

const square = (x: number, z: number, s: number) => [x, z, x + s, z, x + s, z + s, x, z + s]
const city = (buildings: City['buildings'] = []): City => ({
  formatVersion: 3, name: '', sample: true, bounds: [-500, -500, 500, 500], spawn: [0, 0, 0], deck: [], rails: [], landmarks: [], places: [],
  buildings, surfaces: [], river: [], roads: [], trees: [], attribution: [],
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
    { n: '', w: 6, c: 1, o: 0, p: [0, 0, 0, 100, 100, 100] }, { n: '', w: 6, c: 1, o: 0, p: [100, 100, 100, 0] },
    { n: '', w: 2, c: 0, o: 0, p: [0, 0, 100, 0] }, { n: '', w: 6, c: 1, o: 0, p: [300, 300, 310, 300] },
  ]
  const n = new Navigation({ ...city(), roads })
  expect(n.route({ x: 0, z: 0 }, { x: 100, z: 0 }, false)!.metres).toBeCloseTo(100)
  expect(n.route({ x: 0, z: 0 }, { x: 100, z: 0 }, true)!.metres).toBeCloseTo(300)
  expect(n.route({ x: 0, z: 10 }, { x: 0, z: 60 }, true)!.metres).toBeCloseTo(50) // same street
})
test('cars obey one-way streets, people on foot do not', () => {
  const roads: City['roads'] = [ // a one-way square: 0,0 > 100,0 > 100,100 > 0,100 > 0,0
    { n: '', w: 6, c: 1, o: 1, p: [0, 0, 100, 0, 100, 100, 0, 100, 0, 0] }, { n: '', w: 6, c: 1, o: 1, p: [0, 0, -80, 0] },
  ]
  const n = new Navigation({ ...city(), roads })
  expect(n.route({ x: 0, z: 0 }, { x: 0, z: 90 }, false)!.metres).toBeCloseTo(90)
  expect(n.route({ x: 50, z: 0 }, { x: 10, z: 0 }, true)!.metres).toBeCloseTo(360)
  expect(n.main.car.size).toBe(4) // the dead end is not used by traffic
})
test('traffic keeps moving, stays out of buildings and drives around by itself', () => {
  const c = JSON.parse(readFileSync('public/world/city.json', 'utf8')) as City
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
