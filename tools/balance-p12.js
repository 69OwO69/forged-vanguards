/* Balance bot: simulates mech-vs-mech duels with the game's own enemy AI (aiApk) on both sides and reports win rates.
   Approximate (no drones, teleports, stomps, heat/energy damage or boss phases) - use it to compare levels, not as a replica of a fight.
   usage: NODE_PATH=$(npm root -g) node tools/balance-p12.js [runs=60] [out.json] */
const {chromium}=require('playwright');
const RUNS=+process.argv[2]||60,OUT=process.argv[3]||'/tmp/work/balance.json';
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file:///home/claude/forged-vanguards/index.html');await p.waitForTimeout(3500);
await p.evaluate(()=>{
  const rnd=(a,b)=>a+Math.random()*(b-a);
  window.__prep=m=>{m.x=0;m.did=false;m.used=[];m.wuse={};m.heat=m.heat||0;m.en=m.enCap||m.en;m.am=m.amMax!=null?m.amMax:m.am;m.ra=m.raMax!=null?m.raMax:m.ra;m.hp=m.hp;return m};
  window.__duel=(P,E)=>{
    B={egg:0,sms:[],tl:{p:1,e:2},stall:0,gas:0,over:false};
    __prep(P);__prep(E);P.x=4;E.x=7;P.hpMax=P.hp;E.hpMax=E.hp;
    const sides={p:P,e:E};let turn="p",tl={p:1,e:2};
    for(let round=0;round<80;round++){
      const a=sides[turn],d=sides[turn=="p"?"e":"p"];B.tl=tl;
      a.used=[];a.did=false;
      /* overheated at the start of the turn: lose one or all actions */
      if(a.heat>a.hc){const one=a.heat-a.cool<=a.hc,ap=one?1:2;a.heat-=Math.min(a.heat,a.cool*ap);tl[turn]=one?Math.max(1,tl[turn]-1):0}
      let guard=0;
      while(tl[turn]>0&&guard++<8){
        let act;try{act=aiApk(a,d)}catch(e){act={t:"p"}}
        if(!act||act.t=="p"||act.t=="H"){const c=Math.min(a.heat,a.cool);a.heat-=c;break}
        if(act.t=="g"){let any=false;for(const i of act.ix){const w=a.weps[i];if(!w||a.used[i])continue;any=true;a.used[i]=true;
            const n=w.shots||1,lo=w.dr?w.dr[0]:w.dmg,hi=w.dr?w.dr[1]:w.dmg,tot=Math.round(rnd(lo,hi)*n),rv=rsOf(d,w),ar=1-(d.res||0)/100;
            d.hp-=Math.max(1,Math.floor(Math.max(0,tot-rv)*ar));
            if(w.hd)d.heat+=w.hd;if(w.ed)d.en=Math.max(0,d.en-w.ed);if(w.cd)d.heat=Math.max(0,d.heat-w.cd);
            a.en-=w.en||0;a.heat+=w.ht||0;a.am=(a.am||0)-(w.am||0);a.ra=(a.ra||0)-(w.ra||0);if(w.uses)a.wuse[i]=(a.wuse[i]||0)+1}
          if(!any)break}
        else if(act.t=="m"||act.t=="T"){a.x=act.x}
        else if(act.t=="d"){a.don=true}
        else if(act.t=="S"){const sp=SP(a);d.hp-=Math.max(1,Math.round(rnd(sp.dmg[0],sp.dmg[1])));a.en-=sp.en||0;a.stUsed=true}
        else break;
        tl[turn]--;
        if(d.hp<=0)return turn;
      }
      /* drone volley at the end of the turn */
      if(a.don){const dw=a.weps.find(w=>w.drone);if(dw){const n=dw.shots||1,lo=dw.dr?dw.dr[0]:dw.dmg,hi=dw.dr?dw.dr[1]:dw.dmg;d.hp-=Math.max(1,Math.round(rnd(lo,hi)*n*.7));if(d.hp<=0)return turn}}
      a.en=Math.min(a.en+a.enMax,a.enCap||a.enMax*2);
      turn=turn=="p"?"e":"p";tl[turn]=(turn=="e"&&sides.e.t3)?3:2;
    }
    return "draw"};
});
/* planet 1 + planet 2 in one round robin: the last enemy of every mission (boss for boss missions); builds each once and clones it for every duel */
const R=await p.evaluate(({RUNS})=>{
  const wl=document.getElementById("wl");if(wl)wl.remove();show("menu");
  const E=[];for(const pl of [0,1]){setPlanet(pl);for(let i=0;i<MIS.length;i++){if(MIS[i].swarm)continue;const e=mqEnemy(i,WV(i).length-1,0);E.push({pl,i,n:MIS[i].n,boss:!!MIS[i].boss,j:JSON.stringify(e)})}}
  const mk=x=>JSON.parse(x.j);const N=E.length,Wn=Array.from({length:N},()=>Array(N).fill(null));
  for(let a=0;a<N;a++)for(let b=a+1;b<N;b++){let wa=0;for(let r=0;r<RUNS;r++){const first=r%2==0;const A=mk(E[a]),Bm=mk(E[b]);const res=first?__duel(A,Bm):__duel(Bm,A);const aw=first?res=="p":res=="e";wa+=res=="draw"?.5:aw?1:0}Wn[a][b]=wa/RUNS;Wn[b][a]=1-wa/RUNS}
  return E.map((x,a)=>{let s=0,c=0;for(let b=0;b<N;b++)if(b!=a){s+=Wn[a][b];c++}return {pl:x.pl,i:x.i,n:x.n,boss:x.boss,power:Math.round(100*s/c)}})},{RUNS});
require('fs').writeFileSync(OUT,JSON.stringify(R));
for(const pl of [0,1]){console.log('\nPLANET '+(pl+1)+' (power = mean win % vs all 70 enemies)');for(const x of R.filter(x=>x.pl==pl))console.log(String(x.i+1).padStart(2),x.n.padEnd(22),String(x.power).padStart(4),'#'.repeat(Math.round(x.power/3)),x.boss?'BOSS':'')}
await b.close()})()
