# Start here

Murcia Open World: a 3D game in the browser, set in the real Murcia. Normal game: https://mazarzycki.github.io/murcia3d/ (branch `main`). Test version: the same address with `/next/` (branch `north`, own saved game).

Read `ROADMAP.md` for the next steps. Read only the parts of `architecture.md` and `FACTS.md` that the step needs; both are long.

## Rules

- New things go to `north` and the test version first. Move them to `main` only after a clear yes from Marek.
- After a step, stop and ask before the next one.
- Answers: short, plain English, result first, honest about guesses and about what was not tried on a phone. He reads on a phone.
- Facts about real places need a source in `FACTS.md`. What is guessed is written down as guessed.
- Never copy a photo or aerial picture into the game. No real logos, club crest or sponsors. Shop names are invented and do not repeat close to each other.
- Use only the people models that are already in the game. Ask before adding one.
- Every text in English and Spanish (`i18n.ts`). The Spanish must fit a man and a woman.
- The inside of the Cathedral changes only after photos from Marek.
- Tweets and posts: write a draft, he posts it. Spanish first, 280 characters, a link counts 23.
- Commits end with `Co-Authored-By: Claude <noreply@anthropic.com>`. Never commit the real `city.json`.

Before publishing, look for what was reported most: walls you can walk through or cannot see, walking in the air, missing stairs, things in the middle of a path, benches in wrong places, parasols in front of shop names.

## Commands, from the main folder

| Command | What it does |
|---|---|
| `bash tools/setup.sh` | Once per new copy: packages, real map, normal game for comparing, first build. About 10 minutes |
| `bash tools/build.sh` | Type check and build with the real map, into `game/dist` |
| `bash tools/test.sh` | All game tests, with the invented city and with the real map. About 3 minutes |
| `bash tools/map.sh` | Real map again, after a change in `mapbuilder/`. Also run `python3 -m pytest -q mapbuilder` |
| `python3 tools/views.py j1,c1 game/dist .work/a.png 12.5` | Pictures from fixed cameras at 12:30, up to six. Add `big` at the end for 1600 by 900, saved as `.work/view_j1.png` |
| `python3 tools/procession.py high '[[420,54,1.9,1.7,5.5,54,3]]'` | Pictures of the silence procession at night. The numbers are explained in the file |
| `python3 tools/routes.py` | Do all guided walks have a way over pavements? |
| `python3 tools/walks.py es 0` | Walks tour 0 in Spanish and takes pictures |
| `python3 tools/walkpages.py`, `newbie.py`, `pages.py es` | Menus of the walks, first minutes of a new player, map and About page |
| `python3 tools/oldsave.py` | Does an old saved game survive the new version? |
| `python3 tools/speed.py` | Old and new version side by side at six places. Only the ratio counts, there is no graphics card here |
| `python3 tools/memory.py` | Memory of the page at the start, on a screen like an iPhone |
| `python3 tools/triangles.py` | What is in view on Low: trees or houses, near or far |
| `python3 tools/iphone.py` | iPhones start at once, and get a question only after a crash |
| `bash tools/live.sh` | Builds the normal game again into `.work/live`, after something moved there |
| `bash tools/publish-test.sh "what is new"` | Publishes `north` as the test version |

Cameras are in `tools/views.json`: name, then x, height, z of the camera and of the point it looks at. x is east, z is south, in metres. Add your own.

The page with `?manual` at the end stands still and gives `window.game` to scripts.

## Moving the test version to the normal game (after a yes)

```bash
git checkout main && git pull --ff-only && git merge --no-ff north
git diff --stat main north        # must be empty
git push origin main main:north   # about 10 minutes, then look for "passed" and "Reported success!" in the log
git checkout north && git merge --ff-only main && bash tools/live.sh
```

A commit that only changes texts like this one gets `[skip ci]` in its message, so nothing is published again.
