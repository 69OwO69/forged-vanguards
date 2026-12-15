# re-embeds tools/planet3.json (+ planet3-map.json) as const P3 and tools/planet1-new.json as const P1N into index.html
import json,re
s=open('index.html').read();j=lambda o:json.dumps(o,separators=(',',':'))
P3=json.load(open('tools/planet3.json'));M=json.load(open('tools/planet3-map.json'));P3.update(n=M['n'],r=M['r'],ri=M['ri'])
for name,val in (('P3',P3),('P1N',json.load(open('tools/planet1-new.json')))):
    a=s.index('const '+name+'=');e=s.index('\n',a);tail=';/* planet 1 enemies rebuilt from Overlord Prime onward (the old ones moved to Glacier) */' if name=='P1N' else ';'
    s=s[:a]+'const '+name+'='+j(val)+tail+s[e:]
open('index.html','w').write(s)
