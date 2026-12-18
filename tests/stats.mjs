import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import {record, stats} from "../worker/studio.js";

const db = new DatabaseSync(":memory:");
for (const file of readdirSync("migrations").sort()) db.exec(readFileSync("migrations/" + file, "utf8"));
const DB = {
  prepare(sql) {
    const statement = db.prepare(sql);
    return {
      bind(...args) {
        return {
          first: async () => statement.get(...args),
          run: async () => ({ results: statement.all(...args) }),
        };
      },
    };
  },
  batch: async queries => Promise.all(queries.map(q => q.run())),
};
async function log(action, page, headers = {}) {
  return record(new Request("https://example.org", { headers }), {action, page, device:"Mobile", source:"Direct"},
    (sql,...args) => DB.prepare(sql).bind(...args), async () => "daily", () => 200, n => n);
}
await log("view", "home");
await log("view", "library");
await log("view");
await log("view", "private?q=user");
await log("view", "home", {DNT:"1"});
await log("view", "home", {"Sec-GPC":"1"});
for (const action of ["halfway","viewer","download","preview"]) await log(action, "home");
assert.equal(await log("view:fake"),400);
db.exec("INSERT INTO leads(ref,fingerprint,created,body) VALUES ('today','a',unixepoch(),'{}'),('older','b',unixepoch('now','-12 days'),'{}')");
const report = await stats(DB,7);
assert.equal(report.days[0].n,4);
assert.equal(report.days[0].visitors,1);
assert.equal(report.actions.find(x=>x.label==="view").n,4);
assert.deepEqual(Object.fromEntries(report.pages.map(x=>[x.label,x.n])),{home:1,library:1,unknown:2});
assert.equal(report.enquiries[0].n,1);
assert.equal((await stats(DB,30)).enquiries[0].n,2);
assert.equal(report.actions.length,5);
console.log("Cookieless analytics checks passed");
