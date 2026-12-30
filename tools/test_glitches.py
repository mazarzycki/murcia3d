import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image

from glitches import ROOT, VIEWS, classify, compare, difference, write_report


class Views(unittest.TestCase):
    def test_fixed_views(self):
        self.assertEqual(len(VIEWS), 30)
        self.assertEqual(len(set(VIEWS)), 30)
        positions = json.loads((ROOT / "tools/views.json").read_text())
        self.assertEqual(len({tuple(positions[name]) for name in VIEWS}), 30)

    def test_highlight_changed_pixels_but_not_minor_noise(self):
        before = Image.new("RGB", (10, 10), (40, 50, 60))
        after = Image.new("RGB", (10, 10), (40, 50, 61))
        self.assertEqual(difference(before, after)[0], 0)
        after.paste((40, 200, 60), (0, 0, 3, 5))
        fraction, diff = difference(before, after)
        self.assertEqual(fraction, 0.15)
        self.assertEqual(diff.getpixel((1, 1)), (255, 66, 42))
        with self.assertRaises(ValueError):
            difference(before, after.resize((5, 5)))

    def test_one_changed_view_and_a_smaller_difference(self):
        with TemporaryDirectory() as tmp:
            out = Path(tmp)
            for side in ("before", "after"):
                (out / side).mkdir()
                for n, key in enumerate(VIEWS):
                    image = Image.new("RGB", (20, 20))
                    if side == "after" and n < 2:
                        image.paste("red", (0, 0, 2, 2 - n))
                    image.save(out / side / f"{key}.png")
            changes = compare(out)
            self.assertEqual([v["view"] for v in changes if v["changed"]], [VIEWS[0]])
            self.assertEqual(changes[1]["percent"], 0.5)
            self.assertEqual(len(list((out / "diff").glob("*.png"))), 30)


class Reports(unittest.TestCase):
    def test_compare_without_relabelling_the_whole_city(self):
        wall = dict(kind="invisible wall", detail="door", x=-7.2, z=2.1, street="Old")
        new = dict(wall, x=10)
        before = {"findings": [wall, dict(wall, kind="blocked")]}
        after = {"findings": [dict(wall, street="New"), new]}
        classify(after, before)
        self.assertEqual([f["status"] for f in after["findings"]], ["new", "existing"])
        self.assertEqual([f["kind"] for f in after["cleared"]], ["blocked"])
        self.assertEqual(after["checks"], [
            {"kind": "blocked", "before": 1, "now": 0, "new": 0},
            {"kind": "invisible wall", "before": 1, "now": 2, "new": 1},
        ])

    def test_first_scan_and_escaped_labels(self):
        bad = "</script><script>alert(1)</script>"
        item = dict(kind="detour", detail=bad, x=1, z=5, street="Murcia")
        counts = dict.fromkeys("along corner cross doors fronts shops props".split(), 1)
        counts.update(dict.fromkeys(["paved areas", "floor probes", "hill probes", "quay probes", "sign views"], 1))
        with TemporaryDirectory() as tmp:
            out = Path(tmp)
            write_report(out, {"findings": [item], "counts": counts}, None, [])
            self.assertNotIn(bad, (out / "report.html").read_text())
            self.assertIn("No comparable", (out / "report.md").read_text())
            self.assertNotIn("before/after images", (out / "report.md").read_text())
            self.assertEqual(json.loads((out / "report.json").read_text())["findings"][0]["status"], "uncompared")
            write_report(out, {"findings": [], "counts": counts}, {"findings": [item]}, [])
            self.assertIn("| detour | 1 | 0 | 0 |", (out / "report.md").read_text())


if __name__ == "__main__":
    unittest.main()
