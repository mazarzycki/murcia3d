"""The ground of the Jardín de la Seda: two lakes joined by a stream, bridges, paths, the auditorium, the playground and the hedges.

The edge of the garden, its paths and the line of the stream come from OpenStreetMap. Where the lakes end, how wide the stream is, the terrace of the café
and the auditorium come from the official aerial photograph (PNOA). Points are x (east) and z (south), like in the game. The same lines are in game/src/seda.ts.
"""
from __future__ import annotations

from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union


def flip(points):
    return [(x, -z) for x, z in points]


EDGE = [(-917.1, -544.1), (-935.9, -566.1), (-938.1, -564.4), (-941.5, -568.4), (-939.6, -569.9), (-953.3, -585.8), (-956.5, -588.8), (-960, -588.9), (-963.3, -588.4), (-1100.2, -530.8), (-1162.4, -504.6), (-1167.6, -503.9),
        (-1176.4, -504), (-1180.5, -505.6), (-1188.8, -518.2), (-1192.2, -519.3), (-1195.4, -518.1), (-1235.1, -495.3), (-1216.4, -437), (-1201, -389), (-1198, -387), (-1193, -386), (-1077, -440), (-995, -475), (-914, -510), (-906, -515)]
SEDA = Polygon(flip(EDGE))
EAST = [(-989, -555.5), (-975, -555.2), (-962, -556.6), (-953.5, -553.2), (-948.4, -546.5), (-947, -540), (-947.4, -536.6), (-955.6, -534.9), (-956.4, -526.2), (-962.4, -524), (-968.6, -530.6), (-973.6, -539.4), (-981, -543.4), (-989, -548.4)]
WEST = [(-1166, -482.2), (-1174, -482.4), (-1182, -478.6), (-1190.5, -470), (-1197.4, -459.6), (-1199.6, -452.6), (-1197.2, -440.4), (-1190.6, -435.2), (-1179.7, -432.2), (-1169, -433), (-1162.4, -438.4), (-1160.6, -446), (-1163.6, -455.4), (-1168.4, -466), (-1168.6, -474.6), (-1164.6, -479)]
STREAM = [(-986, -552), (-1000, -553), (-1012, -552), (-1025, -546.5), (-1040, -537.5), (-1049, -529), (-1052.9, -521), (-1055, -508), (-1056.5, -495), (-1059.5, -483.5), (-1064, -474), (-1071, -465), (-1081, -457), (-1090, -454.5), (-1103.8, -458), (-1118.4, -467.7), (-1130.3, -483.6), (-1142, -486.6), (-1153.3, -487.1), (-1168, -480.6)]
_WATER = unary_union([Polygon(flip(EAST)), Polygon(flip(WEST)), LineString(flip(STREAM)).buffer(1.7)]).buffer(1).buffer(-1).simplify(0.12)
POND = Polygon([(round(x, 1), round(y, 1)) for x, y in _WATER.exterior.coords])  # the same corners as in the game
# The house of the café and its terrace stand on piles; a pier leads to the bank
CAFE = Polygon(flip([(-1187.8, -457.9), (-1181.5, -442.1), (-1196.8, -435.9), (-1203.0, -451.6)]))
TERRACE = Polygon(flip([(-1187.8, -457.9), (-1175.7, -461), (-1171.6, -448.9), (-1183.3, -444.4)]))
PIER = LineString(flip([(-1174.6, -457.4), (-1163.4, -461.2)])).buffer(1.5, cap_style="flat")
# The auditorium: middle of its stage, the way to the seats and the way to the east
O, A, C = (-1104.9, -509.9), (0.35, 0.937), (0.937, -0.35)


def seat(c, t):
    """c metres to the east and t metres towards the last row."""
    return O[0] + C[0] * c + A[0] * t, O[1] + C[1] * c + A[1] * t


HALL = Polygon(flip([seat(-17.3, -2), seat(-10, -9), (-1109, -521.6), seat(9, -9), seat(18, 2), seat(18, 27), seat(11, 40.5), seat(-10, 40.5), seat(-17.3, 34)]))
PLAY = Point(-970, 506.6).buffer(8.4)
SANDS = [[(-1142, -509), (-1128, -514.6), (-1120.6, -513), (-1112, -480), (-1119, -488), (-1134, -497)], [(-945.4, -537.4), (-936, -537), (-934.5, -522), (-943, -519), (-958.4, -521.4), (-957, -527), (-946, -526)],
         [(-1012, -550), (-1012, -545), (-990, -546.6), (-977.6, -541.4), (-984, -530), (-976, -531), (-974, -540)], [(-1062, -531), (-1054.6, -526.6), (-1059, -505), (-1066, -484), (-1082, -462), (-1077, -462), (-1077, -480), (-1080, -494), (-1070, -506)],
         [(-1216, -446), (-1206, -449), (-1197.8, -432), (-1200.6, -424), (-1206, -434)]]
# Low hedges beside the path through the rose garden: middle, half its length. They lie from west to east.
HEDGES = [(-1015 + s * 3.3 * 0.785 + o * 0.62 * 5.6, -494.2 + s * 3.3 * 0.62 - o * 0.785 * 5.6, 2.5) for s in range(-5, 6) for o in (-1, 1)]


def last(city: dict) -> None:
    """These lakes are no river: they lie just below the grass."""
    inside = lambda r: all(SEDA.buffer(3).contains(Point(r[i], -r[i + 1])) for i in range(0, len(r), 2))
    for key in ("river", "deck", "rails"):
        city[key] = [r for r in city[key] if not inside(r)]


def ground(free, road, roads) -> list[tuple[str, str, list[float] | None, object]]:
    """Kind, material, how its pattern lies (x, z, angle) and shape."""
    out: list[tuple[str, str, list[float] | None, object]] = []
    left = [free.difference(road).intersection(SEDA)]

    def lay(material, shape, how=None, kind="pave"):
        part = shape.intersection(left[0])
        if part.area > 0.05:
            out.append((kind, material, how, part))
            left[0] = left[0].difference(shape)

    out.append(("water", "pond", None, POND))  # also below the bridges
    walks = [LineString([(r["p"][i], -r["p"][i + 1]) for i in range(0, len(r["p"]), 2)]) for r in roads if not r["c"]]
    walks = unary_union([w.buffer(1.5) for w in walks if w.intersects(SEDA)])
    lay("planks", TERRACE.union(PIER), [-1180, -450, -0.37])
    lay("planks", walks.intersection(POND), [-976, -548, 1.28])
    lay("pit", POND.difference(CAFE))
    lay("light", CAFE)
    lay("light", HALL, [*O, 0.36])
    lay("rubber", PLAY)
    shore = Polygon(flip(WEST)).buffer(1.6)
    lay("tiles", shore, [-1180, -450, 0])
    lay("sand", unary_union([walks, *(Polygon(flip(p)).buffer(0) for p in SANDS)]).buffer(0.8).buffer(-0.8))
    lay("bed", unary_union([LineString(flip([(x - w, z), (x + w, z)])).buffer(0.55, cap_style="flat") for x, z, w in HEDGES]))
    lay("pebble", POND.buffer(0.75))
    lay("", SEDA, None, "park")
    return out
