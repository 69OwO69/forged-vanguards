# redraws the APK swirl (7.611, bmmClientCC.swf image 523, 120x120) sharp at 640 px
import cv2,numpy as np
src=cv2.imread('/tmp/swimg/7_611_bmm_523_120x120.png',-1).astype(np.float32)/255
a=src[...,3:];pm=np.concatenate([src[...,:3]*a,a],2);pm=cv2.copyMakeBorder(pm,4,4,4,4,cv2.BORDER_CONSTANT)
N=1280
im=np.clip(cv2.resize(pm,(N,N),interpolation=cv2.INTER_CUBIC),0,1)
yy,xx=np.mgrid[0:N,0:N].astype(np.float32)
def tens(im,s1,s2):
    J=0
    for c in range(4):
        g=cv2.GaussianBlur(im[...,c],(0,0),s1);x=cv2.Sobel(g,cv2.CV_32F,1,0,ksize=3);y=cv2.Sobel(g,cv2.CV_32F,0,1,ksize=3);J=J+np.stack([x*x,x*y,y*y],2)
    J=cv2.GaussianBlur(J,(0,0),s2);return .5*np.arctan2(2*J[...,1],J[...,0]-J[...,2])
def lic(im,vx,vy,L):
    out=im.copy();W=1.
    for sg in(1,-1):
        px,py=xx.copy(),yy.copy();dx,dy=vx*sg,vy*sg
        for k in range(1,L+1):
            px=px+2*dx;py=py+2*dy;w=float(np.exp(-(k/(L*.5))**2));out=out+w*cv2.remap(im,px,py,cv2.INTER_LINEAR);W+=w
            nx=cv2.remap(vx,px,py,cv2.INTER_NEAREST);ny=cv2.remap(vy,px,py,cv2.INTER_NEAREST);s=np.sign(nx*dx+ny*dy);s[s==0]=1;dx,dy=nx*s,ny*s
    return out/W
K3=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(3,3))
def shock(im,n,sg):
    """hard edges: grow the bright side and the dark side towards each other, across the streaks"""
    for i in range(n):
        th=tens(im,3,9);cx,cy=np.cos(th),np.sin(th);lum=cv2.GaussianBlur(im[...,:3].mean(2)+im[...,3]*.6,(0,0),sg)
        gxx=cv2.Sobel(lum,cv2.CV_32F,2,0,ksize=5);gxy=cv2.Sobel(lum,cv2.CV_32F,1,1,ksize=5);gyy=cv2.Sobel(lum,cv2.CV_32F,0,2,ksize=5)
        g=cx*cx*gxx+2*cx*cy*gxy+cy*cy*gyy;m=(g<0)[...,None];im=np.where(m,cv2.dilate(im,K3),cv2.erode(im,K3))
    return im
def dirs(im):
    th=tens(im,4,14)+np.pi/2;return np.cos(th).astype(np.float32),np.sin(th).astype(np.float32)
for sg,n in((7,7),(5,7),(4,6)):
    vx,vy=dirs(im);im=lic(im,vx,vy,14);im=shock(im,n,sg)
vx,vy=dirs(im);im=lic(im,vx,vy,8);b=cv2.GaussianBlur(im,(0,0),2.2);im=np.clip(im+(im-b)*1.2,0,1)
# fine crisp hair lines that follow the swirl
rng=np.random.default_rng(5);nz=cv2.GaussianBlur((rng.random((N,N))).astype(np.float32),(0,0),1.6)
h=lic(nz,vx,vy,46);h=lic(h,vx,vy,30);h=(h-cv2.GaussianBlur(h,(0,0),7));h/=h.std();h=np.tanh(h*1.1)
al=np.clip((im[...,3]-.12)/.62,0,1);rgb=np.clip(im[...,:3]/np.maximum(im[...,3:],1e-3),0,1)
np.savez('/tmp/swirl2.npz',al=al,rgb=rgb,h=h)

# ---- colours: snow white (Christmas) and red/grey (God Mode Reborn)
import cv2,numpy as np
d=np.load('/tmp/swirl2.npz');al,rgb,h=d['al'],d['rgb'],d['h'];N=al.shape[0]
def save(n,c,a):
    a=a[...,None];q=np.concatenate([np.clip(c,0,1)*a,a],2);m=N//2;R=int(292*N/683);q=cv2.resize(q[m-R:m+R,m-R:m+R].astype(np.float32),(640,640),interpolation=cv2.INTER_AREA);A=q[...,3:];cv2.imwrite(n,(np.concatenate([q[...,:3]/np.maximum(A,1e-3),A],2).clip(0,1)*255+.5).astype(np.uint8))
lum=rgb@np.array([.114,.587,.299]);mx=rgb.max(2);mn=rgb.min(2);sat=(mx-mn)/np.maximum(mx,1e-3);H=cv2.cvtColor(rgb.astype(np.float32),cv2.COLOR_BGR2HSV)[...,0]
B=lambda x,s:cv2.GaussianBlur(x.astype(np.float32),(0,0),s)
nb=lambda x,s_:B(x*al,s_)/np.maximum(B(al,s_),.02);loc=((lum-nb(lum,34))+.8*(mx-nb(mx,34)));loc=np.tanh(loc*1.6)/1.6;edge=B(al,1)-B(al,9)
Y,X=np.mgrid[0:N,0:N];r=np.hypot(X-N/2,Y-N/2)/(292*N/683)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def ramp(t,st):
    xs=[p for p,_ in st];t=np.clip(t,0,1);return np.stack([np.interp(t,xs,[c[k]/255 for _,c in st]) for k in(2,1,0)],2)
core=1-ss(.06,.42,r)
rim=np.clip(-edge*0+ (1-B(al,5)),0,1)*(al>.5)      # darker towards the edge of an arm
t=.56+1.0*loc+.2*h*(1-core)+.4*core-.5*rim
save('/tmp/sw_snow.png',ramp(t,[(0,(52,104,168)),(.25,(122,170,216)),(.48,(196,221,244)),(.68,(240,248,255)),(.85,(255,255,255)),(1,(255,255,255))]),al)
warm=np.cos(np.radians(H-10))*.5+.5;w=ss(.5,.58,B(warm,3))*ss(.15,.3,B(sat,3));w=w[...,None]
t2=.52+1.0*loc+.19*h-.45*rim
red=ramp(t2,[(0,(22,0,0)),(.3,(108,0,2)),(.55,(206,8,8)),(.78,(255,34,22)),(1,(255,84,64))]);gr=ramp(t2-.08,[(0,(8,7,9)),(.35,(40,37,40)),(.6,(92,87,89)),(.85,(172,166,167)),(1,(236,232,232))])
k=((1-ss(.08,.30,r))*np.clip(.25+1.3*(1-sat),0,1))[...,None];c=(red*w+gr*(1-w))*(1-k)+k
save('/tmp/sw_god.png',c,al)
