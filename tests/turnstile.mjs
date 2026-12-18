import assert from "node:assert/strict";
import worker from "../worker/index.js";
const hostname = "www.analystvarun.com";
const origin = "https://" + hostname;
let writes = 0, sends = 0;
const env = {
  ADMIN_KEY: "x".repeat(32), TURNSTILE_SITE_KEY: "public", TURNSTILE_SECRET_KEY: "private",
  DB: {
    prepare: sql => ({ bind: (...args) => ({ sql, args, first: async () => ({ hits: 1 }) }) }),
    async batch([insert]) {
      writes++;
      assert(!insert.args[3].includes("turnstile"));
      assert(!insert.args[3].includes("single-use"));
      return [{}, {results:[{ref:insert.args[0]}]}];
    }
  }
};
async function send(token, host = hostname) {
  const request = new Request("https://" + host + "/api/enquiries", {
    method: "POST", headers: {"Content-Type":"application/json", "X-Portfolio":"1"},
    body: JSON.stringify({intent:"general", topic:"Other", person:"Test", email:"visitor@example.org",
      message:"Private enquiry", consent:true, turnstile:token})
  });
  return (await worker.fetch(request,env,{waitUntil(){sends++;}})).status;
}
const config = await worker.fetch(new Request(origin+"/api/enquiry-check"),env);
assert.deepEqual(await config.json(),{sitekey:"public"});
const valid = {success:true, action:"enquiry", hostname};
let result = valid, calls = 0;
globalThis.fetch = async (url, options) => {
  calls++;
  assert.equal(options.redirect, "manual"); // Worker compatibility date rejects "error".
  assert.equal(url, "https://challenges.cloudflare.com/turnstile/v0/siteverify");
  assert.deepEqual(Object.fromEntries(options.body), {secret:"private",response:"single-use"});
  if (!result) throw Error();
  return result instanceof Response ? result : Response.json(result);
};
for (const token of [undefined, null, [], " ", "x".repeat(2049)]) assert.equal(await send(token),403);
assert.equal(await send("single-use","other.example"),403);
assert.equal(calls,0);
for (result of [{success:false},{...valid,hostname:"other.example"},{...valid,action:"other"}])
  assert.equal(await send("single-use"),403);
result = Response.redirect("https://example.org/", 302);
assert.equal(await send("single-use"),503);
result = null;
assert.equal(await send("single-use"),503);
delete env.TURNSTILE_SECRET_KEY;
assert.equal(await send("single-use"),503);
assert.equal(writes,0);
assert.equal(sends,0);
env.TURNSTILE_SECRET_KEY = "private";
result = valid;
assert.equal(await send("single-use"),201);
result = {success:false,"error-codes":["timeout-or-duplicate"]};
assert.equal(await send("single-use"),403);
assert.equal(writes,1);
assert.equal(sends,1);
console.log("Turnstile API checks passed");
