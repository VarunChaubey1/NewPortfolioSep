(() => {
  if (navigator.doNotTrack === "1" || navigator.globalPrivacyControl) return;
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
    fetch("/api/activity", {
      method: "POST",
      credentials: "omit",
      keepalive: true,
      headers: { "Content-Type": "application/json", "X-Portfolio": "1" },
      body: JSON.stringify({ action, source, device, seconds }),
    }).catch(() => {});
  }
  send("view");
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
  const ids = ["atm", "election", "food", "education"];
  document.addEventListener(
    "click",
    (event) => {
      const el = event.target.closest("a,button");
      if (!el) return;
      if (el.matches("#draft,#send-mail")) return send("email");
      if (el.matches("#chat,#send-chat")) return send("whatsapp");
      const href = el.getAttribute("href") || "";
      const card = el.closest(".published-card");
      if (card) return send(ids[[...document.querySelectorAll(".published-card")].indexOf(card)]);
      if (el.hasAttribute("data-recruiter")) return send("recruiter");
      if (el.hasAttribute("data-enquiry")) return send("enquiry");
      if (href.includes("app.powerbi.com")) {
        const i = [
          "atm-analytics",
          "election-analysis",
          "restaurant-analytics",
          "education-recruitment",
        ].indexOf(location.pathname.slice(1));
        if (i >= 0) send(ids[i]);
        return;
      }
      for (const [part, key] of Object.entries({
        "Resume.pdf": "resume",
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
