"""The ground around the market: no overlaps, a real hole above the pit, and nothing on the street."""
import sys
from pathlib import Path

from shapely.geometry import LineString, box
from shapely.ops import unary_union

sys.path.insert(0, str(Path(__file__).parents[1]))
from plano import PARKING, PIT, ground  # noqa: E402


def test_pieces_fit_together():
    street = LineString([(-460, -48), (-447, -32.5), (-447.5, -24.6)]).buffer(2.75)
    pieces = ground(box(-600, -100, -300, 80), street)
    assert [m for _, m, _, _ in pieces].count("pit") == 1
    shapes = [s for _, _, _, s in pieces]
    assert abs(sum(s.area for s in shapes) - unary_union(shapes).area) < 0.01
    assert all(s.intersection(street).area < 1e-6 for s in shapes)
    assert next(s for _, m, _, s in pieces if m == "pit").symmetric_difference(PIT).area < 0.01


def test_pit_and_car_park_are_simple_shapes():
    assert PIT.is_valid and PARKING.is_valid
    assert 330 < PIT.area < 480
    assert not PIT.intersects(PARKING)
