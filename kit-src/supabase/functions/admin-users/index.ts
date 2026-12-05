// Supabase Edge Function: admin-users
// Lets a management user add people, change a role, reset a password or remove someone.
// Deploy with "Verify JWT" ON. Uses the service role key that Supabase provides automatically.

import { createClient } from "npm:@supabase/supabase-js@2";

// ---- CHANGE THIS: must match LOGIN_DOMAIN used in public/index.html (no mail is ever sent to it) ----
const LOGIN_DOMAIN = "crew.yourcompany.com";
// ---- Must match the role list in schema.sql and the data-roles in index.html ----
const ROLES = ["field", "office", "estimator", "management"];

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const digits = (p: unknown) => {
  const d = String(p ?? "").replace(/\D/g, "").slice(-10);
  if (d.length !== 10) throw new Error("Cell number needs 10 digits.");
  return d;
};
const pw = (p: unknown) => {
  const s = String(p ?? "").trim();
  if (s.length < 6) throw new Error("Password must be at least 6 characters, like a 6-digit birthday.");
  return s;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false },
    });
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer /, "");
    const { data: { user }, error: uerr } = await admin.auth.getUser(token);
    if (uerr || !user) return json({ error: "Not signed in." }, 401);
    const { data: me } = await admin.from("profiles").select("role").eq("id", user.id).single();
    if (me?.role !== "management") return json({ error: "Management only." }, 403);

    const b = await req.json();
    if (b.action === "create") {
      if (!ROLES.includes(b.role)) return json({ error: "Pick a role." }, 400);
      const name = String(b.name ?? "").trim();
      if (!name) return json({ error: "Enter a name." }, 400);
      const d = digits(b.phone);
      const { data, error } = await admin.auth.admin.createUser({
        email: `${d}@${LOGIN_DOMAIN}`, password: pw(b.password), email_confirm: true,
      });
      if (error) return json({ error: error.message.includes("already") ? "That cell number is already on the list." : error.message }, 400);
      const { error: e2 } = await admin.from("profiles").insert({ id: data.user.id, name, phone: d, role: b.role, must_change_pw: false });
      if (e2) { await admin.auth.admin.deleteUser(data.user.id); return json({ error: e2.message }, 400); }
      return json({ ok: true });
    }
    if (b.action === "reset") {
      const { error } = await admin.auth.admin.updateUserById(b.id, { password: pw(b.password) });
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }
    if (b.action === "role") {
      if (!ROLES.includes(b.role)) return json({ error: "Pick a role." }, 400);
      if (b.id === user.id && b.role !== "management") return json({ error: "You can't take management away from yourself." }, 400);
      const { error } = await admin.from("profiles").update({ role: b.role }).eq("id", b.id);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }
    if (b.action === "remove") {
      if (b.id === user.id) return json({ error: "You can't remove yourself." }, 400);
      const { error } = await admin.auth.admin.deleteUser(b.id);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }
    return json({ error: "Unknown action." }, 400);
  } catch (e) {
    return json({ error: (e as Error).message }, 400);
  }
});
