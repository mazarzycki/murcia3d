"""The small portraits for choosing your character: photographs the people inside the game.
Usage, after `npx vite build` in game/: python3 faces.py (needs playwright with Chromium, and pillow)."""
import subprocess,time,io
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
W=H=480; GAME=Path(__file__).resolve().parent.parent/"game"
srv=subprocess.Popen(["python3","-m","http.server","8351","-d",str(GAME/"dist")],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL); time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]); pg=b.new_page(viewport={"width":W,"height":H}); pg.set_default_timeout(300000); pg.on("pageerror",lambda e:print("ERR",str(e)[:900])); pg.on("console",lambda x:print("LOG",x.text[:1500]) if x.type in("error","warning") and "TUNNEL" not in x.text and "GPU stall" not in x.text and "KHR_par" not in x.text else None)
    pg.goto("http://localhost:8351/?manual"); pg.wait_for_function("window.game&&game.crowd.folk"); pg.evaluate("""()=>{const g=game;g.wallet.p.look.skin=1;g.wallet.p.look.model=5;g.play();g.setQuality('high');document.getElementById('hud').style.visibility='hidden';g.hour=11;const f=g.crowd.folk,sc=f.crowds[0][0].mesh.parent;const C=g.walkers.list[0].constructor;window.one=null;const old=g.crowd.draw.bind(g.crowd);g.crowd.draw=(l,e)=>old(one?[one]:[],e);
      window.shoot=i=>{const w=i<14;one=Object.assign(new C({shirt:0,trousers:0,skin:0,hair:0,long:w,woman:w,size:w?.96:1,model:i,keep:'sth'}),{x:g.player.x,z:g.player.z,heading:0});const x=one.x,z=one.z;performance.now=()=>400;for(let k=0;k<3;k++){g.hour=11;g.show(.05);g.camAt(x,1.6,z+2,Math.PI,0);g.draw(.016)}f.lives.get(one.look).rest='idle';g.draw(.016);
        const meshes=new Set(f.crowds.flat().map(c=>c.mesh));for(const o of sc.children)if(!o.isLight&&!meshes.has(o)&&!(o.isInstancedMesh&&meshes.has(o))){o.visible=false}
        const l=f.crowds[i][0].mesh;l.visible=true;sc.background=null;g.renderer.setClearColor(0xc3d2dd,1);const y=(w?1.6*.96/.96:1.67);const h=f.crown*(w?1:1);g.camAt(x+.16,h+.035,z+.72,Math.PI+.2,.03)}}""")
    out=Image.new('RGB',(14*112,2*112))
    for i in range(28):
      pg.evaluate("i=>shoot(i)",i); im=Image.open(io.BytesIO(pg.screenshot())).convert('RGB'); c=im.crop((112,122,352,362)).resize((112,112),Image.LANCZOS); out.paste(c,((i%14)*112,(i//14)*112))
    out.save(GAME/'public/people/faces.webp','WEBP',quality=82,method=6); b.close()
finally: srv.kill()
