/* Planet generator: builds the 35 missions + enemy designs of a new planet from planet 1's designs, re-themes their weapons,
   sets item levels along the power curve, then calibrates each enemy's hp/damage % with the balance-bot duel loop so that
   enemy i beats enemy i-1 about 55% of the time (bosses 68%). Planet 1 is never modified.
   usage: NODE_PATH=$(npm root -g) node tools/gen-planet.js <planetNo 2..5> [out.json] */
const {chromium}=require('playwright');const fs=require('fs');
const PLN=+process.argv[2]||2,OUT=process.argv[3]||`tools/planet${PLN}.json`;
const CFG={2:{name:"Cinder",ty:["fire"],lv:[10,25],id0:1000,names:["Ashen Trail","Slag Run","Kiln Watch","Ember Road","Smelter Gate","Furnace Line","Cinder Ridge","Magma Cut","Char Pit","Soot Yard","Brimstone Pass","Foundry Floor","Lava Bridge","Pyre Hill","Coal Depot","Blaze Row","Ignition Gate","Scorch Field","Molten Stair","Ash Cathedral","Heat Sink","Flare Station","Obsidian Gap","Thermal Vault","Burnout Line","Vent Crossing","Crucible","Searing Ridge","Inferno Lane","Pyroclast","Smolder Gate","Cauldron","Flashpoint","Emberfall","Cinder Throne"]},
 3:{name:"Glacier",ty:["phys","energy"],cd:1,lv:[18,32],id0:2000},4:{name:"Nyx",ty:["energy"],lv:[26,40],id0:3000},5:{name:"Vanta",ty:["fire","energy","phys"],lv:[34,50],id0:4000}}[PLN];
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file:///home/claude/forged-vanguards/index.html');await p.waitForTimeout(3500);
/* duel loop (same as tools/balance-bot.js) */
const src=fs.readFileSync(__dirname+'/balance-bot.js','utf8');
const m=src.match(/await p\.evaluate\(\(\)=>\{\n([\s\S]*?)\n\}\);\nconst meta/);
await p.evaluate(new Function("return ()=>{"+m[1]+"}")());
const PW=JSON.parse(fs.readFileSync('/tmp/work/balance.json','utf8')).res.RR.power;/* [mission index, planet 1 power score] */
const R=await p.evaluate(({CFG,PLN,PW})=>{
  const rnd=n=>Math.floor(Math.random()*n),pick=a=>a[rnd(a.length)];
  const cls=i=>{const w=W[i];return w.drone?6:w.hook?7:w.chrg?8:w.side?"s":"t"};
  const pool={s:[],t:[]};W.forEach((w,i)=>{if(!w||w.gone||w.drone||w.hook||w.chrg||w.mythic||w.melee)return;if(!CFG.ty.includes(w.ty==="heat"?"fire":w.ty))return;pool[cls(i)].push(i)});
  const tr=i=>tier(W[i].cost||0);
  const n=35,keys=[];for(let i=0;i<n;i++){if(MIS[i].swarm)continue;const wv=WV(i);for(let k=0;k<wv.length;k++)keys.push([i,k,mqKey(i,k)])}
  const lvAt=i=>Math.round(CFG.lv[0]+(CFG.lv[1]-CFG.lv[0])*i/(n-1));
  const build=(i,key)=>{const d=JSON.parse(JSON.stringify(CAMPD[key]));const lv=lvAt(i)+(MIS[i].boss?3:0);
    for(const s of Object.keys(d.w||{})){const it=d.w[s],c=+s<=1?"t":+s<=5?"s":+s;if(c==="t"||c==="s"){const o=it.id,t0=tr(o),cand=pool[c].filter(x=>Math.abs(tr(x)-t0)<=1);if(cand.length&&Math.random()<.65&&!(W[o].ty==="fire"&&CFG.ty.includes("fire")&&Math.random()<.5))it.id=pick(cand)}it.lv=lv}
    if(d.t)d.t.lv=lv;if(d.l)d.l.lv=lv;(d.m||[]).forEach(x=>x.lv=Math.min(lv,10));d.p={hp:100,dmg:100,hc:100,cool:100,en:100,enr:100};d.name=undefined;return d};
  const mech=d=>{const e=specMech(d);pctMech(e,d.p);return e};
  const win=(d1,d2,N)=>{let w=0;for(let r=0;r<N;r++){const f=r%2==0;const A=mech(d1),Bm=mech(d2);const res=f?__duel(A,Bm):__duel(Bm,A);w+=res=="draw"?.5:(f?res=="p":res=="e")?1:0}return w/N};
  const out={missions:[],designs:{}};let prev=null;
  const used=new Set();const PANEL=PW.slice().sort((x,y)=>x[1]-y[1]).filter((_,q,arr)=>q%Math.ceil(arr.length/8)==0).map(x=>x[0]);
  for(let i=0;i<n;i++){if(MIS[i].swarm)continue;
    /* source design: bosses reuse the planet 1 boss of the same slot; other missions take the unused planet 1 mission whose power is closest to the target curve (30 -> 96) */
    let j=i;if(!MIS[i].boss){const T=30+66*i/(n-1);let bd=1e9;for(const [a,pw] of PW){if(MIS[a].boss||MIS[a].swarm||used.has(a))continue;const dd=Math.abs(pw-T);if(dd<bd){bd=dd;j=a}}used.add(j)}
    const wv=WV(j),last=wv.length-1;
    const ds=[];for(let k=0;k<wv.length;k++){const key=mqKey(j,k);ds.push([key,build(i,key)])}
    const main=ds[last][1],boss=!!MIS[i].boss;
    /* calibrate against a fixed panel of 8 planet 1 enemies spread over its power range (a chain "beat the previous one" is not transitive and swings 0%/100%):
       target mean win rate climbs from 40% to 95%, bosses +8 */
    const target=Math.min(.97,.40+.55*i/(n-1)+(boss?.08:0));
    const panel=PANEL.map(a=>CAMPD[mqKey(a,WV(a).length-1)]);
    const winP=(d)=>{let w=0,t=0;for(const o of panel)for(let r=0;r<6;r++){const f=r%2==0;const A=mech(d),Bm=mech(o);const res=f?__duel(A,Bm):__duel(Bm,A);w+=res=="draw"?.5:(f?res=="p":res=="e")?1:0;t++}return w/t};
    let lo=60,hi=220,best=100;for(let it=0;it<5;it++){const mid=(lo+hi)/2;main.p.hp=Math.round(mid);main.p.dmg=Math.round(mid);const wr=winP(main);if(wr<target)lo=mid;else hi=mid;best=mid}
    main.p.hp=main.p.dmg=Math.round(best);
    for(let k=0;k<last;k++){const d=ds[k][1];const sc=Math.round(best*(.7+.1*k));d.p.hp=Math.max(60,sc);d.p.dmg=Math.max(60,sc)}
    ds.forEach(([key,d],k)=>{const nk=(CFG.id0+MIS[i].id)+(k==last?"":":"+k);out.designs[nk]=d});
    out.missions.push({id:CFG.id0+MIS[i].id,n:CFG.names?CFG.names[i]:MIS[i].n+" "+PLN,boss:MIS[i].boss?1:0,mul:+(best/100).toFixed(2),r:Math.round(MIS[i].r*1.5),from:MIS[j].id,waves:wv.length,scale:Math.round(best)});
    prev=main}
  return out},{CFG,PLN,PW});
fs.writeFileSync(OUT,JSON.stringify(R));
console.log(CFG.name,'missions',R.missions.length,'designs',Object.keys(R.designs).length);
for(const q of R.missions)console.log(String(q.id).padEnd(6),q.n.padEnd(20),q.boss?'BOSS':'    ','scale',q.scale);
await b.close()})()
