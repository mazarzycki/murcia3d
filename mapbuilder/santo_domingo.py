"""The real paving of Plaza de Santo Domingo, Plaza de Julián Romea and the streets between them.

The net of white lines and the round edge in front of the theatre were measured on the official aerial photograph (PNOA), what the
ground is made of was seen on photographs from Wikimedia Commons. x runs east, y runs north.
"""
from __future__ import annotations

import math

from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

SQUARE = unary_union([
    Polygon([(-104, 354), (-113, 400), (-113, 409.5), (-10, 409.5), (-10, 370.5), (-28, 364), (-85, 343.5)]),
    Polygon([(-113, 400), (-119, 438), (-95, 438), (-92, 405)]),  # south end of Gran Vía Alfonso X
    Polygon([(-63.5, 405), (-64, 434), (-57, 434), (-56, 405)]),
    Polygon([(-104.5, 353), (-95, 318), (-83, 318), (-84, 345)]),  # Calle Trapería beside the two palaces
    Polygon([(-104, 350), (-92, 346), (-92, 360), (-104, 358), (-156.5, 354), (-156.5, 341)]),  # Calle Arco de Santo Domingo
    Polygon([(-111, 398), (-111, 410), (-137, 402), (-157, 396), (-157, 382), (-130, 389)]),  # between the church and the school
    Polygon([(-97, 320), (-97, 312), (-52, 316.5), (-50, 324)])])
DRAINS = [[(-103, 356.6), (-71, 374.8), (-61, 380)], [(-101, 398), (-90, 382), (-79.5, 376)], [(-76, 405), (-64, 386), (-57.5, 373)], [(-92, 353), (-86, 372)]]

ROMEA = Polygon([(-240, 312), (-238, 336), (-237, 362), (-156.5, 362), (-156.5, 317), (-175, 314), (-196, 318), (-232, 326), (-234.5, 312)])
SIDES = [Polygon([(-229, 357), (-229, 428), (-214, 428), (-215.5, 357)]), Polygon([(-178.5, 357), (-177, 428), (-163, 428), (-163, 357)])]
NODE, STEP = (-214.6, 338.6), 17.6  # one crossing of the white lines, and how far it is to the next one
EDGE = (-197.3, 391.7), 50.0  # the round edge in front of the theatre


def paving(bounds, solid, road, gone, before) -> list[tuple[str, str, list[float] | None, object]]:
    """Kind, material, how its pattern lies (x, z, angle) and shape. They do not overlap each other or what was laid before."""
    houses = unary_union(solid)
    open_ = bounds.difference(houses).difference(road).difference(gone).difference(before)
    out: list[tuple[str, str, list[float] | None, object]] = []
    taken = [Polygon()]

    def lay(material, shape, lie=None, within=open_, kind="pave"):
        rest = shape.intersection(within).difference(taken[0])
        if rest.area > 0.02:
            out.append((kind, material, lie, rest))
            taken[0] = taken[0].union(rest.buffer(0.001))

    square = open_.intersection(SQUARE)
    for line in DRAINS:
        lay("drain", LineString(line).buffer(0.07, cap_style="flat"), within=square)
    lay("pavers", SQUARE, [-90, -350, 0.26], square)

    # Plaza Romea: slabs of many colours with a net of white lines, also where cars drive
    stage, street = open_.intersection(ROMEA), road.intersection(ROMEA).difference(before)
    centre, radius = Point(EDGE[0]), EDGE[1]
    front = Polygon([(-229, 355), (-229, 330), (-165, 330), (-165, 355)])
    ring = centre.buffer(radius, 64).difference(centre.buffer(radius - 1.15, 64)).intersection(front)
    for r in (radius - 0.38, radius - 0.76):
        lay("drain", centre.buffer(r + 0.03, 64).difference(centre.buffer(r - 0.03, 64)).intersection(front), within=stage)
    lay("marble", ring, within=stage)
    for k in range(-8, 9):
        for way in (1, -1):
            x, y = NODE[0] + k * STEP, NODE[1]
            line = LineString([(x - 60, y - 60 * way), (x + 60, y + 60 * way)]).buffer(0.2, cap_style="flat")
            lay("marble", line, within=stage)
            lay("marble", line, within=street, kind="road")
    lay("slabs", ROMEA, [-197, -340, 0.785], stage)
    lay("slabs", ROMEA, [-197, -340, 0.785], street, "road")
    for side in SIDES:  # small grey stones under the trees beside the theatre
        ground = open_.intersection(side)
        x = side.centroid.x + (3.6 if side.centroid.x < -197 else -3.6)
        lay("granite", LineString([(x, 356), (x, 429)]).buffer(0.17, cap_style="flat"), within=ground)
        lay("setts", side, within=ground)
    # A dark floor just below, so nothing shines through the joints between the shapes.
    out.append(("pave", "under", None, unary_union([shape for _, _, _, shape in out]).buffer(0.05, join_style="mitre")))
    return out
