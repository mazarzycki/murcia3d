import subprocess,time
from playwright.sync_api import sync_playwright
from PIL import Image
srv=subprocess.Popen(["python3","-m","http.server","8198","-d","game/dist"],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL); time.sleep(1); S=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]); cx=b.new_context(viewport={"width":412,"height":800},has_touch=True,is_mobile=True); pg=cx.new_page(); pg.set_default_timeout(200000); pg.on("pageerror",lambda e:print("ERR",str(e)[:500]))
    def snap(n): f=f".work/nb_{n}.png"; pg.screenshot(path=f); S.append(f)
    F="async(n)=>{const g=game;if(g.quality!=='low')g.setQuality('low');const R=g.renderer.render;window.T??=performance.now()+500;for(let i=0;i<n;i++){g.renderer.render=i<n-1?()=>{}:R;window.T+=33;g.now=window.T;g.frame(window.T);if(i%8==0)await new Promise(r=>setTimeout(r,1))}return [document.getElementById('goal').textContent,document.getElementById('coach').hidden?'':document.querySelector('#coach p').textContent,g.trail.mesh.count,document.getElementById('toast').hidden?'':document.getElementById('toast').textContent]}"
    pg.goto("http://localhost:8198/?manual"); pg.wait_for_function("window.game"); pg.wait_for_timeout(1200)
    pg.evaluate("()=>document.getElementById('tours').click()"); pg.evaluate("()=>document.querySelectorAll('#rows button')[1].click()"); pg.wait_for_timeout(300); print('hero open',pg.evaluate("()=>!document.getElementById('hero').hidden"))
    pg.evaluate("()=>document.getElementById('begin').click()"); print(pg.evaluate(F,12)); snap('a')
    pg.evaluate("()=>document.getElementById('skip').click()"); print(pg.evaluate(F,45)); snap('b')
    pg.reload(); pg.wait_for_function("window.game"); pg.wait_for_timeout(1000); print(pg.evaluate("()=>[game.wallet.p.walk,document.getElementById('play').textContent]")); pg.evaluate("()=>document.getElementById('play').click()"); pg.evaluate("window.T=undefined"); print(pg.evaluate(F,45)); snap('c'); pg.evaluate("()=>{document.getElementById('pause').click();document.getElementById('tours').click();document.querySelectorAll('#rows button')[2].click()}"); print(pg.evaluate(F,70)); snap('d'); print(pg.evaluate("()=>{const g=game,t=g.guide.target;g.player.x=t.x;g.player.z=t.z;return 1}"),pg.evaluate(F,10)); snap('e'); pg.evaluate("()=>{const b=document.querySelector('#letter button');b.onclick({detail:0});b.onclick({detail:0})}"); print(pg.evaluate(F,60)); snap('f')
    b.close()
finally: srv.kill()
I=Image.new('RGB',(412*len(S),800))
for k,f in enumerate(S): I.paste(Image.open(f).convert('RGB'),(412*k,0))
I.save('.work/nb.png')
