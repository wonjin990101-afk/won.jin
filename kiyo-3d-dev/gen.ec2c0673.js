/* =====================================================================
   Kiyo 3D — v27 generation-specific GEN builders
   Every Kiyo generation gets its own GEN (RF generator bay) exterior and
   interior. Kiyo E keeps the v26 wheeled 3-step cart built inline in cb.js.

     simple    2300 Kiyo (2004–06)  : smooth single-deck white box RF cart on
               4 casters, front centre U handle + vent slots,
               single AE Apex 1513 (LVBP) + simple wiring
     sidepods  Versys Kiyo45 (2006–07): twin vertical AC / power boxes left &
               right, small low wheeled RF cart between them (front perf grille)
               with Apex 1513 + side AC / power module details
     sloped    Kiyo C / CX (2008~)  : trapezoid sloped-front white caster cart
               (next to EMO) + separate thin vertical control rack XPV559
               (vertical perf panel, LED column); Apex 1513 / early Paramount
     integrated Kiyo F / FX (2014~) : large white perforated integrated lower
               chassis / docking base 853-038269-624 on casters — dense perf
               vent fields, round cable cutout, left service window; inside
               Paramount 3013 / Apex 1513 + integrated Cathode / Bias Match
     dualrack  Kiyo G · GX (2018~) : floor-hugging full-width dark metallic
               rack chassis; front 3 round cooling fans (blades + guard);
               top/side CB11~CB15 L-shaped interlock breaker panel; dual
               rack-mount Bias Gen 1 / Bias Gen 2 (Paramount 3013 style)

   Local frame matches cb.js: floor y=0, +Z = maintenance face (front), +X right.
   ===================================================================== */
(function (global) {
  'use strict';
  const K = global.KiyoKit, M = K.M;

  function ensureMats() {
    if (!M.hvBody) M.hvBody = new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: 0.62, metalness: 0.28, envMapIntensity: 0.65 });
    if (!M.charcoalLv) M.charcoalLv = new THREE.MeshStandardMaterial({ color: 0x33373c, roughness: 0.52, metalness: 0.38, envMapIntensity: 0.75 });
    if (!M.panelSilver) M.panelSilver = new THREE.MeshStandardMaterial({ color: 0xb7bcc0, roughness: 0.5, metalness: 0.45, envMapIntensity: 0.9 });
    if (!M.urethane) M.urethane = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.88, metalness: 0.05, envMapIntensity: 0.35 });
    if (!M.darkMetal) M.darkMetal = new THREE.MeshStandardMaterial({ color: 0x3a4046, roughness: 0.42, metalness: 0.78, envMapIntensity: 0.95 });
    if (!M.cableBlack) M.cableBlack = new THREE.MeshStandardMaterial({ color: 0x060709, roughness: 1.0, metalness: 0.0, envMapIntensity: 0.22 });
  }

  /* =========================================================
     local geometry helpers (same conventions as cb.js)
     ========================================================= */
  function plateXY(parent, pts, depth, mat, z, opts) {
    opts = opts || {};
    const geo = K.plate(K.shapeFromPts(pts), depth, { b: opts.b != null ? opts.b : 0.006, seg: 2 });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(0, 0, z);
    m.castShadow = true; m.receiveShadow = false;
    if (opts.part) m.userData.part = opts.part;
    parent.add(m);
    return m;
  }
  function plateYZ(parent, pts, depth, mat, x, opts) {
    opts = opts || {};
    const geo = K.plate(K.shapeFromPts(pts), depth, { b: opts.b != null ? opts.b : 0.005, seg: 2 });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.y = -Math.PI / 2;
    m.position.set(x, 0, 0);
    m.castShadow = true; m.receiveShadow = false;
    if (opts.part) m.userData.part = opts.part;
    parent.add(m);
    return m;
  }
  function ringsAt(parent, pts, R, r, mat, us, opts) {
    opts = opts || {};
    const curve = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
    const axis = new THREE.Vector3(0, 0, 1);
    us.forEach(function (u) {
      const p = curve.getPointAt(u), t = curve.getTangentAt(u);
      const m = new THREE.Mesh(new THREE.TorusGeometry(R, r, 8, opts.seg || 20), mat);
      m.position.copy(p);
      m.quaternion.setFromUnitVectors(axis, t);
      m.castShadow = false;
      if (opts.part) m.userData.part = opts.part;
      parent.add(m);
    });
  }
  function seamZ(parent, w, h, x, y, z, part) {
    return K.b(parent, w, h, 0.004, M.seam, x, y, z, { cast: false, part: part });
  }

  /* =========================================================
     v35 helpers — brushed-stainless hex bolt + washer, recessed
     louvered intake grille, perforated band, round wire fan guard,
     sheet-metal LCD / operator strip for the AE RF generators.
     ========================================================= */
  function hexMats() {
    if (!M.hexStainless) M.hexStainless = new THREE.MeshStandardMaterial({ color: 0xbcb9b1, roughness: 0.30, metalness: 0.80, envMapIntensity: 1.25 });
    if (!M.washerSteel) M.washerSteel = new THREE.MeshStandardMaterial({ color: 0x8e8d88, roughness: 0.38, metalness: 0.80, envMapIntensity: 1.15 });
  }
  function hexBolt(parent, x, y, z, r, axis, part, mat) {
    hexMats();
    r = r || 0.0056;
    const ax = axis || 'z';
    const dir = ax.charAt(0) === '-' ? -1 : 1;
    const a = ax.charAt(0) === '-' ? ax.slice(1) : ax;
    const rw = r * 1.58, ww = 0.0028, hw = r * 0.92;
    const o1 = dir * ww * 0.5, o2 = dir * (ww + hw * 0.42);
    const wm = mat || M.hexStainless;
    if (a === 'x') {
      K.cyl(parent, rw, rw, ww, M.washerSteel, x + o1, y, z, { rz: Math.PI / 2, seg: 12, part: part, cast: false });
      K.bolt(parent, x + o2, y, z, r, { axis: 'x', part: part, mat: wm });
    } else if (a === 'y') {
      K.cyl(parent, rw, rw, ww, M.washerSteel, x, y + o1, z, { seg: 12, part: part, cast: false });
      K.bolt(parent, x, y + o2, z, r, { axis: 'y', part: part, mat: wm });
    } else {
      K.cyl(parent, rw, rw, ww, M.washerSteel, x, y, z + o1, { rx: Math.PI / 2, seg: 12, part: part, cast: false });
      K.bolt(parent, x, y, z + o2, r, { axis: 'z', part: part, mat: wm });
    }
  }

  /* recessed louvered intake grille facing +Z : dark textured louver face +
     proud painted frame strips + optional 3D slat bars and corner hex bolts */
  function intakeGrille(parent, cx, cy, z, w, h, opts) {
    opts = opts || {};
    const part = opts.part || 'genCover';
    const fm = opts.frameMat || M.greyPanel;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), K.labelMat(K.tex('genCartGrille'), { opaque: true, roughness: 0.62 }));
    face.position.set(cx, cy, z + (opts.faceOut != null ? opts.faceOut : 0.003));
    face.userData.part = part; face.castShadow = false; face.receiveShadow = false; parent.add(face);
    const fw = opts.fw != null ? opts.fw : 0.011, fd = opts.fd != null ? opts.fd : 0.014;
    const zf = z + (opts.frameOut != null ? opts.frameOut : 0.006);
    const zb = zf - fd / 2 + 0.002;
    K.pbox(parent, w + fw * 2, fw, fd, fm, cx, cy + h / 2 + fw / 2, zb, { r: 0.004, b: 0.0015, part: part });
    K.pbox(parent, w + fw * 2, fw, fd, fm, cx, cy - h / 2 - fw / 2, zb, { r: 0.004, b: 0.0015, part: part });
    K.pbox(parent, fw, h, fd, fm, cx - w / 2 - fw / 2, cy, zb, { r: 0.004, b: 0.0015, part: part });
    K.pbox(parent, fw, h, fd, fm, cx + w / 2 + fw / 2, cy, zb, { r: 0.004, b: 0.0015, part: part });
    if (opts.slats) {
      const n = opts.slats, gap = h / (n + 0.3);
      for (let i = 0; i < n; i++) {
        K.b(parent, w - 0.012, 0.0055, 0.010, M.innerDark, cx, cy - h / 2 + (i + 0.65) * gap, z + 0.0085, { rx: 0.62, cast: false, part: part });
      }
    }
    if (opts.bolts) {
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (s) {
        hexBolt(parent, cx + s[0] * (w / 2 + fw + 0.008), cy + s[1] * (h / 2 + fw + 0.008), zf + 0.001, 0.0046, 'z', part);
      });
    }
    return face;
  }

  /* white perforated ventilation band (dark backing + perforated sheet + frame) */
  function perfBand(parent, cx, cy, z, w, h, part, opts) {
    opts = opts || {};
    K.b(parent, w, h, 0.003, M.innerDark, cx, cy, z - 0.002, { cast: false, part: part });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), K.perfMat('genPerfHoles', opts.rx != null ? opts.rx : +(w / 0.22).toFixed(2), opts.ry != null ? opts.ry : +(h / 0.22).toFixed(2)));
    m.position.set(cx, cy, z + 0.0018); m.userData.part = part; m.castShadow = false; parent.add(m);
    if (opts.frame) {
      const fm = opts.frameMat || M.greyPanel, fw = opts.fw || 0.008;
      K.pbox(parent, w + fw * 2, fw, 0.008, fm, cx, cy + h / 2 + fw / 2, z + 0.003, { r: 0.003, b: 0.0015, part: part, cast: false });
      K.pbox(parent, w + fw * 2, fw, 0.008, fm, cx, cy - h / 2 - fw / 2, z + 0.003, { r: 0.003, b: 0.0015, part: part, cast: false });
      K.pbox(parent, fw, h, 0.008, fm, cx - w / 2 - fw / 2, cy, z + 0.003, { r: 0.003, b: 0.0015, part: part, cast: false });
      K.pbox(parent, fw, h, 0.008, fm, cx + w / 2 + fw / 2, cy, z + 0.003, { r: 0.003, b: 0.0015, part: part, cast: false });
    }
    return m;
  }

  /* round wire fan guard : dark well + blades + concentric rings + cross bars
     drawn at the local origin of a group placed at (x,y,z); opts.ry rotates it */
  function fanGuard(parent, x, y, z, R, lod, part, opts) {
    opts = opts || {};
    const matRing = opts.mat || M.steel;
    const matDark = opts.matDark || M.steelDark;
    const fg = new THREE.Group(); fg.position.set(x, y, z); if (opts.ry) fg.rotation.y = opts.ry; parent.add(fg);
    K.cyl(fg, R * 0.98, R * 0.98, 0.018, M.deep, 0, 0, -0.010, { rx: Math.PI / 2, seg: lod ? 14 : 26, part: part, cast: false });
    const fb = lod ? 4 : 6;
    for (let i = 0; i < fb; i++) {
      const a = (i / fb) * Math.PI * 2;
      const geo = new THREE.BoxGeometry(R * 0.72, R * 0.26, 0.005);
      geo.translate(R * 0.50, 0, 0); geo.rotateX(0.6);
      const bl = K.mesh(geo, matDark, 0, 0, -0.004, { parent: fg, part: part, cast: false });
      bl.rotation.z = a;
    }
    K.cyl(fg, R * 0.26, R * 0.26, 0.034, M.dark, 0, 0, 0.004, { rx: Math.PI / 2, seg: 14, part: part });
    K.torus(fg, R, 0.009, matDark, 0, 0, 0.016, { seg: lod ? 16 : 28, tub: 6, part: part, cast: false });
    (lod ? [0.55] : [0.74, 0.48, 0.22]).forEach(function (k) {
      K.torus(fg, R * k, 0.0028, matRing, 0, 0, 0.019, { seg: lod ? 14 : 26, tub: 5, part: part, cast: false });
    });
    K.b(fg, R * 2, 0.004, 0.003, matRing, 0, 0, 0.020, { part: part, cast: false });
    K.b(fg, 0.004, R * 2, 0.003, matRing, 0, 0, 0.020, { part: part, cast: false });
    return fg;
  }

  /* small operator LCD + 4 membrane buttons + status LED pair on a generator front */
  function operatorStrip(parent, cx, cy, z, w, part, lcdTex, opts) {
    opts = opts || {};
    const h = opts.h || w * 0.26;
    // dark bezel
    K.pbox(parent, w + 0.012, h + 0.022, 0.006, M.black, cx, cy, z + 0.002, { r: 0.004, b: 0.0015, part: part, cast: false });
    K.decal(parent, K.tex(lcdTex), w, h, cx, cy + 0.006, z + 0.0056, { part: part });
    // 4 membrane buttons under the LCD
    const n = opts.buttons != null ? opts.buttons : 4;
    for (let i = 0; i < n; i++) {
      const bx = cx - w / 2 + 0.010 + i * ((w - 0.020) / Math.max(1, n - 1));
      K.pbox(parent, w * 0.115, 0.0065, 0.005, M.steelDark, bx, cy - h / 2 - 0.004, z + 0.004, { r: 0.002, b: 0.001, part: part, cast: false });
      K.cyl(parent, 0.0018, 0.0018, 0.004, i === 0 ? M.ledGreen : M.ledOff, bx, cy - h / 2 - 0.004, z + 0.0075, { rx: Math.PI / 2, seg: 8, part: part, cast: false });
    }
  }

  /* side mounting bracket (angle flange + bolts) for the AE generators */
  function sideBracket(parent, x, y, z, sign, part, opts) {
    opts = opts || {};
    const len = opts.len || 0.34;
    K.pbox(parent, 0.016, 0.022, len, M.steelDark, x + sign * 0.008, y, z, { r: 0.003, b: 0.0015, part: part });
    K.pbox(parent, 0.026, 0.004, len, M.steel, x + sign * 0.020, y + 0.010, z, { r: 0.002, b: 0.001, part: part, cast: false });
    if (!opts.lod) {
      [-len * 0.36, 0, len * 0.36].forEach(function (dz) {
        hexBolt(parent, x + sign * 0.015, y, z + dz, 0.0048, sign > 0 ? 'x' : '-x', part);
      });
    }
  }

  /* industrial swivel caster (same as v26 cart) */
  function addCaster(parent, cx, topY, cz, yaw, opts) {
    opts = opts || {};
    const part = opts.part || 'genCover';
    const simple = !!opts.simple;
    const cg = new THREE.Group(); cg.name = 'Caster'; cg.position.set(cx, 0, cz); cg.rotation.y = yaw || 0; parent.add(cg);
    const R = 0.040, tr = 0.024;
    K.pbox(cg, 0.088, 0.007, 0.088, M.steelDark, 0, topY - 0.0035, 0, { r: 0.006, b: 0.002, part: part });
    if (!simple) {
      [[-0.030, -0.030], [0.030, -0.030], [-0.030, 0.030], [0.030, 0.030]].forEach(function (b) {
        K.bolt(cg, b[0], topY - 0.0085, b[1], 0.0052, { axis: 'y', part: part });
      });
    }
    K.cyl(cg, 0.034, 0.037, 0.020, M.steel, 0, topY - 0.017, 0, { seg: simple ? 14 : 20, part: part });
    if (!simple) K.torus(cg, 0.0355, 0.0042, M.steelDark, 0, topY - 0.0275, 0, { rx: Math.PI / 2, seg: 20, tub: 6, part: part });
    K.pbox(cg, 0.062, 0.012, 0.074, M.steel, 0, topY - 0.034, tr * 0.5, { r: 0.004, b: 0.002, part: part });
    [-0.0225, 0.0225].forEach(function (dx) {
      K.pbox(cg, 0.007, 0.054, 0.050, M.steelDark, dx, R + 0.004, tr, { r: 0.005, b: 0.002, part: part });
      if (!simple) K.bolt(cg, dx + (dx > 0 ? 0.0045 : -0.0045), R, tr, 0.0075, { axis: 'x', part: part, mat: M.steel });
    });
    K.cyl(cg, 0.0065, 0.0065, 0.058, M.steel, 0, R, tr, { rz: Math.PI / 2, seg: 12, part: part });
    K.cyl(cg, R, R, 0.027, M.urethane, 0, R, tr, { rz: Math.PI / 2, seg: simple ? 18 : 26, part: part });
    if (!simple) {
      [-0.0135, 0.0135].forEach(function (dx) {
        K.torus(cg, R - 0.005, 0.0052, M.urethane, dx, R, tr, { ry: Math.PI / 2, seg: 26, tub: 8, part: part });
      });
      K.cyl(cg, 0.0150, 0.0150, 0.030, M.steelDark, 0, R, tr, { rz: Math.PI / 2, seg: 18, part: part });
      K.cyl(cg, 0.0080, 0.0080, 0.036, M.steel, 0, R, tr, { rz: Math.PI / 2, seg: 14, part: part });
    }
    if (opts.brake && !simple) {
      K.pbox(cg, 0.026, 0.007, 0.044, M.steelDark, 0.028, topY - 0.050, tr + 0.028, { r: 0.003, b: 0.002, rz: 0.25, part: part });
    }
    return cg;
  }

  /* rolling cart deck (always visible) + swivel casters; returns deck top y */
  function cartBase(genRoot, X0, X1, Z0, Z1, opts) {
    opts = opts || {};
    const lod = !!opts.lod, CW = opts.paint;
    const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, W = X1 - X0, D = Z1 - Z0;
    const DY = opts.deckY != null ? opts.deckY : 0.100;
    const DT = opts.deckT != null ? opts.deckT : 0.018;
    K.pbox(genRoot, W - 0.008, DT, D - 0.008, CW, cx, DY, cz, { r: 0.008, b: 0.003, part: 'genCover', name: 'GenCartDeck' });
    K.b(genRoot, W - 0.040, 0.006, D - 0.040, M.seam, cx, DY - DT / 2 - 0.002, cz, { cast: false, part: 'genCover' });
    const topY = DY - DT / 2;
    const ix = opts.inset != null ? opts.inset : 0.068, iz = opts.insetZ != null ? opts.insetZ : 0.080;
    const xs = opts.extraMid ? [X0 + ix, cx, X1 - ix] : [X0 + ix, X1 - ix];
    xs.forEach(function (x, i) {
      addCaster(genRoot, x, topY, Z1 - iz, i % 2 ? -0.42 : 0.14, { brake: true, simple: lod, part: 'genCover' });
      addCaster(genRoot, x, topY, Z0 + iz, i % 2 ? -0.20 : 0.52, { simple: lod, part: 'genCover' });
    });
    if (!lod) {
      [[X0 + 0.045, Z0 + 0.045], [X1 - 0.045, Z0 + 0.045], [X0 + 0.045, Z1 - 0.045], [X1 - 0.045, Z1 - 0.045]].forEach(function (p) {
        K.bolt(genRoot, p[0], DY + DT / 2 + 0.001, p[1], 0.0082, { axis: 'y', part: 'genCover' });
      });
    }
    return DY + DT / 2;
  }

  /* =========================================================
     AE Apex 1513 (LVBP) — local origin at bottom-centre of the body
     W 0.520 × H 0.208 × D 0.568 (same 1:1 panel as v26, local frame)
     ========================================================= */
  function apexModule(lod, part) {
    const g = new THREE.Group(); g.name = 'Apex1513';
    const W = 0.520, H = 0.208, D = 0.568, FZ = D / 2 + 0.012;
    const fx = function (u) { return -W / 2 + u * W; };
    const fy = function (t) { return H - t * H; };
    K.pbox(g, W, H, D, M.hvBody, 0, H / 2, 0, { r: 0.012, b: 0.005, part: part, name: 'ApexBody' });
    K.pbox(g, W, H, 0.012, M.charcoalLv, 0, H / 2, D / 2 + 0.006, { r: 0.008, b: 0.004, part: part });
    K.decal(g, K.tex('apexFace'), W - 0.008, H - 0.004, 0, H / 2, FZ + 0.0008, { part: part });
    [-1, 1].forEach(function (sd) {
      const pv = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.14), K.perfMat('genVent', 2, 1));
      pv.position.set(sd * (W / 2 + 0.0008), H / 2, 0); pv.rotation.y = sd > 0 ? Math.PI / 2 : -Math.PI / 2;
      pv.userData.part = part; g.add(pv);
    });
    K.decal(g, K.tex('warnSmallC'), 0.110, 0.040, fx(0.30), H + 0.0008, -0.214, { rx: -Math.PI / 2, part: part });
    K.decal(g, K.tex('labelStrip'), 0.090, 0.024, fx(0.62), H + 0.0008, -0.214, { rx: -Math.PI / 2, part: part });
    K.decal(g, K.tex('whiteNote'), 0.100, 0.060, fx(0.76), H + 0.0008, -0.024, { rx: -Math.PI / 2, part: part });
    if (!lod) [[0.034, 0.075], [0.966, 0.075], [0.034, 0.925], [0.966, 0.925]].forEach(function (p) {
      K.cyl(g, 0.0075, 0.0075, 0.005, M.black, fx(p[0]), fy(p[1]), FZ + 0.002, { rx: Math.PI / 2, seg: 14, part: part });
    });
    // 4-pin 208 V AC input connector + latch levers
    (function () {
      const cx = fx(0.154), cy = fy(0.44);
      K.pbox(g, 0.072, 0.072, 0.018, M.steel, cx, cy, FZ + 0.010, { r: 0.006, b: 0.003, part: part });
      K.b(g, 0.050, 0.050, 0.006, M.deep, cx, cy, FZ + 0.020, { cast: false, part: part });
      [[-0.013, -0.013], [0.013, -0.013], [-0.013, 0.013], [0.013, 0.013]].forEach(function (p) {
        K.cyl(g, 0.0045, 0.0045, 0.016, M.brass, cx + p[0], cy + p[1], FZ + 0.024, { rx: Math.PI / 2, seg: 10, part: part });
      });
      if (!lod) {
        [-0.047, 0.047].forEach(function (dx) {
          K.pbox(g, 0.010, 0.080, 0.014, M.steel, cx + dx, cy - 0.004, FZ + 0.008, { r: 0.003, b: 0.002, part: part });
        });
        K.pbox(g, 0.066, 0.016, 0.014, M.steel, cx, cy - 0.060, FZ + 0.008, { r: 0.004, b: 0.002, part: part });
      }
    })();
    // 3-pole breaker levers
    [0.305, 0.388, 0.471].forEach(function (u) {
      K.pbox(g, 0.028, 0.050, 0.024, M.black, fx(u), fy(0.312), FZ + 0.011, { r: 0.005, b: 0.003, part: part, rx: 0.20 });
      K.pbox(g, 0.032, 0.012, 0.012, M.charcoalLv, fx(u), fy(0.312) + 0.004, FZ + 0.024, { r: 0.003, b: 0.002, part: part });
    });
    // water-cooling fitting blocks ×2
    [[0.112, 0.805], [0.868, 0.805]].forEach(function (p) {
      const cx = fx(p[0]), cy = fy(p[1]);
      K.pbox(g, 0.048, 0.044, 0.032, M.steel, cx, cy, FZ + 0.018, { r: 0.006, b: 0.003, part: part });
      K.cyl(g, 0.0135, 0.0135, 0.010, M.deep, cx, cy, FZ + 0.034, { rx: Math.PI / 2, seg: 16, part: part });
      K.torus(g, 0.0135, 0.0032, M.alu, cx, cy, FZ + 0.0345, { seg: 18, tub: 6, part: part });
    });
    // User 25-pin D-Sub
    (function () {
      const cx = fx(0.636), cy = fy(0.43);
      K.pbox(g, 0.036, 0.080, 0.012, M.steel, cx, cy, FZ + 0.006, { r: 0.004, b: 0.002, part: part });
      K.pbox(g, 0.026, 0.066, 0.006, M.deep, cx, cy, FZ + 0.013, { r: 0.003, b: 0.001, part: part });
      if (!lod) {
        [cy - 0.047, cy + 0.047].forEach(function (yy) {
          K.cyl(g, 0.0042, 0.0042, 0.014, M.steel, cx, yy, FZ + 0.010, { rx: Math.PI / 2, seg: 10, part: part });
        });
        for (let i = 0; i < 13; i++) for (let j = 0; j < 2; j++) {
          K.b(g, 0.0022, 0.0022, 0.002, M.brass, cx - 0.0055 + j * 0.011, cy - 0.033 + i * 0.0055, FZ + 0.0165, { cast: false, part: part });
        }
      }
    })();
    // CEX In / Out mini coax ×2
    [0.106, 0.224].forEach(function (t) {
      K.cyl(g, 0.0075, 0.0075, 0.016, M.brass, fx(0.628), fy(t), FZ + 0.008, { rx: Math.PI / 2, seg: lod ? 10 : 14, part: part });
      if (!lod) K.cyl(g, 0.0038, 0.0038, 0.006, M.deep, fx(0.628), fy(t), FZ + 0.017, { rx: Math.PI / 2, seg: 10, part: part });
    });
    // status LEDs ×6 (AC On green, Interlock amber, rest off)
    ['ledGreen', 'ledOff', 'ledAmber', 'ledOff', 'ledOff', 'ledOff'].forEach(function (mn, i) {
      K.cyl(g, 0.0062, 0.0062, 0.006, M[mn], fx(0.818), fy(0.095 + i * 0.060), FZ + 0.003, { rx: Math.PI / 2, seg: 14, part: part });
    });
    // Host 9-pin D-Sub
    (function () {
      const cx = fx(0.870), cy = fy(0.550);
      K.pbox(g, 0.028, 0.062, 0.012, M.steel, cx, cy, FZ + 0.006, { r: 0.004, b: 0.002, part: part });
      K.pbox(g, 0.019, 0.050, 0.006, M.deep, cx, cy, FZ + 0.013, { r: 0.003, b: 0.001, part: part });
      if (!lod) [cy - 0.038, cy + 0.038].forEach(function (yy) {
        K.cyl(g, 0.0036, 0.0036, 0.014, M.steel, cx, yy, FZ + 0.010, { rx: Math.PI / 2, seg: 10, part: part });
      });
    })();
    // RF output N-type connector (7/16 DIN) + 4-bolt flange
    (function () {
      const cx = fx(0.496), cy = fy(0.850);
      K.pbox(g, 0.056, 0.056, 0.012, M.steel, cx, cy, FZ + 0.006, { r: 0.005, b: 0.003, part: part });
      if (!lod) [[-0.021, -0.021], [0.021, -0.021], [-0.021, 0.021], [0.021, 0.021]].forEach(function (p) {
        K.bolt(g, cx + p[0], cy + p[1], FZ + 0.0125, 0.0045, { part: part });
      });
      K.cyl(g, 0.020, 0.020, 0.040, M.nickel, cx, cy, FZ + 0.032, { rx: Math.PI / 2, seg: lod ? 14 : 22, part: part });
      K.torus(g, 0.0165, 0.0042, M.steel, cx, cy, FZ + 0.052, { seg: lod ? 14 : 22, tub: lod ? 6 : 8, part: part });
      if (!lod) {
        K.cyl(g, 0.0115, 0.0115, 0.006, M.ceramic, cx, cy, FZ + 0.050, { rx: Math.PI / 2, seg: 18, part: part });
        K.cyl(g, 0.0040, 0.0040, 0.016, M.brass, cx, cy, FZ + 0.057, { rx: Math.PI / 2, seg: 12, part: part });
      }
    })();
    // ground stud
    K.pbox(g, 0.024, 0.024, 0.005, M.steel, fx(0.660), fy(0.790), FZ + 0.003, { r: 0.003, b: 0.002, part: part });
    K.cyl(g, 0.0050, 0.0050, 0.014, M.brass, fx(0.660), fy(0.790), FZ + 0.010, { rx: Math.PI / 2, seg: 12, part: part });
    /* ---- v35 : operator LCD strip + membrane buttons, corner hex bolt ring,
       model name decal on the top strip, side cooling fan guards + mounting brackets ---- */
    operatorStrip(g, fx(0.623), fy(0.108), FZ, 0.064, part, 'genLcdApex', { h: 0.023, buttons: 4 });
    if (!lod) [[0.016, 0.50], [0.984, 0.50]].forEach(function (p) {
      hexBolt(g, fx(p[0]), fy(p[1]), FZ + 0.001, 0.0052, 'z', part);
      hexBolt(g, fx(p[0]), fy(0.14), FZ + 0.001, 0.0052, 'z', part);
      hexBolt(g, fx(p[0]), fy(0.86), FZ + 0.001, 0.0052, 'z', part);
    });
    if (!lod) hexBolt(g, fx(0.30), H + 0.0006, 0.205, 0.0046, 'y', part);
    K.decal(g, K.dynText('AE APEX 1513 \u00B7 Lam 660-032596-014', { w: 640, h: 64, bg: '#1a1d20', color: '#e6eaed', size: 34, weight: '700', border: '#7d858c', borderW: 3 }), 0.20, 0.020, fx(0.52), H + 0.0008, 0.165, { rx: -Math.PI / 2, part: part });
    [-1, 1].forEach(function (sd) {
      fanGuard(g, sd * (W / 2 + 0.0012), H * 0.52, -0.075, 0.072, lod, part, { ry: sd > 0 ? Math.PI / 2 : -Math.PI / 2 });
      sideBracket(g, sd * W / 2, 0.012, 0, sd, part, { lod: lod, len: 0.40 });
    });
    return g;
  }
  function apexPorts(mx, my, mz) {
    return {
      rf: [mx - 0.002, my + 0.031, mz + 0.356],
      w1: [mx - 0.202, my + 0.041, mz + 0.330],
      w2: [mx + 0.191, my + 0.041, mz + 0.330],
      pw: [mx - 0.180, my + 0.117, mz + 0.330],
      cc: [mx + 0.192, my + 0.094, mz + 0.326]
    };
  }

  /* =========================================================
     AE Paramount 3013 (HVBP) — local origin at bottom-centre of the body
     W 0.540 × H 0.240 × D 0.580 (same 1:1 as v26, local frame)
     ========================================================= */
  function paramountModule(lod, part) {
    const g = new THREE.Group(); g.name = 'Paramount3013';
    const W = 0.540, H = 0.240, D = 0.580, HVF = D / 2 + 0.012;
    const hvFX = function (u) { return -0.26 + u * 0.52; };
    const hvFY = function (t) { return H - 0.009 - t * 0.222; };
    K.pbox(g, W, H, D, M.hvBody, 0, H / 2, 0, { r: 0.014, b: 0.006, part: part, name: 'HvbpBody' });
    K.pbox(g, 0.520, 0.222, 0.012, M.panelSilver, 0, H / 2, D / 2 + 0.006, { r: 0.010, b: 0.004, part: part });
    K.decal(g, K.tex('paramountFace'), 0.514, 0.218, 0, H / 2, HVF + 0.0008, { part: part });
    // 7 louvre slat bars
    const LT0 = 0.105, LRH = (0.955 - 0.105) / 7;
    for (let i = 0; i < 7; i++) {
      const tc = LT0 + (i + 0.34) * LRH;
      K.pbox(g, 0.284, 0.0115, 0.010, M.panelSilver, hvFX(0.5), hvFY(tc), HVF + 0.004, { r: 0.004, b: 0.002, part: part });
    }
    // black Paramount 3013 badge plate
    K.pbox(g, 0.144, 0.032, 0.008, M.black, hvFX(0.1675), hvFY(0.5625), HVF + 0.004, { r: 0.004, b: 0.002, part: part });
    K.decal(g, K.tex('paramountBadge'), 0.136, 0.026, hvFX(0.1675), hvFY(0.5625), HVF + 0.0086, { part: part });
    // status LEDs ×6 + 9-pin D-Sub
    ['ledGreen', 'ledOff', 'ledAmber', 'ledOff', 'ledOff', 'ledOff'].forEach(function (mn, i) {
      K.cyl(g, 0.0055, 0.0055, 0.006, M[mn], hvFX(0.832), hvFY(0.205 + i * 0.088), HVF + 0.003, { rx: Math.PI / 2, seg: 14, part: part });
    });
    (function () {
      const cx = hvFX(0.888), cy = hvFY(0.855);
      K.pbox(g, 0.030, 0.058, 0.010, M.steel, cx, cy, HVF + 0.005, { r: 0.004, b: 0.002, part: part });
      K.pbox(g, 0.020, 0.046, 0.006, M.deep, cx, cy, HVF + 0.011, { r: 0.003, b: 0.001, part: part });
      if (!lod) [cy - 0.036, cy + 0.036].forEach(function (yy) {
        K.cyl(g, 0.0036, 0.0036, 0.014, M.steel, cx, yy, HVF + 0.008, { rx: Math.PI / 2, seg: 10, part: part });
      });
    })();
    if (!lod) [[0.030, 0.070], [0.970, 0.070], [0.030, 0.930], [0.970, 0.930]].forEach(function (p) {
      K.cyl(g, 0.0068, 0.0068, 0.004, M.steelDark, hvFX(p[0]), hvFY(p[1]), HVF + 0.002, { rx: Math.PI / 2, seg: 12, part: part });
    });
    // side vents + rear vent
    [-1, 1].forEach(function (sx) {
      const pv = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.15), K.perfMat('genVent', 2, 1));
      pv.position.set(sx * (W / 2 + 0.0008), H / 2, 0); pv.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      pv.userData.part = part; g.add(pv);
    });
    const hrv = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.17), K.perfMat('genVent', 2, 1));
    hrv.position.set(0, H / 2, -D / 2 - 0.0008); hrv.rotation.y = Math.PI; hrv.userData.part = part; g.add(hrv);
    // top labels on the front strip
    K.decal(g, K.tex('warnSmallC'), 0.125, 0.042, -0.07, H + 0.0008, 0.203, { rx: -Math.PI / 2, part: part });
    K.decal(g, K.tex('labelStrip'), 0.100, 0.024, 0.13, H + 0.0008, 0.203, { rx: -Math.PI / 2, part: part });
    // top connector deck
    const DKC = -0.082, DKY = H + 0.008;
    const dkX = function (u) { return -0.26 + u * 0.52; };
    const dkZ = function (t) { return -0.282 + t * 0.40; };
    K.pbox(g, 0.524, 0.008, 0.404, M.hvBody, 0, H + 0.004, DKC, { r: 0.006, b: 0.003, part: part });
    const dk = new THREE.Mesh(new THREE.PlaneGeometry(0.516, 0.396), K.labelMat(K.tex('paramountConn'), { opaque: true, roughness: 0.55 }));
    dk.rotation.x = -Math.PI / 2; dk.position.set(0, DKY + 0.0006, DKC); dk.userData.part = part; dk.castShadow = false; g.add(dk);
    [-0.262, 0.262].forEach(function (dx) {
      K.pbox(g, 0.008, 0.012, 0.404, M.hvBody, dx, H + 0.007, DKC, { r: 0.003, b: 0.002, part: part });
    });
    // brass CEX coax ×4
    [0.14, 0.24, 0.34, 0.44].forEach(function (u) {
      K.cyl(g, 0.0072, 0.0072, 0.020, M.brass, dkX(u), DKY + 0.010, dkZ(0.075), { seg: lod ? 10 : 14, part: part });
      if (!lod) K.torus(g, 0.0062, 0.0024, M.brass, dkX(u), DKY + 0.020, dkZ(0.075), { rx: Math.PI / 2, seg: 16, tub: 6, part: part });
    });
    // red DIP switch bank + 9-pin D-Sub
    K.pbox(g, 0.062, 0.010, 0.020, M.red, dkX(0.64), DKY + 0.005, dkZ(0.085), { r: 0.003, b: 0.002, part: part });
    if (!lod) for (let i = 0; i < 8; i++) K.pbox(g, 0.005, 0.006, 0.008, M.whiteCable, dkX(0.64) - 0.0245 + i * 0.007, DKY + 0.011, dkZ(0.085), { r: 0.001, b: 0.001, part: part, cast: false });
    (function () {
      const cx = dkX(0.87), cz = dkZ(0.085);
      K.pbox(g, 0.056, 0.008, 0.026, M.steel, cx, DKY + 0.004, cz, { r: 0.003, b: 0.002, part: part });
      K.pbox(g, 0.042, 0.004, 0.016, M.deep, cx, DKY + 0.009, cz, { r: 0.002, b: 0.001, part: part });
      if (!lod) [-0.031, 0.031].forEach(function (dx) { K.cyl(g, 0.0032, 0.0032, 0.012, M.steel, cx + dx, DKY + 0.008, cz, { seg: 10, part: part }); });
    })();
    // 4-pin AC power inlet (silver frame + hood/bail)
    (function () {
      const cx = dkX(0.17), cz = dkZ(0.45);
      K.pbox(g, 0.092, 0.030, 0.082, M.alu, cx, DKY + 0.015, cz, { r: 0.005, b: 0.003, part: part });
      K.b(g, 0.056, 0.006, 0.048, M.deep, cx, DKY + 0.031, cz, { cast: false, part: part });
      [[-0.015, -0.013], [0.015, -0.013], [-0.015, 0.013], [0.015, 0.013]].forEach(function (p) {
        K.cyl(g, 0.0048, 0.0048, 0.018, M.brass, cx + p[0], DKY + 0.039, cz + p[1], { seg: 12, part: part });
      });
      [-0.052, 0.052].forEach(function (dx) { K.pbox(g, 0.008, 0.028, 0.010, M.steel, cx + dx, DKY + 0.040, cz, { r: 0.002, b: 0.001, part: part }); });
      K.cyl(g, 0.0052, 0.0052, 0.112, M.steel, cx, DKY + 0.056, cz, { rz: Math.PI / 2, seg: 12, part: part });
    })();
    // RF output N-type connector
    (function () {
      const cx = dkX(0.48), cz = dkZ(0.46);
      K.pbox(g, 0.060, 0.008, 0.060, M.steel, cx, DKY + 0.004, cz, { r: 0.004, b: 0.002, part: part });
      if (!lod) [[-0.022, -0.022], [0.022, -0.022], [-0.022, 0.022], [0.022, 0.022]].forEach(function (p) {
        K.bolt(g, cx + p[0], DKY + 0.0085, cz + p[1], 0.0045, { axis: 'y', part: part });
      });
      K.cyl(g, 0.022, 0.022, 0.044, M.nickel, cx, DKY + 0.030, cz, { seg: lod ? 14 : 22, part: part });
      K.torus(g, 0.0180, 0.0044, M.steel, cx, DKY + 0.052, cz, { rx: Math.PI / 2, seg: lod ? 14 : 22, tub: lod ? 6 : 8, part: part });
      if (!lod) {
        K.cyl(g, 0.0120, 0.0120, 0.005, M.ceramic, cx, DKY + 0.050, cz, { seg: 18, part: part });
        K.cyl(g, 0.0042, 0.0042, 0.014, M.brass, cx, DKY + 0.057, cz, { seg: 12, part: part });
      }
    })();
    // water IN/OUT fitting blocks ×2
    [0.74, 0.88].forEach(function (u) {
      const cx = dkX(u), cz = dkZ(0.44);
      K.pbox(g, 0.072, 0.036, 0.072, M.black, cx, DKY + 0.018, cz, { r: 0.008, b: 0.003, part: part });
      K.cyl(g, 0.0170, 0.0170, 0.008, M.deep, cx, DKY + 0.037, cz, { seg: 18, part: part });
      K.torus(g, 0.0170, 0.0034, M.steel, cx, DKY + 0.038, cz, { rx: Math.PI / 2, seg: lod ? 14 : 20, tub: 6, part: part });
      if (!lod) K.cyl(g, 0.0105, 0.0105, 0.004, M.brass, cx, DKY + 0.035, cz, { seg: 14, part: part });
    });
    // 25-pin User D-Sub (front-left of deck) + ground stud
    (function () {
      const cx = dkX(0.19), cz = dkZ(0.82);
      K.pbox(g, 0.110, 0.008, 0.036, M.steel, cx, DKY + 0.004, cz, { r: 0.004, b: 0.002, part: part });
      K.pbox(g, 0.090, 0.005, 0.024, M.deep, cx, DKY + 0.009, cz, { r: 0.003, b: 0.001, part: part });
      if (!lod) [-0.060, 0.060].forEach(function (dx) { K.cyl(g, 0.0040, 0.0040, 0.012, M.steel, cx + dx, DKY + 0.008, cz, { seg: 10, part: part }); });
    })();
    K.pbox(g, 0.024, 0.004, 0.024, M.steel, dkX(0.52), DKY + 0.002, dkZ(0.84), { r: 0.003, b: 0.002, part: part });
    K.cyl(g, 0.0050, 0.0050, 0.012, M.brass, dkX(0.52), DKY + 0.010, dkZ(0.84), { seg: 12, part: part });
    /* ---- v35 : operator LCD strip + buttons (left column), hex bolt ring,
       model decal on top strip, side fan guards + mounting brackets ---- */
    operatorStrip(g, hvFX(0.105), hvFY(0.735), HVF, 0.078, part, 'genLcdParamount', { h: 0.028, buttons: 4 });
    if (!lod) [[0.012, 0.50], [0.988, 0.50]].forEach(function (p) {
      hexBolt(g, hvFX(p[0]), hvFY(p[1]), HVF + 0.001, 0.0052, 'z', part);
      hexBolt(g, hvFX(p[0]), hvFY(0.16), HVF + 0.001, 0.0052, 'z', part);
      hexBolt(g, hvFX(p[0]), hvFY(0.84), HVF + 0.001, 0.0052, 'z', part);
    });
    if (!lod) hexBolt(g, hvFX(0.30), H + 0.0006, 0.205, 0.0046, 'y', part);
    K.decal(g, K.dynText('AE PARAMOUNT 3013 \u00B7 Lam 660-078399-105', { w: 700, h: 64, bg: '#1a1d20', color: '#e6eaed', size: 33, weight: '700', border: '#7d858c', borderW: 3 }), 0.21, 0.020, hvFX(0.50), H + 0.0008, 0.165, { rx: -Math.PI / 2, part: part });
    [-1, 1].forEach(function (sd) {
      fanGuard(g, sd * (W / 2 + 0.0012), H * 0.52, -0.075, 0.072, lod, part, { ry: sd > 0 ? Math.PI / 2 : -Math.PI / 2 });
      sideBracket(g, sd * W / 2, 0.012, 0, sd, part, { lod: lod, len: 0.40 });
    });
    return g;
  }
  function paramountPorts(mx, my, mz) {
    return {
      rf: [mx - 0.010, my + 0.306, mz - 0.098],
      ac: [mx - 0.172, my + 0.312, mz - 0.102],
      w1: [mx + 0.125, my + 0.288, mz - 0.106],
      w2: [mx + 0.198, my + 0.288, mz - 0.106],
      cc: [mx - 0.161, my + 0.260, mz + 0.046]
    };
  }

  /* =========================================================
     early AE Paramount (Kiyo C / CX) — brushed-silver 5-row louvre
     front, black "Paramount" badge, 6 LEDs + 9-pin D-Sub
     W 0.520 × H 0.216 × D 0.550, local origin bottom-centre
     ========================================================= */
  function paramountEarly(lod, part) {
    const g = new THREE.Group(); g.name = 'ParamountEarly';
    const W = 0.520, H = 0.216, D = 0.550, FZ = D / 2 + 0.012;
    const fx = function (u) { return -W / 2 + u * W; };
    const fy = function (t) { return H - t * H; };
    K.pbox(g, W, H, D, M.hvBody, 0, H / 2, 0, { r: 0.014, b: 0.006, part: part, name: 'EarlyParamountBody' });
    K.pbox(g, W - 0.008, H - 0.008, 0.012, M.panelSilver, 0, H / 2, D / 2 + 0.006, { r: 0.010, b: 0.004, part: part });
    K.decal(g, K.tex('paramountEarlyFace'), W - 0.012, H - 0.010, 0, H / 2, FZ + 0.0008, { part: part });
    // 5 louvre slats over the painted rows
    for (let i = 0; i < 5; i++) {
      K.pbox(g, 0.245, 0.0115, 0.010, M.panelSilver, fx(0.3825), fy(0.165 + i * 0.142), FZ + 0.004, { r: 0.003, b: 0.002, part: part });
    }
    // 6 LEDs (right black strip)
    ['ledGreen', 'ledOff', 'ledAmber', 'ledOff', 'ledOff', 'ledOff'].forEach(function (mn, i) {
      K.cyl(g, 0.0058, 0.0058, 0.006, M[mn], fx(0.742), fy(0.185 + i * 0.082), FZ + 0.003, { rx: Math.PI / 2, seg: 14, part: part });
    });
    // 9-pin D-Sub
    (function () {
      const cx = fx(0.840), cy = fy(0.810);
      K.pbox(g, 0.030, 0.056, 0.010, M.steel, cx, cy, FZ + 0.005, { r: 0.004, b: 0.002, part: part });
      K.pbox(g, 0.020, 0.044, 0.006, M.deep, cx, cy, FZ + 0.011, { r: 0.003, b: 0.001, part: part });
      if (!lod) [cy - 0.034, cy + 0.034].forEach(function (yy) {
        K.cyl(g, 0.0034, 0.0034, 0.014, M.steel, cx, yy, FZ + 0.008, { rx: Math.PI / 2, seg: 10, part: part });
      });
    })();
    // side vents + rear vent
    [-1, 1].forEach(function (sx) {
      const pv = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.14), K.perfMat('genVent', 2, 1));
      pv.position.set(sx * (W / 2 + 0.0008), H / 2, 0); pv.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      pv.userData.part = part; g.add(pv);
    });
    const hrv = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.15), K.perfMat('genVent', 2, 1));
    hrv.position.set(0, H / 2, -D / 2 - 0.0008); hrv.rotation.y = Math.PI; hrv.userData.part = part; g.add(hrv);
    // top labels
    K.decal(g, K.tex('warnSmallC'), 0.115, 0.040, fx(0.30), H + 0.0008, -0.18, { rx: -Math.PI / 2, part: part });
    K.decal(g, K.tex('labelStrip'), 0.090, 0.024, fx(0.62), H + 0.0008, -0.02, { rx: -Math.PI / 2, part: part });
    if (!lod) [[0.035, 0.085], [0.965, 0.085], [0.035, 0.915], [0.965, 0.915]].forEach(function (p) {
      K.cyl(g, 0.0070, 0.0070, 0.005, M.steelDark, fx(p[0]), fy(p[1]), FZ + 0.002, { rx: Math.PI / 2, seg: 12, part: part });
    });
    /* ---- v35 : operator LCD + buttons on the silver front, model decal,
       hex bolt ring, side fan guards + brackets ---- */
    operatorStrip(g, fx(0.105), fy(0.660), FZ, 0.076, part, 'genLcdEarly', { h: 0.026, buttons: 4 });
    if (!lod) [[0.012, 0.50], [0.988, 0.50]].forEach(function (p) {
      hexBolt(g, fx(p[0]), fy(p[1]), FZ + 0.001, 0.0052, 'z', part);
      hexBolt(g, fx(p[0]), fy(0.16), FZ + 0.001, 0.0052, 'z', part);
      hexBolt(g, fx(p[0]), fy(0.84), FZ + 0.001, 0.0052, 'z', part);
    });
    K.decal(g, K.dynText('AE PARAMOUNT \u00B7 13.56 MHz RF GENERATOR', { w: 640, h: 64, bg: '#1a1d20', color: '#e6eaed', size: 32, weight: '700', border: '#7d858c', borderW: 3 }), 0.19, 0.019, fx(0.50), H + 0.0008, 0.180, { rx: -Math.PI / 2, part: part });
    [-1, 1].forEach(function (sd) {
      fanGuard(g, sd * (W / 2 + 0.0012), H * 0.52, -0.070, 0.066, lod, part, { ry: sd > 0 ? Math.PI / 2 : -Math.PI / 2 });
      sideBracket(g, sd * W / 2, 0.012, 0, sd, part, { lod: lod, len: 0.38 });
    });
    return g;
  }
  function paramountEarlyPorts(mx, my, mz) {
    // rear connector area (RF / AC / water) so leads can exit from the back-right
    return {
      rf: [mx + 0.12, my + 0.06, mz - 0.275],
      w1: [mx - 0.12, my + 0.06, mz - 0.275],
      w2: [mx - 0.04, my + 0.06, mz - 0.275],
      pw: [mx - 0.20, my + 0.08, mz - 0.275],
      cc: [mx + 0.20, my + 0.12, mz - 0.275]
    };
  }

  /* =========================================================
     lead bundle helper : 5 parallel leads (RF coax, water OUT/IN,
     208 V harness, control cable) from per-lead stub to a trunk
     ========================================================= */
  function strandLeads(parent, part, lod, stubs, trunk, offsets) {
    if (lod) return;
    const mk = function (key, from) {
      const off = offsets[key];
      const pts = stubs[key].slice();
      for (let i = from; i < trunk.length; i++) pts.push([trunk[i][0] + (off ? off[0] : 0), trunk[i][1] + (off ? off[1] : 0), trunk[i][2]]);
      return pts;
    };
    const rfc = mk('rf', 0); K.tube(parent, rfc, 0.0155, M.cableBlack, { segLen: 0.05, radial: 12, part: part });
    const w1 = mk('w1', 2); K.tube(parent, w1, 0.0105, M.clearTube, { segLen: 0.05, radial: 10, part: part });
    ringsAt(parent, w1, 0.0112, 0.0030, M.teal, [0.22, 0.78], { part: part, seg: 14 });
    const w2 = mk('w2', 3); K.tube(parent, w2, 0.0105, M.clearTube, { segLen: 0.05, radial: 10, part: part });
    ringsAt(parent, w2, 0.0112, 0.0030, M.redCable, [0.22, 0.78], { part: part, seg: 14 });
    const pw = mk('pw', 2); K.tube(parent, pw, 0.0135, M.greySleeve, { segLen: 0.05, radial: 10, part: part });
    const cc = mk('cc', 4); K.tube(parent, cc, 0.0075, M.cableBlack, { segLen: 0.055, radial: 8, part: part });
    return true;
  }

  /* =========================================================
     1) 2300 Kiyo — simple smooth single-deck box RF cart + Apex 1513
     ========================================================= */
  function buildSimple(genRoot, ctx) {
    const lod = ctx.lod, CW = ctx.paint, out = ctx.out;
    const X0 = -0.66, X1 = -0.02, Z0 = 0.56, Z1 = 1.22;
    const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, W = X1 - X0, D = Z1 - Z0;
    const DECK_TOP = cartBase(genRoot, X0, X1, Z0, Z1, { lod: lod, paint: CW, deckY: 0.100, deckT: 0.018, inset: 0.068, insetZ: 0.080 });

    // single AE Apex 1513 (LVBP)
    const lvbp = new THREE.Group(); lvbp.name = 'GEN_LVBP'; genRoot.add(lvbp); out.genLvbp = lvbp;
    const MX = cx, MY = DECK_TOP, MZ = 0.800;
    const mod = apexModule(lod, 'lvbp'); mod.position.set(MX, MY, MZ); lvbp.add(mod);
    const P = apexPorts(MX, MY, MZ);
    const TR = [[cx + 0.16, 0.126, 1.168], [X1 + 0.040, 0.128, 1.135], [X1 + 0.046, 0.30, 1.06], [X1 + 0.036, 0.47, 0.85], [0.12, 0.46, 0.70], [0.18, 0.45, 0.56], [0.16, 0.44, 0.40]];
    strandLeads(lvbp, 'lvbp', lod, {
      rf: [P.rf, [P.rf[0], 0.128, 1.172], [TR[0][0], TR[0][1], TR[0][2]]],
      w1: [P.w1, [P.w1[0], 0.126, 1.196], [P.w1[0], 0.124, 1.186], [TR[0][0] + 0.02, TR[0][1] + 0.006, TR[0][2]]],
      w2: [P.w2, [P.w2[0], 0.126, 1.196], [P.w2[0], 0.124, 1.186], [P.w2[0] - 0.01, 0.122, 1.182], [TR[0][0] + 0.04, TR[0][1] - 0.006, TR[0][2]]],
      pw: [P.pw, [P.pw[0], 0.132, 1.200], [TR[0][0] - 0.02, TR[0][1] + 0.010, TR[0][2]]],
      cc: [P.cc, [P.cc[0], 0.118, 1.192], [P.cc[0], 0.110, 1.160], [TR[0][0] + 0.06, TR[0][1] - 0.012, TR[0][2]]]
    }, TR, { rf: [0, 0], w1: [0.014, 0.008], w2: [0.028, -0.004], pw: [-0.016, 0.012], cc: [0.042, -0.012] });

    const hvbp = new THREE.Group(); hvbp.name = 'GEN_HVBP'; genRoot.add(hvbp); out.genHvbp = hvbp;

    // cover : smooth rectangular single-deck sheet-metal box (no stair cutout)
    const cover = new THREE.Group(); cover.name = 'GENCover'; genRoot.add(cover); out.cover = cover;
    const Y0 = DECK_TOP, Y1 = 0.566, SH = Y1 - Y0, SHC = (Y0 + Y1) / 2, TH = 0.012;
    K.pbox(cover, TH, SH, D, CW, X0 + TH / 2, SHC, cz, { r: 0.005, b: 0.002, part: 'genCover', name: 'KiyoCoverL' });
    K.pbox(cover, TH, SH, D, CW, X1 - TH / 2, SHC, cz, { r: 0.005, b: 0.002, part: 'genCover', name: 'KiyoCoverR' });
    K.pbox(cover, W - 2 * TH, SH, TH, CW, cx, SHC, Z0 + TH / 2, { r: 0.005, b: 0.002, part: 'genCover' });
    K.pbox(cover, W - 2 * TH, SH, TH, CW, cx, SHC, Z1 - TH / 2, { r: 0.005, b: 0.002, part: 'genCover', name: 'KiyoCoverFront' });
    K.pbox(cover, W, TH, D, CW, cx, Y1 - TH / 2, cz, { r: 0.010, b: 0.004, part: 'genCover', name: 'KiyoCoverLid' });
    const FZ = Z1;
    // front centre U handle (single)
    K.handle(cover, [cx, 0.245, FZ], [cx, 0.445, FZ], [0, 0, 1], 0.060, 0.012, M.steel);
    // v35 : two framed louvered intake grilles flanking the handle (dark well + slats + wire mesh)
    [-0.185, 0.185].forEach(function (dx) {
      intakeGrille(cover, cx + dx, 0.345, FZ, 0.132, 0.235, { frameMat: M.greyPanel, slats: lod ? 0 : 8, bolts: !lod, fw: 0.010, part: 'genCover' });
    });
    // lid vent band (perforated sheet, framed) + seam + raised rear step lid
    const lv = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.15), K.perfMat('genPerfHoles', 1.5, 0.64));
    lv.rotation.x = -Math.PI / 2; lv.position.set(cx, Y1 + 0.0012, cz - 0.06); lv.userData.part = 'genCover'; lv.castShadow = false; cover.add(lv);
    K.b(cover, 0.36, 0.004, 0.15, M.innerDark, cx, Y1 - 0.001, cz - 0.06, { cast: false, part: 'genCover' });
    K.pbox(cover, W - 0.02, 0.012, 0.24, CW, cx, Y1 + 0.006, Z0 + 0.135, { r: 0.006, b: 0.003, part: 'genCover', name: 'KiyoTopStep' });
    seamZ(cover, W - 0.03, 0.004, cx, Y1 - 0.030, FZ + 0.001, 'genCover');
    // labels + hex bolt ring (front perimeter, lid step, side walls)
    K.decal(cover, K.tex('lamKiyo'), 0.14, 0.031, cx + 0.18, 0.165, FZ + 0.001, { part: 'genCover' });
    K.decal(cover, K.tex('labelStrip'), 0.10, 0.026, cx - 0.18, 0.165, FZ + 0.001, { part: 'genCover' });
    K.decal(cover, K.tex('warnSmallC'), 0.10, 0.034, cx - 0.19, 0.488, FZ + 0.001, { part: 'genCover' });
    K.decal(cover, K.dynText('GEN COVER \u00B7 2300 KIYO', { w: 640, h: 72, bg: '#22262a', color: '#eef1f4', size: 38, weight: '800', border: '#8b939b', borderW: 4 }), 0.19, 0.022, cx + 0.17, 0.490, FZ + 0.001, { part: 'genCover' });
    if (!lod) {
      for (let i = 0; i < 6; i++) {
        const bx = cx - 0.27 + i * 0.108;
        hexBolt(cover, bx, 0.132, FZ + 0.002, 0.0050, 'z', 'genCover');
        hexBolt(cover, bx, 0.544, FZ + 0.002, 0.0050, 'z', 'genCover');
        hexBolt(cover, bx, Y1 + 0.013, Z0 + 0.135 + 0.09, 0.0048, 'y', 'genCover');
      }
      [0.132, 0.544].forEach(function (by) {
        hexBolt(cover, X0 + 0.010, by, FZ + 0.002, 0.0050, 'z', 'genCover');
        hexBolt(cover, X1 - 0.010, by, FZ + 0.002, 0.0050, 'z', 'genCover');
      });
      // side-wall hex bolt perimeter (left / right faces) + perforated band
      [0.14, 0.50].forEach(function (by) {
        [Z0 + 0.06, Z1 - 0.06, cz - 0.12, cz + 0.12].forEach(function (bz) {
          hexBolt(cover, X0 - 0.001, by, bz, 0.0048, '-x', 'genCover');
          hexBolt(cover, X1 + 0.001, by, bz, 0.0048, 'x', 'genCover');
        });
      });
    }
    // perforated side bands (dark backing + white perf sheet) + side labels
    [-1, 1].forEach(function (sd) {
      const fx0 = sd < 0 ? X0 - 0.0012 : X1 + 0.0012;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.13), K.perfMat('genPerfHoles', 1.08, 0.55));
      m.position.set(fx0, 0.315, cz + 0.10); m.rotation.y = sd > 0 ? Math.PI / 2 : -Math.PI / 2; m.userData.part = 'genCover'; m.castShadow = false; cover.add(m);
      K.b(cover, 0.004, 0.13, 0.26, M.innerDark, fx0 - sd * 0.0015, 0.315, cz + 0.10, { cast: false, part: 'genCover' });
      K.decal(cover, K.tex('warnSmallC'), 0.095, 0.032, fx0 + sd * 0.001, 0.215, cz - 0.12, { ry: sd > 0 ? Math.PI / 2 : -Math.PI / 2, part: 'genCover' });
    });
    // rear cable grommet + corrugated feed cable (rear-left)
    K.cyl(cover, 0.024, 0.026, 0.020, M.black, X0 + 0.12, 0.175, Z0 + 0.001, { rx: Math.PI / 2, seg: lod ? 10 : 16, part: 'genCover' });
    K.torus(cover, 0.024, 0.005, M.steelDark, X0 + 0.12, 0.175, Z0 - 0.001, { seg: lod ? 12 : 18, tub: 5, part: 'genCover', cast: false });
    // small front latch
    K.pbox(cover, 0.046, 0.026, 0.014, M.steelDark, cx, 0.130, FZ + 0.008, { r: 0.004, b: 0.002, part: 'genCover' });

    out.genCallout = { p: [cx, 0.36, 1.235], t: 'GEN Cover (2300 단층 RF 카트)', s: '매끈한 직사각 판금 박스 · 캐스터 ×4 · 손잡이 1 · Apex 1513 ×1' };
    out.genFocusHint = 'simple';
  }

  /* =========================================================
     2) Versys Kiyo45 — twin vertical AC/power boxes + small low wheeled RF cart
     ========================================================= */
  function sidePod(parent, opts) {
    const cx = opts.cx, cz = opts.cz, w = opts.w, d = opts.d, y0 = opts.y0, y1 = opts.y1;
    const paint = opts.paint, lod = opts.lod;
    const h = y1 - y0, FZ = cz + d / 2;
    const CW = paint;
    K.pbox(parent, w - 0.02, 0.05, d - 0.02, M.steelDark, cx, 0.025, cz, { r: 0.008, b: 0.003, part: 'genCover' });
    K.pbox(parent, w, h - 0.06, d, CW, cx, (0.05 + y1) / 2, cz, { r: 0.014, b: 0.006, part: 'genCover', name: 'SideAcPod' });
    K.pbox(parent, w + 0.012, 0.022, d + 0.012, CW, cx, y1 + 0.008, cz, { r: 0.008, b: 0.004, part: 'genCover' });
    // top vent grille
    const tv = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, d - 0.14), K.perfMat('genVent', 1, 2));
    tv.rotation.x = -Math.PI / 2; tv.position.set(cx, y1 + 0.0198, cz); tv.userData.part = 'genCover'; tv.castShadow = false; parent.add(tv);
    // front open breaker / contactor bay
    const bx = cx, bw = w - 0.05, bh = h * 0.50, by = y0 + 0.115 + bh / 2, bz = FZ + 0.001;
    K.b(parent, bw, bh, 0.004, M.innerDark, bx, by, bz - 0.004, { cast: false, part: 'genCover' });
    K.pbox(parent, bw + 0.03, 0.016, 0.014, M.greyPanel, bx, by + bh / 2 + 0.008, bz + 0.005, { r: 0.004, b: 0.002, part: 'genCover' });
    K.pbox(parent, bw + 0.03, 0.016, 0.014, M.greyPanel, bx, by - bh / 2 - 0.008, bz + 0.005, { r: 0.004, b: 0.002, part: 'genCover' });
    [-1, 1].forEach(function (s) { K.pbox(parent, 0.014, bh + 0.030, 0.014, M.greyPanel, bx + s * (bw / 2 + 0.008), by, bz + 0.005, { r: 0.004, b: 0.002, part: 'genCover' }); });
    // DIN rail + breakers row
    K.pbox(parent, bw - 0.02, 0.012, 0.012, M.steel, bx, by + bh * 0.24, bz + 0.008, { r: 0.003, b: 0.002, part: 'genCover', cast: false });
    const nb = opts.variant === 'right' ? 3 : 4;
    for (let i = 0; i < nb; i++) {
      const bxx = bx - bw * 0.34 + i * (bw * 0.68 / Math.max(1, nb - 1));
      K.pbox(parent, 0.036, 0.072, 0.030, M.steelDark, bxx, by + bh * 0.24 + 0.012, bz + 0.018, { r: 0.004, b: 0.002, part: 'genCover' });
      K.pbox(parent, 0.014, 0.030, 0.018, M.navy, bxx, by + bh * 0.24 + 0.026, bz + 0.036, { r: 0.003, b: 0.002, part: 'genCover', rx: 0.25 });
    }
    // contactor block(s) + terminal strip + wires
    K.pbox(parent, bw * 0.74, 0.070, 0.036, M.dark, bx, by - bh * 0.14, bz + 0.020, { r: 0.006, b: 0.003, part: 'genCover' });
    K.pbox(parent, bw * 0.62, 0.026, 0.026, M.dark, bx, by - bh * 0.14, bz + 0.044, { r: 0.005, b: 0.002, part: 'genCover' });
    if (!lod) {
      K.pbox(parent, bw * 0.82, 0.030, 0.022, M.aluDark, bx, by - bh * 0.37, bz + 0.012, { r: 0.004, b: 0.002, part: 'genCover' });
      [[-0.020, M.redCable], [0.000, M.rubber], [0.020, M.yellow]].forEach(function (wdef) {
        const wxx = bx + wdef[0];
        K.tube(parent, [[wxx, by - bh * 0.31, bz + 0.026], [wxx + 0.004, by - bh * 0.41, bz + 0.022], [wxx + 0.012, by - bh * 0.49, bz + 0.014]], 0.0055, wdef[1], { segLen: 0.04, radial: 8, part: 'genCover' });
      });
    }
    // label plate + warning sticker + Lam logo
    K.decal(parent, K.dynText(opts.label, { w: 512, h: 112, bg: '#23282d', color: '#f1f4f6', size: 58, weight: '800', border: '#8b939b', borderW: 6 }), bw * 0.82, 0.048, bx, y1 - 0.078, bz + 0.002, { part: 'genCover' });
    K.decal(parent, K.tex('warnSmallC'), 0.095, 0.034, bx, y0 + 0.072, bz + 0.002, { part: 'genCover' });
    K.decal(parent, K.tex('lamKiyo'), 0.105, 0.024, bx, y0 + 0.036, bz + 0.002, { part: 'genCover' });
    // outer-side vent panel (v35: framed perforated band + hex bolts + service label + grommet)
    const sv = new THREE.Mesh(new THREE.PlaneGeometry(d * 0.56, h * 0.42), K.perfMat('genPerfHoles', 1.4, 1.0));
    const sd = opts.side;
    const sx = cx + sd * (w / 2 + 0.0008);
    sv.position.set(sx, y0 + h * 0.55, cz); sv.rotation.y = sd > 0 ? Math.PI / 2 : -Math.PI / 2;
    sv.userData.part = 'genCover'; parent.add(sv);
    K.b(parent, 0.004, h * 0.42, d * 0.56, M.innerDark, sx - sd * 0.0015, y0 + h * 0.55, cz, { cast: false, part: 'genCover' });
    if (!lod) {
      [y1 - 0.015, y0 + 0.045].forEach(function (by) {
        [cx - w * 0.30, cx, cx + w * 0.30].forEach(function (bx) { hexBolt(parent, bx, by, FZ + 0.002, 0.0050, 'z', 'genCover'); });
      });
      [cx - w * 0.30, cx + w * 0.30].forEach(function (bx) {
        hexBolt(parent, bx, y0 + h * 0.44, FZ + 0.002, 0.0050, 'z', 'genCover');
        hexBolt(parent, bx, y0 + h * 0.42, FZ + 0.002, 0.0050, 'z', 'genCover');
      });
      [cz - d * 0.30, cz + d * 0.30].forEach(function (bz) {
        [0.09, y1 - 0.06].forEach(function (by) {
          hexBolt(parent, sx + sd * 0.001, by, bz, 0.0046, sd > 0 ? 'x' : '-x', 'genCover');
        });
      });
    }
    // side-label + cable grommet on the outer wall
    K.decal(parent, K.dynText(opts.label + ' \u00B7 208 V', { w: 512, h: 96, bg: '#22262a', color: '#eef1f4', size: 48, weight: '800', border: '#8b939b', borderW: 4 }), 0.14, 0.026, sx + sd * 0.002, y0 + 0.10, cz - d * 0.24, { ry: sd > 0 ? Math.PI / 2 : -Math.PI / 2, part: 'genCover' });
    K.cyl(parent, 0.022, 0.024, 0.020, M.black, sx + sd * 0.004, y0 + 0.115, cz + d * 0.26, { rz: Math.PI / 2, seg: lod ? 10 : 16, part: 'genCover' });
    K.torus(parent, 0.022, 0.005, M.steelDark, sx + sd * 0.010, y0 + 0.115, cz + d * 0.26, { ry: Math.PI / 2, seg: lod ? 12 : 18, tub: 5, part: 'genCover', cast: false });
  }

  function buildSidepods(genRoot, ctx) {
    const lod = ctx.lod, CW = ctx.paint, out = ctx.out;
    // twin vertical AC / power distribution boxes (always visible)
    sidePod(genRoot, { cx: -0.68, cz: 0.92, w: 0.20, d: 0.58, y0: 0, y1: 0.74, paint: CW, lod: lod, label: 'AC DIST', variant: 'left', side: -1 });
    sidePod(genRoot, { cx: 0.27, cz: 0.92, w: 0.20, d: 0.58, y0: 0, y1: 0.74, paint: CW, lod: lod, label: 'POWER', variant: 'right', side: 1 });

    // small low wheeled RF cart between them
    const X0 = -0.50, X1 = 0.10, Z0 = 0.56, Z1 = 1.28;   // gap between pods is x -0.58..0.17
    const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, W = X1 - X0, D = Z1 - Z0;
    const DECK_TOP = cartBase(genRoot, X0, X1, Z0, Z1, { lod: lod, paint: CW, deckY: 0.100, deckT: 0.018, inset: 0.062, insetZ: 0.075 });

    const lvbp = new THREE.Group(); lvbp.name = 'GEN_LVBP'; genRoot.add(lvbp); out.genLvbp = lvbp;
    const MX = cx, MY = DECK_TOP, MZ = 0.884;
    const mod = apexModule(lod, 'lvbp'); mod.position.set(MX, MY, MZ); lvbp.add(mod);
    const P = apexPorts(MX, MY, MZ);
    const TR = [[cx + 0.15, 0.126, 1.236], [X1 + 0.034, 0.130, 1.20], [X1 + 0.042, 0.30, 1.10], [X1 + 0.038, 0.47, 0.88], [X1 + 0.030, 0.49, 0.72], [0.20, 0.46, 0.58], [0.16, 0.44, 0.40]];
    strandLeads(lvbp, 'lvbp', lod, {
      rf: [P.rf, [P.rf[0], 0.128, 1.240], [TR[0][0], TR[0][1], TR[0][2]]],
      w1: [P.w1, [P.w1[0], 0.126, 1.262], [P.w1[0], 0.124, 1.252], [TR[0][0] + 0.02, TR[0][1] + 0.006, TR[0][2]]],
      w2: [P.w2, [P.w2[0], 0.126, 1.262], [P.w2[0], 0.124, 1.252], [P.w2[0] - 0.01, 0.122, 1.248], [TR[0][0] + 0.04, TR[0][1] - 0.006, TR[0][2]]],
      pw: [P.pw, [P.pw[0], 0.132, 1.268], [TR[0][0] - 0.02, TR[0][1] + 0.010, TR[0][2]]],
      cc: [P.cc, [P.cc[0], 0.118, 1.258], [P.cc[0], 0.110, 1.230], [TR[0][0] + 0.06, TR[0][1] - 0.012, TR[0][2]]]
    }, TR, { rf: [0, 0], w1: [0.014, 0.008], w2: [0.028, -0.004], pw: [-0.016, 0.012], cc: [0.042, -0.012] });

    const hvbp = new THREE.Group(); hvbp.name = 'GEN_HVBP'; genRoot.add(hvbp); out.genHvbp = hvbp;

    // low single-deck cover with front perforated grille
    const cover = new THREE.Group(); cover.name = 'GENCover'; genRoot.add(cover); out.cover = cover;
    const Y0 = DECK_TOP, Y1 = 0.452, SH = Y1 - Y0, SHC = (Y0 + Y1) / 2, TH = 0.012;
    const FZ = Z1;
    K.pbox(cover, TH, SH, D, CW, X0 + TH / 2, SHC, cz, { r: 0.005, b: 0.002, part: 'genCover', name: 'K45CoverL' });
    K.pbox(cover, TH, SH, D, CW, X1 - TH / 2, SHC, cz, { r: 0.005, b: 0.002, part: 'genCover', name: 'K45CoverR' });
    K.pbox(cover, W - 2 * TH, SH, TH, CW, cx, SHC, Z0 + TH / 2, { r: 0.005, b: 0.002, part: 'genCover' });
    K.pbox(cover, W - 2 * TH, SH, TH, CW, cx, SHC, FZ - TH / 2, { r: 0.005, b: 0.002, part: 'genCover', name: 'K45CoverFront' });
    K.pbox(cover, W, TH, D, CW, cx, Y1 - TH / 2, cz, { r: 0.008, b: 0.003, part: 'genCover', name: 'K45CoverLid' });
    // front perforated grille (v35: framed white perforated band + louver intake above)
    const GW = 0.42, GH = 0.185, GY = 0.262;
    perfBand(cover, cx, GY, FZ, GW, GH, 'genCover', { frame: true, frameMat: M.greyPanel, fw: 0.010 });
    intakeGrille(cover, cx, 0.378, FZ, GW, 0.055, { frameMat: M.greyPanel, slats: lod ? 0 : 3, fw: 0.008, part: 'genCover' });
    // lid top handle + seam + raised rear step lid + latch
    K.handle(cover, [cx - 0.07, Y1, cz], [cx + 0.07, Y1, cz], [0, 1, 0], 0.045, 0.010, M.steel);
    K.pbox(cover, W - 0.02, 0.012, 0.18, CW, cx, Y1 + 0.006, Z0 + 0.105, { r: 0.006, b: 0.003, part: 'genCover', name: 'K45TopStep' });
    seamZ(cover, W - 0.03, 0.004, cx, Y1 - 0.026, FZ + 0.001, 'genCover');
    K.pbox(cover, 0.046, 0.024, 0.014, M.steelDark, cx, 0.128, FZ + 0.008, { r: 0.004, b: 0.002, part: 'genCover' });
    K.decal(cover, K.tex('lamKiyo'), 0.13, 0.029, cx - 0.16, 0.142, FZ + 0.001, { part: 'genCover' });
    K.decal(cover, K.tex('labelStrip'), 0.09, 0.024, cx + 0.17, 0.142, FZ + 0.001, { part: 'genCover' });
    K.decal(cover, K.tex('warnSmallC'), 0.095, 0.032, cx - 0.165, 0.425, FZ + 0.001, { part: 'genCover' });
    K.decal(cover, K.dynText('KIYO45 RF CART', { w: 512, h: 72, bg: '#22262a', color: '#eef1f4', size: 40, weight: '800', border: '#8b939b', borderW: 4 }), 0.15, 0.022, cx + 0.165, 0.425, FZ + 0.001, { part: 'genCover' });
    if (!lod) {
      [0.140, 0.425].forEach(function (by) {
        [cx - 0.262, cx - 0.215, cx + 0.215, cx + 0.262].forEach(function (bx) {
          hexBolt(cover, bx, by, FZ + 0.002, 0.0046, 'z', 'genCover');
        });
      });
      [Z0 + 0.06, Z1 - 0.06].forEach(function (bz) {
        hexBolt(cover, X0 - 0.001, 0.16, bz, 0.0044, '-x', 'genCover');
        hexBolt(cover, X1 + 0.001, 0.16, bz, 0.0044, 'x', 'genCover');
        hexBolt(cover, X0 - 0.001, 0.42, bz, 0.0044, '-x', 'genCover');
        hexBolt(cover, X1 + 0.001, 0.42, bz, 0.0044, 'x', 'genCover');
      });
    }
    // rear cable grommet
    K.cyl(cover, 0.020, 0.022, 0.018, M.black, cx - 0.20, 0.175, Z0 + 0.001, { rx: Math.PI / 2, seg: lod ? 10 : 16, part: 'genCover' });
    out.genCallout = { p: [cx, 0.36, 1.290], t: 'GEN Cover (Kiyo45 좌·우 AC 타워 + 소형 RF 카트)', s: '수직 배전/AC 박스 ×2 · 소형 바퀴 카트 · Apex 1513' };
    out.genFocusHint = 'sidepods';
  }

  /* =========================================================
     3) Kiyo C / CX — sloped-front white caster cart + vertical control rack
     ========================================================= */
  function buildSloped(genRoot, ctx) {
    const lod = ctx.lod, CW = ctx.paint, out = ctx.out;
    const X0 = -0.66, X1 = -0.02, Z0 = 0.56, Z1 = 1.26;
    const cx = (X0 + X1) / 2, W = X1 - X0;
    const DECK_TOP = cartBase(genRoot, X0, X1, Z0, Z1, { lod: lod, paint: CW, deckY: 0.100, deckT: 0.018, inset: 0.075, insetZ: 0.085 });

    // interior : Apex 1513 (LVBP) / early Paramount (HVBP)
    const lvbp = new THREE.Group(); lvbp.name = 'GEN_LVBP'; genRoot.add(lvbp); out.genLvbp = lvbp;
    const HVBPg = new THREE.Group(); HVBPg.name = 'GEN_HVBP'; genRoot.add(HVBPg); out.genHvbp = HVBPg;
    const MX = cx, MY = DECK_TOP, MZ = 0.780;
    const modA = apexModule(lod, 'lvbp'); modA.position.set(MX, MY, MZ); lvbp.add(modA);
    const PA = apexPorts(MX, MY, MZ);
    const TR = [[cx + 0.15, 0.126, 1.070], [X1 + 0.036, 0.128, 1.03], [X1 + 0.042, 0.30, 0.95], [X1 + 0.034, 0.47, 0.82], [0.14, 0.46, 0.68], [0.18, 0.45, 0.56], [0.16, 0.44, 0.40]];
    strandLeads(lvbp, 'lvbp', lod, {
      rf: [PA.rf, [PA.rf[0], 0.128, 1.060], [TR[0][0], TR[0][1], TR[0][2]]],
      w1: [PA.w1, [PA.w1[0], 0.126, 1.052], [PA.w1[0], 0.124, 1.044], [TR[0][0] + 0.02, TR[0][1] + 0.006, TR[0][2]]],
      w2: [PA.w2, [PA.w2[0], 0.126, 1.052], [PA.w2[0], 0.124, 1.044], [PA.w2[0] - 0.01, 0.122, 1.040], [TR[0][0] + 0.04, TR[0][1] - 0.006, TR[0][2]]],
      pw: [PA.pw, [PA.pw[0], 0.132, 1.050], [TR[0][0] - 0.02, TR[0][1] + 0.010, TR[0][2]]],
      cc: [PA.cc, [PA.cc[0], 0.118, 1.046], [PA.cc[0], 0.110, 1.020], [TR[0][0] + 0.06, TR[0][1] - 0.012, TR[0][2]]]
    }, TR, { rf: [0, 0], w1: [0.014, 0.008], w2: [0.028, -0.004], pw: [-0.016, 0.012], cc: [0.042, -0.012] });

    const modB = paramountEarly(lod, 'hvbp'); modB.position.set(MX, MY, 0.790); HVBPg.add(modB);
    const PB = paramountEarlyPorts(MX, MY, 0.790);
    if (!lod) {
      // early Paramount has its connectors at the rear → route the leads around the right side
      K.tube(HVBPg, [PB.rf, [PB.rf[0] + 0.06, 0.16, 0.50], [X1 + 0.04, 0.20, 0.60], [X1 + 0.04, 0.36, 0.76], [0.20, 0.45, 0.60], [0.16, 0.44, 0.40]], 0.0155, M.cableBlack, { segLen: 0.05, radial: 12, part: 'hvbp' });
      K.tube(HVBPg, [PB.w1, [PB.w1[0], 0.15, 0.50], [X1 - 0.02, 0.18, 0.58], [X1 + 0.04, 0.33, 0.76], [0.22, 0.46, 0.62], [0.19, 0.44, 0.42]], 0.0105, M.clearTube, { segLen: 0.05, radial: 10, part: 'hvbp' });
      K.tube(HVBPg, [PB.w2, [PB.w2[0], 0.15, 0.50], [X1 - 0.04, 0.17, 0.58], [X1 + 0.05, 0.31, 0.78], [0.24, 0.47, 0.64], [0.21, 0.44, 0.43]], 0.0105, M.clearTube, { segLen: 0.05, radial: 10, part: 'hvbp' });
      K.tube(HVBPg, [PB.pw, [PB.pw[0], 0.14, 0.50], [X1 + 0.05, 0.28, 0.72], [0.14, 0.46, 0.60], [0.13, 0.44, 0.40]], 0.0135, M.greySleeve, { segLen: 0.05, radial: 10, part: 'hvbp' });
      K.tube(HVBPg, [PB.cc, [PB.cc[0], 0.18, 0.52], [X1 + 0.03, 0.34, 0.80], [0.24, 0.45, 0.62], [0.22, 0.44, 0.44]], 0.0075, M.cableBlack, { segLen: 0.055, radial: 8, part: 'hvbp' });
    }

    // cover : trapezoid sloped-front cart shell
    const cover = new THREE.Group(); cover.name = 'GENCover'; genRoot.add(cover); out.cover = cover;
    const TOPY = 0.566, SLZ = 1.04;
    const dy = TOPY - DECK_TOP, dz = Z1 - SLZ;
    const L = Math.sqrt(dy * dy + dz * dz);
    const ang = -Math.atan2(dz, dy);
    const fcy = (DECK_TOP + TOPY) / 2, fcz = (Z1 + SLZ) / 2;
    const SH = TOPY - DECK_TOP, SHC = (DECK_TOP + TOPY) / 2, TH = 0.012;
    const prof = [[Z0, DECK_TOP], [Z1, DECK_TOP], [SLZ, TOPY], [Z0, TOPY]];
    plateYZ(cover, prof, TH, CW, X0 + TH / 2, { part: 'genCover', b: 0.002 });
    plateYZ(cover, prof, TH, CW, X1 - TH / 2, { part: 'genCover', b: 0.002 });
    K.pbox(cover, W - 2 * TH, SH, TH, CW, cx, SHC, Z0 + TH / 2, { r: 0.004, b: 0.002, part: 'genCover' });
    K.pbox(cover, W - 2 * TH, L, TH, CW, cx, fcy, fcz, { r: 0.006, b: 0.002, rx: ang, part: 'genCover', name: 'GcSlopedFace' });
    K.pbox(cover, W, TH, SLZ - Z0, CW, cx, TOPY - TH / 2, (Z0 + SLZ) / 2, { r: 0.008, b: 0.003, part: 'genCover', name: 'GcTopLid' });
    // slope face details : framed perforated band + label + seam (v35)
    const nY = Math.sin(-ang), nZ = Math.cos(ang);   // outward normal of the sloped face (0, 0.434, 0.901)
    const slY = fcy + nY * 0.0075, slZ = fcz + nZ * 0.0075;
    function onSlope(ux, uy, off) {
      // local slope frame : ux along +X, uy along up-slope, off along the outward normal
      const tx = 0, ty = Math.cos(ang), tz = -Math.sin(ang);
      return [cx + ux, fcy + ty * uy + nY * off, fcz + tz * uy + nZ * off];
    }
    (function () {
      const gw = 0.30, gh = 0.225;
      const p = onSlope(0, 0.055, 0.002);
      const back = K.b(cover, gw, gh, 0.003, M.innerDark, p[0], p[1] - nY * 0.002, p[2] - nZ * 0.002, { rx: ang, cast: false, part: 'genCover' });
      const gv = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), K.perfMat('genPerfHoles', 1.25, 0.95));
      gv.position.set(p[0], p[1], p[2]); gv.rotation.x = ang; gv.userData.part = 'genCover'; gv.castShadow = false; cover.add(gv);
      // frame strips around the sloped perf band
      [[0, gh / 2 + 0.006, gw + 0.024, 0.011], [0, -gh / 2 - 0.006, gw + 0.024, 0.011]].forEach(function (s) {
        const q = onSlope(0, 0.055 + s[1], 0.006);
        K.pbox(cover, s[2], s[3], 0.012, M.greyPanel, q[0], q[1], q[2], { rx: ang, r: 0.004, b: 0.0015, part: 'genCover' });
      });
      [-gw / 2 - 0.006, gw / 2 + 0.006].forEach(function (ux) {
        const q = onSlope(ux, 0.055, 0.006);
        K.pbox(cover, 0.011, gh, 0.012, M.greyPanel, q[0], q[1], q[2], { rx: ang, r: 0.004, b: 0.0015, part: 'genCover' });
      });
      if (!lod) {
        [[-gw / 2 - 0.020, gh / 2 + 0.020], [gw / 2 + 0.020, gh / 2 + 0.020], [-gw / 2 - 0.020, -gh / 2 - 0.020], [gw / 2 + 0.020, -gh / 2 - 0.020]].forEach(function (c) {
          const q = onSlope(c[0], 0.055 + c[1], 0.008);
          const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.004, 6), M.hexStainless);
          hexMats(); m.position.set(q[0], q[1], q[2]); m.rotation.x = Math.PI / 2 + ang; m.castShadow = false; m.userData.part = 'genCover'; cover.add(m);
        });
      }
    })();
    const lb = K.decal(cover, K.tex('lamKiyo'), 0.16, 0.035, cx - 0.06, slY - 0.130, slZ - 0.028, { part: 'genCover' });
    lb.rotation.x = ang;
    const ls = K.decal(cover, K.tex('warnSmallC'), 0.11, 0.037, cx + 0.135, slY - 0.130, slZ - 0.030, { part: 'genCover' });
    ls.rotation.x = ang;
    const ls2 = K.decal(cover, K.dynText('KIYO C \u00B7 GEN CART', { w: 512, h: 64, bg: '#22262a', color: '#eef1f4', size: 38, weight: '800', border: '#8b939b', borderW: 4 }), 0.16, 0.021, cx - 0.05, slY - 0.185, slZ - 0.050, { part: 'genCover' });
    ls2.rotation.x = ang;
    // small front latch + side seam + hex bolt ring around the trapezoid side walls
    K.pbox(cover, 0.050, 0.026, 0.014, M.steelDark, cx, 0.128, 1.262, { r: 0.004, b: 0.002, part: 'genCover' });
    if (!lod) {
      [X0, X1].forEach(function (bx) {
        const ax = bx < cx ? '-x' : 'x';
        [[0.15, 0.60], [0.15, 0.90], [0.15, 1.20], [0.50, 0.60], [0.50, 0.92], [0.50, 1.20], [0.30, 0.60], [0.30, 0.90], [0.30, 1.20]].forEach(function (p) {
          hexBolt(cover, bx + (bx < cx ? -0.001 : 0.001), p[0], p[1], 0.0046, ax, 'genCover');
        });
      });
      [[cx - 0.28, 0.62], [cx + 0.28, 0.62], [cx - 0.28, 0.90], [cx + 0.28, 0.90], [cx - 0.28, 1.01], [cx + 0.28, 1.01]].forEach(function (b) {
        hexBolt(cover, b[0], TOPY + 0.001, b[1], 0.0048, 'y', 'genCover');
      });
    }
    // left-side cable grommet + feed cable
    K.cyl(cover, 0.022, 0.024, 0.020, M.black, X0 - 0.004, 0.22, 0.98, { rz: Math.PI / 2, seg: lod ? 10 : 16, part: 'genCover' });
    K.torus(cover, 0.022, 0.005, M.steelDark, X0 - 0.010, 0.22, 0.98, { ry: Math.PI / 2, seg: lod ? 12 : 18, tub: 5, part: 'genCover', cast: false });

    // ---- separate thin vertical control rack (XPV559 style) on the right ----
    const rk = new THREE.Group(); rk.name = 'ControlRack'; genRoot.add(rk);
    const RX = 0.37, RW = 0.14, RD = 0.18, RZ = 0.68, RY0 = 0.02, RY1 = 0.92;
    K.pbox(rk, RW, RY1 - RY0, RD, CW, RX, (RY0 + RY1) / 2, RZ, { r: 0.012, b: 0.005, part: 'cb', name: 'Xpv559Rack' });
    K.pbox(rk, RW + 0.012, 0.022, RD + 0.012, CW, RX, RY1 + 0.006, RZ, { r: 0.007, b: 0.003, part: 'cb' });
    K.pbox(rk, RW - 0.02, 0.04, RD - 0.02, M.steelDark, RX, 0.02, RZ, { r: 0.006, b: 0.002, part: 'cb' });
    const RF = RZ + RD / 2;
    // vertical perforated panel
    const vp = new THREE.Mesh(new THREE.PlaneGeometry(RW - 0.045, 0.60), K.perfMat('ventDense', 1, 1));
    vp.position.set(RX + 0.016, 0.44, RF + 0.0018); vp.userData.part = 'cb'; vp.castShadow = false; rk.add(vp);
    // left edge status LED / breaker column
    [M.ledGreen, M.ledOff, M.ledAmber, M.ledOff, M.ledGreen, M.ledOff, M.ledOff].forEach(function (mn, i) {
      const ly = 0.735 - i * 0.088;
      K.pbox(rk, 0.022, 0.036, 0.014, M.dark, RX - 0.048, ly, RF + 0.008, { r: 0.004, b: 0.002, part: 'cb' });
      K.cyl(rk, 0.0058, 0.0058, 0.008, mn, RX - 0.048, ly + 0.004, RF + 0.016, { rx: Math.PI / 2, seg: 10, part: 'cb' });
    });
    // XPV559 plate + Lam mark
    K.decal(rk, K.dynText('XPV559', { w: 512, h: 128, bg: '#2b3035', color: '#eef1f4', size: 66, weight: '800', border: '#aeb4b9', borderW: 6 }), 0.105, 0.034, RX, 0.862, RF + 0.002, { part: 'cb' });
    K.decal(rk, K.tex('lamKiyo'), 0.10, 0.022, RX, 0.822, RF + 0.002, { part: 'cb' });
    K.decal(rk, K.tex('warnSmallC'), 0.10, 0.032, RX, 0.072, RF + 0.002, { part: 'cb' });
    K.decal(rk, K.dynText('CONTROL RACK', { w: 512, h: 64, bg: '#22262a', color: '#eef1f4', size: 36, weight: '800', border: '#8b939b', borderW: 4 }), 0.105, 0.014, RX, 0.788, RF + 0.002, { part: 'cb' });
    // top perf vent on the rack cap
    const rtv = new THREE.Mesh(new THREE.PlaneGeometry(RW - 0.03, RD - 0.04), K.perfMat('genPerfHoles', 0.45, 0.56));
    rtv.rotation.x = -Math.PI / 2; rtv.position.set(RX, RY1 + 0.018, RZ); rtv.userData.part = 'cb'; rtv.castShadow = false; rk.add(rtv);
    if (!lod) {
      [[RX - 0.05, 0.06], [RX + 0.05, 0.06], [RX - 0.05, 0.88], [RX + 0.05, 0.88]].forEach(function (b) {
        hexBolt(rk, b[0], b[1], RF + 0.001, 0.0046, 'z', 'cb');
      });
      [0.16, 0.44, 0.70].forEach(function (by) { hexBolt(rk, RX - 0.064, by, RF + 0.001, 0.0044, 'z', 'cb'); });
    }
    out.genCallout = { p: [cx + 0.05, 0.38, 1.275], t: 'GEN Cover (경사 카트 + 수직 제어 랙)', s: '사다리꼴 경사 전면 커버 · 캐스터 ×4 · XPV559 제어 랙' };
    out.genFocusHint = 'sloped';
  }

  /* =========================================================
     4) Kiyo F / FX — integrated white perforated lower chassis (853-038269-624)
     ========================================================= */
  function buildIntegrated(genRoot, ctx) {
    const lod = ctx.lod, CW = ctx.paint, out = ctx.out;
    const X0 = -0.78, X1 = 0.42, Z0 = 0.54, Z1 = 1.26;
    const W = X1 - X0, D = Z1 - Z0, CX = (X0 + X1) / 2, CZ = (Z0 + Z1) / 2;
    const DECK_TOP = cartBase(genRoot, X0, X1, Z0, Z1, { lod: lod, paint: CW, deckY: 0.100, deckT: 0.018, inset: 0.105, insetZ: 0.115, extraMid: true });
    const Y0 = DECK_TOP, Y1 = 0.540, SH = Y1 - Y0, SHC = (Y0 + Y1) / 2, TH = 0.018;

    /* ---- always-visible chassis frame (open when the cover panels are off) ---- */
    const fr = new THREE.Group(); fr.name = 'FxChassisFrame'; genRoot.add(fr);
    K.pbox(fr, TH, SH, D, CW, X0 + TH / 2, SHC, CZ, { r: 0.008, b: 0.003, part: 'genCover', name: 'FxSideL' });
    K.pbox(fr, TH, SH, D, CW, X1 - TH / 2, SHC, CZ, { r: 0.008, b: 0.003, part: 'genCover', name: 'FxSideR' });
    K.pbox(fr, W - 2 * TH, SH, 0.020, CW, CX, SHC, Z0 + 0.010, { r: 0.008, b: 0.003, part: 'genCover', name: 'FxBackWall' });
    K.b(fr, W - 2 * TH - 0.02, SH - 0.03, 0.004, M.innerDark, CX, SHC, Z0 + 0.022, { cast: false, part: 'genCover' });
    // top rim rails
    K.pbox(fr, W, 0.022, 0.030, CW, CX, Y1 + 0.011, Z1 - 0.015, { r: 0.006, b: 0.003, part: 'genCover' });
    K.pbox(fr, W, 0.022, 0.030, CW, CX, Y1 + 0.011, Z0 + 0.015, { r: 0.006, b: 0.003, part: 'genCover' });
    K.pbox(fr, 0.030, 0.022, D, CW, X0 + 0.015, Y1 + 0.011, CZ, { r: 0.006, b: 0.003, part: 'genCover' });
    K.pbox(fr, 0.030, 0.022, D, CW, X1 - 0.015, Y1 + 0.011, CZ, { r: 0.006, b: 0.003, part: 'genCover' });
    // front corner posts (visible with cover OFF)
    [[X0 + 0.020, Z1 - 0.020], [X1 - 0.020, Z1 - 0.020]].forEach(function (p) {
      K.pbox(fr, 0.030, SH, 0.030, CW, p[0], SHC, p[1], { r: 0.006, b: 0.003, part: 'genCover' });
    });
    // side perforated fields (outer side faces)
    const sl = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.28), K.perfMat('genPerfHoles', 1.75, 1.12));
    sl.rotation.y = -Math.PI / 2; sl.position.set(X0 - 0.0008, 0.32, CZ); sl.userData.part = 'genCover'; sl.castShadow = false; fr.add(sl);
    const sr = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.28), K.perfMat('genPerfHoles', 1.75, 1.12));
    sr.rotation.y = Math.PI / 2; sr.position.set(X1 + 0.0008, 0.32, CZ); sr.userData.part = 'genCover'; sr.castShadow = false; fr.add(sr);

    /* ---- interior : LVBP Apex 1513 / HVBP Paramount 3013 (left bay) ---- */
    const lvbp = new THREE.Group(); lvbp.name = 'GEN_LVBP'; genRoot.add(lvbp); out.genLvbp = lvbp;
    const hvbp = new THREE.Group(); hvbp.name = 'GEN_HVBP'; genRoot.add(hvbp); out.genHvbp = hvbp;
    const MX = -0.45;
    // Apex
    const modA = apexModule(lod, 'lvbp'); modA.position.set(MX, Y0, 0.86); lvbp.add(modA);
    const PA = apexPorts(MX, Y0, 0.86);
    if (!lod) {
      // tidy leads along the deck front strip → gap between the two bays → Bias Match chassis
      K.tube(lvbp, [PA.rf, [PA.rf[0], 0.126, 1.198], [-0.33, 0.121, 1.190], [-0.20, 0.121, 1.172], [-0.158, 0.130, 1.130], [-0.150, 0.170, 1.075], [-0.150, 0.230, 1.030], [-0.152, 0.270, 0.990]], 0.0155, M.cableBlack, { segLen: 0.05, radial: 12, part: 'lvbp' });
      const fw1 = [PA.w1, [PA.w1[0], 0.128, 1.198], [-0.50, 0.125, 1.204], [-0.33, 0.128, 1.198], [-0.20, 0.128, 1.180], [-0.168, 0.137, 1.135], [-0.160, 0.174, 1.080], [-0.160, 0.232, 1.035], [-0.162, 0.268, 0.995]];
      K.tube(lvbp, fw1, 0.0105, M.clearTube, { segLen: 0.05, radial: 10, part: 'lvbp' });
      ringsAt(lvbp, fw1, 0.0112, 0.003, M.teal, [0.35, 0.82], { part: 'lvbp', seg: 14 });
      const fw2 = [PA.w2, [PA.w2[0], 0.126, 1.202], [-0.21, 0.120, 1.192], [-0.185, 0.118, 1.170], [-0.146, 0.126, 1.128], [-0.140, 0.166, 1.075], [-0.140, 0.226, 1.030], [-0.142, 0.266, 0.992]];
      K.tube(lvbp, fw2, 0.0105, M.clearTube, { segLen: 0.05, radial: 10, part: 'lvbp' });
      ringsAt(lvbp, fw2, 0.0112, 0.003, M.redCable, [0.35, 0.82], { part: 'lvbp', seg: 14 });
      K.tube(lvbp, [PA.pw, [PA.pw[0], 0.140, 1.202], [-0.48, 0.138, 1.210], [-0.33, 0.138, 1.206], [-0.20, 0.138, 1.188], [-0.176, 0.145, 1.140], [-0.170, 0.180, 1.085], [-0.170, 0.236, 1.040], [-0.172, 0.266, 1.002]], 0.0135, M.greySleeve, { segLen: 0.05, radial: 10, part: 'lvbp' });
      K.tube(lvbp, [PA.cc, [PA.cc[0], 0.122, 1.196], [-0.19, 0.118, 1.168], [-0.132, 0.126, 1.125], [-0.128, 0.168, 1.072], [-0.128, 0.228, 1.028], [-0.130, 0.264, 0.990]], 0.0075, M.cableBlack, { segLen: 0.055, radial: 8, part: 'lvbp' });
    }
    // Paramount 3013
    const modB = paramountModule(lod, 'hvbp'); modB.position.set(MX, Y0, 0.87); hvbp.add(modB);
    const PB = paramountPorts(MX, Y0, 0.87);
    if (!lod) {
      // leads from the top connector deck → over the module top → gap between bays → Bias Match
      K.tube(hvbp, [PB.rf, [PB.rf[0], 0.465, 0.790], [-0.34, 0.472, 0.830], [-0.220, 0.468, 0.880], [-0.160, 0.440, 0.945], [-0.150, 0.390, 1.000], [-0.150, 0.300, 1.005], [-0.152, 0.260, 0.990]], 0.0155, M.cableBlack, { segLen: 0.05, radial: 12, part: 'hvbp' });
      const hw1 = [PB.w1, [PB.w1[0], 0.448, 0.790], [-0.300, 0.458, 0.850], [-0.230, 0.456, 0.905], [-0.170, 0.436, 0.960], [-0.160, 0.385, 1.005], [-0.160, 0.300, 1.010], [-0.162, 0.255, 0.995]];
      K.tube(hvbp, hw1, 0.0105, M.clearTube, { segLen: 0.05, radial: 10, part: 'hvbp' });
      ringsAt(hvbp, hw1, 0.0112, 0.003, M.teal, [0.3, 0.8], { part: 'hvbp', seg: 14 });
      const hw2 = [PB.w2, [PB.w2[0], 0.448, 0.800], [-0.230, 0.455, 0.870], [-0.176, 0.452, 0.930], [-0.140, 0.432, 0.975], [-0.140, 0.382, 1.010], [-0.140, 0.300, 1.012], [-0.142, 0.255, 0.992]];
      K.tube(hvbp, hw2, 0.0105, M.clearTube, { segLen: 0.05, radial: 10, part: 'hvbp' });
      ringsAt(hvbp, hw2, 0.0112, 0.003, M.redCable, [0.3, 0.8], { part: 'hvbp', seg: 14 });
      K.tube(hvbp, [PB.ac, [PB.ac[0], 0.478, 0.790], [-0.48, 0.484, 0.835], [-0.340, 0.478, 0.880], [-0.230, 0.470, 0.920], [-0.176, 0.440, 0.970], [-0.170, 0.385, 1.008], [-0.170, 0.300, 1.012], [-0.172, 0.265, 1.000]], 0.0135, M.greySleeve, { segLen: 0.05, radial: 10, part: 'hvbp' });
      K.tube(hvbp, [PB.cc, [PB.cc[0], 0.430, 0.905], [-0.50, 0.468, 0.880], [-0.36, 0.470, 0.855], [-0.23, 0.462, 0.860], [-0.160, 0.436, 0.920], [-0.130, 0.386, 0.985], [-0.128, 0.300, 1.002], [-0.130, 0.262, 0.988]], 0.0075, M.cableBlack, { segLen: 0.055, radial: 8, part: 'hvbp' });
    }

    /* ---- integrated Cathode / Bias Match chassis (right bay) ---- */
    const bm = new THREE.Group(); bm.name = 'FxBiasMatch'; genRoot.add(bm);
    const BX = 0.125, BW = 0.46, BH = 0.215, BD = 0.50, BY0 = Y0, BZ = 0.86, BF = BZ + BD / 2;
    K.pbox(bm, BW, BH, BD, M.alu, BX, BY0 + BH / 2, BZ, { r: 0.012, b: 0.005, part: 'biasMatch' });
    K.b(bm, BW - 0.06, BH - 0.075, 0.004, M.innerDark, BX, BY0 + BH / 2 - 0.008, BF + 0.0015, { cast: false, part: 'biasMatch' });
    [[0, BH / 2 - 0.004, BW + 0.02, 0.014], [0, -BH / 2 + 0.004, BW + 0.02, 0.014]].forEach(function (f) {
      K.pbox(bm, f[2], f[3], 0.010, M.steelDark, BX + f[0], BY0 + BH / 2 + f[1], BF + 0.004, { r: 0.004, b: 0.002, part: 'biasMatch' });
    });
    [-1, 1].forEach(function (s) { K.pbox(bm, 0.014, BH + 0.02, 0.010, M.steelDark, BX + s * (BW / 2 - 0.004), BY0 + BH / 2, BF + 0.004, { r: 0.004, b: 0.002, part: 'biasMatch' }); });
    [-0.115, 0.115].forEach(function (dx) {
      K.cyl(bm, 0.044, 0.044, 0.115, M.nickel, BX + dx, BY0 + BH * 0.47, BF + 0.012, { rx: Math.PI / 2, seg: lod ? 14 : 22, part: 'biasMatch' });
      K.cyl(bm, 0.046, 0.046, 0.030, M.ceramic, BX + dx, BY0 + BH * 0.47, BF + 0.032, { rx: Math.PI / 2, seg: lod ? 14 : 22, part: 'biasMatch' });
      K.cyl(bm, 0.012, 0.012, 0.050, M.redCable, BX + dx, BY0 + BH * 0.47, BF + 0.072, { rx: Math.PI / 2, seg: 12, part: 'biasMatch' });
    });
    if (!lod) {
      K.torus(bm, 0.050, 0.016, M.brass, BX, BY0 + BH * 0.47, BF + 0.030, { seg: 26, tub: 8, part: 'biasMatch' });
      K.pbox(bm, BW - 0.12, 0.018, 0.010, M.pcbGreen, BX, BY0 + BH - 0.030, BF + 0.012, { r: 0.003, b: 0.002, part: 'biasMatch' });
    }
    K.decal(bm, K.dynText('CATHODE / BIAS MATCH', { w: 1024, h: 96, bg: '#2b3035', color: '#e9edf0', size: 44, weight: '800', border: '#aeb4b9', borderW: 5 }), BW - 0.10, 0.030, BX, BY0 + BH - 0.018, BF + 0.001, { part: 'biasMatch' });
    /* ---- v35 interior : aluminium rack rails, rear wall fan guards, harness ties ---- */
    [Y0 + 0.012, Y0 + 0.225].forEach(function (ry) {
      K.pbox(genRoot, W - 0.06, 0.014, 0.020, M.alu, CX, ry, Z0 + 0.030, { r: 0.004, b: 0.0015, part: 'genCover', cast: false });
    });
    if (!lod) {
      fanGuard(genRoot, -0.45, 0.36, Z0 + 0.022, 0.090, true, 'genCover', {});
      fanGuard(genRoot, 0.12, 0.36, Z0 + 0.022, 0.090, true, 'genCover', {});
      [X0 + 0.06, CX, X1 - 0.06].forEach(function (rx) { hexBolt(genRoot, rx, 0.50, Z0 + 0.022, 0.0048, 'z', 'genCover'); });
    }

    /* ---- cover : outer perforated front panel + top lid ---- */
    const cover = new THREE.Group(); cover.name = 'GENCover'; genRoot.add(cover); out.cover = cover;
    const FZ = Z1 - TH / 2;
    K.pbox(cover, W, SH, TH, CW, CX, SHC, FZ, { r: 0.008, b: 0.003, part: 'genCover', name: 'FxFrontPanel' });
    const LID_Y = Y1 + 0.022;
    K.pbox(cover, W, TH, D, CW, CX, LID_Y + TH / 2, CZ, { r: 0.010, b: 0.004, part: 'genCover', name: 'FxTopLid' });
    function perfField(cx0, cy0, w, h) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), K.perfMat('genPerfHoles', +(w / 0.25).toFixed(2), +(h / 0.25).toFixed(2)));
      m.position.set(cx0, cy0, Z1 + 0.0012); m.userData.part = 'genCover'; m.castShadow = false; cover.add(m);
      return m;
    }
    perfField(CX, 0.488, 0.70, 0.050);
    perfField(CX, 0.158, 0.70, 0.050);
    perfField(0.335, 0.318, 0.105, 0.250);
    perfField(CX + 0.245, 0.318, 0.085, 0.250);
    // round cable cutout (dark well + ring + inner connector)
    K.cyl(cover, 0.082, 0.082, 0.006, M.deep, -0.06, 0.312, Z1 + 0.0015, { rx: Math.PI / 2, seg: 30, part: 'genCover', cast: false });
    K.torus(cover, 0.085, 0.006, M.steelDark, -0.06, 0.312, Z1 + 0.0035, { seg: 32, tub: 8, part: 'genCover', cast: false });
    if (!lod) {
      K.cyl(cover, 0.020, 0.020, 0.018, M.brass, -0.06, 0.312, Z1 + 0.002, { rx: Math.PI / 2, seg: 16, part: 'genCover' });
      K.b(cover, 0.07, 0.016, 0.004, M.pcbGreen, -0.06, 0.274, Z1 + 0.001, { cast: false, part: 'genCover' });
    }
    // left service / switch window (open recess with connector + wiring + PCB)
    (function () {
      const wx = -0.60, wy = 0.315, ww = 0.165, wh = 0.230;
      K.b(cover, ww, wh, 0.004, M.innerDark, wx, wy, Z1 + 0.0015, { cast: false, part: 'genCover' });
      K.pbox(cover, ww + 0.030, 0.014, 0.012, M.greyPanel, wx, wy + wh / 2 + 0.006, Z1 + 0.004, { r: 0.004, b: 0.002, part: 'genCover' });
      K.pbox(cover, ww + 0.030, 0.014, 0.012, M.greyPanel, wx, wy - wh / 2 - 0.006, Z1 + 0.004, { r: 0.004, b: 0.002, part: 'genCover' });
      [-1, 1].forEach(function (s) { K.pbox(cover, 0.014, wh + 0.024, 0.012, M.greyPanel, wx + s * (ww / 2 + 0.007), wy, Z1 + 0.004, { r: 0.004, b: 0.002, part: 'genCover' }); });
      if (!lod) {
        K.mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.070, 16), M.yellow, wx - 0.045, wy - 0.035, Z1 + 0.005, { parent: cover, seg: 16, rz: Math.PI / 2, part: 'genCover' });
        K.b(cover, 0.090, 0.045, 0.004, M.pcbGreen, wx + 0.020, wy + 0.055, Z1 + 0.005, { cast: false, part: 'genCover' });
        K.tube(cover, [[wx - 0.050, wy + 0.060, Z1 + 0.006], [wx + 0.010, wy + 0.075, Z1 + 0.006], [wx + 0.050, wy + 0.030, Z1 + 0.006], [wx + 0.040, wy - 0.040, Z1 + 0.006]], 0.007, M.redCable, { segLen: 0.04, radial: 8, part: 'genCover' });
        K.tube(cover, [[wx - 0.030, wy - 0.020, Z1 + 0.006], [wx + 0.020, wy - 0.030, Z1 + 0.006], [wx + 0.045, wy - 0.070, Z1 + 0.006]], 0.006, M.rubber, { segLen: 0.04, radial: 8, part: 'genCover' });
      }
    })();
    // v35 : framed louvered intake grille between the service window and the round cutout
    intakeGrille(cover, -0.330, 0.322, Z1, 0.240, 0.215, { frameMat: M.greyPanel, slats: lod ? 0 : 8, bolts: !lod, fw: 0.010, part: 'genCover' });
    // labels + Lam logo
    K.decal(cover, K.tex('lamKiyo'), 0.15, 0.035, 0.335, 0.105, Z1 + 0.001, { part: 'genCover' });
    K.decal(cover, K.tex('dangerLabelB'), 0.10, 0.045, -0.680, 0.115, Z1 + 0.001, { part: 'genCover' });
    K.decal(cover, K.tex('warnSmallC'), 0.105, 0.036, 0.335, 0.466, Z1 + 0.001, { part: 'genCover' });
    K.decal(cover, K.tex('labelStrip'), 0.09, 0.026, -0.66, 0.475, Z1 + 0.001, { part: 'genCover' });
    K.decal(cover, K.dynText('KIYO F \u00B7 853-038269-624', { w: 640, h: 66, bg: '#22262a', color: '#eef1f4', size: 38, weight: '800', border: '#8b939b', borderW: 4 }), 0.20, 0.021, -0.330, 0.180, Z1 + 0.001, { part: 'genCover' });
    if (!lod) {
      // hex bolt ring around the front panel perimeter + side walls
      for (let i = 0; i < 9; i++) {
        const bx = X0 + 0.07 + i * ((W - 0.14) / 8);
        hexBolt(cover, bx, 0.135, Z1 + 0.002, 0.0050, 'z', 'genCover');
        hexBolt(cover, bx, 0.525, Z1 + 0.002, 0.0050, 'z', 'genCover');
      }
      [0.20, 0.40].forEach(function (by) {
        hexBolt(cover, X0 + 0.015, by, Z1 + 0.002, 0.0050, 'z', 'genCover');
        hexBolt(cover, X1 - 0.015, by, Z1 + 0.002, 0.0050, 'z', 'genCover');
      });
      [0.16, 0.34, 0.50].forEach(function (by) {
        [Z0 + 0.07, CZ, Z1 - 0.07].forEach(function (bz) {
          hexBolt(cover, X0 - 0.001, by, bz, 0.0048, '-x', 'genCover');
          hexBolt(cover, X1 + 0.001, by, bz, 0.0048, 'x', 'genCover');
        });
      });
      // service window latch + hinges
      K.pbox(cover, 0.030, 0.042, 0.012, M.steelDark, -0.512, 0.315, Z1 + 0.010, { r: 0.004, b: 0.0015, part: 'genCover' });
      [0.235, 0.395].forEach(function (hy) {
        K.pbox(cover, 0.026, 0.052, 0.010, M.steel, -0.684, hy, Z1 + 0.006, { r: 0.004, b: 0.0015, part: 'genCover' });
      });
    }
    // top lid perforated field + lifting handles
    const tp = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.40), K.perfMat('genPerfHoles', 2.88, 1.6));
    tp.rotation.x = -Math.PI / 2; tp.position.set(CX, LID_Y + TH + 0.0012, CZ); tp.userData.part = 'genCover'; tp.castShadow = false; cover.add(tp);
    K.handle(cover, [X0 + 0.10, LID_Y + TH, CZ], [X0 + 0.22, LID_Y + TH, CZ], [0, 1, 0], 0.040, 0.011, M.steel);
    K.handle(cover, [X1 - 0.22, LID_Y + TH, CZ], [X1 - 0.10, LID_Y + TH, CZ], [0, 1, 0], 0.040, 0.011, M.steel);
    if (!lod) {
      [[X0 + 0.06, 0.13], [X1 - 0.06, 0.13], [X0 + 0.06, 0.52], [X1 - 0.06, 0.52], [CX - 0.3, 0.52], [CX + 0.3, 0.52]].forEach(function (b) {
        K.bolt(cover, b[0], b[1], Z1 + 0.001, 0.0060, { part: 'genCover' });
      });
    }
    out.genCallout = { p: [CX, 0.34, 1.275], t: 'GEN Cover (통합 타공 하부 섀시)', s: '853-038269-624 · 타공 통풍구 · 원형 컷아웃 · Paramount/Apex + Bias Match' };
    out.genFocusHint = 'integrated';
  }

  /* =========================================================
     5) Kiyo G · GX — floor-hugging full-width dark rack chassis,
        3 round cooling fans, CB11~CB15 L breaker panel, dual Bias Gen
     ========================================================= */
  function coolingFan(parent, x, y, z, R, lod, part) {
    // recessed dark well + back plate
    K.cyl(parent, R * 0.97, R * 0.97, 0.026, M.deep, x, y, z - 0.012, { rx: Math.PI / 2, seg: lod ? 18 : 30, part: part, cast: false });
    // fan blades (twisted radial boxes) + hub
    const fb = lod ? 5 : 7;
    for (let i = 0; i < fb; i++) {
      const a = (i / fb) * Math.PI * 2;
      const geo = new THREE.BoxGeometry(R * 0.70, R * 0.30, 0.006);
      geo.translate(R * 0.52, 0, 0); geo.rotateX(0.65);
      const bl = K.mesh(geo, M.steelDark, x, y, z - 0.002, { parent: parent, part: part, cast: false });
      bl.rotation.z = a;
    }
    K.cyl(parent, R * 0.27, R * 0.27, 0.052, M.dark, x, y, z + 0.004, { rx: Math.PI / 2, seg: 18, part: part });
    K.cyl(parent, R * 0.11, R * 0.11, 0.018, M.steelDark, x, y, z + 0.034, { rx: Math.PI / 2, seg: 14, part: part, cast: false });
    // protective guard : outer bezel + concentric wire rings + cross bars
    K.torus(parent, R, 0.013, M.steelDark, x, y, z + 0.022, { seg: lod ? 20 : 32, tub: 8, part: part });
    (lod ? [0.55] : [0.72, 0.45, 0.20]).forEach(function (k) {
      K.torus(parent, R * k, 0.0036, M.steel, x, y, z + 0.026, { seg: lod ? 18 : 28, tub: 5, part: part, cast: false });
    });
    K.b(parent, R * 2, 0.006, 0.004, M.steel, x, y, z + 0.029, { part: part, cast: false });
    K.b(parent, 0.006, R * 2, 0.004, M.steel, x, y, z + 0.029, { part: part, cast: false });
    if (!lod) {
      for (let q = 0; q < 4; q++) {
        const g = new THREE.BoxGeometry(R * 2, 0.0045, 0.003);
        const m = K.mesh(g, M.steel, x, y, z + 0.028, { parent: parent, part: part, cast: false });
        m.rotation.z = Math.PI / 4 + q * Math.PI / 2;
      }
    }
  }

  function buildDualRack(genRoot, ctx) {
    const lod = ctx.lod, CW = ctx.paint, out = ctx.out;
    const DM = M.darkMetal;
    const X0 = -0.84, X1 = 0.42, Z0 = 0.54, Z1 = 1.22;
    const W = X1 - X0, D = Z1 - Z0, CX = (X0 + X1) / 2, CZ = (Z0 + Z1) / 2;
    const BASE_H = 0.055, Y0 = 0.062, Y1 = 0.620, SH = Y1 - Y0, SHC = (Y0 + Y1) / 2;

    /* ---- floor-hugging plinth + levelling feet (no casters) ---- */
    K.pbox(genRoot, W + 0.024, BASE_H, D + 0.024, M.aluDark, CX, BASE_H / 2 + 0.006, CZ, { r: 0.010, b: 0.004, part: 'genCover', name: 'GxPlinth' });
    [[X0 + 0.06, Z0 + 0.06], [X1 - 0.06, Z0 + 0.06], [X0 + 0.06, Z1 - 0.06], [X1 - 0.06, Z1 - 0.06]].forEach(function (p) {
      K.cyl(genRoot, 0.036, 0.042, 0.016, M.steelDark, p[0], 0.008, p[1], { seg: 16, part: 'genCover' });
    });

    /* ---- full-width rack chassis shell (always visible) ---- */
    const frame = new THREE.Group(); frame.name = 'GxRackFrame'; genRoot.add(frame);
    K.pbox(frame, W - 0.04, 0.020, D - 0.04, DM, CX, Y0 + 0.010, CZ, { r: 0.006, b: 0.002, part: 'genCover' });
    K.pbox(frame, 0.026, SH, D, DM, X0 + 0.013, SHC, CZ, { r: 0.008, b: 0.003, part: 'genCover', name: 'GxSideL' });
    K.pbox(frame, 0.026, SH, D, DM, X1 - 0.013, SHC, CZ, { r: 0.008, b: 0.003, part: 'genCover', name: 'GxSideR' });
    K.pbox(frame, W - 0.052, SH, 0.026, DM, CX, SHC, Z0 + 0.013, { r: 0.008, b: 0.003, part: 'genCover', name: 'GxBack' });
    // interior rack shelf + rails
    K.pbox(frame, W - 0.06, 0.018, D - 0.07, M.steelDark, CX, 0.132, CZ, { r: 0.005, b: 0.002, part: 'genCover' });
    [0.205, 0.372].forEach(function (ry) {
      K.pbox(frame, W - 0.07, 0.028, 0.014, M.steel, CX, ry, Z0 + 0.034, { r: 0.004, b: 0.002, part: 'genCover', cast: false });
    });
    // side vent grilles (outer)
    [-1, 1].forEach(function (sd) {
      const sv = new THREE.Mesh(new THREE.PlaneGeometry(D * 0.60, SH * 0.55), K.perfMat('genVent', 2, 2));
      sv.position.set(sd < 0 ? X0 - 0.0008 : X1 + 0.0008, SHC, CZ); sv.rotation.y = sd > 0 ? Math.PI / 2 : -Math.PI / 2;
      sv.userData.part = 'genCover'; sv.castShadow = false; frame.add(sv);
    });
    // top frame plate
    K.pbox(frame, W, 0.022, D, DM, CX, Y1 + 0.011, CZ, { r: 0.008, b: 0.003, part: 'genCover', name: 'GxTopFrame' });
    // right top vent grille
    const rtv = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.44), K.perfMat('genVent', 2, 1));
    rtv.rotation.x = -Math.PI / 2; rtv.position.set(0.21, Y1 + 0.0228, 0.96); rtv.userData.part = 'genCover'; rtv.castShadow = false; frame.add(rtv);

    /* ---- L-shaped CB11~CB15 interlock breaker panel (top + left wing) ---- */
    const bp = new THREE.Group(); bp.name = 'GxBreakerPanel'; genRoot.add(bp);
    const TOPY = Y1 + 0.022;
    const PAX0 = X0 + 0.02, PAX1 = 0.02, PAZ0 = 0.72, PAZ1 = Z1 - 0.02;
    const PAW = PAX1 - PAX0, PAD = PAZ1 - PAZ0, PACX = (PAX0 + PAX1) / 2, PACZ = (PAZ0 + PAZ1) / 2;
    K.pbox(bp, PAW, 0.012, PAD, CW, PACX, TOPY + 0.006, PACZ, { r: 0.008, b: 0.003, part: 'genCover', name: 'GxBreakerTop' });
    K.decal(bp, K.tex('gxBreakerPanel'), PAW - 0.014, PAD - 0.014, PACX, TOPY + 0.0128, PACZ, { rx: -Math.PI / 2, part: 'genCover' });
    // L extension to the back-left
    const PBX0 = PAX0, PBX1 = -0.36, PBZ0 = Z0 + 0.02, PBZ1 = PAZ0;
    K.pbox(bp, PBX1 - PBX0, 0.012, PBZ1 - PBZ0, CW, (PBX0 + PBX1) / 2, TOPY + 0.006, (PBZ0 + PBZ1) / 2, { r: 0.008, b: 0.003, part: 'genCover' });
    const pbp = new THREE.Mesh(new THREE.PlaneGeometry((PBX1 - PBX0) - 0.024, (PBZ1 - PBZ0) - 0.024), K.perfMat('genPerfHoles', 1.6, 0.52));
    pbp.rotation.x = -Math.PI / 2; pbp.position.set((PBX0 + PBX1) / 2, TOPY + 0.0128, (PBZ0 + PBZ1) / 2); pbp.userData.part = 'genCover'; pbp.castShadow = false; bp.add(pbp);
    // left vertical wing (CB1~CB5)
    const wingX = X0 - 0.014;
    K.pbox(bp, 0.012, 0.40, D - 0.04, CW, wingX, Y1 - 0.16, CZ, { r: 0.006, b: 0.002, part: 'genCover', name: 'GxBreakerSide' });
    K.decal(bp, K.tex('gxBreakerSide'), 0.56, 0.37, wingX - 0.0068, Y1 - 0.16, CZ, { ry: -Math.PI / 2, part: 'genCover' });
    // 3D breaker bodies + blue toggles on the top panel (5 columns CB11~CB15)
    const hTxt = PAD - 0.014;
    const bz = PACZ - hTxt / 2 + 0.39 * hTxt;
    for (let i = 0; i < 5; i++) {
      const bx = PAX0 + 0.012 + (PAW - 0.024) * (0.115 + 0.158 * (i + 0.5));
      K.pbox(bp, 0.086, 0.026, 0.092, M.steelDark, bx, TOPY + 0.012 + 0.013, bz, { r: 0.004, b: 0.002, part: 'genCover' });
      if (!lod) K.pbox(bp, 0.036, 0.022, 0.048, M.navy, bx, TOPY + 0.012 + 0.034, bz, { r: 0.004, b: 0.002, part: 'genCover', rx: i % 2 ? -0.12 : 0.12 });
    }
    /* ---- v35 : breaker panel hardware — hex bolt ring, 3D AC PWR rocker, seam strips ---- */
    if (!lod) {
      for (let i = 0; i < 6; i++) {
        const bx = PAX0 + 0.03 + i * ((PAW - 0.06) / 5);
        hexBolt(bp, bx, TOPY + 0.012, PAZ0 + 0.022, 0.0052, 'y', 'genCover');
        hexBolt(bp, bx, TOPY + 0.012, PAZ1 - 0.022, 0.0052, 'y', 'genCover');
      }
      [0.30, 0.55].forEach(function (t) {
        hexBolt(bp, PAX0 + 0.022, TOPY + 0.012, PAZ0 + t * PAD, 0.0052, 'y', 'genCover');
        hexBolt(bp, PAX1 - 0.022, TOPY + 0.012, PAZ0 + t * PAD, 0.0052, 'y', 'genCover');
      });
      // 3D AC PWR green rocker + white push button (top panel, left-bottom of texture)
      K.pbox(bp, 0.064, 0.014, 0.048, M.steelDark, PAX0 + 0.058, TOPY + 0.019, PAZ0 + 0.650 * PAD, { r: 0.004, b: 0.0015, part: 'genCover' });
      K.pbox(bp, 0.040, 0.014, 0.026, M.ledGreen, PAX0 + 0.058, TOPY + 0.026, PAZ0 + 0.650 * PAD, { r: 0.004, b: 0.0015, part: 'genCover', rx: 0.10 });
      K.pbox(bp, 0.048, 0.014, 0.044, M.whiteCable, PAX0 + 0.058, TOPY + 0.019, PAZ0 + 0.612 * PAD, { r: 0.004, b: 0.0015, part: 'genCover' });
      // edge trim strips along the top breaker panel
      K.b(bp, PAW - 0.02, 0.003, 0.004, M.seam, PACX, TOPY + 0.0128, PAZ0 + 0.012, { cast: false, part: 'genCover' });
      K.b(bp, PAW - 0.02, 0.003, 0.004, M.seam, PACX, TOPY + 0.0128, PAZ1 - 0.012, { cast: false, part: 'genCover' });
      // side wing hex bolts
      [0.10, 0.26, 0.42, 0.56].forEach(function (t) {
        hexBolt(bp, wingX - 0.007, Y1 - 0.16 + 0.17, CZ + (t - 0.33) * (D - 0.12), 0.0050, '-x', 'genCover');
      });
    }

    /* ---- rack-mount RF generators (Bias Gen 1 / Bias Gen 2) ---- */
    const lvbp = new THREE.Group(); lvbp.name = 'GEN_LVBP'; genRoot.add(lvbp); out.genLvbp = lvbp;   // Bias Gen 1 single
    const hvbp = new THREE.Group(); hvbp.name = 'GEN_HVBP'; genRoot.add(hvbp); out.genHvbp = hvbp;   // Bias Gen 1 + Bias Gen 2 dual
    const MY = 0.146, MZ = 0.870;
    function rackEars(mod, part, label) {
      [-1, 1].forEach(function (s) {
        K.pbox(mod, 0.030, 0.240, 0.016, M.steelDark, s * 0.285, 0.120, 0.294, { r: 0.004, b: 0.002, part: part });
        if (!lod) [0.045, 0.195].forEach(function (ey) { hexBolt(mod, s * 0.285, ey, 0.301, 0.0050, 'z', part); });
      });
      // top id plate (front strip of the module top)
      K.decal(mod, K.dynText(label, { w: 512, h: 96, bg: '#1d2126', color: '#f0f3f6', size: 52, weight: '800', border: '#8b939b', borderW: 5 }), 0.19, 0.028, 0, 0.2408, 0.258, { rx: -Math.PI / 2, part: part });
    }
    const m1 = paramountModule(lod, 'lvbp'); m1.position.set(CX, MY, MZ); rackEars(m1, 'lvbp', 'BIAS GEN 1'); lvbp.add(m1);
    // dual : Bias Gen 1 (left) + Bias Gen 2 (right)
    const d1 = paramountModule(lod, 'lvbp'); d1.position.set(-0.49, MY, MZ); rackEars(d1, 'lvbp', 'BIAS GEN 1'); hvbp.add(d1);
    const d2 = paramountModule(lod, 'hvbp'); d2.position.set(0.09, MY, MZ); rackEars(d2, 'hvbp', 'BIAS GEN 2'); hvbp.add(d2);
    if (!lod) {
      // rear-wall id plates (also visible above the modules)
      ['BIAS GEN 1', 'BIAS GEN 2'].forEach(function (s, i) {
        const px = i === 0 ? -0.49 : 0.09;
        K.decal(hvbp, K.dynText(s, { w: 512, h: 96, bg: '#1d2126', color: '#f0f3f6', size: 52, weight: '800', border: '#8b939b', borderW: 5 }), 0.20, 0.038, px, 0.585, Z0 + 0.0268, { part: i === 0 ? 'lvbp' : 'hvbp' });
      });
      K.decal(lvbp, K.dynText('BIAS GEN 1', { w: 512, h: 96, bg: '#1d2126', color: '#f0f3f6', size: 52, weight: '800', border: '#8b939b', borderW: 5 }), 0.20, 0.038, CX, 0.585, Z0 + 0.0268, { part: 'lvbp' });
      // cables from each module deck to the right side wall
      const cc = function (mod, P, part) {
        K.tube(mod, [P.rf, [P.rf[0], P.rf[1] + 0.09, P.rf[2] - 0.02], [P.rf[0] + 0.10, P.rf[1] + 0.12, P.rf[2] - 0.12], [P.rf[0] + 0.17, P.rf[1] + 0.09, P.rf[2] - 0.24]], 0.0155, M.cableBlack, { segLen: 0.05, radial: 12, part: part });
        K.tube(mod, [P.ac, [P.ac[0], P.ac[1] + 0.08, P.ac[2]], [P.ac[0] - 0.06, P.ac[1] + 0.10, P.ac[2] - 0.12], [P.ac[0] - 0.08, P.ac[1] + 0.07, P.ac[2] - 0.22]], 0.0135, M.greySleeve, { segLen: 0.05, radial: 10, part: part });
      };
      cc(m1, paramountPorts(CX, MY, MZ), 'lvbp');
      cc(d1, paramountPorts(-0.49, MY, MZ), 'lvbp');
      cc(d2, paramountPorts(0.09, MY, MZ), 'hvbp');
    }

    /* ---- cover : dark front panel with 3 round cooling fans ---- */
    const cover = new THREE.Group(); cover.name = 'GENCover'; genRoot.add(cover); out.cover = cover;
    const FPZ = Z1 - 0.012;
    K.pbox(cover, W - 0.05, SH - 0.02, 0.024, DM, CX, Y0 + SH / 2, FPZ, { r: 0.010, b: 0.004, part: 'genCover', name: 'GxFrontPanel' });
    [-0.40, 0.0, 0.40].forEach(function (dx) { coolingFan(cover, CX + dx, 0.345, Z1 + 0.001, 0.155, lod, 'genCover'); });
    [[0.582, 0.046], [0.108, 0.046]].forEach(function (v) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.96, v[1]), K.perfMat('genPerfHoles', 4.4, 0.22));
      m.position.set(CX, v[0], Z1 + 0.0012); m.userData.part = 'genCover'; m.castShadow = false; cover.add(m);
      K.pbox(cover, 0.976, 0.008, 0.008, M.steelDark, CX, v[0] + v[1] / 2 + 0.004, Z1 + 0.004, { r: 0.003, b: 0.0015, part: 'genCover', cast: false });
      K.pbox(cover, 0.976, 0.008, 0.008, M.steelDark, CX, v[0] - v[1] / 2 - 0.004, Z1 + 0.004, { r: 0.003, b: 0.0015, part: 'genCover', cast: false });
    });
    K.decal(cover, K.tex('warnSmallC'), 0.10, 0.034, 0.335, 0.582, Z1 + 0.0016, { part: 'genCover' });
    K.decal(cover, K.tex('lamKiyo'), 0.11, 0.026, 0.335, 0.108, Z1 + 0.0016, { part: 'genCover' });
    K.decal(cover, K.dynText('2300 KIYO GX \u00B7 GEN BAY', { w: 640, h: 64, bg: '#1d2126', color: '#eef1f4', size: 38, weight: '800', border: '#8b939b', borderW: 4 }), 0.21, 0.020, -0.56, 0.582, Z1 + 0.0016, { part: 'genCover' });
    if (!lod) {
      // front door hex bolt ring (top / bottom / sides)
      for (let i = 0; i < 9; i++) {
        const bx = X0 + 0.06 + i * ((W - 0.12) / 8);
        hexBolt(cover, bx, 0.090, Z1 + 0.002, 0.0052, 'z', 'genCover');
        hexBolt(cover, bx, 0.603, Z1 + 0.002, 0.0052, 'z', 'genCover');
      }
      [0.20, 0.40].forEach(function (by) {
        hexBolt(cover, X0 + 0.030, by, Z1 + 0.002, 0.0052, 'z', 'genCover');
        hexBolt(cover, X1 - 0.030, by, Z1 + 0.002, 0.0052, 'z', 'genCover');
      });
      // left hinges + right door latch handles
      [0.20, 0.48].forEach(function (hy) {
        K.pbox(cover, 0.036, 0.070, 0.016, M.steelDark, X0 + 0.025, hy, Z1 + 0.004, { r: 0.004, b: 0.0015, part: 'genCover' });
        K.cyl(cover, 0.008, 0.008, 0.056, M.steel, X0 + 0.025, hy, Z1 + 0.010, { seg: 10, part: 'genCover' });
      });
      [0.26, 0.46].forEach(function (hy) {
        K.pbox(cover, 0.024, 0.070, 0.018, M.steelDark, X1 - 0.034, hy, Z1 + 0.006, { r: 0.004, b: 0.0015, part: 'genCover' });
        K.pbox(cover, 0.014, 0.048, 0.014, M.alu, X1 - 0.034, hy, Z1 + 0.017, { r: 0.003, b: 0.0015, part: 'genCover' });
      });
      // side-wall hex bolt rows + framed side vent overlays
      [Z0 + 0.08, CZ, Z1 - 0.08].forEach(function (bz) {
        [0.11, 0.31, 0.51].forEach(function (by) {
          hexBolt(cover, X0 - 0.001, by, bz, 0.0050, '-x', 'genCover');
          hexBolt(cover, X1 + 0.001, by, bz, 0.0050, 'x', 'genCover');
        });
      });
    }
    out.genCallout = { p: [CX, 0.60, 1.235], t: 'GEN Cover (풀폭 랙 섀시 · 쿨링 팬 3열)', s: '바닥 밀착 풀폭 랙 · 원형 팬 ×3 · CB11~CB15 인터록 패널 · Bias Gen 1·2' };
    out.genFocusHint = 'dualrack';
  }

  /* =========================================================
     focus framing from the GEN bounding box (Cb mode GEN close-up)
     ========================================================= */
  function focusOf(root) {
    const box = new THREE.Box3();
    root.updateMatrixWorld(true);
    root.traverse(function (o) {
      if (o.isMesh && o.geometry) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
        box.union(b);
      }
    });
    if (box.isEmpty()) return { p: [-1.28, 0.94, 2.52], t: [-0.34, 0.30, 0.95] };
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    const dir = new THREE.Vector3(-0.48, 0.34, 0.81).normalize();
    const dist = Math.max(1.95, s.x * 2.35, s.y * 3.1, s.z * 2.15);
    const t = new THREE.Vector3(c.x, c.y + 0.02, c.z);
    const p = t.clone().add(dir.multiplyScalar(dist));
    return { p: [p.x, p.y, p.z], t: [t.x, t.y, t.z] };
  }

  function build(kind, ctx) {
    const fn = { simple: buildSimple, sidepods: buildSidepods, sloped: buildSloped, integrated: buildIntegrated, dualrack: buildDualRack }[kind];
    if (!fn) return false;
    ensureMats();
    fn(ctx.genRoot, ctx);
    if (ctx.out) ctx.out.genFocus = focusOf(ctx.genRoot);
    return true;
  }

  global.KiyoGen = {
    build: build, focusOf: focusOf,
    /* v35 : shared v35 building blocks used by the Kiyo E wheeled cart in cb.js */
    apexModule: apexModule, paramountModule: paramountModule, paramountEarly: paramountEarly,
    intakeGrille: intakeGrille, perfBand: perfBand, fanGuard: fanGuard, hexBolt: hexBolt,
    operatorStrip: operatorStrip, sideBracket: sideBracket,
    plateXY: plateXY, plateYZ: plateYZ, seamZ: seamZ, addCaster: addCaster, cartBase: cartBase
  };
})(window);
