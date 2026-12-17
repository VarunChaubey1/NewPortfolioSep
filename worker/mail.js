import { visitorReceipt } from "./receipt.js";

export async function scheduled(event, env) {
  const now = Math.floor(Date.now() / 1000);
  await env.DB.batch(
    ["sessions", "visits"].map((table) =>
      env.DB.prepare("DELETE FROM " + table + " WHERE expires<=?").bind(now),
    ),
  );
  if (new Date(now * 1000).getUTCMinutes() === 0)
    await env.DB.prepare("DELETE FROM activity WHERE day < date('now','-30 days')").run();
  await deliver(env);
}

// With no target, cron picks the oldest due message per channel.
// Both paths acquire the same atomic 90-second lease before calling Resend.
export async function deliver(env, target = null) {
  const now = Math.floor(Date.now() / 1000);
  if (!env.RESEND_API_KEY || !env.MAIL_FROM || !env.SITE_URL) return;
  await Promise.all([notifyOwner(env, now, target), acknowledge(env, now, target)]);
}
async function notifyOwner(env, now, target) {
  const lead = await env.DB.prepare(
    target === null
      ? "UPDATE leads SET due=? WHERE ref=(SELECT ref FROM leads WHERE delivery IN ('Queued','Retrying') AND due<=? ORDER BY created LIMIT 1) RETURNING ref,attempts"
      : "UPDATE leads SET due=? WHERE ref=? AND delivery='Queued' AND due<=? RETURNING ref,attempts",
  )
    .bind(now + 90, ...(target === null ? [now] : [target, now]))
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
  await env.DB.prepare("UPDATE leads SET delivery=?,attempts=attempts+1,due=? WHERE ref=?")
    .bind(delivery, now + Math.min(3600, 60 * 2 ** attempts), ref)
    .run();
}

// Only enquiries submitted with delivery configured qualify for confirmation.
async function acknowledge(env, now, target) {
  const lead = await env.DB.prepare(
    target === null
      ? "UPDATE leads SET retry_at=? WHERE ref=(SELECT ref FROM leads WHERE acknowledgement IN ('Queued','Retrying') AND retry_at<=? ORDER BY created LIMIT 1) RETURNING ref,body,retries"
      : "UPDATE leads SET retry_at=? WHERE ref=? AND acknowledgement='Queued' AND retry_at<=? RETURNING ref,body,retries",
  )
    .bind(now + 90, ...(target === null ? [now] : [target, now]))
    .first();
  if (!lead) return;
  let state = lead.retries < 5 ? "Retrying" : "Failed";
  try {
    const email = JSON.parse(lead.body).email;
    if (!/^[^<>,;\s@]+@[^<>,;\s@]+$/.test(email)) throw Error();
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(12000),
      headers: {
        Authorization: "Bearer " + env.RESEND_API_KEY,
        "Content-Type": "application/json",
        "Idempotency-Key": "confirm-" + lead.ref,
      },
      body: JSON.stringify({
        from: env.MAIL_FROM,
        to: [email],
        ...visitorReceipt(lead.ref),
      }),
    });
    if (r.ok && (await r.json()).id) state = "Accepted";
  } catch {}
  await env.DB.prepare("UPDATE leads SET acknowledgement=?,retries=retries+1,retry_at=? WHERE ref=?")
    .bind(state, now + 60 * 2 ** lead.retries, lead.ref)
    .run();
}
