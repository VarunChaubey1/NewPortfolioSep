import {createRenderer} from "./renderer.js";
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s),
    state = window.portfolioScene;
  const limited = navigator.connection?.saveData || navigator.deviceMemory <= 2;
  const smallScreen = matchMedia("(max-width: 800px)");
  let resolution = 1, slowFrames = 0, fastFrames = 0;
  let sizeDirty = true,
    smooth = 0,
    drawOnce = true;
  let canvas = $("#gl");
  let render = () => {};
  let mouseX = 0,
    mouseY = 0,
    mx = 0,
    my = 0;
  const stage = $("#scene");
  stage.addEventListener("pointermove", (e) => {
    if (state.paused) return;
    const r = stage.getBoundingClientRect();
    mouseX = ((e.clientX - r.left) / r.width) * 2 - 1;
    mouseY = ((e.clientY - r.top) / r.height) * 2 - 1;
  });
  stage.addEventListener("pointerleave", () => {
    mouseX = mouseY = 0;
  });
  let width, height, desktop;
  function snapshot(t, p) {
    if (sizeDirty) {
      desktop = !smallScreen.matches;
      const dpr = Math.min(devicePixelRatio || 1, limited ? 1 : desktop ? 1.5 : 1.25) * resolution;
      width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      sizeDirty = false;
    }
    return {t, p, mx, my, width, height, desktop};
  }
  function localRenderer() {
    const draw = createRenderer(canvas);
    render = (t, p) => draw(snapshot(t, p));
  }
  function startRenderer() {
    // Keep touch and scroll events responsive on phones that support offscreen rendering.
    if (!canvas.transferControlToOffscreen || !window.Worker)
      return localRenderer();
    let worker, watchdog, busy = false, pending;
    function fallback() {
      if (!worker) return;
      worker.terminate();
      worker = null;
      clearTimeout(watchdog);
      // Transferred canvases cannot acquire another context.
      const replacement = canvas.cloneNode(false);
      canvas.replaceWith(replacement);
      canvas = replacement;
      localRenderer();
      redraw();
    }
    try {
      worker = new Worker(canvas.dataset.worker, {type:"module"});
      worker.onerror = fallback;
      const surface = canvas.transferControlToOffscreen();
      worker.postMessage({surface}, [surface]);
      watchdog = setTimeout(fallback, 4000);
      // Keep only the latest pose while the renderer is busy, including a final paused pose.
      function send(pose) {
        if (busy) { pending = pose; return; }
        busy = true;
        worker.postMessage(pose);
      }
      worker.onmessage = ({data}) => {
        if (!worker) return;
        if (data === "failed") return fallback();
        clearTimeout(watchdog);
        busy = false;
        if (pending) {
          const pose = pending;
          pending = null;
          send(pose);
        }
      };
      render = (t, p) => send(snapshot(t, p));
    } catch {
      if (worker) fallback();
      else localRenderer();
    }
  }

  // Decrease pixel work only after sustained missed frames. Recover slowly to avoid oscillation.
  function adapt(delta) {
    if (delta > 250) return;
    slowFrames = delta > 45 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    fastFrames = delta < 36 ? fastFrames + 1 : 0;
    if (slowFrames >= 8 && resolution > 0.75) {
      resolution -= 0.125;
    } else if (fastFrames >= 180 && resolution < 1) {
      resolution += 0.125;
    } else return;
    slowFrames = fastFrames = 0;
    sizeDirty = true;
  }
  let last = 0,
    time = 0,
    visible = false,
    queued = false;
  function schedule() {
    if (!queued && visible && !document.hidden && (drawOnce || !state.paused)) {
      queued = true;
      requestAnimationFrame(frame);
    }
  }
  function frame(now) {
    queued = false;
    if (!visible || document.hidden) return;
    const elapsed = now - last;
    const dt = Math.min(0.08, elapsed / 1000);
    const moving = Math.abs(state.progress - smooth) > 0.001 ||
      Math.abs(mouseX - mx) + Math.abs(mouseY - my) > 0.01;
    const responsive = moving && !limited && !smallScreen.matches;
    const interval = responsive ? 15 : !moving && (limited || resolution < 1) ? 48 : 32;
    if (!drawOnce && (state.paused || elapsed < interval)) {
      schedule();
      return;
    }
    // The frame cap itself should not cause a downgrade on 60 Hz screens.
    if (!drawOnce && last && (interval < 48 || elapsed > 56)) adapt(elapsed);
    last = now;
    if (!state.paused) {
      time += dt;
      smooth += (state.progress - smooth) * (1 - Math.pow(0.925, dt * 60));
      const follow = 1 - Math.pow(0.945, dt * 60);
      mx += (mouseX - mx) * follow;
      my += (mouseY - my) * follow;
    }
    render(time, smooth);
    drawOnce = false;
    schedule();
  }
  function redraw() {
    sizeDirty = true;
    drawOnce = true;
    schedule();
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    redraw();
  }).observe($("#scene"));
  new ResizeObserver(redraw).observe($("#scene"));
  addEventListener("motionchange", redraw);
  document.addEventListener("visibilitychange", redraw);
  startRenderer();
})();
