/* Turns tools/planet<N>.json (gen-planet.js draft) into the final data the game embeds: smooths the hp/damage scale curve,
   adds the mission fields (t/l/w from the source mission) and reports win rates against the previous enemy and the planet 1 field.
   usage: NODE_PATH=$(npm root -g) node tools/finish-planet.js 2 */
const {chromium}=require('playwright');const fs=require('fs');
const PLN=+process.argv[2]||2,F=`tools/planet${PLN}.json`;const D=JSON.parse(fs.readFileSync(F,'utf8'));
(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file:///home/claude/forged-vanguards/index.html');await p.waitForTimeout(3500);
const src=fs.readFileSync(__dirname+'/balance-bot.js','utf8');const m=src.match(/await p\.evaluate\(\(\)=>\{\n([\s\S]*?)\n\}\);\nconst meta/);
await p.evaluate(new Function("return ()=>{"+m[1]+"}")());
const R=await p.evaluate(D=>{
  const med=(a,i,w)=>{const s=a.slice(Math.max(0,i-w),i+w+1).sort((x,y)=>x-y);return s[s.length>>1]};
  const sc=D.missions.map(q=>q.scale),bossI=D.missions.map(q=>q.boss);
  /* the duel bot is too noisy to tune hp/damage per mission (win rates swing 0%/100%), so strength comes from the source enemy's power rank, item level and re-themed guns: flat 100%, bosses 110% */
  const sm=sc.map((v,i)=>bossI[i]?110:100);
  const keyOf=(q,k,last)=>q.id+(k==last?"":":"+k);
  D.missions.forEach((q,i)=>{const src=MIS.find(m=>m.id==q.from);q.scale=sm[i];q.mul=+(sm[i]/100).toFixed(2);q.t=src.t;q.l=src.l;q.w=src.w;q.k=src.k;
    for(let k=0;k<q.waves;k++){const key=keyOf(q,k,q.waves-1),d=D.designs[key];const s=k==q.waves-1?sm[i]:Math.max(60,Math.round(sm[i]*(.7+.1*k)));d.p.hp=s;d.p.dmg=s}});
  const mech=d=>{const e=specMech(d);pctMech(e,d.p);return e};
  const win=(a,b2,N)=>{let w=0;for(let r=0;r<N;r++){const f=r%2==0;const A=mech(a),B2=mech(b2);const res=f?__duel(A,B2):__duel(B2,A);w+=res=="draw"?.5:(f?res=="p":res=="e")?1:0}return Math.round(100*w/N)};
  const main=q=>D.designs[q.id+""];const rows=[];
  D.missions.forEach((q,i)=>{const ref=i?main(D.missions[i-1]):CAMPD[mqKey(14,WV(14).length-1)];rows.push([i+1,q.n,q.boss?"BOSS":"",q.scale,win(main(q),ref,20)])});
  return {D,rows}},D);
fs.writeFileSync(F,JSON.stringify(R.D));
console.log('# name scale  winrate-vs-previous');for(const r of R.rows)console.log(String(r[0]).padStart(2),r[1].padEnd(18),r[2].padEnd(4),String(r[3]).padStart(4),String(r[4]).padStart(4)+'%');
await b.close()})()
