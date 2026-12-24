// stills of the ending after The Sovereign: node end.js WIDTH HEIGHT OUTPREFIX seconds...
const{chromium}=require('playwright');const[,,W,H,out,...ts]=process.argv;(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:+W,height:+H}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()=='error'&&/^ending/.test(m.text())&&!/audio/.test(m.text())&&console.log('CE',m.text().slice(0,300)));
await p.goto('file://'+require('path').resolve(__dirname,'../../index.html')+'');await p.waitForFunction(()=>!document.getElementById('fvl'),null,{timeout:90000});
await p.evaluate(()=>{S.tutDone=1;S.mute=true;document.head.insertAdjacentHTML('beforeend','<style>#wkx,#nwx,#wl,#tut{display:none!important}</style>');show('camp');const i=MIS.findIndex(m=>m.id==24);sm=i;camp();startBattle(Object.assign({},MIS[i]))});
await p.waitForTimeout(9000);await p.evaluate(()=>{B.wi=B.wn-1;B.e.hp=0;B.e.gone=true;finish(true)});await p.waitForTimeout(2500);
await p.evaluate(()=>document.getElementById('back').click());await p.waitForTimeout(2500);
console.log(await p.evaluate(()=>'on '+!!END.on));let n=0;for(const t of ts){await p.evaluate(t=>{END.on.dbg=t},+t);await p.waitForTimeout(250);await p.screenshot({path:out+(n++)+'.png'})}
await p.evaluate(()=>{END.on.dbg=null;END.on.stop()});await p.waitForTimeout(3500);await p.screenshot({path:out+'end.png'});console.log(await p.evaluate(()=>JSON.stringify({on:!!END.on,v:S.endV,tr:document.getElementById('battle').style.cssText,due:END.due({id:24},true),pl:plOpen(1)})));await b.close()})()
