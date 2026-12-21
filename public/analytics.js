(() => {
  "use strict";
  const $ = (s) => document.querySelector(s),
    $$ = (s) => [...document.querySelectorAll(s)];
  const motion = () => document.documentElement.classList.contains("motion-off");
  if (!motion() && !location.hash && scrollY < 10) {
    const intro = $("#intro-v3");
    intro.classList.add("play");
    const clear = () => intro.classList.remove("play");
    intro.addEventListener("animationend", (e) => {
      if (e.animationName === "intro-out") clear();
    });
    addEventListener("scroll", clear, { once: true, passive: true });
    addEventListener("pointerdown", clear, { once: true });
    addEventListener("keydown", clear, { once: true });
  }
  const stack = [
    [
      "SQL",
      "Reliable source queries and transformed relational data for analytics.",
      ["PostgreSQL", "SQL Server", "Query optimization"],
    ],
    [
      "Python / ETL",
      "Automated extraction, batch processing, retries and structured logging.",
      ["Python", "REST APIs", "ETL / ELT"],
    ],
    [
      "Microsoft Fabric",
      "Scalable analytical architecture and Direct Lake performance optimization.",
      ["Direct Lake", "Semantic models", "Fabric"],
    ],
    [
      "DAX",
      "Reusable measures and performance tuning for reliable business KPIs.",
      ["DAX Studio", "Measures", "Star schema"],
    ],
    [
      "Power BI",
      "Interactive reports, executive reporting and self-service analytics.",
      ["Power BI Service", "Paginated Reports", "Power Query"],
    ],
    [
      "Governance",
      "Role-based data access and controlled deployment workflows.",
      ["Row-Level Security", "Git", "Deployment pipelines"],
    ],
  ];
  const nodes = $$(".eco-node"),
    cv = $("#eco-canvas"),
    stage = $("#eco-stage"),
    ctx = cv.getContext("2d");
  const hasCore = !!$("#eco-stage .art-core");
  let selected = 0,
    angle = 0,
    visible = false,
    last = 0;
  function select(i) {
    selected = i;
    nodes.forEach((n, j) => n.setAttribute("aria-pressed", String(i === j)));
    $("#eco-index").textContent = String(i + 1).padStart(2, "0") + " / 06";
    $("#eco-title").textContent = stack[i][0];
    $("#eco-desc").textContent = stack[i][1];
    $("#eco-tags").innerHTML = stack[i][2].map((x) => "<span>" + x + "</span>").join("");
  }
  nodes.forEach(
    (n, i) =>
      (n.onclick = () => {
        select(i);
        draw();
      }),
  );
  select(0);
  function draw() {
    const w = stage.clientWidth,
      h = stage.clientHeight,
      d = Math.min(devicePixelRatio || 1, 1.5);
    if (!w || !h) return;
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) {
      cv.width = Math.round(w * d);
      cv.height = Math.round(h * d);
    }
    if (ctx) {
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.clearRect(0, 0, w, h);
    }
    const cx = w / 2,
      cy = h * 0.46;
    const pts = nodes.map((n, i) => {
      const a = angle + (i * Math.PI) / 3,
        z = Math.sin(a) * 0.4,
        scale = 1 / (1 - z * 0.45),
        x = cx + Math.cos(a) * w * 0.31 * scale,
        y = cy + Math.sin(a) * h * 0.29 * scale;
      n.style.left = x + "px";
      n.style.top = y + "px";
      n.style.zIndex = String(5 + Math.round((z + 1) * 10));
      return { x, y, z };
    });
    if (!ctx) return;
    ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      let p = pts[i],
        q = pts[(i + 1) % 6];
      ctx.strokeStyle = i === selected ? "#ff7849" : "#b06f4a55";
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
    }
    if (hasCore) return;
    const g = ctx.createRadialGradient(cx - 8, cy - 9, 1, cx, cy, 32);
    g.addColorStop(0, "#ffe1b1");
    g.addColorStop(0.35, "#ff945e");
    g.addColorStop(1, "#522313");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ff7849aa";
    ctx.beginPath();
    ctx.ellipse(cx, cy, 48, 17, angle * 0.7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#efe4d3";
    ctx.font = "10px monospace";
    ctx.textAlign = "center";
    ctx.fillText("BI", cx, cy + 3);
  }
  new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    schedule();
  }).observe(stage);
  stage.addEventListener("pointermove", (e) => {
    if (motion() || e.pointerType === "touch" || e.target.closest("button")) return;
    const r = stage.getBoundingClientRect();
    angle += (e.clientX - r.left - r.width / 2) * 0.000025;
    draw();
  });
  let queued = false;
  function schedule() {
    if (!queued && visible && !motion() && !document.hidden) {
      queued = true;
      requestAnimationFrame(frame);
    }
  }
  addEventListener("motionchange", schedule);
  document.addEventListener("visibilitychange", schedule);
  function frame(t) {
    queued = false;
    if (
      visible &&
      !motion() &&
      !stage.matches(":hover") &&
      !stage.contains(document.activeElement) &&
      t - last > 35
    ) {
      angle += 0.003;
      last = t;
      draw();
    }
    schedule();
  }
  new ResizeObserver(draw).observe(stage);
  addEventListener("resize", draw);
  draw();
  schedule();
})();
