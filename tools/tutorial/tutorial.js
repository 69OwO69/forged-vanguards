/* Tutorial 2 (owner, 25 Dec): straight into a fight with a finished mech, opened by a short cutscene. One short line at a time, no dark screen, the game reacts.
   Can not be skipped (it gives the box). Upgrades and skills are explained the first time you open them (S.tutU / S.tutK: 1 = still to come, 2 = done).
   Edit tools/tutorial/tutorial.js, then python3 tools/tutorial/pack.py. S.tut = step number, S.tutV = 2 = this list. */
(()=>{const g=id=>document.getElementById(id),w=g("tut"),$$=s=>[...document.querySelectorAll(s)].find(e=>e.getClientRects().length>0&&!e.disabled&&!e.classList.contains("dis")&&getComputedStyle(e).visibility!="hidden"),inV=v=>{const e=g(v);return !!e&&!e.classList.contains("hide")},inBat=()=>inV("battle")&&typeof B!="undefined"&&!!B&&!!B.p&&!!B.e;
 const F={},RN=()=>(window.__rn||(()=>performance.now()))();
 const cine=()=>document.body.classList.contains("cine");
 const mine=()=>inBat()&&!B.over&&B.turn=="p"&&!B.busy&&!cine();
 const hm=()=>{if(B.cat){B.cat=null;try{controls()}catch(e){}}};/* never send the player to a Back button: close the open menu for him */
 const canFire=()=>{try{return B.p.weps.some((x,k)=>x&&legal(B.p,B.e,k))}catch(e){return true}};
 const near=()=>Math.abs(B.e.x-B.p.x)<=1;
 const toward=()=>{if(B.cat&&B.cat!="m"){hm();return null}F.hint=B.cat?"Go closer!":"Tap here to move!";if(B.cat=="m")return $$("#ctl [data-a=mv]")||(B.e.x>B.p.x?$$("#ctl [data-a=r]"):$$("#ctl [data-a=l]"));return $$("#ctl [data-cat=m]")};
 const bat=f=>()=>mine()?f():null;
 const gone=()=>inV("over")||!inBat()||B.e.hp<=0;
 const tile=(k,cat,i)=>{if(!inV("work"))return void show("work");if(WCAT!==cat){WCAT=cat;WPG=0;work();return null}return $$('#inv .tile[data-k="'+k+'"][data-i="'+i+'"]')};
 const f1={mi:0,rw:"go",nx:"box"},f2={mi:1,rw:"m2",nx:"done"};
 const res=(o,t)=>Object.assign({b:2,t,rt_:1,tg:()=>{const r=g("rtt");if(r&&/DEFEAT/i.test(r.textContent))F.hint="So close! Try again.";return $$("#over #back")},dn:()=>inV("camp")&&!inV("battle")&&S.camp.includes(MIS[o.mi].id)},o);
 const cok=()=>{const e=g("cok");return !!e&&!e.classList.contains("hide")&&inV("cfs")};
 const steps=[
  {id:"go",run:()=>launch(),dn:()=>inBat()&&F.cut==2&&mine()},
  Object.assign({b:1,t:"Tap your guns!",tg:bat(()=>{if(!canFire())return toward();if(B.cat&&B.cat!="g")return hm(),null;return $$("#ctl [data-cat=g]")}),dn:()=>inBat()&&(B.cat=="g"&&canFire()||F.shot),sk:gone},f1),
  Object.assign({b:1,t:"FIRE!",tg:bat(()=>{if(F.sh0)return null;if(!canFire())return toward();return B.cat=="g"?$$("#ctl [data-f]"):$$("#ctl [data-cat=g]")}),dn:()=>F.shot,sk:gone,ok:"NICE SHOT!"},f1),
  Object.assign({b:1,t:"Now get close!",tg:bat(()=>near()?null:toward()),dn:()=>mine()&&near(),sk:gone},f1),
  Object.assign({b:1,t:"New move: STOMP!",en:()=>{S.tutStomp=1;try{playBuf("equip",.6);if(inBat())controls()}catch(e){}},tg:bat(()=>{if(!near())return toward();if(B.cat)return hm(),null;return $$("#ctl [data-a=stompA]")}),dn:()=>F.stomp,sk:gone,ok:"BOOM!"},f1),
  Object.assign({b:1,free:1,t:"Finish it!",dn:()=>inV("over")||!inBat()},f1),
  res(f1,"Get your prize!"),
  {id:"box",t:"Buy a box!",en:()=>{S.tutStomp=1;SHT=0;show("store")},tg:()=>{if(!inV("store"))return void show("store");if(!g("cfm").classList.contains("hide")){F.hint="Yes!";return $$("#cfy")}if(SHT!==0){SHT=0;store();return null}return $$('#boxes [data-box="0"]')},dn:()=>!!(S.bi&&S.bi[0]>0)&&g("cfm").classList.contains("hide")},
  {t:"Tap to open it!",en:()=>{SHT=3;show("store")},tg:()=>{if(!inV("store"))return void show("store");if(SHT!==3){SHT=3;store();return null}return $$('#boxes [data-open="0"]')},dn:()=>inV("cfs")},
  {t:"Tap the cards!",tg:()=>$$("#cfs .cd:not(.fl)"),dn:cok},
  {id:"collect",t:"All yours!",tg:()=>$$("#cok"),dn:()=>!inV("cfs")},
  {id:"gear",t:"New body! Put it on.",en:()=>{WCAT="t";WPG=0;show("work")},tg:()=>tile("t","t",23),dn:()=>S.sel.t==23},
  {t:"Now the new gun!",tg:()=>tile("w","side",248),dn:()=>S.sel.w.includes(248)},
  {t:"And your own drone!",tg:()=>tile("w","drone",74),dn:()=>S.sel.w.includes(74),ok:"LOOKING GOOD!"},
  {id:"m2",t:"Next enemy! Tap here.",en:()=>{if(!inV("camp"))show("camp")},tg:()=>inV("camp")?$$('#nodes [data-m="1"]'):void show("camp"),dn:()=>typeof sm!="undefined"&&sm===1&&inV("camp")&&!!$$("#mq [data-start]")||inBat()},
  {t:"Fight!",tg:()=>inV("camp")?$$("#mq [data-start]"):null,dn:()=>inBat(),rs:()=>inV("camp")&&!$$("#mq [data-start]"),rt:"m2"},
  Object.assign({b:1,t:"",tg:()=>null,dn:()=>mine()&&!!B.bf&&!g("bfp").classList.contains("on"),sk:gone,wait:1}/* B.bf = the cards were shown; watching for the window itself missed a very fast pick */,f2),
  Object.assign({b:1,t:"Send out your drone!",tg:bat(()=>{if(B.cat=="s"){F.hint="Go, drone!";return $$("#ctl [data-a=drone]")}if(B.cat)return hm(),null;return $$("#ctl [data-cat=s]")}),dn:()=>inBat()&&!!B.p.don,sk:gone},f2),
  Object.assign({b:1,free:1,t:"Shoot, move and stomp!",dn:()=>inV("over")||!inBat()},f2),
  res(f2,"You won again!"),
  {id:"done",m:1,en:()=>show("menu"),t:"You're ready, pilot! The next fights are yours.",ex:()=>{S.tutDone=1;S.tut=null;S.tutU=S.tutK=1;T.now=1;save()}}
 ];
 const ix=n=>steps.findIndex(s=>s.id===n);steps.forEach(s=>{for(const k of["rw","nx","rt"])if(typeof s[k]=="string")s[k]=ix(s[k])});
 /* the first visit to the Upgrade screen and the Skill Tree: nothing is blocked, leaving the screen ends it until next time */
 const fzOn=()=>typeof FZ!="undefined"&&!!FZ&&inV("fz"),upOk=()=>S.own.t.includes(11)&&S.own.t.includes(23)&&XS("t",23).some(c=>(c.x||0)==0)&&S.cr>=100&&S.sel.t!==11;
 const les=()=>{F.hint="";if(!S.tutDone||inV("battle")||inV("cfs"))return null;
  if(S.tutU===1){if(!upOk()){if(!F.up){S.tutU=2;save()}}
   else if(fzOn()){F.up=1;if(FZ.busy||$$(".mqx"))return null;if(FZ.k!="t"||FZ.i!=23)return{t:"Pick your new body.",el:$$('#fzr [data-fa^="t:23:"]')||$$('#fz [data-fcat="t"]')};
    if(!Object.keys(FZ.ix||{}).length)return{t:"Old parts make it stronger. Tap this one!",el:FZ.cat!="t"?$$('#fz [data-fcat="t"]'):$$('#fzr [data-fa^="t:11:"]')};return{t:"Press Upgrade!",el:$$("#fz [data-fgo]")}}
   else if(inV("menu")&&!$$(".mqx")&&!$$(".mok"))return{t:"Make your mech stronger!",el:$$('[data-go="upg"]')}}
  if(F.up&&S.tutU===1&&!upOk()&&!(fzOn()&&FZ.busy)){S.tutU=2;F.up=0;save();praise("STRONGER!")}
  if(S.tutK===1&&inV("prof")){if(S.sk&&S.sk["hp-0"]||!(skPts()>0)){if(F.sk)praise("MORE HEALTH!");S.tutK=2;F.sk=0;save();return null}
   F.sk=1;const n=SKM["hp-0"];if(n&&n.el&&SKCAM.tz<.9)skSeek(n.x,n.y,1);return n&&n.el?{t:"Every level gives you a point. Use it here!",el:n.el}:null}
  return null};
 const T=window.TUT={f:F,steps,locked:()=>S.tut!=null&&!S.tutDone&&!S.tutStomp,noBonus:mi=>S.tut!=null&&!S.tutDone&&mi===MIS[0],boxItems:()=>S.tut!=null&&!S.tutDone&&S.tut>=ix("box")&&S.tut<=ix("collect")?[["t",23],["w",248],["w",74]]:null};
 let i=0,en=0,shown="",tmr=0,stI=-1,stT=0,dsT=0,nT=0,ent=-1;
 const hide=()=>w.classList.remove("on"),ex=(a,r)=>{for(const k in r)a.style[k]=r[k]};
 /* a big word when something goes well */
 const praise=t=>{const o=g("tutw");if(o)o.remove();const e=document.createElement("div");e.id="tutw";e.textContent=t;document.body.appendChild(e);try{playBuf("equip",.5,1.25)}catch(_){}setTimeout(()=>e.remove(),1100)};T.praise=praise;
 const place=(el,o)=>{const vw=innerWidth,vh=innerHeight,tb=[0,1,2,3].map(k=>g("tb"+k)),th=g("tth"),ta=g("tta"),tx=g("ttx");w.classList.toggle("free",!!o.free);
  if(!el){tx.style.maxWidth="";th.hidden=ta.hidden=true;ex(tb[0],{left:0,top:0,width:vw+"px",height:vh+"px"});tb[0].style.pointerEvents=o.block?"":"none";for(let k=1;k<4;k++)ex(tb[k],{width:0,height:0});
   tx.hidden=!o.txt;if(o.txt)ex(tx,{left:(vw-tx.offsetWidth)/2+"px",top:(o.m?(vh-tx.offsetHeight)*.42:vh*.4)+"px"});return}
  tb[0].style.pointerEvents="";const r=el.getBoundingClientRect(),P=6,L=Math.max(0,r.left-P),Tp=Math.max(0,r.top-P),R=Math.min(vw,r.right+P),Bt=Math.min(vh,r.bottom+P);
  ex(tb[0],{left:0,top:0,width:vw+"px",height:Tp+"px"});ex(tb[1],{left:0,top:Bt+"px",width:vw+"px",height:Math.max(0,vh-Bt)+"px"});ex(tb[2],{left:0,top:Tp+"px",width:L+"px",height:Math.max(0,Bt-Tp)+"px"});ex(tb[3],{left:R+"px",top:Tp+"px",width:Math.max(0,vw-R)+"px",height:Math.max(0,Bt-Tp)+"px"});
  th.hidden=false;ex(th,{left:L+"px",top:Tp+"px",width:R-L+"px",height:Bt-Tp+"px"});tx.hidden=!o.txt;
  tx.style.maxWidth="";const aw=ta.offsetWidth||40;ta.classList.remove("sd");if(o.side&&vw-R-aw-24>=120){tx.style.maxWidth=vw-R-aw-24+"px";ta.hidden=false;ta.classList.remove("up");ta.classList.add("sd");ta.style.transform="rotate(90deg)";ex(ta,{left:R+6+"px",top:(Tp+Bt)/2-aw/2+"px"});ex(tx,{left:R+aw+14+"px",top:(Tp+Bt)/2-tx.offsetHeight/2+"px"});return}
  const bw=tx.offsetWidth,bh=tx.offsetHeight,up=Tp-aw-bh-24<0,below=up&&Bt+aw+bh+24<=vh;
  ta.hidden=false;ta.classList.toggle("up",below);ta.style.transform=below?"rotate(180deg)":"none";const cx=(L+R)/2;ex(ta,{left:cx-aw/2+"px",top:(below?Bt+4:Math.max(0,Tp-aw-4))+"px"});
  ex(tx,{left:Math.max(8,Math.min(vw-bw-8,cx-bw/2))+"px",top:Math.max(8,Math.min(vh-bh-8,below?Bt+aw+18:Tp-aw-18-bh))+"px"})};
 const line=(t,m)=>{const tx=g("ttx"),k=t+"|"+(m||0);if(shown===k)return;shown=k;tx.innerHTML='<span class="tut-s"></span>'+(m?'<button type="button" class="tut-ok" id="tok">OK</button>':"");tx.firstChild.textContent=t;tx.style.animation="none";void tx.offsetWidth;tx.style.animation="";const ok=g("tok");if(ok)ok.onclick=()=>adv()};
 const clr=()=>{F.sh0=F.shot=F.stomp=F.bfp=0;shown=""};
 const adv=()=>{const st=steps[i];try{if(st.ex)st.ex()}catch(e){console.error(e)}if(st.ok&&F[st.ok=="BOOM!"?"stomp":"shot"]||st.ok=="LOOKING GOOD!"){praise(st.ok);F.hold=RN()+(st.ok=="NICE SHOT!"?0:1050)}if(S.tutDone||S.tut==null){hide();shown="";return}jump(i+1);tick()};
 const jump=n=>{i=n;S.tut=i;S.tutV=2;save();clr()};
 const lesson=()=>{const o=les();if(!o||!o.el||!o.el.isConnected){hide();shown="";return}w.classList.add("on","les");line(o.t);place(o.el,{txt:1})};
 const tick=()=>{if(!en)return;if(!g("wl").classList.contains("hide")||g("fvl")){hide();return}if(S.tutDone)return lesson();w.classList.remove("les");const st=steps[i];if(!st){en=0;hide();return}
  if(RN()<(F.hold||0)){hide();return}
  if(ent!==i){ent=i;try{if(st.en)st.en()}catch(e){console.error(e)}if(st.en&&!st.b){F.hold=RN()+650;hide();return}}/* the screen change is over before the arrow shows */
  if(i>3&&!S.tutStomp){S.tutStomp=1;save();try{if(inBat())controls()}catch(e){}}
  if(st.run){hide();if(!inBat()&&!F.cut)st.run();if(st.dn())adv();return}
  if(st.b){const over=inV("over"),cl=S.camp.includes(MIS[st.mi].id);if(!inBat()&&(st.b==1||!over)&&!(st.b==2&&st.dn())){F.cut=0;ent=-1;jump(cl?st.nx:st.rw);return}}
  let k=false;if(st.rs){try{k=st.rs()}catch(e){}if(k&&!st.dn()){jump(st.rt);return}}
  if(st.sk){k=false;try{k=st.sk()}catch(e){}if(k){adv();return}}
  if(st.dn&&!st.m){k=false;try{k=st.dn()}catch(e){}if(k){adv();return}}
  F.hint="";let el=null;if(!st.m&&st.tg){try{el=st.tg()||null}catch(e){el=null}}
  /* never lock the player: a battle step that nobody can finish is skipped */
  {const now=Date.now();if(stI!==i){stI=i;stT=now;dsT=0;nT=0}const bad=!!el&&(el.disabled||el.classList.contains("dis")||el.getAttribute("aria-disabled")=="true");
   if(st.b&&bad){if(!dsT)dsT=now;else if(now-dsT>2500){dsT=0;adv();return}}else dsT=0;
   const idle=st.b&&!st.free&&!el&&mine();if(idle){if(!nT)nT=now;else if(now-nT>3000){nT=0;adv();return}}else nT=0;
   if(st.b==1&&!st.free&&now-stT>40000&&mine()){stT=now;adv();return}
   if(st.free&&now-stT>2600){hide();return}}
  if(st.wait){hide();return}
  w.classList.add("on");
  if(el&&el._tz!==i){el._tz=i;try{const iv=el.closest("#inv");if(iv){const a=el.getBoundingClientRect(),b=iv.getBoundingClientRect();if(a.top<b.top)iv.scrollTop-=b.top-a.top;else if(a.bottom>b.bottom)iv.scrollTop+=a.bottom-b.bottom}}catch(e){}}
  if(window.scrollX||window.scrollY)window.scrollTo(0,0);for(const e of[document.documentElement,document.body])if(e.scrollTop||e.scrollLeft){e.scrollTop=0;e.scrollLeft=0}
  const say=!!el||st.m||st.free;if(say)line(F.hint||st.t,st.m);if(el)F.nb=0;else if(!F.nb)F.nb=RN();place(st.m?null:el,{txt:say,side:st.rt_||!!el&&el.id=="cfy",m:st.m,free:st.free,block:!st.free&&!inBat()&&!inV("cfs")&&(st.m||RN()-F.nb<4000)})};
 /* a tap next to the arrow: the arrow jumps, so nobody wonders why nothing happens */
 w.addEventListener("pointerdown",e=>{if(!e.target.classList.contains("tut-b"))return;const h=g("tth");h.classList.remove("no");void h.offsetWidth;h.classList.add("no")});
 for(const ev of["keydown","keyup","keypress"])addEventListener(ev,e=>{if(!en||S.tutDone||S.tut==null||!g("wl").classList.contains("hide"))return;const st=steps[i];if(!st||st.free&&!cine())return;if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return;if(st.wait&&g("bfp").classList.contains("on"))return;if(e.key==="Enter"&&st.m&&ev=="keydown"){const ok=g("tok");if(ok)ok.click()}e.preventDefault();e.stopPropagation()},true);
 const hook=()=>{try{const sh=shoot;shoot=async function(a){try{if(a===B.p)F.sh0=1}catch(e){}const r=await sh.apply(this,arguments);try{if(a===B.p)F.shot=1}catch(e){}return r};const sk=stompHit;stompHit=async function(a){const r=await sk.apply(this,arguments);try{if(a===B.p)F.stomp=1}catch(e){}return r}}catch(e){console.error("tutorial hooks",e)}};
 /* ---- the opening: the first fight, straight from the loading screen */
 const blk=()=>{let e=g("tutk");if(!e){e=document.createElement("div");e.id="tutk";document.body.appendChild(e)}return e};
 const launch=async()=>{F.cut=1;const k=blk();
  /* a browser gives sound only after a tap */if(!S.mute&&typeof AC!="undefined"&&AC&&AC.state!="running"){try{await Promise.race([AC.resume(),new Promise(r=>setTimeout(r,250))])}catch(e){}if(AC.state!="running"){k.innerHTML='<span>TAP TO START</span>';await new Promise(r=>k.addEventListener("pointerdown",r,{once:true}));try{AC.resume()}catch(e){}k.innerHTML=""}}
  CDIF=0;try{stopMusic(1)}catch(e){}startBattle(MIS[0]);const b=B;if(!b){F.cut=0;k.remove();return}try{window.vsStop()}catch(e){}g("vs").classList.add("hide");
  if(S.tutC){k.remove();startMusic();F.cut=2;return}cut(b,k)};
 /* shots: shake, dead still, snap, breath (owner). All times in ms */
 const C={drop1:900,fall1:620,still:500,snap:120,look:850,whip:170,wait:260,fall2:420,out:170,rest:950};
 const cut=(b,k)=>{const a1=C.drop1+C.fall1,q1=a1+520,s1=q1+C.still,l1=s1+C.snap+C.look,w1=l1+C.whip,a2=w1+C.wait+C.fall2,q2=a2+420,o1=q2+C.still,o2=o1+C.out,end=o2+C.rest;
  if(window.x2Hold)x2Hold(end+800);const t0=performance.now()+950,X=x=>px(x),pX=X(b.p.x),eX=X(b.e.x),live=()=>B===b&&!b.fin;
  const T=(ms,f)=>setTimeout(()=>{if(live())try{f()}catch(e){console.error(e)}},Math.max(0,t0+ms-performance.now()));
  b.busy=true;try{applyBg_(3)}catch(e){}document.body.classList.add("cine");if(!g("cine"))document.body.insertAdjacentHTML("beforeend",'<div id="cine"></div>');
  b.p.drop={t0:t0+C.drop1,dur:C.fall1};b.e.drop={t0:t0+a2-C.fall2,dur:C.fall2};
  const mix=(a,c,e)=>a+(c-a)*e,o3=k=>1-Math.pow(1-k,3),io=k=>k*k*(3-2*k),K=(t,a,d)=>Math.min(1,Math.max(0,(t-a)/d));
  b.cut=(now,tz,tx)=>{const t=now-t0,H=innerHeight;let z,x,y=0,gr=.34;const z1=3.5,z2=5.6,z3=3.7;
   if(t<a1){b.shake=t<0?0:4.2*Math.pow(K(t,0,a1),2);z=mix(2.9,z1,io(K(t,-350,a1+350)));x=pX+mix(16,3,io(K(t,0,a1)))}/* close on the empty ground, it starts to tremble */
   else if(t<s1){z=z1;x=pX+3;if(t>q1)b.shake=0}/* he lands, then not one pixel moves */
   else if(t<l1){const e=o3(K(t,s1,C.snap));z=mix(z1,z2,e)+.25*K(t,s1+C.snap,C.look);x=mix(pX+3,pX+5,e);y=.3*e;b.shake=0}/* snap to his face, breathe */
   else if(t<a2){const e=o3(K(t,l1,C.whip));z=mix(z2+.25,z3,e);x=mix(pX+5,eX,e);y=.3*(1-e);b.shake=0}/* whip over to the empty spot */
   else if(t<o1){z=z3;x=eX;if(t>q2)b.shake=0}
   else{const zf=tz*.9,e=o3(K(t,o1,C.out)),r=io(K(t,o2,C.rest));gr=mix(.34,1,e);z=mix(mix(z3,zf,e),tz,r);x=mix(mix(eX,tx,e),tx,r)}/* snap wide, settle */
   return{z,x,y:y*H,g:gr}};
  T(-300,()=>{k.classList.add("off");setTimeout(()=>k.remove(),500);try{playBuf("rise",.55)}catch(e){}});
  const fall=m=>{if(m.drop)m.drop=null};T(q1,()=>fall(b.p));T(q2,()=>fall(b.e));/* cuts the long tail of the landing shake, so the stop is a real stop */
  T(s1,()=>playBuf("foot",.7,1.5));T(l1,()=>playBuf("foot",.7,1.8));T(o1,()=>playBuf("foot",.8,.8));
  T(a1-40,()=>{startMusic()});
  T(end,()=>{b.cut=null;document.body.classList.remove("cine");b.cine=0;b.clk=30;b.busy=false;controls();S.tutC=1;save();F.cut=2});
  setTimeout(()=>{if(F.cut!=2&&!live()){k.remove();document.body.classList.remove("cine");F.cut=0}},end+1500)};
 T.replay=()=>{S.tutC=0;F.cut=0;return launch()};
 const starter=()=>{const U=(k,i,n)=>{const c=(S.xs[k]&&S.xs[k][i]||[])[n||0];return c?c.u:null},z=S.sel;z.w=z.w.map(()=>null);z.wu=z.wu.map(()=>null);z.mx=z.mx.map(()=>null);z.mxu=z.mxu.map(()=>null);z.t=11;z.tu=U("t",11);z.l=4;z.lu=U("l",4);z.w[4]=3;z.wu[4]=U("w",3);z.m=66;z.mu=U("m",66,0);[0,1].forEach(n=>{z.mx[n]=66;z.mxu[n]=U("m",66,n+1)});save();try{work()}catch(e){}};
 const start=()=>{if(typeof FRESH=="undefined"||!FRESH)return;
  if(!S.tutDone){if(S.tut==null){S.tut=0;S.tutV=2;S.tutStomp=0;starter()}
   else if(S.tutV!==2){/* somebody was in the middle of the old tutorial */const c=x=>S.camp.includes(MIS[x].id);S.tut=c(1)?ix("done"):S.own.t.includes(23)?ix(c(0)?"gear":"go"):c(0)?ix("box"):0;S.tutV=2;if(!c(0)){S.tutStomp=0;starter()}save()}
   if(S.tut==0)blk()}
  else if(S.tutU!==1&&S.tutK!==1)return;
  document.documentElement.style.setProperty("--tut-er","url("+BK.er2+")");hook();i=Math.min(S.tut|0,steps.length-1);if(!S.tutDone&&steps[i].b){const c=S.camp.includes(MIS[steps[i].mi].id);i=c?steps[i].nx:steps[i].rw;S.tut=i}
  /* closed while the box was open */if(!S.tutDone&&i>ix("box")&&i<=ix("collect")&&!(S.bi&&S.bi[0]>0)){i=S.own.t.includes(23)?ix("gear"):ix("box");S.tut=i}en=1;tmr=setInterval(tick,100);addEventListener("resize",tick);tick()};
 if(document.readyState=="complete")setTimeout(start,50);else addEventListener("load",()=>setTimeout(start,50))
})();
