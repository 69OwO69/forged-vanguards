import cv2,glob,numpy as np,os
from PIL import Image
# name: frames, crop (x0,y0,x1,y1 as parts of 224), cell w,h, columns
D={'ball':(range(3,63),(12,12,212,212),400,400,8),'proj':(range(62,88),(0,64,156,158),416,250,6),'nuke':(range(3,59),(0,76,224,224),576,380,7)}
for k,(ix,c,W,H,n) in D.items():
    for v in 'rb':
        F=sorted(glob.glob(open('/tmp/k_'+k+v).read().strip()+'/f*.png'));ix=list(ix);R=-(-len(ix)//n);out=np.zeros((R*H,n*W,4),np.uint8);xx,yy=np.meshgrid(np.arange(W)+.5,np.arange(H)+.5);edge=np.minimum(np.minimum(xx,W-xx),np.minimum(yy,H-yy));edge=np.clip(edge/16,0,1)
        for q,i in enumerate(ix):
            a=cv2.imread(F[i])[:,:,::-1];s=a.shape[0]/224;a=a[round(c[1]*s):round(c[3]*s),round(c[0]*s):round(c[2]*s)];a=cv2.resize(a,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32);A=np.clip((a.max(2)-3)*255/249,0,255)*edge
            col=np.clip(a*255/np.maximum(a.max(2),1)[:,:,None],0,255);y,x=divmod(q,n);out[y*H:y*H+H,x*W:x*W+W]=np.dstack([col,A]).astype(np.uint8)
        p=f'/tmp/f2_{k}{v}.webp';Image.fromarray(out,'RGBA').save(p,quality=80,method=5,alpha_quality=85);print(k+v,len(ix),out.shape,os.path.getsize(p))
