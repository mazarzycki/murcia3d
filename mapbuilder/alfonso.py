"""The ground of Avenida Alfonso X el Sabio between Plaza de Santo Domingo and Plaza Circular: pale stone slabs from house to house, a ribbed
strip for blind people in the middle, the lane for bicycles in the west, ochre gravel around the big planes, and the garden of the Jesús María school.

Since 2019 the avenue belongs to people on foot. Cars only get in with a permit, so in the game nobody drives there.
The rows of trees come from OpenStreetMap, the rest was read from the official aerial photograph (PNOA) and photographs of the city.
Points are written as x (east) and z (south), like in the game. The middle line is also in game/src/avenue.ts.
"""
from __future__ import annotations

import math

import shapely
from shapely.geometry import LineString, MultiPolygon, Polygon
from shapely.ops import unary_union

# Streets of OpenStreetMap that are closed to traffic: the avenue itself, and the short ones that only lead to it
CLOSED = {27865666, 770627961, 621597053, 566676131, 253996399, 437163768, 745775264}
AXIS = [(-117.0, -444.0), (-118.2, -452.0), (-155.3, -687.0), (-168.2, -763.0), (-180.9, -837.5), (-182.4, -846.5)]  # the middle between the two rows of trees
# Where the planes stand: z of their trunks, 4.6 m west and east of the middle
WEST = [-454.2, -460.2, -471.6, -476.3, -481.4, -486.5, -491.4, -496.3, -501.5, -511, -516.9, -526.4, -531.1, -541.3, -551.2, -556.3, -560.9, -565.6, -570.8, -576, -580.7, -585.7, -590.5, -595.6, -601.6, -608.6,
        -642.6, -647.9, -652.6, -657.5, -662.6, -667.4, -673.8, -677.9, -682.4, -687.4, -692.6, -697.8, -703, -708.2, -713.4, -718.6, -723.8, -729, -744.6, -749.8, -755, -772.4, -777.6, -782.8, -788, -793.2, -803.6, -808.8, -814, -819.2, -824.4, -829.6]
EAST = [-455.5, -460.7, -471.2, -476.3, -481, -486.1, -490.7, -495.8, -500.9, -505.7, -515.7, -525.4, -529.6, -535.4, -555, -560.2, -565.2, -569.8, -574.8, -579.7, -584.9, -590.1, -595, -599.9, -604.5, -608.8, -616.8,
        -646.9, -651.8, -656.6, -667, -671.7, -677.2, -681.9, -686.8, -690.6, -697.2, -702.4, -707.6, -712.8, -718, -723.2, -728.4, -744, -749.2, -754.4, -771.8, -777, -782.2, -787.4, -792.6, -797.8, -808.2, -813.4, -818.6, -829]
ROW = 4.6
BIKES = (-8.6, -6.4)
# From house to house, forecourts and the mouths of the side streets included
AVENUE = [(-142.5, -441), (-141, -455), (-146, -470), (-146, -500), (-147.5, -533), (-151.5, -558), (-153.6, -573), (-178, -569), (-181, -585), (-156, -589), (-163, -618), (-164, -630), (-172, -676), (-206, -671.5), (-206, -679), (-172.8, -684), (-181, -730),
          (-203, -725.4), (-204, -735), (-182, -741), (-187.5, -767), (-203, -764), (-204, -782), (-190, -790), (-198, -838.5), (-190, -851), (-176, -853), (-166, -843), (-162, -818), (-131, -823), (-129, -816), (-161, -811), (-155, -771.5), (-126, -776), (-125, -768.5),
          (-150, -764), (-152, -751), (-146, -750), (-143, -733), (-145, -724), (-141.5, -701), (-120, -704), (-118, -690), (-140, -687), (-132, -640), (-118, -553.5), (-74, -561), (-72, -541.5), (-107, -537.5), (-102, -508.5), (-64, -515), (-63, -499.5), (-109.5, -498), (-105, -469.5), (-60, -471.5), (-60, -452), (-100, -455.5), (-98.4, -441)]
# Behind the wall of the school: lawn with trees, and the pitch
SCHOOL = [(-118.9, -556.4), (-129.7, -621.6), (-96, -627), (-92, -600), (-107, -597), (-110.5, -561)]
PITCH = [(-120.5, -604), (-124, -619.4), (-97, -624), (-94, -608)]


def middle(z: float) -> tuple[float, float, float]:
    """x of the middle line, and the way across to the east."""
    for (x0, z0), (x1, z1) in zip(AXIS, AXIS[1:]):
        if z >= z1 or z1 == AXIS[-1][1]:
            length = math.hypot(x1 - x0, z1 - z0)
            return x0 + (x1 - x0) * (z - z0) / (z1 - z0), (z0 - z1) / length, (x1 - x0) / length
    raise ValueError(z)


def at(z: float, u: float) -> tuple[float, float]:
    x, ex, ez = middle(z)
    return x + ex * u, z + ez * u


def shape(points):
    return Polygon([(x, -z) for x, z in points]).buffer(0)


def strip(z0: float, z1: float, a: float, b: float):
    zs = [z0, *(z for _, z in AXIS if z1 < z < z0), z1]
    return shape([*(at(z, a) for z in zs), *(at(z, b) for z in reversed(zs))])


def areas(g):
    """Only the parts with an area: cutting shapes also leaves lines and points."""
    return MultiPolygon([p for p in shapely.get_parts(shapely.make_valid(g)) for p in shapely.get_parts(p) if p.geom_type == "Polygon" and p.area > 1e-4])


def pit(z: float, u: float):
    """Gravel around a tree, 2.5 m along the avenue and 1.5 m across."""
    x, ex, ez = middle(z)
    cx, cz = at(z, u)
    return shape([(cx + ex * a + ez * b, cz + ez * a - ex * b) for a, b in ((-0.75, -1.25), (0.75, -1.25), (0.75, 1.25), (-0.75, 1.25))])


def ground(free, road, solid) -> list[tuple[str, str, list[float] | None, object]]:
    """Kind, material, how its pattern lies (x, z, angle) and shape."""
    out: list[tuple[str, str, list[float] | None, object]] = []
    houses = unary_union(solid).buffer(0.01)
    left = [areas(shapely.difference(shapely.intersection(shape(AVENUE).union(shape(SCHOOL)), free).difference(road), houses, grid_size=0.001))]

    def lay(material, part, how=None, kind="pave"):
        part = areas(shapely.intersection(areas(part), left[0], grid_size=0.001))
        if part.area > 0.05:
            out.append((kind, material, how, part))
            left[0] = areas(shapely.difference(left[0], part, grid_size=0.001))

    turn = math.radians(9.0)
    lie, lie_n = [-136.0, -565.0, turn], [-168.0, -760.0, math.radians(9.7)]
    school = shape(SCHOOL)
    lay("rubber", shape(PITCH))
    lay("lawn", school, None, "park")
    lay("ochre", unary_union([pit(z, u) for row, u in ((WEST, -ROW), (EAST, ROW)) for z in row]), lie)
    north = shape([(-260, -640), (-60, -640), (-60, -900), (-260, -900)])
    for part, how in ((north, lie_n), (shape([(-260, -400), (-60, -400), (-60, -640), (-260, -640)]), lie)):
        lay("guide", strip(-446, -845, -0.4, 0.4).intersection(part), how)
        for u in BIKES:
            lay("drain", strip(-489, -838, u - 0.06, u + 0.06).intersection(part), how)
        lay("lane", strip(-489, -838, *BIKES).intersection(part), how)
        lay("avenue", part, how)
    return out


# Calle Lepanto and Plaza Preciosa begin on the avenue: cars start at the houses, people walk on from there
SHORTER = {745775265, 745775266}
LINKS = [[-179.7, -771.1, -184.0, -770.3], [-164.0, -678.4, -168.8, -677.6]]
# Where people walk next to the middle line: z of both ends on that line, and the way between them as z and metres across
WAYS = [(-464.5, [(-470, 5.0), (-474, 10.6), (-505, 10.9), (-537, 10.4), (-546, 6.0)], -549.5), (-549.5, [(-553, 6.0), (-558, 11.6), (-612, 11.6), (-618, 7.0)], -622.5), (-639, [(-643, 7.0), (-649, 11.3), (-728, 11.3), (-738, 6.0)], -741.5),
        (-766.5, [(-770, 7.0), (-775, 11.6), (-812, 11.6), (-819, 6.0)], -822.5), (-466, [(-469, -2.4), (-600, -2.4), (-612, -2.4)], -616), (-468, [(-472, 2.9), (-606, 2.9)], -611), (-645, [(-648, -2.4), (-757, -2.4)], -760), (-647, [(-651, 2.9), (-755, 2.9)], -759),
        (-768, [(-771, -2.4), (-829, -2.4)], -833), (-769.5, [(-773, 2.9), (-827, 2.9)], -831)]


def footpaths(roads: list[dict]) -> None:
    """Adds these ways to the list of streets. Their ends become corners of the middle line, so that people can turn there."""
    line = [r for r in roads if r["n"].startswith("Gran Vía Alfonso X") and not r["c"] and r["w"] >= 4.5]
    if not line:
        return

    def corner(z):
        for r in line:
            p = r["p"]
            for i in range(0, len(p) - 3, 2):
                x0, z0, x1, z1 = p[i:i + 4]
                if min(z0, z1) < z < max(z0, z1):
                    x = round(x0 + (x1 - x0) * (z - z0) / (z1 - z0), 1)
                    p[i + 2:i + 2] = [x, z]
                    return [x, z]
                if z in (z0, z1):
                    return [x0, z0] if z == z0 else [x1, z1]
        raise ValueError(f"no footpath at {z}")

    for p in LINKS:
        roads.append({"n": "", "w": 3, "c": 0, "o": 0, "j": 0, "p": p})
    for start, way, end in WAYS:
        a, b = corner(start), corner(end)
        roads.append({"n": "", "w": 2.4, "c": 0, "o": 0, "j": 0, "p": [*a, *(round(v, 1) for z, u in way for v in at(z, u)), *b]})
