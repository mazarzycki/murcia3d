import * as THREE from 'three'
import { badge, BigMap, type Goal, type Sight } from './bigmap'
import { count } from './count'
import { doorSign, Interiors, type Room } from './interiors'
import { follow } from './follow'
import { HomeParts, type Thing } from './home'
import { loadMaterials } from './materials'
import { loadCity, seeded, type City } from './city'
import { Scenery } from './cityMesh'
import { FullScreen } from './fullscreen'
import { parkingBays } from './lots'
import { FEET, isCathedral } from './cathedral'
import { CENTRE, DRY, hallOf } from './condomina'
import { buildChunk } from './chunk'
import { indoors } from './indoors'
import { lookOf } from './granvia'
import { addDryland, plantLots } from './dryland'
import { Motorway } from './motorway'
import { Tram, type Stop } from './tram'
import { type Arrival, Cab } from './cab'
import { Coach } from './coach'
import { Collision, QUAY, RIVER, STREET, THINGS as LOOSE, WATER_Y } from './collision'
import { language, missing, setLanguage, tr, translatePage } from './i18n'
import { Input } from './input'
import { Minimap, streetAt } from './minimap'
import { bikeLamps, Bikes, isBike, KICK, MOTORCYCLE, SCOOTER } from './bikes'
import { CarFleet, STREET_KINDS, TAXI } from './carModels'
import { DISHES, eateries, Food, menuOf, whereFor, type Dish } from './food'
import { asPlaces, cards, isChristmas, spots } from './murcia'
import { isHolyWeek, nextWeek } from './calendar'
import { Silencio, VIEWS } from './silencio'
import { SilencioArt } from './silencioart'
import { arrows, Guide, WALKS, type Tour } from './tours'
import { Fans, proudLamps } from './fans'
import { Trail } from './trail'
import { POLICE, Police } from './police'
import { Copies, tinted, lens } from './shapes'
import { Signals } from './signals'
import { Clutter, type Item } from './clutter'
import { Ultra } from './ultra'
import { addOldTown, houseShops, HOUSES } from './oldtown'
import { assignShops, frontOf, LIVELY, nameOf, unitsOf } from './shopList'
import { Sidewalks } from './sidewalks'
import { shopSigns, Signs } from './signs'
import { Squares, tables } from './squares'
import { Florida, plantGarden } from './floridablanca'
import { Gardens, plantSquares } from './gardens'
import { Glorieta, plantGlorieta } from './glorieta'
import { floresTables, FlowerSquare, plantFlores } from './flowersquare'
import { CatalinaSquare, catalinaTables, plantCatalina } from './catalinasquare'
import { traperiaTables } from './lanterns'
import { Malecon } from './malecon'
import { plantMalecon } from './embankment'
import { plantSeda } from './seda'
import { SilkGarden } from './sedapark'
import { Avenue, avenueBenches, avenueTables, plantAvenue } from './avenue'
import { ClaraSquare, plantClara } from './clarasquare'
import { EulaliaSquare, plantEulalia } from './eulaliasquare'
import { addDig, Dig } from './dig'
import { addMuseum, guardMuseum, plantMuseum } from './mubam'
import { addMerced, Cloister, plantMerced } from './merced'
import { addAgua } from './agua'
import { addCuartel, plantCuartel } from './cuartel'
import { guardPrison, plantPrison } from './prison'
import { guardJuan } from './sanjuan'
import { guardEsteban } from './sanesteban'
import { plantCentre, VisitCentre } from './visitcentre'
import { Bridges, widenBridge } from './puentes'
import { HospitalBridge } from './hospital'
import { BathSign } from './banos'
import { settle } from './quay'
import { plantBanks, River } from './river'
import { loadHill } from './hill'
import { loadHorizon } from './horizon'
import { addPlaza, PLAZA, Plaza, wallOff } from './plaza'
import { Redonda, redondaTables } from './redonda'
import { Beacons, furniture } from './street'
import { Taxi } from './taxi'
import { Delivery, SPACE } from './delivery'
import { medal, PRIZES, Race, tracks, type Track } from './races'
import { Match } from './match'
import { Penalties, SHOTS, SPOT } from './penalties'
import { addArena, ARENA, Arena, arenaHeading, door as arenaDoor, fromArena, toArena, type Place as Seat, closeFront } from './arena'
import { GUESTS, HOME as MURCIA, type Kept, League } from './league'
import { cut, Solids } from './solid'
import { addBullring, Bullring, ringCeiling } from './bullring'
import { addRingside, Ringside } from './ringside'
import { addRampart, Rampart } from './rampart'
import { Carvings } from './carvings'
import { addStadium, gate, headingOf, keepFree, NAME as GROUND, PITCH, Stadium, toLocal, toWorld } from './stadium'
import { MISSIONS, Story } from './story'
import { FIRST_MONEY, euro, Wallet } from './wallet'
import { keepOut, Pedestrians, Person } from './pedestrians'
import { become, CLOTHES, Crowd, HAIRS, HERO, HEROINE, likeness, PERSONS, randomLook, WOMEN, type Figure, type Look } from './people'
import { filmColours, filmTime } from './film'
import { CAST, Folk } from './folk'
import { Grass } from './grass'
import { Terraces } from './terraces'
import { Dogs } from './dogs'
import { Riders } from './riders'
import { wind } from './wind'
import { advance, clock, Daylight, isNight } from './daylight'
import { Lights } from './lamps'
import { sky } from './sky'
import { dark } from './textures'
import { besideLanes, Traffic } from './traffic'
import { Navigation, type Route } from './navigation'
import { IPhone } from './iphone'
import { LoadingBar } from './loading'
import { initialQuality, Pace } from './pace'
import { Sound, surfaceAt, surroundings } from './sound'
import { Splash } from './splash'
import { IDLE, STATS, Vehicle } from './vehicle'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
/** The test version lives in a folder of its own and keeps its own saved game. */
const TEST = location.pathname.includes('/next/'), SAVE = TEST ? 'murcia-next' : 'murcia-open-world'
const STEP = 1 / 60, PARKED = 170
/** Height of the feet when floating upright, with the head above water. */
const AFLOAT = WATER_Y - 1.32
const PAINT = [0xc8372d, 0xf4f3ef, 0x2f5d8a, 0xf4f3ef, 0x3b3f45, 0xa7adb2, 0xe0a526, 0x1f2124, 0x7f1d24, 0xd8d2c2, 0x3f6b5a]
const QUALITY = {
  high: { ratio: 2.5, shadow: 2048, traffic: 34, people: 90, detail: 90, guests: 60, dogs: 9, riders: 10 },
  low: { ratio: 1.3, shadow: 0, traffic: 16, people: 30, detail: 0, guests: 16, dogs: 3, riders: 4 },
  ultra: { ratio: 2.5, shadow: 3072, traffic: 34, people: 90, detail: 90, guests: 84, dogs: 11, riders: 12 },
}

async function start() {
  translatePage()
  const iphone = new IPhone(`${SAVE}-iphone`)
  await iphone.ask() // before anything big is loaded
  const bar = new LoadingBar($('play'))
  bar.to(0.04, 0.6, tr('Loading the map'))
  if (TEST) try { // begin with the money, medals and settings of the normal game
    if (!localStorage.getItem(`${SAVE}-progress`)) for (const k of ['progress', 'quality', 'sound']) { const v = localStorage.getItem(`murcia-open-world-${k}`); if (v) localStorage.setItem(`${SAVE}-${k}`, v) }
  } catch { /* a fresh game */ }
  let kept: string | null = null
  try { kept = localStorage.getItem(`${SAVE}-quality`) } catch { /* use the default */ }
  const memory = (navigator as { deviceMemory?: number }).deviceMemory
  const initial = initialQuality(kept, memory, iphone.here || matchMedia('(pointer: coarse)').matches)
  const [city, hill] = await Promise.all([loadCity(n => bar.to(0.04 + n * 0.5)), loadHill(), loadMaterials()]), rock = city.sample ? null : hill, horizon = city.sample ? null : await loadHorizon(!rock)
  bar.to(0.74, 5, tr('Building the city'))
  await bar.breathe()
  const hasGround = addStadium(city), hasRing = addBullring(city) && addRingside(city), hasArena = addArena(city), hasPlaza = addPlaza(city), isDry = addDryland(city), isOld = (addMuseum(city), addMerced(city), addCuartel(city), addAgua(city), addOldTown(city)), hasPit = isOld && addRampart(city)
  if (isOld) { plantSquares(city); plantGarden(city); plantGlorieta(city); plantBanks(city); plantFlores(city); plantCatalina(city); plantClara(city); plantEulalia(city); plantCentre(city); addDig(city); plantMuseum(city); plantPrison(city); plantAvenue(city); plantMalecon(city); plantSeda(city); plantMerced(city); plantCuartel(city); widenBridge(city) }
  const world = new Collision(city)
  /** Street entrances have steps; the rock of Monteagudo has its own terrain. */
  const rise = (p: { x: number; z: number }) => world.stepHeight(p) || (rock?.at(p.x, p.z) ?? 0)
  if (hasPlaza) wallOff(city, world)
  if (rock) { rock.join(city, world); rock.plant(city) }
  const houseDoors = isOld ? houseShops(city) : []
  assignShops([...city.buildings, ...city.outer.buildings], city.places.filter(p => LIVELY.includes(p.n)), houseDoors)
  city.signs = new Signs(shopSigns(city, houseDoors), city.doors)
  const view = $<HTMLCanvasElement>('view')
  const renderer = new THREE.WebGLRenderer({ canvas: view, antialias: true, powerPreference: 'high-performance' })
  const scene = new THREE.Scene()
  filmColours(renderer)
  renderer.shadowMap.type = THREE.PCFShadowMap
  const heaven = sky(renderer)
  const daylight = new Daylight(), fog = new THREE.Fog('#d3dcd8', 170, 640), fill = new THREE.HemisphereLight()
  daylight.set(14)
  const reflections = heaven.reflect(daylight)
  scene.fog = fog
  scene.add(heaven.dome, fill)
  if (horizon) scene.add(horizon.mesh)
  if (rock) { rock.build(world); scene.add(rock.group) }
  const sun = new THREE.DirectionalLight('#ffecca', 2.5)
  sun.shadow.camera.left = sun.shadow.camera.bottom = -72
  sun.shadow.camera.right = sun.shadow.camera.top = 72
  sun.shadow.camera.near = 20
  sun.shadow.camera.far = 420
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.06
  sun.shadow.radius = 1.5 // soft edges
  const roads = new Navigation(city), dice = seeded(Date.now() & 0xffff), bays = parkingBays(city, roads, world, hasGround ? keepFree : undefined)
  if (city.buildings.some(isCathedral)) for (const [x, z, r] of FEET) world.addPost(x, z, r)
  if (isDry) plantLots(city, bays, roads, world)
  const scenery = new Scenery(city, bays, reflections), motorway = new Motorway(city, seeded(5), scenery.material), tram = new Tram(city, world, roads)
  scene.add(motorway.group, tram.group)
  const things = furniture(city, roads, world, isChristmas(new Date()))
  scene.add(sun, sun.target, scenery.group, things)
  const solids = new Solids(city, world), squares = isOld ? new Squares(world) : null, gardens = isOld ? new Gardens(world) : null, florida = isOld ? new Florida(world, city) : null, glorieta = isOld ? new Glorieta(world) : null, flores = isOld ? new FlowerSquare(world) : null, puentes = isOld ? new Bridges(world) : null, calatrava = isOld ? new HospitalBridge(world) : null, baths = isOld ? new BathSign(world) : null, catalina = isOld ? new CatalinaSquare(world) : null, clara = isOld ? new ClaraSquare(world) : null, eulalia = isOld ? new EulaliaSquare(world) : null, centre = isOld ? new VisitCentre(world) : null, dig = isOld ? new Dig(world) : null, segura = isOld ? new River(world) : null, toros = hasRing ? new Bullring(world) : null, around = hasRing ? new Ringside(world) : null, rampart = hasPit ? new Rampart(world) : null
  const carvings = hasPit ? new Carvings() : null
  if (rampart && carvings) scene.add(rampart.group, carvings.group)
  if (toros && around) scene.add(toros.group, around.group)
  if (squares && gardens && florida && glorieta && segura) scene.add(squares.group, gardens.group, florida.group, glorieta.group, segura.group)
  if (flores) scene.add(flores.group)
  if (calatrava && baths) scene.add(calatrava.group, baths.group)
  if (puentes && catalina && clara && eulalia && centre) scene.add(puentes.group, catalina.group, clara.group, eulalia.group, centre.group)
  const redonda = hasPlaza && isOld ? new Redonda(world, city) : null; if (redonda) scene.add(redonda.group)
  const avenue = isOld ? new Avenue(world) : null; if (avenue) scene.add(avenue.group)
  const malecon = isOld ? new Malecon(world) : null; if (malecon) scene.add(malecon.group)
  const silk = isOld ? new SilkGarden(world) : null; if (silk) scene.add(silk.group)
  const cloister = isOld ? new Cloister(world) : null; if (cloister) scene.add(cloister.group)
  if (dig) { scene.add(dig.group); guardJuan(world); guardEsteban(world); guardMuseum(world); guardPrison(world) }
  for (const m of scenery.standOut) cut(world, m.geometry.getAttribute('position').array, m.geometry.index?.array ?? null)
  // Where people walk comes first: the lamps stand beside it.
  const walks = new Sidewalks(roads, world), lights = new Lights(scene, city, world, roads, walks)
  const fans = new Fans(scene, world, things.userData.shelters, proudLamps(city, lights.spots), !city.sample)
  const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 700)

  // ---- state
  const player = { x: city.spawn[0], y: 0, z: city.spawn[1], heading: city.spawn[2], pace: 0, stride: 0, vy: 0, flat: 0, down: 0, look: HERO }
  let driving: Vehicle | null = null
  let yaw = player.heading, pitch = -0.2, lookIdle = 9, running = false
  const cars = parkCars(city, world, roads, bays)
  const fleet = new CarFleet(scene, reflections), bikes = new Bikes(scene, reflections), crowd = new Crowd(scene, 280)
  const splash = new Splash(scene), plaza = hasPlaza ? new Plaza(scene, reflections) : null
  const signals = new Signals(roads, city)
  const traffic = new Traffic(roads, world, cars, dice, () => {
    const d = dice(), kind = d < 0.06 ? POLICE : d < 0.18 ? TAXI : d < 0.21 ? 6 : d < 0.25 ? 7 : d < 0.36 ? SCOOTER : d < 0.43 ? MOTORCYCLE : Math.floor(dice() * STREET_KINDS)
    return { kind, colour: kind === TAXI || kind === POLICE ? 0xf4f3ef : PAINT[Math.floor(dice() * PAINT.length)] }
  }, signals, city)
  let measured = 0 // frames per second over the last full minute
  let begun = false, hour = 16.5, era: 'auto' | 'day' | 'night' = 'auto'
  try { const k = localStorage.getItem(`${SAVE}-time`); if (k === 'day' || k === 'night') era = k } catch { /* moving time */ }
  let tonight = false // the procession was called, until morning
  const now24 = () => (tonight ? hour : era === 'day' ? 14.5 : era === 'night' ? 23 : hour)
  const walkers = new Pedestrians(roads, world, dice, 0, walks)
  /** True if the player cannot see this spot, so things may appear there. */
  const hidden = (x: number, z: number) => {
    if (!begun) return true // seen from above, nobody notices
    const dx = x - camera.position.x, dz = z - camera.position.z, ahead = dx * Math.sin(yaw) + dz * Math.cos(yaw)
    return ahead < 0.35 * Math.hypot(dx, dz) || world.clear(camera.position, { x, z }, 2.5) < 1
  }
  const wallet = new Wallet(`${SAVE}-progress`), police = new Police(roads, world, cars, traffic), taxi = new Taxi(roads, world, city, wallet, dice)
  player.look = { ...HERO, ...wallet.p.look }
  // Characters from before the real models: somebody alike, in the same colours.
  if (wallet.p.look.skin && wallet.p.look.model === undefined) Object.assign(player.look, { model: likeness(player.look), keep: '' })
  const delivery = new Delivery(roads, world, wallet, dice), race = new Race(), courses = tracks(roads)
  const postcards = cards(city, roads), places = spots(city, roads)
  for (const t of courses) { // the start is marked at the kerb, just before the line
    const o = Math.max(0, roads.spot(t.start, true).w / 2 - 1.2)
    places.push({ name: `Race: ${t.id}`, kind: 'race', id: t.id, x: t.start.x - Math.cos(t.start.heading) * o, z: t.start.z + Math.sin(t.start.heading) * o })
  }
  const story = new Story(roads, world, cars, wallet)
  city.places.push({ n: 'Lola', x: Math.round(story.home.x), z: Math.round(story.home.z), k: 1, shop: true })
  const interiors = new Interiors(scene, city, world, roads, story.home)
  const signs = interiors.rooms.map(q => {
    const s = doorSign(tr(q.id), tr('Go inside'))
    s.position.set(q.door.x - Math.sin(q.door.heading) * 1.7, 3.3, q.door.z - Math.cos(q.door.heading) * 1.7)
    scene.add(s)
    return s
  })
  const tramSigns = tram.stops.map(q => {
    const s = doorSign(q.name, tr('Tram stop'))
    s.position.set(q.x, 3.6, q.z)
    scene.add(s)
    return s
  })
  for (const q of tram.stops) city.places.push({ n: `Tram: ${q.name}`, x: Math.round(q.x), z: Math.round(q.z), k: q.name === 'Plaza Circular' || q.name.startsWith('Estadio') ? 1 : 3, shop: true })
  const indoorSun = new THREE.DirectionalLight('#ffe9c8', 0) // always there, so entering a house needs no new shaders
  indoorSun.position.set(0.5, 1, 0.65)
  scene.add(indoorSun)
  city.places.push(...interiors.rooms.filter(q => q.id === 'Casa Lola').map(q => ({ n: q.id, x: Math.round(q.door.x), z: Math.round(q.door.z), k: 1, shop: true })))
  // Your own flat. Its terrace shows the real view from the roof, drawn now and then.
  const homeRoom = interiors.rooms.find(q => q.home) ?? null, open = interiors.rooms.filter(q => !q.home)
  if (homeRoom) city.places.unshift({ n: 'Home', x: Math.round(homeRoom.door.x), z: Math.round(homeRoom.door.z), k: 0, shop: true }) // first, so its name always shows
  let viewAge = 1e9, nap: { from: number; hours: number; t: number; done: boolean } | null = null, wash: { t: number; wet: boolean } | null = null
  /** Where you are for the city: in front of the door while you are inside. */
  const spotOutside = () => driving ?? (interiors.inside ? { ...interiors.inside.door, y: 0 } : player)
  // The old football ground: only in the real city.
  const ground = hasGround ? new Stadium(scene, world) : null, match = new Match(roads, walkers.walks, world, dice), penalties = new Penalties(dice)
  const groundStop = { ...roads.spot(gate, true), name: GROUND }
  // Nueva Condomina: Real Murcia plays here, and you can buy a ticket.
  const arena = hasArena ? new Arena(scene) : null, arenaSign = arena ? doorSign(ARENA, tr('Tickets')) : null
  if (arena) closeFront(world)
  if (arenaSign) { arenaSign.position.set(arenaDoor.x, 4.6, arenaDoor.z); scene.add(arenaSign) }
  let seat: Seat | null = null, league: League | null = null, invited = false, unseen: Kept | null = null
  const queue = arena ? Array.from({ length: 16 }, (_, i) => {
    const r = seeded(i + 90), a = Math.floor(i / 3), p = Object.assign(new Person({ ...randomLook(r), shirt: r() < 0.75 ? 0xb3161f : 0xf1ece2, own: true }), fromArena(-22 + a * 8.6 + (i % 3) * 0.9 - (i % 2) * 0.4, -90.6 - (a % 2) * 1.6 - (i % 3 === 1 ? 1 : 0)))
    p.heading = i * 2.1 + r()
    return p
  }).filter(p => world.isFree(p.x, p.z, 0.3)) : []
  // Terraces, benches, bins and so on. Lights, doors, stops and race lines stay clear.
  const grass = new Grass(scene, city)
  const clutter = new Clutter(scene, city, world, roads, walkers.walks, cars, [
    ...places.map(p => [p.x, p.z, p.kind === 'garage' ? 6 : 3] as [number, number, number]), ...postcards.map(p => [p.x, p.z, 2.6] as [number, number, number]),
    ...interiors.rooms.flatMap(q => [0, 2, 4].map(d => [q.door.x - Math.sin(q.door.heading) * d, q.door.z - Math.cos(q.door.heading) * d, 2.2] as [number, number, number])),
    ...tram.stops.map(p => [p.x, p.z, 4] as [number, number, number]), ...(['stops', 'taxis', 'benches', 'fountains', 'signals'] as const).flatMap(k => city.street[k].map(p => [p[0], p[1], k === 'stops' ? 5 : 3] as [number, number, number])),
    ...signals.junctions.map(j => [j.x, j.z, 9] as [number, number, number]), ...MISSIONS.flatMap(q => q.steps.flatMap(s => (s.at ? [[s.at[0], s.at[1], 5] as [number, number, number]] : []))),
    [story.home.x, story.home.z, 3], [story.home.road.x, story.home.road.z, 3], [city.spawn[0], city.spawn[1], 4], [arenaDoor.x, arenaDoor.z, 9],
  ], isChristmas(new Date()), isOld ? [...tables(), ...floresTables(), ...catalinaTables(), ...traperiaTables(), ...avenueTables(), ...(hasPlaza ? redondaTables() : [])] : [])
  const terraces = new Terraces(clutter, world, isOld ? avenueBenches() : []), dogs = new Dogs(scene, world, roads), riders = new Riders(scene, roads, world, signals, dice, e => traffic.leads(e))
  riders.taken = (n, last, h) => traffic.taken(n, last, h)
  // ---- the silence procession of Holy Week
  let week: 'auto' | 'on' | 'off' = 'auto', march: Silencio | null = null, art: SilencioArt | null = null, shownMarch = false, closed = false, silent = 0
  try { const k = localStorage.getItem(`${SAVE}-week`); if (k === 'on' || k === 'off') week = k } catch { /* follows the calendar */ }
  const marching = () => !city.sample && isOld && (tonight || week === 'on' || (week === 'auto' && isHolyWeek(new Date())))
  function prepareMarch() {
    if (march || !marching()) return
    march = new Silencio(world, [...[...clutter.cells.values()].flat().filter(t => t.kind !== 'tree'), ...cars.filter(c => !traffic.has(c))])
    art = new SilencioArt(scene, march)
    march.onBell = p => sound?.stroke(p)
    march.onDrum = (p, strong) => sound?.muffled(p, strong)
    walkers.watch = p => march!.stand(p)
  }
  const watching: Person[] = [], faces: Person[] = [] // those who stand at the edge of the street, and how they look
  function spectator(w: { x: number; z: number; heading: number; n: number }) {
    const p = (faces[w.n] ??= new Person({ ...randomLook(dice), plain: true }))
    p.x = w.x; p.z = w.z; p.heading = w.heading
    return p
  }
  prepareMarch()
  const beacons = new Beacons(scene), trail = new Trail(scene)
  city.places.push(...asPlaces(places))
  const food = new Food(eateries(city, world, houseDoors))
  const smoke = new Copies(scene, tinted(new THREE.IcosahedronGeometry(0.3, 1), '#77736e'), new THREE.MeshBasicMaterial({ color: '#8b8680', transparent: true, opacity: 0.45, depthWrite: false }), 40, false)
  const puffs: { x: number; y: number; z: number; age: number }[] = []
  let energy = 0, toastTime = 0
  let goal: Goal | null = null, route: Route | null = null, notice = '', noticeTime = 0
  restore()

  // ---- guided walks
  const guide = new Guide(postcards, () => wallet.p, tr)
  guide.onTarget = () => { if (!busy()) { goal = guide.target; route = null; planWait = 0 } }

  // ---- interface
  const sights: Sight[] = postcards.map(c => ({ id: c.id, place: c.place, x: c.x, z: c.z, get got() { return wallet.p.cards.includes(c.id) } }))
  const map = new Minimap($<HTMLCanvasElement>('map'), city, sights, food)
  const input = new Input(view, $('stick'), { gas: $('gas'), brake: $('brake'), run: $('run'), use: $('use'), horn: $('horn') })
  input.onUse = use
  const whole: FullScreen = new FullScreen(`${SAVE}-full`, () => {
    $('full').setAttribute('aria-pressed', String(whole.on))
    $('full').setAttribute('aria-label', tr(whole.on ? 'Leave full screen' : 'Full screen'))
    if (!$('panel').hidden) refresh()
  }, () => running && pause())
  $('full').hidden = !whole.can
  $('full').onclick = () => whole.toggle()
  input.onPause = () => performance.now() - whole.ended > 400 && (big.open ? closeMap() : running ? pause() : play())
  const big = new BigMap($('bigmap'), $<HTMLCanvasElement>('bigview'), city, map, sights, food)
  for (const got of [false, true]) { // the same signs for the page
    const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 })
    badge(c.getContext('2d')!, 32, 31, 26, got)
    document.documentElement.style.setProperty(got ? '--got' : '--find', `url(${c.toDataURL()})`)
  }
  big.onPick = g => { goal = g.name ? g : { ...g, name: streetAt(city, g.x, g.z) || tr('Chosen point') }; tapped = goal; plan(); shareMap() }
  input.onMap = () => (big.open ? closeMap() : running && openMap())
  $('map').onclick = $('openmap').onclick = openMap
  $('closemap').onclick = closeMap
  $('cab').onclick = callCab
  $('zoomin').onclick = () => big.step(1.5)
  $('zoomout').onclick = () => big.step(1 / 1.5)
  $('cleargoal').onclick = () => { if (goal && goal === guide.target) guide.rest(); goal = route = null; shareMap(); big.draw() }
  $('play').onclick = play
  $('pause').onclick = pause
  $('exit').onclick = wantHome
  /** Out of any trouble, back to the square where the game begins. */
  function rescue() {
    backToMenu = false
    $('panel').hidden = true
    interiors.inside = null
    seat = league = unseen = null
    wake()
    penalties.stop()
    endRace()
    delivery.stop()
    story.stop()
    driving = null
    police.clear(true)
    ;[player.x, player.z, player.heading] = city.spawn
    yaw = player.heading
    player.y = player.vy = player.pace = 0
    play()
  }
  let erased = false
  const newGame = () => page('Start again from zero?', () => [
    { title: 'Keep this game', text: 'Nothing changes.', button: 'Keep', act: closePanel },
    { title: 'New game', text: `Your money goes back to ${euro(FIRST_MONEY)}. You lose your cars, postcards, medals and the story. Your settings stay. This cannot be undone.`, button: 'Start again', quiet: true, act: () => {
      count('New game')
      erased = true
      wallet.erase()
      try { localStorage.removeItem(SAVE) } catch { /* nothing was saved */ }
      location.reload()
    } },
  ])
  $('note').textContent = tr(city.sample
    ? 'Test city with invented streets. The real centre of Murcia replaces it when the map data is built.'
    : 'Drive a taxi, dodge the police and get to know the real streets of Murcia.')
  if (wallet.p.rides || wallet.p.cards.length) $('note').textContent = tr(`You have ${euro(wallet.p.money)} and ${wallet.p.cards.length} of ${postcards.length} postcards.`)

  if (TEST) {
    document.querySelector('.sub')!.append(Object.assign(document.createElement('b'), { textContent: tr('Test version') }))
    $('note').textContent = tr('Test version: new things are tried here first. Your normal game stays as it is.')
    document.head.append(Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' }))
  }

  function openMap() {
    teach(0, true)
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
    big.state = { me: spotOutside(), cars, goal, route }
    $('cleargoal').hidden = !goal
    $('picked').textContent = tr(goal
      ? `${goal.name}: ${route ? metres(route.metres) : 'no route found'}${driving ? ' by car' : ' on foot'}`
      : story.riddle ? story.now!.task : 'Tap a place to get a route')
    const n = sights.filter(p => p.got).length
    $('legend').replaceChildren(...[`${sights.length - n} to discover`, `${n} found`].map((t, i) => Object.assign(document.createElement('span'), { className: i ? 'got' : 'find', textContent: tr(t) })))
  }
  function plan() {
    if (!goal && story.target) goal = story.target
    if (!goal && !busy()) goal = guide.target // back to the walk
    if (!goal) return
    const job = goal === story.target || goal === guide.target || goal === taxi.target || goal === delivery.target || race.running
    const at = spotOutside()
    if (race.running) {
      const points = race.ahead(at)
      let metres = 0
      for (let i = 1; i < points.length; i++) metres += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z)
      route = { points, metres }
      return
    }
    route = roads.route(at, goal, !!driving) ?? roads.route(at, goal, false)
    if (goal === guide.target && !driving) { // the walks keep to the pavements
      const w = walkers.walks.walk(at, goal)
      if (w && (!route || w.metres < route.metres * 1.8 + 60)) route = w
    }
    if (job) return
    if (Math.hypot(at.x - goal.x, at.z - goal.z) < 15 || (route && route.metres < 15)) {
      notice = tr(`You have arrived: ${goal.name}`)
      sound?.arrive()
      noticeTime = 5
      goal = route = null
    }
  }

  // ---- work, police and money
  const waiting: [string, string, number][] = [], letters: { title: string; text: string; note: string; button?: string }[] = []
  let message: [string, string, number] = ['', '', 0]
  /** A text to read in peace, such as a postcard. It has no timer: only the player closes it. */
  function letter(title: string, text: string, note: string, button = 'Close') { letters.push({ title, text, note, button }); reading() }
  /** Shows the first letter, except where it would be in the way: then it comes back afterwards. Short messages wait until it is closed. */
  function reading() {
    const open = letters.length > 0 && !coach.on && !seat && !trip && !race.running && !penalties.on
    if (open && $('letter').hidden) {
      if (!$('toast').hidden && toastTime > 2 && message[2] > 4) waiting.unshift(message) // it was cut short
      toastTime = 0
      $('toast').hidden = true
      const [h, p, f] = $('letter').children
      h.textContent = tr(letters[0].title)
      p.textContent = tr(letters[0].text)
      f.firstElementChild!.textContent = tr(letters[0].note)
      f.lastElementChild!.textContent = tr(letters[0].button!)
    }
    $('letter').hidden = !open
    return open
  }
  function putAway() {
    if ($('letter').hidden) return
    letters.shift()
    $('letter').hidden = true
    if (!reading() && guide.target) showWay = 1.6
  }
  $('closeletter').onpointerup = input.onRead = putAway // also while the other thumb is walking
  $('closeletter').onclick = e => { if (!e.detail) putAway() } // by keyboard
  /** One message at a time: a new one waits until the current one has been readable. */
  function toast(title: string, text: string, time = 7) {
    if (coach.on || !$('letter').hidden) { waiting.push([title, text, time]); return }
    if (!$('toast').hidden && toastTime > 0) { waiting.push([title, text, time]); toastTime = Math.min(toastTime, 4); return }
    const [b, t] = $('toast').children
    b.textContent = tr(title)
    t.textContent = tr(text)
    $('toast').hidden = false
    toastTime = time
    message = [title, text, time]
  }
  taxi.say = say
  taxi.onTarget = t => { goal = t; route = null; planWait = 0 }
  taxi.onPaid = b => {
    count('First taxi ride', true)
    sound?.coins()
    toast(`+${euro(b.fare + b.tip)}`, b.tip ? `Fare ${euro(b.fare)}, tip ${euro(b.tip)}. ${b.tip > b.fare * 0.7 ? '“Great ride!”' : '“Thank you, bye!”'}` : `Fare ${euro(b.fare)}, no tip this time.`, 4)
  }
  taxi.onShiftEnd = (earned, rides) => { if (rides) toast('Shift finished', `${rides} ${rides === 1 ? 'ride' : 'rides'}, ${euro(earned)} earned. Best shift: ${euro(wallet.p.best)}.`) }
  delivery.say = say
  delivery.onTarget = t => { goal = t; route = null; planWait = 0 }
  delivery.onPaid = (money, left) => {
    sound?.coins()
    if (left) toast(`+${euro(money)}`, `${left} ${left === 1 ? 'order' : 'orders'} left`, 3)
  }
  delivery.onDone = (earned, all) => { if (all) count('Delivery round done'); if (earned || all) toast(all ? 'All delivered' : 'Delivery ended', all ? `${euro(earned)} earned. Come back for more orders.` : `${euro(earned)} earned.`, 6) }

  const medalName = ['no medal', 'Bronze', 'Silver', 'Gold']
  const secs = (t: number) => t.toLocaleString(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  race.onTick = n => {
    sound?.beep(n === 0)
    $('count').hidden = false
    $('count').textContent = n ? String(n) : tr('Go!')
    if (!n) setTimeout(() => { $('count').hidden = true }, 900)
  }
  race.onGate = () => sound?.beep(true)
  race.onFinish = (t, time) => {
    count(`Race finished ${medalName[medal(t, time)]}`)
    goal = route = null
    const before = wallet.p.races[t.id], old = before ? medal(t, before) : 0, now = medal(t, time), prize = Math.max(0, PRIZES[now] - PRIZES[old])
    if (!before || time < before) wallet.p.races[t.id] = Math.round(time * 100) / 100
    wallet.earn(prize)
    sound?.arrive()
    const next = now < 3 ? ` ${medalName[now + 1]} needs ${t.times[2 - now]} seconds.` : ''
    toast(`${medalName[now] === 'no medal' ? 'Finished' : medalName[now]}: ${secs(time)} s${prize ? `, +${euro(prize)}` : ''}`, `${before && time >= before ? `Your best is ${secs(before)} seconds.` : 'New best time!'}${next}`, 8)
  }
  function endRace() {
    if (!race.running) return
    race.stop()
    goal = route = null
    $('count').hidden = true
    say('Race stopped')
  }
  function lineUp(t: Track) {
    openPanel(`Race: ${t.id}`, () => {
      const best = wallet.p.races[t.id]
      return [
        { title: t.about, text: `${metres(t.metres)}${best ? `, your best: ${secs(best)} s` : ''}`, button: 'Start race', act: () => {
          closePanel()
          if (!driving) return
          race.begin(t, driving)
          yaw = t.start.heading
          goal = { ...t.path[t.path.length - 1], name: 'Finish' }
          planWait = 0
        } },
        ...([3, 2, 1] as const).map(m => ({ title: `${medalName[m]}: ${t.times[3 - m]} s`, text: best && medal(t, best) >= m ? 'Yours' : `Prize ${euro(PRIZES[m])}` })),
      ]
    })
  }

  story.say = say
  story.onTarget = t => { goal = t; route = null; planWait = 0 }
  story.onTask = (task, riddle) => { waiting.length = toastTime = 0; toast(riddle ? 'Riddle' : 'Your task', task, riddle ? 12 : 5) }
  story.onAlarm = () => { police.crime(55) }
  story.onTalk = (lines, then) => {
    const m = story.mission
    openPanel(m ? m.title : 'Lola', () => lines.map(([who, text], i) => ({ title: who, text, ...(i === lines.length - 1 ? { button: 'Continue', act: closePanel } : {}) })))
    $('cash').hidden = true
    after = then
  }
  story.onFail = (why, m) => {
    count(`Mission ${wallet.p.story + 1} failed`)
    sound?.no()
    openPanel(why, () => [
      { title: m.title, text: 'You can try again right now, or come back to Lola later.', button: 'Try again', act: () => { closePanel(); story.begin(driving ?? player, true) } },
    ])
  }
  story.onWin = (m, prize) => {
    count(`Mission ${wallet.p.story} done`)
    sound?.coins()
    toast(`${m.title}: done, +${euro(prize)}`, story.finished ? 'That was the whole story. Thank you for playing!' : 'Lola has more work for you when you are ready.', 8)
  }

  taxi.popular = () => (ground && match.phase !== 'after' ? { x: groundStop.x, z: groundStop.z, name: GROUND } : null)
  match.onGoal = () => { sound?.crowd(gate, true) }
  match.onWhistle = long => sound?.whistle(gate, long)
  penalties.onResult = o => {
    sound?.crowd(toWorld(0, 0), o === 'goal')
    match.cheer = o === 'goal' ? 0.9 : 0.2
    say(o === 'goal' ? 'Goal!' : o === 'saved' ? 'Saved!' : 'Missed!')
  }
  penalties.onDone = n => {
    count('Penalties taken')
    const more = Math.max(0, n - wallet.p.penalties) * 10
    wallet.p.penalties = Math.max(wallet.p.penalties, n)
    wallet.earn(more)
    lookIdle = 0
    toast(`${n} of ${SHOTS} penalties scored${more ? `, +${euro(more)}` : ''}`, n === SHOTS ? 'Perfect! The keeper wants your shirt.' : n > 2 ? 'Well done! Can you score all five?' : 'Watch the ring and tap when it is where you want it.', 7)
  }
  // ---- a day at Nueva Condomina
  const KICKOFF = 20.5, games = () => { const s = wallet.p.season; return s.won + s.drawn + s.lost }
  const record = () => { const s = wallet.p.season; return games() ? `Won ${s.won}, drawn ${s.drawn}, lost ${s.lost}. Goals ${s.goals}:${s.against}` : 'You have not seen a match yet.' }
  function tickets() {
    const guest = GUESTS[games() % GUESTS.length]
    openPanel(ARENA, () => [
      { title: `${MURCIA.name} - ${guest.name}`, text: `League match, kick-off ${clock(KICKOFF)}. The match takes about six minutes.` },
      ...[...arena!.places].sort((a, b) => a.price - b.price).map(p => ({ title: p.name, text: p.about, button: euro(p.price), off: wallet.p.money < p.price, act: () => { if (!wallet.pay(p.price)) return; sound?.coins(); closePanel(); attend(p, guest) } })),
      { title: 'Your season', text: record() },
    ])
  }
  /** back: the match you were watching when the page was closed. */
  function attend(p: Seat, guest: (typeof GUESTS)[number], back?: Kept) {
    if (!back) count('Match visited', true)
    seat = p
    league = new League(guest, dice, fromArena, arenaHeading)
    if (back) league.resume(back)
    Object.assign(player, { x: arenaDoor.x, z: arenaDoor.z, pace: 0 })
    if (era === 'auto' && !back) hour = KICKOFF - 0.12
    waiting.length = toastTime = 0
    noticeTime = 0
    yaw = arenaHeading(Math.sin(p.face), Math.cos(p.face))
    pitch = 0.2
    lookIdle = 9
    const l = league, name = (t: number) => (t ? l.guest.name : MURCIA.name)
    l.onEvent = (e, t) => {
      if (e === 'goal') { sound?.roar(t ? 'sad' : 'goal'); toast(t ? `Goal for ${name(t)}` : `Goal for ${name(t)}!`, `${MURCIA.name} ${l.score[0]} - ${l.score[1]} ${l.guest.name}`, 5) }
      if (e === 'shot' && t === 0) sound?.roar('chance')
      if (e === 'post') { sound?.roar('chance'); say('Off the post!') }
      if (e === 'save') say(t ? 'Saved by the guest keeper' : 'What a save!')
      if (e === 'corner') say(`Corner for ${name(t)}`)
      if (e === 'foul') { sound?.whistle(spotOutside(), false); say(`Free kick for ${name(t)}`) }
      if (e === 'whistle' || e === 'over') sound?.whistle(spotOutside(), e === 'over')
      if (e === 'over') { if (l.phase === 'end') fullTime(l); else say('Half-time') }
    }
    if (back) toast('You are back in your seat', `${MURCIA.name} ${l.score[0]} - ${l.score[1]} ${guest.name}`, 6)
    else toast(`${MURCIA.name} - ${guest.name}`, 'Drag to look around, hold Zoom to look closer, and tap Cheer to push your team.', 8)
    save()
  }
  function fullTime(l: League) {
    const [a, b] = l.score, s = wallet.p.season
    if (a > b) s.won++; else if (a === b) s.drawn++; else s.lost++
    s.goals += a
    s.against += b
    wallet.save()
    count('Match watched to the end')
    sound?.roar(a > b ? 'goal' : 'sad')
    l.cheer = a > b ? 1 : 0.1
    toast(`Full time: ${a} - ${b}`, `${a > b ? `${MURCIA.name} wins!` : a === b ? 'A draw. One point is better than none.' : 'Not today. The next match is a new chance.'}`, 10)
  }
  /** Asks first, because a ticket is only good for one visit. */
  function wantHome() {
    if (!seat || !league) return
    const l = league
    if (l.phase === 'end') return goHome()
    openPanel('Leave the match?', () => [
      { title: 'Stay in your seat', text: l.phase === 'warm' ? 'The match is about to start.' : `${MURCIA.name} ${l.score[0]} - ${l.score[1]} ${l.guest.name}, ${l.phase === 'break' ? 'half-time' : `${l.minute}'`}`, button: 'Stay', act: closePanel },
      { title: 'Go outside', text: 'Your ticket is only good for this visit. To come back you need a new one.', button: 'Leave', act: () => { closePanel(); goHome() } },
    ])
  }
  function goHome() {
    if (!seat) return
    seat = league = null
    sound?.door()
    Object.assign(player, { x: arenaDoor.x, z: arenaDoor.z, heading: arenaHeading(0, -1), pace: 0 })
    world.push(player, 0.35)
    yaw = player.heading
    pitch = 0.1
    save()
  }
  let lastCheer = 0
  /** Tapping in rhythm helps most. */
  function cheerOn() {
    if (!league) return
    const gap = now - lastCheer
    lastCheer = now
    league.noise = Math.min(1, league.noise + (gap > 330 && gap < 900 ? 0.09 : 0.04))
    league.cheer = Math.max(league.cheer, 0.28)
    sound?.roar('sing')
  }
  let welcomed = false
  /** Tells what is going on when you reach the old ground, once per visit. */
  function welcome(at: { x: number; z: number }) {
    if (!ground || welcomed || race.running || Math.hypot(at.x - gate.x, at.z - gate.z) > 95) return
    welcomed = true
    toast('La Condomina, the old ground', `${match.phase === 'play' ? 'A friendly between club veterans is on.' : match.phase === 'before' ? 'Club veterans play a friendly here soon.' : 'The veterans have just finished their friendly.'} Real Murcia plays its real matches at Nueva Condomina, in the north of the city.`, 10)
  }

  function enter(q: Room) {
    sound?.door()
    interiors.inside = q
    Object.assign(player, { x: q.start.x, z: q.start.z, heading: q.start.heading, pace: 0, vy: 0, flat: 0 })
    yaw = q.start.heading
    pitch = q.height > 7 ? -0.12 : 0.02
    count(`Entered ${q.id}`, true)
    if (q.home) {
      arrange()
      viewAge = 1e9
      player.z -= 1.9 // a few steps into the room, so the camera has space
      for (let i = waiting.length; i--;) if (waiting[i][0] === 'You have a home') waiting.splice(i, 1)
      const fresh = !wallet.p.home
      wallet.p.home = true
      wallet.save()
      toast(fresh ? 'Welcome home' : 'Home', fresh ? 'This flat is yours. Rest in bed, take a shower, change clothes in the wardrobe, and find your medals on the shelf.' : 'Nice to be back.', fresh ? 10 : 3)
      return
    }
    const first = !wallet.p.rooms.includes(q.id)
    if (first) { wallet.p.rooms.push(q.id); wallet.earn(10); sound?.arrive() }
    if (first) letter(q.id, q.fact, `First visit, +${euro(10)}`)
    else toast(q.id, q.fact, 4)
  }
  // ---- at home
  function arrange() {
    homeRoom!.home!.arrange({ medals: courses.map(t => (wallet.p.races[t.id] ? medal(t, wallet.p.races[t.id]) : 0)), penalties: wallet.p.penalties, story: story.finished, album: wallet.p.done, cards: postcards.map(c => wallet.p.cards.includes(c.id)) })
  }
  const THINGS: Record<Thing, { label: string; go: () => void }> = {
    bed: { label: 'Rest', go: bed }, wardrobe: { label: 'Change clothes', go: wardrobe }, keys: { label: 'Take car keys', go: keys },
    shelf: { label: 'Look at your medals', go: () => { openPanel('Your medals', album); $('cash').hidden = true } },
    coffee: { label: 'Make coffee', go: () => { energy = Math.max(energy, 60); sound?.pour(); toast('Coffee with a slice of lemon peel', 'You run faster for a minute.', 4) } },
    shower: { label: 'Take a shower', go: shower }, basin: { label: 'Do your hair', go: hairdo }, toilet: { label: 'Flush', go: () => sound?.flush() },
  }
  /** Curtain shut, water on, a few seconds of steam, and out again. */
  function shower() {
    wash = { t: 0, wet: false }
    waiting.length = toastTime = 0
    $('toast').hidden = $('hud').hidden = true
    Object.assign(player, homeRoom!.home!.bath.stand, { pace: 0, stride: 0 })
    count('Shower at home', true)
  }
  const WASH = 7.5
  function bathe(dt: number) {
    if (!wash) return
    wash.t += dt
    const t = wash.t, ease = (a: number, b: number) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k) }
    homeRoom!.home!.bath.wash(ease(0.5, 1.5) - ease(WASH - 1.1, WASH - 0.2), ease(2, 4) - ease(WASH - 1.6, WASH), t)
    const on = t > 1.5 && t < WASH - 1.5
    if (on !== wash.wet) { wash.wet = on; sound?.shower(on) }
    if (t < WASH) return
    dry()
    hour = (hour + 10 / 60) % 24
    energy = Math.max(energy, 90)
    yaw = player.heading = Math.PI // the camera has most room this way
    pitch = 0.05
    save()
    toast('Fresh and clean', 'You run faster for a minute and a half.', 4)
  }
  function dry() {
    if (!wash) return
    wash = null
    sound?.shower(false)
    const s = homeRoom!.home!.spots.find(q => q.id === 'shower')!
    Object.assign(player, { x: s.x, z: s.z, y: 0 })
    homeRoom!.home!.bath.wash(0, 0, 0)
    $('hud').hidden = !running
  }
  let hours = 8
  /** You decide how long to rest: up to a time of day, or a number of hours. */
  function bed() {
    const until = (h: number) => ((h - now24()) % 24 + 24) % 24
    const start = (n: number) => () => { closePanel(); rest(n) }
    openPanel('Rest', () => [
      ...([['Until the morning', 8], ['Until the afternoon', 14], ['Until sunset', 19.5], ['Until late evening', 22.5]] as const)
        .map(([title, h]) => ({ title, h, n: until(h) })).filter(o => o.n > 0.5).sort((a, b) => a.n - b.n).slice(0, 3)
        .map(o => ({ title: o.title, text: `You get up at ${clock(o.h)}`, button: 'Rest', act: start(o.n) })),
      { title: 'As long as you like', text: '', range: { min: 1, max: 12, value: hours, say: (n: number) => { hours = n; return `${n} ${n === 1 ? 'hour' : 'hours'}, until ${clock((now24() + n) % 24)}` } }, button: 'Rest', act: () => start(hours)() },
      ...(era === 'auto' ? [] : [{ title: 'Time stands still', text: 'You chose this in the settings. When you rest, time moves on again.' }]),
    ])
    $('cash').hidden = true
  }
  function rest(n: number) {
    const from = now24()
    if (era !== 'auto') { era = 'auto'; try { localStorage.removeItem(`${SAVE}-time`) } catch { /* not remembered */ } }
    hour = from
    nap = { from, hours: n, t: 0, done: false }
    Object.assign(player, homeRoom!.home!.bed, { pace: 0, stride: 0, down: 1 })
    waiting.length = toastTime = 0
    $('toast').hidden = true
    $('sleep').hidden = false
    $('hud').hidden = true
    count('Rested at home', true)
  }
  const NAP = 4.2
  function sleep(dt: number) {
    if (!nap) return
    nap.t += dt
    const ease = (a: number, b: number) => { const t = Math.max(0, Math.min(1, (nap!.t - a) / (b - a))); return t * t * (3 - 2 * t) }
    hour = (nap.from + nap.hours * ease(1, 3.1)) % 24
    $('sleep').style.opacity = String(Math.min(ease(0.5, 1.2), 1 - ease(3.4, NAP)))
    $('sleep').textContent = clock(hour)
    if (nap.t > 3.1 && !nap.done) { // still dark: get up
      nap.done = true
      viewAge = 1e9
      const s = homeRoom!.home!.spots[0]
      Object.assign(player, { x: s.x - 0.2, z: s.z, y: 0, down: 0, heading: Math.PI })
      yaw = Math.PI
      pitch = 0.02
    }
    if (nap.t < NAP) return
    const h = hour, long = nap.hours >= 4
    wake()
    energy = long ? 180 : 90
    sound?.arrive()
    save()
    toast(h >= 5 && h < 12 ? 'Good morning!' : h >= 12 && h < 20 ? 'Good afternoon!' : 'Good evening!', long ? 'Well rested: you run faster for three minutes.' : 'A short siesta: you run faster for a while.', 5)
  }
  function wake() {
    nap = null
    dry()
    player.down = 0
    player.y = 0
    $('sleep').hidden = true
    $('hud').hidden = !running
  }
  const wear = (o: Partial<Look>) => { player.look = { ...player.look, ...o }; wallet.p.look = player.look; wallet.save() }
  /** Rows to change how you look. put says what to do with a choice. */
  const dyed = (title: string, part: 0 | 1 | 2, list: number[], put: (o: Partial<Look>) => void): Row[] => {
    const key = (['shirt', 'trousers', 'hair'] as const)[part], keep = player.look.keep ?? '', model = player.look.model ?? 0, own = crowd.folk?.natural(model, part) ?? null
    if (!PERSONS[model].dye.includes('sth'[part])) return []
    return [{ title, text: '', own: own ?? undefined, colours: list, now: keep.includes('sth'[part]) ? -1 : player.look[key], pick: c => put(c < 0 ? { keep: keep + 'sth'[part] } : { [key]: c, keep: keep.replace('sth'[part], '') }) }]
  }
  const figure = (put = wear): Row[] => {
    const woman = !!player.look.woman, first = woman ? 0 : WOMEN
    return [
      { title: 'Character', text: '', choices: [true, false].map(w => ({ label: w ? 'Woman' : 'Man', now: woman === w, act: () => { if (woman !== w) put(become(w ? 5 : 20)) } })) },
      { title: 'Person', text: '', faces: Array.from({ length: PERSONS.length / 2 }, (_, i) => first + i), now: player.look.model, pick: i => { if (i !== player.look.model) put(become(i)) } },
      ...dyed('Hair colour', 2, HAIRS, put), ...dyed('Shirt', 0, CLOTHES.shirt, put), ...dyed('Trousers', 1, CLOTHES.trousers, put),
    ]
  }
  function hairdo() { openPanel('In front of the mirror', () => { const rows = dyed('Hair colour', 2, HAIRS, wear); return rows.length ? rows : [{ title: 'Your hair looks perfect', text: 'It keeps its own colour.' }] }); $('cash').hidden = true }
  function wardrobe() { openPanel('Wardrobe', () => figure()); $('cash').hidden = true }

  // ---- your character, before the first game
  let choosing = false, turned = 0
  /** You stand on the square with the Cathedral behind you, and look into the camera. */
  const STAGE = city.sample ? city.spawn[2] : Math.atan2(-74, 24)
  function newcomer() { try { return !begun && !wallet.p.look.skin && !localStorage.getItem(SAVE) } catch { return !begun && !wallet.p.look.skin } }
  function choose() {
    const put = (o: Partial<Look>) => { player.look = { ...player.look, ...o } }, show = () => list($('herorows'), figure(put), show)
    player.look = { ...(dice() < 0.5 ? HEROINE : HERO) }
    ;[player.x, player.z] = city.spawn
    choosing = true
    turned = 0
    $('menu').hidden = true
    $('hero').hidden = false
    show()
    $('luck').onclick = () => {
      const of = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)]
      put(become(Math.floor(Math.random() * PERSONS.length)))
      if (Math.random() < 0.5) put({ keep: Math.random() < 0.5 ? 'h' : 'th', shirt: of(CLOTHES.shirt), trousers: of(CLOTHES.trousers) })
      show()
    }
    $('begin').onclick = () => {
      choosing = false
      $('hero').hidden = true
      player.heading = yaw = city.spawn[2]
      wear({})
      count(`Character ${player.look.woman ? 'woman' : 'man'}`)
      greeted = true // the guide leads to Lola
      if (!wish) coach.start()
      play()
      if (wish) { seeMarch(wish); wish = null }
    }
  }
  $('hero').onpointermove = e => { if (e.buttons && !(e.target as Element).closest('.card')) turned += e.movementX * 0.012 }
  function stage() {
    const tall = camera.aspect < 1, far = tall ? 6.4 : 3.7
    player.heading = STAGE + turned + (calm ? 0 : Math.sin(now / 1900) * 0.3)
    player.pace = 0
    camera.position.set(player.x + Math.sin(STAGE) * far, 1.3, player.z + Math.cos(STAGE) * far)
    camera.lookAt(player.x, tall ? 1.02 : 0.98, player.z)
    camera.fov = 34
    camera.setViewOffset(innerWidth, innerHeight, tall ? 0 : innerWidth * 0.24, tall ? innerHeight * 0.26 : 0, innerWidth, innerHeight)
  }
  function keys() {
    const at = homeRoom!.door
    openPanel('Your vehicles', () => (wallet.p.cars.length ? wallet.p.cars.map((o, i) => ({ title: `Your ${STATS[o.kind].name.toLowerCase()}`, text: o.damage > 0.01 ? `${Math.round(o.damage * 100)}% damaged` : 'In good shape', button: 'Bring', act: () => { deliver(i, at); closePanel(); say('It is waiting outside') } }))
      : [{ title: 'You have no car of your own yet', text: 'Garages sell them. Look for the blue lights on the map.' }]))
  }
  // ---- a taxi takes you to any place
  const cab = new Cab(city, roads, world, rock?.paths, (x, z) => rock?.covers(x, z) ?? false)
  /** hold: how long it stays dark. out: the time since it began to get light again. */
  let trip: { to: Goal; at: Arrival; from: number; minutes: number; t: number; moved: boolean; out: number; show: boolean } | null = null
  /** In the test version you go exactly to the point that you tapped, and it costs nothing. */
  let tapped: Goal | null = null
  function noCab() {
    return seat ? 'Leave the match first.' : race.running ? 'Finish the race first.' : delivery.active ? 'Finish your delivery first.' : taxi.state !== 'off' ? 'You are at work. Finish your shift first.'
      : story.mission ? 'Finish your job for Lola first, or stop it under Story.' : police.stars ? 'Nobody stops for you while the police are looking for you.' : player.y < WATER_Y || (driving && driving.y < 0) ? 'Get out of the water first.' : player.y < 0 ? 'Go up to the street first.' : ''
  }
  function callCab() {
    big.hide()
    const mall = city.places.find(p => p.n === CENTRE), at = spotOutside()
    const list: Goal[] = postcards.map(c => ({ name: c.id, ...(c.id === ARENA && arena ? { x: arenaDoor.x, z: arenaDoor.z } : c.id === GROUND && ground ? { x: gate.x, z: gate.z } : { x: c.x, z: c.z }) }))
    if (mall) { const { x, z } = cab.stop(mall); list.push({ name: 'Shopping centre Nueva Condomina', x, z }) }
    if (TEST && rock) { const p = rock.paths[rock.paths.length - 1].p; list.push({ name: 'Monteagudo Castle, top of the steps', x: p[p.length - 2], z: p[p.length - 1] }) }
    for (const o of list) o.name = tr(o.name)
    list.sort((a, b) => a.name.localeCompare(b.name))
    if (homeRoom) list.unshift({ name: tr('Home'), x: homeRoom.door.x, z: homeRoom.door.z })
    if (goal) list.unshift(goal)
    openPanel('Take a taxi', () => {
      const no = noCab()
      if (no) return [{ title: 'No taxi right now', text: no }]
      return list.filter(to => cab.way(at, to) > 60).map(to => {
        const way = cab.way(at, to), minutes = cab.minutes(way), price = TEST ? 0 : cab.fare(way, isNight(now24()))
        return { title: to.name, text: `${metres(way)}, ${minutes} minutes`, button: price ? euro(price) : 'Free', off: wallet.p.money < price, act: () => {
          if (price && !wallet.pay(price)) return
          closePanel()
          byCab(to, minutes)
        } }
      })
    })
  }
  /** show: to the procession, which waits there. That is no taxi. */
  function byCab(to: Goal, minutes: number, show = false) {
    if (!show) { count('Taxi trip', true); sound?.door() }
    trip = { to, show, at: show ? { x: to.x, z: to.z, heading: 0 } : TEST && (to === tapped || rock?.covers(to.x, to.z)) ? cab.exact(to) : cab.stop(to), from: hour, minutes, t: 0, moved: false, out: 0 }
    waiting.length = toastTime = 0
    $('sleep').hidden = false
    $('toast').hidden = $('hud').hidden = true
    $('sleep').dataset.to = tr(to.name)
    travel(0, false)
  }
  function arrive() {
    const { to, at, from, minutes, show } = trip!
    trip!.moved = true
    if (driving) { driving.vx = driving.vz = 0; driving = null }
    interiors.inside = null
    Object.assign(player, { x: at.x, z: at.z, heading: at.heading, y: 0, vy: 0, pace: 0, flat: 0, down: 0 })
    world.push(player, 0.35, STREET | LOOSE)
    yaw = player.heading
    pitch = 0.06
    hour = (from + minutes / 60) % 24
    // The last steps are yours: the purple line shows them.
    goal = Math.hypot(to.x - at.x, to.z - at.z) > 18 ? to : null
    route = null
    planWait = 0
    if (show) { const p = march!.come(player); player.heading = yaw = Math.atan2(p.x - player.x, p.z - player.z) }
    else if (!rock?.covers(at.x, at.z)) traffic.depart(player, TAXI, 0xf4f3ef)
  }
  /** Dark on the way, until the streets at the other end are there. */
  function travel(dt: number, blank: boolean) {
    if (!trip) return
    trip.t += Math.min(dt, 0.05)
    if (trip.t > 0.5 && !trip.moved) arrive()
    else if (trip.moved && !blank && trip.t > 1.7) trip.out += dt
    hour = (trip.from + (trip.minutes / 60) * Math.min(1, trip.t / 1.6)) % 24
    $('sleep').textContent = clock(hour)
    $('sleep').style.opacity = String(Math.max(0, Math.min(1, trip.t / 0.4, 1 - trip.out / 0.5)))
    if (trip.out > 0.5) endTrip()
  }
  function endTrip() {
    if (!trip) return
    if (!trip.moved) arrive()
    const { to, show } = trip
    trip = null
    $('sleep').hidden = true
    delete $('sleep').dataset.to
    $('hud').hidden = !running
    if (!show) sound?.door()
    if (!show) toast(to.name, 'Have a nice day!', 3)
    save()
  }
  // ---- the tram
  function ride(from: Stop) {
    const far = (q: Stop) => Math.hypot(q.x - from.x, q.z - from.z) * 1.15
    openPanel('Take the tram', () => tram.stops.filter(q => q !== from).map(q => {
      const minutes = Math.max(2, Math.round(far(q) / 420))
      return { title: q.name, text: `${metres(far(q))}, ${minutes} minutes`, button: euro(1.35), off: wallet.p.money < 1.35, act: () => {
        if (!wallet.pay(1.35)) return
        closePanel()
        count('Tram ride', true)
        sound?.tram(player)
        hour = (hour + minutes / 60) % 24
        Object.assign(player, { x: q.x, z: q.z, pace: 0 })
        world.push(player, 0.35)
        yaw = player.heading = q.heading
        pitch = 0.05
        for (const c of cars) if (c.owned >= 0 && c !== driving) c.vx = c.vz = 0
        const match = arena && q.name.startsWith('Estadio')
        if (match) { goal = { x: arenaDoor.x, z: arenaDoor.z, name: ARENA }; route = null; planWait = 0; invited = true }
        toast(q.name, match ? 'The ticket office is at the main entrance, at the red light. The purple line shows the way.' : 'Have a nice day!', match ? 8 : 3)
      } }
    }))
  }
  function leave() {
    const q = interiors.inside
    if (!q) return
    sound?.door()
    interiors.inside = null
    Object.assign(player, { x: q.door.x, z: q.door.z, heading: q.door.heading + Math.PI, pace: 0 })
    yaw = player.heading
    pitch = 0.1
  }

  signals.onRed = () => {
    taxi.complain('“Hey, that was red!”', 0.15)
    if (driving && driving.kind !== POLICE && police.witness(driving)) { police.crime(12); say('The police saw you run a red light') }
  }
  police.onStars = (now, before) => {
    if (now > before) say(now === 1 ? 'The police are looking for you' : now === 2 ? 'More police are coming' : 'Every patrol is after you')
    else if (!now) say('You lost the police')
  }
  police.onArrest = level => {
    const fine = Math.min(wallet.p.money, 30 * level * level + 20)
    wallet.earn(-fine)
    taxi.stop()
    delivery.stop()
    endRace()
    police.clear(true)
    noticeTime = 0
    if (driving) driving.vx = driving.vz = 0
    if (driving && driving.owned < 0 && driving !== cars[0]) driving.recover()
    driving = null
    const s = roads.spot(city.police.length ? { x: city.police[0], z: city.police[1] } : { x: city.spawn[0], z: city.spawn[1] }, false)
    Object.assign(player, { x: s.x, z: s.z, y: 0, vy: 0, pace: 0 })
    world.push(player, 0.35)
    sound?.no()
    const lost = story.mission
    story.stop()
    toast('Arrested', `You paid a fine of ${euro(fine)} and walk out of the police headquarters.${lost ? ' Lola is waiting for you to try again.' : ''}`)
  }
  function lawAndOrder() {
    if (!driving) return
    if (driving.jolt > 5) {
      taxi.complain('“Careful!”', Math.min(0.4, driving.jolt * 0.025))
      story.shake(Math.min(0.3, driving.jolt * 0.016))
      delivery.shake(Math.min(0.25, driving.jolt * 0.014))
      const other = cars.find(c => c !== driving && Math.hypot(c.x - driving!.x, c.z - driving!.z) < 5.5)
      if (other && (other.kind === POLICE || traffic.has(other))) police.crime(other.kind === POLICE ? 14 : 5)
    }
    driving.jolt = 0
  }

  // ---- garage, food and album
  type Row = { /** Only a heading between two groups. */ head: string } | Line
  type Line = { head?: undefined; title: string; text: string; /** The main thing of the page. */ big?: boolean; button?: string; /** Not the obvious choice. */ quiet?: boolean; off?: boolean; act?: () => void; colours?: number[]; /** A first swatch with the natural colour, picked as -1. */ own?: number; faces?: number[]; now?: number; pick?: (c: number) => void; range?: { min: number; max: number; value: number; say: (n: number) => string }; choices?: { label: string; /** Left out: a button that does something, not a choice. */ now?: boolean; act: () => void }[] }
  let refresh = () => {}
  /** Writes rows with their buttons, colours and choices into a list. redo draws it again after a choice. */
  function list(to: HTMLElement, rows: Row[], redo: () => void) {
    to.replaceChildren(...rows.map(o => {
      const li = document.createElement('li'), p = document.createElement('p'), b = document.createElement('b')
      if (o.head !== undefined) { const h = document.createElement('h3'); h.textContent = tr(o.head); li.className = 'head'; li.append(h); return li }
      if (o.big) li.className = 'big'
      b.textContent = tr(o.title)
      p.append(b, tr(o.text))
      li.append(p)
      if (o.range) {
        const k = document.createElement('input'), line = document.createElement('span'), show = () => { line.textContent = tr(o.range!.say(Number(k.value))) }
        Object.assign(k, { type: 'range', min: String(o.range.min), max: String(o.range.max), step: '1' })
        k.value = String(o.range.value)
        k.ariaLabel = tr(o.title)
        k.oninput = show
        show()
        p.append(line, k)
      }
      if (o.button) {
        const k = document.createElement('button')
        k.textContent = tr(o.button)
        if (o.quiet) k.className = 'quiet'
        k.disabled = !!o.off
        k.onclick = () => { o.act?.(); redo() }
        li.append(k)
      }
      if (o.choices) {
        const box = document.createElement('div')
        box.className = 'choices'
        for (const c of o.choices) {
          const k = document.createElement('button')
          k.textContent = tr(c.label)
          if (c.now) k.ariaCurrent = 'true'
          if (c.now === undefined) k.className = 'go'
          k.onclick = () => { c.act(); redo() }
          box.append(k)
        }
        li.append(box)
      }
      if (o.faces) {
        const box = document.createElement('div')
        box.className = 'faces'
        for (const i of o.faces) {
          const k = document.createElement('button')
          k.style.backgroundImage = `url(./people/faces.webp?v=${CAST})`
          k.style.backgroundPosition = `${((i % 14) / 13) * 100}% ${Math.floor(i / 14) * 100}%`
          k.ariaLabel = `${tr('Person')} ${(i % 14) + 1}`
          if (o.now === i) k.ariaCurrent = 'true'
          k.onclick = () => { o.pick?.(i); redo() }
          box.append(k)
        }
        li.append(box)
      }
      if (o.colours) {
        const box = document.createElement('div')
        box.className = 'swatches'
        for (const c of [...(o.own === undefined ? [] : [-1]), ...o.colours]) {
          const k = document.createElement('button')
          k.style.background = `#${(c < 0 ? o.own! : c).toString(16).padStart(6, '0')}`
          k.ariaLabel = tr(c < 0 ? 'Natural colour' : 'Colour')
          if (c < 0) k.className = 'own'
          k.disabled = !!o.off
          if (o.now === c) k.ariaCurrent = 'true'
          k.onclick = () => { o.pick?.(c); redo() }
          box.append(k)
        }
        li.append(box)
      }
      return li
      }))
  }
  function openPanel(title: string, rows: () => Row[]) {
    running = false
    hear(false)
    $('hud').hidden = true
    $('panel').hidden = false
    $('cash').hidden = $('rows').hidden = false
    $('text').hidden = true
    $('panel').querySelector('h2')!.textContent = tr(title)
    const mine = () => {
      $('cash').textContent = euro(wallet.p.money)
      list($('rows'), rows(), () => { if (refresh === mine) mine() }) // a button may have opened another page
    }
    refresh = mine
    mine()
    $('rows').scrollTop = 0 // every page begins at its top
  }
  let backToMenu = false, after: (() => void) | null = null
  function closePanel() {
    $('panel').hidden = true
    if (backToMenu) { backToMenu = false; $('menu').hidden = false; tiles() } else play()
    const then = after
    after = null
    then?.()
  }
  $('closepanel').onclick = closePanel

  /** Brings one of the player's own cars to this spot. */
  function deliver(i: number, at: { x: number; z: number }) {
    const o = wallet.p.cars[i], s = roads.spot(at, true)
    let c = cars.find(q => q.owned === i)
    if (!c) { c = new Vehicle(0, 0, 0, o.colour, o.kind); c.owned = i; c.tune = o.tune; cars.push(c) }
    Object.assign(c, { x: s.x, z: s.z, heading: s.heading, y: 0, vx: 0, vz: 0, wet: 0, tip: 0, damage: o.damage })
    c.home = [s.x, s.z, s.heading]
    return c
  }
  function garage(at: { x: number; z: number; name: string }) {
    const buy = (price: number, then: () => void) => () => { if (wallet.pay(price)) { sound?.coins(); then(); wallet.save() } }
    openPanel(at.name, () => {
      const c = driving, rows: Row[] = [], mine = c && c.owned >= 0 ? wallet.p.cars[c.owned] : null
      if (c) {
        const cost = Math.ceil(c.damage * 60)
        rows.push({ title: 'Repair', text: cost ? `${STATS[c.kind].name}, ${Math.round(c.damage * 100)}% damaged` : 'Nothing to repair', button: euro(cost), off: !cost || wallet.p.money < cost, act: buy(cost, () => { c.damage = 0; if (mine) mine.damage = 0 }) })
        rows.push({ title: `New paint, ${euro(20)}`, text: 'The police will not recognise you, unless they are watching.', off: wallet.p.money < 20, colours: [0xc8372d, 0x2f5d8a, 0xe0a526, 0x3f6b5a, 0x1f2124, 0xf4f3ef],
          pick: k => buy(20, () => { c.colour = k; if (mine) mine.colour = k; if (police.stars && !police.witness(c, 80)) police.clear() })() })
        if (mine) for (const [key, name, base] of [['engine', 'Engine', 80], ['brakes', 'Brakes', 50], ['tyres', 'Tyres', 60]] as const) {
          const level = mine.tune[key], price = base * (level + 1)
          rows.push({ title: `${name}, level ${level} of 3`, text: { engine: 'Faster acceleration, higher top speed', brakes: 'Shorter braking distance', tyres: 'More grip in corners' }[key], button: level < 3 ? euro(price) : 'Full', off: level >= 3 || wallet.p.money < price, act: buy(price, () => { mine.tune[key]++ }) })
        } else rows.push({ title: 'Upgrades', text: 'Only for your own cars.' })
      } else rows.push({ title: 'Repairs and paint', text: 'Drive into the light to use them.' })
      wallet.p.cars.forEach((o, i) => rows.push({ title: `Your ${STATS[o.kind].name.toLowerCase()}`, text: driving?.owned === i ? 'You are driving it' : 'Have it brought here', button: 'Bring', off: driving?.owned === i, act: () => { deliver(i, at); closePanel(); say('It is waiting outside') } }))
      for (const k of [KICK, SCOOTER, 7, 0, 3, 1, 2, TAXI, MOTORCYCLE, 6]) {
        if (wallet.p.cars.some(o => o.kind === k)) continue
        const t = STATS[k]
        rows.push({ title: `Buy: ${t.name}`, text: k === TAXI ? 'Passengers tip 20% more in your own taxi' : k === 6 ? 'The fastest car in Murcia' : k === 7 ? 'Slow, cheap and charming' : k === KICK ? 'Slow and quiet, and it fits everywhere' : k === SCOOTER ? 'Small and quick, made for narrow streets' : k === MOTORCYCLE ? 'Very quick, but do not fall off' : 'Yours to upgrade', button: euro(t.price), off: wallet.p.money < t.price,
          act: buy(t.price, () => { wallet.p.cars.push({ kind: k, colour: k === TAXI ? 0xf4f3ef : 0x2f5d8a, tune: { engine: 0, brakes: 0, tyres: 0 }, damage: 0 }); deliver(wallet.p.cars.length - 1, at) }) })
      }
      return rows
    })
  }
  /** Time for a snack? Not at work, not in a race, and not with the police behind you. */
  const hungry = () => !driving && !coach.on && !race.running && !police.stars && !story.mission && !delivery.active && !interiors.inside && !seat && !penalties.on && match.phase !== 'play'
  function eat(at: { name: string }, menu: Dish[]) {
    openPanel(at.name, () => menu.map(d => ({
      title: d.name + (wallet.p.dishes.includes(d.id) ? ' ✓' : ''), text: d.about, button: story.freeFood ? 'Free' : euro(d.price), off: !story.freeFood && wallet.p.money < d.price,
      act: () => { if (!wallet.pay(story.freeFood ? 0 : d.price)) return; energy = 120; if (!wallet.p.dishes.includes(d.id)) wallet.p.dishes.push(d.id); wallet.save(); closePanel(); finish() || toast(`¡Qué rico!`, 'Full of energy: you run faster for two minutes.', 4) },
    })))
  }
  function finish() {
    if (wallet.p.done || wallet.p.cards.length < postcards.length || wallet.p.dishes.length < DISHES.length) return false
    wallet.p.done = true
    wallet.earn(300)
    toast('Album complete!', `You know Murcia like a local. Here is ${euro(300)}.`, 10)
    return true
  }
  /** Pages opened from the main page go back there. */
  function page(title: string, rows: () => Row[]) {
    backToMenu = true
    $('menu').hidden = true
    openPanel(title, rows)
    $('cash').hidden = true
  }
  function read(title: string, template: string) {
    page(title, () => [])
    $('rows').hidden = true
    $('text').hidden = false
    $('text').replaceChildren(($(language === 'es' ? `${template}-es` : template) as unknown as HTMLTemplateElement).content.cloneNode(true))
    $('text').scrollTop = 0
  }
  $('help').onclick = () => read('How to play', 'help-text')
  $('about').onclick = () => {
    read('About', 'about-text')
    // The tour: every sight with the sign it has on the map
    $('found').textContent = tr(`You have found ${sights.filter(p => p.got).length} of ${sights.length} postcards.`)
    $('walks').replaceChildren(...WALKS.flatMap(([title, ids]) => {
      const h = document.createElement('h4'), ul = document.createElement('ul')
      h.textContent = tr(title)
      ul.append(...sights.filter(p => ids.includes(p.id)).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)).map(p => {
        const li = document.createElement('li'), note = document.createElement('i')
        li.className = p.got ? 'got' : 'find'
        note.textContent = ` (${tr(p.got ? 'found' : 'to discover')})`
        li.append(tr(p.id), note)
        return li
      }))
      return ul.children.length ? [h, ul] : []
    }))
    const names = new Set(city.roads.map(o => o.n).filter(Boolean)).size, ring = city.area
    let size = 0
    for (let i = 0; i < ring.length; i += 2) { const j = (i + 2) % ring.length; size += (ring[i] * ring[j + 1] - ring[j] * ring[i + 1]) / 2 }
    const facts: [string, string][] = [
      [city.buildings.length.toLocaleString(language), 'building parts from the land registry'], [names.toLocaleString(language), 'named streets and squares'],
      [(city.trees.length / 2).toLocaleString(language), 'trees'], [`${(Math.abs(size) / 1e6).toLocaleString(language, { maximumFractionDigits: 1 })} km²`, 'to walk and drive around'],
    ]
    $('facts').replaceChildren(...facts.map(([n, t]) => {
      const div = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd')
      dt.textContent = tr(t)
      dd.textContent = n
      div.append(dt, dd)
      return div
    }))
  }
  $('language').textContent = language === 'es' ? 'English' : 'Español'
  $('language').onclick = () => { if (begun) save(); setLanguage(language === 'es' ? 'en' : 'es') }
  let real: 'loading' | 'here' | 'failed' = 'loading', trouble = ''
  const keep = (name: string, value: string) => { try { localStorage.setItem(`${SAVE}-${name}`, value) } catch { /* only for this visit */ } }
  /** Nothing else is going on, and you are in the street. */
  const atRest = () => !coach.on && !seat && !story.mission && !race.running && !police.stars && !interiors.inside
  $('settings').onclick = () => page('Settings', () => [
    { head: 'Picture and sound' },
    { title: 'Graphics', text: tr({ low: 'Low: for older phones, or to save battery', high: 'High: shadows, balconies, more traffic and people', ultra: 'Ultra: also soft shadows in corners and glowing lights. For strong phones' }[quality]) + (measured ? `. ${tr(`Last minute of play: ${measured} frames per second`)}` : ''),
      choices: ([['low', 'Low'], ['high', 'High'], ['ultra', 'Ultra']] as const).map(([q, label]) => ({ label, now: quality === q, act: () => { if (quality !== q) measured = 0; setQuality(q); remember(); pace.reset(); chosen = true; keep('chosen', q) } })) },
    { title: 'Sound', text: '', choices: [true, false].map(on => ({ label: on ? 'On' : 'Off', now: soundOn === on, act: () => { soundOn = on; if (!on) hear(false); keep('sound', on ? 'on' : 'off') } })) },
    ...(whole.can ? [{ title: 'Full screen', text: whole.on ? 'On. The Back gesture of the phone or Esc ends it and pauses the game.' : 'Without the bars of the browser and the phone', choices: [true, false].map(on => ({ label: on ? 'On' : 'Off', now: whole.on === on, act: () => { if (whole.on !== on) whole.toggle() } })) }] : []),
    { head: 'The city' },
    { title: 'Time of day', text: { auto: 'A day passes in about 20 minutes', day: 'The sun always shines', night: 'The street lights are always on' }[era], choices: ([['auto', 'Automatic'], ['day', 'Day'], ['night', 'Night']] as const).map(([k, label]) => ({ label, now: era === k, act: () => { era = k; tonight = false; keep('time', k) } })) },
    ...(holy ? [{ title: 'Semana Santa', text: 'See the silence procession on any date', button: 'Open', act: openWeek }] : []),
    ...(TEST || real !== 'here' ? [{ title: 'Realistic people', text: real === 'here' ? 'They are in the streets' : real === 'loading' ? 'Still loading' : `${tr('Could not be loaded')} (${trouble})`, ...(real === 'failed' && { button: 'Try again', act: invite }) }] : []),
    ...(newcomer() ? [] : [
      { head: 'Your game' },
      ...(atRest() ? [{ title: 'First steps', text: 'A short guide for new players: walking, driving and the map', button: 'Show', act: () => { backToMenu = false; closePanel(); coach.start(!story.done) } }] : []),
      ...(begun ? [{ title: 'Are you stuck?', text: 'Go back to the square of the Cathedral. What you are doing now ends, your progress stays.', button: 'To the Cathedral', act: rescue }] : []),
      { title: 'New game', text: 'Start again from zero, with a new character', button: 'New game', quiet: true, act: newGame },
    ]),
  ])

  // ---- Semana Santa: how to see the procession on any date
  const holy = !city.sample && isOld
  let wish: (typeof VIEWS)[number] | null = null // a new player wants to see it, but chooses a character first
  const dated = (d: Date, year = true) => d.toLocaleDateString(language === 'es' ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'long', ...(year && { year: 'numeric' }) })
  /** Night falls, and you stand where the procession comes round the corner. No setting changes. */
  function seeMarch(v: (typeof VIEWS)[number]) {
    backToMenu = false
    if (newcomer()) { wish = v; return closePanel() }
    count('Procession', true)
    tonight = shownMarch = true // the page has told it all
    prepareMarch()
    coach.stop()
    penalties.stop()
    closePanel()
    const from = now24()
    byCab(v, from >= 22 || from < 3 ? 1 : (22.25 - from + (from > 22.25 ? 24 : 0)) * 60, true)
  }
  function openWeek() {
    page('Semana Santa', () => {
      const no = noCab(), next = nextWeek(new Date()), [main, ...more] = VIEWS
      return [
        { title: 'The silence procession, on any date', text: no || 'Tap the button. Night falls, and you stand in Plaza del Cardenal Belluga, beside the Cathedral. The procession comes to you at once. It stays until morning.', button: 'See it now', big: true, off: !!no, act: () => seeMarch(main) },
        ...(no ? [] : [{ title: 'Or watch it from here', text: 'Two other good places on its way', choices: more.map(v => ({ label: v.name, act: () => seeMarch(v) })) }]),
        { title: 'What you will see', text: 'First the covered drums and the cross, then two rows of candles and lanterns, and at the end the float with the Christ. It takes about three minutes to pass. You can also walk beside it. Nobody speaks, so turn the sound on.' },
        { title: 'Why the pointed hoods?', text: 'They are an old habit of penance. Nobody is seen, and all are the same.' },
        { title: 'When it comes by itself', text: week === 'auto' ? `Every night of Holy Week, from 22:00. The next one: ${dated(next.from, false)} to ${dated(next.to)}.` : week === 'on' ? 'Every night of the year, from 22:00' : 'Never, also not in Holy Week',
          choices: ([['auto', 'Holy Week'], ['on', 'Every night'], ['off', 'Never']] as const).map(([k, label]) => ({ label, now: week === k, act: () => { week = k; keep('week', k); prepareMarch() } })) },
        { title: 'The real one', text: `The brotherhood of the Cristo del Refugio has walked through Murcia since 1943, on the night of Maundy Thursday. The next time: ${dated(next.thursday)}.` },
      ]
    })
  }
  $('week').onclick = openWeek
  $('story').onclick = () => page('Story', () => [
    ...(story.mission ? [{ title: 'Your task', text: story.now?.task ?? story.mission.title, button: 'Stop mission', act: () => story.stop() }]
      : story.nextUp ? [{ title: 'Lola needs a driver', text: 'She is waiting near Plaza de las Flores.', button: 'Show the way', act: () => { goal = { ...story.home.road, name: 'Lola' }; planWait = 0; backToMenu = false; closePanel() } }]
        : [{ title: 'The story is complete', text: 'You eat for free in every bar of the city.' }]),
    ...MISSIONS.map((m, i) => ({ title: `${i + 1}. ${i <= story.done ? tr(m.title) : '…'}`, text: i < story.done ? 'Done' : i === story.done ? (story.mission ? 'In progress' : 'Next') : 'Not yet' })),
  ])
  // ---- guided walks
  /** Work, races and missions come first. The walk goes on afterwards. */
  function busy() { return coach.on || !!story.mission || taxi.state !== 'off' || delivery.active || race.running || !!seat || penalties.on }
  const WALK_PAY = 40
  guide.onStop = ({ tour, n }, stop, last) => {
    sound?.arrive()
    if (last) { count('Walk finished', true); if (goal === guide.at(stop)) goal = route = null }
    const first = last && !wallet.p.stamps.includes(tour.id), next = tour.stops[n + 1]
    if (first) { wallet.p.stamps.push(tour.id); wallet.earn(WALK_PAY) }
    wallet.save()
    letter(stop.id, stop.text, last ? (first ? `End of the walk, +${euro(WALK_PAY)}` : 'End of the walk') : `Stop ${n + 1} of ${tour.stops.length}. Next: ${tr(next.id)}`, last ? 'End the walk' : 'Go on')
  }
  guide.onAside = a => toast(a.title, a.text, 10)
  function walkRows(): Row[] {
    const at = spotOutside(), on = guide.leg, no = busy() ? 'Finish what you are doing first.' : police.stars ? 'Lose the police first' : interiors.inside ? 'Go outside first.' : ''
    if (no) return [{ title: 'No walk right now', text: no }]
    const go = (t: Tour, again: boolean) => () => {
      count('Walk started', true)
      guide.start(t, again)
      const to = guide.target!, way = cab.way(at, to)
      backToMenu = false
      goal = to; route = null; planWait = 0; showWay = 2.4
      if (way < 300 || noCab() || newcomer()) { closePanel(); toast(t.id, `Follow the green arrows to the ${again || !on || on.tour !== t ? 'first' : 'next'} stop.`, 6); return }
      openPanel(t.id, () => [
        { title: 'Take a taxi there', text: `${metres(way)}, the guide pays`, button: 'Get in', act: () => { closePanel(); byCab({ ...to, name: tr(to.name) }, cab.minutes(way)) } },
        { title: 'Go there yourself', text: 'Follow the green arrows, or drive along the purple line.', button: 'Go', act: closePanel },
      ])
      $('cash').hidden = true
    }
    return [
      ...(on ? [{ title: tr(on.tour.id), text: `You are on this walk. Next: ${tr(on.tour.stops[on.n].id)}`, button: 'Go on', act: go(on.tour, false) }, { title: 'Stop this walk', text: 'You can start it again at any time.', button: 'Stop', quiet: true, act: () => { if (goal && goal === guide.target) goal = route = null; guide.stop(); wallet.save() } }] : []),
      ...guide.tours.filter(t => t !== on?.tour).map(t => ({ title: tr(t.id) + (wallet.p.stamps.includes(t.id) ? ' ✓' : ''), text: `${tr(t.about)}. ${t.stops.length} stops, ${metres(t.metres)}${t.tram ? ' and the tram' : ''}`, button: 'Start', act: go(t, true) })),
    ]
  }
  /** The line under each name on the main page: how far you are. */
  function tiles() {
    const put = (id: string, text: string) => { $(id).querySelector('small')!.textContent = tr(text) }, leg = guide.leg
    put('story', story.mission ? story.mission.title : story.nextUp ? `Mission ${story.done + 1} of ${MISSIONS.length}` : 'Complete')
    put('tours', leg ? `Next: ${tr(leg.tour.stops[leg.n].id)}` : `${wallet.p.stamps.length} of ${guide.tours.length} done`)
    put('week', 'See it on any date')
    put('album', `${wallet.p.cards.length} of ${postcards.length} postcards`)
    $('week').hidden = !holy
  }
  $('tours').onclick = () => page('Guided walks', walkRows)
  $('walkmap').onclick = () => { big.hide(); openPanel('Guided walks', walkRows); $('cash').hidden = true }

  const album = (): Row[] => [
    { title: `${wallet.p.cards.length} of ${postcards.length} postcards, ${wallet.p.dishes.length} of ${DISHES.length} dishes`, text: `${wallet.p.rides} taxi rides, best shift ${euro(wallet.p.best)}` },
    { title: `${wallet.p.stamps.length} of ${guide.tours.length} guided walks`, text: 'Choose one in the menu or on the map.' },
    { title: 'Races and deliveries', text: `${wallet.p.deliveries} orders delivered` },
    ...(arena ? [{ title: 'Matches of Real Murcia', text: record() }] : []),
    ...(ground ? [{ title: 'Penalties at La Condomina', text: wallet.p.penalties ? `Best: ${wallet.p.penalties} of ${SHOTS}` : 'Not tried yet' }] : []),
    ...courses.map(t => ({ title: `Race: ${t.id}`, text: wallet.p.races[t.id] ? `${medalName[medal(t, wallet.p.races[t.id])]}, ${secs(wallet.p.races[t.id])} s` : 'Not raced yet' })),
    { title: `${wallet.p.rooms.length} of ${open.length} buildings visited`, text: 'Look for the blue sign above the door.' },
    ...open.filter(q => wallet.p.rooms.includes(q.id)).map(q => ({ title: q.id, text: q.fact })),
    ...postcards.map(c => (wallet.p.cards.includes(c.id) ? { title: c.id, text: c.fact } : { title: 'Not found yet', text: `Look for a green light near ${streetAt(city, c.x, c.z) || 'a sight'}` })),
    ...DISHES.map(d => (wallet.p.dishes.includes(d.id) ? { title: d.name, text: d.about } : { title: 'Not tasted yet', text: whereFor(d.id) })),
  ]
  $('album').onclick = () => page('Album', album)
  /** What the extra button does here, if anything. */
  function chance(): { label: string; go: () => void } | null {
    if (seat) return league && !league.over ? { label: 'Cheer!', go: cheerOn } : null
    const at = driving ?? player
    if (at.y < 0) return null
    const calmNow = !story.mission && taxi.state === 'off' && !delivery.active && !race.running
    if (nap || wash || trip) return null
    const thing = interiors.inside?.home?.near(player)
    if (thing) return THINGS[thing.id]
    if (interiors.inside) return interiors.atCounter(player) ? { label: 'Eat something', go: () => eat({ name: interiors.inside!.id }, DISHES.filter(d => ['marinera', 'pastel', 'zarangollo', 'michirones', 'paparajote'].includes(d.id))) } : interiors.atExit(player) ? { label: 'Go outside', go: leave } : null
    if (!driving && !penalties.on && !race.running && !police.stars && taxi.state === 'off' && !delivery.active && !(story.mission && (story.left !== null || story.now?.do === 'follow' || story.now?.do === 'lose'))) {
      const q = interiors.nearDoor(player)
      if (q) return { label: 'Go inside', go: () => enter(q) }
    }
    if (arena && !driving && !race.running && !story.mission && Math.hypot(arenaDoor.x - player.x, arenaDoor.z - player.z) < 4.5) return { label: 'Tickets', go: () => (police.stars ? say('Lose the police first') : tickets()) }
    if (!driving && !race.running && !taxi.visible) {
      const q = tram.stops.find(o => Math.hypot(o.x - player.x, o.z - player.z) < 3.6)
      if (q && !story.mission && !police.stars) return { label: 'Take the tram', go: () => ride(q) }
    }
    if (penalties.on) return penalties.stage === 'side' ? { label: 'Set the side', go: () => penalties.tap() } : penalties.stage === 'height' ? { label: 'Shoot!', go: () => { penalties.tap(); sound?.kick(player) } } : null
    if (ground && !driving && match.phase !== 'play') {
      const p = toLocal(player)
      if (Math.hypot(p.x - SPOT - 1.6, p.z) < 3) return { label: 'Take penalties', go: () => { penalties.start(); player.pace = 0; waiting.length = toastTime = noticeTime = 0; $('toast').hidden = true } }
    }
    if (story.nextUp && calmNow && (driving ? Math.abs(driving.speed) < 2 && Math.hypot(story.home.road.x - at.x, story.home.road.z - at.z) < 8 : Math.hypot(story.home.x - at.x, story.home.z - at.z) < 4))
      return { label: 'Talk to Lola', go: () => { if (police.stars) say('Lose the police first'); else story.begin(at) } }
    for (const p of places) {
      const d = Math.hypot(p.x - at.x, p.z - at.z)
      const slow = !!driving && Math.abs(driving.speed) < 2, busy = taxi.state !== 'off' || delivery.active || race.running || !!story.mission
      if (p.kind === 'delivery' && slow && !busy && d < 7) return { label: `Load ${SPACE[driving!.kind]} orders`, go: () => delivery.start(driving!) }
      if (p.kind === 'race' && slow && !busy && d < 7) return { label: 'Race here', go: () => { const t = courses.find(o => o.id === p.id); if (t) lineUp(t) } }
      if (p.kind === 'garage' && !race.running && d < (driving ? 7 : 5) && (!driving || Math.abs(driving.speed) < 2)) return { label: 'Open garage', go: () => garage(p) }
    }
    if (race.running) return race.held ? null : { label: 'Quit race', go: endRace }
    if (delivery.active) return driving && Math.abs(driving.speed) < 3 ? { label: 'Stop delivering', go: () => delivery.stop() } : null
    if (story.mission) return story.riddle ? { label: 'Show the way', go: () => story.help() } : null
    const bar = hungry() ? food.at(player) : null
    if (bar) return { label: 'Eat something', go: () => eat(bar, menuOf(bar)) }
    if (driving?.kind === TAXI && taxi.state === 'off' && !coach.on) return { label: 'Start work', go: () => { taxi.start(driving!); say('Pick up your passenger') } }
    if (driving && (taxi.state === 'pickup' || taxi.state === 'leaving')) return { label: 'Stop work', go: () => taxi.stop() }
    return null
  }
  const act = () => { if (running) chance()?.go() }
  $('act').onclick = input.onAct = act
  function collect() {
    const at = driving ?? player
    if (!race.running) for (const c of postcards) { // no sightseeing during a race
      if (wallet.p.cards.includes(c.id) || Math.hypot(c.x - at.x, c.z - at.z) > (driving ? 6 : 3)) continue
      wallet.p.cards.push(c.id)
      wallet.earn(15)
      sound?.arrive()
      letter(c.id, c.fact, `Postcard ${wallet.p.cards.length} of ${postcards.length}, +${euro(15)}`)
      finish()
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
        if (!sound) { sound = new Sound(audio, city); sound.load().catch(() => { sound = null /* no recordings now: play silently, try again after the next pause */ }) }
        void audio.resume()
        sound.volume(0.9)
      } catch { sound = null /* no audio on this device: play silently */ }
    } else if (audio && sound) {
      sound.volume(0)
      hush = window.setTimeout(() => void audio?.suspend(), 350)
    }
  }
  traffic.onHonk = c => sound?.horn(c, 0.3 + dice() * 0.3, 0.86 + ((c.colour * 7) % 9) * 0.035)
  dogs.onBark = (p, size) => sound?.bark(p, size)
  riders.onBell = p => sound?.ring(p)
  walkers.onFall = riders.onFall = terraces.onFall = (p, c) => {
    sound?.thud(p)
    if (c !== driving) return
    police.crime(24)
    taxi.complain('“¡Madre mía! Let me out!”', 0.5)
  }
  input.onHorn = () => {
    if (!running || !driving) return
    sound?.horn(null)
    walkers.honk(driving)
  }
  function listen(dt: number) {
    if (!sound) return
    const at = seat ? { ...fromArena(seat.x, seat.z), y: 0 } : spotOutside()
    sound.stands(league ? Math.min(1, league.noise * 0.55 + league.heat * 0.35 + league.cheer * 0.4) * (league.phase === 'end' && !league.cheer ? 0.4 : 1) : null, dt)
    const room = interiors.inside
    sound.volume(!room ? 0.9 : room.height > 9 ? 0.85 : 0.5)
    if ((placeWait -= dt) < 0) { placeWait = 0.4; place = surroundings(city, at.x, at.z); if (plaza) place.river = Math.min(place.river, Plaza.far(at.x, at.z)) }
    for (const c of cars) { if (c.impact > 1.2 && c.x < 1e5) sound.crash(c, c.impact); c.impact = 0 }
    sound.update({
      x: at.x, z: at.z, yaw, ...place,
      car: driving && driving.y > -1 ? { speed: driving.speed, throttle: input.gas ? 1 : 0, slip: driving.slip, kind: driving.kind === SCOOTER ? 'scooter' : driving.kind === MOTORCYCLE ? 'motorcycle' : driving.kind === KICK ? 'kick' : null } : null,
      traffic: cars.filter(c => c !== driving && (Math.abs(c.speed) > 0.3 || traffic.has(c))).map(c => ({ id: c, x: c.x, z: c.z, speed: c.speed, high: c.bike })),
      people: [...walkers.list, ...terraces.people].filter(p => Math.abs(p.x - at.x) < 28 && Math.abs(p.z - at.z) < 28).length + (ground && Math.hypot(at.x - gate.x, at.z - gate.z) < 130 ? Math.round(match.full * 30) : 0),
      guests: interiors.inside || seat ? 0 : terraces.people.filter(p => p.pose && Math.abs(p.x - at.x) < 16 && Math.abs(p.z - at.z) < 16).length,
      hall: !!interiors.inside && interiors.inside.height > 9,
      night: daylight.night,
      hush: silent,
      siren: police.chasing.map(u => u.car).sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z))[0] ?? null,
    }, dt)
  }

  // ---- quality
  let quality: keyof typeof QUALITY = 'high', ultra: Ultra | null = null
  const pace = new Pace()
  /** most: pixels per point at the start of a setting. chosen: the player picked it. */
  let most = 1, chosen = false, warm = 1.2, slow = 0, frames = 0
  function remember() { try { localStorage.setItem(`${SAVE}-quality`, quality) } catch { /* not remembered */ } }
  function setQuality(q: keyof typeof QUALITY) {
    quality = q
    const s = QUALITY[q]
    most = ratio = Math.min(devicePixelRatio, s.ratio)
    warm = 1.2 // give the new setting a moment before measuring it
    slow = frames = 0
    dark.relief.value = q === 'low' ? 0 : 1
    const shadows = s.shadow > 0
    if (renderer.shadowMap.enabled !== shadows) scene.traverse(o => { if (o instanceof THREE.Mesh) for (const m of [o.material].flat()) m.needsUpdate = true })
    renderer.shadowMap.enabled = sun.castShadow = shadows
    if (shadows && sun.shadow.mapSize.x !== s.shadow) { sun.shadow.mapSize.set(s.shadow, s.shadow); sun.shadow.map?.dispose(); sun.shadow.map = null }
    scenery.quality(q === 'low')
    crowd.folk?.quality(q === 'low' ? 0.6 : 1)
    if (q === 'ultra') ultra ??= new Ultra(renderer)
    else { ultra?.dispose(); ultra = null }
    arena?.quality(q === 'low' ? 0.4 : 1)
    traffic.resize(s.traffic)
    walkers.resize(s.people)
    terraces.quality(s.guests, q === 'low' ? 34 : 62)
    dogs.resize(s.dogs)
    riders.resize(s.riders)
    clutter.quality(q !== 'low')
    grass.quality(q)
    resize()
  }
  let greeted = false, told = false
  // ---- the first minute of a new player
  const coach = new Coach(), typed = matchMedia('(hover:hover) and (pointer:fine)').matches
  /** lead: tell what to do as soon as Lola is near. */
  let looked = 0, lead = false
  coach.onStep = s => {
    if (coach.at === 0) { waiting.length = toastTime = 0; $('toast').hidden = true }
    const [text, small] = $('coach').children
    text.textContent = tr(typed ? s.keys : s.touch)
    small.textContent = `${coach.at + 1} / ${coach.count}`
    $('coach').hidden = false
    ring(s.light)
    if (s.name === 'car') { const c = hail(); goal = c && { name: tr('Your taxi'), x: c.x, z: c.z }; route = null; planWait = 0 }
    if (s.name === 'drive') goal = route = null
    if (s.name === 'lola') { goal = { ...story.home.road, name: 'Lola' }; route = null; planWait = 0 }
  }
  coach.onEnd = finished => {
    $('coach').hidden = true
    ring('')
    if (goal?.name === tr('Your taxi')) goal = route = null
    lead = finished && !story.done
    count(finished ? 'Guide finished' : 'Guide stopped', true)
  }
  $('skip').onclick = () => coach.stop()
  /** A yellow ring around the thing to use now. */
  function ring(id: string) {
    document.querySelector('.lit')?.classList.remove('lit')
    $('swipe').hidden = id !== 'swipe'
    if (id && id !== 'swipe') $(id).classList.add('lit')
  }
  function teach(dt: number, open = false) {
    const at = driving ?? player
    if (lead && !coach.on && Math.hypot(story.home.x - at.x, story.home.z - at.z) < 32) { lead = false; if (!story.mission) toast('Lola', 'Stop in the white light and tap “Talk to Lola”.', 9) }
    if (!coach.on) return
    coach.update({ at, looked, driving: !!driving, map: open, lola: Math.hypot(story.home.x - at.x, story.home.z - at.z), busy: !!(story.mission || race.running || police.stars || seat || delivery.active) }, dt)
  }
  /** A free taxi close to you: one that is parked nearby, or one that comes to the next kerb. */
  function hail(): Vehicle | null {
    const far = (c: { x: number; z: number }) => Math.hypot(c.x - player.x, c.z - player.z), free = cars.filter(c => c.kind === TAXI && !traffic.has(c) && c.owned < 0 && c.y === 0 && c.damage < 0.5).sort((a, b) => far(a) - far(b))
    const car = free[0]
    if (!car || far(car) < 55) return car ?? null
    let best: { x: number; z: number; heading: number } | null = null
    for (const d of [0, 15, 25, 35, 45, 55]) for (let k = 0; k < 10; k++) {
      const s = roads.spot({ x: player.x + Math.cos(k * 0.628) * d, z: player.z + Math.sin(k * 0.628) * d }, true)
      for (const side of [1, -1]) { // beside the lane, so the traffic can pass
        const o = (Math.max(s.w / 2 + 0.3, Math.min(s.w / 4, 2.4) + 2.05)) * side, p = { x: s.x - Math.cos(s.heading) * o, z: s.z + Math.sin(s.heading) * o, heading: s.heading + (side < 0 ? Math.PI : 0) }
        const ends = [-1.6, 0, 1.6].map(l => ({ x: p.x + Math.sin(p.heading) * l, z: p.z + Math.cos(p.heading) * l }))
        if (far(p) < 9 || far(p) > 70 || (best && far(best) <= far(p)) || ends.some(e => !world.isFree(e.x, e.z, 1.15)) || cars.some(c => c !== car && Math.hypot(c.x - p.x, c.z - p.z) < 5.6)) continue
        best = p
      }
    }
    if (best) Object.assign(car, best, { vx: 0, vz: 0, steer: 0, damage: 0 })
    return car
  }
  function play() {
    if (newcomer()) return choose()
    if (!greeted && !story.done && !story.mission && !guide.target) toast('Lola needs a driver', 'She is waiting near Plaza de las Flores. Look for the white light, or open Story in the menu.', 9)
    greeted = true
    if (unseen) { const k = unseen; unseen = null; attend(arena!.places[k.place], GUESTS[games() % GUESTS.length], k) }
    if (homeRoom && !wallet.p.home && !told && !coach.on && !guide.target) { told = true; toast('You have a home', 'A flat under the roof near the Cathedral, on Calle de la Frenería. Look for the blue sign, or tap Home on the map.', 9) }
    count('Play', true)
    iphone.began()
    warm = 1.2
    slow = frames = 0
    running = true
    begun = true
    whole.open()
    camera.clearViewOffset()
    hear(true)
    $('menu').hidden = true
    $('hud').hidden = !!(nap || wash || trip)
    if (history.state !== 'game') try { history.pushState('game', '') } catch { /* not allowed here */ }
    view.focus()
  }
  function pause() {
    endTrip()
    running = false
    hear(false)
    save()
    $('menu').hidden = false
    $('hud').hidden = true
    $('play').textContent = tr('Continue')
    $('note').textContent = tr('Paused. Your progress is saved.')
    tiles()
  }
  // The Back button or gesture of the phone pauses the game first. Only from the menu it leaves the page.
  addEventListener('popstate', () => {
    if (running) pause()
    else if (big.open) closeMap()
    else if (!$('panel').hidden) closePanel()
    else history.back()
  })
  document.addEventListener('visibilitychange', () => { if (document.hidden && running) pause() })
  setInterval(() => running && save(), 15000)

  function save() {
    if (erased) return
    try {
      if (player.y < 0 || (driving && driving.y < 0)) return // keep the last save on dry land
      const at = spotOutside()
      localStorage.setItem(SAVE, JSON.stringify({ v: 1, sample: city.sample, x: at.x, z: at.z, heading: at.heading, hour, home: !!interiors.inside?.home, match: seat && league && league.phase !== 'end' ? league.remember(arena!.places.indexOf(seat)) : null, driving: !!driving, kind: driving?.kind, colour: driving?.colour, owned: driving?.owned }))
      for (const c of cars) if (c.owned >= 0 && wallet.p.cars[c.owned]) wallet.p.cars[c.owned].damage = c.damage
      wallet.save()
    } catch { /* private browsing: play without saving */ }
  }
  function restore() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE) ?? 'null')
      if (s?.v !== 1 || s.sample !== city.sample || ![s.x, s.z, s.heading].every(Number.isFinite)) return
      if (!world.isFree(s.x, s.z, 0.4)) return
      player.x = s.x; player.z = s.z; player.heading = yaw = s.heading
      if (s.hour >= 0 && s.hour < 24) hour = s.hour
      if (arena?.places[s.match?.place]) unseen = s.match
      if (s.home && homeRoom) {
        interiors.inside = homeRoom
        Object.assign(player, { x: homeRoom.start.x, z: homeRoom.start.z - 1.9, heading: Math.PI })
        yaw = Math.PI
        pitch = 0.02
        arrange()
      } else if (s.driving) {
        const o = wallet.p.cars[s.owned]
        const c = o ? new Vehicle(0, 0, 0, o.colour, o.kind) : isBike(s.kind) && STATS[s.kind] ? new Vehicle(0, 0, 0, 0xc8372d, s.kind) : cars[0]
        if (o) { c.owned = s.owned; c.tune = o.tune; c.damage = o.damage; cars.push(c) } else if (isBike(s.kind)) { cars.push(c); c.colour = s.colour ?? c.colour } else if (STATS[s.kind] && s.kind !== POLICE) { c.kind = s.kind; c.colour = s.colour ?? c.colour }
        c.x = s.x; c.z = s.z; c.heading = s.heading
        driving = c
      }
    } catch { /* unreadable save: start fresh */ }
  }

  function nearestCar(): Vehicle | Item | null {
    let best: Vehicle | null = null, reach = 3.4
    for (const c of cars) {
      if (c === story.van) continue
      const d = Math.hypot(c.x - player.x, c.z - player.z) + (c.bike ? 1 : 0) // you must stand closer to a scooter
      if (d < reach && c.y === 0 && Math.abs(c.speed) < 3) { reach = d; best = c }
    }
    return clutter.bike(player, Math.min(1.9, reach - 0.9)) ?? best
  }
  /** A parked scooter from the street becomes one that you can ride. */
  function mount(o: Item) {
    const c = new Vehicle(o.fly?.x ?? o.x, o.fly?.z ?? o.z, o.a, o.c?.getHex() ?? 0xc8372d, o.kind === 'scooter' ? SCOOTER : o.kind === 'motorbike' ? MOTORCYCLE : KICK)
    clutter.remove(o)
    cars.push(c)
    // The city does not fill up with scooters that you left behind.
    const left = cars.filter(q => q.bike && q !== c && q.owned < 0 && !traffic.has(q) && Math.hypot(q.x - c.x, q.z - c.z) > 150)
    if (left.length > 4) cars.splice(cars.indexOf(left[0]), 1)
    return c
  }
  /** Seconds until you are back on your feet after falling off, and how fast you slide. */
  const fall = { time: 0, vx: 0, vz: 0 }
  function tumble(c: Vehicle) {
    const v = Math.min(9, c.thrown), x = c.x + Math.sin(c.heading) * 0.9, z = c.z + Math.cos(c.heading) * 0.9
    Object.assign(player, { x: world.isFree(x, z, 0.35) ? x : c.x, z: world.isFree(x, z, 0.35) ? z : c.z, heading: c.heading, pace: 0, vy: 0 })
    world.push(player, 0.35)
    Object.assign(fall, { time: 2.2, vx: Math.sin(c.heading) * v * 0.45 * Math.sign(c.speed || 1), vz: Math.cos(c.heading) * v * 0.45 * Math.sign(c.speed || 1) })
    c.thrown = 0
    c.tip = 1e9
    driving = null
    endRace()
    say('You fell off')
  }
  function use() {
    if (!running || trip || fall.time > 0) return
    if (seat) return wantHome()
    if (penalties.on) { penalties.stop(); return }
    if (player.y < 0) {
      if (player.y >= WATER_Y) return
      const up = segura?.quay.climb(player), p = up ?? world.climbSpot(player)
      if (p) { player.x = p.x; player.z = p.z; player.y = up?.y ?? 0; player.vy = player.pace = 0 }
      return
    }
    if (driving) {
      if (Math.abs(driving.speed) > 4 || race.held) return
      const p = driving.exitSpot(world)
      if (!p) return
      player.x = p.x; player.z = p.z; player.heading = driving.heading
      driving = null
      endRace()
      sound?.door()
    } else {
      const found = nearestCar()
      if (!found) return
      driving = 'fly' in found ? mount(found) : found
      if (!driving.bike) sound?.door()
      if (!traffic.has(driving)) sound?.start(driving.kind === SCOOTER ? 'scooter' : driving.kind === MOTORCYCLE ? 'motorcycle' : driving.kind === KICK ? 'kick' : null)
      driving.tip = driving.thrown = 0
      const cop = driving.kind === POLICE
      if (traffic.has(driving) || police.has(driving)) { // someone was in it
        traffic.release(driving)
        police.release(driving)
        traffic.resize(QUALITY[quality].traffic)
        police.crime(cop ? 45 : 25)
      } else if (driving.owned < 0 && driving.kind !== TAXI && police.witness(driving)) {
        police.crime(15)
        say(driving.bike ? 'The police saw you take it' : 'The police saw you take that car')
      }
    }
  }

  tram.onBell = p => sound?.tram(p)
  /** A tram pushes a car aside. The procession only stops it. */
  function shove(c: Vehicle, by: { push(p: { x: number; z: number }, r: number): unknown }, soft = false) {
    for (const e of [c.size.axle, -c.size.axle]) {
      const p = { x: c.x + Math.sin(c.heading) * e, z: c.z + Math.cos(c.heading) * e }, x = p.x, z = p.z
      if (!by.push(p, c.size.radius)) continue
      c.x += p.x - x; c.z += p.z - z
      if (soft) { c.vx *= 0.5; c.vz *= 0.5; continue }
      if (Math.hypot(c.vx, c.vz) > 3) c.impact = c.jolt = Math.hypot(c.vx, c.vz) * 0.6
      c.vx *= 0.7; c.vz *= 0.7
    }
  }
  /** The procession walks at night, while you have time for it. */
  function stepMarch(me: { x: number; z: number }) {
    if (tonight && hour >= 5 && hour < 22 && !trip) tonight = false
    const h = now24(), on = marching(), m = march!, was = m.out
    m.step(STEP, me, on && (h >= 22 || h < 5), !busy() && !interiors.inside && !police.stars, hidden)
    if (!on && m.out && !begun) m.out = false
    if (m.out !== closed) {
      closed = m.out
      const shut = closed ? m.closed(roads) : null
      traffic.close(shut)
      riders.shut = shut
    }
    silent = m.out && !interiors.inside ? m.hush(me) : 0
    if (!m.out && !was) return
    if (driving) shove(driving, m, true)
    else if (player.y === 0) { m.push(player, 0.3); for (const w of watching) { const dx = player.x - w.x, dz = player.z - w.z, d = Math.hypot(dx, dz); if (d < 0.5 && d > 1e-3) { player.x += (dx / d) * (0.5 - d); player.z += (dz / d) * (0.5 - d) } } world.push(player, 0.35, STREET | LOOSE) }
    if (!shownMarch && m.far(me) < 16 && begun) {
      shownMarch = true
      toast('The silence procession', 'The lights go out and the whole street is silent. Read more in the menu, under Semana Santa.', 7)
    }
  }
  let crowded = false // extra traffic around the ground
  let rode: Vehicle | null = null // the vehicle of the last step
  // ---- one fixed step
  function step() {
    if (!nap && !wash && !seat && !penalties.on) { const bang = clutter.step(STEP, driving || player.y < 0 ? null : player, driving); if (bang) sound?.crash({ x: (driving ?? player).x, z: (driving ?? player).z }, bang) }
    if (nap || wash) return // the city waits while you sleep or take a shower
    if (seat && league) { // and while you watch football
      league.step(STEP)
      hour = (hour + (STEP / 60) * 0.34) % 24
      if (league.over && league.time > 28) goHome()
      return
    }
    if (penalties.on) {
      penalties.step(STEP)
      Object.assign(player, toWorld(penalties.shooter.x, penalties.shooter.z), { heading: headingOf(-1, 0), pace: penalties.stage === 'fly' ? 3 : 0 })
      if (penalties.stage === 'fly') player.stride += 0.16
    } else if (driving) {
      const throttle = (input.gas ? 1 : 0) - (input.brake ? 1 : 0)
      const before = driving.y
      driving.step(STEP, { throttle, steer: input.moveX, handbrake: input.handbrake }, world)
      if (before > WATER_Y && driving.y <= WATER_Y) { splash.at(driving.x, driving.z, 1.8); sound?.splash(driving, 1.8) }
      if (driving.wet > 0.7) { // the driver floats out of the sinking car
        Object.assign(player, { x: driving.x, z: driving.z, y: AFLOAT, vy: 0, pace: 0, heading: driving.heading })
        world.push(player, 0.35, RIVER)
        const sunk = driving
        driving = null
        endRace()
        if (story.carry && story.mission) story.fail('Your load is in the river')
        say(sunk.bike ? 'Swim to a bank to climb out' : 'Your car is sinking! Swim to the bank.')
      }
      else if (driving.bike && driving.thrown) tumble(driving)
    } else if (fall.time > 0) { // lying on the ground
      fall.time -= STEP
      const from = { x: player.x, z: player.z }
      player.x += fall.vx * STEP; player.z += fall.vz * STEP
      fall.vx *= Math.exp(-3 * STEP); fall.vz *= Math.exp(-3 * STEP)
      world.push(player, 0.35)
      rock?.walk(from, player)
      player.pace = 0
      player.down += ((fall.time > 0.5 ? 1 : 0) - player.down) * Math.min(1, STEP * 9)
      if (fall.time <= 0) player.down = 0
    } else {
      const size = Math.min(1, Math.hypot(input.moveX, input.moveY))
      const floor = segura?.quay.floor(player) ?? null, swims = floor === null && player.y <= AFLOAT + 0.05, inRiver = floor === null ? player.y < 0 || world.overWater(player.x, player.z) : player.y > floor + 0.25
      const target = size > 0.12 ? size * (swims ? (input.run ? 3.4 : 2) : input.run ? (energy > 0 ? 9 : 7.2) : 3) : 0
      player.pace += (target - player.pace) * (swims ? 0.05 : inRiver ? 0.01 : 0.18)
      const how = !swims && (inRiver || floor !== null) ? settle(player, floor, STEP, AFLOAT) : null
      if (how === 'splash') { splash.at(player.x, player.z, 1); sound?.splash(player, 1); say('Swim to a bank to climb out') }
      if (how === 'land') sound?.step('hard', 6)
      const flat = swims && target ? 1 : 0
      player.flat += (flat - player.flat) * 0.07
      if (target) {
        const fx = Math.sin(yaw), fz = Math.cos(yaw)
        const dx = fx * input.moveY - fz * input.moveX, dz = fz * input.moveY + fx * input.moveX
        player.heading = turnTo(player.heading, Math.atan2(dx, dz), 0.2)
      }
      const from = { x: player.x, z: player.z }
      player.x += Math.sin(player.heading) * player.pace * STEP
      player.z += Math.cos(player.heading) * player.pace * STEP
      if (player.y === 0) for (const c of cars) keepOut(player, c)
      solids.step(player); world.push(player, 0.35, player.y < -0.6 ? (floor === null ? RIVER : QUAY) : STREET | LOOSE)
      if (player.y < 0 && player.y > -0.5 && !world.overWater(player.x, player.z)) player.y = player.vy = 0 // from the last step to the street
      rock?.walk(from, player)
      const beat = Math.floor((player.stride + 1.2) / Math.PI)
      player.stride += player.pace * STEP * 2.3 + (swims ? 0.02 : 0)
      if (Math.floor((player.stride + 1.2) / Math.PI) !== beat && player.pace > 0.6 && (swims || !inRiver))
        sound?.step(swims ? 'water' : world.stepHeight(player) ? 'hard' : (rock?.at(player.x, player.z) ?? 0) > 0.2 ? 'grass' : surfaceAt(city, player.x, player.z), player.pace)
    }
    const me = spotOutside()
    interiors.step(STEP, player)
    energy -= STEP
    hour = advance(hour, silent > 0.3 ? STEP * 0.12 : STEP) // the night waits while you watch the procession
    const late = isNight(now24())
    traffic.share = late ? 0.55 : 1
    walkers.share = late ? 0.4 : 1
    riders.share = late ? 0.4 : 1
    taxi.night = late
    signals.step(STEP, driving)
    traffic.guest = driving
    if (rode !== driving) { if (rode) rode.ridden = false; rode = driving; if (rode) rode.ridden = true }
    const people = [...walkers.list, ...police.units.flatMap(u => u.officer ?? []), ...(taxi.visible ? [taxi.visible] : []), ...delivery.people, ...story.folk, ...match.fans.map(f => f.p), ...terraces.people.filter(p => !p.pose), ...riders.list.filter(p => p.lying > 0)]
    motorway.step(STEP, me)
    tram.step(STEP, me, cars, driving ? [...walkers.list, ...riders.list] : [...walkers.list, ...riders.list, player])
    if (driving) shove(driving, tram)
    else if (player.y === 0) tram.push(player, 0.35)
    if (march) stepMarch(me)
    traffic.riders = riders.list.map(p => ({ x: p.bike.x, z: p.bike.z, heading: p.bike.heading, v: p.v, still: p.still, to: p.to, dist: p.dist, last: p.last }))
    if (march?.out) for (const p of march.points()) people.push({ ...p, pace: 1 } as unknown as (typeof people)[0])
    traffic.step(STEP, me, driving ? people : [...people, player], hidden)
    lawAndOrder()
    police.step(STEP, me, driving, hidden)
    delivery.step(STEP, driving)
    if (ground) {
      const near = Math.hypot(me.x - gate.x, me.z - gate.z) < 230
      if (near !== crowded) { crowded = near; traffic.resize(QUALITY[quality].traffic + (near ? 8 : 0)) }
      match.step(STEP, me, near, penalties.on || (match.phase !== 'play' && !driving && Math.hypot(toLocal(player).x - SPOT, toLocal(player).z) < 6), hidden)
    }
    race.step(STEP, driving)
    story.step(STEP, driving, me, police.stars, hidden)
    taxi.step(STEP, driving?.kind === TAXI ? driving : null, me)
    const walking = !driving && player.y === 0 && !interiors.inside
    walkers.step(STEP, me, walking, cars, hidden)
    riders.step(STEP, me, cars, walking ? [...people, player] : people, hidden)
    terraces.step(STEP, me, now24(), cars)
    dogs.step(STEP, walkers.list, walking ? player : null)
    const led = new Set([...traffic.pilots, ...police.units].map(p => p.car))
    if (story.van) led.add(story.van)
    for (const c of cars) if (c !== driving && c.moving && !led.has(c)) {
      if (c.thrown) { c.tip = 1e9; c.thrown = 0 } // a parked motorcycle falls over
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
  let dist = 6, level = 0
  let zoom = 0
  /** From your seat. The view follows the ball until you look somewhere else. */
  function watch(dt: number) {
    const p = fromArena(seat!.x, seat!.z), l = league!, tall = camera.aspect < 1, up = l.cheer > 0.5 || l.phase === 'warm' ? 1.62 : 1.18
    zoom += ((input.run ? 1 : 0) - zoom) * (1 - Math.exp(-7 * dt))
    const wide = tall ? 68 : 50, fov = wide - zoom * (wide - (tall ? 24 : 15))
    yaw -= input.lookX * 0.006 * (fov / wide)
    pitch = Math.max(-0.5, Math.min(0.9, pitch + input.lookY * 0.004 * (fov / wide)))
    lookIdle = input.lookX || input.lookY || input.looking ? 0 : lookIdle + dt
    input.lookX = input.lookY = 0
    level += (up - level) * (1 - Math.exp(-4 * dt))
    camera.position.set(p.x, seat!.y + level, p.z)
    if (lookIdle > 1.6) {
      const b = fromArena(l.ball.x * 0.94, l.ball.z * 0.9), dx = b.x - p.x, dz = b.z - p.z, k = 1 - Math.exp(-(2.4 + zoom * 2) * dt)
      yaw = turnTo(yaw, Math.atan2(dx, dz), k)
      pitch += (Math.atan2(camera.position.y - 1 - l.ball.y * 0.5, Math.hypot(dx, dz)) - (tall ? 0.02 : 0.03) - pitch) * k
    }
    camera.lookAt(p.x + Math.sin(yaw) * Math.cos(pitch), camera.position.y - Math.sin(pitch), p.z + Math.cos(yaw) * Math.cos(pitch))
    camera.fov = fov
    camera.updateProjectionMatrix()
  }
  /** Seconds left in which the camera turns towards the next stop of a walk. */
  let showWay = 0
  function moveCamera(dt: number) {
    if (seat) return watch(dt)
    const t = driving ?? player
    yaw -= input.lookX * 0.006
    looked += Math.abs(input.lookX) * 0.006
    pitch = Math.max(-0.75, Math.min(1.1, pitch + input.lookY * 0.004))
    lookIdle = input.lookX || input.lookY || input.looking ? 0 : lookIdle + dt
    input.lookX = input.lookY = 0
    if (driving && lookIdle > 1.2 && Math.abs(driving.speed) > 1.5) {
      yaw = turnTo(yaw, driving.heading + (driving.speed < -1.5 ? Math.PI : 0), 1 - Math.exp(-3.2 * dt))
      pitch += (0.24 - pitch) * (1 - Math.exp(-2 * dt))
    }
    // The guide turns you towards the arrows, but only while you stand still.
    if (showWay > 0) {
      showWay -= dt
      const to = goal && goal === guide.target && route ? arrows(route.points)[2] : null
      if (driving || !lookIdle || player.pace > 0.3 || input.moveX || input.moveY) showWay = 0
      else if (to) { const a = Math.atan2(to.x - player.x, to.z - player.z); yaw = turnTo(yaw, a, 1 - Math.exp(-4 * dt)); player.heading = turnTo(player.heading, a, 1 - Math.exp(-6 * dt)); pitch += (0.16 - pitch) * (1 - Math.exp(-3 * dt)) }
    }
    // On foot the camera swings behind you too, unless you have just looked around yourself.
    if (!driving && lookIdle > 0.7 && player.pace > 0.4) yaw = follow(yaw, player.heading, player.pace, dt)
    if (penalties.on) { // from behind the ball
      const p = toWorld(SPOT + 6.2, 1.5), a = toWorld(-PITCH.x, 0)
      camera.position.set(p.x, 2.1, p.z)
      camera.lookAt(a.x, 1.15, a.z)
      camera.fov = camera.aspect < 1 ? 62 : 44
      camera.updateProjectionMatrix()
      yaw = headingOf(-1, 0)
      return
    }
    const fast = driving ? Math.min(1, Math.abs(driving.speed) / 36) : 0
    if (nap && !nap.done) { // beside the bed
      const o = homeRoom!.home!.bed
      camera.position.set(o.x - 1.5, 1.75, o.z + 1.9)
      camera.lookAt(o.x + 0.9, 0.55, o.z)
      camera.fov = camera.aspect < 1 ? 74 : 52
      camera.updateProjectionMatrix()
      return
    }
    if (wash) { // from the door of the bathroom
      const o = homeRoom!.home!.bath.watch
      camera.position.set(o.x, o.y, o.z)
      camera.lookAt(o.to.x, o.to.y, o.to.z)
      camera.fov = camera.aspect < 1 ? 78 : 54
      camera.updateProjectionMatrix()
      return
    }
    const room_ = interiors.inside, want = room_ && room_.height < 5 ? 3.1 : driving ? (driving.bike ? 4.9 : 6.6) + fast * 2.2 : 4.6
    // Follows falls smoothly and stays just above the water while swimming.
    level += ((driving ? driving.y : player.y < WATER_Y ? player.y + 0.75 : player.y < 0 ? player.y : rise(player)) - level) * (1 - Math.exp(-9 * dt))
    const eye = (driving ? 1.5 : 1.55) + level, low = level < -1 ? WATER_Y + 0.4 : 0.5
    // Below the horizon the camera stays put and tilts up instead, to see towers and facades.
    const tilt = Math.max(-0.04, pitch), up = tilt - pitch
    const back = Math.cos(tilt) * want
    const end = { x: t.x - Math.sin(yaw) * back, z: t.z - Math.cos(yaw) * back }
    const room = world.clear(t, end, eye + Math.sin(tilt) * want, level < -1 ? RIVER : STREET)
    const allowed = room < 1 ? Math.max(0.7, want * room - (level < -1 ? 0.25 : 0.45)) : want
    dist = allowed < dist ? allowed : dist + (allowed - dist) * (1 - Math.exp(-4 * dt))
    let lift = 0 // On the rock and at the river the camera looks over the ground behind you, and comes closer in front of a cliff.
    const deep = level < -0.05, ground = (x: number, z: number) => deep && world.overWater(x, z) ? segura?.quay.floor({ x, z, y: 0, vy: 0 }) ?? WATER_Y : rise({ x, z })
    if ((rock || deep) && !room_) for (let d = 0.6; d <= dist; d += 0.2) {
      const over = (ground(t.x - Math.sin(yaw) * Math.cos(tilt) * d, t.z - Math.cos(yaw) * Math.cos(tilt) * d) + 0.45 - eye - Math.sin(tilt) * d) / d
      if (over > 0.42) { dist = Math.max(0.9, d - 0.2); break }
      lift = Math.max(lift, over)
    }
    // With the wall of the river right behind you, it looks over your head.
    const above = deep && !driving ? Math.max(0, Math.min(1, (2.4 - dist) / 1.3)) * 0.8 : 0
    camera.position.set(
      t.x - Math.sin(yaw) * Math.cos(tilt) * dist,
      Math.max(low, eye + (Math.sin(tilt) + lift) * dist + (driving ? Math.max(0, 3.4 - dist) * 0.55 : above)),
      t.z - Math.cos(yaw) * Math.cos(tilt) * dist)
    const cover = room_ ? room_.height : toros && !driving ? ringCeiling(player) : null
    if (cover) camera.position.y = Math.min(camera.position.y, cover - 0.4)
    camera.lookAt(t.x, eye + Math.tan(up) * dist + above * 0.7, t.z)
    camera.fov = (camera.aspect < 1 ? 74 : 60) + fast * 12
    camera.updateProjectionMatrix()
  }
  /** Before the first game the main page shows a slow flight around the Cathedral, or around the place where you stopped. */
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (calm) wind.force.value = 0
  const cathedral = { x: city.spawn[0] + (city.sample ? 0 : 74), z: city.spawn[1] - (city.sample ? 0 : 24) }, resume = spotOutside()
  // On Low, keep the 170 m needed to start playing inside the 350 m loaded for the menu.
  const sight = Math.hypot(resume.x - cathedral.x, resume.z - cathedral.z) > (initial === 'low' ? 180 : 650) ? { x: resume.x, z: resume.z } : cathedral
  /** The place on the roof of your house from which the terrace looks at the Cathedral. */
  const ROOF = city.sample ? [city.spawn[0], 22, city.spawn[1]] : [-150, 25.5, -17]
  let flight = 3.55
  function tour(dt: number) {
    if (!calm) flight += dt * 0.045
    const tall = camera.aspect < 1, far = tall ? 235 : 205
    camera.position.set(sight.x + Math.sin(flight) * far, 62 + Math.sin(flight * 1.7) * 9, sight.z + Math.cos(flight) * far)
    camera.lookAt(sight.x, tall ? 40 : 37, sight.z)
    camera.fov = tall ? 58 : 42
  }
  /** Moves the picture aside, so the text of the main page does not cover it. */
  function aside() {
    const tall = camera.aspect < 1
    camera.setViewOffset(innerWidth, innerHeight, tall ? 0 : -innerWidth * 0.2, tall ? innerHeight * 0.1 : 0, innerWidth, innerHeight)
  }
  let tiled = 0
  let quiet = 0, dimmed = 0
  const figures: Figure[] = [], LAMP = new THREE.Color('#f2f6ff')
  /** Draws the city from the roof once, and hands the picture to the terrace. */
  function lookOut() {
    const keep = { p: camera.position.clone(), q: camera.quaternion.clone(), fov: camera.fov, aspect: camera.aspect, ...(camera.view?.enabled ? { view: { ...camera.view } } : {}) }, room = interiors.inside, was = begun
    camera.clearViewOffset()
    HomeParts.aim(camera, ROOF, [cathedral.x, cathedral.z])
    interiors.inside = null
    begun = false
    draw(0)
    room!.home!.look(renderer.domElement)
    interiors.inside = room
    begun = was
    camera.position.copy(keep.p); camera.quaternion.copy(keep.q)
    camera.fov = keep.fov; camera.aspect = keep.aspect
    if (keep.view) camera.setViewOffset(keep.view.fullWidth, keep.view.fullHeight, keep.view.offsetX, keep.view.offsetY, keep.view.width, keep.view.height)
    camera.updateProjectionMatrix()
  }
  function draw(dt: number) {
    lens.set(camera)
    if (interiors.inside?.home && begun && (viewAge += dt) > 25) { viewAge = 0; lookOut() }
    const at = seat ? { ...fromArena(0, 0), heading: 0 } : begun || choosing ? driving ?? player : { ...sight, heading: 0 }, eye = camera.position
    heaven.dome.position.set(eye.x, 0, eye.z)
    // The terrace looks towards -z, the real view towards the Cathedral: turn the sky, so the clouds fit together.
    heaven.dome.rotation.y = interiors.inside?.home ? Math.PI - Math.atan2(cathedral.x - ROOF[0], cathedral.z - ROOF[2]) : 0
    const h = now24()
    daylight.set(h)
    fog.far = scenery.fog(!begun && !choosing)
    heaven.set(daylight, fog.far)
    horizon?.draw(daylight, !seat && !interiors.inside)
    rock?.draw(camera, !seat && !interiors.inside, daylight.night)
    fog.color.copy(daylight.fog)
    fill.color.copy(daylight.sky); fill.groundColor.copy(daylight.earth); fill.intensity = daylight.fill
    sun.color.copy(daylight.sun); sun.intensity = daylight.power
    const indoors = !!interiors.inside
    indoorSun.intensity = indoors ? 1.25 : 0
    if (seat) { fill.color.lerp(LAMP, daylight.night); fill.groundColor.lerp(LAMP, daylight.night * 0.6); fill.intensity += daylight.night * 1.15; sun.color.lerp(LAMP, daylight.night); sun.intensity += daylight.night * 0.6 } // floodlights
    quiet += (silent * daylight.night - quiet) * Math.min(1, dt * 1.5)
    if (quiet > 0.01) { fill.intensity *= 1 - 0.42 * quiet; sun.intensity *= 1 - 0.3 * quiet } // the street lights are off
    scenery.group.visible = !seat // nothing of the city can be seen from the stands
    if (interiors.inside?.home) { indoorSun.intensity = 1.35 - daylight.night * 0.3; tiled += ((interiors.inside.home.see(player, quality !== 'low') ? 1 : 0) - tiled) * Math.min(1, dt * 4) }
    if (indoors) { fill.color.set('#fff1dc'); fill.groundColor.set(interiors.inside?.home ? '#dccbb4' : '#a8896a'); fill.intensity = interiors.inside?.home ? 1.95 - daylight.night * 0.45 : 1.95; sun.intensity = 0 }
    if (interiors.inside?.home) { fill.color.lerp(LAMP, tiled * 0.7); fill.groundColor.lerp(LAMP, tiled * 0.45); fill.intensity += tiled * 0.9 } // white tiles make a bright room
    dark.night.value = daylight.night * (1 - 0.84 * quiet) // shops and windows too
    dark.high.value.copy(daylight.top); dark.low.value.copy(daylight.low)
    dark.awake.value = h > 12 ? Math.max(0.12, 0.62 - Math.max(0, h - 21.5) * 0.17) : h < 5 ? 0.1 : 0.3 // people go to bed
    fleet.shine(1 - daylight.night * 0.86)
    scenery.water.envMapIntensity = 0.8 - daylight.night * 0.68
    filmTime(renderer, indoors ? 0 : daylight.golden, indoors ? 0 : daylight.night)
    const SUN = daylight.dir
    // The shadow area follows a point ahead of the player, in whole texels so edges do not crawl.
    if (sun.castShadow) {
      const wide = choosing ? 30 : begun ? 72 : 150, texel = (wide * 2) / sun.shadow.mapSize.x, ahead = begun && !seat && !choosing ? 34 : 0, box = sun.shadow.camera
      if (box.right !== wide) { box.left = box.bottom = -wide; box.right = box.top = wide; box.updateProjectionMatrix() }
      const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN).normalize(), up = new THREE.Vector3().crossVectors(SUN, right)
      const p = new THREE.Vector3(at.x + Math.sin(yaw) * ahead, rise(at), at.z + Math.cos(yaw) * ahead)
      const u = Math.round(p.dot(right) / texel) * texel, v = Math.round(p.dot(up) / texel) * texel
      sun.target.position.copy(right.multiplyScalar(u)).addScaledVector(up, v).addScaledVector(SUN, p.dot(SUN))
      sun.position.copy(sun.target.position).addScaledVector(SUN, 230)
    } else {
      sun.target.position.set(at.x, 0, at.z)
      sun.position.copy(sun.target.position).addScaledVector(SUN, 230)
    }
    scenery.detail(at.x, at.z, QUALITY[quality].detail)
    fleet.draw(motorway.cars.length ? [...cars, ...motorway.cars] : cars, eye, dt, c => police.has(c) && !!police.stars)
    bikes.draw(cars, eye, dt)
    signals.draw(scene, eye)
    tram.draw(eye, daylight.night)
    plaza?.draw(eye, now / 1000, daylight.night); redonda?.draw(eye, daylight.night); avenue?.draw(eye, player); malecon?.draw(eye); silk?.draw(eye, now / 1000); cloister?.draw(eye)
    squares?.draw(eye, driving ?? player, now / 1000)
    gardens?.draw(eye)
    florida?.draw(eye, now / 1000)
    glorieta?.draw(eye, now / 1000)
    flores?.draw(eye, driving ?? player, now / 1000)
    puentes?.draw(eye); calatrava?.draw(eye); baths?.draw(eye); catalina?.draw(eye, driving ?? player); clara?.draw(eye); eulalia?.draw(eye); centre?.draw(eye); dig?.draw(eye)
    segura?.draw(eye, now / 1000)
    toros?.draw(eye); around?.draw(eye); rampart?.draw(eye); carvings?.draw(eye)
    if (!interiors.inside && !seat) { clutter.draw(eye, driving ?? player); dogs.draw(eye); riders.draw(eye) }
    wind.time.value = (now / 1000) % 3600
    grass.mesh.visible = !interiors.inside && !seat && grass.count > 0
    if (!interiors.inside && !seat) grass.draw(eye, driving ?? player, driving ? driving.half + 0.55 : 0.55)
    fans.draw(daylight.night)
    if (march) {
      if (now - dimmed > 250 || now < dimmed) { dimmed = now; lights.dim(march.out ? p => march!.dark(p) : null, eye) }
      if (!interiors.inside && !seat) art!.draw(eye, now / 1000, daylight.night, quality === 'low')
      else art!.group.visible = false
    }
    lights.draw(daylight.night, cars, driving, eye, c => (c.bike ? bikeLamps(c.kind) : CarFleet.lens(c)))
    if (driving && driving.damage > 0.45 && Math.random() < dt * 14 * driving.damage) puffs.push({ x: driving.x + Math.sin(driving.heading) * 1.6, y: 0.9 + driving.y, z: driving.z + Math.cos(driving.heading) * 1.6, age: 0 })
    smoke.begin()
    const pm = new THREE.Matrix4()
    for (const p of puffs) { p.age += dt; p.y += dt * 1.3; const k = 0.5 + p.age * 1.7; smoke.add(pm.makeScale(k, k, k).setPosition(p.x, p.y, p.z)) }
    while (puffs.length && puffs[0].age > 1.8) puffs.shift()
    smoke.end()
    const lead = !busy() && !interiors.inside ? guide.target : null
    const marks = [
      ...(lead ? [{ x: lead.x, y: rise(lead), z: lead.z, colour: '#25d366', size: 1.9 }] : []),
      ...postcards.filter(c => !wallet.p.cards.includes(c.id)).map(c => ({ x: c.x, y: rise(c), z: c.z, colour: '#39d07a', size: 1.3 })),
...(race.running ? [] : places.map(p => ({ x: p.x, z: p.z, colour: { garage: '#3aa0ff', delivery: '#19c9b0', race: '#ff4f8b' }[p.kind], size: 2.6 }))),
    ]
    if (hungry()) for (const e of food.fresh(player, wallet.p.dishes)) marks.push({ x: e.x, z: e.z, colour: '#ff9d3a', size: 0.55 })
    if (story.nextUp && !story.mission && !race.running) marks.push({ x: story.home.road.x, z: story.home.road.z, colour: '#ffffff', size: 2.2 })
    trail.draw(lead && goal === lead && route && !driving && begun ? arrows(route.points) : [], rise, now / 1000)
    if (story.target) marks.push({ x: story.target.x, z: story.target.z, colour: '#ffffff', size: story.now?.do === 'follow' ? 1.5 : 2.6 })
    if (taxi.target) marks.push({ x: taxi.target.x, z: taxi.target.z, colour: taxi.state === 'ride' ? '#b05cff' : '#ffd94d', size: 3 })
    for (const o of delivery.orders) if (o.done < 0) marks.push({ x: o.x, z: o.z, colour: '#b05cff', size: 2.6 })
    if (race.track) race.track.gates.slice(race.gate, race.gate + 3).forEach((g, i) => marks.push({ x: g.p.x, z: g.p.z, colour: i ? '#ffb3cc' : '#ff4f8b', size: i ? g.w * 0.35 : g.w * 0.55 + 1 }))
    if (ground && !penalties.on && match.phase !== 'play') { const p = toWorld(SPOT + 1.6, 0); marks.push({ x: p.x, z: p.z, colour: '#ff5a3c', size: 1.4 }) }
    ground?.draw({ eye, time: now / 1000, full: match.full, cheer: match.cheer, ball: penalties.on ? penalties.ball : match.phase === 'play' ? match.ball : null, aim: penalties.on && penalties.stage !== 'fly' && penalties.stage !== 'rest' ? penalties.aim : null, board: match.board })
    if (arena) {
      const l = league, b = l ? { left: MURCIA.short, right: l.guest.short, score: l.phase === 'warm' ? '20:30' : `${l.score[0]}-${l.score[1]}`, line: l.phase === 'warm' ? '¡Bienvenidos!' : l.phase === 'break' ? 'Descanso' : l.phase === 'end' ? 'Final' : `${l.minute}'`, a: MURCIA.shirt, b: l.guest.shirt } : { left: MURCIA.short, right: '', score: clock(KICKOFF), line: 'Próximo partido', a: MURCIA.shirt, b: 0x1a2430 }
      arena.draw({ eye, time: now / 1000, full: l ? (l.phase === 'end' ? Math.max(0.12, 1 - Math.max(0, l.time - 9) / 14) : 1) : 0, cheer: l ? Math.min(1, l.cheer + (l.running ? Math.max(0, l.noise - 0.75) * 0.5 : 0)) : 0, sad: l?.groan ?? 0, ball: l && l.phase !== 'end' ? l.ball : null, board: b, seat })
    }
    for (const s of [...signs, ...tramSigns, ...(arenaSign ? [arenaSign] : [])]) { // larger from afar, so they can be read across a square
      const d = Math.hypot(s.position.x - eye.x, s.position.z - eye.z), k = Math.max(1, Math.min(2.4, d / 12))
      s.visible = begun && !seat && quiet < 0.5 && d < 110 && d > 4.4 && world.clear(at, s.position, 2.5) === 1
      s.scale.set(2.9 * k, k, 1)
      s.position.y = 2.8 + k * 0.5
    }
    if (arena && !race.running) marks.push({ x: arenaDoor.x, z: arenaDoor.z, colour: '#ff3b45', size: 1.5 })
    if (!race.running && !penalties.on) for (const q of interiors.rooms) marks.push({ x: q.door.x, z: q.door.z, colour: q.home ? '#ff7a59' : '#ffe2a0', size: 1.1 })
    beacons.draw(begun ? (quiet > 0.5 ? marks.slice(0, lead ? 1 : 0) : marks) : [], eye, now / 1000)
    const sway = player.y <= AFLOAT + 0.05 ? Math.sin(now / 500) * 0.05 : 0
    figures.length = 0
    if (!driving && !seat) figures.push({ ...player, y: player.y + sway + (player.y === 0 ? rise(player) : 0), me: true })
    if (driving?.bike) figures.push({ ...player, me: true, ...bikes.seat(driving), y: driving.y, heading: driving.heading, pace: 0, down: 0, flat: 0, pose: bikes.pose(driving, driving.kind === KICK ? 0xf1efe8 : driving.colour) })
    if (!interiors.inside && !seat) figures.push(...bikes.riders(cars, eye))
    watching.length = 0
    if (march && !interiors.inside && !seat) { // on Low every third one
      const reach = quality === 'low' ? 38 : 62, every = quality === 'low' ? 3 : 1
      for (const w of march.watchers) if (w.here && w.n % every === 0 && Math.hypot(w.x - eye.x, w.z - eye.z) < reach) watching.push(spectator(w))
      figures.push(...watching)
    }
    for (const p of walkers.list) if (p.x < 1e5) p.y = world.stepHeight(p) // up on the Malecón, and on steps
    crowd.draw([...figures, ...(league ? league.people : queue), ...(taxi.visible ? [taxi.visible] : []), ...delivery.people, ...story.folk, ...match.people, ...(penalties.on ? [penalties.keeper] : []), ...(interiors.inside?.people ?? []), ...police.units.flatMap(u => u.officer ?? []), ...(choosing ? walkers.list.filter(p => Math.hypot(p.x - eye.x, p.z - eye.z) > 6) : walkers.list), ...(seat || interiors.inside ? [] : [...terraces.people, ...riders.list])], eye)
    splash.update(dt)
    paint()
  }
  function paint() {
    if (ultra) ultra.render(scene, camera, interiors.inside ? 0.15 : daylight.night, interiors.inside ? 0.6 : 1)
    else renderer.render(scene, camera)
  }
  function say(text: string) { notice = tr(text); noticeTime = 4 }
  function metres(m: number) { return m < 1000 ? `${Math.round(m / 10) * 10}\u00a0m` : `${(m / 1000).toLocaleString(language, { maximumFractionDigits: 1 })}\u00a0km` }
  /** The line under the street name during a mission. */
  function mission() {
    const s = story.now
    if (!s) return ''
    const parts = [tr(s.do === 'find' ? 'Solve the riddle' : s.task)]
    if (goal && route) parts.push(metres(route.metres))
    if (story.left !== null) parts.push(`${Math.floor(story.left / 60)}:${String(Math.floor(story.left % 60)).padStart(2, '0')}`)
    if (story.whole < 1) parts.push(`${tr(story.carry)} ${Math.round(story.whole * 100)}%`)
    return parts.join(', ')
  }
  let hudWait = 0, planWait = 0, wasSeat: Seat | null = null
  let edgeWait = 0
  function hud(dt: number) {
    if ((edgeWait -= dt) < 0 && !interiors.inside && world.atEdge(driving ?? player, 1.6)) { edgeWait = 8; say('The map ends here') }
    noticeTime -= dt
    teach(dt)
    if (!reading() && !coach.on && (toastTime -= dt) < 0) {
      $('toast').hidden = true
      const next = waiting.shift()
      if (next) toast(...next)
    }
    if ((planWait -= dt) < 0) { planWait = 1; plan() }
    if ((hudWait -= dt) > 0) return
    hudWait = 0.08
    collect()
    if (!busy() && !interiors.inside && !trip) guide.step(driving ?? player, driving ? 5.6 : 2.9)
    if (!interiors.inside) welcome(driving ?? player)
    if (arena && !invited && !seat && !race.running) { const p = driving ?? player; if (Math.hypot(p.x - arenaDoor.x, p.z - arenaDoor.z) < 170) { invited = true; toast(ARENA, 'The home of Real Murcia. Buy a ticket at the red light, in front of the main entrance.', 8) } }
    const at = spotOutside()
    map.draw(at.x, at.z, yaw, at.heading, cars, goal, route)
    $('street').textContent = seat ? ARENA : interiors.inside ? tr(interiors.inside.id) : at.y < 0 ? 'Río Segura' : plaza && Plaza.far(at.x, at.z) < 46 ? PLAZA : streetAt(city, at.x, at.z)
    $('notice').hidden = noticeTime <= 0
    $('notice').textContent = notice
    $('goal').textContent = league ? (league.phase === 'warm' ? '' : tr(`${MURCIA.name} ${league.score[0]} - ${league.score[1]} ${league.guest.name}, ${league.phase === 'break' ? 'half-time' : league.phase === 'end' ? 'full time' : `${league.minute}'`}, noise ${Math.round(league.noise * 100)}%`)) : race.track ? tr(`Gate ${Math.min(race.gate + 1, race.track.gates.length)} of ${race.track.gates.length}, ${secs(race.time)} s`) : penalties.on ? tr(`Penalty ${penalties.shot} of ${SHOTS}, goals: ${penalties.goals}`) : story.mission ? mission() : delivery.active && route ? tr(`Delivery, ${metres(route.metres)}, food ${Math.round(delivery.warm * 100)}% warm`) : goal && route && goal === guide.target ? `${tr(`Stop ${guide.leg!.n + 1} of ${guide.leg!.tour.stops.length}`)}: ${goal.name}, ${metres(route.metres)}` : goal && route ? `${goal === taxi.target && taxi.state === 'pickup' ? tr('Passenger') : goal.name}, ${metres(route.metres)}${taxi.state === 'ride' ? `, ${taxi.left > 0 ? `${Math.floor(taxi.left / 60)}:${String(Math.floor(taxi.left % 60)).padStart(2, '0')}` : tr('late')}` : ''}` : ''
    $('money').textContent = euro(wallet.p.money)
    $('clock').textContent = clock(now24())
    $('stars').textContent = police.stars ? '★'.repeat(police.stars) + '☆'.repeat(3 - police.stars) : ''
    $('stars').classList.toggle('alarm', police.stars > 0 && Math.floor(now / 350) % 2 === 0)
    const offer = chance()
    $('act').hidden = !offer
    if (offer) $('act').textContent = tr(offer.label)
    $('speed').hidden = $('gas').hidden = $('brake').hidden = $('horn').hidden = !driving
    $('run').hidden = !!driving
    if (seat !== wasSeat) { wasSeat = seat; $('run').textContent = tr(seat ? 'Zoom' : 'Run'); $('hud').classList.toggle('seated', !!seat) }
    if (driving) $('speed').firstElementChild!.textContent = String(Math.round(Math.abs(driving.speed) * 3.6))
    const wading = player.y < WATER_Y && !driving
    const show = wading ? !!(segura?.quay.climb(player) ?? world.climbSpot(player)) : player.y < 0 && !driving ? false : driving ? Math.abs(driving.speed) <= 4 && driving.y === 0 : !!nearestCar()
    $('use').hidden = !!seat || fall.time > 0 || (!show && !penalties.on)
    $('exit').hidden = !seat
    $('stick').hidden = penalties.on || !!seat
    if (penalties.on) $('run').hidden = true
    $('use').textContent = tr(penalties.on ? 'Leave' : wading ? 'Climb out' : driving ? driving.bike ? 'Get off' : 'Get out' : (() => { const n = nearestCar(); return n && ('fly' in n || n.bike) ? 'Get on' : 'Get in' })())
  }

  let ratio = 1
  function resize() {
    renderer.setPixelRatio(ratio)
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
  }
  addEventListener('resize', resize)
  setQuality(initial)
  const light = () => QUALITY[quality] === QUALITY.low
  function invite() {
    real = 'loading'
    Folk.load(scene, light()).then(f => { f.quality(light() ? 0.6 : 1); crowd.folk = f; real = 'here' }).catch(e => { real = 'failed'; trouble = e instanceof Error ? e.message : String(e) }) // until then people stay simple
  }
  invite()

  try { chosen = localStorage.getItem(`${SAVE}-chosen`) === quality } catch { /* unknown */ }
  let last = now, played = 0, shown = 0, debt = 0
  let minutes = 0
  /** After every full minute of play. */
  function minute() {
    if (++minutes === 2) count(`Speed ${measured < 30 ? 'below 30' : measured < 50 ? '30 to 50' : 'above 50'} on ${quality}`)
    if (minutes === 5 || minutes === 15) count(`Played ${minutes} minutes`)
  }
  function frame(time: number) {
    const dt = Math.min(0.1, (time - last) / 1000)
    last = now = time
    if (big.open) return void requestAnimationFrame(frame)
    // After a jump to another part of the city, wait until the streets around you are there.
    const here = begun ? spotOutside() : sight, blank = scenery.ready(here.x, here.z, 170) < 1
    scenery.update(here.x, here.z, blank)
    if ((blank && !trip) !== !$('wait').hidden) $('wait').hidden = !blank || !running || !!trip
    if (running) travel(dt, blank)
    if (running && !blank) {
      input.read()
      if (trip) input.moveX = input.moveY = 0
      for (debt += dt; debt >= STEP; debt -= STEP) step()
      hud(dt)
      listen(dt)
      sleep(dt)
      bathe(dt)
      // Lower the resolution if the phone cannot hold about 40 frames per second.
      played += dt
      shown++
      if (played >= 60) { measured = Math.round(shown / played); played = shown = 0; minute() }
      if ((warm -= dt) < 0) { slow += dt; frames++ }
      if (frames >= 90 || (slow > 3 && frames >= 12)) {
        const change = pace.next((slow / frames) * 1000, quality, ratio, most, chosen)
        slow = frames = 0
        if (change === 'high' || change === 'low') {
          setQuality(change); remember(); chosen = false
          if (change === 'high') say('Ultra is too heavy for this phone. Back to High.')
          else toast('Low graphics', 'The game runs more smoothly on this phone this way. You can change it in Settings.')
        } else if (change) { ratio = change === 'back' ? most : Math.max(quality === 'low' ? 0.8 : 1, ratio * 0.8); resize() }
      }
    } else if (running) debt = 0
    else if (!begun) { // the city is already alive on the main page
      input.moveX = input.moveY = 0
      for (debt = Math.min(debt + dt, 0.05); debt >= STEP; debt -= STEP) step()
    } else yaw += dt * 0.05
    if (choosing) stage()
    else if (begun) moveCamera(dt)
    else tour(dt)
    if (!running && !choosing) aside()
    draw(running || !begun ? dt : 0)
    if (!manual) requestAnimationFrame(frame)
  }
  // Prepare all graphics code first, so the first street does not stutter. Never wait longer than 5 seconds.
  daylight.set(now24())
  for (let share = 0; share < 1;) {
    scenery.update(sight.x, sight.z, true)
    share = scenery.ready(sight.x, sight.z)
    bar.to(0.74 + share * 0.18)
    if (share < 1) await new Promise(done => setTimeout(done, 12))
  }
  bar.to(0.98, 4, tr('Almost ready'))
  await bar.breathe()
  await Promise.race([renderer.compileAsync(scene, camera).catch(() => {}), new Promise(done => setTimeout(done, 5000))])
  $('play').textContent = tr('Play')
  $<HTMLButtonElement>('play').disabled = false
  tiles()
  last = now = performance.now()
  // Tests drive the clock themselves with ?manual.
  const manual = new URLSearchParams(location.search).has('manual')
  if (manual) Object.assign(window, { game: { get march() { return march }, set week(v: 'auto' | 'on' | 'off') { week = v; prepareMarch() }, guide, trail, fans, food, rise, rock, coach, get quality() { return quality }, get ratio() { return ratio }, cab, callCab, frame, get trip() { return trip }, get goal() { return goal }, set goal(v: Goal | null) { goal = v }, set now(v: number) { now = v }, crowd, terraces, dogs, riders, grass, choose, stage, get choosing() { return choosing }, clutter, arena, tickets, attend, goHome, wantHome, save, shower, bathe, get washing() { return !!wash }, cheerOn, get league() { return league }, get seat() { return seat }, toArena, fromArena, arenaDoor, scenery, tram, motorway, bays, ride, sleep, rest, lookOut, get napping() { return !!nap }, interiors, enter, leave, ground, match, penalties, toWorld, toLocal, gate, story, delivery, race, courses, lineUp, say, lights, roads, missing, set hour(v: number) { hour = v }, get hour() { return hour }, tour, aside, draw, set begun(v: boolean) { begun = v }, taxi, police, wallet, signals, places, postcards, chance, act, garage, eat, listen, get sound() { return sound }, get audio() { return audio }, big, openMap, closeMap, plan, get route() { return route }, player, cars, traffic, walkers, setQuality, world, city, input, renderer, step, use, play, pause,
    get driving() { return driving }, set yaw(v: number) { yaw = v }, get camYaw() { return yaw }, set pitch(v: number) { pitch = v },
    // The offline city checker needs the very same models and obstacles as a player. Only exposed with ?manual.
    audit: { indoors, solids, segura, malecon, silk, HOUSES, houseDoors, frontOf, buildChunk, lookOf, hallOf, isCathedral, streetAt, STREET, THINGS: LOOSE, QUAY,
      things, avenueBenches, nameOf, unitsOf, Mesh: THREE.Mesh, Matrix4: THREE.Matrix4, Raycaster: THREE.Raycaster },
    sky: (x: number, z: number) => heaven.dome.position.set(x, 0, z),
    camAt: (x: number, y: number, z: number, a: number, p: number) => { camera.position.set(x, y, z); camera.lookAt(x + Math.sin(a), y - Math.tan(p), z + Math.cos(a)); paint() },
    show: (dt = 0.016) => { input.read(); moveCamera(dt); hudWait = 0; hud(dt); draw(dt) } } })
  // Phones sometimes take the 3D view away, for example after a long time in the background.
  view.addEventListener('webglcontextlost', e => {
    e.preventDefault()
    if (running) pause()
    $('note').textContent = tr('The phone stopped the 3D view. Your progress is saved, one moment…')
    $<HTMLButtonElement>('play').disabled = true
  })
  view.addEventListener('webglcontextrestored', () => location.reload())
  requestAnimationFrame(frame)
}

/** Parks cars along the kerb and on car parks, the same way every time. The first is close to the start. */
function parkCars(city: City, world: Collision, roads: Navigation, bays: number[]) {
  const NORTH = -760, rnd = seeded(11), cars: Vehicle[] = [], spots: [number, number, number][] = []
  for (const r of city.roads) {
    if (!r.c || r.w < 5 || r.j || (r.w > 7.5 && r.p[1] < NORTH)) continue // nobody parks on the avenues to the north
    for (let i = 0; i + 3 < r.p.length; i += 2) {
      const [ax, az, bx, bz] = r.p.slice(i, i + 4), len = Math.hypot(bx - ax, bz - az)
      for (let d = 9; d < len - 9; d += 9) {
        const s = rnd() < 0.5 ? -1 : 1, fx = (bx - ax) / len, fz = (bz - az) / len, o = Math.max(r.w / 2 + 0.3, r.o ? 0 : Math.min(r.w / 4, 2.4) + 2.05) * s // in narrow streets with one wheel on the pavement
        spots.push([ax + fx * d - fz * o, az + fz * d + fx * o, Math.atan2(fx, fz) + (s < 0 && !r.o || r.o < 0 ? Math.PI : 0)])
      }
    }
  }
  const gap = ([x, z]: [number, number, number]) => Math.hypot(x - city.spawn[0], z - city.spawn[1])
  const first = [...spots].sort((a, b) => gap(a) - gap(b)).filter(p => gap(p) > 4).slice(0, 60)
  for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]] }
  const add = ([x, z, h]: [number, number, number]) => {
    const ok = !world.onBridge(x, z) && [1.15, -1.15].every(e => world.isFree(x + Math.sin(h) * e, z + Math.cos(h) * e, 1.05)) &&
      cars.every(c => Math.hypot(c.x - x, c.z - z) > 7) && gap([x, z, h]) > 4 && besideLanes(roads, x, z) && !roads.nodes.some((n, i) => Math.abs(n.x - x) < 13 && Math.abs(n.z - z) < 13 && roads.arms(i) >= 3)
    if (ok) cars.push(new Vehicle(x, z, h, PAINT[cars.length % PAINT.length], cars.length ? (rnd() < 0.05 ? 6 : rnd() < 0.08 ? 7 : Math.floor(rnd() * STREET_KINDS)) : TAXI))
    return ok
  }
  first.some(add)
  cars.forEach(c => { c.colour = 0xf4f3ef }) // the first car is a taxi, so work is close by
  for (const [x, z] of city.street.taxis) { // taxis wait at the real ranks
    const s = roads.spot({ x, z }, true), o = s.w / 2 + 0.3, before = cars.length
    for (const d of [-4, 4]) if (add([s.x + Math.sin(s.heading) * d - Math.cos(s.heading) * o, s.z + Math.cos(s.heading) * d + Math.sin(s.heading) * o, s.heading]))
      cars[cars.length - 1].kind = TAXI
    cars.slice(before).forEach(c => { c.colour = 0xf4f3ef })
  }
  for (const s of spots) { if (cars.length >= PARKED) break; if (s[1] > NORTH) add(s) }
  const more = cars.length + 110
  for (const s of spots) { if (cars.length >= more) break; if (s[1] <= NORTH) add(s) }
  for (let i = 0, n = 0, far = 0; i < bays.length; i += 3) { // one side of a bay is as good as the other
    // At the shopping centre most cars stand close to the doors.
    const [x, z] = [bays[i], bays[i + 1]], dry = z < DRY, busy = x > -2052 && x < -1880 && z < -6316 && z > -6512 ? 0.4 : x > -1802 && x < -1755 && z > -6215 ? 0.34 : x < -1955 && z > -6192 && z < -6050 ? 0.36 : 0.06
    if (rnd() > (dry ? busy : 0.16) || (dry ? far >= 330 : n >= 240) || !besideLanes(roads, x, z)) continue
    if (dry) far++; else n++
    cars.push(new Vehicle(bays[i], bays[i + 1], bays[i + 2] + (rnd() < 0.4 ? Math.PI : 0), PAINT[Math.floor(rnd() * PAINT.length)], Math.floor(rnd() * STREET_KINDS)))
  }
  // White vans of the stallholders in front of the market
  if (!city.sample) for (let i = 0, k = 0; i < bays.length; i += 3) { const [x, z] = [bays[i], bays[i + 1]]; if (x > -458 && x < -424 && z > 36 && z < 60 && k++ % 3 !== 2 && cars.every(c => Math.hypot(c.x - x, c.z - z) > 2.3)) cars.push(new Vehicle(x, z, bays[i + 2] + (k % 4 ? 0 : Math.PI), 0xf1f1ee, k % 5 === 1 ? 0 : 3)) }
  const inside = indoors(city), out = cars.filter(c => !inside(c.x, c.z)) // some car parks on the map reach under a building
  if (!out.length) out.push(new Vehicle(city.spawn[0], city.spawn[1], 0, PAINT[0]))
  return out
}

function turnTo(from: number, to: number, share: number) {
  const d = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  return from + d * share
}

start().catch(err => {
  console.error(err)
  $('note').textContent = tr(`The game could not start: ${err.message}. Reload the page to try again.`)
})
