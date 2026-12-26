"""Downloads OpenStreetMap east of the saved map, up to Monteagudo, and the official heights of the rock (IGN, MDT05)."""
import json, sys, time
from pathlib import Path
import httpx
import build_city as b

out = Path("east"); out.mkdir(exist_ok=True)
if sys.argv[1] == "osm":
    S, W, N, E = 37.9720, -1.1130, 38.0360, -1.0780
    b.SOUTH, b.WEST, b.NORTH, b.EAST = S, W, N, E
    b.MARGIN = 0
    extra = ['way["railway"~"^(tram|light_rail|platform)$"]', 'nwr["railway"~"^(tram_stop|station|halt)$"]', 'nwr["public_transport"="platform"]',
             'nwr["leisure"~"^(stadium|pitch|sports_centre|track)$"]', 'nwr["amenity"="parking"]', 'nwr["barrier"~"^(fence|wall|gate|entrance|lift_gate|city_wall|retaining_wall)$"]',
             'nwr["entrance"]', 'nwr["man_made"]', 'nwr["landuse"]', 'nwr["shop"~"^(mall|supermarket|furniture)$"]', 'way["waterway"]', 'nwr["natural"]',
             'node["highway"~"^(crossing|motorway_junction)$"]', 'way["building:levels"]', 'nwr["historic"]', 'nwr["tourism"]', 'nwr["place"]["name"]', 'nwr["amenity"]["name"]']
    q = b.overpass_query()
    box = f"({S:.5f},{W:.5f},{N:.5f},{E:.5f})"
    q = q.replace("[timeout:120]", "[timeout:240][maxsize:1000000000]").replace(");out geom;", "".join(p + box + ";" for p in extra) + ");out geom;")
    with httpx.Client(headers=b.HEADERS, follow_redirects=True) as c:
        for i in range(12):
            url = b.OVERPASS[i % len(b.OVERPASS)]
            try:
                r = c.post(url, data={"data": q}, timeout=400); r.raise_for_status(); d = r.json()
                if len(d.get("elements", [])) > 3000:
                    (out / "osm_east.json").write_text(json.dumps(d, separators=(",", ":"))); print(url, len(d["elements"])); break
                print(url, "too few", d.get("remark"), len(d.get("elements", [])))
            except Exception as e: print(url, repr(e)[:300])
            time.sleep(15)
        else: sys.exit(1)
else:
    X0, Y0, X1, Y1 = 666300, 4208900, 667900, 4210500
    with httpx.Client(headers=b.HEADERS, follow_redirects=True) as c:
        for kind in ("mdt", "mds"):
            base = f"https://servicios.idee.es/wcs-inspire/{kind}"
            try:
                r = c.get(base, params=dict(service="WCS", request="GetCapabilities"), timeout=90); print(kind, r.status_code, len(r.content)); (out / f"caps_{kind}.xml").write_bytes(r.content)
            except Exception as e: print(kind, repr(e)[:200])
            for cov in ("Elevacion25830_5", "Elevacion4258_5", "EL.ElevationGridCoverage", "Elevacion25830_2", "Elevacion25830_25"):
                for fmt, end in (("image/tiff", "tif"), ("application/asc", "asc")):
                    q = [("service", "WCS"), ("version", "2.0.1"), ("request", "GetCoverage"), ("coverageId", cov), ("subset", f"x({X0},{X1})"), ("subset", f"y({Y0},{Y1})"), ("format", fmt)]
                    for k in range(3):
                        try:
                            r = c.get(base, params=q, timeout=120)
                            print(kind, cov, fmt, r.status_code, r.headers.get("content-type"), len(r.content), r.content[:120] if len(r.content) < 3000 else "")
                            if r.status_code == 200 and len(r.content) > 5000: (out / f"{kind}_{cov}.{end}").write_bytes(r.content)
                            break
                        except Exception as e: print(kind, cov, repr(e)[:200]); time.sleep(4)
