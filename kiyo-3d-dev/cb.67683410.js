/* =====================================================================
   Kiyo 3D — Cb Process Chamber Tower  (1:1 with approved 2D drawing
   kiyo-cb-gen-2d.png : TCP Match / Cb 3-stack / Bias Match / GEN cover)
   Local frame: origin at floor, +Z = maintenance face (front), +X right
   ===================================================================== */
(function (global) {
  'use strict';
  const K = global.KiyoKit;
  const M = K.M;

  function build(version) {
    const V = version;
    K.init();
    const paint = M[V.paint] || M.white;
    const g = new THREE.Group();
    g.name = 'CbTower';
    const out = { group: g };

    /* ================= upper stack ================= */
    // TCP Match — flat box, clean top (no fan / hose), corner brackets
    const tcp = K.pbox(g, 0.94, 0.48, 0.92, paint, 0, 2.07, -0.01, { r: 0.03, b: 0.016, part: 'tcpMatch' });
    tcp.name = 'TCPMatch';
    K.pbox(g, 0.86, 0.022, 0.84, paint, 0, 2.318, -0.01, { r: 0.02, b: 0.008, part: 'tcpMatch' });
    [-0.385, 0.385].forEach(function (x) {
      K.pbox(g, 0.075, 0.03, 0.09, M.steelDark, x, 2.343, 0.33, { r: 0.01, b: 0.006, part: 'tcpMatch' });
      K.screw(g, x, 2.36, 0.33, 0.011);
    });
    // TCP Match front door with seam + latch
    K.pbox(g, 0.88, 0.42, 0.022, paint, 0, 2.07, 0.462, { r: 0.02, b: 0.008, part: 'tcpMatch' });
    K.decal(g, K.tex('warnYellow'), 0.30, 0.115, -0.26, 2.17, 0.476, { part: 'tcpMatch' });
    K.decal(g, K.tex('danger'), 0.30, 0.15, 0.02, 2.14, 0.476, { part: 'tcpMatch' });
    K.pbox(g, 0.035, 0.09, 0.02, M.dark, 0.405, 2.07, 0.472, { r: 0.008, b: 0.004, part: 'tcpMatch' });
    [-0.40, 0.40].forEach(function (x) { K.screw(g, x, 2.27, 0.476, 0.008); K.screw(g, x, 1.88, 0.476, 0.008); });
    // accent stripe (generation colour)
    K.pbox(g, 0.90, 0.022, 0.012, M[V.accentMat] || M.teal, 0, 1.845, 0.462, { r: 0.004, b: 0.003, cast: false });

    // upper Cb box
    const up = K.pbox(g, 0.96, 0.39, 0.96, paint, 0, 1.635, -0.02, { r: 0.03, b: 0.016, part: 'cb' });
    up.name = 'CbUpper';
    K.pbox(g, 0.88, 0.335, 0.022, paint, 0, 1.635, 0.462, { r: 0.02, b: 0.008, part: 'cb' });
    // hinge knuckles
    [-0.452, 0.452].forEach(function (x) {
      [1.52, 1.74].forEach(function (y) {
        K.cyl(g, 0.016, 0.016, 0.07, M.steelDark, x, y, 0.452, { seg: 12, cast: false });
      });
    });
    K.decal(g, K.tex('warnWhite'), 0.31, 0.14, 0.08, 1.70, 0.476, { part: 'cb' });
    K.decal(g, K.tex('warnYellow'), 0.26, 0.10, 0.08, 1.555, 0.476, { part: 'cb' });
    K.decal(g, K.tex('labelStrip'), 0.17, 0.042, -0.29, 1.565, 0.476, { part: 'cb' });
    K.decal(g, K.tex('warnYellow'), 0.23, 0.088, -0.30, 1.735, 0.476, { part: 'cb' });
    K.pbox(g, 0.03, 0.07, 0.02, M.dark, 0.41, 1.635, 0.472, { r: 0.006, b: 0.004, part: 'cb', cast: false });
    [-0.40, 0.40].forEach(function (x) { K.screw(g, x, 1.775, 0.476, 0.008); K.screw(g, x, 1.495, 0.476, 0.008); });
    K.screw(g, 0.0, 1.775, 0.476, 0.008); K.screw(g, 0.0, 1.495, 0.476, 0.008);

    // lower Cb box
    const lo = K.pbox(g, 0.96, 0.59, 0.98, paint, 0, 1.145, -0.03, { r: 0.03, b: 0.016, part: 'cb' });
    lo.name = 'CbLower';
    K.pbox(g, 0.88, 0.535, 0.022, paint, 0, 1.145, 0.462, { r: 0.02, b: 0.008, part: 'cb' });
    K.pbox(g, 0.012, 0.535, 0.03, M.greyPanel, -0.395, 1.145, 0.468, { r: 0.003, b: 0.003, part: 'cb', cast: false }); // door seam
    [-0.452, 0.452].forEach(function (x) {
      [0.96, 1.33].forEach(function (y) { K.cyl(g, 0.016, 0.016, 0.07, M.steelDark, x, y, 0.452, { seg: 12, cast: false }); });
    });
    // perforated vent patch (left)
    const vent = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.15), K.perfMat('perfGrille', 5, 3));
    vent.position.set(-0.30, 1.245, 0.474); vent.userData.part = 'cb'; g.add(vent);
    K.decal(g, K.tex('labelStrip'), 0.16, 0.04, -0.30, 1.39, 0.476, { part: 'cb' });
    K.decal(g, K.tex('danger'), 0.31, 0.155, 0.13, 1.25, 0.476, { part: 'cb' });
    K.decal(g, K.tex('warnYellow'), 0.26, 0.10, 0.13, 1.10, 0.476, { part: 'cb' });
    // Lam Kiyo paint mark
    K.decal(g, K.tex('lamKiyo'), 0.34, 0.075, -0.24, 0.955, 0.476, { part: 'cb' });
    [-0.40, 0.0, 0.40].forEach(function (x) { K.screw(g, x, 1.40, 0.476, 0.008); K.screw(g, x, 0.885, 0.476, 0.008); });
    K.pbox(g, 0.03, 0.08, 0.02, M.dark, 0.41, 1.145, 0.472, { r: 0.006, b: 0.004, part: 'cb', cast: false });

    /* ================= right lift rail column ================= */
    const rail = K.pbox(g, 0.20, 2.36, 0.72, paint, 0.62, 1.30, -0.02, { r: 0.02, b: 0.012, part: 'liftRail' });
    rail.name = 'LiftRail';
    K.pbox(g, 0.20, 2.30, 0.05, paint, 0.62, 1.30, 0.355, { r: 0.012, b: 0.008, part: 'liftRail' });
    [0.565, 0.675].forEach(function (x) {
      K.pbox(g, 0.024, 1.62, 0.012, M.black, x, 1.30, 0.382, { r: 0.004, b: 0.003, part: 'liftRail', cast: false });
    });
    // top motor housing
    K.pbox(g, 0.30, 0.36, 0.32, paint, 0.64, 1.72, 0.52, { r: 0.04, b: 0.016, part: 'liftRail' });
    K.pbox(g, 0.24, 0.10, 0.02, M.greyPanel, 0.64, 1.57, 0.685, { r: 0.02, b: 0.006, part: 'liftRail', cast: false });
    // conduit from motor housing down along rail
    K.tube(g, [[0.64, 1.54, 0.68], [0.64, 1.44, 0.70], [0.63, 1.30, 0.66], [0.62, 1.10, 0.60], [0.62, 0.96, 0.52]], 0.018, M.steelDark, { segLen: 0.12 });
    // bottom control box
    const ctl = K.pbox(g, 0.34, 0.73, 0.30, paint, 0.60, 0.585, 0.35, { r: 0.03, b: 0.014, part: 'liftRail' });
    ctl.name = 'RailControlBox';
    const cv = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.15), K.perfMat('perfGrille', 5, 3));
    cv.position.set(0.60, 0.80, 0.503); g.add(cv);
    K.decal(g, K.tex('plateRail'), 0.20, 0.062, 0.60, 0.64, 0.505);
    K.mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 12).rotateX(Math.PI / 2), M.ledGreen, 0.53, 0.545, 0.505, { parent: g, cast: false });
    K.mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 12).rotateX(Math.PI / 2), M.ledAmber, 0.57, 0.545, 0.505, { parent: g, cast: false });
    K.pbox(g, 0.14, 0.05, 0.02, M.greyPanel, 0.60, 0.40, 0.503, { r: 0.008, b: 0.005, cast: false });
    K.decal(g, K.tex('cautionGen'), 0.20, 0.10, 0.60, 0.30, 0.505);
    // foot plate + valve
    K.pbox(g, 0.24, 0.05, 0.36, M.steelDark, 0.60, 0.035, 0.42, { r: 0.01, b: 0.008 });
    K.lathe(g, [[0.001, 0.0], [0.045, 0.0], [0.045, 0.03], [0.028, 0.03], [0.028, 0.07], [0.001, 0.07]], 20, M.steel, 0.60, 0.06, 0.585);
    K.lathe(g, [[0.001, 0.0], [0.036, 0.0], [0.036, 0.022], [0.001, 0.022]], 20, M.red, 0.60, 0.13, 0.585);

    /* ================= lower open frame (y 0..0.85) ================= */
    K.b(g, 0.94, 0.06, 0.94, M.dark, 0, 0.03, -0.03);                    // base frame
    K.pbox(g, 0.96, 0.05, 0.94, paint, 0, 0.825, -0.02, { r: 0.015, b: 0.01 }); // top cross beam
    // front columns (white perforated posts)
    const colL = K.pbox(g, 0.12, 0.80, 0.26, paint, -0.42, 0.45, 0.33, { r: 0.02, b: 0.012, part: 'cb' });
    const colR = K.pbox(g, 0.10, 0.80, 0.26, paint, 0.36, 0.45, 0.32, { r: 0.02, b: 0.012, part: 'cb' });
    const pL = new THREE.Mesh(new THREE.PlaneGeometry(0.095, 0.72), K.perfMat('perfWhite', 1.6, 12));
    pL.position.set(-0.42, 0.45, 0.462); g.add(pL);
    const pR = new THREE.Mesh(new THREE.PlaneGeometry(0.078, 0.72), K.perfMat('perfWhite', 1.3, 12));
    pR.position.set(0.36, 0.45, 0.452); g.add(pR);
    // side panels + back wall
    K.pbox(g, 0.03, 0.80, 0.90, paint, -0.48, 0.45, -0.02, { r: 0.01, b: 0.008 });
    K.pbox(g, 0.03, 0.80, 0.90, paint, 0.48, 0.45, -0.02, { r: 0.01, b: 0.008 });
    K.b(g, 0.90, 0.78, 0.025, M.innerDark, 0, 0.44, -0.49);

    /* ---- dark lower chamber body + turbo pump + pipes + Bias Match ---- */
    const core = new THREE.Group(); g.add(core); out.core = core;
    // chamber lower cylinder
    K.lathe(core, [[0.001, 0.44], [0.23, 0.44], [0.23, 0.47], [0.315, 0.52], [0.315, 0.79], [0.345, 0.79], [0.345, 0.83], [0.001, 0.83]], 40, M.innerDark, 0, 0, -0.10, { part: 'cb' });
    K.torus(core, 0.318, 0.009, M.steelDark, 0, 0.60, -0.10, { rx: Math.PI / 2 });
    K.torus(core, 0.318, 0.009, M.steelDark, 0, 0.71, -0.10, { rx: Math.PI / 2 });
    // label band on chamber cylinder
    K.cyl(core, 0.318, 0.318, 0.035, M.greyPanel, 0, 0.655, -0.10, { seg: 40, open: true, cast: false });
    // turbo pump (Lathe multi-stage) below chamber
    K.lathe(core, [[0.001, 0.10], [0.175, 0.10], [0.175, 0.155], [0.125, 0.175], [0.125, 0.25], [0.20, 0.29], [0.20, 0.44], [0.001, 0.44]], 36, M.aluDark, 0.02, 0, -0.17, { part: 'turbopump' });
    [0.125, 0.165, 0.205].forEach(function (y) { K.torus(core, 0.14, 0.014, M.steelDark, 0.02, y, -0.17, { rx: Math.PI / 2, cast: false }); });
    K.torus(core, 0.185, 0.012, M.steel, 0.02, 0.31, -0.17, { rx: Math.PI / 2, cast: false });
    K.tube(core, [[0.02, 0.10, -0.17], [-0.05, 0.06, -0.22], [-0.16, 0.055, -0.30]], 0.03, M.steelDark, { segLen: 0.1 }); // backing line

    // insulated pipes (TubeGeometry, grey thermal wrap)
    K.tube(core, [[-0.37, 0.79, 0.08], [-0.32, 0.66, 0.10], [-0.26, 0.46, 0.06], [-0.22, 0.24, -0.04], [-0.14, 0.14, -0.16]], 0.048, M.insulation, { segLen: 0.05, radial: 12, part: 'pipe' });
    K.tube(core, [[-0.20, 0.80, -0.12], [-0.17, 0.62, -0.04], [-0.07, 0.45, 0.02], [0.0, 0.34, -0.05]], 0.036, M.insulation, { segLen: 0.05, radial: 12, part: 'pipe' });
    K.tube(core, [[-0.30, 0.56, 0.09], [-0.27, 0.40, 0.10], [-0.25, 0.26, 0.06]], 0.026, M.insulation, { segLen: 0.05, radial: 10 });
    // stainless braided hose coil
    K.tube(core, [[0.31, 0.73, 0.10], [0.30, 0.55, 0.16], [0.32, 0.40, 0.10], [0.29, 0.26, 0.02], [0.24, 0.18, -0.04]], 0.02, M.steel, { segLen: 0.04, radial: 10 });
    // brass fittings / valve bodies
    [[-0.31, 0.57, 0.105], [-0.26, 0.40, 0.075], [0.30, 0.50, 0.135]].forEach(function (p) {
      K.lathe(core, [[0.001, 0], [0.034, 0], [0.034, 0.05], [0.02, 0.06], [0.02, 0.09], [0.001, 0.09]], 16, M.brass, p[0], p[1] - 0.045, p[2]);
    });
    // cable bundle (black tubes)
    const cables = [
      [[0.24, 0.10, 0.28], [0.20, 0.30, 0.06], [0.10, 0.42, -0.06]],
      [[0.28, 0.10, 0.30], [0.22, 0.32, 0.02], [0.14, 0.40, -0.10]],
      [[0.20, 0.10, 0.32], [0.16, 0.26, 0.10], [0.05, 0.36, -0.02]]
    ];
    cables.forEach(function (pts, i) {
      K.tube(core, [pts[0], [pts[1][0] + 0.01 * i, pts[1][1], pts[1][2]], pts[2]], 0.013, M.rubber, { segLen: 0.08, radial: 8 });
    });

    // ===== Bias Match (round stack, inner lower frame) =====
    const bm = new THREE.Group(); bm.position.set(0.07, 0, -0.05); bm.name = 'BiasMatch'; core.add(bm); out.biasMatch = bm;
    K.lathe(bm, [[0.001, 0.30], [0.165, 0.30], [0.165, 0.325], [0.205, 0.34], [0.205, 0.372], [0.001, 0.372]], 40, M.black, 0, 0, 0, { part: 'biasMatch' });
    K.lathe(bm, [[0.202, 0.372], [0.218, 0.378], [0.218, 0.486], [0.202, 0.492]], 40, M.maroon, 0, 0, 0, { part: 'biasMatch' });
    K.lathe(bm, [[0.001, 0.49], [0.19, 0.49], [0.19, 0.60], [0.162, 0.622], [0.162, 0.652], [0.001, 0.652]], 40, M.innerDark, 0, 0, 0, { part: 'biasMatch' });
    K.torus(bm, 0.212, 0.010, M.steel, 0, 0.385, 0, { rx: Math.PI / 2 });
    K.torus(bm, 0.212, 0.010, M.steel, 0, 0.478, 0, { rx: Math.PI / 2 });
    K.torus(bm, 0.168, 0.008, M.steelDark, 0, 0.625, 0, { rx: Math.PI / 2 });
    // label on the round body
    K.decal(bm, K.tex('labelStrip'), 0.20, 0.05, 0, 0.435, 0.222, { part: 'biasMatch' });
    // red cable from top into chamber + coax to GEN
    K.tube(core, [[0.07, 0.65, -0.05], [0.06, 0.76, -0.10], [0.02, 0.80, -0.16]], 0.02, M.redCable, { segLen: 0.08 });
    K.tube(core, [[0.07, 0.36, 0.10], [0.03, 0.20, 0.26], [-0.10, 0.10, 0.46], [-0.20, 0.12, 0.66], [-0.22, 0.16, 0.86]], 0.016, M.copper, { segLen: 0.08, radial: 10 });

    /* ================= GEN cover + LVBP / HVBP generators ================= */
    const genRoot = new THREE.Group(); g.add(genRoot);
    // dark cavity shell
    K.b(genRoot, 0.66, 0.04, 0.80, M.black, -0.30, 0.02, 0.89);
    K.b(genRoot, 0.66, 0.58, 0.02, M.innerDark, -0.30, 0.31, 0.505);

    // ---- LVBP : Advanced Energy Apex 1513 (dark 3U rack) ----
    const lv = new THREE.Group(); lv.name = 'GEN_LVBP'; genRoot.add(lv); out.genLvbp = lv;
    K.pbox(lv, 0.44, 0.21, 0.55, M.dark, -0.21, 0.16, 0.80, { r: 0.02, b: 0.01, part: 'lvbp' });
    K.decal(lv, K.tex('apexFace'), 0.44, 0.21, -0.21, 0.16, 1.077, { part: 'lvbp' });
    K.cyl(lv, 0.028, 0.028, 0.05, M.steel, -0.22, 0.095, 1.10, { rx: Math.PI / 2, seg: 18, part: 'lvbp' });
    K.cyl(lv, 0.017, 0.017, 0.055, M.brass, -0.22, 0.095, 1.105, { rx: Math.PI / 2, seg: 14, part: 'lvbp' });
    K.handle(lv, [-0.40, 0.085, 1.078], [-0.03, 0.085, 1.078], [0, 0, 1], 0.035, 0.008, M.steelDark);
    [-0.06, -0.10].forEach(function (x) { K.cyl(lv, 0.018, 0.018, 0.04, M.brass, x, 0.235, 1.085, { rx: Math.PI / 2, seg: 14, part: 'lvbp' }); });
    K.pbox(lv, 0.40, 0.035, 0.02, M.black, -0.21, 0.275, 1.07, { r: 0.005, b: 0.004, part: 'lvbp' });
    // heat sink fins on top
    for (let i = 0; i < 5; i++) K.pbox(lv, 0.34, 0.02, 0.012, M.aluDark, -0.21, 0.30, 0.60 + i * 0.07, { r: 0.004, b: 0.003, cast: false });

    // ---- HVBP : Lam 853-800838-010 RF generator (silver sheet-metal) ----
    const hv = new THREE.Group(); hv.name = 'GEN_HVBP'; genRoot.add(hv); out.genHvbp = hv;
    K.pbox(hv, 0.46, 0.25, 0.56, M.alu, -0.21, 0.165, 0.795, { r: 0.02, b: 0.012, part: 'hvbp' });
    K.decal(hv, K.tex('lamRfFace'), 0.46, 0.25, -0.21, 0.165, 1.077, { part: 'hvbp' });
    [-0.42, 0.0].forEach(function (x) {
      [0.56, 1.05].forEach(function (z) {
        K.torus(hv, 0.024, 0.007, M.steel, x, 0.315, z, { part: 'hvbp', rx: 0, ry: Math.PI / 4 });
      });
    });
    K.cyl(hv, 0.034, 0.034, 0.05, M.steel, -0.21, 0.17, 1.105, { rx: Math.PI / 2, seg: 18, part: 'hvbp' });
    K.cyl(hv, 0.02, 0.02, 0.06, M.brass, -0.21, 0.17, 1.11, { rx: Math.PI / 2, seg: 14, part: 'hvbp' });
    K.pbox(hv, 0.09, 0.07, 0.02, M.steelDark, -0.10, 0.19, 1.085, { r: 0.01, b: 0.005, part: 'hvbp' });

    // cavity cables
    K.tube(genRoot, [[-0.42, 0.16, 1.0], [-0.52, 0.2, 0.82], [-0.48, 0.33, 0.62], [-0.36, 0.36, 0.5]], 0.014, M.copper, { segLen: 0.08 });
    K.tube(genRoot, [[-0.05, 0.27, 0.92], [-0.02, 0.34, 0.75], [0.0, 0.30, 0.60], [0.02, 0.34, 0.50]], 0.018, M.redCable, { segLen: 0.08 });
    [[[-0.40, 0.06, 1.0], [-0.50, 0.06, 0.78], [-0.38, 0.12, 0.55], [-0.26, 0.22, 0.48]], [[-0.36, 0.05, 1.02], [-0.46, 0.05, 0.80], [-0.33, 0.10, 0.58], [-0.22, 0.18, 0.49]], [[-0.44, 0.05, 0.98], [-0.53, 0.05, 0.76], [-0.42, 0.11, 0.52], [-0.30, 0.20, 0.47]]].forEach(function (pts) {
      K.tube(genRoot, pts, 0.012, M.rubber, { segLen: 0.08, radial: 8 });
    });

    // ---- detachable GEN cover (L-shaped, silver U handles) ----
    const cover = new THREE.Group(); cover.name = 'GENCover'; genRoot.add(cover); out.cover = cover;
    K.pbox(cover, 0.68, 0.60, 0.035, paint, -0.30, 0.32, 1.283, { r: 0.03, b: 0.012, part: 'genCover' });
    K.pbox(cover, 0.035, 0.60, 0.80, paint, -0.635, 0.32, 0.885, { r: 0.03, b: 0.012, part: 'genCover' });
    K.pbox(cover, 0.48, 0.032, 0.80, paint, -0.395, 0.625, 0.885, { r: 0.03, b: 0.012, part: 'genCover' });
    K.pbox(cover, 0.19, 0.032, 0.40, paint, -0.06, 0.625, 1.085, { r: 0.03, b: 0.012, part: 'genCover' });
    // fold lip on the L cutout edge
    K.pbox(cover, 0.16, 0.05, 0.022, paint, -0.06, 0.63, 0.895, { r: 0.008, b: 0.006, part: 'genCover' });
    // inner return flanges
    K.pbox(cover, 0.02, 0.58, 0.05, paint, 0.028, 0.31, 1.26, { r: 0.006, b: 0.004, part: 'genCover' });
    // silver U handles
    K.handle(cover, [-0.035, 0.13, 1.302], [-0.035, 0.43, 1.302], [0, 0, 1], 0.055, 0.011, M.steel);
    K.handle(cover, [-0.655, 0.13, 0.98], [-0.655, 0.43, 0.98], [-1, 0, 0], 0.055, 0.011, M.steel);
    // small latch tabs
    K.pbox(cover, 0.05, 0.03, 0.02, M.steelDark, -0.02, 0.575, 1.30, { r: 0.006, b: 0.004 });
    K.pbox(cover, 0.05, 0.03, 0.02, M.steelDark, -0.635, 0.575, 1.18, { r: 0.006, b: 0.004 });

    /* ---- neck to VTM (slit valve) at the back ---- */
    const neck = new THREE.Group(); g.add(neck);
    K.pbox(neck, 0.56, 0.46, 0.42, M.greyPanel, 0, 1.30, -0.70, { r: 0.04, b: 0.02 });
    K.pbox(neck, 0.34, 0.16, 0.05, M.dark, 0, 1.30, -0.925, { r: 0.015, b: 0.008 });
    K.pbox(neck, 0.06, 0.22, 0.16, M.steelDark, 0.22, 1.30, -0.90, { r: 0.012, b: 0.008 });
    K.cyl(neck, 0.045, 0.045, 0.14, M.aluDark, 0.30, 1.30, -0.90, { seg: 18 });
    // lower support frame toward floor
    [0.30, 1.0].forEach(function (y) {});

    /* ---- callouts (same labels as the approved 2D drawing) ---- */
    out.callouts = [
      { p: [-0.30, 2.10, 0.47], t: 'TCP Match', s: 'Top RF match — flat box' },
      { p: [-0.44, 1.36, 0.47], t: 'Cb (3-Stack Chamber)', s: '3단 오프화이트 챔버 커버' },
      { p: [0.07, 0.56, 0.18], t: 'Bias Match', s: 'Inner Lower Frame' },
      { p: [-0.28, 0.48, 1.30], t: 'GEN Cover', s: 'LVBP / HVBP' }
    ];

    out.height = 2.35;
    return out;
  }

  global.KiyoCb = { build: build };
})(window);
