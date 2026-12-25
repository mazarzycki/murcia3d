# The people in the streets

The game uses 28 people and their movements from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) (MIT). These scripts make them small enough for a phone: about 3 MB in all.

```sh
npm install                                   # here, and in game/
sh fetch.sh /tmp/rocketbox                    # the models we need
mkdir -p /tmp/people
node export.mjs /tmp/rocketbox /tmp/people    # shapes: 22 joints, three levels of detail
node clips.mjs /tmp/rocketbox /tmp/people     # movements: short pieces that repeat without a jump
python3 atlas.py /tmp/people                  # one picture each, and what can be dyed: shirt, trousers, hair (needs numpy, opencv, pillow)
node pack.mjs /tmp/people                     # writes game/public/people/people.bin
```

`faces.py` takes the small portraits for choosing your character (`game/public/people/faces.webp`).

`cast.txt` says who takes part. The order matters: `model` in `game/src/story.ts` and `game/src/police.ts` counts from 0 in this list, and so does `PERSONS` in `game/src/people.ts`, which says what each person looks like and what can be dyed. Raise `CAST` in `game/src/folk.ts` when somebody changes.
