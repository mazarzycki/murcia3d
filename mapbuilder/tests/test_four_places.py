"""The ground of four places: valid shapes, no overlaps, and streets stay streets."""
import sys
from pathlib import Path

from shapely.geometry import LineString, box
from shapely.ops import unary_union

sys.path.insert(0, str(Path(__file__).parents[1]))
from four_places import DIG, JAIL, JUAN, MUSEUM, ground  # noqa: E402


def test_shapes_are_simple():
    assert all(p.is_valid and p.area > 250 for p in (DIG, JAIL, JUAN, MUSEUM))


def test_pieces_fit_together():
    street = LineString([(54, -36), (57, -44), (77, -85)]).buffer(1.65)
    pieces = ground(box(-600, -120, 460, 1100), street)
    shapes = [s for _, _, _, s in pieces]
    assert abs(sum(s.area for s in shapes) - unary_union(shapes).area) < 0.05
    assert all(s.intersection(street).area < 1e-6 for s in shapes)
    assert {m for _, m, _, _ in pieces} == {"edging", "slate", "dug", "clay", "granite", "ochre", "setts", "rubble"}
