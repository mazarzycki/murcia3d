"""The ground of the Malecón: no overlaps, openings where the stairs are, nothing on the street, and the same lines as in the game."""
import re
import sys
from pathlib import Path

from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

sys.path.insert(0, str(Path(__file__).parents[1]))
import malecon  # noqa: E402
from malecon import BAYS, DECK, GARDEN, NORTH, NUMBERS, OPEN, OWN, PARK, RUN, SOUTH, SQUARE, STAIRS, TERRACE, at, flip, POOL, cut_off, footpaths, gather, ground, keep  # noqa: E402

GAME = (Path(__file__).parents[2] / "game/src/embankment.ts").read_text()


def test_pieces_fit_together():
    street = LineString(flip([(-440, 132), (-470, 134), (-520, 152.5), (-560, 167)])).buffer(2.5)
    pieces = [s for _, _, _, s in ground(box(-900, -300, -400, 0), street)]
    assert all(s.is_valid for s in pieces)
    assert abs(sum(s.area for s in pieces) - unary_union(pieces).area) < 0.05
    assert all(s.intersection(street).area < 1e-6 for s in pieces)
    assert unary_union(pieces).difference(OWN.buffer(0.11)).area < 0.05  # the landings reach 10 cm to the street


def test_raised_floor_stops_at_the_stairs():
    raised = unary_union([s for _, m, _, s in ground(box(-900, -300, -400, 0), Polygon()) if m.startswith("deck")])
    assert raised.intersection(BAYS).area < 0.05
    assert raised.symmetric_difference(unary_union([DECK, TERRACE]).difference(BAYS)).area < 1
    for x in STAIRS:
        assert not raised.contains(Point(flip([at(x, 0, 1.2)])[0])) and raised.contains(Point(flip([at(x, OPEN + RUN + 0.4, 1.2)])[0]))


def test_shapes():
    for shape in (DECK, TERRACE, SQUARE, GARDEN, PARK):
        assert shape.is_valid and shape.area > 100
    assert DECK.intersection(GARDEN).area < 1


def test_the_game_has_the_same_lines():
    for name, line in (("NORTH", NORTH), ("SOUTH", SOUTH)):
        text = re.search(rf"export const {name}: P2\[\] = \[(.*)\]\n", GAME)[1]
        assert [tuple(map(float, p.split(","))) for p in re.findall(r"\[([^\]]+)\]", text)] == [tuple(map(float, p)) for p in line]
    assert list(map(float, re.search(r"export const STAIRS = \[(.*)\]", GAME)[1].split(","))) == STAIRS


def test_footpaths_go_through_the_openings():
    walk = {"n": "Paseo del Malecón", "w": 2, "c": 0, "o": 0, "j": 0, "p": [-480, 124, -543.4, 150.1, -700, 210, -860, 242]}
    street = {"n": "", "w": 6, "c": 3, "o": 0, "j": 0, "p": [-470, 136, -560, 168, -700, 220, -860, 252]}
    old = {"n": "", "w": 2, "c": 0, "o": 0, "j": 0, "p": [-509.7, 145.0, -505, 150]}
    roads = [walk, street, old]
    footpaths(roads)
    assert old not in roads and walk in roads and street in roads
    rail = LineString([at(-541.4, OPEN + RUN, malecon.DEEP), at(-541.4, -OPEN, malecon.DEEP), at(-541.4, -OPEN, 0)])
    assert all(LineString(list(zip(r["p"][::2], r["p"][1::2]))).distance(rail) > 0.35 for r in roads if not r["c"] and r is not walk)
    elsewhere = [{"n": "", "w": 2, "c": 0, "o": 0, "j": 0, "p": [0, 0, 5, 5]}]
    footpaths(elsewhere)
    assert len(elsewhere) == 1


def test_trees_keep_off_the_promenade():
    assert not keep((-520, -141)) and keep((0, 0))


def test_trees_keep_their_numbers():
    others = [(float(n), 500.0) for n in range(7000)]
    trees = [v for p in others for v in p] + [-700, 215, -600, 110.5]
    gather(trees)
    pairs = list(zip(trees[::2], trees[1::2]))
    assert all(pairs[n] in ((x, z), POOL) for n, x, z in NUMBERS)
    assert [p for p in pairs if p in set(others)] == others
    assert pairs[-2] == POOL  # it stood on the promenade
    assert len(trees) == 2 * (7000 + len(NUMBERS) + 2)


def test_path_stops_at_the_last_wall():
    assert cut_off([(-860, 240), (-868, 241)]) == [(-860, 240), (-866.6, 240.8)]
    assert cut_off([(-800, 230), (-820, 232)]) == [(-800, 230), (-820, 232)]
