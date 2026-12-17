import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import worker from "../worker/index.js";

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
const env = {
  DB, ADMIN_KEY: "a".repeat(32), RESEND_API_KEY: "mock", MAIL_FROM: "hello@example.org",
  MAIL_TO: "owner@example.org", SITE_URL: "http://localhost:8787",
};
const tasks = [];
const ctx = { waitUntil: task => tasks.push(task) };
async function submit(message) {
  const request = new Request(env.SITE_URL + "/api/enquiries", {
    method: "POST", headers: {"Content-Type": "application/json", "X-Portfolio": "1"},
    body: JSON.stringify({ message, person: "Test", email: "visitor@example.org",
      consent: true, intent: "general", topic: "Other" }),
  });
  const response = await worker.fetch(request, env, ctx);
  assert.equal(response.status, 201);
  return (await response.json()).ref;
}
const sent = [];
let failVisitor = false;
const gate = Promise.withResolvers();
globalThis.fetch = async (_, options) => {
  const key = options.headers["Idempotency-Key"];
  sent.push(key);
  await gate.promise;
  if (failVisitor && key.startsWith("confirm-")) return new Response(null, {status: 503});
  return Response.json({ id: "mock" });
};
// The form returns while both deliveries are still pending.
const ref = await submit("First");
assert.equal(ref, await submit("First"));
assert.equal(tasks.length, 1);
await worker.scheduled({}, env);
assert.deepEqual(sent.sort(), [ref, "confirm-" + ref]);
gate.resolve();
await Promise.all(tasks);
await worker.scheduled({}, env);
assert.equal(sent.length, 2);

// A dormant backlog must not steal the next immediate delivery.
const older = await submit("Old");
await Promise.all(tasks);
db.prepare("UPDATE leads SET delivery='Queued', due=0 WHERE ref=?").run(older);
sent.length = 0;
failVisitor = true;
const next = await submit("Second");
await Promise.all(tasks);
assert.deepEqual(sent.sort(), [next, "confirm-" + next]);
assert.equal(db.prepare("SELECT acknowledgement FROM leads WHERE ref=?").get(next).acknowledgement, "Retrying");
await worker.scheduled({}, env);
assert.equal(sent.at(-1), older);
assert.equal(sent.length, 3);
db.prepare("UPDATE leads SET retry_at=0 WHERE ref=?").run(next);
failVisitor = false;
await worker.scheduled({}, env);
await worker.scheduled({}, env);
assert.equal(sent.length, 4);
assert.equal(sent.at(-1), "confirm-" + next);
assert.equal(db.prepare("SELECT acknowledgement FROM leads WHERE ref=?").get(next).acknowledgement, "Accepted");
console.log("Immediate delivery, duplicate submission, cron overlap, backlog and retry passed");
