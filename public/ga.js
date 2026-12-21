(() => {
  const id = "G-H2CCVQ2DYX";
  const key = "av.ga4.v1";
  const blocked = navigator.doNotTrack === "1" || navigator.globalPrivacyControl;
  const page = document.querySelector('link[rel="canonical"]').href;
  const path = new URL(page).pathname;
  const policy = path.startsWith("/privacy");
  const projects = ["/atm-analytics", "/restaurant-analytics", "/education-recruitment", "/bi-performance", "/semantic-modeling", "/crm-automation","/reporting-automation","/marketing-analytics"];
  let active = false;
  function read() {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function project(slug, surface) {
    if (projects.includes(slug)) window.gtag("event", "project_view", {project_id: slug.slice(1), surface});
  }
  function start() {
    if (active || blocked || policy || window.gtag) return;
    // Enhanced measurement can read the address directly, including search terms.
    if (location.search) history.replaceState(history.state, "", location.pathname + location.hash);
    active = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    const tag = window.gtag;
    tag("consent", "default", {analytics_storage:"granted", ad_storage:"denied",
      ad_user_data:"denied", ad_personalization:"denied"});
    tag("js", new Date());
    tag("config", id, {
      page_location: page,
      page_referrer: document.referrer ? new URL(document.referrer).origin : "",
      allow_google_signals: false, allow_ad_personalization_signals: false,
      allow_enhanced_conversions: false, cookie_expires: 15552000
    });
    project(path, "brief");
    if (path === "/recruiter") tag("event", "recruiter_view_open");
    if (projects.includes(path)) tag("event", "case_study_open");
    document.addEventListener("av:saved", () => tag("event","contact_submit"));
    document.addEventListener("av:case", () => tag("event","case_study_open"));
    document.addEventListener("av:saved", () => tag("event", "generate_lead"));
    document.addEventListener("click", e => {
      const el = e.target.closest("a,button");
      if (!el) return;
      if (el.hasAttribute("data-recruiter")) tag("event","recruiter_view_open");
      if (el.matches('a[href^="https://www.linkedin.com/"]')) tag("event","linkedin_click");
      if (el.matches('.power-actions button,a[href^="https://app.powerbi.com/view"]')) tag("event","dashboard_open");
      if (el.matches('[data-enquiry="client"],a[href="/#project-brief"]')) tag("event","quote_request");
      if (el.matches('a[download][href$="Varun-Chaubey-Resume.pdf"]')) tag("event","resume_download");
      if (el.matches('#send-mail,#draft,a[href^="mailto:"]')) tag("event","email_click");
      if (el.matches('#send-chat,#chat,a[href^="https://wa.me/"]')) tag("event","whatsapp_click");
    }, true);
    const script = document.createElement("script");
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    script.async = true;
    document.head.append(script);
  }
  function apply(choice) {
    if (choice === "yes" && !blocked) return start();
    window["ga-disable-" + id] = true;
    for (const name of ["_ga", "_ga_" + id.slice(2)]) {
      for (const scope of ["", " domain=analystvarun.com;", " domain=www.analystvarun.com;"])
        document.cookie = name + "=; Max-Age=0; path=/;" + scope;
    }
    if (active) location.reload();
  }
  const settings = document.querySelector("#ga-settings");
  if (blocked) {
    settings.hidden = true;
    apply("no");
    return;
  }
  const box = document.createElement("aside");
  box.id = "ga-choice";
  box.setAttribute("aria-label","Analytics cookies");
  box.innerHTML = '<strong>Google Analytics cookies</strong><p>Allow Google Analytics to measure visits and clicks? The checkbox below controls separate site statistics. <a href="/privacy" target="_blank" rel="noopener">Privacy policy</a></p><div><button type="button">Decline Google</button><button type="button">Allow Google</button></div>';
  const stats = document.createElement("input");
  stats.type = "checkbox";
  const label = document.createElement("label");
  label.append(stats, " Count visits and actions without cookies");
  box.querySelector("div").before(label);
  const refresh = () => {
    try { stats.checked = localStorage.getItem("av.stats.off") !== "1"; }
    catch { stats.checked = !window.portfolioOptOut; }
  };
  refresh();
  stats.onchange = () => {
    window.portfolioOptOut = !stats.checked;
    try { localStorage.setItem("av.stats.off", stats.checked ? "0" : "1"); } catch {}
  };
  document.body.append(box);
  box.hidden = policy || !!read();
  let returnFocus = false;
  settings.setAttribute("aria-controls", box.id);
  settings.setAttribute("aria-expanded", String(!box.hidden));
  function dismiss() {
    box.hidden = true;
    settings.setAttribute("aria-expanded", "false");
    if (returnFocus) settings.focus({preventScroll:true});
    returnFocus = false;
  }
  box.addEventListener("keydown", event => {
    if (event.key === "Escape") dismiss();
  });
  settings.onclick = () => {
    if (returnFocus && !box.hidden) return dismiss();
    returnFocus = true;
    settings.setAttribute("aria-expanded", "true");
    refresh();
    box.hidden = false;
    box.querySelector("button").focus();
  };
  box.querySelectorAll("button").forEach((button, i) => {
    button.onclick = () => {
      const choice = i ? "yes" : "no";
      try { localStorage.setItem(key, choice); } catch {}
      dismiss();
      window["ga-disable-" + id] = !i;
      apply(choice);
    };
  });
  addEventListener("storage", e => {
    if (e.key === "av.stats.off") { window.portfolioOptOut = e.newValue === "1"; refresh(); }
    if (e.key === key || !e.key) {
      box.hidden = policy || !!read();
      settings.setAttribute("aria-expanded", String(!box.hidden));
      window["ga-disable-" + id] = read() !== "yes";
      apply(read());
    }
  });
  addEventListener("pageshow", e => {
    if (e.persisted && active && read() !== "yes") apply("no");
  });
  if (read()) apply(read());
})();
