# Battle Pass icon: APK 7.611 image 494 rebuilt from the big chest parts (1018, 1019) + its coins
import cv2,numpy as np
D='/tmp/swimg/7_611_bmm_';rd=lambda n:cv2.imread(D+n+'.png',-1).astype(np.float32)/255
o=rd('494_184x79');base=rd('1018_486x134');lid=rd('1019_486x92')
for n,i in(('base',base),('lid',lid)):
    a=i[...,3]>.5;print(n,np.where(a.any(1))[0][[0,-1]],np.where(a.any(0))[0][[0,-1]])
a=o[...,3]>.5;print([ (y,*np.where(a[y])[0][[0,-1]]) for y in range(0,79,6) if a[y].any()])
# find scale and place of each part in the small picture
def fit(p,ys):
    best=(9,)
    for w in np.arange(110,132,1.):
        k=w/486;q=cv2.resize(p,(int(round(486*k)),int(round(p.shape[0]*k))),interpolation=cv2.INTER_AREA)
        for y in ys:
            for x in range(20,42):
                h=min(q.shape[0],58-y)
                if h<10 or x+q.shape[1]>184:continue
                t=o[y:y+h,x:x+q.shape[1]];m=q[:h,:,3:]>.9
                e=float((abs(t[...,:3]-q[:h,:,:3])*m).sum()/m.sum()/3)
                if e<best[0]:best=(e,w,x,y)
    return best
print('lid',fit(lid,range(0,10)));print('base',fit(base,range(12,34)))
cv2.imwrite('/tmp/c8.png',cv2.resize((np.concatenate([o[...,:3]*o[...,3:]+.2*(1-o[...,3:])],2)*255).astype(np.uint8),None,fx=8,fy=8,interpolation=cv2.INTER_CUBIC))
K=486/124.5;W,H=int(round(184*K)),int(round(79*K));P=8
pad=lambda i:cv2.copyMakeBorder(i,P,0,P,P,cv2.BORDER_CONSTANT)
pm=np.concatenate([o[...,:3]*o[...,3:],o[...,3:]],2)
up=np.clip(cv2.resize(pm,(W,H),interpolation=cv2.INTER_CUBIC),0,1)
exec(open(__file__.replace('bp-chest','swirl-flow')).read().split("yy,xx=")[0].split("def flow")[1].join(["def flow",""]))
N0=(H,W);yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
exec("def lic"+open(__file__.replace('bp-chest','swirl-flow')).read().split("def lic")[1].split("\nim=u")[0])
im=up
for it in range(3):
    vx,vy=flow(im,1.6,3.2);im=lic(im,vx.astype(np.float32),vy.astype(np.float32),7);b=cv2.GaussianBlur(im,(0,0),2.4);im=np.clip(im+(im-b)*.8,0,1)
coins=im
ch=np.zeros((H,W,4),np.float32)
def put(p,x,y):
    x=int(round(x*K));y=int(round(y*K));q=np.concatenate([p[...,:3]*p[...,3:],p[...,3:]],2);h=min(p.shape[0],H-y);d=ch[y:y+h,x:x+486];d[:]=q[:h]+d*(1-q[:h,:,3:])
put(base,29.9,21);put(lid,29.9,1.7)
a=ch[...,3];ring=cv2.GaussianBlur(cv2.dilate(a,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(11,11))),(0,0),1.0);cy=np.array([233,164,47],np.float32)/255
c2=np.concatenate([np.ones((H,W,3),np.float32)*cy*ring[...,None],ring[...,None]],2);ch=ch+c2*(1-ch[...,3:])
top=[(0,56),(14,50),(19,45.5),(27,43.6),(32.5,46),(34,51.5),(38,54.8),(41.5,54.2),(49,53.6),(55,54.6),(70,54),(88,54.4),(104,53.8),(114,51.5),(124,49),(131,51.5),(134,54),(144,54.4),(148,51.8),(152,50.3),(160,51),(168,55),(184,66)]
poly=np.array(top+[(184,80),(0,80)],np.float32)*K
m=np.zeros((H*2,W*2),np.uint8);cv2.fillPoly(m,[(poly*2).astype(np.int32)],255);m=cv2.GaussianBlur(cv2.resize(m,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255,(0,0),2.6)[...,None]
# a soft shadow of the chest on the coins
c=coins*m;out=c+ch*(1-c[...,3:])
A=out[...,3:];cv2.imwrite('/tmp/bpchest.png',(np.concatenate([out[...,:3]/np.maximum(A,1e-3),A],2).clip(0,1)*255+.5).astype(np.uint8))
cv2.imwrite('/tmp/c4.png',cv2.resize((np.concatenate([o[...,:3]*o[...,3:]+.2*(1-o[...,3:])],2)*255).astype(np.uint8),(W,H),interpolation=cv2.INTER_CUBIC))
