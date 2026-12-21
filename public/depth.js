// Perspective for both the homepage cards and separate work galleries.
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const canPoint = matchMedia("(any-hover: hover) and (any-pointer: fine)");
  const off = () => document.documentElement.classList.contains("motion-off") ||
    (reduced.matches && !document.querySelector("#motion"));
  const cards = [...document.querySelectorAll(
    ".report-picks a,.case-grid .impact,.power-card,.gallery-grid article,.evidence-grid a,.service-card,.tool-picker button"
  )];
  const incoming = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      incoming.unobserve(entry.target);
      if (off() || !entry.target.animate) continue;
      if (!canPoint.matches && CSS.supports("animation-timeline:view()") &&
          !entry.target.closest(".showcase")) continue;
      const effect = entry.target.animate([
        { opacity: .24, transform: "perspective(950px) translateY(26px) rotateX(-9deg) scale(.975)" },
        { opacity: 1, transform: "perspective(950px) translateY(0) rotateX(0) scale(1)" }
      ], {duration: 620, easing: "cubic-bezier(.16,.78,.24,1)"});
      effect.id = "arrive";
    }
  }, {threshold:.07});
  cards.forEach(card => {
    card.classList.add("depth-card");
    incoming.observe(card);
    let frame = 0, point;
    function reset() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      card.classList.remove("tilting");
      for (const prop of ["--pitch-card","--yaw-card","--light-x","--light-y"])
        card.style.removeProperty(prop);
      for (const animation of card.getAnimations())
        if (animation.id === "arrive") animation.cancel();
    }
    function track() {
      frame = 0;
      if (off() || !card.matches(":hover")) return;
      const r = card.getBoundingClientRect();
      const unit = v => Math.min(1, Math.max(0, v));
      const x = unit((point.clientX - r.left) / r.width);
      const y = unit((point.clientY - r.top) / r.height);
      const range = card.matches(".power-card") ? 7 : 12;
      card.classList.add("tilting");
      card.style.setProperty("--pitch-card", (0.5-y)*range + "deg");
      card.style.setProperty("--yaw-card", (x-0.5)*range + "deg");
      card.style.setProperty("--light-x", x*100 + "%");
      card.style.setProperty("--light-y", y*100 + "%");
    }
    card.addEventListener("pointermove", e => {
      if (off() || e.pointerType === "touch" || !canPoint.matches) return;
      point = e;
      if (!frame) frame = requestAnimationFrame(track);
    }, {passive:true});
    for (const event of ["pointerleave","pointercancel","focusout"])
      card.addEventListener(event,reset);
    addEventListener("motionchange",reset);
    reduced.addEventListener("change",reset);
  });
})();
