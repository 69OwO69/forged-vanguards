// Forged Vanguards: payments with PayNow. A Supabase Edge Function called "pay", with "Verify JWT" switched OFF (PayNow has no login here, its messages are signed).
// One secret, typed in by the owner: PAYNOW_API_KEY. Everything else it finds out or makes by itself: the store, the products, the webhooks.
//  - the game:  {op:"buy", i:"p0"}   with the player's login -> an order in the database and a checkout at PayNow
//               {op:"setup"}         owner and test accounts: makes and updates all products and webhooks
//  - PayNow:    signed messages (order completed, refund, chargeback) -> pay_hook in the database, which hands things over once
// Prices and contents come from the database (eco_cfg "pay", which the database reads from the website), never from the player.
// PayNow's separate test environment (test cards, free refunds and chargebacks): secret PAYNOW_ENV = test, with an API key from there. Only test accounts can buy then
const SANDBOX = (Deno.env.get("PAYNOW_ENV") || "").trim().toLowerCase() === "test";
const API = SANDBOX ? "https://api.canary.pn-builds.xyz/v1" : "https://api.paynow.gg/v1", SB = Deno.env.get("SUPABASE_URL")!, ME = SB + "/functions/v1/pay", enc = new TextEncoder();
const EVS: Record<string, string> = { OnOrderCompleted: "ON_ORDER_COMPLETED", OnRefund: "ON_REFUND", OnChargeback: "ON_CHARGEBACK", OnChargebackClosed: "ON_CHARGEBACK_CLOSED" };
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const out = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json", ...CORS } });
class Say extends Error {} // a text the player may read

function envKey(plain: string, json: string) {
  const a = Deno.env.get(plain); if (a) return a;
  try { const j = JSON.parse(Deno.env.get(json) || "{}"); return String(j.default || Object.values(j)[0] || ""); } catch { return ""; }
}
async function rpc(fn: string, args: unknown, token?: string, apikey?: string) {
  const srv = envKey("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEYS"), k = token ? apikey || envKey("SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEYS") : srv;
  const h: Record<string, string> = { apikey: k, "Content-Type": "application/json" };
  if (token) h.Authorization = "Bearer " + token; else if (k.startsWith("eyJ")) h.Authorization = "Bearer " + k;
  const r = await fetch(SB + "/rest/v1/rpc/" + fn, { method: "POST", headers: h, body: JSON.stringify(args) }), t = await r.text();
  let j: any = null; try { j = t ? JSON.parse(t) : null; } catch { /* not json */ }
  if (!r.ok) { if (token && r.status === 401) throw new Say("Sign in again."); if (token && j?.code === "P0001") throw new Say(j.message); throw new Error(fn + " " + r.status + " " + t.slice(0, 300)); }
  return j;
}
const srv = (op: string, p: unknown = {}) => rpc("pay_srv", { p_op: op, p });
async function pn(method: string, path: string, body?: unknown) {
  const key = (Deno.env.get("PAYNOW_API_KEY") || "").trim(); if (!key) throw new Error("PAYNOW_API_KEY is missing");
  const r = await fetch(API + path, { method, headers: { Authorization: "APIKey " + key, Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(15000) });
  const t = await r.text(); if (!r.ok) throw new Error("PayNow " + method + " " + path.replace(/\d{6,}/g, "#") + " " + r.status + " " + t.slice(0, 400));
  return t ? JSON.parse(t) : null;
}
async function store() {
  const a = await pn("GET", "/stores"), s = Array.isArray(a) ? a[0] : null; if (!s) throw new Error("no store for this key");
  const id = String(s.id); if ((await srv("cfg")).sid !== id) await srv("store", { sid: id }); // a new store: forget the products, customers and webhooks of the old one
  return { id, live: !!s.live_mode && !SANDBOX };
}
// makes what is missing and corrects what changed. Safe to run as often as you like
async function setup(sid: string, only?: string) {
  const c = await srv("cfg"), items = c.pay?.i || {}, log: string[] = []; let have: any[] | null = null;
  for (const i of Object.keys(items)) {
    if (only && i !== only) continue;
    const x = items[i], p = c.prod[i]; if (p && p.price === x.c && p.name === x.n) continue;
    const body: any = { name: x.n, slug: "fv-" + i, description: x.d, price: x.c, allow_one_time_purchase: true, allow_subscription: false, is_gifting_disabled: true, metadata: { item: i },
      enabled_at: x.f ? new Date(x.f).toISOString() : null, enabled_until: x.u ? new Date(x.u + 36e5).toISOString() : null };
    let pid = p?.pid; if (!pid) { have = have || await pn("GET", `/stores/${sid}/products`); pid = have!.find((q: any) => q.slug === body.slug)?.id; }
    const r = await pn(pid ? "PATCH" : "POST", `/stores/${sid}/products` + (pid ? "/" + pid : ""), body);
    await srv("prod", { item: i, pid: String(r.id), price: x.c, name: x.n }); log.push((pid ? "updated " : "made ") + x.n);
  }
  const miss = Object.keys(EVS).filter((e) => c.hook[EVS[e]]?.url !== ME);
  if (miss.length || !only) { // the full set-up also looks whether the webhooks still exist at PayNow: without them payments would never arrive
    const old: any[] = await pn("GET", `/stores/${sid}/webhooks`);
    for (const e of Object.keys(EVS)) {
      const h = c.hook[EVS[e]], w = old.find((q) => q.url === ME && q.subscribed_to === e) || await pn("POST", `/stores/${sid}/webhooks`, { url: ME, subscribed_to: e, type: "JsonV1" });
      if (h?.url === ME && h.id === String(w.id) && h.secret === w.secret) continue;
      await srv("hook", { ev: EVS[e], id: String(w.id), url: ME, secret: w.secret }); log.push("webhook " + e);
    }
  }
  return log;
}
async function buy(i: string, back: string, token: string, apikey?: string) {
  const st = await rpc("pay_start", { p_i: i }, token, apikey), s = await store();
  // as long as the store is in PayNow's test mode, payments cost nothing: only test accounts may use it
  if (!s.live && !st.test) throw new Say("Coming soon");
  const c = await srv("cfg"), x = c.pay.i[i], p = c.prod[i];
  if (!p || p.price !== x.c || p.name !== x.n || Object.values(EVS).some((e) => c.hook[e]?.url !== ME)) await setup(s.id, i);
  const pid = p?.pid || (await srv("cfg")).prod[i].pid, o = await srv("order", { o: st.o });
  let cid = o.cid;
  if (!cid) { const u = await pn("POST", `/stores/${s.id}/customers`, { name: o.name, metadata: { player: o.uid } }); cid = String(u.id); await srv("cust", { uid: o.uid, cid }); }
  const u = /^https:\/\/[\w.-]+\/[\w./-]*$/.test(back) ? back : undefined;
  const k = await pn("POST", `/stores/${s.id}/checkouts`, { customer_id: cid, lines: [{ product_id: pid, quantity: 1 }], return_url: u, cancel_url: u, auto_redirect: !!u, metadata: { order: st.o } });
  await srv("chk", { o: st.o, chk: String(k.id), pid }); // before the player gets the page, so no message can come too early
  return { o: st.o, url: k.url, token: SANDBOX ? null : k.token }; // no token = the game opens the page itself (the pop-up only knows the real PayNow)
}
function same(a: string, b: string) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
async function signed(raw: string, ts: string, sig: string, secret: string) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const b = new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(ts + "." + raw))); return same(btoa(String.fromCharCode(...b)), sig);
}
async function hook(req: Request, sig: string) {
  const raw = await req.text(), ts = req.headers.get("paynow-timestamp") || ""; if (raw.length > 500000 || !ts) return out({ error: "bad request" }, 400);
  const c = await srv("cfg");
  let ok = false; for (const h of Object.values(c.hook) as any[]) ok = await signed(raw, ts, sig, h.secret) || ok;
  if (!ok) return out({ error: "bad signature" }, 401);
  const m = JSON.parse(raw), b = m.body || {}, ev = m.event_type;
  if (!Object.values(EVS).includes(ev)) return out({ ok: true });
  // only what the game needs. Names, emails and addresses stay at PayNow
  // an old message sent again does nothing: every event id (refund id for refunds) counts once
  const eid = ev === "ON_REFUND" && b.id ? "refund " + b.id : m.event_id ? "event " + m.event_id : "";
  const p = ev === "ON_ORDER_COMPLETED"
    ? { ev, eid, oid: String(b.id), chk: String(b.checkout_id), sub: b.subtotal_amount, total: b.total_amount, cur: b.currency, lines: (b.lines || []).map((l: any) => ({ pid: String(l.product_id), q: l.quantity })) }
    : { ev, eid, oid: String(b.order_id), amount: b.amount, st: ev === "ON_REFUND" ? b.status : undefined, cb: b.chargeback_status || "" };
  try { const r = await rpc("pay_hook", { p }); console.log(ev, p.oid, r); return out({ ok: true }); }
  catch (e) { await srv("fail", { ev, oid: p.oid, err: String(e) }).catch(() => {}); throw e; } // PayNow sends it again; until then it is listed in pay_problems
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return out({ ok: true, key: !!Deno.env.get("PAYNOW_API_KEY") });
  try {
    const sig = req.headers.get("paynow-signature"); if (sig) return await hook(req, sig);
    const token = (req.headers.get("authorization") || "").replace(/^Bearer /i, ""), ak = req.headers.get("apikey") || undefined, j = await req.json().catch(() => ({}));
    if (!token) throw new Say("Sign in first.");
    if (j.op === "buy") return out(await buy(String(j.i || ""), String(j.back || ""), token, ak));
    if (j.op === "setup") { if (await rpc("pay_admin", {}, token, ak) !== true) throw new Say("Not allowed"); const s = await store(); return out({ live: s.live, log: await setup(s.id) }); }
    return out({ msg: "Unknown" }, 400);
  } catch (e) {
    if (e instanceof Say) return out({ msg: e.message }, 400);
    console.error(String(e)); return out({ msg: "The payment page can't be reached. Try again." }, 500);
  }
});
