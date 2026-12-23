const{chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--mute-audio']});const p=await b.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n').slice(1,3).join()));await p.goto('file:///home/claude/forged-vanguards/index.html');await p.waitForFunction(()=>!document.getElementById('fvl'),null,{timeout:90000});
const start=async(mi)=>{await p.evaluate((mi)=>{for(const i of['wl','nwx','wkx','tut'])try{document.getElementById(i).style.display='none'}catch(e){}S.tutDone=1;S.sel.t=21;S.sel.l=53;S.sel.w=[null,null,263,264,null,null,null];show('menu');startBattle(mi==null?undefined:MIS[mi])},mi);
for(let z=0;z<60;z++){if(await p.evaluate(()=>{const q=document.querySelector('#bfp.on .c');if(q){q.click();return 0}return B.turn=='p'&&!B.busy&&$('vs').classList.contains('hide')&&!document.body.classList.contains('cine')}))break;await p.waitForTimeout(700)}};
await start();
await p.evaluate(()=>{window.__say=[];new MutationObserver(()=>{const x=($('msg')||$('say')||{}).textContent;if(x&&x!=__say[__say.length-1])__say.push(x)}).observe(document.body,{subtree:true,childList:true,characterData:true});const _p=playBuf;window.__sn=[];playBuf=function(k){if(/^ts/.test(k))__sn.push(k+'@'+Math.round(performance.now()-(window.__t0||0))+(BUF[k]?'':'(no buf)'));return _p.apply(this,arguments)};B.p.x=B.p.vx=2;B.e.x=B.e.vx=6;B.e.max=B.e.hp=9000;B.p.max=B.p.hp=9000;controls()});await p.waitForTimeout(900);
console.log('mech',await p.evaluate(()=>[B.p.ts,B.p.name,B.e.ts,B.e.buff,B.mi,B.tl.p,!!document.querySelector('[data-a=ab]'),MTB.stopT.b?1:0].join()));
await p.screenshot({path:'/tmp/ts_0.png'});
await p.evaluate(()=>{window.__s0=__spd;__s0(.2);window.__spd=()=>{};window.__t0=performance.now();document.querySelector('[data-a=ab]').click()});
let k=1;for(const t of[400,700,1000,1700,2100,2900,3150]){await p.waitForFunction(t=>performance.now()-__t0>=t,t,{polling:15,timeout:60000});await p.screenshot({path:`/tmp/ts_${k++}.png`})}
await p.evaluate(()=>{__s0(1);window.__spd=__s0});await p.waitForTimeout(400);
const st=()=>p.evaluate(()=>JSON.stringify({turn:B.turn,tl:B.tl,busy:B.busy,en:B.p.en,did:!!B.p.did,tsU:B.p.tsU,tstop:B.e.tstop,ice:B.e.ice,rate:(B.grl||[]).map(x=>x.a+'='+x.g),err:GRX.err&&GRX.err.stack,ev:B.rpR&&B.rpR.ev.map(e=>e.a||'f'+e.f).join()}));
console.log('after',await st());console.log('sounds',await p.evaluate(()=>__sn.join(' ')));
await p.screenshot({path:'/tmp/ts_8.png'});
// play my remaining turns
await p.evaluate(()=>{window.__acts=[];const e=endTurn;endTurn=function(){__acts.push(B.turn+B.tl[B.turn]);return e.apply(this,arguments)}});
await p.evaluate(()=>{window.__t0=performance.now()});
for(let n=0;n<2;n++){await p.evaluate(()=>{if(B.turn=='p'&&!B.busy)$('ctl').onclick({target:{dataset:{a:'cool'},disabled:false,_ok:1,classList:{contains:()=>false},closest(){return this}}})});await p.waitForTimeout(2600);if(await p.evaluate(()=>B.turn=='e'))break}
await p.waitForFunction(()=>B.turn=='p'&&!B.busy,null,{timeout:30000});
console.log('actions',await p.evaluate(()=>__acts.join()),'sounds',await p.evaluate(()=>__sn.join(' ')));console.log(await st());console.log(await p.evaluate(()=>__say.join(' | ')));
// the bot uses it on me
await p.evaluate(()=>{B.e.ts=1;B.e.tsU=0;B.e.hp=100;B.e.max=9000;B.e.hp=4000;__acts.length=0;__say.length=0;__sn.length=0;window.__t0=performance.now()});
for(let n=0;n<8&&!await p.evaluate(()=>B.p.tstop);n++){await p.evaluate(()=>{if(B.turn=='p'&&!B.busy)$('ctl').onclick({target:{dataset:{a:'cool'},disabled:false,_ok:1,classList:{contains:()=>false},closest(){return this}}})});await p.waitForTimeout(900)}
await p.waitForFunction(()=>B.p.ice,null,{timeout:30000});await p.waitForTimeout(500);await p.screenshot({path:'/tmp/ts_9.png'});
await p.waitForFunction(()=>B.turn=='p'&&!B.busy,null,{timeout:40000});console.log('BOT actions',await p.evaluate(()=>__acts.join()));console.log(await st());console.log(await p.evaluate(()=>__say.join(' | ')),await p.evaluate(()=>__sn.join(' ')));
// overheat + stopped = whole turn lost
await p.evaluate(()=>{B.e.tsU=0;B.e.ts=0;B.p.tsU=0;B.e.tstop=1;B.e.heat=B.e.hc+1;__acts.length=0;__say.length=0});
for(let n=0;n<14&&await p.evaluate(()=>__acts.filter(x=>x[0]=='e').length<1||B.turn!='p'||B.busy);n++){await p.evaluate(()=>{if(B.turn=='p'&&!B.busy&&!__acts.some(x=>x[0]=='e'))$('ctl').onclick({target:{dataset:{a:'cool'},disabled:false,_ok:1,classList:{contains:()=>false},closest(){return this}}})});await p.waitForTimeout(1200)}
console.log('OVERHEAT',await p.evaluate(()=>__acts.join()+' :: '+__say.join(' | ')),await st());
// campaign
await p.evaluate(()=>{B.over=true;$('over').classList.add('hide')});await p.waitForTimeout(500);await start(9);console.log('campaign',await p.evaluate(()=>{B.e.ts=1;B.e.buff=1;B.e.hp=1;controls();return [B.e.noAb,aiAb(B.e,B.p),!!document.querySelector('[data-a=ab]'),GRX.gen(B.e,B.p).filter(a=>a.k=='z'||a.k=='o').length].join()}));
await b.close();process.exit()})().catch(e=>{console.log('FAIL',e.message);process.exit()})
