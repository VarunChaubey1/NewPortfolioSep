// Never interpolate form input into an outbound message.
const replyTo = "hello@analystvarun.com";
const projects = "https://www.analystvarun.com/#work";

export function visitorReceipt(ref) {
  if (!/^AV-[A-F0-9]{12}$/.test(ref)) throw new Error("Invalid enquiry reference");
  return {
    subject: `Enquiry received · ${ref}`,
    reply_to: replyTo,
    text: [
      "Thanks for reaching out. I’ll review your message and get back to you by email.",
      `Your reference: ${ref}`,
      "Want to add something? Reply to this email and keep the reference in the subject line.",
      `View my projects: ${projects}`,
      `Varun Chaubey · ${replyTo}`,
      "If you didn’t send this enquiry, you can ignore this email.",
    ].join("\n\n"),
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Enquiry received · ${ref}</title>
<style>@media(max-width:560px){.pad{padding-left:20px!important;padding-right:20px!important}.outer{padding:12px 8px!important}h1{font-size:30px!important;line-height:35px!important}}</style></head>
<body style="margin:0;background-color:#eeeae4">
<div style="display:none;max-height:0;overflow:hidden">Thanks for getting in touch. You can reply to this email to add more details.</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#eeeae4"><tr><td align="center" class="outer" style="padding:28px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#151413" style="max-width:552px;border-radius:16px;text-align:left;color:#fff7ea;font-family:Arial,Helvetica,sans-serif">
<tr><td class="pad" style="padding:25px 34px 0">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td style="font:bold 22px Arial,sans-serif;letter-spacing:-1px;color:#fff7ea">Varun <span style="color:#ff9160">Chaubey.</span></td><td align="right"><table role="presentation" aria-hidden="true" cellspacing="0" cellpadding="0"><tr><td valign="bottom" style="padding-left:4px"><div style="width:6px;height:9px;background:#a04b2b;font-size:1px;line-height:1px;border-radius:1px">&nbsp;</div></td><td valign="bottom" style="padding-left:4px"><div style="width:6px;height:17px;background:#cb6035;font-size:1px;line-height:1px;border-radius:1px">&nbsp;</div></td><td valign="bottom" style="padding-left:4px"><div style="width:6px;height:13px;background:#dd7243;font-size:1px;line-height:1px;border-radius:1px">&nbsp;</div></td><td valign="bottom" style="padding-left:4px"><div style="width:6px;height:24px;background:#f48150;font-size:1px;line-height:1px;border-radius:1px">&nbsp;</div></td><td valign="bottom" style="padding-left:4px"><div style="width:6px;height:32px;background:#ffa478;font-size:1px;line-height:1px;border-radius:1px">&nbsp;</div></td></tr></table></td></tr>
<tr><td colspan="2" style="height:20px;border-bottom:1px solid #47382f;font-size:1px">&nbsp;</td></tr></table>
</td></tr>
<tr><td class="pad" style="padding:29px 34px 30px">
<h1 style="font:bold 42px/48px Arial,sans-serif;letter-spacing:-1.7px;color:#fff7ea;margin:0">Enquiry <span style="color:#ff9160">received.</span></h1>
<p style="margin:15px 0 22px;font:16px/25px Arial,sans-serif;color:#e6ded5">Thanks for reaching out. I’ll review your message and get back to you by email.</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#26201c" style="border-left:3px solid #ff9160;border-radius:3px 8px 8px 3px"><tr><td style="padding:14px 16px">
<div style="font:bold 11px/16px Arial,sans-serif;letter-spacing:1.6px;color:#ffac83">YOUR REFERENCE</div>
<div style="font:bold 19px/27px 'Courier New',monospace;letter-spacing:0.6px;color:#fff7ea;padding-top:3px">${ref}</div></td></tr></table>
<p style="margin:19px 0 24px;font:15px/23px Arial,sans-serif;color:#d9d1c8">Want to add something? Reply to this email and keep the reference in the subject line.</p>
<table role="presentation" cellspacing="0" cellpadding="0"><tr><td bgcolor="#ff9160" style="border-radius:24px"><a href="${projects}" style="display:inline-block;padding:13px 22px;font:bold 14px/19px Arial,sans-serif;text-decoration:none;color:#191411">View my projects &nbsp;→</a></td></tr></table>
</td></tr>
<tr><td class="pad" style="padding:0 34px 24px">
<div style="border-top:1px solid #47382f;padding-top:18px;font:13px/20px Arial,sans-serif;color:#bbb4ab"><a href="mailto:${replyTo}" style="color:#ffab82;text-decoration:none">${replyTo}</a><br>If you didn’t send this enquiry, you can ignore this email.</div></td></tr></table></td></tr></table></body></html>`,
  };
}
