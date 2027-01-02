"""Turn open map data into game/public/world/city.json.

  python mapbuilder/build_city.py fetch    download OpenStreetMap + Catastro into data/raw
  python mapbuilder/build_city.py current  succeeds if the saved download is up to date
  python mapbuilder/build_city.py build    data/raw -> city.json (no network)
  python mapbuilder/build_city.py sample   invented test city -> city.json (no network)

Game axes: x = east, z = south, one unit = one metre, origin near the Cathedral.
"""
from __future__ import annotations

import argparse
import gzip
import hashlib
import json
import math
import re
import shutil
import sys
import time
from collections import Counter
from pathlib import Path

import httpx
from lxml import etree
from pyproj import Transformer
from shapely import STRtree, make_valid, prepare, set_precision
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.geometry.polygon import orient
from shapely.ops import linemerge as line_merge, polygonize, unary_union

from old_town import paving
from santo_domingo import paving as paving_north
from floridablanca import GARDEN, ground as garden_ground
from glorieta import SQUARE, ground as square_ground
from condomina import ground as ring_ground
from plano import PARKING, ground as plano_ground
from flores import ground as flores_ground
from old_squares import ground as squares_ground
from four_places import DIG, ground as places_ground
from redonda import CORE, ground as redonda_ground
from seda import SEDA, ground as seda_ground, last as seda_last
from malecon import OWN as MALECON, footpaths as malecon_paths, ground as malecon_ground, gather as malecon_gather
from alfonso import CLOSED, SHORTER, footpaths as avenue_paths, ground as avenue_ground
from hospital import ROAD as HOSPITAL_ROAD, ROADS as HOSPITAL_ROADS, decks as hospital_decks, river_path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
OUT = ROOT / "game" / "public" / "world" / "city.json"

SOUTH, WEST, NORTH, EAST = 37.9771, -1.1345, 37.9883, -1.1202
# The playable area: the centre, and the way north to the stadium. Metres east and north of the origin.
AREA = json.loads(Path(__file__).with_name("area.json").read_text())
OLD_TOWN = 1190  # north of this line there are fields between the houses
ARCH = 809079387  # Arco de Santo Domingo: mapped below the ground, but you walk through it, between two houses
DENSE = 3000  # up to here the ground between the blocks of flats is paved or a park
ORIGIN_LAT, ORIGIN_LON = 37.9838, -1.1285
TILE = 200
MARGIN = 300  # metres of real city around the map, only to look at
TO_UTM = Transformer.from_crs("EPSG:4326", "EPSG:25830", always_xy=True)
OX, OY = TO_UTM.transform(ORIGIN_LON, ORIGIN_LAT)

OVERPASS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]
CATASTRO = [
    "https://ovc.catastro.meh.es/INSPIRE/wfsBU.aspx",
    "http://ovc.catastro.meh.es/INSPIRE/wfsBU.aspx",
]
HEADERS = {"User-Agent": "murcia-open-world/0.1 (hobby game map builder)"}

# road type -> (width in metres when not tagged, cars allowed)
ROADS = {
    "trunk": (11, True), "primary": (11, True),
    "secondary": (10, True), "tertiary": (8, True), "unclassified": (6, True),
    "residential": (5.5, True), "living_street": (4.5, True), "service": (3.5, True),
    "pedestrian": (5, False), "footway": (2.5, False), "path": (2, False),
    "cycleway": (2.5, False), "steps": (2.5, False),
    "primary_link": (5, True), "secondary_link": (5, True), "tertiary_link": (5, True),
}

# Buildings the land registry counts as one or two floors although they are tall.
# Heights are estimates, by OpenStreetMap tag.
TALL = {"cathedral": 15, "church": 14, "place_of_worship": 13, "theatre": 15, "marketplace": 9}

# Hand-modelled buildings (game/src/landmarks.ts), positions in metres east/north of the origin.
LANDMARKS = {
    27865525: {"k": "cathedral", "x": -52.5, "z": -11.0, "a": 17.0, "tower": [-6.0, -62.0]},
}
CASINO = 112046890  # Real Casino de Murcia
STADIUM = 446872876  # Nueva Condomina has its own model (game/src/arena.ts)
OPEN_DECKS = {62492448, 62492958}  # car parks of the shopping centre, mapped as "multi-storey" but open to the sky
ONE_HALL = {62466426: 10.4, 62467901: 9.0, 62474274: 9.0, 62468150: 9.0}  # halls that the registry cuts into many pieces, with their height in metres
NOT_BUILT = box(-1700, 5870, -1580, 5990)  # a car park beside the motorway that the registry lists as buildings
DRY = Polygon([(-2400, 5150), (-1150, 5150), (-1150, 7000), (-2400, 7000)])  # dry hills around the stadium: nobody grows oranges here
RING_ROAD = "MU-33"  # the motorway in the west lies as high as the streets, not in a cutting like the A-7
WEST_LINKS = {23067620, 23132387, 55129063, 55129106, 55130354, 55130357, 64051811, 117685271, 256455305, 571666686}  # its slip roads
NEW_WEST = box(-1300, -700, -537, 700)  # joined to the map on 31 December 2026
CAR_PARK_FIELD = Polygon([(-803, -268), (-720, -262), (-700, -300), (-655, -338), (-600, -338), (-625, -392), (-690, -392), (-752, -428)])  # trees and scrub beside the Malecón car park, inside a residential area on the map
REGISTRY_END = -1045  # west of this line the saved land registry has no houses, only OpenStreetMap has them
WEST_LAND = Polygon([(-600, -240), (-860, -235), (-1000, -140), (-1130, 90), (-1290, 370), (-1450, 640), (-9999, 640), (-9999, -9999), (-745, -9999), (-745, -540), (-640, -440)])  # orchards and gardens, no pavement (aerial photo)
PAVED = box(-9999, -9999, 9999, OLD_TOWN).difference(WEST_LAND)  # open ground here is a square or a pavement
EASTERN = Polygon([(1340, 1720), (9999, 1720), (9999, 9999), (600, 9999), (600, 3300)])  # the way to Monteagudo: orange groves, sheds and warehouses
# The rock of Monteagudo (build_hill.py makes its shape). The rough borders end behind the last houses.
HILL_ZONES = [
    [(2352, 4078), (2392, 4040), (2440, 4000), (2560, 3985), (2680, 3985), (2740, 4035), (2780, 4090), (2785, 4180), (2720, 4260), (2700, 4330), (2660, 4350), (2590, 4400), (2540, 4425), (2510, 4400), (2500, 4300), (2470, 4250), (2380, 4185), (2345, 4150)],
    [(2160, 4350), (2215, 4310), (2300, 4300), (2390, 4290), (2465, 4290), (2490, 4350), (2475, 4470), (2400, 4560), (2300, 4580), (2160, 4580)],
]
CASTLE = 314392489  # Castillo de Monteagudo
HILL_WAYS = {918756474, 543885550, 789719062, 139425223}  # they climb the rock, so they are no level streets
HILL_PATHS = [((918746130, 543885550), 1.8, "steps"), ((918756474, 28536805), 3.6, "path"), ((789719062, 139425223), 1.5, "steps")]  # ways, width, kind
START = (-98.0, 6.0, 83.0)  # Plaza del Cardenal Belluga: east, north, compass direction


# ---------------------------------------------------------------- download

def overpass_query() -> str:
    parts = [
        'way["building"]', 'relation["building"]', 'way["highway"]',
        'relation["highway"="pedestrian"]', 'way["place"="square"]', 'relation["place"="square"]',
        'way["natural"="water"]', 'relation["natural"="water"]',
        'way["waterway"~"^(river|riverbank)$"]',
        'way["leisure"~"^(park|garden)$"]', 'relation["leisure"~"^(park|garden)$"]',
        'way["landuse"="grass"]', 'node["natural"="tree"]',
        'way["building:part"]', 'relation["building:part"]',
        'nwr["historic"]["name"]', 'nwr["tourism"~"^(museum|attraction|gallery)$"]["name"]',
        'node["highway"~"^(traffic_signals|give_way|stop|bus_stop|street_lamp)$"]',
        'node["amenity"~"^(bench|fountain|taxi)$"]', 'nwr["amenity"="police"]["name"]',
        'nwr["shop"="car_repair"]', 'nwr["amenity"="fuel"]', 'nwr["natural"="tree_row"]',
        'nwr["amenity"~"^(place_of_worship|theatre|townhall|marketplace|university)$"]["name"]',
    ]
    lat, lon = MARGIN / 111_000, MARGIN / 87_700
    bounds = f"({SOUTH - lat:.5f},{WEST - lon:.5f},{NORTH + lat:.5f},{EAST + lon:.5f})"
    return "[out:json][timeout:120];(" + "".join(p + bounds + ";" for p in parts) + ");out geom;"


def fetch_osm(client: httpx.Client, folder: Path) -> None:
    error = "no attempt made"
    for attempt in range(3):
        for url in OVERPASS:
            try:
                r = client.post(url, data={"data": overpass_query()}, timeout=180)
                r.raise_for_status()
                data = r.json()
                if len(data.get("elements", [])) > 100:
                    (folder / "osm.json").write_text(json.dumps(data))
                    print(f"OpenStreetMap: {len(data['elements'])} objects")
                    return
                error = f"{url}: too few objects ({data.get('remark', 'no remark')})"
            except (httpx.HTTPError, ValueError) as exc:
                error = f"{url}: {exc}"
            print("  retrying,", error, file=sys.stderr)
        time.sleep(20 * (attempt + 1))
    raise SystemExit(f"OpenStreetMap download failed: {error}")


def fetch_catastro(client: httpx.Client, folder: Path) -> None:
    """Service limit is 4 km2 and 5,000 features per request, so ask in nine parts."""
    x0, y0, x1, y1 = game_bounds_utm()
    dx, dy = (x1 - x0) / 3, (y1 - y0) / 3
    parts = [(x0 + dx * i, y0 + dy * j, x0 + dx * (i + 1), y0 + dy * (j + 1)) for j in range(3) for i in range(3)]
    for i, q in enumerate(parts):
        params = {
            "service": "wfs", "version": "2", "request": "getfeature",
            "typenames": "BU.BUILDINGPART", "srsname": "EPSG::25830",
            "bbox": ",".join(str(round(v)) for v in q),
        }
        error: Exception | None = None
        for attempt, url in enumerate(CATASTRO * 4):
            try:
                r = client.get(url, params=params, timeout=90)
                r.raise_for_status()
                count = len(parse_catastro(r.content))
                if count == 0:
                    raise ValueError(f"no buildings in the answer: {r.text[:200]}")
                (folder / f"catastro_{i}.gml").write_bytes(r.content)
                print(f"Catastro part {i + 1}/9: {count} building parts")
                break
            except (httpx.HTTPError, ValueError, etree.XMLSyntaxError) as exc:
                error = exc
                print(f"  Catastro attempt {attempt + 1}: {exc}", file=sys.stderr)
                time.sleep(4 + 6 * attempt)
        else:
            raise ConnectionError(f"part {i + 1}: {error}")


def is_current() -> bool:
    """True if the saved map covers the whole area, with outlines and floors of the buildings."""
    return (RAW / "osm.json").exists() and (RAW / "heights.json.gz").exists()


def query_id() -> str:
    return hashlib.md5(overpass_query().encode()).hexdigest()


def fetch() -> None:
    """Replaces data/raw only when the new download is usable."""
    new = RAW.with_name("raw_new")
    shutil.rmtree(new, ignore_errors=True)
    new.mkdir(parents=True)
    with httpx.Client(headers=HEADERS, follow_redirects=True) as client:
        try:
            fetch_osm(client, new)
        except SystemExit as exc:
            if not (RAW / "osm.json").exists():
                raise
            print(f"WARNING: {exc}. Using the saved OpenStreetMap data.", file=sys.stderr)
            shutil.copy(RAW / "osm.json", new)
        try:
            fetch_catastro(client, new)
        except ConnectionError as exc:
            for partial in new.glob("catastro_*.gml"):
                partial.unlink()  # half a city from each source would overlap
            print(f"WARNING: Catastro failed. {exc}", file=sys.stderr)
            for saved in RAW.glob("catastro_*.gml"):
                shutil.copy(saved, new)  # buildings from an earlier download still fit
    (new / "query.txt").write_text(query_id())
    shutil.rmtree(RAW, ignore_errors=True)
    new.rename(RAW)


def fetch_part(source: str) -> None:
    """Downloads one source into data/raw, for the map workflow that tries several machines."""
    RAW.mkdir(parents=True, exist_ok=True)
    with httpx.Client(headers=HEADERS, follow_redirects=True) as client:
        if source == "osm":
            fetch_osm(client, RAW)
            (RAW / "query.txt").write_text(query_id())
        else:
            fetch_catastro(client, RAW)


# ---------------------------------------------------------------- geometry helpers

def to_local(lon: float, lat: float) -> tuple[float, float]:
    """Longitude/latitude to metres east and NORTH of the origin (z is flipped on export)."""
    x, y = TO_UTM.transform(lon, lat)
    return x - OX, y - OY


def game_bounds_utm() -> tuple[float, float, float, float]:
    pts = [TO_UTM.transform(lon, lat) for lon in (WEST, EAST) for lat in (SOUTH, NORTH)]
    xs, ys = zip(*pts)
    return min(xs), min(ys), max(xs), max(ys)


def polygons(geom) -> list[Polygon]:
    if geom is None or geom.is_empty:
        return []
    if isinstance(geom, Polygon):
        return [geom]
    if hasattr(geom, "geoms"):
        return [p for g in geom.geoms for p in polygons(g)]
    return []


def clean(poly) -> list[Polygon]:
    return polygons(poly if poly.is_valid else make_valid(poly))


def simple_pieces(geom) -> list[Polygon]:
    """Splits shapes at their holes. Phones triangulate pieces without holes reliably, others not always."""
    done, todo = [], polygons(set_precision(geom, 0.01))
    while todo:
        poly = todo.pop()
        x0, y0, x1, y1 = poly.bounds
        if poly.interiors:
            x, y = poly.interiors[0].centroid.coords[0]
        elif len(poly.exterior.coords) > 60 and poly.area > 40:
            x, y = (x0 + x1) / 2, (y0 + y1) / 2
        else:
            done.append(poly)
            continue
        x, y = round(x, 2), round(y, 2)
        halves = (box(x0, y0, x, y1), box(x, y0, x1, y1)) if x1 - x0 > y1 - y0 else (box(x0, y0, x1, y), box(x0, y, x1, y1))
        parts = [q for half in halves for q in polygons(set_precision(poly.intersection(half), 0.01))]
        if len(parts) == 1 and parts[0].equals(poly):
            done.append(poly)
        else:
            todo += parts
    return done


def passage_opening(inside, width: float, cars: bool):
    """Space to leave where a street or footway crosses a registry footprint."""
    if inside.length > 1 and (cars or inside.length < 40):
        return inside.buffer(min(max(width, 3.2), 6) / 2, cap_style="square")
    # A corner can clip just half a metre of a path. Conversely, paths
    # through long roofs can run for whole blocks. Keep a narrow walking
    # corridor in both cases rather than opening the whole street width.
    if not cars and inside.length > 0:
        return inside.buffer(1, cap_style="square")
    return None


def tram_bed(tram):
    """The ground below the tracks. Pieces of track that meet at an angle leave a thin wedge open: close it."""
    bed = unary_union([line.buffer(1.75, cap_style="flat") for line in tram])
    return unary_union([bed, bed.buffer(0.15, join_style="mitre").buffer(-0.15, join_style="mitre")])


def ground_pieces(kind: str, clipped):
    # A crossing can leave a small triangle between the track and path.
    # Keep these to the same precision as the individually paved squares.
    minimum = 0.02 if kind in ("tram", "path") else 0.3
    for poly in simple_pieces(clipped):
        if poly.area > minimum:
            yield {"k": kind, "r": rings(poly)}


def rings(poly: Polygon) -> list[list[float]]:
    """Flat [x, z, x, z...] rings: outline first, then holes."""
    p = orient(poly, 1.0)
    result = []
    for ring in (p.exterior, *p.interiors):
        flat: list[float] = []
        for x, y in list(ring.coords)[:-1]:
            flat += [round(x, 2), round(-y, 2)]
        if len(flat) >= 6:
            result.append(flat)
    return result


def number(text, default: float) -> float:
    m = re.search(r"\d+(\.\d+)?", str(text or ""))
    return float(m.group()) if m else default


# ---------------------------------------------------------------- readers

def parse_catastro(content: bytes) -> dict[str, tuple[Polygon, int]]:
    parser = etree.XMLParser(huge_tree=True, resolve_entities=False, no_network=True)
    root = etree.fromstring(content, parser)
    found = {}
    for n, part in enumerate(root.iterfind(".//{*}BuildingPart")):
        key = part.get("{http://www.opengis.net/gml/3.2}id") or f"part-{n}"
        floors = int(number(part.findtext(".//{*}numberOfFloorsAboveGround"), 0))
        shapes = []
        for tag in ("PolygonPatch", "Polygon"):
            for patch in part.iterfind(f".//{{*}}{tag}"):
                loops = []
                for pos in patch.iterfind(".//{*}posList"):
                    v = [float(t) for t in (pos.text or "").split()]
                    pts = list(zip(v[::2], v[1::2]))
                    if pts and pts[0][0] > 1_000_000:  # northing came first
                        pts = [(b, a) for a, b in pts]
                    loops.append([(x - OX, y - OY) for x, y in pts])
                if loops and len(loops[0]) >= 4:
                    shapes += clean(Polygon(loops[0], [h for h in loops[1:] if len(h) >= 4]))
            if shapes:
                break
        if shapes:
            found[key] = (unary_union(shapes), floors)
    return found


def osm_area(el: dict):
    """Polygon for a closed way or a multipolygon relation."""
    if el["type"] == "way":
        pts = [to_local(p["lon"], p["lat"]) for p in el.get("geometry", []) if p]
        if len(pts) < 4 or pts[0] != pts[-1]:
            return None
        return unary_union(clean(Polygon(pts)))
    outer, inner = [], []
    for m in el.get("members", []):
        pts = [to_local(p["lon"], p["lat"]) for p in m.get("geometry") or [] if p]
        if len(pts) >= 2:
            (inner if m.get("role") == "inner" else outer).append(LineString(pts))
    if not outer:
        return None
    area = unary_union(list(polygonize(unary_union(outer))))
    if inner:
        area = area.difference(unary_union(list(polygonize(unary_union(inner)))))
    return area


# ---------------------------------------------------------------- build

def build(sample: bool = False) -> dict:
    osm = json.loads((RAW / "osm.json").read_text())["elements"]
    x0, y0, x1, y1 = game_bounds_utm()
    bounds = box(x0 - OX, y0 - OY, x1 - OX, y1 - OY) if sample else Polygon(AREA)
    prepare(bounds)
    motorway, highway, tram, lots, urban, groves, arena = [], [], [], [], [], [], None

    drive, walk, water, parks, plazas = [], [], [], [], []
    bridges, passages, osm_buildings, trees, roads, river_lines = [], [], [], [], [], []
    lines, places, tall, landmarks, models = [], [], [], [], []
    street: dict[str, list] = {"signals": [], "taxis": [], "stops": [], "benches": [], "fountains": []}
    police: list = []

    # Points shared by several streets are junctions. Routes need them, so they are never simplified away.
    used = Counter((p["lat"], p["lon"]) for el in osm if el.get("tags", {}).get("highway") in ROADS
                   for p in el.get("geometry", []) if p)

    for el in osm:
        tags = el.get("tags", {})
        add_place(places, el, tags, bounds)
        if tags.get("amenity") == "police" and "jefatura" in tags.get("name", "").lower():
            area = osm_area(el) if el["type"] != "node" else None
            p = area.representative_point() if area is not None else Point(to_local(el["lon"], el["lat"]))
            police = [round(p.x, 1), round(-p.y, 1)]
        if el["type"] == "node":
            for name, key, value in (("signals", "highway", "traffic_signals"), ("stops", "highway", "bus_stop"),
                                     ("taxis", "amenity", "taxi"), ("benches", "amenity", "bench"), ("fountains", "amenity", "fountain")):
                p = Point(to_local(el["lon"], el["lat"]))
                if tags.get(key) == value and bounds.contains(p):
                    street[name].append([round(p.x, 1), round(-p.y, 1)])
            if tags.get("natural") == "tree":
                trees.append(Point(to_local(el["lon"], el["lat"])))
            continue
        kind = tags.get("highway")
        if el["type"] == "way" and (kind == "motorway" or tags.get("railway") in ("tram", "light_rail")):
            pts = [to_local(p["lon"], p["lat"]) for p in el.get("geometry", []) if p]
            if len(pts) > 1 and "tunnel" not in tags and tags.get("service") not in ("yard", "siding"):
                flat = kind and tags.get("ref") == RING_ROAD and not sample
                (highway if flat else motorway if kind else tram).append(LineString(pts))
                if flat:
                    lines.append((LineString(pts), 11, True))
                    drive.append(LineString(pts).buffer(5.5, quad_segs=3))
            continue
        is_area = tags.get("area") == "yes" or el["type"] == "relation"
        if el["id"] in WEST_LINKS and not sample:
            kind = "primary_link"
        if kind in ROADS and not is_area:
            if el["id"] in SHORTER and not sample:
                el = {**el, "geometry": el["geometry"][1:]}
            pts = [to_local(p["lon"], p["lat"]) for p in el.get("geometry", []) if p]
            if len(pts) < 2:
                continue
            if el["id"] in HILL_WAYS and not sample:
                continue
            passage = tags.get("tunnel") == "building_passage"
            arch = el["id"] == ARCH and not sample
            if tags.get("tunnel") not in (None, "no", "building_passage") or (tags.get("layer", "").startswith("-") and not arch):
                continue  # underground
            width, cars = ROADS[kind]
            if el["id"] in CLOSED and not sample:
                width, cars = 3, False
            if "lanes" in tags and cars:
                width = max(width, number(tags["lanes"], 1) * 3.1)
            width = min(max(number(tags.get("width"), width), 1.5), 24)
            if el["id"] in HOSPITAL_ROADS and not sample:
                width = HOSPITAL_ROAD
            line = LineString(pts)
            if kind == "service" and not sample and DRY.contains(line.centroid):
                width = max(width, 5.2)  # on the car parks two cars must be able to pass each other
            lines.append((line, width, cars))
            shape = line.buffer(width / 2, cap_style="round", join_style="round", quad_segs=3)
            (drive if cars else walk).append(shape)
            if tags.get("bridge") not in (None, "no"):
                bridges.append(longer(line).buffer(width / 2 + (1.8 if cars else 0.4), cap_style="flat"))
            if passage and not arch:
                passages.append(line.buffer(max(width, 3) / 2, cap_style="square"))
            junctions = [i for i, g in enumerate(p for p in el["geometry"] if p)
                         if used[g["lat"], g["lon"]] > 1 or i in (0, len(pts) - 1)]
            kept: list = []
            for a, b in zip(junctions, junctions[1:]):
                kept += list(LineString(pts[a:b + 1]).simplify(0.3).coords)[1 if kept else 0:]
            clipped = LineString(kept).intersection(bounds)
            for part in getattr(clipped, "geoms", [clipped]):
                if isinstance(part, LineString) and part.length > 1:
                    roads.append({
                        "n": tags.get("name", ""), "w": round(width, 1), "c": int(cars),
                        "o": one_way(tags), "j": int(tags.get("junction") == "roundabout"),
                        "p": [round(v, 1) for x, y in part.coords for v in (x, -y)],
                    })
            continue
        if tags.get("waterway") == "river":
            pts = [to_local(p["lon"], p["lat"]) for p in el.get("geometry", []) if p]
            if len(pts) > 1:
                river_lines.append(LineString(pts))
            continue
        area = osm_area(el)
        if area is None or area.is_empty:
            continue
        if el["id"] == STADIUM and el["type"] == "way":
            arena = area
            continue
        if tags.get("landuse") in ("residential", "commercial", "retail", "industrial", "construction", "railway"):
            urban.append(area)
        elif tags.get("landuse") in ("orchard", "farmland", "vineyard"):
            groves.append(area)
        if "building" not in tags and tags.get("amenity") == "parking" and (tags.get("parking", "surface") == "surface" or el["id"] in OPEN_DECKS):
            lots.append(area)
            continue
        if "building" in tags:
            osm_buildings.append((area, tags))
            if el["id"] in LANDMARKS and not sample:
                landmarks.append(LANDMARKS[el["id"]])
                models.append(area)
            for tag in (tags["building"], tags.get("amenity")):
                if tag in TALL:
                    tall.append((area, TALL[tag]))
                    break
        elif tags.get("natural") == "water" or tags.get("waterway") == "riverbank":
            if area.area > 400:  # smaller ones are fountains, not something to fall into
                water.append(area)
        elif tags.get("leisure") in ("park", "garden") or tags.get("landuse") == "grass":
            parks.append(area)
        elif kind == "pedestrian" or tags.get("place") == "square":
            plazas.append(area)

    if not sample:
        avenue_paths(roads)
        malecon_paths(roads)
        river_path(roads)
    all_water = unary_union(water)
    river = all_water.intersection(bounds)
    for line in river_lines:  # river mapped only as a line: give it a typical width
        missing = line.intersection(bounds).difference(river.buffer(5))
        if missing.length > 30:
            river = river.union(missing.buffer(18, cap_style="flat")).intersection(bounds)

    # Buildings: one source only, mixing two would create overlapping walls.
    parts = saved_parts()
    for file in sorted(RAW.glob("catastro_*.gml")):
        parts.update(parse_catastro(file.read_bytes()))
    footprints: list[tuple[Polygon, float]] = []
    owners: list[str] = []  # parts of one property share colours and window style
    source = "catastro" if parts else "osm"
    if parts:
        for key, (shape, floors) in parts.items():
            if floors > 0:  # zero floors = courtyard or basement
                if not sample and is_ground(shape, lots, osm_buildings):
                    continue
                owners.append(key.split("_part")[0])
                footprints.append((shape, floors * 3.1 + 1))
    else:
        for n, (shape, tags) in enumerate(osm_buildings):
            owners.append(f"osm-{n}")
            floors = number(tags.get("building:levels"), 4)
            footprints.append((shape, number(tags.get("height"), floors * 3.1 + 1)))

    if not sample:
        for owner, shape, height in west_houses(osm_buildings, [f for f, _ in footprints]):
            owners.append(owner)
            footprints.append((shape, height))

    halls = [] if sample else [(area, ONE_HALL[el["id"]]) for el in osm if el["type"] == "way" and el["id"] in ONE_HALL and (area := osm_area(el)) is not None]
    for area, height in halls:
        inside = [i for i, (shape, _) in enumerate(footprints) if shape.representative_point().within(area.buffer(4)) and shape.intersection(area).area > 0.4 * shape.area]
        if inside:
            whole = unary_union([footprints[i][0].buffer(0.4, join_style="mitre") for i in inside]).buffer(-0.4, join_style="mitre")
            whole = unary_union([Polygon(p.exterior) for p in polygons(whole)])
            owner = owners[inside[0]]
            footprints = [f for i, f in enumerate(footprints) if i not in set(inside)] + [(whole, height)]
            owners = [o for i, o in enumerate(owners) if i not in set(inside)] + [owner]

    if not sample:
        lots.append(PARKING)

    # A street without a bridge tag that crosses the river is still a bridge.
    for line, width, cars in lines:
        if line.intersection(river).length > 10:
            bridges.append(longer(line).buffer(width / 2 + 0.4, cap_style="flat"))
    if not sample:
        bridges += hospital_decks()
    # Lanes and pavements of one bridge are mapped separately: close the slits between them.
    deck = unary_union(bridges).buffer(2, join_style="mitre").buffer(-2, join_style="mitre")
    deck = deck.intersection(river.buffer(0.5))  # overlaps the bank, a hairline gap would swallow cars

    # The motorway runs in a cutting below the city. Everything that crosses it does so on a bridge.
    cut = unary_union([line.buffer(9, cap_style="flat", join_style="mitre") for line in motorway]).buffer(8).buffer(-8)
    cut = cut.intersection(bounds.buffer(MARGIN, join_style="mitre")).simplify(0.3)
    bed = tram_bed(tram)
    over = unary_union([*drive, *walk, bed]).intersection(cut).buffer(0.6, join_style="mitre").intersection(cut.buffer(0.5))
    cut_open = cut.difference(over)
    river_deck, deck = deck, unary_union([deck, over]) if not over.is_empty else deck

    # Mapped streets that run through a building are arches and passages: open them.
    index = STRtree([shape for shape, _ in footprints])
    for line, width, cars in lines:
        if cars:  # always leave room for a car, also where the two sources disagree by a metre
            lane = line.buffer(1.7, cap_style="flat")
            if len(index.query(lane, predicate="intersects")):
                passages.append(lane)
        for i in index.query(line, predicate="intersects"):
            inside = line.intersection(footprints[i][0])
            opening = passage_opening(inside, width, cars)
            if opening is not None:
                passages.append(opening)
    openings = unary_union(passages)

    if arena is not None:
        models.append(arena)
    buildings, solid = [], []
    model_area = unary_union(models)
    for area in models:  # the hand-made parts stand on a plain base with the real outline
        for poly in polygons(area):
            buildings.append({"h": 21, "s": -2, "r": rings(poly)} if area is arena else {"h": TALL["cathedral"], "s": -1, "r": rings(poly)})
            solid.append(poly)
    tall_index = STRtree([a for a, _ in tall])
    for owner, (shape, height) in zip(owners, footprints):
        if not bounds.intersects(shape) or (arena is not None and arena.buffer(45).contains(shape.representative_point())):
            continue
        if shape.intersection(deck).area > 0.4 * shape.area:
            continue  # the registry lists some bridges as buildings
        if not model_area.is_empty:
            shape = shape.difference(model_area.buffer(0.3))
        if not openings.is_empty and shape.intersects(openings):
            shape = shape.difference(openings)
        for poly in polygons(shape.simplify(0.15)):
            c = poly.representative_point()
            if poly.area < 4 or not bounds.contains(c):
                continue
            style = hashlib.md5(owner.encode()).digest()[0]
            h = height
            if poly.area > 700 and height < 8 and (c.y > DENSE or EASTERN.contains(c)):  # shops and warehouses: few floors, but high ones
                style, h = -3, height * 1.5 + 1.5
            if any(height == own and area.buffer(4).contains(c) for area, own in halls):
                style, h = -3, height
            for i in tall_index.query(c, predicate="within"):
                style = -1  # plain stone, no flats and shops
                if height < 8:
                    h = tall[i][1]
            buildings.append({"h": round(min(h, 100), 1), "s": style, "r": rings(poly)})
            solid.append(poly)

    describe_walls(buildings, solid, lines)

    # Ground: cut into pieces that never overlap, otherwise surfaces flicker on phones.
    # Water continues below the bridges, so it is a layer of its own.
    open_water = river.difference(deck)
    gone = unary_union([open_water, cut_open])
    road = unary_union(drive).intersection(bounds).difference(gone)
    track = bed.intersection(bounds).difference(road).difference(gone)
    path = unary_union(walk + plazas).intersection(bounds).difference(road).difference(gone).difference(track)
    lot = unary_union(lots).intersection(bounds).difference(unary_union([road, path, track, gone]))
    park = unary_union(parks).intersection(bounds).difference(unary_union([road, path, track, lot, gone]))
    taken = unary_union([gone, road, track, path, lot, park])
    pave = bounds.difference(taken)
    field = Polygon()
    if not sample:  # the huerta: open land away from houses and streets
        blocks = unary_union(urban).buffer(2).intersection(box(-9999, -9999, 9999, DENSE)).difference(CAR_PARK_FIELD)
        town = unary_union([blocks, unary_union(solid).buffer(9), unary_union(drive).buffer(3.2), unary_union(walk).buffer(1),
                            bed.buffer(3), unary_union(lots).buffer(4), cut.buffer(3), PAVED] + ([arena.buffer(9), box(-1704, 6385, -1600, 6526)] if arena is not None else []))
        field = unary_union([p for p in polygons(pave.difference(town).buffer(-2).buffer(2)) if p.area > 500]).intersection(pave)
        pave = pave.difference(field)
    if not sample:  # Jardín de Floridablanca and Glorieta de España have their own ground
        own = unary_union([GARDEN, SQUARE, MALECON])
        old_park, old_path = park.difference(own.union(CORE)), path.difference(own.union(CORE))  # the trees were chosen on these
        own = own.union(SEDA)
        path, park, pave = path.difference(own), park.difference(own), pave.difference(own)
        rails, track = track, track.difference(CORE)
        path, park, pave = path.difference(CORE), park.difference(CORE), pave.difference(CORE)
    real = [] if sample else paving(bounds, solid, road, unary_union([gone, track, park]), [(r["n"], [(r["p"][i], -r["p"][i + 1]) for i in range(0, len(r["p"]), 2)]) for r in roads])
    if real:  # these squares have their own stones
        there = unary_union([shape for _, stones, _, shape in real if stones != "under"])
        real += paving_north(bounds, solid, road, unary_union([gone, track, park]), there)
        real += garden_ground(bounds, solid, road)
        real += square_ground(bounds, road)
        real += ring_ground(bounds, unary_union([road, lot, park]))
        real += plano_ground(bounds, unary_union([road, lot, park, gone, there]))
        real += flores_ground(bounds, unary_union([road, lot, park, gone, there]))
        there = unary_union([shape for _, stones, _, shape in real if stones != "under"])
        real += squares_ground(bounds.difference(unary_union([lot, park, gone, there])), road)
        there = unary_union([shape for _, stones, _, shape in real if stones != "under"])
        real += places_ground(bounds.difference(unary_union([lot, gone, there])), road)
        there = unary_union([shape for _, stones, _, shape in real if stones != "under"])
        redonda = redonda_ground(bounds.difference(unary_union([lot, gone, there])), road, solid, park, rails)
        track = track.difference(unary_union([shape for kind, _, _, shape in redonda if kind == "tram"]))
        real += redonda
        there = unary_union([shape for _, stones, _, shape in real if stones != "under"])
        real += avenue_ground(bounds.difference(unary_union([lot, gone, there, track])), road, solid)
        real += malecon_ground(bounds.difference(unary_union([lot, gone, there, track])), road)
        real += seda_ground(bounds.difference(unary_union([lot, there, track, cut_open])), road, roads)
        there = unary_union([shape for _, stones, _, shape in real if stones != "under"])
    ground = [(name, geom.difference(there) if real and name in ("road", "path", "pave") else geom) for name, geom in (
        ("road", road), ("path", path), ("park", park), ("pave", pave), ("water", river if sample else river.difference(SEDA)), ("tram", track), ("lot", lot), ("field", field))]

    surfaces = []
    bx0, by0, bx1, by1 = bounds.bounds
    for i in range(math.floor(bx0 / TILE), math.ceil(bx1 / TILE)):
        for j in range(math.floor(by0 / TILE), math.ceil(by1 / TILE)):
            cell = box(i * TILE, j * TILE, (i + 1) * TILE, (j + 1) * TILE)
            for name, geom in ground:
                surfaces.extend(ground_pieces(name, geom.intersection(cell)))
            for name, stones, lie, geom in real:
                if stones != "pit" and geom.intersects(cell):
                    surfaces += [{"k": name, "m": stones, **({"t": lie} if lie else {}), "r": rings(poly)} for poly in simple_pieces(geom.intersection(cell)) if poly.area > 0.02]

    # Trees: mapped ones, plus a fixed scatter in parks that have none.
    if not sample:
        park, path = old_park, old_path
    index = STRtree(solid) if solid else None
    for poly in polygons(park):
        if poly.area < 300 or any(poly.contains(t) for t in trees):
            continue
        px0, py0, px1, py1 = poly.bounds
        if not sample and poly.intersects(NEW_WEST):
            px1 = min(px1, NEW_WEST.bounds[2])  # no new trees in the old part of a lawn that has grown
        for a in range(int(px0), int(px1), 9):
            for b in range(int(py0), int(py1), 9):
                p = Point(a + (b * 7 % 5), b + (a * 5 % 4))
                if poly.buffer(-1.5).contains(p) and (p.x < px1 or sample):
                    trees.append(p)
    if not sample:
        trees += avenue_trees(lines, roads, trees, bounds)
    prepare(road)
    tree_xy = []
    for t in trees:
        if not bounds.contains(t) or cut.contains(t) or (arena is not None and arena.buffer(3).contains(t)):
            continue
        blocked = index is not None and len(index.query(t.buffer(0.8), predicate="intersects"))
        if bounds.contains(t) and not blocked and not road.contains(t) and not river.contains(t) \
                and not (path.contains(t) and any_near(lines, t)):
            tree_xy += [round(t.x, 1), round(-t.y, 1)]

    outer = scenery(bounds, osm, all_water, river_lines, parks, lines, solid, sample, footprints if source == "catastro" and not sample else None, owners, cut, over, urban, bed, [] if sample else lots)
    city = {
        "formatVersion": 8, "name": "Sample city" if sample else "Murcia", "sample": sample,
        "buildingSource": source,
        "bounds": [round(bx0, 1), round(-by1, 1), round(bx1, 1), round(-by0, 1)],
        "area": rings(bounds)[0],
        "cut": [r for p in polygons(cut) for r in rings(p)],
        "motorway": lines_xz(motorway, cut), "highway": lines_xz(highway, bounds.buffer(MARGIN, join_style="mitre")), "tram": lines_xz(tram, bounds.buffer(MARGIN)),
        "spawn": spawn(road, solid, None if sample else START),
        "buildings": buildings, "surfaces": surfaces,
        "river": [r for p in polygons(river) for r in rings(p)],
        "deck": [r for p in polygons(deck) for r in rings(p)],
        "rails": bridge_rails(river, river_deck) + bridge_rails(bounds, cut_open),
        "roads": roads, "trees": tree_xy, "groves": [] if sample else [round(v, 1) for p in grove_trees(field, unary_union(groves)) if index is None or not len(index.query(p.buffer(1), predicate="intersects")) for v in (p.x, -p.y)], "landmarks": landmarks, "places": pick_places(places),
        "street": street, "police": police, "outer": outer,
        "attribution": [] if sample else (["© OpenStreetMap contributors"] + (
            ["Building data: Dirección General del Catastro"] if source == "catastro" else [])),
    }
    if not sample:
        city["street"]["stops"] = without_bays(city["street"]["stops"])
        west_last(city)
        drop_barracks_trees(city["trees"])
        malecon_gather(city["trees"])
        seda_last(city)
    check(city)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(city, separators=(",", ":"), ensure_ascii=False))
    print(f"{city['name']}: {len(buildings)} building parts ({source}), {len(roads)} streets, "
          f"{len(tree_xy) // 2} trees, {OUT.stat().st_size / 1e6:.2f} MB")
    return city


def without_bays(stops: list) -> list:
    """Bus stops without the bays of a bus station, which stand in rows a few metres apart."""
    return [p for p in stops if sum(0 < math.dist(p, q) < 25 for q in stops) < 4]


def west_last(city: dict) -> None:
    """Puts everything in the new west at the end of its list. The game rolls its dice in the order of these lists, so the old town keeps its shops, trees and benches."""
    west = lambda x, z: NEW_WEST.contains(Point(x, -z))

    def middle(rings) -> bool:
        p = Polygon(list(zip(rings[0][::2], rings[0][1::2])))
        c = p.representative_point() if p.is_valid else p.centroid
        return west(c.x, c.y) and p.bounds[2] < -530  # houses across the old edge were there before

    for key in ("buildings", "surfaces"):
        city[key].sort(key=lambda b: middle(b["r"]))
    city["roads"].sort(key=lambda r: all(x < -536 for x in r["p"][::2]) and west(r["p"][0], r["p"][1]))
    city["places"].sort(key=lambda p: west(p["x"], p["z"]))
    for name in city["street"]:
        city["street"][name].sort(key=lambda p: west(p[0], p[1]))
    for name in ("trees", "groves"):
        pairs = sorted(zip(city[name][::2], city[name][1::2]), key=lambda p: west(*p))
        city[name] = [v for p in pairs for v in p]


def lines_xz(lines, area) -> list[list[float]]:
    """Lines inside an area as [x, z, x, z...]. Pieces that follow each other are joined."""
    if not lines:
        return []
    inside = line_merge(unary_union([line.simplify(0.15) for line in lines]).intersection(area))
    return [[round(v, 1) for x, y in line.coords for v in (x, -y)] for line in getattr(inside, "geoms", [inside])
            if isinstance(line, LineString) and line.length > 5]


def west_houses(osm_buildings, known) -> list[tuple[str, Polygon, float]]:
    """Houses beyond the end of the saved land registry. Without a mapped number of floors it is a guess: blocks of flats in the town, low houses among the orchards."""
    index, result = STRtree(known), []
    for area, tags in osm_buildings:
        c = area.representative_point()
        if c.x > -1000 or c.x > REGISTRY_END and area.area < 900 or c.y < -900 or c.y > 1500 or tags["building"] == "roof":
            continue
        if sum(known[i].intersection(area).area for i in index.query(area)) > 0.2 * area.area:
            continue
        owner = f"osm-{round(c.x)}-{round(c.y)}"
        low = WEST_LAND.contains(c) or area.area < 300 or tags["building"] in ("school", "house", "detached", "industrial", "commercial", "public")
        floors = number(tags.get("building:levels"), 2 if low else 5 + hashlib.md5(owner.encode()).digest()[1] % 3)
        result += [(owner, poly, floors * 3.1 + 1) for poly in polygons(area)]
    return result


def saved_parts() -> dict:
    """Outlines and floors of the saved land registry data."""
    parts: dict[str, tuple[Polygon, int]] = {}
    if (RAW / "heights.json.gz").exists():
        with gzip.open(RAW / "heights.json.gz", "rt") as f:
            for key, floors, shapes in json.load(f):
                parts[key] = (unary_union([q for r in shapes for q in clean(Polygon(r[0], r[1:]))]), floors)
    return parts


def is_ground(shape, lots, osm_buildings) -> bool:
    """The land registry also lists car parks, their lanes and long strips of paving as buildings. The open map knows better."""
    if shape.centroid.y < DENSE or shape.is_empty:
        return False
    if shape.within(NOT_BUILT):
        return True
    known = sum(shape.intersection(a).area for a, _ in osm_buildings if a.intersects(shape))
    if known > 0.25 * shape.area:
        return False
    if sum(shape.intersection(a).area for a in lots if a.intersects(shape)) > 0.6 * shape.area and shape.area > 150:
        return True
    return DRY.contains(shape.centroid) and shape.area > 150 and 4 * math.pi * shape.area / shape.length ** 2 < 0.19


def drop_barracks_trees(trees: list[float]) -> None:
    """The five mapped trees around the barracks go. The game plants its own there (game/src/cuartel.ts), and all later trees keep their number."""
    trees[:] = [v for x, z in zip(trees[::2], trees[1::2]) if not (-640 < x < -537 and 498 < z < 705) for v in (x, z)]


def grove_trees(field, groves) -> list[Point]:
    """Rows of citrus trees on part of the open land, like in the huerta."""
    found = []
    for n, poly in enumerate(polygons(field)):
        seed = hashlib.md5(f"{poly.centroid.x:.0f},{poly.centroid.y:.0f}".encode()).digest()
        if poly.area < 900 or poly.intersects(DRY) or not (seed[0] % 3 == 0 or poly.intersects(groves)):
            continue
        inner, turn = poly.buffer(-3.5), math.radians(seed[1] % 90)
        prepare(inner)
        x0, y0, x1, y1 = poly.bounds
        size = math.hypot(x1 - x0, y1 - y0) / 2
        cx, cy, steps = (x0 + x1) / 2, (y0 + y1) / 2, int(min(size, 90) / 7)
        for a in range(-steps, steps + 1):
            for b in range(-steps, steps + 1):
                p = Point(cx + (a * math.cos(turn) - b * math.sin(turn)) * 7, cy + (a * math.sin(turn) + b * math.cos(turn)) * 7)
                if inner.contains(p):
                    found.append(p)
    return found


def avenue_trees(lines, roads, trees, bounds) -> list[Point]:
    """The wide avenues to the north have trees on both sides, also where nobody has mapped them."""
    known, found = STRtree(trees) if trees else None, []
    for r in roads:
        if not re.match(r"Avenida (Don Juan de Borbón|Parque-Churra|Princesa Doña|Nueva Condomina|Afición|Rotary)", r["n"]) or r["j"]:
            continue
        line = LineString(list(zip(r["p"][::2], [-z for z in r["p"][1::2]])))
        for side in (-1, 1):
            shifted = line.offset_curve(side * (r["w"] / 2 + 1.5))
            for d in range(6, int(shifted.length) - 4, 11):
                p = shifted.interpolate(d)
                if known is None or not len(known.query(p.buffer(7), predicate="intersects")):
                    found.append(p)
    kept: list[Point] = []
    grid: set = set()
    for p in found:
        cell = (round(p.x / 6), round(p.y / 6))
        if not any((cell[0] + i, cell[1] + j) in grid for i in (-1, 0, 1) for j in (-1, 0, 1)):
            grid.add(cell)
            kept.append(p)
    return kept


def one_way(tags: dict) -> int:
    """1 = only in the drawn direction, -1 = only against it, 0 = both ways."""
    value = tags.get("oneway")
    if value == "-1":
        return -1
    return int(value in ("yes", "true", "1") or tags.get("junction") == "roundabout")


def describe_walls(buildings: list[dict], solid: list[Polygon], lines) -> None:
    """Adds "e": per wall, -1 = faces a street, 0 = open, otherwise the height a neighbour covers."""
    owner, points, facing = [], [], []
    for b, building in enumerate(buildings):
        for ring in building["r"]:
            for i in range(0, len(ring), 2):
                ax, az = ring[i], ring[i + 1]
                bx, bz = ring[(i + 2) % len(ring)], ring[(i + 3) % len(ring)]
                dx, dz = bx - ax, bz - az
                size = math.hypot(dx, dz) or 1
                nx, nz = -dz / size, dx / size
                owner.append(b)
                for f in (0.12, 0.5, 0.88):
                    points.append(Point(ax + dx * f + nx * 0.25, -(az + dz * f + nz * 0.25)))
                facing.append(Point((ax + bx) / 2 + nx * 2, -((az + bz) / 2 + nz * 2)))
    covered = [0.0] * len(points)
    for p, s in zip(*STRtree(solid).query(points, predicate="within")):
        covered[p] = max(covered[p], buildings[s]["h"])
    hidden = set(STRtree(solid).query(facing, predicate="within")[0].tolist())
    street = set(STRtree([line for line, _, _ in lines]).query(facing, predicate="dwithin", distance=11)[0].tolist())
    for building in buildings:
        building["e"] = []
    for i, b in enumerate(owner):
        height = min(covered[i * 3:i * 3 + 3])
        buildings[b]["e"].append(round(height, 1) if height else -1 if i in street and i not in hidden else 0)
    find_gaps(buildings, solid)


def find_gaps(buildings: list[dict], solid: list[Polygon]) -> None:
    """Adds "g" where a neighbour covers only a part of a wall: number of the wall, from and to in metres along it, and the height
    where the open part starts. Three points per wall (see describe_walls) miss these, and then there was a hole in the house."""
    walls, lines = [], []
    for building in buildings:
        edge = 0
        for ring in building["r"]:
            for i in range(0, len(ring), 2):
                ax, ay, bx, by = ring[i], -ring[i + 1], ring[(i + 2) % len(ring)], -ring[(i + 3) % len(ring)]
                size, high = math.hypot(bx - ax, by - ay), building["e"][edge]
                if high > 0 and size > 0.3:
                    nx, ny = (by - ay) / size * 0.08, -(bx - ax) / size * 0.08
                    walls.append((building, edge, size, min(high, building["h"])))
                    lines.append(LineString([(ax + nx, ay + ny), (bx + nx, by + ny)]))
                edge += 1
    if not lines:
        return
    covers: dict[int, list[tuple[float, float, float]]] = {}
    for w, s in zip(*STRtree(solid).query(lines, predicate="intersects")):
        for part in getattr(shared := lines[w].intersection(solid[s]), "geoms", [shared]):
            if part.length > 0.02:
                ends = [math.dist(p, lines[w].coords[0]) for p in (part.coords[0], part.coords[-1])]
                covers.setdefault(w, []).append((min(ends), max(ends), buildings[s]["h"]))
    for w, (building, edge, size, high) in enumerate(walls):
        near = covers.get(w, [])
        cuts = sorted({0.0, size, *(v for a, b, _ in near for v in (a, b))})
        open_: list[list[float]] = []
        for a, b in zip(cuts, cuts[1:]):
            low = max((h for c, d, h in near if c <= (a + b) / 2 <= d), default=0)
            if low > high - 0.5:
                continue
            if open_ and open_[-1][1] == a and open_[-1][2] == low:
                open_[-1][1] = b
            else:
                open_.append([a, b, low])
        for a, b, low in open_:
            if b - a > 0.03:  # a little longer than the opening, or thin slits stay at the corners
                building.setdefault("g", []).extend([edge, round(max(0, a - 0.3), 2), round(min(size, b + 0.3), 2), round(low, 1)])


def longer(line: LineString, by: float = 5) -> LineString:
    """Mapped bridges can stop just short of the bank, so both ends reach a little further."""
    pts = list(line.coords)

    def beyond(end, before):
        d = math.dist(end, before) or 1
        return end[0] + (end[0] - before[0]) / d * by, end[1] + (end[1] - before[1]) / d * by

    return LineString([beyond(pts[0], pts[1]), *pts, beyond(pts[-1], pts[-2])])


def scenery(bounds, osm, all_water, river_lines, parks, lines, solid, sample, footprints, owners, cut, over, urban, bed, lots=()) -> dict:
    """The real surroundings of the map, so streets do not end at its border. Nobody can walk there."""
    ring = bounds.buffer(MARGIN, join_style="mitre").difference(bounds)
    water = all_water.intersection(ring)
    for line in river_lines:
        missing = line.intersection(ring).difference(water.buffer(5))
        if missing.length > 30:
            water = water.union(missing.buffer(18, cap_style="flat")).intersection(ring)
    drive = unary_union([line.buffer(w / 2, quad_segs=2) for line, w, cars in lines if cars]).intersection(ring)
    walk = unary_union([line.buffer(w / 2, quad_segs=1) for line, w, cars in lines if not cars]).intersection(ring).difference(drive).difference(water)
    water = water.difference(drive)
    cut_open = cut.difference(over)
    drive, walk = drive.difference(cut_open), walk.difference(cut_open)
    park = unary_union(parks).intersection(ring).difference(drive).difference(walk).difference(water).difference(cut_open)
    lot = unary_union(lots).intersection(ring).difference(unary_union([drive, walk, water, park, cut_open]))
    pave = ring.difference(unary_union([water, drive, walk, park, lot, cut_open]))
    pit = Polygon() if sample else DIG.intersection(ring)  # the western end of the excavation of San Esteban
    drive, walk, park, lot, pave = (g.difference(pit) for g in (drive, walk, park, lot, pave))
    field = Polygon()
    if footprints:
        town = unary_union([unary_union(urban).intersection(box(-9999, -9999, 9999, DENSE)), drive.buffer(3), PAVED] + [f.buffer(9) for f, _ in footprints if ring.intersects(f)])
        field = unary_union([p for p in polygons(pave.difference(town).buffer(-3).buffer(3)) if p.area > 500]).intersection(pave)
        pave = pave.difference(field)
    surfaces = []
    x0, y0, x1, y1 = ring.bounds
    for i in range(math.floor(x0 / TILE), math.ceil(x1 / TILE)):
        for j in range(math.floor(y0 / TILE), math.ceil(y1 / TILE)):
            cell = box(i * TILE, j * TILE, (i + 1) * TILE, (j + 1) * TILE)
            for name, geom in (("road", drive), ("path", walk), ("park", park), ("pave", pave), ("water", water), ("lot", lot), ("field", field)):
                surfaces += [{"k": name, "r": rings(p)} for p in simple_pieces(geom.intersection(cell).simplify(0.2)) if p.area > 1]
            surfaces += [{"k": "pave", "m": "dug", "r": rings(p)} for p in simple_pieces(pit.intersection(cell)) if p.area > 0.02]

    buildings, shapes, trees = [], [], []
    keep_out = unary_union([drive.buffer(-0.5), water])
    for el in osm:
        tags = el.get("tags", {})
        if el["type"] == "node":
            if tags.get("natural") == "tree":
                p = Point(to_local(el["lon"], el["lat"]))
                if ring.contains(p) and not keep_out.contains(p):
                    trees += [round(p.x, 1), round(-p.y, 1)]
            continue
        if "building" not in tags or footprints:
            continue
        area = osm_area(el)
        if area is None or area.is_empty or not ring.contains(area.representative_point()):
            continue
        seed = hashlib.md5(str(el["id"]).encode()).digest()
        low = tags["building"] in ("garage", "shed", "roof", "kiosk", "greenhouse") or area.area < 60
        floors = number(tags.get("building:levels"), 1 if low else 4 + seed[1] % 4)
        height = number(tags.get("height"), floors * 3.1 + 1)
        for poly in polygons(area.intersection(ring).difference(keep_out).simplify(0.5)):
            if poly.area > 25:
                style = -1 if tags["building"] in TALL else seed[0]
                buildings.append({"h": round(min(max(height, TALL.get(tags["building"], 0)), 80), 1), "s": style, "r": rings(poly)})
                shapes.append(poly)
    if footprints:  # real heights, small parts of one house joined
        prepare(ring)
        groups: dict = {}
        for owner, (shape, height) in zip(owners, footprints):
            if ring.contains(shape.representative_point()) and shape.area > 12 and shape.representative_point().y < 6900:
                groups.setdefault((owner, round(height)), [shape, height, []])[2].append(shape)
        for (owner, _), (_, height, parts) in groups.items():
            style = hashlib.md5(owner.encode()).digest()[0]
            for poly in polygons(unary_union(parts).buffer(0.2, join_style="mitre").buffer(-0.2, join_style="mitre").difference(keep_out).simplify(0.6)):
                if poly.area > 30:
                    shed = poly.area > 700 and height < 8 and poly.centroid.y > DENSE
                    buildings.append({"h": round(min(height * 1.5 + 1.5 if shed else height, 80), 1), "s": -3 if shed else style, "r": rings(Polygon(poly.exterior))})
                    shapes.append(poly)
    if not sample:  # the gardens behind the ring motorway; the real trees are not mapped, so their places are a guess
        for poly in polygons(field.intersection(WEST_LAND).intersection(bounds.buffer(140)).buffer(-3)):
            px0, py0, px1, py1 = poly.bounds
            for a in range(int(px0 // 11), int(px1 // 11) + 1):
                for b in range(int(py0 // 11), int(py1 // 11) + 1):
                    dice = hashlib.md5(f"{a},{b}".encode()).digest()
                    p = Point(a * 11 + dice[0] / 32, b * 11 + dice[1] / 32)
                    if dice[2] < 150 and poly.contains(p):
                        trees += [round(p.x, 1), round(-p.y, 1)]
    if buildings:
        describe_walls(buildings, shapes, lines)

    # Centre lines of the streets, for cars that leave the map.
    roads = []
    for line, w, cars in lines:
        if cars:
            clipped = line.intersection(ring)
            for part in getattr(clipped, "geoms", [clipped]):
                if isinstance(part, LineString) and part.length > 3:
                    roads.append({"w": round(w, 1), "p": [round(v, 1) for x, y in part.simplify(0.5).coords for v in (x, -y)]})
    x0, y0, x1, y1 = ring.bounds
    return {"bounds": [round(x0, 1), round(-y1, 1), round(x1, 1), round(-y0, 1)], "surfaces": surfaces,
            "area": rings(Polygon(bounds.buffer(MARGIN, join_style="mitre").exterior))[0],
            "buildings": buildings, "river": [r for p in polygons(water) for r in rings(p)], "trees": trees, "roads": roads}


def any_near(lines, tree: Point) -> bool:
    """A tree right on the middle of a footpath would block it."""
    return any(line.distance(tree) < 0.6 for line, _, _ in lines)


def bridge_rails(river, deck) -> list[list[float]]:
    """Bridge edges above open water, as [x, z, x, z...] lines."""
    edges = deck.boundary.intersection(river.buffer(-0.05)) if not deck.is_empty else deck
    result = []
    for line in getattr(edges, "geoms", [edges]):
        if isinstance(line, LineString) and line.length > 0.5:
            result.append([round(v, 2) for x, y in line.coords for v in (x, -y)])
    return result


def add_place(places: list, el: dict, tags: dict, bounds) -> None:
    """Named sights for the full map. Lower rank = shown first."""
    name = tags.get("name")
    if not name or tags.get("tourism") in ("hotel", "hostel", "apartment"):
        return
    if tags.get("building") == "cathedral" or el["id"] == STADIUM and el["type"] == "way":
        rank = 0
    elif el["id"] == CASTLE:
        rank = -1  # a point on the map loses one rank below, so this makes 0
    elif tags.get("shop") == "mall":
        rank = 1
    elif tags.get("tourism") in ("attraction", "museum") or tags.get("amenity") in (
            "theatre", "townhall", "marketplace", "arts_centre"):
        rank = 1
    elif tags.get("amenity") == "place_of_worship" or tags.get("place") == "square":
        rank = 2
    elif tags.get("historic") or tags.get("amenity") == "university":
        rank = 3
    else:
        return
    if el["type"] == "node":
        p = Point(to_local(el["lon"], el["lat"]))
        rank += 1
    else:
        area = osm_area(el)
        if area is None or area.is_empty:
            pts = [to_local(q["lon"], q["lat"]) for q in el.get("geometry", []) if q]
            if len(pts) < 2:
                return
            p = LineString(pts).interpolate(0.5, normalized=True)
        else:
            p = area.representative_point()
    if el["id"] == CASINO:  # a deep building: its sign belongs to the front on Calle Trapería, not to the yard behind
        p = Point(-51, 170.5)
    if bounds.contains(p):
        places.append({"n": "Nueva Condomina" if el["id"] == STADIUM else name, "x": round(p.x), "z": round(-p.y), "k": rank})


def pick_places(places: list) -> list:
    best: dict = {}
    for p in sorted(places, key=lambda p: p["k"]):
        best.setdefault(p["n"], p)
    return list(best.values())


def spawn(road, solid: list[Polygon], wanted=None) -> list[float]:
    """The chosen start if it is clear, otherwise the closest roomy piece of road. [x, z, heading]"""
    if wanted:
        p = Point(wanted[:2])
        if all(b.distance(p) > 2 for b in solid):
            return [wanted[0], -wanted[1], round(math.pi - math.radians(wanted[2]), 3)]
    roomy = road.buffer(-2.4)
    if roomy.is_empty:
        roomy = road
    walls = unary_union([p for p in solid if p.distance(Point(0, 0)) < 400]).buffer(2.5)
    free = roomy.difference(walls)
    pieces = polygons(free) or polygons(roomy)
    if not pieces:
        raise SystemExit("No road found, cannot place the player")
    near = min((p for p in pieces if p.area > 5), default=pieces[0],
               key=lambda p: p.distance(Point(0, 0)))
    p = near.representative_point()
    return [round(p.x, 1), round(-p.y, 1), 0]


def check(city: dict) -> None:
    problems = []
    if len(city["buildings"]) < 50:
        problems.append("fewer than 50 buildings")
    if len(city["roads"]) < 10:
        problems.append("fewer than 10 streets")
    if not any(r["c"] for r in city["roads"]):
        problems.append("no road for cars")
    rails = [LineString(list(zip(r[::2], r[1::2]))) for r in city["rails"]]
    for road in city["roads"]:
        line = LineString(list(zip(road["p"][::2], road["p"][1::2])))
        if road["c"] and any(line.crosses(rail) for rail in rails):
            problems.append(f"a rail blocks {road['n'] or 'a street'}")
    if problems:
        raise SystemExit("City check failed: " + ", ".join(problems))


# ---------------------------------------------------------------- invented test city

def write_sample() -> None:
    """Invented layout in the same raw formats, so tests cover the real readers."""
    import random
    rnd = random.Random(30001)
    to_geo = Transformer.from_crs("EPSG:25830", "EPSG:4326", always_xy=True)
    RAW.mkdir(parents=True, exist_ok=True)
    for old in RAW.glob("*"):
        old.unlink()
    tilt = math.radians(9)

    def rot(x, y):
        return x * math.cos(tilt) - y * math.sin(tilt), x * math.sin(tilt) + y * math.cos(tilt)

    def geom(points):
        out = []
        for x, y in points:
            lon, lat = to_geo.transform(rot(x, y)[0] + OX, rot(x, y)[1] + OY)
            out.append({"lat": lat, "lon": lon})
        return out

    elements = []

    def way(points, **tags):
        elements.append({"type": "way", "id": len(elements), "tags": tags, "geometry": geom(points)})

    def bank(x):
        return -270 + 32 * math.sin(x / 170)

    xs = [-640, -520, -405, -290, -190, -95, 10, 120, 235, 350, 470, 600]
    ys = [-600, -480, -375, -165, -75, 20, 110, 215, 330, 450, 590]
    for i, x in enumerate(xs):
        avenue = x == -190
        kind = "primary" if avenue else "residential" if i % 2 else "living_street"
        width = "15" if avenue else "7" if i % 2 else "5"
        name = "Gran Avenida" if avenue else f"Calle {'ABCDEFGHJKLM'[i]}"
        crosses = avenue or x in (120, 470)
        if crosses:
            way([(x, -880), (x, -330)], highway=kind, name=name, width=width)
            way([(x, -330), (x, -210)], highway=kind, name=name, width=width, bridge="yes")
            way([(x, -210), *((x, y) for y in ys if y > -210), (x, 880)], highway=kind, name=name, width=width)
        else:
            way([(x, -880), (x, -375)], highway=kind, name=name, width=width)
            way([*((x, y) for y in ys if y > -210), (x, 880)], highway=kind, name=name, width=width)
    for j, y in enumerate(ys):
        major = y in (-375, -165, 215)
        way([(-880, y), *((x, y) for x in xs), (880, y)], highway="secondary" if major else "residential",
            name="Paseo del Río" if y == -165 else f"Calle {j + 1}", width="11" if major else "6.5")
    river = [(x, bank(x) + 26) for x in range(-920, 921, 40)]
    river += [(x, bank(x) - 26) for x in range(920, -921, -40)]
    way(river + river[:1], natural="water")
    park, plaza = (350, 20, 470, 110), (10, 20, 120, 110)
    for (a, b, c, d), tags in ((park, {"leisure": "park"}), (plaza, {"place": "square"})):
        way([(a, b), (c, b), (c, d), (a, d), (a, b)], name="Plaza Mayor" if a == 10 else "Parque", **tags)
    way([(355, 25), (465, 105)], highway="footway")
    for a in range(-650, 650, 14):
        lon_lat = geom([(a, -176)])[0]
        elements.append({"type": "node", "id": 10**6 + a, "tags": {"natural": "tree"}, **lon_lat})
    for x, y, tags in ((-190, 20, {"highway": "traffic_signals"}), (-175, 60, {"amenity": "taxi"}), (10, 205, {"highway": "bus_stop"}),
                       (60, 30, {"amenity": "bench"}), (235, 110, {"amenity": "police", "name": "Jefatura"})):
        elements.append({"type": "node", "id": 2 * 10**6 + x * 1000 + y, "tags": tags, **geom([(x, y)])[0]})
    (RAW / "osm.json").write_text(json.dumps({"elements": elements}))

    members = []

    def part(points, floors, hole=None):
        def pos(ps):
            ps = ps + ps[:1]
            return " ".join(f"{rot(x, y)[0] + OX:.2f} {rot(x, y)[1] + OY:.2f}" for x, y in ps)
        inner = (f"<gml:interior><gml:LinearRing><gml:posList>{pos(hole)}</gml:posList>"
                 "</gml:LinearRing></gml:interior>") if hole else ""
        members.append(
            f'<gml:featureMember><bu-ext2d:BuildingPart gml:id="P{len(members)}">'
            "<bu-ext2d:geometry><gml:Surface><gml:patches><gml:PolygonPatch><gml:exterior>"
            f"<gml:LinearRing><gml:posList>{pos(points)}</gml:posList></gml:LinearRing>"
            f"</gml:exterior>{inner}</gml:PolygonPatch></gml:patches></gml:Surface>"
            f"</bu-ext2d:geometry><bu-ext2d:numberOfFloorsAboveGround>{floors}"
            "</bu-ext2d:numberOfFloorsAboveGround></bu-ext2d:BuildingPart></gml:featureMember>")

    def rect(a, b, c, d):
        return [(a, b), (c, b), (c, d), (a, d)]

    for i in range(len(xs) - 1):
        for j in range(len(ys) - 1):
            if ys[j] == -375 or (xs[i], ys[j]) in ((350, 20), (10, 20)):
                continue
            left = xs[i] + (12 if xs[i] == -190 else 6.5)
            right = xs[i + 1] - (12 if xs[i + 1] == -190 else 6.5)
            low, high = ys[j] + 9, ys[j + 1] - 9
            tall = 8 if -290 <= xs[i] <= -100 else 5
            depth = 15
            for y_a, y_b in ((low, low + depth), (high - depth, high)):
                x = left
                while x < right - 1:
                    w = min(rnd.uniform(11, 24), right - x)
                    if right - x - w < 8:
                        w = right - x
                    part(rect(x, y_a, x + w, y_b), max(2, tall + rnd.randint(-2, 2)))
                    x += w
            for x_a, x_b in ((left, left + depth), (right - depth, right)):
                y = low + depth
                while y < high - depth - 1:
                    w = min(rnd.uniform(11, 24), high - depth - y)
                    if high - depth - y - w < 8:
                        w = high - depth - y
                    part(rect(x_a, y, x_b, y + w), max(2, tall + rnd.randint(-2, 2)))
                    y += w
            part(rect(left + depth, low + depth, right - depth, high - depth), 0)  # courtyard
    part(rect(45, 46, 85, 84), 3, hole=rect(58, 58, 72, 72))
    part(rect(33, 58, 45, 70), 12)
    (RAW / "catastro_0.gml").write_text(
        '<gml:FeatureCollection xmlns:gml="http://www.opengis.net/gml/3.2" '
        'xmlns:bu-ext2d="http://inspire.jrc.ec.europa.eu/schemas/bu-ext2d/2.0">'
        + "".join(members) + "</gml:FeatureCollection>")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawTextHelpFormatter)
    parser.add_argument("command", choices=["fetch", "osm", "catastro", "current", "build", "sample"])
    command = parser.parse_args().command
    if command == "fetch":
        fetch()
    elif command in ("osm", "catastro"):
        fetch_part(command)
    elif command == "current":  # used by the publishing workflow
        raise SystemExit(0 if is_current() else 1)
    elif command == "build":
        build()
    else:
        write_sample()
        build(sample=True)


if __name__ == "__main__":
    main()
