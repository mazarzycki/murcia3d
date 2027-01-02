"""Puente del Hospital: the old bridge in the middle, now for people on foot, and the two roads that Santiago Calatrava put beside it.

Widths and places come from the official aerial photograph (PNOA). game/src/hospital.ts has the same numbers.
s: metres along the bridge to the south, u: metres to the east of its middle. Points are written as x (east) and z (south), like in the game.
"""
from __future__ import annotations

from shapely.geometry import Polygon

MIDDLE, ALONG = (608.02, 245.65), (0.2149, 0.9766)
ROADS = {54967008, 561748072, 561748073, 561748074, 561748075, 1103234550}  # OpenStreetMap: both roads with their ends
ROAD = 6.2  # two lanes
OLD, INNER, OUTER, HALF = 5.95, 12.35, 25.25, 27  # half the old bridge, the edges of the new ones, half the length


def spot(s: float, u: float) -> tuple[float, float]:
    return MIDDLE[0] + ALONG[0] * s + ALONG[1] * u, MIDDLE[1] + ALONG[1] * s - ALONG[0] * u


def decks() -> list[Polygon]:
    """Three bridges with water between them."""
    return [Polygon([(x, -z) for x, z in (spot(-HALF, a), spot(-HALF, b), spot(HALF, b), spot(HALF, a))]) for a, b in ((-OUTER, -INNER), (-OLD, OLD), (INNER, OUTER))]


WEST, EAST = (568.4, 224.3), (634.6, 208.8)  # where the pavement beside the street begins and ends to cross both roads


def river_path(roads: list[dict]) -> None:
    """In reality the path by the Segura goes below the bridge, close to the water. Our city is level, so it goes up to the pavement and over the crossings."""
    def across(p: list[float]) -> int | None:
        for i in range(0, len(p) - 3, 2):
            a, b = ((x - MIDDLE[0], z - MIDDLE[1]) for x, z in (p[i:i + 2], p[i + 2:i + 4]))
            (s, u), (t, v) = ((x * ALONG[0] + z * ALONG[1], x * ALONG[1] - z * ALONG[0]) for x, z in (a, b))
            if u < -60 and v > 60 and -26 < s < -18 and -26 < t < -18:
                return i + 2
        return None

    for road in roads:
        cut = across(road["p"])
        if cut is None:
            continue
        p = road["p"]
        west, east = (tuple(round(v, 1) for v in spot(-21.7, u)) for u in (-37, 37))
        road["p"] = [*p[:cut], *west, *WEST]
        roads.append({**road, "p": [*EAST, *east, *p[cut:]]})  # at the end, so that the other streets keep their number
        return
