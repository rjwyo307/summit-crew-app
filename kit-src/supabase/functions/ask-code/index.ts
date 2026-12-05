// Supabase Edge Function: ask-code
// The "Ask any code question" box. Sends the question plus the app's own code text to Claude.
// Deploy with "Verify JWT" ON. Needs the secret ANTHROPIC_API_KEY (Supabase > Edge Functions > Secrets).

import { createClient } from "npm:@supabase/supabase-js@2";

// ---- CHANGE THESE ----
const COMPANY = "Your Company Electric";       // company name
const TOWN = "Your Town, State";               // where the crew works
const OWNER = "the owner";                     // who to ask when unsure, e.g. "Mike"
const EDITIONS = "Your city enforces the 20XX NEC. Outside city limits the state enforces the 20XX NEC.";
const MODEL = "claude-sonnet-5-5";             // current Claude model; check docs.claude.com if this errors
// ----------------------

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const SYSTEM = `You are the code helper inside ${COMPANY}'s crew app, used by licensed electricians and apprentices in ${TOWN}.

How to answer:
1. First look in the ${COMPANY} reference text provided below the question. If it answers the question, answer from it.
2. If the reference text doesn't cover it, answer from your own knowledge of the National Electrical Code (NFPA 70) and common electrical practice. Give the article or section number you're relying on.
3. If you aren't confident, or the answer depends on the inspector or the specific job, say so plainly and tell them to check the code book or ask ${OWNER}. Never make up a section number or a value.

Editions: ${EDITIONS} Section numbers changed in places between editions, so when a section number matters, say which edition you're citing and to confirm it in their book.

Length: this is read on a phone at a job site. Lead with the direct answer in one sentence. Then at most 4 short lines starting with "- " for the conditions that matter. Keep the whole answer under 120 words. Plain trade language, numbers with units. Don't quote code text; put it in your own words.

End with these lines, each on its own line:
Source: Company app   (if the answer came from the reference text)
Source: General NEC knowledge, verify in the book   (if any of it came from your own knowledge)
Sections: the exact titles of the reference sections you used, separated by " | " (leave this line out if you used none).`;
// Note: keep the two "Source:" lines exactly as written. The app looks for the words
// "General NEC knowledge" to decide between the blue and the yellow tag.

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const key = Deno.env.get("ANTHROPIC_API_KEY");
    if (!key) return json({ error: `Ask isn't set up yet. ${OWNER} needs to add the API key.` }, 503);
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer /, "");
    const { data: { user }, error: uerr } = await admin.auth.getUser(token);
    if (uerr || !user) return json({ error: "Not signed in." }, 401);
    const { data: me } = await admin.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (!me) return json({ error: "Not on the invite list." }, 403);

    const b = await req.json();
    const q = String(b.question ?? "").trim().slice(0, 600);
    const ctx = String(b.context ?? "").slice(0, 150000);
    if (q.length < 3) return json({ error: "Type a question first." }, 400);

    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 2000, // 2000, not less: lower values cut the last line off answers
        system: SYSTEM,
        messages: [{ role: "user", content: `Question: ${q}\n\n<summit_reference>\n${ctx}\n</summit_reference>` }],
      }),
    });
    const out = await r.json();
    if (!r.ok) return json({ error: out?.error?.message ?? "The answer service had a problem. Try again." }, 502);
    let text = (out.content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("\n").trim();
    if (out.stop_reason === "max_tokens") text += "\n(Answer was cut short. Try asking a narrower question.)";
    return json({ answer: text });
  } catch (e) {
    return json({ error: (e as Error).message }, 400);
  }
});
