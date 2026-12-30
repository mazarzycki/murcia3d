"""Check a built Murcia game locally. No player saves, analytics or sound."""
import argparse
import base64
from io import BytesIO
from collections import Counter
from datetime import datetime, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from threading import Thread

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def visit(browser, directory, action):
    if not (directory / "index.html").is_file():
        raise FileNotFoundError(f"Build the game first: {directory}")
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(directory))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}/"
        page = browser.new_page(viewport={"width": 480, "height": 320}, locale="en-GB", timezone_id="Europe/Madrid")
        try:
            page.set_default_timeout(300_000)
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            modules = {url + "__qa/" + p.name: p for p in (ROOT / "game/qa").glob("*.mjs")}

            def intercept(route):
                target = route.request.url
                if target in modules:
                    route.fulfill(path=modules[target], content_type="text/javascript")
                elif target.startswith(url):
                    route.continue_()
                else:
                    route.fulfill(body="", content_type="text/javascript")

            page.route("**/*", intercept)
            page.clock.set_fixed_time(datetime(2026, 6, 1, 10, 30, tzinfo=timezone.utc))
            page.add_init_script("""{
                let seed = 115;
                Math.random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
                localStorage.setItem('murcia-open-world-sound', 'off');
                localStorage.setItem('murcia-open-world-quality', 'low');
            }""")
            page.goto(url + "?manual", wait_until="commit")
            page.wait_for_function("window.game || document.querySelector('#note')?.textContent.includes('could not start')")
            if not page.evaluate("window.game && !game.city.sample && game.quality === 'low'"):
                raise RuntimeError("Need a real city build on Low: " + page.locator("#note").text_content())
            result = action(page)
            if errors or page.evaluate("game.renderer.getContext().isContextLost()"):
                raise RuntimeError(errors or "Lost WebGL context")
            return result
        finally:
            page.context.close()
            server.shutdown()


# A fixed route through the centre, river, avenues, northern districts and Monteagudo.
VIEWS = "Z6 j0 k2 Za T0 M0 M2 R2 Z2 X6 H2 B0 W2 e0 X0 S2 A0 A2 E2 q0 c6 d2 b0 H8 K0 B6 H10 B14 B17 B15".split()


def capture(page, directory):
    directory.mkdir(parents=True, exist_ok=True)
    views = json.loads((ROOT / "tools/views.json").read_text())
    page.evaluate("""async () => {
        await new Promise(requestAnimationFrame);
        await document.fonts.ready;
        game.wallet.p.look.skin = 1;
        game.play();
        game.input.read = () => {};
    }""")
    for n, key in enumerate(VIEWS, 1):
        data = page.evaluate("async pose => (await import('/__qa/views.mjs')).picture(game, pose)", views[key])
        image = Image.open(BytesIO(base64.b64decode(data))).convert("RGB")
        if max(ImageStat.Stat(image).stddev) < 2:
            raise RuntimeError(f"Empty frame at {key}")
        image.save(directory / f"{key}.png")
        if n % 5 == 0:
            print(f"{directory.name}: {n}/{len(VIEWS)} views", flush=True)


def difference(before, after):
    if before.size != after.size:
        raise ValueError(f"Different image sizes: {before.size} and {after.size}")
    r, g, b = ImageChops.difference(before, after).split()
    mask = ImageChops.lighter(r, ImageChops.lighter(g, b)).point(lambda p: 255 if p > 32 else 0)
    fraction = mask.histogram()[255] / (mask.width * mask.height)
    highlight = Image.blend(after, Image.new("RGB", after.size), 0.65)
    highlight.paste((255, 66, 42), mask=mask)
    return fraction, highlight


def compare(directory):
    dest = directory / "diff"
    dest.mkdir(exist_ok=True)
    views = json.loads((ROOT / "tools/views.json").read_text())
    changes = []
    for key in VIEWS:
        with Image.open(directory / "before" / f"{key}.png") as old, Image.open(directory / "after" / f"{key}.png") as new:
            fraction, highlight = difference(old, new)
        highlight.save(dest / f"{key}.png")
        changes.append(dict(view=key, pose=views[key], percent=round(100*fraction, 3), changed=fraction >= 0.01))
    return changes


def inspect_build(browser, directory, photos=None, *, reference=False):
    def inspect(page):
        if photos:
            capture(page, photos)
        # A release before the manual hooks existed can still supply all 30 views.
        if reference and not page.evaluate("!!game.audit"):
            return None
        result = page.evaluate("async () => (await import('/__qa/scan.mjs')).scan(game)")
        print("Checked:", result["counts"], flush=True)
        print("For review:", dict(Counter(f["kind"] for f in result["findings"])), flush=True)
        return result
    return visit(browser, directory, inspect)


def classify(result, previous):
    # Compare the same metre, kind and detail as the browser's de-duplication, not the
    # name of the nearest street (which can change independently of the geometry).
    def key(f):
        return f["kind"], f["detail"], round(f["x"]), round(f["z"])

    old = {key(f): f for f in previous["findings"]} if previous else {}
    result["baseline"] = previous is not None
    for f in result["findings"]:
        f["status"] = "existing" if old.pop(key(f), None) else "new" if previous else "uncompared"
    result["cleared"] = list(old.values())
    # Keep a row when the last warning of a kind disappears.
    before = Counter(f["kind"] for f in previous["findings"]) if previous else Counter()
    now = Counter(f["kind"] for f in result["findings"])
    new = Counter(f["kind"] for f in result["findings"] if f["status"] == "new")
    result["checks"] = [
        dict(kind=k, before=before[k] if previous else None, now=now[k], new=new[k] if previous else None)
        for k in sorted(before.keys() | now.keys())
    ]

    def order(f):
        kind = f["kind"]
        group = (3 if "detour" in kind else 2 if kind.startswith("prop on") or kind == "obscured sign"
                 else 1 if kind in ("blocked", "front offset") else 0)
        return f["status"] != "new", group, f["x"]**2 + f["z"]**2

    result["findings"].sort(key=order)


def summary(result):
    c = result["counts"]
    links = sum(c[k] for k in ("along", "corner", "cross"))
    rows = ["## Murcia · glitch check", "",
            f"{links:,} pedestrian links · {c['doors']} entrances · {c['paved areas']:,} paved areas · "
            f"{c['floor probes']:,} floor probes · {c['fronts']:,} front segments.",
            f"{c['hill probes'] + c['quay probes']:,} hill and quay probes · {c['props']:,} objects · "
            f"{c['sign views']:,}/{c['shops']:,} signs with a clear viewpoint.",
            "", "Both deliberately removed wall checks passed. Findings are **review candidates**, not confirmed bugs."]
    if result["views"]:
        changed = [v for v in result["views"] if v["changed"]]
        rows += ["", f"**{len(changed)}/{len(result['views'])} views changed** (at least 1% of pixels)."]
        rows += [f"- {v['view']}: {v['percent']}%" for v in changed]
    new = sum(c["new"] or 0 for c in result["checks"])
    rows += ["", (f"{new:,} new candidates; {len(result['cleared']):,} no longer flagged."
                  if result["baseline"] else "No comparable geometry baseline; existing issues are not labelled new."),
             "", "| Check | Before | Now | New |", "|---|---:|---:|---:|"]
    for check in result["checks"]:
        values = ["—" if check[k] is None else f"{check[k]:,}" for k in ("before", "now", "new")]
        rows.append("| " + " | ".join([check["kind"], *values]) + " |")
    pictures = " and before/after images" if result["views"] else ""
    rows += ["", "A detour means the walker **could** get through. Open **report.html** in the extracted "
             f"**murcia-glitches** artifact for street names and coordinates{pictures}."]
    return "\n".join(rows) + "\n"


def write_report(directory, result, previous, views):
    classify(result, previous)
    result["views"] = views
    data = json.dumps(result, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    (directory / "report.json").write_text(data + "\n", encoding="utf-8")
    (directory / "report.md").write_text(summary(result), encoding="utf-8")
    template = (ROOT / "tools/glitch-report.html").read_text(encoding="utf-8")
    (directory / "report.html").write_text(template.replace("__RESULTS__", data.replace("<", "\\u003c")), encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", nargs="?", type=Path, default=Path("game/dist"))
    parser.add_argument("--out", type=Path, default=Path(".work/glitches"))
    parser.add_argument("--before", type=Path, help="Compare fixed views and, when supported, findings with this build")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    previous = None
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--mute-audio", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        try:
            if args.before:
                previous = inspect_build(browser, args.before, args.out / "before", reference=True)
            result = inspect_build(browser, args.directory, args.out / "after" if args.before else None)
        finally:
            browser.close()
    views = compare(args.out) if args.before else []
    write_report(args.out, result, previous, views)
    print(summary(result))
    print("Report:", args.out / "report.html")


if __name__ == "__main__":
    main()
