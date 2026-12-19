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

  /* =====================================================================
     v23 helpers — round cooling fan, rounded-rect shape, spiral coil path,
     horizontal cylindrical CDA heater assembly
     ===================================================================== */
  function roundFan(parent, x, y, z, R, part, lod) {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(R, 36), M.deep);
    disc.position.set(x, y, z + 0.0006); disc.castShadow = false; disc.userData.part = part; parent.add(disc);
    const nB = lod ? 5 : 7;
    for (let i = 0; i < nB; i++) {
      const a = i * (Math.PI * 2 / nB);
      const b = new THREE.Mesh(new THREE.BoxGeometry(R * 0.50, R * 0.15, 0.004), M.steelDark);
      b.position.set(x + Math.cos(a) * R * 0.48, y + Math.sin(a) * R * 0.48, z + 0.004);
      b.rotation.z = a + 0.55; b.castShadow = false; b.userData.part = part; parent.add(b);
    }
    K.cyl(parent, R * 0.24, R * 0.24, 0.012, M.steelDark, x, y, z + 0.006, { rx: Math.PI / 2, seg: 18, part: part, cast: false });
    K.torus(parent, R, 0.008, M.steelDark, x, y, z + 0.007, { seg: 30, tub: 8, part: part, cast: false });
    if (!lod) {
      [0.66, 0.33].forEach(function (k) { K.torus(parent, R * k, 0.0024, M.steel, x, y, z + 0.011, { seg: 26, tub: 5, part: part, cast: false }); });
      K.b(parent, R * 2.02, 0.004, 0.004, M.steel, x, y, z + 0.013, { cast: false, part: part });
      K.b(parent, 0.004, R * 2.02, 0.004, M.steel, x, y, z + 0.013, { cast: false, part: part });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { K.bolt(parent, x + s[0] * R * 1.20, y + s[1] * R * 1.20, z + 0.001, 0.0052, { part: part }); });
    }
  }

  function roundRectShape(w, h, r) {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  function spiralPts(r0, r1, turns, y, cx, cz) {
    const pts = [], n = Math.round(turns * 24);
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = t * turns * Math.PI * 2, r = r0 + (r1 - r0) * t;
      pts.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]);
    }
    return pts;
  }

  /* =====================================================================
     CDA heater cover assembly (v23c, real-heater-cover-left/right.png +
     jinwon-heater-zoom.png)
     ---------------------------------------------------------------------
     Mounted on the side wall of the tier-2 TCP COIL BOX (behind the Bias
     Match front bay):
       · grey bolted side panel on the coil-box wall
       · D-shaped (semicircular arch) grey sheet-metal heater cover with
         the hot-surface WARNING label + yellow triangle stickers on its
         face, a hinge on one side and a small round cap / latch on top
       · square perforated grille on the grey panel in front of the cover
       · compact silver cylindrical heater barrel right under the cover,
         joined to it by a small bracket, with clamp rings, a small end
         fitting and a thin cable
     opts: { x, y, z, side: -1 | +1, scale, lod, part, name,
             panelSpan (half length along z, default 0.29),
             coverOff  (cover centre z offset from origin, default -0.04),
             grilleOff (grille centre z offset from origin, or null) }
     Local frame: origin = wall point, +X = outward, +Z = world +Z (for
     side +1; the side -1 group is rotated 180° about Y so +X still points
     outward).
     ===================================================================== */
  function buildCdaHeater(parent, opts) {
    opts = opts || {};
    const side = opts.side != null ? opts.side : -1;
    const part = opts.part || 'heaters';
    const lod = !!opts.lod;
    const f = side < 0 ? -1 : 1;                 // local z -> world forward sign
    const root = new THREE.Group();
    root.name = (opts.name || 'CDAHeater') + (side < 0 ? '_L' : '_R');
    root.position.set(opts.x || 0, opts.y || 0, opts.z || 0);
    if (side < 0) root.rotation.y = Math.PI;     // local +X -> world -X (outward)
    if (opts.scale) root.scale.setScalar(opts.scale);
    parent.add(root);
    const zf = function (dz) { return f * dz; };

    const halfPanel = opts.panelSpan != null ? opts.panelSpan : 0.29;
    const PY = -0.035, PH = 0.420;               // panel centre / height (world y 1.755 ± 0.21)
    const coverZ = zf(opts.coverOff != null ? opts.coverOff : -0.04);

    /* ---------- grey bolted side panel on the coil-box wall ---------- */
    K.pbox(root, 0.014, PH, halfPanel * 2, M.greyHeater, 0.007, PY, 0, { r: 0.004, b: 0.002, part: part });
    if (!lod) {
      [-0.86, -0.60, -0.32, 0.32, 0.60, 0.86].forEach(function (k) {
        const zz = k * halfPanel;
        if (Math.abs(zz) > halfPanel - 0.015) return;
        K.bolt(root, 0.0146, PY + PH / 2 - 0.020, zz, 0.0066, { axis: 'x', part: part });
        K.bolt(root, 0.0146, PY - PH / 2 + 0.020, zz, 0.0066, { axis: 'x', part: part });
      });
      [-0.13, 0.13].forEach(function (dy) {
        K.bolt(root, 0.0146, PY + dy, -halfPanel + 0.026, 0.0066, { axis: 'x', part: part });
        K.bolt(root, 0.0146, PY + dy, halfPanel - 0.026, 0.0066, { axis: 'x', part: part });
      });
    }

    /* ---------- square perforated grille on the panel (in front of the cover) ---------- */
    if (opts.grilleOff != null) {
      const gz = zf(opts.grilleOff), gy = PY + 0.040;
      const grille = new THREE.Mesh(new THREE.PlaneGeometry(0.125, 0.125), K.perfMat('perfGrille', 2.0, 2.0));
      grille.rotation.y = Math.PI / 2; grille.position.set(0.0146, gy, gz); grille.userData.part = part; root.add(grille);
      // thin dark rim frame around the grille
      K.pbox(root, 0.004, 0.133, 0.006, M.steelDark, 0.0165, gy, gz - 0.0655, { r: 0.001, b: 0.001, part: part, cast: false });
      K.pbox(root, 0.004, 0.133, 0.006, M.steelDark, 0.0165, gy, gz + 0.0655, { r: 0.001, b: 0.001, part: part, cast: false });
      K.pbox(root, 0.004, 0.006, 0.137, M.steelDark, 0.0165, gy + 0.0655, gz, { r: 0.001, b: 0.001, part: part, cast: false });
      K.pbox(root, 0.004, 0.006, 0.137, M.steelDark, 0.0165, gy - 0.0655, gz, { r: 0.001, b: 0.001, part: part, cast: false });
      // large hot-surface WARNING label right below the grille (real-heater-cover-right)
      K.decal(root, K.tex('warnHot'), 0.130, 0.065, 0.0148, gy - 0.120, gz, { ry: Math.PI / 2, part: part });
    }

    /* ---------- D-shaped (semicircular arch) grey sheet-metal heater cover ---------- */
    const CW = 0.320, CH_BASE = -0.075, ARCH_Y = -0.005, CR = 0.160, CDEPTH = 0.105;
    const dshape = new THREE.Shape();
    dshape.moveTo(-CW / 2, CH_BASE);
    dshape.lineTo(CW / 2, CH_BASE);
    dshape.lineTo(CW / 2, ARCH_Y);
    dshape.absarc(0, ARCH_Y, CR, 0, Math.PI, false);
    dshape.lineTo(-CW / 2, CH_BASE);
    const dcov = new THREE.Mesh(K.plate(dshape, CDEPTH, { b: 0.008, seg: 2 }), M.greyHeater);
    dcov.rotation.y = -Math.PI / 2;              // outline (z,y) -> local, extruded toward +X
    dcov.position.set(0.014 + CDEPTH / 2, 0, coverZ);
    dcov.castShadow = true; dcov.userData.part = part; root.add(dcov);
    const CF = 0.014 + CDEPTH + 0.001;           // cover front face (x)
    // face labels : hot-surface WARNING (centre) + yellow triangle stickers (left / right)
    K.decal(root, K.tex('warnHot'), 0.122, 0.061, CF, -0.018, coverZ, { ry: Math.PI / 2, part: part });
    K.decal(root, K.tex('triSticker'), 0.044, 0.044, CF, -0.018, coverZ - 0.108, { ry: Math.PI / 2, part: part });
    K.decal(root, K.tex('triSticker'), 0.044, 0.044, CF, -0.018, coverZ + 0.108, { ry: Math.PI / 2, part: part });
    // hinge on the right-hand edge of the cover
    K.cyl(root, 0.011, 0.011, 0.125, M.steelDark, 0.090, -0.020, coverZ - CW / 2 - 0.014, { seg: 14, part: part });
    K.pbox(root, 0.036, 0.060, 0.016, M.steelDark, 0.030, 0.030, coverZ - CW / 2 - 0.010, { r: 0.004, b: 0.002, part: part });
    K.pbox(root, 0.036, 0.060, 0.016, M.steelDark, 0.030, -0.050, coverZ - CW / 2 - 0.010, { r: 0.004, b: 0.002, part: part });
    // thin horizontal sheet-metal latch lever at the top-left corner (real photo: flat tongue, no thick cap)
    K.pbox(root, 0.140, 0.007, 0.056, M.greyHeater, 0.090, 0.148, coverZ - 0.080, { r: 0.003, b: 0.002, part: part });
    K.pbox(root, 0.007, 0.022, 0.056, M.greyHeater, 0.157, 0.138, coverZ - 0.080, { r: 0.002, b: 0.001, part: part });
    K.pbox(root, 0.008, 0.026, 0.060, M.steelDark, 0.066, 0.134, coverZ - 0.080, { r: 0.002, b: 0.001, part: part });

    /* ---------- compact silver cylindrical heater barrel right under the cover ---------- */
    const BYc = -0.150, BZ = coverZ;
    // bracket linking the cover bottom to the barrel
    K.pbox(root, 0.088, 0.062, 0.090, M.greyHeater, 0.060, -0.094, BZ, { r: 0.008, b: 0.004, part: part });
    // slim stainless barrel (Ø 90 mm)
    K.cyl(root, 0.045, 0.045, 0.160, M.steel, 0.114, BYc, BZ, { rz: Math.PI / 2, seg: 24, part: part });   // x 0.034..0.194
    K.cyl(root, 0.0495, 0.0495, 0.012, M.steelDark, 0.060, BYc, BZ, { rz: Math.PI / 2, seg: 24, part: part });
    K.cyl(root, 0.0495, 0.0495, 0.012, M.steelDark, 0.172, BYc, BZ, { rz: Math.PI / 2, seg: 24, part: part });
    // small KF flange pair + clamp ring at the barrel end, then a small brass fitting + gland
    K.cyl(root, 0.050, 0.045, 0.012, M.steel, 0.200, BYc, BZ, { rz: Math.PI / 2, seg: 24, part: part });
    K.cyl(root, 0.054, 0.054, 0.010, M.steelDark, 0.212, BYc, BZ, { rz: Math.PI / 2, seg: 24, part: part });
    K.cyl(root, 0.050, 0.050, 0.012, M.steel, 0.224, BYc, BZ, { rz: Math.PI / 2, seg: 24, part: part });
    K.cyl(root, 0.030, 0.036, 0.016, M.steel, 0.238, BYc, BZ, { rz: Math.PI / 2, seg: 20, part: part });
    K.cyl(root, 0.013, 0.013, 0.018, M.brass, 0.255, BYc, BZ, { rz: Math.PI / 2, seg: 12, part: part });
    K.cyl(root, 0.010, 0.010, 0.014, M.black, 0.270, BYc, BZ, { rz: Math.PI / 2, seg: 12, part: part });
    // thin support bracket from the panel to the barrel underside
    K.pbox(root, 0.012, 0.062, 0.070, M.aluDark, 0.085, BYc - 0.062, BZ, { r: 0.003, b: 0.002, part: part });
    K.torus(root, 0.048, 0.0045, M.steelDark, 0.112, BYc, BZ, { ry: Math.PI / 2, seg: 22, tub: 6, part: part });
    // 3 thin cables / stainless tubes dropping from the gland and barrel underside along the panel
    K.tube(root, [[0.270, BYc - 0.004, BZ], [0.286, BYc - 0.028, BZ + zf(0.012)], [0.246, BYc - 0.062, BZ + zf(0.020)], [0.140, BYc - 0.078, BZ + zf(0.016)], [0.030, BYc - 0.086, BZ + zf(0.006)]], 0.0056, M.rubber, { segLen: 0.05, radial: 8, part: part });
    K.tube(root, [[0.236, BYc - 0.032, BZ - zf(0.022)], [0.220, BYc - 0.066, BZ - zf(0.030)], [0.130, BYc - 0.086, BZ - zf(0.028)], [0.028, BYc - 0.094, BZ - zf(0.014)]], 0.0045, M.steelDark, { segLen: 0.05, radial: 8, part: part });
    K.tube(root, [[0.180, BYc - 0.043, BZ + zf(0.028)], [0.176, BYc - 0.070, BZ + zf(0.038)], [0.095, BYc - 0.088, BZ + zf(0.040)], [0.022, BYc - 0.092, BZ + zf(0.028)]], 0.0038, M.redCable, { segLen: 0.05, radial: 8, part: part });
    return root;
  }

  function build(version, opts) {
    const V = version;
    opts = opts || {};
    K.init();
    const paint = M[V.paint] || M.white;
    const lod = !opts.overheadCables;
    if (!M.windowDark) M.windowDark = new THREE.MeshStandardMaterial({ color: 0x0a1626, roughness: 0.10, metalness: 0.45, envMapIntensity: 1.35 });
    if (!M.greyHeater) M.greyHeater = new THREE.MeshStandardMaterial({ color: 0x8d949c, roughness: 0.62, metalness: 0.24, envMapIntensity: 0.9 });
    const g = new THREE.Group();
    g.name = 'CbTower';
    const out = { group: g };

    const TOP = 2.28;
    const TIER = { h1: 0.30, h2: 0.45, h3: 0.58, w1: 0.90, w2: 1.06, w3: 0.98 };
    const T2Y1 = TOP - TIER.h1;                    // 1.98
    const T2Y0 = T2Y1 - TIER.h2;                   // 1.53
    const T3Y1 = T2Y0;                             // 1.53
    const T3Y0 = T3Y1 - TIER.h3;                   // 0.95
    const Y1 = TOP - TIER.h1 / 2;                  // 2.13  TCP Match
    const Y2 = (T2Y0 + T2Y1) / 2;                  // 1.755 TCP Coil box
    const Y3 = (T3Y0 + T3Y1) / 2;                  // 1.24  Cb lower cover
    const Z1F = 0.24;                              // tier-1 front (recessed)
    const Z2F = 0.50;                              // tier-2 front
    const STACK_BOT = T3Y0;                        // 0.95

    /* tier sub-groups so each tier can be isolated / inspected separately */
    const t1 = new THREE.Group(); t1.name = 'Tier1_TCPMatch'; g.add(t1);
    const t2 = new THREE.Group(); t2.name = 'Tier2_TCPCoil'; g.add(t2);
    const t2sh = new THREE.Group(); t2sh.name = 'T2_Shell'; t2.add(t2sh);
    const t2fr = new THREE.Group(); t2fr.name = 'T2_Frame'; t2.add(t2fr); t2fr.visible = false;
    const t2co = new THREE.Group(); t2co.name = 'T2_Core'; t2.add(t2co); t2co.visible = false;
    const t3 = new THREE.Group(); t3.name = 'Tier3_CbLower'; g.add(t3);
    const heat = new THREE.Group(); heat.name = 'Heaters'; t2.add(heat);
    const rail = new THREE.Group(); rail.name = 'LiftRail'; g.add(rail);
    const low = new THREE.Group(); low.name = 'LowerFrame'; g.add(low);
    out.tier1 = t1; out.tier2 = t2; out.tier3 = t3;
    out.tier2Shell = t2sh; out.tier2Frame = t2fr; out.tier2Core = t2co;
    out.heaters = heat; out.rail = rail; out.lower = low;

    /* ============================================================
       TIER 1 — TCP Match  (y 1.98 .. 2.28, w 0.90, z −0.40 .. 0.24)
       v23 (실물 1000012872 · kiyo-cb-clean-2d.png): a COMPACT box set
       BACK ~26 cm behind the tier-2 front face. Clean off-white sheet
       metal front, round cooling fan upper-right, small 2×2 warning
       label cluster left-centre, lifting clamps top-left/right, black
       corrugated scrubber / exhaust hose bending up & back.
       ============================================================ */
    const T1W = TIER.w1, T1H = TIER.h1, T1D = 0.64, T1X = -0.03;
    const T1ZC = Z1F - T1D / 2;                    // -0.08 → z −0.40 .. 0.24
    const tcp = K.pbox(t1, T1W, T1H, T1D, paint, T1X, Y1, T1ZC, { r: 0.022, b: 0.009, part: 'tcpMatch' });
    tcp.name = 'TCPMatch';
    // top lid plate + front rim
    K.pbox(t1, T1W - 0.014, 0.016, T1D - 0.014, paint, T1X, TOP + 0.005, T1ZC, { r: 0.010, b: 0.004, part: 'tcpMatch' });
    // flush front door panel over a seam backing
    K.b(t1, T1W - 0.030, T1H - 0.036, 0.006, M.seam, T1X, Y1, Z1F + 0.0005, { cast: false, part: 'tcpMatch' });
    K.pbox(t1, T1W - 0.048, T1H - 0.056, 0.018, paint, T1X, Y1, Z1F + 0.006, { r: 0.010, b: 0.004, part: 'tcpMatch' });
    const T1Z = Z1F + 0.0155;                      // 0.2555 door front
    // bottom rail band + bolt row
    K.pbox(t1, T1W - 0.020, 0.022, 0.026, paint, T1X, 1.994, Z1F + 0.008, { r: 0.007, b: 0.003, part: 'tcpMatch' });
    seamZ(t1, T1W - 0.044, 0.004, T1X, 2.006, T1Z + 0.0005, 'tcpMatch');
    [-0.42, -0.28, -0.14, 0.0, 0.14, 0.28, 0.42].forEach(function (dx) {
      K.bolt(t1, T1X + dx * 0.92, 1.993, Z1F + 0.022, 0.0068, { part: 'tcpMatch' });
    });
    // door bolts
    [[-0.415, 2.268], [0.355, 2.268], [-0.415, 2.145], [0.355, 2.145], [-0.415, 2.022], [0.355, 2.022], [-0.03, 2.268], [-0.03, 2.022]].forEach(function (b) {
      K.bolt(t1, b[0], b[1], T1Z + 0.0006, 0.0066, { part: 'tcpMatch' });
    });
    // small 2×2 warning sticker cluster (left-centre, real photo ratio)
    K.decal(t1, K.tex('warnLabelA'), 0.086, 0.034, -0.268, 2.168, T1Z + 0.001, { part: 'tcpMatch' });
    K.decal(t1, K.tex('warnSmallC'), 0.110, 0.036, -0.152, 2.168, T1Z + 0.001, { part: 'tcpMatch' });
    K.decal(t1, K.tex('dangerLabelB'), 0.088, 0.040, -0.268, 2.112, T1Z + 0.001, { part: 'tcpMatch' });
    K.decal(t1, K.tex('warnSmallC'), 0.096, 0.032, -0.156, 2.108, T1Z + 0.001, { part: 'tcpMatch' });
    K.decal(t1, K.tex('labelStrip'), 0.076, 0.019, -0.372, 2.038, T1Z + 0.001, { part: 'tcpMatch' });
    K.decal(t1, K.tex('triSticker'), 0.030, 0.030, 0.052, 2.038, T1Z + 0.001, { part: 'tcpMatch' });
    // round cooling fan — right-front
    roundFan(t1, 0.258, 2.152, T1Z + 0.001, 0.070, 'tcpMatch', lod);
    // lifting clamps / latches — top-left and top-right
    function liftClamp(x) {
      const zc = Z1F - 0.070, y0 = TOP + 0.013;
      plateXY(t1, [
        [x - 0.038, y0 - 0.026], [x + 0.038, y0 - 0.026], [x + 0.030, y0 + 0.008],
        [x + 0.016, y0 + 0.034], [x - 0.016, y0 + 0.034], [x - 0.030, y0 + 0.008]
      ], 0.026, M.alu, zc, { part: 'tcpMatch', b: 0.004 });
      K.pbox(t1, 0.060, 0.012, 0.058, M.aluDark, x, y0 + 0.004, zc, { r: 0.003, b: 0.002, part: 'tcpMatch' });
      K.torus(t1, 0.020, 0.0065, M.steel, x, y0 + 0.044, zc, { part: 'tcpMatch', seg: 18, tub: 8 });
      if (!lod) {
        K.bolt(t1, x - 0.016, y0 - 0.012, zc + 0.014, 0.0060, { part: 'tcpMatch' });
        K.bolt(t1, x + 0.016, y0 - 0.012, zc + 0.014, 0.0060, { part: 'tcpMatch' });
      }
    }
    liftClamp(-0.410); liftClamp(0.350);
    // black corrugated scrubber / exhaust hose bending up & back from the top-right
    (function () {
      const collarX = 0.300, collarZ = T1ZC - 0.035;
      K.cyl(t1, 0.072, 0.078, 0.034, M.steelDark, collarX, TOP + 0.022, collarZ, { seg: 22, part: 'tcpMatch' });
      // v23d: smooth arc up & to the right, then down into the top of the right side box (drive box)
      const pts = lod
        ? [[collarX, TOP + 0.030, collarZ], [0.370, 2.46, 0.020], [0.470, 2.58, 0.220], [0.585, 2.56, 0.400], [0.640, 2.20, 0.440], [0.635, 1.975, 0.400]]
        : [[collarX, TOP + 0.030, collarZ], [0.365, 2.45, 0.015], [0.450, 2.57, 0.185], [0.550, 2.615, 0.345], [0.628, 2.49, 0.435], [0.645, 2.25, 0.452], [0.642, 2.03, 0.428], [0.634, 1.972, 0.400]];
      K.tube(t1, pts, 0.054, M.rubber, { segLen: 0.05, radial: 16, part: 'tcpMatch' });
      ribs(t1, pts, 0.0565, 0.0085, M.rubber, lod ? 6 : 15, { seg: 20, part: 'tcpMatch' });
      ringsAt(t1, pts, 0.060, 0.006, M.steelDark, [0.07, 0.93], { seg: 20, part: 'tcpMatch' });
    })();

    /* ============================================================
       TIER 2 — TCP Coil box + front Bias Match + side CDA heaters
       (y 1.53 .. 1.98, w 1.06, front z 0.50 → protrudes 26 cm
       ahead of the recessed TCP Match box above)
       ============================================================ */
    const up = K.pbox(t2sh, TIER.w2, TIER.h2, 0.600, paint, 0, Y2, -0.200, { r: 0.030, b: 0.012, part: 'cb' });
    up.name = 'CbUpper';
    const BAYX = 0.375, BAYY0 = T2Y0 + 0.055, BAYY1 = T2Y1 - 0.095;   // 1.585 .. 1.885
    const BAYZ = Z2F, BAYZ0 = 0.10;
    const BAYZc = (BAYZ + BAYZ0) / 2, BAYD = BAYZ - BAYZ0, BAYYC = (BAYY0 + BAYY1) / 2;
    // front frame strips around the Bias Match bay
    K.pbox(t2sh, TIER.w2, 0.095, BAYD, paint, 0, (BAYY1 + T2Y1) / 2, BAYZc, { r: 0.016, b: 0.007, part: 'cb' });          // top strip
    K.pbox(t2sh, TIER.w2, 0.055, BAYD, paint, 0, (T2Y0 + BAYY0) / 2, BAYZc, { r: 0.012, b: 0.005, part: 'cb' });          // bottom strip
    // v23d: wider hatch (bay ±0.435, strips 0.095) so the front reads as one integrated panel
    K.pbox(t2sh, 0.095, BAYY1 - BAYY0, BAYD, paint, -(0.435 + 0.53) / 2, BAYYC, BAYZc, { r: 0.010, b: 0.004, part: 'cb' }); // left strip
    K.pbox(t2sh, 0.095, BAYY1 - BAYY0, BAYD, paint, (0.435 + 0.53) / 2, BAYYC, BAYZc, { r: 0.010, b: 0.004, part: 'cb' });  // right strip
    // dark recess behind the bay + thin seams around the hatch opening
    K.b(t2sh, 0.870, BAYY1 - BAYY0, 0.004, M.innerDark, 0, BAYYC, BAYZ0 + 0.004, { cast: false, part: 'biasMatch' });
    [BAYY1 + 0.002, BAYY0 - 0.002].forEach(function (y) {
      K.b(t2sh, 0.866, 0.004, 0.006, M.seam, 0, y, BAYZ + 0.001, { cast: false, part: 'cb' });
    });
    [0.437, -0.437].forEach(function (x) {
      K.b(t2sh, 0.004, BAYY1 - BAYY0, 0.006, M.seam, x, BAYYC, BAYZ + 0.001, { cast: false, part: 'cb' });
    });
    // protruding top step ledge (the shelf in front of the recessed TCP Match)
    K.pbox(t2sh, 1.078, 0.028, 0.172, paint, 0, 1.968, 0.415, { r: 0.010, b: 0.005, part: 'cb' });
    [-0.46, -0.32, -0.18, 0.0, 0.18, 0.32, 0.46].forEach(function (x) {
      K.bolt(t2sh, x, 1.983, 0.462, 0.0072, { axis: 'y', part: 'cb' });
    });
    seamZ(t2sh, 1.058, 0.006, 0, T2Y1 - 0.022, BAYZ + 0.001, 'cb');
    // top strip labels (small neat) & bolts
    K.decal(t2sh, K.tex('warnLabelA'), 0.170, 0.068, -0.345, 1.932, BAYZ + 0.0015, { part: 'cb' });
    K.decal(t2sh, K.tex('dangerLabelB'), 0.170, 0.076, 0.010, 1.932, BAYZ + 0.0015, { part: 'cb' });
    K.decal(t2sh, K.tex('warnSmallC'), 0.112, 0.036, 0.270, 1.932, BAYZ + 0.0015, { part: 'cb' });
    K.decal(t2sh, K.tex('triSticker'), 0.028, 0.028, 0.402, 1.932, BAYZ + 0.0015, { part: 'cb' });
    [-0.490, -0.200, 0.175, 0.490].forEach(function (x) { K.bolt(t2sh, x, 1.955, BAYZ + 0.0012, 0.0064, { part: 'cb' }); });
    // bottom strip bolts
    [-0.460, -0.300, 0.300, 0.460].forEach(function (x) { K.bolt(t2sh, x, 1.560, BAYZ + 0.0012, 0.0064, { part: 'cb' }); });
    // side strips: notes / small labels (left strip + right strip)
    K.decal(t2sh, K.tex('whiteNote'), 0.078, 0.040, -0.4825, 1.812, BAYZ + 0.0015, { part: 'cb' });
    K.decal(t2sh, K.tex('triSticker'), 0.026, 0.026, -0.4825, 1.650, BAYZ + 0.0015, { part: 'cb' });
    K.decal(t2sh, K.dynText('TCP COIL', { w: 384, h: 96, bg: '#e9e9e4', color: '#3a3f45', size: 56, weight: '800', border: '#8a9096', borderW: 5 }),
      0.082, 0.022, 0.4825, 1.800, BAYZ + 0.0015, { part: 'cb' });
    K.decal(t2sh, K.tex('warnSmallC'), 0.082, 0.027, 0.4825, 1.726, BAYZ + 0.0015, { part: 'cb' });
    K.decal(t2sh, K.tex('labelStrip'), 0.078, 0.019, 0.4825, 1.658, BAYZ + 0.0015, { part: 'cb' });

    // ---- Bias Match module (Lam 832-038915-101) in the tier-2 front bay ----
    const bmDrawer = buildBiasMatchDrawer(t2, { scale: 1, lod: lod, hoodMat: paint, doorStyle: true });
    bmDrawer.group.position.set(0, BAYY0, 0.30);
    out.bmDrawer = bmDrawer; out.bmHood = bmDrawer.hood;
    // v23d: widen the hatch to the full bay width with side filler plates attached to the hood
    if (bmDrawer.hood) {
      [-1, 1].forEach(function (sx) {
        K.pbox(bmDrawer.hood, 0.064, 0.270, 0.400, paint, sx * 0.405, 0.150, 0.0, { r: 0.006, b: 0.003, part: 'biasMatch' });
        K.b(bmDrawer.hood, 0.003, 0.244, 0.004, M.seam, sx * 0.3745, 0.150, 0.1975, { cast: false, part: 'biasMatch' });
      });
      K.decal(bmDrawer.hood, K.tex('blueNote'), 0.070, 0.052, 0.405, 0.238, 0.2015, { part: 'biasMatch' });
      K.decal(bmDrawer.hood, K.tex('warnSmallC'), 0.070, 0.023, 0.405, 0.152, 0.2015, { part: 'biasMatch' });
      [-0.405, 0.405].forEach(function (sx) {
        K.bolt(bmDrawer.hood, sx, 0.276, 0.2015, 0.0058, { part: 'biasMatch' });
        K.bolt(bmDrawer.hood, sx, 0.024, 0.2015, 0.0058, { part: 'biasMatch' });
      });
    }

    // bottom-left hinge bracket + bottom-right corner bracket
    plateXY(t2sh, [[-0.472, 1.512], [-0.386, 1.512], [-0.392, 1.552], [-0.414, 1.572], [-0.448, 1.572], [-0.464, 1.552]],
      0.030, M.steelDark, Z2F + 0.005, { part: 'cb', b: 0.006 });
    K.bolt(t2sh, -0.428, 1.537, Z2F + 0.024, 0.0095, { part: 'cb' });
    plateXY(t2sh, [[0.382, 1.510], [0.506, 1.510], [0.506, 1.548], [0.480, 1.576], [0.428, 1.554]],
      0.032, M.steelDark, Z2F + 0.005, { part: 'cb', b: 0.006 });
    K.bolt(t2sh, 0.456, 1.534, Z2F + 0.025, 0.010, { part: 'cb' });
    // top-right latch catch on the step ledge
    K.pbox(t2sh, 0.080, 0.022, 0.050, M.steelDark, 0.300, 1.994, 0.470, { r: 0.006, b: 0.003, part: 'cb' });
    K.bolt(t2sh, 0.300, 1.994, 0.4975, 0.0058, { part: 'cb' });
    // right side small D-handle on a mount plate
    K.pbox(t2sh, 0.014, 0.130, 0.070, M.steelDark, 0.532, 1.755, 0.468, { r: 0.006, b: 0.003, part: 'cb' });
    K.handle(t2sh, [0.540, 1.710, 0.468], [0.540, 1.800, 0.468], [1, 0, 0], 0.050, 0.0085, M.steel);
    K.bolt(t2sh, 0.5405, 1.695, 0.468, 0.0058, { axis: 'x', part: 'cb' });
    K.bolt(t2sh, 0.5405, 1.815, 0.468, 0.0058, { axis: 'x', part: 'cb' });
    // bottom overhanging lip + seam shadow + bolts
    K.pbox(t2sh, 1.072, 0.030, 0.055, paint, 0, 1.525, 0.486, { r: 0.010, b: 0.004, part: 'cb' });
    K.b(t2sh, 1.040, 0.024, 0.026, M.deep, 0, 1.512, 0.480, { cast: false, part: 'cb' });
    K.pbox(t2sh, 0.100, 0.026, 0.030, M.steelDark, 0.080, 1.523, 0.517, { r: 0.006, b: 0.003, part: 'cb' });
    K.bolt(t2sh, 0.080, 1.523, 0.533, 0.0058, { part: 'cb' });
    [-0.420, -0.140, 0.270, 0.430].forEach(function (x) { K.bolt(t2sh, x, 1.524, 0.515, 0.007, { part: 'cb' }); });

    // main black cable / hose harness crossing the tier-2 front diagonally to the right side box
    (function () {
      const hp = [[-0.455, 1.958, 0.512], [-0.300, 1.930, 0.552], [-0.090, 1.878, 0.578], [0.140, 1.812, 0.572], [0.330, 1.742, 0.552], [0.470, 1.672, 0.530], [0.560, 1.630, 0.505], [0.590, 1.600, 0.480]];
      K.tube(t2sh, hp, 0.017, M.rubber, { segLen: 0.06, radial: 12, part: 'cb' });
      K.tube(t2sh, hp.map(function (p, i) { return [p[0] + 0.014, p[1] - 0.026, p[2] - 0.010]; }), 0.011, M.rubber, { segLen: 0.06, radial: 10, part: 'cb' });
      clampBand(t2sh, hp, 0.019, 0.50, 'cb');
      clampBand(t2sh, hp, 0.019, 0.82, 'cb');
      K.pbox(t2sh, 0.030, 0.050, 0.040, M.steelDark, -0.448, 1.950, 0.520, { r: 0.006, b: 0.003, part: 'cb' });
      K.bolt(t2sh, -0.448, 1.950, 0.543, 0.0056, { part: 'cb' });
    })();

    /* ---- horizontal cylindrical CDA heaters on BOTH side walls ---- */
    // left: full grey panel + D-cover + grille + barrel (photo 1000012872 / real-heater-cover-left)
    buildCdaHeater(heat, { x: -0.53, y: 1.79, z: -0.20, side: -1, lod: lod, name: 'CDAHeater', panelSpan: 0.29, coverOff: -0.04, grilleOff: 0.20 });
    // right: symmetric D-cover assembly placed behind the lift-rail pillar (z -0.50..-0.18)
    buildCdaHeater(heat, { x: 0.53, y: 1.79, z: -0.34, side: 1, lod: lod, name: 'CDAHeater', panelSpan: 0.16, coverOff: 0.0, grilleOff: null });

    /* ---- tier-2 cutaway frame + inner TCP coil core (inspect 'tier2-cut') ---- */
    (function () {
      // open frame (roof / back / two side walls / bottom / front corner posts)
      // cutaway roof: rear strip only (front 2/3 open so the coil core is visible from above)
      K.pbox(t2fr, 0.960, 0.040, 0.300, paint, 0, T2Y1 - 0.020, -0.335, { r: 0.014, b: 0.008, part: 'cb' });
      K.pbox(t2fr, 0.960, 0.410, 0.030, paint, 0, Y2, -0.475, { r: 0.010, b: 0.006, part: 'cb' });
      K.pbox(t2fr, 0.030, 0.410, 0.900, paint, -0.455, Y2, -0.020, { r: 0.010, b: 0.006, part: 'cb' });
      K.pbox(t2fr, 0.030, 0.410, 0.900, paint, 0.455, Y2, -0.020, { r: 0.010, b: 0.006, part: 'cb' });
      K.pbox(t2fr, 0.960, 0.030, 0.900, paint, 0, T2Y0 + 0.015, -0.020, { r: 0.010, b: 0.005, part: 'cb' });
      [[-0.445, 0.435], [0.445, 0.435]].forEach(function (p) {
        K.pbox(t2fr, 0.050, 0.410, 0.050, paint, p[0], Y2, p[1], { r: 0.010, b: 0.006, part: 'cb' });
      });
      // inner TCP coil core: ceramic support plate + dual concentric spiral copper coil + bus
      K.lathe(t2co, [[0.001, 1.655], [0.400, 1.655], [0.400, 1.690], [0.001, 1.690]], 48, M.ceramic, 0, 0, -0.02, { part: 'tcpCoil' });
      K.tube(t2co, spiralPts(0.070, 0.225, 2.6, 1.745, 0, -0.02), 0.016, M.copper, { radial: 10, segLen: 0.03, part: 'tcpCoil' });
      K.tube(t2co, spiralPts(0.270, 0.380, 1.8, 1.745, 0, -0.02), 0.016, M.copper, { radial: 10, segLen: 0.03, part: 'tcpCoil' });
      K.pbox(t2co, 0.050, 0.012, 0.260, M.copper, 0.100, 1.775, -0.360, { r: 0.006, b: 0.004, part: 'tcpCoil' });
      K.pbox(t2co, 0.050, 0.012, 0.260, M.copper, -0.100, 1.775, -0.360, { r: 0.006, b: 0.004, part: 'tcpCoil' });
      // hot-air plenum ring (fed by the two side CDA heaters) around the coil/window
      K.torus(t2co, 0.418, 0.024, M.steelDark, 0, 1.760, -0.02, { rx: Math.PI / 2, seg: 40, part: 'heaters' });
      K.tube(t2co, [[-0.445, 1.646, -0.24], [-0.428, 1.660, -0.18], [-0.408, 1.668, -0.08], [-0.415, 1.760, -0.005]], 0.022, M.ductSilver, { segLen: 0.05, radial: 12, part: 'heaters' });
      K.tube(t2co, [[0.445, 1.646, -0.34], [0.426, 1.660, -0.27], [0.408, 1.668, -0.12], [0.415, 1.760, -0.025]], 0.022, M.ductSilver, { segLen: 0.05, radial: 12, part: 'heaters' });
    })();

    /* ============================================================
       TIER 3 — Cb lower cover (y 0.95 .. 1.53, w 0.98)
       v23 (실물 1000012872 비율): fine micro-perforated panels left &
       right, dark rounded viewing window at centre, red EMO button
       upper-left, Lam logo lower-left, small caution stickers.
       ============================================================ */
    const lo = K.pbox(t3, TIER.w3, TIER.h3, 1.04, paint, 0, Y3, 0.01, { r: 0.028, b: 0.012, part: 'cb' });
    lo.name = 'CbLower';
    K.b(t3, 0.955, 0.560, 0.008, M.seam, 0, Y3, 0.531, { cast: false, part: 'cb' });
    K.pbox(t3, 0.955, 0.560, 0.026, paint, 0, Y3, 0.542, { r: 0.012, b: 0.006, part: 'cb' });
    const Z3 = 0.5555;                             // cover front face
    // thin vertical seam (two-panel cover look)
    seamZ(t3, 0.004, 0.542, 0.152, Y3, Z3 + 0.0006, 'cb');
    seamZ(t3, 0.004, 0.542, -0.250, Y3, Z3 + 0.0006, 'cb');
    // fine micro-perforated panels (left upper + right flanking the window)
    const perfL = new THREE.Mesh(new THREE.PlaneGeometry(0.200, 0.150), K.perfMat('perfFine', 2.0, 1.5, 'perfBump'));
    perfL.position.set(-0.350, 1.375, Z3 + 0.0012); perfL.userData.part = 'cb'; t3.add(perfL);
    const perfR = new THREE.Mesh(new THREE.PlaneGeometry(0.290, 0.290), K.perfMat('perfFine', 2.9, 2.9, 'perfBump'));
    perfR.position.set(0.320, 1.305, Z3 + 0.0012); perfR.userData.part = 'cb'; t3.add(perfR);
    // central dark rounded viewing window
    const winMesh = new THREE.Mesh(K.plate(roundRectShape(0.290, 0.170, 0.034), 0.012, { b: 0.004, seg: 3 }), M.windowDark);
    winMesh.position.set(0.015, 1.318, Z3 + 0.003); winMesh.castShadow = false; winMesh.userData.part = 'cb'; t3.add(winMesh);
    const winRim = new THREE.Mesh(K.plate(roundRectShape(0.306, 0.186, 0.040), 0.006, { b: 0.002, seg: 3 }), M.steelDark);
    winRim.position.set(0.015, 1.318, Z3 + 0.0008); winRim.castShadow = false; winRim.userData.part = 'cb'; t3.add(winRim);
    // EMO button — upper left (yellow housing + red mushroom)
    K.pbox(t3, 0.066, 0.066, 0.026, M.yellow, -0.418, 1.462, Z3 + 0.012, { r: 0.008, b: 0.004, part: 'cb' });
    K.cyl(t3, 0.030, 0.030, 0.008, M.steel, -0.418, 1.462, Z3 + 0.028, { rx: Math.PI / 2, seg: 22, part: 'cb' });
    K.cyl(t3, 0.025, 0.025, 0.016, M.red, -0.418, 1.462, Z3 + 0.036, { rx: Math.PI / 2, seg: 22, part: 'cb' });
    // blue note left of the window
    K.decal(t3, K.tex('blueNote'), 0.086, 0.078, -0.335, 1.245, Z3 + 0.0022, { part: 'cb' });
    // small caution stickers right of the window
    K.decal(t3, K.tex('goldLabel'), 0.050, 0.040, 0.205, 1.438, Z3 + 0.0022, { part: 'cb' });
    K.decal(t3, K.tex('warnSmallC'), 0.112, 0.036, 0.337, 1.438, Z3 + 0.0022, { part: 'cb' });
    K.decal(t3, K.tex('dangerLabelB'), 0.132, 0.058, 0.262, 1.372, Z3 + 0.0022, { part: 'cb' });
    K.decal(t3, K.tex('whiteNote'), 0.104, 0.056, 0.262, 1.282, Z3 + 0.0022, { part: 'cb' });
    K.decal(t3, K.tex('labelStrip'), 0.078, 0.019, 0.262, 1.226, Z3 + 0.0022, { part: 'cb' });
    // Lam logo — lower left
    K.decal(t3, K.tex('lamKiyo'), 0.215, 0.047, -0.330, 1.002, Z3 + 0.0022, { part: 'cb' });
    // cover bolts
    [[-0.452, 1.508], [0.452, 1.508], [-0.452, 0.972], [0.452, 0.972], [-0.452, 1.240], [0.452, 1.240],
     [-0.02, 1.512], [-0.02, 0.968], [0.24, 0.968], [0.24, 1.512]].forEach(function (b) {
      K.bolt(t3, b[0], b[1], Z3 + 0.0006, 0.0068, { part: 'cb' });
    });

    /* ---- AC / SSR breaker box — right lower side (tier-3 level) ---- */
    (function () {
      const SX = 0.49 + 0.036, SY = 1.170, SZ = 0.330;
      K.pbox(t3, 0.070, 0.200, 0.180, M.dark, SX, SY, SZ, { r: 0.010, b: 0.004, part: 'heaters' });
      for (let i = 0; i < 6; i++) K.pbox(t3, 0.010, 0.120, 0.010, M.alu, SX + 0.030, SY, SZ - 0.062 + i * 0.025, { r: 0.003, b: 0.002, part: 'heaters', cast: false });
      [0.048, 0.0, -0.048].forEach(function (dz) {
        K.pbox(t3, 0.014, 0.046, 0.030, M.whiteCable, SX + 0.038, SY, SZ + dz, { r: 0.003, b: 0.002, part: 'heaters' });
        K.pbox(t3, 0.016, 0.016, 0.012, M.black, SX + 0.044, SY + 0.012, SZ + dz, { r: 0.002, b: 0.001, part: 'heaters' });
      });
      K.decal(t3, K.dynText('SSR BREAKER', { w: 384, h: 96, bg: '#f0c41d', color: '#141414', size: 48, weight: '900', border: '#141414', borderW: 6 }),
        0.098, 0.028, SX + 0.0365, SY + 0.074, SZ, { ry: Math.PI / 2, part: 'heaters' });
      K.tube(t3, [[SX + 0.014, SY - 0.095, SZ - 0.02], [SX - 0.004, SY - 0.165, SZ - 0.02], [0.49 - 0.014, SY - 0.255, SZ - 0.03]], 0.008, M.rubber, { segLen: 0.05, radial: 8, part: 'heaters' });
    })();

    /* ============================================================
       RIGHT LIFT PILLAR  (unchanged from v22 — 2-row slotted rail,
       tier-2 side drive box, lower control boxes)
       ============================================================ */
    const RX = 0.645;
    K.pbox(rail, 0.190, 2.120, 0.420, paint, RX, 1.800, 0.040, { r: 0.018, b: 0.010, part: 'liftRail' });
    K.pbox(rail, 0.190, 2.080, 0.028, paint, RX, 1.800, 0.240, { r: 0.010, b: 0.005, part: 'liftRail' });
    K.pbox(rail, 0.212, 0.034, 0.440, paint, RX, 2.860, 0.040, { r: 0.010, b: 0.005, part: 'liftRail' });
    // finished top cap housing + trim plate + bolts
    K.pbox(rail, 0.228, 0.050, 0.596, paint, RX, 2.900, -0.040, { r: 0.016, b: 0.006, part: 'liftRail' });
    K.pbox(rail, 0.180, 0.060, 0.360, paint, RX, 2.952, 0.030, { r: 0.020, b: 0.008, part: 'liftRail' });
    K.pbox(rail, 0.192, 0.012, 0.372, M.alu, RX, 2.986, 0.030, { r: 0.005, b: 0.003, part: 'liftRail' });
    [-0.060, 0.060].forEach(function (dx) {
      [0.100, -0.060].forEach(function (dz) { K.bolt(rail, RX + dx, 2.993, dz, 0.006, { axis: 'y', part: 'liftRail' }); });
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
    // white square lift drive / control box (tier-2 side box) + top knob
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
       LOWER OPEN FRAME (y 0 .. 0.95)
       ============================================================ */
    K.b(low, 0.96, 0.05, 0.96, M.dark, 0, 0.025, -0.02);
    K.b(low, 0.94, 0.86, 0.02, M.innerDark, 0, 0.48, -0.50);
    K.pbox(low, 0.96, 0.06, 0.96, paint, 0, STACK_BOT - 0.01, -0.02, { r: 0.015, b: 0.010 });
    // side frame rails
    K.pbox(low, 0.026, 0.86, 0.94, paint, 0.468, 0.48, -0.02, { r: 0.008, b: 0.004, part: 'cb' });
    K.pbox(low, 0.026, 0.86, 0.90, paint, -0.492, 0.48, -0.02, { r: 0.008, b: 0.004, part: 'cb' });

    /* ---- lower-left pedestal (labels + vent + floor mount) ---- */
    const ped = new THREE.Group(); low.add(ped); ped.name = 'LowerLeftPedestal';
    const PX = -0.425;
    K.pbox(ped, 0.155, 0.880, 0.300, paint, PX, 0.490, 0.300, { r: 0.016, b: 0.008, part: 'cb' });
    K.pbox(ped, 0.170, 0.024, 0.320, paint, PX, 0.935, 0.300, { r: 0.008, b: 0.004, part: 'cb' });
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
    const core = new THREE.Group(); low.add(core); out.core = core;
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

    const genRoot = new THREE.Group(); genRoot.name = 'GEN'; g.add(genRoot); out.genRoot = genRoot;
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
    const neck = new THREE.Group(); neck.name = 'Neck'; g.add(neck);
    K.pbox(neck, 0.56, 0.46, 0.42, M.greyPanel, 0, 1.30, -0.70, { r: 0.04, b: 0.02 });
    K.pbox(neck, 0.34, 0.16, 0.05, M.dark, 0, 1.30, -0.925, { r: 0.015, b: 0.008 });
    K.pbox(neck, 0.06, 0.22, 0.16, M.steelDark, 0.22, 1.30, -0.90, { r: 0.012, b: 0.008 });
    K.cyl(neck, 0.045, 0.045, 0.14, M.aluDark, 0.30, 1.30, -0.90, { seg: 18 });

    /* ============================================================
       Overhead hose / cable bundle (Cb mode only) — right lift rail
       side only. The old left-hoist loops are GONE in v23.
       ============================================================ */
    if (opts.overheadCables) {
      const cab = new THREE.Group(); cab.name = 'OverheadCables'; rail.add(cab);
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
      // black cable arching from the TCP Match rear top over to the lift rail top
      const t1ToRail = [[-0.360, 2.320, -0.330], [-0.230, 2.560, -0.400], [0.010, 2.840, -0.330], [0.290, 3.010, -0.170], [0.510, 2.990, -0.060], [0.610, 2.950, -0.040]];
      K.tube(cab, t1ToRail, 0.020, M.rubber, { segLen: 0.07, radial: 10, part: 'tcpMatch' });
      clampBand(cab, t1ToRail, 0.020, 0.52, 'tcpMatch');
      // secondary corrugated exhaust duct rising behind the right lift rail + vertical steel pipe
      const duct2 = [[0.360, 2.040, -0.560], [0.400, 2.220, -0.610], [0.470, 2.440, -0.630], [0.560, 2.700, -0.600], [0.640, 2.950, -0.540]];
      K.tube(cab, duct2, 0.072, M.ductSilver, { segLen: 0.045, radial: 16, part: 'liftRail' });
      ribs(cab, duct2, 0.076, 0.010, M.alu, 11, { seg: 20, part: 'liftRail' });
      K.cyl(cab, 0.020, 0.020, 0.900, M.steel, 0.470, 2.460, -0.650, { seg: 14, part: 'liftRail' });
      [2.150, 2.560, 2.880].forEach(function (y) {
        K.pbox(cab, 0.060, 0.022, 0.040, M.steelDark, 0.470, y, -0.640, { r: 0.005, b: 0.002, part: 'liftRail' });
      });
    } else if (!opts.overheadCables) {
      // (cluster LOD: no overhead bundles — keep mesh count low)
    }

    /* ---- callouts ---- */
    out.callouts = [
      { p: [-0.36, 2.13, 0.26], t: 'TCP Match', s: '뒤로 들어간 컴팩트 매처 · 쿨링 팬 · 배기 호스', left: true },
      { p: [-0.34, 1.46, 0.56], t: 'Cb (3-Stack Chamber)', s: 'TCP Coil 상자 + 3단 하단 커버', left: true },
      { p: [-0.66, 1.80, -0.22], t: 'CDA Heaters', s: 'D자형 히터 커버 + 수평 원통형 히터 배럴', left: true },
      { p: [0.30, 1.74, 0.50], t: 'Bias Match', s: '2단 전면 매처 · Lam 832-038915-101' },
      { p: [0.04, 0.62, 0.10], t: 'ESC + TMP', s: 'ESC 하부 · 터보펌프 · 포라인' },
      { p: [0.0, 0.34, 1.335], t: 'GEN Cover', s: 'LVBP / HVBP' }
    ];

    out.height = TOP;
    return out;
  }

  global.KiyoCb = { build: build, buildBiasMatchDrawer: buildBiasMatchDrawer, buildCdaHeater: buildCdaHeater };
})(window);
