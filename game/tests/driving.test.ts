import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import type { City } from '../src/city'
import { Collision, RIVER, WATER_Y } from '../src/collision'
import { Navigation } from '../src/navigation'
import { Vehicle } from '../src/vehicle'

const square = (x: number, z: number, s: number) => [x, z, x + s, z, x + s, z + s, x, z + s]
const city = (buildings: City['buildings'] = []): City => ({
  formatVersion: 2, name: '', sample: true, bounds: [-500, -500, 500, 500], spawn: [0, 0, 0], deck: [], rails: [], landmarks: [], places: [],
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
  const w = new Collision(city([{ h: 10, s: 0, r: [square(-20, 50, 40)] }])), v = new Vehicle(0, -200, 0, 0)
  for (let i = 0; i < 60 * 12; i++) v.step(1 / 60, gas, w)
  expect(v.z).toBeLessThan(50)
})
test('nobody gets out into a wall', () => {
  const w = new Collision(city([{ h: 9, s: 0, r: [[1.2, -20, 20, -20, 20, 20, 1.2, 20]] }, { h: 9, s: 0, r: [[-20, -20, -1.2, -20, -1.2, 20, -20, 20]] }]))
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
    { n: '', w: 6, c: 1, p: [0, 0, 0, 100, 100, 100] }, { n: '', w: 6, c: 1, p: [100, 100, 100, 0] },
    { n: '', w: 2, c: 0, p: [0, 0, 100, 0] }, { n: '', w: 6, c: 1, p: [300, 300, 310, 300] },
  ]
  const n = new Navigation({ ...city(), roads })
  expect(n.route({ x: 0, z: 0 }, { x: 100, z: 0 }, false)!.metres).toBeCloseTo(100)
  expect(n.route({ x: 0, z: 0 }, { x: 100, z: 0 }, true)!.metres).toBeCloseTo(300)
  expect(n.route({ x: 0, z: 10 }, { x: 0, z: 60 }, true)!.metres).toBeCloseTo(50) // same street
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
