import numpy as np, math, json, sys
from PIL import Image, ImageDraw, ImageFilter
W,H=3304,2178; rng=np.random.default_rng(int(sys.argv[1]) if len(sys.argv)>1 else 3)
# ---- nodes: 3-row serpentine with U-turns, equal arc spacing (~205px), gentle wobble
Rr=245;XL,XR=640,2660;Y0=590
poly=[]
def seg(p0,p1,n=60):
    return [(p0[0]+(p1[0]-p0[0])*t,p0[1]+(p1[1]-p0[1])*t) for t in np.linspace(0,1,n)]
LAYOUT=sys.argv[6] if len(sys.argv)>6 else 'serp'
WOB=70
if LAYOUT=='serp':
    poly+=seg((XL,Y0),(XR,Y0))
    poly+=[(XR+Rr*math.sin(a),Y0+Rr-Rr*math.cos(a)) for a in np.linspace(0,math.pi,40)]
    poly+=seg((XR,Y0+2*Rr),(XL,Y0+2*Rr))
    poly+=[(XL-Rr*math.sin(a),Y0+3*Rr-Rr*math.cos(a)) for a in np.linspace(0,math.pi,40)]
    poly+=seg((XL,Y0+4*Rr),(XR,Y0+4*Rr))
elif LAYOUT=='cols':   # Glacier: 4 vertical columns, U-turns top and bottom
    xs=[760,1360,1960,2560];YT,YB=660,1400;r=300
    for c,x in enumerate(xs):
        up=c%2==1
        poly+=seg((x,YB if up else YT),(x,YT if up else YB))
        if c<3:
            cx=x+r;cy=YT if up else YB
            poly+=[(cx-r*math.cos(a),cy-(r*math.sin(a) if up else -r*math.sin(a))) for a in np.linspace(0,math.pi,40)]
    WOB=55
elif LAYOUT=='spiral': # Nyx: inward spiral, the throne in the middle
    cx,cy=1650,1080
    for t in np.linspace(0,1,900):
        a=math.pi*0.85+t*2*math.pi*2.15;rx=1300-1020*t;ry=800-610*t
        poly.append((cx+rx*math.cos(a),cy+ry*math.sin(a)))
    WOB=25
elif LAYOUT=='zig':    # Vanta: sharp diagonal zigzag across the void
    V=[(470,560),(980,1700),(1500,520),(2020,1700),(2560,520),(2880,1500)]
    for p0,p1 in zip(V[:-1],V[1:]):poly+=seg(p0,p1,80)
    WOB=40
poly=np.array(poly);cl=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(poly,axis=0).T))])
tg=np.linspace(0,cl[-1]*(0.985 if LAYOUT=='serp' else 1),35)
pts=[]
for k,t in enumerate(tg):
    x=np.interp(t,cl,poly[:,0]);y=np.interp(t,cl,poly[:,1])
    y+=WOB*math.sin(k*0.9)+rng.normal(0,10);x+=rng.normal(0,10)
    pts.append([x,y])
# fix bosses spacing
pts=np.array(pts)
steps=[math.hypot(*(pts[i+1]-pts[i])) for i in range(len(pts)-1)]
print(len(pts),'mean step',round(np.mean(steps)),'min',round(min(steps)),'max',round(max(steps)))
pts=[tuple(p) for p in pts]
FLIP=len(sys.argv)>2 and sys.argv[2]=='flip'
TAG=sys.argv[3] if len(sys.argv)>3 else 'map3'
BASE=[int(x) for x in sys.argv[4].split(',')] if len(sys.argv)>4 else None
if FLIP:pts=[(W-x,2178-y if False else y) for x,y in pts]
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
_f=Image.fromarray(np.asarray(m).copy());_d=ImageDraw.Draw(_f);_c=pts[34];_d.ellipse([(_c[0]-285)/S,(_c[1]-285)/S,(_c[0]+285)/S,(_c[1]+285)/S],fill=255);_f=_f.filter(ImageFilter.GaussianBlur(10)).point(lambda v:255 if v>118 else 0);mm=np.asarray(_f)
M=Image.fromarray(mm).resize((W,H),Image.LANCZOS).filter(ImageFilter.GaussianBlur(3)).point(lambda v:255 if v>128 else 0)
mk=np.asarray(M)>0
# margin check
ys,xs=np.where(mk);print('land bbox',xs.min(),xs.max(),ys.min(),ys.max())
# ---- paint (no final blur)
img=np.zeros((H,W,3),np.float32)+np.array([1,1,3],np.float32)
ln=np.asarray(Image.fromarray((n*255).astype('uint8')).resize((W,H),Image.BICUBIC).filter(ImageFilter.GaussianBlur(4))).astype(np.float32)/255
fine=rng.random((H//6,W//6));fine=np.asarray(Image.fromarray((fine*255).astype('uint8')).resize((W,H),Image.BICUBIC)).astype(np.float32)/255
base=np.array(BASE,np.float32) if BASE else (np.array([14,54,112],np.float32) if FLIP else np.array([16,40,104],np.float32))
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
# ================= structures: walls, fortress, factories =================
from scipy import ndimage as ndi
def curve0(p0,p1,k):
    (x0,y0),(x1,y1)=p0,p1;mx,my=(x0+x1)/2,(y0+y1)/2;L=math.hypot(x1-x0,y1-y0)+1e-6
    nx,ny=-(y1-y0)/L,(x1-x0)/L;off=(0.12*L)*(1 if k%2==0 else -1)
    cx_,cy_=mx+nx*off,my+ny*off
    return [((1-t)**2*x0+2*(1-t)*t*cx_+t*t*x1,(1-t)**2*y0+2*(1-t)*t*cy_+t*t*y1) for t in np.linspace(0,1,24)]
RP=[]
for i in range(len(pts)-1):RP+=curve0(pts[i],pts[i+1],i)
RP=np.array(RP);NP=np.array(pts)
BOSS=[6,13,20,27,34]
def dseg(p,a,b):
    a=np.array(a);b=np.array(b);ab=b-a;t=np.clip(np.dot(np.array(p)-a,ab)/(np.dot(ab,ab)+1e-9),0,1);return np.hypot(*(np.array(p)-(a+t*ab)))
def routed(x,y):return np.min(np.hypot(RP[:,0]-x,RP[:,1]-y))
def nodeD(x,y):return np.min(np.hypot(NP[:,0]-x,NP[:,1]-y))
def landline(a,b,m=8):
    for t in np.linspace(0,1,max(8,int(math.hypot(b[0]-a[0],b[1]-a[1])/10))):
        x,y=int(a[0]+(b[0]-a[0])*t),int(a[1]+(b[1]-a[1])*t)
        if not (0<=x<W and 0<=y<H) or not mk[y,x]:return False
    return True
lay=Image.new('RGBA',(W,H),(0,0,0,0));dl=ImageDraw.Draw(lay)
LC=(120,185,255);
def rect(x,y,w_,h_,a=150,fill=40):
    dl.rectangle([x,y,x+w_,y+h_],fill=(50,100,190,fill),outline=LC+(a,),width=2)
def rsq(c,ang,h,fill,out,wd=2):
    ca,sa=math.cos(ang),math.sin(ang);pts_=[(c[0]+ca*x-sa*y,c[1]+sa*x+ca*y) for x,y in((-h,-h),(h,-h),(h,h),(-h,h))]
    dl.polygon(pts_,fill=fill);dl.line(pts_+[pts_[0]],fill=out,width=wd)
def wall(pl,gate=None):
    # subtle blueprint wall like planet 1: a chain of small outlined blocks between two thin rails; gate=(x,y) leaves an opening
    pl=[tuple(p) for p in pl];dense=[]
    for a,b in zip(pl[:-1],pl[1:]):
        L=math.hypot(b[0]-a[0],b[1]-a[1]);n=max(1,int(L/4))
        for t in range(n):dense.append((a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n,math.atan2(b[1]-a[1],b[0]-a[0])))
    dense.append((pl[-1][0],pl[-1][1],dense[-1][2] if dense else 0))
    ok=lambda p:gate is None or math.hypot(p[0]-gate[0],p[1]-gate[1])>=34
    for s_ in(-13,13):
        for p,q in zip(dense[:-1],dense[1:]):
            if ok(p) and ok(q):
                nx,ny=-math.sin(p[2]),math.cos(p[2])
                dl.line([(p[0]+nx*s_,p[1]+ny*s_),(q[0]+nx*s_,q[1]+ny*s_)],fill=LC+(80,),width=2)
    acc=0;last=None;k=0
    for p in dense:
        if last is not None:acc+=math.hypot(p[0]-last[0],p[1]-last[1])
        last=p
        if acc>=22 or k==0:
            acc=0;k+=1
            if ok(p):rsq(p,p[2],8,(50,100,190,30),LC+(150,),2)
def gatepost(g,ang):
    for s in(-1,1):
        px,py=g[0]+s*40*math.cos(ang),g[1]+s*40*math.sin(ang)
        rsq((px,py),ang,11,(50,100,190,40),LC+(190,),2)
walls=[]
# --- 1. necks between water bodies (land bridges)
water=~mk
lab,nl=ndi.label(water)
er=ndi.binary_erosion(mk,iterations=3)
bd=mk&~er
by,bx=np.where(bd);sel=np.arange(0,len(bx),14);bx,by=bx[sel],by[sel]
# water id next to each boundary point
wid=[]
for x,y in zip(bx,by):
    sub=lab[max(0,y-6):y+7,max(0,x-6):x+7];v=sub[sub>0];wid.append(np.bincount(v).argmax() if len(v) else 0)
wid=np.array(wid)
cand=[]
for i in range(len(bx)):
    d=np.hypot(bx[i+1:]-bx[i],by[i+1:]-by[i])
    for jj in np.where((d>90)&(d<470))[0]:
        j=i+1+jj
        if wid[i]==wid[j]:continue
        a,b=(bx[i],by[i]),(bx[j],by[j])
        if landline(a,b):cand.append((d[jj],a,b))
cand.sort(key=lambda c:c[0])
for d,a,b in cand:
    m=((a[0]+b[0])/2,(a[1]+b[1])/2)
    if any(math.hypot(m[0]-w_[0],m[1]-w_[1])<430 for w_,_,_ in walls):continue
    if nodeD(*m)<70 or min(dseg(n,a,b) for n in pts)<70:continue
    L_=math.hypot(a[0]-b[0],a[1]-b[1])
    if abs(b[1]-a[1])>0.75*L_ and L_>150:continue
    walls.append((m,a,b))
print('necks',len(walls),[round(math.hypot(a[0]-b[0],a[1]-b[1])) for m,a,b in walls])
for m,a,b in walls:
    # extend slightly into water edges so wall meets the coast
    ux,uy=(b[0]-a[0]),(b[1]-a[1]);L=math.hypot(ux,uy);ux/=L;uy/=L
    a2=(a[0]-ux*6,a[1]-uy*6);b2=(b[0]+ux*6,b[1]+uy*6)
    # gate where route crosses
    g=None
    q=min(RP,key=lambda p:dseg(p,a,b))
    if dseg(q,a,b)<40:g=q
    pl=[a2,((a[0]+b[0])/2+8*uy,(a[1]+b[1])/2-8*ux),b2]
    wall(pl,g)
    if g is not None:gatepost(g,math.atan2(uy,ux))
# --- 2. guard walls before the first four bosses
fort=34
for bi in BOSS[:-1]:
    c=NP[bi];prev=NP[bi-1];ax,ay=c[0]-prev[0],c[1]-prev[1];L=math.hypot(ax,ay);ax/=L;ay/=L
    # wall across the approach, 120px before the boss, perpendicular to the approach
    cx_,cy_=c[0]-ax*120,c[1]-ay*120;px,py=-ay,ax
    pl=[]
    for s in np.linspace(-170,170,13):
        x,y=cx_+px*s+ax*(-0.0006*s*s)*-1,cy_+py*s+ay*(-0.0006*s*s)*-1
        pl.append((x,y))
    # trim to land
    pl=[p for p in pl if 0<=int(p[0])<W and 0<=int(p[1])<H and mk[int(p[1]),int(p[0])]]
    g=(cx_,cy_)
    if len(pl)>2:wall(pl,g);gatepost(g,math.atan2(py,px))
# --- 3. final boss fortress (octagon, bastions, inner keep)
c=NP[fort];prev=NP[fort-1];ang0=math.atan2(c[1]-prev[1],c[0]-prev[0])
R=190
oct_=[(c[0]+R*math.cos(math.radians(22.5+45*k)),c[1]+R*math.sin(math.radians(22.5+45*k))) for k in range(8)]
gk=int(round(((math.degrees(ang0)+180-22.5)%360)/45))%8  # side facing the approach
for k in range(8):
    a,b=oct_[k],oct_[(k+1)%8]
    if k==gk:
        mid=((a[0]+b[0])/2,(a[1]+b[1])/2);v=(b[0]-a[0],b[1]-a[1]);L=math.hypot(*v);v=(v[0]/L,v[1]/L)
        wall([a,(mid[0]-v[0]*42,mid[1]-v[1]*42)]);wall([(mid[0]+v[0]*42,mid[1]+v[1]*42),b]);gatepost(mid,math.atan2(v[1],v[0]))
    else:wall([a,b])
for p in oct_:rsq(p,0.785,15,(50,100,190,45),LC+(200,),2);dl.ellipse([p[0]-6,p[1]-6,p[0]+6,p[1]+6],outline=LC+(160,),width=2)
# inner keep + barracks
dl.rectangle([c[0]-125,c[1]-125,c[0]+125,c[1]+125],outline=LC+(120,),width=2)
for k in range(8):
    a=math.radians(45*k+10);rr=150
    rect(c[0]+rr*math.cos(a)-12,c[1]+rr*math.sin(a)-9,24,18,150,60)
dl.ellipse([c[0]-95,c[1]-95,c[0]+95,c[1]+95],outline=LC+(90,),width=2)
# outer ring road + guard huts outside the fort
for k in range(12):
    a=math.radians(30*k+7);rr=R+70;x,y=c[0]+rr*math.cos(a),c[1]+rr*math.sin(a)
    if 0<x<W and 0<y<H and mk[int(y),int(x)] and routed(x,y)>45:rect(x-10,y-8,20,16,150,50)
# --- 4. factories / towns
keep=[(wm[0],wm[1]) for wm,_,_ in walls]
def free(x,y,r=0):
    if not(150<x<W-150 and 150<y<H-150):return False
    for dx in(-40,0,40):
        for dy in(-30,0,30):
            if not mk[int(y+dy),int(x+dx)]:return False
    if nodeD(x,y)<(130 if min(np.hypot(NP[BOSS,0]-x,NP[BOSS,1]-y))<200 else 95):return False
    if routed(x,y)<48:return False
    if math.hypot(x-c[0],y-c[1])<R+110:return False
    return True
def factory(x,y):
    # compound: fenced yard, long sheds, tanks, chimney
    w_,h_=rng.integers(120,200),rng.integers(80,130)
    dl.rectangle([x,y,x+w_,y+h_],outline=LC+(90,),width=2)
    for r in range(2):
        sx=x+10;sy=y+10+r*(h_//2-4)
        rect(sx,sy,int(w_*0.55),int(h_*0.28),160,60)
        for k in range(1,5):dl.line([(sx+k*int(w_*0.55)/5,sy),(sx+k*int(w_*0.55)/5,sy+int(h_*0.28))],fill=LC+(90,),width=1)
    for k in range(rng.integers(1,4)):
        tx,ty=x+w_-30,y+22+k*34
        if ty+14<y+h_:
            dl.ellipse([tx-13,ty-13,tx+13,ty+13],outline=LC+(170,),width=2);dl.ellipse([tx-5,ty-5,tx+5,ty+5],outline=LC+(120,),width=1)
    dl.rectangle([x+w_*0.62,y+8,x+w_*0.62+10,y+22],fill=(60,110,200,90),outline=LC+(170,),width=2)
def town(x,y):
    for _ in range(rng.integers(10,24)):
        a,b=x+rng.normal(0,46),y+rng.normal(0,30);s=rng.integers(8,17)
        rect(a,b,s*rng.integers(1,3),s,150,45)
def domes(x,y):  # Glacier: research domes and radar dishes
    for k in range(rng.integers(2,5)):
        a,b=x+k*48+rng.normal(0,6),y+rng.normal(0,14);r=rng.integers(16,28)
        dl.ellipse([a-r,b-r,a+r,b+r],fill=(50,100,190,45),outline=LC+(170,),width=2);dl.arc([a-r*.6,b-r*.6,a+r*.6,b+r*.6],200,340,fill=LC+(120,),width=2)
    dl.line([(x-20,y+40),(x+170,y+40)],fill=LC+(90,),width=2)
def spires(x,y):  # Nyx: tall towers with beacons
    for k in range(rng.integers(3,6)):
        a=x+k*34;h=rng.integers(40,90);dl.rectangle([a,y+60-h,a+14,y+60],fill=(50,100,190,55),outline=LC+(170,),width=2);dl.ellipse([a+1,y+52-h,a+13,y+64-h],outline=LC+(200,),width=2)
def shards(x,y):  # Vanta: crystal shards and pylons
    for k in range(rng.integers(4,8)):
        a,b=x+rng.normal(0,50),y+rng.normal(0,30);h=rng.integers(24,60);w_=rng.integers(8,18)
        dl.polygon([(a,b-h),(a+w_,b),(a,b+h*.25),(a-w_,b)],fill=(50,100,190,50),outline=LC+(180,))
def depot(x,y):
    rect(x,y,110,64,170,50)
    for k in range(1,4):dl.line([(x+k*27,y),(x+k*27,y+64)],fill=LC+(100,),width=1)
    for k in range(3):rect(x+130+k*30,y+4+(k%2)*8,22,22,150,45)
placed=[];tries=0
kinds={'cols':['g','g','t','d','g','f','t'],'spiral':['s','s','t','f','s','t','d'],'zig':['c','c','d','c','f','c','t']}.get(LAYOUT,['f','f','t','t','d','f','t','d'])
n=0
while len(placed)<34 and tries<20000:
    tries+=1;x,y=rng.integers(200,W-200),rng.integers(200,H-200)
    if not free(x,y) or not free(x+150,y+90) or not free(x+75,y+45) or min(nodeD(x+u,y+v) for u in(0,100,200) for v in(0,60,120))<110:continue
    if any(math.hypot(x-p[0],y-p[1])<215 for p in placed):continue
    if any(math.hypot(x-m[0],y-m[1])<110 for m in keep):continue
    k=kinds[n%len(kinds)];n+=1;placed.append((x,y))
    {'f':factory,'t':town,'d':depot,'g':domes,'s':spires,'c':shards}[k](x,y)
print('structures',len(placed))
# towns hugging the route (like planet 1)
tc=0
for k in range(0,len(RP),5):
    x,y=RP[k];side=1 if (k//5)%2 else -1
    tx,ty=x+side*rng.integers(55,95),y+rng.integers(-60,60)
    if not(150<tx<W-150 and 150<ty<H-150) or not mk[int(ty),int(tx)] or not mk[int(ty)+30,int(tx)+30] or not mk[int(ty)-30,int(tx)-30]:continue
    if nodeD(tx,ty)<85 or routed(tx,ty)<40 or math.hypot(tx-c[0],ty-c[1])<R+60:continue
    if any(math.hypot(tx-m[0],ty-m[1])<70 for m in keep):continue
    town(tx,ty);tc+=1
print('route towns',tc)

la=np.asarray(lay).astype(np.float32);al=(la[...,3:]/255)*mk[...,None]
img=img*(1-al)+la[...,:3]*al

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
MODE=sys.argv[5] if len(sys.argv)>5 else ''
if MODE=='nyx':
    r,g,b=img[...,0].copy(),img[...,1].copy(),img[...,2].copy();img[...,0]=0.62*b+0.2*r;img[...,1]=0.55*g;img[...,2]=b
elif MODE=='vanta':
    r,g,b=img[...,0].copy(),img[...,1].copy(),img[...,2].copy();img[...,0]=b*0.78;img[...,1]=0.3*g;img[...,2]=0.45*r+0.16*b
out=Image.fromarray(np.clip(img,0,255).astype('uint8'))
out.save('/tmp/work/gl/'+TAG+'_bg.png')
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
json.dump({'n':[[round(x),round(y)] for x,y in pts],'r':route,'ri':ri},open('/tmp/work/gl/'+TAG+'_nodes.json','w'))
# preview with nodes
pv=out.copy();dd=ImageDraw.Draw(pv)
for i,(x,y) in enumerate(pts):
    r=34 if i in(6,13,20,27,34) else 24
    dd.ellipse([x-r,y-r,x+r,y+r],fill=(6,16,60),outline=(255,90,70) if i in(6,13,20,27,34) else (120,255,150),width=5)
pv.resize((1100,725),Image.LANCZOS).save('/tmp/work/gl/'+TAG+'_prev.png')
