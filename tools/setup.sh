#!/bin/bash
# Everything a fresh copy of the repository needs before the first change. Run it once from the main folder. Takes a few minutes.
set -e
cd "$(dirname "$0")/.."; mkdir -p .work data/raw
pip install -q -r mapbuilder/requirements.txt pytest playwright pillow --break-system-packages 2>/dev/null || pip install -q -r mapbuilder/requirements.txt pytest playwright pillow
python3 -c "from playwright.sync_api import sync_playwright as s; p=s().start(); p.chromium.launch().close(); p.stop()" 2>/dev/null || python3 -m playwright install chromium
(cd game && npm ci --silent)
bash tools/map.sh
bash tools/live.sh
bash tools/build.sh
echo "Ready. Pictures and other results go to .work/, which is not in git."
