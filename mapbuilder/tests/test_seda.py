"""The ground of the Jardín de la Seda: no overlaps, floors where bridges are, no river left, and the same lines as in the game."""
import re
import sys
from pathlib import Path

import pytest
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

sys.path.insert(0, str(Path(__file__).parents[1]))
from seda import CAFE, EDGE, HALL, HEDGES, POND, SEDA, TERRACE, flip, ground, last, seat  # noqa: E402

SOURCE = Path(__file__).parents[2] / "game/src"
PATH = [{"c": 0, "p": [-980.9, -531.1, -971.0, -564.6]}, {"c": 0, "p": [-1078.9, -445.3, -1085.7, -464.5]}, {"c": 1, "p": [-1240, -500, -900, -500]}]


def points(text):
    return [(float(x), float(z)) for x, z in re.findall(r"\[(-?[\d.]+), (-?[\d.]+)\]", text)]


def test_pieces_fit_together():
    street = LineString(flip([(-1240, -520), (-1160, -500)])).buffer(2.5)
    pieces = [s for kind, _, _, s in ground(box(-1400, 300, -800, 700), street, PATH) if kind != "water"]
    assert all(s.is_valid for s in pieces)
    whole = unary_union(pieces)
    assert abs(sum(s.area for s in pieces) - whole.area) < 0.05
    assert whole.symmetric_difference(SEDA.difference(street)).area < 0.1


def test_bridges_and_terrace_have_a_floor_and_the_rest_of_the_lake_has_none():
    kinds = {m: s for kind, m, _, s in ground(box(-1400, 300, -800, 700), Polygon(), PATH) if m in ("pit", "pond")}
    assert kinds["pond"].equals(POND) and POND.is_valid and not POND.interiors
    for x, z in ((-975.8, -548.4), (-1180, -453), (-1192, -447)):
        assert not kinds["pit"].contains(Point(x, -z)), (x, z)
    for x, z in ((-962, -545), (-1175, -470), (-1100, -456.8)):
        assert kinds["pit"].contains(Point(x, -z)), (x, z)
    assert SEDA.contains(POND) and HALL.distance(POND) > 3 and TERRACE.touches(CAFE) or TERRACE.distance(CAFE) < 0.6


def test_the_lakes_are_no_river():
    lake, segura = [-1180, -470, -1170, -470, -1170, -460], [-1000, 300, 0, 300, 0, 340]
    city = {"river": [lake, segura], "deck": [lake], "rails": [segura]}
    last(city)
    assert city == {"river": [segura], "deck": [], "rails": [segura]}


@pytest.mark.parametrize("name, ours, file, start", [("SHORE", list(POND.exterior.coords)[:-1], "seda.ts", "SHORE: P2[] = ["), ("SEDA", flip(EDGE), "places.ts", "SEDA: P2[] = [")])
def test_the_game_has_the_same_lines(name, ours, file, start):
    text = (SOURCE / file).read_text()
    line = text[text.index(start) + len(start) - 1:].split("\n")[0]
    assert points(line) == [(round(x, 1), round(-y, 1)) for x, y in ours]


def test_places_in_the_hall():
    assert seat(0, 0) == (-1104.9, -509.9)
    assert all(HALL.contains(Point(flip([seat(c, t)])[0])) for c, t in ((-9, 14), (9, 36), (-16, 6), (17, 26)))
    assert all(SEDA.contains(Point(x, -z)) for x, z, _ in HEDGES)
