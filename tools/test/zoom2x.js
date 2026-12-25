// The pull-back after a boss entrance must take the same time with 2x battle speed on and off, and 2x must come back afterwards: node zoom2x.js
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');(async()=>{const root=path.resolve(__dirname,'../..'),sv=http.createServer((q,r)=>{try{r.end(fs.readFileSync(path.join(root,decodeURIComponent(q.url.split('?')[0]))))}catch(e){r.statusCode=404;r.end()}}).listen(8132,'127.0.0.1');
const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
for(const x2 of[0,1]){const p=await b.newPage({viewport:{width:960,height:540}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://127.0.0.1:8132/index.html');await p.waitForFunction(()=>!document.getElementById('fvl'),null,{timeout:90000});
await p.evaluate(x2=>{S.tutDone=1;S.x2=x2;document.head.insertAdjacentHTML('beforeend','<style>#wkx,#nwx,#wl,#tut{display:none!important}</style>');show('camp');S.sel.w[2]=3;S.own.w.push(3);EGS.fight()},x2);
await p.waitForFunction(()=>B&&B.cine,null,{timeout:60000});
console.log(x2?'2x ':'1x ',await p.evaluate(()=>new Promise(r=>{let t0=0,back=0;const L=[];(function f(){const n=__rn();if(!t0&&!B.cine)t0=n;if(t0){L.push([n-t0,B.cz]);if(!back&&__spdGet()==2)back=n-t0;if(n-t0>3000){const a=L[0][1],e=L[L.length-1][1],h=k=>Math.round(L.find(q=>Math.abs(q[1]-a)>=Math.abs(e-a)*k)[0]);return r(JSON.stringify({from:+a.toFixed(2),to:+e.toFixed(2),half:h(.5),done:h(.97),speed2Back:Math.round(back)}))}}requestAnimationFrame(f)})()})));
// a normal boss: the entrance takes the same time
console.log('   normal boss entrance',await p.evaluate(x2=>new Promise(r=>{const b0=B;B.cine=0;B.pull=null;document.body.classList.remove('eg5');x2H=0;__spd(x2?2:1);const t=__rn();bossIntro(b0,300);(function f(){if(document.body.classList.contains('bossin'))return requestAnimationFrame(f);r(Math.round(__rn()-t)+' ms')})()}),x2));await p.close()}
await b.close();sv.close()})()
