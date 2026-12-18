const dashboard = (() => {
  const $ = (id) => document.getElementById(id);
  const elem = (tag, text, cls) => {
    const e = document.createElement(tag);
    if (text != null) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };
  let state,
    request,
    visible,
    fileURL,
    version = 0;
  const names = {
    availability: "Hero availability",
    joining: "Recruiter joining time",
    testimonial: "Prem Gill · approved quote",
  };
  for (const [prefix, titles] of Object.entries({
    project: ["ATM", "Elections", "Zomato", "Education"],
    client: ["Absolute Barbecues", "Channelplay", "Campaign Booster"],
    role: ["TCS", "Gleuhr", "AGL", "Varahe"],
    quote: [
      "Power BI",
      "DAX",
      "ETL",
      "Modeling",
      "SQL",
      "Deployment",
      "Audit",
      "Single dashboard",
      "Full BI",
    ],
  }))
    titles.forEach((name, i) => (names[prefix + i] = prefix + " · " + name));
  for (const [k, v] of Object.entries(names)) $("field").add(new Option(v, k));
  const choose = () => {
    const key = $("field").value;
    $("copy").maxLength = key === "availability" ? 45 : key.startsWith("client") ? 650 : 360;
    $("copy").value = state.content[key] ?? defaults[key] ?? "";
    $("saved").textContent = "";
  };
  const defaults = {
    "availability": "Open to BI roles · Immediate joining",
    "project0": "Pick an ATM and compare its transaction volume with its maintenance costs.",
    "project1": "Choose a constituency to see turnout, candidate vote shares and postal votes.",
    "project2": "Compare the mix of restaurants, cuisines and ratings by city.",
    "project3": "Track enquiry-to-enrolment conversion, commission, marketing channels, university partners and office performance across Dubai, London and Manchester.",
    "client0": "I joined as a permanent employee and built Power BI dashboards from scratch for 21 outlets. I used SAP and Excel data to compare financial performance and growth, then presented the results directly to the CFO. I automated refreshes and used Power Automate to email weekly and monthly PDFs. That saved reporting time and reduced confusion over which spreadsheet to use.",
    "client1": "As a permanent Channelplay employee assigned to Nykaa, I handled hourly, daily, weekly and monthly sales reporting across North, South, East and West India. I closed sales each day, tracked individual targets, calculated incentives and bonuses, and monitored offers. I used Tableau data, Excel, Power Query, VBA and Power BI to automate reports for sales and zonal managers. I presented directly to the Sales Director.",
    "client2": "I manage 15 pages and run Meta ads, from campaign setup and audience targeting to budgets and optimisation. I compare organic and paid results, track competitors and recommend what to try next. My dashboards cover reach, views, engagement, follower growth, spend, CTR and CPC.",
    "testimonial": "“What I value most about Varun is his honesty. He is someone I can trust completely.”",
    "role0": "Senior Associate",
    "role1": "Power BI Developer",
    "role2": "Power BI Developer",
    "role3": "Business Intelligence Consultant",
    "quote0": "Request a Quote →",
    "quote1": "Request a Quote →",
    "quote2": "Request a Quote →",
    "quote3": "Request a Quote →",
    "quote4": "Request a Quote →",
    "quote5": "Request a Quote →",
    "quote6": "Report review",
    "quote7": "One report",
    "quote8": "End to end",
    "joining": "Immediate joining"
};
  $("field").onchange = choose;
  function panel(label) {
    const a = elem("article");
    a.append(elem("small", label));
    return a;
  }
  const row = (label, value) => {
    const r = elem("div", null, "row");
    r.append(elem("div", label), elem("span", value));
    return r;
  };
  function bars(title, entries) {
    const a = panel(title),
      max = Math.max(1, ...entries.map((x) => x.n));
    for (const { label, n } of entries) {
      const p = elem("progress");
      p.max = max;
      p.value = n;
      p.setAttribute("aria-label", label);
      a.append(row(label, n.toLocaleString()), p);
    }
    if (!entries.length) a.append(elem("p", "No activity in this period."));
    return a;
  }
  async function report() {
    const current = ++version;
    const days = +$("period").value;
    $("report-note").textContent = "Loading…";
    $("charts").replaceChildren();
    try {
      const data = await request("private/stats?days=" + days);
      if (current !== version || !state) return;
      const date = (i) => new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      const sum = (k) => data.days.reduce((a, b) => a + b[k], 0);
      const hit = (k) => data.actions.find((x) => x.label === k)?.n || 0;
      const total = elem("div", null, "totals");
      const pageNames = {
        home: "Homepage", library: "Library", "atm-analytics": "ATM",
        "election-analysis": "Election", "restaurant-analytics": "Zomato",
        "education-recruitment": "Education", "absolute-barbecues": "Absolute Barbecues", "crm-automation": "CRM automation", "bi-performance": "Performance guide", "power-bi-services": "Services", unknown: "Earlier views · page unknown"
      };
      for (const [title, num] of [
        ["Daily visitors · sum", sum("visitors")],
        ["Page views", sum("n")],
        ["Dashboard opens", hit("viewer")],
        ["Résumé downloads · clicks", hit("download")],
        ["Email clicks", hit("email")],
        ["WhatsApp clicks", hit("whatsapp")],
        ["Saved enquiries", data.enquiries[0].n],
        ["Open follow-ups", state.leads.filter((l) => l.followup && l.status !== "Closed").length],
      ]) {
        const a = panel(title);
        a.append(elem("strong", num.toLocaleString()));
        total.append(a);
      }
      const trend = panel("Daily page views · " + sum("n") + " total");
      const series = Array.from(
        { length: days },
        (_, i) => data.days.find((x) => x.label === date(days - 1 - i))?.n || 0,
      );
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 960 180");
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", "Daily page views " + series.join(", "));
      const line = document.createElementNS(svg.namespaceURI, "polyline");
      line.setAttribute(
        "points",
        series
          .map((v, i) => (i * 960) / (days - 1) + "," + (170 - (158 * v) / Math.max(1, ...series)))
          .join(" "),
      );
      line.setAttribute("stroke", "#ff8655");
      line.setAttribute("stroke-width", "4");
      line.setAttribute("fill", "none");
      svg.append(line);
      trend.append(svg, row(date(days - 1), date(0)));
      const group = elem("div", null, "panels");
      const regions = new Intl.DisplayNames(["en"], { type: "region" });
      const list = (map) => Object.entries(map).map(([k, label]) => ({ label, n: hit(k) }));
      group.append(
        bars("Page views by page", data.pages.map(x => ({ ...x, label: pageNames[x.label] || "Unknown" }))),
        bars("Traffic sources", data.sources),
        bars(
          "Countries",
          data.countries.map((x) => ({
            ...x,
            label: /^[A-Z]{2}$/.test(x.label) && x.label !== "XX" ? regions.of(x.label) : "Unknown",
          })),
        ),
        bars(
          "Report clicks",
          list({ atm: "ATM", election: "Election", food: "Zomato", education: "Education", barbecues: "Absolute Barbecues" }),
        ),
        bars("Device width", data.devices),
        bars(
          "Actions",
          list({
            recruiter: "Recruiter view",
            preview: "Résumé preview",
            download: "Résumé download",
            ...(hit("resume") ? { resume: "Earlier résumé clicks" } : {}),
            enquiry: "Enquiry form",
            linkedin: "LinkedIn",
            github: "GitHub",
            whatsapp: "WhatsApp",
            call: "Booking link",
            email: "Email",
            dax: "DAX PDF",
          }),
        ),
      );
      const engagement = panel("Engagement");
      const time = data.actions.find((x) => x.label === "time")?.seconds || 0;
      engagement.append(
        elem("h2", sum("n") ? Math.round(time / sum("n")) + "s per view" : "No views yet"),
        row("Scrolled halfway", hit("halfway")),
        row("Dashboard opens", hit("viewer")),
        elem("p", "Time counts when the page is visible. Scroll counts once per load. New metrics start with this update. Follow-ups include all dates."),
      );
      group.append(engagement);
      $("charts").append(total, trend, group);
      $("report-note").textContent =
        "UTC · Cookieless site counts include visitors who decline Google cookies, except those who opt out of site statistics or use DNT or GPC. Daily visitor estimates reset each day and may group shared networks. Saved enquiries count inbox records independently.";
    } catch (e) {
      if (current === version) $("report-note").textContent = e.message;
    }
  }
  function tab(key) {
    for (const b of document.querySelectorAll("[data-pane]")) {
      const active = b.dataset.pane === key;
      $(b.dataset.pane).hidden = !active;
      b.setAttribute("aria-pressed", String(active));
    }
    if (key === "reports") report();
    if (key === "editor") choose();
  }
  document.querySelectorAll("[data-pane]").forEach((b) => (b.onclick = () => tab(b.dataset.pane)));
  $("reloadStats").onclick = $("period").onchange = report;
  $("export").onclick = () => {
    const fields = [
      "person",
      "email",
      "intent",
      "company",
      "role",
      "work",
      "service",
      "timeline",
      "budget",
      "topic",
      "message",
    ];
    const cell = (value) => {
      let s = String(value ?? "");
      if (/^[\s]*[=+@-]/.test(s)) s = "'" + s;
      return '"' + s.replaceAll('"', '""') + '"';
    };
    const text = [
      ["Reference", "UTC", "Status", "Follow-up", ...fields],
      ...visible().map((x) => [
        x.ref,
        new Date(x.created * 1000).toISOString(),
        x.status,
        x.followup,
        ...fields.map((k) => x.body[k]),
      ]),
    ]
      .map((r) => r.map(cell).join(","))
      .join("\r\n");
    const a = elem("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff", text], { type: "text/csv" }));
    a.download = "enquiries.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  $("publish").onclick = async () => {
    const field = $("field").value,
      value = $("copy").value.trim();
    if (!confirm("Publish " + names[field] + " on the public website?")) return;
    try {
      await request("private/content", { field, value });
      state.content[field] = field === "testimonial" ? value : value || defaults[field];
      $("saved").textContent = "Published. Reload the portfolio to view your update.";
    } catch (e) {
      $("saved").textContent = e.message;
    }
  };
  function resetFile() {
    if (fileURL) URL.revokeObjectURL(fileURL);
    fileURL = null;
    $("inspect").hidden = true;
    $("upload").disabled = true;
  }
  $("resume").onchange = () => {
    resetFile();
    const f = $("resume").files[0];
    if (!f || f.type !== "application/pdf" || f.size > 1500000) {
      $("saved").textContent = "Choose a PDF under 1.5 MB.";
      return;
    }
    fileURL = URL.createObjectURL(f);
    $("inspect").href = fileURL;
    $("inspect").hidden = false;
    $("upload").disabled = false;
    $("saved").textContent = "";
  };
  $("upload").onclick = async () => {
    if (!fileURL || !confirm("Replace the public résumé PDF for all visitors?")) return;
    try {
      const r = await fetch("/api/private/resume", {
        method: "POST",
        headers: { "X-Portfolio": "1", "Content-Type": "application/pdf" },
        body: $("resume").files[0],
      });
      if (!r.ok)
        throw Error(
          r.status === 401 ? "Sign in again." : "Upload failed. Use a plain, unencrypted PDF under 1.5 MB.",
        );
      resetFile();
      $("resume").value = "";
      $("saved").textContent = "Public résumé updated.";
    } catch (e) {
      $("saved").textContent = e.message;
    }
  };
  return {
    load(data, api, getVisible) {
      state = data;
      request = api;
      visible = getVisible;
      $("delivery-state").textContent = data.mail
        ? "Email delivery configured. Check notification status in Inbox."
        : "Delivery inactive. A verified sender and provider credentials are required. Enquiries still reach the inbox.";
      tab("messages");
    },
    clear() {
      ++version;
      state = null;
      visible = null;
      resetFile();
      $("resume").value = $("copy").value = $("saved").textContent = $("due").textContent = "";
      $("charts").replaceChildren();
    },
  };
})();
