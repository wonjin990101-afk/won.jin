/* =====================================================================
   Kiyo 3D — Cb Process Chamber Tower  (ultra-precision 1:1 with
   kiyo-cb-gen-2d.png + field photo 1000012863-...jpg)
   Local frame: origin at floor, +Z = maintenance face (front), +X right
   Stack (matched to the 2D drawing):
     tier 3 (Cb lower)  h 0.58  w 0.96   y 0.93 .. 1.51
     tier 2 (Cb upper)  h 0.42  w 1.00   y 1.51 .. 1.93  (protrudes +0.03)
     tier 1 (TCP Match) h 0.38  w 0.90   y 1.93 .. 2.31  (recessed -0.07)
   Left pillar: full-height frame column, x -0.735..-0.515, y 0..2.50 (+top box)
   Right lift pillar: x 0.545..0.745, y 0.74..2.86 + lower pedestal 0..0.95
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
    const F1 = 0.43, F2 = 0.50, F3 = 0.47;        // nominal front face z of each tier
    const STACK_BOT = TOP - TIER.h1 - TIER.h2 - TIER.h3; // 0.93

    /* ============================================================
       TIER 1 — TCP Match  (y 1.93 .. 2.31)
       ============================================================ */
    const tcp = K.pbox(g, TIER.w1, TIER.h1, 0.94, paint, 0, Y1, -0.04, { r: 0.026, b: 0.012, part: 'tcpMatch' });
    tcp.name = 'TCPMatch';
    // top lid plate
    K.pbox(g, 0.86, 0.020, 0.88, paint, 0, TOP + 0.006, -0.045, { r: 0.012, b: 0.005, part: 'tcpMatch' });
    // front top rim ledge (protruding lip)
    K.pbox(g, 0.888, 0.028, 0.052, paint, 0, TOP - 0.016, F1 - 0.004, { r: 0.009, b: 0.004, part: 'tcpMatch' });
    [-0.38, -0.25, -0.12, 0.01, 0.14, 0.27, 0.38].forEach(function (x) {
      K.bolt(g, x, TOP - 0.001, F1 - 0.006, 0.0072, { axis: 'y', part: 'tcpMatch' });
    });
    // front door: dark seam backing + beveled door panel
    K.b(g, 0.874, 0.330, 0.006, M.seam, 0, 2.118, F1 + 0.002, { cast: false, part: 'tcpMatch' });
    K.pbox(g, 0.852, 0.310, 0.020, paint, 0, 2.118, F1 + 0.012, { r: 0.012, b: 0.005, part: 'tcpMatch' });
    const TZ = F1 + 0.0232;                       // door front 0.453
    // bottom rail band with bolt row
    K.pbox(g, 0.860, 0.032, 0.046, paint, 0, 1.952, F1 + 0.008, { r: 0.008, b: 0.004, part: 'tcpMatch' });
    seamZ(g, 0.860, 0.005, 0, 1.971, F1 + 0.0315, 'tcpMatch');
    [-0.36, -0.24, -0.12, 0, 0.12, 0.24, 0.36].forEach(function (x) {
      K.bolt(g, x, 1.950, F1 + 0.0325, 0.008, { part: 'tcpMatch' });
    });
    // labels: centre warning label + small plate top-left
    K.decal(g, K.tex('warnLabelA'), 0.250, 0.100, -0.045, 2.140, TZ, { part: 'tcpMatch' });
    K.decal(g, K.tex('labelStrip'), 0.090, 0.022, -0.330, 2.255, TZ, { part: 'tcpMatch' });
    // top corner eye-loop brackets (both corners)
    function eyeBracket(x) {
      const y0 = TOP - 0.012;
      plateXY(g, [
        [x - 0.034, y0 - 0.046], [x + 0.034, y0 - 0.046], [x + 0.030, y0 - 0.004],
        [x + 0.016, y0 + 0.020], [x - 0.016, y0 + 0.020], [x - 0.030, y0 - 0.004]
      ], 0.012, M.alu, F1 + 0.030, { part: 'tcpMatch', b: 0.004 });
      K.pbox(g, 0.066, 0.010, 0.075, M.alu, x, TOP + 0.014, F1 - 0.020, { r: 0.003, b: 0.002, part: 'tcpMatch' });
      K.torus(g, 0.024, 0.0075, M.steel, x, y0 + 0.043, F1 + 0.030, { part: 'tcpMatch', seg: 22, tub: 8 });
      K.bolt(g, x - 0.019, y0 - 0.026, F1 + 0.0385, 0.0066, { part: 'tcpMatch' });
      K.bolt(g, x + 0.019, y0 - 0.026, F1 + 0.0385, 0.0066, { part: 'tcpMatch' });
    }
    eyeBracket(-0.372); eyeBracket(0.352);
    // seam accent at TCP / Cb joint
    K.b(g, 0.88, 0.014, 0.012, M.seam, 0, 1.934, 0.452, { cast: false, part: 'tcpMatch' });

    /* ============================================================
       TIER 2 — Cb upper  (y 1.51 .. 1.93)
       ============================================================ */
    const up = K.pbox(g, TIER.w2, TIER.h2, 1.00, paint, 0, Y2, 0.00, { r: 0.028, b: 0.012, part: 'cb' });
    up.name = 'CbUpper';
    // protruding top lip + bolts on top
    K.pbox(g, 1.018, 0.034, 0.100, paint, 0, 1.942, 0.468, { r: 0.011, b: 0.005, part: 'cb' });
    [-0.44, -0.30, -0.16, 0.02, 0.16, 0.30, 0.44].forEach(function (x) {
      K.bolt(g, x, 1.960, 0.492, 0.008, { axis: 'y', part: 'cb' });
    });
    seamZ(g, 1.00, 0.006, 0, 1.911, 0.501, 'cb');
    // door: seam backing + panel
    K.b(g, 0.966, 0.372, 0.006, M.seam, 0, 1.720, F2 + 0.002, { cast: false, part: 'cb' });
    K.pbox(g, 0.946, 0.352, 0.020, paint, 0, 1.720, F2 + 0.012, { r: 0.012, b: 0.005, part: 'cb' });
    const UZ = F2 + 0.0232;                      // door front 0.523
    // labels: left yellow + white note; centre red + yellow small
    K.decal(g, K.tex('warnLabelA'), 0.215, 0.086, -0.305, 1.796, UZ, { part: 'cb' });
    K.decal(g, K.tex('whiteNote'), 0.190, 0.084, -0.305, 1.694, UZ, { part: 'cb' });
    K.decal(g, K.tex('dangerLabelB'), 0.235, 0.106, 0.075, 1.798, UZ, { part: 'cb' });
    K.decal(g, K.tex('warnSmallC'), 0.180, 0.058, 0.075, 1.694, UZ, { part: 'cb' });
    // bolts on the door
    [
      [-0.415, 1.875], [-0.415, 1.775], [-0.415, 1.665], [-0.415, 1.575],
      [-0.115, 1.875], [-0.115, 1.775], [-0.115, 1.600], [-0.115, 1.565],
      [0.420, 1.875], [0.420, 1.775], [0.420, 1.655], [0.420, 1.575],
      [-0.330, 1.555], [-0.200, 1.555], [0.000, 1.555], [0.120, 1.555], [0.250, 1.555], [0.340, 1.555],
      [-0.390, 1.888], [-0.220, 1.888], [0.020, 1.888], [0.290, 1.888]
    ].forEach(function (b) { K.bolt(g, b[0], b[1], UZ + 0.0005, 0.0078, { part: 'cb' }); });
    // bottom-left hinge bracket (trapezoid plate + bolt)
    plateXY(g, [[-0.442, 1.490], [-0.358, 1.490], [-0.364, 1.528], [-0.386, 1.548], [-0.420, 1.548], [-0.436, 1.528]],
      0.030, M.steelDark, F2 + 0.020, { part: 'cb', b: 0.006 });
    K.bolt(g, -0.400, 1.514, F2 + 0.039, 0.0095, { part: 'cb' });
    // bottom-right corner bracket
    plateXY(g, [[0.355, 1.486], [0.478, 1.486], [0.478, 1.524], [0.452, 1.552], [0.400, 1.530]],
      0.032, M.steelDark, F2 + 0.018, { part: 'cb', b: 0.006 });
    K.bolt(g, 0.428, 1.510, F2 + 0.038, 0.010, { part: 'cb' });
    // top-right latch catch on the lip
    K.pbox(g, 0.080, 0.022, 0.050, M.steelDark, 0.300, 1.965, 0.470, { r: 0.006, b: 0.003, part: 'cb' });
    K.bolt(g, 0.300, 1.965, 0.497, 0.0058, { part: 'cb' });
    // right side small D-handle on a mount plate (front corner of the side face)
    K.pbox(g, 0.014, 0.130, 0.070, M.steelDark, 0.504, 1.720, 0.468, { r: 0.006, b: 0.003, part: 'cb' });
    K.handle(g, [0.512, 1.675, 0.468], [0.512, 1.765, 0.468], [1, 0, 0], 0.050, 0.0085, M.steel);
    K.bolt(g, 0.5125, 1.660, 0.468, 0.0058, { axis: 'x', part: 'cb' });
    K.bolt(g, 0.5125, 1.780, 0.468, 0.0058, { axis: 'x', part: 'cb' });
    // bottom overhanging lip + centre latch + seam shadow
    K.pbox(g, 1.006, 0.030, 0.055, paint, 0, 1.505, 0.492, { r: 0.010, b: 0.004, part: 'cb' });
    K.b(g, 0.980, 0.024, 0.026, M.deep, 0, 1.492, 0.486, { cast: false, part: 'cb' });
    K.pbox(g, 0.100, 0.026, 0.030, M.steelDark, 0.080, 1.504, 0.523, { r: 0.006, b: 0.003, part: 'cb' });
    K.bolt(g, 0.080, 1.504, 0.539, 0.0058, { part: 'cb' });
    [-0.380, -0.130, 0.250, 0.400].forEach(function (x) { K.bolt(g, x, 1.504, 0.521, 0.007, { part: 'cb' }); });

    /* ============================================================
       TIER 3 — Cb lower (y 0.93 .. 1.51) — two real door panels
       ============================================================ */
    const lo = K.pbox(g, TIER.w3, TIER.h3, 0.98, paint, 0, Y3, -0.02, { r: 0.028, b: 0.012, part: 'cb' });
    lo.name = 'CbLower';
    // dark seam backing (shows through the door gaps and the step notch)
    K.b(g, 0.944, 0.552, 0.008, M.seam, 0, 1.221, 0.469, { cast: false, part: 'cb' });
    // LEFT door: 40% wide at top, with lower-right step extension (L-shape)
    plateXY(g, [
      [-0.472, 0.946], [-0.028, 0.946], [-0.028, 1.047], [-0.095, 1.047],
      [-0.095, 1.494], [-0.472, 1.494]
    ], 0.024, paint, 0.479, { part: 'cb', b: 0.006 });
    // RIGHT door: 60% wide, bottom-left stepped notch (계단식 노치), sits 4 mm proud (단차)
    plateXY(g, [
      [-0.020, 0.946], [0.470, 0.946], [0.470, 1.494], [-0.087, 1.494],
      [-0.087, 1.055], [-0.020, 1.055]
    ], 0.024, paint, 0.483, { part: 'cb', b: 0.006 });
    const LZ = 0.492, RZ = 0.496;

    /* ---- left door details ---- */
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.200, 0.115), K.perfMat('perfDiamond', 2.1, 1.25));
    mesh.position.set(-0.300, 1.385, LZ + 0.0012); mesh.userData.part = 'cb'; g.add(mesh);
    [[0.206, 0.005, -0.300, 1.4445], [0.206, 0.005, -0.300, 1.3255]].forEach(function (s) {
      seamZ(g, s[0], s[1], s[2], s[3], LZ + 0.0015, 'cb');
    });
    [[0.005, 0.120, -0.4035, 1.385], [0.005, 0.120, -0.1965, 1.385]].forEach(function (s) {
      seamZ(g, s[0], s[1], s[2], s[3], LZ + 0.0015, 'cb');
    });
    K.decal(g, K.tex('triSticker'), 0.032, 0.032, -0.444, 1.452, LZ + 0.0012, { part: 'cb' });
    K.decal(g, K.tex('labelStrip'), 0.060, 0.016, -0.386, 1.453, LZ + 0.0012, { part: 'cb' });
    K.decal(g, K.tex('lamKiyo'), 0.220, 0.048, -0.335, 1.006, LZ + 0.0012, { part: 'cb' });
    // left door bolts
    [
      [-0.450, 1.466], [-0.112, 1.466], [-0.450, 1.200], [-0.450, 0.965], [-0.062, 1.030],
      [-0.047, 0.966], [-0.200, 0.964], [-0.360, 0.964], [-0.118, 1.070]
    ].forEach(function (b) { K.bolt(g, b[0], b[1], LZ + 0.0015, 0.0078, { part: 'cb' }); });

    /* ---- right door details ---- */
    K.decal(g, K.tex('dangerLabelB'), 0.220, 0.105, 0.185, 1.398, RZ + 0.0005, { part: 'cb' });
    K.decal(g, K.tex('warnSmallC'), 0.160, 0.052, 0.185, 1.305, RZ + 0.0005, { part: 'cb' });
    // top-left latch tab
    K.pbox(g, 0.030, 0.050, 0.014, M.steelDark, -0.070, 1.468, RZ + 0.001, { r: 0.005, b: 0.003, part: 'cb' });
    K.bolt(g, -0.070, 1.468, RZ + 0.010, 0.0056, { part: 'cb' });
    // door lock: black round rotary latch + screw
    K.cyl(g, 0.030, 0.030, 0.014, M.black, 0.405, 1.300, RZ + 0.006, { rx: Math.PI / 2, seg: 24, part: 'cb' });
    K.torus(g, 0.031, 0.005, M.steelDark, 0.405, 1.300, RZ + 0.013, { tub: 8, seg: 24, part: 'cb' });
    const lockLever = K.pbox(g, 0.078, 0.014, 0.012, M.black, 0.405, 1.300, RZ + 0.016, { r: 0.005, b: 0.003, part: 'cb' });
    lockLever.rotation.z = 0.55;
    K.bolt(g, 0.405, 1.300, RZ + 0.023, 0.0068, { part: 'cb' });
    // right side top corner bracket (trapezoid, wraps the corner)
    plateXY(g, [[0.385, 1.492], [0.478, 1.492], [0.478, 1.462], [0.452, 1.438], [0.400, 1.454]],
      0.030, M.steelDark, 0.490, { part: 'cb', b: 0.006 });
    K.bolt(g, 0.428, 1.468, 0.508, 0.009, { part: 'cb' });
    // right door bolts
    [
      [-0.055, 1.466], [0.060, 1.466], [0.300, 1.466], [0.455, 1.340], [0.455, 1.190],
      [0.455, 1.110], [0.455, 0.965], [0.300, 0.964], [0.100, 0.964], [0.034, 0.966], [0.250, 1.200]
    ].forEach(function (b) { K.bolt(g, b[0], b[1], RZ + 0.0005, 0.0078, { part: 'cb' }); });
    // right side-face latch bracket near the top-front corner
    K.pbox(g, 0.014, 0.060, 0.070, M.steelDark, 0.482, 1.445, 0.400, { r: 0.005, b: 0.003, part: 'cb' });
    K.bolt(g, 0.490, 1.445, 0.400, 0.0065, { axis: 'x', part: 'cb' });

    /* ============================================================
       LEFT PILLAR  (full-height frame column)
       ============================================================ */
    const lp = new THREE.Group(); g.add(lp); lp.name = 'LeftPillar';
    const LPX = -0.625, LPW = 0.22, LPZ = -0.05;
    const LFZ = LPZ + 0.27;                       // 0.22 pillar front
    K.pbox(lp, LPW, 2.50, 0.54, paint, LPX, 1.25, LPZ, { r: 0.020, b: 0.010, part: 'cb' });
    K.pbox(lp, LPW + 0.016, 0.034, 0.556, paint, LPX, 2.500, LPZ, { r: 0.012, b: 0.006, part: 'cb' });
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
    K.pbox(lp, 0.212, 0.022, 0.452, paint, LPX, 2.872, -0.010, { r: 0.008, b: 0.004, part: 'cb' });
    [-0.070, -0.024, 0.022, 0.068].forEach(function (dx) { K.bolt(lp, LPX + dx, 2.532, 0.212, 0.0056, { part: 'cb' }); });
    K.decal(lp, K.tex('labelStrip'), 0.070, 0.018, LPX, 2.610, 0.2125, { part: 'cb' });
    // brass fitting + vertical brass pipe + thin copper cap + thin black cable
    K.cyl(lp, 0.022, 0.022, 0.020, M.brass, LPX - 0.055, 2.892, -0.010, { seg: 16, part: 'cb' });
    K.cyl(lp, 0.015, 0.015, 0.150, M.brass, LPX - 0.055, 2.978, -0.010, { seg: 16, part: 'cb' });
    K.cyl(lp, 0.021, 0.021, 0.014, M.brass, LPX - 0.055, 2.940, -0.010, { seg: 16, part: 'cb' });
    K.cyl(lp, 0.010, 0.010, 0.022, M.copper, LPX - 0.055, 3.062, -0.010, { seg: 12, part: 'cb' });
    K.tube(lp, [[LPX - 0.042, 3.040, -0.010], [LPX - 0.010, 3.058, 0.010], [LPX + 0.036, 2.990, 0.030],
      [LPX + 0.072, 2.905, 0.040], [LPX + 0.080, 2.840, 0.080]], 0.007, M.rubber, { segLen: 0.05, radial: 8, part: 'cb' });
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
    // 2-row dark vertical rail slots + metallic rail lines
    [-0.042, 0.042].forEach(function (dx) {
      K.pbox(rail, 0.022, 1.900, 0.012, M.black, RX + dx, 1.770, 0.256, { r: 0.004, b: 0.003, part: 'liftRail', cast: false });
      K.b(rail, 0.008, 1.920, 0.008, M.steelDark, RX + dx - 0.020, 1.770, 0.2585, { cast: false, part: 'liftRail' });
      K.b(rail, 0.008, 1.920, 0.008, M.steelDark, RX + dx + 0.020, 1.770, 0.2585, { cast: false, part: 'liftRail' });
    });
    // white square lift drive box + top knob (set back so the D-handle reads at the front corner)
    K.pbox(rail, 0.300, 0.340, 0.230, paint, RX, 1.730, 0.345, { r: 0.030, b: 0.014, part: 'liftRail' });
    K.pbox(rail, 0.130, 0.090, 0.130, paint, RX + 0.055, 1.945, 0.400, { r: 0.022, b: 0.008, part: 'liftRail' });
    K.decal(rail, K.tex('labelStrip'), 0.095, 0.024, RX, 1.618, 0.4765, { part: 'liftRail' });
    [[RX - 0.115, 1.875], [RX + 0.115, 1.875], [RX - 0.115, 1.588], [RX + 0.115, 1.588]].forEach(function (b) {
      K.bolt(rail, b[0], b[1], 0.4765, 0.0072, { part: 'liftRail' });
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

    /* ---- Bias Match core: black upper body + maroon band cylinder ---- */
    const core = new THREE.Group(); g.add(core); out.core = core;
    const BX = 0.04, BZ = -0.02;
    // black upper drum (0.62 .. 0.905) with thick top flange ring
    K.lathe(core, [[0.001, 0.620], [0.205, 0.620], [0.212, 0.635], [0.212, 0.862], [0.238, 0.872], [0.240, 0.900], [0.226, 0.906], [0.001, 0.906]],
      40, M.black, BX, 0, BZ, { part: 'biasMatch' });
    K.torus(core, 0.2135, 0.0075, M.steelDark, BX, 0.700, BZ, { rx: Math.PI / 2, cast: false, part: 'biasMatch' });
    K.torus(core, 0.2405, 0.007, M.steelDark, BX, 0.886, BZ, { rx: Math.PI / 2, cast: false, seg: 40, part: 'biasMatch' });
    // bolts on the top flange ring (front arc)
    [-0.14, -0.07, 0.0, 0.07, 0.14].forEach(function (dx) {
      K.bolt(core, BX + dx, 0.888, BZ + Math.sqrt(Math.max(0.01, 0.240 * 0.240 - dx * dx)), 0.0065, { part: 'biasMatch' });
    });
    // maroon double-band cylinder (0.40 .. 0.62)
    K.lathe(core, [[0.196, 0.400], [0.216, 0.415], [0.218, 0.500], [0.204, 0.505], [0.204, 0.515], [0.218, 0.520],
      [0.218, 0.605], [0.198, 0.620]], 40, M.maroon, BX, 0, BZ, { part: 'biasMatch' });
    // silver clamp bands on the maroon cylinder + front lugs with bolt
    [0.418, 0.510, 0.602].forEach(function (y) {
      K.torus(core, 0.221, 0.0105, M.steel, BX, y, BZ, { rx: Math.PI / 2, cast: false, seg: 40, part: 'biasMatch' });
      K.pbox(core, 0.040, 0.026, 0.018, M.steel, BX + 0.055, y, BZ + 0.214, { r: 0.003, b: 0.002, part: 'biasMatch' });
      K.bolt(core, BX + 0.055, y, BZ + 0.2235, 0.0055, { part: 'biasMatch' });
      K.pbox(core, 0.036, 0.022, 0.016, M.steel, BX - 0.135, y, BZ + 0.180, { r: 0.003, b: 0.002, part: 'biasMatch' });
    });
    // lower dark cylinder (0.18 .. 0.40)
    K.lathe(core, [[0.001, 0.180], [0.165, 0.180], [0.175, 0.200], [0.175, 0.395], [0.190, 0.410], [0.190, 0.420], [0.001, 0.420]],
      36, M.innerDark, BX, 0, BZ, { part: 'biasMatch' });
    K.torus(core, 0.192, 0.0065, M.steelDark, BX, 0.225, BZ, { rx: Math.PI / 2, cast: false, part: 'biasMatch' });
    // labels on the black drum (front face)
    const BF = BZ + 0.2145;
    K.decal(core, K.tex('triSticker'), 0.042, 0.042, BX - 0.082, 0.812, BF, { part: 'biasMatch' });
    K.decal(core, K.tex('goldLabel'), 0.048, 0.040, BX - 0.008, 0.812, BF, { part: 'biasMatch' });
    K.decal(core, K.tex('warnLabelA'), 0.110, 0.042, BX + 0.070, 0.800, BF, { part: 'biasMatch' });
    K.decal(core, K.tex('dangerLabelB'), 0.096, 0.044, BX - 0.045, 0.752, BF, { part: 'biasMatch' });
    K.decal(core, K.tex('triSticker'), 0.040, 0.040, BX + 0.068, 0.742, BF, { part: 'biasMatch' });

    /* ---- thick grey insulated pipe descending on the left (+ black tape rings) ---- */
    const pipePts = [[-0.355, 0.930, 0.195], [-0.345, 0.780, 0.295], [-0.310, 0.600, 0.338], [-0.262, 0.430, 0.330],
      [-0.200, 0.290, 0.320], [-0.128, 0.200, 0.352], [-0.088, 0.155, 0.420]];
    K.tube(core, pipePts, 0.076, M.greySleeve, { segLen: 0.045, radial: 16, part: 'pipe' });
    ribs(core, pipePts, 0.078, 0.0075, M.greySleeve, 9, { part: 'pipe', seg: 22 });
    ringsAt(core, pipePts, 0.0785, 0.0145, M.rubber, [0.16, 0.50, 0.82], { part: 'pipe', seg: 22 });
    // secondary thinner insulated line behind
    const pipe2 = [[-0.450, 0.900, 0.080], [-0.430, 0.700, 0.140], [-0.385, 0.450, 0.130], [-0.345, 0.210, 0.060]];
    K.tube(core, pipe2, 0.028, M.greySleeve, { segLen: 0.05, radial: 10, part: 'pipe' });
    ribs(core, pipe2, 0.0295, 0.0065, M.greySleeve, 7, { part: 'pipe', seg: 16 });

    /* ---- interior cable bundle of the lower frame ---- */
    [
      [[BX + 0.05, 0.22, BZ + 0.14], [0.12, 0.24, 0.26], [0.16, 0.33, 0.46], [0.10, 0.40, 0.66]],
      [[BX + 0.11, 0.16, BZ + 0.12], [0.19, 0.19, 0.28], [0.20, 0.30, 0.50], [0.13, 0.37, 0.70]],
      [[BX - 0.03, 0.18, BZ + 0.16], [0.07, 0.21, 0.32], [0.05, 0.31, 0.56], [-0.02, 0.35, 0.74]],
      [[BX - 0.11, 0.21, BZ + 0.16], [-0.03, 0.25, 0.30], [0.01, 0.37, 0.55], [0.03, 0.43, 0.78]],
      [[BX - 0.15, 0.28, BZ + 0.15], [-0.08, 0.31, 0.28], [-0.05, 0.40, 0.50], [-0.06, 0.46, 0.76]],
      [[BX + 0.15, 0.30, BZ + 0.14], [0.18, 0.34, 0.28], [0.18, 0.42, 0.42]]
    ].forEach(function (pts, i) {
      K.tube(core, pts, i < 2 ? 0.028 : (i === 4 ? 0.018 : 0.021), i === 5 ? M.redCable : (i < 2 ? M.greyPanel : M.rubber),
        { segLen: 0.07, radial: 10 });
    });
    // black/red loose cables looping inside the frame
    K.tube(core, [[-0.30, 0.86, -0.09], [-0.24, 0.60, -0.04], [-0.10, 0.40, 0.00], [0.00, 0.34, -0.06]], 0.028, M.insulation, { segLen: 0.05, radial: 10, part: 'pipe' });

    /* ============================================================
       GEN base slide rail + LVBP / HVBP + detachable sheet-metal cover
       ============================================================ */
    const genRoot = new THREE.Group(); g.add(genRoot);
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
    // ending in a WHITE protective sleeve + red connector
    const hosePts = [[0.180, 0.650, 0.950], [0.115, 0.575, 1.060], [0.050, 0.500, 1.150], [-0.020, 0.455, 1.185],
      [-0.095, 0.448, 1.165]];
    K.tube(genRoot, hosePts, 0.046, M.hoseBlue, { segLen: 0.045, radial: 14, part: 'genCover' });
    ribs(genRoot, hosePts, 0.0475, 0.008, M.hoseBlue, 10, { part: 'genCover', seg: 20 });
    K.tube(genRoot, [[-0.090, 0.448, 1.168], [-0.185, 0.438, 1.105]], 0.053, M.whiteCable, { segLen: 0.05, radial: 16, part: 'genCover' });
    ringsAt(genRoot, [[-0.090, 0.448, 1.168], [-0.185, 0.438, 1.105]], 0.0545, 0.007, M.steel, [0.10, 0.90], { part: 'genCover', seg: 20 });
    // red connector blocks + copper fitting at the low end
    K.pbox(genRoot, 0.058, 0.060, 0.058, M.redCable, -0.220, 0.432, 1.078, { r: 0.012, b: 0.005, part: 'genCover' });
    K.pbox(genRoot, 0.070, 0.052, 0.052, M.redCable, -0.285, 0.478, 1.040, { r: 0.012, b: 0.005, part: 'genCover' });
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

    /* ---- overhead ducts & cable loops (drawing hero view) ---- */
    if (opts.overheadCables) {
      const cab = new THREE.Group(); g.add(cab);
      // big silver corrugated exhaust duct rising behind the TCP box
      const duct = [[-0.10, 2.24, -0.60], [-0.02, 2.48, -0.58], [0.14, 2.64, -0.54], [0.28, 2.82, -0.50], [0.34, 3.04, -0.46], [0.33, 3.26, -0.42]];
      K.tube(cab, duct, 0.125, M.ductSilver, { segLen: 0.05, radial: 18 });
      ribs(cab, duct, 0.130, 0.015, M.alu, 12, { seg: 26 });
      // thick black rubber hoses dropping from overhead to the lift drive box
      K.tube(cab, [[0.30, 3.40, 0.06], [0.34, 3.02, 0.22], [0.46, 2.60, 0.40], [0.58, 2.24, 0.50], [0.665, 2.00, 0.50]], 0.044, M.rubber, { segLen: 0.08, radial: 12 });
      K.tube(cab, [[0.06, 3.42, -0.08], [0.26, 3.06, 0.08], [0.50, 2.68, 0.32], [0.66, 2.34, 0.44], [0.70, 2.02, 0.47]], 0.052, M.rubber, { segLen: 0.08, radial: 12 });
      K.tube(cab, [[-0.10, 3.34, -0.22], [0.10, 3.00, 0.00], [0.38, 2.66, 0.26], [0.56, 2.40, 0.40]], 0.032, M.greyPanel, { segLen: 0.08, radial: 12 });
      K.tube(cab, [[0.52, 3.38, 0.10], [0.54, 3.00, 0.26], [0.62, 2.64, 0.42], [0.72, 2.30, 0.48], [0.76, 2.04, 0.46]], 0.036, M.rubber, { segLen: 0.08, radial: 12 });
      // signature diagonal black hose sweeping across the TCP front into the drive box + SILVER CLAMP BANDS
      const diag = [[0.10, 3.30, 0.22], [0.12, 2.86, 0.40], [0.14, 2.52, 0.48], [0.30, 2.22, 0.52], [0.52, 2.04, 0.50], [0.645, 1.94, 0.48]];
      K.tube(cab, diag, 0.038, M.rubber, { segLen: 0.07, radial: 14 });
      clampBand(cab, diag, 0.038, 0.30, 'tcpMatch');
      clampBand(cab, diag, 0.038, 0.62, 'tcpMatch');
      clampBand(cab, diag, 0.038, 0.86, 'liftRail');
      // left top black hose loop landing on the pillar-top box
      K.tube(cab, [[-0.98, 3.05, 0.02], [-0.88, 2.80, 0.12], [-0.72, 2.66, 0.18], [-0.58, 2.72, 0.16], [-0.55, 2.94, 0.08]], 0.040, M.rubber, { segLen: 0.08, radial: 12 });
      clampBand(cab, [[-0.98, 3.05, 0.02], [-0.88, 2.80, 0.12], [-0.72, 2.66, 0.18], [-0.58, 2.72, 0.16], [-0.55, 2.94, 0.08]], 0.040, 0.42, 'cb');
    }

    /* ---- callouts (same labels as the approved 2D drawing) ---- */
    out.callouts = [
      { p: [-0.30, 2.14, 0.455], t: 'TCP Match', s: 'Top RF match — 0.38 H box', left: true },
      { p: [-0.34, 1.18, 0.495], t: 'Cb (3-Stack Chamber)', s: '3단 오프화이트 챔버 커버', left: true },
      { p: [-0.24, 0.62, 0.30], t: 'Bias Match', s: 'Inner Lower Frame', left: true },
      { p: [0.0, 0.34, 1.335], t: 'GEN Cover', s: 'LVBP / HVBP' }
    ];

    out.height = TOP;
    return out;
  }

  global.KiyoCb = { build: build };
})(window);
