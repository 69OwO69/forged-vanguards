/* ================= THE SECRET QUEST, steps 2 to 5 (3.44) =================
   One red "?" on every planet. 1 Find him (the walk, eggStart), 2 Follow him, 3 Watched, 4 He's waiting, 5 Destroy him (a fight against the secret boss: the owner's torso88, two topArtillery2E and two sideSuperRocketLauncher2E from the 7.611 APK).
   S.qs.sec = how many steps are done (server op "egg" {n}). Each step ends with the code for the next planet. The codes of planets 2 to 5 are made from a number in
   your own save (S.eggI), so they are different for every player and cannot be passed on. Planet 1 keeps its own code (EGGH). */
window.EGS=(()=>{
/* his parts. They only exist for this fight ("gone", "bo" = boss only), so no shop, box or tournament can have them. Points are the APK's own markers (mcTop1, mcSide1, mcLeg1 ... / size), sizes the APK's x .3974 like every other item.
   Guns: Artillery Mark V with double damage and double heat damage, range 3 to 8 instead of 4 to 8 (owner). Side guns: Rocketful doubled the same way, range 1 to 5, 1 knockback (owner). LG = legs, HP = health: change them here */
const PIC=/*PICS*/{}/*END*/,LG=L.findIndex(l=>l.n=="USA Transporter"),HP=2000,IM=k=>{const i=new Image();i.src=PIC[k]||"";return i},P=(x,y)=>[x/256.45,y/245.95],K0=.3974;
const TI=T.length;T.push({n:"???",gone:1,bo:1,hp:HP,en:40,encap:160,hc:400,cool:120,rp:10,rf:20,re:10,ra:999,w:400,cap:9999,cost:0});
ART.t[TI]={img:IM("head"),h:245.95*K0,ax:.5,ay:1,sl:[P(102.5,42.25),P(178,42.25),P(175.5,164.25),P(182.25,117),P(101.25,164.25),P(94,117)],lg:[P(101.55,217.55),P(163.8,217.55)],la:P(132.7,217.55)};
const WI=W.length,V5=W.find(w=>w.n=="Artillery Mark V");W.push(Object.assign({},V5,{n:"???",hid:0,gone:1,bo:1,cost:0,dr:V5.dr.map(v=>v*2),dmg:V5.dmg*2,hd:V5.hd*2,min:3,max:8,w:0}));
ART.w[WI]={img:IM("gun"),h:87.45*K0,ax:38.75/88.85,ay:76.45/87.45,fire:[.155,.02],holes:[[.155,.02],[38.35/88.85,.02],[.71,.02]]};
const SI=W.length,RF=W.find(w=>w.n=="Rocketful"),RA=art("w",W.indexOf(RF));W.push(Object.assign({},RF,{n:"???",hid:0,gone:1,bo:1,cost:0,dr:RF.dr.map(v=>v*2),dmg:RF.dmg*2,hd:RF.hd*2,min:1,max:5,w:0}));
ART.w[SI]={img:IM("side"),h:69.1*K0,ax:48.5/162.2,ay:36.85/69.1,fire:RA.fire,holes:RA.holes};
LVMASK["t"+TI]=PIC.headm;LVMASK["w"+WI]=PIC.gunm;LVMASK["w"+SI]=PIC.sidem;/* his paint layers: Max Black like every boss */
function boss(){const e=mechOf(TI,LG,[],1,false,[WI,WI,SI,null,SI,null,null,null,null]/* one side gun left and one right, in the lower places (owner) */);e.weps=e.weps.map(w=>w&&w.bo?Object.assign({},w,{gone:0}):w);e.max=e.hp=HP;if(e.thp!=null)e.thp=HP;e.hes=1;e.big=1.2;/* 20% bigger (owner) */e.tkit=e.lkit="mb";e.wkit=(e.wids||[]).map(()=>"mb");e.cname="?";e.pk=null;return e}
const done=()=>+qState().sec||0,R=(a,b)=>a+Math.random()*(b-a),cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const code=pl=>{const own=+S.eggI||0;if(own<1){S.eggI=1+Math.floor(Math.random()*2147483646);save()}let h=2166136261;for(const c of"fv"+S.eggI+"/"+pl)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;return String(1000+(h>>>0)%9000)};
const st=document.createElement("style");st.textContent=`#ego{position:absolute;inset:0;width:100%;height:100%;background:none;border:0;border-radius:0;max-width:none;pointer-events:none;z-index:3}
#egc{position:fixed;inset:0;z-index:100001;background:#000;color:#e0141e;font-family:ACE,Impact,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--vh,1vh)*3);opacity:0;transition:opacity .5s;text-align:center;cursor:default}#egc.on{opacity:1}
#egc b{font-weight:400;font-size:min(calc(var(--vh,1vh)*14),13vw);letter-spacing:.3em;margin-right:-.3em;color:#b9262c}#egc span{font-size:min(calc(var(--vh,1vh)*4.4),4vw);letter-spacing:.08em;color:#8a1a1e}#egc small{font-size:min(calc(var(--vh,1vh)*2.6),2.6vw);color:#6a1c20;letter-spacing:.1em;opacity:0;transition:opacity .8s}#egc.ok small{opacity:1}#egc.ok{cursor:pointer}
body.egg #x2b,body.eg5 #x2b{display:none!important}body.eg5 #bgl{filter:brightness(.34) saturate(.5) sepia(.5) hue-rotate(-40deg)}body.eg5 #gwrap{filter:brightness(.42) saturate(.6)}`;document.head.appendChild(st);
/* black screen with a line and, if there is a next planet, its code */
function card(line,num,then){const o=document.createElement("div");o.id="egc";const s=document.createElement("span");s.textContent=line;o.appendChild(s);if(num){const b=document.createElement("b");b.textContent=num;o.appendChild(b)}const m=document.createElement("small");m.textContent="TAP TO GO ON";o.appendChild(m);document.body.appendChild(o);void o.offsetWidth;o.classList.add("on");
 let ok=0;const off=()=>{if(!ok)return;ok=0;removeEventListener("keydown",kd,true);o.classList.remove("on");setTimeout(()=>o.remove(),550);if(then)then()},kd=e=>{e.stopPropagation();e.preventDefault();off()};addEventListener("keydown",kd,true);o.onclick=off;setTimeout(()=>{ok=1;o.classList.add("ok")},num?2600:1700)}
const LINE=["","He was here.","He let you catch him.","He stopped looking.","He let you see his face."];
const after=n=>card(LINE[n]||"",n<5?code(n):null);
/* the bright things (eyes, the red ?) are drawn on their own picture above the dark battle */
function over(){let c=$("ego");if(!c){c=document.createElement("canvas");c.id="ego";$("cv").after(c)}const W=innerWidth,H=innerHeight,q=Math.min(devicePixelRatio||1,1.5);if(c.width!=Math.round(W*q)||c.height!=Math.round(H*q)){c.width=Math.round(W*q);c.height=Math.round(H*q)}const g=c.getContext("2d");g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.setTransform(q,0,0,q,0,0);g.globalAlpha=1;return g}
const clear=()=>{const c=$("ego");if(c)c.remove()};
const at=(x,y)=>{const c=B.cam;return[c.W/2+(x-c.cxc)*c.sc*c.cz,c.fy+(y-GY)*c.sc*c.cz,c.sc*c.cz]};
function eye(g,x,y,r,o,a){if(o<=.02||a<=0)return;g.save();g.translate(x,y);g.globalAlpha=a;const h=g.createRadialGradient(0,0,0,0,0,r*2.6);h.addColorStop(0,"rgba(255,10,20,.5)");h.addColorStop(1,"rgba(255,0,10,0)");g.fillStyle=h;g.fillRect(-r*2.6,-r*2.6,r*5.2,r*5.2);
 g.beginPath();g.moveTo(-r,0);g.quadraticCurveTo(0,-r*.95*o,r,0);g.quadraticCurveTo(0,r*.95*o,-r,0);g.closePath();g.fillStyle="#d80a14";g.fill();g.clip();const i=g.createRadialGradient(0,0,0,0,0,r*.75);i.addColorStop(0,"#ffd9a0");i.addColorStop(.35,"#ff5a20");i.addColorStop(1,"rgba(190,0,10,0)");g.fillStyle=i;g.fillRect(-r,-r,r*2,r*2);g.fillStyle="#000";g.beginPath();g.ellipse(0,0,r*.09,r*.46*Math.min(1,o*1.3),0,0,7);g.fill();g.restore()}
function lights(Z,ms){if(Z.lo)return;const o=document.createElement("div");o.style.cssText="position:fixed;inset:0;z-index:99990;background:#000;pointer-events:none";document.body.appendChild(o);Z.lo=o;try{playBuf("shut",.5,.6)}catch(e){}setTimeout(()=>{o.remove();if(Z.lo===o)Z.lo=null},ms)}
const hiss=(Z,v)=>{try{if(Z.mus&&Z.mus.st)Z.mus.st.g.gain.setTargetAtTime(Z.out?0:v,AC.currentTime,.08)}catch(e){}};
const snd=(k,v,r)=>{try{playBuf(k,v,r)}catch(e){}};
function win(n){const Z=B.egg;if(Z.out||Z.fin)return;Z.fin=1;eggFound(n);eggExit()}
/* 2 Follow him: he runs away six times. Then the light goes out and he stands behind you */
function follow(Z,m,now){const p=B.p;if(Z.runs==null){Z.runs=6;Z.hx=m.x}
 if(Z.runs>0&&!Z.lo&&m.x-p.vx<=2.05&&Math.abs(Z.hx-m.x)<.3&&now>(Z.rt||0)){Z.runs--;Z.rt=now+700;
  if(Z.runs>0){m.x+=5+Math.floor(Math.random()*3);for(let i=0;i<6;i++)setTimeout(()=>{if(B&&B.egg===Z&&!Z.out)snd("foot",.3-.035*i,1.25)},i*95)}
  else{lights(Z,1700);setTimeout(()=>{if(B&&B.egg===Z){m.x=p.x-2;Z.hx=m.x;Z.bh=1;Z.cx=-150;snd("foot",.35,.7)}},1200)}}
 Z.hx+=(m.x-Z.hx)*.085;const d=Z.hx-p.vx,g=over();eggFx(Z.bh?Math.max(1.5,Math.abs(d)):Math.max(d,2)+Z.runs*7);hiss(Z,Z.bh?.05:0);
 const [x,y,k]=at(px(Z.hx),GY-92+Math.sin(now/420)*5),fl=Math.random()<.05?.35:1,sz=150*k;g.save();g.globalAlpha=fl;g.font="400 "+sz+"px ACE,sans-serif";g.textAlign="center";g.textBaseline="middle";g.shadowColor="#ff0010";g.shadowBlur=26*k*2;g.fillStyle="#e0141e";const run=Math.abs(m.x-Z.hx);if(run>.6)for(let i=3;i>0;i--){g.globalAlpha=fl*.16*(4-i);g.fillText("?",x-i*26*k*Math.min(1,run/4),y)}g.globalAlpha=fl;g.fillText("?",x,y);g.restore();
 if(Math.abs(m.x-p.vx)<=1.05&&(Z.bh))win(2)}
/* 3 Watched: two eyes in the dark. Walk while they are shut; if you start a step while they are open, you are back at the start */
function watch(Z,m,now,dd){const p=B.p;eggFx(Math.max(dd,2));if(Z.ph==null){Z.ph=0;Z.pt=now+3800;Z.lx=p.x}
 if(Z.ph==0&&now>Z.pt){Z.ph=1;Z.pt=now+1100;snd("chgE",.4,.55)}/* they start to open: stop now */
 else if(Z.ph==1&&now>Z.pt){Z.ph=2;Z.pt=now+R(2000,3400);Z.lx=p.x}
 else if(Z.ph==2&&now>Z.pt){Z.ph=3;Z.pt=now+450}
 else if(Z.ph==3&&now>Z.pt){Z.ph=0;Z.pt=now+R(3200,5600)}
 if(Z.ph==2&&p.x!==Z.lx&&!Z.ct){Z.ct=now;snd("blast",.55,.5);B.shake=16}
 let o=Z.ph==0?0:Z.ph==1?.45*ss(1100,150,Z.pt-now):Z.ph==2?1:ss(0,450,Z.pt-now),g=over(),W=innerWidth,H=innerHeight,r=Math.min(H*.12,W*.085),z=1,a=.95;
 if(Z.ct){const t=(now-Z.ct)/700;o=1.25;z=1+t*t*7;if(t>=1){Z.ct=0;p.x=p.vx=0;Z.ph=0;Z.pt=now+3200;Z.n=(Z.n||0)+1;lights(Z,900);if(typeof say=="function")say("He saw you.")}}
 hiss(Z,Z.ct?.35:o>.9?.06:0);
 const cx=W*.6+Math.sin(now/1900)*W*.015,cy=H*.4+Math.sin(now/1300)*H*.012;for(const s of[-1,1])eye(g,cx+s*r*1.55*z,cy,r*z,o,a);
 if(dd<9)body(m,g,cl((9-dd)/3),now);if(!Z.ct&&dd<=1.05)win(3)}
/* 4 He's waiting: he stands at the end of a long dark hall. Every time the light goes out he is closer */
function wait(Z,m,now,dd,gc){eggFx(Math.max(dd,2));const p=B.p;if(!Z.me){Z.zm=.45;Z.cx=560;Z.me=boss();Z.me.x=Z.me.vx=m.x;Z.j=[23,16,10]}
 if(Z.j.length&&dd<=Z.j[0]&&!Z.lo){Z.j.shift();lights(Z,850);setTimeout(()=>{if(B&&B.egg===Z&&m.x-p.x>4){m.x-=3;Z.me.vx=m.x}},420)}
 hiss(Z,.1*Math.pow(cl(1-dd/10),1.5));const X=px(m.x);
 gc.save();const h=gc.createRadialGradient(X,GY-85,0,X,GY-85,190);h.addColorStop(0,"rgba(255,16,24,.75)");h.addColorStop(1,"rgba(255,0,10,0)");gc.fillStyle=h;gc.fillRect(X-190,GY-275,380,290);try{gc.filter="brightness(0)"}catch(e){}try{drawMech(gc,X,GY,-1,Z.me,0)}catch(e){}gc.restore();
 const g=over();/* far away: only two tiny red eyes at the end of the hall, growing as you walk */if(dd>8){const W=innerWidth,H=innerHeight,r=H*.004*(1+3*cl(1-(dd-8)/24)),a=.35+.5*cl(1-(dd-8)/24);for(const s of[-1,1])eye(g,W*.86+s*r*2.1,H*.52,r,.9,a)}else eyes5(g,Z.me,-1,.9);if(dd<=1.05)win(4)}
/* the glow of his eye and mouth (they are red in the picture) */
function eyes5(g,m,dir,a){if(!m.tbx||m.wy==null)return;const [tx,ty,tw,th]=m.tbx,b=m.big||1,w=m.wx!=null?m.wx:px(m.vx),pl=.75+.25*Math.sin(performance.now()/260);for(const [q,r,rr,c]of[[.645,.352,.17,"255,70,20"],[.6,.66,.2,"200,10,10"]]){const v=at(w+(tx+tw*q)*(dir<0?-1:1)*b,m.wy+(ty+th*r)*b),R=rr*tw*b*v[2];g.save();g.globalCompositeOperation="lighter";g.globalAlpha=a*pl;const h=g.createRadialGradient(v[0],v[1],0,v[0],v[1],R);h.addColorStop(0,"rgba("+c+",.62)");h.addColorStop(1,"rgba("+c+",0)");g.fillStyle=h;g.fillRect(v[0]-R,v[1]-R,R*2,R*2);g.restore()}}
/* the thing at the end of the walk: a black shape in static with a red ? */
function body(m,g,al,now){const v=at(px(m.x),GY-95),k=v[2];g.save();g.globalAlpha=al;g.fillStyle="#000";g.fillRect(v[0]-62*k+R(-4,4)*k,v[1]-120*k,124*k,216*k);g.globalAlpha=al*(Math.random()<.08?.3:1);g.font="400 "+120*k+"px ACE,sans-serif";g.textAlign="center";g.textBaseline="middle";g.shadowColor="#ff0010";g.shadowBlur=30*k;g.fillStyle="#e0141e";g.fillText("?",v[0],v[1]);g.restore()}
function ent(gc,m){const Z=B.egg,now=performance.now(),dd=m.x-B.p.vx;if(Z.out){clear();return}try{Z.st==2?follow(Z,m,now):Z.st==3?watch(Z,m,now,dd):wait(Z,m,now,dd,gc)}catch(e){console.error("secret",e);win(Z.st)}}
/* 5 Destroy him: a real fight against the boss. No rewards besides the quest */
const enemy=boss;
function fight(){if(B&&!$("battle").classList.contains("hide"))return;
 const bad=S.sel.t==null?"Equip a torso first.":S.sel.l==null?"Equip legs first.":weight()>CAPO(S.sel)?"Mech is too heavy.":!S.sel.w.some(i=>i!=null)?"Equip at least one weapon.":"";if(bad){deny(bad);return show("work")}
 document.body.classList.remove("bossin","egg");try{stopMusic();AMLOCK=true}catch(e){}try{CAMB.stop()}catch(e){}
 const fl=document.createElement("div");fl.style.cssText="position:fixed;inset:0;z-index:100000;background:#000;transition:opacity .9s;pointer-events:none";document.body.appendChild(fl);snd("shut",.5,.5);
 startBattle0({id:99995,n:"?",name:"?",eg5:1,t:S.sel.t,l:S.sel.l,w:[],mul:1,r:0});const b=B;b.eg5=1;b.ms=null;b.zin=true;b.priv=0;try{$("vs").classList.add("hide")}catch(e){}document.body.classList.add("eg5");controls();/* no battle track here: only the dark sound of the walks */eggMusic().then(r=>{if(!r)return;if(B!==b||b.fin){r.stop();return}b.em=r});
 setTimeout(()=>{fl.style.opacity=0;setTimeout(()=>fl.remove(),950)},700)}
{const _f=finish;finish=function(won){const b=B;if(!b||!b.eg5)return _f.apply(this,arguments);if(b.over&&!b.skipFin)return;if(b.skipFin){b.skipFin=false;b.busy=false;controls();return}
 b.over=true;b.fin=1;b.busy=true;controls();if(won)eggFound(5);try{stopMusic(1)}catch(e){}if(b.em){const m=b.em;b.em=null;try{m.g.gain.setTargetAtTime(0,AC.currentTime,.25)}catch(e){}setTimeout(()=>m.stop(),1200)}
 setTimeout(()=>{card(won?"You destroyed him.":b.sur?"He is still here.":"He was better.",null);setTimeout(()=>{document.body.classList.remove("eg5");clear();$("battle").classList.add("hide");$("hangar").classList.remove("hide");try{pairLobby()}catch(e){}try{show("camp")}catch(e){}},600)},won?900:700)}}
{const _d=drawMech;drawMech=function(g,x,y,dir,m,hh){if(m&&m.hes)m._sd=dir;return _d.apply(this,arguments)}}
{const _w=draw;draw=function(){const r=_w.apply(this,arguments);try{const b=B;if(b&&b.eg5&&b.cam&&!$("battle").classList.contains("hide")){const g=over();if(b.e&&!b.e.dead&&b.e.hp>0&&!b.e.drop)eyes5(g,b.e,b.e._sd||-1,1)}else if($("ego")&&!(b&&b.egg&&!b.egg.out))clear()}catch(e){}return r}}
return{done,code,after,ent,enemy,fight,card,clear,line:LINE}})();
