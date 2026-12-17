(() => {
  "use strict";
  const $ = (s) => document.querySelector(s),
    $$ = (s) => Array.from(document.querySelectorAll(s));
  let paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sceneState = (window.portfolioScene = { progress: 0, paused });
  let progress = 0;
  let chapterIndex;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ease = (x) => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  };
  const projects = [
    {
      title: "A faster executive dashboard",
      sub: "Gleuhr Wellness · Power BI / Fabric",
      tag: "01 / Dashboard performance",
      intro: "At Gleuhr, opening the executive dashboard took three minutes.",
      items: [
        "I rebuilt the semantic model and rewrote the DAX measures.",
        "I migrated workloads to Direct Lake in Microsoft Fabric. The dashboard opened in under 30 seconds for 80+ users.",
        "Separately, paginated reports and automated publishing reduced reporting turnaround from one full day to under 30 minutes.",
      ],
      stack: "Power BI · Microsoft Fabric · DAX Studio · DAX · RLS",
    },
    {
      title: "How I synced CRM records",
      sub: "CRM automation · Python / PostgreSQL",
      tag: "02 / Data pipelines",
      intro: "The CRM model supports over a million records. A sync processes between 60,000 and 700,000 records.",
      items: [
        "Processed 60K–700K records per execution using batch processing.",
        "Implemented retry mechanisms and structured logging for reliability.",
        "Used full and incremental loads to keep the reporting model up to date.",
      ],
      stack: "Python · REST APIs · PostgreSQL · SQL · Power Query",
    },
    {
      title: "From ten build days to six",
      sub: "AGL – Hakuhodo · Semantic modeling",
      tag: "03 / Semantic models",
      intro: "I used the same DAX library and report theme across dashboard builds.",
      items: [
        "Designed optimized star schemas and composite models for datasets containing 2M+ records.",
        "Built a Git-versioned DAX library and standardized report themes, cutting dashboard build time by 40%.",
        "Managed Dev/Test/Prod deployment pipelines across six concurrent client accounts.",
      ],
      stack: "Power BI · SQL · DAX · Star Schema · Git",
    },
    {
      title: "Tracking payroll tickets",
      sub: "Tata Consultancy Services · Service analytics",
      tag: "04 / Governed reporting",
      intro: "The Payroll Advisory and Reward team needed to track backlog, resolution time and SLA adherence.",
      items: [
        "Built dashboards tracking volume, status, priority and ageing across 50+ monthly client tickets.",
        "Defined ticket KPIs for self-service tracking of resolution time, backlog and SLA adherence for 10 stakeholders.",
        "Implemented Row-Level Security and data validation to restrict access to authorized client data.",
      ],
      stack: "Power BI · Semantic Models · Power Query · SQL · RLS",
    },
  ];
  const svg = (body) =>
    `<svg viewBox="0 0 480 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Project overview">${body}</svg>`;
  const base = `<rect x="18" y="20" width="444" height="260" rx="12" fill="#0f1110" stroke="#ffffff39"/><path d="M18 49H462" stroke="#ffffff23"/><circle cx="36" cy="35" r="3" fill="#ff7849"/><circle cx="47" cy="35" r="3" fill="#777"/><circle cx="58" cy="35" r="3" fill="#777"/>`;
  const txt = (x, y, s, size = 12, fill = "#eae6da", weight = 400) =>
    `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" fill="${fill}" font-weight="${weight}">${s}</text>`;
  const arts = [
    svg(
      base +
        txt(34, 75, "PERFORMANCE / BEFORE &amp; AFTER", 10, "#a6a39b") +
        txt(34,130,"3 min",43,"#eeeae1",700)+txt(254,130,"&lt;30 s",43,"#ff875a",700)+
        txt(34,163,"BEFORE",12)+txt(254,163,"AFTER",12)+txt(34,220,"DAX  /  DIRECT LAKE",16,"#ff9067")+txt(34,247,"80+ BUSINESS USERS",11),
    ),
    svg(
      base +
        txt(34, 75, "DATA MOVEMENT / ETL", 10, "#9cb8aa") +
        txt(34, 128, "700K", 49, "#a1e4bf", 700) +
        txt(36, 147, "RECORDS PER EXECUTION · MAX", 10, "#9cb8aa") +
        `<g fill="#152b23" stroke="#76c6a0"><rect x="36" y="183" width="101" height="59" rx="6"/><rect x="190" y="183" width="101" height="59" rx="6"/><rect x="343" y="183" width="101" height="59" rx="6"/><path d="M137 212H190M291 212H343" stroke-dasharray="5 5"/></g>` +
        txt(55, 216, "CRM / API", 13) +
        txt(204, 216, "TRANSFORM", 12) +
        txt(354, 216, "POSTGRES", 12),
    ),
    svg(
      base +
        txt(34,75,"DASHBOARD BUILD TIME",12)+txt(34,126,"10 days",35)+txt(34,205,"6 days",35,"#ff9569")+
        '<rect x="34" y="140" width="390" height="9" rx="4" fill="#eeeae1"/><rect x="34" y="220" width="234" height="9" rx="4" fill="#ff7849"/>'+txt(34,255,"REUSABLE DAX LIBRARY + REPORT THEME",11),
    ),
    svg(
      base +
        txt(34, 75, "TICKET OPERATIONS / GOVERNED BI", 10, "#d3c7a0") +
        txt(34, 128, "50+", 46, "#e9d18b", 700) +
        txt(34, 147, "MONTHLY CLIENT TICKETS", 10, "#d3c7a0") +
        txt(256, 128, "10", 46, "#e9d18b", 700) +
        txt(256, 147, "STAKEHOLDERS", 10, "#d3c7a0") +
        `<g fill="#343124" stroke="#776b42"><rect x="34" y="177" width="126" height="67" rx="5"/><rect x="177" y="177" width="126" height="67" rx="5"/><rect x="320" y="177" width="124" height="67" rx="5"/></g>` +
        txt(53, 207, "BACKLOG", 13) +
        txt(199, 207, "SLA", 13) +
        txt(340, 207, "AGEING", 13) +
        txt(53, 227, "KPI", 10, "#d3c7a0") +
        txt(199, 227, "KPI", 10, "#d3c7a0") +
        txt(340, 227, "KPI", 10, "#d3c7a0"),
    ),
  ];
  $("#work-grid").innerHTML = projects
    .map(
      (p, i) =>
        `<button class="project reveal" data-project="${i}" aria-haspopup="dialog"><div class="project-art art${i + 1}"><span class="art-label">0${i + 1} / ${p.tag.split(" / ")[1].toUpperCase()}</span><div class="art-content" aria-hidden="true">${arts[i]}</div><span class="art-corner">CASE STUDY <i aria-hidden="true" class="diagonal"></i></span></div><div class="project-meta"><div><h3>${p.title}</h3><p>${p.sub}</p></div><span class="arrow"><i aria-hidden="true" class="diagonal"></i></span></div></button>`,
    )
    .join("");
  const dialog = $("#case");
  const goals = [
    "Bring a roughly 12-second dashboard load time down for a reporting portal serving 80+ users.",
    "Move CRM batches of up to 700,000 records into PostgreSQL and make failed runs traceable.",
    "Keep metrics consistent across six client accounts while reducing delivery time.",
    "Give payroll teams a current view of overdue tickets while protecting confidential records.",
  ];
  let current = 0;
  function showCase(index) {
    current = (index + projects.length) % projects.length;
    const p = projects[current];
    $("#challenge").textContent = goals[current];
    $("#case-tag").textContent = p.tag;
    $("#case-title").textContent = p.title;
    $("#case-intro").textContent = p.intro;
    $("#case-items").replaceChildren(
      ...p.items.map((t) => {
        const li = document.createElement("li");
        li.textContent = t;
        return li;
      }),
    );
    $("#case-stack").textContent = p.stack;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    $("#case-title").tabIndex = -1;
    $("#case-title").focus({ preventScroll: true });
  }
  $("#case-prev").onclick = () => showCase(current - 1);
  $("#case-next").onclick = () => showCase(current + 1);
  $$("[data-project]").forEach((b) => {
    b.addEventListener("click", () => showCase(+b.dataset.project));
    const art = b.querySelector(".art-content");
    b.addEventListener("pointermove", (e) => {
      if (paused || e.pointerType === "touch") return;
      const r = b.getBoundingClientRect();
      art.style.transform = `rotateX(${(0.5 - (e.clientY - r.top) / r.height) * 26}deg) rotateY(${((e.clientX - r.left) / r.width - 0.5) * 30}deg) scale(1.04)`;
    });
    b.addEventListener("pointerleave", () => (art.style.transform = ""));
  });
  $("#close").onclick = $("#close2").onclick = () => dialog.close();
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        dialog.close();
    }
  });
  $("#menu").onclick = () => {
    const open = $("#navlinks").classList.toggle("open");
    $("#menu").setAttribute("aria-expanded", String(open));
    if (open) $("#navlinks a").focus({ preventScroll: true });
  };
  $$(".navlinks a").forEach(
    (a) =>
      (a.onclick = () => {
        $("#navlinks").classList.remove("open");
        $("#menu").setAttribute("aria-expanded", "false");
      }),
  );
  $("#copy").onclick = async () => {
    const address = $("#contact .email").href.slice("mailto:".length);
    try {
      await navigator.clipboard.writeText(address);
      $("#copy").textContent = "Copied ✓";
    } catch {
      const t = document.createElement("textarea");
      t.value = address;
      document.body.append(t);
      t.select();
      let ok = document.execCommand("copy");
      t.remove();
      $("#copy").textContent = ok ? "Copied ✓" : "Copy from email link";
    }
    setTimeout(() => ($("#copy").textContent = "Copy email"), 2200);
  };
  function setMotion() {
    document.documentElement.classList.toggle("motion-off", paused);

    $("#motion").setAttribute("aria-label", paused ? "Resume animation" : "Pause animation");
    $("#motion").title = paused ? "Resume animation" : "Pause animation";
    if (paused) {
      $("#hero-copy").style.opacity = "1";
      $("#hero-copy").inert = false;
      $("#hero-copy").removeAttribute("aria-hidden");
      $("#chapter").style.opacity = "0";
      $("#chapter").setAttribute("aria-hidden", "true");
      $("#chapter3").style.opacity = "0";
      $("#chapter3").setAttribute("aria-hidden", "true");
      $("#hero-copy").style.transform = "none";
    }
    scroll();
    sceneState.paused = paused;
    window.dispatchEvent(new Event("motionchange"));
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && $("#navlinks").classList.contains("open")) {
      $("#menu").click();
      $("#menu").focus();
    }
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#navlinks,#menu") && $("#navlinks").classList.contains("open")) $("#menu").click();
  });
  $("#motion").onclick = () => {
    paused = !paused;
    setMotion();
  };
  const io = new IntersectionObserver(
    (es) => {
      es.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("show");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.12 },
  );
  document.documentElement.classList.add("js");
  $$(".reveal").forEach((e) => io.observe(e));
  const counts = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        const n = e.target,
          goal = +n.dataset.n;
        counts.unobserve(n);
        if (paused) return;
        const start = performance.now();
        function tick(t) {
          const f = clamp((t - start) / 850);
          n.textContent =
            (n.dataset.p || "") + Math.round(goal * (1 - Math.pow(1 - f, 3))) + (n.dataset.s || "");
          if (f < 1 && !paused) requestAnimationFrame(tick);
          else n.textContent = (n.dataset.p || "") + goal + (n.dataset.s || "");
        }
        requestAnimationFrame(tick);
      }),
    { threshold: 0.4 },
  );
  $$("[data-n]").forEach((n) => counts.observe(n));
  const journey = $(".journey");
  function scroll() {
    const max = document.documentElement.scrollHeight - innerHeight;
    $("#progress").style.transform = "scaleX(" + (max > 0 ? clamp(scrollY / max) : 0) + ")";
    progress = paused
      ? 0
      : clamp(
          -journey.getBoundingClientRect().top / Math.max(1, journey.offsetHeight - $(".stage").offsetHeight),
        );
    sceneState.progress = progress;
    if (!paused) {
      const a = ease((progress - 0.06) / 0.22),
        b = ease((progress - 0.22) / 0.17) * (1 - ease((progress - 0.51) / 0.18)),
        c = ease((progress - 0.66) / 0.19);
      $("#hero-copy").style.opacity = 1 - a;
      $("#hero-copy").style.transform = `translateY(${-65 * a}px)`;
      $("#hero-copy").inert = a > 0.95;
      $("#hero-copy").setAttribute("aria-hidden", a > 0.95 ? "true" : "false");
      for (const [id, v] of [
        ["#chapter", b],
        ["#chapter3", c],
      ]) {
        const el = $(id);
        el.style.opacity = v;
        el.style.transform = `translateY(${(innerWidth <= 800 ? 0 : -50) + 35 * (1 - v)}%)`;
        el.setAttribute("aria-hidden", v < 0.5 ? "true" : "false");
      }
      const index = progress > 0.66 ? 3 : progress > 0.28 ? 2 : 1;
      if (index !== chapterIndex) {
        chapterIndex = index;
        $("#scene-index").textContent = (progress > 0.66 ? "03" : progress > 0.28 ? "02" : "01") + " — 03";
        $(".scene-note").innerHTML =
          "<b>● DATA SCULPTURE</b><br>" +
          (progress > 0.66
            ? "03 / ANALYTICS ENGINE"
            : progress > 0.28
              ? "02 / DATA NETWORK"
              : "01 / SEMANTIC CORE") +
          "<br>MOVE POINTER TO EXPLORE";
      }
    }
    let active = "";
    for (const s of $$("main section[id]")) if (s.getBoundingClientRect().top < 150) active = s.id;
    $$(".navlinks a").forEach((a) => a.classList.toggle("active", a.hash === "#" + active));
  }
  let pending = false;
  addEventListener(
    "scroll",
    () => {
      if (!pending) {
        pending = true;
        requestAnimationFrame(() => {
          pending = false;
          scroll();
        });
      }
    },
    { passive: true },
  );
  addEventListener("resize", scroll);
  scroll();
  setMotion();
})();
