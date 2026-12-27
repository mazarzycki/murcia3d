"""The real ground of Jardín de Floridablanca: slabs, sand, flower beds and the playground.

The lines of the paths come from OpenStreetMap, how wide they are from official aerial photographs (PNOA, 2009 to 2024), and what
they are made of from photographs on Wikimedia Commons. Points are written as x (east) and z (south), like in the game.
"""
from __future__ import annotations

from shapely.affinity import rotate
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union


def flip(points):
    return [(x, -z) for x, z in points]


GARDEN = Polygon(flip([(-161.7, 271.2), (-164.3, 271.1), (-176, 274.9), (-179.5, 276.1), (-184.8, 279.6), (-187, 283.8), (-187, 284.7), (-165.4, 346), (-139.7, 419.5),
                       (-136.2, 440.7), (-134.5, 440.2), (-130, 439.1), (-129.4, 441.1), (-124.7, 455), (-121.1, 457.6), (-83.1, 456.4), (-79.9, 455.5), (-60.1, 446.9),
                       (-58.1, 445.9), (-47.9, 440.6), (-45.2, 432.8), (-62.2, 409.2), (-120.9, 327.8)]))
FOUNTAIN, POND, STAND = Point(-90.3, -435.2), Point(-109.6, -376.6), Point(-82.3, -414.6)

# The two long walks, from the old gate in the north to the fountain and to the church
MAIN = [(-154.5, 322.5), (-141.9, 339.4), (-135.6, 351), (-119.3, 381.4), (-105.3, 407.6), (-93.7, 429.3)]
WEST = [(-151.6, 326), (-150, 336.2), (-142.2, 388.1), (-137.1, 422.9), (-134.5, 441)]
SLABS = [(MAIN, 4.6), (WEST, 4), ([(-183.4, 279.3), (-179.1, 281.6), (-175.5, 286.1), (-154.5, 319)], 4.2), ([(-176, 274.6), (-176.4, 276.9), (-179.1, 281.6)], 2.6),
         ([(-135, 441.6), (-129.4, 441.1), (-116.2, 438.8), (-97.4, 435.6)], 4), ([(-62, 409), (-70.4, 415.6), (-86, 428)], 4), ([(-57.6, 446.4), (-77.2, 441.3), (-86, 438)], 5.2),
         ([(-165.8, 346.2), (-163, 344.5), (-158.7, 338.6), (-156.1, 333.3), (-152.8, 330.9)], 2.6), ([(-120.5, 327.6), (-125.9, 330.8), (-133.3, 337.8), (-136.9, 339), (-141.9, 339.4)], 2.6),
         ([(-142.2, 388.1), (-154.5, 374.8), (-150.2, 365.8), (-159.7, 356.9), (-150, 336.2)], 2), ([(-114.1, 378.9), (-119.3, 381.4)], 2), ([(-104.9, 374.6), (-99.2, 371.6)], 2), ([(-68, 413), (-62, 445)], 5)]
SAND = [([(-150, 319.7), (-142.1, 319.7), (-136.2, 321.1), (-132.1, 323.7), (-128.9, 326.9), (-125.9, 330.8), (-99.2, 371.6), (-88.5, 388), (-70.4, 415.6)], 3.4),
        ([(-137.1, 422.9), (-128.8, 421.5), (-125.1, 418.6), (-120.5, 409.7)], 2), ([(-133.3, 337.8), (-127.8, 345.2), (-122.1, 351.5), (-119, 358.6), (-116.7, 365.4), (-112.3, 370.3)], 1.9),
        ([(-135.6, 351), (-139.3, 353.5), (-140.2, 356.2), (-137.3, 371.2), (-130.7, 386.1), (-127.2, 399.4), (-126.4, 404.6), (-123.4, 408.6), (-118.8, 410), (-113.8, 409.7), (-105.3, 407.6)], 1.9),
        ([(-106.6, 380.7), (-101.7, 386.3), (-96.7, 390), (-92.6, 390.6), (-88.5, 388)], 1.9), ([(-116.2, 438.8), (-114.4, 444.3), (-107.9, 450.7), (-92.9, 453.3), (-87.2, 453), (-81.7, 451.4), (-79.5, 448.7), (-77.2, 441.3)], 1.9)]
YARDS = [Polygon(flip([(-99, 409), (-88.5, 389), (-68.5, 403.5), (-66, 411), (-88, 427), (-97, 424), (-104, 411)])), Polygon(flip([(-135.8, 424), (-119, 423.5), (-119, 431), (-134.8, 433)]))]
PLAY = Polygon(flip([(-117.5, 424.5), (-102, 421.5), (-98.5, 429), (-101, 432), (-116.5, 434.8)]))
ROSES = [Polygon(flip([(-82.6, 429.2), (-76, 424.2), (-70, 430.5), (-71.2, 437.2), (-79.6, 436.3)])),
         Polygon(flip([(-114.3, 442.3), (-115.2, 440.7), (-99.5, 438.6), (-96.6, 442.7), (-93.2, 444.2), (-85.7, 444), (-83.6, 442.6), (-79, 443.7), (-80.7, 449), (-87, 451.6), (-92.4, 451.8), (-103.3, 449.7), (-107.7, 448.5), (-110.2, 444.8)]))]


def strip(points, wide, ends="round"):
    return LineString(flip(points)).buffer(wide / 2, cap_style=ends, join_style="round", quad_segs=6)


def ground(bounds, solid, road) -> list[tuple[str, str, list[float] | None, object]]:
    """Kind, material, how its pattern lies (x, z, angle) and shape. Together they fill the garden, without overlaps."""
    inside = GARDEN.intersection(bounds).difference(road).difference(unary_union([s for s in solid if s.intersects(GARDEN)] or [Polygon()]))
    out: list[tuple[str, str, list[float] | None, object]] = []
    left = [inside]

    def lay(material, shape, lie=None):
        part = shape.intersection(left[0])
        if part.area > 0.02:
            out.append(("pave", material, lie, part))
            left[0] = left[0].difference(shape)

    oval = rotate(Point(-152, -325.5).buffer(1, 24), 0)
    oval = Polygon([(-152 + (x + 152) * 8.4, -325.5 + (y + 325.5) * 6.6) for x, y in oval.exterior.coords])
    water = unary_union([FOUNTAIN.buffer(5.6, 24), POND.buffer(4, 24)])
    lay("under", water)
    roses = unary_union(ROSES).difference(FOUNTAIN.buffer(7.4, 24))
    slabs = unary_union([oval, FOUNTAIN.buffer(9, 24), POND.buffer(6, 24)] + [strip(p, w) for p, w in SLABS]).difference(ROSES[0])
    play = PLAY.difference(slabs.buffer(0.3))
    sand = unary_union([strip(MAIN, 8.2, "flat"), strip([(-175.5, 286.1), (-154.5, 319)], 8.2, "flat")] + [strip(p, w) for p, w in SAND] + YARDS).difference(unary_union([slabs, play, ROSES[0]]))
    walks = unary_union([slabs, sand, play])
    lay("bed", roses.difference(slabs))
    lay("walk", slabs, [-119.3, 381.4, 1.08])
    lay("rubber", play)
    lay("sand", sand)
    lay("edging", walks.buffer(0.14, join_style="mitre").difference(walks))
    lay("bed", inside)
    out.append(("pave", "under", None, inside.buffer(0.02)))
    return out
