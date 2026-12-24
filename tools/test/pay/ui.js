const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const [w,h,ph] of [[1280,720],[1920,1080],[844,390,1]]){
 const c=await b.newContext(Object.assign({viewport:{width:w,height:h}},ph?{isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36'}:{}));
 const p=await c.newPage(),er=[];p.on('pageerror',e=>er.push(e.message));
 await p.route('**/cdn.paynow.gg/**',r=>r.fulfill({contentType:'text/javascript',body:'window.PayNow={checkout:{on(){},open(o){window.TO=o},close(){}}}'}));
 await p.goto('file:///home/claude/forged-vanguards/index.html');await p.waitForFunction(()=>!document.getElementById('fvl'),null,{timeout:90000});
 await p.evaluate(()=>{S.tutDone=1;document.head.insertAdjacentHTML('beforeend','<style>#wkx,#nwx,#wl,#tut,#vs{display:none!important}</style>');show('store')});await p.waitForTimeout(500);
 const all=await p.evaluate(async()=>{const o={},seen=[];const wait=t=>new Promise(r=>setTimeout(r,t));PAY.srv=async b=>(seen.push(b.i),{o:'O',url:'https://x',token:'T'});PAY.wait=()=>{};
  const go=async(on)=>{PAY.can=()=>on;for(let t=0;t<8;t++){SHT=t;store();const n=document.querySelectorAll('#store [data-pk],#store [data-xo]').length;for(let i=0;i<n;i++){const e=document.querySelectorAll('#store [data-pk],#store [data-xo]')[i];if(!e)continue;const k=e.dataset.pk||'x'+e.dataset.xo;if(o[on+k])continue;e.click();await wait(650);
    if(cfm.classList.contains('hide')){o[on+k]='no window';continue}if(on){const off0=cfy.classList.contains('off');pyc.click();await wait(60);const ct=cft.getBoundingClientRect(),lo=Math.max(...[...cft.children].map(x=>x.getBoundingClientRect().bottom));o[on+k]=[off0,cfy.classList.contains('off'),Math.round(lo-cfy.getBoundingClientRect().top)].join()}else o[on+k]=cfm.className||'plain';cfn.click()}}};
  await go(false);await go(true);return{o,seen}});
 console.log(w,h,JSON.stringify(all),er);
 await p.evaluate(()=>{for(let t=0;t<8;t++){SHT=t;store();if(document.querySelector('[data-xo="3"]'))break}document.querySelector('[data-xo="3"]').click()});await p.waitForTimeout(300);await p.click('#pyc');await p.waitForTimeout(300);await p.screenshot({path:`/tmp/pay-${w}.png`});
 await p.click('#cfy');await p.waitForTimeout(200);console.log('opened',await p.evaluate(()=>[JSON.stringify(window.TO),cfm.className,cfy.className]));await c.close()}
await b.close()})().catch(e=>{console.log(e.message);process.exit()})
