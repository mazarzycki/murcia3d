"""One picture for each person: body, head and hair side by side. Marks shirts, trousers and hair that can have another colour."""
import json,os,sys,numpy as np,cv2
from PIL import Image
WORK=sys.argv[1].rstrip('/')+'/'; OUT=WORK+'out/'; DST=os.path.dirname(os.path.abspath(__file__))+'/../game/public/people/'; os.makedirs(DST,exist_ok=True)
names=[l.split('/')[1] for l in open(os.path.dirname(os.path.abspath(__file__))+'/cast.txt').read().split()]
W,H=768,512; SLOT={0:(0,0,512,512),1:(512,0,256,384),2:(512,384,256,128)}
HAND={9,13}
def read(p,size,mode):
    return np.asarray(Image.open(p).convert(mode).resize(size,Image.LANCZOS)) if p else None
def picture(d):
    body,head,op=[read(t,SLOT[k][2:],'RGBA' if k==2 else 'RGB') for k,t in enumerate(d['tex'])]
    A=np.zeros((H,W,4),np.uint8); A[...,3]=255; A[:512,:512,:3]=body; A[:384,512:,:3]=head
    if op is not None:
        # hair colour runs on below the see-through parts, so edges stay clean
        rgb,al=op[...,:3].copy(),op[...,3]; solid=(al>128).astype(np.uint8)
        fill=cv2.inpaint(rgb,(1-solid)*255 if solid.any() else solid,3,cv2.INPAINT_TELEA) if solid.any() else rgb
        A[384:,512:,:3]=np.where(solid[...,None]>0,rgb,fill); A[384:,512:,3]=al
    # the colour of the hands tells skin from cloth
    pt=np.array(d['pt']); bi=np.array(d['bi']).reshape(-1,4)[:,0]; uv=np.array(d['uv']).reshape(-1,2); ix=np.array(d['lods'][0]['ix']).reshape(-1,3); ix=ix[pt[ix[:,0]]==0]
    hand=np.zeros((512,512),np.uint8); P=np.stack([uv[:,0]*512,(1-uv[:,1])*512],1)
    for t in ix:
        if all(bi[k] in HAND for k in t): cv2.fillConvexPoly(hand,np.round(P[t]).astype(np.int32),255)
    lab=cv2.cvtColor(body.astype(np.float32)/255,cv2.COLOR_RGB2LAB); m=cv2.erode(hand,np.ones((5,5)))>0
    return A,np.median(lab[m],0) if m.sum()>50 else np.array([60,15,18])
TOP=[1,2,3,4,6,7,8,10,11,12]; LEGS=[0,14,15,18,19]
# whose shirt and trousers can have other colours; the rest keep what they wear
SHIRT={'Female_Adult_01','Female_Adult_02','Female_Adult_08','Female_Adult_17','Male_Adult_01','Male_Adult_02','Male_Adult_06','Male_Adult_08','Male_Adult_11','Male_Adult_14','Male_Adult_16'}
NO_TROUSERS={'Female_Adult_06','Female_Adult_12','Female_Party_02','Business_Male_02','Business_Female_01'}
NO_HAIR={'Female_Adult_06','Male_Adult_13','Male_Adult_14','Male_Adult_12','Male_Adult_17'}
to_lab=lambda x: cv2.cvtColor(x.astype(np.float32)/255,cv2.COLOR_RGB2LAB)
light=lambda x: [round(float(v),4) for v in ((x/255.0)**2.2).mean(0)]
def without_crumbs(g,least):
    n,l,s,_=cv2.connectedComponentsWithStats((g>127).astype(np.uint8)); g[np.isin(l,[q for q in range(1,n) if s[q,4]<least])]=0; return g
def islands(d,part,w,h):
    """Pieces of cloth: triangles that hang together in the picture."""
    pt=np.array(d['pt']); uv=np.array(d['uv']).reshape(-1,2); ix=np.array(d['lods'][0]['ix']).reshape(-1,3); ix=ix[pt[ix[:,0]]==part]
    key={}; vid=np.array([key.setdefault((round(u*2048),round(v*2048)),len(key)) for u,v in uv]); par=list(range(len(key)))
    def f(a):
        while par[a]!=a: par[a]=par[par[a]]; a=par[a]
        return a
    for t in vid[ix]: a,b,c=map(f,t); par[b]=a; par[f(c)]=a
    out={}
    for t in ix: out.setdefault(f(vid[t[0]]),[]).append(t)
    return list(out.values()),np.stack([uv[:,0]*w,(1-uv[:,1])*h],1)
def garment(d,body,skin,bones,least=0.5):
    """Where is the cloth on these joints? Gives the mask, its colour, and the corners that belong to it."""
    bi=np.array(d['bi']).reshape(-1,4)[:,0]; isl,P=islands(d,0,512,512); m=np.zeros((512,512),np.uint8); every=m.copy(); mine=set()
    for ts in isl:
        area=tp=low=0
        for t in ts:
            q=P[t]; a,b=q[1]-q[0],q[2]-q[0]; ar=abs(a[0]*b[1]-a[1]*b[0])/2+1e-6; area+=ar; tp+=ar*np.mean([bi[k] in bones for k in t]); low+=ar*np.mean([bi[k] in (15,19) for k in t])
            cv2.fillConvexPoly(every,np.round(q).astype(np.int32),255)
        if tp/area>least and (bones is TOP or low/area>0.15): # trousers go below the knee, coats do not
            for t in ts: cv2.fillConvexPoly(m,np.round(P[t]).astype(np.int32),255); mine.update(int(k) for k in t)
    core=m>0; m=cv2.dilate(m,np.ones((3,3)))>0; m|=(cv2.dilate(m.astype(np.uint8),np.ones((41,41)))>0)&(every==0)
    lab=to_lab(body); far=np.hypot(lab[...,1]-skin[1],lab[...,2]-skin[2]); core&=far>7
    if core.sum()<3000: return None,None,set()
    med=np.median(lab[core],0); like=np.hypot(lab[...,1]-med[1],lab[...,2]-med[2])<(14 if np.hypot(med[1],med[2])>14 else 9)
    if d['name']=='Male_Adult_01' and bones is TOP: like=far>9
    if bones is LEGS: like=np.hypot(lab[...,1]-med[1],lab[...,2]-med[2])<20
    g=(m&like&(far>5)).astype(np.uint8)*255
    g=cv2.GaussianBlur(without_crumbs(cv2.morphologyEx(cv2.morphologyEx(g,cv2.MORPH_OPEN,np.ones((3,3))),cv2.MORPH_CLOSE,np.ones((7,7))),900),(3,3),0)
    return (g,light(body[g>200]),mine) if (g>200).sum()>3000 else (None,None,set())
def hair(d,A,skin):
    """Hair on the head, with beard and brows, but without eyes and mouth."""
    head=A[:384,512:,:3]; cut=A[384:,512:]; solid=cut[...,3]>200; lab=to_lab(head); pos=np.array(d['pos']).reshape(-1,3); eye=d['world'][5]['t'][1]+0.09; deep=d['world'][5]['t'][2]
    isl,P=islands(d,1,256,384); crown=np.zeros((384,256),np.uint8); face=crown.copy()
    for ts in isl:
        for t in ts:
            c=pos[t].mean(0); q=np.round(P[t]).astype(np.int32); front=c[2]-deep>0.055 and abs(c[0])<0.055
            if front and (abs(c[1]-eye)<0.02 or -0.085<c[1]-eye<-0.05): continue # eyes and mouth
            if abs(c[0])<0.05 and abs(c[2]-deep)<0.05 and c[1]<eye+0.03: continue # inside the mouth
            if c[1]<eye-0.17 and front: continue
            cv2.fillConvexPoly(face if front else crown,q,255)
    top=np.zeros((384,256),np.uint8)
    for ts in isl:
        for t in ts:
            if pos[t].mean(0)[1]>eye+0.075: cv2.fillConvexPoly(top,np.round(P[t]).astype(np.int32),255)
    own=np.median(lab[top>0],0) if (top>0).sum()>300 else np.median(to_lab(cut[...,:3])[solid],0)
    skin=np.median(lab[(face>0)&(lab[...,0]>30)],0)
    dh=np.sqrt(((lab-own)*[0.6,1,1])**2@np.ones(3)); ds=np.sqrt(((lab-skin)*[0.6,1,1])**2@np.ones(3))
    g=(((crown>0)&(dh<ds*1.05))|((face>0)&(dh<ds*0.62))).astype(np.uint8)*255
    g=cv2.GaussianBlur(without_crumbs(cv2.morphologyEx(cv2.dilate(g,np.ones((3,3))),cv2.MORPH_CLOSE,np.ones((3,3))),60),(3,3),0)
    pixels=np.concatenate([head[g>200],cut[...,:3][solid]]) if solid.any() else head[g>200]
    return (g,light(head[g>200])) if (g>200).sum()>1500 else (None,None)

info={}; total=0; sheet=[]
for n in names:
    d=json.load(open(OUT+n+'.json')); A,skin=picture(d); body=A[:512,:512,:3].copy(); o={'shirt':None,'trousers':None,'hair':None,'legs':[]}; mark=np.zeros((H,W),np.float32); kind=np.zeros((H,W),np.uint8)
    if n in SHIRT:
        g,o['shirt'],_=garment(d,body,skin,TOP)
        if g is not None: mark[:512,:512]=np.maximum(mark[:512,:512],g/255); kind[:512,:512][g>0]=1
    if n not in NO_TROUSERS:
        g,o['trousers'],mine=garment(d,body,skin,LEGS)
        if g is not None: g[kind[:512,:512]==1]=0; mark[:512,:512]=np.maximum(mark[:512,:512],g/255); kind[:512,:512][g>0]=2; o['legs']=sorted(mine)
    if n not in NO_HAIR:
        g,o['hair']=hair(d,A,skin)
        if g is not None: mark[:384,512:]=g/255; kind[:384,512:][g>0]=3
    keep=A[384:,512:,3].copy(); A[...,3]=np.round(255-mark*95).astype(np.uint8); A[384:,512:,3]=keep
    p=DST+f'{len(info):02d}.webp'; Image.fromarray(A).save(p,'WEBP',quality=88,method=6,alpha_quality=80,exact=True); total+=os.path.getsize(p); info[n]=o
    if len(sys.argv)>2: # a sheet to look at, everything dyed
        v=A[...,:3]/255.0; k=mark.copy(); LUM=np.array([.2126,.7152,.0722]); w=(v**2.2)@LUM; out=v.copy()
        for q,name,c in ((1,'shirt',(.03,.16,.10)),(2,'trousers',(.45,.10,.05)),(3,'hair',(.42,.20,.06))):
            if o[name]: r=np.minimum(w/(np.array(o[name])@LUM),1.9)[...,None]*np.array(c); z=((kind==q)*k)[...,None]; out=out*(1-z)+np.clip(r,0,1)**(1/2.2)*z
        c=np.asarray(Image.fromarray((out*255).astype(np.uint8)).resize((480,320))).copy(); cv2.putText(c,n.replace('_Adult_',''),(4,12),0,.4,(255,255,0),1); sheet.append(c)
if sheet:
    while len(sheet)%5: sheet.append(np.zeros_like(sheet[0]))
    Image.fromarray(np.vstack([np.hstack(sheet[i:i+5]) for i in range(0,len(sheet),5)])).save(sys.argv[2])
json.dump(info,open(WORK+'dyes.json','w')); print(round(total/1e6,2),'MB', {k:sum(1 for o in info.values() if o[k]) for k in ('shirt','trousers','hair')})
