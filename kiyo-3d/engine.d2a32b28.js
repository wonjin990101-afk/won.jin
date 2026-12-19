/* =====================================================================
   Kiyo 3D Engine — pure WebGL (WebGL2 preferred / WebGL1 fallback)
   No external libraries. Phong + rim light + emissive + transparent +
   plasma shader + procedural text labels + polygon picking.
   ===================================================================== */
(function (global) {
  'use strict';

  /* ------------------------------------------------------------------ *
   *  1. Math
   * ------------------------------------------------------------------ */
  const DEG = Math.PI / 180;

  const M4 = {
    create() {
      return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    },
    identity(o) {
      o.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
      return o;
    },
    copy(o, a) {
      o.set(a);
      return o;
    },
    multiply(o, a, b) {
      const t = (o === a || o === b) ? new Float32Array(16) : o;
      for (let c = 0; c < 4; c++) {
        const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
        t[c * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
        t[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
        t[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
        t[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
      }
      if (t !== o) o.set(t);
      return o;
    },
    /* out = T(pos) * Ry * Rx * Rz * S(scale) */
    compose(out, pos, rot, scl) {
      const x = rot[0] || 0, y = rot[1] || 0, z = rot[2] || 0;
      const sx = scl[0], sy = scl[1], sz = scl[2];
      const cx = Math.cos(x), snx = Math.sin(x);
      const cy = Math.cos(y), sny = Math.sin(y);
      const cz = Math.cos(z), snz = Math.sin(z);
      const r00 = cy * cz + sny * snx * snz, r01 = -cy * snz + sny * snx * cz, r02 = sny * cx;
      const r10 = cx * snz, r11 = cx * cz, r12 = -snx;
      const r20 = -sny * cz + cy * snx * snz, r21 = sny * snz + cy * snx * cz, r22 = cy * cx;
      out[0] = r00 * sx; out[1] = r10 * sx; out[2] = r20 * sx; out[3] = 0;
      out[4] = r01 * sy; out[5] = r11 * sy; out[6] = r21 * sy; out[7] = 0;
      out[8] = r02 * sz; out[9] = r12 * sz; out[10] = r22 * sz; out[11] = 0;
      out[12] = pos[0]; out[13] = pos[1]; out[14] = pos[2]; out[15] = 1;
      return out;
    },
    perspective(out, fovy, aspect, near, far) {
      const f = 1 / Math.tan(fovy / 2);
      const nf = 1 / (near - far);
      out[0] = f / aspect; out[1] = 0; out[2] = 0; out[3] = 0;
      out[4] = 0; out[5] = f; out[6] = 0; out[7] = 0;
      out[8] = 0; out[9] = 0; out[10] = (far + near) * nf; out[11] = -1;
      out[12] = 0; out[13] = 0; out[14] = 2 * far * near * nf; out[15] = 0;
      return out;
    },
    lookAt(out, eye, target, up) {
      let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
      let len = Math.hypot(zx, zy, zz) || 1;
      zx /= len; zy /= len; zz /= len;
      let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
      len = Math.hypot(xx, xy, xz);
      if (len < 1e-6) { xx = 1; xy = 0; xz = 0; } else { xx /= len; xy /= len; xz /= len; }
      const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
      out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
      out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
      out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
      out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
      out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
      out[15] = 1;
      return out;
    },
    /* inverse-transpose upper 3x3 */
    normalMat3(o, m) {
      const a00 = m[0], a01 = m[4], a02 = m[8];
      const a10 = m[1], a11 = m[5], a12 = m[9];
      const a20 = m[2], a21 = m[6], a22 = m[10];
      const b01 = a22 * a11 - a12 * a21;
      const b11 = -a22 * a10 + a12 * a20;
      const b21 = a21 * a10 - a11 * a20;
      let det = a00 * b01 + a01 * b11 + a02 * b21;
      if (Math.abs(det) < 1e-12) det = 1e-12;
      det = 1 / det;
      /* inverse (column-major), then transpose -> row/col as acceptable for mat3 uniform (column-major) */
      o[0] = b01 * det; o[1] = (-a22 * a01 + a02 * a21) * det; o[2] = (a12 * a01 - a02 * a11) * det;
      o[3] = b11 * det; o[4] = (a22 * a00 - a02 * a20) * det; o[5] = (-a12 * a00 + a02 * a10) * det;
      o[6] = b21 * det; o[7] = (-a21 * a00 + a01 * a20) * det; o[8] = (a11 * a00 - a01 * a10) * det;
      return o;
    },
    translation(out, x, y, z) {
      M4.identity(out); out[12] = x; out[13] = y; out[14] = z; return out;
    }
  };

  const V3 = {
    add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; },
    sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; },
    mul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; },
    dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; },
    cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; },
    len(a) { return Math.hypot(a[0], a[1], a[2]); },
    norm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  };

  function hex(h) {
    if (Array.isArray(h)) return h;
    const s = h.replace('#', '');
    const n = parseInt(s, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  function clamp(x, a, b) { return x < a ? a : (x > b ? b : x); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

  /* ------------------------------------------------------------------ *
   *  2. Geometry builder
   * ------------------------------------------------------------------ */
  function Geo() {
    this.pos = [];
    this.nrm = [];
    this.uv = [];
    this.col = [];
    this.idx = [];
    this.count = 0;
    this.c = [1, 1, 1];
    this.baseXf = M4.create();
    this.rel = M4.create();
    this.xf = M4.create();
    this.xn = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
    this._stack = [];
    this._primStart = 0;
    this.bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  }

  Geo.prototype.color = function (h) { this.c = hex(h); return this; };

  /* Transform semantics used by the model builders:
     - place(pos, rot, scl) pushes the current frame and moves to a composed frame; pop() restores
     - translate(x, y, z) places the primitive(s) just built at an ABSOLUTE offset within the current
       frame (the builder chain style: g.box(...).translate(x, y, z)); it also sets the frame for any
       following untranslated primitive until the next translate/place/pop. */
  Geo.prototype._applyRel = function () {
    const out = M4.create();
    M4.multiply(out, this.baseXf, this.rel);
    this.xf = out;
    this.xn = M4.normalMat3(new Float32Array(9), out);
  };
  Geo.prototype._recomputeBB = function () {
    const bb = this.bb; bb[0] = bb[1] = bb[2] = 1e9; bb[3] = bb[4] = bb[5] = -1e9;
    for (let k = 0; k < this.count; k++) {
      const x = this.pos[k * 3], y = this.pos[k * 3 + 1], z = this.pos[k * 3 + 2];
      if (x < bb[0]) bb[0] = x; if (y < bb[1]) bb[1] = y; if (z < bb[2]) bb[2] = z;
      if (x > bb[3]) bb[3] = x; if (y > bb[4]) bb[4] = y; if (z > bb[5]) bb[5] = z;
    }
  };
  Geo.prototype._reposRange = function (start, end, oldXf, newXf) {
    if (!(end > start)) return;
    const a00 = oldXf[0], a10 = oldXf[1], a20 = oldXf[2], a01 = oldXf[4], a11 = oldXf[5], a21 = oldXf[6], a02 = oldXf[8], a12 = oldXf[9], a22 = oldXf[10];
    const det = a00 * (a11 * a22 - a12 * a21) - a01 * (a10 * a22 - a12 * a20) + a02 * (a10 * a21 - a11 * a20) || 1e-9;
    const i00 = (a11 * a22 - a12 * a21) / det, i01 = (a02 * a21 - a01 * a22) / det, i02 = (a01 * a12 - a02 * a11) / det;
    const i10 = (a12 * a20 - a10 * a22) / det, i11 = (a00 * a22 - a02 * a20) / det, i12 = (a02 * a10 - a00 * a12) / det;
    const i20 = (a10 * a21 - a11 * a20) / det, i21 = (a01 * a20 - a00 * a21) / det, i22 = (a00 * a11 - a01 * a10) / det;
    const tx = oldXf[12], ty = oldXf[13], tz = oldXf[14];
    const b = newXf;
    for (let k = start; k < end; k++) {
      const px = this.pos[k * 3] - tx, py = this.pos[k * 3 + 1] - ty, pz = this.pos[k * 3 + 2] - tz;
      const lx = i00 * px + i01 * py + i02 * pz, ly = i10 * px + i11 * py + i12 * pz, lz = i20 * px + i21 * py + i22 * pz;
      this.pos[k * 3] = b[0] * lx + b[4] * ly + b[8] * lz + b[12];
      this.pos[k * 3 + 1] = b[1] * lx + b[5] * ly + b[9] * lz + b[13];
      this.pos[k * 3 + 2] = b[2] * lx + b[6] * ly + b[10] * lz + b[14];
      const nx = this.nrm[k * 3], ny = this.nrm[k * 3 + 1], nz = this.nrm[k * 3 + 2];
      const mx = a00 * nx + a10 * ny + a20 * nz, my = a01 * nx + a11 * ny + a21 * nz, mz = a02 * nx + a12 * ny + a22 * nz;
      let rx = b[0] * mx + b[4] * my + b[8] * mz, ry = b[1] * mx + b[5] * my + b[9] * mz, rz = b[2] * mx + b[6] * my + b[10] * mz;
      const l = Math.hypot(rx, ry, rz) || 1;
      this.nrm[k * 3] = rx / l; this.nrm[k * 3 + 1] = ry / l; this.nrm[k * 3 + 2] = rz / l;
    }
    this._recomputeBB();
  };
  Geo.prototype.push = function (mat) {
    this._stack.push(this.baseXf.slice());
    const out = M4.create();
    M4.multiply(out, this.baseXf, mat);
    this.baseXf = out;
    this.rel = M4.create();
    this._applyRel();
    this._primStart = this.count;
    return this;
  };
  Geo.prototype.translate = function (x, y, z) {
    const target = M4.create();
    M4.compose(target, [x, y, z], [0, 0, 0], [1, 1, 1]);
    const abs = M4.create();
    M4.multiply(abs, this.baseXf, target);
    this._reposRange(this._primStart, this.count, this.xf, abs);
    this._primStart = this.count;
    this.rel = M4.create();
    this.xf = this.baseXf.slice();
    this.xn = M4.normalMat3(new Float32Array(9), this.baseXf);
    return this;
  };
  Geo.prototype.rotate = function (rx, ry, rz) {
    const m = M4.create();
    M4.compose(m, [0, 0, 0], [rx || 0, ry || 0, rz || 0], [1, 1, 1]);
    const rel = M4.create();
    M4.multiply(rel, this.rel, m);
    const target = M4.create();
    M4.multiply(target, this.baseXf, rel);
    this._reposRange(this._primStart, this.count, this.xf, target);
    this._primStart = this.count;
    this.rel = rel;
    this.xf = target;
    this.xn = M4.normalMat3(new Float32Array(9), target);
    return this;
  };
  Geo.prototype.place = function (pos, rot, scl) {
    const m = M4.create();
    M4.compose(m, pos || [0, 0, 0], rot || [0, 0, 0], scl || [1, 1, 1]);
    return this.push(m);
  };
  Geo.prototype.pop = function () {
    const s = this._stack.pop();
    if (s) this.baseXf = s;
    this.rel = M4.create();
    this._applyRel();
    this._primStart = this.count;
    return this;
  };

  Geo.prototype.vert = function (x, y, z, nx, ny, nz, u, v) {
    const m = this.xf, n = this.xn;
    const wx = m[0] * x + m[4] * y + m[8] * z + m[12];
    const wy = m[1] * x + m[5] * y + m[9] * z + m[13];
    const wz = m[2] * x + m[6] * y + m[10] * z + m[14];
    let wnx = n[0] * nx + n[3] * ny + n[6] * nz;
    let wny = n[1] * nx + n[4] * ny + n[7] * nz;
    let wnz = n[2] * nx + n[5] * ny + n[8] * nz;
    const l = Math.hypot(wnx, wny, wnz) || 1;
    wnx /= l; wny /= l; wnz /= l;
    this.pos.push(wx, wy, wz);
    const bb = this.bb;
    if (wx < bb[0]) bb[0] = wx; if (wy < bb[1]) bb[1] = wy; if (wz < bb[2]) bb[2] = wz;
    if (wx > bb[3]) bb[3] = wx; if (wy > bb[4]) bb[4] = wy; if (wz > bb[5]) bb[5] = wz;
    this.nrm.push(wnx, wny, wnz);
    this.uv.push(u || 0, v || 0);
    const c = this.c;
    this.col.push(c[0], c[1], c[2]);
    this.count++;
    return this.count - 1;
  };
  Geo.prototype.tri = function (a, b, c) { this.idx.push(a, b, c); return this; };

  /* quad with explicit normal; winding irrelevant (culling off) */
  Geo.prototype.quadN = function (p0, p2, p3, p4, nx, ny, nz, uv) {
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const u = uv || [[0, 0], [1, 0], [1, 1], [0, 1]];
    const a = this.vert(p0[0], p0[1], p0[2], nx, ny, nz, u[0][0], u[0][1]);
    const b = this.vert(p2[0], p2[1], p2[2], nx, ny, nz, u[1][0], u[1][1]);
    const c = this.vert(p3[0], p3[1], p3[2], nx, ny, nz, u[2][0], u[2][1]);
    const d = this.vert(p4[0], p4[1], p4[2], nx, ny, nz, u[3][0], u[3][1]);
    this.idx.push(a, b, c, a, c, d);
    return this;
  };
  /* quad with normal from right-hand rule of (p1-p0)x(p2-p0) */
  Geo.prototype.quad = function (p0, p1, p2, p3, uv) {
    let n = V3.cross(V3.sub(p1, p0), V3.sub(p2, p0));
    if (V3.len(n) < 1e-9) n = V3.cross(V3.sub(p2, p0), V3.sub(p3, p0));
    if (V3.len(n) < 1e-9) n = V3.cross(V3.sub(p3, p0), V3.sub(p1, p0));
    n = V3.len(n) < 1e-9 ? [0, 1, 0] : V3.norm(n);
    return this.quadN(p0, p1, p2, p3, n[0], n[1], n[2], uv);
  };
  Geo.prototype.triN = function (p0, p1, p2, nx, ny, nz, uv) {
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const u = uv || [[0, 0], [1, 0], [0.5, 1]];
    const a = this.vert(p0[0], p0[1], p0[2], nx, ny, nz, u[0][0], u[0][1]);
    const b = this.vert(p1[0], p1[1], p1[2], nx, ny, nz, u[1][0], u[1][1]);
    const c = this.vert(p2[0], p2[1], p2[2], nx, ny, nz, u[2][0], u[2][1]);
    this.idx.push(a, b, c);
    return this;
  };

  /* Box centered at origin. Optional chamfer c (machined bevel). */
  Geo.prototype.box = function (w, h, d, c) {
    this._primStart = this.count;
    const hx = w / 2, hy = h / 2, hz = d / 2;
    c = c || 0;
    if (c <= 0) {
      this.quadN([-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz], 0, 0, 1);
      this.quadN([hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz], 0, 0, -1);
      this.quadN([hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz], 1, 0, 0);
      this.quadN([-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz], -1, 0, 0);
      this.quadN([-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz], 0, 1, 0);
      this.quadN([-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz], 0, -1, 0);
      return this;
    }
    c = Math.min(c, hx * 0.45, hy * 0.45, hz * 0.45);
    const ix = hx - c, iy = hy - c, iz = hz - c;
    /* 6 inset faces */
    this.quadN([-ix, -iy, hz], [ix, -iy, hz], [ix, iy, hz], [-ix, iy, hz], 0, 0, 1);
    this.quadN([ix, -iy, -hz], [-ix, -iy, -hz], [-ix, iy, -hz], [ix, iy, -hz], 0, 0, -1);
    this.quadN([hx, -iy, iz], [hx, -iy, -iz], [hx, iy, -iz], [hx, iy, iz], 1, 0, 0);
    this.quadN([-hx, -iy, -iz], [-hx, -iy, iz], [-hx, iy, iz], [-hx, iy, -iz], -1, 0, 0);
    this.quadN([-ix, hy, iz], [ix, hy, iz], [ix, hy, -iz], [-ix, hy, -iz], 0, 1, 0);
    this.quadN([-ix, -hy, -iz], [ix, -hy, -iz], [ix, -hy, iz], [-ix, -hy, iz], 0, -1, 0);
    /* bevel edges along Z */
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      this.quadN(
        [sx * hx, sy * iy, -iz], [sx * hx, sy * iy, iz], [sx * ix, sy * hy, iz], [sx * ix, sy * hy, -iz],
        sx, sy, 0
      );
    }
    /* bevel edges along X */
    for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      this.quadN(
        [-ix, sy * hy, sz * iz], [ix, sy * hy, sz * iz], [ix, sy * iy, sz * hz], [-ix, sy * iy, sz * hz],
        0, sy, sz
      );
    }
    /* bevel edges along Y */
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      this.quadN(
        [sx * hx, -iy, sz * iz], [sx * hx, iy, sz * iz], [sx * ix, iy, sz * hz], [sx * ix, -iy, sz * hz],
        sx, 0, sz
      );
    }
    /* 8 corners */
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      this.triN(
        [sx * hx, sy * iy, sz * iz], [sx * ix, sy * hy, sz * iz], [sx * ix, sy * iy, sz * hz],
        sx, sy, sz
      );
    }
    return this;
  };

  /* Cylinder / cone: base at y=0, top at y=h. r=bottom radius, r2=top radius. */
  Geo.prototype.cyl = function (r, h, seg, r2, opts) {
    this._primStart = this.count;
    seg = seg || 28;
    if (r2 === undefined || r2 === null) r2 = r;
    const o = opts || {};
    const smoothSides = o.smooth !== false;
    const capTop = o.capTop !== false;
    const capBottom = o.capBottom !== false;
    const slope = (r - r2) / (h || 1e-6);
    const A = [], B = [];
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      A.push([r * ca, 0, r * sa, ca, sa]);
      B.push([r2 * ca, h, r2 * sa, ca, sa]);
    }
    for (let i = 0; i < seg; i++) {
      const p0 = A[i], p1 = A[i + 1], p2 = B[i + 1], p3 = B[i];
      if (smoothSides) {
        const nl0 = V3.norm([p0[3], slope, p0[4]]);
        const nl1 = V3.norm([p1[3], slope, p1[4]]);
        const a = this.vert(p0[0], p0[1], p0[2], nl0[0], nl0[1], nl0[2], i / seg, 0);
        const b = this.vert(p1[0], p1[1], p1[2], nl1[0], nl1[1], nl1[2], (i + 1) / seg, 0);
        const c = this.vert(p2[0], p2[1], p2[2], nl1[0], nl1[1], nl1[2], (i + 1) / seg, 1);
        const d = this.vert(p3[0], p3[1], p3[2], nl0[0], nl0[1], nl0[2], i / seg, 1);
        /* choose winding so outward */
        this.idx.push(a, d, c, a, c, b);
      } else {
        let n = V3.cross(V3.sub([p1[0], p1[1], p1[2]], [p0[0], p0[1], p0[2]]), V3.sub([p2[0], p2[1], p2[2]], [p0[0], p0[1], p0[2]]));
        if (V3.len(n) < 1e-9) n = [p0[3], 0, p0[4]];
        n = V3.norm(n);
        if (n[0] * p0[3] + n[2] * p0[4] < 0) n = V3.mul(n, -1);
        this.quadN([p0[0], p0[1], p0[2]], [p1[0], p1[1], p1[2]], [p2[0], p2[1], p2[2]], [p3[0], p3[1], p3[2]], n[0], n[1], n[2]);
      }
    }
    if (capTop) {
      const n = r2 < 1e-5 ? 1 : 1;
      if (r2 > 1e-5) {
        const c = this.vert(0, h, 0, 0, 1, 0, 0.5, 0.5);
        const ring = [];
        for (let i = 0; i <= seg; i++) {
          const a = (i / seg) * Math.PI * 2;
          ring.push(this.vert(r2 * Math.cos(a), h, r2 * Math.sin(a), 0, 1, 0, 0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)));
        }
        for (let i = 0; i < seg; i++) this.idx.push(c, ring[i + 1], ring[i]);
      }
      void n;
    }
    if (capBottom) {
      if (r > 1e-5) {
        const c = this.vert(0, 0, 0, 0, -1, 0, 0.5, 0.5);
        const ring = [];
        for (let i = 0; i <= seg; i++) {
          const a = (i / seg) * Math.PI * 2;
          ring.push(this.vert(r * Math.cos(a), 0, r * Math.sin(a), 0, -1, 0, 0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)));
        }
        for (let i = 0; i < seg; i++) this.idx.push(c, ring[i], ring[i + 1]);
      }
    }
    return this;
  };

  /* Ring (annulus) y 0..h */
  Geo.prototype.annulus = function (rOut, rIn, h, seg) {
    this._primStart = this.count;
    seg = seg || 36;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      /* outer wall */
      this.quadN([rOut * c0, 0, rOut * s0], [rOut * c1, 0, rOut * s1], [rOut * c1, h, rOut * s1], [rOut * c0, h, rOut * s0], c0, 0, s0);
      /* inner wall */
      this.quadN([rIn * c0, 0, rIn * s0], [rIn * c1, 0, rIn * s1], [rIn * c1, h, rIn * s1], [rIn * c0, h, rIn * s0], -c0, 0, -s0);
      /* top */
      this.quadN([rIn * c0, h, rIn * s0], [rOut * c0, h, rOut * s0], [rOut * c1, h, rOut * s1], [rIn * c1, h, rIn * s1], 0, 1, 0);
      /* bottom */
      this.quadN([rIn * c0, 0, rIn * s0], [rOut * c0, 0, rOut * s0], [rOut * c1, 0, rOut * s1], [rIn * c1, 0, rIn * s1], 0, -1, 0);
    }
    return this;
  };

  /* Partial (cutaway) thick cylindrical wall from angle a0 to a1. x=r cos a, z=r sin a. */
  Geo.prototype.arcWall = function (rOut, rIn, y0, y1, a0, a1, seg) {
    this._primStart = this.count;
    seg = seg || 40;
    for (let i = 0; i < seg; i++) {
      const t0 = a0 + (a1 - a0) * (i / seg), t1 = a0 + (a1 - a0) * ((i + 1) / seg);
      const c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
      /* outer */
      this.quadN([rOut * c0, y0, rOut * s0], [rOut * c1, y0, rOut * s1], [rOut * c1, y1, rOut * s1], [rOut * c0, y1, rOut * s0], c0, 0, s0);
      /* inner */
      this.quadN([rIn * c0, y0, rIn * s0], [rIn * c1, y0, rIn * s1], [rIn * c1, y1, rIn * s1], [rIn * c0, y1, rIn * s0], -c0, 0, -s0);
      /* top */
      this.quadN([rIn * c0, y1, rIn * s0], [rOut * c0, y1, rOut * s0], [rOut * c1, y1, rOut * s1], [rIn * c1, y1, rIn * s1], 0, 1, 0);
      /* bottom */
      this.quadN([rIn * c0, y0, rIn * s0], [rOut * c0, y0, rOut * s0], [rOut * c1, y0, rOut * s1], [rIn * c1, y0, rIn * s1], 0, -1, 0);
    }
    /* end caps */
    const tA = [-Math.sin(a0), 0, Math.cos(a0)];
    this.quadN([rIn * Math.cos(a0), y0, rIn * Math.sin(a0)], [rOut * Math.cos(a0), y0, rOut * Math.sin(a0)],
      [rOut * Math.cos(a0), y1, rOut * Math.sin(a0)], [rIn * Math.cos(a0), y1, rIn * Math.sin(a0)], -tA[0], 0, -tA[2]);
    const tB = [-Math.sin(a1), 0, Math.cos(a1)];
    this.quadN([rIn * Math.cos(a1), y0, rIn * Math.sin(a1)], [rOut * Math.cos(a1), y0, rOut * Math.sin(a1)],
      [rOut * Math.cos(a1), y1, rOut * Math.sin(a1)], [rIn * Math.cos(a1), y1, rIn * Math.sin(a1)], tB[0], 0, tB[2]);
    return this;
  };

  /* Extruded polygon. pts = [[x,z], ...] (convex), y from y0 to y1 */
  Geo.prototype.prism = function (pts, y0, y1, opts) {
    this._primStart = this.count;
    const o = opts || {};
    const n = pts.length;
    let cx = 0, cz = 0;
    for (let i = 0; i < n; i++) { cx += pts[i][0]; cz += pts[i][1]; }
    cx /= n; cz /= n;
    for (let i = 0; i < n; i++) {
      const p0 = pts[i], p1 = pts[(i + 1) % n];
      const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
      let nx = dz, nz = -dx;
      const l = Math.hypot(nx, nz) || 1;
      nx /= l; nz /= l;
      const mx = (p0[0] + p1[0]) / 2 - cx, mz = (p0[1] + p1[1]) / 2 - cz;
      if (nx * mx + nz * mz < 0) { nx = -nx; nz = -nz; }
      this.quadN([p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], y1, p1[1]], [p0[0], y1, p0[1]], nx, 0, nz);
    }
    if (o.capTop !== false) {
      const cT = this.vert(cx, y1, cz, 0, 1, 0, 0.5, 0.5);
      const ringT = pts.map((p) => this.vert(p[0], y1, p[1], 0, 1, 0, 0, 0));
      for (let i = 0; i < n; i++) this.idx.push(cT, ringT[(i + 1) % n], ringT[i]);
    }
    if (o.capBottom !== false) {
      const cB = this.vert(cx, y0, cz, 0, -1, 0, 0.5, 0.5);
      const ringB = pts.map((p) => this.vert(p[0], y0, p[1], 0, -1, 0, 0, 0));
      for (let i = 0; i < n; i++) this.idx.push(cB, ringB[i], ringB[(i + 1) % n]);
    }
    return this;
  };

  /* Sphere centered at origin */
  Geo.prototype.sphere = function (r, seg, rings) {
    this._primStart = this.count;
    seg = seg || 24; rings = rings || 16;
    const grid = [];
    for (let j = 0; j <= rings; j++) {
      const phi = (j / rings) * Math.PI;
      const sp = Math.sin(phi), cp = Math.cos(phi);
      const row = [];
      for (let i = 0; i <= seg; i++) {
        const th = (i / seg) * Math.PI * 2;
        const nx = sp * Math.cos(th), ny = cp, nz = sp * Math.sin(th);
        row.push(this.vert(r * nx, r * ny, r * nz, nx, ny, nz, i / seg, 1 - j / rings));
      }
      grid.push(row);
    }
    for (let j = 0; j < rings; j++) {
      for (let i = 0; i < seg; i++) {
        const a = grid[j][i], b = grid[j + 1][i], c = grid[j + 1][i + 1], d = grid[j][i + 1];
        this.idx.push(a, b, c, a, c, d);
      }
    }
    return this;
  };

  /* Torus in XZ plane centered at origin, tube radius r, ring radius R */
  Geo.prototype.torus = function (R, r, segU, segV) {
    this._primStart = this.count;
    segU = segU || 40; segV = segV || 12;
    const grid = [];
    for (let i = 0; i <= segU; i++) {
      const u = (i / segU) * Math.PI * 2;
      const cu = Math.cos(u), su = Math.sin(u);
      const row = [];
      for (let j = 0; j <= segV; j++) {
        const v = (j / segV) * Math.PI * 2;
        const cv = Math.cos(v), sv = Math.sin(v);
        const nx = cv * cu, ny = sv, nz = cv * su;
        row.push(this.vert((R + r * cv) * cu, r * sv, (R + r * cv) * su, nx, ny, nz, i / segU, j / segV));
      }
      grid.push(row);
    }
    for (let i = 0; i < segU; i++) {
      for (let j = 0; j < segV; j++) {
        const a = grid[i][j], b = grid[i + 1][j], c = grid[i + 1][j + 1], d = grid[i][j + 1];
        this.idx.push(a, b, c, a, c, d);
      }
    }
    return this;
  };

  /* Tube swept along a 3D polyline */
  Geo.prototype.tube = function (points, rad, sides, closed) {
    this._primStart = this.count;
    sides = sides || 8;
    const n = points.length;
    if (n < 2) return this;
    let prevN = null;
    const rings = [];
    const frames = [];
    for (let i = 0; i < n; i++) {
      const p = points[i];
      const pa = points[i === 0 ? (closed ? n - 1 : 0) : i - 1];
      const pb = points[i === n - 1 ? (closed ? 0 : n - 1) : i + 1];
      const t = V3.norm(V3.sub(pb, pa));
      let nrm;
      if (prevN) {
        nrm = V3.sub(prevN, V3.mul(t, V3.dot(prevN, t)));
        if (V3.len(nrm) < 1e-5) nrm = null;
        else nrm = V3.norm(nrm);
      }
      if (!nrm) {
        const ref = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
        nrm = V3.norm(V3.cross(t, ref));
      }
      prevN = nrm;
      const bin = V3.norm(V3.cross(t, nrm));
      frames.push({ p: p, t: t, n: nrm, b: bin });
      const ring = [];
      for (let j = 0; j <= sides; j++) {
        const a = (j / sides) * Math.PI * 2;
        const dx = Math.cos(a) * rad, dy = Math.sin(a) * rad;
        const nx = nrm[0] * Math.cos(a) + bin[0] * Math.sin(a);
        const ny = nrm[1] * Math.cos(a) + bin[1] * Math.sin(a);
        const nz = nrm[2] * Math.cos(a) + bin[2] * Math.sin(a);
        ring.push(this.vert(p[0] + nrm[0] * dx + bin[0] * dy, p[1] + nrm[1] * dx + bin[1] * dy, p[2] + nrm[2] * dx + bin[2] * dy,
          nx, ny, nz, i / (n - 1), j / sides));
      }
      rings.push(ring);
    }
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const r0 = rings[i], r1 = rings[(i + 1) % n];
      for (let j = 0; j < sides; j++) {
        this.idx.push(r0[j], r1[j], r1[j + 1], r0[j], r1[j + 1], r0[j + 1]);
      }
    }
    /* end caps (fan) */
    if (!closed) {
      const capEnd = (p, t, nrm, bin, dirSign) => {
        const nx = t[0] * dirSign, ny = t[1] * dirSign, nz = t[2] * dirSign;
        const c = this.vert(p[0], p[1], p[2], nx, ny, nz, 0.5, 0.5);
        const ids = [];
        for (let j = 0; j < sides; j++) {
          const a = (j / sides) * Math.PI * 2;
          const dx = Math.cos(a) * rad, dy = Math.sin(a) * rad;
          const x = p[0] + nrm[0] * dx + bin[0] * dy;
          const y = p[1] + nrm[1] * dx + bin[1] * dy;
          const z = p[2] + nrm[2] * dx + bin[2] * dy;
          ids.push(this.vert(x, y, z, nx, ny, nz, 0.5, 0.5));
        }
        for (let j = 0; j < sides; j++) this.idx.push(c, ids[j], ids[(j + 1) % sides]);
      };
      capEnd(frames[0].p, frames[0].t, frames[0].n, frames[0].b, -1);
      capEnd(frames[n - 1].p, frames[n - 1].t, frames[n - 1].n, frames[n - 1].b, 1);
    }
    return this;
  };

  /* Flat quad in XY plane facing +Z, centered, uv 0..1 (for labels / screens / decals) */
  Geo.prototype.decal = function (w, h) {
    this._primStart = this.count;
    const hw = w / 2, hh = h / 2;
    const a = this.vert(-hw, -hh, 0, 0, 0, 1, 0, 0);
    const b = this.vert(hw, -hh, 0, 0, 0, 1, 1, 0);
    const c = this.vert(hw, hh, 0, 0, 0, 1, 1, 1);
    const d = this.vert(-hw, hh, 0, 0, 0, 1, 0, 1);
    this.idx.push(a, b, c, a, c, d);
    return this;
  };

  /* Horizontal disc in XZ plane at y (facing +Y) with radial UV */
  Geo.prototype.disc = function (r, y, seg, up) {
    this._primStart = this.count;
    seg = seg || 28;
    const ny = up === false ? -1 : 1;
    const c = this.vert(0, y, 0, 0, ny, 0, 0.5, 0.5);
    const ring = [];
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      ring.push(this.vert(r * Math.cos(a), y, r * Math.sin(a), 0, ny, 0, 0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)));
    }
    for (let i = 0; i < seg; i++) {
      if (ny > 0) this.idx.push(c, ring[i + 1], ring[i]);
      else this.idx.push(c, ring[i], ring[i + 1]);
    }
    return this;
  };

  Geo.prototype.packed = function () {
    const vc = this.count;
    const inter = new Float32Array(vc * 11);
    for (let i = 0; i < vc; i++) {
      const o = i * 11;
      inter[o] = this.pos[i * 3]; inter[o + 1] = this.pos[i * 3 + 1]; inter[o + 2] = this.pos[i * 3 + 2];
      inter[o + 3] = this.nrm[i * 3]; inter[o + 4] = this.nrm[i * 3 + 1]; inter[o + 5] = this.nrm[i * 3 + 2];
      inter[o + 6] = this.uv[i * 2]; inter[o + 7] = this.uv[i * 2 + 1];
      inter[o + 8] = this.col[i * 3]; inter[o + 9] = this.col[i * 3 + 1]; inter[o + 10] = this.col[i * 3 + 2];
    }
    let idx;
    if (vc > 65535) {
      idx = new Uint32Array(this.idx);
      // note: 32-bit indices need OES_element_index_uint on WebGL1; each node should stay below 65536.
    } else {
      idx = new Uint16Array(this.idx);
    }
    return { inter, idx, vertexCount: vc, triCount: this.idx.length / 3, bb: this.bb.slice() };
  };

  /* ------------------------------------------------------------------ *
   *  3. Materials
   * ------------------------------------------------------------------ */
  function mat(o) {
    o = o || {};
    return {
      tint: o.tint || [1, 1, 1],
      spec: o.spec === undefined ? 0.22 : o.spec,
      shin: o.shin === undefined ? 36 : o.shin,
      rim: o.rim === undefined ? 0.22 : o.rim,
      rimColor: o.rimColor || [0.55, 0.72, 1.0],
      emissive: o.emissive || [0, 0, 0],
      glow: o.glow === undefined ? 1 : o.glow,
      alpha: o.alpha === undefined ? 1 : o.alpha,
      mode: o.mode || 0,          // 0 lit | 1 plasma | 2 blob shadow | 4 unlit texture
      blend: o.blend === undefined ? 0 : o.blend, // 0 opaque | 1 alpha | 2 additive
      depthWrite: o.depthWrite === undefined ? true : o.depthWrite,
      tex: o.tex || null,
      pickable: o.pickable === undefined ? true : o.pickable,
      doubleSided: o.doubleSided !== false
    };
  }

  /* ------------------------------------------------------------------ *
   *  4. Renderer
   * ------------------------------------------------------------------ */
  const MAIN_VS = `
    attribute vec3 aPos;
    attribute vec3 aNormal;
    attribute vec2 aUV;
    attribute vec3 aColor;
    uniform mat4 uModel;
    uniform mat4 uViewProj;
    uniform mat3 uNormalMat;
    varying vec3 vWorld;
    varying vec3 vNormal;
    varying vec3 vColor;
    varying vec2 vUV;
    varying vec3 vLocal;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorld = wp.xyz;
      vLocal = aPos;
      vNormal = normalize(uNormalMat * aNormal);
      vColor = aColor;
      vUV = aUV;
      gl_Position = uViewProj * wp;
    }
  `;

  const MAIN_FS = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec3 vWorld;
    varying vec3 vNormal;
    varying vec3 vColor;
    varying vec2 vUV;
    varying vec3 vLocal;
    uniform vec3 uCamPos;
    uniform vec3 uTint;
    uniform vec3 uEmissive;
    uniform vec3 uRimColor;
    uniform vec3 uLight1;
    uniform vec3 uLight2;
    uniform float uOpacity;
    uniform float uShin;
    uniform float uSpec;
    uniform float uRim;
    uniform float uMode;
    uniform float uGlow;
    uniform float uTime;
    uniform float uUseTex;
    uniform sampler2D uTex;

    float hash31(vec3 p) {
      p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
      p *= 17.0;
      return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }
    float vnoise(vec3 x) {
      vec3 i = floor(x);
      vec3 f = fract(x);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(hash31(i + vec3(0.0,0.0,0.0)), hash31(i + vec3(1.0,0.0,0.0)), f.x),
                     mix(hash31(i + vec3(0.0,1.0,0.0)), hash31(i + vec3(1.0,1.0,0.0)), f.x), f.y),
                 mix(mix(hash31(i + vec3(0.0,0.0,1.0)), hash31(i + vec3(1.0,0.0,1.0)), f.x),
                     mix(hash31(i + vec3(0.0,1.0,1.0)), hash31(i + vec3(1.0,1.0,1.0)), f.x), f.y), f.z);
    }

    void main() {
      vec3 N = normalize(vNormal);
      vec3 V = normalize(uCamPos - vWorld);
      vec3 base = vColor * uTint;
      float alpha = uOpacity;

      if (uMode > 3.5) {
        /* unlit textured label / screen */
        vec4 t = texture2D(uTex, vUV);
        if (t.a < 0.04) discard;
        gl_FragColor = vec4(t.rgb * uGlow, t.a * uOpacity);
        return;
      }

      if (uMode > 1.5 && uMode < 2.5) {
        /* soft blob shadow */
        vec2 d = vUV * 2.0 - 1.0;
        float r = length(d);
        alpha = uOpacity * smoothstep(1.0, 0.12, r);
        gl_FragColor = vec4(0.0, 0.0, 0.0, alpha);
        return;
      }

      if (uMode > 0.5 && uMode < 1.5) {
        /* plasma */
        float n1 = vnoise(vLocal * 11.0 + vec3(0.0, -uTime * 2.4, uTime * 0.8));
        float n2 = vnoise(vLocal * 26.0 + vec3(uTime * 1.9, 0.0, -uTime * 0.9));
        float fres = pow(1.0 - abs(dot(N, V)), 1.4);
        vec3 cA = vec3(0.33, 0.12, 0.98);
        vec3 cB = vec3(0.20, 0.62, 1.00);
        vec3 cC = vec3(0.90, 0.56, 1.00);
        vec3 pc = mix(cA, cB, clamp(n1, 0.0, 1.0));
        pc = mix(pc, cC, clamp(n2 * 0.55 + fres * 0.65, 0.0, 1.0));
        float flick = 0.80 + 0.20 * sin(uTime * 15.0 + vLocal.x * 24.0 + vLocal.z * 17.0);
        float inten = (0.45 + 1.35 * n1 + 0.35 * n2) * flick * uGlow;
        vec3 col = pc * inten + uEmissive * uGlow;
        alpha = clamp(uOpacity * (0.35 + 0.65 * n1 + fres * 0.4), 0.0, 1.0) * smoothstep(0.0, 0.25, uGlow);
        gl_FragColor = vec4(col, alpha);
        return;
      }

      /* --- standard Phong + rim --- */
      vec3 L1 = normalize(uLight1);
      vec3 L2 = normalize(uLight2);
      float d1 = max(dot(N, L1), 0.0);
      float d2 = max(dot(N, L2), 0.0);
      float hemi = 0.5 + 0.5 * N.y;
      vec3 amb = mix(vec3(0.075, 0.095, 0.13), vec3(0.30, 0.34, 0.40), hemi);
      vec3 col = base * (amb + vec3(1.00, 0.96, 0.90) * d1 * 0.95 + vec3(0.42, 0.58, 0.92) * d2 * 0.34);

      vec3 H1 = normalize(L1 + V);
      float s1 = pow(max(dot(N, H1), 0.0), uShin) * uSpec;
      vec3 H2 = normalize(L2 + V);
      float s2 = pow(max(dot(N, H2), 0.0), uShin) * uSpec * 0.55;
      col += vec3(1.0, 0.97, 0.92) * s1 + vec3(0.55, 0.75, 1.0) * s2;

      float rimF = pow(1.0 - max(dot(N, V), 0.0), 3.0);
      col += uRimColor * rimF * uRim;
      col += uEmissive * uGlow;

      gl_FragColor = vec4(col, alpha);
    }
  `;

  const PICK_VS = `
    attribute vec3 aPos;
    uniform mat4 uModel;
    uniform mat4 uViewProj;
    uniform vec3 uId;
    varying vec3 vId;
    void main() {
      vId = uId;
      gl_Position = uViewProj * uModel * vec4(aPos, 1.0);
    }
  `;
  const PICK_FS = `
    precision mediump float;
    varying vec3 vId;
    void main() { gl_FragColor = vec4(vId, 1.0); }
  `;

  const BG_VS = `
    attribute vec2 aPos;
    varying vec2 vUV;
    void main() { vUV = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.9999, 1.0); }
  `;
  const BG_FS = `
    precision mediump float;
    varying vec2 vUV;
    void main() {
      vec2 p = vUV;
      float d = length((p - vec2(0.5, 0.56)) * vec2(1.35, 1.0));
      vec3 c = mix(vec3(0.105, 0.140, 0.195), vec3(0.022, 0.032, 0.050), smoothstep(0.0, 0.82, d));
      float glow = smoothstep(0.85, 0.0, length(p - vec2(0.80, 0.18)));
      c += vec3(0.055, 0.025, 0.105) * glow;
      float glow2 = smoothstep(0.75, 0.0, length(p - vec2(0.16, 0.80)));
      c += vec3(0.015, 0.055, 0.080) * glow2;
      gl_FragColor = vec4(c, 1.0);
    }
  `;

  const LINE_VS = `
    attribute vec3 aPos;
    attribute vec3 aColor;
    uniform mat4 uViewProj;
    varying vec3 vColor;
    varying vec3 vWorld;
    void main() {
      vColor = aColor;
      vWorld = aPos;
      gl_Position = uViewProj * vec4(aPos, 1.0);
    }
  `;
  const LINE_FS = `
    precision mediump float;
    varying vec3 vColor;
    varying vec3 vWorld;
    uniform float uFade;
    void main() {
      float r = length(vWorld.xz);
      float a = smoothstep(11.0, 2.5, r) * uFade;
      gl_FragColor = vec4(vColor, a);
    }
  `;

  const PT_VS = `
    attribute vec3 aPos;
    attribute vec3 aColor;
    attribute float aSize;
    uniform mat4 uViewProj;
    uniform float uScale;
    varying vec3 vColor;
    void main() {
      vec4 p = uViewProj * vec4(aPos, 1.0);
      gl_Position = p;
      gl_PointSize = clamp(aSize * uScale / max(p.w, 0.15), 1.0, 56.0);
      vColor = aColor;
    }
  `;
  const PT_FS = `
    precision mediump float;
    varying vec3 vColor;
    uniform float uAlpha;
    void main() {
      vec2 d = gl_PointCoord - 0.5;
      float r = length(d) * 2.0;
      if (r > 1.0) discard;
      float a = pow(1.0 - r, 1.7);
      gl_FragColor = vec4(vColor * (1.2 + a * 1.6), a * uAlpha);
    }
  `;

  function _tryCompile(gl, type, src) {
    const sh = gl.createShader(type);
    if (!sh) return { sh: null, log: 'createShader returned null' };
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return { sh, log: '' };
    const log = gl.getShaderInfoLog(sh) || '(no log)';
    try { gl.deleteShader(sh); } catch (e) { /* ignore */ }
    return { sh: null, log };
  }
  function compile(gl, type, src) {
    let r = _tryCompile(gl, type, src);
    if (r.sh) return r.sh;
    let log = r.log;
    /* Mobile GPUs (Mali / Adreno WebView): retry fragment shaders with mediump when highp failed */
    if (/highp/.test(src)) {
      const src2 = src
        .replace(/#ifdef GL_FRAGMENT_PRECISION_HIGH[\s\S]*?#endif/g, 'precision mediump float;')
        .replace(/precision\s+highp\s+float\s*;/g, 'precision mediump float;');
      const r2 = _tryCompile(gl, type, src2);
      if (r2.sh) { console.warn('[KiyoEngine] shader compiled with mediump fallback:', log); return r2.sh; }
      log = r2.log || log;
    }
    console.error('[KiyoEngine] shader compile failed:', log, '\n', src.slice(0, 400));
    throw new Error('Shader compile failed: ' + log);
  }
  function program(gl, vs, fs, attribs, uniforms) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(p);
      console.error('[KiyoEngine] program link failed:', log);
      throw new Error('Program link failed: ' + log);
    }
    const out = { p, a: {}, u: {} };
    (attribs || []).forEach((n) => { out.a[n] = gl.getAttribLocation(p, n); });
    (uniforms || []).forEach((n) => { out.u[n] = gl.getUniformLocation(p, n); });
    return out;
  }

  function Renderer(canvas) {
    this.canvas = canvas;
    let ctxErr = '';
    const onCtxErr = (e) => { if (e && e.statusMessage) ctxErr = e.statusMessage; };
    try { canvas.addEventListener('webglcontextcreationerror', onCtxErr, false); } catch (e) { /* ignore */ }
    /* preserveDrawingBuffer: true — required on several Android WebViews for the canvas to composite / be captured */
    const base = {
      alpha: false, depth: true, stencil: false, premultipliedAlpha: false,
      preserveDrawingBuffer: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false
    };
    const attempts = [
      ['webgl2', Object.assign({}, base, { antialias: true })],
      ['webgl2', Object.assign({}, base, { antialias: false, powerPreference: 'default' })],
      ['webgl', Object.assign({}, base, { antialias: true })],
      ['webgl', Object.assign({}, base, { antialias: false, powerPreference: 'default' })],
      ['experimental-webgl', Object.assign({}, base, { antialias: false, powerPreference: 'default' })]
    ];
    let gl = null, version = 0;
    for (const [name, opts] of attempts) {
      try {
        const c = canvas.getContext(name, opts);
        if (c) { gl = c; version = name === 'webgl2' ? 2 : 1; break; }
      } catch (e) { if (!ctxErr && e && e.message) ctxErr = e.message; }
    }
    if (!gl) {
      const supported = (typeof global.WebGLRenderingContext !== 'undefined') || (typeof global.WebGL2RenderingContext !== 'undefined');
      const reason = ctxErr ? (' (' + ctxErr + ')') : '';
      const msg = supported
        ? ('WebGL 컨텍스트를 만들지 못했습니다' + reason + ' — 하드웨어 가속(GPU)이 꺼져 있거나 메모리가 부족한 상태일 수 있습니다.')
        : ('이 브라우저/웹뷰는 WebGL을 지원하지 않습니다' + reason + ' — Chrome 최신 버전으로 열거나 Pickle 앱을 최신 버전으로 업데이트해 주세요.');
      const err = new Error(msg);
      err.kiyoCause = ctxErr || (supported ? 'context_creation_failed' : 'webgl_unsupported');
      throw err;
    }
    this.gl = gl;
    this.version = version;
    this.extUint = version === 2 || !!gl.getExtension('OES_element_index_uint');
    this.dprCap = 2;
    this.contextLost = false;
    const self = this;
    try {
      canvas.addEventListener('webglcontextlost', (e) => {
        if (e && e.preventDefault) e.preventDefault();
        self.contextLost = true;
        if (typeof self.onContextLost === 'function') self.onContextLost();
      }, false);
      canvas.addEventListener('webglcontextrestored', () => {
        self.contextLost = false;
        if (typeof self.onContextRestored === 'function') self.onContextRestored();
      }, false);
    } catch (e) { /* ignore */ }
    this._init();
  }

  Renderer.prototype._init = function () {
    const gl = this.gl;
    this.progMain = program(gl, MAIN_VS, MAIN_FS,
      ['aPos', 'aNormal', 'aUV', 'aColor'],
      ['uModel', 'uViewProj', 'uNormalMat', 'uCamPos', 'uTint', 'uEmissive', 'uRimColor', 'uLight1', 'uLight2',
        'uOpacity', 'uShin', 'uSpec', 'uRim', 'uMode', 'uGlow', 'uTime', 'uUseTex', 'uTex']);
    this.progPick = program(gl, PICK_VS, PICK_FS, ['aPos'], ['uModel', 'uViewProj', 'uId']);
    this.progBg = program(gl, BG_VS, BG_FS, ['aPos'], []);
    this.progLine = program(gl, LINE_VS, LINE_FS, ['aPos', 'aColor'], ['uViewProj', 'uFade']);
    this.progPt = program(gl, PT_VS, PT_FS, ['aPos', 'aColor', 'aSize'], ['uViewProj', 'uScale', 'uAlpha']);

    /* fullscreen quad for background */
    this.bgBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bgBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    /* pick framebuffer */
    this.pickFbo = gl.createFramebuffer();
    this.pickTex = gl.createTexture();
    this.pickDepth = gl.createRenderbuffer();
    this.pickW = 0; this.pickH = 0;

    this.stats = { draws: 0, tris: 0 };
  };

  Renderer.prototype._pickTarget = function (w, h) {
    const gl = this.gl;
    if (this.pickW === w && this.pickH === h) return;
    this.pickW = w; this.pickH = h;
    gl.bindTexture(gl.TEXTURE_2D, this.pickTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.pickDepth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.pickFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.pickTex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.pickDepth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };

  /* Text label texture from a canvas drawn locally (works offline) */
  Renderer.prototype.makeLabel = function (spec) {
    const gl = this.gl;
    const w = spec.w || 512, h = spec.h || 128;
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    if (spec.bg) {
      ctx.fillStyle = spec.bg;
      if (spec.radius) {
        const r = spec.radius;
        ctx.beginPath();
        ctx.moveTo(r, 0); ctx.lineTo(w - r, 0); ctx.quadraticCurveTo(w, 0, w, r);
        ctx.lineTo(w, h - r); ctx.quadraticCurveTo(w, h, w - r, h);
        ctx.lineTo(r, h); ctx.quadraticCurveTo(0, h, 0, h - r);
        ctx.lineTo(0, r); ctx.quadraticCurveTo(0, 0, r, 0);
        ctx.fill();
      } else ctx.fillRect(0, 0, w, h);
    }
    if (spec.border) {
      ctx.strokeStyle = spec.border;
      ctx.lineWidth = spec.borderW || Math.max(2, h * 0.03);
      ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth);
    }
    if (typeof spec.custom === 'function') {
      ctx.save();
      try { spec.custom(ctx, w, h); } catch (e) { /* ignore custom draw error */ }
      ctx.restore();
    }
    const lines = spec.lines || [{ text: spec.text || '', font: spec.font || '700 ' + Math.round(h * 0.5) + 'px Pretendard, sans-serif', color: spec.color || '#ffffff' }];
    let totalH = 0;
    lines.forEach((l) => { totalH += (l.size || 1); });
    let cy = 0;
    const padX = spec.padX === undefined ? w * 0.06 : spec.padX;
    lines.forEach((l) => {
      const share = (l.size || 1) / totalH;
      const lineH = h * share * (spec.lineHeight || 0.92);
      ctx.font = l.font;
      ctx.fillStyle = l.color || '#fff';
      ctx.textAlign = l.align || spec.align || 'center';
      ctx.textBaseline = 'middle';
      if (ctx.letterSpacing !== undefined && l.spacing) ctx.letterSpacing = l.spacing;
      const x = ctx.textAlign === 'left' ? padX : (ctx.textAlign === 'right' ? w - padX : w / 2);
      const y = cy + h * share / 2 + (l.dy || 0);
      if (l.text) ctx.fillText(l.text, x, y, w - padX * 2);
      cy += h * share;
    });
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    return { tex, w, h };
  };

  Renderer.prototype.disposeScene = function () {
    const gl = this.gl;
    if (this._gpuNodes) {
      for (const n of this._gpuNodes) {
        if (n._vbo) gl.deleteBuffer(n._vbo);
        if (n._ibo) gl.deleteBuffer(n._ibo);
        n._vbo = null; n._ibo = null;
      }
      this._gpuNodes = [];
    }
    if (this.lineBuf) { gl.deleteBuffer(this.lineBuf); this.lineBuf = null; }
    if (this.lineColBuf) { gl.deleteBuffer(this.lineColBuf); this.lineColBuf = null; }
    for (const ps of (this.particles || [])) { if (ps.vbo) gl.deleteBuffer(ps.vbo); }
    this.particles = [];
    this.lineCount = 0;
    this.scene = null;
  };

  /* Upload a scene's nodes. scene = { nodes: [...], lines: {pos,color}[], particles: [...] } */
  Renderer.prototype.setScene = function (scene) {
    const gl = this.gl;
    this.scene = scene;
    let maxId = 0;
    this._gpuNodes = [];
    for (const n of scene.nodes) {
      n._model = M4.create();
      n._nmat = new Float32Array(9);
      n._sphere = n.sphere || [0, 0, 0, 1];
      n._bb = null;
      if (!n.geo) {
        n._count = 0; n._pickId = 0; continue;
      }
      const g = n.geo.packed();
      const vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, g.inter, gl.STATIC_DRAW);
      const ibo = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.idx, gl.STATIC_DRAW);
      n._vbo = vbo; n._ibo = ibo;
      n._count = g.idx.length;
      n._idxType = g.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
      n._pickId = 0;
      n._bb = g.bb;
      this._gpuNodes.push(n);
      const pickable = n.pick !== false && (n.mat.pickable !== false);
      n._pickId = pickable ? (++maxId) : 0;
      if (pickable) scene.pickMap[n._pickId] = n.part || n.name;
    }
    scene.nodeByName = {};
    for (const n of scene.nodes) scene.nodeByName[n.name] = n;
    this.maxPickId = maxId;

    /* grid lines */
    if (scene.lines) {
      const arr = new Float32Array(scene.lines.pos.length * 3);
      const colr = new Float32Array(scene.lines.col.length * 3);
      for (let i = 0; i < scene.lines.pos.length; i++) {
        arr[i * 3] = scene.lines.pos[i][0]; arr[i * 3 + 1] = scene.lines.pos[i][1]; arr[i * 3 + 2] = scene.lines.pos[i][2];
        colr[i * 3] = scene.lines.col[i][0]; colr[i * 3 + 1] = scene.lines.col[i][1]; colr[i * 3 + 2] = scene.lines.col[i][2];
      }
      this.lineBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.lineBuf);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      this.lineColBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.lineColBuf);
      gl.bufferData(gl.ARRAY_BUFFER, colr, gl.STATIC_DRAW);
      this.lineCount = scene.lines.pos.length;
    } else { this.lineCount = 0; }

    /* particles */
    this._initParticles(scene.particles || []);
  };

  Renderer.prototype._initParticles = function (list) {
    const gl = this.gl;
    this.particles = [];
    for (const ps of list) {
      const n = ps.count;
      const data = new Float32Array(n * 7);
      const vbo = gl.createBuffer();
      if (!ps.pos) ps.pos = new Float32Array(n * 3);
      if (!ps.col) { ps.col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { ps.col[i * 3] = 0.7; ps.col[i * 3 + 1] = 0.5; ps.col[i * 3 + 2] = 1.0; } }
      if (!ps.size) { ps.size = new Float32Array(n); ps.size.fill(3.5); }
      this.particles.push({ def: ps, n, data, vbo });
    }
  };

  Renderer.prototype.resize = function () {
    const c = this.canvas;
    let dpr = Math.min(global.devicePixelRatio || 1, this.dprCap);
    let w = Math.max(1, Math.round(c.clientWidth * dpr));
    let h = Math.max(1, Math.round(c.clientHeight * dpr));
    const MAXP = 1300000; // cap total pixels (mobile GPUs & software GL)
    if (w * h > MAXP) {
      const k = Math.sqrt(MAXP / (w * h));
      w = Math.max(1, Math.round(w * k)); h = Math.max(1, Math.round(h * k));
    }
    if (c.width !== w || c.height !== h) {
      c.width = w; c.height = h;
      return true;
    }
    return false;
  };

  Renderer.prototype.computeCamera = function (cam) {
    const aspect = this.canvas.width / Math.max(1, this.canvas.height);
    const eye = [
      cam.target[0] + Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.dist,
      cam.target[1] + Math.sin(cam.pitch) * cam.dist,
      cam.target[2] + Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.dist
    ];
    const view = M4.lookAt(M4.create(), eye, cam.target, [0, 1, 0]);
    const proj = M4.perspective(M4.create(), cam.fov, aspect, 0.05, 120);
    const viewProj = M4.multiply(M4.create(), proj, view);
    return { eye, view, proj, viewProj, aspect };
  };

  Renderer.prototype.updateModels = function (nodes) {
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const local = n._local || (n._local = M4.create());
      const pos = n._curPos || n.basePos || n.pos || [0, 0, 0];
      M4.compose(local, pos, n.rot || [0, 0, 0], n.scale || [1, 1, 1]);
      if (n.parent) {
        const p = this.scene.nodeByName[n.parent];
        M4.multiply(n._model, p._model, local);
      } else {
        M4.copy(n._model, local);
      }
      M4.normalMat3(n._nmat, n._model);
    }
  };

  const FLOATS = 11;

  Renderer.prototype._bindMesh = function (prog, node) {
    const gl = this.gl;
    const stride = FLOATS * 4;
    gl.bindBuffer(gl.ARRAY_BUFFER, node._vbo);
    if (prog.a.aPos >= 0) { gl.enableVertexAttribArray(prog.a.aPos); gl.vertexAttribPointer(prog.a.aPos, 3, gl.FLOAT, false, stride, 0); }
    if (prog.a.aNormal !== undefined && prog.a.aNormal >= 0) { gl.enableVertexAttribArray(prog.a.aNormal); gl.vertexAttribPointer(prog.a.aNormal, 3, gl.FLOAT, false, stride, 12); }
    if (prog.a.aUV !== undefined && prog.a.aUV >= 0) { gl.enableVertexAttribArray(prog.a.aUV); gl.vertexAttribPointer(prog.a.aUV, 2, gl.FLOAT, false, stride, 24); }
    if (prog.a.aColor !== undefined && prog.a.aColor >= 0) { gl.enableVertexAttribArray(prog.a.aColor); gl.vertexAttribPointer(prog.a.aColor, 3, gl.FLOAT, false, stride, 32); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, node._ibo);
  };

  Renderer.prototype.render = function (time, opts) {
    const gl = this.gl;
    const scene = this.scene;
    if (!scene || this.contextLost) return;
    if (gl.isContextLost && gl.isContextLost()) return;
    opts = opts || {};
    this.resize();
    const W = this.canvas.width, H = this.canvas.height;
    gl.viewport(0, 0, W, H);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.clearColor(0.03, 0.045, 0.07, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    /* ---------- background gradient ---------- */
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(this.progBg.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bgBuf);
    gl.enableVertexAttribArray(this.progBg.a.aPos);
    gl.vertexAttribPointer(this.progBg.a.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disableVertexAttribArray(this.progBg.a.aPos);
    gl.enable(gl.DEPTH_TEST);

    const cam = this.computeCamera(opts.camera);
    this.camInfo = cam;
    this.updateModels(scene.nodes);

    /* ---------- floor grid lines ---------- */
    if (this.lineCount) {
      gl.useProgram(this.progLine.p);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.uniformMatrix4fv(this.progLine.u.uViewProj, false, cam.viewProj);
      gl.uniform1f(this.progLine.u.uFade, opts.gridFade === undefined ? 0.55 : opts.gridFade);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.lineBuf);
      gl.enableVertexAttribArray(this.progLine.a.aPos);
      gl.vertexAttribPointer(this.progLine.a.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.lineColBuf);
      gl.enableVertexAttribArray(this.progLine.a.aColor);
      gl.vertexAttribPointer(this.progLine.a.aColor, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, this.lineCount);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }

    /* ---------- main pass ---------- */
    const prog = this.progMain;
    gl.useProgram(prog.p);
    gl.uniformMatrix4fv(prog.u.uViewProj, false, cam.viewProj);
    gl.uniform3fv(prog.u.uCamPos, cam.eye);
    gl.uniform3f(prog.u.uLight1, 0.55, 0.82, 0.45);
    gl.uniform3f(prog.u.uLight2, -0.65, 0.35, -0.55);
    gl.uniform1f(prog.u.uTime, time);
    gl.uniform1i(prog.u.uTex, 0);
    gl.activeTexture(gl.TEXTURE0);

    const selected = opts.selected || null;
    const pulse = 0.62 + 0.38 * Math.sin(time * 4.2);
    const items = [];
    for (let i = 0; i < scene.nodes.length; i++) {
      const n = scene.nodes[i];
      if (n._count === undefined || n._count === 0) continue;
      if (n.visible === false) continue;
      if (typeof n.visibleFn === 'function' && !n.visibleFn(time, opts)) continue;
      const m = n.mat;
      const isSel = selected && n.part === selected;
      const transparent = m.blend !== 0 || m.alpha < 0.999;
      items.push({ n, transparent, isSel, dist: this._nodeDist(n, cam.eye) });
    }
    /* opaque first, then transparent back-to-front */
    items.sort((a, b) => {
      if (a.transparent !== b.transparent) return a.transparent ? 1 : -1;
      if (!a.transparent) return 0;
      return b.dist - a.dist;
    });

    this.stats.draws = 0; this.stats.tris = 0;
    let blendOn = false;
    for (let k = 0; k < items.length; k++) {
      const it = items[k];
      const n = it.n, m = n.mat;
      const wantBlend = m.blend === 1 || m.blend === 2;
      if (wantBlend !== blendOn) {
        blendOn = wantBlend;
        if (blendOn) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, m.blend === 2 ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
        } else gl.disable(gl.BLEND);
      } else if (blendOn && m.blend === 2) {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      } else if (blendOn) {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      }
      gl.depthMask(m.depthWrite && !(m.alpha < 0.999 && !m.depthWrite));
      if (!m.depthWrite) gl.depthMask(false);

      gl.uniformMatrix4fv(prog.u.uModel, false, n._model);
      gl.uniformMatrix3fv(prog.u.uNormalMat, false, n._nmat);
      gl.uniform3fv(prog.u.uTint, m.tint);
      gl.uniform3fv(prog.u.uEmissive, m.emissive);
      let rim = m.rim, rimCol = m.rimColor, glow = (typeof m.glow === 'function' ? m.glow(time, opts) : m.glow);
      let tintMul = 1;
      if (it.isSel) {
        rim = 1.05 + 0.55 * pulse;
        rimCol = [0.25, 0.88, 1.0];
        glow = glow * (0.85 + 0.3 * pulse);
      } else if (selected) {
        tintMul = 0.78;
      }
      if (n.highlight) { rim += n.highlight; }
      gl.uniform3fv(prog.u.uRimColor, rimCol);
      gl.uniform1f(prog.u.uRim, rim);
      gl.uniform1f(prog.u.uOpacity, m.alpha);
      gl.uniform1f(prog.u.uShin, m.shin);
      gl.uniform1f(prog.u.uSpec, m.spec);
      gl.uniform1f(prog.u.uMode, m.mode);
      gl.uniform1f(prog.u.uGlow, glow);
      if (it.isSel || selected) gl.uniform3f(prog.u.uTint, m.tint[0] * tintMul, m.tint[1] * tintMul, m.tint[2] * tintMul);
      gl.uniform1f(prog.u.uUseTex, m.tex ? 1 : 0);
      if (m.tex) { gl.bindTexture(gl.TEXTURE_2D, m.tex.tex); }

      this._bindMesh(prog, n);
      gl.drawElements(gl.TRIANGLES, n._count, n._idxType, 0);
      this.stats.draws++;
      this.stats.tris += n._count / 3;
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    /* ---------- particles (additive glow) ---------- */
    if (this.particles.length) {
      gl.useProgram(this.progPt.p);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.depthMask(false);
      gl.uniformMatrix4fv(this.progPt.u.uViewProj, false, cam.viewProj);
      gl.uniform1f(this.progPt.u.uScale, H / (2 * Math.tan(opts.camera.fov / 2)) * 0.02);
      for (const ps of this.particles) {
        const a = ps.def.alphaFn ? ps.def.alphaFn(time, opts) : 1;
        if (a <= 0.001) continue;
        const d = ps.def;
        if (d.update) d.update(time, opts);
        const arr = ps.data;
        for (let i = 0; i < ps.n; i++) {
          const o = i * 7, p3 = i * 3;
          arr[o] = d.pos[p3]; arr[o + 1] = d.pos[p3 + 1]; arr[o + 2] = d.pos[p3 + 2];
          arr[o + 3] = d.col[p3]; arr[o + 4] = d.col[p3 + 1]; arr[o + 5] = d.col[p3 + 2];
          arr[o + 6] = d.size[i];
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, ps.vbo);
        gl.bufferData(gl.ARRAY_BUFFER, ps.data, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(this.progPt.a.aPos);
        gl.vertexAttribPointer(this.progPt.a.aPos, 3, gl.FLOAT, false, 28, 0);
        gl.enableVertexAttribArray(this.progPt.a.aColor);
        gl.vertexAttribPointer(this.progPt.a.aColor, 3, gl.FLOAT, false, 28, 12);
        gl.enableVertexAttribArray(this.progPt.a.aSize);
        gl.vertexAttribPointer(this.progPt.a.aSize, 1, gl.FLOAT, false, 28, 24);
        gl.uniform1f(this.progPt.u.uAlpha, a);
        gl.drawArrays(gl.POINTS, 0, ps.n);
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
  };

  Renderer.prototype._nodeDist = function (n, eye) {
    /* approximate: transform node origin */
    const m = n._model;
    const x = m[12], y = m[13], z = m[14];
    return Math.hypot(x - eye[0], y - eye[1], z - eye[2]);
  };

  /* ---------- picking ---------- */
  Renderer.prototype.pick = function (clientX, clientY, camera) {
    const gl = this.gl;
    const scene = this.scene;
    if (!scene) return null;
    const rect = this.canvas.getBoundingClientRect();
    const W = this.canvas.width, H = this.canvas.height;
    this._pickTarget(W, H);
    const cam = this.computeCamera(camera);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.pickFbo);
    gl.viewport(0, 0, W, H);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const prog = this.progPick;
    gl.useProgram(prog.p);
    gl.uniformMatrix4fv(prog.u.uViewProj, false, cam.viewProj);

    /* transparent pickables first, then opaque, so inner parts beat glass */
    const list = scene.nodes.filter((n) => n._pickId && n._count > 0 && n.visible !== false && !(typeof n.visibleFn === 'function' && !n.visibleFn(0, { state: (global.__kiyoState || {}) })));
    list.sort((a, b) => {
      const ta = (a.mat.blend !== 0 || a.mat.alpha < 0.999 || a.mat.mode === 1) ? 0 : 1;
      const tb = (b.mat.blend !== 0 || b.mat.alpha < 0.999 || b.mat.mode === 1) ? 0 : 1;
      return ta - tb;
    });
    for (const n of list) {
      const id = n._pickId;
      gl.uniform3f(prog.u.uId, (id & 255) / 255, ((id >> 8) & 255) / 255, ((id >> 16) & 255) / 255);
      gl.uniformMatrix4fv(prog.u.uModel, false, n._model);
      gl.bindBuffer(gl.ARRAY_BUFFER, n._vbo);
      gl.enableVertexAttribArray(prog.a.aPos);
      gl.vertexAttribPointer(prog.a.aPos, 3, gl.FLOAT, false, FLOATS * 4, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, n._ibo);
      gl.drawElements(gl.TRIANGLES, n._count, n._idxType, 0);
    }

    const px = Math.round((clientX - rect.left) / rect.width * W);
    const py = Math.round(H - (clientY - rect.top) / rect.height * H);
    const best = this._readPickId(px, py, W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (best && scene.pickMap[best]) return { id: best, part: scene.pickMap[best] };
    return null;
  };

  Renderer.prototype._readPickId = function (px, py, W, H) {
    const gl = this.gl;
    const size = 5;
    const x0 = clamp(px - 2, 0, W - size);
    const y0 = clamp(py - 2, 0, H - size);
    const buf = new Uint8Array(size * size * 4);
    gl.readPixels(x0, y0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, buf);
    /* prefer exact center, then closest non-zero pixel */
    let best = 0, bestD = 1e9;
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      const o = (j * size + i) * 4;
      const id = buf[o] + (buf[o + 1] << 8) + (buf[o + 2] << 16);
      if (!id) continue;
      const dx = (x0 + i + 0.5) - px, dy = (y0 + j + 0.5) - py;
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = id; }
    }
    return best;
  };

  /* ------------------------------------------------------------------ *
   *  5. Exports
   * ------------------------------------------------------------------ */
  global.KiyoEngine = {
    M4, V3, Geo, mat, Renderer, hex, clamp, lerp, smooth, DEG
  };
})(window);
