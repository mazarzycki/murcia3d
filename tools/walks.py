import subprocess,time,sys
from playwright.sync_api import sync_playwright
from PIL import Image
lang=sys.argv[1] if len(sys.argv)>1 else 'en'
srv=subprocess.Popen(["python3","-m","http.server",str(8160+int(sys.argv[2] if len(sys.argv)>2 else 0)),"-d",(sys.argv[4] if len(sys.argv)>4 else "game/dist")],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL); time.sleep(1); S=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    cx=b.new_context(viewport={"width":412,"height":860},has_touch=True,is_mobile=True); cx.add_init_script(f"localStorage.setItem('murcia-open-world-language','{lang}')")
    pg=cx.new_page(); pg.set_default_timeout(200000); pg.on("pageerror",lambda e:print("ERR",str(e)[:500]))
    def snap(n): f=f".work/walk_{n}.png"; pg.screenshot(path=f); S.append(f)
    pg.goto(f"http://localhost:{8160+int(sys.argv[2] if len(sys.argv)>2 else 0)}/?manual"); pg.wait_for_function("window.game"); pg.wait_for_timeout(1500); snap('menu0')
    pg.evaluate("()=>{const g=game;g.wallet.p.look.skin=1;g.play();g.setQuality('high');g.input.read=()=>{};g.hour=12.5;g.step();g.show(.05);document.getElementById('pause').click()}"); pg.wait_for_timeout(300); snap('menu')
    pg.evaluate("()=>document.getElementById('tours').click()"); pg.wait_for_timeout(300); snap('page')
    pg.evaluate("()=>document.querySelectorAll('#rows button')[%d].click()"%(int(sys.argv[2]) if len(sys.argv)>2 else 0)); pg.wait_for_timeout(300)
    R="""async()=>{const g=game,p=g.player;for(let j=0;j<3000&&g.scenery.ready(p.x,p.z,220)<1;j++){g.scenery.update(p.x,p.z,true);await new Promise(r=>setTimeout(r,6))}for(let j=0;j<4;j++){g.step();g.show(.05)}return [document.getElementById('goal').textContent,document.getElementById('panel').hidden,+p.x.toFixed(1),+p.z.toFixed(1),document.getElementById('toast').textContent]}"""
    print(pg.evaluate(R)); snap('start')
    W="""async([n,max,shots])=>{const g=game,p=g.player,L=document.getElementById('letter'),H=document.getElementById('hud');let clock=(window.T??=performance.now());let i=0,stuck=0,last=[p.x,p.z],want=g.guide.leg&&g.guide.leg.n;const at0=want;
      for(;i<max;i++){const t=g.goal,r=g.route&&g.route.points;if(!t)break;let q=t;if(r&&r.length>1){let best=1e9,K=0,U=0;for(let k=1;k<r.length;k++){const A=r[k-1],B=r[k],dx=B.x-A.x,dz=B.z-A.z,u=Math.max(0,Math.min(1,((p.x-A.x)*dx+(p.z-A.z)*dz)/(dx*dx+dz*dz||1))),d=Math.hypot(p.x-A.x-dx*u,p.z-A.z-dz*u);if(d<best-.01){best=d;K=k;U=u}}
          let left=1.8;for(let k=K,u=U;k<r.length;k++,u=0){const A=r[k-1],B=r[k],l=Math.hypot(B.x-A.x,B.z-A.z)*(1-u);if(l>=left){const f=u+(left/l)*(1-u);q={x:A.x+(B.x-A.x)*f,z:A.z+(B.z-A.z)*f};break}left-=l}}
        g.yaw=Math.atan2(q.x-p.x,q.z-p.z);g.input.moveX=0;g.input.moveY=1;g.input.run=true;g.step();
        if(i%5==0){window.T+=85;g.now=window.T;const keep=g.renderer.render;g.renderer.render=()=>{};g.show(.085);g.renderer.render=keep}
        if(i%120==119){if(Math.hypot(p.x-last[0],p.z-last[1])<1){stuck++;break}last=[p.x,p.z]}
        const now=g.guide.leg&&g.guide.leg.n;if(now!==at0)break}
      g.input.moveY=0;g.input.run=false;return [i,stuck,+p.x.toFixed(1),+p.z.toFixed(1),document.getElementById('goal').textContent]}"""
    import json
    TOUR=int(sys.argv[2]) if len(sys.argv)>2 else 0
    for k in range(int(sys.argv[3]) if len(sys.argv)>3 else 9):
      print(pg.evaluate(W,[k,20000,0]),flush=True)
      pg.evaluate(R); snap(f's{k}')
      print(pg.evaluate("""()=>{const L=document.getElementById('letter'),o=[];for(let i=0;i<4&&!L.hidden;i++){o.push([L.querySelector('h2').textContent,L.querySelector('small').textContent,L.querySelector('button').textContent]);L.querySelector('button').onclick({detail:0})}return [o,game.wallet.p.money,game.wallet.p.stamps,game.wallet.p.walk]}"""),flush=True)
      if pg.evaluate("()=>!game.guide.leg"): break
    b.close()
finally: srv.kill()
I=Image.new('RGB',(412*len(S),860))
for k,f in enumerate(S): I.paste(Image.open(f).convert('RGB'),(412*k,0))
I.save(f'.work/walks_{lang}.png')
