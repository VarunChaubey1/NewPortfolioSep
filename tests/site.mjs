import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
const base = "https://www.analystvarun.com";
const read = file => readFileSync("dist/" + file, "utf8");
const pages = new Map(readdirSync("dist").filter(f => f.endsWith(".html")).map(f =>
  [f === "index.html" ? "/" : "/" + f.slice(0,-5), read(f)]));
const sitemap = [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
const indexable = [], titles = new Set(), downloads = new Set();
const formRoutes = ["#hire", "#course", "#project-brief", "#enquiry"];
let links = 0;
for (const [route, html] of pages) {
  const here = base + route;
  const title = html.match(/<title>([^<]+)<\/title/i)?.[1].trim();
  assert.ok(title && !titles.has(title), "Missing or duplicate title on " + route);
  titles.add(title);
  assert.match(html, /rel="icon"/, route);
  if (!html.includes("noindex")) {
    indexable.push(here);
    assert.equal((html.match(/<h1\b/g)||[]).length, 1, route);
    assert.match(html, /<main\b/, route);
    assert.match(html, /name="description"/, route);
    const canonical = html.match(/<link[^>]+rel="canonical"[^>]*>/)?.[0];
    assert.equal(canonical?.match(/href="([^"]+)"/)?.[1], here, route);
    assert.match(html, /property="og:image"/, route);
    assert.match(html, /name="twitter:card"/, route);
    assert.match(html, /application\/ld\+json/, route);
  }
  for (const [,json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(json);
  for (const [,attr] of html.matchAll(/\s(?:aria-controls|aria-labelledby|aria-describedby|for)="([^"]+)"/g))
    for (const id of attr.split(/\s+/)) assert.ok(html.includes('id="'+id+'"'),route+" references "+id);
  for (const [,ref] of html.matchAll(/\s(?:href|src|data-worker)="([^"]+)"/g)) {
    const u = new URL(ref, here);
    assert.notEqual(u.protocol, "http:", ref);
    if (u.origin !== base) continue;
    links++;
    const target = pages.get(u.pathname);
    if (!target) {
      assert.ok(existsSync("dist"+u.pathname), route+" links to missing "+ref);
      if (/\.(pdf|tsv)$/.test(u.pathname)) downloads.add(u.pathname);
    } else if (u.hash) {
      if (u.pathname === "/" && formRoutes.includes(u.hash)) {
        assert.ok(read("enquiry.js").includes('"'+u.hash+'"'),ref);
      } else assert.ok(target.includes('id="'+u.hash.slice(1)+'"'), route+" links to missing "+ref);
    }
  }
}
assert.deepEqual(sitemap.sort(),indexable.sort());
assert.deepEqual([...downloads].sort(),["/Varun-Chaubey-Resume.pdf","/dax-cheatsheet.pdf","/power-bi-case-studies.pdf","/sales-template.tsv"]);
for (const path of downloads) {
  const data=readFileSync("dist"+path);
  if (path.endsWith(".pdf")) {
    assert.equal(data.subarray(0,5).toString(),"%PDF-",path);
    assert.ok(data.subarray(-1024).includes("%%EOF"),path);
  } else for (const row of data.toString().trim().split(/\r?\n/)) assert.equal(row.split("\t").length,6);
}
const home = pages.get("/");
const initial = [...home.matchAll(/(?:href|src|data-worker)="(\/static\/[^"]+\.(?:js|css))"/g)].map(m=>m[1]);
const bytes = [Buffer.from(home),...initial.map(path=>readFileSync("dist"+path))].reduce((n,b)=>n+gzipSync(b).length,0);
console.log("Checked",pages.size,"pages,",links,"internal references,",downloads.size,"downloads and",sitemap.length,"sitemap entries. Homepage HTML, CSS and JS gzip estimate:",bytes,"bytes.");
