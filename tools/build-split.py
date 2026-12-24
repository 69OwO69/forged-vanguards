#!/usr/bin/env python3
"""Builds dist/: index.html + assets/audio/*.bin. Sounds already live in assets/audio (see tools/audio.py); any still inline are moved out here too.
index.html and assets/ are the source of truth; dist/ is generated. Run: python3 tools/build-split.py"""
import re,base64,hashlib,os,sys,shutil,time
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
assert '@@A:' in out and 'const __dec=' in out
for i in sorted(set(re.findall(r'"@@A:([0-9a-f]{10})"',out))-set(seen)):
    seen[i]=1;n+=1;shutil.copy(f'{R}/assets/audio/{i}.bin',f'{D}/assets/audio/{i}.bin')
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
    cut=out.index('</script>',out.index('const FVL='))  # the loading screen keeps its art inline: it must show at once
    out=out[:cut]+re.sub(r'data:image/(png|webp|jpeg|gif);base64,([A-Za-z0-9+/=]+)',isub,out[cut:])
    print('images moved',ni)
    # loading screen: the list of pictures to fetch first (loaders' own art excluded), and where the big script starts, so the bar shows real download progress
    k=out.index('id="fvg"');fs=[x for x in dict.fromkeys(re.findall(r'assets/img/([\w.]+)',out[out.index('</script>',out.index('const FVL=')):]))]
    assert out.count('const FVN=[0,0],FVIM="",')==1
    out=out.replace('const FVN=[0,0],FVIM="",','const FVN=[%d,%d],FVIM="%s",'%(k,out.index('</script>',k),','.join(fs)))
    # version stamp for the in-game auto-update: a hash of the page, also served as version.json
    v=hashlib.sha1(out.encode()).hexdigest()[:12];assert out.count('const FVVER="";')==1
    out=out.replace('const FVVER="";','const FVVER="'+v+'";');open(D+'/version.json','w').write('{"v":"'+v+'","at":'+str(int((time.time()+480)*1000))+'}')  # at = when every open game refreshes: 8 min after the build, so hosting + polling still leave a full 5 min countdown
    shutil.copy(R+'/terms.html',D+'/terms.html')  # terms, refunds, privacy
    shutil.copy(R+'/eco.json',D+'/eco.json')  # prices and rules: the database fetches them from here (eco_refresh)
    # security headers for the web host (Cloudflare reads _headers): no framing (clickjacking), no MIME sniffing
    open(D+'/_headers','w').write("/*\n  X-Frame-Options: DENY\n  Content-Security-Policy: frame-ancestors 'none'\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n/version.json\n  Cache-Control: no-store\n/eco.json\n  Cache-Control: no-store\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n")
open(D+'/index.html','w',encoding='utf8').write(out)
print('audio files',n,'index MB',len(out)/1e6,'audio MB',sum(os.path.getsize(f'{D}/assets/audio/{f}') for f in os.listdir(D+'/assets/audio'))/1e6)
