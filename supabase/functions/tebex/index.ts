// Forged Vanguards: Tebex tells this function about payments. Runs in Supabase (Edge Functions), name "tebex", "Verify JWT" switched OFF
// (Tebex has no login: the signature below proves the message is real). One secret: TEBEX_WEBHOOK_SECRET.
// It only checks and passes on. What a payment is worth is decided in the database (pay_hook, anticheat.sql).
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });

// Tebex signs in two steps: SHA-256 of the raw body as hex, then HMAC-SHA256 of that text
async function sign(raw: Uint8Array, secret: string) {
  const h = hex(await crypto.subtle.digest("SHA-256", raw));
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, enc.encode(h)));
}
function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
// the key of the project itself, put here by Supabase
function key() {
  const old = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (old) return old;
  try { const j = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); return String(j.default || Object.values(j)[0] || ""); } catch { return ""; }
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ ok: false }, 405);
  const secret = (Deno.env.get("TEBEX_WEBHOOK_SECRET") || "").trim();
  if (!secret) return json({ error: "TEBEX_WEBHOOK_SECRET is missing" }, 500);
  const raw = new Uint8Array(await req.arrayBuffer());
  if (raw.length > 200000) return json({ error: "too big" }, 413);
  if (!same((req.headers.get("x-signature") || "").toLowerCase(), await sign(raw, secret))) return json({ error: "bad signature" }, 401);
  let m: any;
  try { m = JSON.parse(new TextDecoder().decode(raw)); } catch { return json({ error: "bad body" }, 400); }
  if (m.type === "validation.webhook") return json({ id: m.id });
  if (!/^payment\.(completed|refunded|dispute\.lost)$/.test(m.type)) return json({ ok: true, skipped: m.type });
  // only what the game needs: no names, emails or addresses are passed on or stored
  const s = m.subject || {};
  const items = (s.products || []).map((x: any) => ({ id: String(x.id), n: x.quantity ?? 1 }));
  const order = s.custom?.o ?? (s.products || []).map((x: any) => x.custom?.o).find(Boolean) ?? null;
  const p = { type: m.type, txn: s.transaction_id, status: s.status?.id ?? null, order, items,
    amount: s.price_paid?.amount ?? s.price?.amount ?? null, cur: s.price_paid?.currency ?? s.price?.currency ?? null, method: s.payment_method?.name ?? null };
  const k = key(), h: Record<string, string> = { apikey: k, "Content-Type": "application/json" };
  if (k.startsWith("eyJ")) h.Authorization = "Bearer " + k;
  const r = await fetch(Deno.env.get("SUPABASE_URL") + "/rest/v1/rpc/pay_hook", { method: "POST", headers: h, body: JSON.stringify({ p }) });
  const t = await r.text();
  if (!r.ok) { console.error("pay_hook", r.status, t); return json({ error: "try again" }, 500); } // Tebex sends it again later
  console.log("pay_hook", p.type, p.txn, t);
  return json({ ok: true });
});
