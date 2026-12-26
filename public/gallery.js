(function(){
  "use strict";
  // Screenshots are local. Contact Microsoft only after a visitor opens a report.
  const root = document.querySelector(".showcase");
  if (!root) return;
  for (const tour of root.querySelectorAll(".walkthrough")) {
    const video = tour.querySelector("video");
    if (!video) continue;
    tour.ontoggle = () => { if (!tour.open) video.pause(); };
    video.onplay = () => root.querySelectorAll("video").forEach(other => {
      if (other !== video) other.pause();
    });
  }
  const cards = [...root.querySelectorAll("article")];
  const tabs = root.querySelector(".project-tabs");

  const filterButtons = [...tabs.querySelectorAll("button[data-kind]")];
  const position = root.querySelector("[role=status]");
  const search = root.querySelector("#find-project");
  const clear = root.querySelector("#clear-projects");
  const slider = root.querySelector("#dashboards");
  let selected = "all";
  function filter(kind) {
    selected = kind;
    const term = search.value.trim().toLowerCase();
    root.querySelectorAll("video").forEach(video => video.pause());
    for (const card of cards) {
      const label = [...card.querySelectorAll("h3, small, p")].map(el=>el.textContent).join(" ");
      card.hidden = (kind !== "all" && card.dataset.kind !== kind) ||
        !((card.id + " " + label).toLowerCase().includes(term));
    }
    const shown = cards.filter(c=>!c.hidden);
    slider.hidden = !shown.some(c=>c.dataset.kind==="live");
    slider.dispatchEvent(new Event("reportfilter"));
    root.querySelector(".gallery-grid").hidden = !shown.some(c=>c.dataset.kind!=="live");
    for (const button of filterButtons) button.setAttribute("aria-pressed", String(button.dataset.kind === kind));
    clear.hidden = kind==="all" && !search.value;
    position.textContent = shown.length ? shown.length + " of " + cards.length + " projects" : "No matching projects. Clear filters or try another search.";
  }
  for (const button of filterButtons) button.onclick = () => filter(button.dataset.kind);
  clear.onclick = () => { search.value = ""; filter("all"); search.focus(); };
  search.oninput = () => filter(selected);
  filter("all");
  tabs.hidden = false;

  const viewer = root.querySelector("#power-viewer");
  const screen = viewer.querySelector(".power-screen");
  const external = viewer.querySelector("a");
  viewer.querySelector("button").onclick = () => viewer.close();
  viewer.addEventListener("close", () => {
    screen.replaceChildren();
    external.removeAttribute("href");
  });
  const preview = matchMedia("(max-width: 800px), (max-height: 500px)");
  const snapshots = {
    "report-spotify": ["789 distinct songs by 342 artists", "Average popularity score of 89.62", "Monthly average peaked at 92.5 in January"],
    "report-ola": ["Open Vehicle Type for this comparison", "Seven vehicle categories", "Prime Sedan booking value was 8.06M, of which 5.07M was successful"],
    "report-barbeque": ["Open EBITDA Analysis from the report menu", "EBITDA of 239.11M at a 30% margin", "Estimated expenses of 557.92M"],
    "report-atm": ["94.8% average uptime", "5.39K average monthly transactions", "60.2% gross profit margin"],
    "report-education": ["£676,000 commission earned", "£41,750 unpaid", "261 enrolments from 3,200 enquiries"],
    "report-zomato": ["8,652 restaurants", "165 cuisines", "28% offered online delivery"]
  };
  function showPreview(card, title) {
    const list = document.createElement("ul");
    const label = document.createElement("strong");
    label.textContent = "Snapshot from this report";
    for (const fact of snapshots[card.id]) {
      const li = document.createElement("li");
      li.textContent = fact;
      list.append(li);
    }
    const frame = document.createElement("div");
    frame.className = "zoom-window";
    frame.setAttribute("aria-label",title + " preview");
    frame.tabIndex = 0;
    const image = document.createElement("img");
    image.src = card.querySelector("img").src.replace("-small.webp",".webp");
    image.alt = title;
    frame.append(image);
    const zoom = document.createElement("button");
    zoom.type = "button";
    zoom.className = "pill";
    zoom.textContent = "Zoom in";
    zoom.onclick = () => {
      const expanded = frame.classList.toggle("expanded");
      zoom.textContent = expanded ? "Fit to screen" : "Zoom in";
      if (expanded) frame.focus({preventScroll:true});
    };
    screen.replaceChildren(frame,zoom,label,list);
  }
  for (const card of root.querySelectorAll(".power-card")) {
    const cover = card.querySelector(".power-cover");
    const link = card.querySelector(".power-actions a");
    const title = card.querySelector("h3").textContent;
    const open = card.querySelector("button");
    if (!viewer.showModal || link.origin !== "https://app.powerbi.com" ||
        link.pathname !== "/view" || link.href !== cover.href) continue;
    open.hidden = false;
    function nameButton() {
      open.textContent = preview.matches ? "Guided preview" : "View dashboard";
      open.setAttribute("aria-label",open.textContent + " for " + title);
    }
    nameButton();
    preview.addEventListener("change",nameButton);
    open.onclick = () => {
      viewer.querySelector("#power-title").textContent = title;
      external.href = link.href;
      screen.classList.toggle("snapshot",preview.matches);
      viewer.showModal();
      viewer.scrollTop = 0;
      if (preview.matches) return showPreview(card,title);
      const frame = document.createElement("iframe");
      frame.title = title;
      frame.referrerPolicy = "no-referrer";
      frame.allowFullscreen = true;
      frame.src = link.href;
      const status = document.createElement("span");
      status.className = "report-loading";
      status.setAttribute("role","status");
      status.textContent = "Loading Power BI…";
      frame.onload = () => status.remove();
      screen.replaceChildren(status,frame);
    };
  }

  function bars(labels, values, widths) {
    return labels.map((label,i) => `<g transform="translate(24 ${92+i*50})">
      <text>${label}</text><text x="312" text-anchor="end" class="viz-number">${values[i]}</text>
      <rect y="10" width="312" height="11" rx="5" fill="#ffffff17"/>
      <rect class="grow" y="10" width="${312*widths[i]}" height="11" rx="5" fill="currentColor" opacity="${i ? 1 : .65}"/>
    </g>`).join("");
  }
  function rings(rate, count, caption) {
    return `<circle cx="276" cy="101" r="51" stroke="#ffffff18" stroke-width="14" fill="none"/>
      <circle class="sweep" cx="276" cy="101" r="51" stroke="currentColor" stroke-linecap="round" stroke-width="14" fill="none" pathLength="100" stroke-dasharray="${rate} 100" transform="rotate(-90 276 101)"/>
      <text x="276" y="107" text-anchor="middle" class="viz-number">${rate}%</text>
      <text x="24" y="105" class="viz-big">${count}</text><text x="24" y="136">${caption}</text>`;
  }
  function overlap(shared) {
    return `<g class="lenses" stroke="currentColor" stroke-width="1.5" fill="currentColor" fill-opacity=".16">
      <circle cx="224" cy="101" r="58"/><circle cx="280" cy="101" r="58"/></g>
      <g text-anchor="middle"><text x="194" y="108">12</text><text class="viz-number" x="252" y="108">12</text><text x="310" y="108">6</text>
      <text x="209" y="181">A</text><text x="295" y="181">B</text></g>
      <text x="24" y="105" class="viz-big">${shared ? 12 : 30}</text><text x="24" y="134">${shared ? "In both markets" : "Unique cuisines"}</text>`;
  }
  const pipeline = `<text x="24" y="87" class="viz-big">60K–700K</text>
    <path class="stream" d="M41 127H319" stroke="currentColor" stroke-width="2" stroke-dasharray="6 5"/>
    ${["APIs","Python","SQL","Power BI"].map((name,i)=>`<g transform="translate(${42+i*91} 127)">
    <circle r="12" stroke="currentColor" fill="#171615"/><circle r="5" fill="currentColor"/>
    <text y="36" text-anchor="middle">${name}</text></g>`).join("")}`;
  const views = {
    atm: [
      ["Unit cost", "Cost per transaction", bars(["ATM A","ATM B"],["₹2","₹6"],[1/3,1])],
      ["Volume", "Transactions per month", bars(["ATM A","ATM B"],["6,000","2,000"],[1,1/3])]
    ],
    education: [
      ["Conversion", "Enquiry conversion", bars(["Referrals","Paid search"],["12%","8%"],[1,2/3])],
      ["Enrolments", "Students enrolled", bars(["Referrals","Paid search"],["12","16"],[.75,1])]
    ],
    food: [
      ["All cuisines","Cuisine coverage",overlap(false)],
      ["Shared","Cuisine overlap",overlap(true)]
    ],
    speed: [["","Report load time",bars(["Before","After · upper bound"],["3 min","30 sec"],[1,1/6])]],
    crm: [["","Rows per sync",pipeline]],
    dax: [["","Build time saved",rings(40,"4 days","10 days down to 6")]]
  };

  for (const card of root.querySelectorAll("[data-viz]")) {
    const data = views[card.dataset.viz];
    if (!data) continue;
    const panel = document.createElement("div");
    panel.className = "viz-panel";
    const chart = document.createElement("div");
    chart.setAttribute("aria-live","polite");
    chart.setAttribute("aria-atomic","true");
    panel.append(chart);
    card.prepend(panel);
    const buttons = [];
    function draw(index) {
      const [,title,graphic] = data[index];
      chart.innerHTML = `<svg viewBox="0 0 360 196" role="img">
        <text x="24" y="34" class="viz-label">${title.toUpperCase()}</text>
        ${graphic}</svg>`;
      const svg = chart.firstElementChild;
      svg.setAttribute("aria-label",[...svg.querySelectorAll("text")].map(t => t.textContent).join(", "));
      buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(index===i)));
    }
    if (data.length>1) {
      const controls = document.createElement("div");
      controls.className="viz-switch";
      controls.setAttribute("role","group");
      controls.setAttribute("aria-label",card.querySelector("h3").textContent);
      for (const [i,[label]] of data.entries()) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.onclick = () => draw(i);
        controls.append(button);
        buttons.push(button);
      }
      panel.append(controls);
    }
    draw(0);
    const reset = () => {
      for (const k of ["--pitch-x","--pitch-y","--light"]) panel.style.removeProperty(k);
    };
    card.addEventListener("pointerleave",reset);
    window.addEventListener("motionchange",reset);
    card.addEventListener("pointermove",e=>{
      if(e.pointerType==="touch" || document.documentElement.classList.contains("motion-off") ||
         matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const rect=card.getBoundingClientRect();
      const x=(e.clientX-rect.left)/rect.width, y=(e.clientY-rect.top)/rect.height;
      panel.style.setProperty("--pitch-x",`${(0.5-y)*7}deg`);
      panel.style.setProperty("--pitch-y",`${(x-0.5)*10}deg`);
      panel.style.setProperty("--light",`${x*100}% ${y*140}%`);
    });
  }
  if ("IntersectionObserver" in window) {
    const io=new IntersectionObserver(entries=>{
      for (const entry of entries) entry.target.classList.toggle("in-frame",entry.isIntersecting);
    });
    cards.forEach(card=>io.observe(card));
  }
})();
