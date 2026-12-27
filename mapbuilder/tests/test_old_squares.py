"""The ground of four small places: valid shapes, no overlaps, and paved streets only on Plaza de Santa Catalina."""
import sys
from pathlib import Path

from shapely.geometry import LineString, box
from shapely.ops import unary_union

sys.path.insert(0, str(Path(__file__).parents[1]))
from old_squares import AVENUE, CATALINA, EULALIA, FORECOURT, PLOT, YARD, ground  # noqa: E402


def test_shapes_are_simple():
    assert all(p.is_valid and p.area > 60 for p in (AVENUE, CATALINA, EULALIA, FORECOURT, PLOT, YARD))


def test_pieces_fit_together():
    street = LineString([(-364.3, 123.5), (-379.4, 137.7), (-383.4, 142.5)]).buffer(2.25)
    pieces = ground(box(-600, -100, 3000, 5000), street)
    shapes = [s for _, _, _, s in pieces]
    assert abs(sum(s.area for s in shapes) - unary_union(shapes).area) < 0.05
    assert [k for k, _, _, s in pieces if s.intersection(street).area > 1e-6] == ["road"]
