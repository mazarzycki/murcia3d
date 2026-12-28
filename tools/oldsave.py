import subprocess,time,json,os,shutil
from playwright.sync_api import sync_playwright
os.system("rm -rf .work/site; mkdir -p .work/site; cp -r .work/live .work/site/murcia3d")
srv=subprocess.Popen(["python3","-m","http.server","8201","-d",".work/site"],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL); time.sleep(1)
OLD=open('.work/live/world/city.json').read()
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    c=b.new_context(viewport={"width":412,"height":780},has_touch=True,locale='es-ES'); pg=c.new_page(); pg.set_default_timeout(240000)
    pg.on("pageerror",lambda e:print("ERR",str(e)[:500]))
    U="http://localhost:8201/murcia3d/?manual"
    pg.goto(U); pg.wait_for_function("window.game"); pg.locator('#play').tap()
    print('old:',pg.evaluate("""()=>{const g=game,w=g.wallet.p;w.money=412.5;w.cards=g.postcards.slice(0,6).map(c=>c.id);w.story=3;w.races={Riverside:46.3};w.home=true;w.penalties=5;w.cars=[{kind:1,colour:0x2f5d8a,tune:{engine:1,brakes:0,tyres:0},damage:.2}];w.look={...w.look,shirt:0xb3161f};g.wallet.save();g.player.x=game.city.spawn[0]+12;g.player.z=game.city.spawn[1]+3;g.pause();return [g.city.formatVersion,g.postcards.length,localStorage.getItem('murcia-open-world')]}"""))
    shutil.rmtree('.work/site/murcia3d'); shutil.copytree('game/dist','.work/site/murcia3d')
    # the phone still holds the old map file: the first request gets it
    asked=[]
    def city(route):
        asked.append(route.request.headers.get('cache-control'))
        route.fulfill(body=OLD,content_type='application/json') if len(asked)==1 else route.continue_()
    pg.route("**/world/city.json",city); pg.goto(U); pg.wait_for_function("window.game"); print('map requests',asked)
    print('menu:',pg.locator('#note').inner_text(),'|',pg.locator('#play').inner_text()); pg.locator('#play').tap()
    print('new:',pg.evaluate("""()=>{const g=game,w=g.wallet.p;g.show(.016);return [g.city.formatVersion,w.money,w.cards.length,w.story,w.races,w.home,w.penalties,w.cars,w.season,g.player.look.shirt===0xb3161f,[g.player.x-g.city.spawn[0],g.player.z-g.city.spawn[1]],g.postcards.length,!!g.arena]}"""))
    pg.wait_for_timeout(1500); print('street',pg.locator('#street').inner_text())
    pg.evaluate("localStorage.removeItem('x')"); pg.unroute("**/world/city.json")
    # a new visitor, real time, without the test switch
    c2=b.new_context(viewport={"width":412,"height":780},has_touch=True,locale='es-ES'); q=c2.new_page(); q.set_default_timeout(240000); q.on("pageerror",lambda e:print("ERR",str(e)[:500]))
    t=time.time(); q.goto("http://localhost:8201/murcia3d/"); q.wait_for_selector("#play:not([disabled])"); print('new visitor ready after',round(time.time()-t,1),'s |',q.locator('#note').inner_text(),'| noindex:',q.evaluate("!!document.querySelector('meta[name=robots]')")); q.screenshot(path='.work/m0.png'); q.locator('#play').tap(); q.wait_for_timeout(5000); print(q.locator('#street').inner_text(),q.locator('#money').inner_text(),q.evaluate("Object.keys(localStorage)")); q.screenshot(path='.work/m1.png')
    b.close()
finally: srv.kill()
