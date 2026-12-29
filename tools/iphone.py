# The question on iPhones before the city is loaded: does it hold everything back, and what comes after a crash or a good minute?
import subprocess,time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["python3","-m","http.server","8396","-d","game/dist"],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL); time.sleep(1); U="http://localhost:8396/?manual"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    def ctx(device,lang):
      d={k:v for k,v in p.devices[device].items() if k!='default_browser_type'}; c=b.new_context(**d,locale=lang); pg=c.new_page(); pg.set_default_timeout(240000); pg.on("pageerror",lambda e:print("ERR",str(e)[:300])); got=[]; pg.on("request",lambda r:got.append(r.url.rsplit('/',1)[-1]) if '/world/' in r.url or '/materials/' in r.url or '/people/' in r.url else None); return c,pg,got
    look=lambda pg:pg.evaluate("[note.textContent,play.textContent,play.disabled,[...document.querySelectorAll('#menu nav button')].filter(e=>e.offsetParent).map(e=>e.textContent)]")
    for lang in ('es-ES','en-GB'):
      c,pg,got=ctx('iPhone 15',lang); pg.goto(U); pg.wait_for_timeout(2500); print(lang,look(pg),'big files',got); pg.screenshot(path=f'.work/iphone-{lang[:2]}.png')
      pg.locator('#play').tap(); pg.wait_for_timeout(700); print('  loading:',look(pg)[:3],'big files',len(got))
      pg.goto(U); pg.wait_for_timeout(1500); print('  after a crash:',look(pg)[:3]); pg.screenshot(path=f'.work/iphone-{lang[:2]}-again.png')
      if lang=='en-GB':
        pg.locator('#play').tap(); pg.wait_for_function("window.game"); print('  ready:',look(pg)); pg.evaluate("()=>{const t=setTimeout;window.setTimeout=(f,n,...a)=>t(f,n===60000?50:n,...a);game.wallet.p.look.skin=1;game.play()}"); pg.wait_for_timeout(800); print('  kept:',pg.evaluate("localStorage.getItem('murcia-open-world-iphone')"))
        pg.goto(U); pg.wait_for_timeout(900); print('  after a good minute:',look(pg)[:3])
      c.close()
    c,pg,got=ctx('iPhone 15 landscape','es-ES'); pg.goto(U); pg.wait_for_timeout(1500); pg.screenshot(path='.work/iphone-wide.png'); c.close()
    c,pg,got=ctx('Galaxy S9+','es-ES'); pg.goto(U); pg.wait_for_function("window.game"); print('Android:',look(pg)[:3],pg.evaluate("localStorage.getItem('murcia-open-world-iphone')")); c.close(); b.close()
finally: srv.kill()
