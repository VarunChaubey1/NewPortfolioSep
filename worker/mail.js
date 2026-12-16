export async function scheduled(event, env) {
  const now = Math.floor(Date.now() / 1000);
  await env.DB.batch(
    ["sessions", "visits"].map((table) =>
      env.DB.prepare("DELETE FROM " + table + " WHERE expires<=?").bind(now),
    ),
  );
  if (!env.RESEND_API_KEY || !env.MAIL_FROM || !env.SITE_URL) return;
  const lead = await env.DB.prepare(
    "UPDATE leads SET due=? WHERE ref=(SELECT ref FROM leads WHERE delivery IN ('Queued','Retrying') AND due<=? ORDER BY created LIMIT 1) RETURNING ref,attempts",
  )
    .bind(now + 90, now)
    .first();
  if (!lead) return;
  const { ref, attempts } = lead;
  let delivery = attempts < 7 ? "Retrying" : "Failed";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(12000),
      headers: {
        Authorization: "Bearer " + env.RESEND_API_KEY,
        "Content-Type": "application/json",
        "Idempotency-Key": ref,
      },
      body: JSON.stringify({
        from: env.MAIL_FROM,
        to: [env.MAIL_TO],
        subject: "New portfolio enquiry " + ref,
        text: "Open your private inbox at " + env.SITE_URL + "/admin",
      }),
    });
    if (res.ok && (await res.json()).id) delivery = "Accepted";
  } catch {}
  await env.DB.prepare(
    "UPDATE leads SET delivery=?,attempts=attempts+1,due=? WHERE ref=?",
  )
    .bind(delivery, now + Math.min(3600, 60 * 2 ** attempts), ref)
    .run();
}
