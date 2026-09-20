# AnalystVarun — Portfolio

Live at https://www.analystvarun.com (GitHub Pages + custom domain via CNAME).

The entire site is a single `index.html` — all CSS and JS are inline. There is
no build step and no external `script.js`/`style.css`. The only other assets are
`images/` and the self-hosted font in `fonts/` (Geist, SIL Open Font License —
licence file is in the folder).

Page content (projects, case studies, services, process, pricing, FAQ) is plain
HTML inside `index.html`, so search engines, link previews and AI crawlers see it
without running JavaScript. JavaScript is only used for behaviour (hero report
demo, nav, forms, WhatsApp widget, popup, USD pricing switch).

## Local development

```powershell
python -m http.server 8000
```

Then open http://localhost:8000

## Where to edit things

Everything lives in `index.html`. Search for these markers:

| Setting | Search for |
|---|---|
| Free meeting link (cal.com) | `var BOOKING` |
| Contact email (one place) | `var CONTACT` |
| Contact form email (EmailJS key) | `var EMAILJS_CONFIG` |
| GA4 / Clarity IDs | `var ANALYTICS` |
| Google Reviews | `var GOOGLE_REVIEWS` |
| Testimonials (section stays hidden until this has entries) | `var TESTIMONIALS` |
| Lead webhook (Google Sheet) | `var LEADS` |
| Projects / portfolio cards (HTML) | `id="projGrid"` |
| Extra dashboards gallery (HTML) | `id="moreGrid"` |
| Case studies (HTML) | `id="caseGrid"` |
| Services + industries (HTML) | `id="svcGrid"`, `id="indGrid"` |
| Process steps (HTML) | `id="stepGrid"` |
| Pricing plans (HTML; `data-u` = text shown outside India) | `id="planGrid"` |
| FAQs (HTML; also update the FAQPage JSON-LD in `<head>`) | `id="faqGrid"` |
| Hero report sample data | `var Report` |
| Colours / design tokens | `:root{` |

Removed in the September 2026 cleanup (no longer in the code): visitor counter,
"online now" heartbeat, AdSense slots, Buy-Me-a-Coffee/UPI button, credentials
gallery, IP-based geo lookup (ipapi.co) and silent visit logging. USD pricing for
non-India visitors is now decided from the browser time zone, with no network call.
`images/achievement/` is no longer referenced and can be deleted.

Full setup instructions: see `SETUP.md`.
