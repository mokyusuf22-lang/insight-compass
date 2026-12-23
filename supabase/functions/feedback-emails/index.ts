// Sends the product survey email, once per person, to people who finished Aura at least
// FEEDBACK_EMAIL_DELAY_HOURS ago (default 24), signed up with an email (not guests) and
// haven't answered the survey yet. Run it on a schedule (hourly is plenty).
//
// Secrets (supabase secrets set NAME=value):
//   RESEND_API_KEY           from resend.com (free tier: 3,000 emails a month). Required.
//   FEEDBACK_EMAIL_FROM      e.g. "Be:More <hello@bemorecoaching.com>". The domain must be verified in Resend.
//   CRON_SECRET              any long random string; the scheduler sends it as the x-cron-secret header.
//   APP_URL                  e.g. https://bemorecoaching.com (no trailing slash)
//   FEEDBACK_EMAIL_DELAY_HOURS  optional, default 24
//
// Call with ?dry=1 to see who would be emailed without sending anything.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

function email(name: string | null, link: string) {
  const hi = name ? `Hi ${name},` : "Hi,";
  const subject = "How was Be:More for you? (3–5 minute survey)";
  const text = `${hi}

Thanks for trying Be:More. We'd love to hear how it went.

Our short survey takes about 3–5 minutes and is anonymous. Your answers help us improve the platform, understand the impact of coaching and decide which features to build next.

Take the survey: ${link}

This is the only email we'll send you about it.

The Be:More team`;
  const html = `<!doctype html><html><body style="margin:0;background:#faf6f0;font-family:Lato,Helvetica,Arial,sans-serif;color:#1d1a17">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;padding:32px">
<tr><td style="font-family:Georgia,serif;font-size:28px;padding-bottom:20px">Be<span style="color:#d9541e">:</span>More</td></tr>
<tr><td style="font-size:16px;line-height:1.55">
<p style="margin:0 0 14px">${esc(hi)}</p>
<p style="margin:0 0 14px">Thanks for trying Be:More. We'd love to hear how it went.</p>
<p style="margin:0 0 22px">Our short survey takes about <strong>3–5 minutes</strong> and is anonymous. Your answers help us improve the platform, understand the impact of coaching and decide which features to build next.</p>
<p style="margin:0 0 26px"><a href="${esc(link)}" style="display:inline-block;background:#1d1a17;color:#ffffff;text-decoration:none;font-weight:bold;padding:14px 26px;border-radius:999px">Take the survey</a></p>
<p style="margin:0;color:#6b645c;font-size:14px">This is the only email we'll send you about it.<br>The Be:More team</p>
</td></tr></table></td></tr></table></body></html>`;
  return { subject, text, html };
}

serve(async (req) => {
  const secret = Deno.env.get("CRON_SECRET");
  if (!secret || req.headers.get("x-cron-secret") !== secret) return json({ error: "Unauthorized" }, 401);

  const resendKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("FEEDBACK_EMAIL_FROM");
  const appUrl = (Deno.env.get("APP_URL") ?? "").replace(/\/+$/, "");
  const dry = new URL(req.url).searchParams.get("dry") === "1";
  if (!dry && (!resendKey || !from || !appUrl)) {
    return json({ error: "RESEND_API_KEY, FEEDBACK_EMAIL_FROM and APP_URL must be set" }, 500);
  }

  const hours = Math.max(1, Number(Deno.env.get("FEEDBACK_EMAIL_DELAY_HOURS")) || 24);
  const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
    auth: { persistSession: false },
  });

  const { data: people, error } = await admin.rpc("feedback_email_candidates", { p_delay: `${hours} hours`, p_limit: 50 });
  if (error) {
    console.error("feedback_email_candidates failed:", error);
    return json({ error: "Couldn't load recipients" }, 500);
  }
  const list = (people ?? []) as { user_id: string; email: string; name: string | null }[];
  if (dry) return json({ dry: true, wouldEmail: list.length });

  let sent = 0;
  let failed = 0;
  for (const p of list) {
    // Mark first, so a crash mid-run can never send the same person a second email.
    const { error: markError } = await admin.from("feedback_status")
      .upsert({ user_id: p.user_id, email_sent_at: new Date().toISOString() }, { onConflict: "user_id" });
    if (markError) { console.error("mark failed:", markError); failed++; continue; }

    const { subject, text, html } = email(p.name, `${appUrl}/feedback?from=email`);
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [p.email], subject, text, html }),
    });
    if (res.ok) sent++;
    else { failed++; console.error(`resend ${res.status}:`, (await res.text()).slice(0, 200)); }
  }
  console.log(`feedback-emails: ${sent} sent, ${failed} failed`);
  return json({ sent, failed });
});
