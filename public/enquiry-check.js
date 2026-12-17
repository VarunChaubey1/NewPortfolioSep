let scriptReady;
function loadScript() {
  if (window.turnstile) return Promise.resolve();
  if (!scriptReady) {
    scriptReady = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      const timer = setTimeout(() => script.onerror(), 12000);
      script.onload = () => { clearTimeout(timer); resolve(); };
      script.onerror = () => {
        clearTimeout(timer);
        script.remove();
        scriptReady = null;
        reject(new Error("Verification unavailable"));
      };
      document.head.append(script);
    });
  }
  return scriptReady;
}

export function enquiryCheck(form, submit) {
  const holder = form.querySelector("#verification");
  const status = form.querySelector("#verification-status");
  const retry = form.querySelector("#retry-check");
  let widget, token, generation = 0;
  function clear() {
    generation++;
    token = null;
    submit.disabled = true;
    retry.hidden = true;
    status.textContent = "";
    if (widget !== undefined) window.turnstile.remove(widget);
    widget = undefined;
    holder.replaceChildren();
  }
  async function start() {
    clear();
    const current = generation;
    status.textContent = "Checking your browser…";
    function fail() {
      if (generation !== current) return;
      token = null;
      submit.disabled = true;
      status.textContent = "Please retry verification or use email or WhatsApp below.";
      retry.hidden = false;
    }
    try {
      const response = await fetch("/api/enquiry-check", { signal: AbortSignal.timeout(6000) });
      if (!response.ok) throw new Error();
      const { sitekey } = await response.json();
      if (generation !== current) return;
      if (sitekey === null) {
        status.textContent = "";
        token = "";
        submit.disabled = false;
        return;
      }
      if (!sitekey) throw new Error();
      await loadScript();
      if (generation !== current) return;
      widget = window.turnstile.render(holder, {
        sitekey, action: "enquiry", theme: "dark", size: status.clientWidth >= 300 ? "flexible" : "compact",
        retry: "never", "refresh-expired": "never", "response-field": false,
        callback(value) {
          if (generation !== current) return;
          token = value;
          status.textContent = "Verification complete.";
          retry.hidden = true;
          submit.disabled = false;
        },
        "before-interactive-callback"() {
          if (generation === current) status.textContent = "Complete the Cloudflare check above to submit.";
        },
        "expired-callback": fail, "error-callback": fail, "timeout-callback": fail,
      });
    } catch { fail(); }
  }
  retry.onclick = start;
  return { start, clear, get token() { return token; } };
}
