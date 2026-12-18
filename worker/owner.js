function escape(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function describe(data) {
  if (data.intent === "hire") return ["Hiring enquiry", data.role];
  if (data.intent === "client") {
    return [data.service === "Online training & mentorship" ? "Online training enquiry" : "Project enquiry", data.service];
  }
  return ["General enquiry", data.topic];
}

// Only the owner receives the submitted content. Keep it out of headers and the reply draft.
export function ownerNotice(lead, site) {
  const { ref } = lead;
  const dashboard = new URL("/admin", site).href;
  const subject = "New portfolio enquiry " + ref;
  const fallback = { subject, text: "Open your private inbox at " + dashboard };
  if (!/^AV-[A-F0-9]{12}$/.test(ref) || !lead.body) return fallback;
  const data = JSON.parse(lead.body);
  const { person, email, message } = data;
  // Reject delimiters, header escapes and multi-recipient addresses in mailto links.
  if (!person || !message || !/^[a-zA-Z0-9_.+~-]+@[a-zA-Z0-9.-]+\.[a-zA-Z0-9-]+$/.test(email))
    return fallback;
  const [kind, detail] = describe(data);
  const description = [kind, detail].filter(Boolean).join(" · ");
  const reply = "mailto:" + email + "?subject=" + encodeURIComponent("Re: Your enquiry · " + ref);
  return {
    subject,
    text: [description, person, email, "", message, "", "Reference " + ref, "Open dashboard " + dashboard].join("\n"),
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>New portfolio enquiry · ${ref}</title>
<style>@media(max-width:560px){.pad{padding-left:20px!important;padding-right:20px!important}.outer{padding:12px 8px!important}h1{font-size:30px!important;line-height:35px!important}}@media(max-width:400px){.action{display:block!important;text-align:center!important;margin:0 0 8px!important}.address{font-size:13px!important}}</style></head>
<body style="margin:0;background-color:#eeeae4">
<div style="display:none;max-height:0;overflow:hidden">A new enquiry is ready to review in your private dashboard.</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#eeeae4"><tr><td align="center" class="outer" style="padding:28px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#151413" style="max-width:552px;border-radius:16px;overflow-wrap:anywhere;word-break:break-word;text-align:left;color:#fff7ea;font-family:Arial,Helvetica,sans-serif">
<tr><td class="pad" style="padding:25px 34px 0">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td style="font:bold 22px Arial,sans-serif;letter-spacing:-1px;color:#fff7ea">Varun <span style="color:#ff9160">Chaubey.</span></td><td align="right"><table role="presentation" aria-hidden="true" cellspacing="0" cellpadding="0"><tr><td valign="bottom" style="padding-left:4px"><div style="width:6px;height:9px;background:#a04b2b;font-size:1px;line-height:1px;border-radius:1px">&nbsp;</div></td><td valign="bottom" style="padding-left:4px"><div style="width:6px;height:17px;background:#cb6035;font-size:1px;line-height:1px;border-radius:1px">&nbsp;</div></td><td valign="bottom" style="padding-left:4px"><div style="width:6px;height:13px;background:#dd7243;font-size:1px;line-height:1px;border-radius:1px">&nbsp;</div></td><td valign="bottom" style="padding-left:4px"><div style="width:6px;height:24px;background:#f48150;font-size:1px;line-height:1px;border-radius:1px">&nbsp;</div></td><td valign="bottom" style="padding-left:4px"><div style="width:6px;height:32px;background:#ffa478;font-size:1px;line-height:1px;border-radius:1px">&nbsp;</div></td></tr></table></td></tr>
<tr><td colspan="2" style="height:20px;border-bottom:1px solid #47382f;font-size:1px">&nbsp;</td></tr></table>
</td></tr>
<tr><td class="pad" style="padding:29px 34px 30px">
<h1 style="font:bold 40px/46px Arial,sans-serif;letter-spacing:-1.6px;color:#fff7ea;margin:0">New <span style="color:#ff9160">enquiry.</span></h1>
<p style="margin:6px 0 25px;color:#c2b9ae;font:14px/21px Arial,sans-serif">${escape(description)}</p>
<div style="font:bold 11px/16px Arial,sans-serif;letter-spacing:1.6px;color:#ffac83">FROM</div>
<div style="font:bold 20px/28px Arial,sans-serif;margin:4px 0 1px">${escape(person)}</div>
<a class="address" style="font:15px/22px Arial,sans-serif;color:#f0e7dc;overflow-wrap:anywhere;text-decoration:underline" href="mailto:${escape(email)}">${escape(email)}</a>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#26201c" style="table-layout:fixed;margin:21px 0 24px;border-left:3px solid #ff9160;border-radius:3px 8px 8px 3px"><tr><td style="padding:16px 18px">
<div style="font:bold 11px/16px Arial,sans-serif;letter-spacing:1.6px;color:#ffac83">MESSAGE</div>
<p style="margin:6px 0 0;font:16px/24px Arial,sans-serif;color:#fff7ea">${escape(message).replace(/\r\n?|\n/g, "<br>")}</p>
</td></tr></table>
<a class="action" href="${escape(reply)}" style="display:inline-block;background:#ff9160;border-radius:24px;padding:13px 23px;font:bold 14px/19px Arial,sans-serif;text-decoration:none;color:#191411;margin-right:10px">Direct Reply</a>
<a class="action" href="${escape(dashboard)}" style="display:inline-block;border:1px solid #796354;border-radius:24px;padding:12px 20px;font:bold 14px/19px Arial,sans-serif;text-decoration:none;color:#fff7ea">Open dashboard</a>
<div style="margin-top:24px;padding-top:17px;border-top:1px solid #47382f;font:13px/20px Arial,sans-serif;color:#c5baaf">Reference &nbsp; <b style="font-family:monospace;color:#fff7ea;white-space:nowrap">${ref}</b></div>
</td></tr></table></td></tr></table></body></html>`,
  };
}
