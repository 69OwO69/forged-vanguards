#!/usr/bin/env python3
"""Sounds live in assets/audio/<id>.bin; index.html holds "@@A:<id>" references (GitHub refuses files over 100 MB).
python3 tools/audio.py add FILE.mp3        store a sound, print the reference to paste into index.html
python3 tools/audio.py out                 move sounds still pasted inline (base64) in index.html into files
python3 tools/audio.py single OUT.html     one-file copy with every sound inside (mech-foundry.html)"""
import re,base64,hashlib,os,sys
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));A=R+'/assets/audio';F=R+'/index.html'
def put(raw):
    i=hashlib.sha1(raw).hexdigest()[:10];open(f'{A}/{i}.bin','wb').write(raw);return '"@@A:'+i+'"'
def isaud(h):return h[:3]==b'ID3' or h[:2] in(b'\xff\xfb',b'\xff\xf3',b'\xff\xf2') or h[:4]==b'OggS' or(h[:4]==b'RIFF' and h[8:12]==b'WAVE')
def out(m):return put(base64.b64decode(m.group(1))) if isaud(base64.b64decode(m.group(1)[:64])[:12]) else m.group(0)
c=sys.argv[1] if len(sys.argv)>1 else ''
if c=='add':print(put(open(sys.argv[2],'rb').read()))
elif c=='out':
    s=open(F,encoding='utf8').read();open(F,'w',encoding='utf8').write(re.sub(r'"([A-Za-z0-9+/=]{20000,})"',out,s))
elif c=='single':
    s=open(F,encoding='utf8').read();s=re.sub(r'"@@A:([0-9a-f]{10})"',lambda m:'"'+base64.b64encode(open(f'{A}/{m.group(1)}.bin','rb').read()).decode()+'"',s)
    open(sys.argv[2],'w',encoding='utf8').write(s);print('one file, MB',len(s)/1e6)
else:print(__doc__)
