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
