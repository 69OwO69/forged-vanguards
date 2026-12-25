"""Two Blender layers (EXR) -> the pictures of the hangar:  bake.py BG.exr FG.exr OUTDIR
bg.webp / fg.webp = look-around pictures (124 x 60 degrees), depth.png = how far away everything is (1/distance)."""
import OpenEXR,numpy as np,cv2,sys
from PIL import Image
def rd(f):
    n={}
    for p in OpenEXR.File(f).parts:
        for k,v in p.channels.items(): n[k]=v.pixels
    return np.array(n['ViewLayer.Combined']).astype(np.float32),np.array(n['ViewLayer.Depth.Z']).astype(np.float32)
B,Zb=rd(sys.argv[1]);F,Zf=rd(sys.argv[2]);O=sys.argv[3];a=np.clip(F[...,3:],0,1);F=F[...,:3];B=B[...,:3];h,w=Zb.shape
Zb=np.clip(Zb,1,70);yy=np.linspace(0,1,h,dtype=np.float32)[:,None]
def blur(x,s,d): 
    q=cv2.resize(x,(w//d,h//d),interpolation=cv2.INTER_AREA);return cv2.resize(cv2.GaussianBlur(q,(0,0),max(1,w/d*s)),(w,h))
C=F+B*(1-a);gl=blur(C.clip(0,6),.05,8);br=np.clip(C-1.1,0,14)
def fog(A,Z,k):
    f=1-np.exp(-np.clip(Z-20,0,60)/62);f=(f*(.55+.75*np.clip(yy*1.0,0,1)**1.2))[...,None];return A*(1-f*.72)+k*f*(np.array([.026,.031,.037],np.float32)+gl*.30)
Zf2=np.where(a[...,0]>.35,np.clip(Zf,1,70),0).astype(np.float32)
# spread the foreground's depth and colour outwards, so no edge gets a wrong neighbour
U=np.where(a>.02,F/np.maximum(a,.02),0).astype(np.float32);m=(a[...,0]>.35).astype(np.float32)
for i in range(9):
    s=2**i;q=(w//s,h//s);mm=cv2.resize(m,q,interpolation=cv2.INTER_AREA);z=cv2.resize(Zf2*m,q,interpolation=cv2.INTER_AREA);c=cv2.resize(U*m[...,None],q,interpolation=cv2.INTER_AREA)
    mm,z,c=(cv2.GaussianBlur(x,(0,0),1.2) for x in(mm,z,c));e=(m<.5)&(cv2.resize(mm,(w,h))>1e-3) if i else np.zeros((h,w),bool)
    if i==0: K=m>.5;Zo=Zf2.copy();Uo=U.copy();continue
    e=(~K)&(cv2.resize(mm,(w,h))>.004);M=np.maximum(cv2.resize(mm,(w,h)),1e-6);Zo[e]=(cv2.resize(z,(w,h))/M)[e];Uo[e]=(cv2.resize(c,(w,h))/M[...,None])[e];K|=e
Zo[~K]=30;U=np.where(a>.35,U,Uo)
G=np.zeros_like(C)
for s,k in((.0020,.10),(.0075,.055),(.026,.035)): G+=k*blur(br,s,2 if s<.004 else 8)
def tone(A):
    A=A*1.6*.72;T=np.clip(A*(2.51*A+.03)/(A*(2.43*A+.59)+.14),0,1)**(1/2.2);l=T.mean(2,keepdims=True);return (np.clip(l+(T-l)*1.08,0,1)*255+.5).astype(np.uint8)
Image.fromarray(tone(fog(B,Zb,1)+G)).save(O+'/bg.webp',quality=88,method=6)
Image.fromarray(np.dstack([tone(fog(U,Zo,1)+G),(a[...,0]*255+.5).astype(np.uint8)])).save(O+'/fg.webp',quality=90,method=6,alpha_quality=95)
# depth for a net of 512 x 248 points: 16 bit, high byte in red, low byte in green; top half = background, bottom half = foreground
gw,gh=513,249
def net(Z,near):
    s=max(1,w//512);q=cv2.erode(Z,np.ones((s*2+1,s*2+1),np.uint8));q=1/cv2.GaussianBlur(1/q,(0,0),s*(.5 if near else .8))# smooth, else edges get jagged when the camera moves
    mx,my=np.meshgrid(np.linspace(0,w-1,gw,dtype=np.float32),np.linspace(0,h-1,gh,dtype=np.float32));return cv2.remap(q,mx,my,cv2.INTER_NEAREST)
D=np.vstack([net(Zb,False),net(Zo,True)]);v=np.clip(1/D*65535*4,0,65535).astype(np.uint16)
Image.fromarray(np.dstack([v>>8,v&255,np.zeros_like(v)]).astype(np.uint8)).save(O+'/depth.png',optimize=True);print('ok',w,h)
