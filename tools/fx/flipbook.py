# flipbooks for the Matrix guns: black -> transparent, so the colours stay red/blue on bright maps
import cv2,glob,numpy as np
from PIL import Image
S=288
def book(k,ix,cols):
    F=sorted(glob.glob(open('/tmp/mo_'+k).read().strip()+'/f*.png'));rows=-(-len(ix)//cols);out=np.zeros((rows*S,cols*S,4),np.uint8)
    for q,i in enumerate(ix):
        a=cv2.resize(cv2.imread(F[i]),(S,S),interpolation=cv2.INTER_AREA)[:,:,::-1].astype(np.float32);A=a.max(2);A=np.clip((A-3)*255/252,0,255);yy,xx=np.mgrid[0:S,0:S];d=np.maximum(abs(xx-S/2+.5),abs(yy-S/2+.5));A*=np.clip((S/2-d)/14,0,1)
        c=np.clip(a*255/np.maximum(a.max(2),1)[:,:,None],0,255);y,x=divmod(q,cols);out[y*S:y*S+S,x*S:x*S+S]=np.dstack([c,A]).astype(np.uint8)
    Image.fromarray(out,'RGBA').save(f'/tmp/fb_{k}.webp',quality=80,method=6,alpha_quality=88);import os;print(k,out.shape,len(ix),os.path.getsize(f'/tmp/fb_{k}.webp'))
C=list(range(4,34))+list(range(34,68,2));H=list(range(4,64,2))
print(len(C),len(H))
for v in 'rb': book('1'+v,C,8);book('2'+v,H,6)
