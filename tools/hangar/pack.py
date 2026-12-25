"""Puts hangar.css, hangar.js and the pictures into index.html:  python3 tools/hangar/pack.py [PICDIR]   (off:  pack.py --remove)"""
import re,os,sys,base64
H=os.path.dirname(os.path.abspath(__file__));p=H+'/../../index.html';s=open(p,encoding='utf8').read();A=sys.argv[1:]
a=s.find('<style id="hgc">');old=''
if a>=0:
    b=s.index('</script>\n',s.index('<script id="hgs">',a))+10;m=re.search(r'window\.HGP=\{[^}]*\};',s[a:b]);old=m[0] if m else '';s=s[:a]+s[b:]
if '--remove' not in A:
    if A:
        d=lambda f,t:'data:image/%s;base64,'%t+base64.b64encode(open(os.path.join(A[0],f),'rb').read()).decode();old='window.HGP={bg:"%s",fg:"%s",dp:"%s"};'%(d('bg.webp','webp'),d('fg.webp','webp'),d('depth.png','png'))
    i=s.rindex('</body>');s=s[:i]+'<style id="hgc">\n'+open(H+'/hangar.css').read()+'</style>\n<script id="hgs">'+old+'\n'+open(H+'/hangar.js').read()+'</script>\n'+s[i:]
open(p,'w',encoding='utf8').write(s);print('ok')
