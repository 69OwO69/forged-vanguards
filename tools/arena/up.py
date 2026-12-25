import torch,numpy as np,cv2,sys,time
from spandrel import ModelLoader
torch.set_num_threads(2)
def load(k): return ModelLoader('cpu').load_from_file(f'/tmp/bgx/w/{k}.pth').model.eval()
def up(m,a,t=200,p=16):# BGR uint8 -> x4 float
    h,w=a.shape[:2];o=np.zeros((h*4,w*4,3),np.float32);q=cv2.copyMakeBorder(a,p,p+t,p,p+t,cv2.BORDER_REFLECT)
    with torch.inference_mode():
        for y in range(0,h,t):
            for x in range(0,w,t):
                hh,ww=min(t,h-y),min(t,w-x);c=q[y:y+hh+2*p,x:x+ww+2*p,::-1].astype(np.float32)/255
                r=m(torch.from_numpy(c.transpose(2,0,1).copy())[None])[0].clamp(0,1).numpy().transpose(1,2,0)[...,::-1]
                o[y*4:(y+hh)*4,x*4:(x+ww)*4]=r[p*4:(p+hh)*4,p*4:(p+ww)*4]
    return o
