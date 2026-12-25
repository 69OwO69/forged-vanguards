/* Battle emotes (3.49, owner: like Clash Royale). The speech bubble button opens them; in live fights everybody in the match sees them, also your 2V2 partner while he waits.
   They travel as {a:"emo",k:number} without a phase number, so older versions simply skip them. Pictures: the owner's own (pics/, made bigger by bigger.py). Edit here, then python3 tools/emotes/pack.py [PICDIR]. */
(()=>{const PIC=/*PICS*/[]/*END*/,g=id=>document.getElementById(id);let last=0,cnt=0,fight=null;
const live=()=>typeof B!="undefined"&&B&&B.live&&!B.live.rep?B.live:null;
function pop(side,k,nm){if(!PIC[k])return;const id="emo"+side,o=g(id);if(o)o.remove();const e=document.createElement("div");e.id=id;e.className="emo k"+k;e.innerHTML="<img alt=''>"+(nm?"<b></b>":"");e.firstChild.src=PIC[k];if(nm)e.lastChild.textContent=nm;document.body.appendChild(e);try{playBuf("equip",.4,1.5+k*.05)}catch(_){}clearTimeout(pop["t"+side]);pop["t"+side]=setTimeout(()=>e.remove(),2700)}
function send(k){const n=Date.now();if(!B||B.over||n-last<1100)return;if(fight!==B){fight=B;cnt=0}if(++cnt>60)return;last=n;const L=live();pop("L",k,L&&L.two?"You":"");if(L&&!L.fin)lvPost(L,++L.sq,{a:"emo",k})}
function got(uid,k){const L=live();if(!L||S.emx||!Number.isInteger(k)||!PIC[k])return;const my=L.T[L.tm].some(s=>s.u===uid),p=[...L.T.A,...L.T.B].find(s=>s.u===uid);pop(my?"L":"R",k,L.two&&p?p.n:"")}
function open(){const o=g("emp");if(o){o.remove();return}if(!B||B.over||B.rpPlay||B.egg)return;const e=document.createElement("div");e.id="emp";e.innerHTML=PIC.map((s,i)=>`<button type="button" data-k="${i}"><img alt="" src="${s}"></button>`).join("")+(live()?`<button type="button" class="mt" data-m="1">${S.emx?"SHOW THEIRS":"HIDE THEIRS"}</button>`:"");document.body.appendChild(e);
 e.addEventListener("pointerdown",q=>{const b=q.target.closest("button");if(!b)return;q.stopPropagation();if(b.dataset.m){S.emx=S.emx?0:1;save();e.remove();return}send(+b.dataset.k);e.remove()})}
addEventListener("pointerdown",q=>{const e=g("emp");if(e&&!e.contains(q.target)&&!(q.target.closest&&q.target.closest(".hbt.ch")))e.remove()},true);
setInterval(()=>{const e=g("emp");if(e&&(!B||B.over||g("battle").classList.contains("hide")))e.remove()},400);
battleChat=open;window.EMO={pic:k=>PIC[k],got,send,open,pop}})();
