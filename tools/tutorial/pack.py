"""Puts tutorial.js and tutorial.css into index.html:  python3 tools/tutorial/pack.py"""
import re,os
H=os.path.dirname(os.path.abspath(__file__));p=H+'/../../index.html';s=open(p,encoding='utf8').read()
css=open(H+'/tutorial.css',encoding='utf8').read().rstrip();js=open(H+'/tutorial.js',encoding='utf8').read().rstrip()
a=s.index('<style id="tutcss">');b=s.index('</style>',a);s=s[:a]+'<style id="tutcss">\n'+css+'\n'+s[b:]
a=s.index('<div id="tut" ');a=s.index('<script',a);b=s.index('</script>',a);s=s[:a]+'<script id="tutjs">\n'+js+'\n'+s[b:]
open(p,'w',encoding='utf8').write(s)
