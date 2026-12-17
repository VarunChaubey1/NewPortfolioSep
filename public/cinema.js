(() => {
  const $ = (s) => document.querySelector(s),
    all = (s) => [...document.querySelectorAll(s)],
    off = () => document.documentElement.classList.contains("motion-off");
  const rail = $(".live-grid"),
    slides = all(".live-grid article");
  function sync() {
    const visible = slides.filter((s) => !s.hidden);
    const i = Math.min(visible.length - 1, Math.round(rail.scrollLeft / rail.clientWidth));
    $("#position").textContent = "0" + (slides.indexOf(visible[i]) + 1) + " / 04";
    for (const button of all(".arrows button")) button.hidden = visible.length === 1;
  }
  function move(step) {
    const i = (Math.round(rail.scrollLeft / rail.clientWidth) + step + slides.length) % slides.length;
    rail.scrollTo({ left: i * rail.clientWidth, behavior: off() ? "instant" : "smooth" });
  }
  $("#earlier").onclick = () => move(-1);
  $("#later").onclick = () => move(1);
  rail.addEventListener("scroll", sync, { passive: true });
  $(".filters").addEventListener("click", () => {
    rail.scrollLeft = 0;
    sync();
  });
  rail.addEventListener("focusin", (e) => {
    const card = e.target.closest("article");
    if (card && !card.hidden)
      rail.scrollLeft = slides.filter((x) => !x.hidden).indexOf(card) * rail.clientWidth;
  });
  rail.onkeydown = (e) => {
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      move(e.key === "ArrowLeft" ? -1 : 1);
    }
  };
  sync();
  $("#related").onclick = () => {
    const slot = Number($(".eco-node[aria-pressed=true]").dataset.eco);
    all("[data-project]")[[2, 1, 0, 2, 0, 3][slot]].click();
  };
  for (const target of all(".service-card,.live-grid .report-cover,#contact .pill")) {
    const reset = () => {
      for (const key of ["--rx", "--ry", "--spot", "translate"]) target.style.removeProperty(key);
    };
    target.onpointerleave = reset;
    window.addEventListener("motionchange", reset);
    target.onpointermove = (e) => {
      if (off() || e.pointerType === "touch") return;
      const r = target.getBoundingClientRect(),
        x = (e.clientX - r.left) / r.width,
        y = (e.clientY - r.top) / r.height;
      if (target.matches(".pill")) {
        target.style.translate = (x - 0.5) * 14 + "px " + (y - 0.5) * 10 + "px";
        return;
      }
      target.style.setProperty("--rx", (0.5 - y) * 10 + "deg");
      target.style.setProperty("--ry", (x - 0.5) * 14 + "deg");
      target.style.setProperty("--spot", 100 * x + "% " + 100 * y + "%");
    };
  }
  const jobs = $("#jobs"),
    lab = $("#bi-lab"),
    portrait = $(".portrait-wrap");
  let frame = 0;
  function scroll() {
    frame = 0;
    const bounds = jobs.getBoundingClientRect(),
      center = innerHeight * 0.6;
    const distance = off() ? 1 : Math.min(1, Math.max(0, (center - bounds.top) / bounds.height));
    jobs.style.setProperty("--distance", 100 * distance + "%");
    lab.style.setProperty(
      "--pitch",
      off() ? "0deg" : Math.min(10, Math.max(0, (lab.getBoundingClientRect().top - 130) / 48)) + "deg",
    );
    portrait.style.setProperty(
      "--rise",
      off()
        ? "0px"
        : Math.min(32, Math.max(-32, (portrait.getBoundingClientRect().top - innerHeight * 0.24) * 0.08)) +
            "px",
    );
  }
  function update() {
    if (!frame) frame = requestAnimationFrame(scroll);
  }
  for (const event of ["resize", "scroll", "motionchange"])
    addEventListener(event, update, { passive: true });
  new ResizeObserver(update).observe(jobs);
  scroll();
  // Axonometric illustrations for the six service categories.
  all(".service-card:not(.plan)").forEach((el, i) => {
    const shapes = [
      [
        [0, 14, 15],
        [23, 5, 35],
        [46, -4, 50],
        [69, -10, 67],
      ],
      [],
      [],
      [
        [36, -20, 55],
        [8, 0, 24],
        [65, 0, 24],
        [36, 18, 24],
      ],
      [[32, 10, 72]],
      [],
    ][i];
    const id = "metal" + i;
    let svg =
      '<svg aria-hidden="true" class="service-glyph" viewBox="0 0 260 115"><defs><linearGradient id="' +
      id +
      '"><stop stop-color="#80351c"/><stop offset=".35" stop-color="#ffb079"/><stop offset=".6" stop-color="#c45729"/><stop offset="1" stop-color="#602411"/></linearGradient></defs>';
    for (let j = 0; j < 9; j++)
      svg +=
        '<path d="M' +
        (15 + j * 18) +
        " 110l90 -36M" +
        (10 + j * 18) +
        ' 74l90 36" stroke="#ff965535" stroke-width=".6"/>';
    if (i === 1)
      svg += `<path d="M83 81a47 47 0 0 1 94 0" stroke="#592619" stroke-width="17" fill="none"/><path d="M83 76a47 47 0 0 1 94 0" stroke="url(#${id})" stroke-width="14" stroke-dasharray="8 2" fill="none"/><g class="needle"><path d="M125 70l42 -22 -32 33Z" fill="#ffca8f"/><circle cx="130" cy="76" r="8" fill="#df652e"/></g>`;
    if (i === 2)
      svg +=
        `<g stroke="#e57644" stroke-width="2" fill="none"><path d="M62 33h23l30 21h84M62 79h23l30 -25" stroke-width="6" opacity=".24"/><path d="M62 33h23l30 21h84M62 79h23l30 -25" stroke-dasharray="6 5" class="pipes"/></g>` +
        [
          [62, 33],
          [62, 79],
          [125, 54],
          [199, 54],
        ]
          .map(
            ([x, y]) =>
              `<g transform="translate(${x} ${y})"><path d="M-15 -7v17l15 8 15 -8v-17" fill="url(#${id})"/><path d="M-15 -7L0 -15 15 -7 0 1Z" fill="#ffc589"/></g>`,
          )
          .join("");
    if (i === 5)
      svg += `<g class="cloud"><path id="cloud" d="M95 75a21 21 0 1 1 4-42 32 32 0 0 1 61 4 19 19 0 1 1 4 38Z" fill="#70341f" transform="translate(0 8)"/><use href="#cloud" transform="translate(0 -8)" style="filter:brightness(1.8)"/><path d="M95 75a21 21 0 1 1 4-42 32 32 0 0 1 61 4 19 19 0 1 1 4 38Z" fill="url(#${id})" stroke="#ffc388"/><path d="M130 63V31m-14 14 14-14 14 14" fill="none" stroke-width="6" stroke="#321708"/></g>`;
    for (const [x, y, h] of shapes) {
      const a = 84 + x,
        b = 87 + y;
      if (i === 4) {
        for (let j = 0; j < 3; j++)
          svg +=
            '<g transform="translate(126 ' +
            (82 - j * 23) +
            ')"><path d="M-40 0v-15h80V0a40 12 0 0 1-80 0" fill="url(#' +
            id +
            ')"/><ellipse cy="-15" rx="40" ry="12" fill="#ff9d64" stroke="#ffd29d"/></g>';
        continue;
      }
      svg +=
        '<g transform="translate(' +
        a +
        " " +
        b +
        ')"><path d="M-12 0l12 6V' +
        (6 - h) +
        'l-12 -6z" fill="#bd542b"/><path d="M0 6l12 -6v-' +
        h +
        'l-12 6z" fill="#763019"/><path d="M-12 -' +
        h +
        'l12 -6 12 6 -12 6z" fill="#ffad75" stroke="#ffd6aa"/></g>';
    }
    el.insertAdjacentHTML("afterbegin", svg + "</svg>");
  });
  // Project a rotating, twisted tube of copper filaments and a field of orbiting particles.
  const tau = 2 * Math.PI,
    { sin, cos } = Math;
  function sculpture(ctx, w, h, t, core) {
    const size = Math.min(w, h) * (core ? 0.128 : 0.374),
      cx = w * 0.5,
      cy = h * (core ? 0.46 : 0.5);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.36 + 0.1 * sin(t * 0.38));
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.65);
    glow.addColorStop(0, "#ff854433");
    glow.addColorStop(0.45, "#f7662330");
    glow.addColorStop(1, "#f9642400");
    ctx.fillStyle = glow;
    ctx.fillRect(-size * 2, -size * 2, size * 4, size * 4);
    for (let j = 0; j < (core ? 66 : 230); j++) {
      const a = j * 7.364 + t * 0.08,
        r = size * (0.65 + ((j * 1.83) % 1) * 1.25);
      ctx.fillStyle = "rgba(255,166,97," + (0.39 + 0.32 * sin(j + t)) + ")";
      ctx.fillRect(r * cos(a), r * sin(a), 1 + (j % 3) * 0.4, 1 + (j % 3) * 0.4);
    }
    const count = core ? 22 : w < 520 ? 34 : 54;
    for (let j = 0; j < count; j++) {
      const v = (j / count) * tau;
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const u = (i / 120) * tau,
          b = v + 3 * u + t * 0.38,
          r = 1 + 0.3 * cos(b),
          x = r * cos(u),
          y = r * sin(u),
          z = 0.34 * sin(b) + 0.24 * sin(3 * u + t * 0.5);
        const q = 0.72 + 0.22 * sin(t * 0.38),
          depth = z * cos(q) - y * sin(q),
          k = size / (1.15 + depth * 0.26);
        ctx.lineTo(x * k, (y * cos(q) + z * sin(q)) * k);
      }
      const shade = 0.5 + 0.5 * cos(v + t * 0.4);
      ctx.strokeStyle =
        "rgba(255," +
        Math.round(86 + 125 * shade) +
        "," +
        Math.round(30 + 132 * shade) +
        "," +
        (0.23 + 0.68 * shade) +
        ")";
      ctx.lineWidth = core ? 0.76 : 0.9;
      ctx.stroke();
    }
    if (core) {
      const r = size * 0.39,
        g = ctx.createRadialGradient(-r * 0.34, -r * 0.54, 0, 0, 0, r);
      for (const [p, c] of [
        [0, "#fff0cd"],
        [0.28, "#fca56e"],
        [0.61, "#9b4527"],
        [0.86, "#281512"],
        [1, "#e97946"],
      ])
        g.addColorStop(p, c);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, tau);
      ctx.fill();
    }
    ctx.restore();
  }
  function waves(ctx, w, h, t, lab) {
    const layers = w < 550 ? 22 : 40;
    for (let i = 0; i < layers; i++) {
      const v = i / layers;
      ctx.beginPath();
      for (let j = 0; j <= 96; j++) {
        const u = j / 96,
          y =
            0.51 +
            0.15 * sin(u * 5 + v * 2 + t * 0.2) +
            0.095 * cos(u * 8 - v * 2 + t * 0.25) +
            0.26 * (v - 0.5);
        ctx.lineTo(w * u, h * (lab ? y : y + 0.05));
      }
      ctx.strokeStyle =
        "rgba(255," +
        (103 + Math.round(v * 65)) +
        ",80," +
        (lab ? 0.4 : 0.31) * (0.45 + 0.55 * sin(v * 3.14)) +
        ")";
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  }
  for (const cv of all("[data-art]")) {
    const ctx = cv.getContext("2d");
    if (!ctx) continue;
    const kind = cv.dataset.art;
    let active = false,
      token = 0,
      last = 0,
      t = 0,
      w = 0,
      h = 0;
    function resize() {
      w = cv.clientWidth;
      h = cv.clientHeight;
      const d = Math.min(devicePixelRatio || 1, innerWidth <= 800 ? 1.15 : 1.5);
      cv.width = Math.round(w * d);
      cv.height = Math.round(h * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      last = 0;
      queue();
    }
    function queue() {
      if (active && !token && !document.hidden) token = requestAnimationFrame(draw);
    }
    function draw(now) {
      token = 0;
      if (!active) return;
      const dt = now - last;
      if (dt > (innerWidth <= 800 ? 60 : 42) || !last || off()) {
        if (!off() && last) t += Math.min(100, dt) * 0.001;
        last = now;
        ctx.clearRect(0, 0, w, h);
        if (kind === "core" || kind === "finale") sculpture(ctx, w, h, t, kind === "core");
        else waves(ctx, w, h, t, kind === "tide");
      }
      if (!off()) queue();
    }
    new ResizeObserver(resize).observe(cv);
    new IntersectionObserver(([e]) => {
      active = e.isIntersecting;
      last = 0;
      queue();
    }).observe(cv);
    addEventListener("motionchange", queue);
    document.addEventListener("visibilitychange", queue);
  }
})();
