import { enquiryCheck } from "./enquiry-check.js";

(() => {
  const dialog = document.querySelector("#enquiry");
  const find = (selector) => dialog.querySelector(selector);
  const form = find("#compose"),
    fields = form.elements;
  const kinds = {
    hire: ["Hiring enquiry", "Role details", "Share the location, responsibilities and interview process."],
    client: ["Project enquiry", "Project brief", "What data do you have and what would you like to achieve?"],
    general: ["General enquiry", "Message", "What would you like to discuss?"],
  };
  const drafts = new Map();
  let active,
    payload,
    pending = false;
  const training = () => fields.service.value === "Online training & mentorship";
  function adaptForm() {
    const lesson = active === "client" && training();
    find("#message-label").textContent = lesson ? "Training interests" : kinds[active][1];
    fields.message.placeholder = lesson ? "Topic, experience level and group size" : kinds[active][2];
  }
  fields.service.addEventListener("change", adaptForm);
  function switchKind() {
    if (active) drafts.set(active, fields.message.value);
    active = fields.intent.value;
    for (const pane of form.querySelectorAll("[data-for]")) {
      pane.hidden = pane.disabled = pane.dataset.for !== active;
    }
    adaptForm();
    fields.message.value = drafts.get(active) || "";
    fields.message.setCustomValidity("");
  }
  function display(review) {
    find("#save-error").textContent = "";
    find("#receipt").hidden = true;
    find("#consent").checked = false;
    find("#save-error").textContent = "";
    form.hidden = review;
    find("#review").hidden = !review;
    if (review) { check.start(); document.dispatchEvent(new Event("av:review")); }
    else check.clear();
    find("#step").textContent = review ? "02 / Review" : "01 / Enquiry details";
    find("#enquiry-title").firstChild.textContent = review ? "Your message" : "Get in touch";
    find("#copy-status").textContent = "";
    dialog.scrollTop = 0;
    if (dialog.open) find("#enquiry-title").focus({ preventScroll: true });
  }
  function open(kind, plan) {
    if (dialog.open) return;
    fields.intent.value = kind;
    if (kind === "client") {
      fields.service.value = plan || document.querySelector("#scope").value;
      drafts.set("client", plan ? "" : document.querySelector("#brief").value);
    }
    switchKind();
    display(false);
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  document.querySelectorAll("[data-enquiry]").forEach((button) => {
    button.hidden = false;
    button.addEventListener("click", (event) => {
      event.preventDefault();
      open(button.dataset.enquiry, button.dataset.plan);
    });
  });
  form.addEventListener("change", (e) => {
    if (e.target.name === "intent") switchKind();
  });
  form.addEventListener("input", (e) => e.target.setCustomValidity(""));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    for (const input of form.querySelectorAll("[required]:enabled")) {
      if (!input.value.trim()) {
        input.setCustomValidity("Please enter a value.");
        input.reportValidity();
        return;
      }
    }
    const data = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
    const currency = find("#currency").value;
    if (active === "client" && currency) data.budget = (currency + " " + data.budget).trim();
    const details = {
      hire: [
        ["Company", data.company],
        ["Job title", data.role],
        ["Work arrangement", data.work],
      ],
      client: [
        ["Service", data.service],
        ["Currency / budget", data.budget],
        ["Timeline", data.timeline],
      ],
      general: [["Topic", data.topic]],
    }[active];
    payload = data;
    const subject = active === "client" && training() ? "Online training enquiry" : kinds[active][0];
    const body = [
      "Hi Varun,",
      "",
      subject,
      ...details.filter(([, v]) => v).map(([k, v]) => k + ": " + v),
      "",
      data.message,
      "",
      data.person,
      data.email,
    ].join("\n");
    find("#summary").textContent = body;
    const mail =
      document.querySelector("#contact .email").href +
      "?subject=" +
      encodeURIComponent(subject) +
      "&body=" +
      encodeURIComponent(body);
    const chat = new URL(document.querySelector('#contact a[href^="https://wa.me/"]').href);
    chat.searchParams.set("text", body);
    find("#send-mail").onclick = () => location.assign(mail);
    find("#send-chat").onclick = () => window.open(chat.href, "_blank", "noopener,noreferrer");
    display(true);
  });
  find("#edit-message").onclick = () => display(false);
  find("#copy-message").onclick = async () => {
    try {
      await navigator.clipboard.writeText(find("#summary").textContent);
      find("#copy-status").textContent = "Message copied.";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(find("#summary"));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      find("#copy-status").textContent = "Use your device’s Copy command to copy the selected message.";
    }
  };

  dialog.addEventListener("cancel", (e) => {
    if (pending) e.preventDefault();
  });
  const save = find("#submit-now");
  const check = enquiryCheck(find("#submit-enquiry"), save);
  find("#submit-enquiry").onsubmit = async (e) => {
    e.preventDefault();
    if (pending || check.token === null || !payload || !find("#consent").checked) return;
    pending = true;
    save.textContent = "Saving…";
    const controls = dialog.querySelectorAll("button,#consent");
    controls.forEach((control) => (control.disabled = true));
    const error = find("#save-error");
    error.textContent = "";
    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Portfolio": "1" },
        body: JSON.stringify({ ...payload, consent: true, turnstile: check.token }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) {
        error.textContent =
          response.status === 403
            ? "Verification failed. Please complete the new check and submit again."
            : response.status === 429
            ? "Too many attempts. Please wait ten minutes or use email."
            : response.status === 400
              ? "Check your details and email address, then try again."
              : "Unable to save. Please retry or use email.";
        return;
      }
      const result = await response.json();
      if (!result.ref) throw Error();
      find("#review").hidden = true;
      find("#step").textContent = "03 / Confirmation";
      find("#enquiry-title").firstChild.textContent = "Enquiry received";
      find("#reference").textContent = result.ref;
      find("#receipt").hidden = false;
      document.dispatchEvent(new Event("av:saved"));
      dialog.scrollTop = 0;
      find("#enquiry-title").focus({ preventScroll: true });
    } catch {
      error.textContent =
        "We could not confirm receipt. Retry with the same details or contact Varun by email.";
    } finally {
      if (error.textContent) document.dispatchEvent(new Event("av:failed"));
      pending = false;
      save.textContent = "Submit enquiry →";
      controls.forEach((control) => (control.disabled = false));
      if (dialog.open && !find("#review").hidden) check.start();
      else check.clear();
    }
  };
  dialog.addEventListener("close", () => {
    check.clear();
    payload = null;
    form.reset();
    for (const input of form.querySelectorAll("[required]")) input.setCustomValidity("");
    drafts.clear();
    active = null;
    find("#summary").textContent = "";
    for (const link of dialog.querySelectorAll("#send-chat, #send-mail")) link.onclick = null;
    if (["#enquiry","#hire","#course","#project-brief"].includes(location.hash)) {
      history.replaceState(history.state, "", location.pathname + location.search + "#contact");
      document.querySelector("#contact [data-enquiry]").focus();
    }
  });
  function route() {
    if (["#enquiry","#hire","#course","#project-brief"].includes(location.hash)) {
      document.querySelector("#contact").scrollIntoView({ behavior: "instant" });
      if (location.hash === "#course") open("client", "Online training & mentorship");
      else if (location.hash === "#project-brief") {
        const services=new Map([
          ["live","Live data integration"],["migration","Single dashboard"],["dashboard","Power BI dashboards"],
          ["social","Social media analytics"],["automation","Full BI solution"],["audit","Dashboard audit"]
        ]);
        open("client",services.get(new URLSearchParams(location.search).get("service"))||"Other / Help me decide");
      }
      else if (location.hash === "#hire") open("hire");
      else open("general");
    } else if (dialog.open && !pending) dialog.close();
  }
  addEventListener("hashchange", route);
  route();
})();
