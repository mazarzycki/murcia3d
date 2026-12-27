"""The ground of Plaza de las Flores: no overlaps, nothing on the street, and the empty plot stays inside its corner."""
import sys
from pathlib import Path

from shapely.geometry import LineString, box
from shapely.ops import unary_union

sys.path.insert(0, str(Path(__file__).parents[1]))
from flores import FOUNTAIN, PLOT, SQUARE, TERRACE, ground  # noqa: E402


def test_pieces_fit_together():
    street = LineString([(-391.6, 20.3), (-420.5, 38.3), (-452.4, 54.5)]).buffer(1.6)
    pieces = ground(box(-600, -100, -300, 160), street)
    assert {m for _, m, _, _ in pieces} == {"soil", "clay", "granite"}
    shapes = [s for _, _, _, s in pieces]
    assert abs(sum(s.area for s in shapes) - unary_union(shapes).area) < 0.01
    assert all(s.intersection(street).area < 1e-6 for s in shapes)


def test_corners_are_simple_shapes():
    assert SQUARE.is_valid and PLOT.is_valid and TERRACE.is_valid
    assert SQUARE.contains(FOUNTAIN) and 60 < PLOT.area < 160
