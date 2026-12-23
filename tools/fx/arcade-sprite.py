import cv2,numpy as np,sys
from PIL import Image
def make(H,out,LT=.34):
    m=np.asarray(Image.open('/tmp/ex_0.webp').convert('RGBA'));S=8;W=round(H*m.shape[1]/m.shape[0]);hh,ww=H*S,W*S
    a=m.astype(np.float32);al=a[...,3:]/255;a=cv2.resize(np.dstack([a[...,:3]*al,al]),(ww,hh),interpolation=cv2.INTER_AREA if hh<m.shape[0] else cv2.INTER_CUBIC)
    A=a[...,3];c=(a[...,:3]/np.maximum(A[...,None],1e-3)).clip(0,255).astype(np.uint8);ok=A>.5;c[~ok]=0
    f=c
    for _ in range(2):f=cv2.bilateralFilter(f,9,28,5)
    hsv=cv2.cvtColor(f,cv2.COLOR_RGB2HSV).astype(int);h,s,v=hsv[...,0],hsv[...,1],hsv[...,2]
    g=cv2.cvtColor(c,cv2.COLOR_RGB2GRAY).astype(int);line=ok&(v<40)
    red=s>105;glow=red&(h>6)&(h<30)&(v>140)
    lum=(f@np.array([.35,.5,.15]))
    # tones come from the art's own shading: red by value+paleness, metal by brightness
    tr=v*.62+(255-s)*.55
    P={1:[(74,6,38),(128,8,34),(176,14,30),(222,28,34),(250,78,66),(255,150,128)],2:[(40,38,58),(70,70,92),(104,108,128),(146,152,166),(190,198,204),(236,240,236)],3:[(196,70,16),(255,150,30),(255,214,90)]}
    r1=tr[red&~line&~glow];q1=[88,112,136,164,196];m2=~red&~line&ok
    b1=np.digitize(tr,np.percentile(r1,[9,30,56,86,96.5]));b2=np.digitize(v,[62,88,116,150,188]);b3=np.digitize(v,[190,235])
    lab=np.where(glow,30+b3,np.where(red,10+b1,20+b2)).astype(np.uint8);lab=np.where(line,1,lab);lab[~ok]=0
    cell=lab.reshape(H,S,W,S).transpose(0,2,1,3).reshape(H,W,-1);o=np.zeros((H,W),np.uint8)
    for y in range(H):
        for x in range(W):
            q=np.bincount(cell[y,x],minlength=40).astype(float);n=S*S
            if q[0]>n*.5:continue
            q[0]=0
            if q[1]>n*LT:o[y,x]=1;continue
            q[1]=0;q[30:]*=1.6
            if q.sum()==0:o[y,x]=1;continue
            M=[q[10:20].sum(),q[20:30].sum(),q[30:].sum()];k=int(np.argmax(M));o[y,x]=10*(k+1)+q[10*(k+1):10*(k+2)].argmax()
    # single stray pixels join their neighbours
    for _ in range(2):
        p=np.pad(o,1);nb=np.stack([p[1:-1,2:],p[1:-1,:-2],p[2:,1:-1],p[:-2,1:-1],p[2:,2:],p[:-2,:-2],p[2:,:-2],p[:-2,2:]])
        for y,x in zip(*np.where(((nb==o).sum(0)==0)&(o>1)&(o<30))):
            q=nb[:4,y,x];q=q[q>1]
            if len(q):o[y,x]=np.bincount(q).argmax()
    o=np.pad(o,2);I=np.zeros(o.shape+(4,),np.uint8);I[o==1]=(18,8,24,255)
    for k,r in P.items():
        for i,col in enumerate(r):I[o==10*k+i]=(*col,255)
    k=(o>0).astype(np.uint8);p=np.pad(k,1);
    edge=(cv2.erode(k,cv2.getStructuringElement(cv2.MORPH_CROSS,(3,3)))==0)&(k>0);I[edge]=(18,8,24,255)
    Image.fromarray(I).save(out);return I
ims=[make(h,f'/tmp/s5_{h}.png') for h in (120,144)]
c=Image.new('RGBA',(1500,1000),(255,255,255,255));x=10
for I in ims:
    i=Image.fromarray(I);z=940//i.height;i=i.resize((i.width*z,i.height*z),0);c.alpha_composite(i,(x,20));x+=i.width+20
c.convert('RGB').save('/tmp/px5.png')
