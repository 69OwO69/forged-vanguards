"""Puts the battle emotes into index.html:  python3 tools/emotes/pack.py [PICDIR]   (PICDIR = output of bigger.py, made from pics/ = the owner's own emotes)"""
import re,os,sys,base64,io
H=os.path.dirname(os.path.abspath(__file__));p=H+'/../../index.html';s=open(p,encoding='utf8').read()
if len(sys.argv)>1:
    from PIL import Image
    o=[]
    for n in('happy','showOff','tease','threaten','angry','bored','welcome','wellPlayed'):
        a=Image.open(f'{sys.argv[1]}/{n}.png').convert('RGBA');a=a.crop(a.getbbox());m=max(a.size);q=Image.new('RGBA',(m,m));q.paste(a,((m-a.width)//2,(m-a.height)//2));b=io.BytesIO();q.save(b,'WEBP',quality=88,method=6);o.append('"data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()+'"')
    pics='['+',\n'.join(o)+']'
else:
    i=s.index('<script id="emos">');i=s.index('const PIC=',i)+10;pics=s[i:s.index(']',i)+1]
js=open(H+'/emotes.js',encoding='utf8').read().rstrip().replace('/*PICS*/[]/*END*/',pics)
s=re.sub(r'<style id="emoc">[\s\S]*?</style>\n<script id="emos">[\s\S]*?</script>\n','',s);i=s.rindex('</body>')
s=s[:i]+'<style id="emoc">\n'+open(H+'/emotes.css').read()+'</style>\n<script id="emos">'+js+'\n</script>\n'+s[i:];open(p,'w',encoding='utf8').write(s)
