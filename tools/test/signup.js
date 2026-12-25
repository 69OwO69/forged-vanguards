// needs: python3 -m http.server 8123 (in the project folder)
// sign-up: the Discord name is optional. Nothing is sent to the real server, the calls are caught here.
const{chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--mute-audio','--host-resolver-rules=MAP game.test 127.0.0.1','--no-proxy-server']});for(const[w,h]of[[1280,720],[1920,1080],[844,390]])for(const[n,d]of(w==1280?[['empty',''],['good','@Some.Name'],['bad','not a name!']]:[['empty','']])){
const p=await(await b.newContext({viewport:{width:w,height:h}})).newPage();p.on('pageerror',e=>console.log('ERR',e.message));let sent=null;await p.route(/supabase\.co/,r=>{const u=r.request().url();if(/auth\/v1\/signup/.test(u))sent=r.request().postData();if(/name_ok/.test(u))return r.fulfill({status:200,contentType:'application/json',body:'true'});return r.fulfill({status:400,contentType:'application/json',body:'{"msg":"stopped by the test"}'})});
await p.goto('http://game.test:8123/index.html');await p.waitForFunction(()=>!document.getElementById('fvl')&&!document.getElementById('wl').classList.contains('hide'),null,{timeout:100000});await p.click('#wl_new');await p.waitForTimeout(300);

if(n=='empty')await p.screenshot({path:`/tmp/bgx/su${w}.png`});await p.fill('#wl_ru','TESTPILOT');await p.fill('#wl_rp','secret12');if(d)await p.fill('#wl_rq',d);await p.click('#wl_ro');await p.waitForTimeout(1200);
console.log(w,n,'| sent',sent?JSON.stringify(JSON.parse(sent).data):'nothing','|',await p.evaluate(()=>document.getElementById('wl_re').textContent));await p.close()}await b.close()})()
