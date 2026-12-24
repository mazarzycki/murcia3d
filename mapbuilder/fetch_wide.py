"""Downloads OpenStreetMap for the whole area between the centre and Nueva Condomina."""
import json, sys, time
from pathlib import Path
import httpx
import build_city as b

S, W, N, E = 37.9735, -1.1620, 38.0520, -1.1080
b.SOUTH, b.WEST, b.NORTH, b.EAST = S, W, N, E
b.MARGIN = 0
extra = ['way["railway"~"^(tram|light_rail|platform)$"]', 'nwr["railway"~"^(tram_stop|station|halt)$"]', 'nwr["public_transport"="platform"]',
         'nwr["leisure"~"^(stadium|pitch|sports_centre|track)$"]', 'nwr["amenity"="parking"]', 'nwr["barrier"~"^(fence|wall|gate|entrance|lift_gate)$"]',
         'nwr["entrance"]', 'nwr["man_made"]', 'nwr["landuse"]', 'nwr["shop"~"^(mall|supermarket|furniture)$"]', 'way["waterway"]', 'nwr["natural"~"^(scrub|bare_rock|wood|heath)$"]',
         'node["highway"~"^(crossing|motorway_junction)$"]', 'way["building:levels"]']
q = b.overpass_query()
box = f"({S:.5f},{W:.5f},{N:.5f},{E:.5f})"
q = q.replace("[timeout:120]", "[timeout:240][maxsize:1000000000]").replace(");out geom;", "".join(p + box + ";" for p in extra) + ");out geom;")
out = Path("wide"); out.mkdir(exist_ok=True)
with httpx.Client(headers=b.HEADERS, follow_redirects=True) as c:
    for i in range(12):
        url = b.OVERPASS[i % len(b.OVERPASS)]
        try:
            r = c.post(url, data={"data": q}, timeout=400); r.raise_for_status(); d = r.json()
            if len(d.get("elements", [])) > 5000:
                (out / "osm.json").write_text(json.dumps(d, separators=(",", ":"))); print(url, len(d["elements"])); break
            print(url, "too few", d.get("remark"), len(d.get("elements", [])))
        except Exception as e: print(url, repr(e)[:300])
        time.sleep(15)
    else: sys.exit(1)
