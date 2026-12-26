import * as THREE from 'three'
import { onSquares } from './squares'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { seeded, type City } from './city'
import { blow, WIND_CODE } from './wind'

/** One picture for everything that grows: a twig full of leaves, a palm frond and plain bark. */
function foliage() {
  const c = document.createElement('canvas'), r = seeded(51)
  c.width = c.height = 512
  const g = c.getContext('2d')!
  const leaf = (x: number, y: number, len: number, wide: number, a: number, light: number) => {
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.fillStyle = `hsl(${88 + light * 0.25}, ${26 + light * 0.12}%, ${46 + light}%)`
    g.beginPath()
    g.moveTo(0, 0); g.quadraticCurveTo(len * 0.45, -wide, len, 0); g.quadraticCurveTo(len * 0.45, wide, 0, 0)
    g.fill()
    g.strokeStyle = 'rgba(255,255,220,.35)'
    g.lineWidth = 1
    g.beginPath(); g.moveTo(2, 0); g.lineTo(len * 0.9, 0); g.stroke()
    g.restore()
  }
  // Twig: darker leaves below, brighter ones on top.
  for (let i = 0; i < 230; i++) {
    const a = r() * 6.3, d = Math.sqrt(r()) * 104, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d
    leaf(x - 10, y, 22 + r() * 16, 6 + r() * 4, a + (r() - 0.5) * 2, -16 + (i / 230) * 34 + r() * 8)
  }
  // Frond: narrow leaflets on both sides of the rib, from left (stem) to right (tip).
  for (let i = 0; i < 74; i++) for (const s of [-1, 1]) {
    const k = i / 74, len = 30 + Math.sin(Math.min(1, k * 1.25 + 0.12) * Math.PI) * 78
    leaf(14 + k * 480, 352, len, 4.2, s * (1.05 - k * 0.55 + (r() - 0.5) * 0.16), -10 + r() * 22)
  }
  // One orange, with light from above. It always turns towards you, so it is round from every side.
  const peel = g.createRadialGradient(362, 98, 6, 384, 128, 92)
  peel.addColorStop(0, '#ffd07a'); peel.addColorStop(0.25, '#ffa632'); peel.addColorStop(0.7, '#f0821a'); peel.addColorStop(1, '#b9560f')
  g.fillStyle = peel
  g.beginPath(); g.arc(384, 128, 90, 0, 6.3); g.fill()
  g.fillStyle = 'rgba(80,92,40,.9)'; g.beginPath(); g.arc(392, 66, 7, 0, 6.3); g.fill()
  g.fillStyle = '#cbbf8e'
  g.fillRect(4, 349.5, 484, 5)
  g.fillStyle = '#fff'
  g.fillRect(0, 464, 512, 48)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}
const TWIG = [0.01, 0.51, 0.49, 0.99], FROND = [0.005, 0.13, 0.985, 0.49], BARK = [0.5, 0.03] // corners in the picture

type Part = { pos: number[]; nor: number[]; uv: number[]; col: number[] }
const part = (): Part => ({ pos: [], nor: [], uv: [], col: [] })
function geometry(p: Part) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(p.col, 3))
  return g
}
/** Gives a solid shape the plain part of the picture. */
function solid(shape: THREE.BufferGeometry, colour: string) {
  const g = shape.index ? shape.toNonIndexed() : shape, n = g.getAttribute('position').count, c = new THREE.Color(colour)
  g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => BARK).flat(), 2))
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3))
  return g
}
/** A crown of many small twigs. They are lit like one round shape, which looks soft and natural. */
function crown(p: Part, n: number, at: [number, number, number], r: [number, number, number], size: number, light: string, dark: string, rnd: () => number) {
  const a = new THREE.Color(light), b = new THREE.Color(dark), c = new THREE.Color(), q = new THREE.Quaternion(), v = new THREE.Vector3(), o = new THREE.Vector3()
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n, turn = i * 2.39996 + rnd() * 0.5, flat = Math.sqrt(1 - y * y), d = 0.66 + rnd() * 0.32
    const out = o.set(Math.cos(turn) * flat, y, Math.sin(turn) * flat).clone()
    const x0 = at[0] + out.x * r[0] * d, y0 = at[1] + out.y * r[1] * d, z0 = at[2] + out.z * r[2] * d, s = size * (0.8 + rnd() * 0.45)
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v.copy(out).add(new THREE.Vector3(rnd() - 0.5, rnd() - 0.2, rnd() - 0.5).multiplyScalar(1.5)).normalize())
    const spin = rnd() * 6.3, corner = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, w]) => {
      const k = v.set((u * Math.cos(spin) - w * Math.sin(spin)) * s, (u * Math.sin(spin) + w * Math.cos(spin)) * s, 0).applyQuaternion(q)
      return { x: x0 + k.x, y: y0 + k.y, z: z0 + k.z, u: u < 0 ? TWIG[0] : TWIG[2], v: w < 0 ? TWIG[1] : TWIG[3] }
    })
    c.copy(b).lerp(a, Math.max(0, Math.min(1, out.y * 0.42 + 0.5 + (rnd() - 0.5) * 0.35)))
    for (const j of [0, 1, 2, 0, 2, 3]) {
      const k = corner[j]
      v.set((k.x - at[0]) / r[0], (k.y - at[1]) / r[1] + 0.25, (k.z - at[2]) / r[2]).normalize()
      p.pos.push(k.x, k.y, k.z); p.nor.push(v.x, v.y, v.z); p.uv.push(k.u, k.v); p.col.push(c.r, c.g, c.b)
    }
  }
}
const heart = (r: [number, number, number], at: [number, number, number], colour: string) => solid(new THREE.IcosahedronGeometry(1, 1).scale(r[0] * 0.72, r[1] * 0.72, r[2] * 0.72).translate(...at), colour)
const trunk = (r1: number, r0: number, h: number, colour: string, sides = 9) => solid(new THREE.CylinderGeometry(r1, r0, h, sides, 1, true).translate(0, h / 2, 0), colour)
const joined = (g: THREE.BufferGeometry[]) => mergeGeometries(g)!

function palm() {
  const p = part(), rnd = seeded(8), a = new THREE.Color('#a9c07a'), b = new THREE.Color('#5f7a45'), c = new THREE.Color()
  const rings: THREE.BufferGeometry[] = [], SIDES = 5
  for (let i = 0; i < 9; i++) rings.push(solid(new THREE.CylinderGeometry(0.2 - i * 0.006, 0.17 - i * 0.004 + (i ? 0 : 0.07), 0.9, 10, 1, true).translate(0, 0.45 + i * 0.89, 0), i % 2 ? '#8f7758' : '#9b8362'))
  for (let i = 0; i < 30; i++) {
    const turn = i * 2.39996 + rnd() * 0.3, age = i / 30, len = 3 + rnd() * 0.7, cs = Math.cos(turn), sn = Math.sin(turn)
    let r = 0.05, y = 8.05, angle = 1.25 - age * 1.75
    c.copy(a).lerp(b, age * 0.8 + rnd() * 0.2)
    const line = [[r, y]]
    for (let k = 0; k < SIDES; k++) { r += (Math.cos(angle) * len) / SIDES; y += (Math.sin(angle) * len) / SIDES; angle -= 0.2 + k * 0.1; line.push([r, y]) }
    for (let k = 0; k < SIDES; k++) for (const s of [-1, 1]) { // two halves, folded along the rib
      const [r0, y0] = line[k], [r1, y1] = line[k + 1], w = 0.62, drop = 0.32, u0 = FROND[0] + ((FROND[2] - FROND[0]) * k) / SIDES, u1 = FROND[0] + ((FROND[2] - FROND[0]) * (k + 1)) / SIDES, vm = (FROND[1] + FROND[3]) / 2, ve = s > 0 ? FROND[3] : FROND[1]
      const pts = [[r0, y0, 0, u0, vm], [r1, y1, 0, u1, vm], [r1, y1 - drop, w * s, u1, ve], [r0, y0 - drop, w * s, u0, ve]]
      for (const j of [0, 1, 2, 0, 2, 3]) {
        const [x, h, z, u, v] = pts[j]
        p.pos.push(x * cs - z * sn, h, x * sn + z * cs); p.nor.push(cs * 0.45 - sn * s * 0.3, 0.85, sn * 0.45 + cs * s * 0.3); p.uv.push(u, v); p.col.push(c.r, c.g, c.b)
      }
    }
  }
  return joined([...rings, solid(new THREE.SphereGeometry(0.34, 9, 7).scale(1, 1.3, 1).translate(0, 7.95, 0), '#7d6444'), geometry(p)])
}
function orange() {
  const p = part(), rnd = seeded(12), at: [number, number, number] = [0, 2.75, 0], r: [number, number, number] = [1.25, 1.12, 1.25], fruit = part()
  crown(p, 74, at, r, 0.5, '#9dbb6a', '#3d5a2c', rnd)
  for (let i = 0; i < 20; i++) {
    const a = rnd() * 6.3, e = rnd() * 1.7 - 0.7
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { // all corners in the middle: the shader spreads them
      fruit.pos.push(Math.cos(a) * Math.cos(e) * 1.28, 2.75 + Math.sin(e) * 1.16, Math.sin(a) * Math.cos(e) * 1.28); fruit.nor.push(Math.cos(a) * Math.cos(e), Math.sin(e) + 0.3, Math.sin(a) * Math.cos(e))
      fruit.uv.push(0.75 + u * 0.18, 0.75 + v * 0.18); fruit.col.push(1, 1, 1)
    }
  }
  return joined([trunk(0.09, 0.13, 1.9, '#7a6650'), heart(r, at, '#2c4322'), geometry(p), geometry(fruit)])
}
function plane() {
  const p = part(), rnd = seeded(21), limb = (a: number) => solid(new THREE.CylinderGeometry(0.05, 0.11, 2.4, 6, 1, true).translate(0, 1.2, 0).rotateZ(0.6).rotateY(a).translate(0, 3.1, 0), '#a89a80')
  const blobs: [[number, number, number], [number, number, number], number][] = [[[0, 6.2, 0], [1.7, 1.5, 1.7], 46], [[1.2, 5.2, 0.5], [1.4, 1.1, 1.4], 30], [[-1.0, 5.3, 0.9], [1.35, 1.1, 1.35], 30], [[0, 5.1, -1.3], [1.35, 1.1, 1.35], 30]]
  for (const [at, r, n] of blobs) crown(p, n, at, r, 0.66, '#b3c878', '#4f6b35', rnd)
  return joined([trunk(0.18, 0.27, 3.7, '#b3a58b'), limb(0.3), limb(2.4), limb(4.4), ...blobs.map(([at, r]) => heart(r, at, '#3a5228')), geometry(p)])
}
function cypress() {
  const p = part(), rnd = seeded(31)
  for (let i = 0; i < 6; i++) crown(p, 17, [0, 1.6 + i * 1.12, 0], [[0.72, 0.86, 0.86, 0.72, 0.52, 0.28][i], 0.85, [0.72, 0.86, 0.86, 0.72, 0.52, 0.28][i]], 0.46, '#7f9c68', '#2f4a30', rnd)
  return joined([trunk(0.14, 0.18, 1.2, '#6a5642'), solid(new THREE.IcosahedronGeometry(1, 2).scale(0.62, 3.1, 0.62).translate(0, 4.1, 0), '#263c25'), geometry(p)])
}

/** A clipped garden bush. */
function bush() {
  const p = part(), rnd = seeded(41), at: [number, number, number] = [0, 0.55, 0], r: [number, number, number] = [0.8, 0.62, 0.8]
  crown(p, 64, at, r, 0.3, '#b7cc62', '#4c6b2c', rnd)
  return joined([heart([1, 0.8, 1], at, '#41602a'), geometry(p)])
}

/** Reeds, as high as a person can reach. Each blade is one narrow triangle strip that bends over. */
function reeds() {
  const p = part(), rnd = seeded(43), low = new THREE.Color('#7c8f5c'), high = new THREE.Color('#a9ad7e'), a = new THREE.Vector3()
  for (let i = 0; i < 26; i++) {
    const turn = i * 2.4 + rnd(), d = 0.15 + Math.sqrt(rnd()) * 0.95, x = Math.cos(turn) * d, z = Math.sin(turn) * d, tall = 1.9 + rnd() * 1.5, lean = 0.25 + rnd() * 0.75, dir = rnd() * 6.3, w = 0.05 + rnd() * 0.035
    const cs = Math.cos(dir), sn = Math.sin(dir), side = [-sn * w, cs * w], at = (k: number) => [x + cs * lean * k * k, tall * (k - 0.12 * k * k), z + sn * lean * k * k]
    for (const [k0, k1] of [[0, 0.55], [0.55, 1]]) {
      const s = at(k0), e = at(k1), w0 = 1 - k0 * 0.3, w1 = k1 === 1 ? 0.1 : 1 - k1 * 0.3, q = [[s[0] - side[0] * w0, s[1], s[2] - side[1] * w0], [s[0] + side[0] * w0, s[1], s[2] + side[1] * w0], [e[0] + side[0] * w1, e[1], e[2] + side[1] * w1], [e[0] - side[0] * w1, e[1], e[2] - side[1] * w1]]
      for (const j of [0, 1, 2, 0, 2, 3]) { const c = low.clone().lerp(high, (j < 2 ? k0 : k1) * 0.9 + rnd() * 0.06); a.set(q[j][0] * 0.4, 0.85, q[j][2] * 0.4).normalize(); p.pos.push(...q[j]); p.nor.push(a.x, a.y, a.z); p.uv.push(...BARK); p.col.push(c.r, c.g, c.b) }
    }
  }
  return geometry(p)
}
/** Low grey-green shrubs of the dry hills. */
function scrub() {
  const p = part(), rnd = seeded(44)
  crown(p, 15, [0, 0.26, 0], [0.5, 0.36, 0.5], 0.27, '#dfcab0', '#9c8a74', rnd)
  return geometry(p)
}
/** A small tree with a round clipped crown, as on car parks. */
function ball() {
  const p = part(), rnd = seeded(45), at: [number, number, number] = [0, 3, 0], r: [number, number, number] = [1.15, 1.05, 1.15]
  crown(p, 80, at, r, 0.42, '#a9bd7e', '#5a7643', rnd)
  return joined([trunk(0.07, 0.1, 2.3, '#8a7a66', 7), heart([1.02, 0.92, 1.02], at, '#54733a'), geometry(p)])
}
/** A wild bush, wider than high. */
function wild() {
  const p = part(), rnd = seeded(46), blobs: [[number, number, number], [number, number, number], number][] = [[[0, 0.75, 0], [1.05, 0.85, 1.05], 22], [[0.75, 0.5, 0.35], [0.75, 0.6, 0.75], 11], [[-0.6, 0.55, -0.45], [0.8, 0.62, 0.8], 11]]
  for (const [at, r, n] of blobs) crown(p, n, at, r, 0.46, '#b4ab84', '#5f5e42', rnd)
  return joined([...blobs.slice(0, 1).map(([at, r]) => solid(new THREE.IcosahedronGeometry(1, 0).scale(r[0] * 0.75, r[1] * 0.75, r[2] * 0.75).translate(...at), '#3c4a2c')), geometry(p)])
}
/** Small plants are only drawn within this many metres. */
const REACH: Record<number, number> = { 5: 230, 6: 130, 8: 260 }

/** Streets keep one kind of tree, like in the real city. Returned per block, so unseen ones cost nothing. */
export function buildTrees(city: City): THREE.InstancedMesh[] {
  const kinds = [orange(), palm(), plane(), cypress(), bush(), reeds(), scrub(), ball(), wild()], cells = new Map<string, { kind: number; m: THREE.Matrix4; c: THREE.Color }[]>()
  const mat = new THREE.MeshLambertMaterial({ map: foliage(), vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.38, alphaToCoverage: true }), rnd = seeded(7)
  // Leaves are lit the same from both sides, and move in the wind: tall trees bend a little, every twig trembles on its own.
  mat.onBeforeCompile = s => {
    blow(s)
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${WIND_CODE}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { vec2 spot = instanceMatrix[3].xz, push = gust(spot);
        float leaf = step(0.1, uv.y), wide = length(position.xz), t = windTime + spot.x * 0.37 + spot.y * 0.53;
        vec3 bend = vec3(push.x, 0.0, push.y) * position.y * position.y * 0.0021;
        transformed += (vec4(bend, 0.0) * instanceMatrix).xyz / dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz);
        transformed += leaf * windForce * (0.4 + length(push)) * (0.012 + 0.02 * wide) * vec3(sin(t * 2.9 + position.y * 3.7 + position.x * 2.3), 1.3 * sin(t * 2.3 + position.x * 2.9 + position.z * 3.1), sin(t * 3.3 + position.y * 2.9 - position.z * 2.1)); }
      #endif`).replace('#include <project_vertex>', `#include <project_vertex>
      if (uv.x > 0.55 && uv.y > 0.53) { // an orange
        #ifdef USE_INSTANCING
        mvPosition.xy += (uv - 0.75) * 0.51 * length(instanceMatrix[0].xyz);
        #endif
        gl_Position = projectionMatrix * mvPosition;
      }`)
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
  }
  const spin = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
  const all = [...city.trees, ...city.outer.trees, ...city.groves, ...(city.palms ?? [])], palms = all.length - (city.palms?.length ?? 0), groves = palms - city.groves.length
  for (let i = 0; i < all.length; i += 2) {
    const x = all[i], z = all[i + 1], zone = seeded(Math.floor(x / 70) * 91 + Math.floor(z / 70) * 7)()
    let kind = zone < 0.36 ? 0 : zone < 0.62 ? 1 : 2
    if (rnd() < 0.05) kind = 3
    if (!city.sample && onSquares(x, z)) kind = 0
    if (i >= groves) kind = i >= palms ? 1 : 0
    const s = [0.95, 0.85, 0.9, 0.85][kind] + rnd() * 0.35, key = `${kind},${Math.floor(x / 200)},${Math.floor(z / 200)}`
    spin.setFromAxisAngle(up, rnd() * 6.3)
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), spin, new THREE.Vector3(s, s * (0.92 + rnd() * 0.16), s))
    const c = new THREE.Color().setScalar(0.88 + rnd() * 0.2), l = cells.get(key)
    if (l) l.push({ kind, m, c })
    else cells.set(key, [{ kind, m, c }])
  }
  const own = city.planted ?? [] // trees with a known kind and size
  for (let i = 0; i < own.length; i += 6) {
    const [x, z, kind, s, tall, y] = own.slice(i, i + 6), piece = REACH[kind] ? 100 : 200, key = `own${kind},${Math.floor(x / piece)},${Math.floor(z / piece)}`, l = cells.get(key) ?? []
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), spin.setFromAxisAngle(up, i * 1.7), new THREE.Vector3(s, s * tall, s)), c = new THREE.Color().setScalar(0.88 + ((i * 7) % 11) / 55)
    l.push({ kind, m, c })
    cells.set(key, l)
  }
  return [...cells.values()].map(list => {
    const mesh = new THREE.InstancedMesh(kinds[list[0].kind], mat, list.length)
    list.forEach((t, i) => { mesh.setMatrixAt(i, t.m); mesh.setColorAt(i, t.c) })
    mesh.castShadow = list[0].kind !== 6
    mesh.receiveShadow = true
    mesh.computeBoundingSphere()
    if (REACH[list[0].kind]) mesh.userData.reach = REACH[list[0].kind]
    return mesh
  })
}
