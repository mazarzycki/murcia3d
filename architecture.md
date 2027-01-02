# Murcia Open World: architecture and development plan

**Goal now:** a web app that anyone can open from a link
**Later:** offline install on Android
**Updated:** 30 December 2026

## 1. Status

| Part | State |
|---|---|
| Real Murcia from the old centre to Nueva Condomina, online | Live at https://mazarzycki.github.io/murcia3d/ |
| Building shapes and heights | From the Catastro. Church heights are estimates |
| Walking, driving, parked cars | Built |
| Solid trees, falling into the river, swimming, sinking cars | Built |
| Cathedral | Outside built from photos, the land registry and the aerial photograph; inside simplified |
| Full map with routes by car or on foot | Built. Cars follow one-way streets |
| Shadows, sky, varied facades, balconies, four kinds of trees | Built |
| Eight car models, moving traffic, pedestrians | Built |
| Traffic lights and right of way | Built. Mapped lights plus lights at other big junctions |
| Taxi job, police, garage, own cars, food | Built |
| Story: six missions with dialogue, riddles, a van to follow and a chase | Built |
| Interiors: Casa Lola, Cathedral, market and Casino. Pavement network for pedestrians | Built |
| La Condomina: stadium, veterans' friendly, fans, penalties, a seventh mission | Built, only in the real city |
| Photographed plaster, brick, asphalt, paving, stone and roof tiles (Poly Haven, CC0) | Built, 1.2 MB |
| Rooms behind windows, graphics prepared before play, recovery when the 3D view is lost | Built |
| Tiled roofs, rooftop details, warm light, clouds, detailed people | Built, all generated in code |
| Curved car bodies, leafy trees, recessed windows with reflections, kerbs, contact shade | Built, all generated in code |
| Food delivery, three races with medals, measured frame rate in Settings | Built |
| Real surroundings, 300 m around the map | Built, only to look at. Traffic drives out there |
| Main page with city flight, settings, help and About | Built |
| Day and night, lit windows, street lamps, headlights | Built |
| English and Spanish | Built |
| Murcia album: 41 postcards with facts, 18 dishes that you eat in bars, cafés, restaurants and bakeries all over the city; signs on both maps, listed as walks on the About page | Built |
| Puente Viejo, Puente Nuevo, Puente del Hospital, bus stops, taxi ranks, Christmas lights | Built, simplified |
| Graphics setting: high or low | Built, in the menu |
| Sound: engine, traffic, steps, crashes, horn, river, birds, Cathedral bells | Built from 63 public domain recordings (CC0) |
| Tram, Nueva Condomina with league matches, Plaza Circular, your own flat | Built |
| Frame rate on real phones | 69 to 109 per second on a Galaxy S25 Ultra; 29 on Low in the [29 December iPhone test](ROADMAP.md#1-speed-on-real-phones) |

## 2. What changed from the first plan

| First plan | Now | Why |
|---|---|---|
| Offline install in version 1 | After the public web version | You want it online first |
| Rapier physics engine | Small collision system of our own | Central Murcia is nearly flat, so walls can be lines on the ground. Smaller download, less to tune |
| 3D files for every map tile | One compact `city.json`, turned into 3D on the phone | Much simpler. 3D tiles come back if the map grows |
| You run a download script | GitHub downloads the map while publishing | No manual data work |
| Separate config files | Settings at the top of each source file | Few settings so far |

The physics choice has a limit: ramps, jumps, hills and flyovers would need a real physics engine. Falling into the river is a special case in `vehicle.ts` and `main.ts`.

## 3. How it connects

```mermaid
flowchart LR
  OSM[OpenStreetMap] --> F[fetch]
  CAT[Catastro] --> F
  F --> RAW[(data/raw)]
  RAW --> B[build]
  B --> CITY[(city.json)]
  CITY --> V[Vite build]
  SRC[Game code] --> V
  V --> P[GitHub Pages]
  P --> PLAYER[Player's browser]
  PLAYER <--> LS[(localStorage)]
```

Everything up to GitHub Pages runs inside one GitHub Actions workflow. There is no server or database of our own, so hosting is only static files. Visits and events are counted by GoatCounter, without cookies.

| From | To | Through | When |
|---|---|---|---|
| Workflow | OpenStreetMap | HTTPS, Overpass query | By hand with `fetch_wide.py`, saved in the branch `map-monteagudo` |
| Workflow | Catastro | HTTP, WFS request in four parts | By hand with `fetch_heights.py`, saved in the branch `map-monteagudo` |
| Map builder | Game | `game/public/world/city.json` | Every publish |
| Player | GitHub Pages | HTTPS | Opening the game |
| Game | Browser storage | `localStorage` | Every 15 seconds and on pause |

If Catastro doesn't answer, the build uses OpenStreetMap buildings and shows a warning in the run. If OpenStreetMap doesn't answer, publishing stops and the previous version stays online.

## 4. Files

```text
murcia-open-world/
├── README.md                     How to publish and run
├── architecture.md               This document
├── ROADMAP.md                    What comes next, in order
├── CLAUDE.md                     Rules and commands for a new chat
├── tools/                        Scripts for building, testing, pictures and publishing
├── .github/workflows/deploy.yml  Test, download map, build, publish
├── mapbuilder/
│   ├── build_city.py             fetch, build and sample commands
│   ├── requirements.txt
│   └── tests/
├── data/raw/                     Downloads, not in Git
└── game/
    ├── index.html                Menu and on-screen controls
    ├── public/world/city.json    The city. Test city until the real one is built
    ├── src/
    │   ├── main.ts               Game loop, state, camera, saving
    │   ├── city.ts               Format of city.json, loading
    │   ├── cityMesh.ts           Buildings, streets, river and trees in 3D
    │   ├── collision.ts          Walls, river edge, camera line of sight
    │   ├── nooks.ts              Deep entrances you can step into
    │   ├── recess.ts             Moves the solid wall back where a front lies back
    │   ├── tours.ts              Guided walks: stops, texts and the guide
    │   ├── trail.ts              Green arrows on the ground
    │   ├── fans.ts               Real Murcia posters, banners and billboards
    │   ├── vehicle.ts            Driving and crashes
    │   ├── input.ts              Touch, mouse and keyboard
    │   ├── minimap.ts            Minimap and street names
    │   ├── bigmap.ts             Full map: pan, zoom, labels, destination, signs of the postcards
    │   ├── navigation.ts         Shortest route along the streets
    │   ├── cathedral.ts          Outside of the Cathedral
    │   ├── carver.ts             Tools for carved stone
    │   ├── landmarks.ts          Bridges
    │   ├── domingo.ts            Real houses on Plaza de Santo Domingo and Plaza de Julián Romea
    │   ├── floridablanca.ts      Jardín de Floridablanca: railings, gates, monuments, fountain, plants
    │   ├── carmen.ts             Church of El Carmen
    │   ├── casino.ts             Front of the Real Casino on Calle Trapería
    │   ├── consistorial.ts       Town hall and the river wing of the bishop's palace
    │   ├── glorieta.ts           Glorieta de España: beds, pools, fountain, monument, plants
    │   ├── river.ts              Water of the Segura, the sardine, the old mills, reeds
    │   ├── quay.ts               Landing stage in the river: stairs, floors to stand on, boats
    │   ├── jets.ts               Streams of water and the surface of small pools
    │   ├── gardens.ts            Flower beds, pergola, kiosks, monuments and lamps there
    │   ├── loading.ts            The Play button fills up while the game loads
    │   ├── pace.ts               Lighter graphics by themselves on slow phones
    │   ├── coach.ts              The guided first minute for new players
    │   ├── cab.ts                A taxi takes you to any place on the map
    │   ├── hill.ts               The rock of Monteagudo
    │   ├── hillPaths.ts          Its steps and handrails
    │   ├── solid.ts              Columns and porches you cannot walk through
    │   ├── castle.ts             Its castle and the statue of Christ
    │   ├── splash.ts             Water splash
    │   ├── textures.ts           All facades and ground, painted in code
    │   ├── sound.ts              Plays and mixes the recordings: engines, streets, people, animals
    │   ├── soundList.ts          Where each sound is in the two sound files (written by sounds/make.py)
    │   ├── sky.ts                Sky picture and sun direction
    │   ├── film.ts               Last step of every colour: contrast, cool shadows, warm light
    │   ├── wear.ts               Traces on the streets: wheel tracks, repairs, cracks, oil, covers, drains
    │   ├── trees.ts              Orange, palm, plane and cypress trees
    │   ├── signs.ts              Keeps trees and parasols from hiding shop names
    │   ├── carModels.ts          Car designs, drawn in bulk
    │   ├── traffic.ts            Drivers: lanes, corners, keeping distance
    │   ├── daylight.ts           Time of day, colours of light and sky
    │   ├── lamps.ts              Street lamps and car lights
    │   ├── i18n.ts               Spanish texts
    │   ├── signals.ts            Traffic lights
    │   ├── taxi.ts               Passengers, fares and tips
    │   ├── delivery.ts           Orders, customers, food that cools down, pay
    │   ├── story.ts              Missions as data, and the class that runs them
    │   ├── count.ts              Anonymous event counts (GoatCounter)
    │   ├── interiors.ts          Buildings you can enter, each a room far outside the map
    │   ├── chunk.ts, chunk.worker.ts  The city in pieces of 200 m, built by a worker around the player
    │   ├── cityMesh.ts           Loads and drops pieces (350/460 m on Low, 690/900 m otherwise), river banks, bridges
    │   ├── mapSheets.ts          The drawn map: a rough picture, and sharp sheets on demand
    │   ├── lots.ts               Parking bays on car parks
    │   ├── motorway.ts           The A-7 in its cutting, with traffic to look at
    │   ├── tram.ts               Line 1 from Plaza Circular to the stadium: rails, stops, trams
    │   ├── arena.ts              Nueva Condomina: stands, roof, facade, crowd, screens
    │   ├── league.ts             A league match: players, ball, goals, corners, noise
    │   ├── home.ts               Your flat: furniture, rest, medals, and a terrace with a live picture of the city
    │   ├── room.ts               Shared tools for building rooms
    │   ├── sidewalks.ts          Pavements, corners and crossings for people on foot
    │   ├── stadium.ts            La Condomina: west stand with its roof, open stands, corners, pitch, spectators, scoreboard
    │   ├── bullring.ts           Plaza de Toros: round wall, main front, passage, rows, galleries, ring
    │   ├── ringside.ts           Fence, yard walls, car park entrance, trees and houses around both
    │   ├── veronicas.ts          Market of Verónicas, its church, the Almudí and the houses beside them, as real houses
    │   ├── flores.ts             The houses around Plaza de las Flores, as real houses
    │   ├── sanpedro.ts           Church of San Pedro: front, walls, dome and tower
    │   ├── flowersquare.ts       Fountain, bronze girl, terraces, flower stalls, trees, lamps and hoarding of the square
    │   ├── puentes.ts            Puente Viejo and Puente Nuevo, their lamps, and the walls beside the river
    │   ├── hospital.ts           Puente del Hospital: two white arches, railings, floor and piers of the old bridge
    │   ├── banos.ts              Sign for the lost Arab baths of Gran Vía
    │   ├── calendar.ts           Easter and the days of Holy Week
    │   ├── silencio.ts           Silence procession: its route, who walks where, when it comes, closed streets
    │   ├── silencioart.ts        What you see of it: robes, candles, lanterns, the float
    │   ├── puenteviejo.ts        The shrine house and the yellow house at the southern end of Puente Viejo
    │   ├── catalina.ts           Museo Ramón Gaya, the church of Santa Catalina and their neighbours, as real houses
    │   ├── catalinasquare.ts     Monument, jacarandas, bollards and terraces on Plaza de Santa Catalina
    │   ├── clara.ts              Santa Clara la Real: church, dome, convent, gate
    │   ├── clarasquare.ts        Stone cross, palms, kiosk and walls in front of it
    │   ├── eulalia.ts            Church of Santa Eulalia, chapel of San José and the houses around the square
    │   ├── eulaliasquare.ts      Visitor centre of cedar boards, monument to Salzillo, trees and benches
    │   ├── visitcentre.ts        Visitor centre of Monteagudo: steel boxes, concrete walls, courtyard
    │   ├── cayetano.ts           Chapel of San Cayetano beside it, as a real house
    │   ├── sanjuan.ts            Church of San Juan de Dios with its dome and two towers, offices beside it
    │   ├── sanesteban.ts         Palace and church of San Esteban, forecourt with its fence
    │   ├── dig.ts                Excavation of San Esteban: pit, about 170 walls, roofs, fence, trees
    │   ├── mubam.ts              Museo de Bellas Artes, the gate from the silk exchange, the school beside it
    │   ├── prison.ts             Cárcel Vieja: front building, cell blocks, outer wall, watchtowers, square
    │   ├── salzillo.ts           Museo Salzillo, church of Jesús and San Andrés, as real houses
    │   ├── embankment.ts         Malecón: where everything stands, plants, steps and what stops you
    │   ├── malecon.ts            Malecón: walls, stairs, gate, white steps and lamps
    │   ├── maleconpark.ts        Garden of the Malecón and the small park in front of the market
    │   ├── nicolas.ts            Church of San Nicolás and Casa Díaz Cassou, as real houses
    │   ├── merced.ts             Universidad, Campus de la Merced: front, tower, open cloister with its garden and the paths into it
    │   ├── mercedchurch.ts       Church of La Merced, as a real house
    │   ├── cuartel.ts            Cuartel de Artillería: pavilions, library, water tower, trees and paving of the square
    │   ├── agua.ts               Museo de la Ciencia y el Agua: leaning walls with our own painting
    │   ├── circo.ts              Teatro Circo: entrance in the block of flats and the round roof behind it
    │   ├── seda.ts               Jardín de la Seda: where everything stands, plants, shore and what stops you
    │   ├── sedapark.ts           Jardín de la Seda: chimney, banks, bridges, auditorium, café, playground, ducks
    │   ├── traperia.ts           The houses of Calle Trapería between Santo Domingo and the Cathedral, as real houses
    │   ├── lanterns.ts           The lanterns on the walls of Calle Trapería, and its café tables
    │   ├── alfonso.ts            The houses of Avenida Alfonso X el Sabio and the black pavilion, as real houses
    │   ├── learning.ts           Museo Arqueológico, Colegio Jesús María and the church of Santa Ana, as real houses
    │   ├── avenue.ts             Avenida Alfonso X: planes, orange trees, planters, benches, lamp columns, fences, two statues
    │   ├── circular.ts           The houses around Plaza Circular, the old station, the café, the kiosk and the low walls, as real houses
    │   ├── redonda.ts            Plaza Circular: plants, planters, benches, posts with shades, curved lamps, tram wires, footpaths
    │   ├── places.ts             Squares that have their own furniture
    │   ├── carvings.ts           Reliefs on the Almudí: the Matron, the royal arms, two shields
    │   ├── rampart.ts            The pit with the old city wall beside the market, posts in front of the gate
    │   ├── masonry.ts            Walls with openings, round windows, bars, plaster and shadows for them
    │   ├── spectators.ts         People in the stands, in three levels of detail
    │   ├── match.ts              The friendly: players, ball, score, fans in the street
    │   ├── penalties.ts          Five shots against the keeper
    │   ├── follow.ts             Camera behind the player on foot
    │   ├── materials.ts          Loads the surface photos and holds their shader code
    │   ├── roofs.ts              Sloping tile roofs, and what stands on flat ones
    │   ├── races.ts              Race routes on the street network, gates, medal times
    │   ├── police.ts             Wanted level, chases and arrests
    │   ├── wallet.ts             Money, own cars and album, saved
    │   ├── food.ts               Typical dishes, menus of bars, cafés, restaurants and bakeries, and where they are
    │   ├── murcia.ts             Postcards, delivery kitchens and garages
    │   ├── street.ts             Bus stops, benches, festive lights, light columns
    │   ├── people.ts             Simple figures: you, footballers and swimmers
    │   ├── folk.ts               Real people: joints, movements, drawing
    │   ├── pedestrians.ts        Where people walk, getting out of the way
    │   ├── shapes.ts             Helpers for joining and copying shapes
    │   └── style.css
    └── tests/driving.test.ts
```

Rules of the game live in `taxi.ts`, `delivery.ts`, `races.ts`, `story.ts`, `police.ts`, `signals.ts` and `murcia.ts`. `main.ts` connects them to the screen.

## 5. Where state lives

| State | Lives in | Survives closing the tab? |
|---|---|---|
| Player position and direction | `player` in `main.ts` | Yes |
| Current car | `driving` in `main.ts` | Position and direction |
| Money, own cars, upgrades, album | `Wallet`, in browser storage | Yes |
| Wanted level and taxi shift | `Police`, `Taxi` | No |
| Match and penalties | `Match`, `Penalties` | No; the best penalty score is saved in `Wallet` |
| Current mission step | `Story` | No; only the number of finished missions is saved in `Wallet` |
| Delivery round and running race | `Delivery`, `Race` | No; best race times and the number of orders are saved in `Wallet` |
| Parked cars | `cars` in `main.ts` | No, always start in the same places |
| Controls | `Input` | No |
| Camera | `main.ts` | No |
| City | Read once from `city.json` | Browser cache |
| Destination and route | `goal`, `route` in `main.ts` | No |
| Switch for the silence procession | `week` in `main.ts`, in browser storage | Yes |
| Map downloads | `map-monteagudo` branch | Yes |

Saves belong to one browser. The game starts at the normal spawn point if a new map puts the saved position inside a wall.

## 6. How the map is built

1. Convert both sources to metres around a point near the Cathedral (`EPSG:25830`). East is `x`, south is `z`.
2. Take building shapes from Catastro. Height is floors × 3.1 m + 1 m. Parts with zero floors stay open as courtyards.
3. Turn streets into shapes using their mapped width, lanes or type.
4. Cut road, footpath, park, pavement and water so they never overlap.
5. Add the surroundings from OpenStreetMap, 300 m on every side.
6. Lower the river into a channel. Bridges stay at street level.
7. Open the passages that run under buildings.
8. Stop the build if there are too few buildings or streets.

### Ground and walking routes

**When building the map** ([build_city.py](mapbuilder/build_city.py)):

- `tram_bed` closes the thin wedge between two pieces of track that meet at an angle. `ground_pieces` keeps path and tram pieces larger than 0.02 m² after clipping to a tile. The usual 0.3 m² cut-off dropped two triangles at the Avenida de la Flota crossing.
- `passage_opening` leaves a narrow passage (1 m on each side) even when a footpath clips a building corner for 1 m or less, or runs under a roof for 40 m or more. Other footpaths use the street width, limited to 3.2–6 m. The car rule is unchanged.

**When playing:**

- [nooks.ts](game/src/nooks.ts): for a recessed entrance, set the house's `footprint` with `porch` using the front number, depth and opening along the wall. `addOldTown` uses the same snapped corners as the drawing. [recess.ts](game/src/recess.ts) does the rest by itself: a door or shop drawn with `storey`, at least 50 cm deep, reaching the ground and tall enough to walk in, reports itself with `Front.recess`, and `addOldTown` carves it out of `foot` before the collisions exist. Call `recess` by hand for a front drawn in another way. A covered walk round a corner is `setBack(depth, [fronts])`; with depth 0 it only straightens a map outline to the drawn wall. Houses outside the list of the old town are in `DOORS`. Collisions use `foot` at street level; roofs and upper floors still use `r`. The old mills entrance is a fixed cut in `NOOKS`.
- [solid.ts](game/src/solid.ts): `cut` slices nearby fronts at hip height (80 cm) to make projecting stonework and columns solid. These lines, benches, shelters and fountains have the level `THINGS`: they stop the player and vehicles, but not pedestrians following their own lines.
- [fronts.ts](game/src/fronts.ts): a stone base (a `box` from the ground, 0.4 to 1.6 m high) is drawn last, in `Front.finish`, and stops at every door from `open` and every `shop`. Use `Front.step` for entrance stairs. The drawing pass builds stone boxes; the collision pass registers the same treads with `Collision.addTread` instead of cutting them as walls. [collision.ts](game/src/collision.ts) indexes treads in 10 m cells. Where steps overlap, `stepHeight` returns the highest one underfoot. In [main.ts](game/src/main.ts), `rise` uses it before checking the hill, and footsteps on the stone sound hard.
- [sidewalks.ts](game/src/sidewalks.ts): traffic can continue beyond the playable city. Trim paths 40 cm inside the edge and never join their cut ends to a junction outside. Between the usual 4 m samples, check the whole walking line and prefer 35 cm of shoulder room past projecting corners. Move shared endpoints clear of obstacles before joining bends. If trees or posts stand on a line, try others 0.6 to 1.95 m from the kerb and take the one with the fewest, but never one behind a railing. `near` tells whether people walk close to a place; the lines are made before the lamps, so [lamps.ts](game/src/lamps.ts) can move a lamp along the street or towards the kerb (`PLACES`).
- [indoors.ts](game/src/indoors.ts) tells whether a point is inside a building or in one of its doorways, where nothing may stand. `Collision.isFree` only knows the distance to the nearest wall, so ask both before placing anything. [clutter.ts](game/src/clutter.ts) also tests the whole outline of a parked bike (`LONG`) and puts it along the kerb if a wall is too close.
- [signs.ts](game/src/signs.ts) lists every shop name in `city.signs`, before trees and street furniture are made. An orange tree or cypress in front of one becomes `PRUNED` in [trees.ts](game/src/trees.ts), with a longer trunk, and `inTheWay` takes away the parasols that hide a name from all sides. `atDoor` keeps the way to the door free. `inEntrance` does the same for the doors of hand-made houses, churches and palaces, which are in `city.doors`: `Front.open` finds them, and those of other buildings are in `DOORS` in [recess.ts](game/src/recess.ts). Where the door is depends on the picture of the shop front: `doorOf` in [shopList.ts](game/src/shopList.ts) and `DOORS` in [props.mjs](game/qa/props.mjs) must change together with `textures.ts`.
- [clutter.ts](game/src/clutter.ts) checks both ends of a 1.1 m poster and turns it along the kerb if needed. [street.ts](game/src/street.ts) uses `Navigation.spot` with `'all'` to put bus shelters and taxi signs beside the nearest physical street (near a corner `stopAt` moves the shelter along the street until its pole is off the road), even when cars cannot route back from it. [tram.ts](game/src/tram.ts) checks the full 6 m of the bench and glass back for crossing paths, not just the shelter centre.

To reduce work when building the walking network, `Collision.nearCells` returns the walls one cell at a time instead of yielding individual walls. Scans before and after that change gave identical findings.

The [offline checker](game/qa/scan.mjs) prepares every building front before it walks the map. The game normally prepares one nearby front per frame. See [how to run the checker](README.md#check-the-city-for-glitches) and the [December results](ROADMAP.md#ground-and-walking-routes).

## 7. Milestones

| # | Milestone | Done when |
|---|---|---|
| 1 | Playable test city | **Done** |
| 2 | Real Murcia online (**done**) | The public link shows the real streets and you can drive along Gran Vía |
| 3 | Fix the map | Blocked passages, wrong widths and odd buildings are corrected |
| 4 | Driving feels good | You want to keep driving with no missions |
| 5 | Landmarks | **Mostly done:** Cathedral, Puente Viejo, Puente Nuevo, Teatro Romea |
| 6 | Living city | **Done:** traffic, pedestrians and sound |
| 7 | Game | **Done:** taxi job, delivery, races, story, police, money and album |
| 8 | Offline install | Starts in flight mode on Android |

### What comes next

All next steps, their order, fixed dates and the places we could add are in [ROADMAP.md](ROADMAP.md).

## 8. Risks

| Risk | What we do |
|---|---|
| Catastro refuses requests from GitHub | It retries, and keeps the last good download |
| Real data has shapes the test city lacks | Milestone 3 |
| Old town too narrow for cars | Extend the area along the wider avenues |
| Slow on older phones | Resolution drops by itself, then shorten the view distance |

## 9. Before sharing it widely

- Keep the OpenStreetMap and Catastro credits visible.
- `city.json` is derived from OpenStreetMap, so its ODbL terms may apply to that file too.
- Use an original name, characters and shop signs. No GTA branding or real logos.

This is not legal advice.


## The way north

- The playable area is a polygon (`mapbuilder/area.json`), no longer a rectangle. `city.json` has format 7 with `area`, `cut`, `motorway`, `tram`, `groves`.
- The west (`build_city.py`): the edge follows Calle Huerto Pomares beside the ring motorway MU-33, with Jardín de la Seda wholly inside. `NEW_WEST` is the box of new streets. The motorway is not playable; it lies at street level and comes as `highway` in `city.json`, and `motorway.ts` draws it and its cars. `west_houses` adds houses from OpenStreetMap west of `REGISTRY_END` (x = -1045), where the saved land registry stops. `WEST_LAND` stays fields instead of paving. `without_bays` drops the bays of the bus station San Andrés, which would all become bus shelters.
- `west_last` puts everything in the new west at the end of its list. Several things in the game roll dice in the order of these lists, so the old town keeps its houses, trees and lamps when the map grows. Do the same for the next new part. Since this step `assignShops` has its own dice for each house, so a change in one place no longer deals the shops of the whole city again. Benches, plants and parked scooters (`clutter.ts`) still depend on the order.
- Map data comes from the branch named in `mapbuilder/map-branch.txt` (now `map-monteagudo`; the part east of the centre came through `map-area-east`): `osm.json.gz` (OpenStreetMap) and `heights.json.gz` (outlines and floors from the Catastro). `mapbuilder/fetch_wide.py` and `fetch_heights.py` made them, through the workflow in the branch `map-area-north`.
- New things are tried first in the branch `north`, published at `/next/` by the workflow in `main`. It keeps its own saved game (`murcia-next`) and is not counted.
- On 25 December 2026 all of it moved into the normal game. The version before is commit `75ebb84`; the branch `map-data` holds its map.
- `plaza.ts` builds Plaza Circular. The basin (25 m wide) comes from the map; the place of the red letters was measured in the official aerial photograph (PNOA, IGN); the shapes follow photographs. `addPlaza` puts it into the city, `wallOff` adds the collisions of the basin and the letters, `Plaza` draws. All streams of the fountain are one mesh: a vertex shader moves thin ribbons along the path of the drops.
- `traperia.ts` has 22 entries of `HOUSES`. `rows`, `gallery`, `curls`, `eaves`, `joints`, `scrolls` and `garland` are its small tools; `joints` leaves openings out, so pass the holes. `belly` in `parts.ts` draws a balcony with a round front. The street has no lamp posts: `onTraperia` keeps them away, and `LANTERNS` lists the places on the walls (two corners of a wall and the metres between them) for `lamps.ts`.
- Avenida Alfonso X is closed to cars. `mapbuilder/alfonso.py` lists the ways that become footpaths (`CLOSED`), cuts back the two streets that began on the avenue (`SHORTER`), adds paths beside the middle line (`WAYS`) and lays the ground. Places on the avenue are written as z of the middle line and metres to the east of it; the line (`AXIS`) and both rows of trees (`WEST`, `EAST`) are written down twice, there and in `avenue.ts`, and a change in one needs the same in the other. `onAvenue` keeps generic trees, lamps, benches and street furniture away. The planes (kind 25 in `trees.ts`) have a second, lighter shape for the ones more than about 90 m away: `beyond` in `cityMesh.ts`.
- Everything around the fountain: `mapbuilder/redonda.py` lays the ground (slabs, lawns, beds, the path, yellow stones between the rails). The seven lawns are written down twice, there and as `LAWNS` in `circular.ts`; a change in one needs the same in the other. The ground material `lawn` is drawn 34 cm higher (`LAWN` in `places.ts`), and `grass.ts` lifts its blades there. `circular.ts` holds the 19 buildings as entries of `HOUSES`, and the walls, café and kiosk in the `loose` part of the first one. `tower` draws a block of flats from a row of letters, each one a column of windows, loggias or glazed bays; `TRADES` gives every shop front around the square its own name. `redonda.ts` has `plantRedonda` (before the collisions: plants, benches and footpaths), `guardRedonda` (what stops you) and `Redonda` (draws). `alongRedonda` in `places.ts` keeps walkers off the rails and out of the beds.
- Leaving a match: the button is far away from Cheer and Zoom and asks first. The phone's Back button pauses the game (one extra history entry), and leaves the page only from the menu. While you watch, the seat, score and minute are part of the saved game, so a closed page brings you back to your seat.
- `bath.ts` builds the bathroom of the flat behind the wall with the wardrobe: shower (a few seconds behind the curtain, then you run faster for a while), washbasin (hair), toilet. Its mirror is a `Reflector`: it draws the room a second time, only while you are near it and not on Low graphics.
- The stands have their official names (`STANDS` in `arena.ts`): Tribuna Preferente in the west, Fondo Norte, Tribuna Lateral in the east, Fondo Sur. They are on the tickets, on the wall between the tiers and above the outer doors. `lettered` says which seats of Tribuna Lateral are red, so that they spell REAL MURCIA; the shirts there follow the same pattern.
- `horizon.ts` draws the land around Murcia from real heights: a ring of 900 directions and 46 distances up to 52 km (`horizon.bin`, 86 KB, made by `build_horizon.py` from Terrain Tiles, which `fetch_horizon.py` in the branch `map-area-north` downloads). Points keep their true direction, but they are drawn behind the city. It also holds a simple rock of Monteagudo, only for the case that `hill.bin` cannot be loaded.
- `iphone.ts`: iPhones start like other phones. `<save name>-iphone` in the browser remembers `trying` while the city loads and `works` after a minute of play. Leaving the page (`pagehide`, or hidden) takes `trying` away; a crash gives no notice, so it stays, and the next visit asks before anything big is loaded. It counts `iPhone tried` and `iPhone played a minute`.
- `loading.ts`: the map is read piece by piece, so the bar shows the real progress. GitHub sends the file packed and only tells the packed size, so `vite.config.ts` writes the real size into the build. The bar is a CSS transition: it keeps moving while the city is being built.
- `pace.ts`: starts with the saved graphics setting. Without one, devices reporting less than 6 GB and phones not reporting memory start on Low. It looks at the time of one picture every few seconds. From Ultra to High, then fewer pixels, then Low. It never leaves High if the player chose it, and it knows phones that save battery with 30 pictures a second.
- Low uses 256-pixel wall textures and shop pictures, shared with the motorway. The street fades out at 300 m (490 m on the opening flight), and tree groups wholly outside the 300 m circle are skipped. This changes what is drawn, not the map used for collisions and routes.
- `chunk.ts` packs colours and normals into three bytes each. Positions and surface codes stay at full float precision. Indices use 16 bits unless a batch has more than 65,535 vertices; WebGL reserves index 65,535.
- `coach.ts`: six steps (walk, look, get in, drive, map, Lola). Each waits until you did it. `hail` in `main.ts` brings a parked taxi to the nearest kerb. Settings > First steps shows it again.
- `cab.ts`: the Taxi button on the map. `stop` finds where you get out: the pavement of the nearest street for cars, or a footpath a few steps from the place. `exact` is only for the test version, where a ride is free and goes exactly to the point you tapped, also on the rock. `callCab`, `travel` and `arrive` in `main.ts` do the ride: dark, the clock runs, light again when the streets are loaded. `depart` in `traffic.ts` lets the taxi drive away.
- `tours.ts`: `TOURS` holds the nine walks. A stop is the name of a postcard, or any name with `at`. `Guide` keeps the walk in the wallet (`walk`, and `stamps` for finished ones). Work, missions, races and matches come first; afterwards `plan` goes back to the walk. On foot the way comes from `Sidewalks.walk` (pavements and crossings), in a car from `Navigation.route`. The About page groups the postcards by walk (`WALKS`).
- `fans.ts`: one picture of 2048 by 1280 points holds all motifs. `BOARDS` and `SHEETS` were chosen with a search over the map (free ground beside wide roads, not on the tram; blind walls that can be seen from the street) and then looked at one by one.
- For recessed entrances, solid fronts, steps and pavements, see [Ground and walking routes](#ground-and-walking-routes).
- `hill.ts`: the rock of Monteagudo. `hill.bin` (113 KB) is a grid of heights every 3 m, made by `build_hill.py` from the official heights.
  - `lay` makes one net of triangles, finer beside the paths, and `at` looks up the height in that same net. So the ground you walk on is exactly the ground you see. The player keeps `y = 0` there like on every street; `rise` in `main.ts` adds the height only for the drawing, the camera, the shadows and the light marks. So nothing else in the game has to know about hills.
  - Each path in `hill.bin` has its own line and heights (`HillPath`). `hillPaths.ts` draws the steps from edge to edge and puts handrails on the side of the valley and wherever the ground falls away. The same lines go to the collisions, with an opening where another path arrives.
  - `walk` stops you where it is too steep. Wheels stop at the foot (`SLOPE` in `collision.ts`).
  - Closer than 780 m the rock is a real thing in the city, and the camera looks 1150 m far. From further away `seenFromFar` draws it behind everything, like the mountains.
  - `castle.ts` builds the castle, the pedestal, the statue, the steps and the handrails with the tools of `carver.ts`.
- `sky.ts` paints the plain of the huerta below the horizon, for high places like the terrace of the castle or of your flat.
- `shopList.ts` holds 28 kinds of shops with 12 invented names each. `assignShops` gives every shop front one of them when the game starts: the same kind is not next door, the same name is far away, and squares that are known for their bars get more of them. `shops.ts` paints the names and the displays into two pictures; the wall shader puts them on the ground floors, one piece of wall for each shop. `clutter.ts` reads the same list, so the street in front of a shop fits what it sells.
- `clutter.ts` places about 31,000 things in the streets: terraces, plants, bins, benches, scooters, containers, posters, signs. Only the nearest are drawn, one draw call for each kind. They keep away from walking lines, roads, doors, lights and race lines. A car sends light things flying; they are back in place when you have been away.
- Colours: `film.ts` replaces the last step of the material shaders, so it works on every setting without an extra pass. One number, the exposure of the renderer, carries the time of day into it.
- Worn streets: `wearDown` in `wear.ts` runs in the worker with the rest of each piece. It throws dice per street, so neighbouring pieces agree and the same street always looks the same. The traces are flat pictures from one painted sheet, blended as 2 × picture × ground: they need no light, shadow or fog of their own.
- Light: at night lit shop windows throw light on the pavement (`spillLight` in `textures.ts`, one flat strip for each shop front, with the same dice as the windows), signs shine on the wall around them, and lamps have a halo (`lamps.ts`). All of it is switched off by day.
- `ultra.ts` is the third graphics setting. The city is first drawn into a picture, from whose depth we find corners and darken them softly, at half size; bright lights get a glow. The picture is marked like that of a headset, so the materials give the same colours as on the screen and need no second version. When Ultra is too heavy, the game first lowers the resolution and then goes back to High.
- Facts about real places need a source in `FACTS.md`.
- `wind.ts` holds one breeze for grass and trees. Trees bend a little and every twig trembles, all in the vertex shader. With "reduce motion" on the phone there is no wind.
- `grass.ts` draws tufts around the camera (10,000 at most on High, 16,000 on Ultra, none on Low) in one draw call: green in parks, dry in fields, never on football pitches. Tufts are found cell by cell while you move; they shrink with the distance and bend away from feet and wheels.
- Your character: `HERO` and `HEROINE` in `people.ts` are the two beginnings. The screen appears only when nothing is saved yet (`newcomer`). `figure` in `main.ts` lists the choices, for this screen and for the wardrobe at home: one of the 28 real people (`PERSONS`, portraits in `public/people/faces.webp`), and colours for shirt, trousers and hair where the pictures allow it. `Look.keep` holds what has its natural colour ('s', 't', 'h'). Characters saved before the real people get someone alike (`likeness`). Spanish texts must not say whether the player is a man or a woman.
- New game: `Wallet.erase` writes an empty wallet, the place is removed and the page loads again. Settings stay.
- `terraces.ts` puts people on the chairs and benches of `clutter.ts`. `busyAt` says how full it is at each hour; at night the chairs are empty. At most 60 guests near you exist (84 on Ultra, 16 on Low). They run from a car and come back. Nobody appears or leaves within 30 m of you, unless the clock jumps.
- `dogs.ts`: every eighth walker has a dog on a lead. Dogs sniff, sit down when the owner stops, look at you, and never step into the road alone.
- `riders.ts`: bicycles and electric scooters on the same streets as the cars. They keep right, stop at red lights, give way and ring a bell. A car follows them at a distance (`clearSpeed` in `traffic.ts`) and passes when there is room. After 4 seconds behind an obstacle a cyclist rides round it. A car driven by you can knock them down, like people on foot.
- Real people: `folk.ts` draws 28 Rocketbox models. Every person in sight gets a pose of 22 joints on the processor (`Body`: a moment of a clip, then hands and feet are put where they belong), the graphics chip bends the skin (`bones` is a picture with three points for each joint). Three levels of detail, one draw call per model and level. `Life` keeps what belongs to one person: model, colours, phase of the walk. `Figure.me` is the player: nobody else looks the same, and speed chooses between five gaits (`GEARS`). `Figure.simple` keeps somebody a simple figure. Until the models have arrived, everybody is.
- Poses: `Figure.pose` in `people.ts` gives the points for hands and feet, `reach` finds the angles of elbows and knees.
- `lens` in `shapes.ts` leaves out people, dogs and cyclists the camera cannot see, except within 26 m, because of their shadows. This saves more than the new life costs.
- Traffic, second version (`traffic.ts`):
  - `Navigation.ahead` finds the next junction even if it is a few short pieces of street away, and where to wait in front of it.
  - `turned` sees that a car is already in the next street in a sharp bend. Without it, cars and bicycles turned in circles at some corners and blocked everybody.
  - Whoever comes first to a junction goes first (`due`). Only drivers who do not cross each other are on it at the same time (`box`, `inside`), and nobody drives onto it when there is no room behind it (`full`).
  - `pass` drives round something that stands in the lane: you, your car, a fallen cyclist. `lane` moves a lane away from walls that stick into it.
  - If two drivers still block each other after 8 seconds, one slips past the other (`thin`).
- `bikes.ts`: scooters, motorcycles and electric scooters. They are vehicles like cars (`kind` 8 to 10) with their own size and weight in `vehicle.ts`. Parked ones belong to `clutter.ts` until you get on. A knock of more than 7.5 m/s throws the rider off (`thrown`, `tip`, and `tumble` in `main.ts`).
- `granvia.ts`: the real fronts of Gran Vía. `LOOKS` describes each building with colours and a row of letters, one per bay, for example `(Pssss)*P`. `lookOf` finds the building in the map by its place and number. `rowsOf` joins the walls along the streets and rounds the corners, `band` draws the bays with real depth, `temple` the two classical buildings.
  - It runs in the worker, for the pieces in `chunk.ts`. What is too thin to see from far away goes into `mid` (220 m) and `fine` (close by). Rails have their own see-through material.
  - The layers `pane2` and `pane3` in `textures.ts` are windows without a wall. The shader gives each its own blind, room and light.
  - To add another street: look at the photos, write the looks, and widen the box in `lookOf`.
- `oldtown.ts`: the real houses around the Cathedral. `HOUSES` gives each one its place, real height, and fronts: corners from left to right and a function that draws what is between them.
  - `addOldTown` runs before everything else. It finds the parts of each house in the map, sets their height and marks the walls that are drawn here with -2 in `e`, so no other code puts windows or shops on them. It also gives every shop a name that is not close to the same name.
  - `drawHouse` runs in the worker, and once more on the page for `solid.ts`.
  - `fronts.ts` has the tools (`Front`): `storey` is a wall with real openings, `bay` a glazed bay, `parapet`, `quoins`, `shop`, `lantern`. Coordinates are metres along the front, height, and depth in front of the wall.
- `squares.ts`: awnings with tables, the stone cross with its chains, the fountain and the pots. The cloth of the awnings opens where it would hide you.
- `domingo.ts`: the same for Plaza de Santo Domingo and Plaza de Julián Romea. Its list `NORTH` is added to `HOUSES`. `parts.ts` has what both files share: rows of flats, shops, tiled roofs, round shapes. A house can have a `roof`, and `loose` parts that stand free, such as the canopy of the theatre. The passage below the arch is opened in `build_city.py` (`ARCH`).
- `gardens.ts`: flower beds with benches, the pergola, kiosks, monuments, lamps. `plantSquares` runs before the collisions and gives the mapped trees there their real kind (`trees.ts` has the big ficus, the clipped laurel, yuccas and the dark trees beside the theatre). `noLamps` keeps the usual street lamps out of the middle.
- `floridablanca.ts`: the garden. `plantGarden` runs before the collisions and takes the place of the mapped trees there. `RING` is the line of the railings, `GATES` the openings in it; the railings are one see-through picture, so they cost two triangles for each panel. `gardenLamps` and `gardenSeats` find places for lamps and benches: beside the walks, never on them, benches turned to the walk. Plants keep away from every footpath in the map. `ficusFoot` in `trees.ts` gives the line around the roots of a big ficus, from the same numbers that draw them.
- `carmen.ts`: the church beside it, one more entry in `HOUSES`.
- `casino.ts`: the front of the Real Casino, also in `HOUSES`. The building is deep, so `build_city.py` puts its place (`CASINO`) at the front, and `DOORS` in `interiors.ts` says from where to look for the door.
- `consistorial.ts`: the town hall and the wing of the bishop's palace that ends in a porch, called by `HOUSES` in `oldtown.ts`.
- `glorieta.ts`: the square in front of it. `plantGlorieta` runs before the collisions; `onGlorieta` keeps generic lamps, benches and plants away, `GLORIETA_LAMPS` and `GLORIETA_SEATS` say where its own stand. The ground is `ground()` in `mapbuilder/glorieta.py`; both files list the same beds. The awnings of the terrace are one more row in `squares.ts`.
- `river.ts`: `riverWater` is the material of the whole river. `River` holds the sardine (a skin over the outline `LINE`, with scales laid on it) and the `Quay`. `Collision.addIsland` keeps swimmers out of them without letting anyone climb out there. The old mills are one more entry in `HOUSES` (`RIVERSIDE`).
- `quay.ts`: the stairs, the landing stage and the boats. `FLOORS` lists every flat place you can stand on below the street; `Quay.floor(p)` gives the height under someone, `Quay.climb(p)` where a swimmer can pull himself up, and `settle` moves someone up or down for one step (stand, fall, land, splash). Below the street the player keeps to walls of level `QUAY` while there is a floor, and of level `RIVER` in the water. The camera uses the same floors, so it looks over the stairs and the boats.
- `stadium.ts`, `bullring.ts`, `ringside.ts`: the old ground, the bullring and what is around them. `addStadium`, `addBullring` and `addRingside` run before the collisions and swap the flat blocks of the land registry for outlines with a way in (`SOLID` in `stadium.ts` lists all walls and stands). Both are drawn with a `Carver` in a frame of their own: the stands with `rows` and `bend`, the ring bay by bay with `bay`. Every seat of the stadium is one copy in an `InstancedMesh`; spectators sit on the same places. The insides of the ring are only drawn when you are close or high above. `ringCeiling` keeps the camera below the ceiling of the passage. The paving is `ground()` in `mapbuilder/condomina.py`.
- `veronicas.ts` describes the market, the church and the Almudí with the same tools as the houses of the old town (`House` in `parts.ts`), so they are drawn in the worker and get brick, stone, lit windows and less detail from far away. The market is one house with four fronts and its own roof. `PILLARS` lists what stands out of the walls and is made solid. `rampart.ts` draws the pit: `plano.py` leaves a hole in the ground there (material `pit`, never written to the map), and the same corners close it for people and cars. `carvings.ts` models the reliefs, which are only drawn from close by.
- `flores.ts` and `sanpedro.ts` use the same tools for Plaza de las Flores. The church is one house of the height of its chapels; the nave, the transept, the drum and the tower are free fronts on top of it (`loose`), the roofs and the dome come from `roof`. `flowersquare.ts` draws what stands on the square and is hidden from far away. `onFlores` keeps other furniture and lamps out, `floresTables` gives the tables to the terraces, and `FENCE` has the same corners as `PLOT` in `mapbuilder/flores.py`.
- `puentes.ts`: `bridgeStone` puts arches, piers, pedestals and river walls into the mesh of the banks (`cityMesh.ts`), so they have the same stone as the houses; `Bridges` draws everything of iron and makes it solid. `widenBridge` runs before the collisions, because Puente Nuevo is twice as wide as in the map. `nuevo(s, w)` and `beside(side, m, out)` turn metres along and across a bridge into places on the map. The lamps of Puente Viejo are drawn by `lamps.ts` (`BRIDGE_LAMPS`).
- `hospital.ts`: `hospital(s, u)` turns metres along (to the south) and across (to the east) into places on the map. `mapbuilder/hospital.py` has the same numbers (a test compares them): `decks` lays the three decks with water between them, and the two roads are `ROAD` wide. The builder makes the lines of the railings; `onHospital` keeps `cityMesh.ts` from drawing its brown walls there, because the bridge has its own. `archAt(t)` is the curve of an arch. The base of an arch is a solid room, so nobody gets under the cables. `river_path` leads the path by the water around the arches, because it passes below the bridge in reality. The billboard that stood in front of the bridge moved (`BOARDS` in `fans.ts`).
- `banos.ts`: the sign is a canvas picture on both sides of a board, at the kerb and not in front of a door. It is a thing (`addThing`) and not a wall, or `sidewalks.ts` would lose the pavement behind it. The stop of the walk beside it has `at` and is no postcard.
- Main page: four tiles for what you can do (`#tiles`, the line below each name comes from `tiles()`), and small links for the rest. A new thing to do becomes a tile, a new option a row in Settings below one of its three headings (`{ head }`). New game and To the Cathedral are in Settings.
- `silencio.ts` has no graphics and is tested alone. `head` is the place of the first drum on the loop, everyone else has a fixed distance `back`. Bearers are fixed to the float, the two rows follow `wide`, the free room at each metre. It only appears and disappears where the player cannot see it, and nothing of it is made before Holy Week or the switch in the settings (`prepareMarch` in `main.ts`).
- While it is out, `closed` takes its streets out of `Traffic` and `Riders`, `Lights.dim` switches lamps off, `Pedestrians.watch` lets walkers stop, and `silent` (0 to 1) darkens the light, lowers the sound and slows the clock. The candlelight on the robes is baked into the shape as `warm`, there are no real lights.
- To try it on any date: menu, Semana Santa, See it now (`seeMarch`). It sets `tonight`, which lasts until 5:00 and changes no setting, and uses the dark of a taxi trip (`byCab` with `show`) to put the procession there with `come`. The same page has the switch for every night. In scripts `game.week = 'on'` and `game.march`.
- `catalina.ts`, `clara.ts`, `eulalia.ts`, `cayetano.ts`: more entries of `HOUSES`. `catalinasquare.ts`, `clarasquare.ts` and `eulaliasquare.ts` draw what stands in front of them. `visitcentre.ts` lays the plans of the architects over the map (`up` and `low` turn a point of the plan into metres); its steel boxes hang over the ground, and only the concrete blocks and the fences are solid.
- `sanjuan.ts`, `sanesteban.ts`, `mubam.ts` and `prison.ts` are more entries of `HOUSES`, with everything that stands around them in `loose`. The prison is drawn in metres of its own plan; `jail(u, v)` in `places.ts` turns them into the map. `addMuseum` runs before the houses and the footpaths: it adds the gate, which the map does not have, and a path through the courtyard. Each file has a `guard…` function with the walls, fences and posts that stop you.
- `dig.ts`: the excavation. `SHEETS` holds the walls as they were traced on the aerial photograph. `four_places.py` lowers the ground to `DEEP` there (material `dug`, drawn at that depth by `chunk.ts`), and `addDig` closes the pit for people and cars with the same corners (`DIG` in `places.ts`).
- The Malecón: `malecon.py` cuts the ground, `embankment.ts` has the same lines (change both). Everything with a material that starts with `deck` is drawn at `RAISED` (1.5 m, `places.ts`). `guardMalecon` gives the promenade as one big tread with holes where the stairs are (`addTread(…, holes)`), and one tread for each step; walkers take their height from `stepHeight` too. Slopes keep wheels off the steps. The test walks everywhere and fails if a step is higher than two real ones. `gather` in `malecon.py` never takes a tree out of the list: trees in the way wait in the middle of the pool, and `plantMalecon` gives them the first free places. It runs after all other planting, so nothing else changes. The scan (`game/qa/floors.mjs`) knows this floor and its stairs.
- `salzillo.ts`: more entries of `HOUSES`. `near` lets a straight front replace walls of the map that stand up to 0.9 m in front of it, because the land registry shows the portals; the short walls at their sides go too. `onDoorstep` in `places.ts` keeps posters and benches away from the three doors.
- The Jardín de la Seda: `seda.py` cuts the ground, `seda.ts` has the same shore (a test compares them). Its lakes are not part of the river: `last` takes them out of `river`, `deck` and `rails`, and the material `pond` of the ground `water` is drawn at `LEVEL`, just below the grass. Nobody can fall in: the stones of `BANK` run up to the railings of the bridges, and `addPond` in `collision.ts` keeps things from being put into the water. The builder chooses its trees before the garden is cut out, so every tree in the city keeps its number, and `plantSeda` moves those that stand in the way.
- `nicolas.ts`: two more entries of `HOUSES`. The church is one low house; nave, crossing, drum and tower stand on it as free fronts (`walls`, in metres along and behind the main front). The round corner of the house is drawn in seven flat pieces (`turn`).
- `merced.ts`: one entry of `HOUSES` for the whole convent, drawn in metres east and north of its main door (`merced(e, n)`). `addMerced` runs before the houses and the footpaths, like `addMuseum`: it opens the walls for collisions (`foot` of two buildings), lays lawns and sand in the courtyard, adds the paths around the galleries, and moves five trees of the map inside the courtyard without changing their numbers. `arcade` draws one side of the courtyard, `gallery` the wall behind it with its ceilings. `Cloister` has hedges, the well and the low walls that stop you. No lamps or benches are put there (`CLOISTER` in `places.ts`).
- `cuartel.ts`: each pavilion is one entry of `HOUSES`, made by `pavilion` from its four corners in the order of the land registry (`Box`); `door` is the side with the white entrance. `addCuartel` joins the parts of the arts centre into one outline and makes the planter of the tower an eight-sided low building, so that you cannot step into it. It also adds the glass staircase of the library as a building of its own (style 1962), so that it stops you like a wall. Every wall needs a front, or the game puts ordinary shops in it. `area.json` was widened around the barracks; `drop_barracks_trees` takes the five mapped trees away, so that all later trees keep their number, and `plantCuartel` plants our own.
- `agua.ts`: the museum is not in the map, so `addAgua` adds it. `lean` draws flat shapes on a leaning wall: `r` of the building is its edge at the top, `foot` its edge on the ground. `mural` paints bands that run through waves, from water at one corner to land at the other.
- A stop of a walk with `at` is no postcard, for example the church of La Merced. `WALKS` leaves it out.
- `sidewalks.ts`: in the west, people use the middle of a narrow street with crooked walls; without that the streets south of San Nicolás had no way on foot.
- `jets.ts`: streams of water as ribbons along the path of the drops, and the surface of basins.
- The paving of these squares comes with the map: `old_town.py`, `santo_domingo.py` and `floridablanca.py` cut it into shapes that do not overlap, `m` names the stone (`STONES` in `chunk.ts`), `t` says how its pattern lies. Streets with `m` have no kerbs.
- `cathedral.ts`: the outside of the Cathedral. x runs from the main front to the east end, z to the south, in metres from the middle of the front.
  - Two meshes: `body` (about 60,000 triangles) is always there, `detail` (180,000: statues, balusters, leaves, window bars) only when you are closer than about 250 m.
  - `carver.ts` has the tools: `run` draws a moulding along a wall, `lathe` round pieces, `arch` openings, `hood` curved cornices. `both` moves the two meshes to the same place.
  - `chunk.ts` skips the plain block from the land registry (`isCathedral`), but its outline still stops you. `FEET` adds the columns that stand in front of it.
- `condomina.ts`: the shopping centre and the large shops beside the stadium. `hallOf` finds them by their place, `drawHall` draws them in the worker with the tools of `granvia.ts` (`Draw`, `Row`), `buildLetters` writes the names on the page.
- `dryland.ts`: everything north of `DRY` is dry land. `addDryland` puts bushes, reeds and palms into `city.planted` before the collisions are made, `plantLots` puts trees and tall lamps (`city.masts`) between the parking bays, `buildDryland` draws the green strips and the paving. Small plants are only drawn nearby (`REACH` in `trees.ts`).
- `fullscreen.ts`: full screen without the bars of the browser and the phone. The choice is remembered and Play returns to it. Leaving with Back or Esc pauses the game. The page only uses the area around the front camera while full screen is on, and `env(safe-area-inset-…)` in `style.css` keeps the buttons away from it.
- Walls behind a neighbour are not drawn. `e` has one height for each wall; `g` lists the parts of a wall that the neighbour leaves open (`find_gaps` in `build_city.py`, drawn in `chunk.ts`). Without them there were holes you could look through but not walk through.
- The land registry lists car parks and their lanes as buildings. `is_ground` in `build_city.py` leaves them out north of `DENSE`, and `ONE_HALL` joins the pieces of a hall.
