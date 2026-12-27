"""The real ground of Glorieta de España, the square between the town hall and the river: light bands with darker fields, and flower beds.

The beds come from OpenStreetMap, bands and fields from the official aerial photograph (PNOA), and what they are made of from
photographs on Wikimedia Commons. Points are written as x (east) and z (south), like in the game.
"""
from __future__ import annotations

import math

from shapely.geometry import Point, Polygon, box
from shapely.affinity import rotate
from shapely.ops import unary_union


def flip(points):
    return [(x, -z) for x, z in points]


SQUARE = Polygon(flip([(-213.4, 57.6), (-212, 48), (-190, 46), (-124, 50), (-70, 57), (-74, 101), (-86, 100), (-110, 97), (-150, 90), (-190, 84), (-213.4, 81)]))
TURN = math.atan2(0.0842, 0.9964)  # the front of the town hall

BEDS = {
    "west": [(-211.5, 61.5), (-211.3, 59.7), (-199, 61.1), (-199.9, 68.7), (-212.1, 67.2), (-212, 65.8)],
    "pool": [(-191.7, 62.1), (-166.15, 64.55), (-166.85, 71.6), (-192.4, 69.1)],
    "fountain": [(-158.45, 64.9), (-150.05, 65.75), (-150.9, 73.65), (-159.25, 72.8)],
    "pool east": [(-142.4, 66.85), (-118.5, 69.3), (-119.25, 76.75), (-143.2, 74.35)],
    "front west": [(-201.6, 50.2), (-178.6, 52.45), (-178.8, 54.75), (-201.85, 52.5)],
    "front middle": [(-177.55, 52.7), (-162.2, 54.25), (-161.1, 55.3), (-161.1, 56.45), (-177.8, 54.8)],
    "front east": [(-145.4, 57.4), (-144.4, 56.3), (-143.4, 55.9), (-129.1, 57.6), (-129.5, 58.6), (-131.2, 59.85), (-145.5, 58.2)],
    "corner west": [(-110.15, 63.35), (-101.55, 64.25), (-101.75, 66), (-108.5, 65.3), (-108.9, 69.3), (-110.75, 69.1)],
    "corner east": [(-95.6, 65.2), (-87.85, 66), (-88.75, 74.15), (-90.35, 74), (-89.65, 67.5), (-95.8, 66.85)],
    "strip west": [(-111.2, 75.75), (-109.55, 75.95), (-110.3, 82.2), (-112, 82)],
    "strip east": [(-91, 78.3), (-89.4, 78.45), (-90.2, 85.95), (-91.75, 85.8)],
}
CARDINAL = Point(-100.1, -75.6)
# Fields of darker stone between the light bands
FIELDS = [
    [(-210.3, 69.9), (-199.9, 70.7), (-200.2, 73.4), (-210.3, 72.5)], [(-197.75, 70.9), (-194.9, 71.15), (-195.15, 74.85), (-197.75, 74.65)], [(-192.8, 71.4), (-166.3, 74), (-166.7, 77.7), (-192.8, 75.2)],
    [(-164.4, 74.4), (-161.4, 74.65), (-161.7, 78.35), (-164.5, 78.1)], [(-159.2, 74.95), (-151, 75.7), (-151.3, 79.4), (-159.5, 78.65)], [(-148.8, 75.9), (-145.8, 76.15), (-146.1, 79.85), (-149, 79.6)],
    [(-143.8, 76.5), (-126.9, 78.1), (-127.2, 80.9), (-144.1, 79.9)], [(-196.6, 60.4), (-193.9, 60.65), (-194.4, 69), (-197.3, 68.75)], [(-162.65, 58.3), (-159.75, 58.5), (-160.05, 62.4), (-162.9, 62.15)],
    [(-163.6, 65.8), (-160.8, 66), (-161.2, 72.4), (-163.9, 72.15)], [(-148, 66), (-145, 66.3), (-145.4, 73.7), (-148.3, 73.45)], [(-157.5, 56.6), (-149.6, 57.4), (-150.2, 64.4), (-157.8, 63.7)],
    [(-207.6, 55), (-198.3, 55.8), (-198.5, 58.7), (-208, 57.9)], [(-142.5, 61.2), (-115.7, 63.8), (-115.95, 66.3), (-142.6, 64.5)], [(-108.3, 59.9), (-93.3, 61.4), (-93.6, 64), (-108.4, 62.4)],
    [(-113.5, 59.5), (-110.7, 59.75), (-110.85, 61.9), (-113.6, 61.7)], [(-114, 63.4), (-111.6, 63.65), (-111.9, 67.2), (-114.3, 66.95)], [(-147.9, 58.7), (-146.6, 58.8), (-147, 63.4), (-148.4, 63.2)],
]
CHECKER = [(-108.9, 65.4), (-89.7, 67.4), (-91.7, 86), (-110.4, 84.2)]
KERB = 0.34


def ground(bounds, road) -> list[tuple[str, str, list[float] | None, object]]:
    """Kind, material, how its pattern lies (x, z, angle) and shape. Together they fill the square, without overlaps."""
    inside = SQUARE.intersection(bounds).difference(road)  # also below the houses, because the porch of the palace is open
    out: list[tuple[str, str, list[float] | None, object]] = []
    left = [inside]
    lie = [-151.6, 51.9, TURN]

    def lay(material, shape, how=None):
        part = shape.intersection(left[0])
        if part.area > 0.02:
            out.append(("pave", material, how, part))
            left[0] = left[0].difference(shape)

    beds = [Polygon(flip(p)) for p in BEDS.values()] + [CARDINAL.buffer(4.65, 14)]
    lay("bed", unary_union(beds))
    lay("edging", unary_union([b.buffer(KERB, join_style="mitre") for b in beds]))
    # The chessboard around the cardinal lies diagonally
    board = Polygon(flip(CHECKER))
    x, y, step = board.centroid.x, board.centroid.y, 1.3
    dark = unary_union([box(x + i * step, y + j * step, x + (i + 1) * step - 0.002, y + (j + 1) * step - 0.002) for i in range(-14, 14) for j in range(-14, 14) if (i + j) % 2])
    dark = rotate(dark, 45 - math.degrees(TURN), origin=(x, y))
    lay("rose", board.intersection(dark))
    lay("light", board, [x, -y, TURN + math.pi / 4])
    lay("field", unary_union([Polygon(flip(p)) for p in FIELDS]), lie)
    lay("light", inside, lie)
    out.append(("pave", "under", None, inside.buffer(0.02)))
    return out
