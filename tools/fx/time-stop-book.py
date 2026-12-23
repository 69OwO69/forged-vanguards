# Time Stop flipbook: 15 pictures -> 57 (in-betweens from optical flow), plus the 3 sounds cut from the owner's file
import cv2,glob,numpy as np,subprocess
from PIL import Image
D=open('/tmp/fxd_pip').read().strip();im=Image.open(glob.glob(D+'/**/pipo-btleffect214_480.png',recursive=True)[0]).convert('RGBA')
F=[np.asarray(im.crop((x*480,y*480,x*480+480,y*480+480))).astype(np.float32) for y in range(3) for x in range(5)]
F=[np.dstack([f[...,:3]*f[...,3:]/255,f[...,3]]) for f in F]
g=lambda f:np.clip(f[...,:3].max(2),0,255).astype(np.uint8)
dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);Y,X=np.mgrid[:480,:480].astype(np.float32);O=[]
for a,b in zip(F,F[1:]):
    f=dis.calc(g(a),g(b),None);r=dis.calc(g(b),g(a),None)
    for q in range(4):
        t=q/4
        if not q:O.append(a);continue
        A=cv2.remap(a,X-t*f[...,0],Y-t*f[...,1],cv2.INTER_LINEAR);B=cv2.remap(b,X-(1-t)*r[...,0],Y-(1-t)*r[...,1],cv2.INTER_LINEAR);O.append(A*(1-t)+B*t)
O.append(F[-1]);n=8;H=-(-len(O)//n);C=440;at=np.zeros((H*C,n*C,4),np.uint8)
for i,o in enumerate(O):
    o=cv2.resize(o,(C,C),interpolation=cv2.INTER_AREA);al=o[...,3:];c=np.where(al>1,o[...,:3]*255/np.maximum(al,1),0);at[i//n*C:i//n*C+C,i%n*C:i%n*C+C]=np.dstack([c,al]).clip(0,255)
Image.fromarray(at).save('/tmp/tstop.webp',quality=80,method=5,alpha_quality=80);print(len(O),at.shape)
s=Image.new('RGB',(1320,880),(30,50,80))
for j,i in enumerate((2,6,10,14,18,22,26,30,34,38,46,56)):
    p=Image.fromarray(at[i//n*C:i//n*C+C,i%n*C:i%n*C+C]).resize((330,330));s.paste(p.resize((290,290)),(j%4*330,j//4*290),p.resize((290,290)))
s.save('/tmp/ts.png')
for i,(a,b) in enumerate(((0,4.95),(5.80,6.92),(7.53,9.6))):subprocess.run(['ffmpeg','-y','-v','error','-ss',str(a),'-to',str(b),'-i','/mnt/user-data/uploads/b7917fe1-time.MP3','-b:a','160k',f'/tmp/ts{i+1}.mp3'])
