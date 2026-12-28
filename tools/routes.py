# Is every guided walk free for somebody on foot? Looks along the route for things in the way, and around them.
import subprocess,time,sys
from playwright.sync_api import sync_playwright
D=sys.argv[1] if len(sys.argv)>1 else "game/dist"
srv=subprocess.Popen(["python3","-m","http.server","8189","-d",D],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL); time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]); pg=b.new_page(viewport={"width":300,"height":300}); pg.set_default_timeout(200000); pg.on("pageerror",lambda e:print("ERR",str(e)[:500]))
    pg.goto("http://localhost:8189/?manual"); pg.wait_for_function("window.game"); pg.wait_for_timeout(1200)
    for r in pg.evaluate("""()=>{const g=game,w=g.world,out=[];const ok=(x,z)=>{const m=w.push({x,z},.3,1|32);if(m.x||m.z)return false;return !g.cars.some(c=>{const dx=x-c.x,dz=z-c.z,a=dx*Math.sin(c.heading)+dz*Math.cos(c.heading),s=dx*Math.cos(c.heading)-dz*Math.sin(c.heading);return Math.abs(a)<c.long+.3&&Math.abs(s)<c.half+.3})};g.wallet.p.look.skin=1;g.play();
      for(const T of g.guide.tours)for(let n=1;n<T.stops.length;n++){const A=g.guide.at(T.stops[n-1]),B=g.guide.at(T.stops[n]);if(Math.hypot(A.x-B.x,A.z-B.z)>3000)continue;const R=g.walkers.walks.walk(A,B);let bad=[];if(!R){out.push([T.id,T.stops[n].id,0,['NO WAY']]);continue}
        for(let i=1;i<R.points.length;i++){const p=R.points[i-1],q=R.points[i],l=Math.hypot(q.x-p.x,q.z-p.z),dx=(q.x-p.x)/l,dz=(q.z-p.z)/l;for(let s=0;s<l;s+=.4){const x=p.x+dx*s,z=p.z+dz*s;let free=[];for(let o=-2.4;o<=2.4;o+=.4)if(ok(x-dz*o,z+dx*o))free.push(+o.toFixed(1));
          if(!free.length)bad.push('WALL '+x.toFixed(1)+' '+z.toFixed(1));else if(!ok(x,z)&&(!bad.length||!bad.at(-1).startsWith('gap')))bad.push('gap '+x.toFixed(1)+' '+z.toFixed(1)+' free at '+free.join(','))}}
        out.push([T.id,T.stops[n].id,Math.round(R.metres),bad])}return out}"""): print(r[0],'>',r[1],r[2],'|',len([q for q in r[3] if q.startswith('WALL') or q.startswith('NO')]),[q for q in r[3] if not q.startswith('gap')][:6],'gaps',len([q for q in r[3] if q.startswith('gap')]))
    b.close()
finally: srv.kill()
