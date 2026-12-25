#!/bin/sh
# Gets only what is needed from Microsoft's Rocketbox library (MIT), about 1 GB instead of all of it. Usage: fetch.sh <folder>
set -e
here=$(cd "$(dirname "$0")" && pwd)
git clone --filter=blob:none --no-checkout --depth 1 https://github.com/microsoft/Microsoft-Rocketbox.git "$1"
cd "$1"
git sparse-checkout init --no-cone
{
  echo '/LICENSE.md'
  while read -r a || [ -n "$a" ]; do n=${a#*/}; for f in "Export/$n.fbx" 'Textures/*_body_color.tga' 'Textures/*_head_color.tga' 'Textures/*_opacity_color.tga'; do echo "/Assets/Avatars/$a/$f"; done; done < "$here/cast.txt"
  for c in walk_neutral_01 walk_neutral_02 walk_stroll_01 run_neutral_01 walk_fast_01 run_slow_01 run_fast_01 idle_neutral_01 idle_neutral_03 idle_look_around_01 idle_waiting_01 gestic_talk_relaxed_01 gestic_talk_neutral_01 gestic_listen_neutral_01 cell_phone_textmessage sit_chair_idle_neutral_01 sit_chair_idle_relaxed_01; do echo "/Assets/Animations/*/f_$c.max.fbx"; echo "/Assets/Animations/*/m_$c.max.fbx"; done
} > .git/info/sparse-checkout
git checkout -q
