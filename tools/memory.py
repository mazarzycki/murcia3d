# How much memory the game needs at the start, on a screen like an iPhone 15. Chromium counts here, so take it as a comparison, not as the iPhone's own number.
import subprocess,time,sys
from playwright.sync_api import sync_playwright
D=sys.argv[1] if len(sys.argv)>1 else 'game/dist'
srv=subprocess.Popen(["python3","-m","http.server","8395","-d",D],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL); time.sleep(1)
def rss():
    out=subprocess.run("ps -eo rss,args | grep -- '--type=renderer' | grep -v grep | sort -rn | head -1 | awk '{print $1}'",shell=True,capture_output=True,text=True).stdout.strip(); return round(int(out or 0)/1024)
JS="()=>({heapMB:Math.round(performance.memory.usedJSHeapSize/1e6),info:game.renderer.info.memory,canvas:[game.renderer.domElement.width,game.renderer.domElement.height]})"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--enable-precise-memory-info"])
    for q in ('low','high'):
      c=b.new_context(viewport={"width":393,"height":740},device_scale_factor=3,has_touch=True); pg=c.new_page(); pg.set_default_timeout(300000); peak=[0]
      pg.goto("http://localhost:8395/?manual",wait_until="commit")
      for _ in range(900):
        peak[0]=max(peak[0],rss())
        if pg.evaluate("!!window.game"): break
        time.sleep(.1)
      ready=rss()
      pg.evaluate(f"game.wallet.p.look.skin=1;game.setQuality('{q}');game.play()")
      pg.evaluate("async()=>{const g=game;for(let i=0;i<1500&&g.scenery.ready(g.player.x,g.player.z)<1;i++){g.scenery.update(g.player.x,g.player.z,true);await new Promise(r=>setTimeout(r,6))}for(let i=0;i<3;i++)g.show(.016)}")
      peak[0]=max(peak[0],rss()); print(q,'whole page MB: peak',peak[0],'menu',ready,'in the street',rss()); print('  ',pg.evaluate(JS),'workers',len(pg.workers)); c.close()
    b.close()
finally: srv.kill()
