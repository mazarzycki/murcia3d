# iPhones: does the city load at once, does the question after a crash hold everything back, and does closing the page not count as a crash?
# Three parts at the same time: python3 tools/iphone.py. One part alone: python3 tools/iphone.py es, en or others.
import subprocess,sys,time
from playwright.sync_api import sync_playwright
PARTS=['es','en','others']
if len(sys.argv)<2:
  runs=[subprocess.Popen([sys.executable,__file__,part],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True) for part in PARTS]
  for run in runs: print(run.communicate()[0],end='')
  sys.exit(max(abs(run.returncode) for run in runs))
part=sys.argv[1]; port=str(8396+PARTS.index(part))
srv=subprocess.Popen(["python3","-m","http.server",port,"-d","game/dist"],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL); time.sleep(1); U=f"http://localhost:{port}/?manual"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    def ctx(device,lang):
      d={k:v for k,v in p.devices[device].items() if k!='default_browser_type'}; c=b.new_context(**d,locale=lang); pg=c.new_page(); pg.set_default_timeout(240000); pg.on("pageerror",lambda e:print("ERR",str(e)[:300])); got=[]; pg.on("request",lambda r:got.append(r.url.rsplit('/',1)[-1]) if '/world/' in r.url or '/materials/' in r.url or '/people/' in r.url else None); return c,pg,got
    look=lambda pg:pg.evaluate("[note.textContent,play.textContent,play.disabled,[...document.querySelectorAll('#menu nav button')].filter(e=>e.offsetParent).map(e=>e.textContent)]")
    KEY='murcia-open-world-iphone'; kept=lambda pg:pg.evaluate(f"localStorage.getItem('{KEY}')")
    for lang in [l for l in ('es-ES','en-GB') if l[:2]==part]:
      c,pg,got=ctx('iPhone 15',lang); pg.goto(U); pg.wait_for_timeout(1500); print(lang,'first visit:',look(pg)[:3],'big files',len(got),kept(pg))
      pg.goto('about:blank'); pg.goto(U); pg.wait_for_timeout(1500); print('  after closing the page:',look(pg)[:3],'big files',len(got))
      # A crash gives no notice, so the note of the first visit is still there.
      pg.goto('about:blank'); d=c.new_page(); d.route('**/*',lambda r:r.fulfill(body='<p>',content_type='text/html')); d.goto(U); d.evaluate(f"localStorage.setItem('{KEY}','trying')"); d.close()
      got.clear(); pg.goto(U); pg.wait_for_timeout(2500); print('  after a crash:',look(pg),'big files',got); pg.screenshot(path=f'.work/iphone-{lang[:2]}-again.png')
      pg.locator('#play').tap(); pg.wait_for_timeout(700); print('  loading:',look(pg)[:3],'big files',len(got))
      if lang=='en-GB':
        pg.wait_for_function("window.game"); print('  ready:',look(pg)); pg.evaluate("()=>{const t=setTimeout;window.setTimeout=(f,n,...a)=>t(f,n===60000?50:n,...a);game.wallet.p.look.skin=1;game.play()}"); pg.wait_for_timeout(800); print('  kept:',kept(pg))
        pg.goto(U); pg.wait_for_timeout(900); print('  after a good minute:',look(pg)[:3],kept(pg))
      c.close()
    if part=='others':
      c,pg,got=ctx('iPhone 15 landscape','es-ES'); pg.add_init_script(f"localStorage.setItem('{KEY}','trying')"); pg.goto(U); pg.wait_for_timeout(1500); pg.screenshot(path='.work/iphone-wide.png'); c.close()
      c,pg,got=ctx('Galaxy S9+','es-ES'); pg.goto(U); pg.wait_for_function("window.game"); print('Android:',look(pg)[:3],pg.evaluate("localStorage.getItem('murcia-open-world-iphone')")); c.close()
    b.close()
finally: srv.kill()
