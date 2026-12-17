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
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ease = (x) => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  };
  // Procedural WebGL scene: actual 3D mesh geometry, perspective projection and lighting.
  const canvas = $("#gl");
  let gl;
  try {
    gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: false });
  } catch {}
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
  if (gl) {
    try {
      const vs = `attribute vec3 aPos;attribute vec3 aNorm;uniform mat4 uModel;uniform mat4 uProj;uniform float uScale;varying vec3 vP;varying vec3 vN;void main(){vec4 p=uModel*vec4(aPos*uScale,1.);vP=p.xyz;vN=normalize(mat3(uModel)*aNorm);gl_Position=uProj*vec4(p.xyz+vec3(0.,0.,-7.7),1.);}`;
      const fs = `precision mediump float;varying vec3 vP;varying vec3 vN;uniform vec3 uColor;uniform float uMetal;void main(){vec3 n=normalize(vN);vec3 eye=normalize(vec3(0.,0.,7.7)-vP);vec3 l=normalize(vec3(-3.,5.,4.));vec3 l2=normalize(vec3(4.,-1.,-2.));float d=max(dot(n,l),0.);float d2=max(dot(n,l2),0.);vec3 r=reflect(-eye,n);float spec=pow(max(dot(n,normalize(l+eye)),0.),40.);float spec2=pow(max(dot(n,normalize(l2+eye)),0.),18.);float fres=pow(1.-max(dot(n,eye),0.),3.);float band=smoothstep(.40,.70,abs(r.y+.22*r.x));float stripe=pow(.5+.5*sin(r.y*14.+r.x*4.),10.);vec3 col=uColor*(.10+.75*d+.32*d2)+uMetal*(vec3(.8,.67,.52)*band*.36+vec3(.95,.76,.57)*stripe*.30);col+=vec3(1.,.83,.63)*spec*.85+vec3(1.,.28,.10)*spec2*.85+vec3(.98,.32,.12)*fres*.28;gl_FragColor=vec4(col,1.);}`;
      function shader(type, src) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
        return s;
      }
      const program = gl.createProgram();
      gl.attachShader(program, shader(gl.VERTEX_SHADER, vs));
      gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      const loc = {
        pos: gl.getAttribLocation(program, "aPos"),
        norm: gl.getAttribLocation(program, "aNorm"),
      };
      for (const n of ["uModel", "uProj", "uScale", "uColor", "uMetal"])
        loc[n] = gl.getUniformLocation(program, n);
      gl.enable(gl.DEPTH_TEST);
      // All meshes are closed with outward winding.
      gl.enable(gl.CULL_FACE);
      gl.clearColor(0, 0, 0, 0);
      function mesh(vertices, indices) {
        const v = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, v);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
        const i = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
        return { v, i, count: indices.length };
      }
      function torus(R, r, nu = 96, nv = 24) {
        const v = [],
          ind = [];
        for (let a = 0; a <= nu; a++) {
          const u = (a / nu) * Math.PI * 2;
          for (let b = 0; b <= nv; b++) {
            const w = (b / nv) * Math.PI * 2,
              c = Math.cos(u),
              s = Math.sin(u),
              cw = Math.cos(w),
              sw = Math.sin(w);
            v.push((R + r * cw) * c, (R + r * cw) * s, r * sw, c * cw, s * cw, sw);
          }
        }
        for (let a = 0; a < nu; a++)
          for (let b = 0; b < nv; b++) {
            const k = a * (nv + 1) + b,
              j = k + nv + 1;
            ind.push(k, j, k + 1, j, j + 1, k + 1);
          }
        return mesh(v, ind);
      }
      function sphere(R, nu = 48, nv = 32) {
        const v = [],
          ind = [];
        for (let a = 0; a <= nu; a++) {
          let u = (a / nu) * 2 * Math.PI;
          for (let b = 0; b <= nv; b++) {
            let w = (b / nv) * Math.PI,
              x = Math.sin(w) * Math.cos(u),
              y = Math.cos(w),
              z = Math.sin(w) * Math.sin(u);
            v.push(R * x, R * y, R * z, x, y, z);
          }
        }
        for (let a = 0; a < nu; a++)
          for (let b = 0; b < nv; b++) {
            let k = a * (nv + 1) + b,
              j = k + nv + 1;
            ind.push(k, j, k + 1, j, j + 1, k + 1);
          }
        return mesh(v, ind);
      }
      function cube() {
        let v = [],
          i = [];
        const faces = [
          [
            [1, 0, 0],
            [
              [1, -1, -1],
              [1, 1, -1],
              [1, 1, 1],
              [1, -1, 1],
            ],
          ],
          [
            [-1, 0, 0],
            [
              [-1, -1, 1],
              [-1, 1, 1],
              [-1, 1, -1],
              [-1, -1, -1],
            ],
          ],
          [
            [0, 1, 0],
            [
              [-1, 1, -1],
              [-1, 1, 1],
              [1, 1, 1],
              [1, 1, -1],
            ],
          ],
          [
            [0, -1, 0],
            [
              [-1, -1, 1],
              [-1, -1, -1],
              [1, -1, -1],
              [1, -1, 1],
            ],
          ],
          [
            [0, 0, 1],
            [
              [-1, -1, 1],
              [1, -1, 1],
              [1, 1, 1],
              [-1, 1, 1],
            ],
          ],
          [
            [0, 0, -1],
            [
              [1, -1, -1],
              [-1, -1, -1],
              [-1, 1, -1],
              [1, 1, -1],
            ],
          ],
        ];
        faces.forEach(([n, p], f) => {
          p.forEach((q) => v.push(...q, ...n));
          let k = f * 4;
          i.push(k, k + 1, k + 2, k, k + 2, k + 3);
        });
        return mesh(v, i);
      }
      const rings = [
          torus(1.65, 0.25),
          torus(1.14, 0.16),
          torus(2.05, 0.028, 96, 10),
          torus(0.72, 0.065, 64, 16),
        ],
        ball = sphere(0.52),
        bead = sphere(0.055, 10, 8),
        box = cube();
      function mat(rx, ry, rz, x = 0, y = 0, z = 0) {
        let a = Math.cos(rx),
          b = Math.sin(rx),
          c = Math.cos(ry),
          d = Math.sin(ry),
          e = Math.cos(rz),
          f = Math.sin(rz);
        return new Float32Array([
          c * e,
          c * f,
          -d,
          0,
          b * d * e - a * f,
          b * d * f + a * e,
          b * c,
          0,
          a * d * e + b * f,
          a * d * f - b * e,
          a * c,
          0,
          x,
          y,
          z,
          1,
        ]);
      }
      let bound;
      function draw(m, rot, scale, color, metal) {
        if (bound !== m) {
          bound = m;
          gl.bindBuffer(gl.ARRAY_BUFFER, m.v);
          gl.vertexAttribPointer(loc.pos, 3, gl.FLOAT, false, 24, 0);
          gl.vertexAttribPointer(loc.norm, 3, gl.FLOAT, false, 24, 12);
          gl.enableVertexAttribArray(loc.pos);
          gl.enableVertexAttribArray(loc.norm);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i);
        }
        gl.uniformMatrix4fv(loc.uModel, false, rot);
        gl.uniform1f(loc.uScale, scale);
        gl.uniform3fv(loc.uColor, color);
        gl.uniform1f(loc.uMetal, metal);
        gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
      }
      function resizeGL() {
        if (!sizeDirty) return;
        sizeDirty = false;
        let r = canvas.getBoundingClientRect(),
          dpr = Math.min(devicePixelRatio || 1, limited ? 1 : smallScreen.matches ? 1.25 : 1.5) * resolution,
          w = Math.max(1, Math.round(r.width * dpr)),
          h = Math.max(1, Math.round(r.height * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
          gl.viewport(0, 0, w, h);
        }
        const aspect = w / h,
          f = 1 / Math.tan((35 * Math.PI) / 360),
          near = 0.1,
          far = 50;
        gl.uniformMatrix4fv(
          loc.uProj,
          false,
          new Float32Array([
            f / aspect,
            0,
            0,
            0,
            0,
            f,
            0,
            0,
            0,
            0,
            (far + near) / (near - far),
            -1,
            0,
            0,
            (2 * far * near) / (near - far),
            0,
          ]),
        );
      }
      render = (t, p) => {
        resizeGL();
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        let x = 0.25 + mx * 0.28,
          y = my * 0.25,
          rot = t * 0.15 + p * 2.3,
          scale = (1 + 0.11 * p) * (1 - 0.58 * ease((p - 0.63) / 0.3)),
          off = innerWidth > 800 ? 0.45 : 0,
          oy = innerWidth > 800 ? 0 : -0.15;
        draw(rings[0], mat(0.82 + y + p * 0.75, -0.47 + x, rot, off, oy, 0), scale, [0.61, 0.23, 0.105], 1);
        draw(
          rings[1],
          mat(1.4 + y, 1.02 + x + p * 0.4, -rot * 1.3, off, oy, 0),
          scale,
          [0.72, 0.48, 0.29],
          1,
        );
        draw(rings[2], mat(0.53 + y, -0.7 + x, rot * 0.6, off, oy, 0), scale, [0.95, 0.29, 0.09], 0.65);
        draw(rings[3], mat(1.8 + y, 0.2 + x, -rot, off, oy, 0), scale, [0.72, 0.54, 0.34], 0.9);
        draw(
          ball,
          mat(rot, rot * 0.6, 0, off, oy, 0),
          (1 + p * 0.2) * (1 - 0.75 * ease((p - 0.63) / 0.3)),
          [0.84, 0.25, 0.08],
          0.85,
        );
        let morph = ease((p - 0.58) / 0.32);
        if (morph > 0.001) {
          for (let i = 0; i < 5; i++) {
            let h = [3, 5, 4, 7, 9][i];
            for (let j = 0; j < h; j++) {
              draw(
                box,
                mat(0.16 + my * 0.1, 0.35 + mx * 0.18, 0.05, off + (i - 2) * 0.65, oy - 1.2 + j * 0.27, 0.5),
                0.13 * morph,
                [0.85, 0.32 + i * 0.06, 0.13],
                0.85,
              );
            }
          }
        }
        for (let k = 0; k < 35; k++) {
          let a = k * 2.399963 + t * 0.11,
            r = 2.16 + (k % 5) * 0.13,
            h = Math.sin(a * 1.5 + k) * 0.8;
          let bx = off + Math.cos(a) * r,
            by = oy + Math.sin(a) * r * 0.77,
            bz = h;
          draw(
            k % 5 === 0 ? box : bead,
            mat(rot + k, 0.2 * k, rot * 0.7, bx, by, bz),
            k % 5 === 0 ? 0.045 : 1 + (k % 3) * 0.25,
            k % 5 === 0 ? [0.84, 0.53, 0.31] : [0.8, 0.28, 0.12],
            0.65,
          );
        }
      };
      canvas.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        gl = null;
        $(".fallback-orb").style.display = "block";
      });
    } catch (e) {
      console.warn("3D rendering unavailable:", e);
      gl = null;
    }
  }
  if (!gl) {
    $(".fallback-orb").style.display = "block";
    canvas.style.visibility = "hidden";
  }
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
    const meshes = [tor(1.65, 0.25), tor(1.14, 0.16), tor(2.05, 0.032, 64, 8), tor(0.72, 0.065, 48, 12)];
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
  if (!gl) initSoftware();
  canvas.addEventListener("webglcontextlost", initSoftware);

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
  canvas.addEventListener("webglcontextlost", redraw);
})();
