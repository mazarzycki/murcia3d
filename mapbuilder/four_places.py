"""The ground of four places: the square of San Juan de Dios, the excavation of San Esteban, the courtyard of the Museo de Bellas Artes
and the square around the Cárcel Vieja.

Shapes come from the land registry and the official aerial photograph (PNOA), the square of the old prison also from the published plan of its architects.
Points are written as x (east) and z (south), like in the game.
"""
from __future__ import annotations

import math

from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union


def flip(points):
    return [(x, -z) for x, z in points]


# ---- San Juan de Dios: dark slabs with a net of pale lines in front of the church, and around it
JUAN = Polygon(flip([(-7, 41), (3.5, 38.6), (9.6, 47.2), (12.2, 48.8), (25.8, 43.6), (45, 32.8), (51.4, 31), (53, 39), (55, 45.8), (45.4, 50), (48.8, 57.7), (52.9, 66.2), (51.3, 67.5), (53.9, 73.1), (50.9, 74.9), (53, 79.2), (50.7, 86.1), (41.9, 82.3), (41, 84.2), (20.4, 75.4), (18.4, 79.6), (13, 78.6), (18.7, 63.2), (9, 52)]))
CHURCH = (17.9, 7.8)  # the way its front runs, to the east and north
# ---- San Esteban: the open excavation. Also in game/src/dig.ts
DIG = Polygon(flip([(-524, -551), (-470, -565.5), (-428.5, -575), (-422, -569), (-396.5, -546), (-394, -518), (-393.5, -469), (-415.5, -471.5), (-424, -478), (-453, -478), (-457.8, -509), (-466.5, -515), (-507, -507.5), (-524, -503.5)]))
# ---- Museo de Bellas Artes: brick panels between bands of granite
MUSEUM = Polygon(flip([(373.6, -352.4), (380.6, -347.2), (405.8, -357.3), (407.2, -353.6), (410.6, -355), (414.6, -347.1), (425, -351.2), (420.6, -360.6), (415.8, -371.3), (404.4, -371.8), (406.75, -365.9), (384.3, -356.4), (374.9, -352.4)]))
# ---- Cárcel Vieja: metres along the front (u) and to the north (v) from its left corner
CORNER, UX, UZ = (-354.3, -908.2), 0.9645, -0.264


def jail(u, v):
    return (CORNER[0] + u * UX + v * UZ, CORNER[1] + u * UZ - v * UX)


def field(u0, u1, v0, v1):
    return Polygon(flip([jail(u0, v0), jail(u1, v0), jail(u1, v1), jail(u0, v1)]))


JAIL = field(-22.5, 53.4, -5.7, 37.3)
STEP = 5.2
EARTH = [(-15.6, 12.6), (-15.2, 5.4), (-5.9, 11.8), (-4.6, 31.4), (45.4, 11.4), (50, 5), (34.2, 31), (40, 31), (45.6, 31), (50.4, 31.4)]


def ground(bounds, road) -> list[tuple[str, str, list[float] | None, object]]:
    """Kind, material, how its pattern lies (x, z, angle) and shape."""
    out: list[tuple[str, str, list[float] | None, object]] = []
    left = [bounds.difference(road)]

    def lay(material, shape, how=None):
        part = shape.intersection(left[0])
        if part.area > 0.05:
            out.append(("pave", material, how, part))
            left[0] = left[0].difference(shape)

    l = math.hypot(*CHURCH)
    ax, ay = CHURCH[0] / l, CHURCH[1] / l
    net = [LineString([(24 + ax * (i * 2.95 + s * 0) - ay * -60, -59 + ay * i * 2.95 + ax * -60), (24 + ax * i * 2.95 - ay * 60, -59 + ay * i * 2.95 + ax * 60)]) for s in (0,) for i in range(-16, 20)]
    net += [LineString([(24 - ax * 60 - ay * j * 2.95, -59 - ay * 60 + ax * j * 2.95), (24 + ax * 60 - ay * j * 2.95, -59 + ay * 60 + ax * j * 2.95)]) for j in range(-12, 12)]
    lay("edging", unary_union([n.buffer(0.17) for n in net]).intersection(JUAN))
    lay("slate", JUAN, [24, 59, math.atan2(-ay, ax)])
    lay("dug", DIG)
    # The courtyard: s runs along the front of the museum, w away from it
    c, s = 0.929, 0.3704

    def slab(s0, s1, w0, w1):
        p = [(380.75 + c * a - s * b, 347.3 + s * a + c * b) for a, b in ((s0, w0), (s1, w0), (s1, w1), (s0, w1))]
        return Polygon(p)
    panels = []
    for i in range(-1, 5):
        at = i * 11.4
        panels.append(slab(at, at + 7.2, 1.15, 5.75))
        for k in range(3):
            panels += [slab(at + 8.05 + k, at + 8.55 + k, 1.15 + q * 1.62, 2.5 + q * 1.62) for q in range(3)]
    panels += [slab(28.6 + i * 3.1, 31.2 + i * 3.1, -8.3, 0.2) for i in range(3)]
    lay("clay", unary_union(panels).intersection(MUSEUM), [385, -352, math.atan2(-s, c)])
    lay("granite", MUSEUM, [385, -352, math.atan2(-s, c)])
    # The square of the prison: earth around the trees, bands of dark stones, fields of old rubble between them
    turn = [*CORNER, math.atan2(UZ, UX)]
    lay("ochre", unary_union([field(u - 1.95, u + 1.95, v - 1.95, v + 1.95) for u, v in EARTH]).intersection(JAIL), turn)
    bands = [field(-22.5, 53.4, -5.7 + j * STEP - 0.55, -5.7 + j * STEP + 0.55) for j in range(9)] + [field(-22.5 + i * STEP - 0.55, -22.5 + i * STEP + 0.55, -5.7, 37.3) for i in range(16)]
    lay("setts", unary_union([*bands, field(-22.5, 53.4, -3.2, 0)]).intersection(JAIL), turn)
    lay("rubble", JAIL, turn)
    return out
