/* ================= THE SECRET QUEST, steps 2 to 5 (3.44) =================
   One red "?" on every planet. 1 Find him (the walk, eggStart), 2 Follow him, 3 Watched, 4 He's waiting, 5 Destroy him (a fight against the secret boss: the owner's torso88, two topArtillery2E and two sideSuperRocketLauncher2E from the 7.611 APK).
   S.qs.sec = how many steps are done (server op "egg" {n}). Each step ends with the code for the next planet. The codes of planets 2 to 5 are the same for everybody (owner)
   and scrambled here: never write them in the files. Planet 1 keeps its own code (EGGH). */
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
const code=pl=>{let h=2166136261;for(const c of"fv1355948463/"+pl)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;return String(1000+(h>>>0)%9000)};
const st=document.createElement("style");st.textContent=`#ego{position:absolute;inset:0;width:100%;height:100%;background:none;border:0;border-radius:0;max-width:none;pointer-events:none;z-index:3}
#egc{position:fixed;inset:0;z-index:100001;background:#000;color:#e0141e;font-family:ACE,Impact,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--vh,1vh)*3);opacity:0;transition:opacity .5s;text-align:center;cursor:default}#egc.on{opacity:1}
#egc b{font-weight:400;font-size:min(calc(var(--vh,1vh)*14),13vw);letter-spacing:.3em;margin-right:-.3em;color:#b9262c}#egc span{font-size:min(calc(var(--vh,1vh)*4.4),4vw);letter-spacing:.08em;color:#8a1a1e}#egc small{font-size:min(calc(var(--vh,1vh)*2.6),2.6vw);color:#6a1c20;letter-spacing:.1em;opacity:0;transition:opacity .8s}#egc.ok small{opacity:1}#egc.ok{cursor:pointer}
body.egg #x2b,body.eg5 #x2b{display:none!important}body.eg5 #bgl,body.eg5 #gwrap{transition:filter .5s}#cname.e5n{color:#d8141e}body.eg5.eg5d #bgl{filter:brightness(.05)!important}body.eg5.eg5d #gwrap{filter:brightness(.02)!important}body.eg5.eg5d #cv{filter:brightness(.04)}body.eg5.eg5l #bgl{filter:brightness(.2) saturate(.6) sepia(.6) hue-rotate(-40deg)!important}body.eg5.eg5l #cv{filter:brightness(0)}body.eg5 #bgl{filter:brightness(.34) saturate(.5) sepia(.5) hue-rotate(-40deg)}body.eg5 #gwrap{filter:brightness(.42) saturate(.6)}`;document.head.appendChild(st);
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
 const cx=W*.6+Math.sin(now/1900)*W*.015,cy=H*.4+Math.sin(now/1300)*H*.012;for(const s of[-1,1])eye(g,cx+s*r*1.55*z,cy,r*z,o,a,s<0);
 if(dd<9)body(m,g,cl((9-dd)/3),now);if(!Z.ct&&dd<=1.05)win(3)}
/* he as one solid black shape: drawn on his own canvas, then filled black (a filter would miss the parts that switch it off) */
let shc=null;function shape(gc,X,m){const k=Math.max(.5,Math.min(3,Math.hypot(gc.getTransform().a,gc.getTransform().b))),w=640,h=460,c=shc||(shc=document.createElement("canvas"));if(c.width!=Math.ceil(w*k)||c.height!=Math.ceil(h*k)){c.width=Math.ceil(w*k);c.height=Math.ceil(h*k)}const g=c.getContext("2d");g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation="source-over";g.clearRect(0,0,c.width,c.height);g.setTransform(k,0,0,k,(w/2-X)*k,(h-60-GY)*k);g.save();try{drawMech(g,X,GY,-1,m,0)}catch(e){}g.restore();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;try{g.filter="none"}catch(e){}g.globalCompositeOperation="source-in";g.fillStyle="#000";g.fillRect(0,0,c.width,c.height);gc.drawImage(c,X-w/2,GY-h+60,w,h)}
/* 4 He's waiting: he stands at the end of a long dark hall. Every time the light goes out he is closer */
function wait(Z,m,now,dd,gc){eggFx(Math.max(dd,2));const p=B.p;if(!Z.me){Z.zm=.45;Z.cx=560;Z.me=boss();Z.me.x=Z.me.vx=m.x;Z.j=[23,16,10]}
 if(Z.j.length&&dd<=Z.j[0]&&!Z.lo){Z.j.shift();lights(Z,850);setTimeout(()=>{if(B&&B.egg===Z&&m.x-p.x>4){m.x-=3;Z.me.vx=m.x}},420)}
 hiss(Z,.1*Math.pow(cl(1-dd/10),1.5));const X=px(m.x);
 gc.save();const h=gc.createRadialGradient(X,GY-85,0,X,GY-85,190);h.addColorStop(0,"rgba(255,16,24,.75)");h.addColorStop(1,"rgba(255,0,10,0)");gc.fillStyle=h;gc.fillRect(X-190,GY-275,380,290);gc.restore();shape(gc,X,Z.me);
 const g=over();/* far away: only two tiny red eyes at the end of the hall, growing as you walk */if(dd>8){const W=innerWidth,H=innerHeight,r=H*.004*(1+3*cl(1-(dd-8)/24)),a=.35+.5*cl(1-(dd-8)/24);for(const s of[-1,1])eye(g,W*.86+s*r*2.1,H*.52,r,.9,a,s<0)}else eyes5(g,Z.me,-1,.95,1);if(dd<=1.05)win(4)}
/* the glow of his eye and mouth (they are red in the picture) */
function eyes5(g,m,dir,a,sil){if(!m.tbx||m.wy==null)return;const [tx,ty,tw,th]=m.tbx,b=m.big||1,w=m.wx!=null?m.wx:px(m.vx);/* while he is only a black shape: one real eye */if(sil){const v=at(w+(tx+tw*.645)*(dir<0?-1:1)*b,m.wy+(ty+th*.352)*b);eye(g,v[0],v[1],tw*b*v[2]*.085,.8,a,dir<0,.8);return}const pl=.75+.25*Math.sin(performance.now()/260);for(const [q,r,rr,c]of[[.645,.352,.17,"255,70,20"],[.6,.66,.2,"200,10,10"]]){const v=at(w+(tx+tw*q)*(dir<0?-1:1)*b,m.wy+(ty+th*r)*b),R=rr*tw*b*v[2];g.save();g.globalCompositeOperation="lighter";g.globalAlpha=a*pl;const h=g.createRadialGradient(v[0],v[1],0,v[0],v[1],R);h.addColorStop(0,"rgba("+c+",.62)");h.addColorStop(1,"rgba("+c+",0)");g.fillStyle=h;g.fillRect(v[0]-R,v[1]-R,R*2,R*2);g.restore()}}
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
 b.busy=true;controls();load().then(()=>{if(B!==b)return fl.remove();enter(b);fl.style.opacity=0;setTimeout(()=>fl.remove(),950)})}
/* ---- his entrance: dark, two huge eyes open in the sky and look down, then he slams down out of the smoke: explosion (the red nuke pictures), rocks (film/rocks.py), dust, and his own eyes light up */
const ET={eye:500,shut:2500,drop:3150,fall:400,roar:5200,name:5450,end:7500};let nk=null;
function enter(b){const t0=performance.now()+250,q=b.e5={t0,rk:[],du:[]},T=(ms,f)=>setTimeout(()=>{if(B===b&&!b.fin)f()},Math.max(0,t0+ms-performance.now()));
 const N=MTB.nuker;if(N&&!nk&&window.createImageBitmap)mtxBlob(N.i).then(x=>createImageBitmap(x)).then(m=>{nk=m},()=>{});
 b.e.drop={t0:t0+ET.drop,dur:ET.fall};document.body.classList.add("bossin","cine","eg5d");b.cine=1;b.cT0=performance.now();b.cTE=t0+ET.end;if(!$("cine"))document.body.insertAdjacentHTML("beforeend",'<div id="cine"></div>');
 T(ET.eye,()=>snd("chgE",.55,.45));T(ET.shut,()=>snd("rise",.7,.8));
 T(ET.drop+ET.fall,()=>{q.land=performance.now();b.shake=46;snd("blast",.9,.55);snd("boom",.8,.6);document.body.classList.remove("eg5d");document.body.classList.add("eg5l");
  const x=px(b.e.x);for(let i=0;i<30;i++){const s=i%2?1:-1,p=Math.random();q.rk.push({k:"k"+i%8,x:x+s*R(0,46),y:GY-R(0,14),vx:s*(40+360*p*Math.random()),vy:-(230+560*Math.random()),r:R(0,6),vr:R(-7,7),s:i<7?R(26,44):R(7,19),b:0})}
  for(let i=0;i<26;i++){const s=i%2?1:-1;q.du.push({k:"d"+i%3,x:x+s*R(0,60),y:GY+R(-8,22),vx:s*(30+R(0,1)*R(60,420)),vy:-R(4,60),s:R(170,330),f:s,d:R(0,260),l:R(1900,3600)})}});
 /* his eyes light up in the dust, he is still black; with the roar the light comes on */T(ET.drop+ET.fall+650,()=>{b.e.drop=null;snd("chgE",.5,.5)});
 T(ET.roar,()=>{q.roar=performance.now();document.body.classList.remove("eg5l");b.shake=34;snd("blast",.75,.4);snd("nvh",.5,.6)});
 T(ET.name,()=>{const N=[..."DESTROY HIM"],o=$("cname");if(o)o.remove();document.body.insertAdjacentHTML("beforeend",'<div id="cname" class="e5n" style="font-size:min(clamp(38px,8vw,112px),calc(94vw / '+N.length*.8+'))">'+N.map((c,i)=>'<span style="animation-delay:'+i*70+'ms">'+(c==" "?"&nbsp;":c)+"</span>").join("")+"</div>");for(let i=0;i<N.length;i+=2)setTimeout(()=>snd("foot",.7,.8),i*70)});
 T(ET.end-500,()=>{const o=$("cname");if(o)o.classList.add("out")});
 T(ET.end,()=>{leave();b.cine=0;b.busy=false;controls()})}
const leave=()=>{document.body.classList.remove("bossin","cine","eg5d","eg5l");const o=$("cname");if(o&&o.classList.contains("e5n"))o.remove()};
/* drawn over the dark battle, in field units */
function enterDraw(g,b,now){const q=b.e5;if(!q||!b.cam)return;const t=now-q.t0,W=innerWidth,H=innerHeight,dt=Math.min(.04,(now-(q.ln||now))/1000);q.ln=now;if(t>ET.end+2500){b.e5=null;return}
 /* smoke over everything until he lands */const sm=.5*ss(-200,900,t)*(1-(q.land?ss(0,900,now-q.land):0));if(sm>.01&&I.smoke){g.save();g.globalCompositeOperation="screen";const n=Math.round(Math.max(W,H)*1.1);for(const[v,a]of[[.02,.17],[-.033,.12]]){const ox=Math.round(((now/1000*v*n)%n+n)%n);g.globalAlpha=sm*a;for(let i=-1;i<2;i++)for(let j=0;j<2;j++)g.drawImage(I.smoke,ox+i*n,Math.round(j*n-H*.1),n,n)}g.restore()}
 /* the eyes in the sky */if(t<ET.shut+500){const o=t<ET.shut?ss(ET.eye,ET.eye+650,t):1-ss(ET.shut,ET.shut+260,t),r=Math.min(H*.13,W*.1),x=W*.5+Math.sin(now/900)*W*.006,y=H*.3+Math.sin(now/1100)*H*.008;for(const s of[-1,1])eye(g,x+s*r*1.7,y,r,o,1,s<0)}
 const V=(x,y)=>at(x,y),X=px(b.e.x),f=(t-ET.drop)/ET.fall;
 /* falling: streaks of smoke and red light behind him */if(f>0&&f<1){const y=GY-900*(1-f*f),[sx,sy,k]=V(X,y);g.save();for(let i=0;i<5;i++){g.globalAlpha=.5-.08*i;const w=(230-20*i)*k;g.drawImage(I["d"+i%3],sx-w/2,sy-(150+i*120)*k,w,w*1.1)}g.globalCompositeOperation="lighter";g.translate(sx,sy-60*k);g.scale(1,3.4);const l=g.createRadialGradient(0,0,0,0,0,130*k);l.addColorStop(0,"rgba(255,40,20,.55)");l.addColorStop(1,"rgba(255,0,10,0)");g.fillStyle=l;g.fillRect(-130*k,-130*k,260*k,260*k);g.restore()}
 if(!q.land)return;const a=now-q.land;
 /* two explosions, one after the other */if(nk){const N=MTB.nuker;g.save();{const[,gy]=V(0,GY+9);g.beginPath();g.rect(0,0,W,gy);g.clip()}for(const[d,z,o,up]of[[0,980,0,26],[150,560,-170,16],[230,560,170,16]]){const fr=Math.floor((a-d)*.05);if(fr<0||fr>=N.c)continue;const[sx,sy,k]=V(X+o,GY-up),w=z*k,h=w*N.h/N.w;g.drawImage(nk,fr%N.n*N.w,Math.floor(fr/N.n)*N.h,N.w,N.h,sx-N.cx*w,sy-N.cy*h,w,h)}g.restore()}
 for(const c of q.du){const u=(a-c.d)/c.l;if(u<0||u>=1)continue;const e=1-Math.pow(1-u,3),x=c.x+c.vx*e*1.25+(q.roar?c.f*160*ss(0,700,now-q.roar):0),y=c.y+c.vy*e*1.5,s=c.s*(.45+.95*e),im=I[c.k],[sx,sy,k]=V(x,y),w=s*k,h=w*im.height/im.width*1.7;g.save();g.globalAlpha=.9*ss(0,.06,u)*(1-ss(.35,1,u));g.translate(sx,sy);g.scale(c.f,1);g.drawImage(im,-w/2,-h*.72,w,h);g.restore()}
 for(const c of q.rk){if(c.b<4){c.vy+=1350*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.r+=c.vr*dt;if(c.y>GY-c.s*.3&&c.vy>0){c.y=GY-c.s*.3;c.vy*=-.34;c.vx*=.55;c.vr*=.5;c.b++}}const[sx,sy,k]=V(c.x,c.y),w=c.s*1.5*k,o=1-ss(2300,3300,a);if(o<=0)continue;g.save();g.globalAlpha=o;g.translate(sx,sy);g.rotate(c.r);g.drawImage(I[c.k],-w/2,-w/2,w,w);g.restore()}
 const fl=Math.exp(-a/110)*.95+(q.roar?Math.exp(-(now-q.roar)/160)*.35:0);if(fl>.01){g.fillStyle=a<70?"rgba(255,235,225,"+fl+")":"rgba(255,40,24,"+fl+")";g.fillRect(0,0,W,H)}}
{const _f=finish;finish=function(won){const b=B;if(!b||!b.eg5)return _f.apply(this,arguments);if(b.over&&!b.skipFin)return;if(b.skipFin){b.skipFin=false;b.busy=false;controls();return}
 b.over=true;b.fin=1;b.busy=true;leave();controls();if(won)eggFound(5);try{stopMusic(1)}catch(e){}if(b.em){const m=b.em;b.em=null;try{m.g.gain.setTargetAtTime(0,AC.currentTime,.25)}catch(e){}setTimeout(()=>m.stop(),1200)}
 setTimeout(()=>{card(won?"You destroyed him.":b.sur?"He is still here.":"He was better.",null);setTimeout(()=>{document.body.classList.remove("eg5");clear();$("battle").classList.add("hide");$("hangar").classList.remove("hide");try{pairLobby()}catch(e){}try{show("camp")}catch(e){}},600)},won?900:700)}}
{const _d=drawMech;drawMech=function(g,x,y,dir,m,hh){if(m&&m.hes)m._sd=dir;return _d.apply(this,arguments)}}
{const _w=draw;draw=function(){const r=_w.apply(this,arguments);try{const b=B;if(b&&b.eg5&&b.cam&&!$("battle").classList.contains("hide")){const g=over();if(b.e&&!b.e.dead&&b.e.hp>0&&!b.e.drop)eyes5(g,b.e,b.e._sd||-1,b.e5&&b.e5.roar?1+1.2*Math.exp(-(performance.now()-b.e5.roar)/900):1,b.e5&&!b.e5.roar);if(b.e5)enterDraw(g,b,performance.now())}else if($("ego")&&!(b&&b.egg&&!b.egg.out))clear()}catch(e){}return r}}
/* planet 4 opens with the film; "Watched" needs the eyes ready */
{const _e=eggStart;eggStart=function(st){if(st==3||st==4)load();if(st!=4||(B&&B.egg&&!B.egg.out)||$("egf"))return _e.apply(this,arguments);try{stopMusic();AMLOCK=true}catch(e){}try{CAMB.stop()}catch(e){}film(()=>_e(4))}}
return{film,load,done,code,after,ent,enemy,fight,card,clear,line:LINE}})();
