import cv2,numpy as np
src=cv2.imread('/tmp/swimg/7_611_bmm_523_120x120.png',-1).astype(np.float32)/255
S=640;a=src[...,3:];pm=np.concatenate([src[...,:3]*a,a],2)
pm=cv2.copyMakeBorder(pm,4,4,4,4,cv2.BORDER_CONSTANT)
N=int(round(S*128/120));u=np.clip(cv2.resize(pm,(N,N),interpolation=cv2.INTER_CUBIC),0,1)
def flow(im,s1,s2):
    J=0
    for c in range(4):
        g=cv2.GaussianBlur(im[...,c],(0,0),s1);x=cv2.Sobel(g,cv2.CV_32F,1,0,ksize=3);y=cv2.Sobel(g,cv2.CV_32F,0,1,ksize=3)
        J=J+np.stack([x*x,x*y,y*y],2)
    J=cv2.GaussianBlur(J,(0,0),s2);th=.5*np.arctan2(2*J[...,1],J[...,0]-J[...,2])+np.pi/2
    return np.cos(th),np.sin(th)
yy,xx=np.mgrid[0:N,0:N].astype(np.float32)
def lic(im,vx,vy,L):
    out=im.copy();W=1.
    for sg in(1,-1):
        px,py=xx.copy(),yy.copy();dx,dy=vx*sg,vy*sg
        for k in range(1,L+1):
            px=px+dx;py=py+dy;w=float(np.exp(-(k/(L*.5))**2))
            out+=w*cv2.remap(im,px,py,cv2.INTER_LINEAR);W+=w
            nx=cv2.remap(vx,px,py,cv2.INTER_NEAREST);ny=cv2.remap(vy,px,py,cv2.INTER_NEAREST);s=np.sign(nx*dx+ny*dy);s[s==0]=1;dx,dy=nx*s,ny*s
    return out/W
im=u
for it in range(3):
    vx,vy=flow(im,2.2,7);vx,vy=vx.astype(np.float32),vy.astype(np.float32);im=lic(im,vx,vy,16)
    # sharpen across the streaks
    b=cv2.GaussianBlur(im,(0,0),3.2);im=np.clip(im+(im-b)*.85,0,1)
im=lic(im,vx,vy,8)
al=np.clip(im[...,3:],0,1);rgb=np.clip(im[...,:3]/np.maximum(al,1e-3),0,1)
o=(N-S)//2;al=al[o:o+S,o:o+S];rgb=rgb[o:o+S,o:o+S]
np.savez('/tmp/swirl.npz',al=al,rgb=rgb)
def save(n,c,a):
    q=np.concatenate([np.clip(c,0,1)*a,a],2);m=S//2;R=292;q=cv2.resize(q[m-R:m+R,m-R:m+R],(512,512),interpolation=cv2.INTER_AREA);A=q[...,3:];cv2.imwrite(n,(np.concatenate([q[...,:3]/np.maximum(A,1e-3),A],2).clip(0,1)*255+.5).astype(np.uint8))
save('/tmp/sw_col.png',rgb,al)
lum=rgb@np.array([.114,.587,.299],np.float32);mx=rgb.max(2);mn=rgb.min(2);sat=(mx-mn)/np.maximum(mx,1e-3)
hsv=cv2.cvtColor(rgb.astype(np.float32),cv2.COLOR_BGR2HSV);H=hsv[...,0]
# light/dark along the streaks: local contrast of brightness and of the colour bands
loc=lum-cv2.GaussianBlur(lum,(0,0),16);loc2=mx-cv2.GaussianBlur(mx,(0,0),16)
Y,X=np.mgrid[0:S,0:S];r=np.hypot(X-S*.5,Y-S*.5)/(S/2)
ss=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
core=1-ss(.05,.5,r)
def ramp(t,st):
    t=np.clip(t,0,1);xs=[p for p,_ in st];return np.stack([np.interp(t,xs,[c[k]/255 for _,c in st]) for k in(2,1,0)],2).astype(np.float32)
t=.62+1.15*loc+.9*loc2+.35*(lum-.55)+.35*core
snow=ramp(t,[(0,(96,140,190)),(.3,(160,196,230)),(.55,(214,232,248)),(.78,(244,250,255)),(1,(255,255,255))])
save('/tmp/sw_snow.png',snow,al)
warm=np.clip(np.cos(np.radians(H-10))*.5+.5,0,1);w=ss(.45,.62,warm)*ss(.12,.4,sat)
w=cv2.GaussianBlur(w.astype(np.float32),(0,0),1.2)[...,None]
t2=.42+1.1*loc+.9*loc2+.25*(mx-.6)
red=ramp(t2+.12,[(0,(30,0,0)),(.35,(120,2,2)),(.65,(214,8,6)),(.85,(244,22,14)),(1,(255,60,44))]);gr=ramp(t2-.06,[(0,(12,10,12)),(.4,(48,45,47)),(.75,(98,93,94)),(1,(170,164,165))])
c=red*w+gr*(1-w);k=(1-ss(.1,.34,r))[...,None]*np.clip(.35+1.3*(1-sat)[...,None],0,1);c=c*(1-k)+k
save('/tmp/sw_god.png',c,al)
