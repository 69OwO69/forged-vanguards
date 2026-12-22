#!/usr/bin/env python3
"""Builds dist/: index.html (small) + assets/audio/*.mp3 from the single-file game.
index.html stays the source of truth; dist/ is generated. Run: python3 tools/build-split.py"""
import re,base64,hashlib,os,sys,shutil
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s=open(R+'/index.html',encoding='utf8').read()
WEB='--web' in sys.argv
D=R+('/dist-web' if WEB else '/dist');shutil.rmtree(D,ignore_errors=True);os.makedirs(D+'/assets/audio')
seen={};n=0
def sub(m):
    global n
    b=m.group(1);h=base64.b64decode(b[:64]+'='*(-len(b[:64])%4))[:12]
    if not(h[:3]==b'ID3' or h[:2] in(b'\xff\xfb',b'\xff\xf3',b'\xff\xf2') or h[:4]==b'OggS' or(h[:4]==b'RIFF' and h[8:12]==b'WAVE')):return m.group(0)
    raw=base64.b64decode(b);i=hashlib.sha1(raw).hexdigest()[:10]
    if i not in seen:
        seen[i]=1;n+=1;open(f'{D}/assets/audio/{i}.bin','wb').write(raw)
    return '"@@A:'+i+'"'
out=re.sub(r'"([A-Za-z0-9+/=]{20000,})"',sub,s)
# decode helper: audio now comes from files
helper='''const __dec=x=>{if(typeof x=="string"&&x.startsWith("@@A:"))return new Promise((res,rej)=>{const r=new XMLHttpRequest();r.open("GET","assets/audio/"+x.slice(4)+".bin");r.responseType="arraybuffer";r.onload=()=>(r.status==200||r.status==0)&&r.response&&r.response.byteLength?AC.decodeAudioData(r.response,res,rej):rej(new Error("audio "+x+" "+r.status));r.onerror=()=>rej(new Error("audio "+x));r.send()});return AC.decodeAudioData(b64buf(x))};
'''
# insert helper at the start of the main game script
i=out.index('<script>',4000000 if False else out.index('</style>'))
# find the big game script: the script that contains "const AUD="
k=out.index('const AUD=');j=out.rfind('<script>',0,k)
# call sites: AC.decodeAudioData(b64buf(EXPR)) -> __dec(EXPR)
def fix(t):
    key='AC.decodeAudioData(b64buf(';c=0
    while True:
        p=t.find(key)
        if p<0:break
        q=p+len(key);d=1
        while d:
            ch=t[q]
            if ch=='(':d+=1
            elif ch==')':d-=1
            q+=1
        expr=t[p+len(key):q-1]
        assert t[q]==')',t[p:q+5]
        t=t[:p]+'__dec('+expr+')'+t[q+1:];c+=1
    return t,c
out,c=fix(out)
a='const dec=async b64=>{const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new Promise((res,rej)=>AC.decodeAudioData(u.buffer,res,rej))};'
assert out.count(a)==1;out=out.replace(a,'const dec=b64=>__dec(b64);')
j=out.rfind('<script>',0,out.index('const AUD='));out=out[:j+8]+helper+out[j+8:]
if WEB:
    # web hosting (Cloudflare Pages, 25 MB per file): big raster images move to files too. Not for the EXE/APK
    # build, where file:// images would taint canvases (upgrade colours read pixels).
    os.makedirs(D+'/assets/img');ni=0;seenI={}
    def isub(m):
        global ni
        if len(m.group(0))<12000:return m.group(0)
        raw=base64.b64decode(m.group(2));i=hashlib.sha1(raw).hexdigest()[:12];ext={'png':'png','webp':'webp','jpeg':'jpg','gif':'gif'}[m.group(1)]
        if i not in seenI:seenI[i]=1;ni+=1;open(f'{D}/assets/img/{i}.{ext}','wb').write(raw)
        return f'assets/img/{i}.{ext}'
    out=re.sub(r'data:image/(png|webp|jpeg|gif);base64,([A-Za-z0-9+/=]+)',isub,out)
    print('images moved',ni)
    # version stamp for the in-game auto-update: a hash of the page, also served as version.json
    v=hashlib.sha1(out.encode()).hexdigest()[:12];assert out.count('const FVVER="";')==1
    out=out.replace('const FVVER="";','const FVVER="'+v+'";');open(D+'/version.json','w').write('{"v":"'+v+'"}')
    # security headers for the web host (Cloudflare reads _headers): no framing (clickjacking), no MIME sniffing
    open(D+'/_headers','w').write("/*\n  X-Frame-Options: DENY\n  Content-Security-Policy: frame-ancestors 'none'\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n/version.json\n  Cache-Control: no-store\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n")
open(D+'/index.html','w',encoding='utf8').write(out)
print('audio files',n,'call sites',c,'index MB',len(out)/1e6,'audio MB',sum(os.path.getsize(f'{D}/assets/audio/{f}') for f in os.listdir(D+'/assets/audio'))/1e6)
