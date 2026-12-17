# re-embeds tools/planet1-new.json (P1N) and planet3/4/5.json (+ planetN-map.json) as const P3/P4/P5 into index.html.
# planet 2 (Cinder) is embedded by tools/embed-planet2.py. Run both after tools/gen-planets.js.
import json
s=open('index.html').read();j=lambda o:json.dumps(o,separators=(',',':'))
def put(name,val,tail=';'):
    global s
    a=s.index('const '+name+'=');e=s.index('\n',a);s=s[:a]+'const '+name+'='+j(val)+tail+s[e:]
for n in (3,4,5):
    P=json.load(open('tools/planet%d.json'%n));M=json.load(open('tools/planet%d-map.json'%n));P.update(n=M['n'],r=M['r'],ri=M['ri']);put('P%d'%n,P)
put('P1N',json.load(open('tools/planet1-new.json')),';/* planet 1 enemies (owner\'s first 6 missions kept) */')
open('index.html','w').write(s)
