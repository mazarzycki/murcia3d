import subprocess,time
from playwright.sync_api import sync_playwright
from PIL import Image
srv=subprocess.Popen(["python3","-m","http.server","8197","-d","game/dist"],stderr=subprocess.DEVNULL,stdout=subprocess.DEVNULL); time.sleep(1); S=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    def run(W,H,lang):
      cx=b.new_context(viewport={"width":W,"height":H},has_touch=True,is_mobile=True); cx.add_init_script(f"localStorage.setItem('murcia-open-world-language','{lang}')"); pg=cx.new_page(); pg.set_default_timeout(200000); pg.on("pageerror",lambda e:print("ERR",str(e)[:500]))
      def snap(n): f=f".work/ui_{W}_{n}.png"; pg.screenshot(path=f); S.append(f)
      pg.goto("http://localhost:8197/?manual"); pg.wait_for_function("window.game"); pg.wait_for_timeout(1200)
      pg.evaluate("()=>{const g=game;g.wallet.p.look.skin=1;g.play();g.setQuality('low');g.input.read=()=>{};g.hour=12.5;for(let i=0;i<20;i++)g.step();g.show(.05);document.getElementById('openmap').click()}"); pg.wait_for_timeout(500); snap('map')
      pg.evaluate("()=>document.getElementById('walkmap').click()"); pg.wait_for_timeout(300); snap('walks')
      pg.evaluate("()=>document.querySelectorAll('#rows button')[4].click()"); pg.wait_for_timeout(300); snap('taxi')
      print(pg.evaluate("()=>{document.querySelector('#rows button').click();return [!!game.trip,document.getElementById('sleep').dataset.to]}"))
      print(pg.evaluate('''async()=>{const g=game;let T=performance.now()+1000;for(let i=0;i<600&&(i<5||g.trip);i++){T+=33;g.now=T;g.frame(T);await new Promise(r=>setTimeout(r,3))}g.show(.05);return [!!g.trip,+g.player.x.toFixed(1),+g.player.z.toFixed(1),document.getElementById('goal').textContent,g.wallet.p.money]}''')); snap('arrived')
      # the longest text
      print(pg.evaluate("""()=>{const g=game;const T=g.guide.tours[2];g.guide.start(T,true);const s=g.guide.at(T.stops[0]);if(g.trip){}g.player.x=s.x;g.player.z=s.z;for(let i=0;i<3;i++){g.step();g.show(.1)}g.show(.1);return [document.getElementById('letter').hidden,document.getElementById('hud').hidden,document.querySelector('#letter h2').textContent]}""")); snap('letter')
      pg.evaluate("()=>{document.querySelector('#letter button').onclick({detail:0});game.show(.1)}"); snap('letter2')
      print(pg.evaluate("""()=>{const g=game;document.getElementById('pause').click();document.getElementById('tours').click();return [...document.querySelectorAll('#rows li p')].map(q=>q.textContent)}""")); snap('again')
      cx.close()
    run(360,640,'es'); run(860,400,'en')
    b.close()
finally: srv.kill()
A=[Image.open(f).convert('RGB') for f in S if '_360_' in f]; B=[Image.open(f).convert('RGB') for f in S if '_860_' in f]
I=Image.new('RGB',(360*len(A),640+800)); 
for k,x in enumerate(A): I.paste(x,(360*k,0))
for k,x in enumerate(B): I.paste(x.resize((720,335)),(720*(k%3),650+340*(k//3)))
I.save('.work/ui.png')
