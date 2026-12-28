import subprocess,time,sys
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(["python3","-m","http.server","8198","-d","game/dist"],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL); time.sleep(1)
lang=sys.argv[1] if len(sys.argv)>1 else 'en'; O=f'.work/tour-{lang}-'
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    ctx=b.new_context(viewport={"width":412,"height":800},device_scale_factor=2,has_touch=True)
    ctx.add_init_script(f"localStorage.setItem('murcia-open-world-language','{lang}')")
    pg=ctx.new_page(); pg.set_default_timeout(400000); pg.on("pageerror",lambda e:print("ERR",str(e)[:500]))
    pg.goto("http://localhost:8198/?manual"); pg.wait_for_function("window.game"); pg.wait_for_timeout(1500)
    n=pg.evaluate("()=>{const g=game;g.wallet.p.look.skin=1;g.wallet.p.cards=['Cathedral','Real Casino','Plaza de las Flores','Teatro Romea','Town Hall','Puente Viejo','Nueva Condomina'];return [g.postcards.length,g.postcards.map(c=>[c.id,Math.round(c.x),Math.round(c.z),+g.rise(c).toFixed(1)])]}"); print(n)
    pg.evaluate("()=>{const g=game;g.play();g.setQuality('low');g.input.read=()=>{};g.player.x=-160;g.player.z=-20;for(let i=0;i<20;i++)g.step();g.show(.05)}")
    pg.screenshot(path=O+'hud.png')
    pg.evaluate("()=>document.getElementById('openmap').click()"); pg.wait_for_timeout(500)
    for i,(x,z,s) in enumerate([(-190,-60,1.1),(-200,-120,.5),(-190,-60,2.4),(500,-3000,.1)]):
      pg.evaluate("([x,z,s])=>{const b=game.big;b.x=x;b.z=z;b.scale=s;b.draw()}",[x,z,s]); pg.screenshot(path=O+f'map{i}.png')
    pg.evaluate("()=>{const b=game.big,c=game.postcards.find(q=>q.id==='Casa Cerdá');b.x=c.x;b.z=c.z+60;b.scale=1.1;b.draw();b.pick(innerWidth/2,innerHeight/2-66)}"); pg.wait_for_timeout(300); pg.screenshot(path=O+'pick.png')
    pg.evaluate("()=>document.getElementById('closemap').click()"); pg.evaluate("()=>document.getElementById('pause').click()"); pg.evaluate("()=>document.getElementById('about').click()"); pg.wait_for_timeout(500)
    for i in range(6):
      pg.evaluate("i=>{const t=document.getElementById('text');t.scrollTop=i*t.clientHeight*.93}",i); pg.screenshot(path=O+f'about{i}.png')
    print(pg.evaluate("()=>{const t=document.getElementById('text');return [t.scrollHeight,t.clientHeight,t.scrollWidth,t.clientWidth]}"))
    b.close()
finally: srv.kill()
