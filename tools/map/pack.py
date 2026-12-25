"""Puts the campaign maps, worlds.js and worlds.css into index.html:  python3 tools/map/pack.py [PICDIR]   (PICDIR = output of make.py plus globe.png)"""
import re,os,sys,base64,io
H=os.path.dirname(os.path.abspath(__file__));p=H+'/../../index.html';s=open(p,encoding='utf8').read()
D=lambda b,t='webp':'data:image/'+t+';base64,'+base64.b64encode(b).decode()
if len(sys.argv)>1:
    d=sys.argv[1];R=lambda n:D(open(f'{d}/{n}.webp','rb').read())
    a=s.index('#mapw{position:absolute');a=s.index('url(data:image',a);b=s.index(')',a);s=s[:a]+'url('+R('t1')+s[b:]
    for i in range(2,6):
        m=re.search(r'P%dMAP\s*=\s*"data:image/\w+;base64,[A-Za-z0-9+/=]+"'%i,s);s=s[:m.start()]+f'P{i}MAP="'+R(f't{i}')+'"'+s[m.end():]
    from PIL import Image
    g=Image.open(d+'/globe.png');b=io.BytesIO();g.save(b,'WEBP',quality=84,method=6,alpha_quality=90)
    pics='{'+',\n'.join(f'{k}:"{R(k)}"' for k in('m1','m2','m3','m4','m5','cl0','cl1','cl2'))+',\nglb:"'+D(b.getvalue())+'"}'
else:
    i=s.index('<script id="wlds">');i=s.index('const PIC=',i)+10;pics=s[i:s.index('}',i)+1]
js=open(H+'/worlds.js',encoding='utf8').read().rstrip().replace('/*PICS*/{}/*END*/',pics)
s=re.sub(r'<style id="wldc">[\s\S]*?</style>\n<script id="wlds">[\s\S]*?</script>\n','',s);i=s.rindex('</body>')
s=s[:i]+'<style id="wldc">\n'+open(H+'/worlds.css').read()+'</style>\n<script id="wlds">'+js+'\n</script>\n'+s[i:];open(p,'w',encoding='utf8').write(s)
