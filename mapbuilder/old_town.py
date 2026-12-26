"""The real paving of the squares around the Cathedral.

Dark stone setts with pale lines, the mosaic of Plaza de la Cruz and the slabs of Calle Trapería. The lines were measured on the
official aerial photograph (PNOA), what they are made of was seen on photographs from Wikimedia Commons. x runs east, y runs north.
"""
from __future__ import annotations

import math

from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

# Everything between the houses here is paved with dark setts.
SETTS = Polygon([(-152, -22), (-152, 9), (-141.5, 19), (-125, 30), (-70, 46), (-85, 76), (-64, 78), (-50, 50), (-29, 45), (-14, 56), (0, 73), (3, 78),
                 (16, 84), (34, 70), (38, 60), (52, 60), (66, 50), (72, 40), (110, 30), (110, 6), (92, -14), (60, 9), (10, -8), (14, -53), (6, -56),
                 (-12, -40), (-34, -34), (-56, -27), (-119, -8), (-126, -12)])
CROSS = Polygon([(-29, 45), (-42, 80), (-36, 84.5), (-14, 92.5), (-6, 88), (0, 73), (-14, 56)])  # Plaza de la Cruz
AMORES = Polygon([(-48, 82), (-47, 90), (-39, 101), (-24, 107), (-6, 113), (4, 100), (6, 76), (0, 73), (-6, 88), (-14, 92.5), (-36, 84.5), (-42, 80)])
# Streets for cars that are paved with setts as well.
STREETS = Polygon([(-215, -34), (-215, 0), (-140, 24), (-118, 10), (-118, -8), (-150, -20)]).union(
    Polygon([(-104, 60), (-104, 80), (-72, 92), (-52, 100), (-30, 112), (-8, 124), (10, 134), (22, 126), (0, 100), (0, 76), (-40, 74), (-78, 60)]))
STAR = (-69.3, 2.1)  # where the lines on Plaza Belluga meet
RAYS = [(-125.4, 3.1), (-110.7, 19), (-91.4, -6.5), (-65, -10.6), (-65.3, 30.6), (-53, 23), (-46, 12), (-40, -4), (-40, -17)]
LINES = [((36, 25.6), (61.9, 27.1)), ((35, 19.4), (46.3, 13.4)), ((29.6, 18), (32.4, 10.7)), ((18, 11.5), (21.1, 5.9)), ((-5, 4.2), (6, -5.4)), ((-6.8, 3), (-8, -9.7))]
WEST = Polygon([(-134.4, 16.5), (-125.8, 3.6), (-124.9, 2.7), (-125.4, -4.2), (-117.6, -4.4), (-118.6, -5.4), (-128.8, -6), (-128.8, 1.8), (-133.1, 10.4)])
PALACE = LineString([(-117, -5), (-68, -11), (-53, -19.4), (-5, -37), (9, -52)])


def ring(centre, radius, wide, start, end):
    """Part of a circle, angles from the east against the clock."""
    turn = [math.radians(start + (end - start) * i / 24) for i in range(25)]
    return LineString([(centre[0] + math.cos(a) * radius, centre[1] + math.sin(a) * radius) for a in turn]).buffer(wide / 2, cap_style="flat")


def stripe(a, b, wide):
    return LineString([a, b]).buffer(wide / 2, cap_style="flat")


def paving(bounds, solid, road, gone, lines) -> list[tuple[str, str, list[float] | None, object]]:
    """Kind, material, how its pattern lies (x, z, angle) and shape. They do not overlap."""
    houses = unary_union(solid)
    open_ = bounds.difference(houses).difference(road).difference(gone)
    out: list[tuple[str, str, list[float] | None, object]] = []
    taken = [Polygon()]

    def lay(material, shape, lie=None, within=open_):
        rest = shape.intersection(within).difference(taken[0])
        if rest.area > 0.02:
            out.append(("pave", material, lie, rest))
            taken[0] = taken[0].union(rest.buffer(0.001))

    def planks(a, b, wide, within=open_):
        angle = math.atan2(-(b[1] - a[1]), b[0] - a[0])
        lay("planks", stripe(a, b, wide), [round(a[0], 2), round(-a[1], 2), round(angle, 4)], within)

    # Plaza de la Cruz: fields of pebbles between dark and red lines, a border with scrolls, and a flower of stone around the cross.
    foot, up = (-29.2, 46), (-0.334, 0.9426)
    side = (up[1], -up[0])

    def at(a, b):
        return (foot[0] + up[0] * a + side[0] * b, foot[1] + up[1] * a + side[1] * b)

    def field(a0, a1, b0, b1):
        return Polygon([at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)])

    square = open_.intersection(CROSS)
    cross = Point(-18.9, 80.2)
    flower = cross.buffer(6.6, 24)
    lay("red", flower.difference(cross.buffer(6.35, 24)), within=square)
    for i in range(8):
        a = math.radians(i * 45 + 12)
        petal = [(1.75 * math.cos(q), 0.95 * math.sin(q)) for q in (math.radians(d) for d in range(0, 360, 15))]
        petal = Polygon([(cross.x + math.cos(a) * (4.3 + x) - math.sin(a) * y, cross.y + math.sin(a) * (4.3 + x) + math.cos(a) * y) for x, y in petal])
        lay("dark", petal, within=square)
        b = math.radians(i * 45 + 34.5)
        lay("red", stripe((cross.x + math.cos(b) * 1.6, cross.y + math.sin(b) * 1.6), (cross.x + math.cos(b) * 6.35, cross.y + math.sin(b) * 6.35), 0.14), within=square)
    lay("pebble", flower, within=square)
    step, n, m = 2.3, 10, 5
    a0, b0 = 5.6, 4.6
    grid = square.difference(flower.buffer(0.2))
    for i in range(n):
        for j in range(m):
            cell = field(a0 + i * step + 0.09, a0 + (i + 1) * step - 0.09, b0 + j * step + 0.09, b0 + (j + 1) * step - 0.09)
            lay("pebble", cell.buffer(-0.19), within=grid)
            lay("dark", cell, within=grid)
    a1, b1 = a0 + n * step, b0 + m * step
    lay("red", field(a0 - 0.12, a1 + 0.12, b0 - 0.12, b1 + 0.12), within=grid)
    lay("dark", field(a0 - 0.3, a1 + 0.3, b0 - 0.3, b1 + 0.3), within=grid)
    wide = 2.2
    for (p, q, r, s), along in (((a0 - 0.3 - wide, a1 + 0.3 + wide, b0 - 0.3 - wide, b0 - 0.3), 1), ((a0 - 0.3 - wide, a1 + 0.3 + wide, b1 + 0.3, b1 + 0.3 + wide), 1),
                                ((a1 + 0.3, a1 + 0.3 + wide, b0 - 0.3, b1 + 0.3), 0), ((a0 - 0.3 - wide, a0 - 0.3, b0 - 0.3, b1 + 0.3), 0)):
        x, y = at(p, r)
        lay("scroll", field(p, q, r, s), [round(x, 2), round(-y, 2), round(math.atan2(-up[1], up[0]) if along else math.atan2(-side[1], side[0]), 4)], grid)
    lay("red", field(a0 - 0.45 - wide, a1 + 0.45 + wide, b0 - 0.45 - wide, b1 + 0.45 + wide), within=grid)
    lay("slate", CROSS, within=open_)

    # Plaza Hernández Amores: a net of pale lines
    net = open_.intersection(AMORES)
    street = road.intersection(STREETS)
    lay("planks", street.buffer(0.32).difference(street), [0, 0, 0.6], open_.intersection(STREETS.buffer(3)))
    for k in range(-14, 15):
        for turn in (-0.334, 0.9426), (0.9426, 0.334):
            ox, oy = (-22 + (turn[1] * k * 3.7), 96 - (turn[0] * k * 3.7))
            planks((ox - turn[0] * 45, oy - turn[1] * 45), (ox + turn[0] * 45, oy + turn[1] * 45), 0.34, net)
    lay("setts", AMORES, within=net)

    # Plaza Belluga and Plaza de los Apóstoles
    square = open_.intersection(SETTS)
    lay("planks", WEST, [-125, 0, 1.2], square)
    lay("planks", PALACE.buffer(0.95), [-117, 5, 0.1], square)
    for i, end in enumerate(RAYS):
        planks(STAR, end, 0.95 if i < 4 else 0.8, square)
    for a, b in LINES:
        planks(a, b, 0.8, square)
    for radius, start, end in ((26.8, 145, 215), (8.3, 185, 300), (8.3, 20, 100)):
        lay("drain", ring(STAR, radius, 0.3, start, end), within=square)
    for line, half in ((LineString([(10, -51), (-3, -35)]), 1.15), (LineString([(1, 76), (20, 60)]), 1.5), (LineString([(-72, 72), (-65, 34)]), 2.3)):
        lay("planks", line.buffer(9, cap_style="flat").difference(line.buffer(half + 0.6, cap_style="flat")).intersection(houses.buffer(1.5)), [0, 0, round(math.atan2(-(line.coords[1][1] - line.coords[0][1]), line.coords[1][0] - line.coords[0][0]), 4)], square)
    lay("setts", SETTS, within=square)

    # Calle Trapería: large grey slabs up to Santo Domingo
    for name, xy in lines:
        if name == "Calle Trapería":
            lay("granite", LineString(xy).buffer(6, cap_style="flat"))
    out.append(("road", "setts", None, street))
    # A dark floor just below, so nothing shines through the joints between the shapes.
    out.append(("pave", "under", None, unary_union([shape for _, _, _, shape in out]).buffer(0.05, join_style="mitre")))
    return out
