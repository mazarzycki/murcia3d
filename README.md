# murcia3d

A small open-world driving game set in the real Murcia, from the old centre up to the stadium Nueva Condomina. It runs in the browser on a phone or computer.

A project by [NubeCode](https://www.nubecode.eu/), developed with [Claude](https://claude.com) by Anthropic.

## Put it online

1. Create a GitHub repository and push this folder to the `main` branch. On GitHub's free plan the repository must be public for Pages.
2. In the repository, open **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Open **Actions**, choose **Build Murcia and publish**, then **Run workflow**.

The workflow takes the real map from the branch named in `mapbuilder/map-branch.txt`, builds the city, runs the tests and publishes the game. The address appears in the finished run. If you pushed before step 2, that first run fails at the publishing step. Run it again.

For newer map data, run `fetch_wide.py` and `fetch_heights.py` in `mapbuilder` (about 20 minutes). Pack `osm.json` with gzip and push it with `heights.json.gz` to the branch in `mapbuilder/map-branch.txt`. `rock.npy` in that branch holds the heights for `build_hill.py`.

The branch `north` is published as a test version at `/next/`, with its own saved game.

## Run it on your computer

```bash
cd game && npm install && npm run dev      # test city, already included
```

With the real map (Python 3.11 or newer):

```bash
pip install -r mapbuilder/requirements.txt
mkdir -p data/raw && git fetch origin $(cat mapbuilder/map-branch.txt)
git archive FETCH_HEAD osm.json.gz heights.json.gz | tar x -C data/raw && gunzip data/raw/osm.json.gz
python mapbuilder/build_city.py build
```

`npm run dev` also prints a network address you can open on a phone on the same Wi-Fi.

## Check the city for glitches

Run [setup](tools/setup.sh) once. After a change to the [map builder](mapbuilder/), run `bash tools/map.sh` first: rebuilding the game alone reuses the old map. Then run from the project root:

```bash
bash tools/build.sh
python3 tools/glitches.py game/dist --before .work/live
```

[live.sh](tools/live.sh) builds `main` with the local map. To compare a map change, keep a copy of the previous real-city build **before** rebuilding and pass its directory to `--before` instead. Omit `--before` for a single geometry scan.

The checker uses Playwright, Chromium and Pillow, not a phone or a player save. It serves the builds only on loopback, mutes audio and closes its browser. It rejects the invented map. The [checks](game/qa/) are not loaded by players.

Open `.work/glitches/report.html`. With a comparable reference, **Before** and **Now** count findings in each build. **New** counts current findings with no previous match by check, detail and coordinates rounded to metres. It is not the difference between the totals. Select a check to see its locations; when **Now** is zero, the link shows the old locations instead. See the [December example](ROADMAP.md#ground-and-walking-routes).

Start with new locations, then use **Centre only** (within 600 m of the map origin). Filter by street or object and use X and Z in game metres to find the spot. Several checks can flag the same place. A finding is a lead, not a confirmed bug:

- The test walker follows each unique pavement, corner and crossing link with the player's 35 cm radius. **Blocked** means no continuous route was found within 1.2 m either side. **Detour** means there was a way through. Moving traffic is excluded.
- The tool samples paved areas and stairs and compares feet with the drawn floor. On hand-built fronts, it compares the drawing and collision at 80 cm above ground. A **front offset** means it hit both, but more than 50 cm apart. It leaves out windows behind a low sill, and places where something visible stands before the wall, such as a fence, a tree or a shelter. The controls remove the drawing and then the barrier from a matching front, only in the checker.
- The map stores vertices to the nearest centimetre. If a probe misses but finds level ground within 5 mm on **both** sides, the tool counts a paving seam separately. A one-sided edge or a wider hole still fails.
- **Prop in building** means the middle of an object or parked car is inside a house. **Prop in wall** means a wall goes through a parked bike. Both should be zero.
- Object overlaps use estimated footprints. Shop signs use five rays against tree and parasol meshes, with sideways viewpoints when available. Not every frontage has a clear place to stand. Leaves, camera effects, decorative steps and intentional barriers can explain a flag.
- Both builds use the same 30 [camera positions](tools/views.json), time, seed and Low graphics. Red marks pixels with a colour channel difference above 32/255. A view is flagged from 1% changed pixels. Older reference builds without the checker still supply pictures, but no geometry comparison.

The [publish workflow](.github/workflows/deploy.yml) is set up to compare the test build with the normal game. The check is advisory: it does not block publication. Look for the summary in the run and extract the `murcia-glitches` artifact before opening the report. The compact JSON is for other tools.

Run `python3 tools/test_glitches.py` for the report and `(cd game && npm test -- glitches.test.mjs)` for the focused game checks. Use `bash tools/test.sh` for the full suite on both maps: the invented city alone cannot test the [real staircases, arcades and Los Cubos crossing](game/tests/glitches.test.mjs). After map builder changes, also run `python3 -m pytest -q mapbuilder`.

## What comes next

The next steps, in order, are in [ROADMAP.md](ROADMAP.md).

## Work on it with Claude

`CLAUDE.md` holds the rules and commands for a new chat. The helper scripts are in `tools/`; start with `bash tools/setup.sh`.

## Where to change things

| What | Where |
|---|---|
| How the car drives | `HANDLING` in `game/src/vehicle.ts` |
| Map area | `mapbuilder/area.json` |
| Street widths | `ROADS` in `mapbuilder/build_city.py` |
| Building colours | `game/src/cityMesh.ts` |
| Windows, shops and ground | `game/src/textures.ts` |
| Prices and abilities of cars | `STATS` in `game/src/vehicle.ts` |
| Fares and tips | `bill` in `game/src/taxi.ts` |
| Pay and space for orders | `payment`, `SPACE` in `game/src/delivery.ts` |
| Story missions, texts and prizes | `MISSIONS` in `game/src/story.ts`, Spanish texts in `i18n.ts` |
| Race routes, medal times and prizes | `ROUTES`, `tracks`, `PRIZES` in `game/src/races.ts` |
| Main page, help and About text | `game/index.html`, in both languages |
| Spanish texts | `game/src/i18n.ts` |
| Length of the day, colours of the light | `game/src/daylight.ts` |
| Picture shown when the link is shared | `game/public/preview.jpg` |
| Colours and fonts of the interface | `game/src/style.css` |
| Kinds and names of shops | `game/src/shopList.ts` |
| Displays in the shop windows | `game/src/shops.ts` |
| Facts about real places | `game/src/murcia.ts`, with their sources in `FACTS.md` |
| Colours of day, evening and night | `MOODS` in `game/src/daylight.ts` |
| The Ultra setting: soft shadows and glow | `game/src/ultra.ts` |
| Grass and wind | `game/src/grass.ts`, `game/src/wind.ts` |
| Light and sky at each hour | `MOODS` in `game/src/daylight.ts` |
| Contrast, cool shadows and warm light | `game/src/film.ts` |
| Cracks, repairs, oil, manhole covers and drains | `game/src/wear.ts` |
| Real people in the streets: who is who, waiting, walking | `game/src/folk.ts`, made by `folk/` |
| Full screen button | `game/src/fullscreen.ts` |
| Real fronts on Gran Vía | `LOOKS` in `game/src/granvia.ts` |
| Real houses around the Cathedral | `HOUSES` in `game/src/oldtown.ts`, tools in `game/src/fronts.ts` and `game/src/parts.ts` |
| Real houses on Plaza de Santo Domingo and Plaza de Julián Romea, Teatro Romea | `NORTH` in `game/src/domingo.ts` |
| Jardín de Floridablanca: railings, monuments, fountain, trees | `game/src/floridablanca.ts`, paths and beds in `mapbuilder/floridablanca.py` |
| Front of the Real Casino on Calle Trapería | `CENTRE` in `game/src/casino.ts`, its door in `DOORS` in `game/src/interiors.ts` |
| Town hall, and the end of the bishop's palace towards the river | `game/src/consistorial.ts` |
| Glorieta de España: flower beds, pools, fountain, monument, palms | `game/src/glorieta.ts`, paving in `mapbuilder/glorieta.py` |
| The sardine in the Segura, the old mills, reeds, colour of the water | `game/src/river.ts` |
| Landing stage, its stairs and boats | `game/src/quay.ts` |
| Old stadium La Condomina | `game/src/stadium.ts` |
| Bullring | `game/src/bullring.ts` |
| Fence, car park entrance and trees around them | `game/src/ringside.ts`, paving in `mapbuilder/condomina.py` |
| Market of Verónicas, Almudí, church and houses beside them | `game/src/veronicas.ts`, reliefs in `game/src/carvings.ts`, paving in `mapbuilder/plano.py` |
| Plaza de las Flores and the church of San Pedro | houses in `game/src/flores.ts`, church in `game/src/sanpedro.ts`, fountain, terraces and stalls in `game/src/flowersquare.ts`, paving in `mapbuilder/flores.py` |
| Puente Viejo and Puente Nuevo, walls and rails by the river | `game/src/puentes.ts`, houses at the southern end in `game/src/puenteviejo.ts` |
| Museo Ramón Gaya and Plaza de Santa Catalina | houses and church in `game/src/catalina.ts`, monument, trees and terraces in `game/src/catalinasquare.ts` |
| Santa Clara la Real | `game/src/clara.ts`, its small garden in `game/src/clarasquare.ts` |
| Plaza de Santa Eulalia | church and houses in `game/src/eulalia.ts`, visitor centre and monument in `game/src/eulaliasquare.ts` |
| Visitor centre of Monteagudo | `game/src/visitcentre.ts`, the chapel in `game/src/cayetano.ts` |
| San Juan de Dios | `game/src/sanjuan.ts` |
| San Esteban | palace and church in `game/src/sanesteban.ts`, excavation in `game/src/dig.ts` |
| Museo de Bellas Artes, its courtyard and the school beside it | `game/src/mubam.ts` |
| Cárcel Vieja | `game/src/prison.ts` |
| Calle Trapería | houses in `game/src/traperia.ts`, wall lanterns and café tables in `game/src/lanterns.ts` |
| Avenida Alfonso X el Sabio | houses in `game/src/alfonso.ts`, museum, school and Santa Ana in `game/src/learning.ts`, trees, planters, lamps and statues in `game/src/avenue.ts`, paving and footpaths in `mapbuilder/alfonso.py` |
| Plaza Circular | fountain and letters in `game/src/plaza.ts`, plants, lamps, shades and wires in `game/src/redonda.ts`, houses, old station, café and walls in `game/src/circular.ts`, paving in `mapbuilder/redonda.py` |
| Paving of these places | `mapbuilder/old_squares.py`, `mapbuilder/four_places.py` |
| Squares with their own furniture | `game/src/places.ts` |
| Old city wall in its pit | `game/src/rampart.ts` |
| Church of El Carmen and the museum beside it | `game/src/carmen.ts` |
| Flower beds, pergola, kiosks, monuments and lamps on those two squares | `game/src/gardens.ts`, paving in `mapbuilder/santo_domingo.py` |
| Paving, awnings and the cross on those squares | `mapbuilder/old_town.py`, `STONES` in `game/src/chunk.ts`, `game/src/squares.ts` |
| Shopping centre, large shops and their signs in the north | `game/src/condomina.ts`, `UNITS` for the shops |
| Ravines, bushes, trees on car parks, paving around the stadium | `game/src/dryland.ts` |
| Simple figures: footballers, and everybody if the real people cannot be loaded | `game/src/people.ts` |
| Terraces, benches, bins and other things in the streets | `TRAITS` and `place` in `game/src/clutter.ts` |
| How full the terraces are at each hour | `BUSY` in `game/src/terraces.ts` |
| Speed, grip and price of cars, scooters and motorcycles | `STATS` in `game/src/vehicle.ts` |
| Number of guests, dogs and cyclists | `QUALITY` in `game/src/main.ts` |
| Mountains | `game/src/horizon.ts`, made by `mapbuilder/build_horizon.py` |
| Facts, garages | `game/src/murcia.ts` |
| Dishes, prices, menus of bars and shops | `game/src/food.ts` |
| Guided walks: stops and what the guide says | `game/src/tours.ts` |
| Real Murcia posters, banners and billboards | `game/src/fans.ts` |
| Traffic light timing | top of `game/src/signals.ts` |
| Sounds and their volume | `game/src/sound.ts` |
| The recordings themselves | `sounds/make.py`, listed in `sounds/SOURCES.md` |
| Car designs | `DESIGNS` in `game/src/carModels.ts` |
| Outside of the Cathedral | `game/src/cathedral.ts` |
| Bridges | `game/src/landmarks.ts` |
| Rock of Monteagudo, castle, Christ | `HILL_…` in `mapbuilder/build_city.py`, `mapbuilder/build_hill.py`, `game/src/castle.ts`, `game/src/hillPaths.ts` |
| Start position and church heights | `START`, `TALL` in `mapbuilder/build_city.py` |
| Parked cars, traffic, pedestrians, shadow detail | `PARKED` and `QUALITY` in `game/src/main.ts` |

## Data

Map data © OpenStreetMap contributors (ODbL). Surface photos by Poly Haven (CC0). People by [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) (MIT). Ideas for the colours and the worn streets come from [Slop New York](https://github.com/mrdoob/slop-newyork) by mrdoob (MIT). Building data from the Dirección General del Catastro. The game shows these credits in its menu. Check both sets of terms before publishing changes to the data.
