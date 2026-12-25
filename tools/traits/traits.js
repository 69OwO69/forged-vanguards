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
/* everybody has them. Signed-in players only once the database knows them (SQL v20, trait_ver): before that the button is not there. Not during the tutorial */
let TRV=null,ask=0;const probe=()=>{if(ask)return;ask=1;sbRpc("trait_ver").then(()=>{TRV=1;try{if(FZ&&!$("fz").classList.contains("hide"))fzRender()}catch(e){}},()=>{setTimeout(()=>{ask=0},6e4)})};
const net=()=>localStorage.getItem("fv_profile")!=="test"&&mkNet0()&&!sbIsOwner();
const mine=()=>{try{if(S.tut!=null&&!S.tutDone||S.tutU===1)return false;if(!net()||TRV)return true;probe();return false}catch(e){return false}};
const can=(k,i)=>{const t=i!=null&&K[k]&&K[k][i];return!!t&&mine()&&(k=="t"||k=="w"&&!t.hook&&!t.chrg)},GD=Object.fromEntries(Object.entries(G).filter(x=>x[0]!="fast")),pool=(k,i)=>k=="t"?H:K.w[i]&&K.w[i].drone?GD:G,/* a drone fires by itself, so Quick Shot is not for drones */D=id=>G[id]||H[id];
const pic=(id,r,ty)=>TRP[D(id)[1].replace("#",ty=="fire"?2:ty=="energy"?3:1)+L[r]],par=s=>{if(!s)return null;const[a,b]=String(s).split(":");return D(a)?{id:a,r:+b,v:D(a)[2][+b]}:null};
let root,I=null,nw=null,busy=0,raf=0;const rnd=(k,i)=>{const P=Object.keys(pool(k,i)),x=Math.random()*100;return P[Math.random()*P.length|0]+":"+(x<ODDS[2]?2:x<ODDS[2]+ODDS[1]?1:0)};
/* a trait sits in the same rarity frame and background as the items (owner) */
const fr=(t,ty,x)=>`<i class="fr rt rt${t.r+2}${x||""}" data-r="${t.r}" style="--c:${C[t.r]}"><img alt="" src="${pic(t.id,t.r,ty)}"></i>`,cell=s=>fr(par(s),I.it.ty);
const card=(s,h)=>{const t=par(s);if(!t)return`<div class="p tcd tno"><i class="fr rt rt0"><s>?</s></i><div><b>No trait yet</b><span>Roll to get one</span></div></div>`;const d=D(t.id);return`<div class="p tcd" style="--c:${C[t.r]}">${h?`<u>${h}</u>`:""}${fr(t,I.it.ty)}<div><small>${R[t.r]}</small><b>${d[0]}</b><span>${d[3](t.v)}</span></div></div>`};
const HD=`<div class="hd"><button type="button" class="bk" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M15 4L7 12L15 20" fill="none" stroke="#fff" stroke-width="3.4"/></svg></button>TRAITS@@</div>`;
const head=()=>HD.replace("@@",`<span class="tk"><img alt="" src="${RES.token||TKI}">${S.tk.toLocaleString()}</span>`);
function draw(){const{k,i,c,it}=I,P=pool(k,i),cur=par(c.tr);root.style.setProperty("--rc",RAR(it.cost));
 root.innerHTML=head()+`<div class="bd"><div class="lf"><div class="it"><div class="ti rt rt${RI(k,i)}" style="grid-column:2">${ICO(k,it,c.s,lvOfP(RI(k,i),c.x),kv(c,k,i))}${cur&&!nw?`<img class="tm" alt="" src="${pic(cur.id,cur.r,it.ty)}">`:""}</div><div class="inm">${it.n}</div></div>
 <div class="p rl"><div class="rs">${Array.from({length:9},()=>cell(rnd(k,i))).join("")}</div></div><div class="tcp${nw?" two":""}" id="trc">${card(c.tr,nw?"Old":"")}${nw?card(nw,"New"):""}</div>
 <div class="bt${nw&&c.tr?" two":""}">${nw&&c.tr?`<button type="button" class="bn" data-a="old">KEEP OLD</button><button type="button" class="bn trg" data-a="new">TAKE NEW</button>`:`<button type="button" class="bn trg" data-a="roll"${S.tk<COST?" disabled":""}><span>${cur?"ROLL AGAIN":"ROLL"}</span><small><img alt="" src="${RES.token||TKI}">${COST}</small></button>`}</div></div>
 <div class="p ls"><div class="od">${R.map((n,r)=>`<div style="--c:${C[r]}">${n}<b>${ODDS[r]}%</b></div>`).join("")}</div><div class="li">${Object.entries(P).map(([id,d])=>`<div class="rw${cur&&cur.id==id?" me":""}">${fr({id,r:cur&&cur.id==id?cur.r:2},it.ty)}<div><b>${d[0]}<em>${d[2].map((v,r)=>`<font color="${C[r]}">${d[4](v)}</font>`).join("")}</em></b><span>${d[3](d[2][cur&&cur.id==id?cur.r:2])}</span></div></div>`).join("")}</div></div></div>`;
 mid(4)}
const step=()=>{const e=root.querySelector(".rs i"),m=getComputedStyle(e);return e.getBoundingClientRect().width+parseFloat(m.marginLeft)*2},mid=n=>{const s=root.querySelector(".rs");s.style.transform=`translateX(${-(n+.5)*step()}px)`};
/* the roll (owner: it has to be satisfying): icons swell in the middle, ticks get deeper as it slows down, it creeps over the last edge and stops. Only the spin: the owner did not want beams, rings, sparks, flashes or shaking */
const swell=(I_,p,w)=>{const m=p/w-.5;for(let n=Math.max(0,Math.floor(m)-2);n<=Math.min(I_.length-1,Math.floor(m)+3);n++){const d=Math.abs(n-m),k=Math.max(0,1-d/1.15);I_[n].style.transform=k>0?`scale(${(1+.13*k*k*(3-2*k)).toFixed(3)})`:"";I_[n].style.zIndex=k>.5?2:""}};
function spin(res){const me=I;const s=root.querySelector(".rs"),rl=root.querySelector(".rl"),N=46,from=4;busy=1;root.querySelectorAll(".bt button").forEach(b=>b.disabled=true);root.querySelector(".tcp").classList.add("dim");rl.classList.remove("win");
 s.innerHTML=Array.from({length:N+6},(_,j)=>cell(j==N?res:rnd(I.k,I.i))).join("");const it=[...s.children],w=step(),a=(from+.5)*w,off=(Math.random()<.5?-1:1)*w*(.3+Math.random()*.13),z=(N+.5)*w+off,t0=performance.now(),T=4000;let last=-1;
 const at=p=>{s.style.transform=`translateX(${-p}px)`;swell(it,p,w)};
 const f=now=>{const x=Math.min(1,(now-t0)/T),e=1-Math.pow(1-x,3.9),p=a+(z-a)*e,n=Math.floor(p/w);at(p);if(n!=last){last=n;/* the owner's click on every icon that passes: a little higher for Legendary, highest for Mythic */const r=+(it[n]&&it[n].dataset.r||0);try{playBuf("trtick",(.5+.35*Math.min(1,x*1.15))*(r?1.12:1),[1,1.19,1.5][r])}catch(e){}}if(x<1)return raf=requestAnimationFrame(f);
  const q0=performance.now(),g=now=>{const y=Math.min(1,(now-q0)/300),b=1+2.2*Math.pow(y-1,3)+1.2*Math.pow(y-1,2);at(z-off*b);if(y<1)return raf=requestAnimationFrame(g);it.forEach((c,n)=>n!=N&&c.classList.add("dk"));setTimeout(()=>{if(root.hidden||I!==me)return;end(res)},160)};raf=requestAnimationFrame(g)};raf=requestAnimationFrame(f)}
/* after an answer of the server the item copies are new objects */
const fresh=()=>{const c=XS(I.k,I.i).find(x=>x.u==I.c.u);if(c)I.c=c;return I.c};
/* a = roll / take / keep. Returns the rolled trait, 1, or null if it did not work */
async function act(a){const{k,i,c}=I;if(net()){const had=c.tr,tn=c.tn,tk=S.tk,er=await eco("trait",{k,i,u:c.u,a});if(!er)return null;if(!er.legacy){/* while other requests are on their way the new save comes a moment later: show the answer right away */const q=XS(k,i).find(x=>x.u==c.u);if(q){if(a=="roll"){if(had){q.tr=had;q.tn=er.r}else{q.tr=er.r;delete q.tn}if(S.tk==tk)S.tk-=COST}else{if(a=="take"&&tn)q.tr=tn;delete q.tn}}return a=="roll"?er.r:1}}
 if(a=="roll"){if(S.tk<COST)return null;S.tk-=COST;try{msAdd("tk",COST)}catch(e){}const r=TRT.next||rnd(k,i);if(c.tr)c.tn=r;else c.tr=r;save();return r}
 if(a=="take"&&c.tn)c.tr=c.tn;delete c.tn;save();return 1}
function end(res){busy=0;const t=par(res);fresh();nw=I.c.tn||null;const old=root.querySelector(".rs"),strip=old.innerHTML,tr=old.style.transform;draw();const s=root.querySelector(".rs");s.innerHTML=strip;s.style.transform=tr;const rl=root.querySelector(".rl");rl.classList.add("win");rl.style.setProperty("--w",C[t.r]);
 s.children[46].classList.add("hit");const cs=root.querySelectorAll(".tcd"),nc=cs[cs.length-1];if(nc)nc.classList.add("in");
 try{if(t.r==2){playBuf("tierboom",.8,1);playBuf("lockon",.4,.8)}else if(t.r==1){playBuf("lockon",.65,.85);playBuf("tierboom",.28,1.4)}else playBuf("lockon",.45,1.1)}catch(e){}}
function choose(k,i,u){const c=XS(k,i).find(x=>x.u==u);if(!can(k,i)||!c)return;I={k,i,c,it:K[k][i]};nw=par(c.tn)?c.tn:null;draw()}
function open(k,i,u){if(!can(k,i))return;if(!root){root=document.createElement("div");root.id="trx";root.style.setProperty("--i_a_btn",getComputedStyle($("fz")).getPropertyValue("--i_a_btn"));document.body.appendChild(root);root.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||b.disabled||busy)return;if(b.dataset.a!="roll")playBuf("click",.5);if(b.classList.contains("bk"))return close();const a=b.dataset.a;if(!a)return;if(a=="roll"&&S.tk<COST)return;busy=1;const me=I;root.querySelectorAll(".bt button").forEach(b=>b.disabled=true);act(a=="old"?"keep":a=="new"?"take":"roll").then(r=>{if(I!==me||root.hidden)return;busy=0;if(!r||a!="roll"||!par(r)){fresh();nw=par(I.c.tn)?I.c.tn:null;return draw()}root.querySelector(".tk").lastChild.textContent=S.tk.toLocaleString();spin(r)})})}root.hidden=false;choose(k,i,u)}
function close(){cancelAnimationFrame(raf);busy=0;I=null;if(root)root.hidden=true;fzRender()}
addEventListener("resize",()=>{if(root&&!root.hidden&&!busy&&root.querySelector(".rs"))mid(4)});
document.addEventListener("keydown",e=>{if(e.key=="Escape"&&root&&!root.hidden&&!busy){e.stopPropagation();close()}},true);
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-trait]");if(b&&!b.disabled){playBuf("click",.5);open(FZ.k,FZ.i,FZ.u)}});
/* ---- where a trait shows ---- */
const name=s=>{const t=par(s);return t?`<span style="color:${C[t.r]}">${D(t.id)[0]}</span>`:""};
/* lines for the hover card of an item */
const rows=(s,ty)=>{const t=par(s);if(!t)return"";const d=D(t.id);return`<div class="ig"></div><div class="trt"><i class="fr rt rt${t.r+2}"><img alt="" src="${pic(t.id,t.r,ty)}"></i><div><b style="color:${C[t.r]}">${d[0]}</b><small>${R[t.r]} trait</small><span>${d[3](t.v)}</span></div></div>`};
/* in battle: a small plate under the card of the gun (or the torso) */
let tg=null,sg="";const tag=(s,own,ty,n)=>{const t=par(s);if(!t){if(tg)tg.classList.remove("on");return}if(!tg||!tg.isConnected){tg=document.createElement("div");tg.id="trtag";$("battle").appendChild(tg);sg=""}const k=s+own+ty;if(sg!==k){sg=k;const d=D(t.id);tg.className=own=="p"?"l":"r";tg.style.setProperty("--c",C[t.r]);tg.innerHTML=`<i class="fr rt rt${t.r+2}"><img alt="" src="${pic(t.id,t.r,ty)}"></i><div><b>${d[0]}</b><span>${d[3](t.v)}</span></div>`}tg.style.setProperty("--n",n||0);tg.classList.add("on")};
/* what the server needs to roll (eco.json) */
const cfg=()=>({p:COST,o:ODDS,g:Object.keys(G),d:Object.keys(GD),t:Object.keys(H)});
return{G,H,C,R,ODDS,COST,name,rows,tag,cfg,on:mine,can,par,pic,open,close}})();
