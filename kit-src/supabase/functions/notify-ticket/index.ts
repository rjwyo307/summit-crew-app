// Supabase Edge Function: notify-ticket
// Emails the office when a tech sends a Flat rate ticket. The app calls it right after the ticket is saved
// (including tickets that waited on the tablet for signal). Deploy with "Verify JWT" ON.
// Secrets (Supabase > Edge Functions > Secrets):
//   RESEND_API_KEY  key from resend.com (the sending domain must be verified there)
//   OFFICE_EMAILS   comma-separated list, e.g. office@yourco.com,owner@yourco.com
//   NOTIFY_FROM     optional, default "Summit Crew App <tickets@seswyo.com>" (change for your domain)
// With no RESEND_API_KEY it does nothing, so the app works the same before email is set up.

import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const money = (v: number) => "$" + Number(v).toLocaleString("en-US", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const key = Deno.env.get("RESEND_API_KEY"), to = (Deno.env.get("OFFICE_EMAILS") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    const from = Deno.env.get("NOTIFY_FROM") || "Summit Crew App <tickets@seswyo.com>";
    if (!key || !to.length || !from) return json({ ok: false, reason: "email not set up" });
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer /, "");
    const { data: { user }, error: uerr } = await admin.auth.getUser(token);
    if (uerr || !user) return json({ error: "Not signed in." }, 401);
    const { client_ref } = await req.json();
    const { data: t } = await admin.from("flat_rate_tickets").select("*").eq("client_ref", String(client_ref ?? "")).eq("created_by", user.id).maybeSingle();
    if (!t) return json({ error: "Ticket not found." }, 404);

    const who = t.customer || "a customer";
    const subject = `New flat-rate ticket: ${t.job_number ? "Job #" + t.job_number + " · " : ""}${who} · ${money(Number(t.total))}`;
    const html = `<div style="font:16px/1.5 Arial,sans-serif;color:#111;max-width:600px">
<h2 style="margin:0 0 6px">${esc(t.tech_name || "The field")} sent a flat-rate ticket</h2>
<p style="margin:0 0 14px;color:#555">${t.job_number ? "Job #" + esc(t.job_number) + " · " : ""}${esc(who)}${t.address ? " · " + esc(t.address) : ""}</p>
<pre style="white-space:pre-wrap;font:15px/1.5 Arial,sans-serif;background:#f3f5f8;padding:14px;border-radius:8px">${esc(t.summary)}</pre>
<p style="font-size:22px;font-weight:bold;margin:14px 0">Total ${money(Number(t.total))} <span style="font-size:14px;color:#555;font-weight:normal">before tax</span></p>
<p style="color:#555">Open the crew app, Flat rate tab, to copy it for Jobber and mark it invoiced.</p></div>`;
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject, html, text: t.summary }),
    });
    if (!r.ok) return json({ ok: false, reason: await r.text() }, 502);
    return json({ ok: true });
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 500);
  }
});
