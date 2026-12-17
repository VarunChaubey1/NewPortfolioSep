(() => {
  const $ = (s) => document.querySelector(s),
    all = (s) => Array.from(document.querySelectorAll(s));
  const cards = all(".live-grid article"),
    modal = $("#education-dialog"),
    frame = $("#education-frame");
  let current = 0, waitTimer;
  const educationNote = modal.querySelector(".edu-note").textContent;
  function show(i) {
    current = (i + cards.length) % cards.length;
    const card = cards[current],
      url = card.querySelector(".report-cover").href;
    $("#education-title").textContent = frame.title = card.querySelector("h3").textContent;
    modal.querySelector(".edu-note").textContent = card.querySelector("#education-open")
      ? educationNote
      : card.querySelector("p").textContent;
    modal.querySelector(".edu-footer a").href = url;
    clearTimeout(waitTimer);
    $("#loading").textContent = "Connecting to Power BI…";
    $("#loading").hidden = false;
    waitTimer = setTimeout(() => {
      $("#loading").hidden = true;
      modal.querySelector(".edu-footer span").textContent =
        "Still loading? Open the report in a new tab or try another network.";
    }, 15000);
    frame.src = url;
    document.dispatchEvent(new CustomEvent("av:report", {detail: card.querySelector(".casego")?.pathname}));
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
  }
  frame.onload = () => {
    clearTimeout(waitTimer);
    modal.querySelector(".edu-footer span").textContent =
      "If the embedded viewer does not load, use the direct link.";
    $("#loading").hidden = true;
  };
  $("#next").onclick = () => show(current + 1);
  $("#prev").onclick = () => show(current - 1);
  $("#education-close").onclick = () => modal.close();
  modal.onclose = () => {
    clearTimeout(waitTimer);
    frame.removeAttribute("src");
    modal.classList.remove("wide");
    $("#expand").textContent = "Full screen";
  };
  $("#expand").onclick = () => {
    $("#expand").textContent = modal.classList.toggle("wide") ? "Restore" : "Full screen";
  };
  cards.forEach((card, i) => {
    const link = card.querySelector("a.report-link");
    let open = card.querySelector("button");
    if (!open) {
      link.firstChild.textContent = "Open in Power BI ";
      const group = document.createElement("div");
      group.className = "education-actions";
      link.before(group);
      open = document.createElement("button");
      open.className = "report-link education-open";
      open.textContent = "Explore dashboard";
      group.append(open, link);
    }
    open.setAttribute("aria-label", open.textContent.trim() + " · " + card.querySelector("h3").textContent);
    open.setAttribute("aria-haspopup", "dialog");
    open.onclick = () => show(i);
  });
  const filters = $(".filters");
  ["All reports", "Banking", "Elections", "Food", "Education"].forEach((label, i) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.setAttribute("aria-pressed", String(!i));
    b.onclick = () => {
      for (const item of filters.children) item.setAttribute("aria-pressed", String(item === b));
      cards.forEach((card, j) => (card.hidden = i !== 0 && j !== i - 1));
    };
    filters.append(b);
  });
  const plans = all(".plan");
  function quote() {
    const plan = plans[$("#scope").selectedIndex];
    $("#fee").textContent = "Request a Quote";
    $("#scope-detail").textContent = plan.querySelector("p").textContent;
    const text = encodeURIComponent(
      "Hi Varun, I would like to discuss a " +
        $("#scope").value.toLowerCase() +
        ".\n" +
        $("#brief").value.trim(),
    );
    $("#draft").onclick = () => location.assign( $("#contact .email").href + "?subject=BI%20project%20enquiry&body=" + text);
    $("#chat").onclick = () => window.open("https://wa.me/919473733774?text=" + text, "_blank", "noopener,noreferrer");
  }
  $("#estimate").oninput = quote;
  $("#estimate").onsubmit = (e) => e.preventDefault();
  quote();
})();
