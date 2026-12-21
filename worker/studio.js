const pages = ["home", "recruiter", "marketing-analytics", "reporting-automation", "training", "projects", "semantic-modeling", "bi-lab", "library", "atm-analytics", "election-analysis", "restaurant-analytics", "education-recruitment", "absolute-barbecues", "bi-performance", "crm-automation", "power-bi-services", "excel-to-power-bi", "woocommerce-power-bi", "power-bi-dashboard-examples", "bi-platform-comparison"];
const actions = [
  "review", "failed", "case", "training",
  "halfway", "viewer", "download", "preview",
  "view",
  "time",
  "resume",
  "recruiter",
  "linkedin",
  "github",
  "whatsapp",
  "call",
  "enquiry",
  "atm",
  "election",
  "food",
  "education",
  "barbecues",
  "spotify",
  "ola",
  "email",
  "dax",
];
const sources = ["Direct", "Internal", "Google", "LinkedIn", "GitHub", "Bing", "Other"];
const nice = (arr, key) => (arr.includes(key) ? key : "Other");
export async function record(request, raw, sql, digest, reply, fail) {
  if (!actions.includes(raw.action)) return fail(400);
  if (
    request.headers.get("DNT") === "1" ||
    request.headers.get("Sec-GPC") === "1" ||
    /crawler|spider|bot\b|headless/i.test(request.headers.get("user-agent") || "")
  )
    return reply({ ok: true });
  const day = new Date().toISOString().slice(0, 10);
  const device = nice(["Mobile", "Desktop", "Tablet"], raw.device);
  // Only a daily keyed estimate. No raw IP, user agent, visitor cookie or enquiry linkage.
  const visitor = (
    await digest("traffic:" + day + ":" + (request.headers.get("cf-connecting-ip") || "local") + ":" + device)
  ).slice(0, 24);
  const seconds =
    raw.action === "time" ? Math.min(1800, Math.max(0, Math.floor(Number(raw.seconds) || 0))) : 0;
  const country = request.cf?.country || "XX";
  await sql(
    "INSERT INTO activity VALUES(?,?,?,?,?,?,?)",
    day,
    visitor,
    raw.action === "view" && pages.includes(raw.page) ? "view:" + raw.page : raw.action,
    nice(sources, raw.source),
    country,
    device,
    seconds,
  ).run();
  return reply({ ok: true });
}
export async function stats(db, days) {
  const start = new Date(Date.now() - (days - 1) * 86400000).toISOString().slice(0, 10);
  // Keep legacy views in the totals without guessing their page.
  const view = "(action='view' OR action LIKE 'view:%')";
  const queries = ["day", "source", "country", "device", "action", "page"].map((col) =>
    db
      .prepare(
        "SELECT " +
          (col === "page" ? "CASE WHEN action='view' THEN 'unknown' ELSE substr(action,6) END" :
            col === "action" ? "CASE WHEN " + view + " THEN 'view' ELSE action END" : col) +
          " AS label, count(*) AS n,count(distinct visitor) AS visitors,sum(seconds) AS seconds FROM activity WHERE day>=? " +
          (col === "action" ? "" : "AND " + view + " ") +
          "GROUP BY label ORDER BY n DESC",
      )
      .bind(start),
  );
  queries.push(db.prepare("SELECT count(*) AS n FROM leads WHERE created >= unixepoch(?)").bind(start));
  const rows = await db.batch(queries);
  return Object.fromEntries(
    ["days", "sources", "countries", "devices", "actions", "pages", "enquiries"].map((k, i) => [k, rows[i].results]),
  );
}
export async function content(db) {
  return Object.fromEntries(
    (await db.prepare("SELECT field,value FROM content").all()).results.map((r) => [r.field, r.value]),
  );
}
export async function home(request, env) {
  const clean = new Request(request);
  clean.headers.delete("If-None-Match");
  clean.headers.delete("If-Modified-Since");
  const asset = await env.ASSETS.fetch(clean);
  if (request.method !== "GET" || asset.status !== 200) return asset;
  let values;
  try {
    values = await content(env.DB);
  } catch {
    return asset;
  }
  if (!Object.keys(values).length) return asset;
  const rewriter = new HTMLRewriter().on("#endorsement", {
    element(el) {
      if (values.testimonial === "") el.remove();
    },
  }).on("[data-edit]", {
    element(el) {
      const field = el.getAttribute("data-edit");
      if (values[field]) {
        el.removeAttribute("hidden");
        el.setInnerContent(values[field]);
      }
    },
  });
  const response = new Response(asset.body, asset);
  for (const h of ["etag", "last-modified", "content-length"]) response.headers.delete(h);
  response.headers.set("Cache-Control", "no-store");
  return rewriter.transform(response);
}
export async function resume(request, env) {
  let row;
  try {
    row = await env.DB.prepare("SELECT data FROM documents WHERE name='public-resume-v2'").first();
  } catch {
    return env.ASSETS.fetch(request);
  }
  if (!row) return env.ASSETS.fetch(request);
  return new Response(request.method === "HEAD" ? null : new Uint8Array(row.data), {
    headers: {
      "Content-Type": "application/pdf",
      "Cache-Control": "no-store",
      "Content-Disposition": 'attachment; filename="Varun-Chaubey-Resume.pdf"',
      "X-Content-Type-Options": "nosniff",
    },
  });
}
export async function upload(request, env, reply, fail) {
  const length = Number(request.headers.get("Content-Length"));
  if (!length || length > 1500000) return fail(413);
  const pdf = await request.arrayBuffer();
  const text = new TextDecoder("latin1").decode(pdf);
  if (
    !text.startsWith("%PDF-") ||
    !text.slice(-1024).includes("%%EOF") ||
    /\/(JavaScript|JS|Launch|EmbeddedFile|Encrypt)\b/i.test(text)
  )
    return fail(400);
  await env.DB.prepare("INSERT OR REPLACE INTO documents(name,data) VALUES('public-resume-v2',?)").bind(pdf).run();
  return reply({ ok: true });
}
