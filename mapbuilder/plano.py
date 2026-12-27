"""The ground around the market of Verónicas and the Almudí: small pavers around the hall, the parking triangle in front of it,
and the open pit with the old city wall.

Shapes come from OpenStreetMap and the official aerial photograph (PNOA). Points are written as x (east) and z (south), like in the game.
"""
from __future__ import annotations

import math

from shapely.geometry import LineString, Polygon


def flip(points):
    return [(x, -z) for x, z in points]


# No ground at all: the game draws walls and floors of the pit itself (rampart.ts uses the same corners)
PIT = Polygon(flip([(-484.0, 3.45), (-477.35, -8.75), (-457.75, 2.9), (-446.6, 8.55), (-452.25, 20.8)]))
# Vans of the market stand here
PARKING = Polygon(flip([(-448.6, 42.2), (-446.3, 37.2), (-426.4, 51.2), (-431.0, 53.0), (-436.4, 57.0), (-438.7, 57.9), (-455.0, 48.4)]))
HALL = LineString(flip([(-553, -11), (-459, 32.8)]))
FRONT = LineString(flip([(-441.6, 23.7), (-425.8, 31.5), (-403.1, 42.7), (-384.8, 50.6), (-387.6, 56.4), (-377.8, 60.6)]))


def ground(bounds, road) -> list[tuple[str, str, list[float] | None, object]]:
    """Kind, material, how its pattern lies (x, z, angle) and shape."""
    out: list[tuple[str, str, list[float] | None, object]] = []
    left = [bounds.difference(road)]

    def lay(material, shape, how=None):
        part = shape.intersection(left[0])
        if part.area > 0.05:
            out.append(("pave", material, how, part))
            left[0] = left[0].difference(shape)

    turn = math.atan2(0.4221, 0.9065)
    lay("pit", PIT)
    lay("pavers", HALL.buffer(17.5, cap_style="square"), [-506, 10.2, turn])
    lay("rose", FRONT.buffer(7.5, single_sided=False, cap_style="flat"), [-403, 42.7, turn])
    return out
