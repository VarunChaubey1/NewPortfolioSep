import { verifyEnquiry, localDevelopment } from "./turnstile.js";
import { record, stats, content, home, resume, upload } from "./studio.js";
import { scheduled, deliver } from "./mail.js";
const encoder = new TextEncoder();
const reply = (data, status = 200, headers = {}) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex", ...headers },
  });
const fail = (status) => reply({ ok: false }, status);
const cookie = (id, seconds) => ({
  "Set-Cookie": "av_inbox=" + id + "; Path=/api; Secure; HttpOnly; SameSite=Lax; Max-Age=" + seconds,
});
const limits = {
  person: 70,
  email: 120,
  message: 800,
  intent: 10,
  company: 90,
  role: 90,
  work: 40,
  service: 80,
  timeline: 60,
  budget: 50,
  topic: 80,
};
const fields = {
  hire: ["company", "role", "work"],
  client: ["service", "timeline", "budget"],
  general: ["topic"],
};
function validate(raw) {
  if (raw.consent !== true || typeof raw.intent !== "string" || !Object.hasOwn(fields, raw.intent)) return;
  const body = {};
  for (const field of ["person", "email", "intent", "message", ...fields[raw.intent]]) {
    const value = raw[field] ?? "";
    if (
      typeof value !== "string" ||
      value.length > limits[field] ||
      value.includes("\0") ||
      (field !== "message" && /[\r\n]/.test(value))
    )
      return;
    if (value.trim()) body[field] = value.trim();
    else if (!["budget", "timeline", "company"].includes(field)) return;
  }
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.email)) return JSON.stringify(body);
}
async function parse(request) {
  const reader = request.body?.getReader();
  if (!reader) return;
  let chunks = [],
    size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 16384) {
      void reader.cancel();
      return;
    }
    chunks.push(value);
  }
  return new Response(new Blob(chunks)).json().catch(() => null);
}
async function api(request, env, url, ctx) {
  if (!env.ADMIN_KEY || env.ADMIN_KEY.length < 32) return fail(503);
  const path = url.pathname,
    post = request.method === "POST";
  if (!post && request.method !== "GET") return fail(405);
  if (!post && path === "/api/enquiry-check") {
    if (localDevelopment(env, url.hostname)) return reply({ sitekey: null });
    if (!env.TURNSTILE_SITE_KEY || !env.TURNSTILE_SECRET_KEY) return fail(503);
    return reply({ sitekey: env.TURNSTILE_SITE_KEY });
  }
  const pdf = post && path === "/api/private/resume";
  const origin = request.headers.get("Origin");
  if (origin && origin !== url.origin) return fail(403);
  if (
    post &&
    (request.headers.get("X-Portfolio") !== "1" ||
      request.headers.get("Content-Type")?.split(";")[0] !== (pdf ? "application/pdf" : "application/json"))
  )
    return fail(403);
  const now = Math.floor(Date.now() / 1000);
  const sql = (query, ...args) => env.DB.prepare(query).bind(...args);
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(env.ADMIN_KEY),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
  const sign = (text) => crypto.subtle.sign("HMAC", key, encoder.encode(text));
  const digest = async (text) =>
    Array.from(new Uint8Array(await sign(text)), (v) => v.toString(16).padStart(2, "0")).join("");
  if (post && (path === "/api/login" || path === "/api/enquiries")) {
    const login = path === "/api/login";
    const bucket = await digest(path + ":" + (request.headers.get("CF-Connecting-IP") || "local"));
    const row = await sql(
      `INSERT INTO visits VALUES (?,?,1) ON CONFLICT(bucket) DO UPDATE SET
 hits=CASE WHEN expires<=? THEN 1 ELSE hits+1 END,
 expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING hits`,
      bucket,
      now + (login ? 300 : 600),
      now,
      now,
    ).first();
    if (row.hits > (login ? 12 : 20)) return fail(429);
  }
  const raw = post && !pdf ? await parse(request) : {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fail(400);
  if (post && path === "/api/activity") return record(request, raw, sql, digest, reply, fail);
  if (post && path === "/api/login") {
    if (
      typeof raw.key !== "string" ||
      !(await crypto.subtle.verify(
        "HMAC",
        key,
        await sign("login:" + env.ADMIN_KEY),
        encoder.encode("login:" + raw.key),
      ))
    )
      return fail(401);
    const id = now + "." + crypto.randomUUID() + crypto.randomUUID();
    await sql("INSERT INTO sessions VALUES (?,?)", await digest("session:" + id), now + 1800).run();
    return reply({ ok: true }, 200, cookie(id, 28800));
  }
  if (post && path === "/api/enquiries") {
    const body = validate(raw);
    if (!body) return fail(400);
    const check = await verifyEnquiry(env, raw.turnstile, url.hostname);
    if (check !== 200) return fail(check);
    const fp = await digest("body:" + body);
    const ref = "AV-" + crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase();
    // D1 executes both statements in one transaction, including concurrent retries.
    const [, found] = await env.DB.batch([
      sql(
        "INSERT INTO leads(ref,fingerprint,created,body,acknowledgement) SELECT ?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM leads WHERE fingerprint=? AND created>=?)",
        ref,
        fp,
        now,
        body,
        env.MAIL_FROM && env.RESEND_API_KEY && env.SITE_URL ? "Queued" : "Off",
        fp,
        now - 600,
      ),
      sql("SELECT ref FROM leads WHERE fingerprint=? ORDER BY created DESC LIMIT 1", fp),
    ]);
    // Only the request that inserted the row starts delivery. Cron recovers interrupted work.
    if (found.results[0].ref === ref) ctx.waitUntil(deliver(env, ref));
    return reply(found.results[0], 201);
  }
  if (path.startsWith("/api/private/")) {
    const id = request.headers.get("Cookie")?.match(/(?:^|;\s*)av_inbox=([^;]+)/)?.[1];
    // The keyed digest binds the creation time to this session. Cap idle extensions at eight hours.
    if (!id || !/^\d{10}\.[a-f0-9-]{72}$/.test(id)) return fail(401);
    const deadline = Number(id.slice(0, 10)) + 28800;
    if (deadline <= now) return fail(401);
    const token = await digest("session:" + id);
    const session = await sql("SELECT expires FROM sessions WHERE token=? AND expires>?", token, now).first();
    if (!session) return fail(401);
    if (path !== "/api/private/logout" && session.expires < Math.min(deadline, now + 1800)) {
      await sql("UPDATE sessions SET expires=max(expires,?) WHERE token=? AND expires>?",
        Math.min(deadline, now + 1800), token, now).run();
    }
    if (pdf) return upload(request, env, reply, fail);
    if (!post && path === "/api/private/stats")
      return reply(await stats(env.DB, url.searchParams.get("days") === "7" ? 7 : 30));
    if (post && path === "/api/private/followup") {
      if (
        typeof raw.ref !== "string" ||
        typeof raw.date !== "string" ||
        (raw.date &&
          (!/^\d{4}-\d{2}-\d{2}$/.test(raw.date) ||
            !Number.isFinite(Date.parse(raw.date)) ||
            new Date(raw.date).toISOString().slice(0, 10) !== raw.date))
      )
        return fail(400);
      const result = await sql("UPDATE leads SET followup=? WHERE ref=?", raw.date, raw.ref).run();
      return result.meta.changes ? reply({ ok: true }) : fail(404);
    }
    if (post && path === "/api/private/content") {
      if (
        typeof raw.field !== "string" ||
        !/^(availability|joining|testimonial|client2|role[0-3]|quote[0-8])$/.test(
          raw.field,
        ) ||
        typeof raw.value !== "string" ||
        raw.value.length > (raw.field === "availability" ? 45 : raw.field.startsWith("client") ? 650 : 360)
      )
        return fail(400);
      if (raw.value.trim() || raw.field === "testimonial")
        await sql("INSERT OR REPLACE INTO content VALUES(?,?)", raw.field, raw.value.trim()).run();
      else await sql("DELETE FROM content WHERE field=?", raw.field).run();
      return reply({ ok: true });
    }
    if (post && path === "/api/private/logout") {
      await sql("DELETE FROM sessions WHERE token=?", token).run();
      return reply({ ok: true }, 200, cookie("", 0));
    }
    if (!post && path === "/api/private/leads") {
      const { results } = await env.DB.prepare(
        "SELECT ref,body,created,status,delivery,followup,acknowledgement FROM leads ORDER BY created DESC,rowid DESC",
      ).all();
      return reply({
        content: await content(env.DB),
        mail: !!(env.RESEND_API_KEY && env.MAIL_FROM && env.SITE_URL),
        leads: results.map((r) => ({ ...r, body: JSON.parse(r.body) })),
      });
    }
    if (post && path === "/api/private/status") {
      if (typeof raw.ref !== "string" || !["New", "Contacted", "Closed"].includes(raw.status))
        return fail(400);
      const result = await sql("UPDATE leads SET status=? WHERE ref=?", raw.status, raw.ref).run();
      return result.meta.changes ? reply({ ok: true }) : fail(404);
    }
  }
  return fail(404);
}
export default {
  scheduled,
  async fetch(request, env, ctx) {
    const response = await route(request, env, ctx);
    const result = new Response(response.body, response);
    result.headers.set("Strict-Transport-Security", "max-age=31536000");
    result.headers.set("X-Content-Type-Options", "nosniff");
    result.headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
    return result;
  },
};

async function route(request, env, ctx) {
  const url = new URL(request.url);
  if (url.hostname === "analystvarun.com" && url.pathname === "/") {
    url.hostname = "www.analystvarun.com";
    url.protocol = "https:";
    return Response.redirect(url.href, 301);
  }
  if (url.pathname === "/") return home(request, env);
  if (url.pathname === "/Varun-Chaubey-Resume.pdf") return resume(request, env);
  if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
  try {
    return await api(request, env, url, ctx);
  } catch {
    return fail(503);
  }
}
