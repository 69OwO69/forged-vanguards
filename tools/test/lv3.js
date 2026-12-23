const{chromium}=require('playwright'),fs=require('fs');(async()=>{
let s=fs.readFileSync('/tmp/one.html','utf8');const R=(a,b)=>{if(s.split(a).length!=2)throw Error(a+' '+s.split(a).length);s=s.replace(a,()=>b)};
R('async function lvPost(L,seq,payload){','async function lvPost(L,seq,payload){return window.__post(L.me,JSON.parse(JSON.stringify(payload)));');
R('await sbRpc("live_poll",{p_match:L.id,p_after:L.after}).catch','await window.__poll(L.me,L.after).catch');R('id:rp.uid}:sbSess(),two=','id:rp.uid}:{id:window.__me},two=');fs.writeFileSync('/tmp/lv.html',s);s=null;
const b=await chromium.launch({args:['--mute-audio']}),ev=[];const pg=[];
for(const me of['A1','B1']){const p=await b.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>console.log('ERR',me,e.message,(e.stack||'').split('\n').slice(1,3).join()));p.on('console',m=>{if(m.type()=='error'&&!/ERR_|Failed to load/.test(m.text()))console.log(me,m.text().slice(0,300))});
 await p.exposeFunction('__post',(m,pl)=>{ev.push({id:ev.length+1,s:m,p:pl});return true});await p.exposeFunction('__poll',(m,a)=>ev.filter(e=>e.s!=m&&e.id>a));await p.addInitScript(m=>{window.__me=m},me);
 await p.goto('file:///tmp/lv.html');await p.waitForFunction(()=>!document.getElementById('fvl'),null,{timeout:120000});pg.push(p)}
const build=await pg[0].evaluate(()=>{S.sel.t=21;S.sel.l=53;S.sel.w=[null,null,478,263,264,null,null];return JSON.parse(JSON.stringify(arSnap()))});
for(const p of pg)await p.evaluate(bd=>{for(const i of['wl','nwx','wkx','tut'])try{document.getElementById(i).style.display='none'}catch(e){}S.tutDone=1;show('menu');window.__sn=[];const q=playBuf;playBuf=function(k){if(/^ts/.test(k))__sn.push(k);return q.apply(this,arguments)};
 lvGo(document.createElement('div'),{id:'m1',kind:'2v2',a2:null,b2:null,a2_name:'amy',b2_name:'ben',a2_build:bd,b2_build:bd,a:'A1',b:'B1',a_name:'ann',b_name:'bob',a_build:bd,b_build:bd,seed:77,ranked:false})},build);

const K=["hp","max","heat","en","enCap","enMax","hc","cool","am","ra","res","ovUsed","tsU","tstop","ice","stUsed","magUsed","dead"];
const sn=(p,w)=>p.evaluate(([K,w])=>{const m=w=='tp'?B.t2.p[0]:w=='te'?B.t2.e[0]:B[w];return m?Object.fromEntries(K.map(k=>[k,m[k]==null||m[k]===false?0:m[k]])):null},[K,w]);
const ready=i=>pg[i].evaluate(()=>$('vs').classList.contains('hide')&&B.turn=='p'&&!B.busy&&B.live.open&&!B.p.did&&!B.over);
const act=(i,k)=>pg[i].evaluate(k=>{let d;const D=Math.abs(B.p.x-B.e.x);const f=B.p.weps.findIndex((w,i)=>legal(B.p,B.e,i));if(k=='kill'&&f>=0)d={f:''+f};else if(k=='kill'&&D>4)d={a:'r'};else if(k=='kill'&&D<3)d={a:'l'};else d={a:'cool'};$('ctl').onclick({target:{dataset:d,disabled:false,_ok:1,classList:{contains:()=>false},closest(){return this}}});return JSON.stringify(d)},k);
for(const p of pg)await p.waitForFunction(()=>window.B&&B.t2||typeof B!='undefined'&&B&&B.t2,null,{timeout:30000});
const weak=async(side)=>{for(let i=0;i<2;i++)await pg[i].evaluate(s=>{const v=B[s],a=B[s=='p'?'e':'p'];Object.assign(v,{hp:1,en:3,enCap:50,enMax:5,heat:20,hc:60,cool:5,tsU:1,ovUsed:true,stUsed:true});a.hp=a.max},i==side?'p':'e')};
for(const victim of[0,1]){const killer=1-victim,fresh=await sn(pg[victim],'tp');await weak(victim);const T=Date.now();let log=[];
 while(Date.now()-T<90000){if(await pg[0].evaluate(()=>B.t2.p.length)<(victim==0?1:1)&&victim==0)break;if(victim==1&&await pg[1].evaluate(()=>B.t2.p.length)<1)break;if(await ready(victim))log.push('v'+await act(victim,'cool'));else if(await ready(killer))log.push('k'+await act(killer,'kill'));await pg[0].waitForTimeout(400)}
 await pg[0].waitForTimeout(3500);const chk=async n=>{for(let i=0;i<2;i++){const g=await sn(pg[i],i==victim?'p':'e'),d=K.filter(k=>g[k]!==fresh[k]).map(k=>k+' '+fresh[k]+'->'+g[k]);console.log('victim',victim,n,i==victim?'own screen':'enemy screen',d.length?d.join(', '):'partner is fresh')}};
 await chk('after drop');console.log('   ',log.slice(-5).join(' '),await pg[victim].evaluate(()=>[B.turn,JSON.stringify(B.tl)].join()));
 await pg[0].waitForTimeout(500);const T2=Date.now();while(!await ready(victim)&&Date.now()-T2<15000)await pg[0].waitForTimeout(200);console.log('   partner can act:',await ready(victim));await act(victim,'cool');await pg[0].waitForTimeout(3500);await chk('one action later')}
await b.close();process.exit()})().catch(e=>{console.log('FAIL',e.message);process.exit()})
