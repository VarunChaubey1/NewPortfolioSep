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
        ref: "AV-TEST",
        body: JSON.stringify({ email: "test@example.org", message: "Confidential content" }),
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
assert(!sent.join("").includes("Confidential content"));
assert(sent.some((s) => s.includes("owner@example.org")));
assert(sent.some((s) => s.includes("test@example.org")));
console.log("Mock notifications passed");
