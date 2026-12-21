(() => {
  if (navigator.doNotTrack === "1" || navigator.globalPrivacyControl) return;
  const page = new URL(document.querySelector('link[rel="canonical"]').href).pathname.slice(1) || "home";
  // Respect preferences saved by visitors on the previous banner.
  function optedOut() {
    try { return localStorage.getItem("av.stats.off") === "1"; }
    catch { return false; }
  }
  const ref = document.referrer ? new URL(document.referrer).hostname : "";
  const source = !ref
    ? "Direct"
    : ref === location.hostname
      ? "Internal"
      : /(^|\.)google\.[a-z.]+$/.test(ref)
        ? "Google"
        : /(^|\.)linkedin\.com$|^lnkd.in$/.test(ref)
          ? "LinkedIn"
          : /(^|\.)github\.com$/.test(ref)
            ? "GitHub"
            : /(^|\.)bing\.com$/.test(ref)
              ? "Bing"
              : "Other";
  const device = matchMedia("(max-width: 600px)").matches
    ? "Mobile"
    : matchMedia("(max-width: 1024px)").matches
      ? "Tablet"
      : "Desktop";
  function send(action, seconds) {
    if (window.portfolioOptOut || optedOut()) return;
    fetch("/api/activity", {
      method: "POST",
      credentials: "omit",
      keepalive: true,
      headers: { "Content-Type": "application/json", "X-Portfolio": "1" },
      body: JSON.stringify({ action, page, source, device, seconds }),
    }).catch(() => {});
  }
  send("view");
  document.addEventListener("av:dashboard",e=>{
    const action = {"report-education":"education","report-atm":"atm","report-spotify":"spotify",
      "report-barbeque":"barbecues","report-ola":"ola","report-zomato":"food"}[e.detail];
    if (action) send(action);
  });
  let halfway = false;
  document.addEventListener("scroll", () => {
    if (halfway || scrollY <= 0) return;
    const distance = document.documentElement.scrollHeight - innerHeight;
    if (distance > 0 && scrollY >= distance / 2) {
      halfway = true;
      send("halfway");
    }
  }, { passive: true });
  for (const action of ["review", "failed", "case"]) {
    document.addEventListener("av:" + action, () => send(action));
  }
  let start = document.hidden ? null : performance.now();
  function flush() {
    if (start !== null) {
      const seconds = Math.round((performance.now() - start) / 1000);
      if (seconds > 0) send("time", seconds);
      start = null;
    }
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) flush();
    else start = performance.now();
  });
  addEventListener("pagehide", flush);
  addEventListener("pageshow", (e) => {
    if (e.persisted) start = performance.now();
  });

  document.addEventListener(
    "click",
    (event) => {
      const el = event.target.closest("a,button");
      if (!el) return;
      // Match the existing report counters. Never send the Microsoft sharing URL.
      const report = el.closest(".power-card");
      if (report) {
        const action = { "report-spotify": "spotify", "report-ola": "ola",
          "report-barbeque": "barbecues", "report-atm": "atm", "report-elections": "election",
          "report-zomato": "food", "report-education": "education" }[report.id];
        if (action) return send(action);
      }
      if (el.matches("#draft,#send-mail")) return send("email");
      if (el.matches("#chat,#send-chat")) return send("whatsapp");
      if (el.matches('a[download][href$="Varun-Chaubey-Resume.pdf"]')) return send("download");
      if (el.matches('a[href$="Varun-Chaubey-Resume.pdf"]')) return send("preview");
      const href = el.getAttribute("href") || "";
      if (el.hasAttribute("data-recruiter")) return send("recruiter");
      if (el.hasAttribute("data-enquiry")) return send("enquiry");
      if (el.hasAttribute("data-case")) return send("case");
      if (href === "/training") return send("training");
      for (const [part, key] of Object.entries({
        "dax-cheatsheet.pdf": "dax",
        "linkedin.com": "linkedin",
        "github.com": "github",
        "wa.me": "whatsapp",
        "cal.com": "call",
        "mailto:": "email",
      }))
        if (href.includes(part)) {
          send(key);
          break;
        }
    },
    true,
  );
})();
