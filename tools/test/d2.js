// 2v2: what does the partner look like when it drops in? every way to die, both sides, offline (start2v2)
const{chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--mute-audio']});const p=await b.newPage({viewport:{width:640,height:360}});p.on('pageerror',e=>console.log('ERR',e.message,(e.stack||'').split('\n').slice(1,3).join()));
await p.goto('file:///home/claude/forged-vanguards/index.html');await p.waitForFunction(()=>!document.getElementById('fvl'),null,{timeout:90000});
await p.evaluate(()=>{for(const i of['wl','tut'])document.getElementById(i).style.display='none';S.tutDone=1;show('menu');S.sel.t=21;S.sel.l=53;S.sel.w=[91,null,478,263,264,null,476,null,null];S.sel.wu=S.sel.w.map(i=>i==null?null:XS('w',i)[0].u);
 window.F=["hp","max","heat","en","enCap","enMax","hc","cool","am","ra","res","rs","rp","rf","re","ovT","tpUsed","chUsed","hkUsed","magUsed","stUsed","gsUsed","ovUsed","tsU","tstop","ice","wuse","used","spT","don","shdOn","did","dead","_hid","shutT"];window.pk=m=>{const o={};F.forEach(k=>{if(m[k]!=null)o[k]=JSON.stringify(m[k])});o.kits=JSON.stringify((m.kits||[]).map(k=>k&&k.used));return o};
 window.__s0=__spd;window.__spd=()=>{}});
await p.waitForTimeout(3000);await p.evaluate(()=>document.querySelectorAll('.mqx').forEach(q=>q.getClientRects().length&&q.click()));
for(const side of['p','e'])for(const how of['shot','drone','gas','rocket','stomp']){
 const r=await p.evaluate(async([side,how])=>{const w=t=>new Promise(r=>__rn&&setTimeout(r,t));__s0(4);window.__sel=window.__sel||JSON.stringify(S.sel);S.mi=0;S.sel=JSON.parse(__sel);S.mechs=[0,1,2].map(()=>JSON.parse(__sel));start2v2();const b=B,nx=b.t2[side][0],full=pk(nx);full.en=JSON.stringify(nx.enCap);const T0=__rn();
  while((!$('vs').classList.contains('hide')||document.body.classList.contains('cine')||b.busy)&&__rn()-T0<20000)await w(50);
  const v=b[side],a=side=='p'?b.e:b.p;b.p.x=b.p.vx=3;b.e.x=b.e.vx=how=='stomp'?4:6;Object.assign(v,{hp:1,en:3,enCap:50,enMax:5,heat:20,hc:60,cool:5,tstop:0,ovT:2,ovUsed:true,tsU:1,used:[0]});v.kits&&v.kits.forEach(k=>k.used=1);
  a.hp=a.max=9000;a.en=a.enCap=900;b.stall=7;
  b.turn=side=='p'?'e':'p';b.tl={p:2,e:2};a.did=false;a.used=[];b.busy=true;
  let k='';if(how=='shot'){const i=a.weps.findIndex((w,i)=>w&&!w.drone&&!w.hook&&!w.chrg&&legal(a,v,i));k='w'+i;if(i<0){a.weps=b.p.weps.slice();a.wids=b.p.wids.slice()}const j=a.weps.findIndex((w,i)=>w&&!w.drone&&!w.hook&&!w.chrg&&legal(a,v,i));b.busy=false;a.did=true;await shoot(a,v,j)}
  else if(how=='stomp'){b.busy=false;await stompHit(a)}
  else if(how=='drone'){if(!a.weps.some(w=>w.drone)){a.weps=b.p.weps.slice();a.wids=b.p.wids.slice()}a.don=true;a.did=true;b.tl[b.turn]=1;b.busy=false;await endTurn()}
  else if(how=='gas'){a.did=true;b.tl[b.turn]=1;b.busy=false;k='gas';v.hp=1;v.dead=false;try{await gasOn(a)}catch(e){k+=e.message}if(!v.dead){b.busy=false;await endTurn()}}
  else{k='rk';v.hp=0;b.busy=true;await kill(v);endBy(v)}
  const T1=__rn();while(b[side]!==nx&&__rn()-T1<15000)await w(20);if(b[side]!==nx)return{side,how,k,no:'no drop',hp:v.hp,turn:b.turn};
  await w(120);const got=pk(nx),d=[];for(const q of new Set([...Object.keys(full),...Object.keys(got)]))if(q!='x'&&full[q]!==got[q])d.push(q+' '+full[q]+' -> '+got[q]);
  const st={turn:b.turn,tl:JSON.stringify(b.tl),stall:b.stall,gas:!!b.gas,sms:(b.sms||[]).length,surv:[a.used.length,!!a.did,a.en].join()};let ends=0;const e0=endTurn;await w(5000);const st2={turn:b.turn,tl:JSON.stringify(b.tl),busy:b.busy,did:b.p.did,ms:!!b.ms};
  __s0(1);return{side,how,k,d,st,st2}},[side,how]).catch(e=>({side,how,err:e.message.slice(0,300)}));console.log(JSON.stringify(r));
 await p.evaluate(()=>{try{B.over=true;B.fin=1;$('battle').classList.add('hide');$('over').classList.add('hide');hangar();show('menu')}catch(e){}});await p.waitForTimeout(500)}
await b.close();process.exit()})().catch(e=>{console.log('FAIL',e.message.slice(0,500));process.exit()})
