// Keep public/ usable for local development. Only dist/ is deployed.
import { cp, mkdir, readdir, readFile, writeFile, rm } from "node:fs/promises";
import { createHash } from "node:crypto";
import { build, transform } from "esbuild";
import sharp from "sharp";

const output = new URL("./dist/", import.meta.url);
await rm(output, { force: true, recursive: true });
await cp(new URL("./public/", import.meta.url), output, { recursive: true });
await mkdir(new URL("static/", output));
const read = name => readFile(new URL(name, output), "utf8");
async function asset(name, ext, bytes) {
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
  const file = "static/" + name + "-" + hash + "." + ext;
  await writeFile(new URL(file, output), bytes);
  return "/" + file;
}

let html = await read("index.html");
const styles = [...html.matchAll(/<link rel="stylesheet" href="\/?([^"?]+)(?:\?[^"]*)?"\s*\/?>/g)];
const css = (await Promise.all(styles.map(match => read(match[1])))).join("\n")
  .replaceAll("url(fonts/", "url(/fonts/");
const minified = await transform(css, { loader: "css", minify: true, target: "es2020" });
const sheet = await asset("home", "css", minified.code);
for (const [i, match] of styles.entries())
  html = html.replace(match[0], i === 0 ? '<link rel="stylesheet" href="' + sheet + '">' : "");

// Retain the original script execution order and isolate the form and analytics.
const scripts = [...html.matchAll(/<script[^>]* src="\/?([^"?]+\.js)(?:\?[^"]*)?"[^>]*><\/script>/g)];
const group = scripts.filter(m => ["portfolio.js","scene.js","gallery.js","analytics.js","report.js","cinema.js","recruiter.js"].includes(m[1]));
const options = { write: false, bundle: true, minify: true, target: "es2020", format: "iife" };
const worker = await build({ ...options, entryPoints: ["public/scene-worker.js"] });
const workerPath = await asset("scene", "js", worker.outputFiles[0].contents);
html = html.replace('data-worker="/scene-worker.js"', 'data-worker="' + workerPath + '"');
// Reuse the six public links from the gallery. Never load an embed until requested.
const gallery = await read("projects.html");
const reports = Object.fromEntries([...gallery.matchAll(/data-kind="live" id="(report-[a-z]+)">\s*<a class="power-cover" href="([^"]+)"/g)]
  .map(([,id,link]) => {
    const url = new URL(link.replaceAll("&amp;","&"));
    if(url.origin !== "https://app.powerbi.com" || url.pathname !== "/view" || !url.searchParams.get("r"))
      throw Error("Invalid report link for "+id);
    return [id,url.href];
  }));
for(const [,id] of html.matchAll(/href="\/projects#(report-[a-z]+)"/g)) {
  if (!reports[id]) throw Error("Missing gallery report: "+id);
}
for (const match of scripts) {
  const [tag, name] = match;
  if (group.includes(match) && match !== group[0]) {
    html = html.replace(tag, "");
    continue;
  }
  const entries = match === group[0] ? group.map(m => m[1]) : [name];
  const contents = entries.map(file => 'import "./public/' + file + '";').join("\n");
  const result = await build({ ...options, define: name==="showcase.js" ? {PUBLIC_REPORTS:JSON.stringify(reports)} : {}, stdin: { contents, resolveDir: process.cwd() } });
  const file = await asset(name.slice(0,-3), "js", result.outputFiles[0].contents);
  html = html.replace(tag, tag.replace(/src="[^"]+"/, 'src="' + file + '"'));
}

// The employer marks are rendered at 106 × 32 CSS pixels. Keep 3x detail.
for (const name of ["varahe", "agl"]) {
  const src = "images/marks/" + name + ".png";
  const image = await sharp("public/" + src).resize(318,96,{fit:"inside",withoutEnlargement:true})
    .webp({lossless:true}).toBuffer();
  html = html.replace(src, await asset(name, "webp", image));
}
await writeFile(new URL("index.html", output), html);

// Shared branding and social previews for static entry points, including legacy pages.
for (const name of (await readdir(output)).filter(f => f.endsWith(".html"))) {
  let page = await read(name);
  const tags = [];
  if (!page.includes('rel="icon"')) tags.push('<link rel="icon" href="/apple-touch-icon.png">');
  if (page.includes('property="og:image"')) {
    if (!page.includes('property="og:type"')) tags.push('<meta property="og:type" content="website">');
    if (!page.includes('name="twitter:card"')) tags.push('<meta name="twitter:card" content="summary_large_image">');
    if (!page.includes('property="og:image:alt"'))
      tags.push('<meta property="og:image:alt" content="Varun Chaubey, Power BI Developer and BI Engineer">');
  }
  if (tags.length) await writeFile(new URL(name, output), page.replace(/<title>/i, tags.join("\n") + "\n<title>"));
}
