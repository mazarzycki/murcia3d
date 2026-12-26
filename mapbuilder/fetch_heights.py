"""Downloads the buildings of the land registry around the playable area, and keeps only outlines and floors."""
import gzip, json, sys, time
from pathlib import Path
import httpx
from shapely.geometry import Polygon, box
import build_city as b

area = Polygon(json.loads(Path(__file__).with_name("area.json").read_text())).difference(Polygon(json.loads(Path(__file__).with_name("area_old.json").read_text()))).buffer(b.MARGIN)
S, tiles = 500, []
x0, y0, x1, y1 = area.bounds
for i in range(int(x0 // S), int(x1 // S) + 1):
    for j in range(int(y0 // S), int(y1 // S) + 1):
        if area.intersects(box(i * S, j * S, i * S + S, j * S + S)): tiles.append((i * S, j * S))
print(len(tiles), "tiles")
found, empty = {}, 0
with httpx.Client(headers=b.HEADERS, follow_redirects=True) as c:
    for n, (x, y) in enumerate(tiles):
        q = dict(service="wfs", version="2", request="getfeature", typenames="BU.BUILDINGPART", srsname="EPSG::25830",
                 bbox=",".join(str(round(v)) for v in (x + b.OX, y + b.OY, x + S + b.OX, y + S + b.OY)))
        for k in range(8):
            try:
                r = c.get(b.CATASTRO[k % 2], params=q, timeout=90); r.raise_for_status()
                got = b.parse_catastro(r.content)
                if not got and b"ExceptionText" in r.content and k < 3: raise ValueError(r.text[:200])
                break
            except Exception as e:
                print(" ", n, k, repr(e)[:160], file=sys.stderr); time.sleep(3 + 5 * k)
        else: sys.exit("land registry not reachable")
        empty += not got
        found.update(got); print(n + 1, len(got), len(found), flush=True); time.sleep(0.3)
rows = [[key, floors, [[[[round(v, 2) for v in p] for p in ring.coords] for ring in (poly.exterior, *poly.interiors)] for poly in b.polygons(shape)]] for key, (shape, floors) in found.items()]
Path("east").mkdir(exist_ok=True)
with gzip.open("east/heights_east.json.gz", "wt") as f: json.dump(rows, f, separators=(",", ":"))
print("parts", len(rows), "empty tiles", empty)
