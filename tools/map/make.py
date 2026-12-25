"""Campaign maps as real terrain: make.py OLDMAPDIR OUTDIR [scale]   (OLDMAPDIR: p1..p5.webp = the old blueprint maps, only used for the coast and the buildings)"""
import sys,cv2,numpy as np,subprocess,os
src,out=sys.argv[1],sys.argv[2];sc=float(sys.argv[3]) if len(sys.argv)>3 else 1
for p in range(1,6):
    a=cv2.imread(f'{src}/p{p}.webp');W,H=int(3304*sc),int(2178*sc)
    g=a.max(2);b=cv2.GaussianBlur(g,(0,0),3)
    m=(b>(46 if p<5 else 40)).astype(np.uint8)
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9)));n,lb,st,_=cv2.connectedComponentsWithStats(m)
    for i in range(1,n):
        if st[i,4]<9000:m[lb==i]=0
    inv=1-m;n,lb,st,_=cv2.connectedComponentsWithStats(inv)
    for i in range(1,n):
        if st[i,4]<4000:m[lb==i]=1
    d=cv2.distanceTransform(m,cv2.DIST_L2,5)-cv2.distanceTransform(1-m,cv2.DIST_L2,5);d-=5*np.sign(d)*0
    f=a.max(2).astype(np.float32);l=np.clip((f-cv2.GaussianBlur(f,(0,0),9)-9)*4.2,0,255);l[d<26]=0
    d=cv2.resize(d,(W,H),interpolation=cv2.INTER_CUBIC)*sc;l=cv2.resize(l,(W,H),interpolation=cv2.INTER_AREA)
    d.astype(np.float32).tofile('/tmp/d.f32');l.astype(np.uint8).tofile('/tmp/l.u8')
    subprocess.check_call(['/tmp/terrain',str(p),str(W),str(H),'/tmp/d.f32','/tmp/l.u8','/tmp/o.rgb','/tmp/m.u8'])
    o=np.fromfile('/tmp/o.rgb',np.uint8).reshape(H,W,3)[:,:,::-1];cv2.imwrite(f'{out}/t{p}.png',o)
    cv2.imwrite(f'{out}/t{p}.webp',o,[cv2.IMWRITE_WEBP_QUALITY,80])
    m=np.fromfile('/tmp/m.u8',np.uint8).reshape(H,W);m=cv2.resize(m,(1652,1089) if p in(2,5) else (826,545),interpolation=cv2.INTER_AREA)
    k=np.dstack([np.full_like(m,255)]*3+[m]);cv2.imwrite(f'{out}/m{p}.webp',k,[cv2.IMWRITE_WEBP_QUALITY,60])
    print(p,'edge colour',o[2,2][::-1].tolist())
# clouds seen from above (white, alpha), tinted in the game
import subprocess as _s
def fb(n,sd,oc):
    r=np.random.default_rng(sd);t=np.zeros((n,n),np.float32);a=1
    for k in range(oc):
        m=3*2**k;g=r.random((m+3,m+3)).astype(np.float32);t+=a*cv2.resize(g,(int(n*(m+3)/m)+1,)*2,interpolation=cv2.INTER_CUBIC)[:n,:n];a*=.55
    return (t-t.min())/(t.max()-t.min())
for c in range(3):
    n=640;f=fb(n,(40,57,42)[c],7);w=fb(n,70+c,4);yy,xx=np.mgrid[0:n,0:n].astype(np.float32)/n-.5;rr=np.hypot(xx*1.05,yy*(1.7,1.4,2.0)[c])*2
    a=np.clip((f*1.15+w*.35-.5-np.clip(rr,0,2)**2*.75)*3.1,0,1);a=a*a*(3-2*a);h=cv2.GaussianBlur(f*a,(0,0),2)
    gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=5);gy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=5);l=np.clip(.86+(gx+gy)*.09,.55,1);g=(l*255).astype(np.uint8)
    cv2.imwrite(f'{out}/cl{c}.webp',np.dstack([g,g,g,(a*235).astype(np.uint8)]),[cv2.IMWRITE_WEBP_QUALITY,72])
