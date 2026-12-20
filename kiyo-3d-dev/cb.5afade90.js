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
    if (!doorStyle) {   // v24: the full-width door carries its own bottom-centre latch
      K.pbox(root, 0.060, 0.052, 0.040, M.alu, 0.05, 0.030, HD + 0.008, { r: 0.006, b: 0.003, part: part });
      K.cyl(root, 0.013, 0.013, 0.058, M.steel, 0.05, 0.028, HD + 0.022, { rx: Math.PI / 2, seg: 16, part: part });
      K.bolt(root, 0.05, 0.028, HD + 0.052, 0.0075, { part: part });
    }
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
      // v24: silver slotted flexible coupling near the VVC (2nd of the pair per row → 4 couplings total)
      latheX([[0.001, 0], [0.0215, 0], [0.0215, 0.006], [0.0155, 0.008], [0.0215, 0.010], [0.0155, 0.012],
        [0.0215, 0.014], [0.0155, 0.016], [0.0215, 0.018], [0.0215, 0.026], [0.001, 0.026]], 20, M.steel, 0.038, Y, zc);
      K.torus(root, 0.0205, 0.0032, M.steelDark, 0.038, Y, zc, { ry: Math.PI / 2, part: part, seg: 18, tub: 6 });
      K.torus(root, 0.0205, 0.0032, M.steelDark, 0.064, Y, zc, { ry: Math.PI / 2, part: part, seg: 18, tub: 6 });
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
      // (v24: offsets tightened so every fitting stays inside the 0.40 m drawer depth behind the door)
      cylZ(0.0115, 0.030, M.whiteCable, 0.140, 0.134, zc + dir * 0.056, { part: part });
      K.torus(root, 0.0118, 0.0028, M.red, 0.140, 0.134, zc + dir * 0.065, { rx: Math.PI / 2, part: part, seg: 16, tub: 6 });
      K.pbox(root, 0.020, 0.030, 0.012, M.black, 0.140, 0.134, zc + dir * 0.066, { r: 0.003, b: 0.0015, part: part });
      // translucent rectangular flow sensor / indicator block with red insert + black cap
      K.pbox(root, 0.032, 0.026, 0.030, M.clearTube, 0.140, 0.134, zc + dir * 0.070, { r: 0.004, b: 0.002, part: part });
      K.cyl(root, 0.0065, 0.0065, 0.026, M.red, 0.140, 0.134, zc + dir * 0.071, { rx: Math.PI / 2, seg: 12, part: part });
      K.pbox(root, 0.014, 0.014, 0.012, M.black, 0.140, 0.134, zc + dir * 0.080, { r: 0.003, b: 0.0015, part: part });
      K.decal(root, K.dynText(row === 1 ? 'IN' : 'OUT', { w: 128, h: 96, color: '#30343a', size: 62, weight: '800' }), 0.024, 0.017, 0.140, 0.1475, zc + dir * 0.070, { part: part, rx: -Math.PI / 2 });
      // translucent water-cooling tube running along the side rail to the right end
      const zt = dir * 0.162;
      K.tube(root, [[0.140, 0.134, zc + dir * 0.080], [0.170, 0.128, dir * 0.150], [0.225, 0.125, zt], [0.310, 0.125, zt],
        [0.352, 0.140, dir * 0.158], [0.366, 0.185, dir * 0.138], [0.366, 0.232, dir * 0.112]], 0.0078, M.clearTube, { segLen: 0.045, radial: 10, part: part });
      // brass hard line bent from the VVC block to the front
      K.tube(root, [[0.120, 0.228, zc + dir * 0.040], [0.105, 0.245, zc + dir * 0.064], [0.070, 0.248, dir * 0.132],
        [0.040, 0.215, dir * 0.158], [0.040, 0.165, dir * 0.160], [0.075, 0.150, dir * 0.166]], 0.0058, M.brass, { segLen: 0.035, radial: 8, part: part });
      cylZ(0.011, 0.030, M.brass, 0.366, 0.246, dir * 0.114, { part: part });
    });

    /* ---- grey flat ribbon cable + connector from the PCB edge to the bulkhead (bias-match-1.jpg) ---- */
    K.pbox(root, 0.070, 0.024, 0.014, M.greyPanel, -0.238, TOPY + 0.012, -0.150, { r: 0.003, b: 0.0015, part: part });
    K.tube(root, [[-0.238, TOPY + 0.010, -0.150], [-0.205, TOPY + 0.020, -0.132], [-0.176, TOPY + 0.024, -0.118],
      [-0.150, TOPY + 0.020, -0.108], [-0.132, TOPY + 0.006, -0.100]], 0.0075, M.greyPanel, { segLen: 0.028, radial: 8, part: part });
    K.pbox(root, 0.012, 0.030, 0.090, M.greyPanel, -0.128, TOPY + 0.012, -0.100, { r: 0.003, b: 0.0015, part: part });

    /* ---- centre brass spiral coil inductor (3 turns, tight) between the VVCs ---- */
    (function () {
      const pts = [], n = 96, turns = 3.0, x0 = 0.030, x1 = 0.128, R = 0.030, Yc = 0.175;
      for (let i = 0; i <= n; i++) {
        const t = i / n, a = t * turns * Math.PI * 2;
        pts.push(new THREE.Vector3(x0 + (x1 - x0) * t, Yc + Math.cos(a) * R, Math.sin(a) * R));
      }
      K.tube(root, pts, 0.0062, M.brass, { segLen: 0.016, radial: 10, part: part });
      K.tube(root, [[0.030, Yc + R, 0], [0.022, 0.226, 0.040], [0.046, 0.236, 0.082], [0.090, 0.218, 0.092], [0.118, 0.195, 0.095]], 0.0058, M.brass, { segLen: 0.035, radial: 10, part: part });
      K.tube(root, [[0.128, Yc + R, 0], [0.140, 0.226, -0.042], [0.118, 0.236, -0.086], [0.090, 0.218, -0.092], [0.118, 0.195, -0.095]], 0.0058, M.brass, { segLen: 0.035, radial: 10, part: part });
      K.tube(root, [[0.130, 0.118, 0.105], [0.150, 0.108, 0.150], [0.220, 0.104, 0.168], [0.310, 0.104, 0.168], [0.350, 0.110, 0.150]], 0.0090, M.brass, { segLen: 0.05, radial: 10, part: part });
    })();

    /* ---- RF output connector bar + 3D bent busbar joining both VVC outputs ---- */
    K.pbox(root, 0.014, 0.200, 0.026, M.brass, 0.366, 0.175, 0, { r: 0.004, b: 0.002, part: part });
    cylX(0.026, 0.030, M.brass, 0.388, 0.175, 0, { part: part });
    cylX(0.014, 0.026, M.steel, 0.410, 0.175, 0, { part: part });
    K.tube(root, [[0.312, 0.135, -0.095], [0.345, 0.120, -0.050], [0.345, 0.120, 0.050], [0.312, 0.135, 0.095]], 0.0085, M.brass, { segLen: 0.04, radial: 10, part: part });
    /* ---- v24 auxiliary output coil : 2-turn brass spiral around the RF output stub (right side) ---- */
    (function () {
      const pts = [], n = 72, turns = 2.0, xa = 0.356, xb = 0.392, R = 0.035;
      for (let i = 0; i <= n; i++) {
        const t = i / n, a = t * turns * Math.PI * 2 + Math.PI * 0.5;
        pts.push(new THREE.Vector3(xa + (xb - xa) * t, 0.175 + Math.cos(a) * R, Math.sin(a) * R));
      }
      K.tube(root, pts, 0.0048, M.brass, { segLen: 0.016, radial: 8, part: part });
    })();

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
    if (doorStyle) {
      /* ===== v24 — tier-2 Bias Match front door =====
         1:1 with kiyo-cb-clean-tier2-crop.png : one straight vertical rectangular
         sheet-metal door panel covering the whole tier-2 front bay.
         Local frame = drawer root (world origin y 1.585, z 0.30):
           door world x -0.493..0.493 · y 1.572..1.940 · front face z 0.506 */
      const DW = 0.986, DH = 0.368, DD = 0.018;
      const DY = 0.171, DZ = 0.197;                 // door centre (local)
      const DF = DZ + DD / 2;                       // 0.206 front face (local z)
      K.pbox(hood, DW, DH, DD, hoodMat, 0, DY, DZ, { r: 0.014, b: 0.006, part: part });
      // very thin inset reveal line around the door face (folded-sheet edge)
      K.b(hood, DW - 0.036, 0.0022, 0.002, M.seam, 0, DY + DH / 2 - 0.020, DF + 0.0002, { cast: false, part: part });
      K.b(hood, DW - 0.036, 0.0022, 0.002, M.seam, 0, DY - DH / 2 + 0.020, DF + 0.0002, { cast: false, part: part });
      K.b(hood, 0.0022, DH - 0.040, 0.002, M.seam, -DW / 2 + 0.020, DY, DF + 0.0002, { cast: false, part: part });
      K.b(hood, 0.0022, DH - 0.040, 0.002, M.seam, DW / 2 - 0.020, DY, DF + 0.0002, { cast: false, part: part });

      // ---- door labels, 1:1 with the drawing ----
      // top-left : yellow CAUTION sticker + hazard triangle
      K.decal(hood, K.tex('cautionDoorTop'), 0.185, 0.070, -0.375, 0.237, DF + 0.0008, { part: part });
      // top-centre : orange WARNING label flanked by two yellow triangles
      K.decal(hood, K.tex('warnDoorTop'), 0.190, 0.086, 0.055, 0.237, DF + 0.0008, { part: part });
      // lower-centre : compact yellow CAUTION sticker
      K.decal(hood, K.tex('cautionDoorLow'), 0.140, 0.056, 0.075, 0.087, DF + 0.0008, { part: part });
      // lower-left : white square nameplate / service label
      K.decal(hood, K.tex('bmNameplate'), 0.150, 0.064, -0.365, 0.117, DF + 0.0008, { part: part });

      // ---- vertical bolt column (3~4 points) + bottom bolt row ----
      [0.300, 0.205, 0.110].forEach(function (by) { K.bolt(hood, -0.246, by, DF + 0.0008, 0.0066, { part: part }); });
      [-0.276, -0.158, -0.039, 0.118, 0.286, 0.394].forEach(function (bx) { K.bolt(hood, bx, 0.010, DF + 0.0008, 0.0064, { part: part }); });
      [0.300, 0.010].forEach(function (by) { K.bolt(hood, 0.448, by, DF + 0.0008, 0.0062, { part: part }); });

      // ---- top edge : row of hinge knuckles + top-right hinge bracket ----
      [-0.400, -0.248, -0.096, 0.056, 0.208, 0.360].forEach(function (hx) {
        K.cyl(hood, 0.0105, 0.0105, 0.022, M.steelDark, hx, 0.358, DF - 0.004, { rx: Math.PI / 2, seg: 14, part: part });
      });
      K.pbox(hood, 0.086, 0.022, 0.062, M.steelDark, 0.430, 0.354, DF - 0.030, { r: 0.006, b: 0.003, part: part });
      K.cyl(hood, 0.011, 0.011, 0.072, M.steel, 0.398, 0.360, DF - 0.030, { rz: Math.PI / 2, seg: 14, part: part });

      // ---- bottom-left / bottom-right diagonal fixing brackets ----
      plateXY(hood, [[-0.493, -0.012], [-0.340, -0.012], [-0.340, 0.001], [-0.415, 0.028], [-0.455, 0.034], [-0.493, 0.038]],
        0.016, M.steelDark, DF + 0.009, { part: part, b: 0.003 });
      K.bolt(hood, -0.452, 0.012, DF + 0.0175, 0.0090, { part: part });
      plateXY(hood, [[0.493, -0.012], [0.340, -0.012], [0.340, 0.001], [0.415, 0.028], [0.455, 0.034], [0.493, 0.038]],
        0.016, M.steelDark, DF + 0.009, { part: part, b: 0.003 });
      K.bolt(hood, 0.452, 0.012, DF + 0.0175, 0.0090, { part: part });

      // ---- bottom-centre locking latch ----
      K.pbox(hood, 0.112, 0.026, 0.016, M.steelDark, 0.035, 0.002, DF + 0.008, { r: 0.005, b: 0.002, part: part });
      K.cyl(hood, 0.011, 0.011, 0.012, M.steel, 0.010, 0.002, DF + 0.019, { rx: Math.PI / 2, seg: 14, part: part });
      K.b(hood, 0.024, 0.005, 0.003, M.black, 0.010, 0.002, DF + 0.0255, { cast: false, part: part });
      K.pbox(hood, 0.032, 0.016, 0.008, M.steel, 0.070, 0.002, DF + 0.016, { r: 0.004, b: 0.002, part: part });
    } else {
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
      K.decal(hood, K.tex('bmPlate'), 0.230, 0.048, -0.150, 0.236, HD + 0.0015, { part: part });
      K.decal(hood, K.tex('warnSmallC'), 0.110, 0.036, -0.245, 0.120, HD + 0.0015, { part: part });
      K.decal(hood, K.tex('triSticker'), 0.036, 0.036, -0.115, 0.120, HD + 0.0015, { part: part });
      K.handle(hood, [0.135, 0.150, HD + 0.002], [0.135, 0.240, HD + 0.002], [0, 0, 1], 0.046, 0.0085, M.steel);
      K.pbox(hood, 0.070, 0.060, 0.010, M.steelDark, 0.135, 0.132, HD + 0.002, { r: 0.004, b: 0.002, part: part });
      K.pbox(hood, 0.070, 0.060, 0.010, M.steelDark, 0.135, 0.258, HD + 0.002, { r: 0.004, b: 0.002, part: part });
      for (let i = 0; i < 5; i++) {
        K.pbox(hood, 0.004, 0.018, 0.140, M.deep, HW + 0.001, 0.085 + i * 0.030, -0.040, { cast: false, part: part });
      }
      K.b(hood, W - 0.05, 0.004, 0.005, M.seam, 0, HH + 0.0005, 0.080, { cast: false, part: part });
      [-0.32, 0.32].forEach(function (x) { [-0.16, 0.0, 0.16].forEach(function (z) { K.bolt(hood, x, HH + 0.0005, z, 0.0062, { axis: 'y', part: part }); }); });
    }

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
     CDA heater cover assembly (v25 — built-in heater inside the C-cover;
     real-heater-cover-left/right.png + field photo 1000012872)
     ---------------------------------------------------------------------
     Mounted on the side wall of the tier-2 TCP COIL BOX (behind the Bias
     Match front bay):
       · grey bolted side panel on the coil-box wall
       · C-shaped (D-arch) HOLLOW grey sheet-metal heater cover: outer D
         face (hot-surface WARNING + yellow triangle stickers), perimeter
         skirt wall, hinge on the rear vertical edge, flat latch tongue
       · square perforated grille on the grey panel in front of the cover
       · INSIDE the cover cavity: the CDA heater itself — silver horizontal
         cylindrical barrel (Ø 76 mm) along z with clamp rings and end
         flanges, white ceramic saddle + terminal blocks with brass studs,
         red/white/black wiring and ceramic beads
       · below the cover only a small steel gland block + thin leads that
         join the side multi-harness (no protruding barrel)
     The hood is a pivot group (userData.coverPivot) hinged on its rear
     vertical edge; app.js swings it open when 'CDA 히터 커버' is focused,
     GEN cover is OFF, or in the chamber cutaway.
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

    /* ---------- v25: C-shaped (D-arch) HOLLOW grey sheet-metal heater cover ---------- */
    // The cover is now a hollow hood (outer D face + perimeter skirt wall) pivoted
    // on its rear vertical edge.  Closed → only the clean cover exterior shows.
    // Open (app.js) → the hinge swings the hood outward, exposing the CDA heater
    // that sits INSIDE the cavity (silver barrel + ceramic blocks + wiring).
    const CW = 0.320, CH_BASE = -0.075, ARCH_Y = -0.005, CR = 0.160;
    const CDEPTH = 0.105;                        // outer depth from panel face
    const FT = 0.010, SK = 0.010;                // face / skirt sheet thickness
    const X_BACK = 0.014, X_FRONT = X_BACK + CDEPTH;   // 0.014 .. 0.119
    const hs = -side;                            // hinge on the world-rear edge (+1 L / -1 R local)
    const pivotZ = coverZ + hs * CW / 2;         // hinge axis z (local)
    const pivotX = X_FRONT - 0.006;              // hinge axis x (outer face plane)
    const hood = new THREE.Group(); hood.name = 'CdaCoverPivot';
    hood.position.set(pivotX, 0, pivotZ);
    root.add(hood);
    const hz = function (z) { return z - pivotZ; };     // root-local z → hood-local z
    const hx = function (x) { return x - pivotX; };     // root-local x → hood-local x

    function dShape(hw, yb, r, asHole) {
      const s = asHole ? new THREE.Path() : new THREE.Shape();
      if (asHole) {                        // hole: clockwise from left base over the arch to right base
        s.moveTo(-hw, yb); s.lineTo(-hw, ARCH_Y);
        s.absarc(0, ARCH_Y, r, Math.PI, 0, true);
        s.lineTo(hw, yb); s.closePath();
      } else {                             // outer outline: counter-clockwise
        s.moveTo(-hw, yb); s.lineTo(hw, yb); s.lineTo(hw, ARCH_Y);
        s.absarc(0, ARCH_Y, r, 0, Math.PI, false);
        s.lineTo(-hw, yb); s.closePath();
      }
      return s;
    }

    // outer D face plate (front skin of the cover)
    const dface = new THREE.Mesh(K.plate(dShape(CW / 2, CH_BASE, CR, false), FT, { b: 0.003, seg: 2, curveSeg: 24 }), M.greyHeater);
    dface.rotation.y = -Math.PI / 2;              // outline (z,y) → local, depth centered
    dface.position.set(hx(X_FRONT - FT / 2), 0, hz(coverZ));
    dface.castShadow = true; dface.userData.part = part; hood.add(dface);

    // perimeter skirt wall (D ring; open at the back against the side panel)
    const ringShape = dShape(CW / 2, CH_BASE, CR, false);
    ringShape.holes.push(dShape(CW / 2 - SK, CH_BASE + SK, CR - SK, true));
    const skirt = new THREE.Mesh(K.plate(ringShape, CDEPTH - FT, { b: 0.002, seg: 2, curveSeg: 24 }), M.greyHeater);
    skirt.rotation.y = -Math.PI / 2;
    skirt.position.set(hx(X_BACK + (CDEPTH - FT) / 2), 0, hz(coverZ));
    skirt.castShadow = true; skirt.userData.part = part; hood.add(skirt);

    const CF = X_FRONT + 0.0012;                  // cover front face (x)
    // face labels : hot-surface WARNING (centre) + yellow triangle stickers (left / right)
    K.decal(hood, K.tex('warnHot'), 0.122, 0.061, hx(CF), -0.018, hz(coverZ), { ry: Math.PI / 2, part: part });
    K.decal(hood, K.tex('triSticker'), 0.044, 0.044, hx(CF), -0.018, hz(coverZ - 0.108), { ry: Math.PI / 2, part: part });
    K.decal(hood, K.tex('triSticker'), 0.044, 0.044, hx(CF), -0.018, hz(coverZ + 0.108), { ry: Math.PI / 2, part: part });
    // thin horizontal sheet-metal latch tongue at the top, on the free (non-hinge) edge
    const latchZ = hz(coverZ - hs * 0.080);
    K.pbox(hood, 0.140, 0.007, 0.056, M.greyHeater, hx(0.090), 0.148, latchZ, { r: 0.003, b: 0.002, part: part });
    K.pbox(hood, 0.007, 0.022, 0.056, M.greyHeater, hx(0.157), 0.138, latchZ, { r: 0.002, b: 0.001, part: part });
    K.pbox(hood, 0.008, 0.026, 0.060, M.steelDark, hx(0.066), 0.134, latchZ, { r: 0.002, b: 0.001, part: part });
    // hinge-leaf strips on the hood at the hinge edge (move with the cover)
    K.pbox(hood, 0.030, 0.064, 0.010, M.steelDark, hx(X_FRONT - 0.014), 0.028, hz(pivotZ - hs * 0.007), { r: 0.003, b: 0.0015, part: part });
    K.pbox(hood, 0.030, 0.064, 0.010, M.steelDark, hx(X_FRONT - 0.014), -0.048, hz(pivotZ - hs * 0.007), { r: 0.003, b: 0.0015, part: part });

    // fixed hinge barrel + bracket ears on the panel (stay with the wall)
    K.cyl(root, 0.011, 0.011, 0.125, M.steelDark, pivotX, -0.020, pivotZ, { seg: 14, part: part });
    K.pbox(root, 0.036, 0.056, 0.014, M.steelDark, 0.030, 0.028, pivotZ, { r: 0.004, b: 0.002, part: part });
    K.pbox(root, 0.036, 0.056, 0.014, M.steelDark, 0.030, -0.048, pivotZ, { r: 0.004, b: 0.002, part: part });

    /* ---------- v25: CDA heater built INSIDE the cover cavity ---------- */
    // (silver horizontal cylindrical barrel along z + ceramic blocks + wiring;
    //  completely hidden behind the closed hood)
    const inner = new THREE.Group(); inner.name = 'CdaHeaterCore'; root.add(inner);
    // dark steel reflector liner on the panel behind the heater (depth contrast in the cavity)
    const liner = new THREE.Mesh(K.plate(dShape(CW / 2 - 0.010, CH_BASE + 0.010, CR - 0.010, false), 0.005, { b: 0.001, seg: 2, curveSeg: 24 }), M.aluDark);
    liner.rotation.y = -Math.PI / 2; liner.position.set(X_BACK + 0.004, 0, coverZ);
    liner.castShadow = false; liner.userData.part = part; inner.add(liner);

    const AX = 0.062, AY = 0.020;                 // barrel axis (local x, y)
    const BR = 0.038, BL = 0.190;                 // barrel radius / length (along z)
    // main stainless barrel (horizontal, axis along z)
    K.cyl(inner, BR, BR, BL, M.steel, AX, AY, coverZ, { rx: Math.PI / 2, seg: lod ? 16 : 28, part: part });
    // shallow machined ring grooves along the barrel
    (lod ? [-0.04, 0.04] : [-0.065, -0.022, 0.022, 0.065]).forEach(function (dz) {
      K.torus(inner, BR + 0.0008, 0.0018, M.steelDark, AX, AY, coverZ + dz, { seg: 24, tub: 6, cast: false, part: part });
    });
    // end flanges + clamp bands
    [-1, 1].forEach(function (e) {
      K.cyl(inner, 0.044, 0.044, 0.014, M.steel, AX, AY, coverZ + e * (BL / 2 - 0.004), { rx: Math.PI / 2, seg: lod ? 16 : 24, part: part });
      K.torus(inner, 0.0448, 0.0032, M.steelDark, AX, AY, coverZ + e * (BL / 2 + 0.003), { seg: 24, tub: 6, part: part });
      if (!lod) {
        K.torus(inner, 0.0398, 0.0028, M.steel, AX, AY, coverZ + e * 0.052, { seg: 24, tub: 6, part: part });
        K.pbox(inner, 0.018, 0.020, 0.030, M.steelDark, AX + 0.038, AY - 0.030, coverZ + e * 0.052, { r: 0.003, b: 0.0015, part: part });
      }
    });
    // round silver end cap with 3 bolts + small brass fitting / black gland on the free end
    const zCap = coverZ - hs * (BL / 2 + 0.006);
    if (!lod) {
      K.cyl(inner, 0.030, 0.036, 0.014, M.steel, AX, AY, zCap, { rx: Math.PI / 2, seg: 20, part: part });
      K.cyl(inner, 0.013, 0.013, 0.018, M.brass, AX, AY, zCap - hs * 0.014, { rx: Math.PI / 2, seg: 12, part: part });
      K.cyl(inner, 0.010, 0.010, 0.012, M.black, AX, AY, zCap - hs * 0.026, { rx: Math.PI / 2, seg: 12, part: part });
      [0, 120, 240].forEach(function (deg) {
        const a = deg * Math.PI / 180;
        K.bolt(inner, AX + Math.cos(a) * 0.021, AY + Math.sin(a) * 0.021, zCap - hs * 0.0074, 0.0046, { part: part });
      });
    }
    // white ceramic saddle block under the barrel + stainless mounting straps
    K.pbox(inner, 0.056, 0.026, 0.092, M.ceramic, AX, -0.036, coverZ, { r: 0.005, b: 0.003, part: part });
    if (!lod) {
      [-0.030, 0.030].forEach(function (dz) {
        K.pbox(inner, 0.050, 0.004, 0.014, M.steel, AX, -0.050, coverZ + dz, { r: 0.001, b: 0.001, part: part, cast: false });
      });
      // white ceramic terminal block (hinge end) + 2 brass terminal studs
      const tz = coverZ + hs * 0.122;
      K.pbox(inner, 0.050, 0.066, 0.026, M.ceramic, 0.048, 0.022, tz, { r: 0.004, b: 0.002, part: part });
      [-0.020, 0.020].forEach(function (dy) {
        K.cyl(inner, 0.0085, 0.0085, 0.020, M.brass, 0.080, 0.022 + dy, tz, { rz: Math.PI / 2, seg: 12, part: part });
        K.cyl(inner, 0.0105, 0.0105, 0.006, M.steel, 0.088, 0.022 + dy, tz, { rz: Math.PI / 2, seg: 12, part: part });
      });
      // white ceramic terminal strip at the cavity floor + brass screws
      K.pbox(inner, 0.030, 0.014, 0.062, M.ceramic, 0.040, -0.057, coverZ - hs * 0.010, { r: 0.003, b: 0.0015, part: part });
      [-0.018, 0.018].forEach(function (dz) {
        K.cyl(inner, 0.0045, 0.0045, 0.006, M.brass, 0.040, -0.048, coverZ - hs * 0.010 + dz, { seg: 10, part: part });
      });
      // thermostat capsule clipped on top of the barrel + white leads
      K.pbox(inner, 0.026, 0.010, 0.042, M.steelDark, AX, AY + BR + 0.004, coverZ - hs * 0.030, { r: 0.003, b: 0.0015, part: part });
      // wiring : red / white-braided / black leads from the terminals around the barrel
      K.tube(inner, [[0.086, 0.042, tz], [0.084, 0.086, tz - hs * 0.020], [0.068, 0.112, coverZ + hs * 0.030],
        [0.036, 0.098, coverZ - hs * 0.020], [0.030, 0.040, coverZ - hs * 0.075], [0.034, -0.030, coverZ - hs * 0.060], [0.040, -0.050, coverZ - hs * 0.010]],
        0.0046, M.redCable, { segLen: 0.045, radial: 8, part: part });
      K.tube(inner, [[0.086, 0.002, tz], [0.084, -0.010, tz - hs * 0.012], [0.052, -0.030, coverZ + hs * 0.075], [0.036, -0.048, coverZ + hs * 0.030], [0.040, -0.050, coverZ + hs * 0.020]],
        0.0042, M.ceramic, { segLen: 0.045, radial: 8, part: part });
      K.tube(inner, [[AX, AY, zCap - hs * 0.030], [AX - 0.010, AY - 0.020, zCap - hs * 0.060], [AX - 0.022, -0.030, coverZ - hs * 0.070], [0.036, -0.048, coverZ - hs * 0.025]],
        0.0042, M.rubber, { segLen: 0.045, radial: 8, part: part });
      // white ceramic insulator beads threaded on the leads
      K.cyl(inner, 0.0070, 0.0070, 0.016, M.ceramic, 0.070, 0.104, coverZ + hs * 0.012, { rx: Math.PI / 2, seg: 10, part: part });
      K.cyl(inner, 0.0064, 0.0064, 0.014, M.ceramic, 0.033, 0.066, coverZ - hs * 0.052, { rx: Math.PI / 2, seg: 10, part: part });
    }

    /* ---------- below the cover : only a small gland block + thin leads into the side harness ---------- */
    K.pbox(root, 0.030, 0.034, 0.054, M.steelDark, 0.029, -0.097, coverZ, { r: 0.006, b: 0.003, part: part });
    [-0.013, 0.013].forEach(function (dz) {
      K.cyl(root, 0.0085, 0.0085, 0.016, M.brass, 0.048, -0.104, coverZ + dz, { rz: Math.PI / 2, seg: 12, part: part });
    });
    const leadZ = coverZ + zf(0.030);
    K.tube(root, [[0.050, -0.108, coverZ - zf(0.013)], [0.060, -0.130, coverZ - zf(0.020)], [0.060, -0.158, coverZ + zf(0.006)], [0.052, -0.190, leadZ]], 0.0034, M.redCable, { segLen: 0.045, radial: 8, part: part });
    K.tube(root, [[0.050, -0.108, coverZ + zf(0.013)], [0.062, -0.126, coverZ + zf(0.018)], [0.064, -0.156, coverZ + zf(0.032)], [0.056, -0.190, leadZ + zf(0.006)]], 0.0032, M.whiteCable, { segLen: 0.045, radial: 8, part: part });
    K.tube(root, [[0.046, -0.110, coverZ], [0.056, -0.138, coverZ + zf(0.010)], [0.050, -0.168, coverZ + zf(0.020)], [0.044, -0.195, leadZ - zf(0.004)]], 0.0030, M.rubber, { segLen: 0.045, radial: 8, part: part });
    // small white cable tie gathering the leads just below the gland
    K.pbox(root, 0.020, 0.008, 0.046, M.whiteCable, 0.056, -0.140, coverZ + zf(0.006), { r: 0.002, b: 0.001, part: part, cast: false });

    /* ---------- hinge open/close metadata for app.js ---------- */
    root.userData.isCdaHeater = true;
    root.userData.side = side;
    root.userData.coverPivot = hood;
    root.userData.openAngle = -hs * 1.92;         // ≈ +110° outward swing for both sides
    root.userData.openK = 0;
    root.userData.openTarget = 0;
    return root;
  }

  /* =====================================================================
     v30 helpers — real 2300 Kiyo Cb left/right side detail assemblies
     (920817 left / 920819 right / 920815-818 lower / 1000012872)
     Tower local frame: +X right, +Z front (maintenance face), Y up.
     All additions stay inside the compact side envelope:
       left  x >= -0.649  (existing C-cover front face)
       right x <=  0.800  (existing lift drive box outer face)
     ===================================================================== */
  function ensureSideMats() {
    if (!M.regBlue) M.regBlue = new THREE.MeshStandardMaterial({ color: 0x2563b8, roughness: 0.42, metalness: 0.25, envMapIntensity: 0.85 });
    if (!M.gndGreen) M.gndGreen = new THREE.MeshStandardMaterial({ color: 0x239b56, roughness: 0.55, metalness: 0.05, envMapIntensity: 0.7 });
    if (!M.sensorGrey) M.sensorGrey = new THREE.MeshStandardMaterial({ color: 0xb9c0c6, roughness: 0.5, metalness: 0.55, envMapIntensity: 0.9 });
    /* v31 — real brushed-metal / grey sheet-metal tones (920817 / 920819) */
    if (!M.brushSteel) M.brushSteel = new THREE.MeshStandardMaterial({ color: 0xd8dde0, roughness: 0.32, metalness: 0.82, roughnessMap: K.tex('brushed'), envMapIntensity: 1.25 });
    if (!M.brushAlu) M.brushAlu = new THREE.MeshStandardMaterial({ color: 0xbcc4ca, roughness: 0.36, metalness: 0.80, roughnessMap: K.tex('brushed'), envMapIntensity: 1.15 });
    if (!M.greyMetal) M.greyMetal = new THREE.MeshStandardMaterial({ color: 0x949aa2, roughness: 0.46, metalness: 0.62, roughnessMap: K.tex('paintNoise'), bumpMap: K.tex('paintNoise'), bumpScale: 0.0012, envMapIntensity: 1.0 });
    if (!M.lightSteel) M.lightSteel = new THREE.MeshStandardMaterial({ color: 0xd9dcdf, roughness: 0.42, metalness: 0.55, roughnessMap: K.tex('paintNoise'), envMapIntensity: 1.0 });
    if (!M.polishSteel) M.polishSteel = new THREE.MeshStandardMaterial({ color: 0xe6ebee, roughness: 0.18, metalness: 0.94, envMapIntensity: 1.4 });
    if (!M.chamberSteel) M.chamberSteel = new THREE.MeshStandardMaterial({ color: 0xbec6cc, roughness: 0.32, metalness: 0.86, roughnessMap: K.tex('brushed'), envMapIntensity: 1.25 });
  }

  /* ---- tier-1 TCP Match left side inspection panel (920817 top) ---- */
  function buildLeftT1Side(t1, lod, paint) {
    const g = new THREE.Group(); g.name = 'LeftSideDetail_T1'; t1.add(g);
    const part = 'tcpMatch';
    const X = -0.480;               // tier-1 left wall
    const PX = X - 0.007;           // panel centre (-0.487)
    const SX = PX - 0.0075;         // outer face (-0.4945)
    K.pbox(g, 0.014, 0.248, 0.566, M.brushSteel, PX, 2.130, -0.080, { r: 0.012, b: 0.004, part: part });
    if (lod) {
      K.decal(g, K.dynText('ATTENTION!', { w: 512, h: 128, bg: '#f1f0ea', color: '#141414', size: 76, weight: '900', border: '#141414', borderW: 8 }),
        0.170, 0.046, PX - 0.0078, 2.148, -0.075, { ry: -Math.PI / 2, part: part });
      K.decal(g, K.tex('warnLabelA'), 0.110, 0.046, PX - 0.0078, 2.210, -0.205, { ry: -Math.PI / 2, part: part });
      return g;
    }
    // seam reveal rectangle
    K.b(g, 0.002, 0.003, 0.520, M.seam, SX, 2.238, -0.080, { cast: false, part: part });
    K.b(g, 0.002, 0.003, 0.520, M.seam, SX, 2.022, -0.080, { cast: false, part: part });
    K.b(g, 0.002, 0.212, 0.003, M.seam, SX, 2.130, -0.338, { cast: false, part: part });
    K.b(g, 0.002, 0.212, 0.003, M.seam, SX, 2.130, 0.178, { cast: false, part: part });
    // perimeter bolts
    if (!lod) {
      [[2.251, -0.330], [2.251, -0.205], [2.251, -0.080], [2.251, 0.045], [2.251, 0.170],
       [2.009, -0.330], [2.009, -0.205], [2.009, -0.080], [2.009, 0.045], [2.009, 0.170]].forEach(function (b) {
        K.bolt(g, SX - 0.001, b[0], b[1], 0.0066, { axis: 'x', part: part });
      });
    }
    // inner service hatch (upper-left) with 4 hatch bolts + extra rim bolts
    K.b(g, 0.002, 0.003, 0.150, M.seam, SX, 2.226, -0.240, { cast: false, part: part });
    K.b(g, 0.002, 0.074, 0.003, M.seam, SX, 2.190, -0.316, { cast: false, part: part });
    K.b(g, 0.002, 0.074, 0.003, M.seam, SX, 2.190, -0.164, { cast: false, part: part });
    [[2.218, -0.308], [2.218, -0.172], [2.158, -0.308], [2.158, -0.172]].forEach(function (b) {
      K.bolt(g, SX - 0.001, b[0], b[1], 0.0058, { axis: 'x', part: part });
    });
    // labels (real 920817: ATTENTION! centre, WARNING / CAUTION above, notes)
    const LX = SX - 0.0012;
    K.decal(g, K.dynText('ATTENTION!', { w: 512, h: 128, bg: '#f1f0ea', color: '#141414', size: 76, weight: '900', border: '#141414', borderW: 8 }),
      0.170, 0.046, LX, 2.148, -0.075, { ry: -Math.PI / 2, part: part });
    K.decal(g, K.dynText('Refer to service manual', { w: 512, h: 96, bg: '#f1f0ea', color: '#333333', size: 38, weight: '600' }),
      0.140, 0.028, LX, 2.118, -0.075, { ry: -Math.PI / 2, part: part });
    K.decal(g, K.tex('warnLabelA'), 0.110, 0.046, LX, 2.210, -0.205, { ry: -Math.PI / 2, part: part });
    K.decal(g, K.tex('dangerLabelB'), 0.100, 0.046, LX, 2.210, 0.055, { ry: -Math.PI / 2, part: part });
    K.decal(g, K.tex('warnSmallC'), 0.096, 0.034, LX, 2.075, -0.225, { ry: -Math.PI / 2, part: part });
    K.decal(g, K.tex('whiteNote'), 0.090, 0.052, LX, 2.075, 0.085, { ry: -Math.PI / 2, part: part });
    K.decal(g, K.tex('labelStrip'), 0.080, 0.022, LX, 2.045, -0.045, { ry: -Math.PI / 2, part: part });
    return g;
  }

  /* ---- tier-2 left side : KF vacuum flanges, pneumatic regulator + gauges,
     solenoid manifold, aluminium junction box, tube / cable bundles (920817) ---- */
  function buildLeftT2Pneumatics(t2, lod) {
    ensureSideMats();
    const g = new THREE.Group(); g.name = 'LeftSideDetail_T2'; t2.add(g);
    const part = 'cb';
    const WALL = -0.530;            // tier-2 left side wall
    /* v31 — real-proportion scale: the whole pneumatic cluster shrinks toward its wall
       anchor point (x WALL, y 1.66, z 0.18) by 0.72 so the parts read fine and compact
       (920817) and protrude less into the side envelope. */
    const SC = 0.72, PY0 = 1.66, PZ0 = 0.18;
    const finish = function () {
      g.scale.setScalar(SC);
      g.position.set(WALL * (1 - SC), PY0 * (1 - SC), PZ0 * (1 - SC));
      return g;
    };

    /* cluster LOD: keep only the readable silhouettes of the side pneumatic gear */
    if (lod) {
      K.pbox(g, 0.012, 0.160, 0.190, M.aluDark, WALL - 0.006, 1.632, 0.002, { r: 0.006, b: 0.002, part: part });
      [[1.668, -0.035, 0.040, 0.012], [1.600, 0.040, 0.058, 0.014]].forEach(function (f) {
        K.cyl(g, f[3] * 0.7, f[3] * 0.7, 0.032, M.steel, WALL - 0.028, f[0], f[1], { rz: Math.PI / 2, seg: 14, part: part });
        K.cyl(g, f[2], f[2], f[3], M.steel, WALL - 0.049, f[0], f[1], { rz: Math.PI / 2, seg: 16, part: part });
        K.torus(g, f[2], 0.0075, M.steelDark, WALL - 0.062, f[0], f[1], { ry: Math.PI / 2, seg: 16, tub: 6, part: part });
      });
      [[1.692, 0.132, 0.028], [1.602, 0.148, 0.025]].forEach(function (gg) {
        K.cyl(g, gg[2] + 0.003, gg[2] + 0.003, 0.022, M.steel, WALL - 0.026, gg[0], gg[1], { rz: Math.PI / 2, seg: 14, part: part });
        K.decal(g, K.tex('manoGauge'), gg[2] * 1.8, gg[2] * 1.8, WALL - 0.038, gg[0], gg[1], { ry: -Math.PI / 2, part: part });
      });
      K.cyl(g, 0.026, 0.026, 0.036, M.alu, WALL - 0.045, 1.635, 0.205, { rz: Math.PI / 2, seg: 14, part: part });
      K.cyl(g, 0.028, 0.026, 0.030, M.regBlue, WALL - 0.070, 1.635, 0.205, { rz: Math.PI / 2, seg: 16, part: part });
      K.pbox(g, 0.070, 0.085, 0.105, M.steelDark, WALL - 0.035, 1.775, 0.165, { r: 0.008, b: 0.003, part: part });
      [0.128, 0.165, 0.202].forEach(function (cz) {
        K.cyl(g, 0.016, 0.016, 0.030, M.black, WALL - 0.092, 1.765, cz, { rz: Math.PI / 2, seg: 10, part: part });
      });
      K.pbox(g, 0.066, 0.125, 0.105, M.alu, WALL - 0.034, 1.615, 0.395, { r: 0.010, b: 0.003, part: part });
      return finish();
    }

    /* mounting plate under the heater cover (front-lower band of grey panel) */
    K.pbox(g, 0.012, 0.160, 0.190, M.aluDark, WALL - 0.006, 1.632, 0.002, { r: 0.006, b: 0.002, part: part });
    if (!lod) {
      [[1.704, -0.082], [1.704, 0.086], [1.560, -0.082], [1.560, 0.086]].forEach(function (b) {
        K.bolt(g, WALL - 0.013, b[0], b[1], 0.0056, { axis: 'x', part: part });
      });
    }

    /* KF-25 small vacuum flange with perforated screen blank */
    (function () {
      const y = 1.668, z = -0.035, x0 = WALL - 0.012;
      K.cyl(g, 0.026, 0.026, 0.032, M.steel, x0 - 0.016, y, z, { rz: Math.PI / 2, seg: 20, part: part });
      K.cyl(g, 0.040, 0.040, 0.012, M.steel, x0 - 0.036, y, z, { rz: Math.PI / 2, seg: 24, part: part });
      K.torus(g, 0.0395, 0.0072, M.steelDark, x0 - 0.048, y, z, { ry: Math.PI / 2, seg: 24, tub: 8, part: part });
      K.cyl(g, 0.0295, 0.0295, 0.004, M.aluDark, x0 - 0.0435, y, z, { rz: Math.PI / 2, seg: 22, part: part });
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        K.cyl(g, 0.0052, 0.0052, 0.003, M.deep, x0 - 0.0462, y + Math.sin(a) * 0.019, z + Math.cos(a) * 0.019, { rz: Math.PI / 2, seg: 10, part: part, cast: false });
      }
      K.cyl(g, 0.0055, 0.0055, 0.003, M.deep, x0 - 0.0462, y, z, { rz: Math.PI / 2, seg: 10, part: part, cast: false });
      if (!lod) {
        [45, 135, 225, 315].forEach(function (d) {
          const a = d * Math.PI / 180;
          K.bolt(g, x0 - 0.043, y + Math.sin(a) * 0.030, z + Math.cos(a) * 0.030, 0.0046, { axis: 'x', part: part });
        });
      }
    })();

    /* KF-50 large vacuum flange with bolt-hole ring + centre bore */
    (function () {
      const y = 1.600, z = 0.040, x0 = WALL - 0.012;
      K.cyl(g, 0.036, 0.036, 0.044, M.steel, x0 - 0.022, y, z, { rz: Math.PI / 2, seg: 22, part: part });
      K.cyl(g, 0.058, 0.058, 0.014, M.steel, x0 - 0.049, y, z, { rz: Math.PI / 2, seg: 26, part: part });
      K.torus(g, 0.057, 0.0090, M.steelDark, x0 - 0.063, y, z, { ry: Math.PI / 2, seg: 26, tub: 9, part: part });
      K.cyl(g, 0.047, 0.047, 0.005, M.alu, x0 - 0.0585, y, z, { rz: Math.PI / 2, seg: 24, part: part });
      K.cyl(g, 0.025, 0.025, 0.008, M.deep, x0 - 0.0615, y, z, { rz: Math.PI / 2, seg: 18, part: part });
      if (!lod) {
        for (let i = 0; i < 12; i++) {
          const a = i * Math.PI / 6;
          K.cyl(g, 0.0045, 0.0045, 0.003, M.steelDark, x0 - 0.0622, y + Math.sin(a) * 0.036, z + Math.cos(a) * 0.036, { rz: Math.PI / 2, seg: 9, part: part, cast: false });
        }
        [22, 82, 142, 202, 262, 322].forEach(function (d) {
          const a = d * Math.PI / 180;
          K.bolt(g, x0 - 0.0565, y + Math.sin(a) * 0.051, z + Math.cos(a) * 0.051, 0.0048, { axis: 'x', part: part });
        });
      }
    })();

    /* copper strap + brass terminal beside the flanges */
    K.pbox(g, 0.010, 0.075, 0.020, M.copper, WALL - 0.022, 1.655, -0.092, { r: 0.003, b: 0.0015, part: part });
    K.pbox(g, 0.018, 0.022, 0.030, M.brass, WALL - 0.024, 1.700, -0.092, { r: 0.004, b: 0.002, part: part });
    K.bolt(g, WALL - 0.034, 1.700, -0.092, 0.0052, { axis: 'x', part: part, mat: M.steelDark });

    /* equipment sub-panel on the front bay left side wall */
    K.pbox(g, 0.010, 0.172, 0.200, M.aluDark, WALL - 0.006, 1.652, 0.205, { r: 0.008, b: 0.003, part: part });

    /* two round pressure gauges */
    function gauge(y, z, r) {
      K.cyl(g, r + 0.003, r + 0.003, 0.024, M.steel, WALL - 0.026, y, z, { rz: Math.PI / 2, seg: 22, part: part });
      K.torus(g, r + 0.002, 0.0035, M.steelDark, WALL - 0.038, y, z, { ry: Math.PI / 2, seg: 22, tub: 6, part: part });
      K.cyl(g, r, r, 0.004, M.whiteGloss, WALL - 0.039, y, z, { rz: Math.PI / 2, seg: 22, part: part, cast: false });
      K.decal(g, K.tex('manoGauge'), r * 1.86, r * 1.86, WALL - 0.0416, y, z, { ry: -Math.PI / 2, part: part });
      K.cyl(g, 0.0075, 0.0075, 0.026, M.brass, WALL - 0.024, y - r - 0.013, z, { seg: 10, part: part });
    }
    gauge(1.692, 0.132, 0.028);
    gauge(1.602, 0.148, 0.025);

    /* blue-cap filter regulator (FRL) */
    (function () {
      const y = 1.625, z = 0.205;
      K.pbox(g, 0.030, 0.085, 0.070, M.steelDark, WALL - 0.020, y + 0.010, z, { r: 0.006, b: 0.002, part: part });
      K.cyl(g, 0.026, 0.026, 0.040, M.alu, WALL - 0.045, y + 0.010, z, { rz: Math.PI / 2, seg: 22, part: part });
      K.cyl(g, 0.028, 0.026, 0.032, M.regBlue, WALL - 0.070, y + 0.010, z, { rz: Math.PI / 2, seg: 24, part: part });
      K.torus(g, 0.028, 0.004, M.steelDark, WALL - 0.057, y + 0.010, z, { ry: Math.PI / 2, seg: 22, tub: 6, part: part });
      K.cyl(g, 0.013, 0.015, 0.016, M.black, WALL - 0.091, y + 0.010, z, { rz: Math.PI / 2, seg: 16, part: part });
      K.cyl(g, 0.019, 0.016, 0.038, M.clearTube, WALL - 0.046, y - 0.038, z, { seg: 18, part: part });
      K.torus(g, 0.020, 0.003, M.regBlue, WALL - 0.046, y - 0.018, z, { rx: Math.PI / 2, seg: 18, tub: 6, part: part });
    })();

    /* silver-cap secondary regulator / filter */
    (function () {
      const y = 1.606, z = 0.258;
      K.cyl(g, 0.021, 0.021, 0.030, M.alu, WALL - 0.040, y, z, { rz: Math.PI / 2, seg: 20, part: part });
      K.cyl(g, 0.023, 0.021, 0.028, M.steel, WALL - 0.069, y, z, { rz: Math.PI / 2, seg: 22, part: part });
      K.torus(g, 0.023, 0.0035, M.steelDark, WALL - 0.056, y, z, { ry: Math.PI / 2, seg: 20, tub: 6, part: part });
      K.cyl(g, 0.010, 0.012, 0.014, M.black, WALL - 0.090, y, z, { rz: Math.PI / 2, seg: 14, part: part });
      K.cyl(g, 0.016, 0.013, 0.030, M.clearTube, WALL - 0.040, y - 0.028, z, { seg: 16, part: part });
    })();

    /* solenoid valve manifold block + coils + push fittings */
    (function () {
      const y = 1.775, z = 0.165;
      K.pbox(g, 0.070, 0.085, 0.105, M.steelDark, WALL - 0.035, y, z, { r: 0.008, b: 0.003, part: part });
      K.pbox(g, 0.020, 0.080, 0.098, M.alu, WALL - 0.074, y, z, { r: 0.005, b: 0.002, part: part });
      [0.128, 0.165, 0.202].forEach(function (cz) {
        K.cyl(g, 0.016, 0.016, 0.034, M.black, WALL - 0.094, y - 0.010, cz, { rz: Math.PI / 2, seg: 16, part: part });
        K.cyl(g, 0.0075, 0.0075, 0.010, M.steel, WALL - 0.113, y - 0.010, cz, { rz: Math.PI / 2, seg: 12, part: part });
        K.cyl(g, 0.0038, 0.0038, 0.004, M.ledAmber, WALL - 0.089, y + 0.014, cz, { rz: Math.PI / 2, seg: 8, part: part, cast: false });
      });
      [0.145, 0.185].forEach(function (cz) {
        K.cyl(g, 0.0085, 0.0085, 0.026, M.steel, WALL - 0.037, y - 0.055, cz, { seg: 12, part: part });
        K.torus(g, 0.0090, 0.0028, M.regBlue, WALL - 0.037, y - 0.067, cz, { rx: Math.PI / 2, seg: 14, tub: 5, part: part });
      });
    })();

    /* square aluminium junction box (front bay side wall, forward of regulators) */
    (function () {
      const x = WALL - 0.034, y = 1.615, z = 0.395;
      K.pbox(g, 0.066, 0.125, 0.105, M.alu, x, y, z, { r: 0.010, b: 0.003, part: part });
      K.pbox(g, 0.010, 0.105, 0.085, M.alu, x - 0.035, y, z, { r: 0.006, b: 0.002, part: part });
      K.b(g, 0.002, 0.003, 0.076, M.seam, x - 0.041, y + 0.036, z, { cast: false, part: part });
      if (!lod) {
        [[y + 0.050, z - 0.038], [y + 0.050, z + 0.038], [y - 0.050, z - 0.038], [y - 0.050, z + 0.038]].forEach(function (b) {
          K.bolt(g, x - 0.041, b[0], b[1], 0.0056, { axis: 'x', part: part });
        });
      }
      K.decal(g, K.tex('whiteNote'), 0.056, 0.036, x - 0.0418, y + 0.004, z, { ry: -Math.PI / 2, part: part });
      // cable glands on the bottom + front
      [0.372, 0.418].forEach(function (gz) {
        K.cyl(g, 0.012, 0.012, 0.020, M.steelDark, x + 0.010, y - 0.072, gz, { seg: 12, part: part });
        K.cyl(g, 0.008, 0.008, 0.012, M.rubber, x + 0.010, y - 0.086, gz, { seg: 10, part: part });
      });
      K.cyl(g, 0.011, 0.011, 0.018, M.steelDark, x + 0.010, y + 0.010, z + 0.058, { rx: Math.PI / 2, seg: 12, part: part });
    })();

    /* pneumatic tubes + wires looping from manifold / regulators / junction box to tier-3 harness */
    K.tube(g, [[-0.575, 1.720, 0.145], [-0.588, 1.676, 0.152], [-0.609, 1.620, 0.186], [-0.604, 1.560, 0.226], [-0.584, 1.520, 0.255], [-0.530, 1.490, 0.280], [-0.510, 1.440, 0.295], [-0.505, 1.340, 0.300], [-0.503, 1.180, 0.300]],
      0.0060, M.yellow, { segLen: 0.045, radial: 9, part: part });
    K.tube(g, [[-0.575, 1.720, 0.185], [-0.595, 1.700, 0.200], [-0.614, 1.660, 0.230], [-0.611, 1.610, 0.262], [-0.599, 1.560, 0.290], [-0.570, 1.500, 0.305], [-0.525, 1.450, 0.315], [-0.507, 1.380, 0.320], [-0.503, 1.250, 0.315]],
      0.0055, M.greyPanel, { segLen: 0.045, radial: 8, part: part });
    K.tube(g, [[-0.576, 1.580, 0.205], [-0.590, 1.550, 0.220], [-0.560, 1.520, 0.255], [-0.525, 1.490, 0.280], [-0.507, 1.440, 0.290], [-0.503, 1.360, 0.285]],
      0.0050, M.rubber, { segLen: 0.045, radial: 8, part: part });
    K.tube(g, [[-0.552, 1.625, -0.092], [-0.575, 1.615, -0.060], [-0.598, 1.560, -0.012], [-0.604, 1.500, 0.040], [-0.590, 1.440, 0.080], [-0.550, 1.380, 0.095], [-0.510, 1.340, 0.105], [-0.503, 1.240, 0.115]],
      0.0042, M.orange, { segLen: 0.045, radial: 8, part: part });
    K.tube(g, [[-0.575, 1.535, 0.372], [-0.585, 1.500, 0.350], [-0.570, 1.460, 0.320], [-0.530, 1.430, 0.300], [-0.508, 1.390, 0.295], [-0.504, 1.300, 0.290]],
      0.0050, M.whiteCable, { segLen: 0.045, radial: 8, part: part });
    K.tube(g, [[-0.565, 1.535, 0.418], [-0.582, 1.470, 0.390], [-0.555, 1.400, 0.350], [-0.520, 1.350, 0.320], [-0.505, 1.280, 0.310]],
      0.0070, M.rubber, { segLen: 0.045, radial: 8, part: part });
    // ties / P-clips holding the tubes on the tier-3 left side
    if (!lod) {
      K.pbox(g, 0.018, 0.028, 0.056, M.whiteCable, -0.494, 1.335, 0.300, { r: 0.004, b: 0.002, part: part });
      K.pbox(g, 0.016, 0.024, 0.040, M.steelDark, -0.494, 1.240, 0.115, { r: 0.004, b: 0.002, part: part });
      K.bolt(g, -0.4865, 1.240, 0.115, 0.0052, { axis: 'x', part: part });
      // v31 — extra thin strands gathered toward the lower-rear harness (920817)
      K.tube(g, [[-0.556, 1.560, 0.150], [-0.566, 1.512, 0.118], [-0.560, 1.470, 0.060], [-0.540, 1.440, -0.030], [-0.516, 1.410, -0.120], [-0.506, 1.360, -0.185]],
        0.0036, M.rubber, { segLen: 0.045, radial: 7, part: part });
      K.tube(g, [[-0.552, 1.548, 0.190], [-0.562, 1.500, 0.150], [-0.556, 1.455, 0.080], [-0.536, 1.420, -0.020], [-0.514, 1.385, -0.115], [-0.504, 1.340, -0.178]],
        0.0032, M.yellow, { segLen: 0.045, radial: 7, part: part });
      K.tube(g, [[-0.548, 1.540, 0.220], [-0.558, 1.490, 0.170], [-0.552, 1.440, 0.090], [-0.532, 1.400, -0.010], [-0.512, 1.360, -0.105], [-0.502, 1.320, -0.170]],
        0.0032, M.whiteCable, { segLen: 0.045, radial: 7, part: part });
      K.tube(g, [[-0.560, 1.590, 0.230], [-0.574, 1.540, 0.190], [-0.566, 1.480, 0.110], [-0.544, 1.430, 0.010], [-0.520, 1.390, -0.095], [-0.506, 1.350, -0.165]],
        0.0034, M.greyPanel, { segLen: 0.045, radial: 7, part: part });
    }
    return finish();
  }

  /* ---- tier-2 right side : tilted sensor housing, horizontal shelf bracket,
     cable clamps / connector bundle (920819) ---- */
  function buildRightT2Side(t2, lod) {
    ensureSideMats();
    const g = new THREE.Group(); g.name = 'RightSideDetail_T2'; t2.add(g);
    const part = 'cb';
    const WALL = 0.530;

    if (lod) {
      const hgl = new THREE.Group(); hgl.position.set(0.600, 1.638, -0.335); hgl.rotation.z = -0.26; g.add(hgl);
      K.pbox(hgl, 0.120, 0.122, 0.195, M.sensorGrey, 0, 0, 0, { r: 0.014, b: 0.005, part: part });
      K.pbox(g, 0.135, 0.022, 0.266, M.alu, 0.600, 1.552, -0.335, { r: 0.008, b: 0.003, part: part });
      K.pbox(g, 0.012, 0.018, 0.266, M.alu, 0.662, 1.569, -0.335, { r: 0.004, b: 0.002, part: part });
      K.pbox(g, 0.022, 0.150, 0.018, M.steelDark, 0.548, 1.630, -0.212, { r: 0.004, b: 0.002, part: part });
      return g;
    }

    /* tilted rectangular sensor / viewport housing with cooling slits */
    const hg = new THREE.Group(); hg.name = 'RightSensorHousing';
    hg.position.set(0.600, 1.638, -0.335); hg.rotation.z = -0.26; g.add(hg);
    K.pbox(hg, 0.120, 0.122, 0.195, M.sensorGrey, 0, 0, 0, { r: 0.014, b: 0.005, part: part });
    K.pbox(hg, 0.012, 0.102, 0.170, M.alu, 0.062, 0.002, 0, { r: 0.006, b: 0.002, part: part });
    // slotted vent rows on the outer face
    for (let i = 0; i < 5; i++) {
      K.b(hg, 0.004, 0.0042, 0.126, M.deep, 0.0685, -0.018 - i * 0.009, -0.002, { cast: false, part: part });
    }
    // small side cable gland + black connector (kept below the C-cover)
    K.cyl(hg, 0.010, 0.010, 0.024, M.steelDark, 0.074, 0.036, -0.055, { rz: Math.PI / 2, seg: 12, part: part });
    K.cyl(hg, 0.007, 0.007, 0.016, M.rubber, 0.090, 0.036, -0.055, { rz: Math.PI / 2, seg: 10, part: part });
    K.pbox(hg, 0.020, 0.026, 0.030, M.black, -0.004, -0.024, 0.102, { r: 0.004, b: 0.002, part: part });
    if (!lod) {
      [[-0.046, 0.048], [-0.046, -0.044], [0.046, 0.048], [0.046, -0.044]].forEach(function (b) {
        K.bolt(hg, 0.068, b[0], b[1], 0.0054, { axis: 'x', part: part });
      });
    }
    K.decal(hg, K.tex('labelStrip'), 0.078, 0.022, 0.069, 0.034, 0, { ry: Math.PI / 2, part: part });

    /* horizontal shelf-like aluminium bracket below the sensor housing */
    K.pbox(g, 0.135, 0.022, 0.266, M.alu, 0.600, 1.552, -0.335, { r: 0.008, b: 0.003, part: part });
    K.pbox(g, 0.012, 0.018, 0.266, M.alu, 0.662, 1.569, -0.335, { r: 0.004, b: 0.002, part: part });
    // top rectangular inset / slot on the shelf
    K.b(g, 0.060, 0.004, 0.092, M.deep, 0.598, 1.5645, -0.330, { cast: false, part: part });
    K.b(g, 0.070, 0.003, 0.102, M.steelDark, 0.598, 1.5625, -0.330, { cast: false, part: part });
    // triangular gussets below the shelf
    plateXY(g, [[0.535, 1.492], [0.652, 1.541], [0.535, 1.541]], 0.012, M.alu, -0.440, { part: part, b: 0.002 });
    plateXY(g, [[0.535, 1.492], [0.652, 1.541], [0.535, 1.541]], 0.012, M.alu, -0.230, { part: part, b: 0.002 });
    if (!lod) {
      [[0.550, -0.450], [0.646, -0.450], [0.550, -0.220], [0.646, -0.220]].forEach(function (b) {
        K.bolt(g, b[0], 1.566, b[1], 0.0054, { axis: 'y', part: part });
      });
    }

    /* cable clamps + connector bundle along the lower-front edge of the grey panel */
    K.pbox(g, 0.022, 0.150, 0.018, M.steelDark, 0.548, 1.630, -0.212, { r: 0.004, b: 0.002, part: part });
    [[1.678, 0.058], [1.612, 0.056], [1.570, 0.034]].forEach(function (c, i) {
      K.pbox(g, 0.046, 0.024, 0.036, i === 2 ? M.black : M.steelDark, 0.566, c[0], c[1], { r: 0.005, b: 0.002, part: part });
      K.cyl(g, 0.010, 0.010, 0.018, M.brass, 0.590, c[0], c[1], { rz: Math.PI / 2, seg: 10, part: part });
      K.torus(g, 0.0115, 0.0030, M.steel, 0.592, c[0], c[1], { ry: Math.PI / 2, seg: 14, tub: 5, part: part });
    });
    // two thin white tubes + black cable from clamps down to the lower harness
    K.tube(g, [[0.592, 1.678, 0.058], [0.605, 1.660, 0.025], [0.600, 1.610, 0.000], [0.575, 1.560, -0.030], [0.560, 1.500, -0.080], [0.570, 1.400, -0.160], [0.610, 1.310, -0.205]],
      0.0062, M.whiteCable, { segLen: 0.05, radial: 8, part: part });
    K.tube(g, [[0.592, 1.612, 0.056], [0.600, 1.590, 0.025], [0.590, 1.550, 0.000], [0.566, 1.500, -0.040], [0.560, 1.460, -0.100], [0.585, 1.380, -0.175], [0.625, 1.310, -0.210]],
      0.0055, M.greyPanel, { segLen: 0.05, radial: 8, part: part });
    K.tube(g, [[0.600, 1.675, -0.035], [0.615, 1.640, -0.045], [0.618, 1.590, -0.040], [0.605, 1.540, -0.060], [0.600, 1.470, -0.110], [0.620, 1.390, -0.170], [0.640, 1.315, -0.205]],
      0.0090, M.rubber, { segLen: 0.05, radial: 9, part: part });
    K.pbox(g, 0.050, 0.018, 0.026, M.whiteCable, 0.560, 1.500, -0.070, { r: 0.004, b: 0.002, part: part });
    // v31 — warning labels on the grey tier-2 right panel (920819)
    K.decal(g, K.tex('warnLabelA'), 0.130, 0.054, 0.5358, 1.862, 0.300, { ry: Math.PI / 2, part: part });
    K.decal(g, K.tex('dangerLabelB'), 0.120, 0.054, 0.5358, 1.790, 0.300, { ry: Math.PI / 2, part: part });
    K.decal(g, K.tex('labelStrip'), 0.080, 0.022, 0.5358, 1.700, 0.330, { ry: Math.PI / 2, part: part });
    return g;
  }

  /* ---- tier-3 left side : gauge slot window + micro-perforated vent panel ---- */
  function buildLeftT3Side(t3, lod) {
    const g = new THREE.Group(); g.name = 'LeftSideDetail_T3'; t3.add(g);
    const part = 'cb';
    const X = -0.490;
    if (lod) {
      K.b(g, 0.008, 0.240, 0.026, M.deep, X - 0.0035, 1.180, -0.300, { cast: false, part: part });
      const perfL = new THREE.Mesh(new THREE.PlaneGeometry(0.240, 0.150), K.perfMat('perfWhite', 2.6, 1.7, 'perfBump'));
      perfL.rotation.y = -Math.PI / 2; perfL.position.set(X - 0.0012, 1.400, 0.300); perfL.userData.part = part; g.add(perfL);
      return g;
    }
    // vertical gauge slot (rear-lower) with scale ticks + rim
    K.b(g, 0.008, 0.240, 0.026, M.deep, X - 0.0035, 1.180, -0.300, { cast: false, part: part });
    K.b(g, 0.004, 0.252, 0.005, M.steelDark, X - 0.0050, 1.180, -0.3155, { cast: false, part: part });
    K.b(g, 0.004, 0.252, 0.005, M.steelDark, X - 0.0050, 1.180, -0.2845, { cast: false, part: part });
    K.b(g, 0.004, 0.005, 0.036, M.steelDark, X - 0.0050, 1.303, -0.300, { cast: false, part: part });
    K.b(g, 0.004, 0.005, 0.036, M.steelDark, X - 0.0050, 1.057, -0.300, { cast: false, part: part });
    for (let i = 0; i < 9; i++) {
      K.b(g, 0.003, 0.0022, i % 3 === 0 ? 0.016 : 0.010, M.whiteGloss, X - 0.0055, 1.070 + i * 0.0275, -0.331, { cast: false, part: part });
    }
    // two small dark service holes beside the slot
    [[1.195, -0.245], [1.170, -0.226]].forEach(function (p) {
      K.cyl(g, 0.0065, 0.0065, 0.004, M.deep, X - 0.003, p[0], p[1], { rz: Math.PI / 2, seg: 12, part: part, cast: false });
    });
    // micro-perforated panel (upper-front of tier-3 left side)
    const perf = new THREE.Mesh(new THREE.PlaneGeometry(0.240, 0.150), K.perfMat('perfWhite', 2.6, 1.7, 'perfBump'));
    perf.rotation.y = -Math.PI / 2; perf.position.set(X - 0.0012, 1.400, 0.300); perf.userData.part = part; g.add(perf);
    K.b(g, 0.003, 0.003, 0.252, M.steelDark, X - 0.0022, 1.477, 0.300, { cast: false, part: part });
    K.b(g, 0.003, 0.003, 0.252, M.steelDark, X - 0.0022, 1.323, 0.300, { cast: false, part: part });
    K.b(g, 0.003, 0.158, 0.003, M.steelDark, X - 0.0022, 1.400, 0.177, { cast: false, part: part });
    K.b(g, 0.003, 0.158, 0.003, M.steelDark, X - 0.0022, 1.400, 0.423, { cast: false, part: part });
    if (!lod) {
      [1.496, 0.988].forEach(function (y) {
        [-0.455, -0.320, -0.180, -0.040, 0.100, 0.240, 0.380, 0.455].forEach(function (z) {
          K.bolt(g, X - 0.0008, y, z, 0.0070, { axis: 'x', part: part });
        });
      });
      K.decal(g, K.tex('labelStrip'), 0.090, 0.022, X - 0.0022, 1.462, -0.340, { ry: -Math.PI / 2, part: part });
    }
    return g;
  }

  /* ---- tier-3 right side : thick black rectangular slot-port bezel near the rear + bolted stainless panel (920819) ---- */
  function buildRightT3Side(t3, lod) {
    const g = new THREE.Group(); g.name = 'RightSideDetail_T3'; t3.add(g);
    const part = 'cb';
    const X = 0.490;
    // thick black rectangular slot-port bezel near the rear edge of the tier-3 right face
    const PW = 0.190, PH = 0.360, WY = 1.330, WZ = -0.215;   // width along z, height along y
    K.pbox(g, 0.030, PH + 0.040, PW + 0.040, M.black, X + 0.013, WY, WZ, { r: 0.024, b: 0.010, part: part });
    K.pbox(g, 0.044, PH, PW, M.dark, X + 0.018, WY, WZ, { r: 0.018, b: 0.008, part: part });
    const win = new THREE.Mesh(K.plate(roundRectShape(PW - 0.050, PH - 0.070, 0.022), 0.012, { b: 0.003, seg: 3 }), M.windowDark);
    win.rotation.y = Math.PI / 2; win.position.set(X + 0.041, WY, WZ); win.castShadow = false; win.userData.part = part; g.add(win);
    // thin red inner trim line inside the slot window (920819)
    K.pbox(g, 0.004, 0.008, PW - 0.095, M.red, X + 0.0468, WY + 0.030, WZ, { r: 0.002, b: 0.001, cast: false, part: part });
    if (lod) return g;
    // bolt rows along the top / bottom rim of the tier-3 side shell
    [1.496, 0.988].forEach(function (y) {
      [-0.455, -0.320, -0.180, -0.040, 0.100, 0.240, 0.380, 0.455].forEach(function (z) {
        if (y < 1.0 && (z === 0.100 || z === 0.240 || z === 0.380)) return; // breaker box occupies this band
        K.bolt(g, X + 0.0006, y, z, 0.0070, { axis: 'x', part: part });
      });
    });
    // vertical panel seam + label near the port
    K.b(g, 0.002, 0.500, 0.003, M.seam, X + 0.0004, 1.250, 0.030, { cast: false, part: part });
    K.decal(g, K.tex('labelStrip'), 0.070, 0.018, X + 0.0012, 1.075, 0.445, { ry: Math.PI / 2, part: part });
    return g;
  }

  /* ---- right lift rail : exposed green interlock PCB (920819) ---- */
  function buildRightInterlockPcb(rail, lod) {
    ensureSideMats();
    const g = new THREE.Group(); g.name = 'RightInterlockPCB'; rail.add(g);
    const part = 'liftRail';
    const X = 0.722;                    // v31: backplate outer face (0.720) — PCB bolted onto the steel backplate
    // v31b: brushed-steel mounting bracket bridging the backplate edge to the PCB carrier
    K.pbox(g, 0.014, 0.330, 0.250, M.brushSteel, X - 0.012, 2.185, 0.068, { r: 0.004, b: 0.002, part: part });
    K.pbox(g, 0.016, 0.310, 0.226, M.aluDark, X + 0.008, 2.185, 0.085, { r: 0.006, b: 0.003, part: part });
    // brass standoffs at 4 corners
    if (!lod) [[2.060, -0.010], [2.060, 0.180], [2.310, -0.010], [2.310, 0.180]].forEach(function (p) {
      K.cyl(g, 0.0065, 0.0065, 0.030, M.brass, X + 0.022, p[0], p[1], { rz: Math.PI / 2, seg: 10, part: part });
    });
    // green board + PCB texture
    K.pbox(g, 0.010, 0.270, 0.204, M.pcbGreen, X + 0.026, 2.185, 0.085, { r: 0.003, b: 0.0015, part: part });
    K.decal(g, K.tex('pcbTop'), 0.194, 0.260, X + 0.0314, 2.185, 0.085, { ry: Math.PI / 2, part: part });
    // ICs, relays, headers, LEDs (3D relief)
    const BX = X + 0.036;
    if (lod) {
      K.pbox(g, 0.014, 0.050, 0.046, M.black, BX, 2.245, 0.052, { r: 0.002, b: 0.001, part: part });
      K.pbox(g, 0.012, 0.038, 0.060, M.black, BX, 2.165, 0.125, { r: 0.002, b: 0.001, part: part });
      K.pbox(g, 0.024, 0.050, 0.046, M.aluDark, BX + 0.002, 2.265, 0.148, { r: 0.004, b: 0.002, part: part });
      return g;
    }
    K.pbox(g, 0.014, 0.050, 0.046, M.black, BX, 2.245, 0.052, { r: 0.002, b: 0.001, part: part });
    K.b(g, 0.004, 0.046, 0.006, M.steel, BX + 0.007, 2.245, 0.020, { cast: false, part: part });
    K.b(g, 0.004, 0.046, 0.006, M.steel, BX + 0.007, 2.245, 0.084, { cast: false, part: part });
    K.pbox(g, 0.012, 0.038, 0.060, M.black, BX, 2.165, 0.125, { r: 0.002, b: 0.001, part: part });
    K.pbox(g, 0.010, 0.028, 0.028, M.black, BX, 2.110, 0.035, { r: 0.002, b: 0.001, part: part });
    K.pbox(g, 0.024, 0.050, 0.046, M.aluDark, BX + 0.002, 2.265, 0.148, { r: 0.004, b: 0.002, part: part });
    // white multi-pin headers along bottom edge
    [0.010, 0.062, 0.128].forEach(function (hz) {
      K.pbox(g, 0.020, 0.024, 0.038, M.whiteCable, BX, 2.078, hz, { r: 0.003, b: 0.0015, part: part });
      K.b(g, 0.003, 0.006, 0.026, M.deep, BX + 0.0105, 2.078, hz, { cast: false, part: part });
    });
    // rear-edge connectors + status LEDs
    K.pbox(g, 0.018, 0.034, 0.022, M.black, BX, 2.112, 0.168, { r: 0.003, b: 0.0015, part: part });
    K.pbox(g, 0.018, 0.030, 0.022, M.black, BX, 2.230, 0.168, { r: 0.003, b: 0.0015, part: part });
    K.cyl(g, 0.0045, 0.0045, 0.006, M.ledGreen, BX + 0.002, 2.132, 0.150, { rz: Math.PI / 2, seg: 10, part: part, cast: false });
    K.cyl(g, 0.0045, 0.0045, 0.006, M.ledAmber, BX + 0.002, 2.146, 0.132, { rz: Math.PI / 2, seg: 10, part: part, cast: false });
    if (!lod) {
      K.pbox(g, 0.018, 0.018, 0.070, M.teal, BX - 0.002, 2.306, 0.060, { r: 0.003, b: 0.001, part: part });
      [[2.315, 0.010], [2.315, 0.162], [2.055, 0.010], [2.055, 0.162]].forEach(function (p) {
        K.bolt(g, X + 0.032, p[0], p[1], 0.0052, { axis: 'x', part: part });
      });
    }
    // white / blue leads from board bottom toward carriage & harness
    K.tube(g, [[X + 0.036, 2.052, 0.045], [X + 0.046, 2.000, 0.045], [X + 0.048, 1.940, 0.030], [X + 0.044, 1.850, 0.020], [X + 0.036, 1.755, 0.000]], 0.0048, M.whiteCable, { segLen: 0.05, radial: 8, part: part });
    K.tube(g, [[X + 0.036, 2.052, 0.125], [X + 0.050, 1.985, 0.120], [X + 0.056, 1.900, 0.135], [X + 0.046, 1.820, 0.130], [X + 0.034, 1.750, -0.030]], 0.0045, M.regBlue, { segLen: 0.05, radial: 8, part: part });
    return g;
  }

  /* ---- right lift rail : cylindrical accumulator / pneumatic tank (920819) ---- */
  function buildRightAccumulator(rail, lod) {
    const g = new THREE.Group(); g.name = 'RightAccumulator'; rail.add(g);
    const part = 'liftRail';
    const CX = 0.700, CZ = -0.275;
    K.lathe(g, [[0.001, 1.045], [0.044, 1.045], [0.052, 1.060], [0.055, 1.085], [0.055, 1.395], [0.051, 1.420], [0.040, 1.455], [0.022, 1.482], [0.013, 1.495], [0.001, 1.495]],
      lod ? 16 : 28, M.steel, CX, 0, CZ, { part: part });
    K.cyl(g, 0.059, 0.061, 0.052, M.black, CX, 1.030, CZ, { seg: lod ? 14 : 22, part: part });
    // mounting straps back to the polished mast (z -0.21..-0.14)
    K.pbox(g, 0.060, 0.030, 0.095, M.steelDark, 0.706, 1.105, -0.205, { r: 0.005, b: 0.002, part: part });
    K.pbox(g, 0.060, 0.030, 0.095, M.steelDark, 0.706, 1.370, -0.205, { r: 0.005, b: 0.002, part: part });
    K.pbox(g, 0.060, 0.045, 0.085, M.steelDark, 0.706, 1.030, -0.205, { r: 0.005, b: 0.002, part: part });
    K.cyl(g, 0.012, 0.012, 0.030, M.brass, CX, 1.508, CZ, { seg: 12, part: part });
    if (lod) return g;
    K.torus(g, 0.0565, 0.0040, M.steelDark, CX, 1.105, CZ, { rx: Math.PI / 2, seg: 24, tub: 6, part: part });
    K.torus(g, 0.0565, 0.0040, M.steelDark, CX, 1.370, CZ, { rx: Math.PI / 2, seg: 24, tub: 6, part: part });
    [1.105, 1.370].forEach(function (yy) { K.bolt(g, 0.738, yy, -0.175, 0.0056, { axis: 'z', part: part }); });
    // top brass elbow + blue pneumatic tube to the shelf / panel
    K.cyl(g, 0.008, 0.008, 0.016, M.steel, CX, 1.528, CZ, { rz: Math.PI / 2, seg: 12, part: part });
    K.tube(g, [[CX, 1.535, CZ], [0.698, 1.548, -0.228], [0.655, 1.552, -0.214], [0.598, 1.546, -0.210], [0.558, 1.530, -0.212]], 0.0048, M.regBlue, { segLen: 0.045, radial: 8, part: part });
    // small pressure gauge facing +X
    K.cyl(g, 0.024, 0.024, 0.018, M.steel, 0.760, 1.395, CZ, { rz: Math.PI / 2, seg: 20, part: part });
    K.torus(g, 0.0235, 0.0035, M.steelDark, 0.769, 1.395, CZ, { ry: Math.PI / 2, seg: 20, tub: 6, part: part });
    K.decal(g, K.tex('manoGauge'), 0.042, 0.042, 0.7705, 1.395, CZ, { ry: Math.PI / 2, part: part });
    K.cyl(g, 0.0065, 0.0065, 0.028, M.brass, 0.740, 1.369, CZ, { rz: Math.PI / 4, seg: 10, part: part });
    // label on tank side
    K.decal(g, K.tex('labelStrip'), 0.056, 0.016, 0.7562, 1.215, CZ, { ry: Math.PI / 2, part: part });
    return g;
  }

  /* ---- right lift rail : slide carriage + sensor box (920819) ---- */
  function buildRightCarriage(rail, lod) {
    const g = new THREE.Group(); g.name = 'RightSlideCarriage'; rail.add(g);
    const part = 'liftRail';
    const X = 0.722;                    // v31: rides on the backplate outer face
    K.pbox(g, 0.040, 0.140, 0.200, M.alu, X + 0.020, 1.700, -0.015, { r: 0.010, b: 0.004, part: part });
    if (lod) { K.pbox(g, 0.030, 0.054, 0.050, M.dark, X + 0.030, 1.700, 0.122, { r: 0.005, b: 0.002, part: part }); return g; }
    K.pbox(g, 0.012, 0.100, 0.160, M.steelDark, X + 0.042, 1.700, -0.015, { r: 0.006, b: 0.002, part: part });
    // 4 roller bearings on the carriage
    [[1.652, -0.085], [1.652, 0.055], [1.748, -0.085], [1.748, 0.055]].forEach(function (p) {
      K.cyl(g, 0.016, 0.016, 0.026, M.rubber, X + 0.040, p[0], p[1], { rx: Math.PI / 2, seg: 16, part: part });
      K.cyl(g, 0.0065, 0.0065, 0.030, M.steel, X + 0.040, p[0], p[1], { rx: Math.PI / 2, seg: 10, part: part });
    });
    if (!lod) {
      [[1.762, -0.090], [1.762, 0.060], [1.638, -0.090], [1.638, 0.060]].forEach(function (p) {
        K.bolt(g, X + 0.049, p[0], p[1], 0.0056, { axis: 'x', part: part });
      });
    }
    // small sensor / limit-switch box with LED + cable
    K.pbox(g, 0.030, 0.054, 0.050, M.dark, X + 0.030, 1.700, 0.122, { r: 0.005, b: 0.002, part: part });
    K.cyl(g, 0.0045, 0.0045, 0.006, M.ledAmber, X + 0.047, 1.716, 0.122, { rz: Math.PI / 2, seg: 8, part: part, cast: false });
    K.cyl(g, 0.0085, 0.0085, 0.016, M.steelDark, X + 0.030, 1.666, 0.122, { seg: 10, part: part });
    K.tube(g, [[X + 0.030, 1.660, 0.122], [X + 0.044, 1.610, 0.110], [X + 0.042, 1.560, 0.100], [X + 0.030, 1.520, 0.090]], 0.0048, M.rubber, { segLen: 0.045, radial: 8, part: part });
    // L-shaped limit switch arm under the carriage
    K.pbox(g, 0.040, 0.010, 0.026, M.steelDark, X + 0.020, 1.610, -0.070, { r: 0.003, b: 0.0015, part: part });
    K.cyl(g, 0.010, 0.010, 0.016, M.steel, X + 0.040, 1.598, -0.070, { rx: Math.PI / 2, seg: 12, part: part });
    return g;
  }

  /* ---- right lower : AC enclosure top valve / mini cylinder module (920819) ---- */
  function buildRightAcTop(lc, lod) {
    ensureSideMats();
    const g = new THREE.Group(); g.name = 'RightAcTopModule'; lc.add(g);
    const part = 'liftRail';
    // top mounting shelf over the lower lift cabinet
    K.pbox(g, 0.085, 0.014, 0.160, M.steelDark, 0.752, 0.957, 0.315, { r: 0.005, b: 0.002, part: part });
    if (lod) {
      K.pbox(g, 0.060, 0.082, 0.090, M.alu, 0.752, 1.008, 0.283, { r: 0.008, b: 0.003, part: part });
      K.cyl(g, 0.023, 0.023, 0.075, M.steel, 0.760, 1.008, 0.360, { rx: Math.PI / 2, seg: 14, part: part });
      return g;
    }
    // valve manifold block + two solenoid coils
    K.pbox(g, 0.060, 0.082, 0.090, M.alu, 0.752, 1.008, 0.283, { r: 0.008, b: 0.003, part: part });
    [0.262, 0.304].forEach(function (cz) {
      K.cyl(g, 0.014, 0.014, 0.030, M.black, 0.752, 1.060, cz, { seg: 16, part: part });
      K.cyl(g, 0.0065, 0.0065, 0.008, M.steel, 0.752, 1.080, cz, { seg: 10, part: part });
      K.cyl(g, 0.0075, 0.0075, 0.018, M.steel, 0.788, 0.995, cz, { rz: Math.PI / 2, seg: 10, part: part });
      K.torus(g, 0.0080, 0.0024, M.regBlue, 0.797, 0.995, cz, { ry: Math.PI / 2, seg: 12, tub: 5, part: part });
    });
    // mini horizontal pneumatic cylinder module
    K.cyl(g, 0.023, 0.023, 0.075, M.steel, 0.760, 1.008, 0.360, { rx: Math.PI / 2, seg: 22, part: part });
    [0.320, 0.400].forEach(function (ez) {
      K.cyl(g, 0.026, 0.026, 0.008, M.steelDark, 0.760, 1.008, ez, { rx: Math.PI / 2, seg: 20, part: part });
    });
    K.cyl(g, 0.009, 0.009, 0.022, M.brass, 0.760, 1.036, 0.336, { seg: 12, part: part });
    if (!lod) {
      K.pbox(g, 0.024, 0.006, 0.060, M.steelDark, 0.752, 0.943, 0.315, { r: 0.003, b: 0.001, part: part });
      K.bolt(g, 0.752, 0.968, 0.250, 0.0056, { axis: 'y', part: part });
      K.bolt(g, 0.752, 0.968, 0.382, 0.0056, { axis: 'y', part: part });
    }
    // small blue / yellow tubes down into the lower harness
    K.tube(g, [[0.793, 0.995, 0.262], [0.790, 0.940, 0.250], [0.786, 0.870, 0.225], [0.770, 0.790, 0.190], [0.740, 0.720, 0.150], [0.700, 0.680, 0.110]], 0.0050, M.regBlue, { segLen: 0.045, radial: 8, part: part });
    K.tube(g, [[0.793, 0.995, 0.304], [0.790, 0.935, 0.290], [0.784, 0.860, 0.262], [0.766, 0.780, 0.220], [0.735, 0.710, 0.170], [0.695, 0.675, 0.135]], 0.0044, M.yellow, { segLen: 0.045, radial: 8, part: part });
    return g;
  }

  /* ---- right side main U-loop cable harness bundle (2F→lower right, 920819) ---- */
  function buildRightHarness(low, lod) {
    const g = new THREE.Group(); g.name = 'RightLowerHarness'; low.add(g);
    const part = 'cb';
    /* v31b — bulky multi-strand U-loop cable bundle (920819): 9 mixed grey / black /
       white / red / yellow strands (R 0.0065..0.015) leave the tier-2 right side, run
       down in front of the AC enclosure, swing in a big U around the lower right and
       coil into the open chassis. (v31's over-thin hidden bundle read as empty.) */
    const spine = [[0.545, 1.505, -0.220], [0.600, 1.482, -0.196], [0.672, 1.452, -0.130], [0.716, 1.405, -0.030],
      [0.742, 1.350, 0.060], [0.748, 1.255, 0.140], [0.746, 1.140, 0.180], [0.738, 1.010, 0.195],
      [0.730, 0.880, 0.205], [0.730, 0.750, 0.210], [0.728, 0.610, 0.215], [0.722, 0.480, 0.230],
      [0.706, 0.400, 0.310], [0.688, 0.330, 0.420], [0.612, 0.280, 0.510], [0.512, 0.262, 0.520],
      [0.446, 0.280, 0.505], [0.392, 0.320, 0.420], [0.348, 0.360, 0.260], [0.308, 0.400, 0.080],
      [0.272, 0.440, -0.100], [0.240, 0.470, -0.260]];
    function shift(pts, dx, dy, dz) {
      return pts.map(function (p) { return [p[0] + dx, p[1] + dy, p[2] + dz]; });
    }
    const strands = [
      { r: 0.0150, mat: M.greySleeve, off: [0, 0, 0] },
      { r: 0.0120, mat: M.cableBlack || M.rubber, off: [0.012, 0.005, -0.012] },
      { r: 0.0085, mat: M.whiteCable, off: [-0.010, 0.003, 0.012] },
      { r: 0.0065, mat: M.redCable, off: [0.006, -0.008, 0.009] },
      { r: 0.0065, mat: M.yellow, off: [-0.008, 0.010, -0.008] },
      { r: 0.0135, mat: M.greySleeve, off: [0.004, 0.014, 0.005] },
      { r: 0.0095, mat: M.rubber, off: [-0.004, -0.013, -0.006] },
      { r: 0.0105, mat: M.cableBlack || M.rubber, off: [0.016, -0.006, 0.014] },
      { r: 0.0075, mat: M.greySleeve, off: [-0.015, 0.006, -0.014] }
    ];
    strands.forEach(function (s) {
      K.tube(g, shift(spine, s.off[0], s.off[1], s.off[2]), s.r, s.mat, { segLen: 0.06, radial: lod ? 7 : 9, part: part });
    });
    if (lod) return g;
    // secondary branches : tier-2 side clamps down to the same U run
    K.tube(g, [[0.560, 1.680, -0.212], [0.572, 1.640, -0.216], [0.596, 1.590, -0.222], [0.640, 1.540, -0.220], [0.660, 1.500, -0.212], [0.660, 1.450, -0.150]], 0.0060, M.greySleeve, { segLen: 0.05, radial: 8, part: part });
    K.tube(g, [[0.566, 1.612, 0.056], [0.590, 1.596, 0.030], [0.596, 1.556, -0.010], [0.580, 1.510, -0.090], [0.598, 1.480, -0.170]], 0.0050, M.rubber, { segLen: 0.05, radial: 8, part: part });
    // white cable ties + steel P-clips along the bundle
    [[0.741, 1.350, 0.062], [0.748, 1.255, 0.142], [0.744, 1.010, 0.197], [0.730, 0.750, 0.212],
     [0.722, 0.480, 0.232], [0.688, 0.330, 0.422], [0.612, 0.280, 0.512], [0.392, 0.320, 0.422]].forEach(function (p) {
      K.pbox(g, 0.046, 0.013, 0.046, M.whiteCable, p[0], p[1], p[2], { r: 0.004, b: 0.002, part: part });
    });
    [[1.255, 0.140], [1.010, 0.195]].forEach(function (p) {
      K.pbox(g, 0.030, 0.022, 0.032, M.steelDark, 0.748, p[0], p[1] - 0.022, { r: 0.005, b: 0.002, part: part });
      K.bolt(g, 0.748, p[0], p[1] - 0.038, 0.0050, { part: part });
    });
    // black multi-pin connectors on the U-loop
    [[0.706, 0.400, 0.310], [0.348, 0.360, 0.260]].forEach(function (p) {
      K.pbox(g, 0.036, 0.064, 0.036, M.black, p[0], p[1], p[2], { r: 0.006, b: 0.003, part: part, rz: 0.35 });
      K.pbox(g, 0.028, 0.016, 0.040, M.steelDark, p[0] - 0.014, p[1] - 0.036, p[2], { r: 0.004, b: 0.002, part: part, rz: 0.35 });
    });
    // thin red tag wire riding the same U path
    K.tube(g, [[0.672, 1.452, -0.130], [0.716, 1.405, -0.030], [0.746, 1.340, 0.064], [0.750, 1.200, 0.168], [0.740, 1.020, 0.202]], 0.0032, M.redCable, { segLen: 0.07, radial: 6, part: part });
    return g;
  }

  /* ---- left lower behind-enclosure : grey corrugated conduit, heavy rear
     cable bundle, connectors, green ground wire (920817) ---- */
  function buildLeftLowerExtras(low, lod) {
    ensureSideMats();
    const g = new THREE.Group(); g.name = 'LeftLowerExtras'; low.add(g);
    const part = 'cb';
    // v31: slim smooth sleeve (the thick corrugated grey conduit of v30 is removed) tucked to the rear-left
    const cp = [[-0.535, 0.930, -0.200], [-0.560, 0.800, -0.220], [-0.578, 0.640, -0.215], [-0.586, 0.480, -0.180],
      [-0.588, 0.330, -0.130], [-0.584, 0.210, -0.070], [-0.574, 0.115, 0.000], [-0.556, 0.050, 0.060]];
    K.tube(g, cp, 0.016, M.greySleeve, { segLen: 0.045, radial: 12, part: part });
    if (lod) {
      K.tube(g, [[-0.520, 0.940, -0.290], [-0.555, 0.850, -0.310], [-0.585, 0.700, -0.320], [-0.600, 0.520, -0.300], [-0.600, 0.350, -0.260], [-0.585, 0.200, -0.210], [-0.560, 0.080, -0.170]], 0.012, M.rubber, { segLen: 0.08, radial: 8, part: part });
      K.tube(g, [[-0.530, 0.940, -0.310], [-0.565, 0.845, -0.330], [-0.595, 0.690, -0.340], [-0.608, 0.510, -0.315], [-0.606, 0.340, -0.275], [-0.592, 0.195, -0.225], [-0.568, 0.075, -0.185]], 0.008, M.greySleeve, { segLen: 0.08, radial: 8, part: part });
      K.tube(g, [[-0.539, 0.220, 0.398], [-0.575, 0.170, 0.388], [-0.608, 0.100, 0.330], [-0.618, 0.045, 0.240], [-0.600, 0.022, 0.140], [-0.565, 0.035, 0.070], [-0.530, 0.085, 0.045]], 0.0058, M.gndGreen, { segLen: 0.08, radial: 6, part: part });
      return g;
    }
    // smooth clamp bands (no corrugation ribs)
    ringsAt(g, cp, 0.0166, 0.0030, M.steel, [0.20, 0.52, 0.82], { seg: 14, part: part });

    // rear-left cable bundle descending from under tier-3 to the floor (slimmer strands)
    const strands = [
      { r: 0.013, mat: M.rubber, pts: [[-0.520, 0.940, -0.290], [-0.555, 0.850, -0.310], [-0.585, 0.700, -0.320], [-0.600, 0.520, -0.300], [-0.600, 0.350, -0.260], [-0.585, 0.200, -0.210], [-0.560, 0.080, -0.170]] },
      { r: 0.011, mat: M.rubber, pts: [[-0.505, 0.940, -0.330], [-0.545, 0.840, -0.350], [-0.575, 0.680, -0.355], [-0.590, 0.500, -0.330], [-0.586, 0.330, -0.290], [-0.570, 0.190, -0.240], [-0.545, 0.070, -0.200]] },
      { r: 0.008, mat: M.greySleeve, pts: [[-0.530, 0.940, -0.310], [-0.565, 0.845, -0.330], [-0.595, 0.690, -0.340], [-0.608, 0.510, -0.315], [-0.606, 0.340, -0.275], [-0.592, 0.195, -0.225], [-0.568, 0.075, -0.185]] },
      { r: 0.006, mat: M.yellow, pts: [[-0.536, 0.940, -0.322], [-0.572, 0.842, -0.344], [-0.602, 0.685, -0.352], [-0.614, 0.505, -0.326], [-0.612, 0.336, -0.286], [-0.598, 0.192, -0.236], [-0.574, 0.072, -0.196]] },
      { r: 0.006, mat: M.redCable, pts: [[-0.512, 0.940, -0.302], [-0.552, 0.846, -0.322], [-0.580, 0.688, -0.330], [-0.594, 0.506, -0.304], [-0.590, 0.334, -0.264], [-0.576, 0.188, -0.214], [-0.552, 0.068, -0.174]] },
      { r: 0.005, mat: M.whiteCable, pts: [[-0.542, 0.940, -0.336], [-0.578, 0.840, -0.356], [-0.606, 0.682, -0.362], [-0.618, 0.502, -0.336], [-0.614, 0.332, -0.296], [-0.600, 0.190, -0.246], [-0.576, 0.070, -0.206]] },
      { r: 0.016, mat: M.rubber, pts: [[-0.500, 0.940, -0.270], [-0.538, 0.842, -0.288], [-0.568, 0.694, -0.296], [-0.582, 0.510, -0.270], [-0.578, 0.336, -0.232], [-0.562, 0.192, -0.182], [-0.538, 0.072, -0.142]] },
      { r: 0.013, mat: M.greySleeve, pts: [[-0.488, 0.940, -0.310], [-0.528, 0.838, -0.330], [-0.558, 0.686, -0.338], [-0.572, 0.506, -0.312], [-0.568, 0.332, -0.272], [-0.552, 0.188, -0.222], [-0.528, 0.068, -0.182]] },
      { r: 0.008, mat: M.yellow, pts: [[-0.548, 0.940, -0.320], [-0.585, 0.842, -0.340], [-0.612, 0.688, -0.348], [-0.624, 0.506, -0.322], [-0.620, 0.336, -0.282], [-0.606, 0.192, -0.232], [-0.582, 0.072, -0.192]] }
    ];
    strands.forEach(function (s) { K.tube(g, s.pts, s.r, s.mat, { segLen: 0.06, radial: 9, part: part }); });
    // industrial connectors along the heavy bundle
    (function () {
      K.pbox(g, 0.052, 0.078, 0.046, M.black, -0.600, 0.620, -0.328, { r: 0.008, b: 0.004, part: part, rz: 0.10 });
      K.pbox(g, 0.058, 0.020, 0.052, M.steelDark, -0.600, 0.584, -0.328, { r: 0.004, b: 0.002, part: part, rz: 0.10 });
      K.pbox(g, 0.018, 0.030, 0.034, M.whiteCable, -0.629, 0.636, -0.336, { r: 0.003, b: 0.001, part: part });
      K.pbox(g, 0.046, 0.066, 0.042, M.steelDark, -0.612, 0.390, -0.282, { r: 0.008, b: 0.004, part: part, rz: -0.16 });
      K.pbox(g, 0.052, 0.018, 0.048, M.black, -0.612, 0.357, -0.282, { r: 0.004, b: 0.002, part: part, rz: -0.16 });
      K.pbox(g, 0.038, 0.052, 0.036, M.black, -0.620, 0.232, -0.232, { r: 0.006, b: 0.003, part: part, rz: 0.20 });
      // white ties + steel P-clips
      [[0.820, -0.315], [0.550, -0.305], [0.270, -0.262]].forEach(function (p) {
        K.pbox(g, 0.082, 0.014, 0.070, M.whiteCable, -0.575, p[0], p[1] - 0.006, { r: 0.004, b: 0.002, part: part });
      });
      [[0.800, 0.300], [0.500, 0.300]].forEach(function (p) {
        K.pbox(g, 0.030, 0.024, 0.045, M.steelDark, -0.505, p[0], -0.330 * p[1] / 0.3, { r: 0.004, b: 0.002, part: part });
        K.bolt(g, -0.489, p[0], -0.330 * p[1] / 0.3, 0.0052, { axis: 'x', part: part });
      });
    })();

    // green ground wire looping down to the floor with brass lug
    K.pbox(g, 0.014, 0.022, 0.022, M.brass, -0.536, 0.222, 0.398, { r: 0.003, b: 0.001, part: part });
    K.tube(g, [[-0.539, 0.220, 0.398], [-0.575, 0.170, 0.388], [-0.608, 0.100, 0.330], [-0.618, 0.045, 0.240], [-0.600, 0.022, 0.140], [-0.565, 0.035, 0.070], [-0.530, 0.085, 0.045]],
      0.0058, M.gndGreen, { segLen: 0.05, radial: 8, part: part });
    K.tube(g, [[-0.539, 0.220, 0.382], [-0.580, 0.120, 0.350], [-0.600, 0.050, 0.270], [-0.580, 0.020, 0.190], [-0.550, 0.050, 0.140]],
      0.0045, M.gndGreen, { segLen: 0.05, radial: 8, part: part });
    K.pbox(g, 0.024, 0.012, 0.030, M.brass, -0.530, 0.085, 0.045, { r: 0.003, b: 0.001, part: part });
    if (!lod) {
      K.pbox(g, 0.030, 0.016, 0.026, M.steelDark, -0.606, 0.050, 0.300, { r: 0.004, b: 0.002, part: part });
    }
    return g;
  }

  function build(version, opts) {
    const V = version;
    opts = opts || {};
    K.init();
    const paint = M[V.paint] || M.white;
    const lod = !opts.overheadCables;
    ensureSideMats();
    if (!M.windowDark) M.windowDark = new THREE.MeshStandardMaterial({ color: 0x0a1626, roughness: 0.10, metalness: 0.45, envMapIntensity: 1.35 });
    if (!M.greyHeater) M.greyHeater = new THREE.MeshStandardMaterial({ color: 0x858c93, roughness: 0.5, metalness: 0.55, roughnessMap: K.tex('paintNoise'), envMapIntensity: 0.95 });
    if (!M.cableBlack) M.cableBlack = new THREE.MeshStandardMaterial({ color: 0x060709, roughness: 1.0, metalness: 0.0, envMapIntensity: 0.22 });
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
    const tcp = K.pbox(t1, T1W, T1H, T1D, M.brushSteel, T1X, Y1, T1ZC, { r: 0.022, b: 0.009, part: 'tcpMatch' });
    tcp.name = 'TCPMatch';
    // top lid plate + front rim
    K.pbox(t1, T1W - 0.014, 0.016, T1D - 0.014, M.brushSteel, T1X, TOP + 0.005, T1ZC, { r: 0.010, b: 0.004, part: 'tcpMatch' });
    // flush front door panel over a seam backing
    K.b(t1, T1W - 0.030, T1H - 0.036, 0.006, M.seam, T1X, Y1, Z1F + 0.0005, { cast: false, part: 'tcpMatch' });
    K.pbox(t1, T1W - 0.048, T1H - 0.056, 0.018, M.lightSteel, T1X, Y1, Z1F + 0.006, { r: 0.010, b: 0.004, part: 'tcpMatch' });
    const T1Z = Z1F + 0.0155;                      // 0.2555 door front
    // bottom rail band + bolt row
    K.pbox(t1, T1W - 0.020, 0.022, 0.026, M.brushSteel, T1X, 1.994, Z1F + 0.008, { r: 0.007, b: 0.003, part: 'tcpMatch' });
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
    /* ---- v30: left side bolted inspection panel + ATTENTION! / WARNING labels (920817) ---- */
    buildLeftT1Side(t1, lod, paint);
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
      // v24: auxiliary black cable running alongside the corrugated hose (TCP Match top-right → tier-2 right side box)
      const auxPts = [[0.348, 2.300, -0.080], [0.420, 2.442, 0.050], [0.498, 2.556, 0.205], [0.582, 2.590, 0.345], [0.658, 2.468, 0.438], [0.676, 2.240, 0.452], [0.670, 2.030, 0.428], [0.660, 1.985, 0.402]];
      K.tube(t1, auxPts, 0.0115, M.rubber, { segLen: 0.06, radial: 10, part: 'tcpMatch' });
      clampBand(t1, auxPts, 0.0115, 0.26, 'tcpMatch');
      clampBand(t1, auxPts, 0.0115, 0.60, 'tcpMatch');
      K.cyl(t1, 0.017, 0.017, 0.024, M.steelDark, 0.348, 2.302, -0.082, { seg: 12, part: 'tcpMatch' });
    })();

    /* ============================================================
       TIER 2 — TCP Coil box + front Bias Match + side CDA heaters
       (y 1.53 .. 1.98, w 1.06, front z 0.50 → protrudes 26 cm
       ahead of the recessed TCP Match box above)
       ============================================================ */
    const up = K.pbox(t2sh, TIER.w2, TIER.h2, 0.600, M.greyMetal, 0, Y2, -0.200, { r: 0.030, b: 0.012, part: 'cb' });
    up.name = 'CbUpper';
    const BAYX = 0.375, BAYY0 = T2Y0 + 0.055, BAYY1 = T2Y1 - 0.095;   // 1.585 .. 1.885
    const BAYZ = Z2F, BAYZ0 = 0.10;
    const BAYZc = (BAYZ + BAYZ0) / 2, BAYD = BAYZ - BAYZ0, BAYYC = (BAYY0 + BAYY1) / 2;
    /* ===== v24 — tier-2 front refresh : straight vertical rectangular
       sheet-metal door box (kiyo-cb-clean-tier2-crop.png). Slim full-depth
       border walls around a plain rectangular door panel (the Bias Match
       hood above) — no slanted/trapezoid face, no hose crossing the front. */
    // slim vertical border walls (x ±0.498..±0.530) + top / bottom walls
    K.pbox(t2sh, 0.032, TIER.h2, BAYD, M.lightSteel, -0.514, Y2, BAYZc, { r: 0.010, b: 0.004, part: 'cb' });
    K.pbox(t2sh, 0.032, TIER.h2, BAYD, M.lightSteel, 0.514, Y2, BAYZc, { r: 0.010, b: 0.004, part: 'cb' });
    K.pbox(t2sh, 0.996, 0.034, BAYD, M.lightSteel, 0, 1.963, BAYZc, { r: 0.012, b: 0.005, part: 'cb' });     // y 1.946..1.980
    K.pbox(t2sh, 0.996, 0.036, BAYD, M.lightSteel, 0, 1.548, BAYZc, { r: 0.012, b: 0.005, part: 'cb' });     // y 1.530..1.566
    // flush top cover of the front bay with a small rounded front lip (the step shelf in front of TCP Match)
    K.pbox(t2sh, 1.064, 0.016, 0.058, M.lightSteel, 0, 1.978, 0.474, { r: 0.008, b: 0.004, part: 'cb' });
    // dark recess liner inside the bay (visible only when the door is removed)
    K.b(t2sh, 0.990, 0.376, 0.004, M.innerDark, 0, 1.756, 0.112, { cast: false, part: 'biasMatch' });
    // thin seam shadows along the top / bottom edges of the front bay
    seamZ(t2sh, 1.060, 0.005, 0, T2Y1 - 0.014, BAYZ + 0.001, 'cb');
    seamZ(t2sh, 1.060, 0.005, 0, T2Y0 + 0.014, BAYZ + 0.001, 'cb');
    // bottom overhanging lip under the door
    K.pbox(t2sh, 1.072, 0.026, 0.050, M.lightSteel, 0, 1.522, 0.486, { r: 0.009, b: 0.004, part: 'cb' });
    [-0.420, 0.080, 0.430].forEach(function (x) { K.bolt(t2sh, x, 1.524, 0.513, 0.0068, { part: 'cb' }); });
    /* v31 — grey brushed sheet-metal side skins on the front bay + bolted panel rims (920817/920819) */
    [-1, 1].forEach(function (sd) {
      K.pbox(t2sh, 0.006, 0.442, 0.396, M.greyMetal, sd * 0.5325, Y2, 0.300, { r: 0.004, b: 0.002, part: 'cb' });
    });
    if (!lod) {
      // perimeter hex-bolt rows on the grey tier-2 right wall + front frame edges
      [-0.14, -0.02, 0.10, 0.22, 0.34, 0.46].forEach(function (z) {
        K.bolt(t2sh, 0.5362, 1.912, z, 0.0072, { axis: 'x', part: 'cb' });
        K.bolt(t2sh, 0.5362, 1.598, z, 0.0072, { axis: 'x', part: 'cb' });
      });
      [0.22, 0.34, 0.46].forEach(function (z) {
        K.bolt(t2sh, -0.5362, 1.912, z, 0.0072, { axis: 'x', part: 'cb' });
        K.bolt(t2sh, -0.5362, 1.592, z, 0.0072, { axis: 'x', part: 'cb' });
      });
      [-0.44, -0.30, -0.16, -0.02, 0.12, 0.26, 0.40].forEach(function (x) {
        K.bolt(t2sh, x, 1.962, 0.5015, 0.0064, { part: 'cb' });
      });
    }
    // dark shadow-gap gasket frame just behind the door perimeter (reads as a crisp reveal line)
    K.b(t2sh, 1.000, 0.014, 0.004, M.seam, 0, 1.944, 0.486, { cast: false, part: 'cb' });
    K.b(t2sh, 1.000, 0.014, 0.004, M.seam, 0, 1.568, 0.486, { cast: false, part: 'cb' });
    K.b(t2sh, 0.014, 0.390, 0.004, M.seam, -0.495, 1.756, 0.486, { cast: false, part: 'cb' });
    K.b(t2sh, 0.014, 0.390, 0.004, M.seam, 0.495, 1.756, 0.486, { cast: false, part: 'cb' });
    // aluminium drawer slide runners on the bay side walls (seen when the door is removed)
    [-0.438, 0.438].forEach(function (x) {
      K.pbox(t2sh, 0.020, 0.030, 0.390, M.alu, x, 1.616, 0.295, { r: 0.004, b: 0.002, part: 'biasMatch' });
      K.pbox(t2sh, 0.012, 0.010, 0.360, M.steelDark, x, 1.636, 0.295, { r: 0.002, b: 0.001, cast: false, part: 'biasMatch' });
    });
    // right side U-shaped handle on a mount plate (right side face, near the front edge)
    K.pbox(t2sh, 0.014, 0.190, 0.066, M.steelDark, 0.535, 1.770, 0.470, { r: 0.006, b: 0.003, part: 'cb' });
    K.handle(t2sh, [0.544, 1.700, 0.470], [0.544, 1.840, 0.470], [1, 0, 0], 0.050, 0.0085, M.steel);
    K.bolt(t2sh, 0.5435, 1.686, 0.470, 0.0058, { axis: 'x', part: 'cb' });
    K.bolt(t2sh, 0.5435, 1.854, 0.470, 0.0058, { axis: 'x', part: 'cb' });
    // top-right latch catch on the step edge
    K.pbox(t2sh, 0.072, 0.020, 0.048, M.steelDark, 0.300, 1.986, 0.478, { r: 0.006, b: 0.003, part: 'cb' });
    K.bolt(t2sh, 0.300, 1.996, 0.478, 0.0058, { axis: 'y', part: 'cb' });

    // ---- Bias Match module (Lam 832-038915-101) in the tier-2 front bay ----
    const bmDrawer = buildBiasMatchDrawer(t2, { scale: 1, lod: lod, hoodMat: paint, doorStyle: true });
    bmDrawer.group.position.set(0, BAYY0, 0.30);
    out.bmDrawer = bmDrawer; out.bmHood = bmDrawer.hood;

    /* ---- horizontal cylindrical CDA heaters on BOTH side walls ---- */
    // left: full grey panel + D-cover + grille + barrel (photo 1000012872 / real-heater-cover-left)
    buildCdaHeater(heat, { x: -0.53, y: 1.79, z: -0.20, side: -1, lod: lod, name: 'CDAHeater', panelSpan: 0.29, coverOff: -0.04, grilleOff: 0.20 });
    // right: symmetric D-cover assembly placed behind the lift-rail pillar (z -0.50..-0.18)
    buildCdaHeater(heat, { x: 0.53, y: 1.79, z: -0.34, side: 1, lod: lod, name: 'CDAHeater', panelSpan: 0.16, coverOff: 0.0, grilleOff: null });

    /* ---- v30: real side detail under the CDA heater covers (920817 / 920819) ---- */
    buildLeftT2Pneumatics(t2, lod);
    buildRightT2Side(t2, lod);

    /* ============================================================
       TIER 3 — Cb lower cover (y 0.95 .. 1.53, w 0.98)
       v23 (실물 1000012872 비율): fine micro-perforated panels left &
       right, dark rounded viewing window at centre, red EMO button
       upper-left, Lam logo lower-left, small caution stickers.
       ============================================================ */
    const lo = K.pbox(t3, TIER.w3, TIER.h3, 1.04, M.brushAlu, 0, Y3, 0.01, { r: 0.028, b: 0.012, part: 'cb' });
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
      const SX = 0.49 + 0.036, SY = 1.075, SZ = 0.250;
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

    /* ---- v24 left side cable harness lower run (1000012872 / 920817.webp):
       thick black RF/power cable down the front-left corner + control-wire
       bundle down the left side of tier-3 and the lower frame to the floor ---- */
    const h3 = new THREE.Group(); h3.name = 'SideHarnessT3'; t3.add(h3);
    (function () {
      // thick black RF / power cable from the tier-2 front-left corner down along tier-3 to the floor
      const big = [[-0.548, 1.560, 0.240], [-0.548, 1.542, 0.372], [-0.540, 1.504, 0.462], [-0.523, 1.458, 0.508],
        [-0.513, 1.392, 0.521], [-0.511, 1.250, 0.524], [-0.509, 1.090, 0.524], [-0.507, 0.920, 0.520],
        [-0.505, 0.740, 0.512], [-0.503, 0.560, 0.500], [-0.501, 0.390, 0.486], [-0.499, 0.240, 0.472], [-0.496, 0.120, 0.452], [-0.492, 0.060, 0.430]];
      K.tube(h3, big, 0.021, M.rubber, { segLen: 0.06, radial: 12, part: 'cb' });
      // steel clamp bands (with ear bracket) at 3 heights
      [[1.448, -0.524, 0.507], [1.060, -0.510, 0.525], [0.640, -0.504, 0.505]].forEach(function (c) {
        K.torus(h3, 0.0245, 0.0050, M.steelDark, c[1], c[0], c[2], { rx: Math.PI / 2, seg: 18, tub: 6, part: 'cb' });
        K.pbox(h3, 0.020, 0.026, 0.034, M.steelDark, c[1] + 0.021, c[0], c[2] - 0.010, { r: 0.004, b: 0.002, part: 'cb' });
      });
      // control-wire bundle continuing from tier-2 down the left side of tier-3 to the floor
      const bun = [
        { r: 0.011, mat: M.greySleeve, pts: [[-0.573, 1.700, -0.208], [-0.590, 1.652, -0.216], [-0.614, 1.592, -0.210], [-0.606, 1.530, -0.196], [-0.562, 1.482, -0.188], [-0.526, 1.442, -0.190], [-0.518, 1.390, -0.186], [-0.514, 1.250, -0.180], [-0.513, 1.100, -0.176], [-0.514, 0.960, -0.172], [-0.516, 0.800, -0.168], [-0.516, 0.620, -0.164], [-0.514, 0.420, -0.158], [-0.510, 0.240, -0.150], [-0.504, 0.110, -0.140]] },
        { r: 0.0085, mat: M.rubber, pts: [[-0.558, 1.700, -0.182], [-0.574, 1.650, -0.190], [-0.596, 1.590, -0.184], [-0.590, 1.528, -0.172], [-0.548, 1.480, -0.166], [-0.512, 1.440, -0.166], [-0.506, 1.385, -0.162], [-0.508, 1.250, -0.154], [-0.507, 1.100, -0.150], [-0.508, 0.960, -0.146], [-0.510, 0.800, -0.142], [-0.510, 0.620, -0.138], [-0.508, 0.420, -0.132], [-0.504, 0.240, -0.124], [-0.498, 0.110, -0.114]] },
        { r: 0.006, mat: M.rubber, pts: [[-0.562, 1.700, -0.202], [-0.580, 1.652, -0.208], [-0.602, 1.592, -0.202], [-0.594, 1.530, -0.190], [-0.552, 1.482, -0.184], [-0.518, 1.442, -0.184], [-0.512, 1.390, -0.180], [-0.512, 1.250, -0.174], [-0.511, 1.100, -0.170], [-0.512, 0.960, -0.166], [-0.514, 0.800, -0.162], [-0.514, 0.620, -0.158], [-0.512, 0.420, -0.152], [-0.508, 0.240, -0.144], [-0.502, 0.110, -0.134]] },
        { r: 0.0045, mat: M.yellow, pts: [[-0.566, 1.700, -0.214], [-0.586, 1.654, -0.222], [-0.610, 1.594, -0.216], [-0.600, 1.532, -0.204], [-0.558, 1.484, -0.196], [-0.522, 1.444, -0.196], [-0.514, 1.390, -0.192], [-0.518, 1.250, -0.184], [-0.517, 1.100, -0.180], [-0.518, 0.960, -0.176], [-0.520, 0.800, -0.172], [-0.520, 0.620, -0.168], [-0.518, 0.420, -0.162], [-0.514, 0.240, -0.154], [-0.508, 0.110, -0.144]] },
        { r: 0.0045, mat: M.redCable, pts: [[-0.558, 1.700, -0.194], [-0.572, 1.650, -0.200], [-0.590, 1.590, -0.196], [-0.584, 1.530, -0.184], [-0.548, 1.482, -0.178], [-0.516, 1.442, -0.180], [-0.508, 1.388, -0.176], [-0.514, 1.250, -0.168], [-0.513, 1.100, -0.164], [-0.514, 0.960, -0.160], [-0.516, 0.800, -0.156], [-0.516, 0.620, -0.152], [-0.514, 0.420, -0.146], [-0.510, 0.240, -0.138], [-0.504, 0.110, -0.128]] },
        { r: 0.007, mat: M.steel, pts: [[-0.580, 1.700, -0.222], [-0.598, 1.650, -0.230], [-0.622, 1.590, -0.224], [-0.612, 1.528, -0.210], [-0.566, 1.480, -0.202], [-0.526, 1.440, -0.202], [-0.516, 1.385, -0.196], [-0.522, 1.250, -0.188], [-0.521, 1.100, -0.184], [-0.522, 0.960, -0.180], [-0.524, 0.800, -0.176], [-0.524, 0.620, -0.172], [-0.522, 0.420, -0.166], [-0.518, 0.240, -0.158], [-0.512, 0.110, -0.148]] }
      ];
      bun.forEach(function (b) { K.tube(h3, b.pts, b.r, b.mat, { segLen: 0.06, radial: 8, part: 'cb' }); });
      // v31b — medium-thick power / RF cables filling the left-side harness (920817)
      const thick = [
        { r: 0.017, mat: M.rubber, pts: [[-0.556, 1.700, -0.170], [-0.576, 1.640, -0.180], [-0.600, 1.580, -0.170], [-0.596, 1.510, -0.150], [-0.560, 1.462, -0.140], [-0.524, 1.430, -0.142], [-0.520, 1.380, -0.140], [-0.520, 1.250, -0.136], [-0.520, 1.100, -0.132], [-0.520, 0.960, -0.128], [-0.522, 0.800, -0.124], [-0.522, 0.620, -0.120], [-0.520, 0.420, -0.114], [-0.516, 0.240, -0.106], [-0.510, 0.110, -0.096]] },
        { r: 0.014, mat: M.greySleeve, pts: [[-0.548, 1.700, -0.156], [-0.568, 1.644, -0.164], [-0.590, 1.584, -0.156], [-0.586, 1.514, -0.138], [-0.552, 1.468, -0.128], [-0.518, 1.436, -0.130], [-0.514, 1.386, -0.126], [-0.514, 1.250, -0.122], [-0.514, 1.100, -0.118], [-0.514, 0.960, -0.114], [-0.516, 0.800, -0.110], [-0.516, 0.620, -0.106], [-0.514, 0.420, -0.100], [-0.510, 0.240, -0.092], [-0.504, 0.110, -0.082]] },
        { r: 0.011, mat: M.rubber, pts: [[-0.560, 1.700, -0.176], [-0.582, 1.646, -0.186], [-0.606, 1.586, -0.178], [-0.600, 1.518, -0.160], [-0.564, 1.470, -0.152], [-0.528, 1.438, -0.154], [-0.522, 1.386, -0.150], [-0.522, 1.250, -0.146], [-0.522, 1.100, -0.142], [-0.522, 0.960, -0.138], [-0.524, 0.800, -0.134], [-0.524, 0.620, -0.130], [-0.522, 0.420, -0.124], [-0.518, 0.240, -0.116], [-0.512, 0.110, -0.106]] },
        { r: 0.012, mat: M.greySleeve, pts: [[-0.552, 1.700, -0.190], [-0.578, 1.648, -0.198], [-0.600, 1.588, -0.192], [-0.592, 1.524, -0.174], [-0.556, 1.476, -0.166], [-0.522, 1.440, -0.168], [-0.516, 1.388, -0.164], [-0.516, 1.250, -0.160], [-0.516, 1.100, -0.156], [-0.516, 0.960, -0.152], [-0.518, 0.800, -0.148], [-0.518, 0.620, -0.144], [-0.516, 0.420, -0.138], [-0.512, 0.240, -0.130], [-0.506, 0.110, -0.120]] }
      ];
      thick.forEach(function (b) { K.tube(h3, b.pts, b.r, b.mat, { segLen: 0.06, radial: 10, part: 'cb' }); });
      // white cable ties + P-clips along the tier-3 left wall / lower frame rail
      [1.630, 1.455, 1.285, 1.115, 0.940, 0.760, 0.580, 0.400, 0.240].forEach(function (y) {
        K.pbox(h3, 0.028, 0.008, 0.050, M.whiteCable, -0.512, y, -0.178, { r: 0.003, b: 0.0015, part: 'cb' });
      });
      [1.380, 1.180, 0.910, 0.570, 0.230].forEach(function (y) {
        K.pbox(h3, 0.018, 0.028, 0.048, M.steelDark, -0.494, y, -0.178, { r: 0.004, b: 0.002, part: 'cb' });
        K.bolt(h3, -0.486, y, -0.178, 0.0052, { axis: 'x', part: 'cb' });
      });
    })();

    /* ---- v30: tier-3 left side gauge slot window + micro-perforated panel (920817) ---- */
    buildLeftT3Side(t3, lod);
    /* ---- v31: tier-3 right side dark viewing window + bolted stainless side panel (920819) ---- */
    buildRightT3Side(t3, lod);

    /* ============================================================
       RIGHT LIFT PILLAR  (unchanged from v22 — 2-row slotted rail,
       tier-2 side drive box, lower control boxes)
       ============================================================ */
    /* ============================================================
       v31 RIGHT LIFT RAIL — slim brushed-steel backplate + polished
       square mast + central 2-row guide-rail grooves (920819).
       Backplate outer face at x 0.720, mast 0.722..0.792 (<= 0.800).
       ============================================================ */
    const RX = 0.645;
    // slim brushed-steel backplate running full height behind the rail (z -0.22..0.12,
    // stops short of the front so the tier-2/3 right-side details & viewing window show)
    K.pbox(rail, 0.016, 2.180, 0.240, M.brushSteel, 0.712, 1.800, -0.100, { r: 0.006, b: 0.003, part: 'liftRail' });
    // slim channel web joining the backplate to the front lift column
    K.pbox(rail, 0.070, 2.120, 0.110, M.brushAlu, RX, 1.800, 0.070, { r: 0.006, b: 0.003, part: 'liftRail' });
    // v31b: narrow brushed aluminium front lift column (carries the 2-row guide grooves) —
    // the v31 wide front plate occluded the tower right side, so it is slimmed to 0.112 m.
    K.pbox(rail, 0.112, 2.120, 0.100, M.brushAlu, RX, 1.800, 0.170, { r: 0.010, b: 0.005, part: 'liftRail' });
    // polished square mast (linear guide column) standing on the backplate outer side
    K.pbox(rail, 0.070, 2.460, 0.070, M.polishSteel, 0.762, 1.830, -0.165, { r: 0.010, b: 0.006, part: 'liftRail' });
    K.pbox(rail, 0.070, 0.024, 0.070, M.steelDark, 0.762, 3.071, -0.165, { r: 0.006, b: 0.003, part: 'liftRail' });
    // finished slim top cap housing + trim plate + bolts
    K.pbox(rail, 0.170, 0.034, 0.250, M.brushSteel, RX, 2.860, 0.095, { r: 0.010, b: 0.005, part: 'liftRail' });
    K.pbox(rail, 0.150, 0.050, 0.220, M.lightSteel, RX, 2.902, 0.095, { r: 0.014, b: 0.006, part: 'liftRail' });
    K.pbox(rail, 0.160, 0.010, 0.232, M.alu, RX, 2.932, 0.095, { r: 0.004, b: 0.002, part: 'liftRail' });
    [-0.050, 0.050].forEach(function (dx) {
      [0.045, 0.145].forEach(function (dz) { K.bolt(rail, RX + dx, 2.938, dz, 0.0056, { axis: 'y', part: 'liftRail' }); });
    });
    // side bracket arm tying the lift rail to the upper cross beam
    K.pbox(rail, 0.024, 0.100, 0.120, M.alu, 0.556, 2.465, -0.060, { r: 0.006, b: 0.003, part: 'liftRail' });
    K.bolt(rail, 0.568, 2.465, -0.060, 0.0064, { axis: 'x', part: 'liftRail' });
    // 2-row dark vertical guide rail grooves + bright steel strips on the front column
    [-0.026, 0.026].forEach(function (dx) {
      K.pbox(rail, 0.018, 1.860, 0.010, M.deep, RX + dx, 1.770, 0.2222, { r: 0.003, b: 0.002, part: 'liftRail', cast: false });
      K.b(rail, 0.006, 1.880, 0.008, M.steel, RX + dx - 0.0155, 1.770, 0.2245, { cast: false, part: 'liftRail' });
      K.b(rail, 0.006, 1.880, 0.008, M.steel, RX + dx + 0.0155, 1.770, 0.2245, { cast: false, part: 'liftRail' });
    });
    if (!lod) {
      // front column edge bolts + backplate bolts (920819)
      [2.020, 2.180, 2.340, 2.500, 2.660, 2.800].forEach(function (y) {
        K.bolt(rail, RX - 0.046, y, 0.2212, 0.0056, { part: 'liftRail' });
        K.bolt(rail, RX + 0.046, y, 0.2212, 0.0056, { part: 'liftRail' });
      });
      [2.150, 2.400, 2.650, 2.800].forEach(function (y) {
        K.bolt(rail, 0.7206, y, -0.170, 0.0062, { axis: 'x', part: 'liftRail' });
        K.bolt(rail, 0.7206, y, -0.040, 0.0062, { axis: 'x', part: 'liftRail' });
      });
    }
    // brushed-steel lift drive / control box (tier-2 side box) + polished roller + top knob
    // (v31: box slimmed and grey steel; outer plate + bright vertical roller as in 920819)
    const RBX = 0.635;
    K.pbox(rail, 0.250, 0.400, 0.230, M.lightSteel, RBX, 1.760, 0.330, { r: 0.026, b: 0.012, part: 'liftRail' });
    K.pbox(rail, 0.016, 0.360, 0.190, M.greyMetal, 0.766, 1.760, 0.330, { r: 0.006, b: 0.003, part: 'liftRail' });
    K.cyl(rail, 0.022, 0.022, 0.300, M.polishSteel, 0.772, 1.790, 0.262, { seg: 20, part: 'liftRail' });
    K.cyl(rail, 0.024, 0.024, 0.016, M.steelDark, 0.772, 1.948, 0.262, { seg: 20, part: 'liftRail' });
    K.cyl(rail, 0.024, 0.024, 0.016, M.steelDark, 0.772, 1.632, 0.262, { seg: 20, part: 'liftRail' });
    K.pbox(rail, 0.104, 0.080, 0.104, M.lightSteel, RBX + 0.045, 1.985, 0.365, { r: 0.018, b: 0.006, part: 'liftRail' });
    K.decal(rail, K.tex('labelStrip'), 0.085, 0.022, RBX, 1.602, 0.4465, { part: 'liftRail' });
    [[RBX - 0.095, 1.912], [RBX + 0.095, 1.912], [RBX - 0.095, 1.606], [RBX + 0.095, 1.606]].forEach(function (b) {
      K.bolt(rail, b[0], b[1], 0.4465, 0.0072, { part: 'liftRail' });
    });
    // hose gland fittings on the top of the drive box (hose bundle lands here)
    [[0.600, 0.410, 0.018], [0.634, 0.392, 0.014], [0.570, 0.398, 0.013]].forEach(function (gl) {
      K.cyl(rail, gl[2], gl[2], 0.036, M.steelDark, gl[0], 1.978, gl[1], { seg: 14, part: 'liftRail' });
      K.torus(rail, gl[2] + 0.002, 0.0035, M.brass, gl[0], 1.996, gl[1], { rx: Math.PI / 2, seg: 16, tub: 6, part: 'liftRail' });
    });
    // ribbed steel block under the drive box
    K.pbox(rail, 0.170, 0.105, 0.130, M.lightSteel, RBX, 1.475, 0.325, { r: 0.018, b: 0.007, part: 'liftRail' });
    [-0.050, -0.018, 0.014, 0.046].forEach(function (dx) {
      K.pbox(rail, 0.014, 0.082, 0.012, M.greyPanel, RBX + dx, 1.475, 0.393, { r: 0.003, b: 0.002, cast: false, part: 'liftRail' });
    });
    // small white square connector block below + thin white cable loop
    K.pbox(rail, 0.070, 0.070, 0.055, M.whiteCable, RBX - 0.062, 1.335, 0.300, { r: 0.012, b: 0.006, part: 'liftRail' });
    K.bolt(rail, RBX - 0.062, 1.335, 0.329, 0.006, { part: 'liftRail' });
    K.tube(rail, [[RBX - 0.062, 1.300, 0.310], [RBX - 0.078, 1.200, 0.312], [RBX - 0.020, 1.140, 0.318],
      [RBX + 0.055, 1.180, 0.318], [RBX + 0.078, 1.300, 0.312], [RBX + 0.072, 1.420, 0.302]], 0.010, M.whiteCable,
      { segLen: 0.06, radial: 8, part: 'liftRail' });
    // grey conduit along the right edge with clamps
    K.cyl(rail, 0.013, 0.013, 1.300, M.greyPanel, RX + 0.085, 2.160, 0.240, { seg: 10, part: 'liftRail' });
    [2.080, 2.780].forEach(function (y) {
      K.pbox(rail, 0.045, 0.026, 0.030, M.greyPanel, RX + 0.085, y, 0.240, { r: 0.006, b: 0.004, cast: false, part: 'liftRail' });
    });

    /* ---- v24 right side box underside (kiyo-cb-clean-tier2-crop.png right edge):
       ribbed cylindrical cable guard + rounded clip bracket, two thick black
       cables descending to the lower lift column, and a U-loop grey signal wire ---- */
    (function () {
      const GXc = 0.630, GY = 1.520, GZ = 0.432;
      // mounting neck under the drive box
      K.pbox(rail, 0.150, 0.030, 0.080, M.lightSteel, GXc, 1.548, GZ, { r: 0.008, b: 0.004, part: 'liftRail' });
      // horizontal ribbed cylindrical cable guard (axis X)
      K.cyl(rail, 0.043, 0.043, 0.140, M.lightSteel, GXc, GY, GZ, { rz: Math.PI / 2, seg: 22, part: 'liftRail' });
      for (let i = 0; i < 7; i++) {
        K.torus(rail, 0.0445, 0.0055, M.lightSteel, GXc - 0.056 + i * 0.0187, GY, GZ, { ry: Math.PI / 2, seg: 20, tub: 6, part: 'liftRail' });
      }
      K.cyl(rail, 0.046, 0.046, 0.010, M.steelDark, GXc + 0.072, GY, GZ, { rz: Math.PI / 2, seg: 22, part: 'liftRail' });
      // rounded-rect clip bracket left of the guard + clip tab
      K.pbox(rail, 0.076, 0.056, 0.040, M.lightSteel, 0.545, GY + 0.004, GZ + 0.002, { r: 0.012, b: 0.006, part: 'liftRail' });
      K.b(rail, 0.050, 0.010, 0.004, M.seam, 0.545, GY + 0.018, GZ + 0.023, { cast: false, part: 'liftRail' });
      K.pbox(rail, 0.018, 0.034, 0.022, M.steelDark, 0.545, GY - 0.036, GZ + 0.006, { r: 0.004, b: 0.002, part: 'liftRail' });
      // two black cables descending to the lower lift column (slimmer than v30)
      const c1 = [[0.630, 1.500, 0.430], [0.638, 1.452, 0.382], [0.650, 1.370, 0.325], [0.656, 1.220, 0.300], [0.658, 1.060, 0.294], [0.656, 0.940, 0.310], [0.648, 0.880, 0.345]];
      K.tube(rail, c1, 0.015, M.cableBlack, { segLen: 0.06, radial: 12, part: 'liftRail' });
      const c2 = [[0.682, 1.500, 0.426], [0.690, 1.448, 0.376], [0.698, 1.350, 0.318], [0.700, 1.200, 0.286], [0.698, 1.040, 0.282], [0.692, 0.940, 0.300], [0.680, 0.882, 0.336]];
      K.tube(rail, c2, 0.011, M.cableBlack, { segLen: 0.06, radial: 10, part: 'liftRail' });
      [[1.300, 0.682, 0.282], [1.140, 0.684, 0.270], [0.980, 0.686, 0.266]].forEach(function (cl) {
        K.pbox(rail, 0.070, 0.022, 0.022, M.steelDark, cl[1], cl[0], cl[2], { r: 0.005, b: 0.002, part: 'liftRail' });
        K.bolt(rail, cl[1], cl[0], cl[2] + 0.0125, 0.0050, { part: 'liftRail' });
        K.torus(rail, 0.0185, 0.0040, M.steelDark, 0.656, cl[0], 0.293, { rx: Math.PI / 2, seg: 18, tub: 6, part: 'liftRail' });
      });
      // U-loop thin grey signal cable hanging below the guard
      const uLoop = [[0.540, 1.498, 0.448], [0.529, 1.430, 0.458], [0.531, 1.310, 0.462], [0.562, 1.200, 0.462],
        [0.625, 1.152, 0.460], [0.690, 1.192, 0.458], [0.730, 1.300, 0.452], [0.742, 1.420, 0.443], [0.734, 1.500, 0.432]];
      K.tube(rail, uLoop, 0.0075, M.greyPanel, { segLen: 0.05, radial: 8, part: 'liftRail' });
      K.cyl(rail, 0.011, 0.011, 0.022, M.whiteCable, 0.538, 1.505, 0.449, { seg: 12, part: 'liftRail' });
    })();

    // lower lift column (v31: off-white AC enclosure with side perforations, warning labels, steel frame)
    const lc = new THREE.Group(); rail.add(lc); lc.name = 'LowerLiftColumn';
    const LCX = 0.585;
    // upper box y 0.46..0.92 with dense vertical slit grille (front) + perforated side
    K.pbox(lc, 0.260, 0.460, 0.400, paint, LCX, 0.690, 0.310, { r: 0.022, b: 0.012, part: 'liftRail' });
    K.pbox(lc, 0.280, 0.028, 0.420, M.brushSteel, LCX, 0.935, 0.310, { r: 0.010, b: 0.005, part: 'liftRail' });
    const lv = new THREE.Mesh(new THREE.PlaneGeometry(0.210, 0.405), K.perfMat('ventDense', 1, 1));
    lv.position.set(LCX, 0.700, 0.5118); lv.userData.part = 'liftRail'; lc.add(lv);
    const lvs = new THREE.Mesh(new THREE.PlaneGeometry(0.360, 0.400), K.perfMat('perfWhite', 3.2, 4.2, 'perfBump'));
    lvs.rotation.y = Math.PI / 2; lvs.position.set(LCX + 0.1312, 0.690, 0.310); lvs.userData.part = 'liftRail'; lc.add(lvs);
    K.bolt(lc, LCX - 0.105, 0.900, 0.512, 0.0068, { part: 'liftRail' });
    K.bolt(lc, LCX + 0.105, 0.900, 0.512, 0.0068, { part: 'liftRail' });
    if (!lod) {
      K.decal(lc, K.tex('warnSmallC'), 0.110, 0.036, LCX + 0.1318, 0.856, 0.310, { ry: Math.PI / 2, part: 'liftRail' });
      K.decal(lc, K.tex('dangerLabelB'), 0.110, 0.050, LCX + 0.1318, 0.810, 0.310, { ry: Math.PI / 2, part: 'liftRail' });
      [[0.880, 0.135], [0.880, 0.485], [0.500, 0.135], [0.500, 0.485]].forEach(function (b) {
        K.bolt(lc, LCX + 0.132, b[0], b[1], 0.0060, { axis: 'x', part: 'liftRail' });
      });
    }
    // lower box y 0.08..0.46 with LIFT CONTROL gauge block (front) + perforated side
    K.pbox(lc, 0.230, 0.380, 0.360, paint, LCX, 0.270, 0.300, { r: 0.020, b: 0.010, part: 'liftRail' });
    K.decal(lc, K.tex('gaugeBlock'), 0.190, 0.240, LCX, 0.292, 0.4818, { part: 'liftRail' });
    K.mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.007, 12).rotateX(Math.PI / 2), M.ledRed, LCX + 0.070, 0.400, 0.485, { parent: lc, cast: false, part: 'liftRail' });
    if (!lod) {
      const lvl = new THREE.Mesh(new THREE.PlaneGeometry(0.300, 0.300), K.perfMat('perfWhite', 2.7, 3.2, 'perfBump'));
      lvl.rotation.y = Math.PI / 2; lvl.position.set(LCX + 0.1162, 0.270, 0.300); lvl.userData.part = 'liftRail'; lc.add(lvl);
      [[0.420, 0.145], [0.420, 0.455], [0.120, 0.145], [0.120, 0.455]].forEach(function (b) {
        K.bolt(lc, LCX + 0.117, b[0], b[1], 0.0058, { axis: 'x', part: 'liftRail' });
      });
    }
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

    /* ---- v30: right lift rail / AC enclosure side detail (920819) ---- */
    buildRightInterlockPcb(rail, lod);
    buildRightAccumulator(rail, lod);
    buildRightCarriage(rail, lod);
    buildRightAcTop(lc, lod);
    buildRightHarness(low, lod);

    /* ============================================================
       LOWER OPEN FRAME (y 0 .. 0.95)
       ============================================================ */
    K.b(low, 0.96, 0.05, 0.96, M.dark, 0, 0.025, -0.02);
    // v31: rear chassis wall is brushed stainless (was a near-black slab)
    K.b(low, 0.94, 0.86, 0.020, M.brushAlu, 0, 0.48, -0.50);
    if (!lod) {
      K.b(low, 0.94, 0.012, 0.006, M.steelDark, 0, 0.72, -0.489, { cast: false, part: 'cb' });
      K.b(low, 0.94, 0.012, 0.006, M.steelDark, 0, 0.36, -0.489, { cast: false, part: 'cb' });
    }
    K.pbox(low, 0.96, 0.06, 0.96, M.brushAlu, 0, STACK_BOT - 0.01, -0.02, { r: 0.015, b: 0.010 });
    // side frame rails (v31 brushed steel)
    K.pbox(low, 0.026, 0.86, 0.94, M.lightSteel, 0.468, 0.48, -0.02, { r: 0.008, b: 0.004, part: 'cb' });
    K.pbox(low, 0.026, 0.86, 0.90, M.lightSteel, -0.492, 0.48, -0.02, { r: 0.008, b: 0.004, part: 'cb' });
    /* v31b — white base frame rails + corner casters (920817: the Cb frame sits on a
       white caster base, not floating above the floor) */
    (function () {
      K.pbox(low, 0.110, 0.050, 0.980, paint, -0.445, 0.095, 0.020, { r: 0.010, b: 0.005, part: 'cb' });
      K.pbox(low, 0.110, 0.050, 0.340, paint, 0.445, 0.095, -0.280, { r: 0.010, b: 0.005, part: 'cb' });
      K.pbox(low, 0.900, 0.050, 0.100, paint, -0.010, 0.095, 0.480, { r: 0.010, b: 0.005, part: 'cb' });
      K.pbox(low, 0.900, 0.050, 0.100, paint, 0.000, 0.095, -0.450, { r: 0.010, b: 0.005, part: 'cb' });
      [[-0.450, 0.490], [0.400, 0.490], [-0.450, -0.460], [0.420, -0.460]].forEach(function (c) {
        K.pbox(low, 0.062, 0.010, 0.062, M.steelDark, c[0], 0.065, c[1], { r: 0.004, b: 0.002, part: 'cb' });
        K.pbox(low, 0.040, 0.026, 0.040, M.steel, c[0], 0.048, c[1], { r: 0.004, b: 0.002, part: 'cb' });
        K.cyl(low, 0.036, 0.036, 0.026, M.dark, c[0], 0.036, c[1] + 0.010, { rz: Math.PI / 2, seg: 16, part: 'cb' });
      });
    })();
    /* v31 right-lower structure (920819) : perforated off-white service panel +
       steel frame posts + small AC/junction box on the lower right side, so the
       right view never reads as a black box. */
    if (!lod) {
      const rp = new THREE.Mesh(new THREE.PlaneGeometry(0.520, 0.560), K.perfMat('perfWhite', 4.6, 5.0, 'perfBump'));
      rp.rotation.y = Math.PI / 2; rp.position.set(0.4822, 0.360, -0.160); rp.userData.part = 'cb'; low.add(rp);
      // steel frame posts + rails behind the panel
      K.pbox(low, 0.020, 0.860, 0.030, M.steel, 0.470, 0.480, -0.415, { r: 0.004, b: 0.002, part: 'cb' });
      K.pbox(low, 0.020, 0.860, 0.030, M.steel, 0.470, 0.480, 0.090, { r: 0.004, b: 0.002, part: 'cb' });
      K.pbox(low, 0.020, 0.034, 0.530, M.steel, 0.470, 0.640, -0.160, { r: 0.004, b: 0.002, part: 'cb' });
      K.pbox(low, 0.020, 0.034, 0.530, M.steel, 0.470, 0.080, -0.160, { r: 0.004, b: 0.002, part: 'cb' });
      // small off-white AC / junction box with warning label + bolts
      K.pbox(low, 0.060, 0.150, 0.110, M.lightSteel, 0.490, 0.470, -0.070, { r: 0.008, b: 0.003, part: 'cb' });
      K.decal(low, K.tex('warnSmallC'), 0.086, 0.028, 0.5208, 0.520, -0.070, { ry: Math.PI / 2, part: 'cb' });
      K.bolt(low, 0.521, 0.560, -0.100, 0.0056, { axis: 'x', part: 'cb' });
      K.bolt(low, 0.521, 0.560, -0.040, 0.0056, { axis: 'x', part: 'cb' });
      K.bolt(low, 0.521, 0.390, -0.100, 0.0056, { axis: 'x', part: 'cb' });
      K.bolt(low, 0.521, 0.390, -0.040, 0.0056, { axis: 'x', part: 'cb' });
      [[0.300, -0.360], [0.300, -0.150], [0.300, 0.060], [0.560, -0.360], [0.560, 0.060]].forEach(function (p) {
        K.bolt(low, 0.4824, p[0], p[1], 0.0060, { axis: 'x', part: 'cb' });
      });
    }

    /* ---- v31 slim lower-left perforated enclosure (920817) ----
       3단 아래~바닥까지 이어지는 슬림한 미세 타공 수직 인클로저.
       v30의 뚱뚱한 사각 냉장고형 박스(PW 0.196 · PD 0.452)를 폭 0.150 · 깊이 0.270으로
       대폭 줄이고 전면·왼쪽 옆면만 차지하도록 앞-왼쪽 모서리로 옮겨, 그 뒤와 오른쪽으로
       하부 오픈 프레임·TMP·포라인·배선이 드러나게 한다. */
    const ped = new THREE.Group(); low.add(ped); ped.name = 'LowerLeftPedestal';
    const PX = -0.418, PZC = 0.300, PW = 0.165, PD = 0.300, PH = 0.856;
    K.pbox(ped, PW, PH, PD, paint, PX, 0.490, PZC, { r: 0.014, b: 0.007, part: 'cb' });
    K.pbox(ped, PW + 0.016, 0.022, PD + 0.016, paint, PX, 0.928, PZC, { r: 0.008, b: 0.004, part: 'cb' });
    const PXF = PX - PW / 2;          // -0.495 outer left face
    const PZF = PZC + PD / 2;         //  0.445 front face
    // ---- front (+Z) face: micro-perforated panel + vertical gauge slot + scale ticks
    const perfF = new THREE.Mesh(new THREE.PlaneGeometry(0.070, 0.560), K.perfMat('perfWhite', 0.8, 6.4, 'perfBump'));
    perfF.position.set(PX - 0.024, 0.505, PZF + 0.0012); perfF.userData.part = 'cb'; ped.add(perfF);
    K.b(ped, 0.078, 0.003, 0.003, M.steelDark, PX - 0.024, 0.787, PZF + 0.0018, { cast: false, part: 'cb' });
    K.b(ped, 0.078, 0.003, 0.003, M.steelDark, PX - 0.024, 0.223, PZF + 0.0018, { cast: false, part: 'cb' });
    K.b(ped, 0.003, 0.568, 0.003, M.steelDark, PX - 0.061, 0.505, PZF + 0.0018, { cast: false, part: 'cb' });
    K.b(ped, 0.003, 0.568, 0.003, M.steelDark, PX + 0.013, 0.505, PZF + 0.0018, { cast: false, part: 'cb' });
    // vertical gauge slot (front face, near right edge) + rim + ticks + sliding pointer
    K.b(ped, 0.015, 0.470, 0.008, M.deep, PX + 0.048, 0.505, PZF + 0.0035, { cast: false, part: 'cb' });
    K.b(ped, 0.005, 0.482, 0.006, M.seam, PX + 0.0385, 0.505, PZF + 0.0030, { cast: false, part: 'cb' });
    K.b(ped, 0.005, 0.482, 0.006, M.seam, PX + 0.0575, 0.505, PZF + 0.0030, { cast: false, part: 'cb' });
    if (!lod) {
      for (let i = 0; i < 13; i++) {
        const ty = 0.295 + i * 0.035;
        K.b(ped, i % 4 === 0 ? 0.012 : 0.007, 0.0020, 0.0025, M.whiteGloss, PX + 0.026, ty, PZF + 0.0040, { cast: false, part: 'cb' });
      }
      K.b(ped, 0.008, 0.010, 0.004, M.yellow, PX + 0.048, 0.510, PZF + 0.0090, { cast: false, part: 'cb' });
    }
    // top warning labels on the front (DANGER 경고판 유지)
    K.decal(ped, K.tex('dangerLabelB'), 0.098, 0.045, PX - 0.020, 0.856, PZF + 0.0032, { part: 'cb' });
    K.decal(ped, K.tex('warnSmallC'), 0.090, 0.030, PX - 0.020, 0.818, PZF + 0.0032, { part: 'cb' });
    if (!lod) [[PX - 0.060, 0.885], [PX + 0.060, 0.885], [PX - 0.060, 0.112], [PX + 0.060, 0.112], [PX - 0.060, 0.500], [PX + 0.060, 0.500]].forEach(function (b) {
      K.bolt(ped, b[0], b[1], PZF + 0.002, 0.0060, { part: 'cb' });
    });
    // ---- left (-X) side face: micro-perforated panel + vertical gauge slot + scale
    const perfS = new THREE.Mesh(new THREE.PlaneGeometry(0.165, 0.560), K.perfMat('perfWhite', 1.9, 6.4, 'perfBump'));
    perfS.rotation.y = -Math.PI / 2; perfS.position.set(PXF - 0.0012, 0.505, PZC - 0.036); perfS.userData.part = 'cb'; ped.add(perfS);
    K.b(ped, 0.003, 0.003, 0.172, M.steelDark, PXF - 0.0018, 0.787, PZC - 0.036, { cast: false, part: 'cb' });
    K.b(ped, 0.003, 0.003, 0.172, M.steelDark, PXF - 0.0018, 0.223, PZC - 0.036, { cast: false, part: 'cb' });
    K.b(ped, 0.003, 0.568, 0.003, M.steelDark, PXF - 0.0018, 0.505, PZC - 0.120, { cast: false, part: 'cb' });
    K.b(ped, 0.003, 0.568, 0.003, M.steelDark, PXF - 0.0018, 0.505, PZC + 0.048, { cast: false, part: 'cb' });
    K.b(ped, 0.008, 0.450, 0.015, M.deep, PXF - 0.0035, 0.505, PZC + 0.085, { cast: false, part: 'cb' });
    K.b(ped, 0.006, 0.462, 0.004, M.seam, PXF - 0.0030, 0.505, PZC + 0.0745, { cast: false, part: 'cb' });
    K.b(ped, 0.006, 0.462, 0.004, M.seam, PXF - 0.0030, 0.505, PZC + 0.0955, { cast: false, part: 'cb' });
    if (!lod) {
      for (let i = 0; i < 12; i++) {
        const ty = 0.298 + i * 0.037;
        K.b(ped, 0.0025, 0.0020, i % 4 === 0 ? 0.012 : 0.007, M.whiteGloss, PXF - 0.0040, ty, PZC + 0.106, { cast: false, part: 'cb' });
      }
      K.b(ped, 0.004, 0.010, 0.009, M.yellow, PXF - 0.0090, 0.510, PZC + 0.085, { cast: false, part: 'cb' });
      // side face notes on the upper strip
      K.decal(ped, K.tex('whiteNote'), 0.048, 0.040, PXF - 0.0022, 0.856, PZC - 0.060, { ry: -Math.PI / 2, part: 'cb' });
      K.decal(ped, K.tex('labelStrip'), 0.024, 0.062, PXF - 0.0022, 0.500, PZC - 0.106, { ry: -Math.PI / 2, part: 'cb' });
      [[0.112, PZC - 0.105], [0.112, PZC + 0.105], [0.885, PZC - 0.105], [0.885, PZC + 0.105], [0.500, PZC - 0.105], [0.500, PZC + 0.105]].forEach(function (b) {
        K.bolt(ped, PXF - 0.002, b[0], b[1], 0.0060, { axis: 'x', part: 'cb' });
      });
    }
    // top cap ports (teal / white caps + black knob) + rear connector bracket
    K.cyl(ped, 0.020, 0.020, 0.016, M.teal, PX - 0.036, 0.948, PZC - 0.010, { seg: 20, part: 'cb' });
    K.torus(ped, 0.0205, 0.0030, M.steelDark, PX - 0.036, 0.956, PZC - 0.010, { rx: Math.PI / 2, seg: 20, tub: 5, part: 'cb' });
    K.cyl(ped, 0.022, 0.022, 0.018, M.whiteCable, PX + 0.012, 0.949, PZC + 0.030, { seg: 20, part: 'cb' });
    K.torus(ped, 0.0225, 0.0030, M.steelDark, PX + 0.012, 0.958, PZC + 0.030, { rx: Math.PI / 2, seg: 20, tub: 5, part: 'cb' });
    K.cyl(ped, 0.012, 0.012, 0.020, M.black, PX - 0.010, 0.950, PZC - 0.080, { seg: 14, part: 'cb' });
    if (!lod) {
      K.pbox(ped, 0.060, 0.040, 0.050, M.greyPanel, PX - 0.012, 0.968, PZC - 0.098, { r: 0.008, b: 0.003, part: 'cb' });
      K.cyl(ped, 0.009, 0.009, 0.020, M.steelDark, PX - 0.034, 0.970, PZC - 0.076, { rx: Math.PI / 2, seg: 10, part: 'cb' });
      K.cyl(ped, 0.009, 0.009, 0.020, M.steelDark, PX + 0.010, 0.970, PZC - 0.076, { rx: Math.PI / 2, seg: 10, part: 'cb' });
    }
    // brown floor mount
    K.pbox(ped, 0.185, 0.036, 0.320, M.brownMount, PX, 0.018, PZC, { r: 0.010, b: 0.005, part: 'cb' });

    /* ---- v30: left lower rear conduit, heavy cable bundle, connectors, green ground wire (920817) ---- */
    buildLeftLowerExtras(low, lod);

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

    /* ---- v31 slim insulated process line behind the lower-left enclosure ----
       (v30의 굵은 회색 주름관 R=0.076 제거: 실물 920817처럼 슬림하고 매끄러운 어두운
       단열 덕트가 슬림 인클로저 뒤→TMP 입구로 조용히 내려간다) */
    const pipePts = [[-0.302, 0.930, 0.095], [-0.296, 0.800, 0.108], [-0.282, 0.660, 0.118], [-0.262, 0.540, 0.122],
      [-0.232, 0.440, 0.112], [-0.190, 0.385, 0.090], [-0.130, 0.352, 0.055], [-0.085, 0.340, 0.030]];
    K.tube(core, pipePts, 0.040, M.greySleeve, { segLen: 0.045, radial: 14, part: 'pipe' });
    ringsAt(core, pipePts, 0.0415, 0.0040, M.steel, [0.18, 0.52, 0.84], { part: 'pipe', seg: 18 });
    // secondary thinner insulated line behind
    const pipe2 = [[-0.440, 0.900, 0.020], [-0.420, 0.700, 0.060], [-0.380, 0.450, 0.070], [-0.345, 0.210, 0.040]];
    K.tube(core, pipe2, 0.018, M.greySleeve, { segLen: 0.05, radial: 10, part: 'pipe' });
    ringsAt(core, pipe2, 0.0190, 0.0030, M.steel, [0.25, 0.75], { part: 'pipe', seg: 14 });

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
       v26 GEN — wheeled mobile-cart cover + AE Apex 1513 (LVBP) /
       AE Paramount 3013 (HVBP) rebuilt from the real AE rear-panel
       photo (ae-kiyo-bias-gen-real.jpg), the Paramount 3013 shots
       and the field photo 1000012863 / approved 2D GEN cover:
         · thin sheet-metal (12 mm) folded cover floating on four
           industrial swivel casters (steel bracket + swivel yoke +
           dark urethane wheels) instead of the old flush floor tray
         · L-folded front cover, two silver U handles (left wall +
           front-right), front centre vertical rib + slot, open-top
           trough, right side deep 3-step staircase open wall with
           two V-notches at the front post
         · LVBP: charcoal 3U Apex 1513, connector panel: red Apex 1513
           logo, 3-pole breaker, 208 V 4-pin input (+ latch), 2 water
           fittings, N-type RF out, User 25-pin D-Sub, CEX In/Out,
           6 status LEDs + Host 9-pin D-Sub
         · HVBP: dark Paramount 3013 body + bright silver louvre
           front panel (7 rows), Paramount 3013 badge, 6 LEDs + 9-pin
           D-Sub; top connector deck: 4-pin AC inlet, 2 water fittings,
           N-type RF out, 25-pin D-Sub, CEX coax, red DIP switch
         · clean leads: thick black RF coax, 2 water IN/OUT hoses,
           208 V + control harness routed around the right side into
           the open lower frame (old grey hose pile removed)
       ============================================================ */
    const genRoot = new THREE.Group(); genRoot.name = 'GEN'; g.add(genRoot); out.genRoot = genRoot;
    if (!M.hvBody) M.hvBody = new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: 0.62, metalness: 0.28, envMapIntensity: 0.65 });
    if (!M.charcoalLv) M.charcoalLv = new THREE.MeshStandardMaterial({ color: 0x33373c, roughness: 0.52, metalness: 0.38, envMapIntensity: 0.75 });
    if (!M.panelSilver) M.panelSilver = new THREE.MeshStandardMaterial({ color: 0xb7bcc0, roughness: 0.5, metalness: 0.45, envMapIntensity: 0.9 });
    if (!M.urethane) M.urethane = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.88, metalness: 0.05, envMapIntensity: 0.35 });

    // v27: every Kiyo generation gets its own GEN build. Kiyo E keeps the v26
    // wheeled 3-step cart below; the other five come from gen.js (KiyoGen).
    const GEN_KIND = V.genKind || 'wheeled';
    if (GEN_KIND === 'wheeled') {

    const GX0 = -0.680, GX1 = 0.000, GZ0 = 0.540, GZ1 = 1.320;   // cart plan
    const DECK_T = 0.018, DECK_Y = 0.100;                        // deck 0.091..0.109
    const DECK_TOP = DECK_Y + DECK_T / 2;                        // 0.109
    const SHELL_Y0 = DECK_TOP, SHELL_Y1 = 0.566;                 // cover shell
    const SH = SHELL_Y1 - SHELL_Y0;                              // 0.457
    const SHC = (SHELL_Y0 + SHELL_Y1) / 2;
    const TH = 0.012;                                            // sheet metal 10~15 mm
    const CW = paint;

    /* ---- industrial swivel caster ---- */
    function addCaster(parent, cx, topY, cz, yaw, opts) {
      opts = opts || {};
      const part = opts.part || 'genCover';
      const simple = !!opts.simple;     // cluster LOD: wheel + bracket only
      const cg = new THREE.Group(); cg.name = 'Caster'; cg.position.set(cx, 0, cz); cg.rotation.y = yaw || 0; parent.add(cg);
      const R = 0.040, tr = 0.024;
      // top mounting plate (+ 4 bolts in Cb mode)
      K.pbox(cg, 0.088, 0.007, 0.088, M.steelDark, 0, topY - 0.0035, 0, { r: 0.006, b: 0.002, part: part });
      if (!simple) {
        [[-0.030, -0.030], [0.030, -0.030], [-0.030, 0.030], [0.030, 0.030]].forEach(function (b) {
          K.bolt(cg, b[0], topY - 0.0085, b[1], 0.0052, { axis: 'y', part: part });
        });
      }
      // swivel bearing race + collar
      K.cyl(cg, 0.034, 0.037, 0.020, M.steel, 0, topY - 0.017, 0, { seg: simple ? 14 : 20, part: part });
      if (!simple) K.torus(cg, 0.0355, 0.0042, M.steelDark, 0, topY - 0.0275, 0, { rx: Math.PI / 2, seg: 20, tub: 6, part: part });
      // fork bridge + cheeks (trailing offset)
      K.pbox(cg, 0.062, 0.012, 0.074, M.steel, 0, topY - 0.034, tr * 0.5, { r: 0.004, b: 0.002, part: part });
      [-0.0225, 0.0225].forEach(function (dx) {
        K.pbox(cg, 0.007, 0.054, 0.050, M.steelDark, dx, R + 0.004, tr, { r: 0.005, b: 0.002, part: part });
        if (!simple) K.bolt(cg, dx + (dx > 0 ? 0.0045 : -0.0045), R, tr, 0.0075, { axis: 'x', part: part, mat: M.steel });
      });
      // axle + dark urethane wheel (+ rounded shoulders + hub caps in Cb mode)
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

    /* ---- mobile cart deck (always visible, floats on the 4 casters) ---- */
    K.pbox(genRoot, (GX1 - GX0) - 0.008, DECK_T, (GZ1 - GZ0) - 0.008, CW, (GX0 + GX1) / 2, DECK_Y, (GZ0 + GZ1) / 2,
      { r: 0.008, b: 0.003, part: 'genCover', name: 'GenCartDeck' });
    K.b(genRoot, (GX1 - GX0) - 0.040, 0.006, (GZ1 - GZ0) - 0.040, M.seam, (GX0 + GX1) / 2, DECK_Y - DECK_T / 2 - 0.002, (GZ0 + GZ1) / 2, { cast: false, part: 'genCover' });
    if (!lod) [[GX0 + 0.040, GZ0 + 0.040], [GX1 - 0.040, GZ0 + 0.040], [GX0 + 0.040, GZ1 - 0.040], [GX1 - 0.040, GZ1 - 0.040]].forEach(function (p) {
      K.bolt(genRoot, p[0], DECK_TOP + 0.001, p[1], 0.0082, { axis: 'y', part: 'genCover' });
    });
    // 4 swivel casters (bottom of wheel = y 0 → the cart floats 9 cm off the floor)
    addCaster(genRoot, GX0 + 0.068, DECK_Y - DECK_T / 2, GZ1 - 0.080, 0.14, { brake: true, simple: lod });
    addCaster(genRoot, GX1 - 0.068, DECK_Y - DECK_T / 2, GZ1 - 0.080, -0.42, { brake: true, simple: lod });
    addCaster(genRoot, GX0 + 0.068, DECK_Y - DECK_T / 2, GZ0 + 0.080, 0.52, { simple: lod });
    addCaster(genRoot, GX1 - 0.068, DECK_Y - DECK_T / 2, GZ0 + 0.080, -0.20, { simple: lod });

    /* ============================================================
       LVBP — Advanced Energy Apex 1513 (Lam 660-032596-014)
       1.5 kW · 13.56 MHz · 208 V 3Ø — charcoal 3U rack generator
       ============================================================ */
    const lvbp = new THREE.Group(); lvbp.name = 'GEN_LVBP'; genRoot.add(lvbp); out.genLvbp = lvbp;
    const LVW = 0.520, LVH = 0.208, LVD = 0.568;
    const LVX = -0.355, LVY0 = DECK_TOP, LVY1 = LVY0 + LVH, LVZC = 0.600 + LVD / 2, LVFZ = 0.600 + LVD;   // front face z 1.168
    const lvFX = function (u) { return (LVX - LVW / 2) + u * LVW; };
    const lvFY = function (t) { return LVY1 - t * LVH; };
    // body + front panel plate
    K.pbox(lvbp, LVW, LVH, LVD, M.hvBody, LVX, LVY0 + LVH / 2, LVZC, { r: 0.012, b: 0.005, part: 'lvbp', name: 'LvbpBody' });
    K.pbox(lvbp, LVW, LVH, 0.012, M.charcoalLv, LVX, LVY0 + LVH / 2, LVFZ + 0.006, { r: 0.008, b: 0.004, part: 'lvbp' });
    const LVF = LVFZ + 0.012;   // 1.180 panel face
    K.decal(lvbp, K.tex('apexFace'), LVW - 0.008, LVH - 0.004, LVX, LVY0 + LVH / 2, LVF + 0.0008, { part: 'lvbp' });
    // side vent grilles
    [-1, 1].forEach(function (sd) {
      const pv = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.14), K.perfMat('genVent', 2, 1));
      pv.position.set(LVX + sd * (LVW / 2 + 0.0008), LVY0 + LVH / 2, LVZC); pv.rotation.y = sd > 0 ? Math.PI / 2 : -Math.PI / 2;
      pv.userData.part = 'lvbp'; lvbp.add(pv);
    });
    // top labels
    K.decal(lvbp, K.tex('warnSmallC'), 0.110, 0.040, lvFX(0.30), LVY1 + 0.0008, 0.67, { rx: -Math.PI / 2, part: 'lvbp' });
    K.decal(lvbp, K.tex('labelStrip'), 0.090, 0.024, lvFX(0.62), LVY1 + 0.0008, 0.67, { rx: -Math.PI / 2, part: 'lvbp' });
    K.decal(lvbp, K.tex('whiteNote'), 0.100, 0.060, lvFX(0.76), LVY1 + 0.0008, 0.86, { rx: -Math.PI / 2, part: 'lvbp' });
    // corner screws
    if (!lod) [[0.034, 0.075], [0.966, 0.075], [0.034, 0.925], [0.966, 0.925]].forEach(function (p) {
      K.cyl(lvbp, 0.0075, 0.0075, 0.005, M.black, lvFX(p[0]), lvFY(p[1]), LVF + 0.002, { rx: Math.PI / 2, seg: 14, part: 'lvbp' });
    });
    // 4-pin 208 V AC input connector + latch levers
    (function () {
      const cx = lvFX(0.154), cy = lvFY(0.44);
      K.pbox(lvbp, 0.072, 0.072, 0.018, M.steel, cx, cy, LVF + 0.010, { r: 0.006, b: 0.003, part: 'lvbp' });
      K.b(lvbp, 0.050, 0.050, 0.006, M.deep, cx, cy, LVF + 0.020, { cast: false, part: 'lvbp' });
      [[-0.013, -0.013], [0.013, -0.013], [-0.013, 0.013], [0.013, 0.013]].forEach(function (p) {
        K.cyl(lvbp, 0.0045, 0.0045, 0.016, M.brass, cx + p[0], cy + p[1], LVF + 0.024, { rx: Math.PI / 2, seg: 10, part: 'lvbp' });
      });
      if (!lod) {
        [-0.047, 0.047].forEach(function (dx) {
          K.pbox(lvbp, 0.010, 0.080, 0.014, M.steel, cx + dx, cy - 0.004, LVF + 0.008, { r: 0.003, b: 0.002, part: 'lvbp' });
        });
        K.pbox(lvbp, 0.066, 0.016, 0.014, M.steel, cx, cy - 0.060, LVF + 0.008, { r: 0.004, b: 0.002, part: 'lvbp' });
      }
    })();
    // 3-pole breaker levers (painted body in texture + real levers)
    [0.305, 0.388, 0.471].forEach(function (u) {
      K.pbox(lvbp, 0.028, 0.050, 0.024, M.black, lvFX(u), lvFY(0.312), LVF + 0.011, { r: 0.005, b: 0.003, part: 'lvbp', rx: 0.20 });
      K.pbox(lvbp, 0.032, 0.012, 0.012, M.charcoalLv, lvFX(u), lvFY(0.312) + 0.004, LVF + 0.024, { r: 0.003, b: 0.002, part: 'lvbp' });
    });
    // water-cooling fitting blocks ×2 (square block + round bore)
    [[0.112, 0.805], [0.868, 0.805]].forEach(function (p) {
      const cx = lvFX(p[0]), cy = lvFY(p[1]);
      K.pbox(lvbp, 0.048, 0.044, 0.032, M.steel, cx, cy, LVF + 0.018, { r: 0.006, b: 0.003, part: 'lvbp' });
      K.cyl(lvbp, 0.0135, 0.0135, 0.010, M.deep, cx, cy, LVF + 0.034, { rx: Math.PI / 2, seg: 16, part: 'lvbp' });
      K.torus(lvbp, 0.0135, 0.0032, M.alu, cx, cy, LVF + 0.0345, { seg: 18, tub: 6, part: 'lvbp' });
    });
    // User 25-pin D-Sub (vertical)
    (function () {
      const cx = lvFX(0.636), cy = lvFY(0.43);
      K.pbox(lvbp, 0.036, 0.080, 0.012, M.steel, cx, cy, LVF + 0.006, { r: 0.004, b: 0.002, part: 'lvbp' });
      K.pbox(lvbp, 0.026, 0.066, 0.006, M.deep, cx, cy, LVF + 0.013, { r: 0.003, b: 0.001, part: 'lvbp' });
      if (!lod) {
        [cy - 0.047, cy + 0.047].forEach(function (yy) {
          K.cyl(lvbp, 0.0042, 0.0042, 0.014, M.steel, cx, yy, LVF + 0.010, { rx: Math.PI / 2, seg: 10, part: 'lvbp' });
        });
        for (let i = 0; i < 13; i++) for (let j = 0; j < 2; j++) {
          K.b(lvbp, 0.0022, 0.0022, 0.002, M.brass, cx - 0.0055 + j * 0.011, cy - 0.033 + i * 0.0055, LVF + 0.0165, { cast: false, part: 'lvbp' });
        }
      }
    })();
    // CEX In / Out mini coax ×2
    [0.106, 0.224].forEach(function (t) {
      K.cyl(lvbp, 0.0075, 0.0075, 0.016, M.brass, lvFX(0.628), lvFY(t), LVF + 0.008, { rx: Math.PI / 2, seg: lod ? 10 : 14, part: 'lvbp' });
      if (!lod) K.cyl(lvbp, 0.0038, 0.0038, 0.006, M.deep, lvFX(0.628), lvFY(t), LVF + 0.017, { rx: Math.PI / 2, seg: 10, part: 'lvbp' });
    });
    // status LEDs ×6 (AC On lit, Interlock amber, rest off)
    ['ledGreen', 'ledOff', 'ledAmber', 'ledOff', 'ledOff', 'ledOff'].forEach(function (mn, i) {
      K.cyl(lvbp, 0.0062, 0.0062, 0.006, M[mn], lvFX(0.818), lvFY(0.095 + i * 0.060), LVF + 0.003, { rx: Math.PI / 2, seg: 14, part: 'lvbp' });
    });
    // Host 9-pin D-Sub (vertical)
    (function () {
      const cx = lvFX(0.870), cy = lvFY(0.550);
      K.pbox(lvbp, 0.028, 0.062, 0.012, M.steel, cx, cy, LVF + 0.006, { r: 0.004, b: 0.002, part: 'lvbp' });
      K.pbox(lvbp, 0.019, 0.050, 0.006, M.deep, cx, cy, LVF + 0.013, { r: 0.003, b: 0.001, part: 'lvbp' });
      if (!lod) [cy - 0.038, cy + 0.038].forEach(function (yy) {
        K.cyl(lvbp, 0.0036, 0.0036, 0.014, M.steel, cx, yy, LVF + 0.010, { rx: Math.PI / 2, seg: 10, part: 'lvbp' });
      });
    })();
    // RF output N-type connector (7/16 DIN) + 4-bolt flange
    (function () {
      const cx = lvFX(0.496), cy = lvFY(0.850);
      K.pbox(lvbp, 0.056, 0.056, 0.012, M.steel, cx, cy, LVF + 0.006, { r: 0.005, b: 0.003, part: 'lvbp' });
      if (!lod) [[-0.021, -0.021], [0.021, -0.021], [-0.021, 0.021], [0.021, 0.021]].forEach(function (p) {
        K.bolt(lvbp, cx + p[0], cy + p[1], LVF + 0.0125, 0.0045, { part: 'lvbp' });
      });
      K.cyl(lvbp, 0.020, 0.020, 0.040, M.nickel, cx, cy, LVF + 0.032, { rx: Math.PI / 2, seg: lod ? 14 : 22, part: 'lvbp' });
      K.torus(lvbp, 0.0165, 0.0042, M.steel, cx, cy, LVF + 0.052, { seg: lod ? 14 : 22, tub: lod ? 6 : 8, part: 'lvbp' });
      if (!lod) {
        K.cyl(lvbp, 0.0115, 0.0115, 0.006, M.ceramic, cx, cy, LVF + 0.050, { rx: Math.PI / 2, seg: 18, part: 'lvbp' });
        K.cyl(lvbp, 0.0040, 0.0040, 0.016, M.brass, cx, cy, LVF + 0.057, { rx: Math.PI / 2, seg: 12, part: 'lvbp' });
      }
    })();
    // ground stud
    K.pbox(lvbp, 0.024, 0.024, 0.005, M.steel, lvFX(0.660), lvFY(0.790), LVF + 0.003, { r: 0.003, b: 0.002, part: 'lvbp' });
    K.cyl(lvbp, 0.0050, 0.0050, 0.014, M.brass, lvFX(0.660), lvFY(0.790), LVF + 0.010, { rx: Math.PI / 2, seg: 12, part: 'lvbp' });
    /* ---- LVBP leads: RF coax, water IN/OUT hoses, 208 V + control harness ----
       (tidy: short drop to the front deck strip → right side channel → rise
        beside the generator → over the stepped wall into the lower frame;
        omitted in cluster LOD towers) */
    if (!lod) (function () {
      const T = [
        [-0.357, 0.141, 1.232], [-0.357, 0.130, 1.252], [-0.320, 0.125, 1.266], [-0.200, 0.125, 1.270],
        [-0.090, 0.128, 1.266], [-0.040, 0.140, 1.245], [-0.028, 0.230, 1.190], [-0.026, 0.380, 1.110],
        [-0.024, 0.530, 1.070], [-0.014, 0.548, 1.032], [0.010, 0.505, 0.975], [0.040, 0.462, 0.905],
        [0.052, 0.435, 0.800], [0.048, 0.410, 0.640], [0.034, 0.398, 0.480], [0.030, 0.420, 0.330], [0.028, 0.440, 0.245]
      ];
      function strand(stub, off, from) {
        const pts = stub.slice();
        for (let i = from; i < T.length; i++) { const p = T[i]; pts.push([p[0] + off[0], p[1] + off[1], p[2]]); }
        return pts;
      }
      // RF coax from the N-type output
      const rf = strand([], [0, 0], 0);
      K.tube(lvbp, rf, 0.0155, M.cableBlack, { segLen: 0.05, radial: 14, part: 'lvbp' });
      // water OUT (from left fitting; clear tube + teal band)
      const w1 = strand([[-0.557, 0.150, 1.214], [-0.557, 0.146, 1.246], [-0.506, 0.133, 1.258]], [0.024, 0.008], 2);
      K.tube(lvbp, w1, 0.0105, M.clearTube, { segLen: 0.05, radial: 12, part: 'lvbp' });
      ringsAt(lvbp, w1, 0.0112, 0.0030, M.teal, [0.14, 0.80], { part: 'lvbp', seg: 14 });
      // water IN (from right fitting; clear tube + red band)
      const w2 = strand([[-0.164, 0.150, 1.214], [-0.164, 0.145, 1.250], [-0.142, 0.131, 1.262]], [0.038, -0.006], 3);
      K.tube(lvbp, w2, 0.0105, M.clearTube, { segLen: 0.05, radial: 12, part: 'lvbp' });
      ringsAt(lvbp, w2, 0.0112, 0.0030, M.redCable, [0.14, 0.80], { part: 'lvbp', seg: 14 });
      // 208 V power harness from the 4-pin input
      const pw = strand([[-0.535, 0.165, 1.214], [-0.535, 0.152, 1.246], [-0.500, 0.140, 1.272]], [-0.024, 0.009], 2);
      K.tube(lvbp, pw, 0.0135, M.greySleeve, { segLen: 0.05, radial: 12, part: 'lvbp' });
      // control cable from the Host 9-pin D-Sub (steps right first, clear of the water fitting)
      const cc = strand([[-0.163, 0.203, 1.196], [-0.155, 0.203, 1.230], [-0.118, 0.196, 1.250], [-0.114, 0.160, 1.262]], [-0.020, -0.004], 4);
      K.tube(lvbp, cc, 0.0075, M.cableBlack, { segLen: 0.055, radial: 10, part: 'lvbp' });
      // white cable-tie straps around the bundle (front strip + rising section)
      K.pbox(lvbp, 0.016, 0.052, 0.048, M.whiteCable, -0.200, 0.130, 1.270, { r: 0.005, b: 0.002, part: 'lvbp' });
      K.pbox(lvbp, 0.122, 0.014, 0.052, M.whiteCable, -0.027, 0.320, 1.146, { r: 0.005, b: 0.002, part: 'lvbp' });
    })();

    /* ============================================================
       HVBP — Advanced Energy Paramount 3013 (Lam 660-078399-105)
       3 kW · 13.56 MHz · 208 V 3Ø — dark body, bright silver louvre
       front panel (7 rows), top connector deck
       ============================================================ */
    const hvbp = new THREE.Group(); hvbp.name = 'GEN_HVBP'; genRoot.add(hvbp); out.genHvbp = hvbp;
    const HVW = 0.540, HVH = 0.240, HVD = 0.580;
    const HVX = -0.350, HVY0 = DECK_TOP, HVY1 = HVY0 + HVH, HVZC = 0.592 + HVD / 2, HVFZ = 0.592 + HVD;   // front z 1.172, top 0.349
    const hvFX = function (u) { return (HVX - 0.260) + u * 0.520; };
    const hvFY = function (t) { return (HVY1 - 0.009) - t * 0.222; };
    // body (dark charcoal/black) + bright silver front panel
    K.pbox(hvbp, HVW, HVH, HVD, M.hvBody, HVX, HVY0 + HVH / 2, HVZC, { r: 0.014, b: 0.006, part: 'hvbp', name: 'HvbpBody' });
    K.pbox(hvbp, 0.520, 0.222, 0.012, M.panelSilver, HVX, HVY0 + HVH / 2, HVFZ + 0.006, { r: 0.010, b: 0.004, part: 'hvbp' });
    const HVF = HVFZ + 0.012;   // 1.184
    K.decal(hvbp, K.tex('paramountFace'), 0.514, 0.218, HVX, HVY0 + HVH / 2, HVF + 0.0008, { part: 'hvbp' });
    // 7 louvre slat bars (over the painted 7 slot rows)
    const LT0 = 0.105, LRH = (0.955 - 0.105) / 7;
    for (let i = 0; i < 7; i++) {
      const tc = LT0 + (i + 0.34) * LRH;
      K.pbox(hvbp, 0.284, 0.0115, 0.010, M.panelSilver, hvFX(0.5), hvFY(tc), HVF + 0.004, { r: 0.004, b: 0.002, part: 'hvbp' });
    }
    // black "Paramount 3013" badge plate (left-lower)
    K.pbox(hvbp, 0.144, 0.032, 0.008, M.black, hvFX(0.1675), hvFY(0.5625), HVF + 0.004, { r: 0.004, b: 0.002, part: 'hvbp' });
    K.decal(hvbp, K.tex('paramountBadge'), 0.136, 0.026, hvFX(0.1675), hvFY(0.5625), HVF + 0.0086, { part: 'hvbp' });
    // status LEDs ×6 (right black strip) + 9-pin D-Sub
    ['ledGreen', 'ledOff', 'ledAmber', 'ledOff', 'ledOff', 'ledOff'].forEach(function (mn, i) {
      K.cyl(hvbp, 0.0055, 0.0055, 0.006, M[mn], hvFX(0.832), hvFY(0.205 + i * 0.088), HVF + 0.003, { rx: Math.PI / 2, seg: 14, part: 'hvbp' });
    });
    (function () {
      const cx = hvFX(0.888), cy = hvFY(0.855);
      K.pbox(hvbp, 0.030, 0.058, 0.010, M.steel, cx, cy, HVF + 0.005, { r: 0.004, b: 0.002, part: 'hvbp' });
      K.pbox(hvbp, 0.020, 0.046, 0.006, M.deep, cx, cy, HVF + 0.011, { r: 0.003, b: 0.001, part: 'hvbp' });
      if (!lod) [cy - 0.036, cy + 0.036].forEach(function (yy) {
        K.cyl(hvbp, 0.0036, 0.0036, 0.014, M.steel, cx, yy, HVF + 0.008, { rx: Math.PI / 2, seg: 10, part: 'hvbp' });
      });
    })();
    // front corner screws
    if (!lod) [[0.030, 0.070], [0.970, 0.070], [0.030, 0.930], [0.970, 0.930]].forEach(function (p) {
      K.cyl(hvbp, 0.0068, 0.0068, 0.004, M.steelDark, hvFX(p[0]), hvFY(p[1]), HVF + 0.002, { rx: Math.PI / 2, seg: 12, part: 'hvbp' });
    });
    // side vents + rear vent
    [-1, 1].forEach(function (sx) {
      const pv = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.15), K.perfMat('genVent', 2, 1));
      pv.position.set(HVX + sx * (HVW / 2 + 0.0008), HVY0 + HVH / 2, HVZC); pv.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      pv.userData.part = 'hvbp'; hvbp.add(pv);
    });
    const hrv = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.17), K.perfMat('genVent', 2, 1));
    hrv.position.set(HVX, HVY0 + HVH / 2, 0.592 - 0.0008); hrv.rotation.y = Math.PI; hrv.userData.part = 'hvbp'; hvbp.add(hrv);
    // top: warning labels on the front strip
    K.decal(hvbp, K.tex('warnSmallC'), 0.125, 0.042, HVX - 0.07, HVY1 + 0.0008, 1.085, { rx: -Math.PI / 2, part: 'hvbp' });
    K.decal(hvbp, K.tex('labelStrip'), 0.100, 0.024, HVX + 0.13, HVY1 + 0.0008, 1.085, { rx: -Math.PI / 2, part: 'hvbp' });
    // top connector deck (recessed plate + texture + 3D connectors)
    const DKZ0 = 0.600, DKZ1 = 1.000, DKC = (DKZ0 + DKZ1) / 2;
    const dkX = function (u) { return (HVX - 0.260) + u * 0.520; };
    const dkZ = function (t) { return DKZ0 + t * (DKZ1 - DKZ0); };
    const DKY = HVY1 + 0.008;   // deck plate top 0.357
    K.pbox(hvbp, 0.524, 0.008, 0.404, M.hvBody, HVX, HVY1 + 0.004, DKC, { r: 0.006, b: 0.003, part: 'hvbp' });
    const dk = new THREE.Mesh(new THREE.PlaneGeometry(0.516, 0.396), K.labelMat(K.tex('paramountConn'), { opaque: true, roughness: 0.55 }));
    dk.rotation.x = -Math.PI / 2; dk.position.set(HVX, DKY + 0.0006, DKC); dk.userData.part = 'hvbp'; dk.castShadow = false; hvbp.add(dk);
    // deck edge rails (left / right)
    [-0.262, 0.262].forEach(function (dx) {
      K.pbox(hvbp, 0.008, 0.012, 0.404, M.hvBody, HVX + dx, HVY1 + 0.007, DKC, { r: 0.003, b: 0.002, part: 'hvbp' });
    });
    // 4 brass CEX coax (rear row)
    [0.14, 0.24, 0.34, 0.44].forEach(function (u) {
      K.cyl(hvbp, 0.0072, 0.0072, 0.020, M.brass, dkX(u), DKY + 0.010, dkZ(0.075), { seg: lod ? 10 : 14, part: 'hvbp' });
      if (!lod) K.torus(hvbp, 0.0062, 0.0024, M.brass, dkX(u), DKY + 0.020, dkZ(0.075), { rx: Math.PI / 2, seg: 16, tub: 6, part: 'hvbp' });
    });
    // red DIP switch bank (8) + 9-pin D-Sub (rear row)
    K.pbox(hvbp, 0.062, 0.010, 0.020, M.red, dkX(0.64), DKY + 0.005, dkZ(0.085), { r: 0.003, b: 0.002, part: 'hvbp' });
    if (!lod) for (let i = 0; i < 8; i++) K.pbox(hvbp, 0.005, 0.006, 0.008, M.whiteCable, dkX(0.64) - 0.0245 + i * 0.007, DKY + 0.011, dkZ(0.085), { r: 0.001, b: 0.001, part: 'hvbp', cast: false });
    (function () {
      const cx = dkX(0.87), cz = dkZ(0.085);
      K.pbox(hvbp, 0.056, 0.008, 0.026, M.steel, cx, DKY + 0.004, cz, { r: 0.003, b: 0.002, part: 'hvbp' });
      K.pbox(hvbp, 0.042, 0.004, 0.016, M.deep, cx, DKY + 0.009, cz, { r: 0.002, b: 0.001, part: 'hvbp' });
      if (!lod) [-0.031, 0.031].forEach(function (dx) { K.cyl(hvbp, 0.0032, 0.0032, 0.012, M.steel, cx + dx, DKY + 0.008, cz, { seg: 10, part: 'hvbp' }); });
    })();
    // 4-pin AC power inlet (silver frame + hood/bail)
    (function () {
      const cx = dkX(0.17), cz = dkZ(0.45);
      K.pbox(hvbp, 0.092, 0.030, 0.082, M.alu, cx, DKY + 0.015, cz, { r: 0.005, b: 0.003, part: 'hvbp' });
      K.b(hvbp, 0.056, 0.006, 0.048, M.deep, cx, DKY + 0.031, cz, { cast: false, part: 'hvbp' });
      [[-0.015, -0.013], [0.015, -0.013], [-0.015, 0.013], [0.015, 0.013]].forEach(function (p) {
        K.cyl(hvbp, 0.0048, 0.0048, 0.018, M.brass, cx + p[0], DKY + 0.039, cz + p[1], { seg: 12, part: 'hvbp' });
      });
      [-0.052, 0.052].forEach(function (dx) { K.pbox(hvbp, 0.008, 0.028, 0.010, M.steel, cx + dx, DKY + 0.040, cz, { r: 0.002, b: 0.001, part: 'hvbp' }); });
      K.cyl(hvbp, 0.0052, 0.0052, 0.112, M.steel, cx, DKY + 0.056, cz, { rz: Math.PI / 2, seg: 12, part: 'hvbp' });
    })();
    // RF output N-type connector (barrel + flange + 4 bolts)
    (function () {
      const cx = dkX(0.48), cz = dkZ(0.46);
      K.pbox(hvbp, 0.060, 0.008, 0.060, M.steel, cx, DKY + 0.004, cz, { r: 0.004, b: 0.002, part: 'hvbp' });
      if (!lod) [[-0.022, -0.022], [0.022, -0.022], [-0.022, 0.022], [0.022, 0.022]].forEach(function (p) {
        K.bolt(hvbp, cx + p[0], DKY + 0.0085, cz + p[1], 0.0045, { axis: 'y', part: 'hvbp' });
      });
      K.cyl(hvbp, 0.022, 0.022, 0.044, M.nickel, cx, DKY + 0.030, cz, { seg: lod ? 14 : 22, part: 'hvbp' });
      K.torus(hvbp, 0.0180, 0.0044, M.steel, cx, DKY + 0.052, cz, { rx: Math.PI / 2, seg: lod ? 14 : 22, tub: lod ? 6 : 8, part: 'hvbp' });
      if (!lod) {
        K.cyl(hvbp, 0.0120, 0.0120, 0.005, M.ceramic, cx, DKY + 0.050, cz, { seg: 18, part: 'hvbp' });
        K.cyl(hvbp, 0.0042, 0.0042, 0.014, M.brass, cx, DKY + 0.057, cz, { seg: 12, part: 'hvbp' });
      }
    })();
    // water IN/OUT fitting blocks ×2
    [0.74, 0.88].forEach(function (u) {
      const cx = dkX(u), cz = dkZ(0.44);
      K.pbox(hvbp, 0.072, 0.036, 0.072, M.black, cx, DKY + 0.018, cz, { r: 0.008, b: 0.003, part: 'hvbp' });
      K.cyl(hvbp, 0.0170, 0.0170, 0.008, M.deep, cx, DKY + 0.037, cz, { seg: 18, part: 'hvbp' });
      K.torus(hvbp, 0.0170, 0.0034, M.steel, cx, DKY + 0.038, cz, { rx: Math.PI / 2, seg: lod ? 14 : 20, tub: 6, part: 'hvbp' });
      if (!lod) K.cyl(hvbp, 0.0105, 0.0105, 0.004, M.brass, cx, DKY + 0.035, cz, { seg: 14, part: 'hvbp' });
    });
    // 25-pin User D-Sub (front-left of deck) + ground stud
    (function () {
      const cx = dkX(0.19), cz = dkZ(0.82);
      K.pbox(hvbp, 0.110, 0.008, 0.036, M.steel, cx, DKY + 0.004, cz, { r: 0.004, b: 0.002, part: 'hvbp' });
      K.pbox(hvbp, 0.090, 0.005, 0.024, M.deep, cx, DKY + 0.009, cz, { r: 0.003, b: 0.001, part: 'hvbp' });
      if (!lod) [-0.060, 0.060].forEach(function (dx) { K.cyl(hvbp, 0.0040, 0.0040, 0.012, M.steel, cx + dx, DKY + 0.008, cz, { seg: 10, part: 'hvbp' }); });
    })();
    K.pbox(hvbp, 0.024, 0.004, 0.024, M.steel, dkX(0.52), DKY + 0.002, dkZ(0.84), { r: 0.003, b: 0.002, part: 'hvbp' });
    K.cyl(hvbp, 0.0050, 0.0050, 0.012, M.brass, dkX(0.52), DKY + 0.010, dkZ(0.84), { seg: 12, part: 'hvbp' });
    /* ---- HVBP leads: RF coax + 2 water hoses + 208 V harness + control cable ----
       (parallel lanes over the deck rear → right exit → over the stepped wall;
        omitted in cluster LOD towers) */
    if (!lod) (function () {
      const T = [
        [-0.050, 0.448, 0.694], [0.040, 0.432, 0.690], [0.060, 0.412, 0.630], [0.052, 0.402, 0.540],
        [0.036, 0.398, 0.440], [0.030, 0.420, 0.310], [0.028, 0.440, 0.245]
      ];
      function strand(stub, off) {
        const pts = stub.slice();
        T.forEach(function (p) { pts.push([p[0] + off[0], p[1] + off[1], p[2]]); });
        return pts;
      }
      const rf = strand([[-0.360, 0.408, 0.784], [-0.360, 0.448, 0.772], [-0.336, 0.468, 0.736], [-0.270, 0.470, 0.698], [-0.150, 0.462, 0.692]], [0, 0]);
      K.tube(hvbp, rf, 0.0155, M.cableBlack, { segLen: 0.05, radial: 14, part: 'hvbp' });
      const w1 = strand([[-0.225, 0.398, 0.776], [-0.225, 0.440, 0.768], [-0.200, 0.458, 0.735], [-0.140, 0.458, 0.700]], [0.018, 0.006]);
      K.tube(hvbp, w1, 0.0105, M.clearTube, { segLen: 0.05, radial: 12, part: 'hvbp' });
      ringsAt(hvbp, w1, 0.0112, 0.0030, M.teal, [0.18, 0.82], { part: 'hvbp', seg: 14 });
      const w2 = strand([[-0.152, 0.398, 0.776], [-0.152, 0.440, 0.766], [-0.130, 0.455, 0.730], [-0.080, 0.450, 0.700]], [0.034, -0.004]);
      K.tube(hvbp, w2, 0.0105, M.clearTube, { segLen: 0.05, radial: 12, part: 'hvbp' });
      ringsAt(hvbp, w2, 0.0112, 0.0030, M.redCable, [0.18, 0.82], { part: 'hvbp', seg: 14 });
      const pw = strand([[-0.521, 0.408, 0.780], [-0.520, 0.445, 0.765], [-0.500, 0.462, 0.725], [-0.430, 0.465, 0.700], [-0.330, 0.466, 0.688], [-0.200, 0.460, 0.690]], [-0.020, 0.008]);
      K.tube(hvbp, pw, 0.0135, M.greySleeve, { segLen: 0.05, radial: 12, part: 'hvbp' });
      const cc = strand([[-0.511, 0.372, 0.928], [-0.530, 0.398, 0.885], [-0.535, 0.440, 0.800], [-0.525, 0.452, 0.740], [-0.470, 0.458, 0.700], [-0.330, 0.452, 0.686], [-0.200, 0.450, 0.686]], [-0.036, -0.008]);
      K.tube(hvbp, cc, 0.0075, M.cableBlack, { segLen: 0.055, radial: 10, part: 'hvbp' });
      // white cable-tie straps around the exit bundle
      K.pbox(hvbp, 0.014, 0.050, 0.046, M.whiteCable, -0.050, 0.448, 0.694, { r: 0.005, b: 0.002, part: 'hvbp' });
      K.pbox(hvbp, 0.080, 0.046, 0.014, M.whiteCable, 0.052, 0.402, 0.540, { r: 0.005, b: 0.002, part: 'hvbp' });
    })();

    /* ============================================================
       detachable thin sheet-metal GEN cover (cart shell)
       ============================================================ */
    const cover = new THREE.Group(); cover.name = 'GENCover'; genRoot.add(cover); out.cover = cover;

    // left wall (full height / depth) + back wall
    K.pbox(cover, TH, SH, GZ1 - GZ0, CW, GX0 + TH / 2, SHC, (GZ0 + GZ1) / 2, { r: 0.005, b: 0.002, part: 'genCover' });
    K.pbox(cover, (GX1 - GX0) - TH, SH, TH, CW, (GX0 + GX1) / 2 - TH / 2, SHC, GZ0 + TH / 2, { r: 0.005, b: 0.002, part: 'genCover' });
    // front fascia: tall right section (to lid) + lower left section
    plateXY(cover, [
      [GX0, SHELL_Y0], [GX1, SHELL_Y0], [GX1, SHELL_Y1], [-0.310, SHELL_Y1], [-0.310, 0.500], [GX0, 0.500]
    ], TH, CW, GZ1 - TH / 2, { part: 'genCover', b: 0.002 });
    // thin outer front cover plate (left 55 %, slightly proud — the grey front cover in the field photo)
    K.pbox(cover, 0.358, 0.389, 0.010, CW, -0.489, 0.3055, GZ1 + 0.005, { r: 0.006, b: 0.002, part: 'genCover', name: 'GenFrontCover' });
    // front centre vertical stiffening rib + recessed slot
    K.pbox(cover, 0.016, 0.350, 0.008, CW, -0.470, 0.305, GZ1 + 0.014, { r: 0.005, b: 0.002, part: 'genCover' });
    K.b(cover, 0.004, 0.320, 0.003, M.seam, -0.462, 0.305, GZ1 + 0.0175, { cast: false, part: 'genCover' });
    K.pbox(cover, 0.024, 0.142, 0.006, CW, -0.522, 0.335, GZ1 + 0.013, { r: 0.005, b: 0.002, part: 'genCover' });
    K.b(cover, 0.012, 0.120, 0.004, M.deep, -0.522, 0.335, GZ1 + 0.0165, { cast: false, part: 'genCover' });
    // open-top trough between the front cover plate and the lid (front-left)
    K.pbox(cover, 0.358, 0.012, 0.156, M.greyPanel, -0.489, 0.298, 1.229, { r: 0.004, b: 0.002, part: 'genCover' });   // trough floor
    K.pbox(cover, 0.358, 0.262, TH, CW, -0.489, 0.431, 1.150, { r: 0.004, b: 0.002, part: 'genCover' });               // inner folded lid front flange
    K.pbox(cover, TH, 0.262, 0.168, CW, -0.310 - TH / 2, 0.431, 1.230, { r: 0.004, b: 0.002, part: 'genCover' });       // trough right end wall
    // lid plate (rounded front-right corner + rectangular cable notch)
    (function () {
      const s = new THREE.Shape();
      s.moveTo(GX0, -GZ0);
      s.lineTo(-0.285, -GZ0);
      s.lineTo(-0.285, -0.975);
      s.quadraticCurveTo(-0.285, -0.985, -0.293, -0.985);
      s.lineTo(-0.352, -0.985);
      s.quadraticCurveTo(-0.360, -0.985, -0.360, -0.993);
      s.lineTo(-0.360, -1.097);
      s.quadraticCurveTo(-0.360, -1.105, -0.352, -1.105);
      s.lineTo(-0.293, -1.105);
      s.quadraticCurveTo(-0.285, -1.105, -0.285, -1.113);
      s.lineTo(-0.285, -1.132);
      s.quadraticCurveTo(-0.285, -1.165, -0.322, -1.165);
      s.lineTo(GX0, -1.165);
      s.closePath();
      const geo = K.plate(s, TH, { b: 0.003, seg: 2 });
      const m = new THREE.Mesh(geo, CW);
      m.rotation.x = -Math.PI / 2;
      m.position.set(0, SHELL_Y1 - TH / 2, 0);
      m.castShadow = true; m.receiveShadow = true; m.userData.part = 'genCover';
      m.name = 'GenLid';
      cover.add(m);
    })();
    // round roller/boss at the lid front-right corner (with hole)
    K.pbox(cover, 0.100, 0.046, 0.024, CW, -0.322, 0.548, 1.148, { r: 0.016, b: 0.006, part: 'genCover' });
    K.mesh(new THREE.CylinderGeometry(0.050, 0.050, 0.024, 24).rotateX(Math.PI / 2), CW, -0.322, 0.518, 1.148, { parent: cover, part: 'genCover' });
    K.mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.026, 24).rotateX(Math.PI / 2), CW, -0.300, 0.518, 1.150, { parent: cover, part: 'genCover' });
    K.mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.030, 16).rotateX(Math.PI / 2), M.deep, -0.322, 0.518, 1.150, { parent: cover, cast: false, part: 'genCover' });
    K.torus(cover, 0.017, 0.003, M.steelDark, -0.322, 0.518, 1.163, { tub: 6, seg: 18, part: 'genCover' });
    // right side wall: deep 3-step staircase open wall stepping INWARD (x) and down (y),
    // front post with two V-notches (segment A at x=0, B −7 cm, C −13.5 cm, D −20 cm)
    plateYZ(cover, [
      [1.045, SHELL_Y0], [GZ1, SHELL_Y0], [GZ1, SHELL_Y1],
      [1.302, SHELL_Y1], [1.282, 0.518], [1.262, SHELL_Y1], [1.240, 0.515], [1.218, SHELL_Y1],
      [1.208, SHELL_Y1], [1.208, 0.500], [1.045, 0.500]
    ], TH, CW, GX1 - TH / 2, { part: 'genCover', b: 0.002 });
    plateYZ(cover, [
      [0.865, SHELL_Y0], [1.045, SHELL_Y0], [1.045, 0.420], [0.865, 0.420]
    ], TH, CW, GX1 - TH / 2 - 0.070, { part: 'genCover', b: 0.002 });
    plateYZ(cover, [
      [0.685, SHELL_Y0], [0.865, SHELL_Y0], [0.865, 0.340], [0.685, 0.340]
    ], TH, CW, GX1 - TH / 2 - 0.135, { part: 'genCover', b: 0.002 });
    plateYZ(cover, [
      [GZ0, SHELL_Y0], [0.685, SHELL_Y0], [0.685, 0.260], [GZ0, 0.260]
    ], TH, CW, GX1 - TH / 2 - 0.200, { part: 'genCover', b: 0.002 });
    // step riser faces (close the 3 staircase steps)
    plateXY(cover, [
      [GX1 - 0.070, SHELL_Y0], [GX1, SHELL_Y0], [GX1, 0.500], [GX1 - 0.070, 0.500]
    ], TH, CW, 1.045, { part: 'genCover', b: 0.002 });
    plateXY(cover, [
      [GX1 - 0.135, SHELL_Y0], [GX1 - 0.070, SHELL_Y0], [GX1 - 0.070, 0.420], [GX1 - 0.135, 0.420]
    ], TH, CW, 0.865, { part: 'genCover', b: 0.002 });
    plateXY(cover, [
      [GX1 - 0.200, SHELL_Y0], [GX1 - 0.135, SHELL_Y0], [GX1 - 0.135, 0.340], [GX1 - 0.200, 0.340]
    ], TH, CW, 0.685, { part: 'genCover', b: 0.002 });
    // silver U handles: left wall front corner + front-right
    K.handle(cover, [GX0, 0.255, 1.215], [GX0, 0.435, 1.215], [-1, 0, 0], 0.062, 0.012, M.steel);
    K.handle(cover, [-0.272, 0.248, GZ1], [-0.272, 0.438, GZ1], [0, 0, 1], 0.060, 0.012, M.steel);
    // seam lines + bolts
    K.b(cover, 0.004, 0.390, 0.002, M.seam, -0.310, 0.305, GZ1 + 0.0105, { cast: false, part: 'genCover' });
    K.b(cover, 0.360, 0.003, 0.002, M.seam, -0.489, 0.497, GZ1 + 0.0105, { cast: false, part: 'genCover' });
    if (!lod) {
      [[-0.655, 0.470], [-0.340, 0.470], [-0.655, 0.135], [-0.340, 0.135]].forEach(function (b) {
        K.bolt(cover, b[0], b[1], GZ1 + 0.0105, 0.0058, { part: 'genCover' });
      });
      [[0.295, -0.278], [0.520, -0.278], [0.295, -0.030], [0.520, -0.030]].forEach(function (b) {
        K.bolt(cover, b[1], b[0], GZ1 - TH / 2 + 0.007, 0.0056, { part: 'genCover' });
      });
      [[0.620, 0.500], [0.800, 0.500], [0.860, 0.500], [1.120, 0.500], [0.620, 0.130], [0.860, 0.130], [1.120, 0.130]].forEach(function (b) {
        K.bolt(cover, GX0 + 0.0008, b[1], b[0], 0.0056, { axis: 'x', part: 'genCover' });
      });
      [[1.295, 0.155], [1.120, 0.155], [1.120, 0.462], [0.950, 0.155], [0.950, 0.382], [0.770, 0.155], [0.770, 0.302], [0.610, 0.155], [0.610, 0.222]].forEach(function (b) {
        let px = GX1 + 0.0008;
        if (b[0] < 1.045) px = GX1 - 0.070 + 0.0008;
        if (b[0] < 0.865) px = GX1 - 0.135 + 0.0008;
        if (b[0] < 0.685) px = GX1 - 0.200 + 0.0008;
        K.bolt(cover, px, b[1], b[0], 0.0056, { axis: 'x', part: 'genCover' });
      });
    }
    // bottom folded foot tab + small front latch
    K.pbox(cover, 0.060, 0.038, 0.010, CW, -0.590, 0.126, GZ1 + 0.014, { r: 0.004, b: 0.002, part: 'genCover' });
    K.bolt(cover, -0.590, 0.126, GZ1 + 0.0195, 0.0050, { part: 'genCover' });
    K.pbox(cover, 0.048, 0.026, 0.014, M.steelDark, -0.648, 0.126, GZ1 + 0.016, { r: 0.004, b: 0.002, part: 'genCover' });
    K.bolt(cover, -0.648, 0.126, GZ1 + 0.024, 0.0050, { part: 'genCover' });

    } else if (global.KiyoGen) {
      global.KiyoGen.build(GEN_KIND, { genRoot: genRoot, out: out, paint: paint, lod: lod });
    }

    /* ---- v28: compact port collar only — the gate-valve housing now lives on the VTM facet
       (cluster.js) and the tower rear plane (z = −0.50) sits flush against it. ---- */
    const neck = new THREE.Group(); neck.name = 'Neck'; g.add(neck);
    K.pbox(neck, 0.58, 0.48, 0.035, M.chamberSteel, 0, 1.30, -0.517, { r: 0.02, b: 0.008, part: 'cb' });
    K.pbox(neck, 0.44, 0.20, 0.035, M.steelDark, 0, 1.30, -0.532, { r: 0.012, b: 0.006, part: 'cb' });
    [[-0.25, 1.50], [0.25, 1.50], [-0.25, 1.10], [0.25, 1.10]].forEach(function (b) {
      K.bolt(neck, b[0], b[1], -0.535, 0.011, { part: 'cb' });
    });
    /* ---- v31 rear chamber body (920817 / 920819): brushed-stainless rear chamber
       plates with bolted rims and thin stainless tube runs around the port collar ---- */
    (function () {
      K.pbox(t2, 0.920, 0.400, 0.010, M.chamberSteel, 0, 1.755, -0.5055, { r: 0.006, b: 0.003, part: 'cb' });
      K.pbox(t3, 0.860, 0.520, 0.010, M.chamberSteel, 0, 1.240, -0.5055, { r: 0.006, b: 0.003, part: 'cb' });
      if (!lod) {
        [-0.42, -0.28, -0.14, 0, 0.14, 0.28, 0.42].forEach(function (x) {
          K.bolt(t2, x, 1.925, -0.5115, 0.0068, { part: 'cb' });
          K.bolt(t2, x, 1.585, -0.5115, 0.0068, { part: 'cb' });
          K.bolt(t3, x * 0.94, 1.470, -0.5115, 0.0068, { part: 'cb' });
          K.bolt(t3, x * 0.94, 1.010, -0.5115, 0.0068, { part: 'cb' });
        });
        K.tube(t3, [[-0.32, 1.50, -0.518], [-0.32, 1.32, -0.526], [-0.31, 1.12, -0.524], [-0.30, 0.98, -0.518]], 0.008, M.steel, { segLen: 0.06, radial: 8, part: 'cb' });
        K.tube(t2, [[-0.36, 1.94, -0.517], [-0.36, 1.84, -0.523], [-0.355, 1.70, -0.524], [-0.35, 1.58, -0.517]], 0.007, M.steel, { segLen: 0.06, radial: 8, part: 'cb' });
        [1.30, 1.14].forEach(function (y) { K.pbox(t3, 0.030, 0.020, 0.020, M.steelDark, -0.318, y, -0.523, { r: 0.004, b: 0.002, part: 'cb' }); });
      }
    })();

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
      // v31: v30's thick silver corrugated rear exhaust duct removed (real 920817 has no corrugated duct here);
      // only a slim smooth stainless riser pipe with clamp brackets remains behind the lift rail.
      K.cyl(cab, 0.016, 0.016, 0.900, M.steel, 0.470, 2.460, -0.650, { seg: 14, part: 'liftRail' });
      [2.150, 2.560, 2.880].forEach(function (y) {
        K.pbox(cab, 0.050, 0.020, 0.036, M.steelDark, 0.470, y, -0.640, { r: 0.005, b: 0.002, part: 'liftRail' });
      });
    } else if (!opts.overheadCables) {
      // (cluster LOD: no overhead bundles — keep mesh count low)
    }

    /* ---- callouts ---- */
    if (global.KiyoGen && !out.genFocus) out.genFocus = global.KiyoGen.focusOf(genRoot);
    out.callouts = [
      { p: [-0.36, 2.13, 0.26], t: 'TCP Match', s: '뒤로 들어간 컴팩트 매처 · 쿨링 팬 · 배기 호스', left: true },
      { p: [-0.34, 1.46, 0.56], t: 'Cb (3-Stack Chamber)', s: 'TCP Coil 상자 + 3단 하단 커버', left: true },
      { p: [-0.66, 1.80, -0.22], t: 'CDA 히터 (C-커버 내장)', s: 'C자형 판금 커버 안쪽에 내장된 원통형 CDA 히터', left: true },
      { p: [0.30, 1.74, 0.51], t: 'Bias Match', s: '2단 전면 직사각 도어 · Lam 832-038915-101' },
      { p: [0.04, 0.62, 0.10], t: 'ESC + TMP', s: 'ESC 하부 · 터보펌프 · 포라인' },
      out.genCallout || { p: [0.0, 0.34, 1.335], t: 'GEN Cover (바퀴형 카트)', s: 'LVBP Apex 1513 / HVBP Paramount 3013' }
    ];

    out.height = TOP;
    return out;
  }

  global.KiyoCb = { build: build, buildBiasMatchDrawer: buildBiasMatchDrawer, buildCdaHeater: buildCdaHeater };
})(window);
