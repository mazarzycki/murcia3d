"""The ground of four places: Plaza de Santa Catalina, the forecourt of Santa Clara la Real, Plaza de Santa Eulalia,
and the visitor centre of Monteagudo.

Shapes come from OpenStreetMap, the land registry, the official aerial photograph (PNOA) and, in Monteagudo, the published plan of the architects.
Points are written as x (east) and z (south), like in the game.
"""
from __future__ import annotations

import math

from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union


def flip(points):
    return [(x, -z) for x, z in points]


# ---- Plaza de Santa Catalina: grey slabs, also on its streets, with patches of cream pebbles around the monument and the lamps
CATALINA = Polygon(flip([(-403.4, -136.2), (-388.6, -141.6), (-389.4, -147), (-383, -149), (-366, -147.5), (-365, -160), (-360.5, -158.5), (-353.5, -127.3), (-346.6, -129.2),
                         (-344.6, -119.4), (-347.6, -115.8), (-348.6, -112), (-363, -111.6), (-368.6, -110), (-391, -109.8), (-404, -112.2), (-403.4, -121)]))
MONUMENT = (-377.8, -127.0)
PEBBLES = [(-382.9, -124.4, 1.7), (-383.4, -129.6, 1.5), (-378.6, -121.3, 1.75), (-372.6, -122.9, 1.6), (-388.2, -126.8, 1.6), (-374.2, -118.3, 1.5), (-384.6, -119.6, 1.4), (-380.2, -133.2, 1.2), (-369.8, -118.9, 1.2)]
# ---- Santa Clara la Real: a small garden behind a low wall, and red slabs with cream bands beside the avenue
FORECOURT = Polygon(flip([(-154.9, -442.3), (-155.6, -455.2), (-141.4, -455.5), (-139.6, -451.6), (-138.0, -448.4), (-140.8, -444.9)]))
WALK = LineString(flip([(-139.4, -446.8), (-144.0, -449.2), (-148.4, -450.4), (-148.4, -455.4)])).buffer(1.25)
AVENUE = Polygon(flip([(-141.0, -462.5), (-133.6, -463.6), (-130.0, -443.6), (-139.0, -443.0), (-141.0, -444.9), (-138.0, -448.4), (-139.6, -451.6), (-141.4, -455.5)]))
# ---- Plaza de Santa Eulalia: large grey slabs between the church, the visitor centre and the houses
EULALIA = Polygon(flip([(269.5, -155.6), (291, -175.2), (299.8, -184.2), (307, -194), (322, -183), (334, -160), (342, -144), (331.4, -133.2), (315.4, -123.6), (309.6, -117.5), (299.5, -111.5), (283, -137.4), (270, -126.5), (259, -136)]))
# ---- the visitor centre of San Cayetano in Monteagudo
PLOT = Polygon(flip([(2586.4, -3993.6), (2590.0, -3994.6), (2613.4, -3993.2), (2617.1, -3987.1), (2621.9, -3976.3), (2625.9, -3967.2), (2617.0, -3962.6), (2616.2, -3954.5), (2613.5, -3947.4), (2597.9, -3947.6), (2592.0, -3949.6), (2592.1, -3957.8), (2590.7, -3965.5), (2588.0, -3968.4), (2588.4, -3985.7)]))
YARD = Polygon(flip([(2592.0, -3949.6), (2597.9, -3947.6), (2613.5, -3947.4), (2611.6, -3955.4), (2607.6, -3961.2), (2598.4, -3962.6), (2592.1, -3957.8)]))


def ground(bounds, road) -> list[tuple[str, str, list[float] | None, object]]:
    """Kind, material, how its pattern lies (x, z, angle) and shape."""
    out: list[tuple[str, str, list[float] | None, object]] = []
    left = [bounds]

    def lay(material, shape, how=None, kind="pave"):
        part = shape.intersection(left[0])
        if part.area > 0.05:
            out.append((kind, material, how, part))
            left[0] = left[0].difference(shape)

    turn = math.atan2(-0.24, 0.97)
    lay("light", CATALINA.intersection(road), [*MONUMENT, turn], "road")  # cars drive over the same stones
    left[0] = left[0].difference(road)
    lay("pebble", unary_union([Point(x, -z).buffer(r, 5) for x, z, r in PEBBLES]).intersection(CATALINA), [*MONUMENT, 0.4])
    lay("light", CATALINA, [*MONUMENT, turn])
    lay("light", WALK.intersection(FORECOURT), [-148, -450, 0])
    lay("soil", FORECOURT)
    bands = unary_union([LineString(flip([(-146 + i * 3.4, -464), (-142.6 + i * 3.4, -442)])).buffer(0.24) for i in range(-1, 6)]
                        + [LineString(flip([(-146, -460.2 + j * 3.4), (-128, -462.9 + j * 3.4)])).buffer(0.24) for j in range(-1, 7)])
    lay("edging", bands.intersection(AVENUE))
    lay("rose", AVENUE, [-138, -455, math.atan2(-0.988, -0.153)])
    lay("granite", EULALIA, [300, -150, math.atan2(0.85, 0.53)])
    lay("sand", YARD)
    lay("light", PLOT, [2600, -3972, 0.12])
    return out
