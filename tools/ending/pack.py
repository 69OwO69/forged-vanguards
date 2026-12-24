"""Puts the ending (ending.js + pictures) into index.html:  python pack.py PICDIR @@A:id   (PICDIR has the planet pngs, st/nb .raw and c*.raw)"""
import sys,io,base64,re,os
from PIL import Image
D,MUS=sys.argv[1],sys.argv[2];R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
def raw(n,m,w,h):return Image.frombytes(m,(w,h),open(f'{D}/{n}.raw','rb').read())
P={'st':(raw('st','RGB',2560,1600),82),'nb':(raw('nb','RGB',1600,1000),80),'c0':(raw('c3','RGBA',1600,700).resize((1400,612),1),80),'c1':(raw('c11','RGBA',1600,700).resize((1400,612),1),80)}
for k,n in(('fe','ferrum'),('ci','cinder'),('gl','glacier'),('ny','nyx'),('va','vanta')):P[k]=(Image.open(f'{D}/{n}.png').convert('RGBA'),86)
o=[]
for k,(i,q) in P.items():
    b=io.BytesIO();i.save(b,'WEBP',quality=q,method=6,alpha_quality=90);print(k,i.size,len(b.getvalue())//1024,'KB');o.append(f'{k}:"data:image/webp;base64,{base64.b64encode(b.getvalue()).decode()}"')
j=open(os.path.dirname(os.path.abspath(__file__))+'/ending.js',encoding='utf8').read()
j=j.replace('/*PICS*/{}/*END*/','{'+',\n'.join(o)+'}').replace('/*MUS*/""/*END*/','"'+MUS+'"')
p=R+'/index.html';s=open(p,encoding='utf8').read();s=re.sub(r'<script id="fvend">[\s\S]*?</script>\n','',s);i=s.rindex('</body>')
s=s[:i]+'<script id="fvend">'+j.rstrip()+'\n</script>\n'+s[i:]
for a,b in((';$("back").onclick=()=>{if(rkr)ladder();else leave()};',0),):pass
open(p,'w',encoding='utf8').write(s)
