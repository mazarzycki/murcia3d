#!/bin/bash
# All game tests, first with the invented city as on GitHub, then with the real map
cd "$(dirname "$0")/../game" && npx vitest run 2>&1 | grep -E "Tests|FAIL|Error" ; cp ../.work/city.json public/world/city.json; npx vitest run 2>&1 | grep -E "Tests|FAIL|Error"; git checkout -q public/world/city.json
