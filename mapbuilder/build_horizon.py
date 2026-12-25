"""Turns the heights around Murcia into game/public/world/horizon.bin: a ring of heights, and the rock of Monteagudo.

Usage: python mapbuilder/build_horizon.py horizon.npz   (made by fetch_horizon.py in the branch map-area-north)
"""
import json, math, sys
from pathlib import Path

import numpy as np
from pyproj import Transformer
from scipy.ndimage import map_coordinates, minimum_filter, uniform_filter
from shapely.geometry import Point, Polygon

import build_city as b

CX, CY = -700, 3200          # middle of the playable area, metres east and north
TURNS, RINGS = 900, 46       # directions and distances
NEAR, FAR = 2300, 52000
ROCK, SIDE = 420, 41         # half the width of the patch around Monteagudo, and points along it

d = np.load(sys.argv[1])
to_deg = Transformer.from_crs("EPSG:25830", "EPSG:4326", always_xy=True)

def sample(name, e, n):
    z, x0, y0 = d[name + "o" if name + "o" in d else name[0] + "o"]
    lon, lat = to_deg.transform(np.asarray(e) + b.OX, np.asarray(n) + b.OY)
    k = 2 ** z
    x = (lon + 180) / 360 * k; y = (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * k
    i, j = (y - y0) * 256 - 0.5, (x - x0) * 256 - 0.5
    a = d[name].astype(np.float32)
    ok = (i >= 0) & (j >= 0) & (i <= a.shape[0] - 1) & (j <= a.shape[1] - 1)
    return np.where(ok, map_coordinates(a, [i, j], order=1, mode="nearest"), np.nan)

ratio = (FAR / NEAR) ** (1 / (RINGS - 1))
radii = NEAR * ratio ** np.arange(RINGS)
ring = np.zeros((RINGS, TURNS))
for k, r in enumerate(radii):
    a = (np.arange(TURNS)[:, None, None] + np.array([-0.3, 0, 0.3])[None, :, None]) / TURNS * 2 * np.pi
    q = r * ratio ** np.linspace(-0.45, 0.45, 9)[None, None, :]
    e, n = CX + np.sin(a) * q, CY + np.cos(a) * q
    h = sample("near", e, n); h = np.where(np.isnan(h), sample("wide", e, n), h)
    h = np.nan_to_num(h, nan=0).reshape(TURNS, -1)
    ring[k] = np.percentile(h, 80, axis=1) # keeps the ridges that lie between two rings

# The game's ground is level, so the gentle slopes of the plain are taken out. Mountains lose almost nothing.
STEP = 100
ge, gn = np.meshgrid(np.arange(-55000, 55001, STEP) + CX, np.arange(-55000, 55001, STEP) + CY)
h = sample("wide", ge, gn); h = np.nan_to_num(h, nan=0)
low = np.clip(uniform_filter(minimum_filter(h, 31), 31), 0, 120)
def level(e, n): return map_coordinates(low, [(np.asarray(n) - CY + 55000) / STEP, (np.asarray(e) - CX + 55000) / STEP], order=1, mode="nearest")
a = np.arange(TURNS) / TURNS * 2 * np.pi
for k, r in enumerate(radii): ring[k] = np.maximum(0, ring[k] - level(CX + np.sin(a) * r, CY + np.cos(a) * r) - 6)

# The heights include the houses of the city, so there is nothing within 1.6 km of the playable area.
area = Polygon(json.loads(Path(__file__).with_name("area.json").read_text()))
for k, r in enumerate(radii):
    if r > 9000: break
    for t in range(TURNS): ring[k, t] *= min(1, max(0, (area.distance(Point(CX + math.sin(a[t]) * r, CY + math.cos(a[t]) * r)) - 1600) / 900))

# Monteagudo: the summit nearest to the castle.
gx, gy = np.meshgrid(np.arange(2000, 3000, 8.0), np.arange(3600, 4700, 8.0))
h = sample("rock", gx, gy); i = np.nanargmax(h); mx, my = gx.flat[i], gy.flat[i]
print("rock", mx, my, np.nanmax(h))
u = np.linspace(-ROCK, ROCK, SIDE); px, py = np.meshgrid(u, u)
patch = np.maximum(0, sample("rock", mx + px, my + py) - 45)
# It has its own model, so the ring stays flat there.
for k, r in enumerate(radii): ring[k][np.hypot(CX + np.sin(a) * r - mx, CY + np.cos(a) * r - my) < ROCK + 150] = 0
out = Path(__file__).resolve().parents[1] / "game/public/world/horizon.bin"
head = np.array([CX, CY, TURNS, RINGS, NEAR, FAR, round(mx), round(my), ROCK, SIDE], np.int32)
out.write_bytes(head.tobytes() + np.round(ring).astype("<i2").tobytes() + np.round(patch * 10).astype("<i2").tobytes())
print(out, out.stat().st_size, "highest", ring.max(), "angle", np.degrees(np.arctan(ring / radii[:, None])).max())
