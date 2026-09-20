# Setup Guide — AnalystVarun Website

**IMPORTANT: Poori website ab sirf `index.html` me hai.** Saara CSS aur JavaScript
usi ke andar inline hai. `script.js` aur `style.css` ab USE NAHI hote — repo se
delete kar do. Koi bhi setting change karni ho to `index.html` kholo.

---

## Update — 20 September 2026 (cleanup)

**Kya HATA:** visitor counter ("N total visitors" pill + footer line; CounterAPI v1 band
ho gaya tha aur sabko "1 visitor" dikhta tha), "online now" heartbeat, dono AdSense
slots, "Support via UPI / Buy me a coffee" row, About me credentials gallery (college
poster, certificate, op-eds), ipapi.co geo lookup, aur har visit ki silent Google-Sheet
logging. "More dashboards" me se logo-wali tiles (Blinkit, IPL, Ola, Spotify) hata di —
sirf asli dashboard screenshots rakhe. `images/achievement/` folder ab use nahi hota,
delete kar sakte ho.

**Kya BADLA:** projects, case studies, services, process, pricing aur FAQ ab JS config
(`var PROJECTS` etc.) me nahi, seedha HTML me hain — README.md ki table dekho ki kya
kahan hai. Lead popup ab sirf desktop par exit-intent (30s ke baad) pe khulta hai, mobile
par kabhi nahi. USD pricing browser ke time zone se decide hoti hai (koi network call
nahi). Reviews section tab tak hidden hai jab tak `var TESTIMONIALS` khaali hai. EmailJS
ki script sirf tab load hoti hai jab `EMAILJS_CONFIG.publicKey` bhara ho. About section
ki photo ab `images/varun-cut.webp` (background hata kar) use karti hai; hero ka chhota
avatar abhi bhi `images/varun.webp` hai.

**Ab bhi manual kaam (sabse zyada asar):** 2–3 LinkedIn recommendations lekar
`var TESTIMONIALS` bharo; Zomato/Election thumbnails ko clean dashboard screenshots se
badlo; Absolute Barbecues aur Airtable case studies ke liye real screenshot + number.

---

## Repo me kya rakhna hai

```
index.html            ← poori site (CSS + JS isi me)
CNAME                 ← GitHub Pages custom domain
robots.txt
sitemap.xml
images/varun.webp      ← founder photo (hero + about dono isi file se — ab base64 nahi)
fonts/                ← self-hosted font (geist.woff2 + geist-rupee.woff2 + licence) — push karna ZAROORI
og-cover.png          ← social share preview image (naya)
apple-touch-icon.png  ← iPhone home-screen icon (naya)
images/projects/      ← 3 project thumbnails (atm, election, zomato)
privacy.html          ← privacy policy (naya — AdSense ke liye zaroori)
404.html              ← branded not-found page (naya)
dax-cheatsheet.pdf    ← free lead magnet PDF (naya — push karna zaroori)
.gitignore
```

## Kya DELETE karna hai

- `script.js` — purani site ka code, ab load hi nahi hota
- `style.css` — same
- `config.example.js` / `config.js` — ab zaroorat nahi (EmailJS config inline hai)
- `SETUP-EARNING.md` — is file se replace ho gaya

⚠️ Check karo ki `images/projects/` folder me ye 9 files repo me push hui hain,
warna project cards par photo ki jagah fallback graphic dikhega:
atm, blinkit, election, ipl, ola, social-media-Performance, Spotify, weather,
zomato (sab .webp).

---

## 1. Templates bechna (Gumroad) 💰

> **NOTE (Sept 2026): Templates section site se HATA diya gaya hai** — `var PRODUCTS`,
> "Notify me" waitlist aur nav ka Templates link ab `index.html` me nahi hain. Niche ke
> steps sirf future reference ke liye hain, jab templates ready hon tab section wapas
> joda ja sakta hai.

1. [gumroad.com](https://gumroad.com) par free account banao.
2. Har template ka ZIP banao: `.pbix` + sample data + setup PDF.
3. **`index.html` kholo** → search karo `var PRODUCTS` → har product ke `link`
   me apna Gumroad link daalo.
   - Jab tak link me `YOUR_GUMROAD` hai, email box + "Notify me" button
     dikhata hai — koi broken link nahi.

## 2. Buy Me a Coffee / UPI — HATA DIYA (20 Sept 2026)

> Ye feature site se hata diya gaya hai. Niche ka text sirf purane reference ke liye hai.

`index.html` me `var MONETIZE` dhundo:

```js
var MONETIZE = {
  supportLink: 'https://www.buymeacoffee.com/YOUR_USERNAME',
  upiId: ''  // ya 'apnaname@okhdfcbank'
};
```

Buymeacoffee link daalo, **ya** sirf `upiId` bharo (mobile visitors ke liye
UPI app khulegi).

## 3. Contact form email (EmailJS)

`index.html` me `var EMAILJS_CONFIG` dhundo aur `publicKey: ''` me apni
EmailJS public key daalo. Key public hoti hai — chhupana zaroori nahi.
**Zaroor karo:** EmailJS dashboard → Account → Security → apni site ka domain
whitelist karo (`www.analystvarun.com`) taaki koi aur tumhari key misuse na kare.
Key khaali chhodo to mailto fallback chalta hai (user ka email app khulta hai).

## 4. Google Reviews

`index.html` me `var GOOGLE_REVIEWS` — instructions wahi comments me likhe hain.
`reviewLink` pehle se set hai; reviews auto-show ke liye `placeId` + `apiKey`
bharni hogi (Places API key ko HTTP-referrer se restrict karna mat bhoolna).

## 5. Lead popup + Google Sheet

> Update 20 Sept 2026: popup ab sirf desktop exit-intent (30s baad) pe khulta hai, mobile pe nahi.
> City auto-detect (ipapi) aur "Visits" logging hata di gayi hai — Apps Script me sirf `doPost` (leads +
> DAX PDF emails) chahiye. `doGet`/Visits tab wala code ab use nahi hota.

- Popup ab kam pushy hai: desktop par **exit-intent** (cursor tab band karne upar jaaye, 8 sec ke
  baad) aur sab devices par **60% scroll**. Timer wala popup hata diya; form bharte waqt beech me nahi aata.
- Har lead ke JSON me ab `secret: 'AV-2026-LEAD'` jaata hai (spam protection).
- **NAYA: Har visitor bhi Google Sheet me record hota hai** — session me ek baar,
  "Visits" tab me: time, page, kahan se aaya (referrer), city, mobile/desktop.
- Dono ke liye Apps Script me ye UPDATED code paste karo:

```js
var OWNER_EMAIL = 'varunchaubey34@gmail.com'; // apna email (daily report yahan aayegi)

function doPost(e){
  var d = JSON.parse(e.postData.contents);
  if (d.secret !== 'AV-2026-LEAD') return ContentService.createTextOutput('no');
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  function tab(n){ return ss.getSheetByName(n) || ss.insertSheet(n); }

  if (d.type === 'visit') {
    tab('Visits').appendRow([new Date(), d.page, d.src || '', d.ref, d.city, d.device]);

  } else if (d.type === 'notify') {
    tab('Waitlist').appendRow([new Date(), d.email, d.product]);
    // AUTO-REPLY — signup ko turant welcome email
    try {
      MailApp.sendEmail({
        to: d.email,
        subject: "Your DAX cheat sheet — AnalystVarun",
        body: "Hi!\n\nThanks for downloading \"" + d.product + "\".\n" +
          "If the download didn't start, grab it here: https://www.analystvarun.com/dax-cheatsheet.pdf\n\n" +
          "Need a custom Power BI dashboard or a free dashboard audit? Just reply to this email " +
          "or WhatsApp us: https://wa.me/919473733774\n\n" +
          "— Varun\nAnalystVarun Studio | www.analystvarun.com"
      });
    } catch (err) {}

  } else if (d.type === 'wa_click') {
    tab('Clicks').appendRow([new Date(), 'whatsapp', d.page]);

  } else {
    tab('Leads').appendRow([new Date(), d.name, d.phone, d.designation, d.city, d.page]);
  }
  return ContentService.createTextOutput('ok');
}

// LIVE VISITORS — har open tab 45s me ping karta hai; pichhle 90s ke alag sessions = "online now"
function doGet(e){
  var p = (e && e.parameter) || {};
  if (p.a !== 'live') return ContentService.createTextOutput('ok');
  var cache = CacheService.getScriptCache(), lock = LockService.getScriptLock();
  var now = Date.now(), live = {}, locked = false;
  try { lock.waitLock(3000); locked = true; } catch (err) {}
  try { live = JSON.parse(cache.get('live') || '{}'); } catch (err) { live = {}; }
  var sid = String(p.sid || '').replace(/[^a-z0-9]/gi, '').slice(0, 40);
  if (sid) live[sid] = now;
  for (var k in live) { if (now - live[k] > 90000) delete live[k]; }
  if (locked) {
    cache.put('live', JSON.stringify(live), 600);
    try { lock.releaseLock(); } catch (err) {}
  }
  return ContentService.createTextOutput(JSON.stringify({ live: Object.keys(live).length }))
    .setMimeType(ContentService.MimeType.JSON);
}

// DAILY SUMMARY — roz raat tumhe ek report email
function dailySummary(){
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var today = new Date(); today.setHours(0,0,0,0);
  function count(name){
    var sh = ss.getSheetByName(name); if (!sh || sh.getLastRow() < 1) return 0;
    var vals = sh.getRange(1, 1, sh.getLastRow(), 1).getValues(), n = 0;
    for (var i = 0; i < vals.length; i++){
      var v = vals[i][0];
      if (v instanceof Date && v >= today) n++;
    }
    return n;
  }
  var body = 'Aaj ka report — analystvarun.com\n\n' +
    'Visitors: ' + count('Visits') + '\n' +
    'Leads: ' + count('Leads') + '\n' +
    'Waitlist signups: ' + count('Waitlist') + '\n' +
    'WhatsApp clicks: ' + count('Clicks');
  MailApp.sendEmail(OWNER_EMAIL, 'Daily site report — ' +
    Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd MMM'), body);
}
```

**Daily report chalu karne ke liye (ek baar):** Apps Script editor me left side
**clock icon (Triggers)** → **+ Add Trigger** → Function: `dailySummary` →
Event source: **Time-driven** → **Day timer** → **9pm–10pm** → Save.
Pehli baar Google permission maangega (MailApp ke liye) — Allow kar dena.

**Auto-reply note:** Waitlist/PDF signup karne walon ko turant welcome email
jaati hai. Lead popup walon ko nahi ja sakti (unse sirf phone lete hain, email
nahi) — unhe tum WhatsApp par khud reply karte ho, jo already hota hai.

Sheet me 4 tabs banenge (khud ban jaate hain): **Leads** (audit popup),
**Visits** (har visitor), **Waitlist** (free DAX PDF lene walon ke emails), **Clicks** (WhatsApp button clicks).

Update karke **naya deployment** banana padega (Deploy → Manage deployments →
Edit → New version), warna purana code hi chalta rahega.

## 6. Visitor counter — HATA DIYA (20 Sept 2026)

> CounterAPI v1 band ho gaya (HTTP 410) aur widget sabko "1 total visitors" dikhata tha. Poora
> feature hata diya. Niche ka text sirf purane reference ke liye hai.

Site par bottom-left me ek chhota pill dikhta hai aur footer me bhi wahi numbers:
**"X online now | Y total visitors"**. Koi fake / random number kahin nahi hai.

- **Total visitors** — CounterAPI (free). Har browser session me ek baar +1. Deploy ke baad
  ek baar check karo ki number badh raha hai — agar nahi, to counterapi.dev ka v1 endpoint
  retire ho gaya hoga; tab batana.
- **Online now (live)** — tumhari hi Google Apps Script se aata hai, koi naya account nahi
  chahiye. Har open tab 45 second me ek ping bhejta hai (sirf jab tab visible ho); pichhle
  90 second me jitne alag visitors ne ping kiya, wahi live count hai.

**Live count chalu karne ke liye (ek baar, 2 minute):**

1. Section 5 ka poora Apps Script code dobara copy karke paste karo — usme ab `doGet`
   function bhi hai (wahi live count deta hai).
2. **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy.**
   URL same rehta hai, `index.html` me kuch nahi badalna.
3. Check: browser me apna webhook URL kholo aur end me `?a=live&sid=test` lagao —
   `{"live":1}` dikhna chahiye.

Jab tak yeh nahi karoge, site par sirf "total visitors" dikhega — "online now" apne aap
chhupa rehta hai (3 failed tries ke baad ping bhi band ho jaata hai), kuch tootta nahi.

Note: Apps Script free quota chhoti-medium traffic ke liye kaafi hai. Agar kabhi ek saath
100+ log site par rehne lagein to ping interval badha dena (`index.html` me `BEAT = 45000`).

## 7. Naye features (is update me)

- **₹/$ auto-pricing** — India ke bahar ke visitors ko templates aur plans
  USD me dikhte hain, Indian visitors ko ₹ me. Kuch nahi karna, auto hai.
- **Notify Me (waitlist)** — jab tak Gumroad link nahi daala, har template
  card par email box dikhta hai. Emails Sheet ke "Waitlist" tab me jaati hain.
  Launch ke din inhe discount code ke saath mail karna.
- **Calendar booking** — cal.com par FREE account banao, apna link
  `index.html` me `var BOOKING` ke `calLink` me daalo — "Claim Free Audit" /
  "Get Started" buttons seedha calendar kholenge. Khaali chhodo to form khulega.
- **Google Analytics + Clarity** — `index.html` me `var ANALYTICS` me sirf ID bharo
  (`ga4:'G-XXXX'`, `clarity:'abcd1234'`). Script tag apne aap load hota hai.
- **privacy.html** — repo me push karo (AdSense approval ke liye zaroori hai).
  Footer me link already hai.
- **404.html** — repo me push karo, GitHub Pages ise khud use karega.
- **Reviews section wapas** — "★ Review us on Google" button ke saath (tumhara
  g.page review link already set hai — yahi link purane clients ko WhatsApp
  karo). Jab Google par reviews aa jayein, `GOOGLE_REVIEWS` me placeId + apiKey
  bharo to reviews site par AUTO dikhengi. Fake testimonials nahi rakhe.
- **DAX Cheat Sheet (lead magnet)** — Templates ke niche free PDF section hai.
  Visitor email deta hai → PDF download hota hai → email Waitlist tab me +
  auto-reply jaati hai. `dax-cheatsheet.pdf` repo root me push karna zaroori hai.
- **UTM tracking** — jab bhi link share karo, aage `?utm_source=linkedin` (ya
  twitter/instagram) laga do — Visits tab ke "src" column me dikhega kaunsa
  platform traffic laya. E.g.: `https://www.analystvarun.com/?utm_source=linkedin`
- **Template screenshots** — `PRODUCTS` me har item ka `img:''` hai. Apne
  dashboard ka 16:9 screenshot (approx 1200×675) `images/templates/` me daalke
  path bharo, e.g. `img:'images/templates/sales.webp'` — card par preview aa
  jayega. Khaali chhodo to sirf icon dikhta hai (kuch nahi tootta).

## 8. AdSense — HATA DIYA (20 Sept 2026)

> Services bechne wali site par ads professional nahi lagte; dono ad slots aur script hata di. Niche ka text sirf reference hai.

Pehle jaisa hi — `<head>` me commented script hai, approval ke baad `ca-pub` ID
daalke comment hatao aur dono `ad-box` divs se `hidden` class hatao.
5,000+ monthly visitors se pehle mat lagao.

## 9. Social share image

`og-cover.png` ab har WhatsApp/LinkedIn/Twitter share par preview me dikhega.
Deploy ke baad [opengraph.xyz](https://www.opengraph.xyz) par apna URL daal ke
check kar lena. Design badalna ho to 1200×630 px ki koi bhi PNG isi naam se
replace kar do.

## 10. Testimonials (manual kaam — sirf tum kar sakte ho)

Abhi testimonials anonymous hain ("Manager", "Stakeholder") — clients ko ye
fake lag sakte hain. Apne purane managers/colleagues se LinkedIn recommendation
maango, phir `index.html` me `var TST` me real naam + designation daal do.
Best fix: Google Business Profile banao (Section 4) — verified reviews sabse
zyada trust deti hain.

## Deploy

Upar "Repo me kya rakhna hai" wali saari files push karo, delete wali delete
karo — bas.

---

## Redesign notes (September 2026)

- **Look:** "Midnight Emerald & Gold" — deep green-black `#060B0A`, champagne gold `#E8C15A`
  (buttons + emphasis), emerald `#34D8A4` (charts / data). Saare colours `index.html` ke top par
  `:root{...}` me hain; ek jagah badlo, poori site badal jaati hai.
- **Font self-hosted hai** (`/fonts`): Geist (SIL Open Font License). Google Fonts ka koi request
  nahi jaata. `geist-rupee.woff2` sirf ₹ sign ke liye hai — delete mat karna.
- **Scroll reveal:** sections halka sa fade-up hote hain (ek baar). Band karna ho to `index.html`
  me "reveal on scroll" wala block hata do — kuch aur nahi tootega.
- **Hero report** (`var Report` in `index.html`) sample data par chalta hai. Region / category
  ke naam ya numbers badalne ho to `REGIONS`, `CATS`, `BASE` arrays edit karo.
- **PLANS:** highlighted plan ke liye ab `pop:true` likho (purane `cls` / `tagc` / `ctac` hata diye).
- **SERVICES:** `f` me sirf amount likho (`'₹2K'`) — "from" site khud lagati hai.
- **Naya project add karna:** `var PROJECTS` me ek line jodo. `images/projects/` me 6 thumbnails
  abhi unused hain (blinkit, ipl, ola, Spotify, social-media-Performance, weather) — bas live
  Power BI link chahiye. `feat:true` wala project sabse upar bada dikhta hai.
- **Support button (UPI / Buy Me a Coffee)** ab free DAX cheat sheet wale section ke niche hai.
- **Visitor counter:** bottom-left pill + footer, dono me Total aur Live (section 6 dekho).
- **Reviews section** ka heading tabhi dikhta hai jab `GOOGLE_REVIEWS` me `placeId` + `apiKey`
  bhare hon aur reviews load ho jaayein. Tab tak sirf "Review us on Google" button dikhta hai.
- `images/varun photo.webp` (space wala naam) ab use nahi hota — repo se delete kar sakte ho.

---

## Content jo SIRF TUM bhar sakte ho (site ka sabse bada upgrade)

Sab kuch `index.html` ke script ke top par hai. Jo khaali hai woh site par dikhta hi nahi —
adha-adhura kuch nahi dikhega.

| Kya | Search for | Kya karna hai |
|---|---|---|
| Free meeting link | `var BOOKING` | cal.com par free account → "30 min call" event → link paste karo. Khaali = "Book a free call" WhatsApp par pre-filled message kholta hai. |
| Professional email | `var CONTACT` | `hello@analystvarun.com` jaisa email banao (Cloudflare Email Routing / Zoho free) aur yahan likho — poori site update ho jaati hai. |
| Analytics | `var ANALYTICS` | GA4 ID + Microsoft Clarity ID (dono free). Search Console alag se verify karna. |
| Case studies | `var CASES` | 2–3 real client kahaniyan: problem → kya banaya → result number. Example comment me hai. Client ka naam chhupa sakte ho. **Jhootha number mat likhna.** |
| Testimonials | `var TESTIMONIALS` | LinkedIn recommendations / client quotes (unki permission se). Google reviews API set ho to woh inhe replace kar dete hain. |
| Baaki 6 dashboards | `var MORE_PROJECTS` | Har ek ke `link` me live Power BI URL daalo — tile clickable ho jaati hai. Abhi click par sirf bada preview khulta hai. |
| Credentials | `var CREDENTIALS` | MBA rank image bada, baaki chhote thumbnails. Jo nahi dikhana use array se hata do. |
| International pricing | `var PLANS` → `priceU` | India ke bahar ke visitors ko abhi "Custom quote" dikhta hai (services par bhi, aur budget dropdown chhup jaata hai). Fixed USD dikhana ho to `priceU:'$149'` jaisa likh do. India me ₹ pricing same hai. |

