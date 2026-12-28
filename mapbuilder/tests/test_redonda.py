"""The ground of Plaza Circular: valid shapes that fit together, and lawns that leave the ways into the square open."""
import sys
from pathlib import Path

from shapely.geometry import LineString, Point, box
from shapely.ops import unary_union

sys.path.insert(0, str(Path(__file__).parents[1]))
from redonda import CX, CZ, LAWNS, ground, shape  # noqa: E402

TRACK = Point(CX, -CZ).buffer(67).difference(Point(CX, -CZ).buffer(60)).intersection(box(CX - 80, -CZ - 80, CX + 80, -CZ - 10))
ROAD = Point(CX, -CZ).buffer(79).difference(Point(CX, -CZ).buffer(68))


def test_lawns_are_simple_and_apart():
    shapes = [shape(p) for p in LAWNS.values()]
    assert all(p.is_valid and p.area > 60 for p in shapes)
    assert abs(sum(p.area for p in shapes) - unary_union(shapes).area) < 0.01


def test_pieces_fit_together():
    house = box(CX + 85, -CZ, CX + 110, -CZ + 30)
    pieces = ground(box(-600, 500, 200, 1200), ROAD, [house], Point(CX, -CZ - 100).buffer(5), TRACK)
    shapes = [s for _, _, _, s in pieces]
    assert abs(sum(s.area for s in shapes) - unary_union(shapes).area) < 0.1
    assert all(s.intersection(ROAD).area < 0.2 and s.intersection(house).area < 0.2 for s in shapes)
    assert {k for k, _, _, _ in pieces} == {"pave", "park", "tram"}


def test_four_ways_in():
    lawns = unary_union([shape(p) for p in LAWNS.values()])
    for line in ([(-3, -28), (-8.4, -57.5)], [(28, 0), (57, 0)], [(6, 28), (9, 57)], [(-24, 11), (-56, 13)]):
        way = LineString([(CX + x, -(CZ + z)) for x, z in line]).buffer(1.2)
        assert way.intersection(lawns).area < 0.01, line
