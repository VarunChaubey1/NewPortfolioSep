const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
// Shared by the main-thread fallback and the OffscreenCanvas worker.
export function createRenderer(canvas) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: false });
  if (!gl) throw Error("WebGL unavailable");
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
  function resizeGL(w, h) {
    if (canvas.width === w && canvas.height === h && initialized) return;
    initialized = true;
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
  let initialized = false;
  return ({t, p, mx, my, width, height, desktop}) => {
    resizeGL(width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    let x = 0.25 + mx * 0.28,
      y = my * 0.25,
      rot = t * 0.15 + p * 2.3,
      scale = (1 + 0.11 * p) * (1 - 0.58 * ease((p - 0.63) / 0.3)),
      off = desktop ? 0.45 : 0,
      oy = desktop ? 0 : -0.15;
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
}
