import assert from "node:assert/strict";
import { ownerNotice } from "../worker/owner.js";

function render(fields) {
  const body = JSON.stringify({ person: "Visitor", email: "user+test@example.org", message: "Test", ...fields });
  return ownerNotice({ref: "AV-ABCDEF123456", body}, "https://example.org");
}
for (const [fields, label] of [
  [{intent:"hire", role:"BI Developer"}, "Hiring enquiry · BI Developer"],
  [{intent:"client", service:"Power BI"}, "Project enquiry · Power BI"],
  [{intent:"client", service:"Online training & mentorship"}, "Online training enquiry · Online training &amp; mentorship"],
  [{intent:"general", topic:"A < B"}, "General enquiry · A &lt; B"],
]) {
  const result = render(fields);
  assert.ok(result.html.includes(label));
  assert.ok(result.html.includes("mailto:user+test@example.org?subject="));
}
for (const email of ["user?cc=a@example.org","user%0D%0A@example.org","a@example.org,b@example.org"]) {
  assert.equal(render({email}).html, undefined);
}
console.log("All enquiry types and reply link safeguards passed");
