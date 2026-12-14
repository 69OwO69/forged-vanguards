# re-embeds tools/planet2.json (missions, wave counts, enemy designs) into index.html, keeping the planet 2 map/route data
import json
s=open('index.html').read();P=json.load(open('tools/planet2.json'))
miss=[]
for q in P['missions']:
    m={"id":q['id'],"n":q['n'],"t":q['t'],"l":q['l'],"w":q['w'],"mul":q['mul'],"r":q['r']}
    if q['boss']:m['boss']=1
    miss.append(m)
i=s.index("const P2={missions:");j=s.index("\n",i);old=s[i:j];tail=old[old.index(",n:[["):]
s=s[:i]+"const P2={missions:"+json.dumps(miss,separators=(',',':'))+",wcnt:"+json.dumps([q['waves'] for q in P['missions']])+",designs:"+json.dumps(P['designs'],separators=(',',':'))+tail+s[j:]
open('index.html','w').write(s)
