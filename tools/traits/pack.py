"""Puts traits.css, traits.js and the pictures into index.html:  python3 tools/traits/pack.py [PICDIR]"""
import re,os,sys,base64,glob
H=os.path.dirname(os.path.abspath(__file__));p=H+'/../../index.html';s=open(p,encoding='utf8').read();A=sys.argv[1:];old=''
a=s.find('<style id="trc0">')
if a>=0: b=s.index('</script>\n',a)+10;old=re.search(r'window\.TRP=\{[^}]*\};',s[a:b])[0];s=s[:a]+s[b:]
U='Critical1 Critical2 Critical3 IgnoreResistance1 IgnoreResistance2 IgnoreResistance3 ExtraAP Cooling Regeneration Repair PushPullResist FreeMechSwap ShieldDamage1 ShieldDamage2 ShieldDamage3 ShieldHeatDamage ShieldEnergyDamage ShieldResistDrain1'.split()
if A: old='window.TRP={'+','.join('%s:"data:image/webp;base64,%s"'%(n+c,base64.b64encode(open(f'{A[0]}/{n+c}.webp','rb').read()).decode()) for n in U for c in 'CDE')+'};'
i=s.rindex('</body>');s=s[:i]+'<style id="trc0">\n'+open(H+'/traits.css').read()+'</style>\n<script id="trs">'+old+'\n'+open(H+'/traits.js').read()+'</script>\n'+s[i:]
open(p,'w',encoding='utf8').write(s);print('ok')
