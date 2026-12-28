import subprocess,time,json
from playwright.sync_api import sync_playwright
V=[[-117,-450,3.3],[-135,-560,0.16],[-150,-655,3.3],[-160,-715,0.16],[-180,-836,0.16],[-166,-751,3.3]]
def run(d,port,qs):
    srv=subprocess.Popen(["python3","-m","http.server",str(port),"-d",d],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL); time.sleep(1); out=[]
    try:
      with sync_playwright() as p:
        b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        pg=b.new_page(viewport={"width":800,"height":400}); pg.set_default_timeout(400000)
        t=time.time(); pg.goto(f"http://localhost:{port}/?manual"); pg.wait_for_function("window.game"); start=time.time()-t
        for q in qs:
          pg.evaluate(f"game.wallet.p.look.skin=0xd9a077;game.setQuality('{q}');game.play();game.hour=12")
          for x,z,y in V:
            out.append(pg.evaluate("""async([x,z,yaw])=>{const g=game;g.player.x=x;g.player.z=z;for(let i=0;i<1500&&g.scenery.ready(x,z)<1;i++){g.scenery.update(x,z,true);await new Promise(r=>setTimeout(r,6))}for(let i=0;i<400;i++)g.step();g.player.x=x;g.player.z=z;const S=performance.now();for(let i=0;i<300;i++)g.step();const cpu=(performance.now()-S)/300;g.player.x=x;g.player.z=z;g.yaw=yaw;g.pitch=.05;const gl=g.renderer.getContext(),px=new Uint8Array(4),T=[];for(let k=0;k<9;k++){const t=performance.now();g.yaw=yaw+k*.01;g.hour=12;g.show(.016);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);T.push(performance.now()-t)}T.sort((a,b)=>a-b);return [q=Math.round(T[4]),g.renderer.info.render.triangles,g.renderer.info.render.calls,+cpu.toFixed(2)];var q}""",[x,z,y]))
        b.close()
    finally: srv.kill()
    return start,out
a=run('.work/live',8283,('high',)); b=run('game/dist',8284,('high',))
for i,q in enumerate(b[1]): p=a[1][i]; print('high',i%6,'old',p,'new',q,'x',round(q[0]/p[0],2))
