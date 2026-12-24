/* ---------- the ending after The Sovereign (3.40) ----------
   Win -> OK -> the camera leaves the arena, flies through the clouds into space, "THE END" ... and on the drop it breaks and the other planets show up.
   Everything is timed to the owner's track: it cuts to bass at 31.42 s, the big hits are at 33.76 (Cinder), 38.55 (Glacier), 43.38 (Nyx), 48.17 (Vanta), 53 (all together).
   Pictures: tools/ending (planets.py = Blender, sky.c = nebula, stars, clouds). Plays once per player (S.endV); the owner has a button in Settings. */
window.END=(()=>{
const SRC=/*PICS*/{}/*END*/,MUS=/*MUS*/""/*END*/,VOL=2.1;
const D0=31.42,D1=33.76,D2=38.55,D3=43.38,D4=48.17,T1=12.35,TE=54.6;
let P=null,buf=null,on=null;const I={};
const load=()=>P||(P=Promise.all(Object.keys(SRC).map(k=>{const i=new Image();i.src=SRC[k];return i.decode().then(()=>{I[k]=i})}).concat(MUS&&AC?__dec(MUS).then(b=>{buf=b}).catch(e=>console.error("ending music",e)):[])).then(()=>1,e=>{P=null;console.error("ending",e);return 0}));
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mx=(a,b,k)=>a+(b-a)*k,eo=x=>1-Math.pow(1-cl(x),4),eio=x=>{x=cl(x);return x<.5?8*x*x*x*x:1-Math.pow(-2*x+2,4)/2};
const css=c=>"rgb("+c.map(v=>v|0).join(",")+")",rgba=(c,a)=>"rgba("+c.map(v=>v|0).join(",")+","+a+")";
/* planets: place in space, size, picture width in planet radii */
const PL=[{k:"ci",x:-1.32,y:.44,z:0,r:1,w:5.1,t:D1,g:[255,96,24]},{k:"gl",x:3.04,y:-1.12,z:3.6,r:1.25,w:2.16,t:D2,g:[90,190,255]},{k:"ny",x:6.2,y:2.4,z:5.6,r:.95,w:2.12,t:D3,g:[150,90,255]},{k:"va",x:.78,y:-3.9,z:8.6,r:1.05,w:2.12,t:D4,g:[255,30,50]}];
/* camera shots: start time, from, to, end time */
const SH=[[D1,[-1.02,.4,-2.0],[-.78,.36,-2.85],D2],[D2,[2.5,-1.0,.55],[2.15,-.9,-.15],D3],[D3,[5.75,2.28,3.3],[5.4,2.2,2.65],D4],[D4,[.62,-3.8,6.0],[.35,-3.7,5.5],49.9],[49.9,[.35,-3.7,5.5],[0,0,-4.4],52.6],[52.6,[0,0,-4.4],[-.04,.01,-4.75],56]];
function cam(t){let s=SH[0];for(const q of SH)if(t>=q[0])s=q;const k=cl((t-s[0])/(s[3]-s[0])),e=s===SH[4]?eio(k):s===SH[5]?k:1-Math.pow(1-k,1.7);return s[1].map((v,i)=>mx(v,s[2][i],e))}
const CL=[[.75,.2,1.1,0,1,.9],[1.15,.85,1.3,1,1.15,.9],[1.6,.42,1.5,2,1.3,.95],[1.95,1.0,1.2,0,1.1,.9],[2.3,.05,1.7,1,1.5,1],[2.6,.7,1.5,2,1.25,.95],[2.95,.3,2.0,0,1.6,1],[3.25,.95,1.8,1,1.4,1],[3.5,.5,2.4,2,1.8,1],[3.8,.1,2.2,1,1.5,1],[3.95,.8,2.5,0,1.7,1],[4.2,.45,3.2,1,1.6,1],[4.4,.2,3,2,1.9,1],[4.55,.8,3.2,0,1.8,1]];
const SM={};function smear(k){if(SM[k])return SM[k];const im=I[k],c=document.createElement("canvas"),w=c.width=im.width>>1,h=im.height>>1,b=h*.3|0;c.height=h+b*2;const g=c.getContext("2d"),t=document.createElement("canvas");t.width=w;t.height=c.height;const q=t.getContext("2d");g.drawImage(im,0,b,w,h);/* doubling: 6 passes = 64 copies */for(let i=0,d=b;i<6;i++,d/=2){q.globalCompositeOperation="copy";q.globalAlpha=1;q.drawImage(c,0,0);g.globalCompositeOperation="copy";g.globalAlpha=.5;g.drawImage(t,0,-d/2);g.globalCompositeOperation="lighter";g.drawImage(t,0,d/2)}return SM[k]=c}
function tint(){try{const el=$("bgl"),u=/url\("?(.*?)"?\)/.exec(getComputedStyle(el).backgroundImage);if(!u)return Promise.resolve(null);const i=new Image();i.src=u[1];return i.decode().then(()=>{const c=document.createElement("canvas");c.width=8;c.height=8;const g=c.getContext("2d",{willReadFrequently:true});g.drawImage(i,0,0,i.width,i.height*.06,0,0,8,8);const d=g.getImageData(0,0,8,8).data,r=[0,0,0];for(let n=0;n<256;n+=4)for(let j=0;j<3;j++)r[j]+=d[n+j]/64;return r}).catch(()=>null)}catch(e){return Promise.resolve(null)}}
function play(done){
 if(on)return;on={};const o=document.createElement("div");o.id="fve";o.innerHTML='<canvas></canvas><i class="t"></i><i class="b"></i><u></u><button class="nb" type="button">SKIP</button>';
 const c=o.querySelector("canvas"),g=c.getContext("2d"),bk=o.querySelector("u"),bt=$("battle"),fight=!bt.classList.contains("hide");
 let W=0,H=0,R=1,src=null,ga=null,t0=0,raf=0,end=0,off=0,tx=null,sh=null,col=[150,215,195],last=-1;
 document.body.appendChild(o);bk.style.opacity=1;document.body.classList.add("fve");void o.offsetWidth;o.classList.add("on");
 const size=()=>{W=innerWidth;H=innerHeight;R=Math.min(devicePixelRatio||1,2560/W);if(S.gq>1)R=Math.min(R,1);c.width=Math.round(W*R);c.height=Math.round(H*R);tx=sh=null};size();addEventListener("resize",size);
 const key=e=>{if(e.key=="Escape"){e.stopPropagation();e.preventDefault();stop()}};addEventListener("keydown",key,true);
 /* the clock: the page's clock, gently kept in step with the music */
 const now=()=>{let t=performance.now()/1000-t0;if(src&&AC.state=="running"){const a=AC.currentTime-on.a0,d=a-t;if(Math.abs(d)>.25)t0-=d;else t0-=d*.04;t=performance.now()/1000-t0}return t};
 function text(){const f=Math.min(H*.2,W*.125);tx=document.createElement("canvas");tx.width=c.width;tx.height=Math.ceil(f*2*R);const q=tx.getContext("2d");q.scale(R,R);q.font="400 "+f+"px ACE,Impact,sans-serif";q.textAlign="center";q.textBaseline="middle";const s="THE END",sp=f*.16,w=[...s].map(x=>q.measureText(x).width+sp),tot=w.reduce((a,b)=>a+b,0)-sp;let x=W/2-tot/2;const lg=q.createLinearGradient(0,f*.55,0,f*1.45);lg.addColorStop(0,"#fff");lg.addColorStop(1,"#c9d6ea");q.textAlign="left";q.shadowColor="rgba(150,190,255,.55)";q.shadowBlur=f*.22*R;q.fillStyle=lg;[...s].forEach((ch,i)=>{q.fillText(ch,x,f);x+=w[i]});
  /* cut into splinters */
  const nx=30,ny=7,x0=W/2-tot/2-f*.3,x1=W/2+tot/2+f*.3,y0=f*.35,y1=f*1.65,p=[];let sd=5;const rn=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)p.push([x0+(x1-x0)*(i+(i&&i<nx?(rn()-.5)*.8:0))/nx,y0+(y1-y0)*(j+(j&&j<ny?(rn()-.5)*.8:0))/ny]);sh=[];
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=p[j*(nx+1)+i],b=p[j*(nx+1)+i+1],d=p[(j+1)*(nx+1)+i],e=p[(j+1)*(nx+1)+i+1];for(const T of rn()<.5?[[a,b,d],[b,e,d]]:[[a,b,e],[a,e,d]]){const mxx=(T[0][0]+T[1][0]+T[2][0])/3,my=(T[0][1]+T[1][1]+T[2][1])/3,dx=mxx-W/2,dy=my-f;sh.push({T,x:mxx,y:my,vx:dx/W*2.6+(rn()-.5)*.5,vy:dy/f*.42+(rn()-.5)*.6,vr:(rn()-.5)*14,z:.6+rn()*2.6,q:rn()})}}
  tx.f=f}
 function word(t){if(t<17.6||t>D1+1.5)return;if(!tx)text();const f=tx.f,y0=H/2-f;
  if(t<D0){const a=ss(17.6,20.4,t),z=1+.05*(t-17.6)/14;g.save();g.globalAlpha=a;g.translate(W/2,H/2);g.scale(z,z);g.drawImage(tx,-W/2,-f,W,f*2);g.restore();return}
  const u=(t-D0)/(D1-D0),b=t-D1,z=1.05+(b<0?.02*u:0),amp=b<0?(.004*ss(0,.12,u)+.02*u*u)*(1):0,al=b<0?1:1-ss(.5,1.4,b);g.save();g.translate(W/2,H/2);g.scale(z,z);
  if(b<0&&Math.random()<.10+.25*u)g.translate((Math.random()-.5)*H*.03*u,0);
  for(const s of sh){const e=b<0?0:eo(b/1.6)*1.5+b*.2,dx=(s.vx*(amp+e))*H,dy=(s.vy*(amp+e))*H,k=1+(b<0?0:e*(s.z-1.2)*.35),j=b<0?u*u*H*.004:0;if(al<=0)break;g.save();g.globalAlpha=al*(b<0?1-.35*u*(Math.sin(t*50+s.q*40)>.6?1:0):1);g.translate(s.x-W/2+dx+(s.q-.5)*j*Math.sin(t*90),s.y-f+dy);g.rotate(s.vr*(b<0?amp*.35:e*.55));g.scale(k,k);g.beginPath();for(let i=0;i<3;i++)g.lineTo(s.T[i][0]-s.x,s.T[i][1]-s.y);g.closePath();g.clip();g.drawImage(tx,-s.x,-s.y,W,f*2);g.restore()}
  g.restore()}
 function cover(im,z,dx,dy,a){if(a<=0)return;const k=Math.max(W/im.width,H/im.height)*z,w=im.width*k,h=im.height*k;g.globalAlpha=a;g.drawImage(im,(W-w)/2+cl(dx,-1,1)*(w-W)/2,(H-h)/2+cl(dy,-1,1)*(h-H)/2,w,h);g.globalAlpha=1}
 function rise(t){const k=cl((t-3)/(T1-3)),Y=4.8*Math.pow(k,2.1),v=t>3?4.8*2.1/(T1-3)*Math.pow(k,1.1):0;
  if(fight){const s=1+.14*ss(0,1.6,t);bt.style.transformOrigin="50% 0";bt.style.transform="translate3d(0,"+(Y*H).toFixed(1)+"px,0) scale("+s.toFixed(4)+")";bt.style.visibility=Y>1.05?"hidden":""}else{g.fillStyle="#000";g.fillRect(0,0,W,H)}
  if(Y<=0)return;const at=a=>{const S0=[[0,col],[1.1,[104,176,214]],[2.4,[52,118,190]],[3.7,[22,62,132]],[5.2,[6,18,52]]];let i=0;while(i<3&&a>S0[i+1][0])i++;const q=cl((a-S0[i][0])/(S0[i+1][0]-S0[i][0]));return S0[i][1].map((x,j)=>mx(x,S0[i+1][1][j],q))};
  const sy=Y*H,fe=H*.5*ss(0,.5,Y)+1,gr=g.createLinearGradient(0,0,0,sy+fe);for(let i=0;i<=6;i++){const y=i/6*sy;if(y/(sy+fe)<=1)gr.addColorStop(y/(sy+fe),css(at(Y-y/H)))}gr.addColorStop((sy+fe*.35)/(sy+fe),rgba(at(0),.55));gr.addColorStop(1,rgba(at(0),0));g.fillStyle=gr;g.fillRect(0,0,W,Math.min(H,sy+fe));
  for(const [a,x,s,n,f,al] of CL){const im=I["c"+(n%2)],w=Math.max(W*.75,H)*s*.8,h=w*im.height/im.width,y=H*(.5+(Y-a)*f)-h/2,b=ss(.2,1.35,v*f),sm=smear("c"+(n%2)),A=al*ss(.05,.45,Y),ex=h*.3*(.6+v*f*.25);if(y-ex>H||y+h+ex<0)continue;g.save();g.translate(W*x,0);if(n==2)g.scale(-1,1);if(b<1){g.globalAlpha=A*(1-b);g.drawImage(im,-w/2,y,w,h)}if(b>0){g.globalAlpha=A*Math.min(1,b*1.6);g.drawImage(sm,-w/2,y-ex,w,h+ex*2);g.globalAlpha*=.7;g.drawImage(sm,-w/2,y-ex*.8,w,h+ex*1.6)}g.restore()}
  g.globalAlpha=1;const wh=ss(11.0,T1,t);if(wh>0){g.fillStyle="rgba(226,238,250,"+wh+")";g.fillRect(0,0,W,H)}}
 function space(t){const dk=ss(D0,D0+.5,t),u=cl((t-D0)/(D1-D0)),wp=u*u*u;g.fillStyle="#010207";g.fillRect(0,0,W,H);
  const dx=-.25+.02*(t-T1)/10,dy=.5-.55*ss(T1,31,t);if(wp>.02){for(let i=0;i<5;i++)cover(I.st,1.12+wp*.5+i*.035*wp,dx,dy,.42)}else cover(I.st,1.12,dx,dy,ss(T1,T1+4,t));
  const e=1-Math.pow(1-cl((t-T1)/11),3),z=mx(2.5,1.34,e)-.05*cl((t-23)/9),w=Math.max(W,H*1.5)*z,h=w*I.fe.height/I.fe.width,y=mx(.2,.43,e)*H+(t-T1)*H*.0022+wp*H*.5;g.globalAlpha=1-.72*dk;g.drawImage(I.fe,(W-w)/2,y,w,h);g.globalAlpha=1;
  const at=1-ss(T1,T1+4.6,t);if(at>0){const q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,"rgba(8,30,80,"+at*.55+")");q.addColorStop(1,"rgba(110,180,240,"+at*.8+")");g.fillStyle=q;g.fillRect(0,0,W,H);const w2=1-ss(T1,T1+1.1,t);if(w2>0){g.fillStyle="rgba(226,238,250,"+w2+")";g.fillRect(0,0,W,H)}}}
 function planets(t){const q=cam(t),hits=[D1,D2,D3,D4,52.6];let sk=0,fl=0;for(const h of hits){const d=t-h;if(d>=0&&d<1.4){const m=h==52.6?.35:1;sk+=m*Math.exp(-d*5)*.02;fl=Math.max(fl,m*Math.exp(-d*6)*(h==D1?1:.7))}}
  const jx=(Math.sin(t*71)+Math.sin(t*113))*.5*sk*H,jy=(Math.sin(t*83+1)+Math.sin(t*127))*.5*sk*H;g.fillStyle="#010207";g.fillRect(0,0,W,H);g.save();g.translate(jx,jy);
  const px=-q[0]*.12+.1,py=-q[1]*.12,zz=1.18+.02*(q[2]+5);cover(I.st,zz,px,py,1);g.globalCompositeOperation="lighter";cover(I.nb,zz*1.12,px*1.3,py*1.3,.85*ss(D1,D1+.5,t));g.globalCompositeOperation="source-over";
  for(const p of PL.slice().sort((a,b)=>b.z-a.z)){const d=p.z-q[2];if(d<.35||t<p.t)continue;const r=p.r/d*H,x=W/2+(p.x-q[0])/d*H,y=H/2+(p.y-q[1])/d*H,im=I[p.k],w=r*p.w,h=w*im.height/im.width;if(x+w/2<0||x-w/2>W||y+h/2<0||y-h/2>H)continue;const near=ss(.35,1,d);
   g.globalCompositeOperation="lighter";const gr=g.createRadialGradient(x,y,r*.7,x,y,r*2.1);gr.addColorStop(0,rgba(p.g,.34*near));gr.addColorStop(.35,rgba(p.g,.11*near));gr.addColorStop(1,rgba(p.g,0));g.fillStyle=gr;g.fillRect(x-r*2.1,y-r*2.1,r*4.2,r*4.2);g.globalCompositeOperation="source-over";
   g.globalAlpha=near;g.drawImage(im,x-w/2,y-h/2,w,h);g.globalAlpha=1;const f=Math.exp(-(t-p.t)*2.6)*.8;if(f>.02){g.globalCompositeOperation="lighter";g.globalAlpha=f;g.drawImage(im,x-w/2,y-h/2,w,h);g.globalAlpha=1;g.globalCompositeOperation="source-over"}}
  g.restore();if(fl>.01){g.fillStyle="rgba(255,248,238,"+fl*.9+")";g.fillRect(0,0,W,H)}}
 function draw(t){g.setTransform(R,0,0,R,0,0);g.globalAlpha=1;g.globalCompositeOperation="source-over";g.clearRect(0,0,W,H);
  if(t<T1)rise(t);else{if(fight&&bt.style.visibility!="hidden")bt.style.visibility="hidden";t<D1?space(t):planets(t)}word(t);if(t<T1&&!fight){}
  if(!end)bk.style.opacity=1-ss(-.05,fight?.25:.8,t)+ss(53.5,TE,t)}
 const loop=()=>{raf=requestAnimationFrame(loop);const t=on.dbg!=null?on.dbg:now();if(on.dbg!=null&&on.dbg===last)return;last=t;try{draw(t)}catch(e){console.error("ending",e);stop()}if(t>=TE)stop()};
 function stop(){if(end)return;end=1;const q=.35;bk.style.transition="opacity "+q+"s";bk.style.opacity=1;if(ga){const a=AC.currentTime;ga.gain.cancelScheduledValues(a);ga.gain.setValueAtTime(ga.gain.value,a);ga.gain.linearRampToValueAtTime(0,a+.7);try{src.stop(a+.8)}catch(e){}}
  setTimeout(()=>{cancelAnimationFrame(raf);removeEventListener("resize",size);removeEventListener("keydown",key,true);c.remove();o.querySelector("button").remove();bt.style.transform=bt.style.transformOrigin=bt.style.visibility="";document.body.classList.remove("fve");try{done&&done()}catch(e){console.error(e)}o.classList.remove("on");setTimeout(()=>{bk.style.transition="opacity .9s";bk.style.opacity=0;setTimeout(()=>{o.remove();on=null},950)},250)},q*1000+40)}
 o.querySelector("button").onclick=stop;on.stop=stop;
 Promise.all([Promise.race([load(),new Promise(r=>setTimeout(()=>r(0),9000))]),fight?tint():null]).then(([ok,cc])=>{if(end)return;if(!ok||Object.keys(SRC).some(k=>!I[k]))return stop();if(cc)col=cc;S.endV=1;try{save()}catch(e){}try{stopMusic(1)}catch(e){}
  try{if(buf&&!S.mute&&AC){AC.resume();src=AC.createBufferSource();ga=AC.createGain();src.buffer=buf;ga.gain.value=VOL;src.connect(ga);ga.connect(MB);on.a0=AC.currentTime+.06;src.start(on.a0)}}catch(e){console.error(e);src=null}
  t0=performance.now()/1000+.06;loop()})}
const css0=document.createElement("style");css0.textContent=`#fve{position:fixed;inset:0;z-index:99990;overflow:hidden;cursor:default}#fve canvas{position:absolute;inset:0;width:100%;height:100%;background:none;border:0;border-radius:0;box-shadow:none;max-width:none}#fve u{position:absolute;inset:0;background:#000;pointer-events:none}#fve i{position:absolute;left:0;right:0;height:7%;background:#000;transition:transform 1.4s cubic-bezier(.3,0,.2,1)}#fve i.t{top:0;transform:translateY(-101%)}#fve i.b{bottom:0;transform:translateY(101%)}#fve.on i{transform:none}#fve button{width:auto;height:auto;padding:9px 20px;font-size:15px;position:absolute;right:max(18px,2vw);bottom:calc(7% + 14px);z-index:2;opacity:.6}#fve button:hover{opacity:1}
#set .sx.six{grid-template-columns:repeat(6,1fr);gap:calc(var(--Q)*4) calc(var(--Q)*8)}#set .sx.six .rw>span{font-size:calc(var(--Q)*7.6);letter-spacing:.02em}#set .sx.six .rw .nb,#set .sx.six .rw select{font-size:calc(var(--Q)*8.4);padding:0 calc(var(--Q)*2)}
body.fve #battle>*:not(#bgl):not(#gwrap):not(.wrap),body.fve #over,body.fve #cine{display:none!important}`;document.head.appendChild(css0);
/* due: won The Sovereign and never saw it. after: planet view with the next planet open */
const due=(mi,won)=>!!(won&&mi&&mi.id==24&&(!S.endV||(typeof sbIsOwner=="function"&&sbIsOwner())));
const gal=()=>{try{setPlanet(0);sm=null;MQ.gm=0;show("camp");setView("gal")}catch(e){console.error(e)}};
{const _s=startBattle;startBattle=function(mi){if(mi&&mi.id==24)setTimeout(load,2500);return _s.apply(this,arguments)}}
{const r=$("sevr"),q=$("sp1r"),b=$("sp1");let ct=0;if(b)b.onclick=()=>{if(!ct){b.textContent="Tap again to confirm";ct=setTimeout(()=>{ct=0;b.textContent="Start again"},4000);return}clearTimeout(ct);ct=0;p1Again();b.textContent="Done";setTimeout(()=>{b.textContent="Start again"},1500);try{if(!$("camp").classList.contains("hide")){setPlanet(0);sm=null;camp()}}catch(e){}};
if(r)setInterval(()=>{try{const v=!FRESH&&typeof sbIsOwner=="function"&&sbIsOwner();r.style.display=v||PFK?"":"none";q.style.display=v?"":"none";/* two rows of buttons is all that fits: the owner's extra ones make them narrower */const x=r.parentNode,n=[...x.querySelectorAll(".rw")].filter(e=>e.style.display!="none").length;x.classList.toggle("six",n>8)}catch(e){}},1500)}
return{play,due,load,gal,get on(){return on},watch(){play(gal)}}})();
