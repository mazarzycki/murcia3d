import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "mapbuilder"))

from shapely.geometry import LineString  # noqa: E402
from shapely.ops import unary_union  # noqa: E402

import hospital  # noqa: E402


def test_three_decks_with_water_between_them():
    west, old, east = hospital.decks()
    for deck in (west, old, east):
        assert deck.is_valid
    assert 6 < west.distance(old) < 7 and 6 < old.distance(east) < 7
    assert abs(west.area - east.area) < 0.01
    # A road with two lanes, a pavement and the base of the arch fit on each of the new ones
    assert hospital.OUTER - hospital.INNER > hospital.ROAD + 2.4 + 3.6


def test_the_game_has_the_same_numbers():
    text = (ROOT / "game/src/hospital.ts").read_text()
    for x in (*hospital.MIDDLE, *hospital.ALONG, hospital.OLD, hospital.INNER, hospital.OUTER):
        assert re.search(rf"(?<![\d.]){re.escape(str(x))}(?![\d])", text), x


def test_the_path_by_the_river_goes_around_the_arches():
    far, near = hospital.spot(-21.5, -130), hospital.spot(-22, 140)
    other = {"n": "", "p": [0, 0, 5, 5]}
    roads = [other, {"n": "Murcia Río", "p": [*hospital.spot(-60, -150), *far, *near]}]
    hospital.river_path(roads)
    assert roads[0] is other and len(roads) == 3
    west, east = roads[1]["p"], roads[2]["p"]
    assert tuple(west[-2:]) == hospital.WEST and tuple(east[:2]) == hospital.EAST and tuple(east[-2:]) == near
    bases = unary_union(hospital.decks()).buffer(0.5)
    for p in (west, east):
        assert not LineString(list(zip(p[::2], (-z for z in p[1::2])))).intersects(bases)
