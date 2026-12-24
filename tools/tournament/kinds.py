# sorts every gun by how it works in the game (dump: tools/tournament/dump.js -> /tmp/guns.json), prints how strong each kind is
import json,re,sys
G=json.load(open('/tmp/guns.json'))
def kind(w):
    n=w['n'].lower();pj=w['pj']
    if w.get('drone'):return 'drone'
    if w.get('hook'):return 'hook'
    if w.get('chrg'):return 'charge'
    if w.get('melee'):return 'melee'
    if w.get('shotgun'):return 'shotgun'
    if w.get('flm'):return 'flame'
    if re.search('shredder|needle|flechette|fixed point|machine gun|chain gun|minigun|ultimate gun|mac gun|lin gun|win gun|spammer',n) and 'beam' not in n:return 'machine'
    if w.get('nova') or pj.startswith('laser'):return 'laser'
    if w.get('orb') or 'cannon' in n or 'nova' in n:return 'cannon'
    if w.get('rkp') or re.search('grenade|launcher',n):return 'rocket'
    return 'blaster'
if __name__=='__main__':
    D={}
    for w in G:D.setdefault(kind(w),[]).append(w)
    def show(n,L):
        a=sorted(w['d'] for w in L);q=lambda z:a[int((len(a)-1)*z)]
        t=sorted(L,key=lambda w:-w['d'])[:7]
        print(f"{n:9} {len(L):3} mid {q(.5):.0f} p80 {q(.8):.0f} p90 {q(.9):.0f} max {a[-1]:.0f} | types "+'/'.join(str(sum(w['ty']==x for w in L)) for x in('phys','fire','energy'))+' | '+', '.join(f"{w['n']} {w['d']:.0f}"+(f"(u{w['uses']})" if w.get('uses') else '') for w in t))
    for k,L in sorted(D.items(),key=lambda x:-len(x[1])):show(k,L)
    g=[w for w in G if kind(w) not in('drone','hook','charge')]
    print();show('all guns',g);show('no limit',[w for w in g if not w.get('uses')]);show('limited',[w for w in g if w.get('uses')])
    for n,f in(('1 shot',lambda w:w['s']==1 and not w.get('melee')),('2-4',lambda w:2<=w['s']<=4),('5+',lambda w:w['s']>=5),('pull',lambda w:w['pull']>0),('push',lambda w:w['push']>0),('not mythic',lambda w:not w.get('my')),('max>=5',lambda w:w['max']>=5),('min>=5',lambda w:w['max']>=7),('max<=2',lambda w:w['max']<=2),('min<=2',lambda w:w['min']<=2),('heats',lambda w:w.get('hd')),('drains',lambda w:w.get('ed'))):show(n,[w for w in g if f(w)])
    print([w['n'] for w in D['blaster']])
