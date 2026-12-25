import sys,struct,re,os
sys.path.insert(0,'/tmp/bgx')
import extract as X
f='/tmp/itl.TYPJ/Super_Mechs-7_611_ARM/itemsLibrary3.swf';d=X.load(f);nb=d[8]>>3;i0=8+(5+4*nb+7)//8+4
S={};P={};N={};K={}
for t,i,n in X.tags(d,i0,len(d)):
    K[t]=K.get(t,0)+1
    if t in(2,22,32,83):S[struct.unpack_from('<H',d,i)[0]]=(t,i)
    if t==39:P[struct.unpack_from('<H',d,i)[0]]=(i+4,i+n)
    if t==76:
        c,=struct.unpack_from('<H',d,i);q=i+2
        for _ in range(c):
            k,=struct.unpack_from('<H',d,q);e=d.index(b'\0',q+2);N[d[q+2:e].decode().split('.')[-1]]=k;q=e+1
def place(t,i):
    b=X.B(d,i);fl=b.u8();f2=b.u8() if t==70 else 0;dep=b.u16()
    if t==70 and f2&8 or (t==70 and f2&16 and fl&2):b.p+=8*(d.index(b'\0',b.p>>3)-(b.p>>3)+1)
    ch=b.u16() if fl&2 else None;m=X.mat(b) if fl&4 else (1,0,0,1,0,0);al=1
    if fl&8:
        b.al();ha,hm=b.u(1),b.u(1);k=b.u(4);mu=[b.s(k)/256 for _ in range(4)] if hm else [1]*4;al=mu[3]
    return dep,ch,m,al
def draw(c,dep=0):
    if c in S:
        try:return X.shape(d,S[c][1],S[c][0])[1]
        except Exception as e:return f'<!-- {e} -->'
    if c not in P or dep>8:return ''
    a,e=P[c];L={}
    for t,i,n in X.tags(d,a,e):
        if t in(26,70):
            z,ch,m,al=place(t,i)
            if ch is not None:L[z]=(ch,m,al)
        if t==1:break
    return ''.join(f'<g transform="matrix(%g %g %g %g %g %g)" opacity="{al:.3f}">{draw(ch,dep+1)}</g>'%m for z,(ch,m,al) in sorted(L.items()))
if __name__=='__main__':
    print(K,len(S),len(P))
    for n,c in N.items():
        if re.match('enhancer|kit_enh',n):
            v=draw(c);v=re.sub(r'g-?\d+_(\d+_\w+)',lambda m:'g'+m[1],v);open(f'/tmp/bgx/enh/{n}.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-200 -200 400 400">'+v+'</svg>')
            if n.endswith('E') or 'kit' in n:print(n,c,len(v))
    X.BMP.clear();draw(N['enhancerFreeMechSwapE']);print('bitmaps',X.BMP)
    import zlib,io
    from PIL import Image
    for t,i,n in X.tags(d,i0,len(d)):
        if t in(20,36,21,35,90) and struct.unpack_from('<H',d,i)[0] in X.BMP:
            id_=struct.unpack_from('<H',d,i)[0]
            if t in(20,36):
                f_,w,h=struct.unpack_from('<BHH',d,i+2);r=zlib.decompress(d[i+7:i+n]);im=Image.frombytes('RGBA',(w,h),r[:w*h*4],'raw','ARGB')
            else:
                al,=struct.unpack_from('<I',d,i+2);j=d[i+6:i+6+al];im=Image.open(io.BytesIO(j)).convert('RGB');a=d[i+6+al:i+n]
                if len(a)>9: im.putalpha(Image.frombytes('L',im.size,zlib.decompress(a)))
            print(id_,t,im.size);im.save('/tmp/bgx/enh/bmp.png')
