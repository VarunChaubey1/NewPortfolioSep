# AnalystVarun cinematic portfolio V11

The Cloudflare deployment uses only `public/` for browser assets. Edit those files for the current site. The top-level HTML, legacy assets and SETUP.md belong to the previous GitHub Pages version. The main branch remains available for fallback.

## Development

Use Node 24 and run `npm ci`. Set ADMIN_KEY in an ignored .dev.vars file to a random local string of at least 32 characters. Never use a production key for local tests.

1. Run `npx wrangler d1 migrations apply DB --local`.
2. Run `npm run dev`.
3. In another terminal run `node --env-file=.dev.vars tests/inbox.mjs`. This writes a synthetic enquiry to local D1 only.

## Production

Use `npx wrangler login` in the owner's account and check the DB binding in wrangler.jsonc. Run `npm run migrate` before deploying schema changes. Run `npm run deploy` from this branch to publish. Git pushes alone do not deploy. Keep ADMIN_KEY in Worker secrets. Rotate with `npx wrangler secret put ADMIN_KEY`. Rotation invalidates existing sessions.

The www CNAME and apex GitHub Pages A records need Cloudflare proxying for the two Worker routes. Leave email records alone. Verify the homepage, résumé, /admin login and logout and all four report dialogs. To roll back the application use Wrangler rollback to a verified version. To restore the prior GitHub Pages site return the original web records to DNS only while Pages is still configured. This bypasses the inbox and leaves D1 intact.

## Enquiries

The private inbox is at /admin. Treat submissions as personal data. Sessions last eight hours. Email notifications stay queued until MAIL_FROM and RESEND_API_KEY are configured. The scheduled handler then processes queued references including older ones. It never sends the visitor's message in email.
