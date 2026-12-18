# Varun Chaubey | Power BI portfolio

Explore Power BI dashboards, data models and reporting automation on [AnalystVarun](https://www.analystvarun.com/).

## Selected work

- [Absolute Barbecues](https://www.analystvarun.com/absolute-barbecues) covers revenue and guest trends across 21 restaurant outlets.
- [ATM analytics](https://www.analystvarun.com/atm-analytics) compares revenue, operating costs and profitability.
- [Power BI performance](https://www.analystvarun.com/bi-performance) walks through semantic model, DAX and Microsoft Fabric improvements.

[Download the case studies (PDF)](https://www.analystvarun.com/power-bi-case-studies.pdf) · [Browse the library](https://www.analystvarun.com/library) · [View consulting services](https://www.analystvarun.com/power-bi-services)

## Repository layout

The Cloudflare portfolio from `cloudflare-v11` is now included in `main`. Edit the site in `public/`, Worker code in `worker/` and D1 schema changes in `migrations/`. The root HTML and `SETUP.md` document the earlier GitHub Pages site.

Run `npm ci` and `npm run build` with Node 24. The build replaces `dist/` and generates cacheable assets in `dist/static/`. Wrangler runs the same build before deployment.

## Development

Use Node 24 and run `npm ci`. Set ADMIN_KEY in an ignored .dev.vars file to a random local string of at least 32 characters. Never use a production key for local tests.

1. Run `npx wrangler d1 migrations apply DB --local`.
2. Run `npm run dev`.
3. In another terminal run `node --env-file=.dev.vars tests/inbox.mjs`. This writes a synthetic enquiry to local D1 only.

## Production

Use `npx wrangler login` in the owner's account and check the DB binding in wrangler.jsonc. Run `npm run migrate` before deploying schema changes. Run `npm run deploy` from the verified release commit to publish. Git pushes alone do not deploy. Keep ADMIN_KEY in Worker secrets. Rotate with `npx wrangler secret put ADMIN_KEY`. Rotation invalidates existing sessions.

The www CNAME and apex GitHub Pages A records need Cloudflare proxying for the two Worker routes. Leave email records alone. Verify the homepage, résumé, /admin login and logout and the report links. To roll back the application use Wrangler rollback to a verified version. To restore the prior GitHub Pages site return the original web records to DNS only while Pages is still configured. This bypasses the inbox and leaves D1 intact.

## Enquiries

The private inbox is at /admin. Treat submissions as personal data. Sessions last eight hours. Email notifications stay queued until MAIL_FROM and RESEND_API_KEY are configured. New enquiries trigger immediate delivery. Cron retries pending messages. The owner notification includes personal data and a reply link. Keep MAIL_TO private and include the mailbox in deletion requests. The visitor receipt never echoes the submitted message.

## Studio V12

Run migrations 0002 and 0003 before deploying V12. They extend the leads table in place. Roll back the Worker independently if needed. Preserve the D1 database during rollback.

Use /admin for Analytics, Inbox, Content and Email. Dates for the analytics range use UTC. Daily counts estimate people by daily keyed hash of address and screen class. Browser blocking, repeat days and shared networks affect totals. No client messages or identities go into the analytics table. A scheduled task removes old events. CSV export follows the current inbox filters.

Content overrides are plain text stored in D1. Clearing an override restores the original HTML. The résumé uploaded in Content takes precedence over the repository PDF. Save a copy before replacing it. Only use authorised public documents under 1.5 MB. No CMS changes are committed to GitHub.

Use Worker secrets for RESEND_API_KEY and MAIL_FROM after verifying a sender and checking provider limits. New submissions received with these configured queue a transactional receipt. Older submissions never generate a visitor receipt. Domain forwarding is independent. Run node tests/notifications.mjs to check both paths with mocked delivery.

The Campaign Booster chart uses illustrative weekly figures and anonymous brand labels. Keep non-public audit documents out of this repository. Absolute Barbecues and Channelplay artwork comes from https://www.absolutebarbecues.com/images/logo.webp and https://www.channelplay.in/images/logo.svg respectively.

### Enquiry spam protection

The public Turnstile site key is in wrangler.jsonc. Before deploying, set TURNSTILE_SECRET_KEY as an encrypted production Worker secret for the same Managed widget. Never commit the secret. The review step loads the widget on demand, and the Worker checks the enquiry action and exact hostname before storing a lead or sending email. Verification failures leave email and WhatsApp available. Local inbox tests run on loopback without a secret.

Run node tests/turnstile.mjs for mocked Siteverify checks and node tests/instant.mjs for delivery tests. Verify a real submission after deployment.
