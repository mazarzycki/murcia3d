import * as THREE from 'three'
import { AVENUE_LAMPS, column, onAvenue } from './avenue'
import { LAMPS } from './embankment'
import { LAMPS as SEDA_LAMPS } from './seda'
import { maleconLamp } from './malecon'
import type { City } from './city'
import type { Collision } from './collision'
import { DRY } from './condomina'
import { gardenLamps, inGarden } from './floridablanca'
import { CATALINA_LAMPS } from './catalinasquare'
import { DIG_LAMPS } from './dig'
import { EULALIA_LAMPS } from './eulaliasquare'
import { FLORES_LAMPS } from './flowersquare'
import { noLamps } from './gardens'
import { GLORIETA_LAMPS, onGlorieta } from './glorieta'
import type { Sidewalks } from './sidewalks'
import type { Navigation } from './navigation'
import { Copies, join, tinted } from './shapes'
import { MUSEUM_LAMPS } from './mubam'
import { lantern, LANTERNS, onTraperia } from './lanterns'
import { furnished, jail } from './places'
import { JAIL_LAMPS } from './prison'
import { ringLamp, RING_LAMPS } from './redonda'
import { JUAN_LAMPS } from './sanjuan'
import { BRIDGE_LAMPS, bridgeLamp } from './puentes'
import { noPosts } from './squares'
import type { Vehicle } from './vehicle'

/** Soft round or long spot of light, drawn on the ground. */
function glow(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
}

/** How far a post stays away from the line where people walk. */
const BESIDE = 0.48
/** Where to try a lamp: metres along the street, and away from it. The closest places first. */
const PLACES = [0, -0.35, 0.35, 0.7, 1.1, 1.5, 1.9].flatMap(o => [0, 1.5, -1.5, 3, -3, 4.5, -4.5].map(a => [a, o])).sort(([a, o], [b, p]) => Math.abs(a) + 2 * Math.abs(o) - Math.abs(b) - 2 * Math.abs(p))

/** Street lamps along the streets and paths, plus the lights of the cars. */
export class Lights {
  readonly spots: [number, number, number, number][] = []
  private pools: THREE.MeshBasicMaterial
  private bulbs: THREE.MeshBasicMaterial
  /** The glow in the air around each lamp, always turned to the camera. */
  private on = { value: 0 }
  private halo = (at: THREE.Vector3, wide: number) => new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, uniforms: { on: this.on, lamp: { value: at }, wide: { value: wide } },
    vertexShader: 'uniform vec3 lamp; uniform float wide; varying vec2 at; varying float far; void main(){ at = position.xy * 2.0; vec4 p = viewMatrix * instanceMatrix * vec4(lamp, 1.0); far = -p.z; p.xy += position.xy * wide; p.z += 0.35; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float on; uniform vec3 lamp; uniform float wide; varying vec2 at; varying float far; void main(){ float d = length(at); if (d > 1.0) discard; float a = pow(1.0 - d, 2.6) * 0.42 + exp(-d * d * 60.0) * 0.35; gl_FragColor = vec4(vec3(1.0, 0.76, 0.42) * a * on * (1.0 - smoothstep(180.0, 420.0, far)), 1.0); }',
  })
  private pool = new THREE.Group()
  private front: Copies
  private one: Copies; private tail: Copies // scooters and motorcycles have one of each
  private back: Copies
  private beams: Copies
  private beam: THREE.MeshBasicMaterial
  /** The only real light: the headlights of the player's own car. */
  private head = new THREE.SpotLight('#fff1d0', 0, 52, 0.5, 1, 0.35)

  constructor(scene: THREE.Scene, city: City, world: Collision, net: Navigation, walks: Sidewalks) {
    const spots = this.spots // x, z, direction to the street, reach
    const grid = new Map<string, [number, number][]>()
    const add = (x: number, z: number, turn: number, reach: number) => {
      const cx = Math.floor(x / 18), cz = Math.floor(z / 18)
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (grid.get(`${cx + a},${cz + b}`)?.some(q => Math.hypot(q[0] - x, q[1] - z) < 17)) return
      if (!world.isFree(x, z, 0.3) || world.onBridge(x, z) || (!city.sample && (noPosts(x, z) || noLamps(x, z) || inGarden(x, z) || onGlorieta(x, z) || furnished(x, z) || onTraperia(x, z) || onAvenue(x, z)))) return
      const key = `${cx},${cz}`, l = grid.get(key)
      if (l) l.push([x, z])
      else grid.set(key, [[x, z]])
      spots.push([x, z, turn, reach])
    }
    for (const cars of [1, 0]) for (const r of city.roads) {
      if (r.c !== cars) continue
      let side = 1, next = 9
      for (let i = 0; i + 3 < r.p.length; i += 2) {
        const [ax, az, bx, bz] = r.p.slice(i, i + 4), len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len
        for (; next < len; next += cars ? 26 : 30) {
          const o = (r.w / 2 + (cars ? 0.75 : 0.35)) * side
          // If that side is another street or a wall, try the opposite kerb.
          for (const s of [o, -o]) {
            const at = (along: number, out: number): [number, number] => { const o = s + out * Math.sign(s); return [ax + dx * (next + along) - dz * o, az + dz * (next + along) + dx * o] }
            const [x0, z0] = at(0, 0)
            if (net.onStreet(x0, z0) || !world.isFree(x0, z0, 0.3)) continue
            // Not where people walk: a little further along the street, closer to the kerb, or on the other side of the path.
            const [x, z] = PLACES.map(([a, o]) => at(a, o)).find(([x, z]) => !walks.near(x, z, BESIDE) && !city.signs?.atDoor(x, z, 0.1) && !city.signs?.inEntrance(x, z, 0.4, 6) && !net.onStreet(x, z) && world.isFree(x, z, 0.2)) ?? [x0, z0]
            add(x, z, Math.atan2(dz * Math.sign(s), -dx * Math.sign(s)), cars ? Math.min(1.5, r.w / 6) : 0.4)
            break
          }
          side = -side
        }
        next -= len
      }
    }
    if (!city.sample) for (const [x, z] of [...gardenLamps(city), ...GLORIETA_LAMPS, ...DIG_LAMPS]) if (world.isFree(x, z, 0.2)) spots.push([x, z, 0, 0])
    const acorns: typeof spots = [] // black posts with a glass like an acorn, around Plaza de las Flores
    if (!city.sample) for (const [x, z] of [...FLORES_LAMPS, ...CATALINA_LAMPS, ...EULALIA_LAMPS, ...JUAN_LAMPS]) if (world.isFree(x, z, 0.2) && !net.onRoad(x, z, 0.3)) { const s: (typeof spots)[0] = [x, z, 0, 0]; spots.push(s); acorns.push(s) }
    const iron = '#23312d'
    const post = join([tinted(new THREE.CylinderGeometry(0.045, 0.07, 4.2, 7).translate(0, 2.1, 0), iron), tinted(new THREE.CylinderGeometry(0.13, 0.17, 0.6, 8).translate(0, 0.3, 0), iron),
      tinted(new THREE.CylinderGeometry(0.03, 0.2, 0.2, 6).translate(0, 4.92, 0), iron), tinted(new THREE.CylinderGeometry(0.05, 0.12, 0.12, 6).translate(0, 4.24, 0), iron)])
    const bulb = tinted(new THREE.CylinderGeometry(0.19, 0.11, 0.54, 6).translate(0, 4.56, 0))
    this.bulbs = new THREE.MeshBasicMaterial({ color: '#dfe6e2', toneMapped: false })
    this.pools = glow(128, 128, g => {
      const f = g.createRadialGradient(64, 64, 2, 64, 64, 63)
      f.addColorStop(0, 'rgba(255,196,110,.95)'); f.addColorStop(0.35, 'rgba(255,176,90,.42)'); f.addColorStop(1, 'rgba(255,160,70,0)')
      g.fillStyle = f
      g.fillRect(0, 0, 128, 128)
    })
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true })
    const stand = (list: typeof spots, post: THREE.BufferGeometry, bulb: THREE.BufferGeometry, lamp: THREE.Vector3, wide: number, glow_: number, turned: boolean, lift = 0) => {
      const iris = new THREE.PlaneGeometry(wide, wide).rotateX(-Math.PI / 2), halos = this.halo(lamp, glow_)
      const tiles = new Map<string, typeof spots>()
      for (const s of list) { const k = `${Math.floor(s[0] / 200)},${Math.floor(s[1] / 200)}`, l = tiles.get(k); if (l) l.push(s); else tiles.set(k, [s]) }
      for (const l of tiles.values()) {
        const m = new THREE.Matrix4(), make = (geo: THREE.BufferGeometry, mt: THREE.Material, to: THREE.Object3D, ground = false) => {
          const mesh = new THREE.InstancedMesh(geo, mt, l.length)
          l.forEach(([x, z, a, reach], i) => mesh.setMatrixAt(i, ground && reach < 0 ? m.makeScale(0, 0, 0) : ground ? m.makeTranslation(x + Math.sin(a) * reach, 0.05 + lift, z + Math.cos(a) * reach) : turned ? m.makeRotationY(a).setPosition(x, lift, z) : m.makeTranslation(x, lift, z)))
          mesh.computeBoundingSphere()
          to.add(mesh)
          return mesh
        }
        make(post, mat, scene).castShadow = true
        const glass = make(bulb, this.bulbs, scene), spot = make(iris, this.pools, this.pool, true), air = make(new THREE.PlaneGeometry(1, 1), halos, this.pool)
        spot.renderOrder = 1; air.renderOrder = 3
        l.forEach(([x, z], i) => this.posts.push({ x, z, i, glass, light: [spot, air], off: null }))
      }
    }
    const ring = city.sample ? [] : spots.filter(([x, z]) => Math.hypot(x + 198.2, z + 937.6) < 108) // the pavement around Plaza Circular
    if (!city.sample) for (const [x, z, a] of RING_LAMPS) if (world.isFree(x, z, 0.2) && !net.onRoad(x, z, 0.3)) { const s: (typeof spots)[0] = [x, z, a, 1.7]; spots.push(s); ring.push(s) }
    if (ring.length) { const [mast, glass, at] = ringLamp(); stand(ring, mast, glass, at, 21, 4, true) }
    stand(spots.filter(s => s[1] >= DRY && !acorns.includes(s) && !ring.includes(s)), post, bulb, new THREE.Vector3(0, 4.56, 0), 15, 3.4, false)
    if (acorns.length) {
      const C = '#24272a', turned = (p: [number, number][], c?: string, n = 12) => tinted(new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n), c)
      stand(acorns, join([turned([[0.24, 0], [0.24, 0.14], [0.19, 0.2], [0.19, 0.3], [0.13, 0.36], [0.115, 1.02], [0.14, 1.06], [0.14, 1.12], [0.08, 1.18], [0.052, 3.86], [0.09, 3.9], [0.07, 3.98], [0.15, 4.1], [0.15, 4.14]], C), turned([[0.225, 4.56], [0.2, 4.64], [0.11, 4.72], [0.04, 4.76], [0.055, 4.82], [0, 4.9]], C)]), turned([[0.13, 4.12], [0.2, 4.2], [0.235, 4.32], [0.24, 4.44], [0.215, 4.57]]), new THREE.Vector3(0, 4.36, 0), 15, 3.4, false)
    }
    if (!city.sample) { const [post, glass] = bridgeLamp(); stand(BRIDGE_LAMPS.map(([x, z]): typeof spots[0] => [x, z, 0.28, 0]), post, glass, new THREE.Vector3(0, 4.05, 0), 13, 3.6, true) }
    if (!city.sample) for (const { list, lift } of [...LAMPS, { list: SEDA_LAMPS, lift: 0 }]) { const [post, glass, at] = maleconLamp(); stand(list.map(([x, z, a]): typeof spots[0] => [x, z, a, 0]), post, glass, at, 14, 3.6, true, lift) }
    // The street is narrow: only the lanterns of the west side draw their light on the ground.
    if (!city.sample) for (const [list, y, flowers] of LANTERNS) { const [iron, glass, at] = lantern(y, flowers); stand(list.map(([x, z, a]): typeof spots[0] => [x, z, a, Math.sin(a) > 0 ? 3.1 : -1]), iron, glass, at, 9.5, 2.6, true) }
    // Coloured columns between the planes: every second one draws its light on the ground.
    if (!city.sample) for (const { list, tall, colour } of AVENUE_LAMPS) { const [post, glass, at] = column(tall, colour), l = list.filter(([x, z]) => world.isFree(x, z, 0.12)); if (l.length) stand(l.map(([x, z], i): typeof spots[0] => [x, z, 0, i % 2 ? 0 : -1]), post, glass, at, tall ? 17 : 13, 3, false); for (const [x, z] of l) world.addPost(x, z, 0.12) }
    if (!city.sample) { // dark steel posts with a glass on top, around the old prison and in the courtyard of the museum
      const steel = '#39434a', list = JAIL_LAMPS.map(([u, v]) => jail(u, v)).concat(MUSEUM_LAMPS).filter(([x, z]) => world.isFree(x, z, 0.15) && !net.onRoad(x, z, 0.3)).map(([x, z]): typeof spots[0] => [x, z, 0, 0])
      stand(list, join([tinted(new THREE.CylinderGeometry(0.09, 0.11, 6.3, 10).translate(0, 3.15, 0), steel), tinted(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 10).translate(0, 6.98, 0), steel)]), tinted(new THREE.CylinderGeometry(0.075, 0.075, 0.62, 10).translate(0, 6.62, 0)), new THREE.Vector3(0, 6.62, 0), 17, 3.4, false)
    }
    // The avenues and car parks in the north have tall grey ones, on the car parks with two arms.
    const grey = '#9aa0a3', arm = [tinted(new THREE.CylinderGeometry(0.045, 0.06, 1.9, 6).rotateX(Math.PI / 2 - 0.16).translate(0, 8.75, 0.95), grey), tinted(new THREE.BoxGeometry(0.3, 0.12, 0.72).rotateX(-0.1).translate(0, 8.92, 2.05), grey)]
    const mast = join([tinted(new THREE.CylinderGeometry(0.07, 0.13, 8.7, 8).translate(0, 4.35, 0), grey), tinted(new THREE.CylinderGeometry(0.16, 0.2, 0.9, 8).translate(0, 0.45, 0), grey), ...arm])
    const tall = spots.filter(s => s[1] < DRY).map((s): typeof s => [s[0], s[1], s[2], 2.4]), more = city.masts ?? []
    for (let i = 0; i < more.length; i += 3) for (const back of [0, Math.PI]) tall.push([more[i], more[i + 1], more[i + 2] + back, 2.6])
    if (tall.length) stand(tall, mast, tinted(new THREE.BoxGeometry(0.24, 0.05, 0.6).rotateX(-0.1).translate(0, 8.84, 2.05)), new THREE.Vector3(0, 8.8, 2.05), 24, 4.6, true)
    scene.add(this.pool)
    for (const [x, z] of spots) world.addPost(x, z, 0.1)

    this.beam = glow(64, 128, g => {
      for (const x of [22, 42]) {
        const f = g.createRadialGradient(x, 118, 2, x, 70, 60)
        f.addColorStop(0, 'rgba(255,240,205,.8)'); f.addColorStop(0.5, 'rgba(255,232,190,.25)'); f.addColorStop(1, 'rgba(255,232,190,0)')
        g.fillStyle = f
        g.fillRect(0, 0, 64, 128)
      }
    })
    const lens = (w: number, h: number) => join([-0.6, 0.6].map(x => tinted(new THREE.SphereGeometry(0.5, 12, 8).scale(w, h, 0.05).translate(x, 0, -0.02))))
    this.front = new Copies(scene, lens(0.2, 0.13), new THREE.MeshBasicMaterial({ color: '#fff6dc', toneMapped: false }), 90, false)
    this.back = new Copies(scene, lens(0.4, 0.13), new THREE.MeshBasicMaterial({ color: '#ff2a1c', toneMapped: false }), 90, false)
    this.one = new Copies(scene, new THREE.SphereGeometry(0.075, 10, 8).scale(1, 1, 0.5), this.front.mesh.material as THREE.Material, 90, false)
    this.tail = new Copies(scene, new THREE.SphereGeometry(0.06, 10, 8).scale(1.4, 0.6, 0.4), this.back.mesh.material as THREE.Material, 90, false)
    this.beams = new Copies(scene, new THREE.PlaneGeometry(7, 14).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0.07, 9), this.beam, 90, false)
    this.beams.mesh.renderOrder = 1
    scene.add(this.head, this.head.target)
  }

  private posts: { x: number; z: number; i: number; glass: THREE.InstancedMesh; light: THREE.InstancedMesh[]; off: THREE.Matrix4[] | null }[] = []
  private out = 0
  /** Switches off the lamps for which this is true, and the others on again. null: all are on. */
  dim(dark: ((p: { x: number; z: number }) => boolean) | null, near: { x: number; z: number }) {
    if (!dark && !this.out) return
    const none = new THREE.Matrix4().makeScale(0, 0, 0), grey = new THREE.Color(0.1, 0.11, 0.14), white = new THREE.Color(1, 1, 1)
    for (const p of this.posts) {
      if (!p.off && (!dark || Math.abs(p.x - near.x) > 260 || Math.abs(p.z - near.z) > 260)) continue
      const off = !!dark?.(p)
      if (off === !!p.off) continue
      if (off) { p.off = p.light.map(m => { const old = new THREE.Matrix4(); m.getMatrixAt(p.i, old); m.setMatrixAt(p.i, none); return old }); this.out++ }
      else { p.light.forEach((m, k) => m.setMatrixAt(p.i, p.off![k])); p.off = null; this.out-- }
      if (!p.glass.instanceColor) for (let i = 0; i < p.glass.count; i++) p.glass.setColorAt(i, white)
      p.glass.setColorAt(p.i, off ? grey : white)
      p.glass.instanceColor!.needsUpdate = true
      for (const m of p.light) m.instanceMatrix.needsUpdate = true
    }
  }

  draw(night: number, cars: Vehicle[], own: Vehicle | null, eye: THREE.Vector3, lens: (c: Vehicle) => [number, number, number]) { // the lens says where the lamps sit
    const on = Math.max(0, Math.min(1, (night - 0.3) * 2.5))
    this.pool.visible = on > 0
    this.pools.opacity = on * 0.78
    this.on.value = on
    this.beam.opacity = on * 0.5
    this.bulbs.color.set('#dfe6e2').lerp(new THREE.Color('#ffd58c'), on)
    const all = [this.front, this.back, this.beams, this.one, this.tail], m = new THREE.Matrix4(), l = new THREE.Matrix4()
    all.forEach(c => c.begin())
    if (on > 0) for (const c of cars) {
      if (c.y < -1 || Math.hypot(c.x - eye.x, c.z - eye.z) > 200 || (Math.abs(c.speed) < 0.2 && !c.lit && c !== own)) continue
      const [nose, high, tail] = lens(c)
      m.makeRotationY(c.heading).setPosition(c.x, c.y, c.z)
      if (c.bike) {
        this.one.add(l.makeTranslation(0, high, nose).premultiply(m))
        this.tail.add(l.makeTranslation(0, tail, -c.long + 0.02).premultiply(m))
      } else {
        this.front.add(l.makeTranslation(0, high, nose).premultiply(m))
        this.back.add(l.makeTranslation(0, tail, -nose).premultiply(m))
      }
      if (c.y === 0 && c !== own) this.beams.add(m) // the own car has a real light
    }
    all.forEach(c => c.end())
    this.head.intensity = own && own.y > -1 ? on * 20 : 0
    if (own) {
      const sx = Math.sin(own.heading), sz = Math.cos(own.heading)
      this.head.position.set(own.x + sx * 1.9, own.y + 1.1, own.z + sz * 1.9)
      this.head.target.position.set(own.x + sx * 20, own.y + 0.2, own.z + sz * 20)
    }
  }
}
