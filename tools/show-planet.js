// renders icon-stat preview sheets (12 enemies each) of planet 2 enemies -> /tmp/work/cinder_sheet_N.png
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(let sh=0;sh<(+process.argv[5]||5);sh++){const p=await b.newPage({viewport:{width:1700,height:1000},deviceScaleFactor:1});
await p.goto('file://'+__dirname+'/../index.html');await p.waitForTimeout(3500);
await p.evaluate(async ([sh,PL,FROM,TO])=>{const wl=document.getElementById("wl");if(wl)wl.remove();show("menu");setPlanet(PL);
const list=[];for(let i=FROM;i<Math.min(TO,MIS.length);i++){const n=WV(i).length;for(let k=0;k<n;k++)list.push([i,k])}
const pick=list.slice(sh*12,sh*12+12);
document.body.innerHTML='';document.body.style.cssText='background:#070b14;margin:0';
const wrap=document.createElement('div');wrap.style.cssText='display:grid;grid-template-columns:repeat(4,400px);gap:8px;padding:8px;background:#070b14;width:1640px';document.body.appendChild(wrap);window.__c=[];
const ic=(k,v,c)=>`<div style="display:flex;align-items:center;gap:5px;background:#16233a;border-radius:6px;padding:4px 8px;min-width:0"><img src="${APKI[k]}" style="width:22px;height:22px;object-fit:contain"><b style="font-size:16px;color:${c||'#fff'}">${v}</b></div>`;
for(const [i,k] of pick){const e=mqEnemy(i,k,0),d=CAMPD[mqKey(i,k)];const rs=e.rs||{};
 const col=document.createElement('div');col.style.cssText='width:400px;color:#fff;font:600 13px system-ui;background:#0e1626';const cv=document.createElement('canvas');cv.width=400;cv.height=250;col.appendChild(cv);
 const t=document.createElement('div');t.style.cssText='padding:6px 8px;line-height:1.3';
 const isB=k==WV(i).length-1&&MIS[i].boss;const rr=x=>Math.round(x||0);
 const ng=Object.keys(d.w).filter(s=>s<6).length;
 t.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:16px">M${i+1}${WV(i).length>1?' · '+(k+1)+'/'+WV(i).length:''}${isB?' · BOSS':''}</b><span style="color:#9ab;font-size:12px">${T[d.t.id].n} / ${L[d.l.id].n}</span></div>
 <div style="margin:6px 0 4px;background:#16233a;border-radius:6px;padding:4px 8px;display:flex;justify-content:space-between"><span style="color:#ff6a6a">HP</span><b style="font-size:18px;color:#ff8a8a">${Math.round(e.hp)}</b></div>
 <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-bottom:4px">${ic('damageType_physical',rr(rs.p),'#e8e8e8')}${ic('damageType_explosive',rr(rs.f),'#ff9a5a')}${ic('damageType_electric',rr(rs.e),'#6fc4ff')}</div>
 <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:4px;margin-bottom:4px">${ic('damageEnergyBase',Math.round(e.enCap||0),'#6fc4ff')}${ic('energyRegeneration',Math.round(e.en||0),'#6fc4ff')}${ic('damageHeatBase',Math.round(e.hc),'#ff9a5a')}${ic('heatCooling',Math.round(e.cool),'#ff9a5a')}</div>
 <div style="font-size:12px;color:#9ab;font-weight:500">${ng} guns · drone · hook${d.am||d.ra?' · ammo 240':''}</div>`;
 col.appendChild(t);wrap.appendChild(col);window.__c.push({cv,e})}
await new Promise(r=>setTimeout(r,2500));
for(const {cv,e} of window.__c){let bb=null;for(let f=0;f<6;f++){bb=mpUnion(bb,mpMeasure(e));await new Promise(r=>setTimeout(r,250))}
 const g=cv.getContext('2d'),bw=bb.x1-bb.x0,bh=bb.y1-bb.y0,cx=(bb.x0+bb.x1)/2,k=Math.min(cv.width*.9/bw,cv.height*.88/bh,4);g.save();g.translate(cv.width/2-cx*k,cv.height*.06-bb.y0*k);g.scale(k,k);drawMech(g,0,0,1,e,0);g.restore()}},[sh,+process.argv[2],+process.argv[3],+process.argv[4]]);
await p.waitForTimeout(400);await p.screenshot({path:'/tmp/work/gl/sheet_'+process.argv[2]+'_'+(sh+1)+'.png',fullPage:true});await p.close()}
await b.close()})();
