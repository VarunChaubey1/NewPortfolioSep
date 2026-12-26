(() => {
  const $ = (s) => document.querySelector(s),
    all = (s) => Array.from(document.querySelectorAll(s));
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

  $("#chat").onclick = () => window.open(document.querySelector("[data-whatsapp]").href + "?text=" +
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
