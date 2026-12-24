"""Downloads CC0 materials from Poly Haven for the city surfaces. Runs on GitHub, see .github/workflows/textures.yml."""
import json, sys, urllib.request
from pathlib import Path

OUT = Path("textures"); OUT.mkdir(exist_ok=True)
HEADERS = {"User-Agent": "murcia3d-hobby-game/1.0 (github.com/mazarzycki/murcia3d)"}
def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=60).read()

assets = json.loads(get("https://api.polyhaven.com/assets?type=textures"))
(OUT / "all.json").write_text(json.dumps({k: {"name": v["name"], "categories": v["categories"], "tags": v.get("tags", []), "size": v.get("dimensions")} for k, v in assets.items()}))
WORDS = {"plaster": ["plaster"], "brick": ["brick"], "asphalt": ["asphalt"], "paving": ["pav", "sidewalk", "tiles floor"], "roof": ["roof"], "stone": ["sandstone", "castle", "stone_block", "stone block"], "grass": ["grass"], "stucco": ["stucco", "painted_plaster", "beige_wall"]}
wanted = sys.argv[1:]
if not wanted:
    for words in WORDS.values():
        hits = [k for k, v in assets.items() if any(w in (k + " " + v["name"]).lower() for w in words)]
        wanted += sorted(hits, key=lambda k: -assets[k].get("download_count", 0))[:9]
for k in dict.fromkeys(wanted):
    try:
        files = json.loads(get(f"https://api.polyhaven.com/files/{k}"))
        for part, name in (("Diffuse", "diff"), ("nor_gl", "nor"), ("AO", "ao")):
            if part in files:
                (OUT / f"{k}_{name}.jpg").write_bytes(get(files[part]["1k"]["jpg"]["url"]))
        print("ok", k)
    except Exception as exc:
        print("skipped", k, exc)
