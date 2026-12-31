"""The ground of the Malecón: the raised promenade on the old flood wall, the slate square with the steps in front of it, the garden below,
and the small park between the garden and the market of Verónicas.

Outlines, lawns and paths come from OpenStreetMap, what lies between them from the official aerial photograph (PNOA).
The height of the promenade comes from the official terrain model (IGN MDT02): 1.0 to 1.6 m above the street and 2 to 2.5 m above the garden. The game is
level, so it uses one height, 1.5 m. Points are written as x (east) and z (south), like in the game. The same lines are in game/src/embankment.ts.
"""
from __future__ import annotations

import math

from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union


def flip(points):
    return [(x, -z) for x, z in points]


# ---- the promenade: its edge on the garden side and on the street side, from east to west. It ends where the map ends.
NORTH = [(-470.2, 115.0), (-473, 116), (-518.9, 132.4), (-527.4, 135.9), (-545.8, 144), (-559.4, 149.9), (-659.8, 192.2), (-671.3, 197.1), (-687.9, 202.8), (-735.7, 219), (-746.2, 222.2), (-757.5, 224), (-772.7, 225.9), (-867.6, 238.2)]
SOUTH = [(-467.6, 129.6), (-517.4, 147.2), (-526.4, 150.2), (-535.2, 153.3), (-543, 156.3), (-557.8, 162), (-669.2, 205.1), (-732.7, 226.2), (-739.5, 228.1), (-749.2, 230), (-754.9, 230.8), (-867.6, 247)]
DECK = Polygon(flip(NORTH + SOUTH[::-1]))
# The terrace between the gate and the upper steps
TERRACE = Polygon(flip([(-470.2, 115.0), (-456.9, 110.6), (-452.7, 125.1), (-467.6, 129.6)]))
# Stairs to the street: x of the middle of the opening in the wall. They climb to the west behind the wall.
STAIRS = [-509.7, -541.4, -581.4, -600.6, -630.2, -713.3, -770.9]
OPEN, RUN, DEEP, WALL = 1.1, 2.88, 2.25, 0.35  # half of the landing, length of the steps, back of the bay, thickness of the wall
# The slate square, up to the streets around it
SQUARE = Polygon(flip([(-462.5, 86), (-459.5, 77), (-450, 77.5), (-441, 84), (-430, 92), (-428, 106), (-433, 118), (-441, 125), (-452.3, 126.6), (-456.9, 110.6), (-458.4, 108)]))
# ---- the garden
GARDEN = Polygon(flip([(-867.6, 238.2), (-867.6, 204), (-861.3, 193.7), (-850.2, 180.3), (-837.4, 168.7), (-821.3, 157.2), (-798.1, 142.0), (-784.2, 135.5), (-761.7, 126.0), (-745.6, 120.5), (-732.7, 116.4), (-676.3, 101.3),
                       (-653.3, 95.7), (-633.1, 92.0), (-570.2, 81.3), (-560.3, 82.5), (-540.8, 80.0), (-540.1, 77.5), (-499.3, 74.6), (-481.7, 74.4), (-468.2, 74.6), (-462.5, 86), (-460.3, 94.0), (-458.4, 108)] + NORTH))
LAWNS = [[(-557.8, 108.6), (-548.4, 106.8), (-550.7, 93.2), (-559.2, 85.0), (-562.1, 85.6)], [(-556.9, 114.8), (-547.2, 113.0), (-544.1, 125.8), (-546.0, 133.1), (-553.1, 134.5)], [(-572.3, 141.1), (-562.5, 138.8), (-566.8, 116.6), (-576.7, 118.4)],
         [(-567.6, 110.4), (-577.5, 112.2), (-581.5, 89.3), (-571.6, 87.6)], [(-580.6, 150.6), (-590.2, 154.4), (-596.2, 122.1), (-586.4, 120.2)], [(-609.1, 161.3), (-599.3, 158.3), (-605.4, 123.8), (-615.7, 125.7)], [(-634.9, 133.9), (-625.6, 132.5), (-619.2, 165.6), (-628.4, 168.7)],
         [(-653.9, 135.2), (-644.5, 132.3), (-637.3, 168.7), (-647.8, 171.3)], [(-621.5, 96.0), (-611.3, 94.0), (-606.6, 117.6), (-616.8, 119.5)], [(-645.5, 126.3), (-655.0, 129.5), (-660.2, 103.9), (-650.1, 101.9)], [(-641.2, 100.3), (-632.1, 98.6), (-628.8, 115.7), (-637.9, 117.4)],
         [(-677.2, 177.3), (-667.7, 174.1), (-673.5, 142.2), (-686.3, 147.2)], [(-761.6, 132.5), (-750.2, 154.0), (-745.4, 150.7), (-740.7, 148.4), (-751.3, 128.2)], [(-778.4, 143.1), (-770.5, 137.1), (-757.1, 162.4), (-759.0, 168.1), (-763.5, 171.0)],
         [(-761.3, 175.4), (-757.6, 173.2), (-749.2, 177.8), (-737.6, 199.9), (-747.4, 200.9)], [(-777.3, 185.5), (-770.2, 180.5), (-758.2, 202.6), (-766.7, 205.8)],
         [(-867.6, 236), (-867.6, 226.5), (-834.7, 223), (-803.3, 219.2), (-790, 215.5), (-776, 217), (-777, 224.6)], [(-783, 137.5), (-798, 143.6), (-821, 158.8), (-837, 170.4), (-846.5, 179.8), (-829, 180), (-806, 172), (-785, 175.5), (-776, 164)]]
MAIN = [([(-545.3, 97.8), (-560.7, 82.1)], 5.4), ([(-523, 105.1), (-460.3, 94)], 5.2), ([(-543.1, 109.3), (-623.9, 124.1)], 5.6), ([(-633, 125.6), (-668.4, 137.6), (-723.1, 157.5)], 5.6), ([(-676.5, 100.6), (-668.4, 137.6), (-662.3, 175.3)], 6.2), ([(-723.1, 157.5), (-735.4, 116.5)], 3.6), ([(-530.8, 118.5), (-528.2, 132)], 3)]
SMALL = [[(-758.2, 171.0), (-773.3, 180.9), (-778.8, 185.1), (-777.0, 193.6), (-778.2, 199.5), (-782.7, 206.7), (-793.8, 213.5), (-803.3, 216.8), (-834.7, 220.6), (-862.2, 223.7), (-868.1, 223.3)], [(-777.0, 193.6), (-775.1, 210.0), (-774.5, 214.5), (-773.3, 222)],
         [(-778.8, 185.1), (-789.6, 178.0), (-801.7, 177.5), (-817.1, 183.2), (-826.6, 191.2), (-833.7, 204.5), (-834.7, 220.6)], [(-793.8, 213.5), (-775.1, 210.0), (-750.6, 203.9), (-735.9, 202.8), (-715.8, 199.2), (-692.9, 191.3), (-667.3, 176.3), (-639.7, 174.1), (-630.2, 172.6), (-577.9, 152.5), (-573.9, 144.9)],
         [(-723.1, 157.5), (-711.7, 167.1), (-705.4, 180.4), (-692.9, 191.3)], [(-689.8, 197.9), (-669.9, 190.8), (-669.4, 180.5), (-662, 177.4)]]
POOL, POOL_TURN = (-533.1, 106.4), 0.183  # a round pool in a square bed
WIDE = Polygon(flip([(-667.6, 195.5), (-652, 189), (-653.6, 177.4), (-667.4, 176.6)]))  # the broad white stairs and the floor in front of them


def oval(x, z, a, b, turn, n=44):
    c, s = math.cos(turn), math.sin(turn)
    return Polygon(flip([(x + c * a * math.cos(t) - s * b * math.sin(t), z + s * a * math.cos(t) + c * b * math.sin(t)) for t in (math.tau * i / n for i in range(n))]))


PLACE = oval(-735.5, 158.5, 26.5, 18, -0.16)  # the big round place of sand
PLAY = oval(-804.5, 197.5, 21, 13.5, -0.32)  # the green floor of the playground
# ---- the small park in front of the market, above the car park
PARK = Polygon(flip([(-512.1, 52.9), (-533.9, 53.1), (-557.0, 55.3), (-560.6, 53.0), (-564.8, 43.8), (-568.3, 33.5), (-561.2, 29.4), (-557.3, 20.3), (-551.5, 17.7), (-544.5, 16.9), (-533.3, 22.1), (-502.9, 36.2), (-497.3, 41.0), (-498.8, 45.5), (-502.7, 47.9), (-512.4, 48.5)]))
RAMPS = [[(-560, 40.7), (-543.2, 40.5), (-543.2, 43.1), (-560, 43.3)], [(-536, 40.3), (-521.8, 40.2), (-521.8, 42.8), (-536, 42.9)]]  # stairs down to the car park
RING = oval(-543.1, 31.2, 5.8, 6, 0)
BEDS = [RING, Polygon(flip([(-533.6, 32.2), (-533.2, 34.6), (-530, 36.6), (-525, 36.4), (-521, 36), (-516, 38.2), (-511, 38.4), (-505.5, 37.4), (-504.6, 37), (-516, 31.6), (-529, 25.6), (-530.4, 26.4), (-530.4, 31.8)])),
        Polygon(flip([(-566.6, 34.4), (-560.6, 31), (-557, 34), (-560, 39), (-564.6, 40.6)])), Polygon(flip([(-556.8, 27.6), (-554.6, 22), (-551, 19.4), (-544.6, 18.6), (-538.4, 21.6), (-545, 21.4), (-552.4, 25.2), (-555.8, 30.4)])),
        Polygon(flip([(-559.4, 50.6), (-544, 48.8), (-541, 50), (-541, 52.4), (-556.6, 54.2)])), Polygon(flip([(-535, 49.4), (-526, 47.2), (-513, 45.4), (-507, 43), (-501.6, 41.4), (-499.4, 43.6), (-503.4, 46.8), (-512.6, 47.4), (-513.4, 51.9), (-535, 52)]))]
OWN = unary_union([DECK, TERRACE, SQUARE, GARDEN, PARK])


def edge(x):
    """The point of the street side at this x, the way along it to the west and the way to the garden."""
    for (x0, z0), (x1, z1) in zip(SOUTH, SOUTH[1:]):
        if x1 <= x <= x0:
            l = math.hypot(x1 - x0, z1 - z0)
            dx, dz = (x1 - x0) / l, (z1 - z0) / l
            return (x, z0 + (z1 - z0) * (x - x0) / (x1 - x0)), (dx, dz), (dz, -dx) if -dx < 0 else (-dz, dx)
    raise ValueError(x)


def at(x, along, deep):
    (px, pz), (dx, dz), (nx, nz) = edge(x)
    return px + dx * along + nx * deep, pz + dz * along + nz * deep


BAYS = unary_union([Polygon(flip([at(x, a, d) for a, d in ((-OPEN, -0.1), (OPEN, -0.1), (OPEN, WALL), (OPEN + RUN, WALL), (OPEN + RUN, DEEP), (-OPEN, DEEP))])) for x in STAIRS])
GONE = {(-509.7, 145.0), (-541.4, 155.6), (-581.4, 171.1), (-600.6, 178.5), (-630.2, 189.9), (-713.3, 219.6), (-770.9, 233.2), (-469.9, 112.6), (-665.5, 194.7), (-687.9, 202.8), (-535.8, 24.4), (-519.3, 44.6), (-520.4, 39.9)}  # paths of OpenStreetMap that would cross a wall here


END = -866.6


def cut_off(line):
    """The part of a path before the wall at the end."""
    out = []
    for i, (x, z) in enumerate(line):
        if x >= END:
            out.append((x, z))
        for x1, z1 in line[i + 1:i + 2]:
            if (x < END) != (x1 < END):
                out.append((END, round(z + (z1 - z) * (END - x) / (x1 - x), 1)))
    return out


def footpaths(roads: list[dict]) -> None:
    """Paths that use the openings: up the stairs from the street, and along the garden."""
    pairs = lambda r: [(round(r["p"][i], 1), round(r["p"][i + 1], 1)) for i in range(0, len(r["p"]), 2)]
    found = [p for r in roads if not r["c"] for p in [pairs(r)] if GONE & set(p)]
    if not found:
        return
    roads[:] = [r for r in roads if r["c"] or not GONE & set(pairs(r))]
    walk = next(r for r in roads if r["n"] == "Paseo del Malecón" and any(p == (-543.4, 150.1) for p in pairs(r)))
    street = [p for r in roads if r["c"] for p in pairs(r)]
    way = lambda *p, w=1.8: roads.append({"n": "", "w": w, "c": 0, "o": 0, "j": 0, "p": [round(v, 1) for q in p for v in q]})
    # The promenade ends at a wall, a little before the end of the map
    for r in roads:
        if not r["c"] and any(p < END and 230 < q < 252 for p, q in pairs(r)):
            r["p"] = [v for p, q in cut_off(pairs(r)) for v in (p, q)]
    for x in STAIRS:
        near = lambda list_: min(list_, key=lambda p: math.dist(p, at(x, 0, 0)))
        way(near(street), at(x, 0, -0.3), at(x, 0, 1.3), at(x, OPEN + RUN + 0.9, 1.3), at(x, OPEN + RUN + 0.9, DEEP + 1.2), near(pairs(walk)))
    way((-689.8, 197.9), (-669.9, 190.8), (-669.4, 180.5), (-662, 177.4))
    way((-772.7, 225.9), (-772, 229.6), w=2.4)
    # Around the beds of the small park, and beside the stairs of the car park
    way((-532.6, 21.4), (-536.4, 24.2), (-536.4, 38.9), w=1.5)
    way((-536.4, 24.2), (-544, 23.6), (-549.6, 26.4), (-551.2, 30.8), (-551, 38.9), w=2)
    way((-569.4, 33.9), (-565.9, 44.2), (-561.8, 39.2), (-551, 38.9), (-536.4, 38.9), (-522.4, 38.6), (-515, 41.2), (-507.6, 40.4), (-500.2, 36.7), w=1.8)
    way((-515, 41.2), (-519.6, 44), (-526, 45), (-534.4, 47.2), (-541, 47.3), (-556.6, 46.8), (-565.9, 44.2), w=1.8)


def ground(bounds, road) -> list[tuple[str, str, list[float] | None, object]]:
    """Kind, material, how its pattern lies (x, z, angle) and shape."""
    out: list[tuple[str, str, list[float] | None, object]] = []
    left = [bounds.difference(road)]

    def lay(material, shape, how=None, kind="pave"):
        part = shape.intersection(left[0])
        if part.area > 0.05:
            out.append((kind, material, how, part))
            left[0] = left[0].difference(shape)

    line = lambda p, w: LineString(flip(p)).buffer(w / 2, join_style="round", cap_style="flat")
    # The promenade: two grey bands across it every 16 metres, red borders, and pale slabs laid across the corner
    lay("under", BAYS)
    turn = math.atan2(-0.386, 0.922)
    axis = LineString(flip([(-469, 123.7), (-512.1, 137.9), (-543.4, 150.1), (-603.5, 174.4), (-663.3, 198.6), (-714.4, 216.1), (-745.3, 225.8), (-772, 229.6), (-867.6, 242.9)]))
    bands = []
    for i in range(24):
        for o in (0, 1.9):
            s = 14 + i * 16.4 + o
            if s + 0.7 < axis.length:
                p, q = axis.interpolate(s), axis.interpolate(s + 0.1)
                dx, dy = (q.x - p.x) * 10, (q.y - p.y) * 10
                bands.append(LineString([(p.x - dy * 9, p.y + dx * 9), (p.x + dy * 9, p.y - dx * 9)]).buffer(0.42, cap_style="flat"))
    first = LineString(flip([(-470.2, 115.0), (-467.6, 129.6)])).buffer(3.4, cap_style="square")
    lay("deckred", unary_union([first, LineString(flip(NORTH)).buffer(0.62), LineString(flip(SOUTH)).buffer(0.62)]).intersection(DECK), [-540, 150, turn])
    lay("deckgrey", unary_union(bands).intersection(DECK), [-540, 150, turn])
    lay("deck", DECK, [-540, 150, turn + math.pi / 4])
    # The terrace: slate in a net of white lines
    ax, az, bx, bz = -0.96, 0.278, 0.278, 0.96
    spot = lambda s, t: (-454.8 + ax * s + bx * t, 117.85 + az * s + bz * t)
    net = [LineString(flip([spot(s, -9), spot(s, 9)])) for s in (0.3, 3.5, 11, 14)] + [LineString(flip([spot(-1, t), spot(16, t)])) for t in (-6.9, -4.5, 4.5, 6.9)]
    lay("deckpale", unary_union([n.buffer(0.2) for n in net]).intersection(TERRACE), [-455, 118, math.atan2(az, ax)])
    lay("deckslate", TERRACE, [-455, 118, math.atan2(az, ax)])
    lay("slate", SQUARE, [-450, 100, 0.72])
    # The park above the car park
    lay("pit", unary_union([Polygon(flip(r)) for r in RAMPS]))
    lay("bed", unary_union(BEDS))
    lay("rosy", LineString(flip([(-512, 50.6), (-497, 48)])).buffer(3).intersection(PARK), [-505, 50, 0.1])
    lay("plano", PARK, [-540, 40, 0])
    # The garden
    c, s = math.cos(POOL_TURN), math.sin(POOL_TURN)
    lay("bed", Polygon(flip([(POOL[0] + c * u - s * v, POOL[1] + s * u + c * v) for u, v in ((-6, -6), (6, -6), (6, 6), (-6, 6))])))
    lay("marble", WIDE, [-660, 185, -0.37])
    loop = Polygon(flip([(-541.0, 120.5), (-545.3, 97.8), (-525.1, 94.0), (-520.8, 116.7)])).buffer(2.4, join_style="mitre")
    arch = Polygon(flip([(-632.0, 130.9), (-622.9, 129.2), (-624.8, 119.2), (-633.9, 120.9)])).buffer(1.4, join_style="mitre")
    lay("play", PLAY.intersection(GARDEN))
    lay("sand", PLACE.buffer(-2.2))
    lay("tiles", PLACE, [-735, 158, 0])
    lay("rosy", unary_union([loop, arch, *(line(p, w) for p, w in MAIN)]).intersection(GARDEN), [-560, 110, 0.183])
    lay("tiles", unary_union([line(p, 2.5) for p in SMALL]).intersection(GARDEN), [-700, 180, 0.3])
    kiosk = Polygon(flip([(-692, 120.6), (-689, 139), (-675, 136.9), (-678, 118.4)])).buffer(5)
    lay("", unary_union([Polygon(flip(p)) for p in LAWNS]).difference(unary_union([kiosk, PLAY.buffer(5)])).intersection(GARDEN), None, "park")
    lay("sand", GARDEN, [0, 0, 0.4])
    return out


# Trees that stood here before, east of x = -537: number in the list, x and z. Every tree in the city gets its kind and size from its number, so these keep theirs.
NUMBERS = [
    (33, -469.0, 89.5), (34, -504.4, 75.5), (37, -533.1, 79.4), (43, -489.5, 78.1), (44, -521.2, 82.6), (46, -513.6, 124.3), (53, -471.7, 82.1),
    (55, -498.3, 77.9), (59, -472.5, 76.5), (62, -512.4, 76.6), (63, -472.8, 100.7), (66, -529.4, 85.6), (88, -519.4, 93.4), (91, -519.8, 119.2),
    (2287, -498.8, 43.6), (2288, -503.3, 43.9), (2289, -509.2, 47.1), (2290, -508.5, 44.7), (2291, -511.6, 46.0), (2292, -514.3, 47.6), (2293, -527.0, 30.1),
    (2294, -536.2, 47.4), (2302, -498.6, 94.1), (2303, -501.9, 107.3), (2304, -507.8, 107.2), (2305, -513.2, 107.9),
]


def gather(trees: list[float]) -> None:
    """Trees on stones or where the promenade is wait in the middle of the pool; the game gives them a free place in the garden."""
    pairs = [p for p in zip(trees[::2], trees[1::2]) if p[0] < -537 or not OWN.contains(Point(p[0], -p[1]))]
    for n, x, z in NUMBERS:
        pairs.insert(n, (x, z))
    trees[:] = [v for x, z in pairs for v in ((x, z) if keep((x, -z)) else POOL)]


def keep(tree) -> bool:
    """Do mapped trees and the scattered ones stay? Not on stones, and not where the promenade is."""
    p = Point(tree)
    if not OWN.contains(p):
        return True
    if GARDEN.contains(p):
        walks = unary_union([LineString(flip(q)).buffer(w / 2 + 0.9) for q, w in MAIN] + [LineString(flip(q)).buffer(2.1) for q in SMALL])
        return not (walks.contains(p) or PLACE.contains(p) or PLAY.buffer(1).contains(p) or WIDE.buffer(1).contains(p) or DECK.buffer(2.2).contains(p) or p.distance(Point(POOL[0], -POOL[1])) < 9.5
                    or p.distance(Point(-628.6, -124.9)) < 7.5 or Polygon(flip([(-692, 120.6), (-689, 139), (-675, 136.9), (-678, 118.4)])).buffer(4).contains(p) or p.distance(Point(-458.1, -97.8)) < 5)
    return any(b.buffer(-0.3).contains(p) for b in BEDS) and not RING.contains(p)
