import {createRenderer, ease} from "./renderer.js";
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
  const stage = $(".stage");
  stage.addEventListener("pointermove", (e) => {
    const r = stage.getBoundingClientRect();
    mouseX = ((e.clientX - r.left) / r.width) * 2 - 1;
    mouseY = ((e.clientY - r.top) / r.height) * 2 - 1;
  });
  stage.addEventListener("pointerleave", () => {
    mouseX = mouseY = 0;
  });
  // Canvas software renderer: same 3D ring concept on devices without WebGL.
  let software = false;
  function initSoftware() {
    if (software) return;
    const c = document.createElement("canvas");
    c.setAttribute("aria-hidden", "true");
    canvas.after(c);
    canvas.style.display = "none";
    $(".fallback-orb").style.display = "none";
    const ctx = c.getContext("2d");
    if (!ctx) {
      $(".fallback-orb").style.display = "block";
      return;
    }
    software = true;
    const TAU = Math.PI * 2;
    function tor(R, r, n = 64, m = 16) {
      const pts = [],
        norm = [],
        faces = [];
      for (let a = 0; a < n; a++)
        for (let b = 0; b < m; b++) {
          let u = (a / n) * TAU,
            v = (b / m) * TAU,
            cu = Math.cos(u),
            su = Math.sin(u),
            cv = Math.cos(v),
            sv = Math.sin(v);
          pts.push([(R + r * cv) * cu, (R + r * cv) * su, r * sv]);
          norm.push([cu * cv, su * cv, sv]);
          faces.push([
            a * m + b,
            ((a + 1) % n) * m + b,
            ((a + 1) % n) * m + ((b + 1) % m),
            a * m + ((b + 1) % m),
          ]);
        }
      return { pts, norm, faces };
    }
    // The software fallback projects, sorts and paints every face on the UI thread.
    const meshes = smallScreen.matches || limited
      ? [tor(1.65, 0.25, 48, 12), tor(1.14, 0.16, 48, 12), tor(2.05, 0.032, 48, 6), tor(0.72, 0.065, 36, 8)]
      : [tor(1.65, 0.25), tor(1.14, 0.16), tor(2.05, 0.032, 64, 8), tor(0.72, 0.065, 48, 12)];
    function rotate(v, a, b, d) {
      let [x, y, z] = v,
        ca = Math.cos(a),
        sa = Math.sin(a),
        cb = Math.cos(b),
        sb = Math.sin(b),
        cd = Math.cos(d),
        sd = Math.sin(d),
        Y = y * ca - z * sa,
        Z = y * sa + z * ca,
        X = x * cb + Z * sb;
      Z = -x * sb + Z * cb;
      return [X * cd - Y * sd, X * sd + Y * cd, Z];
    }
    let lastDraw = -1;
    render = (t, p) => {
      if (!state.paused && t - lastDraw < 0.032 && lastDraw >= 0) return;
      lastDraw = t;
      let r = c.getBoundingClientRect(),
        d = Math.min(devicePixelRatio || 1, limited ? 1 : 1.35),
        W = r.width,
        H = r.height;
      if (!W || !H) return;
      if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) {
        c.width = Math.round(W * d);
        c.height = Math.round(H * d);
      }
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.clearRect(0, 0, W, H);
      let cx = W * (innerWidth > 800 ? 0.53 : 0.5),
        cy = H * 0.5,
        zoom = Math.min(W, H) * 1.43,
        scale = (1 + 0.12 * p) * (1 - 0.58 * ease((p - 0.63) / 0.3)),
        angle = t * 0.16 + p * 2.3;
      function proj(v) {
        let z = 7.7 - v[2],
          f = zoom / z;
        return [cx + v[0] * f, cy - v[1] * f, v[2]];
      }
      let faces = [];
      const cfg = [
        [0.82 + my * 0.25 + p * 0.75, -0.47 + mx * 0.28, angle, [176, 75, 38]],
        [1.4 + my * 0.25, 1.02 + mx * 0.28 + p * 0.4, -angle * 1.3, [192, 135, 85]],
        [0.53 + my * 0.25, -0.7 + mx * 0.28, angle * 0.6, [255, 100, 48]],
        [1.8 + my * 0.25, 0.2 + mx * 0.28, -angle, [180, 132, 82]],
      ];
      meshes.forEach((m, i) => {
        let [a, b, z, base] = cfg[i],
          pts = m.pts.map((v) =>
            proj(
              rotate(
                v.map((q) => q * scale),
                a,
                b,
                z,
              ),
            ),
          ),
          ns = m.norm.map((v) => rotate(v, a, b, z));
        m.faces.forEach((f) => {
          const n = f.reduce(
            (v, j) => [v[0] + ns[j][0] / 4, v[1] + ns[j][1] / 4, v[2] + ns[j][2] / 4],
            [0, 0, 0],
          );
          if (n[2] < -0.14) return;
          let d = Math.max(0, n[0] * -0.43 + n[1] * 0.72 + n[2] * 0.55),
            rim = Math.pow(1 - Math.max(0, n[2]), 2),
            spec = Math.pow(Math.max(0, n[0] * -0.25 + n[1] * 0.42 + n[2] * 0.87), 18),
            stripe = Math.pow(0.5 + 0.5 * Math.sin(n[1] * 13 + n[0] * 4), 8);
          let col = base.map((x, k) =>
            Math.round(
              Math.min(
                255,
                x * (0.19 + 0.83 * d) +
                  [255, 210, 160][k] * (spec * 0.67 + stripe * 0.19) +
                  [220, 70, 28][k] * rim * 0.28,
              ),
            ),
          );
          faces.push({
            p: f.map((j) => pts[j]),
            z: f.reduce((v, j) => v + pts[j][2] / 4, 0),
            color: `rgb(${col.join(",")})`,
          });
        });
      });
      for (let k = 0; k < 38; k++) {
        let a = k * 2.39996 + t * 0.11,
          rr = 2.16 + (k % 5) * 0.13,
          pt = proj([Math.cos(a) * rr, Math.sin(a) * rr * 0.77, Math.sin(a * 1.5 + k) * 0.8]);
        faces.push({ z: pt[2], dot: pt, r: k % 5 === 0 ? 3 : 1.5 + (k % 3) * 0.5 });
      }
      let morph = ease((p - 0.58) / 0.32);
      if (morph > 0.001) {
        for (let i = 0; i < 5; i++) {
          for (let j = 0; j < [3, 5, 4, 7, 9][i]; j++) {
            let a = 0.13 * morph;
            let vs = [
              [-1, -1, -1],
              [1, -1, -1],
              [1, 1, -1],
              [-1, 1, -1],
              [-1, -1, 1],
              [1, -1, 1],
              [1, 1, 1],
              [-1, 1, 1],
            ].map((v) =>
              proj(
                rotate(
                  v.map((q) => q * a),
                  0.16 + my * 0.1,
                  0.35 + mx * 0.18,
                  0.05,
                ).map((q, k) => q + [(i - 2) * 0.65, -1.2 + j * 0.27, 0.65][k]),
              ),
            );
            for (const [f, col] of [
              [[4, 5, 6, 7], "#dc7345"],
              [[0, 4, 7, 3], "#914027"],
              [[3, 7, 6, 2], "#ffc18a"],
              [[1, 2, 6, 5], "#a94e2e"],
            ])
              faces.push({ p: f.map((k) => vs[k]), z: f.reduce((a, k) => a + vs[k][2] / 4, 0), color: col });
          }
        }
      }
      faces.push({ z: 0, core: true });
      faces.sort((a, b) => a.z - b.z);
      for (const f of faces) {
        if (f.core) {
          let rad = (zoom / 7.7) * 0.52 * (1 + p * 0.2) * (1 - 0.75 * ease((p - 0.63) / 0.3)),
            g = ctx.createRadialGradient(cx - rad * 0.35, cy - rad * 0.4, rad * 0.05, cx, cy, rad);
          g.addColorStop(0, "#ffe0ad");
          g.addColorStop(0.22, "#e59b65");
          g.addColorStop(0.56, "#a94325");
          g.addColorStop(0.85, "#492016");
          g.addColorStop(1, "#db6539");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, TAU);
          ctx.fill();
          continue;
        }
        if (f.dot) {
          ctx.fillStyle = "#df996c";
          ctx.globalAlpha = 0.7;
          ctx.beginPath();
          ctx.arc(f.dot[0], f.dot[1], f.r, 0, TAU);
          ctx.fill();
          ctx.globalAlpha = 1;
          continue;
        }
        ctx.beginPath();
        ctx.moveTo(f.p[0][0], f.p[0][1]);
        for (let j = 1; j < f.p.length; j++) ctx.lineTo(f.p[j][0], f.p[j][1]);
        ctx.closePath();
        ctx.fillStyle = f.color;
        ctx.strokeStyle = f.color;
        ctx.lineWidth = 0.65;
        ctx.fill();
        ctx.stroke();
      }
    };
    drawOnce = true;
  }
  let width, height, desktop;
  function snapshot(t, p) {
    if (sizeDirty) {
      const rect = canvas.getBoundingClientRect();
      desktop = !smallScreen.matches;
      const dpr = Math.min(devicePixelRatio || 1, limited ? 1 : desktop ? 1.5 : 1.25) * resolution;
      width = Math.max(1, Math.round(rect.width * dpr));
      height = Math.max(1, Math.round(rect.height * dpr));
      sizeDirty = false;
    }
    return {t, p, mx, my, width, height, desktop};
  }
  function localRenderer() {
    try {
      const draw = createRenderer(canvas);
      render = (t, p) => draw(snapshot(t, p));
      canvas.addEventListener("webglcontextlost", () => {
        initSoftware();
        redraw();
      }, {once:true});
    } catch {
      initSoftware();
    }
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
      // Keep only the latest pose while the GPU is busy, including a final paused pose.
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

  // Draw the first frame under the intro, then wait until its opaque cover starts lifting.
  const intro = $("#intro-v3");
  let covered = true;
  intro.addEventListener("animationstart", e => {
    if (e.animationName === "intro-out") covered = false;
  });
  // Cancel the cover early if the visitor skips the intro.
  intro.addEventListener("animationcancel", e => {
    if (e.animationName === "intro-out") covered = false;
  });
  // Decrease pixel work only after sustained missed frames. Recover slowly to avoid oscillation.
  function adapt(delta) {
    if (software || delta > 250) return;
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
    const responsive = moving && !software && !limited && !smallScreen.matches;
    const interval = responsive ? 15 : !moving && (limited || software || resolution < 1) ? 48 : 32;
    if (covered && (!intro.classList.contains("play") || now > 1800)) covered = false;
    if (!drawOnce && (state.paused || covered || elapsed < interval)) {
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
  }).observe($(".journey"));
  new ResizeObserver(redraw).observe($("#scene"));
  addEventListener("motionchange", redraw);
  document.addEventListener("visibilitychange", redraw);
  startRenderer();
})();
