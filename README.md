# murcia3d

A small open-world driving game set in the centre of Murcia. It runs in the browser on a phone or computer.

A project by [NubeCode](https://www.nubecode.eu/), developed with [Claude](https://claude.com) by Anthropic.

## Put it online

1. Create a GitHub repository and push this folder to the `main` branch. On GitHub's free plan the repository must be public for Pages.
2. In the repository, open **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Open **Actions**, choose **Build Murcia and publish**, then **Run workflow**.

The workflow downloads the real map (once, then it is kept in the `map-data` branch), builds the city, runs the tests and publishes the game. The address appears in the finished run. If you pushed before step 2, that first run fails at the publishing step. Run it again.

To download newer map data later, run the workflow with **Download fresh map data** ticked.

## Run it on your computer

```bash
cd game && npm install && npm run dev      # test city, already included
```

With the real map (Python 3.11 or newer):

```bash
pip install -r mapbuilder/requirements.txt
python mapbuilder/build_city.py fetch
python mapbuilder/build_city.py build
```

`npm run dev` also prints a network address you can open on a phone on the same Wi-Fi.

## Where to change things

| What | Where |
|---|---|
| How the car drives | `HANDLING` in `game/src/vehicle.ts` |
| Map area | `SOUTH, WEST, NORTH, EAST` in `mapbuilder/build_city.py` |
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
| Facts, dishes, garages | `game/src/murcia.ts` |
| Traffic light timing | top of `game/src/signals.ts` |
| Sounds and their volume | `game/src/sound.ts` |
| Car designs | `DESIGNS` in `game/src/carModels.ts` |
| Cathedral model | `game/src/landmarks.ts` |
| Start position and church heights | `START`, `TALL` in `mapbuilder/build_city.py` |
| Parked cars, traffic, pedestrians, shadow detail | `PARKED` and `QUALITY` in `game/src/main.ts` |

## Data

Map data © OpenStreetMap contributors (ODbL). Surface photos by Poly Haven (CC0). Building data from the Dirección General del Catastro. The game shows these credits in its menu. Check both sets of terms before publishing changes to the data.
