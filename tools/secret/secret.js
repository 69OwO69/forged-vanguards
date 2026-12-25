/* ================= THE SECRET QUEST, steps 2 to 5 (3.44) =================
   One red "?" on every planet. 1 Find him (the walk, eggStart), 2 Follow him, 3 Watched, 4 He's waiting, 5 Destroy him (a fight against the secret boss: the owner's torso88, two topArtillery2E and two sideSuperRocketLauncher2E from the 7.611 APK).
   S.qs.sec = how many steps are done (server op "egg" {n}). Each step ends with the code for the next planet. The codes of planets 2 to 5 are the same for everybody (owner)
   and scrambled here: never write them in the files. Planet 1 keeps its own code (EGGH). */
window.EGS=(()=>{
/* his parts. They only exist for this fight ("gone", "bo" = boss only), so no shop, box or tournament can have them. Points are the APK's own markers (mcTop1, mcSide1, mcLeg1 ... / size), sizes the APK's x .3974 like every other item.
   Guns: Artillery Mark V with double damage and double heat damage, range 3 to 8 instead of 4 to 8 (owner). Side guns: Rocketful doubled the same way, range 1 to 5, 1 knockback (owner). LG = legs, HP = health: change them here */
const PIC=/*PICS*/{}/*END*/,LG=L.findIndex(l=>l.n=="USA Transporter"),HP=3000,IM=k=>{const i=new Image();i.src=PIC[k]||"";return i},P=(x,y)=>[x/256.45,y/245.95],K0=.3974;
const TI=T.length;T.push({n:"???",gone:1,bo:1,hp:HP,en:40,encap:160,hc:400,cool:120,rp:10,rf:20,re:10,ra:999,w:400,cap:9999,cost:0});
ART.t[TI]={img:IM("head"),h:245.95*K0,ax:.5,ay:1,sl:[P(102.5,42.25),P(178,42.25),P(175.5,164.25),P(182.25,117),P(101.25,164.25),P(94,117)],lg:[P(101.55,217.55),P(163.8,217.55)],la:P(132.7,217.55)};
const WI=W.length,V5=W.find(w=>w.n=="Artillery Mark V");W.push(Object.assign({},V5,{n:"???",hid:0,gone:1,bo:1,cost:0,dr:V5.dr.map(v=>v*3),dmg:V5.dmg*3,hd:V5.hd*3,hde:Math.round((V5.hde||0)*1.5),min:3,max:8,w:0}));
ART.w[WI]={img:IM("gun"),h:87.45*K0,ax:38.75/88.85,ay:76.45/87.45,fire:[.155,.02],holes:[[.155,.02],[38.35/88.85,.02],[.71,.02]]};
const SI=W.length,RF=W.find(w=>w.n=="Rocketful"),RA=art("w",W.indexOf(RF));W.push(Object.assign({},RF,{n:"???",hid:0,gone:1,bo:1,cost:0,dr:RF.dr.map(v=>v*3),dmg:RF.dmg*3,hd:RF.hd*3,hde:Math.round((RF.hde||0)*1.5),min:1,max:5,w:0}));
ART.w[SI]={img:IM("side"),h:69.1*K0,ax:48.5/162.2,ay:36.85/69.1,fire:RA.fire,holes:RA.holes};
LVMASK["t"+TI]=PIC.headm;LVMASK["w"+WI]=PIC.gunm;LVMASK["w"+SI]=PIC.sidem;/* his paint layers: Max Black like every boss */
function boss(){const e=mechOf(TI,LG,[],1,false,[WI,WI,SI,null,SI,null,null,null,null]/* one side gun left and one right, in the lower places (owner) */);e.weps=e.weps.map(w=>w&&w.bo?Object.assign({},w,{gone:0}):w);e.max=e.hp=HP;if(e.thp!=null)e.thp=HP;/* everything +50% (owner, 25 Dec) */{const u=v=>Math.round(v*1.5);for(const k in e.rs)e.rs[k]=u(e.rs[k]);e.hc=u(e.hc);e.cool=u(e.cool);e.enMax=u(e.enMax);e.enCap=u(e.enCap);e.en=u(e.en);if(e.mag)e.mag=Object.assign({},e.mag,{dmg:u(e.mag.dmg),hd:u(e.mag.hd||0)})}e.hes=1;e.big=1.2;/* 20% bigger (owner) */e.tkit=e.lkit="mb";e.wkit=(e.wids||[]).map(()=>"mb");e.cname="Lord Gorgon";/* owner */e.pk=null;return e}
const done=()=>+qState().sec||0,R=(a,b)=>a+Math.random()*(b-a),cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const code=pl=>{let h=2166136261;for(const c of"fv1355948463/"+pl)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;return String(1000+(h>>>0)%9000)};
const st=document.createElement("style");st.textContent=`#ego{position:absolute;inset:0;width:100%;height:100%;background:none;border:0;border-radius:0;max-width:none;pointer-events:none;z-index:3}
#egc{position:fixed;inset:0;z-index:100001;background:#000;color:#e0141e;font-family:ACE,Impact,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--vh,1vh)*3);opacity:0;transition:opacity .5s;text-align:center;cursor:default}#egc.on{opacity:1}
#egc b{font-weight:400;font-size:min(calc(var(--vh,1vh)*14),13vw);letter-spacing:.3em;margin-right:-.3em;color:#b9262c}#egc span{font-size:min(calc(var(--vh,1vh)*4.4),4vw);letter-spacing:.08em;color:#8a1a1e}#egc small{font-size:min(calc(var(--vh,1vh)*2.6),2.6vw);color:#6a1c20;letter-spacing:.1em;opacity:0;transition:opacity .8s}#egc.ok small{opacity:1}#egc.ok{cursor:pointer}
body.egg #x2b,body.eg5 #x2b{display:none!important}body.eg5 #bgl,body.eg5 #gwrap{transition:filter .5s}body.eg5 #bgl{filter:brightness(.34) saturate(.5) sepia(.5) hue-rotate(-40deg)}body.eg5 #gwrap{filter:brightness(.42) saturate(.6)}`;document.head.appendChild(st);
/* black screen with a line and, if there is a next planet, its code */
function card(line,num,then){const o=document.createElement("div");o.id="egc";const s=document.createElement("span");s.textContent=line;o.appendChild(s);if(num){const b=document.createElement("b");b.textContent=num;o.appendChild(b)}const m=document.createElement("small");m.textContent="TAP TO GO ON";o.appendChild(m);document.body.appendChild(o);void o.offsetWidth;o.classList.add("on");
 let ok=0;const off=()=>{if(!ok)return;ok=0;removeEventListener("keydown",kd,true);o.classList.remove("on");setTimeout(()=>o.remove(),550);if(then)then()},kd=e=>{e.stopPropagation();e.preventDefault();off()};addEventListener("keydown",kd,true);o.onclick=off;setTimeout(()=>{ok=1;o.classList.add("ok")},num?2600:1700)}
const LINE=["","He was here.","He let you catch him.","He stopped looking.","He let you see his face."];
const after=n=>card(LINE[n]||"",n<5?code(n):null);
/* ---- the film when you arrive on planet 4 (3.45). Owner: pitch black, extremely grainy, only his outline and red eyes; old TV static for the first 3 seconds. Pictures: film/ (Blender) and smoke.c.
   Cut to the chords of the owner's sound: 3.3, 5.5, 7.8, 10.0, 12.2, 14.35 */
const PC=/*FILM*/{}/*END*/,MUS="@@A:5d5458ac5e",I={};let ld=null,buf=null;
const load=()=>ld||(ld=Promise.all(Object.keys(PC).map(k=>{const i=new Image();i.src=PC[k];return i.decode().then(()=>{I[k]=i})}).concat(AC?__dec(MUS).then(b=>{buf=b}).catch(e=>console.error("film sound",e)):[])).then(()=>1,e=>{ld=null;console.error("film",e);return 0}));
/* start, picture, zoom from, to, x, y from, to (share of the spare room), smoke behind him */
const CUT=[[3.3,"far",1.0,1.12,0,0,0,1],[5.5,"mid",1.12,1.02,.5,.1,0,.9],[7.8,"jaw",1.02,1.16,0,0,.1,1],[10,"low",1.18,1.04,0,.3,0,1.1],[12.2,"eye",1.02,1.2,0,0,0,.35],[14.35,"face",1.0,1.42,0,0,.1,1]],TF=17.4;
let nz=null;const noise=()=>nz||(nz=[0,1,2,3].map(()=>{const c=document.createElement("canvas"),n=c.width=c.height=512,g=c.getContext("2d"),d=g.createImageData(n,n),p=d.data;for(let i=0;i<p.length;i+=4){const v=Math.random(),w=v*v*v;p[i]=p[i+1]=p[i+2]=255*w;p[i+3]=255}g.putImageData(d,0,0);return c}));
function pic(g,W,H,k,z,dx,dy,fog,t,ey){const S=I[k+"S"],E=I[k+"E"],b=Math.max(W/S.width,H/S.height)*z,w=S.width*b,h=S.height*b,x=(W-w)/2+dx*(w-W)/2,y=(H-h)/2+dy*(h-H)/2;
 if(fog>0){const q=Math.max(W,H)*1.15;g.save();g.globalAlpha=fog;for(const[s,vx,vy,a]of[[1,.021,-.008,1],[1.7,-.034,.012,.7]]){const n=Math.round(q*s),ox=Math.round(((t*vx*n)%n+n)%n),oy=Math.round(((t*vy*n)%n+n)%n);g.globalCompositeOperation=s==1?"source-over":"overlay";g.globalAlpha=fog*a;for(let i=-1;i<W/n;i++)for(let j=-1;j<H/n;j++)g.drawImage(I.smoke,ox+i*n,oy+j*n,n,n)}
  g.globalCompositeOperation="multiply";g.globalAlpha=1;const v=g.createRadialGradient(W/2,H*.5,0,W/2,H*.5,Math.hypot(W,H)*.5);v.addColorStop(0,"#fff");v.addColorStop(.45,"#8a8a8a");v.addColorStop(.85,"#0c0c0c");v.addColorStop(1,"#000");g.fillStyle=v;g.fillRect(0,0,W,H);g.restore()}
 g.drawImage(S,x,y,w,h);{/* his body fades into the dark, no straight edge */const v=g.createLinearGradient(0,H*.6,0,H*.88);v.addColorStop(0,"rgba(0,0,0,0)");v.addColorStop(1,"#000");g.fillStyle=v;g.fillRect(0,H*.6,W,H*.4)}if(ey>0){g.save();g.globalCompositeOperation="lighter";g.globalAlpha=Math.min(1,ey);g.drawImage(E,x,y,w,h);g.restore()}}
/* light: how strong the grain is. It covers everything, also the black */
function grain(g,W,H,a,sz){const N=noise(),n=512*sz;g.save();for(const[op,al]of[["lighter",a],["multiply",.55]]){const c=N[Math.random()*4|0],ox=-Math.random()*n,oy=-Math.random()*n;g.globalCompositeOperation=op;g.globalAlpha=al;for(let x=ox;x<W;x+=n)for(let y=oy;y<H;y+=n)g.drawImage(c,x,y,n,n)}g.restore()}
function film(done){if($("egf"))return;const o=document.createElement("div");o.id="egf";o.innerHTML="<canvas></canvas>";o.style.cssText="position:fixed;inset:0;z-index:100002;background:#000;transition:opacity .8s;cursor:default";const c=o.firstChild,g=c.getContext("2d",{alpha:false});c.style.cssText="position:absolute;inset:0;width:100%;height:100%;background:none;border:0;border-radius:0;max-width:none";document.body.appendChild(o);
 let W,H,raf=0,end=0,src=null,ga=null,t0=0,a0=0,lg=0;const size=()=>{const R=Math.min(devicePixelRatio||1,1920/innerWidth*1.0>1?1920/innerWidth:1);W=c.width=Math.round(innerWidth*R);H=c.height=Math.round(innerHeight*R)};size();addEventListener("resize",size);const key=e=>{e.stopPropagation();e.preventDefault()};addEventListener("keydown",key,true);
 const PK=[[.95,.09,"face"],[1.75,.08,"mid"],[2.5,.12,"low"]];/* peeks through the static */
 const step=now=>{raf=requestAnimationFrame(step);let t=film.dbg!=null?film.dbg:now/1000-t0;if(src&&film.dbg==null&&AC.state=="running"){const d=AC.currentTime-a0-t;t0-=Math.abs(d)>.25?d:d*.04}
  if(film.dbg==null&&now-lg<1000/62)return;lg=now;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation="source-over";g.fillStyle="#000";g.fillRect(0,0,W,H);
  const sz=Math.max(1,H/640),out=1-ss(16.2,TF-.1,t);let gr=.27,pk=PK.find(q=>t>=q[0]&&t<q[0]+q[1]);
  if(t<3.3){if(pk)pic(g,W,H,pk[2],1.1,0,0,.13,t*9,1)}
  else{let i=CUT.length-1;while(CUT[i][0]>t)i--;const q=CUT[i],e=i<CUT.length-1?CUT[i+1][0]:TF,u=(t-q[0])/(e-q[0]),d=t-q[0],hit=Math.exp(-d*7),z=q[2]+(q[3]-q[2])*(1-Math.pow(1-u,1.6)),sh=(.0045+.03*hit)*(Math.random()-.5);let k=q[1];if(k=="jaw"){const m=ss(.25,.8,u);k="j"+String(Math.round(m*15)).padStart(2,"0")}
   /* he fades in out of the black, a short lift of the smoke on every chord */const fg=(.085*ss(0,.5,d+.2)+.12*hit)*q[7]*out,ey=(Math.random()<.05?.35:1)*ss(-.05,.12,d)*out;if(k=="eye")eye(g,W*(.5+sh*.3),H*(.5+sh*.3),H*.3*z,.12+.88*ss(.12,.55,u),ey*.7,false,.12);else pic(g,W,H,k,z,q[4]+sh*4,q[5]+(q[6]-q[5])*u+sh*3,fg,t,ey);
   /* between two pictures: he is gone for a blink */if(e-t<.07&&i<CUT.length-1){g.fillStyle="#000";g.fillRect(0,0,W,H)}
   if(Math.random()<.035){const y=Math.random()*H,h=H*(.01+Math.random()*.05);g.drawImage(c,0,y,W,h,(Math.random()-.5)*W*.05,y,W,h)}}
  grain(g,W,H,gr*(t<3.3?.6:1)*out+.0,sz);
  /* old TV static, gone after three seconds */const st=1-ss(2.45,3.25,t);if(st>0){const N=noise()[Math.random()*4|0],n=512*sz*1.6;g.save();g.globalCompositeOperation="lighter";g.globalAlpha=(pk?.10:.30)*st*(.8+.2*Math.random());for(let x=-Math.random()*n;x<W;x+=n)for(let y=-Math.random()*n;y<H;y+=n)g.drawImage(N,x,y,n,n);const by=((t*.37)%1.3-.15)*H;g.globalAlpha=.10*st;{const v=g.createLinearGradient(0,by,0,by+H*.16);v.addColorStop(0,"#000");v.addColorStop(.6,"#999");v.addColorStop(1,"#000");g.fillStyle=v}g.fillRect(0,by,W,H*.16);g.restore()}
  if(t>=TF&&!end)fin()};
 const fin=()=>{end=1;if(ga){const a=AC.currentTime;ga.gain.cancelScheduledValues(a);ga.gain.setValueAtTime(ga.gain.value,a);ga.gain.linearRampToValueAtTime(0,a+.3);try{src.stop(a+.4)}catch(e){}}cancelAnimationFrame(raf);removeEventListener("resize",size);removeEventListener("keydown",key,true);g.fillStyle="#000";g.globalAlpha=1;g.globalCompositeOperation="source-over";g.fillRect(0,0,W,H);try{done&&done()}catch(e){console.error("film",e)}setTimeout(()=>{o.style.opacity=0;setTimeout(()=>o.remove(),850)},350)};
 Promise.race([load(),new Promise(r=>setTimeout(()=>r(0),9000))]).then(ok=>{if(!ok||!I.smoke)return fin();try{if(buf&&!S.mute&&AC){AC.resume();src=AC.createBufferSource();ga=AC.createGain();src.buffer=buf;const a=AC.currentTime+.06;a0=a;ga.gain.setValueAtTime(FV,a);ga.gain.setValueAtTime(FV,a+15.8);ga.gain.linearRampToValueAtTime(0,a+TF);src.connect(ga);ga.connect(MB);src.start(a)}}catch(e){console.error(e);src=null}t0=performance.now()/1000+.06;raf=requestAnimationFrame(step)})}
const FV=2.1;
/* the bright things (eyes, the red ?) are drawn on their own picture above the dark battle */
function over(){let c=$("ego");if(!c){c=document.createElement("canvas");c.id="ego";$("cv").after(c)}const W=innerWidth,H=innerHeight,q=Math.min(devicePixelRatio||1,1.5);if(c.width!=Math.round(W*q)||c.height!=Math.round(H*q)){c.width=Math.round(W*q);c.height=Math.round(H*q)}const g=c.getContext("2d");g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.setTransform(q,0,0,q,0,0);g.globalAlpha=1;return g}
const clear=()=>{const c=$("ego");if(c)c.remove()};
const at=(x,y)=>{const c=B.cam;return[c.W/2+(x-c.cxc)*c.sc*c.cz,c.fy+(y-GY)*c.sc*c.cz,c.sc*c.cz]};
/* the eye is a real 3D render (film/eye3d.py), only the ball, no lids (owner); o = how far it is open: the shape is cut out here. flip: the left eye is the right one mirrored */
function eye(g,x,y,r,o,a,flip,gl=1){if(o<=.02||a<=0||!I.ball)return;const v=Math.min(1.12,o),t=r*.68*v,s=r*2.13;g.save();g.translate(x,y);g.globalAlpha=a*.8*cl(o)*gl;const h=g.createRadialGradient(0,0,r*.2,0,0,r*2.4);h.addColorStop(0,"rgba(255,24,10,.34)");h.addColorStop(1,"rgba(255,0,10,0)");g.fillStyle=h;g.fillRect(-r*2.4,-r*2.4,r*4.8,r*4.8);
 g.scale(flip?-1:1,1);g.rotate(-.24);/* the inner corner is lower: angry */g.globalAlpha=a;g.beginPath();g.moveTo(-r,0);g.bezierCurveTo(-r*.62,-t*1.33,r*.62,-t*1.33,r,0);g.bezierCurveTo(r*.62,t*1.33,-r*.62,t*1.33,-r,0);g.closePath();g.clip();g.fillStyle="#000";g.fillRect(-r,-r,r*2,r*2);g.save();g.rotate(.24);g.drawImage(I.ball,-s/2,-s/2,s,s);g.restore();
 /* darker towards the edge, so it is round */g.scale(1,Math.max(.02,t/r));const q=g.createRadialGradient(0,0,r*.5,0,0,r);q.addColorStop(0,"rgba(0,0,0,0)");q.addColorStop(.75,"rgba(0,0,0,.3)");q.addColorStop(1,"rgba(0,0,0,.92)");g.fillStyle=q;g.fillRect(-r,-r*1.2,r*2,r*2.4);g.restore()}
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
/* 3 Watched: a red ? in the dark. Walk while it is dark; if you start a step while it is lit, you are back at the start */
function watch(Z,m,now,dd){const p=B.p;eggFx(Math.max(dd,2));if(Z.ph==null){Z.ph=0;Z.pt=now+3800;Z.lx=p.x}
 if(Z.ph==0&&now>Z.pt){Z.ph=1;Z.pt=now+1100;snd("chgE",.4,.55)}/* they start to open: stop now */
 else if(Z.ph==1&&now>Z.pt){Z.ph=2;Z.pt=now+R(2000,3400);Z.lx=p.x}
 else if(Z.ph==2&&now>Z.pt){Z.ph=3;Z.pt=now+450}
 else if(Z.ph==3&&now>Z.pt){Z.ph=0;Z.pt=now+R(3200,5600)}
 if(Z.ph==2&&p.x!==Z.lx&&!Z.ct){Z.ct=now;snd("blast",.55,.5);B.shake=16}
 let o=Z.ph==0?0:Z.ph==1?.45*ss(1100,150,Z.pt-now):Z.ph==2?1:ss(0,450,Z.pt-now),g=over(),W=innerWidth,H=innerHeight,r=Math.min(H*.12,W*.085),z=1,a=.95;
 if(Z.ct){const t=(now-Z.ct)/700;o=1.25;z=1+t*t*7;if(t>=1){Z.ct=0;p.x=p.vx=0;Z.ph=0;Z.pt=now+3200;Z.n=(Z.n||0)+1;lights(Z,900);if(typeof say=="function")say("He saw you.")}}
 hiss(Z,Z.ct?.35:o>.9?.06:0);
 const cx=W*.6+Math.sin(now/1900)*W*.015,cy=H*.4+Math.sin(now/1300)*H*.012;/* a big red ? (owner, 25 Dec: no eyes that open and close here). Dark = walk, flickers = he is about to look, lit = stand still */{const q=Z.ph==1&&!Z.ct?(Math.sin(now/38)>.1?.42:.12):.07+.93*cl(o),sz=Math.min(H*.36,W*.24)*z;g.save();g.font="400 "+sz+"px ACE,sans-serif";g.textAlign="center";g.textBaseline="middle";g.globalAlpha=q*a;g.fillStyle="#d8141e";g.shadowColor="#ff0010";g.shadowBlur=q>.6?sz*.07:0;g.fillText("?",cx,cy);g.restore()}
 if(dd<9)body(m,g,cl((9-dd)/3),now);if(!Z.ct&&dd<=1.05)win(3)}
/* he as one solid black shape: drawn on his own canvas, then filled black (a filter would miss the parts that switch it off) */
const SBG=2.3;/* how much bigger than in a fight (the camera is far away in the hall) */let shc=null;function shape(gc,X,m){const k=Math.max(.5,Math.min(3,SBG*Math.hypot(gc.getTransform().a,gc.getTransform().b))),w=640,h=460,c=shc||(shc=document.createElement("canvas"));if(c.width!=Math.ceil(w*k)||c.height!=Math.ceil(h*k)){c.width=Math.ceil(w*k);c.height=Math.ceil(h*k)}const g=c.getContext("2d");g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation="source-over";g.clearRect(0,0,c.width,c.height);g.setTransform(k,0,0,k,(w/2-X)*k,(h-60-GY)*k);g.save();try{drawMech(g,X,GY,-1,m,0)}catch(e){}g.restore();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;try{g.filter="none"}catch(e){}g.globalCompositeOperation="source-in";g.fillStyle="#000";g.fillRect(0,0,c.width,c.height);gc.drawImage(c,X-w/2*SBG,GY-(h-60)*SBG,w*SBG,h*SBG)}
/* 4 He's waiting: he stands at the end of a long dark hall. Every time the light goes out he is closer */
function wait(Z,m,now,dd,gc){eggFx(Math.max(dd,2));const p=B.p;if(!Z.me){Z.zm=.45;Z.cx=560;Z.me=boss();Z.me.x=Z.me.vx=m.x;Z.j=[23,16,10]}
 if(Z.j.length&&dd<=Z.j[0]&&!Z.lo){Z.j.shift();lights(Z,850);setTimeout(()=>{if(B&&B.egg===Z&&m.x-p.x>4){m.x-=3;Z.me.vx=m.x}},420)}
 hiss(Z,.1*Math.pow(cl(1-dd/10),1.5));const X=px(m.x);
 /* only the black shape: no eye, no glow (owner) */shape(gc,X,Z.me);
 if(dd<=1.05)win(4)}
/* the thing at the end of the walk: a black shape in static with a red ? */
function body(m,g,al,now){const v=at(px(m.x),GY-95),k=v[2];g.save();g.globalAlpha=al;g.fillStyle="#000";g.fillRect(v[0]-62*k+R(-4,4)*k,v[1]-120*k,124*k,216*k);g.globalAlpha=al*(Math.random()<.08?.3:1);g.font="400 "+120*k+"px ACE,sans-serif";g.textAlign="center";g.textBaseline="middle";g.shadowColor="#ff0010";g.shadowBlur=30*k;g.fillStyle="#e0141e";g.fillText("?",v[0],v[1]);g.restore()}
function ent(gc,m){const Z=B.egg,now=performance.now(),dd=m.x-B.p.vx;if(Z.out){clear();return}try{Z.st==2?follow(Z,m,now):Z.st==3?watch(Z,m,now,dd):wait(Z,m,now,dd,gc)}catch(e){console.error("secret",e);win(Z.st)}}
/* 5 Destroy him: a real fight against the boss. No rewards besides the quest */
const enemy=boss;
function fight(){if(B&&!$("battle").classList.contains("hide"))return;
 const bad=S.sel.t==null?"Equip a torso first.":S.sel.l==null?"Equip legs first.":weight()>CAPO(S.sel)?"Mech is too heavy.":!S.sel.w.some(i=>i!=null)?"Equip at least one weapon.":"";if(bad){deny(bad);return show("work")}
 document.body.classList.remove("bossin","egg");try{stopMusic();AMLOCK=true}catch(e){}try{CAMB.stop()}catch(e){}
 const fl=document.createElement("div");fl.style.cssText="position:fixed;inset:0;z-index:100000;background:#000;transition:opacity .9s;pointer-events:none";document.body.appendChild(fl);snd("shut",.5,.5);
 startBattle0({id:99995,n:"Lord Gorgon",name:"Lord Gorgon",eg5:1,t:S.sel.t,l:S.sel.l,w:[],mul:1,r:0});const b=B;b.eg5=1;/* all three of your mechs can fight him (owner) */b.zin=true;b.priv=0;try{$("vs").classList.add("hide")}catch(e){}document.body.classList.add("eg5");controls();/* silence until his theme starts */
 b.busy=true;controls();/* his theme must be unpacked before he drops, so it hits on the landing (at most 8 s of black screen) */const rdy=S.mute||!AC?Promise.resolve():Promise.race([bossBuf("gg").then(x=>{if(x){sndEdge(x);loudG(x)}}),new Promise(q=>setTimeout(q,8000))]).catch(()=>{});rdy.then(()=>{if(B!==b)return fl.remove();enter(b);fl.style.transition="opacity .45s";fl.style.opacity=0;setTimeout(()=>fl.remove(),500)})}
/* ---- his entrance: he drops in exactly like every other boss, his name is typed (owner, 25 Dec: no eyes, no explosion, rocks or dust) */
/* cut to his song (owner): the music starts on the hiss (51.15 s in the file), he lands when the chord comes in (52.80), and the camera zooms out exactly on the big drop (54.869). SONG is counted from the first sound of the file (1.067) */
const SONG={from:50.083,land:51.733,drop:53.802},ms=v=>Math.round((v-SONG.from)*1000),ET={fall:1200,step:105,word:"LORD GORGON"};ET.drop=ms(SONG.land)-ET.fall;ET.name=ET.drop+ET.fall+150;ET.end=ms(SONG.drop);
function enter(b){if(window.x2Hold)x2Hold(2500);/* normal speed BEFORE any timer is set, or 2x halves them and the song no longer fits */const t0=performance.now()+250;const T=(ms,f)=>setTimeout(()=>{if(B===b&&!b.fin)f()},Math.max(0,t0+ms-performance.now()));
 b.e.drop={t0:t0+ET.drop,dur:ET.fall};document.body.classList.add("bossin","cine");b.cine=1;b.cT0=performance.now();b.cTE=t0+ET.end;if(!$("cine"))document.body.insertAdjacentHTML("beforeend",'<div id="cine"></div>');
 theme(b,t0);
 T(ET.name,()=>{const N=[...ET.word],o=$("cname");if(o)o.remove();document.body.insertAdjacentHTML("beforeend",'<div id="cname" class="e5n" style="font-size:min(clamp(38px,8vw,112px),calc(94vw / '+N.length*.8+'))">'+N.map((c,i)=>'<span style="animation-delay:'+i*ET.step+'ms">'+(c==" "?"&nbsp;":c)+"</span>").join("")+"</div>");N.forEach((c,i)=>setTimeout(()=>{if(B===b&&!b.fin)snd("foot",.9,.92+i%3*.05)},i*ET.step))});
 T(ET.end-250,()=>{const o=$("cname");if(o)o.classList.add("out")});
 T(ET.end,()=>{leave();b.cine=0;b.pull={t0:performance.now(),dur:1500,z:b.cz,x:b.cx};/* a slow, soft pull-back (owner: the normal one was too quick) */b.busy=false;controls()})}
const theme=(b,at)=>bossMusic(b,"gg",{cut:1,from:at==null?SONG.drop:SONG.from,loop:SONG.drop,fi:.12,t0:at==null?performance.now()+60:at})/* the part before the hiss is never played: it repeats from the drop */;
const leave=()=>{document.body.classList.remove("bossin","cine");const o=$("cname");if(o&&o.classList.contains("e5n"))o.remove()};
{const _f=finish;finish=function(won){const b=B;if(!b||!b.eg5)return _f.apply(this,arguments);if(b.ms&&won===false&&!b.noBench&&!b.skipBench&&!b.over&&b.ms.some(o=>o.st!="dead"&&o.m!==b.p)){swDrop();return}/* the next of your mechs drops in */if(b.over&&!b.skipFin)return;if(b.skipFin){b.skipFin=false;b.busy=false;controls();return}
 b.over=true;b.fin=1;b.busy=true;leave();controls();if(won)eggFound(5);try{arenaFade(1.1);stopMusic(1)}catch(e){}
 setTimeout(()=>{card(won?"You destroyed him.":b.sur?"He is still here.":"He was better.",null);setTimeout(()=>{document.body.classList.remove("eg5");clear();$("battle").classList.add("hide");$("hangar").classList.remove("hide");try{pairLobby()}catch(e){}try{show("camp")}catch(e){}},600)},won?900:700)}}
/* the picture for the eyes in the walks goes away afterwards (no glow on him in the fight: owner) */
{const _w=draw;draw=function(){const r=_w.apply(this,arguments);try{if($("ego")&&!(B&&B.egg&&!B.egg.out))clear()}catch(e){}return r}}
/* planet 4 opens with the film */
{const _e=eggStart;eggStart=function(st){if(st==4)load();if(st!=4||(B&&B.egg&&!B.egg.out)||$("egf"))return _e.apply(this,arguments);try{stopMusic();AMLOCK=true}catch(e){}try{CAMB.stop()}catch(e){}film(()=>_e(4))}}
return{theme,film,load,done,code,after,ent,enemy,fight,card,clear,line:LINE}})();
