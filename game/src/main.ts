import * as THREE from 'three'
import { BigMap, type Goal } from './bigmap'
import { loadCity, seeded, type City } from './city'
import { buildCity } from './cityMesh'
import { Collision, RIVER, STREET, WATER_Y } from './collision'
import { Input } from './input'
import { Minimap, streetAt } from './minimap'
import { CarFleet, KINDS, TAXI } from './carModels'
import { keepOut, Pedestrians } from './pedestrians'
import { Crowd, HERO } from './people'
import { sky, SUN } from './sky'
import { Traffic } from './traffic'
import { Navigation, type Route } from './navigation'
import { Sound, surfaceAt, surroundings } from './sound'
import { Splash } from './splash'
import { IDLE, Vehicle } from './vehicle'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const STEP = 1 / 60, SAVE = 'murcia-open-world', PARKED = 130
/** Height of the feet when floating upright, with the head above water. */
const AFLOAT = WATER_Y - 1.32
const PAINT = [0xc8372d, 0xf4f3ef, 0x2f5d8a, 0xf4f3ef, 0x3b3f45, 0xa7adb2, 0xe0a526, 0x1f2124, 0x7f1d24, 0xd8d2c2, 0x3f6b5a]
const QUALITY = {
  high: { ratio: 2.5, shadow: 2048, traffic: 34, people: 90, detail: 90 },
  low: { ratio: 1.3, shadow: 0, traffic: 16, people: 30, detail: 0 },
}

async function start() {
  const city = await loadCity()
  const world = new Collision(city)
  const view = $<HTMLCanvasElement>('view')
  const renderer = new THREE.WebGLRenderer({ canvas: view, antialias: true, powerPreference: 'high-performance' })
  const scene = new THREE.Scene()
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 0.98
  renderer.shadowMap.type = THREE.PCFShadowMap
  const heaven = sky(renderer)
  scene.fog = new THREE.Fog('#d3dcd8', 170, 640)
  scene.add(heaven.dome, new THREE.HemisphereLight('#dfeaf5', '#cdb596', 2.7))
  const sun = new THREE.DirectionalLight('#ffecca', 2.5)
  sun.shadow.camera.left = sun.shadow.camera.bottom = -72
  sun.shadow.camera.right = sun.shadow.camera.top = 72
  sun.shadow.camera.near = 20
  sun.shadow.camera.far = 420
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.06
  const scenery = buildCity(city, heaven.reflections)
  scene.add(sun, sun.target, scenery.group)
  const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 700)

  // ---- state
  const player = { x: city.spawn[0], y: 0, z: city.spawn[1], heading: city.spawn[2], pace: 0, stride: 0, vy: 0, flat: 0, down: 0, look: HERO }
  let driving: Vehicle | null = null
  let yaw = player.heading, pitch = -0.2, lookIdle = 9, running = false
  const cars = parkCars(city, world)
  const fleet = new CarFleet(scene, heaven.reflections), crowd = new Crowd(scene, 100)
  const splash = new Splash(scene)
  const roads = new Navigation(city), dice = seeded(Date.now() & 0xffff)
  const traffic = new Traffic(roads, world, cars, dice, () => {
    const kind = dice() < 0.12 ? TAXI : Math.floor(dice() * TAXI)
    return { kind, colour: kind === TAXI ? 0xf4f3ef : PAINT[Math.floor(dice() * PAINT.length)] }
  })
  const walkers = new Pedestrians(roads, world, dice, 0)
  /** True if the player cannot see this spot, so things may appear there. */
  const hidden = (x: number, z: number) => {
    const dx = x - camera.position.x, dz = z - camera.position.z, ahead = dx * Math.sin(yaw) + dz * Math.cos(yaw)
    return ahead < 0.35 * Math.hypot(dx, dz) || world.clear(camera.position, { x, z }, 2.5) < 1
  }
  let goal: Goal | null = null, route: Route | null = null, notice = '', noticeTime = 0
  restore()

  // ---- interface
  const map = new Minimap($<HTMLCanvasElement>('map'), city)
  const input = new Input(view, $('stick'), { gas: $('gas'), brake: $('brake'), run: $('run'), use: $('use'), horn: $('horn') })
  input.onUse = use
  input.onPause = () => (big.open ? closeMap() : running ? pause() : play())
  const big = new BigMap($('bigmap'), $<HTMLCanvasElement>('bigview'), city, map)
  big.onPick = g => { goal = g.name ? g : { ...g, name: streetAt(city, g.x, g.z) || 'Chosen point' }; plan(); shareMap() }
  input.onMap = () => (big.open ? closeMap() : running && openMap())
  $('map').onclick = $('openmap').onclick = openMap
  $('closemap').onclick = closeMap
  $('zoomin').onclick = () => big.step(1.5)
  $('zoomout').onclick = () => big.step(1 / 1.5)
  $('cleargoal').onclick = () => { goal = route = null; shareMap(); big.draw() }
  $('play').onclick = play
  $('pause').onclick = pause
  $('reset').onclick = () => {
    driving = null
    ;[player.x, player.z, player.heading] = city.spawn
    yaw = player.heading
    player.y = player.vy = player.pace = 0
    play()
  }
  $('credits').textContent = city.attribution.join(' · ')
  $('note').textContent = city.sample
    ? 'Test city with invented streets. The real centre of Murcia replaces it when the map data is built.'
    : 'The real streets of central Murcia. Walk around, take a car and drive.'
  $<HTMLButtonElement>('play').disabled = false

  function openMap() {
    running = false
    hear(false)
    $('hud').hidden = true
    plan()
    shareMap()
    big.show()
  }
  function closeMap() {
    big.hide()
    play()
  }
  /** Hands the current position and route to the full map. */
  function shareMap() {
    big.state = { me: driving ?? player, cars, goal, route }
    $('cleargoal').hidden = !goal
    $('picked').textContent = goal
      ? `${goal.name}: ${route ? metres(route.metres) : 'no route found'}${driving ? ' by car' : ' on foot'}`
      : 'Tap a place to get a route'
  }
  function plan() {
    if (!goal) return
    const at = driving ?? player
    route = roads.route(at, goal, !!driving) ?? roads.route(at, goal, false)
    if (Math.hypot(at.x - goal.x, at.z - goal.z) < 15 || (route && route.metres < 15)) {
      notice = `You have arrived: ${goal.name}`
      sound?.arrive()
      noticeTime = 5
      goal = route = null
    }
  }

  // ---- sound
  let audio: AudioContext | null = null, sound: Sound | null = null, soundOn = true, place = { river: 999, green: 0 }, placeWait = 0, hush = 0
  try { soundOn = localStorage.getItem(`${SAVE}-sound`) !== 'off' } catch { /* on */ }
  /** Browsers only allow sound after a tap, so this is called from buttons. */
  function hear(on: boolean) {
    clearTimeout(hush)
    if (on && soundOn) {
      try {
        audio ??= new AudioContext({ latencyHint: 'interactive' })
        sound ??= new Sound(audio, city)
        void audio.resume()
        sound.volume(0.9)
      } catch { sound = null /* no audio on this device: play silently */ }
    } else if (audio && sound) {
      sound.volume(0)
      hush = window.setTimeout(() => void audio?.suspend(), 350)
    }
  }
  const showSound = () => { $('sound').textContent = `Sound: ${soundOn ? 'on' : 'off'}` }
  showSound()
  $('sound').onclick = () => {
    soundOn = !soundOn
    showSound()
    if (!soundOn) hear(false)
    try { localStorage.setItem(`${SAVE}-sound`, soundOn ? 'on' : 'off') } catch { /* not remembered */ }
  }
  traffic.onHonk = c => sound?.horn(c, 0.3 + dice() * 0.3, 0.86 + ((c.colour * 7) % 9) * 0.035)
  walkers.onFall = p => sound?.thud(p)
  input.onHorn = () => {
    if (!running || !driving) return
    sound?.horn(null)
    walkers.honk(driving)
  }
  function listen(dt: number) {
    if (!sound) return
    const at = driving ?? player
    if ((placeWait -= dt) < 0) { placeWait = 0.4; place = surroundings(city, at.x, at.z) }
    for (const c of cars) { if (c.impact > 1.2 && c.x < 1e5) sound.crash(c, c.impact); c.impact = 0 }
    sound.update({
      x: at.x, z: at.z, yaw, ...place,
      car: driving && driving.y > -1 ? { speed: driving.speed, throttle: input.gas ? 1 : 0, slip: driving.slip } : null,
      traffic: cars.filter(c => c !== driving && Math.abs(c.speed) > 0.3 || traffic.has(c)).map(c => ({ id: c, x: c.x, z: c.z, speed: c.speed })),
      people: walkers.list.filter(p => Math.abs(p.x - at.x) < 28 && Math.abs(p.z - at.z) < 28).length,
    }, dt)
  }

  // ---- quality
  let quality: keyof typeof QUALITY = 'high'
  function setQuality(q: keyof typeof QUALITY) {
    quality = q
    const s = QUALITY[q]
    ratio = Math.min(devicePixelRatio, s.ratio)
    const shadows = s.shadow > 0
    if (renderer.shadowMap.enabled !== shadows) scene.traverse(o => { if (o instanceof THREE.Mesh) for (const m of [o.material].flat()) m.needsUpdate = true })
    renderer.shadowMap.enabled = sun.castShadow = shadows
    if (shadows) sun.shadow.mapSize.set(s.shadow, s.shadow)
    traffic.resize(s.traffic)
    walkers.resize(s.people)
    $('quality').textContent = `Graphics: ${q}`
    resize()
  }
  $('quality').onclick = () => {
    setQuality(quality === 'high' ? 'low' : 'high')
    try { localStorage.setItem(`${SAVE}-quality`, quality) } catch { /* not remembered */ }
  }

  function play() {
    running = true
    hear(true)
    $('menu').hidden = true
    $('hud').hidden = false
    view.focus()
  }
  function pause() {
    running = false
    hear(false)
    save()
    $('menu').hidden = false
    $('hud').hidden = true
    $('play').textContent = 'Continue'
    $('reset').hidden = false
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && running) pause() })
  setInterval(() => running && save(), 15000)

  function save() {
    try {
      if (player.y < 0 || (driving && driving.y < 0)) return // keep the last save on dry land
      const at = driving ?? player
      localStorage.setItem(SAVE, JSON.stringify({ v: 1, sample: city.sample, x: at.x, z: at.z, heading: at.heading, driving: !!driving }))
    } catch { /* private browsing: play without saving */ }
  }
  function restore() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE) ?? 'null')
      if (s?.v !== 1 || s.sample !== city.sample || ![s.x, s.z, s.heading].every(Number.isFinite)) return
      if (!world.isFree(s.x, s.z, 0.4)) return
      player.x = s.x; player.z = s.z; player.heading = yaw = s.heading
      if (s.driving) {
        const c = cars[0]
        c.x = s.x; c.z = s.z; c.heading = s.heading
        driving = c
      }
    } catch { /* unreadable save: start fresh */ }
  }

  function nearestCar() {
    let best: Vehicle | null = null, reach = 3.4
    for (const c of cars) {
      const d = Math.hypot(c.x - player.x, c.z - player.z)
      if (d < reach && c.y === 0 && Math.abs(c.speed) < 3) { reach = d; best = c }
    }
    return best
  }
  function use() {
    if (!running) return
    if (player.y < 0) {
      const p = player.y < WATER_Y ? world.climbSpot(player) : null
      if (p) { player.x = p.x; player.z = p.z; player.y = player.vy = player.pace = 0 }
      return
    }
    if (driving) {
      if (Math.abs(driving.speed) > 4) return
      const p = driving.exitSpot(world)
      if (!p) return
      player.x = p.x; player.z = p.z; player.heading = driving.heading
      driving = null
      sound?.door()
    } else {
      driving = nearestCar()
      if (driving) sound?.door()
      if (driving && traffic.has(driving)) {
        traffic.release(driving)
        traffic.resize(QUALITY[quality].traffic)
        say('Thanks for the lift!')
      }
    }
  }

  // ---- one fixed step
  function step() {
    if (driving) {
      const throttle = (input.gas ? 1 : 0) - (input.brake ? 1 : 0)
      const before = driving.y
      driving.step(STEP, { throttle, steer: input.moveX, handbrake: input.handbrake }, world)
      if (before > WATER_Y && driving.y <= WATER_Y) { splash.at(driving.x, driving.z, 1.8); sound?.splash(driving, 1.8) }
      if (driving.wet > 0.7) { // the driver floats out of the sinking car
        Object.assign(player, { x: driving.x, z: driving.z, y: AFLOAT, vy: 0, pace: 0, heading: driving.heading })
        world.push(player, 0.35, RIVER)
        driving = null
        say('Your car is sinking! Swim to the bank.')
      }
    } else {
      const size = Math.min(1, Math.hypot(input.moveX, input.moveY))
      const inRiver = player.y < 0 || world.overWater(player.x, player.z), swims = player.y <= AFLOAT + 0.05
      const target = size > 0.12 ? size * (swims ? (input.run ? 3.4 : 2) : input.run ? 7.2 : 3) : 0
      player.pace += (target - player.pace) * (swims ? 0.05 : inRiver ? 0.01 : 0.18)
      if (inRiver && !swims) {
        const before = player.y
        player.vy -= 20 * STEP
        player.y = Math.max(AFLOAT, player.y + player.vy * STEP)
        if (before > WATER_Y && player.y <= WATER_Y) { splash.at(player.x, player.z, 1); sound?.splash(player, 1); say('Swim to a bank to climb out') }
      }
      const flat = swims && target ? 1 : 0
      player.flat += (flat - player.flat) * 0.07
      if (target) {
        const fx = Math.sin(yaw), fz = Math.cos(yaw)
        const dx = fx * input.moveY - fz * input.moveX, dz = fz * input.moveY + fx * input.moveX
        player.heading = turnTo(player.heading, Math.atan2(dx, dz), 0.2)
      }
      player.x += Math.sin(player.heading) * player.pace * STEP
      player.z += Math.cos(player.heading) * player.pace * STEP
      if (player.y === 0) for (const c of cars) keepOut(player, c)
      world.push(player, 0.35, player.y < -0.6 ? RIVER : STREET)
      const beat = Math.floor((player.stride + 1.2) / Math.PI)
      player.stride += player.pace * STEP * 2.3 + (swims ? 0.02 : 0)
      if (Math.floor((player.stride + 1.2) / Math.PI) !== beat && player.pace > 0.6 && (swims || !inRiver))
        sound?.step(swims ? 'water' : surfaceAt(city, player.x, player.z), player.pace)
    }
    const me = driving ?? player
    traffic.step(STEP, me, driving ? walkers.list : [...walkers.list, player], hidden)
    walkers.step(STEP, me, !driving && player.y === 0, cars, hidden)
    const led = new Set(traffic.pilots.map(p => p.car))
    for (const c of cars) if (c !== driving && c.moving && !led.has(c)) {
      c.step(STEP, IDLE, world)
      if (c.wet > 9) c.recover()
    }
    for (let i = 0; i < cars.length; i++) {
      if ((cars[i] !== driving && !cars[i].moving) || cars[i].x > 1e5) continue
      for (let j = 0; j < cars.length; j++) if (i !== j) cars[i].bump(cars[j])
    }
  }
  // ---- drawing
  let now = performance.now()
  let dist = 6, ground = 0
  function moveCamera(dt: number) {
    const t = driving ?? player
    yaw -= input.lookX * 0.006
    pitch = Math.max(-0.75, Math.min(1.1, pitch + input.lookY * 0.004))
    lookIdle = input.lookX || input.lookY || input.looking ? 0 : lookIdle + dt
    input.lookX = input.lookY = 0
    if (driving && lookIdle > 1.2 && Math.abs(driving.speed) > 1.5) {
      yaw = turnTo(yaw, driving.heading + (driving.speed < -1.5 ? Math.PI : 0), 1 - Math.exp(-3.2 * dt))
      pitch += (0.24 - pitch) * (1 - Math.exp(-2 * dt))
    }
    const fast = driving ? Math.min(1, Math.abs(driving.speed) / 36) : 0
    const want = driving ? 6.6 + fast * 2.2 : 4.6
    // Follows falls smoothly and stays just above the water while swimming.
    ground += ((driving ? driving.y : player.y < 0 ? player.y + 0.75 : 0) - ground) * (1 - Math.exp(-9 * dt))
    const eye = (driving ? 1.5 : 1.55) + ground, low = ground < -1 ? WATER_Y + 0.4 : 0.5
    // Below the horizon the camera stays put and tilts up instead, to see towers and facades.
    const tilt = Math.max(-0.04, pitch), up = tilt - pitch
    const back = Math.cos(tilt) * want
    const end = { x: t.x - Math.sin(yaw) * back, z: t.z - Math.cos(yaw) * back }
    const room = world.clear(t, end, eye + Math.sin(tilt) * want, ground < -1 ? RIVER : STREET)
    const allowed = room < 1 ? Math.max(0.7, want * room - 0.45) : want
    dist = allowed < dist ? allowed : dist + (allowed - dist) * (1 - Math.exp(-4 * dt))
    camera.position.set(
      t.x - Math.sin(yaw) * Math.cos(tilt) * dist,
      Math.max(low, eye + Math.sin(tilt) * dist + (driving ? Math.max(0, 3.4 - dist) * 0.55 : 0)),
      t.z - Math.cos(yaw) * Math.cos(tilt) * dist)
    camera.lookAt(t.x, eye + Math.tan(up) * dist, t.z)
    camera.fov = (camera.aspect < 1 ? 74 : 60) + fast * 12
    camera.updateProjectionMatrix()
  }
  const figures: typeof player[] = []
  function draw(dt: number) {
    const at = driving ?? player, eye = camera.position
    heaven.dome.position.set(eye.x, 0, eye.z)
    // The shadow area follows a point ahead of the player, in whole texels so edges do not crawl.
    if (sun.castShadow) {
      const texel = 144 / sun.shadow.mapSize.x, ahead = 34
      const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN).normalize(), up = new THREE.Vector3().crossVectors(SUN, right)
      const p = new THREE.Vector3(at.x + Math.sin(yaw) * ahead, 0, at.z + Math.cos(yaw) * ahead)
      const u = Math.round(p.dot(right) / texel) * texel, v = Math.round(p.dot(up) / texel) * texel
      sun.target.position.copy(right.multiplyScalar(u)).addScaledVector(up, v).addScaledVector(SUN, p.dot(SUN))
      sun.position.copy(sun.target.position).addScaledVector(SUN, 230)
    } else {
      sun.target.position.set(at.x, 0, at.z)
      sun.position.copy(sun.target.position).addScaledVector(SUN, 230)
    }
    const reach = QUALITY[quality].detail
    for (const n of scenery.near) n.mesh.visible = Math.abs(n.x - eye.x) < reach + 50 && Math.abs(n.z - eye.z) < reach + 50
    fleet.draw(cars, eye, dt)
    const sway = player.y <= AFLOAT + 0.05 ? Math.sin(now / 500) * 0.05 : 0
    figures.length = 0
    if (!driving) figures.push({ ...player, y: player.y + sway })
    crowd.draw([...figures, ...walkers.list], eye)
    splash.update(dt)
    renderer.render(scene, camera)
  }
  function say(text: string) { notice = text; noticeTime = 4 }
  function metres(m: number) { return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km` }
  let hudWait = 0, planWait = 0
  function hud(dt: number) {
    noticeTime -= dt
    if ((planWait -= dt) < 0) { planWait = 1; plan() }
    if ((hudWait -= dt) > 0) return
    hudWait = 0.08
    const at = driving ?? player
    map.draw(at.x, at.z, yaw, at.heading, cars, goal, route)
    $('street').textContent = at.y < 0 ? 'Río Segura' : streetAt(city, at.x, at.z)
    $('goal').textContent = noticeTime > 0 ? notice : goal && route ? `${goal.name}, ${metres(route.metres)}` : ''
    $('speed').hidden = $('gas').hidden = $('brake').hidden = $('horn').hidden = !driving
    $('run').hidden = !!driving
    if (driving) $('speed').firstElementChild!.textContent = String(Math.round(Math.abs(driving.speed) * 3.6))
    const wading = player.y < 0 && !driving
    const show = wading ? !!world.climbSpot(player) : driving ? Math.abs(driving.speed) <= 4 && driving.y === 0 : !!nearestCar()
    $('use').hidden = !show
    $('use').textContent = wading ? 'Climb out' : driving ? 'Get out' : 'Get in'
  }

  let ratio = 1
  function resize() {
    renderer.setPixelRatio(ratio)
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
  }
  addEventListener('resize', resize)
  let kept: string | null = null
  try { kept = localStorage.getItem(`${SAVE}-quality`) } catch { /* use the default */ }
  const memory = (navigator as { deviceMemory?: number }).deviceMemory ?? 8
  setQuality(kept === 'low' || kept === 'high' ? kept : memory < 6 ? 'low' : 'high')

  let last = now, debt = 0, slow = 0, frames = 0
  function frame(time: number) {
    const dt = Math.min(0.1, (time - last) / 1000)
    last = now = time
    if (big.open) return void requestAnimationFrame(frame)
    if (running) {
      input.read()
      for (debt += dt; debt >= STEP; debt -= STEP) step()
      hud(dt)
      listen(dt)
      // Lower the resolution if the phone cannot hold about 40 frames per second.
      slow += dt
      if (++frames === 90) {
        if (slow / 90 > 0.025 && ratio > 1) { ratio = Math.max(1, ratio * 0.8); resize() }
        slow = frames = 0
      }
    } else yaw += dt * 0.05
    moveCamera(dt)
    draw(running ? dt : 0)
    if (!manual) requestAnimationFrame(frame)
  }
  // Tests drive the clock themselves with ?manual.
  const manual = new URLSearchParams(location.search).has('manual')
  if (manual) Object.assign(window, { game: { listen, get sound() { return sound }, get audio() { return audio }, big, openMap, closeMap, plan, get route() { return route }, player, cars, traffic, walkers, setQuality, world, city, input, renderer, step, use, play, pause,
    get driving() { return driving }, set yaw(v: number) { yaw = v }, set pitch(v: number) { pitch = v },
    camAt: (x: number, y: number, z: number, a: number, p: number) => { camera.position.set(x, y, z); camera.lookAt(x + Math.sin(a), y - Math.tan(p), z + Math.cos(a)); renderer.render(scene, camera) },
    show: (dt = 0.016) => { input.read(); moveCamera(dt); hudWait = 0; hud(dt); draw(dt) } } })
  requestAnimationFrame(frame)
}

/** Parks cars along the kerb, the same way every time. The first is close to the start. */
function parkCars(city: City, world: Collision) {
  const rnd = seeded(11), cars: Vehicle[] = [], spots: [number, number, number][] = []
  for (const r of city.roads) {
    if (!r.c || r.w < 5) continue
    for (let i = 0; i + 3 < r.p.length; i += 2) {
      const [ax, az, bx, bz] = r.p.slice(i, i + 4), len = Math.hypot(bx - ax, bz - az)
      for (let d = 9; d < len - 9; d += 9) {
        const s = rnd() < 0.5 ? -1 : 1, fx = (bx - ax) / len, fz = (bz - az) / len, o = (r.w / 2 + 0.3) * s
        spots.push([ax + fx * d - fz * o, az + fz * d + fx * o, Math.atan2(fx, fz) + (s < 0 && !r.o || r.o < 0 ? Math.PI : 0)])
      }
    }
  }
  const gap = ([x, z]: [number, number, number]) => Math.hypot(x - city.spawn[0], z - city.spawn[1])
  const first = [...spots].sort((a, b) => gap(a) - gap(b)).filter(p => gap(p) > 4).slice(0, 60)
  for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]] }
  const add = ([x, z, h]: [number, number, number]) => {
    const ok = !world.onBridge(x, z) && [1.15, -1.15].every(e => world.isFree(x + Math.sin(h) * e, z + Math.cos(h) * e, 1.05)) &&
      cars.every(c => Math.hypot(c.x - x, c.z - z) > 7) && gap([x, z, h]) > 4
    if (ok) cars.push(new Vehicle(x, z, h, PAINT[cars.length % PAINT.length], cars.length ? Math.floor(rnd() * (KINDS - 1)) : 0))
    return ok
  }
  first.some(add)
  for (const s of spots) { if (cars.length >= PARKED) break; add(s) }
  if (!cars.length) cars.push(new Vehicle(city.spawn[0], city.spawn[1], 0, PAINT[0]))
  return cars
}

function turnTo(from: number, to: number, share: number) {
  const d = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  return from + d * share
}

start().catch(err => {
  console.error(err)
  $('note').textContent = `The game could not start: ${err.message}. Reload the page to try again.`
})
