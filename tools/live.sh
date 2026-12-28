#!/bin/bash
# Builds the normal game (branch main) into .work/live, to compare speed and old saved games
set -e
cd "$(dirname "$0")/.."; git fetch -q origin main; rm -rf .work/live .work/main; git worktree prune; git worktree add -q --detach .work/main origin/main
ln -s "$PWD/game/node_modules" .work/main/game/node_modules; cp .work/city.json .work/main/game/public/world/city.json
(cd .work/main/game && npx vite build 2>&1 | tail -1); mv .work/main/game/dist .work/live; git worktree remove --force .work/main
