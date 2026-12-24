/* Makes supabase/anticheat.sql: supabase/src/anticheat.sql + the prices, odds, items and rewards read out of index.html (ecoCfg) + a fresh account's starting items.
   node tools/eco-sql.js   (needs playwright: NODE_PATH=$(npm root -g)) */
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),U='file://'+R+'/index.html';
 const p=await b.newPage();await p.goto(U);await p.waitForTimeout(5000);const c=await p.evaluate(()=>ecoCfg());
 await p.evaluate(()=>{localStorage.clear();localStorage.setItem('fv_profile','test')});await p.goto(U);await p.waitForTimeout(6000);
 c.start=await p.evaluate(()=>{const o={};for(const k of ECOK_)if(S[k]!==undefined&&!["qs","gm","dx","dsp","ms"].includes(k))o[k]=S[k];return JSON.parse(JSON.stringify(o))});await b.close();
 console.log('start',JSON.stringify(c.start).slice(0,700));
 {const w=Object.assign({},c);delete w.start;fs.writeFileSync(R+'/eco.json',JSON.stringify(w))}   // the website serves this one, the database fetches it (eco_refresh)
 const j=JSON.stringify(c);if(j.includes('$cfg$'))throw 'bad';
 fs.writeFileSync(R+'/supabase/anticheat.sql',fs.readFileSync(R+'/supabase/src/anticheat.sql','utf8')+"\ninsert into public.eco_cfg(id,data) values(1,$cfg$"+j+"$cfg$::jsonb) on conflict(id) do update set data=public.eco_cfg.data||excluded.data, at=now();\nselect 'Anti-cheat is on' as done;\n");
 console.log('cfg KB',j.length/1024|0,'items',Object.values(c.it).map(x=>x.length).join('/'),'hash',c.h)})().catch(e=>{console.log(e);process.exit(1)});
