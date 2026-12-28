#!/bin/bash
# Builds the real map into .work/city.json. The small invented city in game/public/world/city.json stays as it is. Again after each change in mapbuilder/.
set -e
cd "$(dirname "$0")/.."; mkdir -p .work data/raw
git fetch -q --depth 1 origin "$(cat mapbuilder/map-branch.txt)"
git archive FETCH_HEAD osm.json.gz heights.json.gz | tar x -C data/raw && gunzip -f data/raw/osm.json.gz
python3 mapbuilder/build_city.py build | tail -2
mv game/public/world/city.json .work/city.json; git checkout -q game/public/world/city.json
