import assert from "node:assert/strict";
import { scheduled } from "../worker/mail.js";
const sent = [];
const db = {
  batch: async () => [],
  prepare(sql) {
    return {
      bind() {
        return this;
      },
      run: async () => {},
      first: async () => ({
        ref: "AV-ABCDEF123456",
        body: JSON.stringify({ intent: "general", topic: "Other", person: "A & B", email: "test@example.org", message: "Confidential content\n<example>" }),
        attempts: 0,
        retries: 0,
      }),
    };
  },
};
globalThis.fetch = async (url, params) => {
  assert.equal(url, "https://api.resend.com/emails");
  sent.push(params.body);
  return Response.json({ id: "mock" });
};
const env = { DB: db, MAIL_TO: "owner@example.org", SITE_URL: "https://example.org" };
await scheduled({}, env);
assert.equal(sent.length, 0);
await scheduled({}, { ...env, RESEND_API_KEY: "mock", MAIL_FROM: "sender@example.org" });
assert.equal(sent.length, 2);

assert(sent.some((s) => s.includes("owner@example.org")));
assert(sent.some((s) => s.includes("test@example.org")));
const messages = sent.map(s => JSON.parse(s));
const visitor = messages.find(m => m.to.includes("test@example.org"));
assert.equal(visitor.subject, "Enquiry received · AV-ABCDEF123456");
assert.equal(visitor.reply_to, "hello@analystvarun.com");
for (const part of [visitor.text, visitor.html]) {
  assert.ok(part.includes("AV-ABCDEF123456"));
  assert.ok(part.includes("https://www.analystvarun.com/#work"));
  assert.ok(!part.includes("owner@example.org"));
}
assert.ok(visitor.html.includes('href="mailto:hello@analystvarun.com"'));
assert(!JSON.stringify(visitor).includes("Confidential content"));
const owner = messages.find(m => m.to.includes("owner@example.org"));
assert.deepEqual(owner.to, ["owner@example.org"]);
assert.ok(owner.html.includes("Confidential content<br>&lt;example&gt;"));
assert.ok(owner.html.includes("A &amp; B"));
assert.ok(owner.text.includes("Confidential content"));
assert.ok(owner.html.includes('href="https://example.org/admin"'));
assert.ok(owner.html.includes('href="mailto:test@example.org?subject=Re%3A%20Your%20enquiry%20%C2%B7%20AV-ABCDEF123456"'));
console.log("Mock notifications passed");
