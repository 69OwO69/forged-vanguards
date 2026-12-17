// Builds every planet's campaign enemies.
// Ferrum (planet 1): owner's first 6 missions kept, the rest commons/rares with epics in the last 7.
// Cinder rare->epic->legendary, Glacier epic->legendary, Nyx legendary->mythic, Vanta mythic only.
// The owner's hand-made planet 1 enemies stay backed up in tools/planet1-orig.json.
// usage: NODE_PATH=$(npm root -g) node tools/gen-glacier.js -> tools/planet1-new.json, planet2.json (designs), planet3.json, planet4.json, planet5.json
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const root=path.join(__dirname,'..');
// torso visor type (blue=E, orange/red=H, grey/green=P; torsos with a resistance take that resistance's type)
const TT={11:'E',12:'P',22:'H',23:'E',30:'E',31:'E',32:'H',37:'P',40:'E',45:'E',48:'H',49:'H',57:'E',
 16:'H',17:'E',18:'H',19:'E',20:'E',24:'E',27:'H',33:'H',34:'H',38:'E',41:'H',46:'H',51:'E',52:'P',53:'P',58:'P',61:'H',63:'H',74:'E',84:'E',
 13:'P',14:'H',15:'P',25:'H',26:'E',35:'E',36:'E',44:'H',50:'E',59:'H',60:'P',64:'P',67:'H',68:'P',
 39:'E',65:'E',72:'E',73:'E',29:'H',43:'H',47:'H',69:'H',55:'P',66:'P',70:'P',62:'P',
 77:'E',21:'E',90:'E',81:'E',78:'H',89:'H',83:'H',79:'H',80:'P',82:'P'};
const GNAMES=["Rimefall","Whiteout Pass","Frostline","Icebreak Road","Hailstone Gate","Cold Harbor","Frostbite Pass","Glacier Foot","Snowdrift Camp","Permafrost Yard","Rime Ridge","Crevasse Run","Shatter Bridge","Cryo Station","Hoarfrost Depot","Icewall Gate","Sleet Crossing","Polar Relay","Chill Works","Ice Fortress","Frozen Vault","Avalanche Run","Cold Front","Snowblind Ridge","Tundra Gate","Frostforge","Whiteout Citadel","Blizzard Line","Deepfreeze Bay","Icebound Gate","Glacial Throne Road","Winter's Edge","Cryo Spire","Rimewall","The Frozen Throne"];
const GCREW=["Frostjaw","Icepick","Snowcrawler","Rimeback","Sleetfist","Hailer","Chillbolt","Frostclaw","Glacier Guard","Whiteout","Coldsnap","Icebreaker","Polar Bear","Flurry","Tundra Wolf","Snowplow","Permafrost","Rimewing","Shiver","Cryo Trooper","Frostbyte","Icicle","Blizzard","Hoarfrost","Slush","Avalanche","Snowdrift","Winterhide","Icewall","Chiller"];
const NYXN=["Duskfall","Shade Road","Umbra Pass","Gloom Yard","Nightwatch Post","Moonless Ridge","Eclipse Gate","Shadow Docks","Starless Run","Murk Station","Nocturne Works","Hollow Ridge","Veil Bridge","Night Bastion","Phantom Depot","Darkwater Pass","Silent Relay","Grim Crossing","Wraith Works","Shadow Keep","Black Vault","Dread Run","Twilight Front","Ink Ridge","Raven Gate","Nightforge","Gloom Citadel","Abyss Line","Shade Harbor","Obscura Gate","Nyx Throne Road","Midnight Edge","Umbral Spire","Darkwall","The Night Throne"];
const VANN=["Rift Edge","Void Road","Null Pass","Ember of Nothing","Singularity Post","Event Horizon","Collapse Gate","Dark Matter Yard","Starfall Run","Entropy Station","Oblivion Works","Fracture Ridge","Rift Bridge","Void Bastion","Null Depot","Gravity Well","Silence Relay","Shatter Crossing","Antimatter Works","Void Keep","Eternity Vault","Extinction Run","Last Light Front","Abyssal Ridge","Omega Gate","Voidforge","Null Citadel","Endless Line","Quasar Harbor","Final Gate","Vanta Throne Road","World's End","Black Spire","Voidwall","The Vanta Throne"];
const CCREW=["Ashjaw","Cinderback","Slagfist","Emberclaw","Kilnhead","Soothide","Magmaw","Pyrebolt","Smelter","Ironwick","Scorchling","Blazetooth","Charhound","Cokeback","Flarewing","Furnaceman","Gritfire","Hearthguard","Ingot","Kindler","Lavabrute","Moltenjaw","Ovenfist","Pitcrawler","Quenchbot","Rustflare","Sparkjaw","Tempering","Vulcanite","Ashwalker","Brandmark","Coalheart","Emberjack","Firebrand","Glowrider","Hotshot","Infernus","Jetstack","Kilnbreaker","Lavaback"];
const NCREW=["Shadejaw","Nightcrawler","Gloomfist","Umbra","Duskclaw","Murkback","Wraith","Phantom","Nocturne","Inkblot","Raven","Veilstalker","Hollow","Grimlight","Darkbolt","Eclipse","Shadowmaw","Nightshade","Specter","Moonhunter","Blackwing","Dreadnought","Silhouette","Gravecaller","Midnight","Penumbra","Obscura","Vesper","Shroud","Nightfang"];
const VCREW=["Voidjaw","Nullbringer","Riftclaw","Singular","Oblivion","Entropy","Collapse","Darkstar","Event","Quasar","Antimatter","Graviton","Horizon","Nihil","Abyss","Omega","Extinction","Fracture","Eternis","Blackhole","Zero","Vacuum","Nova","Eclipse Prime","Starbane","Endbringer","Nullfang","Voidwalker","Shardlord","Annihilus"];
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+root+'/index.html');await p.waitForTimeout(3500);
const out=await p.evaluate(({TT,GNAMES,GCREW,rngSrc,ORIG,NYXN,VANN,CCREW,NCREW,VCREW})=>{
 const rng=eval(rngSrc);const G=(id,lv)=>({id,lv,sh:false});const log=[];
 const tyW=w=>w.ty==='heat'?'H':w.ty==='fire'?'H':w.ty==='energy'?'E':'P';
 const legTy=l=>!l.mag?'P':l.mag.ty==='fire'||l.mag.ty==='heat'?'H':l.mag.ty==='energy'?'E':'P';
 const tr=c=>tier(c||0);
 const okW=w=>w&&!w.gone&&!w.secret&&!w.melee&&!w.tele;
 const wp={};const addW=(i,w)=>{if([355,356,357].includes(i))return;/* Spammer / Double / Triple Spammer were used far too often */const cl=w.drone?'d':w.hook?'h':w.chrg?'c':w.side?'s':'t';if(cl=='c')return;const k=cl+tyW(w)+tr(w.cost);(wp[k]=wp[k]||[]).push(i)};
 W.forEach((w,i)=>{if(okW(w))addW(i,w)});
 const legs={};L.forEach((l,i)=>{if(!l||l.gone||l.secret||!(l.cost>0)||[48,54,55,56,57].includes(i))return;const k=tr(l.cost)+legTy(l);(legs[k]=legs[k]||[]).push(i)});
 const tors={};for(const id in TT){const t=T[id];if(!t||t.gone)continue;const k=tr(t.cost)+TT[id];(tors[k]=tors[k]||[]).push(+id)}
 const modsAll=M.map((m,i)=>({m,i})).filter(({m,i})=>m&&!m.gone&&!m.secret&&m.cost>0&&!m.tp&&!/shield|teleport|gate/i.test(m.n));
 const mp={res:{P:[],H:[],E:[]},hp:[],heat:[],en:[],ammo:[]};
 modsAll.forEach(({m,i})=>{const k=tr(m.cost);if(k>4)return;if(m.rp&&!m.rf&&!m.re)mp.res.P.push([i,k]);else if(m.rf&&!m.rp&&!m.re)mp.res.H.push([i,k]);else if(m.re&&!m.rp&&!m.rf)mp.res.E.push([i,k]);else if(m.hp&&!m.hc&&!m.en)mp.hp.push([i,k]);else if((m.hc||m.cool)&&!m.en&&!m.ec)mp.heat.push([i,k]);else if((m.en||m.ec)&&!m.hc&&!m.cool)mp.en.push([i,k])});
 const near=(arr,tk,r)=>{const c=arr.filter(x=>x[1]<=tk);const mx=Math.max(...c.map(x=>x[1]));const top=c.filter(x=>x[1]>=mx-0);return top.length?top[Math.floor(r()*top.length)][0]:null};
 const pickP=(arr,r,hist)=>{if(!arr||!arr.length)return null;const c=arr.filter(x=>!hist.slice(-2).includes(x));const a=c.length?c:arr;return a[Math.floor(r()*a.length)]};
 const hist={};
 const poolFor=(key,tk,r)=>{for(const d of [0,-1,-2,-3,1,2]){const k2=tk+d;if(k2<0||k2>4)continue;const a=wp[key+k2];if(a&&a.length)return a}return null};
 function sidekick(kind,lv,r,hpP,gt,ty){ty=ty||'PHE'[Math.floor(r()*3)];/* buggy / tank sidekick: the pair of side guns + a drone, nothing else */
   const tk=gt==null?(kind=='buggy'?0:1):gt,t=kind=='buggy'?85:86,l=kind=='buggy'?54:55;
   const g=pickP(poolFor('s'+ty,tk,r),r,[]),dr=pickP(poolFor('d'+ty,Math.max(0,tk-1),r)||poolFor('d'+ty,tk,r),r,[]);const w={3:G(g,lv),5:G(g,lv),6:G(dr,lv)};/* slots 3 and 5 are the LOW front and back guns on a buggy/tank: always one of each, never the high ones */
   const d={t:G(t,lv),l:G(l,1),w,m:[],p:skP(hpP,ty),name:kind=='buggy'?'Buggy':'Tank',ty};if(Object.values(w).some(x=>W[x.id].am))d.am=240;if(Object.values(w).some(x=>W[x.id].ra))d.ra=240;return d}
 /* heat and energy follow the sidekick's type: heat ones get the big heat pool, energy ones the big energy pool, physical ones a modest amount of both */
 const skP=(pp,ty)=>{const hi=Math.round(pp*.85),lo=Math.round(pp*.45),mid=Math.round(pp*.55);return ty=='H'?{hp:pp,dmg:100,hc:hi,cool:hi,en:lo,enr:lo}:ty=='E'?{hp:pp,dmg:100,hc:lo,cool:lo,en:hi,enr:hi}:{hp:pp,dmg:100,hc:mid,cool:mid,en:mid,enr:mid}};/* heat, cooling, energy and regen scale with the HP boost, so they can keep firing */
 function build(o){/* o: {ty,rar(0..4),lv,ngun,boss,seed,name} */
   const r=rng(o.seed);const ty=o.ty;let tk=o.rar;
   let tp=null;for(const d of [0,-1,1]){const a=tors[(tk+d)+ty];if(a&&a.length){tp=a;tk=tk+d;break}}
   if(!tp)throw new Error('no torso '+tk+ty);
   const hh=hist[ty+tk]=hist[ty+tk]||[];const tId=pickP(tp,r,hh);hh.push(tId);
   let lp=null;for(const d of [0,-1,-2,-3,1,2,3]){const a=legs[(tk+d)+ty];if(a&&a.length){lp=a;break}}
   const lId=pickP(lp||legs['0P'],r,[]);
   for(let tries=0;tries<40;tries++){
     const lv=o.lv,w={};let ammo=0;let ng=o.ngun;if(tries>25)ng=Math.max(2,ng-2);
     const gk=(cl)=>{let a=poolFor(cl+ty,tk,r);if(tries>8){a=a.slice().sort((x,y)=>(W[x].en+W[x].ht)-(W[y].en+W[y].ht));a=a.slice(0,Math.max(3,Math.ceil(a.length/2)))}return a[Math.floor(r()*a.length)]};
     const pair=(a,bb,cl)=>{let id=gk(cl),t2=0;while((W[id].am||W[id].ra)&&ammo>=1&&t2++<30)id=gk(cl);if(W[id].am||W[id].ra)ammo++;w[a]=G(id,lv);w[bb]=G(id,lv)};
     const mir=r()<.8;/* ~80% mirrored, ~20% two of a gun stacked on one side *//* mirrored build: every pair has one gun on the right (slots 2,3) and the same gun on the left (4,5) */const S1=mir?[2,4]:[2,3],S2=mir?[3,5]:[4,5];if(ng<=2)pair(S1[0],S1[1],'s');else if(ng==4){if(r()<.5){pair(0,1,'t');pair(S1[0],S1[1],'s')}else{pair(S1[0],S1[1],'s');pair(S2[0],S2[1],'s')}}else{pair(0,1,'t');pair(S1[0],S1[1],'s');pair(S2[0],S2[1],'s')}
     const dp=poolFor('d'+ty,tk,r),hp_=poolFor('h'+ty,tk,r);if(dp)w[6]=G(dp[Math.floor(r()*dp.length)],lv);if(hp_){const hk=hp_[Math.floor(r()*hp_.length)];if(tr(W[hk].cost)<=tk)w[7]=G(hk,lv)}/* no hook rather than one above the build's rarity */
     /* modules: own resistance, armour, balance, count grows with rarity */
     const nm=Math.max(2,Math.min(7,2+tk*1+(o.boss?1:0)+(ng>=6?1:0)));const m=[];
     const rs=near(mp.res[ty],tk,r);if(rs!=null)m.push(rs);
     const ar=near(mp.hp,tk,r);if(ar!=null)m.push(ar);
     while(m.length<nm){const kinds=ty=='H'?[mp.heat,mp.heat,mp.hp,mp.en]:ty=='E'?[mp.en,mp.en,mp.hp,mp.heat]:[mp.hp,mp.heat,mp.en,mp.hp];const x=near(kinds[m.length%kinds.length],tk,r);if(x!=null)m.push(x);else break}
     const d={t:G(tId,lv),l:G(lId,lv),w,m:m.map(x=>G(x,lv>10?10:1)),p:{hp:100,dmg:100,hc:100,cool:100,en:100,enr:100},name:o.name||''};
     if(Object.values(w).some(x=>W[x.id].am))d.am=240;if(Object.values(w).some(x=>W[x.id].ra))d.ra=240;
     window.__lastd={cap:specMech(d).enCap,hc:specMech(d).hc,g:Object.values(d.w).map(x=>W[x.id].n+':'+W[x.id].en+'/'+W[x.id].ht),ng:ng};const e=specMech(d);const gs=[0,1,2,3,4,5].map(x=>w[x]&&W[w[x].id]).filter(Boolean);
     const top2=f=>gs.map(f).sort((a,b)=>b-a).slice(0,2).reduce((a,b)=>a+b,0);
     const fct=tk==0?1.3:tk==1?.85:.6;if(top2(g=>g.en||0)<=e.enCap*fct&&top2(g=>g.ht||0)<=e.hc*fct)return d}
   throw new Error('infeasible '+ty+tk+' '+o.name+' t'+tId+' l'+lId+' '+JSON.stringify(window.__lastd)) }

 /* Glacier missions 1-13: planet 1's own enemies (same mix: torso family, gun layout, drone/hook), every item swapped for the same kind one or two rarities up */
 function upgrade(d,i,k,r){
   const side=d.t.id==85||d.t.id==86;const lvn=Math.round(10+10*i/12);
   if(side){const gid=Object.entries(d.w).filter(([sl])=>+sl<6).map(([,x])=>x.id)[0];const dr=d.w[6];d.w={3:{id:gid,lv:lvn,sh:false},5:{id:gid,lv:lvn,sh:false}};if(dr)d.w[6]=dr;d.p.hp=Math.round(130+50*i/12);d.p.dmg=100;d.p.hc=d.p.cool=d.p.en=d.p.enr=Math.round(300+150*i/12);for(const s in d.w)d.w[s].lv=lvn;d.t.lv=lvn;d.l.lv=1;return d}
   const ty=TT[d.t.id]||legTy(L[d.l.id]);const tk0=tr(T[d.t.id].cost);const tgt=Math.min(3,i<4?Math.max(tk0+1,2):3);
   let tp=null,tk=tgt;for(const dd of [0,-1,1]){const a=tors[(tgt+dd)+ty];if(a&&a.length){tp=a;tk=tgt+dd;break}}
   if(tp){const h=hist['g'+ty]=hist['g'+ty]||[];const x=pickP(tp,r,h);h.push(x);d.t={id:x,lv:lvn,sh:false}}
   let lp=null;for(const dd of [0,-1,1,-2,2,-3,3]){const a=legs[(tgt+dd)+legTy(L[d.l.id])];if(a&&a.length){lp=a;break}}
   if(lp&&![48].includes(d.l.id))d.l={id:pickP(lp,r,[]),lv:lvn,sh:false};
   const map={};/* same gun in -> same gun out, so mirrored pairs stay pairs */
   for(const sl in d.w){const o=W[d.w[sl].id];if(!o)continue;const cl=o.drone?'d':o.hook?'h':o.chrg?'c':o.side?'s':'t';if(cl=='c'){d.w[sl].lv=lvn;continue}
     if(!(d.w[sl].id in map)){const a=poolFor(cl+tyW(o),tk,r);map[d.w[sl].id]=a?a[Math.floor(r()*a.length)]:d.w[sl].id}
     d.w[sl]={id:map[d.w[sl].id],lv:lvn,sh:false}}
   const nm=Math.min(7,Math.max(3,(d.m||[]).length));const m=[];const rs=near(mp.res[ty],tk,r);if(rs!=null)m.push(rs);const ar=near(mp.hp,tk,r);if(ar!=null)m.push(ar);
   while(m.length<nm){const kinds=ty=='H'?[mp.heat,mp.heat,mp.hp,mp.en]:ty=='E'?[mp.en,mp.en,mp.hp,mp.heat]:[mp.hp,mp.heat,mp.en,mp.hp];const x=near(kinds[m.length%kinds.length],tk,r);if(x!=null)m.push(x);else break}
   d.m=m.map(x=>G(x,10));delete d.am;delete d.ra;if(Object.values(d.w).some(x=>W[x.id].am))d.am=240;if(Object.values(d.w).some(x=>W[x.id].ra))d.ra=240;
   /* keep it able to fire: if the new guns outgrow the pools, fall back to the cheapest of the same class */
   for(let t2=0;t2<30;t2++){const e=specMech(d);const gs=[0,1,2,3,4,5].map(x=>d.w[x]&&W[d.w[x].id]).filter(Boolean);const top2=f=>gs.map(f).sort((a,b)=>b-a).slice(0,2).reduce((a,b)=>a+b,0);const f=.6;
     if(top2(g=>g.en||0)<=e.enCap*f&&top2(g=>g.ht||0)<=e.hc*f)break;
     const m2={};for(const sl in d.w){const o=W[d.w[sl].id];const cl=o.drone?'d':o.hook?'h':o.chrg?'c':o.side?'s':'t';if(cl=='d'||cl=='h'||cl=='c')continue;if(!(d.w[sl].id in m2)){const a=(poolFor(cl+tyW(o),Math.max(0,tk-1-(t2>>2)),r)||[]).slice().sort((x,y)=>(W[x].en+W[x].ht)-(W[y].en+W[y].ht));m2[d.w[sl].id]=a.length?a[Math.floor(r()*Math.min(a.length,4))]:d.w[sl].id}d.w[sl].id=m2[d.w[sl].id]}}
   d.t.lv=d.l.lv=lvn;return d}
 const info=[];
 // ===== planet 1: rebuild all 35 missions (the swarm side mission is left alone) =====
 const P1={};const BT={6:'P',13:'H',20:'E',27:'P',34:'H'};const ty3=['P','H','E'];
 const bossAt=i=>[13,20,27,34].includes(i);
 function mission(i,k,n,last,MISi,seed,rarFn,lvFn,tyFn,nameFn,isGl){
   const boss=!!MISi.boss&&last;const ty=boss?BT[i]||tyFn(i,k):tyFn(i,k);const rar=rarFn(i,k,last,boss);
   const wave=!last&&n>1;
   /* first waves of a multi-wave mission are often a buggy / tank sidekick */
   if(wave&&k==0&&rng(seed+5)()<.7&&!isGl){const q=i/34;const __sk=sidekick(rng(seed+9)()<.5?'buggy':'tank',lvFn(i),rng(seed),Math.round(170+470*q),undefined,tyFn(i,k+1));delete __sk.ty;return __sk}
   const ng=boss?(i<10?4:6):(rar==0?(i<6?2:4):rar==1?(i<14||rng(seed+3)()<.5?4:6):6);
   return build({ty,rar,lv:lvFn(i),ngun:ng,boss,seed,name:boss?'':nameFn()})}
 let ci=0;const crew=()=>GCREW[ci++%GCREW.length];
 const p1names=["Rustjaw","Cogwheel","Scrapper","Dustrunner","Gearhead","Bolthead","Clanker","Slagger","Rivet","Ironhide","Tinbucket","Wrecker","Grinder","Junkyard Dog","Welder","Sparky","Crankshaft","Pistonhead","Ratchet","Boltcutter","Spanner","Cinderhog","Sootface","Pitbull","Cleaver","Hammerhead","Anvil","Forgeling","Gasket","Hubcap"];let pi=0;const pname=()=>p1names[pi++%p1names.length];
 const nm=MIS1.length-1; // 35 real missions (last is the swarm side mission)
 for(let i=0;i<35;i++){const m=MIS1[i],n=WCNT[i]||1;
   for(let k=0;k<n;k++){const last=k==n-1,key=last?String(m.id):m.id+':'+k;
     /* commons and rares only until the last 7 missions (28-33 + The Sovereign); earlier bosses are rare */const rarFn=(i,k,last,boss)=>{if(i==34)return 2;if(boss)return 1;const rr=rng(i*17+k*5+3)();if(i<8)return rr<.75?0:1;if(i<20)return rr<.5?0:1;if(i<28)return rr<.25?0:1;return rr<(i-27)/8+.25?2:1};
     const lvFn=i=>Math.round(1+9*i/34);
     const tyFn=(i,k)=>ty3[(i*7+k*3+Math.floor(i/3))%3];
     const d=i<6?JSON.parse(JSON.stringify(ORIG[key])):mission(i,k,n,last,m,i*131+k*7+11,rarFn,lvFn,tyFn,pname,false);/* first 6 missions: the owner's own hand-made enemies */P1[key]=d;info.push({pl:1,key,i,k,t:d.t.id,l:d.l.id,tk:tr(T[d.t.id].cost),sk:d.name})}}

 // ===== Cinder, Glacier, Nyx, Vanta: one builder, one rarity ladder per planet =====
 function genPlanet(c){/* c: {missions,wcnt,rar(i,k,boss,rr),lv(i),ty(i,k),boss:{i:ty},crew,sk:[hp0,hp1],gt,tag,seed} */
   const D={};let ni=0;const nm=()=>c.crew[ni++%c.crew.length];
   for(let i=0;i<35;i++){const m=c.missions[i],n=c.wcnt[i]||1;
     for(let k=0;k<n;k++){const last=k==n-1,key=last?String(m.id):m.id+':'+k,seed=c.seed+i*131+k*7;
       const boss=!!m.boss&&last,rr=rng(seed+3)();const q=i/34;
       if(!last&&k==0&&n>1&&rng(seed+5)()<.7){/* buggy / tank sidekick first wave */
         const kind=rng(seed+9)()<.5?'buggy':'tank';const sty=c.ty(i,k+1);const sk=sidekick(kind,c.lv(i),rng(seed),100,c.gt(i),sty);
         const base=specMech(sk).max||specMech(sk).hp;const want=c.sk[0]+(c.sk[1]-c.sk[0])*q;const pp=Math.round(want/base*100);
         sk.p=skP(pp,sk.ty);delete sk.ty;sk.name=c.tag+' '+(kind=='buggy'?'Buggy':'Tank');D[key]=sk;info.push({pl:c.tag,key,i,k});continue}
       const ty=boss?(c.boss[i]||c.ty(i,k)):(!last&&m.boss?(c.boss[i]||c.ty(i,k)):c.ty(i,k));
       const rar=c.rar(i,k,boss,rr);const ng=boss?6:rar>=2?(rng(seed+7)()<.3?4:6):(rng(seed+7)()<.5?4:6);
       D[key]=build({ty,rar,lv:c.lv(i),ngun:ng,boss,seed,name:boss?'':nm()});info.push({pl:c.tag,key,i,k})}}
   return D}
 const tyMix=(T0)=>(i,k)=>{let t=T0?T0[i]:ty3[(i*5+k*2+Math.floor(i/2))%3];if(!t||t=='M')t=ty3[(i+k)%3];return t};
 const CT={0:'H',1:'H',2:'P',3:'P',4:'E',5:'E',6:'P',7:'H',8:'H',9:'H',10:'M',11:'P',12:'E',13:'H',14:'E',15:'E',16:'P',17:'P',18:'H',19:'M',20:'E',21:'E',22:'H',23:'H',24:'P',25:'P',26:'M',27:'P',28:'E',29:'E',30:'H',31:'H',32:'P',33:'M',34:'H'};
 const BOSS5={6:'P',13:'H',20:'E',27:'P',34:'H'};
 const mkMis=(base,names,mulR)=>MIS1.slice(0,35).map((m,i)=>{const o={id:base+i,n:names[i],t:m.t,l:m.l,w:m.w,mul:m.mul,r:Math.round(m.r*mulR)};if(m.boss)o.boss=1;return o});
 const CIN=genPlanet({missions:P2.missions,wcnt:P2.wcnt,tag:'Ash',seed:2000,crew:CCREW,boss:BOSS5,ty:tyMix(CT),
   rar:(i,k,b,rr)=>b?(i<27?2:3):i<8?(rr<.6?1:2):i<20?(rr<.2?1:2):i<28?(rr<.85?2:3):(rr<.5?2:3),
   lv:i=>Math.round(10+20*i/34),gt:i=>i<14?1:2,sk:[255,385]});
 const GM=P3.missions,GW=P3.wcnt;
 const GD=genPlanet({missions:GM,wcnt:GW,tag:'Snow',seed:3000,crew:GCREW,boss:{6:'E',13:'P',20:'H',27:'E',34:'P'},ty:tyMix(null),
   rar:(i,k,b,rr)=>b?(i<13?2:3):i<10?(rr<.85?2:3):i<22?(rr<.5?2:3):(rr<.15?2:3),
   lv:i=>Math.round(25+15*i/34),gt:i=>i<17?2:3,sk:[340,470]});
 const NM_=mkMis(3001,NYXN,2),NW=P2.wcnt.slice();
 const ND=genPlanet({missions:NM_,wcnt:NW,tag:'Shade',seed:4000,crew:NCREW,boss:{6:'H',13:'E',20:'P',27:'H',34:'E'},ty:tyMix(null),
   rar:(i,k,b,rr)=>b?(i<13?3:4):i<10?3:(rr<.15+.75*(i-10)/24?4:3),
   lv:i=>Math.round(35+12*i/34),gt:i=>i<17?3:4,sk:[410,530]});
 const VM=mkMis(4001,VANN,2.5),VW=WCNT.slice(0,35).map(x=>x||1);
 const VD=genPlanet({missions:VM,wcnt:VW,tag:'Void',seed:5000,crew:VCREW,boss:{6:'E',13:'H',20:'P',27:'E',34:'H'},ty:tyMix(null),
   rar:()=>4,lv:i=>Math.round(42+8*i/34),gt:()=>4,sk:[470,600]});


 /* bosses are always the toughest: each boss gets at least 1.3x the HP of the toughest enemy met so far on its planet, and more than the boss before it */
 function bossUp(D,mis,wc){const hpOf=d=>{const e=specMech(d);pctMech(e,d.p);return e.hp};let top=0,lastB=0;
   for(let i=0;i<35;i++){const m=mis[i],n=wc[i]||1;const keys=[];for(let k=0;k<n;k++)keys.push(k==n-1?String(m.id):m.id+':'+k);
     for(const key of keys){const d=D[key];if(!d)continue;const isB=m.boss&&key==String(m.id);const h=hpOf(d);
       if(isB){const want=Math.max(top*1.3,lastB*1.1);if(h<want){d.p.hp=Math.ceil(d.p.hp*want/h)}lastB=hpOf(d)}else top=Math.max(top,h)}}}
 bossUp(P1,MIS1,WCNT);bossUp(CIN,P2.missions,P2.wcnt);bossUp(GD,GM,GW);bossUp(ND,NM_,NW);bossUp(VD,VM,VW);
 /* every enemy gets its own name: planet word + role word, never repeated anywhere in the campaign */
 const USED=new Set();
 function rename(D,mis,pre,post,veh,skip){const r=rng(pre.length*977+post.length);const combos=[];pre.forEach(a=>post.forEach(b=>combos.push(a+b)));
   for(let i=combos.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[combos[i],combos[j]]=[combos[j],combos[i]]}let ci_=0;
   const vc={};const id2i={};mis.forEach((m,i)=>id2i[m.id]=i);
   for(const key of Object.keys(D).sort((a,b)=>{const f=x=>{const[m,k]=x.split(':');return id2i[m]*10+(k==null?9:+k)};return f(a)-f(b)})){const d=D[key];const mi=id2i[key.split(':')[0]];
     if(skip&&skip(mi))continue;const last=!key.includes(':');if(mis[mi].boss&&last){d.name='';continue}
     if(d.t.id==85||d.t.id==86){const kinds=d.t.id==85?veh[0]:veh[1];let nm;do{nm=pre[Math.floor(r()*pre.length)]+' '+kinds[Math.floor(r()*kinds.length)]}while(USED.has(nm)&&ci_++<9999);USED.add(nm);d.name=nm;continue}
     let nm;do{nm=combos[ci_++%combos.length]}while(USED.has(nm)&&ci_<combos.length*2);USED.add(nm);d.name=nm}}
 const VEH=[['Buggy','Rover','Runner','Scout','Racer'],['Tank','Crawler','Treader','Hauler','Bulwark']];
 rename(P1,MIS1,['Rust','Scrap','Gear','Bolt','Cog','Dust','Iron','Tin','Slag','Rivet','Crank','Piston'],['jaw','back','fist','head','claw','hound','runner','breaker','grinder','hide','biter','spanner'],VEH,mi=>mi<6);
 rename(CIN,P2.missions,['Ash','Cinder','Ember','Slag','Kiln','Soot','Magma','Pyre','Char','Coal','Blaze','Lava'],['jaw','back','fist','claw','maw','bolt','hound','brand','heart','wick','stoker','burner'],VEH);
 rename(GD,GM,['Frost','Ice','Rime','Snow','Hail','Sleet','Chill','Cryo','Floe','Glacier','Polar','Winter'],['jaw','bite','fist','claw','fang','back','wing','howl','shard','breaker','pick','drift'],VEH);
 rename(ND,NM_,['Shade','Gloom','Dusk','Umbra','Murk','Night','Raven','Veil','Wraith','Ink','Grim','Moon'],['jaw','stalker','fist','claw','fang','wing','caller','reaper','shroud','hunter','maw','spike'],VEH);
 rename(VD,VM,['Void','Null','Rift','Nihil','Abyss','Omega','Zero','Star','Graviton','Quasar','Entropy','Eclipse'],['jaw','bringer','claw','fang','walker','lord','maw','breaker','eater','shard','reaver','core'],VEH);
 return {P1,GM,GW,GD,CIN,NM:NM_,NW,ND,VM,VW,VD,info}},{TT,GNAMES,GCREW,NYXN,VANN,CCREW,NCREW,VCREW,ORIG:JSON.parse(fs.readFileSync(path.join(root,'tools/planet1-orig.json'))),rngSrc:'('+rng.toString()+')'});
fs.writeFileSync(path.join(root,'tools/planet1-new.json'),JSON.stringify(out.P1));
fs.writeFileSync(path.join(root,'tools/planet3.json'),JSON.stringify({missions:out.GM,wcnt:out.GW,designs:out.GD}));
{const p2=JSON.parse(fs.readFileSync(path.join(root,'tools/planet2.json')));p2.designs=out.CIN;fs.writeFileSync(path.join(root,'tools/planet2.json'),JSON.stringify(p2))}
fs.writeFileSync(path.join(root,'tools/planet4.json'),JSON.stringify({missions:out.NM,wcnt:out.NW,designs:out.ND}));
fs.writeFileSync(path.join(root,'tools/planet5.json'),JSON.stringify({missions:out.VM,wcnt:out.VW,designs:out.VD}));
fs.writeFileSync('/tmp/work/gl/info.json',JSON.stringify(out.info));
console.log('P1',Object.keys(out.P1).length,'Cinder',Object.keys(out.CIN).length,'Glacier',Object.keys(out.GD).length,'Nyx',Object.keys(out.ND).length,'Vanta',Object.keys(out.VD).length);
await b.close()})();
