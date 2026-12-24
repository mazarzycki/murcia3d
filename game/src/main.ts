import * as THREE from 'three'
import { loadCity, seeded, type City } from './city'
import { buildCity } from './cityMesh'
import { Collision } from './collision'
import { Input } from './input'
import { Minimap, streetAt } from './minimap'
import { carModel, personModel } from './models'
import { IDLE, Vehicle } from './vehicle'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const STEP = 1 / 60, SAVE = 'murcia-open-world', CARS = 46
const PAINT = [0xc8372d, 0xf2efe6, 0x2f5d8a, 0xe0a526, 0x3b3f45, 0x9aa3a8, 0x3f7a5a, 0xd8d2c2]

async function start() {
  const city = await loadCity()
  const world = new Collision(city)
  const view = $<HTMLCanvasElement>('view')
  const renderer = new THREE.WebGLRenderer({ canvas: view, antialias: true, powerPreference: 'high-performance' })
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#a9d4ec')
  scene.fog = new THREE.Fog('#c9dfe6', 160, 620)
  scene.add(new THREE.HemisphereLight('#dcefff', '#b08a63', 1.7))
  const sun = new THREE.DirectionalLight('#ffe2b0', 2.3)
  sun.position.set(-0.55, 0.9, 0.7)
  scene.add(sun, buildCity(city))
  const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 700)

  // ---- state
  const player = { x: city.spawn[0], z: city.spawn[1], heading: 0, pace: 0, stride: 0 }
  let driving: Vehicle | null = null
  let yaw = 0, pitch = 0.22, lookIdle = 9, running = false
  const cars = parkCars(city, world)
  const carViews = cars.map(c => { const m = carModel(c.colour); scene.add(m.group); return m })
  const body = personModel()
  scene.add(body.group)
  restore()

  // ---- interface
  const map = new Minimap($<HTMLCanvasElement>('map'), city)
  const input = new Input(view, $('stick'), { gas: $('gas'), brake: $('brake'), run: $('run'), use: $('use') })
  input.onUse = use
  input.onPause = () => (running ? pause() : play())
  $('play').onclick = play
  $('pause').onclick = pause
  $('reset').onclick = () => {
    driving = null
    ;[player.x, player.z] = city.spawn
    play()
  }
  $('credits').textContent = city.attribution.join(' · ')
  $('note').textContent = city.sample
    ? 'Test city with invented streets. The real centre of Murcia replaces it when the map data is built.'
    : 'The real streets of central Murcia. Walk around, take a car and drive.'
  $<HTMLButtonElement>('play').disabled = false

  function play() {
    running = true
    $('menu').hidden = true
    $('hud').hidden = false
    view.focus()
  }
  function pause() {
    running = false
    save()
    $('menu').hidden = false
    $('hud').hidden = true
    $('play').textContent = 'Continue'
    $('reset').hidden = false
  }
  addEventListener('visibilitychange', () => { if (document.hidden && running) pause() })
  setInterval(() => running && save(), 15000)

  function save() {
    try {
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
      if (d < reach) { reach = d; best = c }
    }
    return best
  }
  function use() {
    if (!running) return
    if (driving) {
      if (Math.abs(driving.speed) > 4) return
      const p = driving.exitSpot(world)
      if (!p) return
      player.x = p.x; player.z = p.z; player.heading = driving.heading
      driving = null
    } else driving = nearestCar()
  }

  // ---- one fixed step
  function step() {
    if (driving) {
      const throttle = (input.gas ? 1 : 0) - (input.brake ? 1 : 0)
      driving.step(STEP, { throttle, steer: input.moveX, handbrake: input.handbrake }, world)
    } else {
      const size = Math.min(1, Math.hypot(input.moveX, input.moveY))
      const target = size > 0.12 ? size * (input.run ? 7.2 : 3) : 0
      player.pace += (target - player.pace) * 0.18
      if (target) {
        const fx = Math.sin(yaw), fz = Math.cos(yaw)
        const dx = fx * input.moveY - fz * input.moveX, dz = fz * input.moveY + fx * input.moveX
        player.heading = turnTo(player.heading, Math.atan2(dx, dz), 0.2)
      }
      player.x += Math.sin(player.heading) * player.pace * STEP
      player.z += Math.cos(player.heading) * player.pace * STEP
      for (const c of cars) keepOut(c)
      world.push(player, 0.35)
      player.stride += player.pace * STEP * 2.3
    }
    for (const c of cars) if (c !== driving && c.moving) c.step(STEP, IDLE, world)
    for (let i = 0; i < cars.length; i++) {
      if (cars[i] !== driving && !cars[i].moving) continue
      for (let j = 0; j < cars.length; j++) if (i !== j) cars[i].bump(cars[j])
    }
  }
  function keepOut(c: Vehicle) {
    const dx = player.x - c.x, dz = player.z - c.z
    if (Math.abs(dx) + Math.abs(dz) > 5) return
    const fx = Math.sin(c.heading), fz = Math.cos(c.heading)
    const along = dx * fx + dz * fz, side = dx * fz - dz * fx
    const overA = 2.4 - Math.abs(along), overS = 1.25 - Math.abs(side)
    if (overA <= 0 || overS <= 0) return
    if (overS < overA) { const m = (Math.sign(side) || 1) * overS; player.x += fz * m; player.z -= fx * m }
    else { const m = (Math.sign(along) || 1) * overA; player.x += fx * m; player.z += fz * m }
  }

  // ---- drawing
  let dist = 6
  function moveCamera(dt: number) {
    const t = driving ?? player
    yaw -= input.lookX * 0.006
    pitch = Math.max(-0.05, Math.min(1.1, pitch + input.lookY * 0.004))
    lookIdle = input.lookX || input.lookY || input.looking ? 0 : lookIdle + dt
    input.lookX = input.lookY = 0
    if (driving && lookIdle > 1.2 && Math.abs(driving.speed) > 1.5) {
      yaw = turnTo(yaw, driving.heading + (driving.speed < -1.5 ? Math.PI : 0), 1 - Math.exp(-3.2 * dt))
      pitch += (0.24 - pitch) * (1 - Math.exp(-2 * dt))
    }
    const fast = driving ? Math.min(1, Math.abs(driving.speed) / 36) : 0
    const want = driving ? 6.6 + fast * 2.2 : 4.6
    const eye = driving ? 1.5 : 1.55
    const back = Math.cos(pitch) * want
    const end = { x: t.x - Math.sin(yaw) * back, z: t.z - Math.cos(yaw) * back }
    const room = world.clear(t, end, eye + Math.sin(pitch) * want)
    const allowed = room < 1 ? Math.max(0.7, want * room - 0.45) : want
    dist = allowed < dist ? allowed : dist + (allowed - dist) * (1 - Math.exp(-4 * dt))
    camera.position.set(
      t.x - Math.sin(yaw) * Math.cos(pitch) * dist,
      Math.max(0.5, eye + Math.sin(pitch) * dist),
      t.z - Math.cos(yaw) * Math.cos(pitch) * dist)
    camera.lookAt(t.x, eye, t.z)
    camera.fov = (camera.aspect < 1 ? 74 : 60) + fast * 12
    camera.updateProjectionMatrix()
  }
  function draw(dt: number) {
    cars.forEach((c, i) => {
      const m = carViews[i]
      m.group.position.set(c.x, 0, c.z)
      m.group.rotation.y = c.heading
      m.group.visible = Math.abs(c.x - camera.position.x) + Math.abs(c.z - camera.position.z) < 420
      m.wheels.forEach((w, k) => {
        w.children[0].rotation.x += (c.speed * dt) / 0.36
        if (k < 2) w.rotation.y = -c.steer * 0.45
      })
    })
    body.group.visible = !driving
    body.group.position.set(player.x, 0, player.z)
    body.group.rotation.y = player.heading
    const swing = Math.sin(player.stride) * Math.min(0.85, player.pace * 0.17)
    body.limbs.forEach((l, i) => (l.rotation.x = i % 2 ? -swing : swing))
    renderer.render(scene, camera)
  }
  let hudWait = 0
  function hud(dt: number) {
    if ((hudWait -= dt) > 0) return
    hudWait = 0.08
    const at = driving ?? player
    map.draw(at.x, at.z, yaw, at.heading, cars)
    $('street').textContent = streetAt(city, at.x, at.z)
    $('speed').hidden = $('gas').hidden = $('brake').hidden = !driving
    $('run').hidden = !!driving
    if (driving) $('speed').firstElementChild!.textContent = String(Math.round(Math.abs(driving.speed) * 3.6))
    const show = driving ? Math.abs(driving.speed) <= 4 : !!nearestCar()
    $('use').hidden = !show
    $('use').textContent = driving ? 'Get out' : 'Get in'
  }

  let ratio = Math.min(devicePixelRatio, 2)
  function resize() {
    renderer.setPixelRatio(ratio)
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
  }
  addEventListener('resize', resize)
  resize()

  let last = performance.now(), debt = 0, slow = 0, frames = 0
  function frame(now: number) {
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    if (running) {
      input.read()
      for (debt += dt; debt >= STEP; debt -= STEP) step()
      hud(dt)
      // Lower the resolution if the phone cannot hold about 40 frames per second.
      slow += dt
      if (++frames === 90) {
        if (slow / 90 > 0.025 && ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.8); resize() }
        slow = frames = 0
      }
    } else yaw += dt * 0.05
    moveCamera(dt)
    draw(running ? dt : 0)
    if (!manual) requestAnimationFrame(frame)
  }
  // Tests drive the clock themselves with ?manual.
  const manual = new URLSearchParams(location.search).has('manual')
  if (manual) Object.assign(window, { game: { player, cars, world, city, input, renderer, step, use, play, pause,
    get driving() { return driving }, set yaw(v: number) { yaw = v },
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
        const s = rnd() < 0.5 ? -1 : 1, fx = (bx - ax) / len, fz = (bz - az) / len, o = (r.w / 2 - 1.05) * s
        spots.push([ax + fx * d - fz * o, az + fz * d + fx * o, Math.atan2(fx, fz) + (s < 0 ? Math.PI : 0)])
      }
    }
  }
  const gap = ([x, z]: [number, number, number]) => Math.hypot(x - city.spawn[0], z - city.spawn[1])
  const first = [...spots].sort((a, b) => gap(a) - gap(b)).filter(p => gap(p) > 4).slice(0, 60)
  for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]] }
  const add = ([x, z, h]: [number, number, number]) => {
    const ok = [1.15, -1.15].every(e => world.isFree(x + Math.sin(h) * e, z + Math.cos(h) * e, 1)) &&
      cars.every(c => Math.hypot(c.x - x, c.z - z) > 7) && gap([x, z, h]) > 4
    if (ok) cars.push(new Vehicle(x, z, h, PAINT[cars.length % PAINT.length]))
    return ok
  }
  first.some(add)
  for (const s of spots) { if (cars.length >= CARS) break; add(s) }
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
