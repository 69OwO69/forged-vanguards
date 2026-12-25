import zipfile,zlib,lzma,struct,glob,io,os,hashlib
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
O='/tmp/bgx/cand';os.makedirs(O,exist_ok=True);seen=set()
def save(im,n,raw):
    if im.width<700 or im.height<200: return
    h=hashlib.md5(raw).hexdigest()[:8]
    if h in seen: return
    seen.add(h);print(n,im.size,im.mode,len(raw)//1024,h);im.convert('RGBA' if im.mode in('RGBA','P') else 'RGB').save(f'{O}/{im.width}x{im.height}_{h}.png')
def swf(b,n):
    try:
        if b[:3]==b'CWS': d=zlib.decompress(b[8:])
        elif b[:3]==b'ZWS': d=lzma.decompress(b[12:17]+b'\xff'*8+b[17:],format=lzma.FORMAT_ALONE)
        elif b[:3]==b'FWS': d=b[8:]
        else: return
    except Exception as e: print('ERR',n,e);return
    p=(5+(d[0]>>3)*4+7)//8+4
    while p+2<=len(d):
        c,=struct.unpack_from('<H',d,p);p+=2;t=c>>6;l=c&63
        if l==63: l,=struct.unpack_from('<I',d,p);p+=4
        x=d[p:p+l];p+=l
        if t==0: break
        try:
            if t in(21,35,90):
                a=None
                if t==21: j=x[2:]
                else:
                    al,=struct.unpack_from('<I',x,2);o=6+(2 if t==90 else 0);j=x[o:o+al];a=x[o+al:]
                j=j.replace(b'\xff\xd9\xff\xd8',b'',1) if j[:4]==b'\xff\xd9\xff\xd8' else j
                im=Image.open(io.BytesIO(j));im.load()
                if a and im.format=='JPEG': im=im.convert('RGB');im.putalpha(Image.frombytes('L',im.size,zlib.decompress(a)[:im.width*im.height]))
                save(im,f'{n}#{struct.unpack("<H",x[:2])[0]}',j)
            elif t in(20,36) and x[2]==5:
                w,h=struct.unpack_from('<HH',x,3)
                if w>=700: r=zlib.decompress(x[7:]);im=Image.frombytes('RGBA',(w,h),r[:w*h*4],'raw','ARGB');save(im,f'{n}#{struct.unpack("<H",x[:2])[0]}',x)
            elif t==87 and l>1000 and x[6:9] in(b'CWS',b'FWS',b'ZWS'): swf(x[6:],n+'>')
        except Exception as e: pass
for f in sorted(glob.glob('/mnt/user-data/uploads/*.apk')):
    z=zipfile.ZipFile(f);nm=os.path.basename(f)[:28]
    for i in z.infolist():
        if i.file_size<20000: continue
        b=z.read(i)
        if b[:3] in(b'CWS',b'FWS',b'ZWS'): swf(b,nm+':'+i.filename)
        elif b[:4]==b'\x89PNG' or b[:3]==b'\xff\xd8\xff' or b[8:12]==b'WEBP' or b[:3]==b'ATF':
            if b[:3]==b'ATF': print('ATF',nm,i.filename,len(b));continue
            try: save(Image.open(io.BytesIO(b)),nm+':'+i.filename,b)
            except Exception: pass
