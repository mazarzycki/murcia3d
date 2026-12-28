#!/bin/bash
# Type check and build of the game with the real map, into game/dist
cd "$(dirname "$0")/../game" && cp ../.work/city.json public/world/city.json && npx tsc --noEmit -p . && npx vite build 2>&1 | tail -1; git checkout -q public/world/city.json
