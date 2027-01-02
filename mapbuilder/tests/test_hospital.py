import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "mapbuilder"))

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
