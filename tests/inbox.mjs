import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const url = "http://localhost:8787/api/";
const send = (path, data, cookie = "") =>
  fetch(url + path, {
    method: data ? "POST" : "GET",
    redirect: "error",
    headers: {
      "Content-Type": "application/json",
      "X-Portfolio": "1",
      Cookie: cookie,
    },
    body: JSON.stringify(data),
  });
const key = process.env.ADMIN_KEY;
assert(key?.length >= 32, "Set a local key in .dev.vars first");
const datum = {
  intent: "general",
  person: "Local test",
  email: "test@example.org",
  topic: "Other",
  message: randomUUID(),
  consent: true,
};
assert.equal((await send("private/leads")).status, 401);
assert.equal(
  (await send("enquiries", { ...datum, consent: false })).status,
  400,
);
const refs = await Promise.all(
  [1, 2].map(async () => {
    const r = await send("enquiries", datum);
    assert.equal(r.status, 201);
    return (await r.json()).ref;
  }),
);
assert.match(refs[0], /^AV-[0-9A-F]{12}$/);
assert.equal(refs[0], refs[1]);
const auth = await send("login", { key });
assert.equal(auth.status, 200);
const cookie = auth.headers.get("set-cookie").split(";")[0];
const change = await send(
  "private/status",
  { ref: refs[0], status: "Contacted" },
  cookie,
);
assert.equal(change.status, 200);
const inbox = await (await send("private/leads", undefined, cookie)).json();
assert.equal(inbox.leads.find((l) => l.ref === refs[0]).status, "Contacted");
assert.equal((await send("private/logout", {}, cookie)).status, 200);
assert.equal((await send("private/leads", undefined, cookie)).status, 401);
console.log("Local inbox checks passed");
assert.equal((await send("private/stats")).status,401);
assert.equal((await send("private/content",{field:"joining",value:"Test"})).status,401);
assert.equal((await send("activity",{action:"invalid"})).status,400);
assert.equal((await send("activity",{action:"view",source:"Direct",device:"Mobile"})).status,200);
