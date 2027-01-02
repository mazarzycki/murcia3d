"""Pictures of the silence procession, into .work/procession_1.png and so on. About 20 seconds each.

python3 tools/procession.py high '[[420,54,1.9,1.7,5.5,54,3]]' [800x560]
Each list: where the first drum is on the loop (metres), then the camera: metres behind the first drum, to the left, height, metres ahead;
then the place it looks at: metres behind the first drum (the float is at 54), and height."""
import json,os,subprocess,sys,time
from playwright.sync_api import sync_playwright
q=sys.argv[1]; shots=json.loads(sys.argv[2]); W,H=(800,560) if len(sys.argv)<4 else tuple(map(int,sys.argv[3].split('x'))); port=8500+os.getpid()%400
srv=subprocess.Popen(["python3","-m","http.server",str(port),"-d","game/dist"],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL); time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]); pg=b.new_page(viewport={"width":W,"height":H},device_scale_factor=2); pg.set_default_timeout(200000); pg.on("pageerror",lambda e:print("ERR",str(e)[:900])); pg.on("console",lambda x:print("LOG",x.text[:1500]) if x.type=="error" and "ERR_" not in x.text and "TUNNEL" not in x.text else None)
    pg.goto(f"http://localhost:{port}/?manual"); pg.wait_for_function("window.game"); pg.wait_for_timeout(1500)
    pg.evaluate("(q)=>{const g=game;g.wallet.p.look.skin=1;g.play();g.setQuality(q);g.week='on';g.input.read=()=>{};document.getElementById('hud').style.visibility='hidden'}",q)
    for i,[head,back,dx,y,dz,lookback,ly] in enumerate(shots): # the camera stands beside marcher 'back' (dx left, dz ahead), and looks at 'lookback'
      pg.evaluate("""async([head,back,dx,y,dz,lb,ly])=>{const g=game,m=g.march;g.hour=23;const c=m.at(head-back+dz,dx),t=m.at(head-lb,0);g.player.x=c.x;g.player.z=c.z;g.player.y=0;
        for(let i=0;i<2000&&g.scenery.ready(c.x,c.z,200)<1;i++){g.scenery.update(c.x,c.z,true);await new Promise(r=>setTimeout(r,4))}
        for(let i=0;i<3;i++){m.out=true;m.head=head;g.step();g.player.x=c.x;g.player.z=c.z}
        m.head=head;m.speed=.5;for(const w of m.watchers)w.here=Math.hypot(w.x-c.x,w.z-c.z)<80&&Math.hypot(w.x-c.x,w.z-c.z)>1.2;
        g.yaw=Math.atan2(t.x-c.x,t.z-c.z);const yaw=Math.atan2(t.x-c.x,t.z-c.z),pi=Math.atan2(y-ly,Math.hypot(t.x-c.x,t.z-c.z));for(let i=0;i<3;i++){g.camAt(c.x,y,c.z,yaw,pi);if(i<2)g.draw(2)}}""",[head,back,dx,y,dz,lookback,ly])
      pg.screenshot(path=f".work/procession_{sys.argv[4] if len(sys.argv)>4 else i+1}.png")
    b.close()
finally: srv.kill()
