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
  }
  const draft = $("#quote-email");
  const message = $("#quote-body");
  const status = $("#quote-status");
  const recipient = $("#contact .email").href.slice("mailto:".length);
  const subject = $("#quote-subject").textContent;
  const compose = () => [
    "Hi Varun,",
    "I would like to discuss a " + $("#scope").value.toLowerCase().replace(" bi ", " BI ") + ".",
    $("#brief").value.trim(),
  ].filter(Boolean).join("\n\n");

  $("#chat").onclick = () => window.open("https://wa.me/919473733774?text=" +
    encodeURIComponent(compose()), "_blank", "noopener,noreferrer");
  $("#draft").onclick = () => {
    $("#quote-to").textContent = recipient;
    message.textContent = compose();
    status.textContent = "Choose an app to review and send your email, or copy the message.";
    draft.showModal();
    draft.scrollTop = message.scrollTop = 0;
  };
  $("#quote-close").onclick = () => draft.close();
  draft.onclose = () => { message.textContent = ""; };

  // Only build the draft URL when the visitor chooses a provider.
  function openDraft(provider) {
    const to = encodeURIComponent(recipient);
    const fields = "subject=" + encodeURIComponent(subject) + "&body=" +
      encodeURIComponent(message.textContent.replace(/\n/g, "\r\n"));
    status.textContent = "If the draft doesn't open or looks incomplete, copy the message and email it to " + recipient + ".";
    if (provider === "app") {
      window.open("mailto:" + to.replace("%40", "@") + "?" + fields, "_blank", "noopener,noreferrer");
      return;
    }
    const url = provider === "gmail"
      ? "https://mail.google.com/mail/?view=cm&fs=1&to=" + to + "&" + fields.replace(/^subject=/, "su=")
      : "https://outlook.live.com/mail/0/deeplink/compose?to=" + to + "&" + fields;
    window.open(url, "_blank", "noopener,noreferrer");
  }
  for (const provider of ["gmail", "outlook", "app"])
    $("#quote-" + provider).onclick = () => openDraft(provider);
  $("#quote-copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(message.textContent);
      status.textContent = "Message copied. Paste it into your email app.";
    } catch {
      message.focus();
      const range = document.createRange();
      range.selectNodeContents(message);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = "Message selected. Use your device’s Copy command.";
    }
  }
  $("#estimate").oninput = quote;
  $("#estimate").onsubmit = (e) => e.preventDefault();
  quote();
})();
