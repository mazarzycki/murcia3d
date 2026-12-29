"""Measure a fresh launch at phone resolution in Chromium, not an iPhone memory limit.

Run after a real build: python3 tools/memory.py [game/dist] [--quality low] [--travel]
Linux RSS is for this browser's renderer (including its worker), not the separate GPU process.
"""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def memory(browser_cdp, page_cdp):
    # VmHWM catches peaks even when JavaScript blocks the page during loading.
    rows = []
    for process in browser_cdp.send("SystemInfo.getProcessInfo")["processInfo"]:
        if process["type"] != "renderer":
            continue
        try:
            lines = Path(f"/proc/{process['id']}/status").read_text().splitlines()
        except FileNotFoundError:
            continue
        sizes = {k: round(int(n) / 1024) for k, n, _ in
                 (line.split() for line in lines if line.startswith(("VmRSS:", "VmHWM:")))}
        rows.append((sizes["VmRSS:"], sizes["VmHWM:"]))
    rss, peak = max(rows, default=(None, None))
    heap = page_cdp.send("Runtime.getHeapUsage")
    return dict(rendererMiB=rss, peakMiB=peak, jsMiB=round(heap["usedSize"] / 2**20),
                buffersMiB=round(heap["backingStorageSize"] / 2**20))


# Count shared geometry only once. The loaded chunks also include details currently hidden by distance.
DETAIL = """() => {
    const {scenery, renderer} = game, seen = new Set()
    function bytes(root) {
        let n = 0
        root.traverse(o => {
            if (!o.geometry) return
            for (const a of [...Object.values(o.geometry.attributes), o.geometry.index, o.instanceMatrix, o.instanceColor]) {
                const b = a?.array?.buffer
                if (b && !seen.has(b)) { seen.add(b); n += b.byteLength }
            }
        })
        return n
    }
    const chunks = [...scenery.loaded.values()].reduce((s,c) => s + bytes(c.group), 0)
    const rest = bytes(scenery.group.parent)
    if (renderer.getContext().isContextLost()) throw Error('Lost WebGL context')
    return {quality: game.quality, chunks: scenery.loaded.size, chunkMiB: Math.round(chunks / 2**20),
            otherGeometryMiB: Math.round(rest / 2**20), triangles: renderer.info.render.triangles}
}"""

MOVE = """async point => {
    const g = game
    if (point) [g.player.x, g.player.z] = point
    const {x,z} = g.player
    for (let i=0; g.scenery.ready(x,z)<1; i++) {
        if (i===3000) throw Error('Timed out loading the street')
        g.scenery.update(x,z,true)
        await new Promise(resolve => setTimeout(resolve, 8))
    }
    g.scenery.update(x,z,true)
    if (g.scenery.ready(x,z,170) < 1) throw Error('Missing street at destination')
    for (const key of g.scenery.loaded.keys()) {
        const tile = g.scenery.parts.get(key)
        if (g.scenery.far(tile,x,z) > (g.scenery.range?.drop ?? 900)) throw Error('Still holding a distant street')
    }
    for (let i=0; i<3; i++) { g.step(); g.show(.016) }
    const gl = g.renderer.getContext()
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
}"""


def measure(p, url, quality, travel, switch):
    browser = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    try:
        page = browser.new_page(viewport={"width": 393, "height": 740}, device_scale_factor=3,
                                has_touch=True, is_mobile=True, locale="en-GB",
                                user_agent=p.devices["iPhone 15"]["user_agent"] if quality == "auto" else None)
        page.set_default_timeout(300000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.route("https://**/*", lambda route: route.fulfill(content_type="text/javascript", body=""))
        # Select the setting BEFORE the first allocation, not when the menu is ready.
        if quality != "auto":
            page.add_init_script(f"localStorage.setItem('murcia-open-world-quality', '{quality}')")
        page.add_init_script("Object.defineProperty(navigator,'deviceMemory',{value:undefined})")
        cdp = browser.new_browser_cdp_session(), page.context.new_cdp_session(page)
        page.goto(url, wait_until="commit")
        if quality == "auto":
            page.get_by_role("button", name="Try anyway").wait_for()
            if page.evaluate("performance.getEntriesByType('resource').some(r => r.name.includes('/world/'))"):
                raise RuntimeError("The city loaded before the iPhone prompt")
            page.get_by_role("button", name="Try anyway").tap()
        page.wait_for_function("!!window.game || document.querySelector('#note').textContent.includes('could not start')")
        if not page.evaluate("!!window.game"):
            raise RuntimeError(page.locator("#note").text_content())
        if page.evaluate("game.city.sample"):
            raise RuntimeError("Build with real Murcia first")
        if page.evaluate("game.quality") != ("low" if quality == "auto" else quality):
            raise RuntimeError("Wrong launch quality")
        print(quality, "menu", json.dumps(memory(*cdp) | page.evaluate(DETAIL)), flush=True)
        page.evaluate("game.wallet.p.look.skin=1; game.play()")
        stops = {"street": None}
        if travel:
            stops.update(avenue=[-160,-640], stadium=[-1459,-6454], back=page.evaluate("game.city.spawn.slice(0,2)"))
        for name, pos in stops.items():
            page.evaluate(MOVE, pos)
            details = page.evaluate(DETAIL)
            if errors or not details["triangles"]:
                raise RuntimeError(errors or "No triangles rendered")
            print(quality, name, json.dumps(memory(*cdp) | details), flush=True)
        if switch:
            for level in ["high", "low"]:
                page.evaluate("level => game.setQuality(level)", level)
                page.evaluate(MOVE, None)
                details = page.evaluate(DETAIL)
                if errors or details["quality"] != level or not details["triangles"]:
                    raise RuntimeError(errors or "Failed to render after switching quality")
                print("switch", level, json.dumps(details), flush=True)
    finally:
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", nargs="?", default="game/dist")
    parser.add_argument("--quality", choices=["low", "high", "auto"])
    parser.add_argument("--travel", action="store_true")
    parser.add_argument("--switch", action="store_true", help="also switch graphics to High and back to Low")
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=args.directory)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as pw:
                for q in ([args.quality] if args.quality else ["low", "high"]):
                    measure(pw, f"http://127.0.0.1:{server.server_port}/?manual", q, args.travel, args.switch)
        finally:
            server.shutdown()
