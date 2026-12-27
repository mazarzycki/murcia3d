"""The ground of Plaza de las Flores and Plaza de San Pedro: grey slabs, red bricks below the terrace beside the fountain, and an empty plot.

Shapes come from OpenStreetMap, the land registry and the official aerial photograph (PNOA). Points are written as x (east) and z (south), like in the game.
"""
from __future__ import annotations

import math

from shapely.geometry import Point, Polygon


def flip(points):
    return [(x, -z) for x, z in points]


# Plaza de las Flores with the ends of its streets, and the ground around the church of San Pedro
SQUARE = Polygon(flip([(-447, -101.5), (-434, -106), (-438.5, -117), (-430, -120), (-404, -122), (-401.5, -112.5), (-391, -112), (-391, -99), (-386, -80), (-366, -83.5), (-366, -74),
                       (-386, -70), (-378, -40), (-388, -36), (-396, -50), (-417, -36.5), (-452, -56.5), (-446, -64), (-428, -63), (-421, -66), (-424, -80), (-432, -95), (-447, -92)]))
# Behind the hoarding: the game draws the fence itself (flowersquare.ts uses the same corners)
PLOT = Polygon(flip([(-423.3, -77.25), (-422.05, -77.75), (-417.0, -68.1), (-426.9, -63.05), (-429.9, -68.8), (-433.8, -66.7), (-436.5, -72), (-429.8, -76.8), (-429.2, -74.6)]))
# Red bricks: below the terrace in the middle, and around the fountain
TERRACE = Polygon(flip([(-416.9, -86.6), (-408.6, -89.3), (-405.2, -79.3), (-413.6, -76.4)]))
FOUNTAIN = Point(-411.8, 91.3).buffer(4.5)


def ground(bounds, road) -> list[tuple[str, str, list[float] | None, object]]:
    """Kind, material, how its pattern lies (x, z, angle) and shape."""
    out: list[tuple[str, str, list[float] | None, object]] = []
    left = [bounds.difference(road)]

    def lay(material, shape, how=None):
        part = shape.intersection(left[0])
        if part.area > 0.05:
            out.append(("pave", material, how, part))
            left[0] = left[0].difference(shape)

    turn = math.atan2(-0.27, 0.963)
    lay("soil", PLOT)
    lay("clay", TERRACE.difference(FOUNTAIN), [-411, -82.5, math.atan2(-0.316, 0.949)])
    lay("clay", FOUNTAIN, [-411.8, -91.3, turn])
    lay("granite", SQUARE, [-411.8, -91.3, turn])
    return out
