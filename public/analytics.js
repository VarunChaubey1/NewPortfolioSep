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
    addEventListener("pointerdown", clear, { once: true });
    addEventListener("keydown", clear, { once: true });
  }
  const regions = ["North", "South", "West", "East"],
    channels = ["Online", "Retail"],
    months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const data = [];
  for (let m = 0; m < 12; m++)
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 2; c++) {
        const orders = 84 + ((m * 17 + r * 29 + c * 47) % 170) + m * 9;
        const revenue = orders * (780 + ((m * 71 + r * 113 + c * 97) % 590));
        const profit = Math.round(revenue * (0.22 + ((m + r * 2 + c) % 7) * 0.017));
        data.push({ m, r: regions[r], c: channels[c], orders, revenue, profit });
      }
  const sum = (rows, k) => rows.reduce((a, x) => a + x[k], 0);
  const money = (n) =>
    "₹" +
    (n >= 1e7
      ? (n / 1e7).toFixed(2) + "Cr"
      : n >= 1e5
        ? (n / 1e5).toFixed(2) + "L"
        : Math.round(n).toLocaleString("en-IN"));
  const fmt = (n) => Math.round(n).toLocaleString("en-IN");
  function update() {
    const region = $("#lab-region").value,
      channel = $("#lab-channel").value,
      period = $("#lab-period").value;
    const rows = data.filter(
      (x) =>
        (region === "all" || x.r === region) &&
        (channel === "all" || x.c === channel) &&
        (period === "all" || Math.floor(x.m / 3) === +period),
    );
    const rev = sum(rows, "revenue"),
      ord = sum(rows, "orders"),
      pr = sum(rows, "profit");
    $("#k-revenue").textContent = money(rev);
    $("#k-orders").textContent = fmt(ord);
    $("#k-margin").textContent = (rev ? (100 * pr) / rev : 0).toFixed(1) + "%";
    $("#k-aov").textContent = money(ord ? rev / ord : 0);
    $("#lab-rows").textContent = rows.length + " aggregated demo rows";
    const ms = months
      .map((label, m) => ({
        label,
        m,
        v: sum(
          rows.filter((x) => x.m === m),
          "revenue",
        ),
      }))
      .filter((x) => period === "all" || Math.floor(x.m / 3) === +period);
    const top = Math.max(...ms.map((x) => x.v), 1) * 1.12,
      x = (i) => 48 + i * (470 / Math.max(1, ms.length - 1)),
      y = (v) => 191 - (v / top) * 166;
    const points = ms.map((v, i) => x(i) + "," + y(v.v)).join(" ");
    let out =
      '<defs><linearGradient id="lab-grad" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ff7849" stop-opacity=".32"/><stop offset="1" stop-color="#ff7849" stop-opacity="0"/></linearGradient></defs>';
    for (let i = 0; i < 4; i++) {
      const v = (top * i) / 3;
      out += `<line x1="48" y1="${y(v)}" x2="518" y2="${y(v)}" stroke="#ffffff15"/><text x="42" y="${y(v) + 4}" fill="#a6a39b" font-size="10" text-anchor="end">${(v / 1e5).toFixed(1)}L</text>`;
    }
    out += `<polygon points="48,191 ${points} ${x(ms.length - 1)},191" fill="url(#lab-grad)"/><polyline points="${points}" stroke="#ff8c64" stroke-width="2.8" fill="none" stroke-linejoin="round"/>`;
    ms.forEach(
      (v, i) =>
        (out += `<circle cx="${x(i)}" cy="${y(v.v)}" r="4" fill="#ff9e79" stroke="#181714" stroke-width="1.5"><title>${v.label}: ${money(v.v)}</title></circle><text x="${x(i)}" y="214" text-anchor="middle" font-size="10" fill="#a6a39b">${v.label}</text>`),
    );
    $("#lab-trend").innerHTML = out;
    $("#lab-trend").setAttribute(
      "aria-label",
      "Monthly demo revenue: " + ms.map((x) => x.label + " " + money(x.v)).join(", "),
    );
    $("#lab-breakdown").innerHTML = regions
      .map((r) => {
        let v = sum(
            rows.filter((x) => x.r === r),
            "revenue",
          ),
          pct = rev ? (100 * v) / rev : 0;
        return `<div><div class="line-label"><span>${r}</span><span>${money(v)} · ${pct.toFixed(0)}%</span></div><div class="lab-track"><div class="lab-fill" style="width:${pct}%"></div></div></div>`;
      })
      .join("");
  }
  $$(".lab-controls select").forEach((x) => x.addEventListener("change", update));
  $("#lab-reset").onclick = () => {
    $$(".lab-controls select").forEach((x) => (x.value = "all"));
    update();
  };
  update();
  const stack = [
    [
      "SQL",
      "Reliable source queries and transformed relational data for analytics.",
      ["PostgreSQL", "MySQL", "Query optimization"],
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
  addEventListener("resize", draw);
  draw();
  schedule();
})();
