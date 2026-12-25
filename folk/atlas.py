"""One picture for each person: body, head and hair side by side. Marks the shirts that can have another colour."""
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
TOP=[1,2,3,4,6,7,8,10,11,12]
# whose shirt can have other colours; the rest keep what they wear
DYE={'Female_Adult_01','Female_Adult_02','Female_Adult_08','Female_Adult_17','Male_Adult_01','Male_Adult_02','Male_Adult_06','Male_Adult_08','Male_Adult_11','Male_Adult_14','Male_Adult_16'}
info={}; total=0
for n in names:
    d=json.load(open(OUT+n+'.json')); A,skin=picture(d); body=A[:512,:512,:3]; mean=None
    if n in DYE:
        pt=np.array(d['pt']); bi=np.array(d['bi']).reshape(-1,4)[:,0]; uv=np.array(d['uv']).reshape(-1,2); ix=np.array(d['lods'][0]['ix']).reshape(-1,3); ix=ix[pt[ix[:,0]]==0]
        key={}; vid=np.array([key.setdefault((round(u*2048),round(v*2048)),len(key)) for u,v in uv]); par=list(range(len(key)))
        def f(a):
            while par[a]!=a: par[a]=par[par[a]]; a=par[a]
            return a
        for t in vid[ix]: a,b,c=map(f,t); par[b]=a; par[f(c)]=a
        isl={}; P=np.stack([uv[:,0]*512,(1-uv[:,1])*512],1)
        for t in ix:
            q=P[t]; a1,b1=q[1]-q[0],q[2]-q[0]; ar=abs(a1[0]*b1[1]-a1[1]*b1[0])/2+1e-6; e=isl.setdefault(f(vid[t[0]]),[0,0,[]]); e[0]+=ar; e[1]+=ar*np.mean([bi[k] in TOP for k in t]); e[2].append(t)
        m=np.zeros((512,512),np.uint8); every=m.copy()
        for ar,tp,ts in isl.values():
            for t in ts: cv2.fillConvexPoly(every,np.round(P[t]).astype(np.int32),255)
            if tp/ar>0.5:
                for t in ts: cv2.fillConvexPoly(m,np.round(P[t]).astype(np.int32),255)
        core0=m>0; m=cv2.dilate(m,np.ones((3,3)))>0; m|=(cv2.dilate(m.astype(np.uint8),np.ones((41,41)))>0)&(every==0)
        lab=cv2.cvtColor(body.astype(np.float32)/255,cv2.COLOR_RGB2LAB); far=np.hypot(lab[...,1]-skin[1],lab[...,2]-skin[2]); core=core0&(far>7); med=np.median(lab[core],0)
        like=np.hypot(lab[...,1]-med[1],lab[...,2]-med[2])<(14 if np.hypot(med[1],med[2])>14 else 9)
        if n=='Male_Adult_01': like=(far>9)
        g=(m&like&(far>5)).astype(np.uint8)*255
        g=cv2.morphologyEx(cv2.morphologyEx(g,cv2.MORPH_OPEN,np.ones((3,3))),cv2.MORPH_CLOSE,np.ones((7,7))); c_n,c_l,c_s,_=cv2.connectedComponentsWithStats((g>127).astype(np.uint8)); g[np.isin(c_l,[q for q in range(1,c_n) if c_s[q,4]<900])]=0; g=cv2.GaussianBlur(g,(3,3),0)
        A[:512,:512,3]=np.round(255-g/255*95).astype(np.uint8); lin=(body[g>200]/255.0)**2.2; mean=[round(float(x),4) for x in lin.mean(0)]
    # what no triangle uses costs nothing
    im=Image.fromarray(A); p=DST+f'{len(info):02d}.webp'; im.save(p,'WEBP',quality=88,method=6,alpha_quality=80,exact=True); total+=os.path.getsize(p); info[n]={'mean':mean}
json.dump(info,open(WORK+'mean.json','w')); print(total/1e6,'MB')
