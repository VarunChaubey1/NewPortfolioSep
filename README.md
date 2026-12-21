# Varun Chaubey | Power BI portfolio

Explore Power BI dashboards, data models and reporting automation on [AnalystVarun](https://www.analystvarun.com/).

## Selected work

- [Reusable reporting models](https://www.analystvarun.com/semantic-modeling) covers DAX reuse, build time and validation.
- [ATM analytics](https://www.analystvarun.com/atm-analytics) compares maintenance costs using synthetic data.
- [Power BI performance](https://www.analystvarun.com/bi-performance) walks through semantic model, DAX and Microsoft Fabric improvements.

[Download the case studies (PDF)](https://www.analystvarun.com/power-bi-case-studies.pdf) · [Browse the library](https://www.analystvarun.com/library) · [View consulting services](https://www.analystvarun.com/power-bi-services)

## Repository layout

The Cloudflare portfolio from `cloudflare-v11` is now included in `main`. Edit the site in `public/`, Worker code in `worker/` and D1 schema changes in `migrations/`. The root HTML is a minimal fallback for the earlier GitHub Pages site.

Run `npm ci` and `npm run build` with Node 24. The build replaces `dist/` and generates cacheable assets in `dist/static/`. Wrangler runs the same build before deployment.

## Development

Use Node 24 and run `npm ci`. Set ADMIN_KEY in an ignored .dev.vars file to a random local string of at least 32 characters. Never use a production key for local tests.

1. Run `npx wrangler d1 migrations apply DB --local`.
2. Run `npm run dev`.
3. In another terminal run `node --env-file=.dev.vars tests/inbox.mjs`. This writes a synthetic enquiry to local D1 only.

## Production

Use `npx wrangler login` in the owner's account and check the DB binding in wrangler.jsonc. Run `npm run migrate` before deploying schema changes. Cloudflare Workers Builds is connected to `improve/portfolio-audit-20261220` on this repository. Pushing to that branch triggers a production build. Review changes and run `npm run check` before pushing. Check the build result and the active version on both domains before announcing a release. For a manual release when the integration is disconnected, use `npm run deploy` from the verified release commit. Keep ADMIN_KEY in Worker secrets. Rotate with `npx wrangler secret put ADMIN_KEY`. Rotation invalidates existing sessions.

The www CNAME and apex GitHub Pages A records need Cloudflare proxying for the two Worker routes. Leave email records alone. Verify the homepage, résumé, /admin login and logout and the report links. To roll back the application use Wrangler rollback to a verified version. To restore the prior GitHub Pages site return the original web records to DNS only while Pages is still configured. This bypasses the inbox and leaves D1 intact.

## Enquiries

The private inbox is at /admin. Treat submissions as personal data. Sessions expire after 30 minutes of inactivity or eight hours total. Email notifications stay queued until MAIL_FROM and RESEND_API_KEY are configured. New enquiries trigger immediate delivery. Cron retries pending messages. The owner notification includes personal data and a reply link. Keep MAIL_TO private and include the mailbox in deletion requests. The visitor receipt never echoes the submitted message.

## Studio V12

Run migrations 0002 and 0003 before deploying V12. They extend the leads table in place. Roll back the Worker independently if needed. Preserve the D1 database during rollback.

Use /admin for Analytics, Inbox, Content and Email. Dates for the analytics range use UTC. Daily counts estimate people by daily keyed hash of address and screen class. Browser blocking, repeat days and shared networks affect totals. No client messages or identities go into the analytics table. A scheduled task removes old events. CSV export follows the current inbox filters.

Content overrides are plain text stored in D1. Clearing an override restores the original HTML. New uploads use the public-resume-v2 document key and take precedence over the packaged public PDF. Earlier uploads are preserved under the old key for rollback. Save a copy before replacing it. Only use authorised public documents under 1.5 MB. No CMS changes are committed to GitHub.

Use Worker secrets for RESEND_API_KEY and MAIL_FROM after verifying a sender and checking provider limits. New submissions received with these configured queue a transactional receipt. Older submissions never generate a visitor receipt. Domain forwarding is independent. Run node tests/notifications.mjs to check both paths with mocked delivery.

Keep client records, private report URLs and source datasets out of this public repository. The four existing public Power BI reports use local thumbnails. View dashboard creates one frame on demand. Closing the viewer removes it. Direct links open Microsoft in a new tab. The audit test pins the four URLs by digest. Review report permissions before changing them.

### Enquiry spam protection

The public Turnstile site key is in wrangler.jsonc. Before deploying, set TURNSTILE_SECRET_KEY as an encrypted production Worker secret for the same Managed widget. Never commit the secret. The review step loads the widget on demand, and the Worker checks the enquiry action and exact hostname before storing a lead or sending email. Verification failures leave email and WhatsApp available. Local inbox tests run on loopback without a secret.

Run node tests/turnstile.mjs for mocked Siteverify checks and node tests/instant.mjs for delivery tests. Verify a real submission after deployment.

## Portfolio and recruiter release, 21 December 2026

The site changes are in `5697878`. Immediately before this release, Worker `analystvarun-portfolio` served version `a1c19a9a` at 100% (21 December 2026, 05:14:26 UTC). If this release needs a rollback, verify those details in Cloudflare before restoring the previous Worker version. That version includes a fourth public report with inconsistent election filter scopes. Check the active report list after rollback. No database migration is needed for this release.

Check the [recruiter profile](https://www.analystvarun.com/recruiter), [report tours](https://www.analystvarun.com/projects), [BI lab](https://www.analystvarun.com/bi-lab#practice) and both enquiry paths. The three tours are captioned snapshots of existing public reports. Update their numbers and recordings when replacing screenshots. Synthetic examples are in [examples](examples/README.md).

## Review and rollback for the earlier December portfolio refresh

The earlier 21 December 2026 release used the application files reviewed at `7f7f4a0`. Immediately before this release, Worker `analystvarun-portfolio` served 100% of traffic from version `33a63751` (18 December 2026, 11:11:25 UTC). For an immediate rollback, confirm the version and timestamp in Cloudflare deployment history, restore that version and check the home page, résumé and enquiry form. Check the current deployment history first if there have been subsequent releases.

The branch starts at `cc5bdb262b188f5c1fa7689c098dc712572192e9`. Switching back to the unchanged main branch restores the old code. After a merge, use a revert commit to preserve subsequent work. A Git commit alone does not confirm successful deployment. Record the deployed Worker version before publishing and roll back to that version if needed. This refresh adds no database migrations, deletes no enquiries and does not call Microsoft to disable existing Power BI links. An earlier release may expose previously published reports again.

### Release checks

1. Build with Node 24 and run `npm run check`. After applying the three existing migrations locally, start Wrangler with a local configuration without production routes and a temporary local ADMIN_KEY. Run `npm run check:local` in another terminal. Keep live secrets out of the local environment.
2. Check 320, 390, 768 and 1440 pixel widths in a staging browser. Test keyboard focus and Escape in dialogs, the sales sample, page anchors, downloadable files, training enquiries, the cookie opt-out, and both motion settings. The new BI lab deliberately has no analytics. The report-only Trusted Types header is for staging diagnostics. It does not enforce Trusted Types.
3. Review the current résumé before release. This version starts from the public PDF and ignores older D1 uploads. Republish only a reviewed public version. Confirm that the availability and job history still match the current résumé. New session IDs require one fresh admin login.
4. Review existing embed codes in Power BI Service. Remove any unapproved publication at its source. Removing links from this branch cannot invalidate copied URLs, caches or Git history. Avoid uploading client records, private credentials and original reports.
5. Confirm HTTPS and certificate renewal before applying the one-year host-only HSTS setting. Test Turnstile and email with separate staging credentials. Verify authenticated inbox access, expected redirects and all security headers on the deployed host. Confirm the contact mailbox, SPF, DKIM and DMARC with the domain owner. Verify MFA on hosting, repository and email accounts. Document retention and restore a local backup before changing any deletion schedules.
6. Check Search Console indexing, submit the updated sitemap and compare mobile field performance, case study clicks, résumé clicks, enquiry reviews, failed saves and actual saved enquiries. Use synthetic staging data for monitoring. Do not send visitors' form fields or pasted rows to analytics.
