"""Finishes the menu pictures: sharp background, how near everything is (depth), sharp pedestal."""
import numpy as np,cv2,glob
from PIL import Image
T='/tmp/bgx/';O=T+'mout/';import os;os.makedirs(O,exist_ok=True)
o=cv2.imread(glob.glob(T+'cand/1040x491_8cac*')[0])[...,:3];n=np.load(T+'o_menu.npy');W,H=3120,1473
n=cv2.resize(n,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32);q=cv2.resize(o,(W,H),interpolation=cv2.INTER_CUBIC).astype(np.float32)
sm=lambda a:cv2.resize(cv2.GaussianBlur(cv2.resize(a,(W//6,H//6),interpolation=3),(0,0),8),(W,H));n+=sm(q)-sm(n)
m=np.zeros((H,W),np.float32);m[600:1260,2540:]=.45;m=cv2.GaussianBlur(m,(0,0),30)[...,None];n=n*(1-m)+q*m# the wire mesh on the shelf keeps its pattern
rng=np.random.default_rng(3);n+=rng.normal(0,.9,(H,W,1)).astype(np.float32)# hides colour steps in the dark
Image.fromarray(np.clip(n,0,255).astype(np.uint8)[...,::-1]).save(O+'menu.webp',quality=88,method=6)
# 0 = wall, 1 = right in front of you
D=np.zeros((491,1040),np.float32);y=np.arange(491)[:,None];D[:]=np.clip((y-440)/51,0,1)*.45
def P(v,*p): k=np.zeros_like(D,np.uint8);cv2.fillPoly(k,[np.array(p,np.int32)],1);k=cv2.dilate(k,np.ones((9,9),np.uint8));D[k>0]=np.maximum(D[k>0],v)
P(.12,(400,0),(445,0),(445,360),(400,360));P(.18,(305,330),(390,330),(390,462),(305,462));P(.35,(835,60),(1040,60),(1040,420),(835,420));P(.42,(140,412),(240,412),(240,466),(140,466))
P(.5,(690,0),(1040,0),(1040,104));P(.5,(318,0),(364,0),(364,238),(318,238));P(.6,(835,278),(945,278),(945,420),(835,420));P(.6,(968,350),(1040,350),(1040,420),(968,420))
P(.62,(0,0),(448,0),(292,44),(150,82),(0,130));P(.62,(282,0),(296,0),(296,72),(282,72));P(.75,(0,0),(156,0),(156,96),(60,134),(0,120));P(.75,(64,60),(86,60),(86,190),(64,190))
P(.85,(26,328),(122,328),(150,370),(150,400),(0,400),(0,352));P(.9,(0,352),(150,365),(155,455),(355,470),(355,491),(0,491));P(.85,(815,418),(1040,418),(1040,491),(815,491));P(1,(926,0),(960,0),(1040,96),(1040,124),(985,75))
D=cv2.GaussianBlur(D,(0,0),4.5);Image.fromarray((cv2.resize(D,(520,246),interpolation=cv2.INTER_AREA)*255).astype(np.uint8)).convert('RGB').save(O+'depth.webp',lossless=True,method=6)
p=np.load(T+('o_ped2.npy' if os.path.exists(T+'o_ped2.npy') else 'o_ped1.npy'));p=cv2.resize(p,(1800,1470),interpolation=cv2.INTER_AREA).astype(np.float32);p[...,3]=np.clip((p[...,3]-20)*255/215,0,255)
Image.fromarray(p.clip(0,255).astype(np.uint8)[...,[2,1,0,3]]).save(O+'ped.webp',quality=92,method=6,alpha_quality=100)
for f in('menu','depth','ped'): print(f,os.path.getsize(O+f+'.webp')//1024,'KB')
