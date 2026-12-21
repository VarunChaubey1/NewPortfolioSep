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
      label: "Executive dashboard",
      company: "Gleuhr Wellness",
      tools: "Fabric · DAX",
      metric: "< 30 sec",
      unit: "load time",
      icon: "M3 18a10 10 0 1 1 18 0M12 14l5-6M6 13h1m5-7v1m5 6h1",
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
      label: "CRM data sync",
      company: "Gleuhr Wellness",
      tools: "Python · PostgreSQL",
      metric: "60K–700K",
      unit: "rows per run",
      icon: "M4 6h16M4 6c0-4 16-4 16 0v12c0 4-16 4-16 0zM4 12c0 4 16 4 16 0M4 6c0 4 16 4 16 0",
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
      label: "Reusable DAX library",
      company: "Adglobal360",
      tools: "Power BI · Git",
      metric: "40%",
      unit: "less build time",
      icon: "M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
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
      label: "Payroll ticket tracking",
      company: "TCS",
      tools: "Power Query · SQL",
      metric: "50+",
      unit: "tickets per month",
      icon: "M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4zM14 8v1m0 2v2m0 2v1",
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
  $("#work-grid").innerHTML = projects.map((p, i) =>
    `<button class="project reveal" data-project="${i}" aria-haspopup="dialog">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="${p.icon}"/></svg>
      <span class="project-name"><strong>${p.label}</strong><small>${p.company}</small></span>
      <span class="project-tools">${p.tools}</span>
      <span class="project-result"><strong>${p.metric}</strong><small>${p.unit}</small></span>
      <span class="project-open" aria-hidden="true"></span>
    </button>`
  ).join("");
  const dialog = $("#case");
  const goals = [
    "Reduce the three-minute wait for 80+ people opening the executive dashboard.",
    "Move CRM batches of up to 700,000 records into PostgreSQL and make failed runs traceable.",
    "Keep metrics consistent across six client accounts while reducing delivery time.",
    "Give payroll teams a current view of overdue tickets while protecting confidential records.",
  ];
  let current = 0;
  function showCase(index) {
    current = (index + projects.length) % projects.length;
    const p = projects[current];
    document.dispatchEvent(new Event("av:case"));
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
  // Do not leave the mobile menu covering the next focused control.
  document.addEventListener("focusin", (event) => {
    if ($("#navlinks").classList.contains("open") && !event.target.closest("#menu,#navlinks")) {
      $("#navlinks").classList.remove("open");
      $("#menu").setAttribute("aria-expanded", "false");
    }
  });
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
    const work = $("#work");
    const top = work.getBoundingClientRect().top;
    document.documentElement.classList.toggle("motion-off", paused);
    // Collapsing the pinned hero should not move the project or form being read.
    if (top < innerHeight && scrollY > 0) {
      const shift = work.getBoundingClientRect().top - top;
      if (shift) window.scrollBy({top:shift, behavior:"instant"});
    } else if (paused && scrollY > 0 && scrollY < $("#home").offsetHeight) {
      window.scrollTo({top:0, behavior:"instant"});
    }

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
    if (paused) chapterIndex = undefined;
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
  const journey = $(".journey");
  function scroll() {
    const max = document.documentElement.scrollHeight - innerHeight;
    $("#progress").style.transform = "scaleX(" + (max > 0 ? clamp(scrollY / max) : 0) + ")";
    const travel = journey.offsetHeight - $(".stage").offsetHeight;
    progress = paused || travel <= 0 ? 0 : clamp(-journey.getBoundingClientRect().top / travel);
    sceneState.progress = progress;
    if (!paused) {
      const a = ease((progress - 0.10) / 0.17),
        b = ease((progress - 0.19) / 0.15) * (1 - ease((progress - 0.54) / 0.18)),
        c = ease((progress - 0.64) / 0.17);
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
          "<br>MOVE TO EXPLORE";
      }
    }
    let active = "";
    for (const s of $$("main section[id]")) if (s.getBoundingClientRect().top < 150) active = s.id;
    $$(".navlinks a").forEach((a) => {
      const current = a.hash === "#" + active;
      if (current === a.classList.contains("active")) return;
      a.classList.toggle("active", current);
      if (current) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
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
  function revealTarget() {
    if (!location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    if (!target || target.matches("dialog")) return;
    let opened = false;
    for (let el = target; el; el = el.parentElement) {
      if (el.matches("details:not([open])")) { el.open = true; opened = true; }
    }
    if (opened) target.scrollIntoView({behavior:"instant"});
  }
  addEventListener("hashchange", revealTarget);
  revealTarget();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  reduced.addEventListener("change", e => { paused = e.matches; setMotion(); });
  setMotion();
})();
