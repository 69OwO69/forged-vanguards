"""Puts trees.css and trees.js into index.html:  python3 tools/trees/pack.py"""
import re,os
H=os.path.dirname(os.path.abspath(__file__));p=H+'/../../index.html';s=open(p,encoding='utf8').read()
s=re.sub(r'<style id="trec">[\s\S]*?</style>\n<script id="tres">[\s\S]*?</script>\n','',s);i=s.rindex('</body>')
s=s[:i]+'<style id="trec">\n'+open(H+'/trees.css').read()+'</style>\n<script id="tres">\n'+open(H+'/trees.js').read()+'</script>\n'+s[i:];open(p,'w',encoding='utf8').write(s)
