import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
const origin = "http://localhost:8787";
const headers = { "Content-Type": "application/json", "X-Portfolio": "1" };
const post = (path, data, extra = {}) => fetch(origin + "/api/" + path, {
  method: "POST", headers: {...headers, ...extra}, body: JSON.stringify(data),
});
// Only explicitly selected public reports. Keep embeds click-to-load.
const reports = [
  "d543d5595c84720c806aa6e32bfe181b57ca56a0566c9c0f72820b5b31463a20", // education
  "3bfd71d5ff95a5ddbfed2523da1f1013a1dd4e96ae6076b56254054c579906d1", // atm
  "75f75aeccbf62c0f62e8ceeb8abaeceb105959f660dd5f9c1cea0be2caaffc6e", // spotify
  "851879a674794d51b9f0af33514b25655a4cc3760e8094271ac43c1359cf114e", // barbeque
  "bca2cc02eff310584a4b7222893f19131bbae492790baa7e7fdbb782457723bd", // ola
  "814a505e365d36e7b32d0e1b105d3572bd4c77429a6aba89480f349f57f98293", // zomato
];
const files = readdirSync("dist");
const pages = files.filter(f => f.endsWith(".html"));
for (const file of pages) {
  const html = readFileSync("dist/" + file, "utf8");
  const links = [...html.matchAll(/<a [^>]*href="(https:\/\/app\.powerbi\.com\/view\?r=[^"]+)"[^>]*>/g)];
  const expected = file === "projects.html"
    ? reports.flatMap(hash => [hash,hash])
    : ({"atm-analytics.html":[reports[1]],"restaurant-analytics.html":[reports[5]],"education-recruitment.html":[reports[0]]}[file] || []);
  assert.deepEqual(links.map(([,href])=>createHash("sha256").update(href.replaceAll("&amp;","&")).digest("hex")),expected,file);
  assert.equal((html.match(/app\.powerbi\.com/gi)||[]).length,links.length,file);
  for(const [tag] of links) assert.match(tag,/target="_blank" rel="noopener noreferrer"/);
  assert.doesNotMatch(html, /<iframe|channelplay|absolute barbecues|\sonerror=/i, file);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(ids.length, new Set(ids).size, file);
  for (const [,json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))
    JSON.parse(json);
  if (file === "404.html") continue;
  const route = file === "index.html" ? "/" : "/" + file.slice(0, -5);
  const res = await fetch(origin + route, { redirect: "manual" });
  assert.equal(res.status, 200, route);
  assert.match(res.headers.get("content-security-policy"), /frame-ancestors 'none'/);
  if (links.length) assert.match(res.headers.get("content-security-policy"), /frame-src [^;]*https:\/\/app\.powerbi\.com;/);
  assert.match(res.headers.get("strict-transport-security"), /max-age=31536000/);
  assert.match(res.headers.get("cross-origin-opener-policy"), /same-origin/);
  await res.body.cancel();
}
for (const route of ["/absolute-barbecues","/election-analysis"]) {
  const r = await fetch(origin + route,{redirect:"manual"});
  assert.equal(r.status, 302);
  assert.equal(new URL(r.headers.get("location"), origin).pathname, "/projects");
}
assert.doesNotMatch(readFileSync("dist/bi-lab.html","utf8"),/ga\.js|measure\.js/);
assert.doesNotMatch(readFileSync("dist/lab.js","utf8"),/fetch\(|sendBeacon|localStorage/);
const sample = {intent:"hire",person:"Recruiter",role:"BI Developer",work:"Remote",
  message:"Local test",email:"test@example.org",consent:true};
assert.equal((await post("enquiries", sample)).status,201);
assert.equal((await post("enquiries", sample, {Origin:"https://example.org"})).status,403);
assert.equal((await post("enquiries", {...sample, role:""})).status,400);
const login = await post("login",{key:process.env.ADMIN_KEY});
assert.equal(login.status,200);
const Cookie = login.headers.get("set-cookie").split(";")[0];
assert.equal((await post("private/content",{field:"client0",value:"old"},{Cookie})).status,400);
assert.equal((await post("private/logout",{},{Cookie})).status,200);
console.log("Portfolio, headers, redirects and enquiry checks passed for",pages.length,"pages.");

const home = readFileSync("dist/index.html","utf8");
const worker = home.match(/data-worker="(\/static\/scene-[a-f0-9]+\.js)"/);
assert.ok(worker && readFileSync("dist" + worker[1]).length, "3D worker missing");
assert.match(home, /href="#work">Projects</);
const gallery = html => [...html.matchAll(/<article data-kind="(demo|case)" data-viz="([^"]+)">\s*<a data-case href="([^"]+)"/g)].map(m=>m.slice(1));
const projects = readFileSync("dist/projects.html","utf8");
const entries = gallery(projects);
const featured = [...home.matchAll(/href="\/projects#(report-[a-z]+)"/g)].map(m=>m[1]);
assert.deepEqual(featured, ["report-education","report-atm","report-spotify","report-barbeque","report-ola","report-zomato"]);
for (const html of [home,projects]) {
  assert.match(html,/aria-roledescription="carousel"/);
  assert.match(html,/src="\/(static\/)?report-slider(-[a-f0-9]+)?\.js"/);
}
for (const id of featured) assert.ok(projects.includes('id="'+id+'"'),id);
assert.equal((projects.match(/data-kind="live" id="report-/g)||[]).length, reports.length);
assert.equal(new Set(entries.map(([,viz])=>viz)).size,6);
assert.equal(entries.filter(([type])=>type==="demo").length,3);
for (const [,,url] of entries) assert.ok(pages.includes(url.slice(1)+".html"), url);
assert.doesNotMatch(readFileSync("dist/gallery.js","utf8"),/fetch\(|sendBeacon|srcdoc/);
console.log("Gallery links, six public reports, sample charts and 3D assets passed.");
