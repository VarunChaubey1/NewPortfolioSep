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
      title: "Performance, re-engineered.",
      sub: "Gleuhr Wellness · Power BI / Fabric",
      tag: "01 / Dashboard performance",
      intro: "Enterprise healthcare and e-commerce reporting optimized for business users.",
      items: [
        "Reduced dashboard load times from approximately 12 seconds to under 4 seconds using DAX optimization, DAX Studio analysis and Microsoft Fabric Direct Lake.",
        "Developed 9 enterprise Power BI dashboards, including a 20-page reporting portal for 80+ business users.",
        "Implemented dynamic Row-Level Security and automated paginated reports, reducing manual reporting turnaround to approximately 15 minutes.",
      ],
      stack: "Power BI · Microsoft Fabric · DAX Studio · DAX · RLS",
    },
    {
      title: "From source to system.",
      sub: "Gleuhr Wellness · ETL engineering",
      tag: "02 / Data pipelines",
      intro: "Reliable CRM-to-PostgreSQL data movement built for repeatable execution.",
      items: [
        "Processed 60K–700K records per execution using batch processing.",
        "Implemented retry mechanisms and structured logging for reliability.",
        "Connected reporting layers to transformed data for healthcare operations and e-commerce.",
      ],
      stack: "Python · REST APIs · PostgreSQL · SQL · Power Query",
    },
    {
      title: "Models at scale.",
      sub: "AGL – Hakuhodo · Semantic modeling",
      tag: "03 / Semantic models",
      intro: "Scalable modeling and reusable reporting patterns across client accounts.",
      items: [
        "Designed optimized star schemas and composite models for Amazon marketplace datasets containing 2M+ records.",
        "Built a reusable library of 80+ DAX measures and standardized report themes, reducing average delivery time by 40%.",
        "Managed Dev/Test/Prod deployment pipelines across six concurrent client accounts.",
      ],
      stack: "Power BI · SQL · MySQL · DAX · Star Schema · Git",
    },
    {
      title: "Operational visibility.",
      sub: "Tata Consultancy Services · Service analytics",
      tag: "04 / Governed reporting",
      intro: "Near-real-time ticket visibility for Payroll Advisory and Reward stakeholders.",
      items: [
        "Built dashboards tracking volume, status, priority and ageing across 50+ monthly client tickets.",
        "Defined ticket KPIs for self-service tracking of resolution time, backlog and SLA adherence for 10 stakeholders.",
        "Implemented Row-Level Security and data validation to restrict access to authorized client data.",
      ],
      stack: "Power BI · Semantic Models · Power Query · SQL · RLS",
    },
  ];
  const svg = (body) =>
    `<svg viewBox="0 0 480 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Illustrative project visualization">${body}</svg>`;
  const base = `<rect x="18" y="20" width="444" height="260" rx="12" fill="#0f1110" stroke="#ffffff39"/><path d="M18 49H462" stroke="#ffffff23"/><circle cx="36" cy="35" r="3" fill="#ff7849"/><circle cx="47" cy="35" r="3" fill="#777"/><circle cx="58" cy="35" r="3" fill="#777"/>`;
  const txt = (x, y, s, size = 12, fill = "#eae6da", weight = 400) =>
    `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" fill="${fill}" font-weight="${weight}">${s}</text>`;
  const arts = [
    svg(
      base +
        txt(34, 75, "PERFORMANCE / BEFORE &amp; AFTER", 10, "#a6a39b") +
        txt(34, 130, "12s", 46, "#9c9b93", 700) +
        txt(246, 130, "&lt;4s", 46, "#ff9874", 700) +
        `<rect x="34" y="149" width="172" height="9" rx="4" fill="#5a5a54"/><rect x="246" y="149" width="56" height="9" rx="4" fill="#ff7849"/><path d="M34 246H440M34 211H440M34 176H440" stroke="#ffffff15"/><path d="M35 189L85 196L126 186L167 213L208 210L250 231L290 221L330 241L380 239L439 247" fill="none" stroke="#ff7849" stroke-width="3"/><path d="M35 189L85 196L126 186L167 213L208 210L250 231L290 221L330 241L380 239L439 247V257H35Z" fill="#ff784919"/>`,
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
        txt(34, 75, "SEMANTIC MODEL / STAR SCHEMA", 10, "#bfb3e0") +
        `<g stroke="#b4a0ef" stroke-width="1.2" fill="none"><path d="M240 158L100 113M240 158L380 113M240 158L100 225M240 158L380 225" stroke-dasharray="4 4"/></g><g fill="#27233a" stroke="#ad9ae4"><rect x="42" y="92" width="116" height="42" rx="5"/><rect x="322" y="92" width="116" height="42" rx="5"/><rect x="42" y="204" width="116" height="42" rx="5"/><rect x="322" y="204" width="116" height="42" rx="5"/><rect x="176" y="134" width="128" height="65" rx="6" fill="#544578"/></g>` +
        txt(68, 117, "DIM DATE", 11) +
        txt(334, 117, "DIM PRODUCT", 11) +
        txt(59, 230, "DIM CHANNEL", 11) +
        txt(335, 230, "DIM REGION", 11) +
        txt(191, 160, "FACT SALES", 14, "#fff", 700) +
        txt(198, 181, "2M+ RECORDS", 10, "#d9caff"),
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
        `<button class="project reveal" data-project="${i}" aria-haspopup="dialog"><div class="project-art art${i + 1}"><span class="art-label">0${i + 1} / ILLUSTRATIVE VISUAL</span><div class="art-content" aria-hidden="true">${arts[i]}</div><span class="art-corner">CASE STUDY <i aria-hidden="true" class="diagonal"></i></span></div><div class="project-meta"><div><h3>${p.title}</h3><p>${p.sub}</p></div><span class="arrow"><i aria-hidden="true" class="diagonal"></i></span></div></button>`,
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
    try {
      await navigator.clipboard.writeText("varunchaubey34@gmail.com");
      $("#copy").textContent = "Copied ✓";
    } catch {
      const t = document.createElement("textarea");
      t.value = "varunchaubey34@gmail.com";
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
