/* Lab3D — WebGL2 renderer (no dependency). Particles as gl.POINTS (round via gl_PointCoord),
 * bonds as gl.LINES with a per-vertex colour, plus a box wireframe for depth. No shading.
 * Camera: orbit (yaw/pitch) + wheel zoom. The renderer never touches the simulation. */
(function () {
  'use strict';
  var L3 = (globalThis.L3 = globalThis.L3 || {});

  var VS_POINT = [
    '#version 300 es',
    'in vec3 aPos; in float aSpeed;',
    'uniform mat4 uMVP; uniform float uScale; uniform float uSize;',
    'out float vSpeed;',
    'void main(){ gl_Position = uMVP * vec4(aPos,1.0); vSpeed = aSpeed;',
    '  gl_PointSize = clamp(uSize * uScale / max(gl_Position.w, 0.1), 1.0, 32.0); }'
  ].join('\n');
  var FS_POINT = [
    '#version 300 es',
    'precision mediump float;',
    'in float vSpeed; out vec4 o; uniform float uVRef;',
    'void main(){ vec2 d = gl_PointCoord * 2.0 - 1.0; if (dot(d,d) > 1.0) discard;',
    '  float t = clamp(vSpeed / uVRef, 0.0, 1.0);',
    '  vec3 blue = vec3(0.15,0.35,1.0), orange = vec3(1.0,0.50,0.05);',
    '  o = vec4(mix(blue, orange, t), 1.0); }'
  ].join('\n');
  var VS_LINE = [
    '#version 300 es',
    'in vec3 aPos; in vec3 aCol;',
    'uniform mat4 uMVP; uniform float uUseCol; uniform vec3 uColor;',
    'out vec3 vCol;',
    'void main(){ gl_Position = uMVP * vec4(aPos,1.0); vCol = mix(uColor, aCol, uUseCol); }'
  ].join('\n');
  var FS_LINE = [
    '#version 300 es',
    'precision mediump float;',
    'in vec3 vCol; out vec4 o; uniform float uAlpha;',
    'void main(){ o = vec4(vCol, uAlpha); }'
  ].join('\n');

  function compile(gl, type, src) {
    var h = gl.createShader(type); gl.shaderSource(h, src); gl.compileShader(h);
    if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) { throw new Error('shader: ' + gl.getShaderInfoLog(h)); }
    return h;
  }
  function program(gl, vs, fs, attribs, uniforms) {
    var p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { throw new Error('link: ' + gl.getProgramInfoLog(p)); }
    var o = { p: p, a: {}, u: {} };
    attribs.forEach(function (n) { o.a[n] = gl.getAttribLocation(p, n); });
    uniforms.forEach(function (n) { o.u[n] = gl.getUniformLocation(p, n); });
    return o;
  }

  /* --- minimal mat4 --- */
  function perspective(fovy, aspect, near, far) {
    var f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
  }
  function lookAt(eye, center, up) {
    var z = norm(sub(eye, center)), x = norm(cross(up, z)), y = cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
      -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
  }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function norm(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function mul(a, b) { /* a * b, column-major */
    var o = new Float32Array(16);
    for (var i = 0; i < 4; i++) {
      for (var j = 0; j < 4; j++) {
        o[i * 4 + j] = a[0 * 4 + j] * b[i * 4 + 0] + a[1 * 4 + j] * b[i * 4 + 1] + a[2 * 4 + j] * b[i * 4 + 2] + a[3 * 4 + j] * b[i * 4 + 3];
      }
    }
    return o;
  }

  function Renderer(canvas) {
    var gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
    if (!gl) { throw new Error('WebGL2 unavailable'); }
    this.gl = gl; this.canvas = canvas;
    this.point = program(gl, VS_POINT, FS_POINT, ['aPos', 'aSpeed'], ['uMVP', 'uScale', 'uSize', 'uVRef']);
    this.line = program(gl, VS_LINE, FS_LINE, ['aPos', 'aCol'], ['uMVP', 'uUseCol', 'uColor', 'uAlpha']);
    this.pBuf = gl.createBuffer(); this.sBuf = gl.createBuffer(); this.bBuf = gl.createBuffer(); this.bcBuf = gl.createBuffer();
    this.boxBuf = gl.createBuffer();
    this.maxN = 0; this.maxB = 0;
    this.cam = { yaw: 0.7, pitch: 0.45, dist: 26, target: [6, 6, 6] };
    this.boxSide = 12;
    this.showBonds = true; this.showBox = true;
    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    this._box(12);
  }

  Renderer.prototype.resize = function () {
    var c = this.canvas, dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    var w = Math.max(1, Math.floor(c.clientWidth * dpr)), h = Math.max(1, Math.floor(c.clientHeight * dpr));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    this.gl.viewport(0, 0, c.width, c.height);
    return { w: c.width, h: c.height };
  };

  Renderer.prototype._box = function (side) {
    this.boxSide = side;
    var s = side, v = [];
    var e = [[0, 0, 0, 1, 0, 0], [0, 1, 0, 1, 1, 0], [0, 0, 1, 1, 0, 1], [0, 1, 1, 1, 1, 1],
      [0, 0, 0, 0, 1, 0], [1, 0, 0, 1, 1, 0], [0, 0, 1, 0, 1, 1], [1, 0, 1, 1, 1, 1],
      [0, 0, 0, 0, 0, 1], [1, 0, 0, 1, 0, 1], [0, 1, 0, 0, 1, 1], [1, 1, 0, 1, 1, 1]];
    e.forEach(function (q) { v.push(q[0] * s, q[1] * s, q[2] * s, q[3] * s, q[4] * s, q[5] * s); });
    var gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.boxBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    this.boxVertices = v.length / 3;
  };

  Renderer.prototype.ensure = function (n, b) {
    if (n > this.maxN || b > this.maxB) {
      this.maxN = Math.max(n, this.maxN); this.maxB = Math.max(b, this.maxB);
      this.pos = new Float32Array(3 * this.maxN); this.spd = new Float32Array(this.maxN);
      this.bpos = new Float32Array(3 * 2 * this.maxB); this.bcol = new Float32Array(3 * 2 * this.maxB);
    }
  };

  function mvpOf(cam, w, h, side) {
    var proj = perspective(50 * Math.PI / 180, w / h, 0.1, 400);
    var cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    var c = [side / 2, side / 2, side / 2];
    var eye = [c[0] + cam.dist * cp * Math.sin(cam.yaw), c[1] + cam.dist * sp, c[2] + cam.dist * cp * Math.cos(cam.yaw)];
    return mul(proj, lookAt(eye, c, [0, 1, 0]));
  }

  Renderer.prototype.draw = function (engine, stats) {
    var gl = this.gl, P = L3.Palette;
    var size = this.resize(), w = size.w, h = size.h;
    this.ensure(engine.n, engine.bondCount());
    var n = engine.n, i, j = 0;
    for (i = 0; i < n; i++) {
      this.pos[3 * i] = engine.x[i]; this.pos[3 * i + 1] = engine.y[i]; this.pos[3 * i + 2] = engine.z[i];
      this.spd[i] = Math.sqrt(engine.vx[i] * engine.vx[i] + engine.vy[i] * engine.vy[i] + engine.vz[i] * engine.vz[i]);
    }
    var self = this, t = engine.step * engine.opts.dt;
    engine.bondAge.forEach(function (ageStep, key) {
      var a = Math.floor(key / n), b = key - a * n;
      var dx = engine.x[b] - engine.x[a], dy = engine.y[b] - engine.y[a], dz = engine.z[b] - engine.z[a];
      var d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      var col = P.bond((engine.step - ageStep) * engine.opts.dt, d);
      var o = 6 * j;
      self.bpos[o] = engine.x[a]; self.bpos[o + 1] = engine.y[a]; self.bpos[o + 2] = engine.z[a];
      self.bpos[o + 3] = engine.x[b]; self.bpos[o + 4] = engine.y[b]; self.bpos[o + 5] = engine.z[b];
      self.bcol[o] = col[0]; self.bcol[o + 1] = col[1]; self.bcol[o + 2] = col[2];
      self.bcol[o + 3] = col[0]; self.bcol[o + 4] = col[1]; self.bcol[o + 5] = col[2];
      j++;
    });
    var mvp = mvpOf(this.cam, w, h, this.boxSide);
    var pxPerUnit = (h / 2) / Math.tan(25 * Math.PI / 180);

    gl.clearColor(0.02, 0.02, 0.05, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);

    /* bonds (drawn first, no depth write, slight transparency) */
    if (this.showBonds && j > 0) {
      gl.enable(gl.BLEND); gl.depthMask(false);
      gl.useProgram(this.line.p);
      gl.uniformMatrix4fv(this.line.u.uMVP, false, mvp);
      gl.uniform1f(this.line.u.uUseCol, 1); gl.uniform1f(this.line.u.uAlpha, 0.85);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bBuf); gl.bufferData(gl.ARRAY_BUFFER, this.bpos.subarray(0, 6 * j), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(this.line.a.aPos); gl.vertexAttribPointer(this.line.a.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bcBuf); gl.bufferData(gl.ARRAY_BUFFER, this.bcol.subarray(0, 6 * j), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(this.line.a.aCol); gl.vertexAttribPointer(this.line.a.aCol, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, 2 * j);
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    /* box wireframe */
    if (this.showBox) {
      gl.useProgram(this.line.p);
      gl.uniformMatrix4fv(this.line.u.uMVP, false, mvp);
      gl.uniform1f(this.line.u.uUseCol, 0); gl.uniform3f(this.line.u.uColor, 0.32, 0.34, 0.36); gl.uniform1f(this.line.u.uAlpha, 1);
      gl.disableVertexAttribArray(this.line.a.aCol); gl.vertexAttrib3f(this.line.a.aCol, 0, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.boxBuf);
      gl.enableVertexAttribArray(this.line.a.aPos); gl.vertexAttribPointer(this.line.a.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, this.boxVertices);
    }
    /* particles */
    gl.useProgram(this.point.p);
    gl.uniformMatrix4fv(this.point.u.uMVP, false, mvp);
    gl.uniform1f(this.point.u.uScale, pxPerUnit); gl.uniform1f(this.point.u.uSize, 0.20); gl.uniform1f(this.point.u.uVRef, P.V_REF);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.pBuf); gl.bufferData(gl.ARRAY_BUFFER, this.pos.subarray(0, 3 * n), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(this.point.a.aPos); gl.vertexAttribPointer(this.point.a.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.sBuf); gl.bufferData(gl.ARRAY_BUFFER, this.spd.subarray(0, n), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(this.point.a.aSpeed); gl.vertexAttribPointer(this.point.a.aSpeed, 1, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.POINTS, 0, n);
    this.lastBonds = j; this.lastSimTime = t;
    return { particles: n, bonds: j };
  };

  /* Reads the framebuffer once and classifies lit pixels (verification, no interpolation of the image). */
  Renderer.prototype.countLit = function () {
    var gl = this.gl, w = this.canvas.width, h = this.canvas.height;
    var px = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    /* Classification is deliberately narrow so that the two channels do not overlap:
     * cold/hot = blue/orange PARTICLES; yellow/green = BOND colours (a warm particle has g ~ r/2,
     * a yellow bond has g ~ r, so "r-g" separates them). The grey box is neither. */
    var lit = 0, warm = 0, cold = 0, yellow = 0, green = 0;
    for (var i = 0; i < px.length; i += 4) {
      var r = px[i], g = px[i + 1], b = px[i + 2];
      if (r + g + b < 90) { continue; }
      lit++;
      if (b > r + 40) { cold++; } else if (r > b + 40 && (r - g) > 60) { warm++; }
      if (r > 150 && g > 150 && b < 80) { yellow++; } else if (g > 120 && r < 100 && b < 100) { green++; }
    }
    return { lit: lit, warm: warm, cold: cold, yellow: yellow, green: green, w: w, h: h };
  };

  L3.Renderer = Renderer;
  L3.Mat4 = { perspective: perspective, lookAt: lookAt, mul: mul };
})();
