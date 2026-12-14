// Cinder (planet 2) enemy generator, built from the 12 approved sample mechs. Run: NODE_PATH=$(npm root -g) node tools/gen-cinder.js
// Writes designs + wave counts into tools/planet2.json, previews via tools/show-designs.js
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const TYPES={0:'H',1:'H',2:'P',3:'P',4:'E',5:'E',6:'P',7:'H',8:'H',9:'H',10:'M',11:'P',12:'E',13:'H',14:'E',15:'E',16:'P',17:'P',18:'H',19:'M',20:'E',21:'E',22:'H',23:'H',24:'P',25:'P',26:'M',27:'P',28:'E',29:'E',30:'H',31:'H',32:'P',33:'M',34:'H'};
const WAVES=[1,1,2,1,2,2,2, 2,2,1,2,2,2,2, 1,1,2,1,1,1,2, 1,1,1,1,2,1,2, 1,1,3,1,3,2,3];
const BOSS={6:'P',13:'H',20:'E',27:'P',34:'H'};
// torso/leg pools: [id] by rarity (E epic, L legendary, M mythic)
const TOR={E:{P:[[60]]},
 L:{E:[39,65,72,73],H:[29,43,47,69],P:[55,66,70,62]},
 M:{E:[77,21,90,81],H:[78,89,83,79],P:[80,82]}};
const LEG={E:{P:[35,34,31,12,8]},
 L:{P:[24,32,36,37,39],H:[38],E:[40]},
 M:{P:[41,44,50,51,52,3],H:[2,42,45,47],E:[43,46,48,49]}};
// guns: [slotkind][rarity][type]  (ammo guns flagged in game data)
const GUN={top:{L:{H:[201,126,133,122],E:[202,127,131,130],P:[203,132,119]},M:{H:[95,94,102,101,114,86],E:[91,90,104,103,116,191],P:[93,92,100,99,112,97]}},
 side:{L:{H:[398,390,405,330,378],E:[391,406,335,415],P:[329,331,407,394,408,402]},M:{H:[456,455,439,442,460,454,26,468,433],E:[458,457,440,443,25,437,333,426],P:[441,444,332,24,431,28]}}};
const DRONE={H:[233,229,84,242],E:[234,235,237,83],P:[230,215,240,241,243]};
const HOOK={H:[44,52,47],E:[46,54,51],P:[42,48,50]};
const RES={A:{P:[114],H:[115],E:[116],all:98},B:{P:[172],H:[171],E:[173],all:168},C:{P:[234],H:[235],E:[232],all:255}};
const MODS={A:{E:[98,116,203,202,192,211,216,78,174,9],H:[98,115,203,189,165,174,151,211,9],P:[98,114,203,203,213,165,218,9]},
 B:{E:[168,173,204,204,210,212,250,78,218,17],H:[168,171,204,204,214,212,209,219,253,9],P:[168,172,204,204,204,213,216,211,208,9]},
 C:{E:[255,232,268,268,282,279,215,284,283,18],H:[255,268,268,284,281,279,282,283,252,9],P:[255,234,268,268,284,283,282,215,279,9]}};
const NAMES=["Ashjaw", "Cinderback", "Slagfist", "Emberclaw", "Kilnhead", "Soothide", "Magmaw", "Pyrebolt", "Smelter", "Ironwick", "Scorchling", "Blazetooth", "Charhound", "Cokeback", "Flarewing", "Furnaceman", "Gritfire", "Hearthguard", "Ingot", "Kindler", "Lavabrute", "Moltenjaw", "Ovenfist", "Pitcrawler", "Quenchbot", "Rustflare", "Sparkjaw", "Tempering", "Vulcanite", "Welder", "Ashwalker", "Brandmark", "Coalheart", "Draffhound", "Emberjack", "Firebrand", "Glowrider", "Hotshot", "Infernus", "Jetstack", "Kilnbreaker", "Lavaback", "Moltmaw", "Nightforge", "Obsidian", "Pyroclaw", "Redhot", "Slagrunner", "Torchbearer", "Underfire", "Venthead", "Wildfire"];
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const P0=JSON.parse(fs.readFileSync(path.join(root,'tools/planet2.json')));const IDS=P0.missions.map(m=>m.id);
(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.goto('file://'+root+'/index.html');await p.waitForTimeout(3500);
const out=await p.evaluate(({TYPES,WAVES,BOSS,TOR,LEG,GUN,DRONE,HOOK,MODS,rngSrc,IDS,NAMES})=>{
 const rng=eval(rngSrc);const G=(id,lv)=>({id,lv,sh:false});const designs={},info=[];let nameIx=0;const hist={E:[],H:[],P:[]};
 const pick=(arr,r,h)=>{const c=arr.filter(x=>!h.slice(-2).includes(x));const a=c.length?c:arr;return a[Math.floor(r()*a.length)]};
 for(let i=0;i<35;i++){const boss=BOSS[i],n=WAVES[i],s=i/34;
  for(let k=0;k<n;k++){const last=k==n-1,isB=!!boss&&last,r=rng(i*31+k+7);
   let ty=TYPES[i];if(ty=='M')ty='EHP'[(k+i)%3];if(boss&&!last)ty=boss;if(isB)ty=boss;
   const ss=s+k*.012;
   // rarity
   let rar;if(isB)rar=i==6?'E':i==13?'L':'M';else if(i<10)rar='L';else if(i<18)rar=r()<.55?'M':'L';else rar=r()<.88?'M':'L';
   if(ty!='P'&&rar=='E')rar='L';
   const tier=isB?(i==6||i==13?'B':i==20?'B':'C'):(i<10?'A':i<23?'B':'C');
   const T=pick(TOR[rar][ty],r,hist[ty]);hist[ty].push(T);
   const lg=pick(LEG[rar][ty],r,[]);
   const lv=Math.min(50,Math.round(10+36*ss)+(isB?4:0));
   // guns
   const ng=isB?6:(i<8?2:(i<17?4:(r()<.5?4:6)));
   const gk=(kind,ra)=>{const L=GUN[kind][ra][ty];return L[Math.floor(r()*L.length)]};
   const rg=(kind)=>{let ra=(tier=='A')?'L':(tier=='B'?(r()<.45?'L':'M'):'M');if(isB&&i>=20)ra='M';return gk(kind,ra)};
   const w={};let ammoPairs=0;const place=(a,b,kind)=>{let id=rg(kind),tries=0;while((W[id].am||W[id].ra)&&ammoPairs>=1&&tries++<20)id=rg(kind);if(W[id].am||W[id].ra)ammoPairs++;w[a]=G(id,lv);w[b]=G(id,lv)};
   if(ng==2)place(2,3,'side');
   else if(ng==4){if(r()<.6){place(0,1,'top');place(2,3,'side')}else{place(2,3,'side');place(4,5,'side')}}
   else{place(0,1,'top');place(2,3,'side');place(4,5,'side')}
   const di=Math.min(DRONE[ty].length-1,Math.floor(ss*DRONE[ty].length*1.05)),hi=Math.min(HOOK[ty].length-1,Math.floor(ss*HOOK[ty].length*1.05));
   w[6]=G(DRONE[ty][di],lv);w[7]=G(HOOK[ty][hi],lv);
   let mods=MODS[tier][ty].slice();
   if(tier=='C'&&ty=='H'&&!isB&&T!=89&&T!=83){const j=mods.indexOf(252);if(j>=0)mods[j]=235}/* late heat mechs get the +20 fire negator unless the torso already carries 20+ */
   if(isB&&i==27){mods[0]=230;mods[1]=229}
   if(isB&&i==20){mods=[230,228,204,204,209,212,250,218,17,213]}
   if(isB&&i==13){mods=MODS.B.H.slice()}
   if(tier=='B'&&i>=17&&!isB){const j=mods.indexOf(204);if(j>=0)mods[j]=268}
   if(isB&&i==34){mods=[168,235,268,268,284,281,277,214,283,9]}
   const d={t:G(T,lv),l:G(lg,lv),w,m:mods.map(x=>G(x,10)),p:{hp:100,dmg:100,hc:100,cool:100,en:100,enr:100},name:isB?'':NAMES[nameIx++]};
   if(i<2){d.p.dmg=85;d.p.hp=90}
   // feasibility: drop to cheaper pair if guns cost too much
   const hasA=Object.values(w).some(x=>W[x.id].am),hasR=Object.values(w).some(x=>W[x.id].ra);
   if(hasA)d.am=240;if(hasR)d.ra=240;
   /* sanity: an energy mech must out-cap its heat, a heat mech its energy, a physical mech must carry a little more heat than energy; swap balance modules until it holds */
   {const ENG=[189,209,252,282,208,210,212,279,211],HEAT=[213,214,284,151,215,216];const cEN=[213,215,214,284,218,283,219,250,253,281,78,151,216,217,277,273],cHE=[208,209,210,252,282,189,211,212,279,218,283,219];
    const bad=()=>{const e0=specMech(d);return ty=='E'?e0.enCap<e0.hc*1.1:ty=='H'?e0.hc<e0.enCap*1.08:e0.hc<e0.enCap*1.03};
    for(let it=0;it<(ty=="P"?1:5)&&bad();it++){const used=d.m.map(x=>x.id);const cnt=ty=='E'?cEN:cHE,boost=ty=='E'?ENG:HEAT;const j=d.m.findIndex(x=>cnt.includes(x.id));const nb=boost.find(x=>!used.includes(x));if(j<0||nb==null)break;d.m[j]=G(nb,10)}}
   const e=specMech(d);const gs=[0,1,2,3,4,5].map(x=>w[x]&&W[w[x].id]).filter(Boolean);
   const top2=(f)=>gs.map(f).sort((a,b)=>b-a).slice(0,2).reduce((a,b)=>a+b,0);
   const ok=top2(g=>g.en||0)<=e.enCap*.6&&top2(g=>g.ht||0)<=e.hc*.6;
   const key=k==n-1?String(IDS[i]):IDS[i]+':'+k;
   designs[key]=d;info.push({i,k,key,ty,tier,rar,T:T,L:lg,ok,hp:Math.round(e.hp),res:e.rs})}
 }
 return {designs,info}},{TYPES,WAVES,BOSS,TOR,LEG,GUN,DRONE,HOOK,MODS,IDS,NAMES,rngSrc:'('+rng.toString()+')'});
const f=path.join(root,'tools/planet2.json');const P=JSON.parse(fs.readFileSync(f));
P.designs=out.designs;P.missions.forEach((m,i)=>{m.waves=WAVES[i];m.boss=BOSS[i]?1:0});
fs.writeFileSync(f,JSON.stringify(P));fs.writeFileSync('/tmp/work/cinder-info.json',JSON.stringify(out.info));
console.log(out.info.filter(x=>!x.ok).length+' infeasible of '+out.info.length);console.log(out.info.map(x=>x.key+' '+x.ty+x.tier+x.rar+' hp'+x.hp+(x.ok?'':' !')).join('\n'));await b.close()})();
