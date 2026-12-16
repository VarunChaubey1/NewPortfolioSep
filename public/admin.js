(() => {
  const $ = (s) => document.querySelector(s);
  const kinds = { hire: "Recruiter", client: "Freelance client", general: "General enquiry" };
  const labels = {
    company: "Company",
    role: "Role",
    work: "Work arrangement",
    service: "Service",
    timeline: "Timeline",
    budget: "Budget",
    topic: "Topic",
    message: "Message",
  };
  let leads = [],
    shown = [];
  function el(tag, value) {
    const node = document.createElement(tag);
    node.textContent = value;
    return node;
  }
  function lock() {
    leads = [];
    shown = [];
    dashboard.clear();
    $("#inbox").hidden = $("#logout").hidden = true;
    $("#items").replaceChildren();
    $("#metrics").replaceChildren();
    $("#search").value = $("#kind").value = $("#filter").value = "";
    $("#login").hidden = false;
  }
  async function api(path, data) {
    const response = await fetch(
      "/api/" + path,
      data
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Portfolio": "1" },
            body: JSON.stringify(data),
          }
        : { cache: "no-store" },
    );
    if (response.status === 401) {
      lock();
      throw Error(path === "login" ? "Check your access key." : "Please sign in.");
    }
    if (!response.ok)
      throw Error(
        response.status === 429
          ? "Too many attempts. Please wait five minutes."
          : "Could not complete the request. Please retry.",
      );
    return response.json();
  }
  function count() {
    const metrics = $("#metrics");
    metrics.replaceChildren();
    for (const label of ["Total", "New", "Contacted", "Closed"]) {
      const card = document.createElement("article");
      card.append(
        el("small", label),
        el("strong", label === "Total" ? leads.length : leads.filter((x) => x.status === label).length),
      );
      metrics.append(card);
    }
  }
  function due() {
    const today = new Date().toLocaleDateString("sv-SE");
    const list = leads.filter((x) => x.status !== "Closed" && x.followup && x.followup <= today);
    $("#due").textContent = list.length
      ? "Due or overdue · " + list.map((x) => x.ref).join(", ")
      : "No follow-ups due today.";
  }
  function render() {
    due();

    count();
    const list = $("#items");
    list.replaceChildren();
    shown = [];
    const term = $("#search").value.trim().toLowerCase();
    for (const item of leads) {
      const { ref, body, created, delivery, status } = item;
      if ($("#filter").value && $("#filter").value !== status) continue;
      if ($("#kind").value && $("#kind").value !== body.intent) continue;
      if (![body.person, body.email, ref].join(" ").toLowerCase().includes(term)) continue;
      shown.push(item);
      const row = document.createElement("details"),
        title = document.createElement("summary");
      title.append(
        el("strong", body.person),
        el("small", kinds[body.intent]),
        el("time", new Date(created * 1000).toLocaleString("en-IN")),
        el("span", status),
      );
      const info = document.createElement("dl");
      for (const [key, val] of [
        ["Reference", ref],
        ["Email", body.email],
        ...Object.entries(labels).map(([k, l]) => [l, body[k]]),
        ["Notification", delivery],
      ]) {
        if (val) info.append(el("dt", key), el("dd", val));
      }
      info.append(el("dt", "Visitor receipt"), el("dd", item.acknowledgement || "Off"));
      const actions = document.createElement("div");
      actions.className = "row";
      const reply = el("a", "Reply by email ↗");
      reply.href = "mailto:" + encodeURIComponent(body.email).replace("%40", "@") + "?subject=Re%3A%20" + ref;
      const select = document.createElement("select");
      select.setAttribute("aria-label", "Enquiry status");
      for (const choice of ["New", "Contacted", "Closed"]) select.add(new Option(choice, choice));
      select.value = status;
      select.onchange = async () => {
        select.disabled = true;
        try {
          await api("private/status", { ref, status: select.value });
          item.status = select.value;
          due();
          title.lastChild.textContent = item.status;
          count();
          if ($("#filter").value) render();
          $("#error").textContent = "";
        } catch (e) {
          select.value = item.status;
          $("#error").textContent = e.message;
        } finally {
          select.disabled = false;
        }
      };
      const label = el("label", "Follow-up ");
      const date = document.createElement("input");
      date.type = "date";
      date.value = item.followup || "";
      date.onchange = async () => {
        date.disabled = true;
        try {
          await api("private/followup", { ref, date: date.value });
          item.followup = date.value;
          title.firstChild.textContent = body.person + (item.followup ? " · " + item.followup : "");
          due();
          $("#error").textContent = "";
        } catch (e) {
          date.value = item.followup;
          $("#error").textContent = e.message;
        } finally {
          date.disabled = false;
        }
      };
      label.append(date);
      actions.append(reply, select, label);
      if (item.followup) title.firstChild.append(el("small", " · " + item.followup));

      row.append(title, info, actions);
      list.append(row);
    }
    if (!list.childElementCount)
      list.append(
        el(
          "p",
          leads.length
            ? "No matching enquiries."
            : "Your inbox is empty. Submitted enquiries will appear here.",
        ),
      );
  }
  async function load(first = false) {
    try {
      const data = await api("private/leads");
      leads = data.leads;
      dashboard.load(data, api, () => shown);
      $("#login").hidden = true;
      $("#inbox").hidden = $("#logout").hidden = false;
      $("#mail").textContent = data.mail
        ? "Email notifications configured. Check delivery status in each enquiry."
        : "Email notifications await setup. Enquiries are saved here and notifications are queued.";
      $("#error").textContent = "";
      render();
    } catch (e) {
      lock();
      $("#error").textContent = first && e.message === "Please sign in." ? "" : e.message;
    }
  }
  $("#login").onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api("login", { key: $("#key").value.trim() });
      await load();
    } catch (e) {
      $("#error").textContent = e.message;
    } finally {
      $("#key").value = "";
    }
  };
  $("#logout").onclick = async () => {
    lock();
    try {
      await api("private/logout", {});
      $("#error").textContent = "";
    } catch (e) {
      $("#error").textContent = "Sign-out could not be confirmed. Please clear site cookies.";
    }
  };
  $("#refresh").onclick = () => load();
  for (const control of document.querySelectorAll(".tools input,.tools select")) control.oninput = render;
  window.addEventListener("pagehide", lock);
  window.addEventListener("pageshow", () => load(true));
})();
