/* =====================================================================
   Kiyo 3D — Cb Process Chamber Tower  (1:1 with approved 2D drawing
   kiyo-cb-gen-2d.png : TCP Match / Cb 3-stack / Bias Match / GEN cover)
   Local frame: origin at floor, +Z = maintenance face (front), +X right
   Stack (after Gemini 1st review): lower 0.62 : upper 0.40 : TCP 0.44
   (Kiyo E/F use the 1.4x fast-match TCP box, h = 0.52)
   ===================================================================== */
(function (global) {
  'use strict';
  const K = global.KiyoKit;
  const M = K.M;

  function build(version, opts) {
    const V = version;
    opts = opts || {};
    K.init();
    const paint = M[V.paint] || M.white;
    const g = new THREE.Group();
    g.name = 'CbTower';
    const out = { group: g };

    const TOP = 2.31;
    const tcpH = (V.id === 'e' || V.id === 'f') ? 0.52 : 0.44;
    const tcpY = TOP - tcpH / 2;
    const UP_TOP = 1.87, UP_H = 0.40, UP_Y = 1.67;
    const LO_TOP = 1.47, LO_H = 0.62, LO_Y = 1.16;

    /* ================= TCP Match — flat box, clean top ================= */
    const tcp = K.pbox(g, 0.94, tcpH, 0.92, paint, 0, tcpY, -0.01, { r: 0.03, b: 0.016, part: 'tcpMatch' });
    tcp.name = 'TCPMatch';
    K.pbox(g, 0.86, 0.022, 0.84, paint, 0, TOP + 0.008, -0.01, { r: 0.02, b: 0.008, part: 'tcpMatch' });
    [-0.385, 0.385].forEach(function (x) {
      K.pbox(g, 0.075, 0.03, 0.09, M.steelDark, x, TOP + 0.033, 0.33, { r: 0.01, b: 0.006, part: 'tcpMatch' });
      K.screw(g, x, TOP + 0.05, 0.33, 0.011);
    });
    K.pbox(g, 0.88, tcpH - 0.06, 0.022, paint, 0, tcpY, 0.462, { r: 0.02, b: 0.008, part: 'tcpMatch' });
    K.decal(g, K.tex('warnYellow'), 0.23, 0.088, -0.27, tcpY + 0.09, 0.476, { part: 'tcpMatch' });
    K.decal(g, K.tex('danger'), 0.23, 0.115, 0.02, tcpY + 0.04, 0.476, { part: 'tcpMatch' });
    K.pbox(g, 0.035, 0.09, 0.02, M.dark, 0.405, tcpY, 0.472, { r: 0.008, b: 0.004, part: 'tcpMatch' });
    [-0.40, 0.40].forEach(function (x) { K.screw(g, x, TOP - 0.05, 0.476, 0.008); K.screw(g, x, UP_TOP + 0.03, 0.476, 0.008); });
    // generation accent stripe at the TCP/Cb seam
    K.pbox(g, 0.90, 0.022, 0.012, M[V.accentMat] || M.teal, 0, UP_TOP + 0.006, 0.462, { r: 0.004, b: 0.003, cast: false });

    // upper Cb box
    const up = K.pbox(g, 0.96, UP_H, 0.96, paint, 0, UP_Y, -0.02, { r: 0.03, b: 0.016, part: 'cb' });
    up.name = 'CbUpper';
    K.pbox(g, 0.88, UP_H - 0.055, 0.022, paint, 0, UP_Y, 0.462, { r: 0.02, b: 0.008, part: 'cb' });
    [-0.452, 0.452].forEach(function (x) {
      [UP_Y - 0.11, UP_Y + 0.11].forEach(function (y) {
        K.cyl(g, 0.016, 0.016, 0.07, M.steelDark, x, y, 0.452, { seg: 12, cast: false });
      });
    });
    K.decal(g, K.tex('warnWhite'), 0.24, 0.108, 0.06, UP_Y + 0.06, 0.476, { part: 'cb' });
    K.decal(g, K.tex('warnYellow'), 0.20, 0.077, 0.06, UP_Y - 0.07, 0.476, { part: 'cb' });
    K.decal(g, K.tex('labelStrip'), 0.14, 0.036, -0.28, UP_Y - 0.07, 0.476, { part: 'cb' });
    K.decal(g, K.tex('warnYellow'), 0.185, 0.07, -0.30, UP_Y + 0.09, 0.476, { part: 'cb' });
    // right-edge D handle + latch
    K.handle(g, [0.425, UP_Y - 0.085, 0.478], [0.425, UP_Y + 0.075, 0.478], [0, 0, 1], 0.034, 0.009, M.dark);
    K.pbox(g, 0.03, 0.07, 0.02, M.dark, 0.40, UP_Y, 0.472, { r: 0.006, b: 0.004, part: 'cb', cast: false });
    [-0.40, 0.40].forEach(function (x) { K.screw(g, x, UP_Y + 0.14, 0.476, 0.008); K.screw(g, x, UP_Y - 0.14, 0.476, 0.008); });
    K.screw(g, 0.0, UP_Y + 0.14, 0.476, 0.008); K.screw(g, 0.0, UP_Y - 0.14, 0.476, 0.008);

    // lower Cb box
    const lo = K.pbox(g, 0.96, LO_H, 0.98, paint, 0, LO_Y, -0.03, { r: 0.03, b: 0.016, part: 'cb' });
    lo.name = 'CbLower';
    K.pbox(g, 0.88, LO_H - 0.055, 0.022, paint, 0, LO_Y, 0.462, { r: 0.02, b: 0.008, part: 'cb' });
    K.pbox(g, 0.012, LO_H - 0.055, 0.03, M.greyPanel, -0.395, LO_Y, 0.468, { r: 0.003, b: 0.003, part: 'cb', cast: false }); // door seam
    [-0.452, 0.452].forEach(function (x) {
      [LO_Y - 0.17, LO_Y + 0.17].forEach(function (y) { K.cyl(g, 0.016, 0.016, 0.07, M.steelDark, x, y, 0.452, { seg: 12, cast: false }); });
    });
    const vent = new THREE.Mesh(new THREE.PlaneGeometry(0.20, 0.12), K.perfMat('perfGrille', 4, 2.5));
    vent.position.set(-0.30, LO_Y + 0.10, 0.474); vent.userData.part = 'cb'; g.add(vent);
    K.decal(g, K.tex('labelStrip'), 0.13, 0.034, -0.28, LO_Y + 0.245, 0.476, { part: 'cb' });
    K.decal(g, K.tex('danger'), 0.24, 0.12, 0.13, LO_Y + 0.10, 0.476, { part: 'cb' });
    K.decal(g, K.tex('warnYellow'), 0.20, 0.077, 0.13, LO_Y - 0.05, 0.476, { part: 'cb' });
    K.decal(g, K.tex('lamKiyo'), 0.30, 0.066, -0.24, LO_Y - 0.19, 0.476, { part: 'cb' });
    [-0.40, 0.0, 0.40].forEach(function (x) { K.screw(g, x, LO_Y + 0.255, 0.476, 0.008); K.screw(g, x, LO_Y - 0.26, 0.476, 0.008); });
    K.pbox(g, 0.03, 0.08, 0.02, M.dark, 0.41, LO_Y, 0.472, { r: 0.006, b: 0.004, part: 'cb', cast: false });

    /* ================= right lift rail column ================= */
    const rail = K.pbox(g, 0.20, 2.36, 0.72, paint, 0.62, 1.30, -0.02, { r: 0.02, b: 0.012, part: 'liftRail' });
    rail.name = 'LiftRail';
    K.pbox(g, 0.20, 2.30, 0.05, paint, 0.62, 1.30, 0.355, { r: 0.012, b: 0.008, part: 'liftRail' });
    [0.565, 0.675].forEach(function (x) {
      K.pbox(g, 0.024, 1.62, 0.012, M.black, x, 1.30, 0.382, { r: 0.004, b: 0.003, part: 'liftRail', cast: false });
    });
    // motor / sensor box at the upper/lower tier junction
    K.pbox(g, 0.30, 0.36, 0.32, paint, 0.64, 1.72, 0.52, { r: 0.04, b: 0.016, part: 'liftRail' });
    K.pbox(g, 0.24, 0.10, 0.02, M.greyPanel, 0.64, 1.57, 0.685, { r: 0.02, b: 0.006, part: 'liftRail', cast: false });
    K.tube(g, [[0.64, 1.54, 0.68], [0.64, 1.44, 0.70], [0.63, 1.30, 0.66], [0.62, 1.10, 0.60], [0.62, 0.96, 0.52]], 0.018, M.steelDark, { segLen: 0.12 });
    // bottom control box
    const ctl = K.pbox(g, 0.34, 0.73, 0.30, paint, 0.60, 0.585, 0.35, { r: 0.03, b: 0.014, part: 'liftRail' });
    ctl.name = 'RailControlBox';
    const cv = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.15), K.perfMat('perfGrille', 5, 3));
    cv.position.set(0.60, 0.80, 0.503); g.add(cv);
    K.decal(g, K.tex('plateRail'), 0.17, 0.053, 0.60, 0.64, 0.505);
    K.mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 12).rotateX(Math.PI / 2), M.ledGreen, 0.53, 0.545, 0.505, { parent: g, cast: false });
    K.mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 12).rotateX(Math.PI / 2), M.ledAmber, 0.57, 0.545, 0.505, { parent: g, cast: false });
    K.pbox(g, 0.14, 0.05, 0.02, M.greyPanel, 0.60, 0.40, 0.503, { r: 0.008, b: 0.005, cast: false });
    K.decal(g, K.tex('cautionGen'), 0.16, 0.08, 0.60, 0.30, 0.505);
    K.pbox(g, 0.24, 0.05, 0.36, M.steelDark, 0.60, 0.035, 0.42, { r: 0.01, b: 0.008 });
    K.lathe(g, [[0.001, 0.0], [0.045, 0.0], [0.045, 0.03], [0.028, 0.03], [0.028, 0.07], [0.001, 0.07]], 20, M.steel, 0.60, 0.06, 0.585);
    K.lathe(g, [[0.001, 0.0], [0.036, 0.0], [0.036, 0.022], [0.001, 0.022]], 20, M.red, 0.60, 0.13, 0.585);

    /* ================= lower open frame (y 0..0.85) ================= */
    K.b(g, 0.94, 0.06, 0.94, M.dark, 0, 0.03, -0.03);
    K.pbox(g, 0.96, 0.05, 0.94, paint, 0, 0.825, -0.02, { r: 0.015, b: 0.01 });
    const colL = K.pbox(g, 0.12, 0.80, 0.26, paint, -0.42, 0.45, 0.33, { r: 0.02, b: 0.012, part: 'cb' });
    const colR = K.pbox(g, 0.10, 0.80, 0.26, paint, 0.36, 0.45, 0.32, { r: 0.02, b: 0.012, part: 'cb' });
    const pL = new THREE.Mesh(new THREE.PlaneGeometry(0.095, 0.72), K.perfMat('perfWhite', 1.6, 12));
    pL.position.set(-0.42, 0.45, 0.462); g.add(pL);
    const pR = new THREE.Mesh(new THREE.PlaneGeometry(0.078, 0.72), K.perfMat('perfWhite', 1.3, 12));
    pR.position.set(0.36, 0.45, 0.452); g.add(pR);
    K.pbox(g, 0.03, 0.80, 0.90, paint, -0.48, 0.45, -0.02, { r: 0.01, b: 0.008 });
    K.pbox(g, 0.03, 0.80, 0.90, paint, 0.48, 0.45, -0.02, { r: 0.01, b: 0.008 });
    K.b(g, 0.90, 0.78, 0.025, M.innerDark, 0, 0.44, -0.49);

    /* ---- dark lower chamber body + turbo pump + pipes + Bias Match ---- */
    const core = new THREE.Group(); g.add(core); out.core = core;
    K.lathe(core, [[0.001, 0.44], [0.23, 0.44], [0.23, 0.47], [0.315, 0.52], [0.315, 0.79], [0.345, 0.79], [0.345, 0.83], [0.001, 0.83]], 40, M.innerDark, 0, 0, -0.10, { part: 'cb' });
    K.torus(core, 0.318, 0.009, M.steelDark, 0, 0.60, -0.10, { rx: Math.PI / 2 });
    K.torus(core, 0.318, 0.009, M.steelDark, 0, 0.71, -0.10, { rx: Math.PI / 2 });
    K.cyl(core, 0.318, 0.318, 0.035, M.greyPanel, 0, 0.655, -0.10, { seg: 40, open: true, cast: false });
    // turbo pump
    K.lathe(core, [[0.001, 0.10], [0.175, 0.10], [0.175, 0.155], [0.125, 0.175], [0.125, 0.25], [0.20, 0.29], [0.20, 0.44], [0.001, 0.44]], 36, M.aluDark, 0.02, 0, -0.17, { part: 'turbopump' });
    [0.125, 0.165, 0.205].forEach(function (y) { K.torus(core, 0.14, 0.014, M.steelDark, 0.02, y, -0.17, { rx: Math.PI / 2, cast: false }); });
    K.torus(core, 0.185, 0.012, M.steel, 0.02, 0.31, -0.17, { rx: Math.PI / 2, cast: false });
    K.tube(core, [[0.02, 0.10, -0.17], [-0.05, 0.06, -0.22], [-0.16, 0.055, -0.30]], 0.03, M.steelDark, { segLen: 0.1 });

    // insulated pipes (TubeGeometry, grey thermal wrap)
    K.tube(core, [[-0.37, 0.79, 0.08], [-0.32, 0.66, 0.10], [-0.26, 0.46, 0.06], [-0.22, 0.24, -0.04], [-0.14, 0.14, -0.16]], 0.048, M.insulation, { segLen: 0.05, radial: 12, part: 'pipe' });
    K.tube(core, [[-0.20, 0.80, -0.12], [-0.17, 0.62, -0.04], [-0.07, 0.45, 0.02], [0.0, 0.34, -0.05]], 0.036, M.insulation, { segLen: 0.05, radial: 12, part: 'pipe' });
    K.tube(core, [[-0.30, 0.56, 0.09], [-0.27, 0.40, 0.10], [-0.25, 0.26, 0.06]], 0.026, M.insulation, { segLen: 0.05, radial: 10 });
    K.tube(core, [[0.31, 0.73, 0.10], [0.30, 0.55, 0.16], [0.32, 0.40, 0.10], [0.29, 0.26, 0.02], [0.24, 0.18, -0.04]], 0.02, M.steel, { segLen: 0.04, radial: 10 });
    [[-0.31, 0.57, 0.105], [-0.26, 0.40, 0.075], [0.30, 0.50, 0.135]].forEach(function (p) {
      K.lathe(core, [[0.001, 0], [0.034, 0], [0.034, 0.05], [0.02, 0.06], [0.02, 0.09], [0.001, 0.09]], 16, M.brass, p[0], p[1] - 0.045, p[2]);
    });
    const cables = [
      [[0.24, 0.10, 0.28], [0.20, 0.30, 0.06], [0.10, 0.42, -0.06]],
      [[0.28, 0.10, 0.30], [0.22, 0.32, 0.02], [0.14, 0.40, -0.10]],
      [[0.20, 0.10, 0.32], [0.16, 0.26, 0.10], [0.05, 0.36, -0.02]]
    ];
    cables.forEach(function (pts, i) {
      K.tube(core, [pts[0], [pts[1][0] + 0.01 * i, pts[1][1], pts[1][2]], pts[2]], 0.013, M.rubber, { segLen: 0.08, radial: 8 });
    });

    // ===== Bias Match (round stack, inner lower frame, Ø ~55~60% of stack) =====
    const bm = new THREE.Group(); bm.position.set(0.08, 0.06, -0.10); bm.name = 'BiasMatch'; core.add(bm); out.biasMatch = bm;
    K.lathe(bm, [[0.001, 0.29], [0.19, 0.29], [0.19, 0.32], [0.235, 0.335], [0.235, 0.372], [0.001, 0.372]], 44, M.black, 0, 0, 0, { part: 'biasMatch' });
    K.lathe(bm, [[0.232, 0.372], [0.25, 0.378], [0.25, 0.488], [0.232, 0.494]], 44, M.maroon, 0, 0, 0, { part: 'biasMatch' });
    K.lathe(bm, [[0.001, 0.49], [0.22, 0.49], [0.22, 0.64], [0.19, 0.662], [0.19, 0.72], [0.001, 0.72]], 44, M.innerDark, 0, 0, 0, { part: 'biasMatch' });
    K.torus(bm, 0.245, 0.010, M.steel, 0, 0.385, 0, { rx: Math.PI / 2 });
    K.torus(bm, 0.245, 0.010, M.steel, 0, 0.478, 0, { rx: Math.PI / 2 });
    K.torus(bm, 0.195, 0.008, M.steelDark, 0, 0.665, 0, { rx: Math.PI / 2 });
    K.decal(bm, K.tex('warnYellow'), 0.19, 0.075, 0, 0.60, 0.223, { part: 'biasMatch' });
    K.decal(bm, K.tex('labelStrip'), 0.20, 0.05, 0, 0.435, 0.254, { part: 'biasMatch' });
    // thick grey insulated pipe descending on the left of the lower frame (signature of the drawing)
    K.tube(core, [[-0.385, 0.82, 0.30], [-0.38, 0.68, 0.40], [-0.35, 0.52, 0.36], [-0.31, 0.34, 0.24], [-0.26, 0.16, 0.12]], 0.05, M.insulation, { segLen: 0.05, radial: 12, part: 'pipe' });
    [-0.42, 0.0, 0.42].forEach(function (dx) {
      K.torus(core, 0.052, 0.008, M.greyPanel, -0.38 + dx * 0.05, 0.62, 0.39, { cast: false });
    });
    K.tube(core, [[0.10, 0.77, -0.08], [0.06, 0.80, -0.12], [0.02, 0.81, -0.18]], 0.02, M.redCable, { segLen: 0.08 });
    K.tube(core, [[0.10, 0.36, 0.12], [0.04, 0.20, 0.26], [-0.10, 0.10, 0.46], [-0.20, 0.12, 0.66], [-0.22, 0.16, 0.86]], 0.016, M.copper, { segLen: 0.08, radial: 10 });

    /* ================= GEN cover + LVBP / HVBP generators ================= */
    const genRoot = new THREE.Group(); g.add(genRoot);
    K.b(genRoot, 0.66, 0.04, 0.80, M.black, -0.30, 0.02, 0.89);
    K.b(genRoot, 0.66, 0.44, 0.02, M.innerDark, -0.30, 0.24, 0.505);
    K.b(genRoot, 0.02, 0.5, 0.78, M.innerDark, 0.04, 0.27, 0.89);

    // ---- LVBP : Advanced Energy Apex 1513 (dark 3U rack) ----
    const lv = new THREE.Group(); lv.name = 'GEN_LVBP'; genRoot.add(lv); out.genLvbp = lv;
    K.pbox(lv, 0.44, 0.21, 0.55, M.dark, -0.21, 0.16, 0.80, { r: 0.02, b: 0.01, part: 'lvbp' });
    K.decal(lv, K.tex('apexFace'), 0.44, 0.21, -0.21, 0.16, 1.077, { part: 'lvbp' });
    K.cyl(lv, 0.028, 0.028, 0.05, M.steel, -0.22, 0.095, 1.10, { rx: Math.PI / 2, seg: 18, part: 'lvbp' });
    K.cyl(lv, 0.017, 0.017, 0.055, M.brass, -0.22, 0.095, 1.105, { rx: Math.PI / 2, seg: 14, part: 'lvbp' });
    K.handle(lv, [-0.40, 0.085, 1.078], [-0.03, 0.085, 1.078], [0, 0, 1], 0.035, 0.008, M.steelDark);
    [-0.06, -0.10].forEach(function (x) { K.cyl(lv, 0.018, 0.018, 0.04, M.brass, x, 0.235, 1.085, { rx: Math.PI / 2, seg: 14, part: 'lvbp' }); });
    K.pbox(lv, 0.40, 0.035, 0.02, M.black, -0.21, 0.275, 1.07, { r: 0.005, b: 0.004, part: 'lvbp' });
    for (let i = 0; i < 5; i++) K.pbox(lv, 0.34, 0.02, 0.012, M.aluDark, -0.21, 0.30, 0.60 + i * 0.07, { r: 0.004, b: 0.003, cast: false });

    // ---- HVBP : Lam 853-800838-010 RF generator (silver sheet-metal) ----
    const hv = new THREE.Group(); hv.name = 'GEN_HVBP'; genRoot.add(hv); out.genHvbp = hv;
    K.pbox(hv, 0.46, 0.25, 0.56, M.alu, -0.21, 0.165, 0.805, { r: 0.02, b: 0.012, part: 'hvbp' });
    K.decal(hv, K.tex('lamRfFace'), 0.46, 0.25, -0.21, 0.165, 1.087, { part: 'hvbp' });
    [-0.42, 0.0].forEach(function (x) {
      [0.56, 1.05].forEach(function (z) {
        K.torus(hv, 0.024, 0.007, M.steel, x, 0.315, z, { part: 'hvbp', ry: Math.PI / 4 });
      });
    });
    K.cyl(hv, 0.034, 0.034, 0.05, M.steel, -0.21, 0.17, 1.115, { rx: Math.PI / 2, seg: 18, part: 'hvbp' });
    K.cyl(hv, 0.02, 0.02, 0.06, M.brass, -0.21, 0.17, 1.12, { rx: Math.PI / 2, seg: 14, part: 'hvbp' });
    K.pbox(hv, 0.09, 0.07, 0.02, M.steelDark, -0.10, 0.19, 1.095, { r: 0.01, b: 0.005, part: 'hvbp' });

    // cavity cables
    K.tube(genRoot, [[-0.42, 0.16, 1.0], [-0.52, 0.2, 0.82], [-0.48, 0.33, 0.62], [-0.36, 0.36, 0.5]], 0.014, M.copper, { segLen: 0.08 });
    K.tube(genRoot, [[-0.05, 0.27, 0.92], [-0.02, 0.34, 0.75], [0.0, 0.30, 0.60], [0.02, 0.34, 0.50]], 0.018, M.redCable, { segLen: 0.08 });
    [[[-0.40, 0.06, 1.0], [-0.50, 0.06, 0.78], [-0.38, 0.12, 0.55], [-0.26, 0.22, 0.48]], [[-0.36, 0.05, 1.02], [-0.46, 0.05, 0.80], [-0.33, 0.10, 0.58], [-0.22, 0.18, 0.49]], [[-0.44, 0.05, 0.98], [-0.53, 0.05, 0.76], [-0.42, 0.11, 0.52], [-0.30, 0.20, 0.47]]].forEach(function (pts) {
      K.tube(genRoot, pts, 0.012, M.rubber, { segLen: 0.08, radial: 8 });
    });

    // ---- detachable GEN cover (L-shaped, slim double front wall, ear bracket) ----
    const cover = new THREE.Group(); cover.name = 'GENCover'; genRoot.add(cover); out.cover = cover;
    K.pbox(cover, 0.66, 0.54, 0.02, paint, -0.30, 0.29, 0.512, { r: 0.02, b: 0.008, part: 'genCover' });   // back wall (faces chamber frame)
    K.pbox(cover, 0.68, 0.56, 0.035, paint, -0.30, 0.30, 1.283, { r: 0.03, b: 0.012, part: 'genCover' });
    K.pbox(cover, 0.56, 0.46, 0.024, paint, -0.30, 0.29, 1.31, { r: 0.025, b: 0.011, part: 'genCover' });  // slim double-wall pocket
    K.pbox(cover, 0.035, 0.56, 0.80, paint, -0.635, 0.30, 0.885, { r: 0.03, b: 0.012, part: 'genCover' });
    K.pbox(cover, 0.40, 0.032, 0.80, paint, -0.435, 0.605, 0.885, { r: 0.03, b: 0.012, part: 'genCover' });
    K.pbox(cover, 0.27, 0.032, 0.26, paint, -0.10, 0.605, 1.155, { r: 0.03, b: 0.012, part: 'genCover' });
    K.pbox(cover, 0.25, 0.05, 0.022, paint, -0.10, 0.61, 1.02, { r: 0.008, b: 0.006, part: 'genCover' });
    K.pbox(cover, 0.02, 0.54, 0.05, paint, 0.028, 0.30, 1.26, { r: 0.006, b: 0.004, part: 'genCover' });
    // ear bracket at the top-right corner (mates with chamber frame)
    K.pbox(cover, 0.12, 0.06, 0.06, paint, -0.045, 0.623, 1.20, { r: 0.02, b: 0.012, part: 'genCover' });
    K.screw(cover, -0.045, 0.655, 1.225, 0.01);
    // silver U handles
    K.handle(cover, [-0.055, 0.12, 1.325], [-0.055, 0.40, 1.325], [0, 0, 1], 0.055, 0.011, M.steel);
    K.handle(cover, [-0.655, 0.12, 0.98], [-0.655, 0.40, 0.98], [-1, 0, 0], 0.055, 0.011, M.steel);
    K.pbox(cover, 0.05, 0.03, 0.02, M.steelDark, -0.02, 0.555, 1.30, { r: 0.006, b: 0.004 });
    K.pbox(cover, 0.05, 0.03, 0.02, M.steelDark, -0.635, 0.555, 1.18, { r: 0.006, b: 0.004 });

    /* ---- neck to VTM (slit valve) at the back ---- */
    const neck = new THREE.Group(); g.add(neck);
    K.pbox(neck, 0.56, 0.46, 0.42, M.greyPanel, 0, 1.30, -0.70, { r: 0.04, b: 0.02 });
    K.pbox(neck, 0.34, 0.16, 0.05, M.dark, 0, 1.30, -0.925, { r: 0.015, b: 0.008 });
    K.pbox(neck, 0.06, 0.22, 0.16, M.steelDark, 0.22, 1.30, -0.90, { r: 0.012, b: 0.008 });
    K.cyl(neck, 0.045, 0.045, 0.14, M.aluDark, 0.30, 1.30, -0.90, { seg: 18 });

    /* ---- overhead cable loop (hero Cb precision view only, like the 2D drawing) ---- */
    if (opts.overheadCables) {
      const cab = new THREE.Group(); g.add(cab);
      K.tube(cab, [[0.30, 3.25, -0.10], [0.42, 2.85, 0.18], [0.56, 2.42, 0.42], [0.64, 2.02, 0.52], [0.64, 1.90, 0.545]], 0.032, M.rubber, { segLen: 0.09, radial: 12 });
      K.tube(cab, [[-0.05, 3.30, -0.20], [0.16, 2.92, 0.08], [0.44, 2.58, 0.36], [0.60, 2.30, 0.50]], 0.042, M.greyPanel, { segLen: 0.08, radial: 12 });
      K.tube(cab, [[0.62, 2.10, 0.44], [0.66, 1.86, 0.60], [0.66, 1.62, 0.55], [0.64, 1.56, 0.50]], 0.02, M.steel, { segLen: 0.08, radial: 10 });
    }

    /* ---- callouts (same labels as the approved 2D drawing) ---- */
    out.callouts = [
      { p: [-0.47, 2.16, 0.42], t: 'TCP Match', s: 'Top RF match — flat box', left: true },
      { p: [-0.48, 1.26, 0.42], t: 'Cb (3-Stack Chamber)', s: '3단 오프화이트 챔버 커버', left: true },
      { p: [-0.12, 0.60, 0.20], t: 'Bias Match', s: 'Inner Lower Frame', left: true },
      { p: [0.0, 0.56, 1.33], t: 'GEN Cover', s: 'LVBP / HVBP' }
    ];

    out.height = TOP;
    return out;
  }

  global.KiyoCb = { build: build };
})(window);
