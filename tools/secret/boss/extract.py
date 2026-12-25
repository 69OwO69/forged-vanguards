"""The secret boss: torso88, topArtillery2E and sideSuperRocketLauncher2E out of Super_Mechs-7_611 (assets/itemsLibrary1.swf and 2) as SVG.
Shapes are vectors, so the picture can be made in any size."""
import sys,zlib,struct,json
def load(p):
    d=open(p,'rb').read();return d[:8]+zlib.decompress(d[8:]) if d[:3]==b'CWS' else d
class B:
    def __init__(s,d,i):s.d=d;s.p=i*8
    def u(s,n):
        v=0
        for _ in range(n):v=v<<1|(s.d[s.p>>3]>>(7-(s.p&7)))&1;s.p+=1
        return v
    def s(s,n):v=s.u(n);return v-(1<<n) if n and v>>(n-1) else v
    def al(s):s.p=(s.p+7)&~7
    def b(s,n=1):s.al();i=s.p>>3;s.p+=8*n;return s.d[i:i+n]
    def u8(s):return s.b()[0]
    def u16(s):return struct.unpack('<H',s.b(2))[0]
def tags(d,i,e):
    while i<e:
        h=struct.unpack_from('<H',d,i)[0];i+=2;t=h>>6;n=h&63
        if n==63:n=struct.unpack_from('<I',d,i)[0];i+=4
        yield t,i,n;i+=n
        if t==0:break
def rect(b):b.al();n=b.u(5);r=[b.s(n)/20 for _ in range(4)];b.al();return r
def mat(b):
    b.al();a=e=1.;r0=r1=0.
    if b.u(1):n=b.u(5);a=b.s(n)/65536;e=b.s(n)/65536
    if b.u(1):n=b.u(5);r0=b.s(n)/65536;r1=b.s(n)/65536
    n=b.u(5);x=b.s(n)/20;y=b.s(n)/20;b.al();return(a,r0,r1,e,x,y)
def shape(d,i,t):
    b=B(d,i);b.u16();bb=rect(b);v=4 if t==83 else 3 if t==32 else 2 if t==22 else 1
    if v==4:rect(b);b.u8()
    col=lambda:tuple(b.b(4)) if v>=3 else tuple(b.b(3))+(255,)
    def fill():
        k=b.u8()
        if k==0:return('c',col())
        if k in(0x10,0x12,0x13):
            m=mat(b);n=b.u8()&15;st=[]
            for _ in range(n):r=b.u8();st.append((r/255,col()))
            fp=0
            if k==0x13:fp=struct.unpack('<h',b.b(2))[0]/256
            return('l' if k==0x10 else 'r',m,st,fp)
        b.u16();mat(b);return('c',(255,0,255,255))
    def styles():
        n=b.u8()
        if n==255:n=b.u16()
        F=[fill() for _ in range(n)];n=b.u8()
        if n==255:n=b.u16()
        L=[]
        for _ in range(n):
            w=b.u16()/20
            if v==4:
                f1=b.u8();b.u8()
                if (f1>>4)&3==2:b.u16()
                L.append((w,fill() if f1&8 else ('c',col())))
            else:L.append((w,('c',col())))
        b.al();return F,L,b.u(4),b.u(4)
    F,L,nf,nl=styles();FE={};LE={};base=[0,0,0];AF=[];AL=[];x=y=0;f0=f1=ln=0
    AF+=F;AL+=L;of=ol=0
    def add(seg):
        if f0:FE.setdefault(of+f0-1,[]).append((seg[-1],)+tuple(seg[1:-1][::-1])+(seg[0],))
        if f1:FE.setdefault(of+f1-1,[]).append(tuple(seg))
        if ln:LE.setdefault(ol+ln-1,[]).append(tuple(seg))
    while 1:
        if b.u(1)==0:
            fl=b.u(5)
            if fl==0:break
            if fl&1:n=b.u(5);x=b.s(n);y=b.s(n)
            if fl&2:f0=b.u(nf)
            if fl&4:f1=b.u(nf)
            if fl&8:ln=b.u(nl)
            if fl&16:of,ol=len(AF),len(AL);F,L,nf,nl=styles();AF+=F;AL+=L
        elif b.u(1):
            n=b.u(4)+2
            if b.u(1):dx,dy=b.s(n),b.s(n)
            elif b.u(1):dx,dy=0,b.s(n)
            else:dx,dy=b.s(n),0
            add([(x,y),(x+dx,y+dy)]);x+=dx;y+=dy
        else:
            n=b.u(4)+2;c=(x+b.s(n),0);cy=y+b.s(n);cx=c[0];ax=cx+b.s(n);ay=cy+b.s(n);add([(x,y),(cx,cy),(ax,ay)]);x,y=ax,ay
    defs=[];out=[]
    def paint(f,k):
        if f[0]=='c':r,g,bl,a=f[1];return f'rgb({r},{g},{bl})',a/255
        m=f[1];s=''.join(f'<stop offset="{o:.4f}" stop-color="rgb({c[0]},{c[1]},{c[2]})" stop-opacity="{c[3]/255:.3f}"/>' for o,c in f[2]);gt='matrix(%g %g %g %g %g %g)'%m;idd=f'g{id(d)%997}_{i}_{k}'
        defs.append(f'<linearGradient id="{idd}" gradientUnits="userSpaceOnUse" x1="-819.2" x2="819.2" y1="0" y2="0" gradientTransform="{gt}">{s}</linearGradient>' if f[0]=='l' else f'<radialGradient id="{idd}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="819.2" fx="{f[3]*819.2:g}" fy="0" gradientTransform="{gt}">{s}</radialGradient>');return f'url(#{idd})',1
    P=lambda p:f'{p[0]/20:g} {p[1]/20:g}'
    def path(E):
        E=list(E);st={}
        for e in E:st.setdefault(e[0],[]).append(e)
        s='';left=len(E)
        while left:
            k=next(q for q in st if st[q]);e=st[k].pop();left-=1;s+='M'+P(e[0]);z=e[0]
            while 1:
                s+=('L'+P(e[1])) if len(e)==2 else ('Q'+P(e[1])+' '+P(e[2]))
                q=e[-1]
                if q==z or not st.get(q):break
                e=st[q].pop();left-=1
        return s
    mxf=max(list(FE)+list(LE)+[0])+1
    for k in sorted(FE):p,a=paint(AF[k],k);out.append(f'<path d="{path(FE[k])}" fill="{p}" fill-opacity="{a:.3f}" fill-rule="evenodd"/>')
    for k in sorted(LE):p,a=paint(AL[k][1],'l%d'%k);out.append(f'<path d="{path(LE[k])}" fill="none" stroke="{p}" stroke-opacity="{a:.3f}" stroke-width="{max(AL[k][0],.05):g}" stroke-linecap="round" stroke-linejoin="round"/>')
    return bb,'<defs>'+''.join(defs)+'</defs>'+''.join(out)
def lib(p):
    d=load(p);nb=d[8]>>3;i0=8+(5+4*nb+7)//8+4;C={}
    for t,i,n in tags(d,i0,len(d)):
        if t in(2,22,32,83):C[struct.unpack_from('<H',d,i)[0]]=(t,i)
    return d,C
if __name__=='__main__':
    # python3 extract.py FOLDER_WITH_itemsLibrary1/2.swf OUTDIR     head.svg = torso88, gun.svg = topArtillery2E, side.svg = sideSuperRocketLauncher2E, the same with m = paint layer (mcColor)
    A,O=sys.argv[1:3]
    for f,out,W,H,L in(('itemsLibrary1.swf','head',256.45,245.95,[(568,0,0)]),('itemsLibrary2.swf','gun',88.9,87.5,[(2475,0,0)]),('itemsLibrary2.swf','side',162.2,69.1,[(2871,0,0)]),
        ('itemsLibrary1.swf','headm',256.45,245.95,[(570,.25,0)]),('itemsLibrary2.swf','gunm',88.9,87.5,[(2477,0,0)]),('itemsLibrary2.swf','sidem',162.2,69.1,[(2873,0,7.2)])):
        d,C=lib(A+'/'+f);open(f'{O}/{out}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W*3:g}" height="{H*3:g}">'+''.join(f'<g transform="translate({x} {y})">{shape(d,C[c][1],C[c][0])[1]}</g>' for c,x,y in L)+'</svg>')
