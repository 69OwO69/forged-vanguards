"""Puts secret.js and the boss pictures (boss/*.webp) into index.html:  python3 tools/secret/pack.py"""
import re,os,base64
H=os.path.dirname(os.path.abspath(__file__));p=H+'/../../index.html';s=open(p,encoding='utf8').read();s=re.sub(r'<script id="egs">[\s\S]*?</script>\n','',s);i=s.rindex('</body>')
j=open(H+'/secret.js',encoding='utf8').read().rstrip().replace('/*PICS*/{}/*END*/','{'+','.join(k+':"data:image/webp;base64,'+base64.b64encode(open(f'{H}/boss/{k}.webp','rb').read()).decode()+'"' for k in('head','gun','side','headm','gunm','sidem'))+'}')
s=s[:i]+'<script id="egs">'+j+'\n</script>\n'+s[i:];open(p,'w',encoding='utf8').write(s)
