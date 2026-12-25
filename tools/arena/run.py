import sys;sys.path.insert(0,'/tmp/bgx')
from up import *
import glob
G=[cv2.imread(f'in/gr{i}.webp',-1) for i in range(5)];src={}
for i,g in enumerate(G):
    best=(9e9,)
    for f in glob.glob('cand/1[56]00x[23]*.png'):
        a=cv2.imread(f,-1)
        if a.shape[2]<4: a=np.dstack([a,np.full(a.shape[:2],255,np.uint8)])
        b=cv2.resize(a,(1920,round(a.shape[0]*1920/a.shape[1])),interpolation=3).astype(float)
        for dy in range(-12,13):
            y0,y1=max(0,dy),min(g.shape[0],b.shape[0]+dy)
            if y1-y0<100: continue
            p,q=g[y0:y1].astype(float),b[y0-dy:y1-dy];d=np.abs(p[...,:3]*p[...,3:]-q[...,:3]*q[...,3:]).mean()/255
            if d<best[0]: best=(d,f,dy,a.shape)
    print('gr',i,g.shape,best,flush=True);src[i]=best
b5=cv2.imread('in/bg5.jpeg');c=cv2.imread(glob.glob('cand/1000x480*')[0])[...,:3]
r=(9e9,)
for s in np.arange(.80,1.02,.005):
    k=cv2.resize(c,None,fx=s,fy=s,interpolation=3)
    if k.shape[0]<410 or k.shape[1]<855:
        t=b5[20:360,30:min(800,k.shape[1]-20)]
    else: t=b5[20:390,20:830]
    if t.shape[0]>k.shape[0] or t.shape[1]>k.shape[1]: continue
    m=cv2.matchTemplate(k,t,cv2.TM_SQDIFF);v,_,l,_=cv2.minMaxLoc(m);v=(v/t.size)**.5
    if v<r[0]: r=(v,s,l,t.shape)
print('bg5',r,flush=True)
if len(sys.argv)>1: sys.exit()
A=load('RealESRGAN_x4plus')
for i in range(6): t=time.time();np.save(f'o_bg{i}.npy',(up(A,cv2.imread(f'in/bg{i}.jpeg') if i<5 else c)*255+.5).astype(np.uint8));print('bg',i,time.time()-t,flush=True)
for i in range(5):
    a=cv2.imread(src[i][1],-1) if src[i][0]<99 else G[i];al=a[...,3];rgb=a[...,:3].copy();m=(al<8).astype(np.uint8)
    # colour under the see-through part: spread the edge colour, so no dark or bright rim appears
    k=rgb.astype(np.float32)*(m[...,None]==0);w=(m==0).astype(np.float32);f=k.copy();W=w.copy()
    for s in(2,6,20,80): b=cv2.GaussianBlur(k,(0,0),s);bw=cv2.GaussianBlur(w,(0,0),s);h=(W<.5)&(bw>.01);f[h]=(b/np.maximum(bw,1e-4)[...,None])[h];W[h]=1
    rgb=np.clip(f,0,255).astype(np.uint8);C=(up(A,rgb)*255+.5).astype(np.uint8);X=up(A,np.dstack([al]*3)).mean(2);np.save(f'o_gr{i}.npy',np.dstack([C,(np.clip(X,0,1)*255+.5).astype(np.uint8)]));print('gr',i,flush=True)
print('ALL')
