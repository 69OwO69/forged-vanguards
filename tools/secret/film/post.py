"""Blender pictures -> film/pics:  python post.py BOSSDIR EYEDIR smoke.pgm ROCKDIR CLOUDDIR   (outline = black with alpha, eyes = colour on black, ball = the eye)"""
import sys,os,glob
import numpy as np
from PIL import Image
B,E,S=sys.argv[1:4];O=os.path.dirname(os.path.abspath(__file__))+'/pics';os.makedirs(O,exist_ok=True)
import cv2
"""The eyes: like a T-Rex (owner): a round 3D eye on the side of the head without lids, not a flat disc in a hole. The Blender eyes only tell where and how big."""
def ball(h,n=512):
    "the bare eyeball cut to an open eye; h = how high it is (1 = round)"
    a=Image.open(E+'/ball.png').convert('RGBA');a=np.asarray(a.crop(a.getbbox()).resize((n,n),Image.LANCZOS),float);y,x=np.mgrid[0:n,0:n]/(n-1)*2-1;x=x/.94;e=h*np.clip(1-np.abs(x)**2.2,0,1)-np.abs(y);m=np.clip(e/.05,0,1)*np.clip(e/.30+.35,0,1);return a[...,:3]*(m*a[...,3]/255)[...,None]
def eyes(a,k):
    H,W=a.shape[:2];rgb=a[...,:3].astype(float);red=((rgb[...,0]>70)&(rgb[...,0]>rgb[...,2]*2)).astype('uint8');red=cv2.morphologyEx(red,cv2.MORPH_CLOSE,np.ones((15,15),np.uint8));n,_,st,c=cv2.connectedComponentsWithStats(red);b=sorted([(st[i][4],st[i],c[i]) for i in range(1,n)],key=lambda q:-q[0])
    side=k[0]=='j';b=[q for q in b if q[0]>b[0][0]*.3][:1 if side else 2];o=np.zeros((H,W,3));L=ball(1.02 if side else .8);n0=L.shape[0]
    xs=[q[2][0] for q in b];mid=sum(xs)/len(xs);pos=[]
    for _,t,(cx,cy) in b:
        w=float(max(t[2],t[3]));left=side or cx<mid   # the corner towards the snout sits lower: he looks angry
        sz=w*(1.25 if side else 1.05);ang=-17 if left and not side else 17
        if side:cx+=w*.55;cy-=w*.12
        src=L if not left else L[:,::-1];M=cv2.getRotationMatrix2D((n0/2,n0/2),ang if not side else 15,sz/n0);M[0]*=(.86 if side else .9);M[0,2]+=cx-n0/2*(.86 if side else .9);M[1,2]+=cy-n0/2
        q=cv2.warpAffine(cv2.GaussianBlur(src,(0,0),max(.01,n0/sz*.35)),M,(W,H),flags=cv2.INTER_AREA);o=np.maximum(o,q);pos.append((cx,cy,w))
    return o.clip(0,255),pos
for f in sorted(glob.glob(B+'/*.png')):
    k=os.path.basename(f)[:-4].replace('jaw','j');a=np.asarray(Image.open(f).convert('RGBA'));H,W=a.shape[:2];o,pos=eyes(a,k);al=a[...,3].copy()
    # holes in his head next to the eye are closed; the gaps between his teeth stay
    n,lb,st,c=cv2.connectedComponentsWithStats((al<128).astype('uint8'),connectivity=4)
    for i in range(1,n):
        x,y,w,h,_=st[i]
        if x>0 and y>0 and x+w<W and y+h<H and c[i][1]<max(p[1]+p[2]*1.6 for p in pos):al[cv2.dilate((lb==i).astype('uint8'),np.ones((5,5),np.uint8))>0]=255
    if k[0]=='j':   # from the side: the gap between his snout and his cheek
        ex,ey=int(pos[0][0]),int(pos[0][1])
        for y in range(ey-int(H*.02),ey+int(H*.15)):
            q=np.flatnonzero(al[y,:ex]>128)
            if len(q):al[y,q[0]:ex]=255
    s=np.zeros_like(a);s[...,3]=al;Image.fromarray(s).save(f'{O}/{k}S.webp',quality=80,alpha_quality=88,method=6)
    q=cv2.resize(o,(W//4,H//4),interpolation=cv2.INTER_AREA);g=cv2.GaussianBlur(q,(0,0),W/4*.006)*.4+cv2.GaussianBlur(q,(0,0),W/4*.02)*.6;g=cv2.resize(g,(W,H),interpolation=cv2.INTER_CUBIC)
    Image.fromarray((o+g*[1,.3,.2]).clip(0,255).astype('uint8')).save(f'{O}/{k}E.webp',quality=88,method=6)
a=Image.open(E+'/ball.png').convert('RGBA');a.crop(a.getbbox()).resize((512,512),Image.LANCZOS).save(O+'/ball.webp',quality=90,method=6)
R,C=(sys.argv[4:6]+[None]*2)[:2]   # rocks and three cloud banks (tools/ending/sky.c) made into dark dust for his entrance
for f in sorted(glob.glob(str(R)+'/rock*.png')):Image.open(f).save(f'{O}/k{f[-5]}.webp',quality=86,method=6)
for f in sorted(glob.glob(str(C)+'/cloud[0-2].png')):
    a=np.asarray(Image.open(f).convert('RGBA').resize((900,round(900*Image.open(f).height/Image.open(f).width)),Image.LANCZOS),float).copy();l=a[...,:3].mean(-1,keepdims=True)/255;a[...,:3]=(l**1.7)*[118,96,92];Image.fromarray(a.clip(0,255).astype('uint8')).save(f'{O}/d{f[-5]}.webp',quality=80,method=6)
Image.open(S).save(O+'/smoke.webp',quality=72,method=6)
print(sum(os.path.getsize(x) for x in glob.glob(O+'/*'))//1024,'KB',len(glob.glob(O+'/*')))
