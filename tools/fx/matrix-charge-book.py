# Big Impact A (number 5) as the Matrix guns' charge: filmed at 120 fps; the first half (rings -> ball) in slow motion for the 1 s charge, the burst at normal speed. 90 pictures, 400 px
import cv2,glob,numpy as np,os
from PIL import Image
H=W=400;n=10
for v in 'rb':
    F=sorted(glob.glob(open('/tmp/k_imp'+v).read().strip()+'/f*.png'));I=[cv2.imread(f) for f in F]
    s=[int((a.max(2)>40)[380:516,380:516].sum()) for a in I];print(v,len(F),' '.join(f'{i}:{x}' for i,x in enumerate(s) if i%6==0))
    ix=list(range(5,65))+list(range(65,125,2));R=-(-len(ix)//n);out=np.zeros((R*H,n*W,4),np.uint8);x,y=np.meshgrid(np.arange(W)+.5,np.arange(H)+.5);r=np.hypot(x-W/2,y-H/2);edge=np.clip((200-r)/14,0,1)
    for q,i in enumerate(ix):
        a=cv2.resize(I[i][118:778,118:778,::-1],(W,H),interpolation=cv2.INTER_AREA).astype(np.float32);A=np.clip((a.max(2)-3)*255/249,0,255)*edge;col=np.clip(a*255/np.maximum(a.max(2),1)[:,:,None],0,255);yy,xx=divmod(q,n);out[yy*H:yy*H+H,xx*W:xx*W+W]=np.dstack([col,A]).astype(np.uint8)
    p=f'/tmp/imp{v}.webp';Image.fromarray(out,'RGBA').save(p,quality=80,method=5,alpha_quality=85);print(out.shape,os.path.getsize(p))
