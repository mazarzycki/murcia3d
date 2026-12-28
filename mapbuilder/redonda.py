"""The ground of Plaza Circular, which people call La Redonda: grey slabs around the fountain, lawns behind low walls, the path around them,
beds with bushes towards the traffic, yellow stones between the rails, and the pavement in front of the houses.

Shapes were read from the official aerial photograph (PNOA), what they are made of from photographs on Wikimedia Commons.
Points are written as x (east) and z (south) of the fountain. The lawns are also in game/src/redonda.ts, which builds their walls.
"""
from __future__ import annotations

import math

import shapely
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.ops import unary_union

CX, CZ = -198.2, -937.6
INNER, OUTER = 28.2, 56.4  # radius of the open middle, and of the outer edge of the lawns
CORE = Point(CX, -CZ).buffer(69, 48)  # everything inside the road
AROUND = Point(CX, -CZ).buffer(118, 32)


def arc(r, a, b, step=4.0):
    """Points on a circle; angles in degrees from the east over the south."""
    n = max(1, round(abs(b - a) / step))
    return [(round(r * math.cos(math.radians(a + (b - a) * i / n)), 2), round(r * math.sin(math.radians(a + (b - a) * i / n)), 2)) for i in range(n + 1)]


def shape(points):
    return Polygon([(CX + x, -(CZ + z)) for x, z in points])


LAWNS = {
    "north": [(-2.6, -47.4), (-2.6, -56.3), *arc(OUTER, -91, -82), (6, -51), (4.6, -47.4)],
    "north-east": [(0.8, -28.2), (0.8, -44), (5.8, -44.2), (8, -50.5), *arc(OUTER, -79, -2.6), (44.2, -2.6), (44.2, -17.5), (47.6, -17.5), (49.2, -21.4), (45.4, -24.6), (29.6, -24.4), (27.4, -21), (29, -17.5), (40.4, -17.5), (40.4, -2.6), (28.6, -2.6), *arc(INNER, -6, -88)],
    "south-east": [(27.1, 7.8), (41.4, 9), (41.4, 16.2), (33.4, 16.2), (29.4, 23.4), (47.6, 24.4), (49.6, 17.4), (47, 17.2), (47, 9.6), *arc(OUTER, 10.6, 75.6), (12.7, 47), (11.6, 25.8), *arc(INNER, 65, 17)],
    "south-west": [(-1, 28.2), (-1, 41.6), (-7.3, 41.3), (-7.6, 34), (-11.5, 34.5), (-13.2, 43), (-13.5, 51.5), (-7.2, 51.5), (-6.6, 44.5), (1.4, 44.5), (3.4, 48), *arc(OUTER, 86.4, 161), (-42, 15.9), (-33, 14.6), *arc(INNER, 152, 93)],
    "west": [(-44.5, -6.8), (-38, -7.4), (-31.5, -6.6), (-27.3, -3.6), (-26.2, 0.4), (-28.6, 3.8), (-35, 5.4), (-45.5, 7.6), (-53, 9.8), *arc(OUTER, 170.5, 186.5)],
    "hedge": [(-52.4, -7.4), (-51.2, -12), (-49.2, -18), (-46.8, -24.5), (-43.8, -30), (-40, -34.2), (-36.4, -36.4), (-33.4, -34.8), (-31.8, -37.6), (-33.2, -42.4), *arc(OUTER, 229, 187.6)],
    "north-west": [(-12.2, -45.6), (-18.7, -43.6), (-20.4, -48.4), (-32, -43.6), *arc(OUTER, 232, 257.5)],
}
SAND = [[(26, -26), (50, -26), (50, -16.8), (45, -16.8), (45, -2), (39.8, -2), (39.8, -16.8), (26, -16.8)], [(-15, 33), (-6, 33), (-6, 41), (1.5, 41), (3, 45), (-5.5, 45), (-6, 52.5), (-15, 52.5)], [(4, -57), (12, -57), (6.6, -43.6), (4, -47.6)]]
TERRACE = [(28.6, 24.6), (32.6, 15.6), (41.4, 15.6), (50.4, 16.6), (48.4, 25)]
PLATFORMS = [[(29.3, -0.6), (35, -1.6), (35.2, -2.4), (40.2, -2.4), (40.6, -0.4), (41.7, -0.6), (41.9, 5.8), (36, 6.8), (35.8, 5.4), (29.6, 6.2)], [(48, 2.4), (49, 1.4), (53.6, 0.8), (53.8, 1.6), (54.8, 1.6), (55, 7), (54, 7.4), (54, 8), (49.4, 8), (49.2, 7), (48.2, 7)]]
# Beds with bushes between the path and the traffic: angles
BEDS = [(-94, 7), (-128, -103)]
# Seats, sago palms: x, z of the fields with flowers around the fountain
FLOWERS = [(1.6, -17.8), (-15, -11), (16.2, -6.4), (-17.6, 6), (-3.4, 17.6), (12, 12.6)]
SLABS = 0.03


def field(x, z, w, d, turn=0.0):
    c, s = math.cos(turn), math.sin(turn)
    return shape([(x + c * a - s * b, z + s * a + c * b) for a, b in ((-w, -d), (w, -d), (w, d), (-w, d))])


def ring(r0, r1, a, b):
    return shape([*arc(r1, a, b, 3), *arc(r0, b, a, 3)])


def areas(g):
    """Only the parts with an area: cutting shapes also leaves lines and points."""
    return MultiPolygon([p for p in shapely.get_parts(shapely.make_valid(g)) for p in shapely.get_parts(p) if p.geom_type == "Polygon" and p.area > 1e-4])


def ground(bounds, road, solid, park, track) -> list[tuple[str, str, list[float] | None, object]]:
    """Kind, material, how its pattern lies (x, z, angle) and shape. track: the bed of the rails."""
    out: list[tuple[str, str, list[float] | None, object]] = []
    left = [areas(bounds.difference(road))]

    def lay(material, part, how=None, kind="pave"):
        part = areas(shapely.intersection(areas(part), left[0], grid_size=0.001))  # a fixed grid keeps GEOS safe from hair-thin slivers
        if part.area > 0.05:
            out.append((kind, material, how, part))
            left[0] = areas(shapely.difference(left[0], part, grid_size=0.001))

    middle = [CX, CZ, SLABS]
    # Rails between yellow stones, which follow the bend
    rails = track.intersection(CORE)
    for i in range(24):
        a = i * 15
        wedge = shape([(0, 0), *arc(80, a, a + 15, 5)])
        turn = math.radians(a + 7.5) + math.pi / 2
        lay("tiles", rails.intersection(wedge), [CX, CZ, turn], "tram")
    avenue = track.intersection(box(CX + 60, -CZ - 40, CX + 199.6, -CZ + 20))
    lay("tiles", avenue, [CX, CZ, 0.065], "tram")
    # The strip of grass between the rails and the traffic in the north-west
    lay("", ring(60, 69, 184, 232).intersection(CORE), None, "park")
    lawns = unary_union([shape(p) for p in LAWNS.values()])
    lay("lawn", unary_union([shape(p).buffer(-0.2) for p in LAWNS.values()]), None, "park")  # the walls stand on the edge
    lay("ochre", unary_union([shape(p) for p in SAND]), middle)
    lay("clay", shape(TERRACE), [CX, CZ, 0.1])
    lay("slate", unary_union([shape(p) for p in PLATFORMS]), [CX, CZ, -0.1])
    lay("bed", unary_union([field(x, z, 1.35, 1.35, SLABS) for x, z in FLOWERS]))
    lay("bed", unary_union([ring(60.3, 66.9, a, b) for a, b in BEDS]).intersection(CORE))
    lay("edging", unary_union([ring(60, 67.3, a - 0.3, b + 0.3) for a, b in BEDS]).intersection(CORE))
    # The path around the lawns: asphalt for bicycles and a band of red bricks
    lay("cycle", ring(OUTER, 58.7, 0, 180).union(ring(OUTER, 58.7, 180, 360)))
    for i in range(24):
        a = i * 15
        lay("clay", ring(58.7, 69, a, a + 15), [CX, CZ, math.radians(a + 7.5) + math.pi / 2])
    lay("redonda", CORE, middle)
    # In front of the houses: grey slabs, and red ones in a pale net beside the old station and the post office
    houses = unary_union(solid).buffer(0.01)
    outside = AROUND.difference(CORE).difference(park).difference(track).difference(houses)
    for p, angle in STATIONS:
        c, s = math.cos(angle), math.sin(angle)
        area = shape(p).intersection(outside)
        net = unary_union([LineString([(CX - 80 + c * i * 2.1 - s * -99, -(CZ - 60 + s * i * 2.1 + c * -99)), (CX - 80 + c * i * 2.1 - s * 99, -(CZ - 60 + s * i * 2.1 + c * 99))]).buffer(0.16) for i in range(-40, 60)]
                          + [LineString([(CX - 80 + c * -99 - s * i * 2.1, -(CZ - 60 + s * -99 + c * i * 2.1)), (CX - 80 + c * 99 - s * i * 2.1, -(CZ - 60 + s * 99 + c * i * 2.1))]).buffer(0.16) for i in range(-60, 60)])
        lay("edging", net.intersection(area))
        lay("rosy", area, [CX - 80, CZ - 60, angle])
    lay("walk", outside, [CX, CZ, 0.4])
    return out


STATIONS = [([(-84, -70), (-79, -60), (-71, -48), (-66, -44), (-38, -73), (-20, -78), (-28, -92), (-46, -105), (-56, -103)], -0.72), ([(-104, -52), (-84, -52), (-83, -8), (-104, -10), (-101, -26)], 0.13)]
