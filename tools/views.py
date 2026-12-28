import subprocess,time,sys,json
from playwright.sync_api import sync_playwright
from PIL import Image
# name, camera x,y,z, look at x,y,z
V=json.loads(open('tools/views.json').read()); pick=sys.argv[1].split(',') if len(sys.argv)>1 else list(V); dist=sys.argv[2] if len(sys.argv)>2 else 'game/dist'; out=sys.argv[3] if len(sys.argv)>3 else '.work/gv.png'; hour=float(sys.argv[4]) if len(sys.argv)>4 and sys.argv[4]!='big' else 12.5
W,H=(1600,900) if sys.argv[-1]=='big' else (760,560); S=[]; port=8400+hash(out)%90
srv=subprocess.Popen(["python3","-m","http.server",str(port),"-d",dist],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL); time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]); pg=b.new_page(viewport={"width":W,"height":H}); pg.set_default_timeout(400000); pg.on("pageerror",lambda e:print("ERR",str(e)[:900])); pg.on("console",lambda x:print("LOG",x.text[:1800]) if x.type=="error" and "ERR_" not in x.text and "TUNNEL" not in x.text else None)
    pg.goto(f"http://localhost:{port}/?manual"); pg.wait_for_function("window.game"); pg.wait_for_timeout(1500)
    pg.evaluate("()=>{const g=game;g.wallet.p.look.skin=1;g.play();g.setQuality('ultra');g.input.read=()=>{};document.getElementById('hud').style.visibility='hidden'}")
    for n in pick:
      x,y,z,tx,ty,tz=V[n]
      pg.evaluate("""async([x,y,z,tx,ty,tz,hour])=>{const g=game,px=-318,pz=z;g.player.x=x;g.player.z=z;g.player.y=0;g.hour=hour;for(let i=0;i<3000&&g.scenery.ready(x,z,260)<1;i++){g.scenery.update(x,z,true);await new Promise(r=>setTimeout(r,6))}for(let i=0;i<4;i++){g.step();g.show(.05)}g.hour=hour;const yaw=Math.atan2(tx-x,tz-z),pitch=Math.atan2(y-ty,Math.hypot(tx-x,tz-z));for(let i=0;i<4;i++){g.camAt(x,y,z,yaw,pitch);if(i<3)g.draw(.03)}}""",[x,y,z,tx,ty,tz,hour])
      f=f".work/view_{n}.png"; pg.screenshot(path=f); S.append(f)
    print(pg.evaluate("(()=>{const i=game.renderer?game.renderer.info.render:null;return i&&[i.calls,i.triangles]})()"))
    b.close()
finally: srv.kill()
c=2; I=Image.new('RGB',(W*c,H*((len(S)+c-1)//c)))
for k,f in enumerate(S): I.paste(Image.open(f).convert('RGB'),(W*(k%c),H*(k//c)))
I.save(out)
