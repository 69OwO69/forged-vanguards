import {createHmac} from 'crypto';
let H,env={SUPABASE_URL:'https://sb.x',PAYNOW_API_KEY:'k',SUPABASE_SERVICE_ROLE_KEY:'eyJsrv',SUPABASE_ANON_KEY:'anon'};globalThis.Deno={env:{get:k=>env[k]},serve:f=>H=f};
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s}),DB={prod:{},hook:{},cust:{},chk:{}},PN={prod:[],hooks:[],n:0},log=[];let live=false,tester=true,ended=false;
const items={p0:{n:'500 Tokens',c:249,d:'d',g:{tk:500}},c0:{n:'Crate',c:3499,d:'d',g:{ss:5},u:1800529200000}};
globalThis.fetch=async(u,o={})=>{u=String(u);const b=o.body?JSON.parse(o.body):null,h=o.headers||{};
 if(u.startsWith('https://sb.x/rest/v1/rpc/')){const f=u.split('/').pop(),user=h.Authorization=='Bearer user';if(['pay_srv','pay_hook'].includes(f)&&user)throw'LEAK';
  if(f=='pay_start')return ended?J({code:'P0001',message:'This offer has ended'},400):J({o:'ord1',test:tester});if(f=='pay_admin')return J(tester);if(f=='pay_hook'){log.push('hook '+JSON.stringify(b.p));return J('given')}
  const p=b.p;switch(b.p_op){case'cfg':return J({pay:{i:items},sid:DB.sid,prod:DB.prod,hook:DB.hook});case'store':DB.sid=p.sid;return J({});case'fail':log.push('fail '+p.ev);return J({});case'prod':DB.prod[p.item]=p;return J({});case'hook':DB.hook[p.ev]=p;return J({});case'order':return J({uid:'u1',name:'ANJU_DEV',cid:DB.cust.u1});case'cust':DB.cust[p.uid]=p.cid;return J({});case'chk':DB.chk[p.o]=p.chk;return J({})}}
 if(h.Authorization!='APIKey k')return J({m:'x'},401);const P=u.replace('https://api.paynow.gg/v1','');log.push((o.method||'GET')+' '+P+(b?' '+JSON.stringify(b).slice(0,330):''));
 if(P=='/stores')return J([{id:'777',live_mode:live}]);if(P.endsWith('/products')&&o.method=='GET')return J(PN.prod);if(P.includes('/products')){if(o.method=='POST'){const q={...b,id:'9'+PN.prod.length};PN.prod.push(q);return J(q)}return J({id:P.split('/').pop()})}
 if(P.endsWith('/webhooks')){if(o.method=='GET')return J(PN.hooks);const w={...b,id:'w'+PN.hooks.length,secret:'sec'+PN.hooks.length};PN.hooks.push(w);return J(w)}
 if(P.endsWith('/customers'))return J({id:'55'});if(P.endsWith('/checkouts'))return J({id:'chk'+(++PN.n),token:'tok',url:'https://checkout.paynow.gg/x'});return J({},404)};
await import(process.argv[2]);const C=console.log;console.error=(...a)=>C('  [server log]',...a);console.log=(...a)=>0;
const go=async(b,h={authorization:'Bearer user',apikey:'pub'})=>{const r=await H(new Request('http://f',{method:'POST',body:typeof b=='string'?b:JSON.stringify(b),headers:h}));return r.status+' '+(await r.text()).slice(0,300)};
C('setup',await go({op:'setup'}));C('setup again',await go({op:'setup'}));C(log.splice(0).join('\n'));
C('buy',await go({op:'buy',i:'p0',back:'https://forged-vanguards.overtoxicsnake.workers.dev/'}));C(log.splice(0).join('\n'));
items.p0.c=299;C('price changed, buy',await go({op:'buy',i:'p0',back:'javascript:1'}));C(log.splice(0).join('\n'));
tester=false;C('stranger in test mode',await go({op:'buy',i:'p0'}));C('stranger setup',await go({op:'setup'}));live=true;C('stranger live',await go({op:'buy',i:'p0'}));ended=true;C('ended',await go({op:'buy',i:'c0'}));C('no login',await go({op:'buy',i:'p0'},{}));log.length=0;
const msg=JSON.stringify({event_type:'ON_ORDER_COMPLETED',event_id:'1',body:{id:'o1',checkout_id:'chk1',subtotal_amount:249,total_amount:249,currency:'usd',billing_email:'a@b.c',billing_name:'N',lines:[{product_id:'90',quantity:1}]}}),sg=(s,t='123')=>createHmac('sha256',s).update(t+'.'+msg).digest('base64');
C('paid',await go(msg,{'paynow-signature':sg('sec0'),'paynow-timestamp':'123'}),log.splice(0));C('fake',await go(msg,{'paynow-signature':sg('nope'),'paynow-timestamp':'123'}),'moved time',await go(msg,{'paynow-signature':sg('sec0'),'paynow-timestamp':'124'}),log.splice(0));
delete env.PAYNOW_API_KEY;ended=false;C('no key',await go({op:'buy',i:'p0'}));
