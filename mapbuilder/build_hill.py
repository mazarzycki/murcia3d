"""Turns the official heights (IGN, MDT05, 5 m) of Monteagudo into game/public/world/hill.bin: the rock you can climb, and the low hill in the west.

Usage: python mapbuilder/build_hill.py rock.npy   (heights of 666300-667900, 4208900-4210500 in EPSG:25830; made by fetch_east.py in the branch map-area-east)

The streets of the game are level, so the rock starts at zero behind the last houses. The official heights leave out the steep crest, because
its programs take it for a building. It is put back here: 134 m above the sea below the upper castle, steep in the south and west.
"""
import json, math, sys
from pathlib import Path

import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from shapely import contains_xy, distance, points
from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union

import build_city as b

STEP, X0, Y0, X1, Y1 = 3.0, 2150, 3960, 2870, 4590
PLAIN = 44.0  # level of the fields around the village
rock = np.load(sys.argv[1])
gx, gy = np.meshgrid(np.arange(X0, X1 + 1, STEP), np.arange(Y0, Y1 + 1, STEP))  # first row is the south


def official(e, n):
    e, n = np.asarray(e) + b.OX - 666300, np.asarray(n) + b.OY - 4208900
    return map_coordinates(rock, [rock.shape[0] - 0.5 - n / 5, e / 5 - 0.5], order=1, mode="nearest")


osm = json.loads((b.RAW / "osm.json").read_text())["elements"]
ways = {el["id"]: [b.to_local(p["lon"], p["lat"]) for p in el["geometry"]] for el in osm if el["type"] == "way" and el.get("geometry") and all(el["geometry"])}
near = Polygon([(X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1)])
streets = [LineString(ways[el["id"]]).buffer(b.ROADS[k][0] / 2 + 1.5) for el in osm if el["type"] == "way" and (k := el.get("tags", {}).get("highway")) in b.ROADS
           and el["id"] in ways and el["id"] not in b.HILL_WAYS and len(ways[el["id"]]) > 1 and LineString(ways[el["id"]]).intersects(near)]
houses = [shape.buffer(2.2, quad_segs=2) for shape, floors in b.saved_parts().values() if floors > 0 and shape.intersects(near)]
graves = [Polygon(ways[838675249]).buffer(2)]
blocked = unary_union(streets + houses + graves)
found = []
for rough, spot in ((b.HILL_ZONES[0], (2620, 4090)), (b.HILL_ZONES[1], (2290, 4420))):
    zone = Polygon(rough).difference(blocked).buffer(-3).buffer(3)
    found.append(min(b.polygons(zone), key=lambda p: p.distance(points(*spot))))
zone = unary_union(found)
inside = contains_xy(zone, gx, gy)

alt = official(gx, gy)
# The level of the streets below the hill: a smooth sheet that hangs between the heights at its edge.
sheet = np.where(inside, 45.0, alt)
for _ in range(9000):
    sheet[1:-1, 1:-1] = np.where(inside[1:-1, 1:-1], (sheet[:-2, 1:-1] + sheet[2:, 1:-1] + sheet[1:-1, :-2] + sheet[1:-1, 2:]) / 4, sheet[1:-1, 1:-1])
edge = distance_transform_edt(np.pad(inside, 1))[1:-1, 1:-1] * STEP
deep = np.clip(edge / 75, 0, 1)
sheet -= np.maximum(0, sheet - PLAIN) * deep * deep * (3 - 2 * deep)  # the houses climb the foot of the rock in reality, so its top keeps its height above the plain

rnd = np.random.default_rng(4)
def noise(size):
    n = (int(gx.shape[0] * STEP / size) + 3, int(gx.shape[1] * STEP / size) + 3)
    return map_coordinates(rnd.random(n) - 0.5, [(gy - Y0) / size, (gx - X0) / size], order=1)

# The crest: how far it falls for each metre depends on the side.
TOP = Polygon([(2594, 4085), (2593, 4108), (2606, 4113), (2630, 4113), (2648, 4110), (2650, 4096), (2638, 4085), (2627, 4080), (2609, 4080)])
away = distance(points(gx, gy), TOP)
turn = np.arctan2(gy - 4097, gx - 2621)  # 0 = east, counter-clockwise
fall = np.interp(np.degrees(turn), [-180, -150, -90, -50, -20, 20, 60, 90, 120, 150, 180], [2.4, 3.1, 3.4, 2.4, 0.85, 0.75, 0.95, 1.05, 1.5, 2.2, 2.4])
rough = (noise(14) * 1.6 + noise(6.5) * 1.7) * np.clip(away / 5, 0, 1)
crest = 134 + noise(9) * 2 - away * fall * (1 + 0.45 * noise(9)) + rough * 5.5
alt = np.maximum(alt, crest)
base = float(map_coordinates(sheet, [[(4105 - Y0) / STEP], [(2620 - X0) / STEP]], order=1)[0])
lift = np.where(inside, np.maximum(0, alt - sheet), 0)
lift *= np.clip(edge / 12, 0, 1) ** 0.7

# The paths: round corners, a height for every point. The game draws them, their steps and their handrails from these numbers (hillPaths.ts).
def round_corners(pts, cut=3.0):
    p = [np.array(q, float) for q in pts]
    out = [p[0]]
    for a, c, e in zip(p, p[1:], p[2:]):
        la, le = np.hypot(*(a - c)), np.hypot(*(e - c))
        s, t = c + (a - c) / la * min(cut, la * 0.45), c + (e - c) / le * min(cut, le * 0.45)
        out += [(1 - k) ** 2 * s + 2 * k * (1 - k) * c + k * k * t for k in np.linspace(0, 1, 5)]
    return LineString([*out, p[-1]])


def ground(xy):
    return map_coordinates(lift, [(xy[:, 1] - Y0) / STEP, (xy[:, 0] - X0) / STEP], order=1, mode="nearest")


paths, done = [], []
for ids, wide, kind in sorted(b.HILL_PATHS, key=lambda q: q[2]):  # the wide path first, because the steps begin and end on it
    line = []
    for i in ids:
        pts = ways[abs(i)][::-1] if i < 0 else ways[abs(i)]
        line += pts[1:] if line else pts
    line = round_corners(line)
    level = None
    if kind == "steps":  # from edge to edge of the wide path, not over it
        for other, xy, h, w in done:
            rest = line.difference(other.buffer(w / 2 + 0.1))
            line = max(getattr(rest, "geoms", [rest]), key=lambda q: q.length)
        level = done[0]
    line = line.segmentize(1.5)
    xy = np.array(line.coords)
    h = ground(xy)
    n = 9 if wide > 2 else 5
    h = np.convolve(np.pad(h, n // 2, mode="edge"), np.ones(n) / n, "valid")
    run = np.r_[0, np.cumsum(np.hypot(*np.diff(xy, axis=0).T))]
    if level:  # meets the wide path at its height
        for end in (0, -1):
            if line.distance(level[0]) < 3 and distance(points(*xy[end]), level[0]) < 3:
                k = np.argmin(np.hypot(*(level[1] - xy[end]).T))
                h += (level[2][k] - h[end]) * np.clip(1 - np.abs(run - run[end]) / 12, 0, 1)
    if wide < 1.7:  # the steps to the castle climb evenly from the terrace to the gate, or they would be too steep
        h = h[0] + (h[-1] - h[0]) * run / run[-1]
        # There is a wall of rock on their inner side only. On the outer side the view is open.
        for r, c in np.argwhere((distance(points(gx, gy), line) < 24) & inside):
            k = np.argmin(np.hypot(xy[:, 0] - gx[r, c], xy[:, 1] - gy[r, c]))
            if away[r, c] > distance(points(*xy[k]), TOP) - 0.4:
                d = np.hypot(xy[k, 0] - gx[r, c], xy[k, 1] - gy[r, c])
                lift[r, c] = min(lift[r, c], h[k] - 0.25 + 0.1 * max(0, d - 2) + 1.4 * max(0, d - 13))
    done.append((line, xy, h, wide))
    d = distance(points(gx, gy), line)
    for r, c in np.argwhere((d < wide / 2 + 6) & inside):
        k = np.argmin(np.hypot(xy[:, 0] - gx[r, c], xy[:, 1] - gy[r, c]))
        s = np.clip((d[r, c] - wide / 2 - 1.2) / 4.5, 0, 1)
        lift[r, c] = h[k] * (1 - s) + lift[r, c] * s
    paths.append({"w": wide, "k": kind, "p": [round(float(v), 2) for x, y in xy for v in (x, -y)], "h": [round(float(v), 2) for v in h]})
lift[~inside] = 0

cm = np.round(lift * 100).astype("<i2")
cm[~inside] = -1
info = json.dumps({"step": STEP, "x": X0, "z": -Y1 - 0.0, "columns": gx.shape[1], "rows": gx.shape[0], "sea": round(base, 1), "paths": paths}).encode()
info += b" " * (-len(info) % 4)
out = b.ROOT / "game/public/world/hill.bin"
out.write_bytes(np.int32(len(info)).tobytes() + info + cm[::-1].tobytes())  # first row is the north, like z
print(out, out.stat().st_size, "highest", lift.max(), "sheet", base, "cells", int(inside.sum()))
np.save("/tmp/lift.npy", lift)
if zone.geom_type != "Polygon": zone = [p for p in b.polygons(zone)]
print([round(p.area) for p in (zone if isinstance(zone, list) else [zone])])
