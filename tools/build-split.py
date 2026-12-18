#!/usr/bin/env python3
"""Builds dist/: index.html (small) + assets/audio/*.mp3 from the single-file game.
index.html stays the source of truth; dist/ is generated. Run: python3 tools/build-split.py"""
import re,base64,hashlib,os,sys,shutil
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s=open(R+'/index.html',encoding='utf8').read()
D=R+'/dist';shutil.rmtree(D,ignore_errors=True);os.makedirs(D+'/assets/audio')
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
open(D+'/index.html','w',encoding='utf8').write(out)
print('audio files',n,'call sites',c,'index MB',len(out)/1e6,'audio MB',sum(os.path.getsize(f'{D}/assets/audio/{f}') for f in os.listdir(D+'/assets/audio'))/1e6)
