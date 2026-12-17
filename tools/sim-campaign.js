/* Full-campaign simulation: a fresh account plays all 5 planets (Ferrum, Cinder, Glacier, Nyx, Vanta) on Easy/Hard/Insane with 3 mechs
   (one per type; when a mech falls the next one drops in against the same, already damaged, enemy - like the game).
   arg 5: 'all' = every planet open from the start (to measure each planet's difficulty), otherwise planets unlock by beating the last boss.
   Economy is modelled with the game's own numbers (rewards, box odds, achievements, quests, fuse XP); battles are estimated with the duel bot
   (approximate: no drones/teleports/stomps/boss phases, HP carries between waves). NO player market. Assumptions are printed in the report.
   usage: NODE_PATH=$(npm root -g) node tools/sim-player.js [hoursPerDay=2] [out.json] [seed=1] */
const {chromium}=require('playwright');
const U2=process.argv[5]=='all',HPD=+process.argv[2]||2,OUT=process.argv[3]||'/tmp/work/sim.json',SEED=+process.argv[4]||1;
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.setDefaultTimeout(0);p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file:///home/claude/forged-vanguards/index.html');await p.waitForTimeout(3500);
await p.exposeFunction('__log',s=>console.log(s));
const R=await p.evaluate(async({HPD,SEED,U2})=>{
const wl=document.getElementById("wl");if(wl)wl.remove();show("menu");
let sa=SEED*7919;const rnd=()=>{sa|=0;sa=sa+0x6D2B79F5|0;let t=Math.imul(sa^sa>>>15,1|sa);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const rr=(a,b)=>a+rnd()*(b-a);
/* ---- duel (copy of the balance bot, returns rounds too) ---- */
let COUNT=null;const prep=m=>{m.x=0;m.did=false;m.used=[];m.wuse={};m.heat=m.heat||0;m.en=m.enCap||m.en;m.am=m.amMax!=null?m.amMax:m.am;m.ra=m.raMax!=null?m.raMax:m.ra;return m};
let P_=null;const duel=(P,E)=>{P_=P;if(COUNT)COUNT.rounds+=0;B={egg:0,sms:[],tl:{p:1,e:2},stall:0,gas:0,over:false};prep(P);prep(E);P.x=4;E.x=7;P.hpMax=P.hp;E.hpMax=E.hp;
  const sides={p:P,e:E};let turn="p",tl={p:1,e:2};
  for(let round=0;round<80;round++){if(COUNT&&turn=='p')COUNT.pt++;const a=sides[turn],d=sides[turn=="p"?"e":"p"];B.tl=tl;a.used=[];a.did=false;
    if(a.heat>a.hc){const one=a.heat-a.cool<=a.hc,ap=one?1:2;if(COUNT&&a===P_){COUNT.hot++}a.heat-=Math.min(a.heat,a.cool*ap);tl[turn]=one?Math.max(1,tl[turn]-1):0}
    let guard=0;
    while(tl[turn]>0&&guard++<8){let act;try{act=aiApk(a,d)}catch(e){act={t:"p"}}
      if(!act||act.t=="p"||act.t=="H"){const c=Math.min(a.heat,a.cool);a.heat-=c;break}
      if(act.t=="g"){let any=false;for(const i of act.ix){const w=a.weps[i];if(!w||a.used[i])continue;any=true;a.used[i]=true;
          const n=w.shots||1,lo=w.dr?w.dr[0]:w.dmg,hi=w.dr?w.dr[1]:w.dmg,tot=Math.round(rr(lo,hi)*n),rv=rsOf(d,w),ar=1-(d.res||0)/100;
          d.hp-=Math.max(1,Math.floor(Math.max(0,tot-rv)*ar));
          if(w.hd)d.heat+=w.hd;if(w.ed)d.en=Math.max(0,d.en-w.ed);if(w.cd)d.heat=Math.max(0,d.heat-w.cd);
          a.en-=w.en||0;a.heat+=w.ht||0;a.am=(a.am||0)-(w.am||0);a.ra=(a.ra||0)-(w.ra||0);if(w.uses)a.wuse[i]=(a.wuse[i]||0)+1}
        if(!any)break}
      else if(act.t=="m"||act.t=="T"){a.x=act.x}else if(act.t=="d"){a.don=true}
      else if(act.t=="S"){const sp=SP(a);d.hp-=Math.max(1,Math.round(rr(sp.dmg[0],sp.dmg[1])));a.en-=sp.en||0;a.stUsed=true}else break;
      tl[turn]--;if(d.hp<=0)return{w:turn,n:round+1}}
    if(a.don){const dw=a.weps.find(w=>w.drone);if(dw){const n=dw.shots||1,lo=dw.dr?dw.dr[0]:dw.dmg,hi=dw.dr?dw.dr[1]:dw.dmg;d.hp-=Math.max(1,Math.round(rr(lo,hi)*n*.7));if(d.hp<=0)return{w:turn,n:round+1}}}
    a.en=Math.min(a.en+a.enMax,a.enCap||a.enMax*2);turn=turn=="p"?"e":"p";tl[turn]=(turn=="e"&&sides.e.t3)?3:2}
  return{w:"draw",n:80}};
/* ---- game data ---- */
const TYK={H:"fire",E:"energy",P:"phys"};
const ARCH=["H","E","P"];
const PLS=[0,1,2,3,4];const MISS=[[],[],[],[],[]];for(const pl of PLS){setPlanet(pl);MIS.forEach((m,i)=>{if(!m.swarm)MISS[pl].push({pl,i,id:m.id,n:m.n,r:m.r,boss:!!m.boss,side:!!m.side,nw:WV(i).length,prev:i>0?MIS[i-1].id:null})})}
const EN={};const enemies=(pl,i,d)=>{const key=pl+"/"+i+"/"+d;if(!EN[key]){setPlanet(pl);const nw=WV(i).length,a=[];for(let k=0;k<nw;k++)a.push(JSON.stringify(mqEnemy(i,k,d)));EN[key]=a}return EN[key]};
const rar=(k,i)=>RI(k,i);
const ACH_R2=[{cr:1000,tk:5},{cr:3000,tk:10},{cr:5000,tk:15}],ACH_RB2=[{cr:2000,tk:10},{cr:5000,tk:15},{cr:10000,tk:25}];
/* ---- player state ---- */
const P={cr:100,tk:0,min:0,day:0,own:{t:{11:1},l:{4:1},w:{3:1},m:{}},xp:{t:{},l:{},w:{},m:{}},pool:0,cl:{},camp:new Set(),stats:{boxes:0,tkBoxes:0,items:0,fused:0,quest:0,ach:0,battles:0,wins:0,losses:0,grind:0,mythics:0,legends:0},log:[],att:{},series:[]};
const key=(pl,i,d)=>pl+"/"+i+"/"+d;
const add=(k,i,n=1)=>{P.own[k][i]=(P.own[k][i]||0)+n;if(!P.xp[k][i])P.xp[k][i]=0};
let ver=0;
/* box pool by tier (same rule as openBox) */
const POOL=[[],[],[],[],[]];for(const k in K)K[k].forEach((it,i)=>{if(!it||it.gone||it.secret)return;const t=tier(it.cost);if(t<=4)POOL[t].push([k,i])});
const drawBox=w=>{const tot=w.slice(0,5).reduce((a,c)=>a+c,0);let r=rnd()*tot,t=0;for(;t<4&&r>=w[t];t++)r-=w[t];while(!POOL[t].length)t--;const [k,i]=POOL[t][Math.floor(rnd()*POOL[t].length)];return{k,i,t}};
const gain=(k,i,t)=>{P.stats.items++;if(t==4)P.stats.mythics++;if(t==3)P.stats.legends++;const it=K[k][i];if(k=="m"&&it.fk){P.pool+=it.pow;return}if(k=="m"&&it.kit)return;add(k,i)};
const buyBox=(bx)=>{for(let n=0;n<(bx.k||3);n++){const d=drawBox(bx.w);gain(d.k,d.i,d.t)}P.stats.boxes++;ver++};
const ITEMBOX=BOX[0],MYTHBOX=BOX.find(x=>x.n=="Mythic Item Box"),COVBOX=BOX.find(x=>x.n=="Covert Item Box");
/* ---- build selection ---- */
const mid=w=>w.dr?(w.dr[0]+w.dr[1])/2*(w.shots||1):(w.dmg||0)*(w.shots||1);
const wscore=(w)=>mid(w)*(1+(w.hd||0)/80)+(w.hd||0)*.6+(w.ed||0)*.4;
const tscore=(a,t)=>{const T_=T[t];return T_.hp+(a=="H"?2*(T_.hc||0)+3*(T_.cool||0):a=="E"?2*(T_.encap||0)+3*(T_.en||0):(T_.hc||0)+(T_.encap||0)+1.5*((T_.cool||0)+(T_.en||0)))+8*((T_.rp||0)+(T_.rf||0)+(T_.re||0))};
const mscore=(a,m)=>{const M_=M[m];const main=a=="H"?M_.rf:a=="E"?M_.re:M_.rp;return(main||0)*4+((M_.rp||0)+(M_.rf||0)+(M_.re||0))*2.2+(M_.hp||0)*.15+(M_.en||0)*1+(M_.hc||0)*.5+(M_.cool||0)*1+(M_.ec||0)*.5+(M_.res||0)*3};
const owned=k=>Object.keys(P.own[k]).filter(i=>P.own[k][i]>0).map(Number);
const lvOf=(k,i)=>lvOfP(rar(k,i),P.xp[k][i]||0);
const buildArch=(a,v)=>{const ty=TYK[a];const ok=[];
  const ts=owned("t").sort((x,y)=>tscore(a,y)-tscore(a,x)).slice(0,6);let t=ts[0];
  const ls=owned("l").sort((x,y)=>((L[y].mag&&L[y].mag.ty==ty?1e6:0)+L[y].hp+(L[y].mag?L[y].mag.dmg*1.5:0))-((L[x].mag&&L[x].mag.ty==ty?1e6:0)+L[x].hp+(L[x].mag?L[x].mag.dmg*1.5:0)));const l=ls[0];
  const ws=owned("w").map(i=>({i,w:W[i]})).filter(x=>!x.w.chrg);
  const take=(list,n)=>{const out=[];const used={};for(const x of list){while(out.length<n&&(used[x.i]||0)<P.own.w[x.i]&&out.length<n){out.push(x.i);used[x.i]=(used[x.i]||0)+1;if(out.length>=n||(used[x.i]>=2))break}if(out.length>=n)break}return out};
  const pick=(pred)=>ws.filter(x=>pred(x.w)&&(v!=1||!(x.w.am||x.w.ra||x.w.uses))).sort((x,y)=>((y.w.ty==ty?1e6:0)+wscore(y.w))-((x.w.ty==ty?1e6:0)+wscore(x.w)));
  const tops=take(pick(w=>!w.side&&!w.drone&&!w.hook),2),sides=take(pick(w=>w.side&&!w.drone&&!w.hook),v==2?2:4),dr=pick(w=>w.drone)[0],hk=pick(w=>w.hook)[0];
  const des={t:{id:t,lv:lvOf("t",t)},l:{id:l,lv:lvOf("l",l)},w:{},m:[],p:{hp:100,dmg:100,hc:100,cool:100,en:100,enr:100}};
  tops.forEach((i,n)=>des.w[n]={id:i,lv:lvOf("w",i)});sides.forEach((i,n)=>des.w[2+n]={id:i,lv:lvOf("w",i)});
  if(dr)des.w[6]={id:dr.i,lv:lvOf("w",dr.i)};if(hk)des.w[7]={id:hk.i,lv:lvOf("w",hk.i)};
  const ms=[];owned("m").forEach(i=>{if(M[i].kit)return;for(let c=0;c<P.own.m[i];c++)ms.push(i)});ms.sort((x,y)=>mscore(a,y)-mscore(a,x));
  {let used=0;const pk=[];for(const i of ms){if(pk.length>=10)break;const bb=resBits(i);if(used&bb)continue;used|=bb;pk.push(i)}pk.forEach(i=>des.m.push({id:i,lv:lvOf("m",i)}))}
  if(ts.length>1){let bs=-1;for(const tt of ts){const dd=JSON.parse(JSON.stringify(des));dd.t={id:tt,lv:lvOf("t",tt)};const mm=JSON.parse(pmech(dd)),rm=(mm.rs||{})[a=="H"?"f":a=="E"?"e":"p"]||0,sc=mm.hp*90/Math.max(15,90-rm)+3*(mm.hc||0)+6*(mm.cool||0)+2*(mm.enCap||0)+4*(mm.en||0);if(sc>bs){bs=sc;t=tt}}des.t={id:t,lv:lvOf("t",t)}}
  des.a=a;des.v=v;return des};
let BC={ver:-1,b:null};
const builds=()=>{if(BC.ver!==ver){BC={ver,b:ARCH.flatMap(a=>[0,1,2].map(v=>buildArch(a,v)))};fuseLeft()}return BC.b};
const fuseLeft=()=>{/* everything not in a build is fodder; duplicate/unused items are fused */
  const used={t:{},l:{},w:{},m:{}};BC.b.forEach(d=>{used.t[d.t.id]=1;used.l[d.l.id]=1;for(const s in d.w){used.w[d.w[s].id]=(used.w[d.w[s].id]||0)+1}d.m.forEach(m=>used.m[m.id]=(used.m[m.id]||0)+1)});
  let f=0;for(const k of ["t","l","w","m"])for(const i of owned(k)){const keep=k=="t"||k=="l"?(used[k][i]?1:0):Math.min(P.own[k][i],used[k][i]||0);const spare=rar(k,i)>=3?0:P.own[k][i]-keep;if(spare>0){f+=spare*FUSEP[rar(k,i)];P.stats.fused+=spare;P.own[k][i]-=spare}}
  P.pool+=f};
const spreadXP=()=>{if(P.pool<=0)return;const b=builds();/* pour fodder into the best build, round robin by next-level cost */
  const items=[],seen=new Set();for(const best of b.filter(d=>d.v==0)){const add=(k,i)=>{if(!seen.has(k+i)){seen.add(k+i);items.push([k,i])}};add("t",best.t.id);add("l",best.l.id);for(const s in best.w)add("w",best.w[s].id);best.m.slice(0,4).forEach(m=>add("m",m.id))}
  let guard=0;while(P.pool>0&&guard++<400){let any=false;for(const [k,i] of items){const r=rar(k,i),x=P.xp[k][i]||0;if(x>=MAXP[r])continue;const nxt=cumP(r,lvOfP(r,x)+1)-x;const chunk=Math.min(Math.max(nxt,1),P.pool,Math.max(300,MAXP[r]*.04));P.xp[k][i]=x+chunk;P.pool-=chunk;any=true;if(P.pool<=0)break}if(!any)break}
  if(P.pool<1)P.pool=0;ver++;BC.ver=-1;/* levels changed */};
const specB=d=>{const ds={t:d.t,l:d.l,w:d.w,m:d.m,p:d.p};const m=specMech(ds);return JSON.stringify(m)};
const PM={};const pmech=d=>{const k=JSON.stringify(d);return PM[k]||(PM[k]=specB(d))};
/* ---- battle estimation ---- */
const team=d=>{const bs=builds().filter(x=>x.v==0&&x.a!=d.a);return [d,...bs]};/* the chosen mech first, then the other two types drop in */
const runMission=(d,pl,i,df,keep)=>{const es=enemies(pl,i,df);const T3=team(d);let mi=0,mech=JSON.parse(pmech(T3[0])),rounds=0;for(let k=0;k<es.length;k++){const E=JSON.parse(es[k]);for(;;){const r=duel(mech,E);rounds+=r.n;if(r.w=="p")break;mi++;if(mi>=T3.length)return{win:false,rounds,wave:k+1};mech=JSON.parse(pmech(T3[mi]))}}return{win:true,rounds,wave:es.length,lost:mi}};
const PC={};
const winP=(pl,i,df,N=8)=>{const bs=builds();let best={p:-1,a:null,d:null};bs.forEach(d=>{const ck=ver+"|"+d.a+d.v+"|"+key(pl,i,df);let v=PC[ck];if(v==null){let w=0;for(let n=0;n<N;n++)if(runMission(d,pl,i,df).win)w++;v=PC[ck]=w/N}if(v>best.p)best={p:v,a:d.a,d}});return best};
/* ---- progression rules ---- */
const cleared=(pl,i,df)=>!!P.cl[key(pl,i,df)];
const unlocked=(pl,ix,df)=>{const m=MISS[pl][ix];if(pl>0&&!U2){const L_=MISS[pl-1].filter(x=>!x.side);if(!P.camp.has((pl-1)+"/"+L_[L_.length-1].id))return false}if(df>0&&!cleared(pl,m.i,df-1))return false;if(m.side)return P.camp.has("4");if(m.prev==null)return true;return P.camp.has(pl+"/"+m.prev)};
const total=MISS.reduce((a,m)=>a+m.length,0);
let bestOverall=null;
const addDays=()=>{const day=Math.floor(P.min/(HPD*60));while(P.day<day){P.day++;if(P.day%5==0){const c=[0,0,0,0,0];for(const k of ['t','l','w','m'])for(const i of owned(k))c[rar(k,i)]+=P.own[k][i];(P.inv=P.inv||[]).push({day:P.day,c,boxes:P.stats.boxes,mythics:P.stats.mythics,legends:P.stats.legends,cr:P.cr,tk:P.tk})}P.cr+=6000;P.tk+=13;P.stats.quest++;if(P.day%7==0){P.cr+=21000;P.tk+=59}if(P.day%30==0){P.cr+=59000;P.tk+=165}}};
const spend=()=>{let changed=0;
  while(P.tk>=600){P.tk-=600;buyBox(MYTHBOX);P.stats.tkBoxes++;changed=1}
  while(P.cr>=10000){const n=Math.floor(P.cr/10000);P.cr-=n*10000;for(let q=0;q<n;q++)buyBox(BOX[1]);changed=1}
  if(P.cr>=1000&&P.min<400){const n=Math.floor(P.cr/1000);P.cr-=n*1000;for(let q=0;q<n;q++)buyBox(ITEMBOX);changed=1}
  if(changed){builds();spreadXP();builds()}};
const fight=(pl,i,df,tag)=>{const m=MISS[pl].find(x=>x.i==i);const w=winP(pl,i,df,2);const d=w.d||builds()[0];COUNT={hot:0,pt:0,rounds:0};const r=runMission(d,pl,i,df);P.stats.hot=(P.stats.hot||0)+COUNT.hot;P.stats.pturns=(P.stats.pturns||0)+COUNT.pt;COUNT=null;const mins=.5+r.rounds*.25;P.min+=mins;P.stats.battles++;
  const ky=key(pl,i,df);const first=!cleared(pl,i,df);
  if(r.win){P.stats.wins++;const g=Math.round((first?m.r:Math.round(m.r/3))*DIFR[df]);P.cr+=g;if(first){P.tk+=5;P.cl[ky]={day:P.day,hrs:+(P.min/60).toFixed(1),arch:d.a,att:(P.att[ky]||0)+1,p:w.p};P.camp.add(pl+"/"+m.id);if(pl==0)P.camp.add(String(m.id));const ar=m.boss?ACH_RB2[df]:ACH_R2[df];P.cr+=ar.cr;P.tk+=ar.tk;P.stats.ach++;
      P.log.push({pl,i,id:m.id,n:m.n,boss:m.boss,df,day:P.day,hrs:+(P.min/60).toFixed(1),arch:d.a,att:(P.att[ky]||0)+1,p:+w.p.toFixed(2),v:d.v,t:d.t.id,l:d.l.id,b:{t:[d.t.id,d.t.lv],l:[d.l.id,d.l.lv],w:Object.fromEntries(Object.entries(d.w).map(([k,v])=>[k,[v.id,v.lv]])),m:d.m.map(m=>[m.id,m.lv])},cr:P.cr});P.best=d;if(P.log.length%10==0)P.series.push({h:+(P.min/60).toFixed(1),n:P.log.length,day:P.day})}
    if(tag=="g")P.stats.grind++}
  else{P.stats.losses++;P.cr+=40;P.att[ky]=(P.att[ky]||0)+1}
  addDays();spend();return r.win};
const THR=.4;let stall=0,lastN=0,iter=0,lastDay=0;const MAXDAYS=900;
while(P.log.length<total*3&&P.day<MAXDAYS){iter++;
  /* pick the next target: lowest difficulty first, planet 1 then 2, in map order; skip anything the current build cannot beat */
  let tgt=null,scanned=0;
  outer:for(let df=0;df<3;df++)for(const pl of PLS)for(let ix=0;ix<MISS[pl].length;ix++){const m=MISS[pl][ix];if(cleared(pl,m.i,df)||!unlocked(pl,ix,df))continue;const w=winP(pl,m.i,df,8);scanned++;if(w.p>=THR){tgt={pl,i:m.i,df};break outer}if(scanned>=7)break outer}
  if(tgt){fight(tgt.pl,tgt.i,tgt.df,"p")}
  else{/* grind: best credits per minute among missions we beat reliably */
    let g=null,gv=0;for(let df=2;df>=0;df--)for(const pl of PLS)for(let ix=0;ix<MISS[pl].length;ix++){const m=MISS[pl][ix];if(!unlocked(pl,ix,df))continue;const first=!cleared(pl,m.i,df);if(first)continue;const w=winP(pl,m.i,df,6);if(w.p<.8)continue;const v=Math.round(m.r/3)*DIFR[df]*w.p/(m.nw+1);if(v>gv){gv=v;g={pl,i:m.i,df}}}
    if(!g){/* nothing safe: replay the easiest cleared mission */g={pl:0,i:0,df:0}}
    for(let q=0;q<6;q++)fight(g.pl,g.i,g.df,"g");}
  if(P.log.length!=lastN){lastN=P.log.length;stall=0;lastDay=P.day}
  if(iter%200==0){const bb=builds();await __log(bb.map(d=>d.a+": T "+T[d.t.id].n+" L"+d.t.lv+" / "+L[d.l.id].n+" / W "+Object.values(d.w).map(x=>W[x.id].n+"@"+x.lv).join(",")+" / M"+d.m.length).join("\n"));let c=null;for(let df=0;df<3&&!c;df++)for(const pl of PLS){for(let ix=0;ix<MISS[pl].length;ix++){const m=MISS[pl][ix];if(!cleared(pl,m.i,df)&&unlocked(pl,ix,df)){c={pl,i:m.i,df,n:m.n,w:winP(pl,m.i,df,8).p};break}}if(c)break}await __log("next "+JSON.stringify(c));if(c){const sm=m=>JSON.stringify({hp:m.hp,rs:m.rs,hc:m.hc,cool:m.cool,enCap:m.enCap,en:m.en,wd:(m.weps||[]).map(w=>Math.round(mid(w))+(w.ty||"").slice(0,1)).join(" ")});const e0=JSON.parse(enemies(c.pl,c.i,c.df)[0]);for(const d of bb)await __log(" P"+d.a+" "+sm(JSON.parse(pmech(d))));await __log(" E "+sm(e0))}}
  if(iter%200==0)await __log("iter "+iter+" day "+P.day+" cleared "+P.log.length+"/"+total*3+" cr "+P.cr+" tk "+P.tk+" boxes "+P.stats.boxes);
  if(P.day-lastDay>200){await __log("STALL at day "+P.day);break}
}
return{P:{day:P.day,hrs:+(P.min/60).toFixed(1),cr:P.cr,tk:P.tk,stats:P.stats,cleared:P.log.length,total:total*3,pl2:P.camp.has("24"),reached:Math.max(...P.log.map(x=>x.pl),0)},log:P.log,series:P.series,inv:P.inv,att:P.att,MISS:MISS.map(a=>a.map(m=>({i:m.i,n:m.n,boss:m.boss,r:m.r,nw:m.nw})))}
},{HPD,SEED,U2});
require('fs').writeFileSync(OUT,JSON.stringify(R));console.log(JSON.stringify(R.P));await b.close()})()
