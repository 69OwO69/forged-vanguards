import numpy as np, math, json, sys
from PIL import Image, ImageDraw, ImageFilter
W,H=3304,2178; rng=np.random.default_rng(int(sys.argv[1]) if len(sys.argv)>1 else 3)
# ---- nodes: 3-row serpentine with U-turns, equal arc spacing (~205px), gentle wobble
Rr=245;XL,XR=640,2660;Y0=590
poly=[]
def seg(p0,p1,n=60):
    return [(p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]-p0[1])*t) for t in np.linspace(0,1,n)]
poly+=seg((XL,Y0),(XR,Y0))
poly+=[(XR+Rr*math.sin(a),Y0+Rr-Rr*math.cos(a)) for a in np.linspace(0,math.pi,40)]
poly+=seg((XR,Y0+2*Rr),(XL,Y0+2*Rr))
poly+=[(XL-Rr*math.sin(a),Y0+3*Rr-Rr*math.cos(a)) for a in np.linspace(0,math.pi,40)]
poly+=seg((XL,Y0+4*Rr),(XR,Y0+4*Rr))
poly=np.array(poly);cl=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(poly,axis=0).T))])
tg=np.linspace(0,cl[-1]*0.985,35)
pts=[]
for k,t in enumerate(tg):
    x=np.interp(t,cl,poly[:,0]);y=np.interp(t,cl,poly[:,1])
    y+=70*math.sin(k*0.9)+rng.normal(0,10);x+=rng.normal(0,10)
    pts.append([x,y])
# fix bosses spacing
pts=np.array(pts)
steps=[math.hypot(*(pts[i+1]-pts[i])) for i in range(len(pts)-1)]
print(len(pts),'mean step',round(np.mean(steps)),'min',round(min(steps)),'max',round(max(steps)))
pts=[tuple(p) for p in pts]
# ---- land from distance to path + noise
S=4;w,h=W//S,H//S
yy,xx=np.mgrid[0:h,0:w]
dist=np.full((h,w),1e9)
for i in range(len(pts)-1):
    ax,ay=pts[i][0]/S,pts[i][1]/S;bx,by=pts[i+1][0]/S,pts[i+1][1]/S
    for t in np.linspace(0,1,12):
        px,py=ax+(bx-ax)*t,ay+(by-ay)*t
        dist=np.minimum(dist,np.hypot(xx-px,yy-py))
# also tie rows together (peninsula bridges at row ends)
def noise(oct=4,base=6):
    out=np.zeros((h,w))
    for o in range(oct):
        g=rng.random((base*2**o+2,int(base*1.5)*2**o+2))
        im=Image.fromarray((g*255).astype('uint8')).resize((w,h),Image.BICUBIC)
        out+=np.asarray(im)/255.0/(2**o)
    return out/(2-2**(1-oct))
n=noise()
R=(170+130*(n-0.5)*2.4)/S  # radius in lowres px
land=(dist<R)
# close gaps between rows: blur+threshold
m=Image.fromarray((land*255).astype('uint8')).filter(ImageFilter.GaussianBlur(14)).point(lambda v:255 if v>118 else 0)
# island
isl=Image.new('L',(w,h),0);d=ImageDraw.Draw(isl);ix,iy=3000/S,1000/S
d.ellipse([ix-55/S*1.3,iy-150/S,ix+55/S*1.3,iy+150/S],fill=255)
isl=isl.filter(ImageFilter.GaussianBlur(5)).point(lambda v:255 if v>128 else 0)
mm=np.asarray(m)
M=Image.fromarray(mm).resize((W,H),Image.LANCZOS).filter(ImageFilter.GaussianBlur(3)).point(lambda v:255 if v>128 else 0)
mk=np.asarray(M)>0
# margin check
ys,xs=np.where(mk);print('land bbox',xs.min(),xs.max(),ys.min(),ys.max())
# ---- paint (no final blur)
img=np.zeros((H,W,3),np.float32)+np.array([1,1,3],np.float32)
ln=np.asarray(Image.fromarray((n*255).astype('uint8')).resize((W,H),Image.BICUBIC).filter(ImageFilter.GaussianBlur(4))).astype(np.float32)/255
fine=rng.random((H//6,W//6));fine=np.asarray(Image.fromarray((fine*255).astype('uint8')).resize((W,H),Image.BICUBIC)).astype(np.float32)/255
base=np.array([16,40,104],np.float32)
img[mk]=base+ (ln[mk,None]-0.5)*14 + (fine[mk,None]-0.5)*5
for lv in np.linspace(0.3,0.7,9):
    band=(np.abs(ln-lv)<0.0035)&mk
    img[band]+=np.array([6,12,26])
# small structure clusters
from PIL import ImageDraw as D
layer=Image.new('RGBA',(W,H),(0,0,0,0));dl=D.Draw(layer)
for _ in range(90):
    cx,cy=rng.integers(300,W-300),rng.integers(300,H-300)
    if not mk[cy,cx] or not mk[cy+40,cx+40] or not mk[cy-40,cx-40]:continue
    for _k in range(rng.integers(6,22)):
        a,b=cx+rng.normal(0,34),cy+rng.normal(0,22);s=rng.integers(3,9)
        dl.rectangle([a,b,a+s*rng.integers(1,3),b+s],fill=(70,120,210,int(rng.integers(40,90))))
la=np.asarray(layer).astype(np.float32);img+=la[...,:3]*(la[...,3:]/255)*mk[...,None]
# scanlines
img[::4][mk[::4]]*=1.12
# coast glow + rim
glow=np.asarray(M.filter(ImageFilter.GaussianBlur(36))).astype(np.float32)/255
edge=np.asarray(M.filter(ImageFilter.FIND_EDGES).filter(ImageFilter.GaussianBlur(2.4))).astype(np.float32)/255
img+=glow[...,None]*np.array([4,16,52])*(~mk)[...,None]*1.2
img+=np.clip(edge*3,0,1)[...,None]*np.array([40,120,235])
# inner glow
inner=np.asarray(M.filter(ImageFilter.GaussianBlur(18))).astype(np.float32)/255
img+= ((1-inner)*mk)[...,None]*np.array([8,26,70])
out=Image.fromarray(np.clip(img,0,255).astype('uint8'))
out.save('/tmp/work/map2_bg.png')
# ---- route (curved) in same format as before
def curve(p0,p1,k):
    (x0,y0),(x1,y1)=p0,p1;mx,my=(x0+x1)/2,(y0+y1)/2;L=math.hypot(x1-x0,y1-y0)+1e-6
    nx,ny=-(y1-y0)/L,(x1-x0)/L;off=(0.12*L)*(1 if k%2==0 else -1)
    cx_,cy_=mx+nx*off,my+ny*off
    return [((1-t)**2*x0+2*(1-t)*t*cx_+t*t*x1,(1-t)**2*y0+2*(1-t)*t*cy_+t*t*y1) for t in np.linspace(0,1,24)]
route=[];ri=[]
for i in range(len(pts)-1):
    P=curve(pts[i],pts[i+1],i);ri.append(len(route))
    route+=[[round(x),round(y)] for x,y in (P if i==0 else P[1:])]
ri.append(len(route)-1)
json.dump({'n':[[round(x),round(y)] for x,y in pts],'r':route,'ri':ri},open('/tmp/work/map_nodes2.json','w'))
# preview with nodes
pv=out.copy();dd=ImageDraw.Draw(pv)
for i,(x,y) in enumerate(pts):
    r=34 if i in(6,13,20,27,34) else 24
    dd.ellipse([x-r,y-r,x+r,y+r],fill=(6,16,60),outline=(255,90,70) if i in(6,13,20,27,34) else (120,255,150),width=5)
pv.resize((1100,725),Image.LANCZOS).save('/tmp/work/map2_prev.png')
