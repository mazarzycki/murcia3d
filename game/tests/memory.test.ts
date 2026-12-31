import { Color, Mesh, MeshLambertMaterial } from 'three'
import { expect, test } from 'vitest'
import { Batch } from '../src/chunk'
import { mesh } from '../src/cityMesh'
import { seeded } from '../src/city'
import { Motorway } from '../src/motorway'
import { initialQuality } from '../src/pace'

test('unknown memory means Low on phones, not a downgrade for desktops or a saved choice', () => {
  expect(initialQuality(null, undefined, true)).toBe('low')
  expect(initialQuality('invalid', undefined, true)).toBe('low')
  expect(initialQuality(null, undefined, false)).toBe('high')
  expect(initialQuality(null, 4, false)).toBe('low')
  expect(initialQuality(null, 8, true)).toBe('high')
  for (const q of ['low', 'high', 'ultra']) expect(initialQuality(q, undefined, true)).toBe(q)
})

test('the motorway reuses the city material instead of painting a second set of textures', () => {
  const material = new MeshLambertMaterial()
  const city = { cut: [[0, 0, 0, 20, 10, 20, 10, 0]], motorway: [] }
  const road = new Motorway(city, seeded(5), material)
  expect((road.group.children[0] as Mesh).material).toBe(material)
})

test('packed streets keep the original normals, colour range, shop codes and index precision', () => {
  const b = new Batch(), c = new Color(0.13, 0.7, 1)
  expect(b.arrays).toBeNull()
  const add = (i: number) => b.vert(i, 0, 0, -1, 0, 0, c, i, 0.5, 9.2895)
  for (let i = 0; i < 65535; i++) add(i)
  b.idx.push(0, 1, 65534)
  const a = b.arrays!
  expect(a.idx).toBeInstanceOf(Uint16Array)
  expect(a.col.byteLength).toBe(65535 * 3)
  const g = mesh(a, new MeshLambertMaterial()).geometry
  expect(g.getAttribute('normal').getX(0)).toBe(-1)
  expect(g.getAttribute('color').getX(65534)).toBeCloseTo(c.r, 2)
  expect(g.getAttribute('color').getZ(1)).toBe(1)
  expect(g.getAttribute('surface').getZ(65534)).toBeCloseTo(9.2895, 5)
  add(65535)
  b.idx.push(1, 2, 65535)
  const large = b.arrays!
  expect(large.idx).toBeInstanceOf(Uint32Array)
  expect(large.idx[5]).toBe(65535)
})

test('the ring motorway in the west lies as high as the streets', () => {
  const material = new MeshLambertMaterial(), highway = [[-1000, 100, -1100, -100], [-1012, 106, -1112, -94]]
  const road = new Motorway({ cut: [], motorway: [], highway }, seeded(5), material)
  expect(road.cars.length).toBeGreaterThan(2)
  expect(road.cars.every(c => c.y === 0 && c.lean.pitch === 0)).toBe(true)
  road.step(0.1, { x: -1000, z: 0 })
  expect(road.cars.every(c => c.x < -990 && c.x > -1125)).toBe(true)
})
