import { scheduled } from "./mail.js";
const encoder = new TextEncoder();
const reply = (data, status = 200, headers = {}) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store", ...headers },
  });
const fail = (status) => reply({ ok: false }, status);
const cookie = (id, seconds) => ({
  "Set-Cookie":
    "av_inbox=" +
    id +
    "; Path=/api; Secure; HttpOnly; SameSite=Lax; Max-Age=" +
    seconds,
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
  if (
    raw.consent !== true ||
    typeof raw.intent !== "string" ||
    !Object.hasOwn(fields, raw.intent)
  )
    return;
  const body = {};
  for (const field of [
    "person",
    "email",
    "intent",
    "message",
    ...fields[raw.intent],
  ]) {
    const value = raw[field] ?? "";
    if (
      typeof value !== "string" ||
      value.length > limits[field] ||
      value.includes("\0") ||
      (field !== "message" && /[\r\n]/.test(value))
    )
      return;
    if (value.trim()) body[field] = value.trim();
    else if (!["budget", "timeline"].includes(field)) return;
  }
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.email))
    return JSON.stringify(body);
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
async function api(request, env, url) {
  if (!env.ADMIN_KEY || env.ADMIN_KEY.length < 32) return fail(503);
  const path = url.pathname,
    post = request.method === "POST";
  if (!post && request.method !== "GET") return fail(405);
  const origin = request.headers.get("Origin");
  if (origin && origin !== url.origin) return fail(403);
  if (
    post &&
    (request.headers.get("X-Portfolio") !== "1" ||
      request.headers.get("Content-Type")?.split(";")[0] !== "application/json")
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
    Array.from(new Uint8Array(await sign(text)), (v) =>
      v.toString(16).padStart(2, "0"),
    ).join("");
  if (post && (path === "/api/login" || path === "/api/enquiries")) {
    const login = path === "/api/login";
    const bucket = await digest(
      path + ":" + (request.headers.get("CF-Connecting-IP") || "local"),
    );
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
  const raw = post ? await parse(request) : {};
  if (!raw || typeof raw !== "object") return fail(400);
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
    const id = crypto.randomUUID() + crypto.randomUUID();
    await sql(
      "INSERT INTO sessions VALUES (?,?)",
      await digest("session:" + id),
      now + 28800,
    ).run();
    return reply({ ok: true }, 200, cookie(id, 28800));
  }
  if (post && path === "/api/enquiries") {
    const body = validate(raw);
    if (!body) return fail(400);
    const fp = await digest("body:" + body);
    const ref =
      "AV-" +
      crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase();
    // D1 executes both statements in one transaction, including concurrent retries.
    const [, found] = await env.DB.batch([
      sql(
        "INSERT INTO leads(ref,fingerprint,created,body) SELECT ?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM leads WHERE fingerprint=? AND created>=?)",
        ref,
        fp,
        now,
        body,
        fp,
        now - 600,
      ),
      sql(
        "SELECT ref FROM leads WHERE fingerprint=? ORDER BY created DESC LIMIT 1",
        fp,
      ),
    ]);
    return reply(found.results[0], 201);
  }
  if (path.startsWith("/api/private/")) {
    const id = request.headers
      .get("Cookie")
      ?.match(/(?:^|;\s*)av_inbox=([^;]+)/)?.[1];
    if (!id) return fail(401);
    const token = await digest("session:" + id);
    if (
      !(await sql(
        "SELECT 1 FROM sessions WHERE token=? AND expires>?",
        token,
        now,
      ).first())
    )
      return fail(401);
    if (post && path === "/api/private/logout") {
      await sql("DELETE FROM sessions WHERE token=?", token).run();
      return reply({ ok: true }, 200, cookie("", 0));
    }
    if (!post && path === "/api/private/leads") {
      const { results } = await env.DB.prepare(
        "SELECT ref,body,created,status,delivery FROM leads ORDER BY created DESC,rowid DESC",
      ).all();
      return reply({
        mail: !!(env.RESEND_API_KEY && env.MAIL_FROM && env.SITE_URL),
        leads: results.map((r) => ({ ...r, body: JSON.parse(r.body) })),
      });
    }
    if (post && path === "/api/private/status") {
      if (
        typeof raw.ref !== "string" ||
        !["New", "Contacted", "Closed"].includes(raw.status)
      )
        return fail(400);
      const result = await sql(
        "UPDATE leads SET status=? WHERE ref=?",
        raw.status,
        raw.ref,
      ).run();
      return result.meta.changes ? reply({ ok: true }) : fail(404);
    }
  }
  return fail(404);
}
export default {
  scheduled,
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === "analystvarun.com" && url.pathname === "/") {
      url.hostname = "www.analystvarun.com";
      url.protocol = "https:";
      return Response.redirect(url.href, 301);
    }
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    try {
      return await api(request, env, url);
    } catch {
      return fail(503);
    }
  },
};
