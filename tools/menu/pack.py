"""Puts the menu's mouse movement and pictures into index.html:  python3 tools/menu/pack.py [PICDIR]"""
import re,os,sys,base64
H=os.path.dirname(os.path.abspath(__file__));p=H+'/../../index.html';s=open(p,encoding='utf8').read();A=sys.argv[1:]
d=lambda f:'data:image/webp;base64,'+base64.b64encode(open(os.path.join(A[0],f),'rb').read()).decode()
old='';a=s.find('<style id="mlc">')
if a>=0: b=s.index('</script>\n',a)+10;m=re.search(r'window\.MLD="[^"]*";',s[a:b]);old=m[0];s=s[:a]+s[b:]
if A:
    old='window.MLD="%s";'%d('depth.webp')
    i=s.index('#menu,#work,#camp,#store,#prof,#quest{');i=s.index('url(',i)+4;j=s.index(')',i);s=s[:i]+d('menu.webp')+s[j:]
    i=s.index('const PED=new Image();PED.src="')+31;j=s.index('"',i);s=s[:i]+d('ped.webp')+s[j:]
i=s.rindex('</body>');s=s[:i]+'<style id="mlc">#mbg3{position:absolute;inset:0;width:100%;height:100%;display:block;background:none}#menu #mc{background:none!important;touch-action:none}</style>\n<script id="mls">'+old+'\n'+open(H+'/look.js').read()+'</script>\n'+s[i:]
open(p,'w',encoding='utf8').write(s);print('ok')
