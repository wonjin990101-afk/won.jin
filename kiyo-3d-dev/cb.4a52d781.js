/* =====================================================================
   Kiyo 3D — Cb Process Chamber Tower  (ultra-precision 1:1 with
   kiyo-cb-gen-2d.png + field photo 1000012863-...jpg)
   Local frame: origin at floor, +Z = maintenance face (front), +X right
   Stack (v22 — real Kiyo Cb structure confirmed by the user from
   kiyo-cx-p3.png / kiyo-cx-p4.png):
     tier 1 (TCP Match)      h 0.32  w 1.04   y 1.96 .. 2.28  (wide box,
         LSR module, 2 lifting lugs, WARNING 13.56 MHz, scrubber exhaust L-duct)
     tier 2 (TCP Coil Box)   h 0.45  w 1.06   y 1.51 .. 1.96  (coil box;
         Bias Match module in the front bay, side heaters + manifold)
     tier 3 (Cb lower cover) h 0.58  w 0.96   y 0.93 .. 1.51  (perf vents ×2 + EMO)
   Left pillar: full-height frame column, x -0.735..-0.515, y 0..2.50 (+top box)
   Right lift pillar: x 0.545..0.745, y 0.74..2.86 + lower pedestal 0..0.95
   Lower frame: black ESC lower drum + maroon-band TMP + foreline / gate valve /
         manometer / insulated hose (no matcher drawer in the lower frame)
   GEN cover: asymmetric stepped sheet-metal open housing x -0.68..0.00, z 0.54..1.32
   ===================================================================== */
(function (global) {
  'use strict';
  const K = global.KiyoKit;
  const M = K.M;

  /* ribbed rings along a CatmullRom path (corrugated duct / insulated pipe) */
  function ribs(parent, pts, R, r, mat, n, opts) {
    opts = opts || {};
    for (let i = 0; i < n; i++) ringsAt(parent, pts, R, r, mat, [(i + 0.5) / n], opts);
  }
  function ringsAt(parent, pts, R, r, mat, us, opts) {
    opts = opts || {};
    const curve = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
    const axis = new THREE.Vector3(0, 0, 1);
    us.forEach(function (u) {
      const p = curve.getPointAt(u), t = curve.getTangentAt(u);
      const m = new THREE.Mesh(new THREE.TorusGeometry(R, r, 8, opts.seg || 24), mat);
      m.position.copy(p);
      m.quaternion.setFromUnitVectors(axis, t);
      m.castShadow = false;
      if (opts.part) m.userData.part = opts.part;
      parent.add(m);
    });
  }

  /* silver hose-clamp band wrapped around a hose path at parameter u */
  function clampBand(parent, pts, R, u, part) {
    const curve = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
    const p = curve.getPointAt(u), t = curve.getTangentAt(u).normalize();
    const up = Math.abs(t.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.0055, R + 0.0055, 0.022, 18, 1, true), M.steel);
    band.position.copy(p);
    band.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), t);
    band.castShadow = false;
    if (part) band.userData.part = part;
    parent.add(band);
    // screw housing lug on one side of the band
    const side = new THREE.Vector3().crossVectors(t, up).normalize().multiplyScalar(R + 0.010);
    const lug = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.030, 0.016), M.steelDark);
    lug.position.copy(p).add(side);
    lug.quaternion.copy(band.quaternion);
    lug.castShadow = false;
    if (part) lug.userData.part = part;
    parent.add(lug);
  }

  /* extruded plate from XY outline, centered at z */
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

  /* extruded plate from (z,y) outline lying in the YZ plane at x */
  function plateYZ(parent, pts, depth, mat, x, opts) {
    opts = opts || {};
    const geo = K.plate(K.shapeFromPts(pts), depth, { b: opts.b != null ? opts.b : 0.005, seg: 2 });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.y = -Math.PI / 2;      // shape X -> world Z, depth -> -X
    m.position.set(x, 0, 0);
    m.castShadow = true; m.receiveShadow = false;
    if (opts.part) m.userData.part = opts.part;
    parent.add(m);
    return m;
  }

  /* thin dark seam strip on a +Z face */
  function seamZ(parent, w, h, x, y, z, part) {
    return K.b(parent, w, h, 0.004, M.seam, x, y, z, { cast: false, part: part });
  }

  /* =====================================================================
     Real Lam Kiyo Bias Match — 832-038915-101 (slide-out drawer matcher)
     Rebuilt 1:1 from field photos bias-match-1.jpg / bias-match-2.jpg /
     bias-match-ebay.jpg:
       · silver aluminium slide-drawer chassis + removable outer housing
       · 2 x COMET vacuum variable capacitors (nickel body, white COMET
         band, brown PEEK/Ultem end blocks, red insulating bushings)
       · copper/brass spiral coil inductor + output bus bar + brass loops
       · translucent water-cooling IN/OUT tubes, white fittings, clips
       · bulkhead with green Lam control PCB behind it, 2 white ceramic
         drive shafts + silver flexible couplings
     Local frame: origin at base-plate bottom centre, +X = long axis
     (PCB bay at -X), +Z = front. Footprint 0.75 x 0.40 m, hood 0.30 m.
     ===================================================================== */
  function buildBiasMatchDrawer(parent, opts) {
    opts = opts || {};
    const lod = !!opts.lod;
    const hoodMat = opts.hoodMat || M.alu;          // Cb: painted like the cover
    const doorStyle = !!opts.doorStyle;            // Cb: flush hatch, small latch
    const root = new THREE.Group(); root.name = 'BiasMatchDrawer';
    parent.add(root);
    const part = 'biasMatch';
    const S = opts.scale || 1;
    root.scale.setScalar(S);
    const out = { group: root, hood: null };

    function latheX(profile, seg, mat, x, y, z) {
      const m = K.lathe(root, profile, seg, mat, x, y, z, { part: part });
      m.rotation.z = -Math.PI / 2;
      return m;
    }
    function cylX(r, h, mat, xc, y, z, o) {
      return K.cyl(root, r, r, h, mat, xc, y, z, Object.assign({ rz: Math.PI / 2, seg: 18, part: part }, o || {}));
    }
    function cylZ(r, h, mat, x, y, zc, o) {
      return K.cyl(root, r, r, h, mat, x, y, zc, Object.assign({ rx: Math.PI / 2, seg: 18, part: part }, o || {}));
    }

    const W = 0.75, D = 0.40, HW = W / 2, HD = D / 2;

    /* ---- chassis base plate + slide rails + front latch ---- */
    K.pbox(root, W, 0.012, D, M.alu, 0, 0.006, 0, { r: 0.004, b: 0.002, part: part });
    [HD - 0.016, -HD + 0.016].forEach(function (z) {
      K.pbox(root, W, 0.028, 0.028, M.alu, 0, 0.020, z, { r: 0.004, b: 0.002, part: part });
      for (let i = 0; i < 11; i++) {
        K.cyl(root, 0.0062, 0.0062, 0.006, M.deep, -0.33 + i * 0.066, 0.036, z, { seg: 12, cast: false, part: part });
      }
    });
    K.pbox(root, 0.060, 0.052, 0.040, M.alu, 0.05, 0.030, HD + 0.008, { r: 0.006, b: 0.003, part: part });
    K.cyl(root, 0.013, 0.013, 0.058, M.steel, 0.05, 0.028, HD + 0.022, { rx: Math.PI / 2, seg: 16, part: part });
    K.bolt(root, 0.05, 0.028, HD + 0.052, 0.0075, { part: part });
    K.pbox(root, 0.010, 0.055, D, M.alu, HW - 0.005, 0.038, 0, { r: 0.003, b: 0.002, part: part });
    K.pbox(root, 0.010, 0.055, D, M.alu, -HW + 0.005, 0.038, 0, { r: 0.003, b: 0.002, part: part });

    /* ---- aluminium bulkhead between PCB bay and RF bay ---- */
    const BX0 = -0.118;
    K.pbox(root, 0.012, 0.250, D - 0.02, M.alu, BX0, 0.137, 0, { r: 0.004, b: 0.002, part: part });
    [-0.145, -0.05, 0.05, 0.145].forEach(function (z) {
      [0.040, 0.228].forEach(function (y) { K.bolt(root, BX0 + 0.0065, y, z, 0.0052, { axis: 'x', part: part }); });
    });

    /* ---- PCB bay : green Lam control board + components ---- */
    const PCBX = -0.250, PCBY = 0.150;
    K.pbox(root, 0.225, 0.009, 0.345, M.pcbGreen, PCBX, PCBY, 0, { r: 0.003, b: 0.002, part: part });
    K.decal(root, K.tex('pcbTop'), 0.220, 0.340, PCBX, PCBY + 0.0048, 0, { rx: -Math.PI / 2, part: part });
    [[-0.345, -0.14], [-0.345, 0.14], [-0.155, -0.14], [-0.155, 0.14]].forEach(function (p) {
      K.cyl(root, 0.0065, 0.0065, 0.052, M.brass, p[0], 0.106, p[1], { seg: 12, part: part });
    });
    const TOPY = PCBY + 0.0055;
    [[-0.300, -0.100, 0.055, 0.030], [-0.240, -0.100, 0.036, 0.036], [-0.185, -0.110, 0.030, 0.050],
     [-0.300, 0.020, 0.042, 0.042], [-0.235, 0.030, 0.024, 0.056], [-0.185, 0.030, 0.034, 0.026],
     [-0.295, 0.125, 0.050, 0.026], [-0.225, 0.125, 0.030, 0.040], [-0.175, 0.130, 0.022, 0.026]
    ].forEach(function (c, i) {
      const h = i % 3 === 0 ? 0.014 : 0.010;
      K.pbox(root, c[2], h, c[3], M.black, c[0], TOPY + h / 2, c[1], { r: 0.0015, b: 0.001, part: part });
      K.pbox(root, c[2] * 0.74, 0.0025, c[3] * 0.16, M.steel, c[0], TOPY + 0.0005, c[1] - c[3] * 0.40, { cast: false, part: part });
    });
    [[-0.162, -0.045, 0.009, 0.020], [-0.162, 0.075, 0.009, 0.020], [-0.270, 0.070, 0.011, 0.022]].forEach(function (c) {
      K.cyl(root, c[2], c[2], c[3], M.steelDark, c[0], TOPY + c[3] / 2, c[1], { seg: 14, part: part });
      K.cyl(root, c[2] * 0.82, c[2] * 0.82, 0.002, M.steel, c[0], TOPY + c[3] + 0.001, c[1], { seg: 14, cast: false, part: part });
    });
    [[0.020], [0.075], [0.130]].forEach(function (c) {
      K.pbox(root, 0.030, 0.026, 0.040, M.whiteCable, -0.350, TOPY + 0.013, c[0], { r: 0.004, b: 0.002, part: part });
      K.pbox(root, 0.008, 0.010, 0.030, M.redCable, -0.336, TOPY + 0.013, c[0], { r: 0.002, b: 0.001, part: part });
    });
    K.pbox(root, 0.026, 0.016, 0.095, M.greyPanel, -0.142, TOPY + 0.008, -0.075, { r: 0.003, b: 0.0015, part: part });
    K.decal(root, K.dynText('Lam', { w: 256, h: 128, color: '#eef2ea', size: 88, weight: '800' }), 0.085, 0.042, -0.265, TOPY + 0.0012, 0.075, { rx: -Math.PI / 2, part: part });
    K.decal(root, K.dynText('LAM 810-072145-001  REV C', { w: 512, h: 96, color: '#dfe6dc', size: 40, weight: '700' }), 0.150, 0.028, -0.250, TOPY + 0.0012, -0.145, { rx: -Math.PI / 2, part: part });
    K.tube(root, [[-0.16, 0.155, -0.06], [-0.135, 0.175, -0.07], [-0.128, 0.20, -0.08], [-0.135, 0.205, -0.095]], 0.014, M.rubber, { segLen: 0.04, radial: 8, part: part });

    /* ---- two VVC channels (COMET vacuum variable capacitors) ---- */
    const ROWS = [-0.095, 0.095];
    ROWS.forEach(function (zc, row) {
      const Y = 0.175;
      const dir = row === 1 ? 1 : -1;
      // flexible silver coupling on the bulkhead side (helical slit grooves)
      latheX([[0.001, 0], [0.021, 0], [0.021, 0.006], [0.015, 0.008], [0.021, 0.010], [0.015, 0.012],
        [0.021, 0.014], [0.015, 0.016], [0.021, 0.018], [0.021, 0.026], [0.001, 0.026]], 20, M.steel, BX0 + 0.007, Y, zc);
      K.cyl(root, 0.006, 0.006, 0.004, M.maroonDeep, BX0 + 0.020, Y, zc + 0.021, { rx: Math.PI / 2, cast: false, part: part });
      [0.017, 0.023].forEach(function (dx) {
        K.torus(root, 0.0186, 0.0017, M.maroonDeep, BX0 + dx, Y, zc, { ry: Math.PI / 2, part: part, seg: 18, tub: 5 });
      });
      K.torus(root, 0.022, 0.0055, M.steelDark, BX0 + 0.007, Y, zc, { ry: Math.PI / 2, part: part, seg: 20, tub: 8 });
      K.torus(root, 0.022, 0.0055, M.steelDark, BX0 - 0.007, Y, zc, { ry: Math.PI / 2, part: part, seg: 20, tub: 8 });
      // white ceramic insulating drive shaft (thin & long)
      cylX(0.0072, 0.152, M.ceramic, BX0 + 0.106, Y, zc, { part: part });
      // grey ribbed collar near the VVC
      latheX([[0.001, 0], [0.019, 0], [0.019, 0.004], [0.016, 0.006], [0.019, 0.008], [0.016, 0.010],
        [0.019, 0.012], [0.016, 0.014], [0.019, 0.016], [0.019, 0.024], [0.001, 0.024]], 18, M.greyPanel, 0.045, Y, zc);
      // red cylindrical insulating bushing
      latheX([[0.001, 0], [0.023, 0], [0.027, 0.005], [0.027, 0.047], [0.023, 0.052], [0.001, 0.052]], 22, M.red, 0.070, Y, zc);
      // input PEEK / Ultem brown square block
      K.pbox(root, 0.034, 0.118, 0.118, M.peek, 0.129, Y, zc, { r: 0.006, b: 0.003, part: part });
      [[-0.040, -0.040], [0.040, -0.040], [-0.040, 0.040], [0.040, 0.040]].forEach(function (b) {
        K.bolt(root, 0.129 - 0.0175, Y + b[0], zc + b[1], 0.0052, { axis: 'x', part: part });
      });
      // COMET VVC body (nickel-plated brass cylinder)
      latheX([[0.001, 0], [0.043, 0], [0.046, 0.005], [0.046, 0.150], [0.043, 0.156], [0.001, 0.156]], 26, M.nickel, 0.146, Y, zc);
      K.torus(root, 0.0465, 0.0035, M.brass, 0.170, Y, zc, { ry: Math.PI / 2, part: part, seg: 24, tub: 8 });
      // white COMET band label
      cylX(0.0470, 0.062, M.whiteGloss, 0.232, Y, zc, { seg: 26, part: part, cast: false });
      K.decal(root, K.tex('cometText'), 0.056, 0.030, 0.232, Y, zc + 0.0475, { part: part });
      K.decal(root, K.tex('cometText'), 0.056, 0.030, 0.232, Y + 0.0475, zc, { rx: -Math.PI / 2, part: part });
      // output PEEK / Ultem block
      K.pbox(root, 0.034, 0.118, 0.118, M.peek, 0.318, Y, zc, { r: 0.006, b: 0.003, part: part });
      // output brass end + round output loop (big brass ring + strap as in the photo)
      latheX([[0.001, 0], [0.031, 0], [0.034, 0.004], [0.034, 0.026], [0.030, 0.030], [0.001, 0.030]], 20, M.brass, 0.335, Y, zc);
      K.torus(root, 0.040, 0.012, M.brass, 0.376, Y, zc, { ry: Math.PI / 2, part: part, seg: 26, tub: 10 });
      K.torus(root, 0.047, 0.0055, M.steel, 0.372, Y, zc, { ry: Math.PI / 2, part: part, seg: 26, tub: 8 });
      // water fitting (white body + red ring + black clip) → translucent flow-indicator block with IN / OUT label → tube
      cylZ(0.0115, 0.030, M.whiteCable, 0.140, 0.134, zc + dir * 0.070, { part: part });
      K.torus(root, 0.0118, 0.0028, M.red, 0.140, 0.134, zc + dir * 0.079, { rx: Math.PI / 2, part: part, seg: 16, tub: 6 });
      K.pbox(root, 0.020, 0.030, 0.012, M.black, 0.140, 0.134, zc + dir * 0.080, { r: 0.003, b: 0.0015, part: part });
      // translucent rectangular flow sensor / indicator block with red insert + black cap
      K.pbox(root, 0.032, 0.026, 0.030, M.clearTube, 0.140, 0.134, zc + dir * 0.091, { r: 0.004, b: 0.002, part: part });
      K.cyl(root, 0.0065, 0.0065, 0.026, M.red, 0.140, 0.134, zc + dir * 0.092, { rx: Math.PI / 2, seg: 12, part: part });
      K.pbox(root, 0.014, 0.014, 0.012, M.black, 0.140, 0.134, zc + dir * 0.108, { r: 0.003, b: 0.0015, part: part });
      K.decal(root, K.dynText(row === 1 ? 'IN' : 'OUT', { w: 128, h: 96, color: '#30343a', size: 62, weight: '800' }), 0.024, 0.017, 0.140, 0.1475, zc + dir * 0.091, { part: part, rx: -Math.PI / 2 });
      // translucent water-cooling tube running along the side rail to the right end
      const zt = dir * 0.183;
      K.tube(root, [[0.140, 0.134, zc + dir * 0.108], [0.170, 0.128, zc + dir * 0.140], [0.225, 0.125, zt], [0.310, 0.125, zt],
        [0.352, 0.140, dir * 0.170], [0.366, 0.185, dir * 0.150], [0.366, 0.232, dir * 0.120]], 0.0078, M.clearTube, { segLen: 0.045, radial: 10, part: part });
      // brass hard line bent from the VVC block to the front
      K.tube(root, [[0.120, 0.228, zc + dir * 0.056], [0.105, 0.245, zc + dir * 0.095], [0.070, 0.248, zc + dir * 0.125],
        [0.040, 0.215, dir * 0.165], [0.040, 0.165, dir * 0.165], [0.075, 0.150, dir * 0.175]], 0.0058, M.brass, { segLen: 0.035, radial: 8, part: part });
      cylZ(0.011, 0.030, M.brass, 0.366, 0.246, dir * 0.114, { part: part });
    });

    /* ---- centre brass spiral coil inductor (4 turns, tight) between the VVCs ---- */
    (function () {
      const pts = [], n = 120, turns = 4.0, x0 = 0.030, x1 = 0.128, R = 0.026, Yc = 0.175;
      for (let i = 0; i <= n; i++) {
        const t = i / n, a = t * turns * Math.PI * 2;
        pts.push(new THREE.Vector3(x0 + (x1 - x0) * t, Yc + Math.cos(a) * R, Math.sin(a) * R));
      }
      K.tube(root, pts, 0.0058, M.brass, { segLen: 0.016, radial: 10, part: part });
      K.tube(root, [[0.030, Yc + R, 0], [0.022, 0.226, 0.040], [0.046, 0.236, 0.082], [0.090, 0.218, 0.092], [0.118, 0.195, 0.095]], 0.0058, M.brass, { segLen: 0.035, radial: 10, part: part });
      K.tube(root, [[0.128, Yc + R, 0], [0.140, 0.226, -0.042], [0.118, 0.236, -0.086], [0.090, 0.218, -0.092], [0.118, 0.195, -0.095]], 0.0058, M.brass, { segLen: 0.035, radial: 10, part: part });
      K.tube(root, [[0.130, 0.118, 0.105], [0.150, 0.108, 0.150], [0.220, 0.104, 0.168], [0.310, 0.104, 0.168], [0.350, 0.110, 0.150]], 0.0090, M.brass, { segLen: 0.05, radial: 10, part: part });
    })();

    /* ---- RF output connector bar + 3D bent busbar joining both VVC outputs ---- */
    K.pbox(root, 0.014, 0.200, 0.026, M.brass, 0.366, 0.175, 0, { r: 0.004, b: 0.002, part: part });
    cylX(0.026, 0.030, M.brass, 0.388, 0.175, 0, { part: part });
    cylX(0.014, 0.026, M.steel, 0.410, 0.175, 0, { part: part });
    K.tube(root, [[0.312, 0.135, -0.095], [0.345, 0.120, -0.050], [0.345, 0.120, 0.050], [0.312, 0.135, 0.095]], 0.0085, M.brass, { segLen: 0.04, radial: 10, part: part });

    /* ---- two stepper motors under the PCB driving the VVC shafts ---- */
    [-0.095, 0.095].forEach(function (zc) {
      cylX(0.024, 0.080, M.aluDark, -0.200, 0.096, zc, { seg: 18, part: part });
      cylX(0.026, 0.010, M.steelDark, -0.160, 0.096, zc, { seg: 18, part: part });
      cylX(0.026, 0.010, M.steelDark, -0.240, 0.096, zc, { seg: 18, part: part });
      cylX(0.0055, 0.046, M.brass, -0.132, 0.096, zc, { seg: 10, part: part });
      K.pbox(root, 0.010, 0.016, 0.022, M.whiteCable, -0.200, 0.126, zc, { r: 0.002, b: 0.001, part: part });
      K.bolt(root, -0.200, 0.096, zc + 0.026, 0.0050, { part: part });
    });
    K.tube(root, [[-0.235, 0.113, -0.095], [-0.258, 0.126, -0.060], [-0.264, 0.140, -0.020], [-0.252, 0.148, 0.020], [-0.230, 0.120, 0.060], [-0.205, 0.114, 0.095]], 0.005, M.redCable, { segLen: 0.04, radial: 6, part: part });

    /* ---- slim front bezel frame around the open drawer face (stays with the
       chassis when the outer hood is removed, so the internals read as a
       service-open slide-out drawer with latch + nameplate) ---- */
    K.pbox(root, 0.016, 0.270, 0.016, M.alu, -HW + 0.010, 0.145, HD - 0.014, { r: 0.004, b: 0.002, part: part });
    K.pbox(root, 0.016, 0.270, 0.016, M.alu, HW - 0.010, 0.145, HD - 0.014, { r: 0.004, b: 0.002, part: part });
    K.pbox(root, W, 0.022, 0.018, M.alu, 0, 0.286, HD - 0.014, { r: 0.004, b: 0.002, part: part });
    K.pbox(root, W, 0.018, 0.018, M.alu, 0, 0.020, HD - 0.014, { r: 0.004, b: 0.002, part: part });
    K.decal(root, K.tex('bmPlate'), 0.200, 0.042, -0.230, 0.286, HD - 0.004, { part: part });
    K.decal(root, K.tex('triSticker'), 0.030, 0.030, 0.300, 0.286, HD - 0.004, { part: part });
    [-0.30, 0.32].forEach(function (x) {
      K.bolt(root, x, 0.020, HD + 0.002, 0.0060, { part: part });
    });

    /* ---- removable outer housing (hood) ---- */
    const hood = new THREE.Group(); hood.name = 'BiasMatchHood'; root.add(hood); out.hood = hood;
    const HH = 0.300, HT = 0.015;
    K.pbox(hood, W, HT, D, hoodMat, 0, HH - HT / 2, 0, { r: 0.008, b: 0.004, part: part });
    K.pbox(hood, W, HH, 0.012, hoodMat, 0, HH / 2, HD - 0.006, { r: 0.006, b: 0.003, part: part });
    K.pbox(hood, W, HH, 0.012, hoodMat, 0, HH / 2, -HD + 0.006, { r: 0.006, b: 0.003, part: part });
    K.pbox(hood, 0.012, HH, D, hoodMat, HW - 0.006, HH / 2, 0, { r: 0.006, b: 0.003, part: part });
    K.pbox(hood, 0.012, HH, D, hoodMat, -HW + 0.006, HH / 2, 0, { r: 0.006, b: 0.003, part: part });
    K.b(hood, W - 0.04, 0.005, 0.004, M.seam, 0, 0.196, HD + 0.001, { cast: false, part: part });
    [-0.32, -0.16, 0.0, 0.16, 0.30].forEach(function (x) {
      K.bolt(hood, x, 0.270, HD + 0.001, 0.0064, { part: part });
      K.bolt(hood, x, 0.036, HD + 0.001, 0.0064, { part: part });
    });
    K.decal(hood, K.tex('bmPlate'), doorStyle ? 0.200 : 0.230, doorStyle ? 0.042 : 0.048, doorStyle ? -0.200 : -0.150, doorStyle ? 0.244 : 0.236, HD + 0.0015, { part: part });
    K.decal(hood, K.tex('warnSmallC'), 0.110, 0.036, -0.245, 0.120, HD + 0.0015, { part: part });
    K.decal(hood, K.tex('triSticker'), 0.036, 0.036, -0.115, 0.120, HD + 0.0015, { part: part });
    if (doorStyle) {
      // flush service hatch: small turn-latch instead of the protruding drawer handle
      K.pbox(hood, 0.062, 0.052, 0.012, M.steelDark, 0.270, 0.150, HD + 0.004, { r: 0.006, b: 0.003, part: part });
      K.cyl(hood, 0.014, 0.014, 0.016, M.steel, 0.270, 0.150, HD + 0.016, { rx: Math.PI / 2, seg: 14, part: part });
      K.b(hood, 0.040, 0.010, 0.004, M.black, 0.270, 0.150, HD + 0.024, { cast: false, part: part });
    } else {
      K.handle(hood, [0.135, 0.150, HD + 0.002], [0.135, 0.240, HD + 0.002], [0, 0, 1], 0.046, 0.0085, M.steel);
      K.pbox(hood, 0.070, 0.060, 0.010, M.steelDark, 0.135, 0.132, HD + 0.002, { r: 0.004, b: 0.002, part: part });
      K.pbox(hood, 0.070, 0.060, 0.010, M.steelDark, 0.135, 0.258, HD + 0.002, { r: 0.004, b: 0.002, part: part });
    }
    for (let i = 0; i < 5; i++) {
      K.pbox(hood, 0.004, 0.018, 0.140, M.deep, HW + 0.001, 0.085 + i * 0.030, -0.040, { cast: false, part: part });
    }
    K.b(hood, W - 0.05, 0.004, 0.005, M.seam, 0, HH + 0.0005, 0.080, { cast: false, part: part });
    [-0.32, 0.32].forEach(function (x) { [-0.16, 0.0, 0.16].forEach(function (z) { K.bolt(hood, x, HH + 0.0005, z, 0.0062, { axis: 'y', part: part }); }); });

    // LOD used by the cluster view (tower repeated x4~x6): drop the tiny bolt/fitting meshes
    if (lod) pruneSmall(root, 0.045);
    return out;
  }

  /* remove tiny detail meshes from a group (perf LOD for repeated cluster towers) */
  function pruneSmall(group, rMin) {
    const kill = [];
    group.traverse(function (o) {
      if (o.isMesh && o.geometry) {
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        if (o.geometry.boundingSphere && o.geometry.boundingSphere.radius < rMin) kill.push(o);
      }
    });
    kill.forEach(function (o) { if (o.parent) o.parent.remove(o); });
    return kill.length;
  }

  function build(version, opts) {
    const V = version;
    opts = opts || {};
    K.init();
    const paint = M[V.paint] || M.white;
    const g = new THREE.Group();
    g.name = 'CbTower';
    const out = { group: g };

    const TOP = 2.28;
    const TIER = { h1: 0.32, h2: 0.45, h3: 0.58, w1: 1.04, w2: 1.06, w3: 0.96 };
    const Y1 = TOP - TIER.h1 / 2;                 // 2.12  TCP Match (wide match box)
    const Y2 = TOP - TIER.h1 - TIER.h2 / 2;       // 1.735 TCP Coil box (tier 2)
    const Y3 = TOP - TIER.h1 - TIER.h2 - TIER.h3 / 2; // 1.22 Cb lower
    const F1 = 0.48, F2 = 0.50, F3 = 0.47;        // nominal front face z of each tier
    const STACK_BOT = TOP - TIER.h1 - TIER.h2 - TIER.h3; // 0.93

    /* ============================================================
       TIER 1 — TCP Match  (y 1.96 .. 2.28, w 1.04 — full-width box)
       Restored 1:1 with kiyo-cx-p3.png + kiyo-cx-p4.png + tcp-match-box.jpg:
       a wide white/aluminium match box that fills the span between the
       left pillar and the right lift rail (integrated with tiers 2·3),
       with top lifting lugs ×2 and the front WARNING 13.56 MHz sticker.
       (The LSR module + scrubber-exhaust elbow are built below.)
       ============================================================ */
    const tcp = K.pbox(g, TIER.w1, TIER.h1, 0.96, paint, 0, Y1, 0.00, { r: 0.024, b: 0.010, part: 'tcpMatch' });
    tcp.name = 'TCPMatch';
    // top lid plate + front rim
    K.pbox(g, TIER.w1 - 0.020, 0.018, 0.940, paint, 0, TOP + 0.007, 0.00, { r: 0.010, b: 0.004, part: 'tcpMatch' });
    K.pbox(g, TIER.w1 - 0.024, 0.016, 0.036, paint, 0, TOP + 0.006, F1 - 0.016, { r: 0.006, b: 0.003, part: 'tcpMatch' });
    // front door: seam backing + beveled door panel (flush with tiers 2·3)
    K.b(g, TIER.w1 - 0.024, TIER.h1 - 0.034, 0.006, M.seam, 0, Y1, F1 + 0.001, { cast: false, part: 'tcpMatch' });
    K.pbox(g, TIER.w1 - 0.046, TIER.h1 - 0.056, 0.020, paint, 0, Y1, F1 + 0.008, { r: 0.012, b: 0.005, part: 'tcpMatch' });
    const TZ = F1 + 0.0188;                       // door front 0.499 ≈ tier-2 face
    // bottom rail band with bolt row
    K.pbox(g, TIER.w1 - 0.024, 0.026, 0.030, paint, 0, 1.975, F1 + 0.010, { r: 0.008, b: 0.004, part: 'tcpMatch' });
    seamZ(g, TIER.w1 - 0.034, 0.005, 0, 1.990, F1 + 0.0255, 'tcpMatch');
    [-0.44, -0.33, -0.22, -0.11, 0, 0.11, 0.22, 0.33, 0.44].forEach(function (x) {
      K.bolt(g, x, 1.974, F1 + 0.027, 0.0078, { part: 'tcpMatch' });
    });
    // door bolts
    [[-0.475, 2.250], [0.475, 2.250], [-0.475, 2.000], [0.475, 2.000], [-0.475, 2.125], [0.475, 2.125]].forEach(function (b) {
      K.bolt(g, b[0], b[1], TZ + 0.0006, 0.0078, { part: 'tcpMatch' });
    });
    // front labels: WARNING 13.56 MHz centre + small plates
    K.decal(g, K.tex('warnRF'), 0.300, 0.125, 0.030, 2.112, TZ + 0.001, { part: 'tcpMatch' });
    K.decal(g, K.tex('labelStrip'), 0.090, 0.022, -0.400, 2.226, TZ + 0.001, { part: 'tcpMatch' });
    K.decal(g, K.tex('warnSmallC'), 0.150, 0.049, 0.330, 2.204, TZ + 0.001, { part: 'tcpMatch' });
    K.decal(g, K.tex('triSticker'), 0.036, 0.036, 0.448, 2.226, TZ + 0.001, { part: 'tcpMatch' });
    // top lid: louvered vent strip (right) + perforated grille (centre)
    const louv = new THREE.Mesh(new THREE.PlaneGeometry(0.200, 0.140), K.perfMat('ventSlit', 1.7, 0.9));
    louv.rotation.x = -Math.PI / 2; louv.position.set(0.360, TOP + 0.0168, 0.300); louv.userData.part = 'tcpMatch'; g.add(louv);
    const tgrille = new THREE.Mesh(new THREE.PlaneGeometry(0.220, 0.160), K.perfMat('perfGrille', 1.6, 1.2));
    tgrille.rotation.x = -Math.PI / 2; tgrille.position.set(0.170, TOP + 0.0168, 0.170); tgrille.userData.part = 'tcpMatch'; g.add(tgrille);
    // top lifting lugs ×2 (bolted trapezoid plate + steel eye ring)
    function eyeBracket(x) {
      const y0 = TOP + 0.016;
      plateXY(g, [
        [x - 0.042, y0 - 0.030], [x + 0.042, y0 - 0.030], [x + 0.034, y0 + 0.010],
        [x + 0.018, y0 + 0.040], [x - 0.018, y0 + 0.040], [x - 0.034, y0 + 0.010]
      ], 0.014, M.alu, F1 - 0.062, { part: 'tcpMatch', b: 0.004 });
      K.pbox(g, 0.080, 0.010, 0.070, M.alu, x, y0 + 0.004, F1 - 0.062, { r: 0.003, b: 0.002, part: 'tcpMatch' });
      K.torus(g, 0.024, 0.0076, M.steel, x, y0 + 0.050, F1 - 0.062, { part: 'tcpMatch', seg: 22, tub: 8 });
      K.bolt(g, x - 0.018, y0 - 0.012, F1 - 0.054, 0.0064, { part: 'tcpMatch' });
      K.bolt(g, x + 0.018, y0 - 0.012, F1 - 0.054, 0.0064, { part: 'tcpMatch' });
    }
    eyeBracket(-0.430); eyeBracket(0.430);
    // shadow gap where tier-1 meets the wider tier-2 ledge
    K.b(g, TIER.w1 - 0.010, 0.010, 0.030, M.deep, 0, 1.957, F1 - 0.006, { cast: false, part: 'tcpMatch' });

    /* ============================================================
       TIER 2 — TCP Coil Box + front Bias Match hatch  (y 1.51 .. 1.96, w 1.06)
       The box directly under the TCP Match houses the TCP coil; its front
       bay carries the Bias Match module (Lam 832-038915-101):
         · GEN cover ON : flush painted hatch with nameplate & bolts
         · Bias Match focus / GEN cover OFF : hood off → VVC·coil·PCB
       ============================================================ */
    const up = K.pbox(g, TIER.w2, TIER.h2, 0.600, paint, 0, Y2, -0.200, { r: 0.030, b: 0.012, part: 'cb' });
    up.name = 'CbUpper';
    const BAYX = 0.375, BAYY0 = 1.565, BAYY1 = 1.865, BAYZ = 0.50, BAYZ0 = 0.10;
    const BAYZc = (BAYZ + BAYZ0) / 2, BAYD = BAYZ - BAYZ0;
    // front frame strips around the Bias Match bay
    K.pbox(g, TIER.w2, 0.095, BAYD, paint, 0, (BAYY1 + 1.96) / 2, BAYZc, { r: 0.016, b: 0.007, part: 'cb' });          // top strip 1.865..1.96
    K.pbox(g, TIER.w2, 0.055, BAYD, paint, 0, (1.51 + BAYY0) / 2, BAYZc, { r: 0.012, b: 0.005, part: 'cb' });          // bottom strip 1.51..1.565
    K.pbox(g, 0.155, 0.300, BAYD, paint, -(BAYX + 0.53) / 2, 1.715, BAYZc, { r: 0.014, b: 0.006, part: 'cb' });       // left strip
    K.pbox(g, 0.155, 0.300, BAYD, paint, (BAYX + 0.53) / 2, 1.715, BAYZc, { r: 0.014, b: 0.006, part: 'cb' });        // right strip
    // dark recess behind the bay + thin seams around the hatch opening
    K.b(g, 0.760, 0.306, 0.004, M.innerDark, 0, 1.715, BAYZ0 + 0.004, { cast: false, part: 'biasMatch' });
    [BAYY1 + 0.002, BAYY0 - 0.002].forEach(function (y) {
      K.b(g, 0.752, 0.004, 0.006, M.seam, 0, y, BAYZ + 0.001, { cast: false, part: 'cb' });
    });
    [BAYX + 0.002, -BAYX - 0.002].forEach(function (x) {
      K.b(g, 0.004, 0.302, 0.006, M.seam, x, 1.715, BAYZ + 0.001, { cast: false, part: 'cb' });
    });
    // protruding top lip / step ledge under the TCP box + bolts on top
    K.pbox(g, 1.078, 0.030, 0.115, paint, 0, 1.946, 0.452, { r: 0.010, b: 0.005, part: 'cb' });
    [-0.46, -0.32, -0.18, 0.18, 0.32, 0.46].forEach(function (x) {
      K.bolt(g, x, 1.962, 0.477, 0.0078, { axis: 'y', part: 'cb' });
    });
    [-0.465, 0.465].forEach(function (x) {
      [0.30, 0.12, -0.06].forEach(function (z) { K.bolt(g, x, 1.962, z, 0.0078, { axis: 'y', part: 'cb' }); });
    });
    seamZ(g, 1.06, 0.006, 0, 1.935, 0.501, 'cb');
    // top strip labels (yellow + red/yellow + small) & bolts
    K.decal(g, K.tex('warnLabelA'), 0.200, 0.080, -0.345, 1.912, BAYZ + 0.0015, { part: 'cb' });
    K.decal(g, K.tex('dangerLabelB'), 0.210, 0.094, 0.020, 1.912, BAYZ + 0.0015, { part: 'cb' });
    K.decal(g, K.tex('warnSmallC'), 0.130, 0.042, 0.300, 1.914, BAYZ + 0.0015, { part: 'cb' });
    K.decal(g, K.tex('triSticker'), 0.030, 0.030, 0.415, 1.914, BAYZ + 0.0015, { part: 'cb' });
    [-0.490, -0.200, 0.175, 0.490].forEach(function (x) { K.bolt(g, x, 1.935, BAYZ + 0.0012, 0.0068, { part: 'cb' }); });
    // bottom strip bolts
    [-0.460, -0.300, 0.300, 0.460].forEach(function (x) { K.bolt(g, x, 1.540, BAYZ + 0.0012, 0.0068, { part: 'cb' }); });
    // side strips: notes / labels
    K.decal(g, K.tex('whiteNote'), 0.110, 0.048, -0.4525, 1.790, BAYZ + 0.0015, { part: 'cb' });
    K.decal(g, K.tex('triSticker'), 0.030, 0.030, -0.4525, 1.630, BAYZ + 0.0015, { part: 'cb' });
    K.decal(g, K.dynText('TCP COIL', { w: 384, h: 96, bg: '#e9e9e4', color: '#3a3f45', size: 56, weight: '800', border: '#8a9096', borderW: 5 }),
      0.106, 0.027, 0.4525, 1.812, BAYZ + 0.0015, { part: 'cb' });
    K.decal(g, K.tex('warnSmallC'), 0.110, 0.036, 0.4525, 1.700, BAYZ + 0.0015, { part: 'cb' });
    K.decal(g, K.tex('labelStrip'), 0.100, 0.024, 0.4525, 1.630, BAYZ + 0.0015, { part: 'cb' });

    // ---- Bias Match module (Lam 832-038915-101) in the tier-2 front bay ----
    // hood painted like the cover (doorStyle) so cover ON reads as a flush hatch
    const bmDrawer = buildBiasMatchDrawer(g, { scale: 1, lod: !opts.overheadCables, hoodMat: paint, doorStyle: true });
    bmDrawer.group.position.set(0, BAYY0, 0.30);
    out.bmDrawer = bmDrawer; out.bmHood = bmDrawer.hood;

    // bottom-left hinge bracket (trapezoid plate + bolt)
    plateXY(g, [[-0.472, 1.492], [-0.386, 1.492], [-0.392, 1.532], [-0.414, 1.552], [-0.448, 1.552], [-0.464, 1.532]],
      0.030, M.steelDark, F2 + 0.005, { part: 'cb', b: 0.006 });
    K.bolt(g, -0.428, 1.517, F2 + 0.024, 0.0095, { part: 'cb' });
    // bottom-right corner bracket
    plateXY(g, [[0.382, 1.490], [0.506, 1.490], [0.506, 1.528], [0.480, 1.556], [0.428, 1.534]],
      0.032, M.steelDark, F2 + 0.005, { part: 'cb', b: 0.006 });
    K.bolt(g, 0.456, 1.514, F2 + 0.025, 0.010, { part: 'cb' });
    // top-right latch catch on the step ledge
    K.pbox(g, 0.080, 0.022, 0.050, M.steelDark, 0.300, 1.974, 0.470, { r: 0.006, b: 0.003, part: 'cb' });
    K.bolt(g, 0.300, 1.974, 0.4975, 0.0058, { part: 'cb' });
    // right side small D-handle on a mount plate (front corner of the side face)
    K.pbox(g, 0.014, 0.130, 0.070, M.steelDark, 0.532, 1.735, 0.468, { r: 0.006, b: 0.003, part: 'cb' });
    K.handle(g, [0.540, 1.690, 0.468], [0.540, 1.780, 0.468], [1, 0, 0], 0.050, 0.0085, M.steel);
    K.bolt(g, 0.5405, 1.675, 0.468, 0.0058, { axis: 'x', part: 'cb' });
    K.bolt(g, 0.5405, 1.795, 0.468, 0.0058, { axis: 'x', part: 'cb' });
    // bottom overhanging lip + seam shadow + bolts
    K.pbox(g, 1.072, 0.030, 0.055, paint, 0, 1.505, 0.486, { r: 0.010, b: 0.004, part: 'cb' });
    K.b(g, 1.040, 0.024, 0.026, M.deep, 0, 1.492, 0.480, { cast: false, part: 'cb' });
    K.pbox(g, 0.100, 0.026, 0.030, M.steelDark, 0.080, 1.503, 0.517, { r: 0.006, b: 0.003, part: 'cb' });
    K.bolt(g, 0.080, 1.503, 0.533, 0.0058, { part: 'cb' });
    [-0.420, -0.140, 0.270, 0.430].forEach(function (x) { K.bolt(g, x, 1.504, 0.515, 0.007, { part: 'cb' }); });

    /* ============================================================
       TIER 3 — Cb lower (y 0.93 .. 1.51) — two real door panels
       ============================================================ */
    // tier 3 protrudes ~5 cm forward of tier 2 (kiyo-cx-p4.png field step)
    const lo = K.pbox(g, TIER.w3, TIER.h3, 1.04, paint, 0, Y3, 0.01, { r: 0.028, b: 0.012, part: 'cb' });
    lo.name = 'CbLower';
    // dark seam backing (shows through the door gaps and the step notch)
    K.b(g, 0.944, 0.552, 0.008, M.seam, 0, 1.221, 0.529, { cast: false, part: 'cb' });
    // LEFT door: 40% wide at top, with lower-right step extension (L-shape)
    plateXY(g, [
      [-0.472, 0.946], [-0.028, 0.946], [-0.028, 1.047], [-0.095, 1.047],
      [-0.095, 1.494], [-0.472, 1.494]
    ], 0.024, paint, 0.539, { part: 'cb', b: 0.006 });
    // RIGHT door: 60% wide, bottom-left stepped notch (계단식 노치), sits 4 mm proud (단차)
    plateXY(g, [
      [-0.020, 0.946], [0.470, 0.946], [0.470, 1.494], [-0.087, 1.494],
      [-0.087, 1.055], [-0.020, 1.055]
    ], 0.024, paint, 0.543, { part: 'cb', b: 0.006 });
    const LZ = 0.552, RZ = 0.556;

    /* ---- left door details : large perforated vent + EMO button ---- */
    const lmesh = new THREE.Mesh(new THREE.PlaneGeometry(0.280, 0.300), K.perfMat('perfDiamond', 2.9, 3.2));
    lmesh.position.set(-0.265, 1.270, LZ + 0.0012); lmesh.userData.part = 'cb'; g.add(lmesh);
    [[0.286, 0.005, -0.265, 1.422], [0.286, 0.005, -0.265, 1.118]].forEach(function (s) {
      seamZ(g, s[0], s[1], s[2], s[3], LZ + 0.0015, 'cb');
    });
    [[0.005, 0.308, -0.407, 1.270], [0.005, 0.308, -0.123, 1.270]].forEach(function (s) {
      seamZ(g, s[0], s[1], s[2], s[3], LZ + 0.0015, 'cb');
    });
    // EMO button (yellow housing + red mushroom) at the top-left corner of the cover
    K.pbox(g, 0.062, 0.064, 0.030, M.yellow, -0.438, 1.448, LZ + 0.018, { r: 0.008, b: 0.004, part: 'cb' });
    K.cyl(g, 0.030, 0.030, 0.006, M.steel, -0.438, 1.448, LZ + 0.034, { rx: Math.PI / 2, seg: 20, part: 'cb' });
    K.cyl(g, 0.025, 0.025, 0.014, M.red, -0.438, 1.448, LZ + 0.042, { rx: Math.PI / 2, seg: 20, part: 'cb' });
    K.decal(g, K.dynText('E.M.O', { w: 256, h: 96, bg: '#c9241b', color: '#ffffff', size: 60, weight: '900' }),
      0.062, 0.023, -0.360, 1.448, LZ + 0.0018, { part: 'cb' });
    K.decal(g, K.tex('triSticker'), 0.030, 0.030, -0.300, 1.448, LZ + 0.0012, { part: 'cb' });
    K.decal(g, K.tex('labelStrip'), 0.075, 0.019, -0.200, 1.450, LZ + 0.0012, { part: 'cb' });
    K.decal(g, K.tex('lamKiyo'), 0.220, 0.048, -0.335, 1.006, LZ + 0.0012, { part: 'cb' });
    // left door bolts
    [
      [-0.452, 1.470], [-0.112, 1.470], [-0.452, 1.250], [-0.452, 0.965], [-0.062, 1.030],
      [-0.047, 0.966], [-0.200, 0.964], [-0.360, 0.964], [-0.118, 1.070]
    ].forEach(function (b) { K.bolt(g, b[0], b[1], LZ + 0.0015, 0.0078, { part: 'cb' }); });

    /* ---- right door details : perforated vent + labels + rotary lock ---- */
    const rmesh = new THREE.Mesh(new THREE.PlaneGeometry(0.300, 0.270), K.perfMat('perfDiamond', 3.1, 2.9));
    rmesh.position.set(0.150, 1.248, RZ + 0.0012); rmesh.userData.part = 'cb'; g.add(rmesh);
    [[0.306, 0.005, 0.150, 1.385], [0.306, 0.005, 0.150, 1.111]].forEach(function (s) {
      seamZ(g, s[0], s[1], s[2], s[3], RZ + 0.0015, 'cb');
    });
    [[0.005, 0.278, 0.002, 1.248], [0.005, 0.278, 0.298, 1.248]].forEach(function (s) {
      seamZ(g, s[0], s[1], s[2], s[3], RZ + 0.0015, 'cb');
    });
    // top row labels
    K.decal(g, K.tex('dangerLabelB'), 0.170, 0.076, 0.115, 1.440, RZ + 0.0005, { part: 'cb' });
    K.decal(g, K.tex('warnSmallC'), 0.120, 0.040, 0.300, 1.442, RZ + 0.0005, { part: 'cb' });
    // top-left latch tab
    K.pbox(g, 0.030, 0.050, 0.014, M.steelDark, -0.062, 1.468, RZ + 0.001, { r: 0.005, b: 0.003, part: 'cb' });
    K.bolt(g, -0.062, 1.468, RZ + 0.010, 0.0056, { part: 'cb' });
    // door lock: black round rotary latch + screw
    K.cyl(g, 0.030, 0.030, 0.014, M.black, 0.405, 1.290, RZ + 0.006, { rx: Math.PI / 2, seg: 24, part: 'cb' });
    K.torus(g, 0.031, 0.005, M.steelDark, 0.405, 1.290, RZ + 0.013, { tub: 8, seg: 24, part: 'cb' });
    const lockLever = K.pbox(g, 0.078, 0.014, 0.012, M.black, 0.405, 1.290, RZ + 0.016, { r: 0.005, b: 0.003, part: 'cb' });
    lockLever.rotation.z = 0.55;
    K.bolt(g, 0.405, 1.290, RZ + 0.023, 0.0068, { part: 'cb' });
    // right side top corner bracket (trapezoid, wraps the corner)
    plateXY(g, [[0.385, 1.492], [0.478, 1.492], [0.478, 1.462], [0.452, 1.438], [0.400, 1.454]],
      0.030, M.steelDark, 0.536, { part: 'cb', b: 0.006 });
    K.bolt(g, 0.428, 1.468, 0.554, 0.009, { part: 'cb' });
    // right door bolts
    [
      [0.060, 1.470], [0.430, 1.470], [0.455, 1.350], [0.455, 1.190],
      [0.455, 1.110], [0.455, 0.965], [0.300, 0.964], [0.100, 0.964], [0.034, 0.966], [0.250, 1.420]
    ].forEach(function (b) { K.bolt(g, b[0], b[1], RZ + 0.0005, 0.0078, { part: 'cb' }); });
    // right side-face latch bracket near the top-front corner
    K.pbox(g, 0.014, 0.060, 0.070, M.steelDark, 0.482, 1.445, 0.462, { r: 0.005, b: 0.003, part: 'cb' });
    K.bolt(g, 0.490, 1.445, 0.462, 0.0065, { axis: 'x', part: 'cb' });

    /* ============================================================
       SIDE HEATERS & UTILITY BLOCKS  (part 'heaters')
       Chamber wall heater terminal blocks on both sides of the 2·3단
       stack with ceramic terminals, braided heater leads and thermocouple
       sensors; right-front manifold with process manometer gauge, gas
       manifold valves and SSR circuit breaker (kiyo-cx-p3/p4.png).
       ============================================================ */
    const heat = new THREE.Group(); g.add(heat); heat.name = 'Heaters';
    const HEATP = 'heaters', SHX = 0.532;
    function heaterBlock(side, y, z, tag) {
      const s = side, bx = s * (SHX + 0.034);
      K.pbox(heat, 0.068, 0.110, 0.130, M.alu, bx, y, z, { r: 0.010, b: 0.004, part: HEATP });
      for (let i = 0; i < 3; i++) K.pbox(heat, 0.012, 0.092, 0.010, M.aluDark, s * (SHX + 0.070), y, z - 0.036 + i * 0.036, { r: 0.003, b: 0.002, part: HEATP, cast: false });
      // ceramic terminal strip + 2 brass screws
      K.pbox(heat, 0.020, 0.056, 0.070, M.ceramic, s * (SHX + 0.072), y + 0.012, z, { r: 0.004, b: 0.002, part: HEATP });
      K.bolt(heat, s * (SHX + 0.083), y + 0.026, z - 0.018, 0.0052, { axis: 'x', part: HEATP });
      K.bolt(heat, s * (SHX + 0.083), y + 0.026, z + 0.018, 0.0052, { axis: 'x', part: HEATP });
      [[-0.040, -0.046], [0.040, -0.046], [-0.040, 0.046], [0.040, 0.046]].forEach(function (o) {
        K.bolt(heat, s * (SHX + 0.002), y + o[0], z + o[1], 0.0056, { axis: 'x', part: HEATP });
      });
      K.decal(heat, K.dynText(tag, { w: 256, h: 96, bg: '#e8e8e3', color: '#1f2327', size: 50, weight: '800', border: '#555b61', borderW: 4 }),
        0.086, 0.032, s * (SHX + 0.0695), y - 0.034, z, { ry: s * Math.PI / 2, part: HEATP });
    }
    function heaterLead(side, y, z, drop) {
      const s = side;
      K.tube(heat, [[s * (SHX + 0.082), y + 0.030, z - 0.018], [s * (SHX + 0.108), y + 0.008, z - 0.010], [s * (SHX + 0.104), y - 0.050, z + 0.004], [s * (SHX + 0.078), y - drop, z + 0.010]],
        0.0075, M.orange, { segLen: 0.04, radial: 8, part: HEATP });
      K.tube(heat, [[s * (SHX + 0.082), y + 0.030, z + 0.018], [s * (SHX + 0.112), y + 0.002, z + 0.014], [s * (SHX + 0.108), y - 0.060, z + 0.016], [s * (SHX + 0.080), y - drop, z + 0.020]],
        0.0062, M.redCable, { segLen: 0.04, radial: 8, part: HEATP });
    }
    function thermocouple(side, y, z) {
      const s = side;
      K.pbox(heat, 0.040, 0.030, 0.030, M.steel, s * (SHX + 0.022), y, z, { r: 0.006, b: 0.003, part: HEATP });
      K.cyl(heat, 0.011, 0.011, 0.036, M.brass, s * (SHX + 0.050), y, z, { rz: Math.PI / 2, seg: 12, part: HEATP });
      K.pbox(heat, 0.026, 0.020, 0.026, M.yellow, s * (SHX + 0.079), y + 0.006, z, { r: 0.004, b: 0.002, part: HEATP });
      K.tube(heat, [[s * (SHX + 0.090), y + 0.004, z], [s * (SHX + 0.102), y - 0.060, z + 0.008], [s * (SHX + 0.082), y - 0.150, z + 0.012]], 0.0048, M.whiteCable, { segLen: 0.04, radial: 6, part: HEATP });
    }
    // LEFT side (seen in the field-angle view)
    heaterBlock(-1, 1.820, 0.350, 'HEATER 1'); heaterLead(-1, 1.820, 0.350, 0.110);
    heaterBlock(-1, 1.670, 0.350, 'HEATER 2'); heaterLead(-1, 1.670, 0.350, 0.110);
    heaterBlock(-1, 1.380, 0.350, 'HEATER 3'); heaterLead(-1, 1.380, 0.350, 0.130);
    heaterBlock(-1, 1.180, 0.350, 'HEATER 4'); heaterLead(-1, 1.180, 0.350, 0.120);
    thermocouple(-1, 1.520, 0.420); thermocouple(-1, 1.060, 0.420);
    K.cyl(heat, 0.013, 0.013, 0.930, M.greyPanel, -0.556, 1.420, 0.252, { seg: 12, part: HEATP });
    [1.040, 1.260, 1.520, 1.700, 1.860].forEach(function (y) {
      K.pbox(heat, 0.040, 0.022, 0.026, M.greyPanel, -0.546, y, 0.252, { r: 0.005, b: 0.003, part: HEATP, cast: false });
    });
    // RIGHT side
    heaterBlock(1, 1.820, 0.320, 'HEATER 5'); heaterLead(1, 1.820, 0.320, 0.110);
    heaterBlock(1, 1.090, 0.360, 'HEATER 6'); heaterLead(1, 1.090, 0.360, 0.120);
    thermocouple(1, 1.690, 0.440); thermocouple(1, 1.220, 0.440);
    K.cyl(heat, 0.013, 0.013, 0.930, M.greyPanel, 0.556, 1.420, 0.250, { seg: 12, part: HEATP });
    [1.060, 1.220, 1.480, 1.720, 1.870].forEach(function (y) {
      K.pbox(heat, 0.040, 0.022, 0.026, M.greyPanel, 0.546, y, 0.250, { r: 0.005, b: 0.003, part: HEATP, cast: false });
    });
    // ---- right-front utility manifold : process manometer + gas valve block ----
    (function () {
      const MUZ = 0.375, MUX = SHX + 0.046;
      K.pbox(heat, 0.018, 0.190, 0.190, M.steelDark, SHX + 0.009, 1.640, MUZ, { r: 0.006, b: 0.003, part: HEATP });
      K.pbox(heat, 0.060, 0.050, 0.130, M.brass, MUX, 1.600, MUZ, { r: 0.008, b: 0.004, part: HEATP });
      [MUZ - 0.045, MUZ + 0.045].forEach(function (z) {
        K.cyl(heat, 0.019, 0.019, 0.030, M.steel, MUX, 1.634, z, { seg: 14, part: HEATP });
        K.cyl(heat, 0.025, 0.025, 0.012, M.red, MUX, 1.654, z, { seg: 16, part: HEATP });
      });
      K.cyl(heat, 0.011, 0.011, 0.044, M.brass, MUX, 1.660, MUZ, { seg: 12, part: HEATP });
      K.cyl(heat, 0.050, 0.050, 0.030, M.steelDark, MUX + 0.008, 1.706, MUZ, { rz: Math.PI / 2, seg: 24, part: HEATP });
      K.decal(heat, K.tex('manoGauge'), 0.088, 0.088, MUX + 0.0245, 1.706, MUZ, { ry: Math.PI / 2, part: HEATP });
      K.tube(heat, [[MUX, 1.578, MUZ], [MUX + 0.004, 1.540, MUZ - 0.02], [SHX + 0.034, 1.500, MUZ - 0.04], [SHX + 0.026, 1.420, MUZ - 0.04]], 0.0085, M.steel, { segLen: 0.05, radial: 8, part: HEATP });
    })();
    // ---- SSR circuit breaker block (right side, tier-3 top) ----
    (function () {
      const SX = SHX + 0.036, SY = 1.365, SZ = 0.350;
      K.pbox(heat, 0.068, 0.150, 0.170, M.dark, SX, SY, SZ, { r: 0.010, b: 0.004, part: HEATP });
      for (let i = 0; i < 6; i++) K.pbox(heat, 0.010, 0.120, 0.010, M.alu, SHX + 0.064, SY, SZ - 0.062 + i * 0.025, { r: 0.003, b: 0.002, part: HEATP, cast: false });
      [0.048, 0.0, -0.048].forEach(function (dz) {
        K.pbox(heat, 0.014, 0.046, 0.030, M.whiteCable, SHX + 0.073, SY, SZ + dz, { r: 0.003, b: 0.002, part: HEATP });
        K.pbox(heat, 0.016, 0.016, 0.012, M.black, SHX + 0.079, SY + 0.012, SZ + dz, { r: 0.002, b: 0.001, part: HEATP });
      });
      K.decal(heat, K.dynText('SSR BREAKER', { w: 384, h: 96, bg: '#f0c41d', color: '#141414', size: 48, weight: '900', border: '#141414', borderW: 6 }),
        0.098, 0.028, SHX + 0.0715, SY + 0.056, SZ, { ry: Math.PI / 2, part: HEATP });
      K.tube(heat, [[SHX + 0.050, SY - 0.070, SZ - 0.02], [SHX + 0.032, SY - 0.140, SZ - 0.02], [SHX + 0.022, SY - 0.230, SZ - 0.03]], 0.008, M.rubber, { segLen: 0.05, radial: 8, part: HEATP });
    })();

    /* ============================================================
       LEFT PILLAR  (full-height frame column)
       ============================================================ */
    const lp = new THREE.Group(); g.add(lp); lp.name = 'LeftPillar';
    const LPX = -0.625, LPW = 0.22, LPZ = -0.05;
    const LFZ = LPZ + 0.27;                       // 0.22 pillar front
    K.pbox(lp, LPW, 2.50, 0.54, paint, LPX, 1.25, LPZ, { r: 0.020, b: 0.010, part: 'cb' });
    K.pbox(lp, LPW + 0.016, 0.040, 0.556, paint, LPX, 2.500, LPZ, { r: 0.010, b: 0.003, part: 'cb' });
    // subtle vertical seam lines on the front face
    K.b(lp, 0.004, 2.26, 0.004, M.seam, LPX - 0.088, 1.24, LFZ + 0.0015, { cast: false, part: 'cb' });
    K.b(lp, 0.004, 2.26, 0.004, M.seam, LPX + 0.088, 1.24, LFZ + 0.0015, { cast: false, part: 'cb' });
    // big red+yellow DANGER board + top / bottom small labels
    K.decal(lp, K.tex('dangerBig'), 0.200, 0.300, LPX, 1.740, LFZ + 0.002, { part: 'cb' });
    K.decal(lp, K.tex('warnLabelA'), 0.170, 0.068, LPX, 2.135, LFZ + 0.002, { part: 'cb' });
    K.decal(lp, K.tex('whiteNote'), 0.152, 0.082, LPX, 2.345, LFZ + 0.002, { part: 'cb' });
    K.decal(lp, K.tex('warnSmallC'), 0.128, 0.042, LPX + 0.012, 2.238, LFZ + 0.002, { part: 'cb' });
    K.decal(lp, K.tex('triSticker'), 0.028, 0.028, LPX - 0.070, 2.238, LFZ + 0.002, { part: 'cb' });
    K.decal(lp, K.tex('labelStrip'), 0.105, 0.025, LPX, 1.475, LFZ + 0.002, { part: 'cb' });
    K.decal(lp, K.tex('whiteNote'), 0.130, 0.070, LPX, 1.120, LFZ + 0.002, { part: 'cb' });
    // bolts
    [-0.086, 0.086].forEach(function (dx) {
      [0.985, 1.400, 1.560, 2.010, 2.420].forEach(function (y) { K.bolt(lp, LPX + dx, y, LFZ + 0.002, 0.0072, { part: 'cb' }); });
    });
    K.bolt(lp, LPX, 0.800, LFZ + 0.002, 0.0072, { part: 'cb' });
    // vertical grey conduit on the pillar's right front edge with clamps
    K.cyl(lp, 0.013, 0.013, 2.08, M.greyPanel, -0.523, 1.16, 0.228, { seg: 12, part: 'cb' });
    [0.42, 0.86, 1.24, 1.66, 2.06, 2.42].forEach(function (y) {
      K.pbox(lp, 0.046, 0.024, 0.030, M.greyPanel, -0.523, y, 0.226, { r: 0.006, b: 0.003, cast: false, part: 'cb' });
    });
    // black power cable running down the pillar front-right edge with cable ties / clamps
    const lpCab = [[-0.556, 2.50, 0.150], [-0.552, 2.30, 0.212], [-0.548, 1.95, 0.238], [-0.548, 1.55, 0.238],
      [-0.548, 1.15, 0.238], [-0.546, 0.86, 0.242], [-0.532, 0.60, 0.300], [-0.505, 0.40, 0.372], [-0.470, 0.30, 0.418]];
    K.tube(lp, lpCab, 0.0155, M.rubber, { segLen: 0.07, radial: 10, part: 'cb' });
    [2.226, 1.88, 1.52, 1.16, 0.90].forEach(function (y) {
      K.pbox(lp, 0.052, 0.020, 0.034, M.greyPanel, -0.548, y, 0.224, { r: 0.005, b: 0.003, cast: false, part: 'cb' });
    });
    // top box (grey) with rivets, label — sits proud at the pillar front
    K.pbox(lp, 0.200, 0.360, 0.440, M.greyPanel, LPX, 2.690, -0.010, { r: 0.016, b: 0.008, part: 'cb' });
    // finished top cap over the pillar box + alum trim plate + top bolts
    K.pbox(lp, 0.214, 0.030, 0.456, paint, LPX, 2.886, -0.010, { r: 0.012, b: 0.006, part: 'cb' });
    K.pbox(lp, 0.228, 0.012, 0.470, M.alu, LPX, 2.904, -0.010, { r: 0.006, b: 0.003, part: 'cb' });
    [-0.060, 0.060].forEach(function (dx) {
      [0.070, -0.090].forEach(function (dz) { K.bolt(lp, LPX + dx, 2.911, dz, 0.006, { axis: 'y', part: 'cb' }); });
    });
    // top valve / sensor manifold block on the pillar cap (protruding block in the drawing)
    K.pbox(lp, 0.100, 0.050, 0.120, M.steelDark, LPX + 0.040, 2.935, 0.060, { r: 0.010, b: 0.004, part: 'cb' });
    K.cyl(lp, 0.016, 0.016, 0.040, M.brass, LPX + 0.040, 2.980, 0.060, { seg: 14, part: 'cb' });
    K.torus(lp, 0.020, 0.006, M.steel, LPX + 0.040, 3.002, 0.060, { rx: Math.PI / 2, seg: 18, tub: 7, part: 'cb' });
    K.pbox(lp, 0.028, 0.022, 0.020, M.redCable, LPX + 0.078, 2.936, 0.060, { r: 0.005, b: 0.002, part: 'cb' });
    K.bolt(lp, LPX + 0.010, 2.936, 0.121, 0.005, { part: 'cb' });
    K.decal(lp, K.tex('labelStrip'), 0.070, 0.018, LPX - 0.010, 2.936, 0.121, { part: 'cb' });
    // angled gusset brackets tying the pillar top to the top box / cross beam
    plateXY(lp, [[LPX + 0.060, 2.518], [LPX + 0.108, 2.518], [LPX + 0.108, 2.556], [LPX + 0.086, 2.584], [LPX + 0.060, 2.570]], 0.020, M.steelDark, 0.170, { part: 'cb', b: 0.005 });
    K.bolt(lp, LPX + 0.086, 2.548, 0.181, 0.0064, { part: 'cb' });
    [-0.070, -0.024, 0.022, 0.068].forEach(function (dx) { K.bolt(lp, LPX + dx, 2.532, 0.212, 0.0056, { part: 'cb' }); });
    K.decal(lp, K.tex('labelStrip'), 0.070, 0.018, LPX, 2.610, 0.2125, { part: 'cb' });
    // brass fitting + vertical brass pipe + thin copper cap + thin black cable
    K.cyl(lp, 0.022, 0.022, 0.020, M.brass, LPX - 0.055, 2.920, -0.010, { seg: 16, part: 'cb' });
    K.cyl(lp, 0.015, 0.015, 0.150, M.brass, LPX - 0.055, 3.005, -0.010, { seg: 16, part: 'cb' });
    K.cyl(lp, 0.021, 0.021, 0.014, M.brass, LPX - 0.055, 2.968, -0.010, { seg: 16, part: 'cb' });
    K.cyl(lp, 0.010, 0.010, 0.022, M.copper, LPX - 0.055, 3.088, -0.010, { seg: 12, part: 'cb' });
    K.tube(lp, [[LPX - 0.042, 3.066, -0.010], [LPX - 0.010, 3.084, 0.010], [LPX + 0.036, 3.016, 0.030],
      [LPX + 0.072, 2.931, 0.040], [LPX + 0.080, 2.866, 0.080]], 0.007, M.rubber, { segLen: 0.05, radial: 8, part: 'cb' });
    // small label on pillar left side face
    K.decal(lp, K.tex('warnSmallC'), 0.070, 0.050, LPX - LPW / 2 - 0.002, 2.360, 0.030, { ry: -Math.PI / 2, part: 'cb' });
    // base plate
    K.pbox(lp, 0.30, 0.04, 0.62, M.steelDark, LPX, 0.02, LPZ, { r: 0.01, b: 0.005 });

    /* ============================================================
       RIGHT LIFT PILLAR
       ============================================================ */
    const rail = new THREE.Group(); g.add(rail); rail.name = 'LiftRail';
    const RX = 0.645;
    K.pbox(rail, 0.190, 2.120, 0.560, paint, RX, 1.800, -0.040, { r: 0.018, b: 0.010, part: 'liftRail' });
    K.pbox(rail, 0.190, 2.080, 0.028, paint, RX, 1.800, 0.240, { r: 0.010, b: 0.005, part: 'liftRail' });
    K.pbox(rail, 0.212, 0.034, 0.580, paint, RX, 2.860, -0.040, { r: 0.010, b: 0.005, part: 'liftRail' });
    // finished top cap housing + trim plate + bolts (no cut-off top)
    K.pbox(rail, 0.228, 0.050, 0.596, paint, RX, 2.900, -0.040, { r: 0.016, b: 0.006, part: 'liftRail' });
    K.pbox(rail, 0.180, 0.060, 0.440, paint, RX, 2.952, -0.060, { r: 0.020, b: 0.008, part: 'liftRail' });
    K.pbox(rail, 0.192, 0.012, 0.452, M.alu, RX, 2.986, -0.060, { r: 0.005, b: 0.003, part: 'liftRail' });
    [-0.060, 0.060].forEach(function (dx) {
      [0.080, -0.160].forEach(function (dz) { K.bolt(rail, RX + dx, 2.993, dz, 0.006, { axis: 'y', part: 'liftRail' }); });
    });
    // side bracket arm tying the lift pillar to the upper cross beam
    K.pbox(rail, 0.024, 0.100, 0.150, M.alu, 0.556, 2.465, -0.135, { r: 0.006, b: 0.003, part: 'liftRail' });
    K.bolt(rail, 0.568, 2.465, -0.135, 0.0064, { axis: 'x', part: 'liftRail' });
    // 2-row dark vertical rail slots + metallic rail lines
    [-0.042, 0.042].forEach(function (dx) {
      K.pbox(rail, 0.022, 1.900, 0.012, M.black, RX + dx, 1.770, 0.256, { r: 0.004, b: 0.003, part: 'liftRail', cast: false });
      K.b(rail, 0.008, 1.920, 0.008, M.steelDark, RX + dx - 0.020, 1.770, 0.2585, { cast: false, part: 'liftRail' });
      K.b(rail, 0.008, 1.920, 0.008, M.steelDark, RX + dx + 0.020, 1.770, 0.2585, { cast: false, part: 'liftRail' });
    });
    // white square lift drive / control box (enlarged to drawing proportion) + top knob
    K.pbox(rail, 0.310, 0.400, 0.250, paint, RX, 1.760, 0.355, { r: 0.030, b: 0.014, part: 'liftRail' });
    K.pbox(rail, 0.130, 0.090, 0.130, paint, RX + 0.055, 1.985, 0.400, { r: 0.022, b: 0.008, part: 'liftRail' });
    K.decal(rail, K.tex('labelStrip'), 0.095, 0.024, RX, 1.602, 0.4815, { part: 'liftRail' });
    [[RX - 0.120, 1.912], [RX + 0.120, 1.912], [RX - 0.120, 1.606], [RX + 0.120, 1.606]].forEach(function (b) {
      K.bolt(rail, b[0], b[1], 0.4815, 0.0072, { part: 'liftRail' });
    });
    // hose gland fittings on the top of the drive box (hose bundle lands here)
    [[0.600, 0.410, 0.018], [0.634, 0.392, 0.014], [0.570, 0.398, 0.013]].forEach(function (gl) {
      K.cyl(rail, gl[2], gl[2], 0.036, M.steelDark, gl[0], 1.978, gl[1], { seg: 14, part: 'liftRail' });
      K.torus(rail, gl[2] + 0.002, 0.0035, M.brass, gl[0], 1.996, gl[1], { rx: Math.PI / 2, seg: 16, tub: 6, part: 'liftRail' });
    });
    // ribbed white block under the drive box
    K.pbox(rail, 0.180, 0.105, 0.130, paint, RX, 1.475, 0.325, { r: 0.018, b: 0.007, part: 'liftRail' });
    [-0.050, -0.018, 0.014, 0.046].forEach(function (dx) {
      K.pbox(rail, 0.014, 0.082, 0.012, M.greyPanel, RX + dx, 1.475, 0.393, { r: 0.003, b: 0.002, cast: false, part: 'liftRail' });
    });
    // small white square connector block below + thin white cable loop
    K.pbox(rail, 0.070, 0.070, 0.055, M.whiteCable, RX - 0.062, 1.335, 0.300, { r: 0.012, b: 0.006, part: 'liftRail' });
    K.bolt(rail, RX - 0.062, 1.335, 0.329, 0.006, { part: 'liftRail' });
    K.tube(rail, [[RX - 0.062, 1.300, 0.310], [RX - 0.078, 1.200, 0.312], [RX - 0.020, 1.140, 0.318],
      [RX + 0.055, 1.180, 0.318], [RX + 0.078, 1.300, 0.312], [RX + 0.072, 1.420, 0.302]], 0.010, M.whiteCable,
      { segLen: 0.06, radial: 8, part: 'liftRail' });
    // grey conduit along the right edge with clamps
    K.cyl(rail, 0.013, 0.013, 1.300, M.greyPanel, RX + 0.085, 2.160, 0.248, { seg: 10, part: 'liftRail' });
    [2.080, 2.780].forEach(function (y) {
      K.pbox(rail, 0.045, 0.026, 0.030, M.greyPanel, RX + 0.085, y, 0.248, { r: 0.006, b: 0.004, cast: false, part: 'liftRail' });
    });

    // lower lift column
    const lc = new THREE.Group(); rail.add(lc); lc.name = 'LowerLiftColumn';
    const LCX = 0.585;
    // upper box y 0.46..0.92 with dense vertical slit grille
    K.pbox(lc, 0.260, 0.460, 0.400, paint, LCX, 0.690, 0.310, { r: 0.022, b: 0.012, part: 'liftRail' });
    K.pbox(lc, 0.280, 0.028, 0.420, paint, LCX, 0.935, 0.310, { r: 0.010, b: 0.005, part: 'liftRail' });
    const lv = new THREE.Mesh(new THREE.PlaneGeometry(0.210, 0.405), K.perfMat('ventDense', 1, 1));
    lv.position.set(LCX, 0.700, 0.5118); lv.userData.part = 'liftRail'; lc.add(lv);
    K.bolt(lc, LCX - 0.105, 0.900, 0.512, 0.0068, { part: 'liftRail' });
    K.bolt(lc, LCX + 0.105, 0.900, 0.512, 0.0068, { part: 'liftRail' });
    // lower box y 0.08..0.46 with LIFT CONTROL gauge block
    K.pbox(lc, 0.230, 0.380, 0.360, paint, LCX, 0.270, 0.300, { r: 0.020, b: 0.010, part: 'liftRail' });
    K.decal(lc, K.tex('gaugeBlock'), 0.190, 0.240, LCX, 0.292, 0.4818, { part: 'liftRail' });
    K.mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.007, 12).rotateX(Math.PI / 2), M.ledRed, LCX + 0.070, 0.400, 0.485, { parent: lc, cast: false, part: 'liftRail' });
    [[LCX - 0.095, 0.440], [LCX + 0.095, 0.440], [LCX - 0.095, 0.115], [LCX + 0.095, 0.115]].forEach(function (b) {
      K.bolt(lc, b[0], b[1], 0.482, 0.0066, { part: 'liftRail' });
    });
    K.decal(lc, K.tex('labelStrip'), 0.110, 0.026, LCX, 0.448, 0.482, { part: 'liftRail' });
    // brown floor mount + silver latch lever on a mount plate
    K.pbox(lc, 0.320, 0.060, 0.460, M.brownMount, LCX, 0.030, 0.300, { r: 0.012, b: 0.006, part: 'liftRail' });
    K.pbox(lc, 0.150, 0.045, 0.014, M.steelDark, LCX, 0.100, 0.505, { r: 0.006, b: 0.003, part: 'liftRail' });
    K.handle(lc, [LCX - 0.050, 0.096, 0.512], [LCX + 0.050, 0.096, 0.512], [0, 0, 1], 0.036, 0.009, M.steel);
    K.bolt(lc, LCX - 0.120, 0.060, 0.528, 0.008, { part: 'liftRail' });
    K.bolt(lc, LCX + 0.120, 0.060, 0.528, 0.008, { part: 'liftRail' });

    /* ============================================================
       LOWER OPEN FRAME (y 0 .. 0.93)
       ============================================================ */
    K.b(g, 0.96, 0.05, 0.96, M.dark, 0, 0.025, -0.02);
    K.b(g, 0.94, 0.86, 0.02, M.innerDark, 0, 0.48, -0.50);
    K.pbox(g, 0.96, 0.06, 0.96, paint, 0, STACK_BOT - 0.01, -0.02, { r: 0.015, b: 0.010 });
    // side frame rails
    K.pbox(g, 0.026, 0.86, 0.94, paint, 0.468, 0.48, -0.02, { r: 0.008, b: 0.004, part: 'cb' });
    K.pbox(g, 0.026, 0.86, 0.90, paint, -0.492, 0.48, -0.02, { r: 0.008, b: 0.004, part: 'cb' });

    /* ---- lower-left pedestal (labels + vent + floor mount) ---- */
    const ped = new THREE.Group(); g.add(ped); ped.name = 'LowerLeftPedestal';
    const PX = -0.425;
    K.pbox(ped, 0.155, 0.860, 0.300, paint, PX, 0.480, 0.300, { r: 0.016, b: 0.008, part: 'cb' });
    K.pbox(ped, 0.170, 0.024, 0.320, paint, PX, 0.905, 0.300, { r: 0.008, b: 0.004, part: 'cb' });
    const PZF = 0.452;
    K.decal(ped, K.tex('dangerLabelB'), 0.128, 0.060, PX, 0.778, PZF, { part: 'cb' });
    K.decal(ped, K.tex('warnSmallC'), 0.118, 0.038, PX, 0.722, PZF, { part: 'cb' });
    const pv = new THREE.Mesh(new THREE.PlaneGeometry(0.115, 0.090), K.perfMat('ventSlit', 1, 1));
    pv.position.set(PX, 0.635, PZF); pv.userData.part = 'cb'; ped.add(pv);
    K.decal(ped, K.tex('whiteNote'), 0.115, 0.095, PX, 0.470, PZF, { part: 'cb' });
    [[-0.062, 0.470], [0.062, 0.470], [-0.062, 0.860], [0.062, 0.860], [-0.062, 0.150], [0.062, 0.150]].forEach(function (b) {
      K.bolt(ped, PX + b[0], b[1], PZF, 0.0064, { part: 'cb' });
    });
    K.pbox(ped, 0.190, 0.036, 0.320, M.brownMount, PX, 0.018, 0.300, { r: 0.010, b: 0.005, part: 'cb' });

    /* ---- Lower ESC assembly + TMP (centre stack under the chamber) ----
       NOTE: the black upper drum + maroon band cylinder is the lower ESC
       assembly / turbomolecular pump stack — NOT the Bias Match.          */
    const core = new THREE.Group(); g.add(core); out.core = core;
    const BX = 0.04, BZ = -0.02;
    // black upper drum (0.62 .. 0.905) with thick top flange ring
    K.lathe(core, [[0.001, 0.620], [0.205, 0.620], [0.212, 0.635], [0.212, 0.862], [0.238, 0.872], [0.240, 0.900], [0.226, 0.906], [0.001, 0.906]],
      40, M.black, BX, 0, BZ, { part: 'turbopump' });
    K.torus(core, 0.2135, 0.0075, M.steelDark, BX, 0.700, BZ, { rx: Math.PI / 2, cast: false, part: 'turbopump' });
    K.torus(core, 0.2405, 0.007, M.steelDark, BX, 0.886, BZ, { rx: Math.PI / 2, cast: false, seg: 40, part: 'turbopump' });
    // bolts on the top flange ring (front arc)
    [-0.14, -0.07, 0.0, 0.07, 0.14].forEach(function (dx) {
      K.bolt(core, BX + dx, 0.888, BZ + Math.sqrt(Math.max(0.01, 0.240 * 0.240 - dx * dx)), 0.0065, { part: 'turbopump' });
    });
    // maroon double-band cylinder (0.44 .. 0.62) — TMP banded section
    K.lathe(core, [[0.196, 0.440], [0.216, 0.452], [0.218, 0.500], [0.204, 0.505], [0.204, 0.515], [0.218, 0.520],
      [0.218, 0.605], [0.198, 0.620]], 40, M.maroon, BX, 0, BZ, { part: 'turbopump' });
    // silver clamp bands on the maroon cylinder + front lugs with bolt
    [0.456, 0.510, 0.602].forEach(function (y) {
      K.torus(core, 0.221, 0.0105, M.steel, BX, y, BZ, { rx: Math.PI / 2, cast: false, seg: 40, part: 'turbopump' });
      K.pbox(core, 0.040, 0.026, 0.018, M.steel, BX + 0.055, y, BZ + 0.214, { r: 0.003, b: 0.002, part: 'turbopump' });
      K.bolt(core, BX + 0.055, y, BZ + 0.2235, 0.0055, { part: 'turbopump' });
      K.pbox(core, 0.036, 0.022, 0.016, M.steel, BX - 0.135, y, BZ + 0.180, { r: 0.003, b: 0.002, part: 'turbopump' });
    });
    // lower dark TMP body (0.250 .. 0.445) down to the intake flange
    K.lathe(core, [[0.001, 0.250], [0.110, 0.250], [0.148, 0.268], [0.158, 0.300], [0.158, 0.402], [0.166, 0.418], [0.175, 0.432], [0.175, 0.445]],
      36, M.innerDark, BX, 0, BZ, { part: 'turbopump' });
    K.torus(core, 0.160, 0.0075, M.steelDark, BX, 0.300, BZ, { rx: Math.PI / 2, cast: false, part: 'turbopump' });
    K.torus(core, 0.177, 0.0065, M.steelDark, BX, 0.430, BZ, { rx: Math.PI / 2, cast: false, part: 'turbopump' });
    K.cyl(core, 0.110, 0.110, 0.022, M.steelDark, BX, 0.244, BZ, { seg: 24, part: 'turbopump' });
    // labels on the black drum (front face)
    const BF = BZ + 0.2145;
    K.decal(core, K.tex('triSticker'), 0.042, 0.042, BX - 0.082, 0.812, BF, { part: 'turbopump' });
    K.decal(core, K.tex('goldLabel'), 0.048, 0.040, BX - 0.008, 0.812, BF, { part: 'turbopump' });
    K.decal(core, K.tex('warnLabelA'), 0.110, 0.042, BX + 0.070, 0.800, BF, { part: 'turbopump' });
    K.decal(core, K.tex('dangerLabelB'), 0.096, 0.044, BX - 0.045, 0.752, BF, { part: 'turbopump' });
    K.decal(core, K.tex('triSticker'), 0.040, 0.040, BX + 0.068, 0.742, BF, { part: 'turbopump' });

    /* ---- Foreline : TMP outlet → isolation gate valve → down pipe,
       foreline manometer on a riser (kiyo-cx-p3.png "Turbo pump foreline,
       isolation valves, and manometers / Foreline manometer").
       (The Bias Match drawer no longer sits in the lower frame.)           ---- */
    const FVX = -0.185, FVY = 0.300, FVZ = 0.085;
    // outlet stub from the TMP body to the left
    K.tube(core, [[BX - 0.060, 0.305, BZ + 0.010], [-0.030, 0.302, 0.020], [-0.095, 0.300, 0.060], [FVX + 0.075, FVY, FVZ]], 0.052, M.steel, { segLen: 0.05, radial: 14, part: 'turbopump' });
    K.torus(core, 0.056, 0.008, M.steelDark, -0.030, 0.302, 0.020, { ry: Math.PI / 2, seg: 20, part: 'turbopump' });
    // gate valve : flanged cast body + vertical actuator
    K.pbox(core, 0.130, 0.150, 0.150, M.dark, FVX, FVY, FVZ, { r: 0.022, b: 0.008, part: 'turbopump' });
    [FVX + 0.076, FVX - 0.076].forEach(function (x) {
      K.cyl(core, 0.082, 0.082, 0.020, M.steel, x, FVY, FVZ, { rz: Math.PI / 2, seg: 22, part: 'turbopump' });
      [0, 90, 180, 270].forEach(function (deg) {
        const a = deg * Math.PI / 180;
        K.bolt(core, x + (x > FVX ? 0.011 : -0.011), FVY + Math.sin(a) * 0.066, FVZ + Math.cos(a) * 0.066, 0.0058, { axis: 'x', part: 'turbopump' });
      });
    });
    K.cyl(core, 0.046, 0.046, 0.120, M.steelDark, FVX, FVY + 0.135, FVZ, { seg: 18, part: 'turbopump' });
    K.cyl(core, 0.054, 0.054, 0.022, M.alu, FVX, FVY + 0.204, FVZ, { seg: 18, part: 'turbopump' });
    K.pbox(core, 0.050, 0.030, 0.050, M.yellow, FVX, FVY + 0.226, FVZ, { r: 0.008, b: 0.003, part: 'turbopump' });
    K.decal(core, K.tex('labelStrip'), 0.080, 0.020, FVX, FVY - 0.010, FVZ + 0.0765, { part: 'turbopump' });
    // pipe after the valve turning down to the floor flange
    K.tube(core, [[FVX - 0.086, FVY, FVZ], [-0.300, 0.296, 0.085], [-0.345, 0.250, 0.085], [-0.362, 0.170, 0.085], [-0.365, 0.070, 0.085], [-0.365, 0.030, 0.085]], 0.050, M.steel, { segLen: 0.05, radial: 14, part: 'turbopump' });
    K.cyl(core, 0.066, 0.066, 0.020, M.steelDark, -0.365, 0.020, 0.085, { seg: 20, part: 'turbopump' });
    K.torus(core, 0.054, 0.007, M.steelDark, -0.300, 0.296, 0.085, { rz: Math.PI / 2, seg: 18, part: 'turbopump' });
    // foreline manometer : riser pipe + round gauge
    const FMX = -0.075, FMZ = 0.070;
    K.tube(core, [[FMX, 0.318, 0.040], [FMX, 0.420, 0.060], [FMX, 0.590, FMZ]], 0.011, M.brass, { segLen: 0.05, radial: 10, part: 'turbopump' });
    K.cyl(core, 0.050, 0.050, 0.028, M.steelDark, FMX, 0.640, FMZ + 0.018, { rx: Math.PI / 2, seg: 24, part: 'turbopump' });
    K.decal(core, K.tex('manoGauge'), 0.088, 0.088, FMX, 0.640, FMZ + 0.0335, { part: 'turbopump' });
    K.cyl(core, 0.013, 0.013, 0.020, M.brass, FMX, 0.640, FMZ + 0.002, { rx: Math.PI / 2, seg: 12, part: 'turbopump' });

    /* ---- thick grey insulated pipe descending on the left (+ black tape rings) ---- */
    const pipePts = [[-0.355, 0.930, 0.195], [-0.345, 0.780, 0.295], [-0.310, 0.600, 0.338], [-0.262, 0.450, 0.330],
      [-0.215, 0.385, 0.235], [-0.150, 0.350, 0.150], [-0.085, 0.340, 0.060]];
    K.tube(core, pipePts, 0.076, M.greySleeve, { segLen: 0.045, radial: 16, part: 'pipe' });
    ribs(core, pipePts, 0.078, 0.0075, M.greySleeve, 9, { part: 'pipe', seg: 22 });
    ringsAt(core, pipePts, 0.0785, 0.0145, M.rubber, [0.16, 0.50, 0.82], { part: 'pipe', seg: 22 });
    // secondary thinner insulated line behind
    const pipe2 = [[-0.450, 0.900, 0.080], [-0.430, 0.700, 0.140], [-0.385, 0.450, 0.130], [-0.345, 0.210, 0.060]];
    K.tube(core, pipe2, 0.028, M.greySleeve, { segLen: 0.05, radial: 10, part: 'pipe' });
    ribs(core, pipe2, 0.0295, 0.0065, M.greySleeve, 7, { part: 'pipe', seg: 16 });

    /* ---- interior cable bundle of the lower frame ---- */
    [
      [[BX + 0.05, 0.380, BZ + 0.12], [0.14, 0.400, 0.24], [0.16, 0.445, 0.44], [0.10, 0.470, 0.62]],
      [[BX + 0.11, 0.380, BZ + 0.10], [0.24, 0.400, 0.22], [0.28, 0.455, 0.40], [0.18, 0.470, 0.62]],
      [[BX - 0.03, 0.380, BZ + 0.14], [0.02, 0.420, 0.30], [0.04, 0.475, 0.50], [0.02, 0.500, 0.62]],
      [[BX - 0.11, 0.380, BZ + 0.10], [-0.12, 0.430, 0.20], [-0.08, 0.490, 0.34], [-0.06, 0.520, 0.54]],
      [[BX - 0.14, 0.390, BZ + 0.12], [-0.22, 0.450, 0.22], [-0.26, 0.500, 0.34], [-0.30, 0.540, 0.44]],
      [[BX + 0.15, 0.380, BZ + 0.12], [0.32, 0.420, 0.18], [0.36, 0.470, 0.30]]
    ].forEach(function (pts, i) {
      K.tube(core, pts, i < 2 ? 0.026 : (i === 4 ? 0.018 : 0.020), i === 5 ? M.redCable : (i < 2 ? M.greyPanel : M.rubber),
        { segLen: 0.07, radial: 10 });
    });
    // black/red loose cables looping inside the frame
    K.tube(core, [[-0.30, 0.86, -0.09], [-0.24, 0.60, -0.04], [-0.10, 0.44, 0.00], [0.00, 0.36, -0.06]], 0.028, M.insulation, { segLen: 0.05, radial: 10, part: 'pipe' });

    /* ============================================================
       GEN base slide rail + LVBP / HVBP + detachable sheet-metal cover
       ============================================================ */
    const genRoot = new THREE.Group(); g.add(genRoot); out.genRoot = genRoot;
    // white slide base rail (two-level step + bolt grooves)
    K.pbox(genRoot, 0.980, 0.055, 0.960, paint, -0.250, 0.0275, 0.930, { r: 0.016, b: 0.008, part: 'genCover' });
    K.pbox(genRoot, 0.940, 0.022, 0.900, paint, -0.260, 0.0640, 0.920, { r: 0.011, b: 0.005, part: 'genCover' });   // raised top plate z 0.47..1.37
    K.pbox(genRoot, 0.980, 0.022, 0.060, paint, -0.250, 0.0180, 1.440, { r: 0.008, b: 0.004, part: 'genCover' });   // front step lip
    [0.62, 0.76, 0.90, 1.04, 1.18, 1.32].forEach(function (z) {
      K.bolt(genRoot, 0.130, 0.0775, z, 0.0085, { axis: 'y', part: 'genCover' });
    });
    [0.66, 0.90, 1.14, 1.32].forEach(function (z) {
      K.mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.006, 14), M.deep, -0.695, 0.0765, z, { parent: genRoot, cast: false, part: 'genCover' });
    });
    [-0.550, -0.250, 0.050].forEach(function (x) { K.bolt(genRoot, x, 0.0325, 1.440, 0.0082, { axis: 'y', part: 'genCover' }); });
    // dark inner floor of the cover footprint
    K.b(genRoot, 0.64, 0.014, 0.74, M.deep, -0.34, 0.080, 0.93, { cast: false, part: 'genCover' });
    K.b(genRoot, 0.660, 0.450, 0.020, M.innerDark, -0.340, 0.305, 0.545);

    // ---- LVBP : Advanced Energy Apex 1513 (dark 3U rack) ----
    const lvbp = new THREE.Group(); lvbp.name = 'GEN_LVBP'; genRoot.add(lvbp); out.genLvbp = lvbp;
    K.pbox(lvbp, 0.440, 0.300, 0.540, M.dark, -0.320, 0.270, 0.840, { r: 0.020, b: 0.010, part: 'lvbp' });
    K.pbox(lvbp, 0.420, 0.030, 0.500, M.black, -0.320, 0.435, 0.860, { r: 0.010, b: 0.005, part: 'lvbp' });
    K.decal(lvbp, K.tex('apexFace'), 0.420, 0.140, -0.320, 0.290, 1.113, { part: 'lvbp' });
    K.cyl(lvbp, 0.026, 0.026, 0.050, M.steel, -0.330, 0.170, 1.135, { rx: Math.PI / 2, seg: 18, part: 'lvbp' });
    K.cyl(lvbp, 0.016, 0.016, 0.055, M.brass, -0.330, 0.170, 1.140, { rx: Math.PI / 2, seg: 14, part: 'lvbp' });
    K.handle(lvbp, [-0.500, 0.160, 1.116], [-0.140, 0.160, 1.116], [0, 0, 1], 0.032, 0.008, M.steelDark);
    [-0.180, -0.220].forEach(function (x) { K.cyl(lvbp, 0.017, 0.017, 0.040, M.brass, x, 0.415, 1.120, { rx: Math.PI / 2, seg: 14, part: 'lvbp' }); });
    for (let i = 0; i < 4; i++) K.pbox(lvbp, 0.32, 0.018, 0.012, M.aluDark, -0.320, 0.400, 0.66 + i * 0.06, { r: 0.004, b: 0.003, cast: false });

    // ---- HVBP : Lam 853-800838-010 RF generator (silver sheet-metal) ----
    const hvbp = new THREE.Group(); hvbp.name = 'GEN_HVBP'; genRoot.add(hvbp); out.genHvbp = hvbp;
    K.pbox(hvbp, 0.460, 0.340, 0.560, M.alu, -0.320, 0.290, 0.840, { r: 0.020, b: 0.012, part: 'hvbp' });
    K.decal(hvbp, K.tex('lamRfFace'), 0.440, 0.165, -0.320, 0.290, 1.123, { part: 'hvbp' });
    [-0.500, -0.140].forEach(function (x) {
      [0.62, 1.04].forEach(function (z) { K.torus(hvbp, 0.024, 0.007, M.steel, x, 0.462, z, { part: 'hvbp', ry: Math.PI / 4 }); });
    });
    K.cyl(hvbp, 0.032, 0.032, 0.050, M.steel, -0.320, 0.300, 1.145, { rx: Math.PI / 2, seg: 18, part: 'hvbp' });
    K.cyl(hvbp, 0.019, 0.019, 0.060, M.brass, -0.320, 0.300, 1.150, { rx: Math.PI / 2, seg: 14, part: 'hvbp' });
    K.pbox(hvbp, 0.090, 0.070, 0.020, M.steelDark, -0.220, 0.320, 1.126, { r: 0.010, b: 0.005, part: 'hvbp' });

    // ---- visible GEN interior through the stepped cutout ----
    // dark interior liner plates are part of the detachable cover shell (added below)
    // black generator body (front top block) + small label
    K.pbox(genRoot, 0.290, 0.270, 0.210, M.black, -0.170, 0.335, 1.020, { r: 0.012, b: 0.006, part: 'genCover' });
    K.pbox(genRoot, 0.230, 0.020, 0.160, M.innerDark, -0.175, 0.482, 1.030, { r: 0.006, b: 0.003, part: 'genCover' });
    K.decal(genRoot, K.tex('warnSmallC'), 0.095, 0.032, -0.175, 0.392, 1.1265, { part: 'genCover' });
    K.cyl(genRoot, 0.017, 0.017, 0.032, M.steel, -0.105, 0.508, 0.985, { seg: 14, part: 'genCover' });
    K.cyl(genRoot, 0.017, 0.017, 0.032, M.steel, -0.225, 0.508, 0.985, { seg: 14, part: 'genCover' });

    // thick braided grey-blue hose from the right curving down into the cutout,
    // ending in a WHITE protective sleeve + red connector (raised slightly so it
    // clears the Bias Match drawer top when the GEN cover is off)
    const hosePts = [[0.180, 0.680, 0.950], [0.115, 0.612, 1.060], [0.050, 0.540, 1.150], [-0.020, 0.496, 1.185],
      [-0.095, 0.488, 1.165]];
    K.tube(genRoot, hosePts, 0.046, M.hoseBlue, { segLen: 0.045, radial: 14, part: 'genCover' });
    ribs(genRoot, hosePts, 0.0475, 0.008, M.hoseBlue, 10, { part: 'genCover', seg: 20 });
    K.tube(genRoot, [[-0.090, 0.488, 1.168], [-0.185, 0.478, 1.105]], 0.053, M.whiteCable, { segLen: 0.05, radial: 16, part: 'genCover' });
    ringsAt(genRoot, [[-0.090, 0.488, 1.168], [-0.185, 0.478, 1.105]], 0.0545, 0.007, M.steel, [0.10, 0.90], { part: 'genCover', seg: 20 });
    // red connector blocks + copper fitting at the low end
    K.pbox(genRoot, 0.058, 0.060, 0.058, M.redCable, -0.220, 0.472, 1.078, { r: 0.012, b: 0.005, part: 'genCover' });
    K.pbox(genRoot, 0.070, 0.052, 0.052, M.redCable, -0.285, 0.518, 1.040, { r: 0.012, b: 0.005, part: 'genCover' });
    K.cyl(genRoot, 0.015, 0.015, 0.055, M.copper, -0.262, 0.392, 1.010, { rx: 0.9, rz: 0.5, seg: 12, part: 'genCover' });
    K.pbox(genRoot, 0.038, 0.038, 0.038, M.copper, -0.120, 0.560, 1.060, { r: 0.008, b: 0.004, part: 'genCover' });
    // black cables arching over the generator top into the pocket
    const topCab = [
      [[-0.500, 0.450, 0.660], [-0.440, 0.500, 0.860], [-0.280, 0.530, 1.020], [-0.100, 0.520, 1.160], [-0.020, 0.470, 1.220]],
      [[-0.460, 0.430, 0.620], [-0.360, 0.480, 0.840], [-0.180, 0.505, 1.060], [-0.060, 0.500, 1.200]],
      [[-0.380, 0.440, 0.600], [-0.260, 0.520, 0.800], [-0.140, 0.550, 1.000], [-0.040, 0.530, 1.140], [0.000, 0.460, 1.180]],
      [[-0.270, 0.490, 0.840], [-0.220, 0.550, 1.000], [-0.120, 0.560, 1.140], [-0.040, 0.510, 1.240]],
      [[-0.250, 0.470, 0.820], [-0.160, 0.530, 1.000], [-0.060, 0.530, 1.160], [0.000, 0.470, 1.220]]
    ];
    topCab.forEach(function (pts, i) {
      K.tube(genRoot, pts, i === 1 || i === 3 ? 0.026 : 0.019, i === 1 || i === 4 ? M.rubber : M.hoseBlue, { segLen: 0.06, radial: 10, part: 'genCover' });
    });
    K.tube(genRoot, [[-0.300, 0.440, 0.780], [-0.180, 0.470, 0.980], [-0.100, 0.455, 1.080]], 0.011, M.redCable, { segLen: 0.06, radial: 8, part: 'genCover' });
    // cables leaving the GEN toward the lower frame right
    K.tube(genRoot, [[0.020, 0.430, 1.160], [0.080, 0.400, 1.000], [0.140, 0.340, 0.820], [0.160, 0.300, 0.600]], 0.032, M.greySleeve, { segLen: 0.07, radial: 12, part: 'genCover' });
    K.tube(genRoot, [[-0.020, 0.420, 1.200], [0.040, 0.380, 1.040], [0.100, 0.320, 0.860], [0.120, 0.280, 0.640]], 0.022, M.rubber, { segLen: 0.07, radial: 10, part: 'genCover' });
    K.tube(genRoot, [[-0.560, 0.200, 1.040], [-0.630, 0.240, 0.840], [-0.580, 0.340, 0.660], [-0.460, 0.380, 0.550]], 0.016, M.copper, { segLen: 0.07, radial: 10, part: 'genCover' });

    /* ---------------- detachable GEN cover ----------------
       thin folded sheet metal, asymmetric open housing:
       - front-left: tall narrow open-top rectangular pocket (dark floor)
       - rear-left: flat lid with rounded front-right corner + bolt-hole ear
       - right half: stepped 2~3 level right-angle cutout (sawtooth teeth)
       - left & right silver U handles on bolt mount plates                */
    const cover = new THREE.Group(); cover.name = 'GENCover'; genRoot.add(cover); out.cover = cover;
    const CW = paint;
    const CT = 0.560;
    const CX0 = -0.680, CX1 = 0.000, CZ0 = 0.540, CZ1 = 1.320;
    const TH = 0.018;
    // dark interior liner (back + inner left) so the cutout reads deep like the drawing
    K.b(cover, 0.520, 0.420, 0.014, M.innerDark, -0.250, 0.360, 0.566, { cast: false, part: 'genCover' });
    K.b(cover, 0.014, 0.420, 0.620, M.innerDark, -0.660, 0.340, 0.880, { cast: false, part: 'genCover' });
    // back wall
    K.pbox(cover, 0.680, 0.500, TH, CW, -0.340, 0.310, CZ0 + TH / 2, { r: 0.010, b: 0.004, part: 'genCover' });
    // left wall (x -0.68) full height to lid
    K.pbox(cover, TH, 0.500, CZ1 - CZ0, CW, CX0 + TH / 2, 0.310, 0.930, { r: 0.010, b: 0.004, part: 'genCover' });
    // right wall (x = 0): stepped right-angle cutout with sawtooth teeth
    plateYZ(cover, [
      [CZ0, 0.060], [CZ1, 0.060], [CZ1, 0.400], [1.210, 0.400], [1.210, 0.240], [1.150, 0.240],
      [1.150, 0.430], [1.100, 0.430], [1.100, 0.250], [1.000, 0.250], [1.000, 0.460], [0.950, 0.460],
      [0.950, 0.260], [0.850, 0.260], [0.850, 0.480], [0.800, 0.480], [0.800, 0.300], [0.710, 0.300],
      [0.710, 0.540], [CZ0, 0.540]
    ], TH, CW, CX1 - TH / 2, { part: 'genCover', b: 0.004 });
    // front wall (z 1.31): pocket front (left, h 0.50) + low stepped right section
    plateXY(cover, [
      [CX0, 0.060], [CX1, 0.060], [CX1, 0.260], [-0.100, 0.260], [-0.100, 0.300],
      [-0.300, 0.300], [-0.300, 0.500], [CX0, 0.500]
    ], TH, CW, CZ1 - TH / 2, { part: 'genCover', b: 0.005 });
    // pocket: inner wall (lid front flange going deep down) + right return wall + dark floor
    K.pbox(cover, 0.388, 0.445, TH, CW, -0.488, 0.3335, 1.200, { r: 0.008, b: 0.003, part: 'genCover' });
    K.pbox(cover, TH, 0.445, 0.108, CW, -0.294, 0.3335, 1.255, { r: 0.008, b: 0.003, part: 'genCover' });
    K.b(cover, 0.368, 0.400, 0.004, M.seam, -0.487, 0.330, 1.2115, { cast: false, part: 'genCover' });
    K.b(cover, 0.004, 0.400, 0.100, M.seam, -0.3055, 0.330, 1.255, { cast: false, part: 'genCover' });
    K.b(cover, 0.360, 0.016, 0.086, M.deep, -0.485, 0.116, 1.256, { cast: false, part: 'genCover' });
    K.b(cover, 0.360, 0.014, 0.004, M.seam, -0.485, 0.160, 1.211, { cast: false, part: 'genCover' });
    // lid (top cover) — flat plate over the left part, rounded front-right corner
    (function () {
      const r = 0.055;
      const s = new THREE.Shape();
      s.moveTo(CX0, -CZ0);
      s.lineTo(-0.290, -CZ0);
      s.lineTo(-0.290, -(1.200 - r));
      s.quadraticCurveTo(-0.290, -1.200, -0.290 - r, -1.200);
      s.lineTo(CX0, -1.200);
      s.closePath();
      const geo = K.plate(s, 0.022, { b: 0.006, seg: 2 });
      const m = new THREE.Mesh(geo, CW);
      m.rotation.x = -Math.PI / 2;
      m.position.set(0, 0.563, 0);
      m.castShadow = true; m.receiveShadow = true; m.userData.part = 'genCover';
      cover.add(m);
    })();
    // lid bend seam + fold-down lip at the lid's right cut edge
    K.b(cover, 0.384, 0.003, 0.005, M.seam, -0.487, 0.5745, 1.130, { cast: false, part: 'genCover' });
    K.b(cover, 0.005, 0.003, 0.650, M.seam, -0.292, 0.5745, 0.875, { cast: false, part: 'genCover' });
    K.pbox(cover, TH, 0.075, 0.656, CW, -0.296, 0.5145, 0.870, { r: 0.005, b: 0.003, part: 'genCover' });
    // bolt-hole ear bracket (round tab) at the lid's rounded front-right corner
    K.mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.020, 24).rotateX(Math.PI / 2), CW, -0.345, 0.485, 1.160, { part: 'genCover' });
    K.pbox(cover, 0.098, 0.050, 0.020, CW, -0.345, 0.527, 1.160, { r: 0.016, b: 0.006, part: 'genCover' });
    K.mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.026, 16).rotateX(Math.PI / 2), M.deep, -0.350, 0.478, 1.160, { cast: false, part: 'genCover' });
    K.torus(cover, 0.018, 0.003, M.steelDark, -0.350, 0.478, 1.171, { tub: 6, seg: 18, part: 'genCover' });
    // left / right vertical silver U handles on bolt mount plates
    K.pbox(cover, 0.012, 0.200, 0.076, M.alu, CX0 - 0.005, 0.310, 0.800, { r: 0.005, b: 0.003, part: 'genCover' });
    K.handle(cover, [CX0 - 0.012, 0.222, 0.800], [CX0 - 0.012, 0.398, 0.800], [-1, 0, 0], 0.072, 0.0135, M.steel);
    [[0.238, 0.772], [0.238, 0.828], [0.382, 0.772], [0.382, 0.828]].forEach(function (b) {
      K.bolt(cover, CX0 - 0.0125, b[0], b[1], 0.0058, { axis: 'x', part: 'genCover' });
    });
    K.pbox(cover, 0.012, 0.200, 0.076, M.alu, CX1 + 0.005, 0.300, 1.270, { r: 0.005, b: 0.003, part: 'genCover' });
    K.handle(cover, [CX1 + 0.012, 0.212, 1.270], [CX1 + 0.012, 0.388, 1.270], [1, 0, 0], 0.072, 0.0135, M.steel);
    [[0.228, 1.242], [0.228, 1.298], [0.372, 1.242], [0.372, 1.298]].forEach(function (b) {
      K.bolt(cover, CX1 + 0.0125, b[0], b[1], 0.0058, { axis: 'x', part: 'genCover' });
    });
    // bolts along front wall (pocket section) + low right section
    [-0.600, -0.450, -0.312].forEach(function (x) {
      K.bolt(cover, x, 0.468, CZ1 + 0.0008, 0.0064, { part: 'genCover' });
      K.bolt(cover, x, 0.085, CZ1 + 0.0008, 0.0064, { part: 'genCover' });
    });
    [-0.250, -0.150, -0.050].forEach(function (x) { K.bolt(cover, x, 0.078, CZ1 + 0.0008, 0.0064, { part: 'genCover' }); });
    // bolt rows on left / right walls
    [0.640, 0.800, 0.960, 1.120].forEach(function (z) {
      K.bolt(cover, CX0 + 0.0008, 0.500, z, 0.0064, { axis: 'x', part: 'genCover' });
      K.bolt(cover, CX0 + 0.0008, 0.095, z, 0.0064, { axis: 'x', part: 'genCover' });
    });
    [[0.340, 1.262], [0.100, 1.262], [0.350, 1.125], [0.080, 1.125], [0.120, 1.050], [0.400, 0.975], [0.080, 0.975], [0.120, 0.900], [0.420, 0.825], [0.080, 0.825], [0.480, 0.620], [0.100, 0.620]].forEach(function (b) {
      K.bolt(cover, CX1 + 0.0008, b[0], b[1], 0.0064, { axis: 'x', part: 'genCover' });
    });
    // small bottom latch on the front pocket wall
    K.pbox(cover, 0.052, 0.028, 0.016, M.steelDark, -0.600, 0.100, CZ1 + 0.006, { r: 0.004, b: 0.002, part: 'genCover' });
    K.bolt(cover, -0.600, 0.100, CZ1 + 0.015, 0.0055, { part: 'genCover' });

    /* ---- neck to VTM (slit valve) at the back ---- */
    const neck = new THREE.Group(); g.add(neck);
    K.pbox(neck, 0.56, 0.46, 0.42, M.greyPanel, 0, 1.30, -0.70, { r: 0.04, b: 0.02 });
    K.pbox(neck, 0.34, 0.16, 0.05, M.dark, 0, 1.30, -0.925, { r: 0.015, b: 0.008 });
    K.pbox(neck, 0.06, 0.22, 0.16, M.steelDark, 0.22, 1.30, -0.90, { r: 0.012, b: 0.008 });
    K.cyl(neck, 0.045, 0.045, 0.14, M.aluDark, 0.30, 1.30, -0.90, { seg: 18 });

    /* ============================================================
       UPPER TOP FINISH — LSR module, scrubber exhaust elbow,
       overhead hoses / ducts (kiyo-cx-p3/p4.png, tcp-match-box.jpg)
       ============================================================ */
    const topFrame = new THREE.Group(); g.add(topFrame); topFrame.name = 'UpperTop';

    /* ---- LSR : Lam Spectral Reflectometer option module (top-left) ---- */
    (function () {
      const LX = -0.300, LY = TOP + 0.107, LZ = 0.080, LW = 0.420, LH = 0.180, LD = 0.560;
      K.pbox(topFrame, LW, LH, LD, paint, LX, LY, LZ, { r: 0.016, b: 0.007, part: 'tcpMatch' });
      K.pbox(topFrame, LW + 0.014, 0.016, LD + 0.014, paint, LX, LY + LH / 2 + 0.005, LZ, { r: 0.008, b: 0.004, part: 'tcpMatch' });
      [[-0.180, -0.240], [0.180, -0.240], [0.180, 0.240], [-0.180, 0.240], [0.000, -0.240], [0.000, 0.240], [0.180, 0.000], [-0.180, 0.000]].forEach(function (o) {
        K.bolt(topFrame, LX + o[0], LY + LH / 2 + 0.0145, LZ + o[1], 0.0064, { axis: 'y', part: 'tcpMatch' });
      });
      // small viewing window on the right side face
      K.pbox(topFrame, 0.014, 0.080, 0.100, M.steelDark, LX + LW / 2 + 0.004, LY + 0.004, LZ + 0.080, { r: 0.005, b: 0.003, part: 'tcpMatch' });
      const gw = new THREE.Mesh(new THREE.PlaneGeometry(0.070, 0.050), M.glassDark);
      gw.rotation.y = Math.PI / 2; gw.position.set(LX + LW / 2 + 0.012, LY + 0.004, LZ + 0.080);
      gw.userData.part = 'tcpMatch'; topFrame.add(gw);
      // hazard stripe along the front top edge + warning label + LSR nameplate on the front face
      K.decal(topFrame, K.tex('hazardStripe'), 0.250, 0.030, LX - 0.060, LY + LH / 2 + 0.004, LZ + LD / 2 + 0.0085, { part: 'tcpMatch' });
      K.decal(topFrame, K.tex('warnSmallC'), 0.130, 0.040, LX + 0.110, LY + 0.034, LZ + LD / 2 + 0.002, { part: 'tcpMatch' });
      K.decal(topFrame, K.dynText('LSR  ·  Lam Spectral Reflectometer', { w: 512, h: 96, color: '#3b4148', size: 42, weight: '700' }),
        0.200, 0.034, LX + 0.040, LY - 0.030, LZ + LD / 2 + 0.002, { part: 'tcpMatch' });
      // fibre-optic conduit from the LSR module to the hoist / pillar top box
      K.tube(topFrame, [[LX - LW / 2 - 0.004, LY + 0.030, LZ - 0.100], [-0.545, LY + 0.060, LZ - 0.140], [-0.548, 2.550, -0.020], [-0.550, 2.620, 0.040]],
        0.012, M.whiteCable, { segLen: 0.05, radial: 8, part: 'tcpMatch' });
    })();
    // tie bracket between the TCP Match left wall and the left hoist pillar top
    K.pbox(topFrame, 0.030, 0.120, 0.360, M.alu, -0.512, 2.360, -0.020, { r: 0.006, b: 0.003, part: 'tcpMatch' });
    K.bolt(topFrame, -0.512, 2.340, 0.163, 0.0058, { part: 'tcpMatch' });
    K.bolt(topFrame, -0.512, 2.386, 0.163, 0.0058, { part: 'tcpMatch' });

    /* ---- Scrubber exhaust : 90° cast elbow leaving the right side, turning up ---- */
    const SCRX = 0.655, SCRY = 2.150, SCRZ = 0.355;
    (function () {
      // square bolted flange on the TCP right wall
      K.pbox(topFrame, 0.014, 0.250, 0.250, M.alu, TIER.w1 / 2 + 0.005, SCRY, SCRZ, { r: 0.010, b: 0.004, part: 'tcpMatch' });
      [[-0.095, -0.095], [0.095, -0.095], [-0.095, 0.095], [0.095, 0.095], [0, -0.095], [0, 0.095]].forEach(function (o) {
        K.bolt(topFrame, TIER.w1 / 2 + 0.012, SCRY + o[1], SCRZ + o[0], 0.0066, { axis: 'x', part: 'tcpMatch' });
      });
      // cast elbow duct: out of the side → 90° → rising vertical riser
      const elbowPts = [[TIER.w1 / 2 - 0.010, SCRY, SCRZ], [0.560, SCRY, SCRZ], [0.615, SCRY + 0.004, SCRZ], [0.648, SCRY + 0.035, SCRZ], [SCRX, SCRY + 0.105, SCRZ], [SCRX, SCRY + 0.220, SCRZ], [SCRX, SCRY + 0.420, SCRZ]];
      K.tube(topFrame, elbowPts, 0.092, M.ductSilver, { segLen: 0.03, radial: 20, part: 'tcpMatch' });
      K.torus(topFrame, 0.095, 0.010, M.alu, 0.548, SCRY, SCRZ, { ry: Math.PI / 2, seg: 24, tub: 8, part: 'tcpMatch' });
      K.torus(topFrame, 0.095, 0.009, M.steel, SCRX, SCRY + 0.250, SCRZ, { rx: Math.PI / 2, seg: 24, tub: 8, part: 'tcpMatch' });
      K.torus(topFrame, 0.095, 0.009, M.steel, SCRX, SCRY + 0.400, SCRZ, { rx: Math.PI / 2, seg: 24, tub: 8, part: 'tcpMatch' });
      // open top rim + dark mouth
      K.torus(topFrame, 0.090, 0.011, M.alu, SCRX, SCRY + 0.420, SCRZ, { rx: Math.PI / 2, seg: 24, tub: 8, part: 'tcpMatch' });
      K.cyl(topFrame, 0.086, 0.086, 0.006, M.deep, SCRX, SCRY + 0.416, SCRZ, { seg: 22, cast: false, part: 'tcpMatch' });
    })();

    /* ---- overhead slim cable / hose bundle + flexible exhaust runs (Cb mode) ---- */
    if (opts.overheadCables) {
      const cab = new THREE.Group(); g.add(cab); cab.name = 'UpperHoseBundle';
      // scrubber exhaust continues upward as a corrugated flexible duct
      const exDuct = [[SCRX, SCRY + 0.420, SCRZ], [SCRX, 2.760, SCRZ - 0.025], [0.615, 2.990, SCRZ - 0.095], [0.520, 3.210, SCRZ - 0.225], [0.430, 3.400, SCRZ - 0.395]];
      K.tube(cab, exDuct, 0.098, M.ductSilver, { segLen: 0.045, radial: 18, part: 'tcpMatch' });
      ribs(cab, exDuct, 0.103, 0.012, M.alu, 13, { seg: 24, part: 'tcpMatch' });
      // main black cable harness arching across the TCP top front edge from the hoist
      // to the right column (field photo 1000012863-...jpg)
      const frontHose = [[-0.560, 2.800, 0.180], [-0.470, 2.760, 0.360], [-0.300, 2.680, 0.500], [-0.040, 2.610, 0.560],
        [0.220, 2.580, 0.570], [0.430, 2.520, 0.560], [0.545, 2.430, 0.530]];
      K.tube(cab, frontHose, 0.018, M.rubber, { segLen: 0.06, radial: 12, part: 'cb' });
      K.tube(cab, frontHose.map(function (p, i) { return [p[0] + 0.010, p[1] - (i < 2 || i > 5 ? 0.004 : 0.030), p[2] - 0.018]; }), 0.012, M.rubber, { segLen: 0.06, radial: 12, part: 'cb' });
      clampBand(cab, frontHose, 0.020, 0.42, 'cb');
      clampBand(cab, frontHose, 0.020, 0.80, 'cb');
      // slim hose bundle hugging the TCP right-front corner down into the lift drive box
      [
        { r: 0.021, mat: M.rubber, off: [0.000, 0.000] },
        { r: 0.016, mat: M.rubber, off: [0.028, 0.014] },
        { r: 0.014, mat: M.greyPanel, off: [-0.022, 0.020] },
        { r: 0.012, mat: M.rubber, off: [0.024, -0.016] }
      ].forEach(function (h, i) {
        const o = h.off;
        const pts = [
          [0.560 + o[0], 3.340, 0.300 + o[1]],
          [0.560 + o[0], 3.000, 0.450 + o[1]],
          [0.555 + o[0], 2.640, 0.520 + o[1]],
          [0.552 + o[0], 2.380, 0.545 + o[1]],
          [0.552 + o[0], 2.160, 0.535 + o[1]],
          [0.565 + o[0], 2.020, 0.472 + o[1]],
          [0.590 + o[0], 1.990, 0.420 + o[1]],
          [0.624 + o[0], 1.905, 0.400 + o[1]]
        ];
        K.tube(cab, pts, h.r, h.mat, { segLen: 0.06, radial: 12, part: i === 2 ? 'tcpMatch' : 'liftRail' });
      });
      // silver clamp bands around the bundle + saddle bracket on the TCP right-front edge
      const bandPts = [[0.552, 2.380, 0.545], [0.552, 2.160, 0.535], [0.565, 2.020, 0.472], [0.590, 1.990, 0.420]];
      clampBand(cab, bandPts, 0.034, 0.06, 'tcpMatch');
      clampBand(cab, bandPts, 0.034, 0.44, 'tcpMatch');
      clampBand(cab, bandPts, 0.034, 0.78, 'liftRail');
      K.pbox(cab, 0.026, 0.060, 0.052, M.steelDark, 0.524, 2.200, 0.520, { r: 0.006, b: 0.003, part: 'tcpMatch' });
      K.bolt(cab, 0.524, 2.200, 0.547, 0.0056, { part: 'tcpMatch' });
      // thin white signal cable following the bundle
      K.tube(cab, [[0.590, 3.300, 0.320], [0.580, 2.960, 0.460], [0.566, 2.600, 0.530], [0.562, 2.360, 0.556],
        [0.562, 2.150, 0.544], [0.578, 2.010, 0.474], [0.610, 1.930, 0.412]], 0.008, M.whiteCable, { segLen: 0.07, radial: 8, part: 'liftRail' });
      // left top slim black hose loop landing on the pillar-top box
      const lpLoop = [[-0.960, 3.020, 0.000], [-0.860, 2.800, 0.100], [-0.700, 2.680, 0.150], [-0.570, 2.740, 0.130], [-0.545, 2.930, 0.060]];
      K.tube(cab, lpLoop, 0.028, M.rubber, { segLen: 0.07, radial: 12, part: 'cb' });
      clampBand(cab, lpLoop, 0.028, 0.46, 'cb');
      // slack power / RF cable bundle strung between the left pillar top box and the
      // right lift rail top, passing above the TCP top rear (no cross beam)
      const archA = [[-0.600, 2.930, 0.020], [-0.520, 2.900, -0.040], [-0.380, 2.862, -0.100], [-0.180, 2.842, -0.140],
        [0.040, 2.842, -0.150], [0.260, 2.862, -0.130], [0.440, 2.900, -0.090], [0.540, 2.930, -0.040], [0.605, 2.950, 0.000]];
      K.tube(cab, archA, 0.024, M.rubber, { segLen: 0.07, radial: 12, part: 'cb' });
      K.tube(cab, archA.map(function (p, i) { return [p[0] + 0.018, p[1] - (i === 0 || i === 8 ? 0.01 : 0.032), p[2] - 0.045]; }), 0.018, M.rubber, { segLen: 0.07, radial: 12, part: 'cb' });
      K.tube(cab, archA.map(function (p, i) { return [p[0] - 0.022, p[1] - (i === 0 || i === 8 ? 0.008 : 0.018), p[2] + 0.030]; }), 0.012, M.greyPanel, { segLen: 0.07, radial: 10, part: 'cb' });
      clampBand(cab, archA, 0.026, 0.16, 'cb');
      clampBand(cab, archA, 0.026, 0.52, 'cb');
      clampBand(cab, archA, 0.026, 0.84, 'cb');
      // secondary corrugated exhaust duct rising behind the right lift rail + vertical steel pipe
      const duct2 = [[0.360, 2.040, -0.560], [0.400, 2.220, -0.610], [0.470, 2.440, -0.630], [0.560, 2.700, -0.600], [0.640, 2.950, -0.540]];
      K.tube(cab, duct2, 0.072, M.ductSilver, { segLen: 0.045, radial: 16, part: 'liftRail' });
      ribs(cab, duct2, 0.076, 0.010, M.alu, 11, { seg: 20, part: 'liftRail' });
      K.cyl(cab, 0.020, 0.020, 0.900, M.steel, 0.470, 2.460, -0.650, { seg: 14, part: 'liftRail' });
      [2.150, 2.560, 2.880].forEach(function (y) {
        K.pbox(cab, 0.060, 0.022, 0.040, M.steelDark, 0.470, y, -0.640, { r: 0.005, b: 0.002, part: 'liftRail' });
      });
    } else {
      pruneSmall(topFrame, 0.040);
    }

    /* ---- callouts (same labels as the approved 2D drawing, v22 positions) ---- */
    out.callouts = [
      { p: [-0.44, 2.12, 0.50], t: 'TCP Match', s: '와이드 매처 · LSR · Scrubber exhaust', left: true },
      { p: [-0.40, 1.70, 0.50], t: 'Cb (3-Stack Chamber)', s: 'TCP Coil 상자 + 3단 커버', left: true },
      { p: [-0.555, 1.30, 0.35], t: 'Heaters', s: '벽면 히터 · 매니폴드 · SSR', left: true },
      { p: [0.30, 1.70, 0.50], t: 'Bias Match', s: '2단 전면 매처 · Lam 832-038915-101' },
      { p: [0.04, 0.62, 0.10], t: 'ESC + TMP', s: 'ESC 하부 · 터보펌프 · 포라인' },
      { p: [0.0, 0.34, 1.335], t: 'GEN Cover', s: 'LVBP / HVBP' }
    ];

    out.height = TOP;
    return out;
  }

  global.KiyoCb = { build: build, buildBiasMatchDrawer: buildBiasMatchDrawer };
})(window);
