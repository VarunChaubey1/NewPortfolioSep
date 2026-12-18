(() => {
  const profile = document.querySelector("#recruiter");
  const menu = document.querySelector("#menu");
  function openProfile() {
    if (profile.open) return;
    if (menu.getAttribute("aria-expanded") === "true") {
      menu.click();
      menu.focus({ preventScroll: true });
    }
    profile.showModal();
    profile.scrollTop = 0;
  }
  document.querySelectorAll("[data-recruiter]").forEach((button) => {
    button.addEventListener("click", openProfile);
  });
  profile.addEventListener("click", (event) => {
    if (event.target !== profile) return;
    const bounds = profile.getBoundingClientRect();
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    )
      profile.close();
  });
  profile.addEventListener("close", () => {
    if (location.hash === "#recruiter") {
      history.replaceState(history.state, "", location.pathname + location.search);
      const trigger = document.querySelector(".navlinks [data-recruiter]");
      (trigger.offsetWidth ? trigger : menu).focus({ preventScroll: true });
    }
  });
  function readHash() {
    if (location.hash === "#recruiter") openProfile();
    else if (profile.open) profile.close();
  }
  window.addEventListener("hashchange", readHash);
  readHash();
})();
