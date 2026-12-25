// The pull-back after a boss entrance must take the same time with 2x battle speed on and off, and 2x must come back afterwards: node zoom2x.js
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');(async()=>{const root=path.resolve(__dirname,'../..'),sv=http.createServer((q,r)=>{try{r.end(fs.readFileSync(path.join(root,decodeURIComponent(q.url.split('?')[0]))))}catch(e){r.statusCode=404;r.end()}}).listen(8132,'127.0.0.1');
const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
for(const x2 of[0,1]){const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://127.0.0.1:8132/index.html');await p.waitForFunction(()=>!document.getElementById('fvl'),null,{timeout:90000});
await p.evaluate(x2=>{S.tutDone=1;S.x2=x2;document.head.insertAdjacentHTML('beforeend','<style>#wkx,#nwx,#wl,#tut{display:none!important}</style>');show('camp');S.sel.w[2]=3;S.own.w.push(3);EGS.fight()},x2);
await p.waitForFunction(()=>B&&B.cine,null,{timeout:60000});
console.log(x2?'2x ':'1x ',await p.evaluate(()=>new Promise(r=>{let t0=0,z0,ms=0,back=0;(function f(){const n=__rn();if(!t0){if(!B.cine){t0=n;z0=B.cz}}else{const end=(730/800);if(!ms&&(B.cz-B._ze||1)&&n-t0>50&&Math.abs(B.cz-(window.__lz||0))<.0005)ms=n-t0;window.__lz=B.cz;if(!back&&__spdGet()==2)back=n-t0;if(n-t0>3000)return r(JSON.stringify({zoomTook:Math.round(ms),from:+z0.toFixed(2),to:+B.cz.toFixed(2),speed2Back:Math.round(back)}))}requestAnimationFrame(f)})()})));await p.close()}
await b.close();sv.close()})()
