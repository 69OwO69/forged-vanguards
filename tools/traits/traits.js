/* Traits (owner, 26 Dec): one random trait on a gun, drone or torso. Art: the unused enhancers of the 7.611 APK. Never edit it in index.html: tools/traits/, then python3 tools/traits/pack.py [PICDIR] */
window.TRT=(()=>{const $=i=>document.getElementById(i),R=["Epic","Legendary","Mythic"],C=["#d05cff","#ffb02e","#ff5a2e"],L=["C","D","E"],ODDS=[75,21,4],COST=25;
/* id: [name, picture (# = damage type 1/2/3), values for epic / legendary / mythic, what it does] */
const G={crit:["Critical Hit","Critical#",[10,18,30],v=>v+"% chance to do 50% more damage",v=>v+"%"],
 pier:["Piercing","IgnoreResistance#",[30,60,100],v=>"Ignores "+(v>=100?"all":v+"% of the")+" enemy resistance",v=>v+"%"],
 fast:["Quick Shot","ExtraAP",[6,4,1],v=>"Once a battle"+(v>1?", from turn "+v:"")+": shooting does not use an action",v=>v>1?"Turn "+v:"Any turn"],
 cold:["Cold Barrel","Cooling",[15,30,50],v=>"This gun makes "+v+"% less heat",v=>v+"%"],
 save:["Power Saver","Regeneration",[15,30,50],v=>"This gun uses "+v+"% less energy",v=>v+"%"],
 leech:["Salvage","Repair",[5,10,15],v=>"Repairs you by "+v+"% of the damage it does",v=>v+"%"]};
const H={arp:["Physical Armor","ShieldDamage1",[6,10,15],v=>"You take "+v+"% less physical damage",v=>v+"%"],
 arf:["Heat Armor","ShieldDamage2",[6,10,15],v=>"You take "+v+"% less heat damage",v=>v+"%"],
 are:["Energy Armor","ShieldDamage3",[6,10,15],v=>"You take "+v+"% less energy damage",v=>v+"%"],
 hsh:["Heat Shield","ShieldHeatDamage",[20,35,50],v=>"Enemy hits heat you up "+v+"% less",v=>v+"%"],
 esh:["Battery Shield","ShieldEnergyDamage",[20,35,50],v=>"Enemy hits drain "+v+"% less energy",v=>v+"%"],
 grd:["Solid Guard","ShieldResistDrain1",[30,60,100],v=>v>=100?"Enemies can't break your resistance":"Enemies break "+v+"% less of your resistance",v=>v+"%"],
 anc:["Anchor","PushPullResist",[1,2,9],v=>v>5?"You can't be pushed or pulled":"Pushed or pulled "+v+(v>1?" steps":" step")+" less",v=>v>5?"Immune":"-"+v],
 cool:["Big Fans","Cooling",[10,18,30],v=>v+"% more cooling",v=>"+"+v+"%"],
 reg:["Big Battery","Regeneration",[10,18,30],v=>v+"% more energy regeneration",v=>"+"+v+"%"],
 rep:["Self Repair","Repair",[1,2,3],v=>"Repairs "+v+"% of your health every turn",v=>v+"%"],
 swp:["Quick Switch","FreeMechSwap",[1,2,3],v=>"Your first "+(v>1?v+" mech switches use":"mech switch uses")+" no action",v=>"x"+v]};
/* only the owner and the test profile for now: the traits do nothing in a fight yet and the server does not know them */
const mine=()=>{try{return localStorage.getItem("fv_profile")==="test"||sbIsOwner()}catch(e){return false}};
const can=(k,i)=>{const t=i!=null&&K[k]&&K[k][i];return!!t&&mine()&&(k=="t"||k=="w"&&!t.hook&&!t.chrg)},pool=k=>k=="t"?H:G,D=id=>G[id]||H[id];
const pic=(id,r,ty)=>TRP[D(id)[1].replace("#",ty=="fire"?2:ty=="energy"?3:1)+L[r]],par=s=>{if(!s)return null;const[a,b]=String(s).split(":");return D(a)?{id:a,r:+b,v:D(a)[2][+b]}:null};
let root,I=null,nw=null,busy=0,raf=0;const rnd=k=>{const P=Object.keys(pool(k)),x=Math.random()*100;return P[Math.random()*P.length|0]+":"+(x<ODDS[2]?2:x<ODDS[2]+ODDS[1]?1:0)};
const card=(s,h)=>{const t=par(s);if(!t)return`<div class="p tcd tno">${h=="Now"?"No trait yet":"Roll to get a trait"}</div>`;const d=D(t.id);return`<div class="p tcd" style="--c:${C[t.r]}"><img alt="" src="${pic(t.id,t.r,I.it.ty)}"><div><small>${h} &middot; ${R[t.r]}</small><b>${d[0]}</b><span>${d[3](t.v)}</span></div></div>`};
const cell=s=>{const t=par(s);return`<i style="--c:${C[t.r]}"><img alt="" src="${pic(t.id,t.r,I.it.ty)}"></i>`};
function draw(){const{k,i,c,it}=I,P=pool(k),cur=par(c.tr);root.style.setProperty("--rc",RAR(it.cost));
 root.innerHTML=`<div class="hd"><button type="button" class="bk" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M15 4L7 12L15 20" fill="none" stroke="#fff" stroke-width="3.4"/></svg></button>TRAITS</div><div class="bd"><div class="lf"><div class="it"><div class="ti rt rt${RI(k,i)}" style="grid-column:2">${ICO(k,it,c.s,lvOfP(RI(k,i),c.x),kv(c,k,i))}</div><div class="inm">${it.n}</div></div>
 <div class="p rl"><div class="rs">${Array.from({length:9},()=>cell(rnd(k))).join("")}</div></div><div class="tcp" id="trc">${card(c.tr,"Now")}${nw?card(nw,"New"):cur?"":""}</div>
 <div class="bt"><span class="tk"><img alt="" src="${RES.token||TKI}">${S.tk.toLocaleString()}</span>${nw&&c.tr?`<button type="button" class="bn" data-a="old">KEEP OLD</button><button type="button" class="bn trg" data-a="new">TAKE NEW</button>`:`<button type="button" class="bn trg" data-a="roll"${S.tk<COST?" disabled":""}>ROLL<small><img alt="" src="${RES.token||TKI}">${COST}</small></button>`}</div></div>
 <div class="p ls"><div class="od">${R.map((n,r)=>`<div style="--c:${C[r]}">${n}<b>${ODDS[r]}%</b></div>`).join("")}</div><div class="li">${Object.entries(P).map(([id,d])=>`<div class="rw${cur&&cur.id==id?" me":""}"><img alt="" src="${pic(id,2,it.ty)}"><div><b>${d[0]}<em>${d[2].map((v,r)=>`<font color="${C[r]}">${d[4](v)}</font>`).join(" / ")}</em></b><span>${d[3](d[2][2])}</span></div></div>`).join("")}</div></div></div>`;
 mid(4)}
const step=()=>{const e=root.querySelector(".rs i"),m=getComputedStyle(e);return e.getBoundingClientRect().width+parseFloat(m.marginLeft)*2},mid=n=>{const s=root.querySelector(".rs");s.style.transform=`translateX(${-(n+.5)*step()}px)`};
/* the roll (owner: it has to be satisfying): icons swell in the middle, ticks get deeper as it slows down, it creeps over the last edge, a breath, then the hit. Bigger for rarer ones */
const swell=(I_,p,w)=>{const m=p/w-.5;for(let n=Math.max(0,Math.floor(m)-2);n<=Math.min(I_.length-1,Math.floor(m)+3);n++){const d=Math.abs(n-m),k=Math.max(0,1-d/1.15);I_[n].style.transform=k>0?`scale(${(1+.13*k*k*(3-2*k)).toFixed(3)})`:"";I_[n].style.zIndex=k>.5?2:""}};
function spin(res){const s=root.querySelector(".rs"),rl=root.querySelector(".rl"),N=46,from=4;busy=1;root.querySelectorAll(".bt button").forEach(b=>b.disabled=true);root.querySelector(".tcp").classList.add("dim");rl.classList.remove("win");
 s.innerHTML=Array.from({length:N+6},(_,j)=>cell(j==N?res:rnd(I.k))).join("");const it=[...s.children],w=step(),a=(from+.5)*w,off=(Math.random()<.5?-1:1)*w*(.3+Math.random()*.13),z=(N+.5)*w+off,t0=performance.now(),T=4000;let last=-1;try{playBuf("zoomfx",.22,1.25)}catch(e){}
 const at=p=>{s.style.transform=`translateX(${-p}px)`;swell(it,p,w)};
 const f=now=>{const x=Math.min(1,(now-t0)/T),e=1-Math.pow(1-x,3.9),p=a+(z-a)*e,n=Math.floor(p/w);at(p);if(n!=last){last=n;const slow=Math.min(1,x*1.15);try{playBuf("uitap",.16+.24*slow,1.35-.5*slow)}catch(e){}}if(x<1)return raf=requestAnimationFrame(f);
  const q0=performance.now(),g=now=>{const y=Math.min(1,(now-q0)/300),b=1+2.2*Math.pow(y-1,3)+1.2*Math.pow(y-1,2);at(z-off*b);if(y<1)return raf=requestAnimationFrame(g);it.forEach((c,n)=>n!=N&&c.classList.add("dk"));setTimeout(()=>{if(root.hidden)return;end(res)},par(res).r==2?420:200)};raf=requestAnimationFrame(g)};raf=requestAnimationFrame(f)}
function end(res){busy=0;const t=par(res);nw=I.c.tr?res:null;if(!I.c.tr){I.c.tr=res;save()}const old=root.querySelector(".rs"),strip=old.innerHTML,tr=old.style.transform;draw();const s=root.querySelector(".rs");s.innerHTML=strip;s.style.transform=tr;const rl=root.querySelector(".rl");rl.classList.add("win");rl.style.setProperty("--w",C[t.r]);
 s.children[46].classList.add("hit");const cs=root.querySelectorAll(".tcd"),nc=cs[cs.length-1];if(nc)nc.classList.add("in");if(t.r==2)root.querySelector(".lf").classList.add("shk");
 try{if(t.r==2){playBuf("tierboom",.8,1);playBuf("lockon",.4,.8)}else if(t.r==1){playBuf("lockon",.65,.85);playBuf("tierboom",.28,1.4)}else playBuf("lockon",.45,1.1)}catch(e){}boom(t.r)}
/* flash, ring and sparks in the colour of the rarity */
function boom(r){const lf=root.querySelector(".lf"),rl=root.querySelector(".rl"),b=lf.getBoundingClientRect(),q=rl.getBoundingClientRect(),d=Math.min(1.5,devicePixelRatio||1),W=b.width,H=b.height+0,cv=document.createElement("canvas");cv.className="fx";cv.width=W*d;cv.height=H*d;lf.appendChild(cv);const g=cv.getContext("2d"),x0=q.x-b.x+q.width/2,y0=q.y-b.y+q.height/2,u=q.height,c=C[r],n=(window.PSN||(v=>v))([26,48,90][r]),D=[750,1000,1500][r],t0=performance.now();
 const P=Array.from({length:Math.round(n)},()=>{const a=Math.random()*6.283,v=(.5+Math.random()*1.9)*u*(1+.35*r);return{x:Math.cos(a)*u*.42,y:Math.sin(a)*u*.42,vx:Math.cos(a)*v*1.5,vy:Math.sin(a)*v-u*.7,s:(.012+Math.random()*.022)*u,l:.45+Math.random()*.55,w:Math.random()<.35}});
 const f=now=>{const t=(now-t0)/1000,x=(now-t0)/D;if(x>=1||!cv.isConnected||root.hidden)return cv.remove();g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);g.save();g.translate(x0,y0);g.globalCompositeOperation="lighter";
  if(r){const k=Math.max(0,1-x)*(r==2?.34:.2),m=r==2?14:10;const L=u*(r==2?2.7:1.9)*Math.min(1,.35+x*6),gr=g.createRadialGradient(0,0,u*.3,0,0,L);gr.addColorStop(0,c);gr.addColorStop(.45,c+"77");gr.addColorStop(1,c+"00");g.save();g.rotate(t*.55);g.fillStyle=gr;for(let i=0;i<m;i++){g.rotate(6.283/m);g.globalAlpha=k;g.beginPath();g.moveTo(0,0);g.lineTo(L,-L*(i%2?.055:.095));g.lineTo(L,L*(i%2?.055:.095));g.fill()}g.restore()}
  const e=1-Math.pow(1-Math.min(1,x*2.1),3);g.globalAlpha=Math.max(0,1-x*2.1);g.strokeStyle=c;g.lineWidth=u*.06*(1-e)+1;g.beginPath();g.arc(0,0,u*(.45+e*(1+.4*r)),0,7);g.stroke();
  for(const p of P){const a=1-x/p.l;if(a<=0)continue;const px=p.x+p.vx*t*(1-.35*t),py=p.y+p.vy*t+u*2.1*t*t;g.globalAlpha=Math.min(1,a*1.6);g.strokeStyle=p.w?"#fff":c;g.lineCap="round";g.lineWidth=p.s*1.5*(.4+.6*a);const vx=p.vx*(1-.7*t),vy=p.vy+u*4.2*t;g.beginPath();g.moveTo(px,py);g.lineTo(px-vx*.045,py-vy*.045);g.stroke()}
  g.restore();requestAnimationFrame(f)};requestAnimationFrame(f)}
function open(k,i,u){const c=XS(k,i).find(x=>x.u==u);if(!can(k,i)||!c)return;I={k,i,c,it:K[k][i]};nw=null;if(!root){root=document.createElement("div");root.id="trx";root.style.setProperty("--i_a_btn",getComputedStyle($("fz")).getPropertyValue("--i_a_btn"));document.body.appendChild(root);root.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||b.disabled||busy)return;playBuf("click",.5);if(b.classList.contains("bk"))return close();const a=b.dataset.a;if(a=="old"){nw=null;draw()}if(a=="new"){I.c.tr=nw;nw=null;save();draw()}if(a=="roll"){if(S.tk<COST)return;S.tk-=COST;save();root.querySelector(".tk").lastChild.textContent=S.tk.toLocaleString();spin(TRT.next||rnd(I.k))}})}root.hidden=false;draw()}
function close(){cancelAnimationFrame(raf);busy=0;if(root)root.hidden=true;fzRender()}
addEventListener("resize",()=>{if(root&&!root.hidden&&!busy)mid(4)});
document.addEventListener("keydown",e=>{if(e.key=="Escape"&&root&&!root.hidden&&!busy){e.stopPropagation();close()}},true);
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-trait]");if(b&&!b.disabled){playBuf("click",.5);open(FZ.k,FZ.i,FZ.u)}});
return{G,H,C,R,ODDS,COST,can,par,pic,open,close}})();
