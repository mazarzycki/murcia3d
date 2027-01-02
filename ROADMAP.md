# Roadmap

What we can build next in Murcia Open World, in the order we recommend.

**Updated:** 2 January 2027. What the game can do today is in [architecture.md](architecture.md). Sources for real places are in [FACTS.md](FACTS.md).

## How we work

- Everything new goes to the test version first. It moves to the normal game only after a yes from Marek.
- One step at a time. The next step starts after a question, never by itself.
- Facts about real places are checked and get a source. What we guess, we write down as guessed.
- No real logos, no crest and no sponsors.

Sizes are the working time of Claude, without waiting for answers. They come from earlier steps: Calle Trapería, Avenida Alfonso X and the guided walks took between one and two hours each, six places together almost three.

| Size | Working time |
|---|---|
| S | Up to one hour |
| M | One to three hours |
| L | Several sessions, so we split it |

## Overview

| # | Step | Size | Needs from Marek |
|---|---|---|---|
| 1 | [Speed on real phones](#1-speed-on-real-phones) | L | Test on the iPhone 15 and the Linux PC |
| 2 | [A finder for glitches](#2-a-finder-for-glitches) | M | Nothing |
| 3 | [Map to the west: Museo Salzillo and Malecón](#3-map-to-the-west) | L | Nothing |
| 4 | [Seven more places on today's map](#4-seven-more-places-on-todays-map) | L | Nothing |
| 5 | [Spring festivals](#5-spring-festivals) | L | Nothing |
| 6 | [Story, chapter two](#6-story-chapter-two) | L | Approve the story |
| 7 | [Safe progress](#7-safe-progress) | S | Nothing |
| 8 | [Home Screen and offline](#8-home-screen-and-offline) | M | Test in flight mode, one iPhone |
| 9 | [Photo mode](#9-photo-mode) | S | Nothing |
| 10 | [Rain and weather](#10-rain-and-weather) | M | Nothing |
| 11 | [Reasons to come back](#11-reasons-to-come-back) | M | Decide about an online ranking |
| 12 | [Streets between the finished places](#12-streets-between-the-finished-places) | L | Choose the first street |
| 13 | [Inside the Cathedral](#13-inside-the-cathedral) | L | Photos |
| 14 | [Map to the south and east](#14-map-to-the-south-and-east) | L | Nothing |
| 15 | [Places far outside](#15-places-far-outside) | L | Decide if we want them |

Small things we can do between two steps are in [Small fixes](#small-fixes).

## Dates that do not move

| Date | What | What it means for the game |
|---|---|---|
| 6 January 2027 | Last day of the Christmas lights | Nothing to do: from the 7th they are gone by themselves (`isChristmas` in `murcia.ts`) |
| 19 to 28 March 2027 | [Holy Week](https://itrem.carm.es/en/event/semana-santa-de-murcia--M425244/) | Step 5 should be in the normal game before the 19th |
| 30 March 2027 | [Bando de la Huerta](https://itrem.carm.es/en/celebration?ficha=460) | The best day of the year to share the game |
| 3 April 2027 | [Entierro de la Sardina](https://www.turismoregiondemurcia.es/en/event/entierro-de-la-sardina-M424175/) | The same |

If time gets short, move step 5 forward and do step 4 afterwards.

## 1. Speed on real phones

**Why now:** every tweet brings people with phones we have never tried. So far we have results from the Galaxy S25 Ultra (69 to 109 pictures per second) and an iPhone (29 on Low).

**First: the game crashed on an iPhone 15** (Chrome, 28 December 2026): it loaded the city and the browser closed the page. Memory is a likely cause, not confirmed. The first measurements counted the largest renderer on the computer and switched to Low only after loading.

**29 December, local test on the real map:** `python3 tools/memory.py --quality low --travel --switch` now starts on Low. In Chromium at phone resolution, the renderer peak to the menu went from 1,055 to 793 MiB. The peak through the trip (Cathedral, Avenida Alfonso X, Nueva Condomina and back) went from 1,146 to 888 MiB, before switching settings. Loaded street geometry at the menu fell from 145 to 62 MiB. These are single runs on Linux, not total device memory or an iPhone result. Try `--quality auto` to check the iPhone question and default setting.

- [ ] Find what fills the memory: the parsed map, collisions, ways for people and cars, finished pieces of the city
- [ ] Keep only the part of the map around the player, or pack it into typed arrays. Goal: less than half of today
- [x] Start on Low on phones that do not report memory, unless a graphics setting was saved
- [x] Share city and motorway textures, use smaller textures on Low and pack the colours and indices of street geometry
- [x] 29 December: Marek found the local test build playable on an iPhone. Settings showed 29 frames per second on Low. The memory changes and iPhone message went to `main` that day.
- [x] 31 December: Marek played 12 minutes on the iPhone, by motorcycle from the Cathedral to Nueva Condomina and back, and half way to Monteagudo. Smooth all the time, 51 frames per second on Low in the last minute (29 on 29 December). High and Ultra were not tried
- [x] iPhones start like every other phone (31 December). The message comes only if the page closed while loading last time; closing the page yourself does not count. Tried in a simulated iPhone, not on a real one
- [x] Until it works: a friendly message on iPhones before anything big is loaded (`iphone.ts`, in the test version since 28 December). Take it out when the memory is solved

**Slow computers:** a Linux PC with Intel UHD Graphics (Jasper Lake) gets 19 pictures per second on Low in full screen and 25 in a small window. So pixels are not the main cost there. Goal: 30 in full screen.

A first count on Low (`python3 tools/triangles.py`, rough numbers): 2.2 to 2.5 million triangles in view. Trees and other repeated things more than 500 m away are the biggest part: about 1.06 of 2.5 million on Avenida Alfonso X, 0.7 of 2.2 million at the Jardín de Floridablanca.

- [x] On Low, omit tree groups wholly beyond 300 m and load street tiles within 350 m instead of 690 m. The avenue view in the travel test dropped from about 1.36 million to 0.86 million triangles.

- [ ] Measure Avenida Alfonso X, Gran Vía, Plaza de Santo Domingo and Nueva Condomina on the S25 Ultra
- [ ] The same on one older or cheaper Android phone
- [ ] Count, without names or cookies, how often the game had to go down to Low, and how often the 3D view was lost. Add this to the privacy text on the About page
- [ ] Draw the big plane trees and the ficus with fewer triangles when they are far away
- [ ] Make the first download smaller. Today it is about 10.2 MB packed: 2.7 MB map, 1.8 MB sounds, 1.4 MB people. Idea: load the north and Monteagudo only when you go there

**Done when:** the game runs for ten minutes on an iPhone 15 without a crash, an ordinary phone from the last four years holds 30 pictures per second on the avenue, and the game starts with less than 7 MB.

## 2. A finder for glitches

**Why now:** most reports from players were of one kind: walls you can walk through, walls you cannot see, walking in the air, benches in the way, missing stairs. A program can look for these before we publish.

- [x] Probe the walking network, paved areas, Monteagudo paths and steps, and the river landing for obstructions and floor gaps
- [x] Compare drawn and solid walls on the hand-built frontage lines, including a deliberately removed wall
- [x] Check benches, lamps, trees and signs against crossings, entrances and walking lines
- [x] Check views of shop names through trees and parasols
- [x] Take the same 30 pictures of the city before and after a change and show the differences
- [x] Review the first 31 invisible-wall reports: open the recessed entrances and covered walks, close the gaps under the school landing and check projecting stonework and internal walls from the street
- [x] Review the 21 ground warnings and 399 blocked links. [Neither remained in the rebuilt city](#ground-and-walking-routes).
- [x] Parked scooters stood inside walls (reported by Marek on 30 December, Calle de la Frenería). A free place was only measured by its distance to the nearest wall, so the inside of a house counted as free. 446 scooters, motorcycles and kick scooters had their middle inside a building and 63 more touched a wall; benches, bins, tables, signs and 7 parked cars had the same fault. Now none, and the checker looks for it (`prop in building`, `prop in wall`)
- [x] Check the 118 front offsets (30 December). Most were doorways, shop fronts and covered walks drawn 0.5 to 1.4 m deep while the solid wall stayed at the street, so you stopped in front of nothing. The fronts now tell the collision where they lie back, and you can step in. The yellow house at the Puente Viejo and the offices beside San Juan de Dios had a crooked map outline in front of their wall. One pier of the Cathedral could be walked into, because `cut` dropped a long line that only crossed the wall. One reading stays and is harmless: the visitor centre leans against Santa Eulalia, and the gap between them is too narrow to enter. The rest were false alarms: fences, trees, bins and shelters before a wall, and windows behind a low sill. Not tried on a phone
- [x] A stone base ran across the foot of about 60 doors and shop fronts in 22 hand-made buildings, among them Santo Domingo, Palacio Almodóvar, Teatro Romea and Palacio Episcopal (30 December). Each base now stops at the door. The west front of Santo Domingo follows a [photo](FACTS.md): three round doorways down to the ground, two low steps before the middle one. Not tried on a phone
- [ ] The rest of that front is still freer than the photo: the real one has flat pillars, a straight gable and a niche with a figure, not columns and curls
- [x] Lamps in front of church and palace doors (31 December). Of 116 doors drawn by hand, three had a lamp in front, two of them at San Pedro. A café table with four chairs stood before a door too. All 116 are free of these now, and lamps and street furniture know these doors. Four mapped trees near such doors keep their real place. Not tried on a phone
- [x] Review the obscured signs: 80 before, 1 now (30 December). 67 were behind trees, most of them orange trees with their crown exactly at the height of the name, and 13 behind café parasols. The trees keep their mapped place; those in front of shops now have a longer bare trunk. 21 of about 4,000 parasols are gone, their tables stay. One is left: Heladería Polo, Calle Virgen de la Esperanza, where the mapped tree stands 1.9 m from the wall. Not tried on a phone
- [x] Review the objects where people walk (30 December). On crossings 58 before and 9 now, on corners 115 and 17, on pavements 1,324 and 89, in front of shop doors 436 and 10. Most were street lamps, which the game places itself: they now stand beside the walking lines. Where a row of trees stood on a line, the line passes beside it if there is room. Signs, boards, plants and café tables keep the way to the shop door free, so there are about 1,650 fewer café tables (5,703 before). Part of the drop in front of shops comes from the checker: it now looks at the door that is drawn, not at the middle of the shop front. Not tried on a phone
- [ ] What is left there is mostly trees (82 of 125), and mapped trees keep their real place. Also 26 lamps with no better place nearby
- [x] A hole in the ground beside the tram on Avenida Don Juan de Borbón, up to 12 cm wide: two pieces of track met at an angle and left a wedge open. `tram_bed` closes these. A second reading there was a 5 mm line from rounding the map to centimetres; the checker now measures such seams exactly
- [x] The [automatic check](.github/workflows/deploy.yml) ran on GitHub for the first time on 30 December, with the move to the normal game, and saved its report

**Done when:** the list is empty for the whole old town, and a wall we remove on purpose is found.

### Ground and walking routes

**30 December 2026 · local `north` build, Chromium on Low.** The rebuilt map had **no blocked links and no missing floor, sinking or floating warnings**. “Before” is the 29 December scan after the invisible-wall work, not the published game. None of the 30 pictures reached the change threshold in that earlier run. The scan in the table checked geometry only; we did not repeat the iPhone test.

Before publishing, the same 30 pictures were compared with the normal game: 15 changed by 1% to 12%. All 15 were looked at. The rebuilt map gives other sizes to trees and other places to benches, planters and invented shop names; no building or ground was missing.

| Check | Before | Now | New |
|---|---:|---:|---:|
| Blocked | 399 | 0 | 0 |
| Missing floor | 6 | 0 | 0 |
| Sinking | 14 | 0 | 0 |
| Floating | 1 | 0 | 0 |
| Front offset | 115 | 118 | 3 |
| Obscured sign | 86 | 82 | 50 |
| Prop on crossing | 83 | 59 | 4 |
| Prop on corner | 161 | 117 | 5 |
| Prop on pavement | 2,277 | 1,333 | 103 |
| Prop on shop approach | 445 | 445 | 151 |
| Detour (passable) | 2,465 | 1,311 | 139 |
| **Total** | **6,052** | **3,465** | **455** |

These are candidates for review, not a bug count. The checker no longer flagged 3,042 earlier findings. A moved object can lose its old flag and pick up a new one.

- **Walking:** clipping paths at the playable edge brought blocked links from 399 to 65. Opening mapped passages under buildings brought that to 40. Adjusting posters, corners and bends left two: a bus shelter near Puente del Hospital and a tram shelter at Los Cubos. Both routes are now clear. Rebuilding the network changed the number of links from 37,035 to 36,836.
- **Sinking:** 11 warnings came from stone steps at San Juan de Dios, Museo de Bellas Artes, Colegio Andrés Baquero, Colegio Jesús María and Museo Arqueológico. The player's feet now follow the steps instead of staying at street level. The other three came from hidden stonework at the Puente Viejo shrine. Only exposed edges are drawn now; the base is still solid.
- **Gaps:** the builder had dropped two small pieces at the Avenida de la Flota tram crossing, leaving a gap about 31 cm wide. Four other locations were rounding seams, now counted separately. At Monteagudo the checker missed the pavement and first tread above the soil, causing one missing-floor and one floating warning.

**Verification:** the scan covered 2,217,515 floor probes and 1,062 frontage segments. The checker caught both deliberate faults: a missing drawing and a missing barrier. Type checking and the production build passed, as did 114 game tests on each map, 32 map builder tests and 5 report tests. [How the fixes work](architecture.md#ground-and-walking-routes) · [How to repeat the checks](README.md#check-the-city-for-glitches).

## 3. Map to the west

**Why:** the Museo Salzillo, one of the best-known museums of the city, is 320 m outside the map, and the procession of Good Friday morning [starts from the church beside it](https://www.festivalesdeespana.com/festival/semana-santa-de-murcia-murcia). The map data is already here: streets from OpenStreetMap and about 2,500 building shapes from the land registry, saved in the branch `map-monteagudo`. No new download is needed.

- [x] Move the western edge from x = -537 to the ring motorway MU-33, between the river and Jardín de la Seda: 2,205 more building parts
- [x] Traffic, pedestrians, taxi and delivery in the new streets, and new surroundings behind them
- [x] Museo Salzillo and the church of Nuestro Padre Jesús beside it, on Plaza de San Agustín, with San Andrés next door
- [x] Paseo del Malecón with its wall, palms and garden, and the small park in front of the market of Verónicas
- [x] Jardín de la Seda with the old factory chimney, two lakes, a stream, the auditorium and the café
- [x] Casa Díaz Cassou and the church of San Nicolás
- [x] Five postcards and a seventh guided walk, from the Malecón to the Jardín de la Seda
- [x] Memory and speed measured again, because the map file grows (again after each part)

**Done when:** you walk from Plaza de las Flores to the Museo Salzillo without a border, and all new texts have a source.

**Split:** the plain streets, then the museum and the Malecón, then the garden, the church and the house, all built on 31 December 2026. Left for later: the monument with a lion on the Malecón, because its place is not known.

## 4. Seven more places on today's map

Each one needs a real look, a checked text in two languages, a postcard and a place in a walk.

| Part | Places | Idea for a walk |
|---|---|---|
| A, north | Teatro Circo, Universidad (Campus de la Merced) | Evening walk past two theatres |
| B, south | Iglesia del Carmen with the Museo de la Sangre, Cuartel de Artillería, Museo de la Ciencia y el Agua | Barrio del Carmen |
| C, river | Puente del Hospital, the lost Arab baths of Gran Vía (only a story and a sign) | Added to the river walk and to Islamic Murcia |

- [x] Part A: Teatro Circo, the university of La Merced with its cloister, which you can walk into, and the church beside it; two postcards and an eighth guided walk
- [x] Part B: the barracks around their square with the white water tower (the map now ends 90 metres further west there), the science museum with its leaning painted walls, the church of El Carmen as a stop; three postcards and a ninth guided walk
- [x] Part C: Puente del Hospital with the white arches of Calatrava, one postcard, and a new first stop of the river walk; a sign and a stop for the lost Arab baths in Islamic Murcia

**Done when:** the album has 41 postcards (37 after part A, 40 after part B, 41 after part C) and none of them stands in front of a plain house.

## 5. Spring festivals

**Why:** for people from Murcia this is the week of the year. Between Holy Week and the Sardine the game can look different by itself, like at Christmas.

- [ ] A calendar in the code with start and end of every festival, and a switch in the settings to see one at any time. Done for Holy Week (`calendar.ts`)
- [ ] **Bando de la Huerta:** people in traditional clothes, food huts on the squares with dishes from the album, flowers on the balconies, a parade with floats
- [ ] **Entierro de la Sardina:** evening parade, whistles and toys thrown from the floats, the sardine burns by the river, fireworks you can see from the Cathedral
- [x] **Holy Week:** the silence procession of Maundy Thursday at night, with candles, covered drums and closed streets. In the normal game since 2 January 2027. The menu has a page Semana Santa with See it now, for any date. Left out: the door of the church of San Lorenzo, which is a plain block in the game, and all other processions
- [ ] One small job per festival: bring food to a hut, collect the toys
- [ ] Clothes for the people we already have. This is the hardest part, because the free models have no traditional clothes

**Decided:** a quiet procession. People walk slowly with candles and drums, the streets are closed for cars, no jokes and no tasks. So there is no job for Holy Week.

**Done when:** each festival turns on and off on its date, and looks right on Low graphics too.

## 6. Story, chapter two

**Why:** seven missions are finished quickly. The new places have no story yet.

A first idea. The people are invented, the places are real:

| # | Mission | Where | What you do |
|---|---|---|---|
| 8 | Grandmother's photographs | Casa Lola, Plaza de Toros | Five old photos fall out of the recipe book. Find the place where the first was taken |
| 9 | Below the ground | San Esteban | A riddle leads to a house that is only a wall today |
| 10 | The last tram | Plaza Circular, Nueva Condomina | Follow somebody by tram and not by car |
| 11 | A letter | Cárcel Vieja | A quiet mission on foot. The prison has a hard past, so there are no jokes here |
| 12 | Up to the Christ | Monteagudo | Reach the top before sunset and take the last photo yourself |

- [ ] Marek approves or changes the story
- [ ] New kinds of tasks: find the spot of a photo, follow somebody by tram, climb against the sun
- [ ] Progress inside a mission is saved. Today a closed page starts the mission again
- [ ] Texts in English and Spanish, checked so that they fit any player

**Done when:** a new player can finish chapter two without help, and an old saved game goes on after mission seven.

## 7. Safe progress

**Why:** money, cars and postcards live in one browser. A new phone or cleared data deletes everything. It is also needed for step 8: on an iPhone, a game on the Home Screen [has its own storage](https://dzone.com/articles/ios-pwa-installation) and starts from zero.

- [ ] Settings > Copy my progress: a short text or a file, without an account
- [ ] Settings > Bring my progress: checks the text, shows what is inside, asks before it replaces anything
- [ ] Ask the browser to keep the saved game (`navigator.storage.persist`)

**Done when:** a game moves from a phone to a computer and back, and a broken text does no harm.

## 8. Home Screen and offline

**Why:** the first wish of this project was to play without internet. On an iPhone it is also the only way to get rid of the bars of the browser, because Safari does not give [full screen](https://caniuse.com/mdn-api_element_requestfullscreen) to games on web pages.

- [ ] Icon, name and colours for the Home Screen (web app manifest and the tags for Apple)
- [ ] A service worker that keeps the game on the phone, about 10 MB
- [ ] A clear message when a new version is ready, and no mix of old and new files
- [ ] The test version keeps its own copy
- [ ] The counter stays quiet without internet

**Done when:** the game starts in flight mode on the S25 Ultra, and an update arrives after the next start with internet.

## 9. Photo mode

**Why:** good pictures are the best advertising, and today a screenshot shows all buttons.

- [ ] Hide the buttons, move the camera freely, choose the hour and the zoom
- [ ] Save or share the picture with a small line "Murcia Open World" and the name of the street
- [ ] Hide the player if you want
- [ ] A link that opens the game at a place, for example at the Cathedral

**Done when:** a picture goes from the game to WhatsApp or Twitter with three taps.

## 10. Rain and weather

- [ ] Rain with wet streets, puddles, umbrellas and the sound of it
- [ ] Rare, as in the real city, and never during the first minutes of a new player
- [ ] Cars slide a little more, fewer people on the terraces
- [ ] Hot summer light and haze; the orange trees flower in spring
- [ ] Off on Low graphics if it costs too much

**Done when:** rain costs less than five pictures per second on the S25 Ultra.

## 11. Reasons to come back

- [ ] Three small tasks every day: a dish, a ride, a place
- [ ] Two or three new races, one of them by scooter in the old town, one on the road to Monteagudo
- [ ] A rowing boat on the Segura from the landing stage
- [ ] A reward for the full album and for all walks, for example a special car and a view from the Cathedral tower
- [ ] Hidden things to find: ten small sardines all over the city
- [ ] A voice that reads the texts of the walks, with the voices the phone already has
- [ ] An online ranking for races and penalties. This needs a small server, rules against cheating and a new privacy text, so it is a decision of its own

**Done when:** there is something new to do after the last mission, without a server.

## 12. Streets between the finished places

The finished places are islands. Between them stand houses drawn by rules. In this order, because visitors walk here:

1. Calle Platería, between Calle Trapería and Plaza de Santa Catalina
2. Alameda de Colón and Calle de los Molinos, from the bridges to the Jardín de Floridablanca
3. Calle Jabonerías and the lanes around Teatro Romea
4. Calle San José and Ronda de Garay, between the city wall and the bullring
5. Avenida de la Constitución, from Plaza de la Fuensanta towards Plaza Circular

**Done when:** each street was compared with photos, like Calle Trapería. One street is one step.

## 13. Inside the Cathedral

It stays simple until we can show it as it really is. Waits for photos from Marek: the main nave from the door, the high altar, the choir with the organ, the way around the altar, the Capilla de los Vélez inside and outside, the floor, the vaults, one picture per chapel.

**Done when:** every part follows a photo, and nothing is invented.

## 14. Map to the south and east

The map data for both sides is here as well.

| Side | Place | Distance from the map today | Worth it because |
|---|---|---|---|
| South | Estación del Carmen and its museum | 280 m | Arrive in Murcia by train: a good new start of the game |
| East | Auditorio Víctor Villegas and the park by the river | 510 m | Concerts, and more river |
| North-east | Castillejo de Monteagudo | 180 m | Palace of the Wolf King, belongs to the walk Islamic Murcia |

**Done when:** each side has its own test version, one after the other.

## 15. Places far outside

- Santuario de la Fuensanta, 5 km south, in the hills
- Monasterio de los Jerónimos and the water wheel of La Ñora, 5 to 7 km west
- Another city with the same tools. For another city in Spain the map builder mostly needs a new border and middle point. The landmarks are the real work

For hills with roads we need a new way of driving, because cars in the game only know level ground.

## Small fixes

Each of them is short. We can do a few together between two steps.

- [ ] The body of the player hides the green arrows when you walk exactly on them
- [ ] The text under the shared link only speaks about the taxi. It should also mention the walks
- [ ] Zoom with two fingers in menus and long texts, for people who need bigger letters
- [ ] Play with a controller on a computer
- [ ] New preview picture with the walks
- [ ] A page for the press: five pictures, ten sentences, one contact

## Details that are still guessed or simplified

They are honest gaps, listed in [FACTS.md](FACTS.md). A photo of any of these from somebody in Murcia helps at once.

| Place | What we do not know |
|---|---|
| Plaza de Santo Domingo | Parts of the west front of the church, the walls inside Calle Arco de Santo Domingo |
| Palacio Episcopal | West side |
| Plaza de las Flores | Most fronts in the side streets, exact places of tables and lamps |
| Santa Clara la Real | Inner sides and most windows |
| San Esteban | Sides of the palace, the eastern end of the church, the depth of the ruins |
| Cárcel Vieja | Which parts of the outer wall still stand |
| Mercado de Verónicas | Side doors and the long wall towards the convent |
| Molinos del Río | Windows and door of the old stables, and the stairs, because the game has level streets |
| Calle Trapería 34 and 36 | The front, hidden by nets on all photos |
| The west | Floors of the houses beside the motorway MU-33, west of x = -1045, where our copy of the land registry ends; the trees behind the motorway; its bridges and slip roads |
| Teatro Circo | Where exactly the entrance lies in the block of flats, and the walls towards the lanes |
| Cuartel de Artillería | Height of the water tower, the east pavilion, the back of the other pavilions, the sides of the library |
| Museo de la Ciencia y el Agua | Height, the sides towards the school |
| Puente del Hospital | How far the arches lean, the number of cables, the underside, the piers of the old bridge. The paths by the water below it are missing |
| Arab baths of Gran Vía | The exact place, and what they looked like |
| La Merced | Inside of the door on Calle Santo Cristo and the way to the cloister, the wings towards the campus, the side walls of the church |
| Avenida Alfonso X | Two white stones on dark platforms: we do not know what they remember |
| La Condomina | Floodlights, gate in Calle Amberes, inside of the passages |

## Behind the scenes

- [ ] Split `main.ts` (more than 2,100 lines) into the parts work, food, walks and menus
- [ ] Split the 86 game tests into files by subject
- [ ] Check old saved games in the tests: one real file for each month
- [ ] Tidy the old branches. `map-wide`, `map-east`, the `map-area` ones and `texture-candidates` look finished; `map-monteagudo` (today's map), `map-data` (map of the version before) and `texture-data` stay
- [ ] Choose a licence for the code. Without one, nobody may reuse it, although everybody can read it
- [ ] Look at the visit counter once a month: how many press Play, finish a walk, start the story. Build what people use
- [ ] Our own address, for example a page of nubecode.eu, if the visits grow

## Risks

| Risk | What we do |
|---|---|
| Too many visitors at once | GitHub Pages has a [soft limit of 100 GB a month](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), about 9,800 first visits today. A smaller download helps, or another host |
| The map gets too big for phones | Load far parts only when needed (step 1) before the map grows (steps 3 and 14) |
| Real names | Real Murcia and the museums are named, but never as partners. Before anything is sold, ask the club and a lawyer |
| Map licences | OpenStreetMap (ODbL) and the land registry stay named on the page |
| Wrong facts | One source for every text, and corrections from people in Murcia are welcome |

## Decisions for Marek

1. Is this order right, or do the festivals come first?
2. How do we show Holy Week? Decided: a quiet procession, step 5
3. Does the game stay free and without accounts? An online ranking would need a small server.
4. Which licence does the code get?

## Finished

Food in the whole city, the city side of the Molinos del Río, the postcard at Teatro Romea, six guided walks and the Real Murcia posters: 28 December 2026. Everything before that is in [architecture.md](architecture.md).

## Sources for the new places

| Place | Why it is interesting | Source |
|---|---|---|
| Teatro Circo | Theatre and circus of 1892 by Justo Millán, closed for 27 years, open again since 2011 | [Murcia Today](https://murciatoday.com/teatro-circo-murcia_13616-a.html), [My Murcia](https://mymurcia.com/en/murcia/info/1313-what-to-see/circus-theatre) |
| Universidad, Campus de la Merced | Cloister designed by Pedro Monte, begun in 1604, in a former convent | [Heritage office of the Region](https://patrimoniocultural.carm.es/documents/1806272/1814999/30LAMERC.pdf/2b4a5422-b376-48cc-9303-35ea03b084c3) |
| Iglesia del Carmen and Museo de la Sangre | Cristo de la Sangre by Nicolás de Bussy, 1693, and the procession of the Coloraos | [Murcia Today](https://murciatoday.com/iglesia-arciprestal-de-nuestra-señora-del-carmen-murcia_24910-a.html) |
| Cuartel de Artillería | Barracks of 1921 to 1925, now museums, library and arts centre | [Náyades 10](https://www.regmurcia.com/docs/nayades/N010/N10-008.pdf) |
| Museo de la Ciencia y el Agua | In the old water tanks of the city, since 1996 | [Guía Repsol](https://www.guiarepsol.com/es/fichas/museo/museo-de-la-ciencia-y-el-agua-179950/) |
| Puente del Hospital | Widened by Santiago Calatrava, 1993 to 1999 | [Calatrava](https://calatrava.com/projects/puente-hospital-murcia.html) |
| Lost Arab baths, Gran Vía | Only a story: they were pulled down for the street | [Biblio 3W](https://www.ub.edu/geocrit/b3w-1085.htm) |
| Museo Salzillo | The figures of Good Friday and a nativity scene with 556 figures | [Tourist office of the Region](https://itrem.carm.es/en/museum?ficha=45) |
| Paseo del Malecón and its garden | A wall against floods that became a promenade | [University of Murcia](https://digitum.um.es/digitum/bitstream/10201/58660/1/TFM%20AMANDA%20ESCLAPEZ%20TORRES_signed.pdf) |
| Jardín de la Seda | Park of 1990 with the chimney of a silk factory | [City brochure](https://www.turismoregiondemurcia.es/catalogos/OTMURCIA33708291JARDINES%20DE%20MURCIA.pdf) |
| Casa Díaz Cassou | The best-known modernist house of the city, begun in 1900 | [Tourist office of the Region](https://www.murciaturistica.es/en/monument/casa-diaz-cassou-272/) |
| Estación del Carmen | Railway station and its museum | [City brochure](https://www.turismoregiondemurcia.es/catalogos/OTMURCIA36827211poliptico_barrio_del_carmen_esp.pdf) |
| Auditorio Víctor Villegas | First building by José María García de Paredes, opened in 1995; the congress centre beside it by Paredes Pedrosa, 1998 to 2002 | [Murcia Daily Photo](https://murciadailyphoto.blogspot.com/2025/10/auditorium-and-congress-centre-region.html), [Arquitectura Viva](https://arquitecturaviva.com/works/centro-de-congresos-murcia-5) |
| Castillejo de Monteagudo | Palace of the Wolf King, 12th century | [Archnet](https://archnet.org/sites/20878) |
| Santuario de la Fuensanta | Home of the patron saint, begun in 1694 | [Cathedral of Murcia](https://catedralmurcia.org/?p=967) |
| Monasterio de los Jerónimos, wheel of La Ñora | Iron water wheel of 1936 in place of a wooden one | [Heritage office of the Region](https://patrimoniocultural.carm.es/documents/1806272/1815032/noriayacueductodelanora.pdf/5b1a5c7e-dd5f-43e8-b364-938633c91938) |
