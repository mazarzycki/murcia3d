import sys
from pathlib import Path

import pytest
from shapely.geometry import LineString, Point, Polygon, box

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import build_city as bc


@pytest.fixture()
def city(tmp_path, monkeypatch):
    monkeypatch.setattr(bc, "RAW", tmp_path / "raw")
    monkeypatch.setattr(bc, "OUT", tmp_path / "city.json")
    bc.write_sample()
    return bc.build(sample=True)


def poly(rings):
    loops = [list(zip(r[::2], r[1::2])) for r in rings]
    return Polygon(loops[0], loops[1:])


def test_axes_are_metres_with_z_pointing_south():
    x, north = bc.to_local(bc.ORIGIN_LON, bc.ORIGIN_LAT + 0.001)
    assert abs(x) < 3 and 109 < north < 112
    east, _ = bc.to_local(bc.ORIGIN_LON + 0.001, bc.ORIGIN_LAT)
    assert 86 < east < 89


def test_surfaces_do_not_overlap_and_fill_the_map(city):
    a, b, c, d = city["bounds"]
    total = sum(poly(s["r"]).area for s in city["surfaces"])
    assert total == pytest.approx((c - a) * (d - b), rel=0.002)


def test_no_wedge_is_open_where_two_pieces_of_track_meet():
    first, second = LineString([(0, 0), (20, 0)]), LineString([(20, 0), (40, 1.4)])
    loose = bc.unary_union([line.buffer(1.75, cap_style="flat") for line in (first, second)])
    wedge = Point(20.03, -1.5)
    assert not loose.contains(wedge)
    bed = bc.tram_bed([first, second])
    assert bed.contains(wedge)
    assert bed.area - loose.area < 0.2  # nothing else grows
    # Two tracks side by side keep the ground between them.
    apart = bc.tram_bed([first, LineString([(0, 4), (20, 4)])])
    assert not apart.contains(Point(10, 2))


def test_small_pieces_at_tram_crossing_survive_tiling():
    # La Flota: a tile boundary cuts the tram bed and adjoining footpath.
    for kind, corners in [
        ("tram", [(332.05, 1002.93), (332.55, 1002.56), (331.77, 1002.56)]),
        ("path", [(333.08, 1002.24), (333.05, 1002.19), (332.05, 1002.93)]),
    ]:
        shape = Polygon(corners)
        parts = list(bc.ground_pieces(kind, shape))
        assert len(parts) == 1
        assert poly(parts[0]["r"]).area == pytest.approx(shape.area)
        assert parts[0]["k"] == kind


@pytest.mark.parametrize("length", [0.55, 6, 48, 230])
def test_mapped_footways_keep_a_passage_even_at_a_corner_or_under_a_long_roof(length):
    wall = box(0, -6, length, 6)
    path = LineString([(-5, 0), (length + 5, 0)])
    opening = bc.passage_opening(path.intersection(wall), 2.5, False)
    remaining = wall.difference(opening).simplify(0.15)
    assert remaining.distance(path) >= 0.7
    assert remaining.contains(Point(length / 2, 3))
    assert remaining.contains(Point(length / 2, -3))


def test_courtyards_stay_open(city):
    gml = bc.parse_catastro((bc.RAW / "catastro_0.gml").read_bytes())
    zero = sum(1 for _, floors in gml.values() if floors == 0)
    assert zero > 10 and len(city["buildings"]) <= len(gml) - zero


def test_spawn_is_on_a_road_and_outside_buildings(city):
    p = Point(city["spawn"][:2])
    assert any(poly(s["r"]).contains(p) for s in city["surfaces"] if s["k"] == "road")
    assert not any(poly(b["r"]).buffer(1).contains(p) for b in city["buildings"])


def test_falls_back_to_osm_buildings(tmp_path, monkeypatch, city):
    import json
    (bc.RAW / "catastro_0.gml").unlink()
    data = json.loads((bc.RAW / "osm.json").read_text())
    for i in range(60):
        lat, lon = bc.ORIGIN_LAT + (i // 10) * 3e-4, bc.ORIGIN_LON + (i % 10) * 3e-4
        pts = [(0, 0), (0, 1e-4), (1e-4, 1e-4), (1e-4, 0), (0, 0)]
        data["elements"].append({
            "type": "way", "id": 9 * 10**6 + i, "tags": {"building": "yes", "building:levels": "6"},
            "geometry": [{"lat": lat + a, "lon": lon + b} for a, b in pts]})
    (bc.RAW / "osm.json").write_text(json.dumps(data))
    result = bc.build()
    assert result["buildingSource"] == "osm"
    assert result["buildings"][0]["h"] == pytest.approx(19.6)


def test_bridges_cross_the_water_with_rails_on_both_sides(city):
    assert len(city["deck"]) == 3  # one per crossing street
    assert len(city["rails"]) == 6


def test_a_bridge_listed_as_a_building_does_not_block_the_way(monkeypatch, city):
    original = bc.parse_catastro
    deck = Polygon(list(zip(city["deck"][0][::2], [-z for z in city["deck"][0][1::2]])))
    monkeypatch.setattr(bc, "parse_catastro", lambda c: {**original(c), "bridge": (deck, 1)})
    built = bc.build(sample=True)
    assert len(built["buildings"]) == len(city["buildings"])


def test_streets_meet_at_shared_points(city):
    ends = {}
    for i, r in enumerate(city["roads"]):
        for x, z in zip(r["p"][::2], r["p"][1::2]):
            ends.setdefault((x, z), set()).add(i)
    assert any(len(v) > 1 for v in ends.values())


def test_start_direction_uses_the_compass():
    # east on the compass must face +x, which is heading pi/2 in the game
    assert bc.spawn(None, [], (0, 0, 90))[2] == pytest.approx(1.571, abs=0.001)


def test_a_bridge_mapped_too_short_still_reaches_the_bank(city):
    import json
    data = json.loads((bc.RAW / "osm.json").read_text())
    full = len(city["rails"])
    for el in data["elements"]:
        if el.get("tags", {}).get("bridge"):  # cut the bridge 1 m inside the south bank
            a, b = el["geometry"]
            f = 1 - 21 / 120
            el["geometry"][1] = {k: a[k] + (b[k] - a[k]) * f for k in ("lat", "lon")}
    (bc.RAW / "osm.json").write_text(json.dumps(data))
    assert len(bc.build(sample=True)["rails"]) >= full  # build() itself fails if a rail blocks a street


def test_every_wall_is_described_and_shared_walls_are_hidden(city):
    for b in city["buildings"]:
        assert len(b["e"]) == sum(len(r) // 2 for r in b["r"])
    walls = [e for b in city["buildings"] for e in b["e"]]
    assert sum(e > 0 for e in walls) > 500 and sum(e == -1 for e in walls) > 500


def test_a_wall_behind_a_shorter_neighbour_has_no_hole():
    house, shed, low = box(0, 0, 30, 10), box(3, -4, 20, 0), box(20, -4, 30, 0)  # 3 m stay free, then two houses of different height
    parts = [{"h": h, "s": 1, "r": bc.rings(p)} for p, h in ((house, 20), (shed, 7), (low, 4))]
    bc.describe_walls(parts, [house, shed, low], [])
    assert sorted(parts[0]["e"]) == [0, 0, 0, 4]
    wall, start, end, low_end = parts[0]["g"]
    assert parts[0]["e"][wall] == 4 and round(end - start, 1) == 3.3 and low_end == 0


def test_one_way_values():
    assert [bc.one_way(t) for t in ({}, {"oneway": "yes"}, {"oneway": "-1"}, {"junction": "roundabout"})] == [0, 1, -1, 1]


def test_street_details_are_exported(city):
    assert len(city["street"]["signals"]) == 1 and len(city["street"]["taxis"]) == 1 and len(city["police"]) == 2


def test_streets_continue_beyond_the_map(city):
    outer = city["outer"]
    a, b, c, d = city["bounds"]
    assert outer["bounds"][0] == pytest.approx(a - bc.MARGIN, abs=1) and len(outer["roads"]) > 10
    for road in outer["roads"]:  # each one starts or passes outside
        assert any(x < a + 1 or x > c - 1 or z < b + 1 or z > d - 1 for x, z in zip(road["p"][::2], road["p"][1::2]))


def test_car_parks_listed_as_buildings_are_left_out():
    lot, hall = box(-1800, 6000, -1700, 6200), box(-1950, 6000, -1850, 6200)
    known = [(hall, {"building": "retail"})]
    assert bc.is_ground(box(-1790, 6010, -1750, 6060), [lot], known)  # a row of parking places
    assert bc.is_ground(box(-1650, 6000, -1645, 6200), [], known)  # a long strip of paving
    assert not bc.is_ground(hall, [lot], known)
    assert not bc.is_ground(box(-1650, 6000, -1600, 6060), [], known)  # a hall nobody has mapped
    assert not bc.is_ground(box(0, 100, 40, 150), [box(0, 100, 40, 150)], [])  # in the city the registry is right


def test_the_west_takes_houses_from_openstreetmap_where_the_registry_ends():
    flats, mapped, known, orchard = box(-1130, 160, -1100, 200), box(-1200, 160, -1170, 200), box(-1090, 160, -1060, 200), box(-1400, 100, -1385, 110)
    houses = {owner: height for owner, _, height in bc.west_houses(
        [(flats, {"building": "yes"}), (mapped, {"building": "yes", "building:levels": "2"}), (known, {"building": "yes"}),
         (orchard, {"building": "yes"}), (box(-600, 0, -560, 40), {"building": "yes"})], [known])}
    assert len(houses) == 3  # not the one the registry has, and not one in the old town
    assert houses["osm--1185-180"] == pytest.approx(2 * 3.1 + 1) and houses["osm--1115-180"] >= 5 * 3.1
    assert min(houses.values()) == pytest.approx(2 * 3.1 + 1)


def test_the_western_edge_stays_beside_the_ring_road():
    area = Polygon(bc.AREA)
    assert area.is_valid
    for x, z in [(-888, -306), (-1050, -500), (-594, -337), (-575, -219), (-800, 150), (-1150, -150)]:  # Museo Salzillo, Jardín de la Seda, Casa Díaz Cassou, San Nicolás, Malecón, flats beside the motorway
        assert area.contains(Point(x, -z)), (x, z)
    for x, z in [(-1035, 95), (-1146, -97), (-790, 486), (-906, 308)]:  # points of the MU-33
        assert not area.contains(Point(x, -z)), (x, z)


def test_a_bus_station_does_not_become_a_row_of_bus_stops():
    bays = [[-960 + 6 * i, -200] for i in range(12)]
    alone = [[0, 0], [10, 4], [300, 50]]
    assert bc.without_bays(alone + bays) == alone
