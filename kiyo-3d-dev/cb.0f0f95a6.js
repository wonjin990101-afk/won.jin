/* =====================================================================
   Kiyo 3D — Cb Process Chamber Tower  (1:1 with approved 2D drawing
   kiyo-cb-gen-2d.png : TCP Match / Cb 3-stack / Bias Match / GEN cover)
   Local frame: origin at floor, +Z = maintenance face (front), +X right
   Stack (matched to the 2D drawing):
     tier 3 (Cb lower)  h 0.58  w 0.96   y 0.93 .. 1.51
     tier 2 (Cb upper)  h 0.42  w 1.00   y 1.51 .. 1.93  (protrudes +0.03)
     tier 1 (TCP Match) h 0.38  w 0.90   y 1.93 .. 2.31  (recessed -0.07)
   Left pillar: full-height frame column, x -0.74..-0.52, y 0..2.56
   Right lift pillar: x 0.56..0.80, y 0.74..2.86 + lower pedestal 0..0.95
   GEN cover: asymmetric stepped open housing x -0.68..0.00, z 0.54..1.32
   ===================================================================== */
(function (global) {
  'use strict';
  const K = global.KiyoKit;
  const M = K.M;

  /* ribbed rings along a CatmullRom path (corrugated duct / insulated pipe) */
  function ribs(parent, pts, R, r, mat, n, opts) {
    opts = opts || {};
    const v = pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); });
    const curve = new THREE.CatmullRomCurve3(v);
    const axis = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const p = curve.getPointAt(u), t = curve.getTangentAt(u);
      const m = new THREE.Mesh(new THREE.TorusGeometry(R, r, 8, opts.seg || 22), mat);
      m.position.copy(p);
      m.quaternion.setFromUnitVectors(axis, t);
      m.castShadow = opts.cast !== undefined ? opts.cast : false;
      if (opts.part) m.userData.part = opts.part;
      parent.add(m);
    }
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

  function build(version, opts) {
    const V = version;
    opts = opts || {};
    K.init();
    const paint = M[V.paint] || M.white;
    const g = new THREE.Group();
    g.name = 'CbTower';
    const out = { group: g };

    const TOP = 2.31;
    const TIER = { h1: 0.38, h2: 0.42, h3: 0.58, w1: 0.90, w2: 1.00, w3: 0.96 };
    const Y1 = TOP - TIER.h1 / 2;                 // 2.12 TCP Match
    const Y2 = TOP - TIER.h1 - TIER.h2 / 2;       // 1.72 Cb upper
    const Y3 = TOP - TIER.h1 - TIER.h2 - TIER.h3 / 2; // 1.22 Cb lower
    const F1 = 0.43, F2 = 0.50, F3 = 0.47;        // front face z of each tier
    const STACK_BOT = TOP - TIER.h1 - TIER.h2 - TIER.h3; // 0.93

    /* ================= TIER 1 — TCP Match ================= */
    const tcp = K.pbox(g, TIER.w1, TIER.h1, 0.94, paint, 0, Y1, -0.04, { r: 0.03, b: 0.016, part: 'tcpMatch' });
    tcp.name = 'TCPMatch';
    K.pbox(g, 0.86, 0.028, 0.90, paint, 0, TOP + 0.012, -0.04, { r: 0.02, b: 0.008, part: 'tcpMatch' });
    // front door panel
    K.pbox(g, 0.84, 0.34, 0.024, paint, 0, Y1, F1 + 0.010, { r: 0.02, b: 0.008, part: 'tcpMatch' });
    // yellow DANGER label (centre-left) + small yellow label right
    K.decal(g, K.tex('warnYellow'), 0.22, 0.082, -0.10, Y1 + 0.02, F1 + 0.024, { part: 'tcpMatch' });
    K.decal(g, K.tex('warnYellow'), 0.12, 0.045, 0.24, Y1 - 0.02, F1 + 0.024, { part: 'tcpMatch' });
    K.decal(g, K.tex('labelStrip'), 0.11, 0.028, -0.32, Y1 + 0.11, F1 + 0.024, { part: 'tcpMatch' });
    [-0.41, 0.41].forEach(function (x) {
      K.screw(g, x, Y1 + 0.14, F1 + 0.024, 0.008); K.screw(g, x, Y1 - 0.14, F1 + 0.024, 0.008);
    });
    // top corner latch brackets with eye loops (drawing: metal ear + ring at both top corners)
    [-0.36, 0.36].forEach(function (x) {
      K.pbox(g, 0.085, 0.055, 0.03, M.steelDark, x, TOP + 0.045, 0.30, { r: 0.012, b: 0.006, part: 'tcpMatch' });
      K.screw(g, x - 0.026, TOP + 0.045, 0.318, 0.009);
      K.screw(g, x + 0.026, TOP + 0.045, 0.318, 0.009);
      K.torus(g, 0.034, 0.010, M.steel, x, TOP + 0.105, 0.30, { part: 'tcpMatch', seg: 20, tub: 8 });
    });
    // seam accent at the TCP/Cb joint
    K.pbox(g, 0.88, 0.02, 0.05, paint, 0, TOP - TIER.h1 + 0.006, 0.455, { r: 0.006, b: 0.004, cast: false });

    /* ================= TIER 2 — Cb upper ================= */
    const up = K.pbox(g, TIER.w2, TIER.h2, 1.00, paint, 0, Y2, 0.00, { r: 0.03, b: 0.016, part: 'cb' });
    up.name = 'CbUpper';
    // top lip rim protruding forward
    K.pbox(g, 1.02, 0.04, 0.07, paint, 0, Y2 + TIER.h2 / 2 + 0.008, 0.485, { r: 0.014, b: 0.008, part: 'cb' });
    // front door panel
    K.pbox(g, 0.93, 0.37, 0.024, paint, 0, Y2, F2 + 0.010, { r: 0.02, b: 0.008, part: 'cb' });
    K.decal(g, K.tex('warnYellow'), 0.21, 0.078, -0.30, Y2 + 0.105, F2 + 0.024, { part: 'cb' });
    K.decal(g, K.tex('warnWhite'), 0.20, 0.09, -0.30, Y2 - 0.02, F2 + 0.024, { part: 'cb' });
    K.decal(g, K.tex('danger'), 0.22, 0.11, 0.10, Y2 + 0.10, F2 + 0.024, { part: 'cb' });
    K.decal(g, K.tex('warnYellow'), 0.19, 0.07, 0.10, Y2 - 0.03, F2 + 0.024, { part: 'cb' });
    // right side small D handle (on +X face near the front corner)
    K.handle(g, [TIER.w2 / 2 + 0.012, Y2 - 0.075, 0.36], [TIER.w2 / 2 + 0.012, Y2 + 0.075, 0.36], [1, 0, 0], 0.042, 0.010, M.steelDark);
    // hinge tab bottom-left and corner bracket bottom-right (tier2/3 seam)
    K.pbox(g, 0.075, 0.045, 0.035, M.steelDark, -0.41, Y2 - TIER.h2 / 2 - 0.01, 0.478, { r: 0.012, b: 0.006, part: 'cb' });
    K.pbox(g, 0.095, 0.075, 0.05, M.steelDark, 0.415, Y2 - TIER.h2 / 2 - 0.005, 0.478, { r: 0.014, b: 0.008, part: 'cb' });
    K.screw(g, 0.415, Y2 - TIER.h2 / 2 - 0.005, 0.504, 0.011);
    [-0.44, -0.18, 0.38, 0.46].forEach(function (x) {
      K.screw(g, x, Y2 + 0.165, F2 + 0.024, 0.008); K.screw(g, x, Y2 - 0.165, F2 + 0.024, 0.008);
    });

    /* ================= TIER 3 — Cb lower (tallest) ================= */
    const lo = K.pbox(g, TIER.w3, TIER.h3, 0.98, paint, 0, Y3, -0.02, { r: 0.03, b: 0.016, part: 'cb' });
    lo.name = 'CbLower';
    // front panel split: left 40% / right 60%
    K.pbox(g, 0.43, 0.54, 0.024, paint, -0.265, Y3, F3 + 0.010, { r: 0.02, b: 0.008, part: 'cb' });
    K.pbox(g, 0.51, 0.54, 0.024, paint, 0.225, Y3, F3 + 0.010, { r: 0.02, b: 0.008, part: 'cb' });
    K.pbox(g, 0.012, 0.52, 0.02, M.greyPanel, -0.098, Y3, F3 + 0.016, { r: 0.003, b: 0.003, part: 'cb', cast: false });
    // left panel: perforated grille top, tiny labels, Lam Kiyo mark low
    const vent = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.115), K.perfMat('perfGrille', 4.2, 2.4));
    vent.position.set(-0.29, Y3 + 0.175, F3 + 0.024); vent.userData.part = 'cb'; g.add(vent);
    K.decal(g, K.tex('warnYellow'), 0.055, 0.021, -0.445, Y3 + 0.228, F3 + 0.024, { part: 'cb' });
    K.decal(g, K.tex('labelStrip'), 0.085, 0.024, -0.39, Y3 + 0.228, F3 + 0.024, { part: 'cb' });
    K.decal(g, K.tex('lamKiyo'), 0.27, 0.06, -0.30, Y3 - 0.185, F3 + 0.024, { part: 'cb' });
    // right panel: red DANGER + yellow warning
    K.decal(g, K.tex('danger'), 0.22, 0.11, 0.105, Y3 + 0.165, F3 + 0.024, { part: 'cb' });
    K.decal(g, K.tex('warnYellow'), 0.18, 0.068, 0.105, Y3 + 0.045, F3 + 0.024, { part: 'cb' });
    [-0.44, 0.44, 0.0].forEach(function (x) {
      K.screw(g, x, Y3 + 0.245, F3 + 0.024, 0.008); K.screw(g, x, Y3 - 0.245, F3 + 0.024, 0.008);
    });
    K.screw(g, -0.098, Y3 + 0.20, F3 + 0.026, 0.008); K.screw(g, -0.098, Y3 - 0.20, F3 + 0.026, 0.008);
    // right side corner bracket of the tier-3 panel
    K.pbox(g, 0.06, 0.05, 0.03, M.steelDark, 0.44, Y3 + 0.265, F3 + 0.004, { r: 0.01, b: 0.006, part: 'cb' });

    /* ================= LEFT PILLAR (full height frame column) ================= */
    const lp = new THREE.Group(); g.add(lp); lp.name = 'LeftPillar';
    const LPX = -0.625, LPW = 0.22, LPZ = -0.05;
    K.pbox(lp, LPW, 2.50, 0.54, paint, LPX, 1.25, LPZ, { r: 0.022, b: 0.012, part: 'cb' });
    K.pbox(lp, LPW + 0.02, 0.04, 0.56, paint, LPX, 2.52, LPZ, { r: 0.012, b: 0.008, part: 'cb' });
    // big DANGER (red header) + yellow RF warning board at mid height
    K.decal(lp, K.tex('dangerBig'), 0.20, 0.30, LPX, 1.74, LPZ + 0.272, { part: 'cb' });
    K.decal(lp, K.tex('warnYellow'), 0.17, 0.066, LPX, 2.14, LPZ + 0.272, { part: 'cb' });
    K.decal(lp, K.tex('labelStrip'), 0.12, 0.03, LPX, 2.28, LPZ + 0.272, { part: 'cb' });
    // vertical grey conduit on the pillar's right front edge
    K.cyl(lp, 0.014, 0.014, 2.12, M.greyPanel, -0.528, 1.14, 0.235, { seg: 12, part: 'cb' });
    [0.55, 1.20, 1.95].forEach(function (y) {
      K.pbox(lp, 0.05, 0.028, 0.03, M.greyPanel, -0.528, y, 0.232, { r: 0.006, b: 0.004, cast: false, part: 'cb' });
    });
    // small grey box on top + overhead black cable loop landing on it
    K.pbox(lp, 0.21, 0.20, 0.30, M.greyPanel, LPX, 2.66, LPZ - 0.02, { r: 0.02, b: 0.012, part: 'cb' });
    K.pbox(lp, 0.23, 0.03, 0.32, paint, LPX, 2.77, LPZ - 0.02, { r: 0.012, b: 0.008, part: 'cb' });
    K.decal(lp, K.tex('warnYellow'), 0.11, 0.043, LPX, 2.68, 0.135, { part: 'cb' });
    K.pbox(lp, LPW + 0.01, 0.05, 0.045, paint, LPX, 2.45, LPZ + 0.285, { r: 0.016, b: 0.008, part: 'cb' });
    K.decal(lp, K.tex('warnYellow'), 0.08, 0.06, LPX - LPW / 2 - 0.004, 2.36, LPZ + 0.05, { ry: -Math.PI / 2, part: 'cb' });
    K.pbox(lp, 0.30, 0.04, 0.62, M.steelDark, LPX, 0.02, LPZ, { r: 0.01, b: 0.006 });
    [-0.41, -0.53].forEach(function (x) {
      K.screw(lp, x, 1.05, LPZ + 0.272, 0.008); K.screw(lp, x, 2.40, LPZ + 0.272, 0.008);
    });

    /* ================= RIGHT LIFT PILLAR ================= */
    const rail = new THREE.Group(); g.add(rail); rail.name = 'LiftRail';
    const RX = 0.645;
    K.pbox(rail, 0.20, 2.12, 0.56, paint, RX, 1.80, -0.04, { r: 0.02, b: 0.012, part: 'liftRail' });       // y 0.74 .. 2.86
    K.pbox(rail, 0.20, 2.08, 0.03, paint, RX, 1.80, 0.235, { r: 0.012, b: 0.008, part: 'liftRail' });
    K.pbox(rail, 0.22, 0.035, 0.58, paint, RX, 2.86, -0.04, { r: 0.012, b: 0.008, part: 'liftRail' });
    // 2-row dark vertical rail slots
    [RX - 0.045, RX + 0.045].forEach(function (x) {
      K.pbox(rail, 0.024, 1.94, 0.012, M.black, x, 1.79, 0.253, { r: 0.004, b: 0.003, part: 'liftRail', cast: false });
    });
    // upper white square lift drive box (protrudes forward)
    K.pbox(rail, 0.30, 0.34, 0.26, paint, RX, 1.73, 0.37, { r: 0.035, b: 0.016, part: 'liftRail' });
    K.pbox(rail, 0.13, 0.09, 0.13, paint, RX + 0.055, 1.945, 0.42, { r: 0.025, b: 0.01, part: 'liftRail' });
    K.decal(rail, K.tex('labelStrip'), 0.10, 0.03, RX, 1.62, 0.502, { part: 'liftRail' });
    K.screw(rail, RX - 0.11, 1.86, 0.502, 0.008); K.screw(rail, RX + 0.11, 1.86, 0.502, 0.008);
    // small white ribbed box right under the drive box + thin white loop cable
    K.pbox(rail, 0.18, 0.11, 0.13, paint, RX, 1.475, 0.325, { r: 0.02, b: 0.008, part: 'liftRail' });
    [-0.045, -0.015, 0.015, 0.045].forEach(function (dx) {
      K.pbox(rail, 0.012, 0.085, 0.012, M.greyPanel, RX + dx, 1.475, 0.392, { r: 0.003, b: 0.002, cast: false, part: 'liftRail' });
    });
    K.tube(rail, [[RX - 0.06, 1.42, 0.36], [RX - 0.09, 1.30, 0.37], [RX - 0.05, 1.21, 0.37], [RX + 0.04, 1.19, 0.37], [RX + 0.10, 1.27, 0.37], [RX + 0.08, 1.42, 0.36]], 0.011, M.whiteCable, { segLen: 0.07, radial: 8 });
    // thin grey conduit along the right edge of the rail with clamps
    K.cyl(rail, 0.013, 0.013, 1.30, M.greyPanel, RX + 0.085, 2.16, 0.248, { seg: 10, part: 'liftRail' });
    [2.08, 2.78].forEach(function (y) { K.pbox(rail, 0.045, 0.026, 0.03, M.greyPanel, RX + 0.085, y, 0.248, { r: 0.006, b: 0.004, cast: false, part: 'liftRail' }); });

    // lower thick white pedestal column (slim, y 0.05 .. 0.95) in front-right
    const lc = new THREE.Group(); rail.add(lc); lc.name = 'LowerLiftColumn';
    const LCX = 0.585;
    K.pbox(lc, 0.26, 0.46, 0.40, paint, LCX, 0.69, 0.31, { r: 0.025, b: 0.014, part: 'liftRail' });   // 0.46..0.92, z 0.11..0.51
    K.pbox(lc, 0.28, 0.03, 0.42, paint, LCX, 0.935, 0.31, { r: 0.01, b: 0.008, part: 'liftRail' });
    const lv = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.24), K.perfMat('ventSlit', 1, 1));
    lv.position.set(LCX, 0.73, 0.512); lv.userData.part = 'liftRail'; lc.add(lv);
    K.pbox(lc, 0.26, 0.022, 0.014, M.greyPanel, LCX, 0.52, 0.512, { r: 0.005, b: 0.003, cast: false, part: 'liftRail' });
    K.pbox(lc, 0.23, 0.38, 0.36, paint, LCX, 0.27, 0.30, { r: 0.02, b: 0.012, part: 'liftRail' });   // 0.08..0.46
    K.decal(lc, K.tex('gaugeFace'), 0.12, 0.078, LCX, 0.355, 0.482, { part: 'liftRail' });
    K.decal(lc, K.tex('plateRail'), 0.15, 0.047, LCX, 0.262, 0.482, { part: 'liftRail' });
    K.mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.008, 12).rotateX(Math.PI / 2), M.ledRed, LCX + 0.065, 0.425, 0.482, { parent: lc, cast: false, part: 'liftRail' });
    K.pbox(lc, 0.23, 0.022, 0.014, M.greyPanel, LCX, 0.20, 0.482, { r: 0.005, b: 0.003, cast: false, part: 'liftRail' });
    // brown floor mount foot + silver latch lever
    K.pbox(lc, 0.32, 0.06, 0.46, M.brownMount, LCX, 0.03, 0.30, { r: 0.012, b: 0.008, part: 'liftRail' });
    K.handle(lc, [LCX - 0.045, 0.095, 0.50], [LCX + 0.045, 0.095, 0.50], [0, 0, 1], 0.042, 0.010, M.steel);
    K.screw(lc, LCX - 0.13, 0.06, 0.525, 0.010); K.screw(lc, LCX + 0.13, 0.06, 0.525, 0.010);
    [-0.10, 0.10].forEach(function (dx) {
      [0.30, 0.42].forEach(function (y) { K.screw(lc, LCX + dx, y, 0.482, 0.007); });
    });

    /* ================= LOWER OPEN FRAME (y 0 .. 0.93) ================= */
    K.b(g, 0.96, 0.05, 0.96, M.dark, 0, 0.025, -0.02);
    K.b(g, 0.94, 0.86, 0.02, M.innerDark, 0, 0.48, -0.50);
    K.pbox(g, 0.96, 0.06, 0.96, paint, 0, STACK_BOT - 0.01, -0.02, { r: 0.015, b: 0.01 });
    // left front post (inside the left pillar, in front)
    const post = K.pbox(g, 0.14, 0.86, 0.22, paint, -0.41, 0.48, 0.36, { r: 0.02, b: 0.012, part: 'cb' });
    post.name = 'LowerPostL';
    const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.10, 0.50), K.perfMat('perfWhite', 1.4, 6));
    pp.position.set(-0.41, 0.47, 0.472); pp.userData.part = 'cb'; g.add(pp);
    // side frame rails
    K.pbox(g, 0.03, 0.86, 0.94, paint, 0.475, 0.48, -0.02, { r: 0.01, b: 0.008, part: 'cb' });
    K.pbox(g, 0.03, 0.86, 0.90, paint, -0.505, 0.48, -0.02, { r: 0.01, b: 0.008, part: 'cb' });

    /* ---- Bias Match (black drum + maroon band cylinder) ---- */
    const core = new THREE.Group(); g.add(core); out.core = core;
    const BX = 0.04, BZ = -0.02;
    K.lathe(core, [[0.001, 0.62], [0.20, 0.62], [0.20, 0.64], [0.225, 0.66], [0.225, 0.88], [0.21, 0.90], [0.001, 0.90]], 40, M.black, BX, 0, BZ, { part: 'biasMatch' });
    K.lathe(core, [[0.195, 0.42], [0.215, 0.445], [0.215, 0.595], [0.195, 0.62]], 40, M.maroon, BX, 0, BZ, { part: 'biasMatch' });
    K.lathe(core, [[0.001, 0.20], [0.16, 0.20], [0.16, 0.42], [0.001, 0.42]], 36, M.innerDark, BX, 0, BZ, { part: 'biasMatch' });
    [0.43, 0.605].forEach(function (y) { K.torus(core, 0.218, 0.009, M.steel, BX, y, BZ, { rx: Math.PI / 2, cast: false, part: 'biasMatch' }); });
    K.torus(core, 0.219, 0.008, M.steelDark, BX, 0.525, BZ, { rx: Math.PI / 2, cast: false, part: 'biasMatch' });
    K.torus(core, 0.226, 0.009, M.steelDark, BX, 0.665, BZ, { rx: Math.PI / 2, cast: false, part: 'biasMatch' });
    K.decal(core, K.tex('warnYellow'), 0.12, 0.045, BX - 0.03, 0.795, BZ + 0.226, { part: 'biasMatch' });
    K.decal(core, K.tex('labelStrip'), 0.14, 0.036, BX - 0.03, 0.72, BZ + 0.222, { part: 'biasMatch' });
    K.decal(core, K.tex('danger'), 0.13, 0.065, BX + 0.05, 0.40, BZ + 0.216, { part: 'biasMatch' });

    /* ---- thick grey insulated (corrugated) pipe descending on the left ---- */
    const pipePts = [[-0.26, STACK_BOT - 0.01, 0.26], [-0.29, 0.74, 0.32], [-0.28, 0.54, 0.34], [-0.24, 0.34, 0.30], [-0.16, 0.22, 0.30], [-0.10, 0.14, 0.44]];
    K.tube(core, pipePts, 0.068, M.insulation, { segLen: 0.05, radial: 14, part: 'pipe' });
    ribs(core, pipePts, 0.071, 0.012, M.insulation, 9, { part: 'pipe' });
    K.tube(core, [[-0.41, 0.90, 0.12], [-0.40, 0.70, 0.18], [-0.37, 0.48, 0.16], [-0.33, 0.24, 0.08]], 0.028, M.insulation, { segLen: 0.05, radial: 10, part: 'pipe' });
    // flexible hoses / cables from the bias match toward the GEN pocket (front-right)
    [
      [[BX + 0.05, 0.24, BZ + 0.12], [0.12, 0.26, 0.24], [0.16, 0.34, 0.46], [0.10, 0.40, 0.70], [0.02, 0.42, 0.92]],
      [[BX + 0.12, 0.18, BZ + 0.10], [0.20, 0.20, 0.26], [0.20, 0.30, 0.52], [0.12, 0.38, 0.78]],
      [[BX - 0.02, 0.20, BZ + 0.16], [0.08, 0.22, 0.32], [0.06, 0.32, 0.58], [-0.02, 0.36, 0.80]],
      [[BX - 0.10, 0.22, BZ + 0.16], [-0.02, 0.26, 0.30], [0.02, 0.38, 0.56], [0.04, 0.44, 0.86]]
    ].forEach(function (pts, i) {
      K.tube(core, pts, i < 2 ? 0.030 : 0.022, i < 2 ? M.greyPanel : M.rubber, { segLen: 0.07, radial: 10 });
    });
    K.tube(core, [[BX - 0.12, 0.26, BZ + 0.17], [-0.06, 0.30, 0.30], [-0.04, 0.40, 0.52], [-0.06, 0.46, 0.86]], 0.018, M.insulation, { segLen: 0.07, radial: 10 });
    K.tube(core, [[BX + 0.14, 0.30, BZ + 0.16], [0.16, 0.34, 0.30], [0.18, 0.42, 0.44]], 0.016, M.redCable, { segLen: 0.07, radial: 10 });
    // copper / red connectors at the pocket entrance
    [[0.06, 0.42, 0.88], [-0.02, 0.45, 0.84], [-0.12, 0.47, 0.90]].forEach(function (p, i) {
      K.pbox(core, 0.10, 0.055, 0.06, i === 1 ? M.redCable : M.copper, p[0], p[1], p[2], { r: 0.012, b: 0.006, cast: false });
    });
    K.tube(core, [[-0.30, 0.86, -0.08], [-0.24, 0.60, -0.04], [-0.10, 0.40, 0.0], [0.0, 0.34, -0.06]], 0.03, M.insulation, { segLen: 0.05, radial: 10, part: 'pipe' });

    /* ================= GEN base + cover + LVBP / HVBP ================= */
    const genRoot = new THREE.Group(); g.add(genRoot);
    // thick white base slide frame on the floor (extends right toward the lower lift column)
    K.pbox(genRoot, 0.98, 0.06, 0.96, paint, -0.25, 0.03, 0.93, { r: 0.02, b: 0.012, part: 'genCover' });
    [0.90, 1.02, 1.14, 1.26].forEach(function (z) { K.screw(genRoot, 0.20, 0.063, z, 0.011); });
    K.b(genRoot, 0.66, 0.05, 0.74, M.black, -0.34, 0.085, 0.90);
    K.b(genRoot, 0.66, 0.50, 0.02, M.innerDark, -0.34, 0.33, 0.545);

    // ---- LVBP : Advanced Energy Apex 1513 (dark 3U rack) ----
    const lvbp = new THREE.Group(); lvbp.name = 'GEN_LVBP'; genRoot.add(lvbp); out.genLvbp = lvbp;
    K.pbox(lvbp, 0.44, 0.30, 0.54, M.dark, -0.32, 0.27, 0.84, { r: 0.02, b: 0.01, part: 'lvbp' });
    K.decal(lvbp, K.tex('apexFace'), 0.42, 0.14, -0.32, 0.29, 1.113, { part: 'lvbp' });
    K.cyl(lvbp, 0.026, 0.026, 0.05, M.steel, -0.33, 0.17, 1.135, { rx: Math.PI / 2, seg: 18, part: 'lvbp' });
    K.cyl(lvbp, 0.016, 0.016, 0.055, M.brass, -0.33, 0.17, 1.14, { rx: Math.PI / 2, seg: 14, part: 'lvbp' });
    K.handle(lvbp, [-0.50, 0.16, 1.116], [-0.14, 0.16, 1.116], [0, 0, 1], 0.032, 0.008, M.steelDark);
    [-0.18, -0.22].forEach(function (x) { K.cyl(lvbp, 0.017, 0.017, 0.04, M.brass, x, 0.415, 1.12, { rx: Math.PI / 2, seg: 14, part: 'lvbp' }); });
    for (let i = 0; i < 4; i++) K.pbox(lvbp, 0.32, 0.018, 0.012, M.aluDark, -0.32, 0.40, 0.66 + i * 0.06, { r: 0.004, b: 0.003, cast: false });

    // ---- HVBP : Lam 853-800838-010 RF generator (silver sheet-metal) ----
    const hvbp = new THREE.Group(); hvbp.name = 'GEN_HVBP'; genRoot.add(hvbp); out.genHvbp = hvbp;
    K.pbox(hvbp, 0.46, 0.34, 0.56, M.alu, -0.32, 0.29, 0.84, { r: 0.02, b: 0.012, part: 'hvbp' });
    K.decal(hvbp, K.tex('lamRfFace'), 0.44, 0.165, -0.32, 0.29, 1.123, { part: 'hvbp' });
    [-0.50, -0.14].forEach(function (x) {
      [0.62, 1.04].forEach(function (z) { K.torus(hvbp, 0.024, 0.007, M.steel, x, 0.462, z, { part: 'hvbp', ry: Math.PI / 4 }); });
    });
    K.cyl(hvbp, 0.032, 0.032, 0.05, M.steel, -0.32, 0.30, 1.145, { rx: Math.PI / 2, seg: 18, part: 'hvbp' });
    K.cyl(hvbp, 0.019, 0.019, 0.06, M.brass, -0.32, 0.30, 1.15, { rx: Math.PI / 2, seg: 14, part: 'hvbp' });
    K.pbox(hvbp, 0.09, 0.07, 0.02, M.steelDark, -0.22, 0.32, 1.126, { r: 0.01, b: 0.005, part: 'hvbp' });

    // cables & connectors on the generator tops, visible through the open pocket
    const topCab = [
      [[-0.50, 0.44, 0.66], [-0.44, 0.50, 0.86], [-0.28, 0.54, 1.02], [-0.10, 0.52, 1.16], [-0.02, 0.46, 1.22]],
      [[-0.46, 0.42, 0.62], [-0.36, 0.48, 0.84], [-0.18, 0.50, 1.06], [-0.06, 0.50, 1.20]],
      [[-0.38, 0.43, 0.60], [-0.26, 0.52, 0.80], [-0.14, 0.56, 1.00], [-0.04, 0.54, 1.14], [0.0, 0.46, 1.18]],
      [[-0.27, 0.50, 0.84], [-0.22, 0.56, 1.00], [-0.12, 0.58, 1.14], [-0.04, 0.52, 1.24]],
      [[-0.25, 0.48, 0.82], [-0.16, 0.54, 1.00], [-0.06, 0.54, 1.16], [0.0, 0.48, 1.22]]
    ];
    topCab.forEach(function (pts, i) { K.tube(genRoot, pts, i === 1 || i === 3 ? 0.028 : 0.020, i === 1 || i === 4 ? M.rubber : M.greyPanel, { segLen: 0.06, radial: 10 }); });
    K.pbox(genRoot, 0.11, 0.065, 0.075, M.redCable, -0.18, 0.52, 1.08, { r: 0.012, b: 0.006 });
    K.pbox(genRoot, 0.10, 0.055, 0.065, M.copper, -0.07, 0.50, 1.17, { r: 0.012, b: 0.006 });
    K.pbox(genRoot, 0.09, 0.055, 0.065, M.redCable, -0.14, 0.49, 1.10, { r: 0.012, b: 0.006 });
    K.pbox(genRoot, 0.08, 0.05, 0.06, M.redCable, -0.24, 0.51, 1.00, { r: 0.012, b: 0.006 });
    K.tube(genRoot, [[0.02, 0.43, 1.16], [0.08, 0.40, 1.00], [0.14, 0.34, 0.82], [0.16, 0.30, 0.60]], 0.034, M.greyPanel, { segLen: 0.07, radial: 12 });
    K.tube(genRoot, [[-0.02, 0.42, 1.20], [0.04, 0.38, 1.04], [0.10, 0.32, 0.86], [0.12, 0.28, 0.64]], 0.024, M.rubber, { segLen: 0.07, radial: 10 });
    K.tube(genRoot, [[-0.56, 0.20, 1.04], [-0.63, 0.24, 0.84], [-0.58, 0.34, 0.66], [-0.46, 0.38, 0.55]], 0.016, M.copper, { segLen: 0.07, radial: 10 });

    // ---- detachable GEN cover: asymmetric stepped open housing ----
    // (lid top 0.60; front-right quadrant cut open down into the dark cavity)
    const cover = new THREE.Group(); cover.name = 'GENCover'; genRoot.add(cover); out.cover = cover;
    const CW = paint;
    const CT = 0.56;                       // cover top height
    // dark cavity filler under the open corner (reads as the black interior of the drawing)
    K.b(genRoot, 0.28, 0.34, 0.42, M.innerDark, -0.15, 0.30, 1.04);
    K.b(genRoot, 0.30, 0.03, 0.46, M.black, -0.15, 0.47, 1.04);
    // back wall (faces chamber), z 0.54..0.57
    K.pbox(cover, 0.68, CT - 0.06, 0.025, CW, -0.34, 0.06 + (CT - 0.06) / 2, 0.555, { r: 0.02, b: 0.008, part: 'genCover' });
    // left wall, x -0.68
    K.pbox(cover, 0.025, CT - 0.06, 0.78, CW, -0.6675, 0.06 + (CT - 0.06) / 2, 0.93, { r: 0.02, b: 0.008, part: 'genCover' });
    // inner front wall (creates the narrow tall open-top pocket in front-left)
    K.pbox(cover, 0.38, 0.50, 0.02, CW, -0.49, 0.31, 1.11, { r: 0.012, b: 0.006, part: 'genCover' });
    // front wall with zig-zag (sawtooth) top on the right half, low cut between prongs and pocket
    plateXY(cover, [
      [-0.68, 0.06], [0.0, 0.06], [0.0, 0.40], [-0.06, 0.40], [-0.08, 0.30], [-0.10, 0.47], [-0.12, 0.32],
      [-0.14, 0.49], [-0.17, 0.28], [-0.30, 0.28], [-0.30, 0.53], [-0.68, 0.53]
    ], 0.025, CW, 1.3075, { part: 'genCover', b: 0.006 });
    // right wall with sawtooth top (rear half only -> deep step cut on the front-right)
    (function () {
      const pts = [[0.54, 0.06], [0.95, 0.06], [0.95, 0.40], [0.925, 0.40], [0.905, 0.30], [0.875, 0.48], [0.845, 0.32], [0.815, 0.52], [0.54, 0.54]];
      const geo = K.plate(K.shapeFromPts(pts), 0.025, { b: 0.006, seg: 2 });
      const m = new THREE.Mesh(geo, CW);
      m.rotation.y = -Math.PI / 2; m.position.x = 0.0; m.castShadow = true; m.userData.part = 'genCover';
      cover.add(m);
    })();
    // L-shaped (stepped) top lid — full depth on the left, rear-right stub; front-right stays open
    (function () {
      const pts = [[-0.68, -0.54], [0.0, -0.54], [0.0, -0.86], [-0.30, -0.86], [-0.30, -1.17], [-0.68, -1.17]];
      const geo = K.plate(K.shapeFromPts(pts), 0.03, { b: 0.008, seg: 2 });
      const m = new THREE.Mesh(geo, CW);
      m.rotation.x = -Math.PI / 2; m.position.y = CT - 0.015; m.castShadow = true; m.receiveShadow = true; m.userData.part = 'genCover';
      cover.add(m);
    })();
    // dark pocket floor (the narrow open-top slot in front-left)
    K.b(cover, 0.36, 0.02, 0.17, M.black, -0.49, 0.075, 1.20);
    // white ear bracket with bolt hole at the lid's step corner
    K.pbox(cover, 0.10, 0.055, 0.028, CW, -0.30, CT + 0.032, 0.86, { r: 0.018, b: 0.008, part: 'genCover' });
    K.mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.012, 12).rotateX(Math.PI / 2), M.dark, -0.29, CT + 0.032, 0.877, { parent: cover, cast: false, part: 'genCover' });
    // silver U handles: left wall + front face
    K.handle(cover, [-0.70, 0.14, 0.80], [-0.70, 0.40, 0.80], [-1, 0, 0], 0.052, 0.012, M.steel);
    K.handle(cover, [-0.095, 0.13, 1.335], [-0.095, 0.40, 1.335], [0, 0, 1], 0.055, 0.012, M.steel);
    // bolts along the front wall / left wall
    [-0.60, -0.45, -0.30, -0.18].forEach(function (x) {
      K.screw(cover, x, 0.48, 1.322, 0.008); K.screw(cover, x, 0.10, 1.322, 0.008);
    });

    /* ---- neck to VTM (slit valve) at the back ---- */
    const neck = new THREE.Group(); g.add(neck);
    K.pbox(neck, 0.56, 0.46, 0.42, M.greyPanel, 0, 1.30, -0.70, { r: 0.04, b: 0.02 });
    K.pbox(neck, 0.34, 0.16, 0.05, M.dark, 0, 1.30, -0.925, { r: 0.015, b: 0.008 });
    K.pbox(neck, 0.06, 0.22, 0.16, M.steelDark, 0.22, 1.30, -0.90, { r: 0.012, b: 0.008 });
    K.cyl(neck, 0.045, 0.045, 0.14, M.aluDark, 0.30, 1.30, -0.90, { seg: 18 });

    /* ---- overhead ducts & cable loops (drawing hero view) ---- */
    if (opts.overheadCables) {
      const cab = new THREE.Group(); g.add(cab);
      // big silver corrugated exhaust duct rising behind the TCP box
      const duct = [[-0.10, 2.24, -0.60], [-0.02, 2.48, -0.58], [0.14, 2.64, -0.54], [0.28, 2.82, -0.50], [0.34, 3.04, -0.46], [0.33, 3.26, -0.42]];
      K.tube(cab, duct, 0.125, M.ductSilver, { segLen: 0.05, radial: 18 });
      ribs(cab, duct, 0.130, 0.015, M.alu, 12, { seg: 26 });
      // thick black rubber hoses dropping from overhead to the lift drive box
      K.tube(cab, [[0.30, 3.40, 0.06], [0.34, 3.02, 0.22], [0.46, 2.60, 0.40], [0.58, 2.24, 0.50], [0.665, 2.00, 0.50]], 0.040, M.rubber, { segLen: 0.08, radial: 12 });
      K.tube(cab, [[0.06, 3.42, -0.08], [0.26, 3.06, 0.08], [0.50, 2.68, 0.32], [0.66, 2.34, 0.44], [0.70, 2.02, 0.47]], 0.048, M.rubber, { segLen: 0.08, radial: 12 });
      K.tube(cab, [[-0.10, 3.34, -0.22], [0.10, 3.00, 0.00], [0.38, 2.66, 0.26], [0.56, 2.40, 0.40]], 0.030, M.greyPanel, { segLen: 0.08, radial: 12 });
      // signature diagonal black hose sweeping across the TCP front into the drive box
      K.tube(cab, [[0.34, 3.30, 0.20], [0.22, 2.86, 0.38], [0.20, 2.50, 0.48], [0.36, 2.20, 0.52], [0.56, 2.02, 0.50], [0.645, 1.94, 0.48]], 0.038, M.rubber, { segLen: 0.07, radial: 12 });
      // left top black hose loop landing on the pillar-top box
      K.tube(cab, [[-0.98, 3.05, 0.02], [-0.88, 2.80, 0.12], [-0.72, 2.66, 0.18], [-0.58, 2.72, 0.16], [-0.55, 2.94, 0.08]], 0.040, M.rubber, { segLen: 0.08, radial: 12 });
      // black power cable running down the left pillar front into the base
      K.tube(cab, [[-0.505, 2.44, 0.20], [-0.497, 2.10, 0.25], [-0.497, 1.50, 0.25], [-0.497, 0.90, 0.30], [-0.52, 0.50, 0.44], [-0.56, 0.30, 0.66]], 0.019, M.rubber, { segLen: 0.08, radial: 10 });
    }

    /* ---- callouts (same labels as the approved 2D drawing) ---- */
    out.callouts = [
      { p: [-0.30, 2.14, 0.445], t: 'TCP Match', s: 'Top RF match — 0.38 H box', left: true },
      { p: [-0.34, 1.18, 0.485], t: 'Cb (3-Stack Chamber)', s: '3단 오프화이트 챔버 커버', left: true },
      { p: [-0.24, 0.62, 0.30], t: 'Bias Match', s: 'Inner Lower Frame', left: true },
      { p: [0.0, 0.34, 1.335], t: 'GEN Cover', s: 'LVBP / HVBP' }
    ];

    out.height = TOP;
    return out;
  }

  global.KiyoCb = { build: build };
})(window);
