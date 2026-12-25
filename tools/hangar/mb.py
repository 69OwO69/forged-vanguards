"""Mesh builder: chamfered boxes, prisms, cylinders into few big meshes (one a material). 'edge' = chamfer faces (worn metal), 'rnd' = shade of each part."""
import bpy,numpy as np,math,random
from mathutils import Matrix,Vector
class MB:
    def __init__(s): s.d={};s.M=Matrix();s.st=[];s.tri=0
    def push(s,m): s.st.append(s.M.copy());s.M=s.M@m;return s
    def pop(s): s.M=s.st.pop()
    def __enter__(s): return s
    def __exit__(s,*a): s.pop()
    def add(s,mat,V,F,E,rnd=None):
        d=s.d.setdefault(mat,[[],[],[],[],0]);r=random.random() if rnd is None else rnd;fl=s.M.determinant()<0
        d[0]+=[tuple(s.M@Vector(v)) for v in V];o=d[4]
        for f in F: d[1].append(tuple(o+i for i in (reversed(f) if fl else f)));s.tri+=len(f)-2
        d[2]+=E;d[3]+=[r]*len(F);d[4]+=len(V)
    def box(s,mat,c,z,ch=.03,rnd=None,rot=None):
        hx,hy,hz=[abs(q)/2 for q in z];ch=min(ch,hx*.8,hy*.8,hz*.8);V=[];ix={}
        for sx in(-1,1):
            for sy in(-1,1):
                for sz in(-1,1):
                    for a in range(3):
                        p=[sx*(hx-(0 if a==0 else ch)),sy*(hy-(0 if a==1 else ch)),sz*(hz-(0 if a==2 else ch))];ix[(sx,sy,sz,a)]=len(V)
                        v=Vector(p)
                        if rot is not None: v=rot@v
                        V.append((v[0]+c[0],v[1]+c[1],v[2]+c[2]))
        F=[];E=[]
        def q(k,e,n):
            f=[ix[i] for i in k];a,b,cc=[Vector(V[i]) for i in f[:3]];nn=(b-a).cross(cc-a);m=Vector(n)
            if rot is not None: m=rot@m
            F.append(f if nn.dot(m)>0 else f[::-1]);E.append(e)
        for a in range(3):
            b,cc=(a+1)%3,(a+2)%3
            for sg in(-1,1):
                k=[]
                for x,y in((-1,-1),(1,-1),(1,1),(-1,1)):
                    t=[0,0,0];t[a]=sg;t[b]=x;t[cc]=y;k.append((*t,a))
                n=[0,0,0];n[a]=sg;q(k,0,n)
            for x in(-1,1):
                for y in(-1,1):
                    k=[]
                    for w,ax in((-1,b),(1,b),(1,cc),(-1,cc)):
                        t=[0,0,0];t[a]=w;t[b]=x;t[cc]=y;k.append((*t,ax))
                    n=[0,0,0];n[b]=x;n[cc]=y;q(k,1,n)
        for sx in(-1,1):
            for sy in(-1,1):
                for sz in(-1,1): q([(sx,sy,sz,a) for a in range(3)],1,(sx,sy,sz))
        s.add(mat,V,F,E,rnd)
    def prism(s,mat,pts,y0,y1,ch=.04,rnd=None):
        """outline in x,z (counter clockwise seen from -y), from y0 (front) to y1 (back)"""
        n=len(pts);A=sum(pts[i][0]*pts[(i+1)%n][1]-pts[(i+1)%n][0]*pts[i][1] for i in range(n))
        if A<0: pts=pts[::-1]
        I=[]
        for i in range(n):
            p,q,r=Vector(pts[i-1]),Vector(pts[i]),Vector(pts[(i+1)%n]);a=(q-p).normalized();b=(r-q).normalized();na=Vector((-a.y,a.x));nb=Vector((-b.y,b.x));m=na+nb;l=m.length_squared
            k=2/max(l,.35);I.append(q+m*ch*k*.5*1.0)
        V=[(p[0],y0,p[1]) for p in I]+[(p[0],y0+ch,p[1]) for p in pts]+[(p[0],y1,p[1]) for p in pts];F=[tuple(range(n))];E=[0]
        for i in range(n):
            j=(i+1)%n;F.append((i,n+i,n+j,j));E.append(1);F.append((n+i,2*n+i,2*n+j,n+j));E.append(0)
        F.append(tuple(range(3*n-1,2*n-1,-1)));E.append(0);s.add(mat,V,F,E,rnd)
    def cyl(s,mat,a,b,r,n=16,ch=.02,r2=None,rnd=None):
        a,b=Vector(a),Vector(b);d=(b-a);L=d.length;d/=L;u=d.orthogonal().normalized();w=d.cross(u);r2=r if r2 is None else r2;ch=min(ch,L*.3,r*.5);V=[]
        for t,rr in((0,r-ch),(ch,r),(L-ch,r2),(L,r2-ch)):
            for i in range(n):
                g=2*math.pi*i/n;V.append(tuple(a+d*t+(u*math.cos(g)+w*math.sin(g))*rr))
        F=[tuple(range(n-1,-1,-1)),tuple(range(3*n,4*n))];E=[0,0]
        for k in range(3):
            for i in range(n):
                j=(i+1)%n;F.append((k*n+i,k*n+j,(k+1)*n+j,(k+1)*n+i));E.append(1 if k!=1 else 0)
        s.add(mat,V,F,E,rnd)
    def build(s,mats):
        for m,(V,F,E,R,_) in s.d.items():
            me=bpy.data.meshes.new(m);me.from_pydata(V,[],F);a=me.attributes.new('edge','FLOAT','FACE');a.data.foreach_set('value',E);a=me.attributes.new('rnd','FLOAT','FACE');a.data.foreach_set('value',R)
            me.materials.append(mats[m]);o=bpy.data.objects.new(m,me);bpy.context.scene.collection.objects.link(o)
            me.update()
        print('triangles built',s.tri)
