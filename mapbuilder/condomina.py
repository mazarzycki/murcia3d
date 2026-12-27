"""The ground around the bullring and the old stadium La Condomina: the court behind the fence, the yard, and red pavements.

Shapes and colours come from the official aerial photograph (PNOA). Points are written as x (east) and z (south), like in the game.
"""
from __future__ import annotations

import math

from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union


def flip(points):
    return [(x, -z) for x, z in points]


RING = Point(522.1, 170).buffer(50.4, 48)
COURT = Polygon(flip([(484.6, -217.6), (477.5, -206.5), (471.9, -195.5), (468.9, -184), (467.9, -171.5), (468.9, -159.5), (472.3, -147.8), (477.3, -138), (483.8, -127), (488.3, -119.4), (496.5, -105.1),
                      (509.5, -108), (522.8, -111.6), (531.5, -115.2), (544.5, -120.3), (556.9, -125), (545, -140), (522, -170), (500, -205)]))
YARD = Polygon(flip([(556.9, -125), (591.6, -144), (597, -146), (606, -151), (596, -180), (590, -188), (594, -198), (585, -206), (572, -206), (566, -203), (545, -170), (545, -140)]))
SERVICE = Polygon(flip([(535.5, -316.5), (546, -321.5), (562, -332.8), (590, -348), (604, -354.2), (624, -357.5), (634, -352), (561, -322), (556, -314), (541, -309)]))
# Red tiles beside the walls: the wall, and how far they reach
RED = [([(593.9, -186.6), (606.4, -192), (646.9, -208.6), (686.6, -224.9)], 7.5), ([(609.8, -150.8), (591.6, -186)], 9), ([(556.9, -125), (591.6, -144), (597, -146), (609.8, -150.8)], 7)]


def ground(bounds, road) -> list[tuple[str, str, list[float] | None, object]]:
    """Kind, material, how its pattern lies (x, z, angle) and shape."""
    out: list[tuple[str, str, list[float] | None, object]] = []
    left = [bounds.difference(road)]

    def lay(material, shape, how=None):
        part = shape.intersection(left[0])
        if part.area > 0.05:
            out.append(("pave", material, how, part))
            left[0] = left[0].difference(shape)

    lay("light", COURT.difference(RING), [492, -114, 0.5])
    lay("sand", YARD.difference(RING))
    lay("light", SERVICE, [560, -335, 0.4])
    lay("rose", unary_union([LineString(flip(line)).buffer(wide, cap_style="flat") for line, wide in RED]).difference(unary_union([COURT, YARD])), [620, -198, math.atan2(0.383, 0.924)])
    return out
