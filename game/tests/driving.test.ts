import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import type { City } from '../src/city'
import { Collision } from '../src/collision'
import { Vehicle } from '../src/vehicle'

const square = (x: number, z: number, s: number) => [x, z, x + s, z, x + s, z + s, x, z + s]
const city = (buildings: City['buildings'] = []): City => ({
  formatVersion: 1, name: '', sample: true, bounds: [-500, -500, 500, 500], spawn: [0, 0],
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
