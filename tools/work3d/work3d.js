/* Workshop in 3D (3.53, owner): the side the mouse points at comes closer, the parts stand at different heights, the mech has real depth (window.PV3 in pvRender / drawParts).
   Edit here, then python3 tools/work3d/pack.py. Must not look at prefers-reduced-motion (the owner has Windows animations off). Mouse only: fingers scroll and drag here. */
(()=>{const g=id=>document.getElementById(id),W=g("work"),RY=8.5,RX=6,D=Math.PI/180,lim=q=>Math.max(-1,Math.min(1,q));
/* heights; #pv must stay under the slots, or its see-through canvas catches their clicks */
const H=[["#pv",18],["#stop",34],["#sl",34],["#sr",34],["#sb",34],["#wtp",34],["#wxx",40],["#isq",22],["#inv",16],["#isb",20],[".pgr",26],["#cats",22]];
let P=1300,F=1,/* eye distance and heights grow with the screen, so it looks the same on every size */tx=0,ty=0,cx=0,cy=0,raf=0,lt=0,sl=0,no=0,L=null,door=null,pt=0;
/* middle of the space under the top bar */const mid=()=>{const t=L&&L.t||0;return(t+innerHeight)/2};
const num=v=>parseFloat(getComputedStyle(W).getPropertyValue(v))||0;
/* where the content starts, under the top bar */const TOP=()=>{const c=W.querySelector("#cats .cat");return c?Math.max(0,c.getBoundingClientRect().top):0};
const measure=()=>{const k=W.querySelector(".wk"),sx=num("--sx")||1,sy=num("--sy")||1,t=TOP(),X=(innerWidth/2-k.offsetLeft)/sx,Y=((t+innerHeight)/2-k.offsetTop)/sy;door=[...document.querySelectorAll("#work>button,body>button")].find(b=>b.dataset.go=="menu"&&b.offsetWidth&&b.getBoundingClientRect().left>innerWidth*.85)||null;
 F=Math.max(innerWidth/1366,innerHeight/768);P=1300*F;L={k,sx,sy,t,p:H.map(([q,h])=>{const e=k.querySelector(q);return e&&{e,h,o:`${(X-e.offsetLeft).toFixed(2)}px ${(Y-e.offsetTop).toFixed(2)}px`}}).filter(Boolean)};if(door){door.style.transform="";const r=door.getBoundingClientRect();L.d=[r.left+r.width/2-innerWidth/2,r.top+r.height/2-(t+innerHeight)/2]}};
const flat=()=>{if(!L)return;W.classList.remove("d3");L.k.style.transform="";for(const p of L.p)p.e.style.transform=p.e.style.transformOrigin="";if(door)door.style.transform="";L=null;window.PV3=null;try{if(!W.classList.contains("hide"))pvDraw()}catch(e){}};
const apply=()=>{if(!cx&&!cy)return flat();if(!L)measure();W.classList.add("d3");const w=innerWidth/2,h=mid(),a=cy*RX,b=-cx*RY,z=1-.065*Math.max(Math.abs(cx),Math.abs(cy));
 L.k.style.transform=`translate(${w-L.k.offsetLeft}px,${h-L.k.offsetTop}px) scale(${z.toFixed(5)}) perspective(${P}px) rotateX(${a.toFixed(3)}deg) rotateY(${b.toFixed(3)}deg) translate(${L.k.offsetLeft-w}px,${L.k.offsetTop-h}px) scale(${L.sx},${L.sy})`;
 for(const p of L.p){const m=p.h*F,s=(P-m)/P;p.e.style.transformOrigin=p.o;p.e.style.transform=`translateZ(${m.toFixed(1)}px) scale(${s.toFixed(5)})`}
 if(door&&L.d){/* the exit button is outside the panel: move it along */const[u,v]=L.d,A=a*D,B=b*D,x1=u*Math.cos(B),z1=-u*Math.sin(B),y2=v*Math.cos(A)-z1*Math.sin(A),z2=v*Math.sin(A)+z1*Math.cos(A),e=P/(P-z2)*z;door.style.transform=`translate(${(Math.min(x1*e,innerWidth/2-door.offsetWidth*e/2)-u).toFixed(2)}px,${(y2*e-v).toFixed(2)}px) scale(${e.toFixed(4)})`}
 window.PV3=[-cx,-cy];{const q=performance.now();if(q-pt>11){pt=q;try{pvDraw()}catch(e){}}}/* together with the panel, or the mech trembles against it */};
const tick=t=>{raf=0;if(W.classList.contains("hide")){cx=cy=tx=ty=0;return flat()}const dt=t-lt||16,k=1-Math.exp(-Math.min(150,dt)/130);lt=t;/* too slow for about 25 frames (no graphics card): no tilt */if(!window.SK3F&&dt<900){sl=dt>48?sl+1:Math.max(0,sl-1);if(sl>24){no=1;tx=ty=0}}
 cx+=(tx-cx)*k;cy+=(ty-cy)*k;const go=Math.abs(tx-cx)+Math.abs(ty-cy)>.0015;if(!go){cx=tx;cy=ty}apply();if(go)raf=requestAnimationFrame(tick)};
const to=(x,y)=>{if(no)x=y=0;tx=lim(x);ty=lim(y);if(!raf){lt=performance.now();raf=requestAnimationFrame(tick)}};
document.addEventListener("pointermove",e=>{if(e.pointerType!="mouse"||W.classList.contains("hide"))return;const f=g("fz");if(f&&!f.classList.contains("hide"))return to(0,0);to(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1)});
document.documentElement.addEventListener("pointerleave",()=>{if(!W.classList.contains("hide"))to(0,0)});
const fw=fitWork;fitWork=function(){const r=fw.apply(this,arguments);if(L){flat();if(cx||cy)apply()}return r}})();
