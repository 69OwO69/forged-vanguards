import numpy as np,cv2,glob,os
from PIL import Image
O='/tmp/bgx/out';os.makedirs(O,exist_ok=True);F={0:'1600x261',1:'1600x311',2:'1600x344',3:'1600x380',4:'1600x217'}
for i in range(6):
    a=np.load(f'/tmp/bgx/o_bg{i}.npy');old=cv2.imread(f'/tmp/bgx/in/bg{i}.jpeg');h,w=old.shape[:2];W=2800;H=round(W*h/w);a=cv2.resize(a,(W,H),interpolation=cv2.INTER_AREA)
    # same colours as before: only the very soft part is taken from the old picture
    s=60;lo=cv2.GaussianBlur(cv2.resize(old,(W//4,H//4),interpolation=3).astype(np.float32),(0,0),s/4);ln=cv2.GaussianBlur(cv2.resize(a,(W//4,H//4),interpolation=3).astype(np.float32),(0,0),s/4);d=cv2.resize(lo-ln,(W,H));print('bg',i,'colour shift',np.abs(d).mean().round(2))
    a=np.clip(a+d,0,255).astype(np.uint8);Image.fromarray(a[...,::-1]).save(f'{O}/bg{i}.webp',quality=88,method=6)
for i in range(5):
    g=cv2.imread(f'/tmp/bgx/in/gr{i}.webp',-1);n=np.load(f'/tmp/bgx/o_gr{i}.npy');W=3840;H=g.shape[0]*2;hn=round(n.shape[0]*W/n.shape[1]);n=cv2.resize(n,(W,hn),interpolation=cv2.INTER_AREA).astype(np.float32)
    o=cv2.imread(glob.glob(f'/tmp/bgx/cand/{F[i]}*')[0],-1);o=cv2.resize(o,(1920,round(o.shape[0]*1.2)),interpolation=3).astype(float);h=min(o.shape[0],g.shape[0]);pm=lambda q:(q[:h,:,:3].astype(float)*q[:h,:,3:]/255).mean((1,2))
    if i in(2,4): q=cv2.resize(cv2.imread(glob.glob(f'/tmp/bgx/cand/{F[i]}*')[0],-1),(W,hn),interpolation=cv2.INTER_LANCZOS4).astype(np.float32);v=(q[...,3:]>250);n[...,:3]=np.where(v,n[...,:3]*.62+q[...,:3]*.38,n[...,:3])# stones and snow keep their grain
    solid=(g[:h,:,3]>250).mean(1)>.97;r=np.where(solid,pm(g)/np.maximum(pm(o),.8),1);r=np.clip(r,0,1.15);r=np.convolve(np.pad(r,4,'edge'),np.ones(9)/9,'valid')
    k=int(np.argmax(solid));r[:k]=1;f=np.interp(np.arange(H)/2,np.arange(h),r);out=np.zeros((H,W,4),np.float32);m=min(H,hn);out[:m]=n[:m];out[:m,:,:3]*=f[:m,None,None];out[...,3][m:]=255
    # under the end of the old art everything is black and solid
    e=max(0,m-12);out[e:m,:,:3]*=np.linspace(1,0,m-e)[:,None,None];out[e:,:,3]=255
    print('gr',i,W,H,'fade starts',k,'min',f.min().round(2));Image.fromarray(np.clip(out,0,255).astype(np.uint8)[...,[2,1,0,3]]).save(f'{O}/gr{i}.webp',quality=88,method=6,alpha_quality=95)
