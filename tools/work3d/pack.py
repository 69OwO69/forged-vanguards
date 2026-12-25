"""Puts work3d.css and work3d.js into index.html:  python3 tools/work3d/pack.py"""
import re,os
H=os.path.dirname(os.path.abspath(__file__));p=H+'/../../index.html';s=open(p,encoding='utf8').read()
s=re.sub(r'<style id="w3dc">[\s\S]*?</style>\n<script id="w3ds">[\s\S]*?</script>\n','',s);i=s.rindex('</body>')
s=s[:i]+'<style id="w3dc">\n'+open(H+'/work3d.css').read()+'</style>\n<script id="w3ds">\n'+open(H+'/work3d.js').read()+'</script>\n'+s[i:];open(p,'w',encoding='utf8').write(s)
