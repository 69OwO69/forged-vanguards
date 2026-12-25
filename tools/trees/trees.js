/* Skill tree background and the evolution tree (3.50, owner). Edit here, then python3 tools/trees/pack.py. The evolution tree is built from EVO, so a new chain shows up by itself. */
(()=>{const g=id=>document.getElementById(id),sky=()=>{const F=window.FVPIC||{};return"url("+(F.nb||"")+"),url("+(F.st||"")+")"};
/* ---- skill tree: space behind it moves slower than the tree */
{const v=g("skvp"),e=document.createElement("div");e.id="sksp";v.insertBefore(e,v.firstChild);let ok=0;const ap=skApplyCam;skApplyCam=function(){const r=ap.apply(this,arguments);if(!ok){ok=1;e.style.backgroundImage=sky();e.style.backgroundBlendMode="screen"}const L=v.clientWidth*.085,T=v.clientHeight*.085,k=SKCAM.z,cx=(SKCAM.x+SKC0*k-SKCAM.vw/2)*.035,cy=(SKCAM.y+SKC0*k-SKCAM.vh/2)*.035;e.style.transform=`translate3d(${Math.max(-L,Math.min(L,cx)).toFixed(1)}px,${Math.max(-T,Math.min(T,cy)).toFixed(1)}px,0)`;return r}}
/* ---- evolution tree */
const RN=["Common","Rare","Epic","Legendary","Legendary"],RC=["#d5dde8","#5eb0ff","#d48bff","#ffb52e","#ffb52e"],TB=[["all","All"],["t","Torsos"],["l","Legs"],["top","Top guns"],["side","Side guns"],["drone","Drones"],["tp","Special"],["m","Mods"]];let root=null,tab="all";
function chains(){const nx={},tg=new Set();for(const key in EVO){const k=key[0],i=+key.slice(2),j=EVO[key];if(!K[k]||!K[k][i]||!K[k][j]||K[k][i].gone||K[k][j].gone)continue;nx[key]=k+":"+j;tg.add(k+":"+j)}
 const out=[];for(const key in nx){if(tg.has(key))continue;const c=[key];let q=key,n=0;while(nx[q]&&n++<20){q=nx[q];c.push(q)}out.push(c)}return out}
const pr=key=>[key[0],+key.slice(2)],has=(k,i)=>(S.own[k]||[]).includes(i),cat=key=>{const[k,i]=pr(key);return fzCat(k,K[k][i])};
/* what one step costs (same rule as evNeed / evR): the item at its highest level plus n items of a rarity */
const cost=(k,i)=>{const r=RI(k,i);return{r:Math.min(3,r),n:r>=4?5:r+2}};
function ready(k,i){if(!has(k,i)||!XS(k,i).some(c=>c.x>=MAXP[RI(k,i)]))return false;const q=cost(k,i);let n=0;for(const a in K)for(const b of S.own[a]||[]){if(K[a][b]&&!K[a][b].kit&&RI(a,b)===q.r)n+=XS(a,b).filter(c=>!eqAny(c.u)).length}if(q.r===RI(k,i))n--;return n>=q.n}
function best(k,i){return XS(k,i).slice().sort((a,b)=>(b.x||0)-(a.x||0))[0]}
function goUp(k,i){const c=best(k,i);if(!c)return;close();try{g("set").classList.add("hide")}catch(e){}show("menu");FZ={k,i,u:c.u,ix:{},cat:fzCat(k,K[k][i])};fzRender()}
function build(){const all=chains(),n={all:all.length};all.forEach(c=>{const q=cat(c[0]);n[q]=(n[q]||0)+1});if(!n[tab])tab="all";
 root.querySelector(".etb").innerHTML=TB.filter(t=>n[t[0]]).map(t=>`<button type="button" data-t="${t[0]}" class="${t[0]==tab?"on":""}">${t[1]} ${n[t[0]]}</button>`).join("");
 const it=new Set(all.flat());root.querySelector(".ehd span").textContent="You have "+[...it].filter(q=>has(...pr(q))).length+" of "+it.size;
 const L=all.filter(c=>tab=="all"||cat(c[0])==tab).map(c=>({c,r:c.slice(0,-1).findIndex(q=>ready(...pr(q))),o:c.filter(q=>has(...pr(q))).length,t:tier(K[c[c.length-1][0]][pr(c[c.length-1])[1]].cost||0)}));
 L.sort((a,b)=>(b.r>=0)-(a.r>=0)||(b.o>0)-(a.o>0)||b.t-a.t||b.c.length-a.c.length);
 root.querySelector(".ebd").innerHTML=L.map(({c,r})=>`<div class="ec${r>=0?" rdy":""}">`+c.map((q,j)=>{const[k,i]=pr(q),t=K[k][i],o=has(k,i);let h=`<div class="en${o?"":" un"}" data-k="${k}" data-i="${i}"><div class="ei rt rt${tier(t.cost||0)}" style="--rc:${RAR(t.cost||0)}">${ICO(k,t,false,1)}</div><b class="${t.n.length>25?"lg":""}">${t.n.replace(/ (Mark|MK|V|Mk)? ?([IVX]+|\d)\b/gi,(m,a,b)=>" "+(a?a+"\u00a0":"")+b)}</b><small class="${o?"ow":""}">${o?"Owned":"Not yet"}</small></div>`;
   if(j<c.length-1){const z=cost(k,i);h+=`<div class="ea${j===r?" go":""}"><i></i>Max level<em>+ ${z.n}<br><span style="color:${RC[z.r]}">${RN[z.r]}</span></em></div>`}return h}).join("")+(r>=0?`<div class="eb">Ready!</div>`:"")+"</div>").join("");
 root.querySelector(".ebd").scrollTop=0}
function open(){if(!root){root=document.createElement("div");root.id="evt";root.className="hide";root.innerHTML=`<div class="ebg"></div><div class="ehd"><h2>Evolution tree</h2><span></span><button type="button" class="ex" aria-label="Close"><img alt="" src="${MQA.x}"></button></div><div class="etb"></div><div class="ebd"></div>`;document.body.appendChild(root);root.querySelector(".ebg").style.cssText="background-image:"+sky()+";background-blend-mode:screen";
  root.querySelector(".ex").onclick=close;root.querySelector(".etb").onclick=e=>{const b=e.target.closest("button");if(b){tab=b.dataset.t;build()}};const bd=root.querySelector(".ebd");let tp=null,ty=0;
  bd.addEventListener("pointermove",e=>{if(e.pointerType!="mouse")return;const n=e.target.closest(".en");n?evtCard(n.dataset.k,+n.dataset.i,e):evtHide()});bd.addEventListener("pointerleave",()=>evtHide());bd.addEventListener("scroll",()=>{if(Math.abs(bd.scrollTop-ty)<8)return;ty=bd.scrollTop;tp=null;evtHide()});
  bd.addEventListener("click",e=>{const n=e.target.closest(".en");if(!n)return evtHide();const k=n.dataset.k,i=+n.dataset.i;/* a finger has no hover: the first tap shows the card, the second one opens the upgrade */if(e.pointerType!="mouse"&&e.pointerType!=null&&tp!==n){tp=n;ty=bd.scrollTop;evtCard(k,i,e);return}evtHide();tp=null;if(!has(k,i))return deny("You don't have this item yet.");goUp(k,i)});
  document.addEventListener("keydown",e=>{if(e.key=="Escape"&&!root.classList.contains("hide"))close()})}
 root.classList.remove("hide");build()}
function close(){if(root)root.classList.add("hide");evtHide()}
window.openEvoTree=open})();
