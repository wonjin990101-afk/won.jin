/* =====================================================================
   Kiyo 3D — Chamber Cutaway / Exploded View
   TCP coil · dielectric window · gas injector · plasma · ESC · edge ring
   lift pins · APC · TMP · Bias Match
   ===================================================================== */
(function (global) {
  'use strict';
  const K = global.KiyoKit;
  const M = K.M;

  function spiralPts(r0, r1, turns, y) {
    const pts = [], n = Math.round(turns * 26);
    for (let i = 0; i <= n; i++) {
      const t = i / n, ang = t * turns * Math.PI * 2, r = r0 + (r1 - r0) * t;
      pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r));
    }
    return pts;
  }

  function build(V) {
    K.init();
    const paint = M[V.paint] || M.white;
    const root = new THREE.Group(); root.name = 'ChamberCutaway';
    const out = { group: root, layers: {}, parts: {} };

    /* ---------- plinth ---------- */
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.12, 0.10, 48), M.greyPanel);
    pl.position.y = 0.05; pl.receiveShadow = true; pl.castShadow = true; root.add(pl);
    K.lathe(root, [[0.001, 0.10], [0.98, 0.10], [0.98, 0.125], [0.001, 0.125]], 48, M.steelDark, 0, 0, 0, { cast: false });
    K.decal(root, K.dynText(V.chip + ' · Kiyo TCP Chamber', { w: 1024, h: 96, color: '#3a3f45', size: 52, weight: '800' }), 0.70, 0.064, -0.330, 0.135, 0.800, { rx: -Math.PI / 2 });

    /* ---------- layer 6 : TMP + APC ---------- */
    const L6 = new THREE.Group(); root.add(L6); out.layers.tmp = L6;
    // turbo molecular pump (multi-stage rotor visible in cutaway)
    K.lathe(L6, [[0.001, 0.10], [0.20, 0.10], [0.20, 0.16], [0.16, 0.18], [0.16, 0.24], [0.245, 0.27], [0.245, 0.31], [0.20, 0.33], [0.20, 0.40], [0.26, 0.43], [0.26, 0.47], [0.001, 0.47]], 44, M.aluDark, 0, 0, 0, { part: 'tmp' });
    [0.205, 0.255, 0.30].forEach(function (y) { K.torus(L6, 0.235, 0.012, M.steel, 0, y, 0, { rx: Math.PI / 2, part: 'tmp' }); });
    // cutaway reveals rotor blades: angled thin discs
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.19 - i * 0.02, 0.19 - i * 0.02, 0.012, 36), M.steel);
      b.position.y = 0.19 + i * 0.06; b.userData.part = 'tmp'; L6.add(b);
    }
    K.cyl(L6, 0.04, 0.04, 0.16, M.steelDark, 0.24, 0.20, 0.06, { seg: 16, part: 'tmp' });
    K.tube(L6, [[0.26, 0.20, 0.06], [0.48, 0.14, 0.12], [0.62, 0.10, 0.06]], 0.03, M.rubber, { segLen: 0.12 });
    // APC (pendulum / throttle valve) between TMP and chamber
    K.lathe(L6, [[0.001, 0.47], [0.24, 0.47], [0.24, 0.50], [0.30, 0.52], [0.30, 0.57], [0.001, 0.57]], 44, M.steelDark, 0, 0, 0, { part: 'apc' });
    const flap = K.cyl(L6, 0.255, 0.255, 0.018, M.steel, 0, 0.525, 0, { seg: 36, part: 'apc' });
    flap.rotation.x = 0.42;
    K.cyl(L6, 0.035, 0.035, 0.22, M.steelDark, 0.31, 0.525, 0, { seg: 14, rz: Math.PI / 2, part: 'apc' });

    /* ---------- chamber body (cutaway shell) ---------- */
    const shell = new THREE.Group(); root.add(shell);
    const PH0 = Math.PI * (42 / 180), PHL = Math.PI * (276 / 180); // opening centred on +Z (camera side)
    // outer jacket
    K.lathe(shell, [[0.30, 0.57], [0.50, 0.57], [0.52, 0.62], [0.52, 1.30], [0.50, 1.36], [0.50, 1.40], [0.42, 1.40], [0.42, 1.36], [0.44, 1.30], [0.44, 0.62], [0.36, 0.60], [0.30, 0.60]], 56, M.innerDark, 0, 0, 0, { phiStart: PH0, phiLength: PHL, part: 'chamber' });
    // inner liner (Y2O3 ceramic coated — lighter)
    K.lathe(shell, [[0.435, 0.64], [0.435, 1.26], [0.42, 1.30], [0.40, 1.30]], 52, M.ceramic, 0, 0, 0, { phiStart: PH0 + 0.10, phiLength: PHL - 0.20, part: 'chamber', cast: false });
    // top flange ring (full)
    K.torus(shell, 0.47, 0.035, M.steel, 0, 1.40, 0, { rx: Math.PI / 2, part: 'chamber' });
    // slit valve on the left side (toward transfer chamber)
    K.pbox(shell, 0.14, 0.22, 0.34, M.dark, -0.56, 1.02, 0, { r: 0.02, b: 0.012, part: 'chamber' });
    K.pbox(shell, 0.05, 0.10, 0.26, M.black, -0.62, 1.02, 0, { r: 0.01, b: 0.006 });
    K.pbox(shell, 0.10, 0.16, 0.12, M.steelDark, -0.56, 1.02, 0.24, { r: 0.015, b: 0.008 });
    // chamber wall heater bands (cut ends at the opening)
    [0.78, 1.12].forEach(function (y) {
      K.torus(shell, 0.525, 0.016, M.maroon, 0, y, 0, { rx: Math.PI / 2, rz: -(PH0 + PHL - Math.PI / 2), arc: PHL, part: 'chamber', seg: 64 });
    });

    /* ---------- layer 5 : ESC + pedestal ---------- */
    const L5 = new THREE.Group(); root.add(L5); out.layers.esc = L5;
    K.lathe(L5, [[0.001, 0.56], [0.13, 0.56], [0.13, 0.74], [0.09, 0.76], [0.09, 0.84], [0.30, 0.86], [0.36, 0.885], [0.36, 0.925], [0.33, 0.94], [0.001, 0.94]], 48, M.aluDark, 0, 0, 0, { part: 'esc' });
    K.lathe(L5, [[0.001, 0.94], [0.33, 0.94], [0.33, 0.962], [0.001, 0.962]], 48, M.ceramic, 0, 0, 0, { part: 'esc' });
    // 4-zone heater rings (colour coded, around the wafer edge)
    [[0.185, 0x35d6f5], [0.225, 0x3ee07f], [0.265, 0xffb020], [0.305, 0xff5a4d]].forEach(function (z) {
      const zm = new THREE.MeshStandardMaterial({ color: z[1], emissive: z[1], emissiveIntensity: 0.35, roughness: 0.4 });
      const r = new THREE.Mesh(new THREE.TorusGeometry(z[0], 0.009, 8, 48), zm);
      r.rotation.x = Math.PI / 2; r.position.y = 0.956; r.userData.part = 'esc'; L5.add(r);
    });
    // heater / He lines down the shaft
    K.tube(L5, [[0.12, 0.90, 0.05], [0.16, 0.72, 0.10], [0.24, 0.60, 0.16], [0.34, 0.55, 0.2]], 0.012, M.ruby || M.redCable, { segLen: 0.08 });
    K.tube(L5, [[-0.12, 0.90, 0.05], [-0.16, 0.72, 0.10], [-0.24, 0.60, 0.16], [-0.34, 0.55, 0.2]], 0.012, M.steel, { segLen: 0.08 });

    /* ---------- layer 4 : wafer · edge ring · lift pins ---------- */
    const L4 = new THREE.Group(); root.add(L4); out.layers.wafer = L4;
    const edge = new THREE.Mesh(K.latheGeo([[0.152, 0.925], [0.245, 0.925], [0.245, 0.957], [0.20, 0.972], [0.152, 0.965]], 56), M.silicon);
    edge.userData.part = 'edgering'; edge.castShadow = true; L4.add(edge);
    const wm = new THREE.MeshStandardMaterial({ map: K.tex('wafer'), roughness: 0.22, metalness: 0.75, envMapIntensity: 1.4 });
    const wafer = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.008, 56), wm);
    wafer.position.y = 0.978; wafer.userData.part = 'wafer'; wafer.castShadow = true; L4.add(wafer);
    // lift pins (3) — rise with explode
    out.pins = [];
    [90, 210, 330].forEach(function (deg) {
      const a = deg * Math.PI / 180;
      const p = K.cyl(L4, 0.009, 0.009, 0.24, M.ceramic, Math.cos(a) * 0.10, 0.96, Math.sin(a) * 0.10, { seg: 12, part: 'lifpin' });
      p.userData.baseY = 0.96; out.pins.push(p);
      K.cyl(L4, 0.02, 0.02, 0.02, M.steel, Math.cos(a) * 0.10, 1.08, Math.sin(a) * 0.10, { seg: 12, cast: false });
    });

    /* ---------- layer 3 : plasma (optional) ---------- */
    const L3 = new THREE.Group(); root.add(L3); out.layers.plasma = L3;
    const pg = new THREE.Group(); pg.position.y = 1.19; L3.add(pg); out.plasma = pg; pg.visible = false;
    const plasmaMatA = new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const plasmaMatB = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const t1 = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.075, 16, 48), plasmaMatA); t1.rotation.x = Math.PI / 2; pg.add(t1);
    const t2 = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.055, 16, 40), plasmaMatB); t2.rotation.x = Math.PI / 2; pg.add(t2);
    const discMat = new THREE.MeshBasicMaterial({ map: K.tex('glow'), color: 0x9d6bff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.86), discMat); disc.rotation.x = -Math.PI / 2; disc.position.y = -0.04; pg.add(disc);
    const glowMatA = new THREE.SpriteMaterial({ map: K.tex('glow'), color: 0xb388ff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
    const sp1 = new THREE.Sprite(glowMatA); sp1.scale.set(1.1, 0.55, 1); sp1.position.set(0, 0.02, 0); pg.add(sp1);
    const plight = new THREE.PointLight(0xa855f7, 1.2, 2.2, 2); plight.position.set(0, 1.2, 0.05); L3.add(plight); out.plasmaLight = plight;
    out.plasmaMats = [plasmaMatA, plasmaMatB, discMat, glowMatA, plight];

    /* ---------- layer 2 : dielectric window + gas injector ---------- */
    const L2 = new THREE.Group(); root.add(L2); out.layers.window = L2;
    const win = new THREE.Mesh(K.latheGeo([[0.001, 1.40], [0.40, 1.40], [0.47, 1.42], [0.505, 1.452], [0.505, 1.478], [0.47, 1.482], [0.40, 1.465], [0.001, 1.465]], 56), M.quartz);
    win.userData.part = 'window'; win.castShadow = false; L2.add(win);
    K.torus(L2, 0.485, 0.022, M.steel, 0, 1.475, 0, { rx: Math.PI / 2, part: 'window' });
    // centre gas injector (passes through window centre, pokes above the coil)
    K.lathe(L2, [[0.001, 1.215], [0.028, 1.225], [0.045, 1.27], [0.055, 1.33], [0.06, 1.48], [0.085, 1.50], [0.085, 1.62], [0.115, 1.64], [0.115, 1.68], [0.001, 1.68]], 32, M.ceramic, 0, 0, 0, { part: 'injector' });
    K.torus(L2, 0.088, 0.012, M.steel, 0, 1.615, 0, { rx: Math.PI / 2, part: 'injector' });
    // gas feed lines to injector
    K.tube(L2, [[0.0, 1.66, 0.09], [0.05, 1.68, 0.22], [0.22, 1.68, 0.32], [0.40, 1.60, 0.32]], 0.014, M.steel, { segLen: 0.08, part: 'injector' });
    K.tube(L2, [[0.0, 1.66, -0.09], [0.05, 1.68, -0.22], [0.22, 1.68, -0.32], [0.40, 1.60, -0.32]], 0.014, M.steel, { segLen: 0.08, part: 'injector' });
    // edge injector ring (inside upper wall)
    K.torus(L2, 0.385, 0.020, M.steel, 0, 1.30, 0, { rx: Math.PI / 2, part: 'injector' });
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      K.cyl(L2, 0.010, 0.010, 0.05, M.brass, Math.cos(a) * 0.375, 1.275, Math.sin(a) * 0.375, { seg: 8, rz: Math.PI / 2, ry: -a, cast: false });
    }

    /* ---------- layer 1 : TCP coil (dual concentric) + bus bars ---------- */
    const L1 = new THREE.Group(); root.add(L1); out.layers.coil = L1;
    K.tube(L1, spiralPts(0.085, 0.235, 2.4, 1.545), 0.017, M.copper, { radial: 12, segLen: 0.03, part: 'tcpCoil' });
    K.tube(L1, spiralPts(0.285, 0.405, 1.9, 1.545), 0.017, M.copper, { radial: 12, segLen: 0.03, part: 'tcpCoil' });
    // coil support plate
    K.lathe(L1, [[0.001, 1.49], [0.42, 1.49], [0.42, 1.505], [0.001, 1.505]], 56, M.ceramic, 0, 0, 0, { part: 'tcpCoil', cast: false });
    // bus bars to match
    K.pbox(L1, 0.035, 0.012, 0.40, M.copper, 0.20, 1.575, -0.26, { r: 0.006, b: 0.004, part: 'tcpCoil' });
    K.pbox(L1, 0.035, 0.012, 0.34, M.copper, -0.16, 1.575, -0.29, { r: 0.006, b: 0.004, part: 'tcpCoil' });
    // variable capacitor block
    K.pbox(L1, 0.20, 0.10, 0.18, M.aluDark, 0.0, 1.60, -0.40, { r: 0.02, b: 0.01, part: 'tcpCoil' });
    K.cyl(L1, 0.03, 0.03, 0.07, M.copper, 0.06, 1.66, -0.40, { seg: 16 });

    /* ---------- layer 0 : TCP Match box + TCP coil housing (open cutaway) ---------- */
    const L0 = new THREE.Group(); root.add(L0); out.layers.tcp = L0;
    // tier-2 coil box cutaway (open frame): roof + back + side walls + corner posts
    K.pbox(L0, 0.92, 0.04, 0.92, paint, 0, 1.95, 0, { r: 0.02, b: 0.012, part: 'tcpMatch' });
    K.pbox(L0, 0.92, 0.34, 0.03, paint, 0, 1.78, -0.445, { r: 0.01, b: 0.008, part: 'tcpMatch' });
    K.pbox(L0, 0.03, 0.34, 0.86, paint, -0.445, 1.78, 0, { r: 0.01, b: 0.008, part: 'tcpMatch' });
    K.pbox(L0, 0.03, 0.34, 0.86, paint, 0.445, 1.78, 0, { r: 0.01, b: 0.008, part: 'tcpMatch' });
    [-0.42, 0.42].forEach(function (x) { K.pbox(L0, 0.07, 0.34, 0.07, paint, x, 1.78, 0.42, { r: 0.015, b: 0.01, part: 'tcpMatch' }); });
    // tier-1 TCP Match box — v23 compact box recessed behind the coil-box front
    K.pbox(L0, 0.86, 0.30, 0.62, paint, 0, 2.13, -0.08, { r: 0.024, b: 0.010, part: 'tcpMatch' });
    K.pbox(L0, 0.86, 0.26, 0.02, paint, 0, 2.13, 0.243, { r: 0.014, b: 0.006, part: 'tcpMatch' });
    // small 2×2 warning stickers (left-centre) + round cooling fan (right-front)
    K.decal(L0, K.tex('warnLabelA'), 0.086, 0.034, -0.250, 2.168, 0.255, { part: 'tcpMatch' });
    K.decal(L0, K.tex('warnSmallC'), 0.110, 0.036, -0.136, 2.168, 0.255, { part: 'tcpMatch' });
    K.decal(L0, K.tex('dangerLabelB'), 0.088, 0.040, -0.250, 2.112, 0.255, { part: 'tcpMatch' });
    K.decal(L0, K.tex('warnSmallC'), 0.096, 0.032, -0.140, 2.108, 0.255, { part: 'tcpMatch' });
    K.cyl(L0, 0.068, 0.068, 0.012, M.deep, 0.250, 2.150, 0.252, { rx: Math.PI / 2, seg: 24, part: 'tcpMatch' });
    K.torus(L0, 0.068, 0.008, M.steelDark, 0.250, 2.150, 0.260, { seg: 26, tub: 8, part: 'tcpMatch' });
    K.cyl(L0, 0.018, 0.018, 0.014, M.steelDark, 0.250, 2.150, 0.258, { rx: Math.PI / 2, seg: 14, part: 'tcpMatch' });
    // top lifting clamps ×2
    [-0.38, 0.34].forEach(function (x) {
      K.torus(L0, 0.022, 0.007, M.steel, x, 2.320, 0.150, { part: 'tcpMatch', seg: 18, tub: 8 });
      K.pbox(L0, 0.07, 0.010, 0.10, M.alu, x, 2.292, 0.150, { r: 0.003, b: 0.002, part: 'tcpMatch' });
    });
    // black corrugated scrubber exhaust hose bending up & back from the top-right
    K.tube(L0, [[0.290, 2.282, -0.100], [0.330, 2.400, -0.160], [0.330, 2.560, -0.290], [0.270, 2.740, -0.400], [0.170, 2.880, -0.470]], 0.052, M.rubber, { segLen: 0.05, radial: 14, part: 'tcpMatch' });
    // RF coax arch from match to side RFPP
    K.tube(L0, [[0.36, 2.06, -0.34], [0.60, 2.30, -0.12], [0.78, 1.90, 0.0], [0.76, 1.45, 0.0]], 0.032, M.rubber, { segLen: 0.15, radial: 12, part: 'tcpMatch' });

    /* ---------- horizontal cylindrical CDA heaters on the tier-2 coil-box sides ----------
       v23 (jinwon-heater-zoom.png): stainless barrels plugged horizontally through the
       coil-box side walls, feeding hot CDA air into a plenum ring around the window/coil. */
    global.KiyoCb.buildCdaHeater(L0, { x: -0.460, y: 1.790, z: -0.200, side: -1, name: 'CDAHeaterCH' });
    global.KiyoCb.buildCdaHeater(L0, { x: 0.460, y: 1.790, z: -0.200, side: 1, name: 'CDAHeaterCH' });
    // hot-air plenum ring inside the cutaway + two feed ducts from the heater ports
    K.torus(L0, 0.395, 0.022, M.steelDark, 0, 1.668, 0.000, { rx: Math.PI / 2, seg: 40, tub: 10, part: 'heaters' });
    K.tube(L0, [[-0.440, 1.790, -0.200], [-0.425, 1.752, -0.150], [-0.405, 1.700, -0.060], [-0.395, 1.668, 0.000]], 0.022, M.ductSilver, { segLen: 0.05, radial: 12, part: 'heaters' });
    K.tube(L0, [[0.440, 1.790, -0.200], [0.425, 1.752, -0.150], [0.405, 1.700, -0.060], [0.395, 1.668, 0.000]], 0.022, M.ductSilver, { segLen: 0.05, radial: 12, part: 'heaters' });
    // black cable from the heater cable gland dropping along the coil box
    K.tube(L0, [[-0.520, 1.780, -0.070], [-0.530, 1.680, -0.040], [-0.510, 1.540, -0.040], [-0.470, 1.430, -0.060]], 0.008, M.rubber, { segLen: 0.05, radial: 8, part: 'heaters' });

    /* ---------- Bias Match (real Lam 832-038915-101 drawer) + RF gen ---------- */
    // Bias Match sits beside the upper chamber body (same logical position as the
    // Cb tier-2 front bay) on a shelf bracket at front-right, between coil & ESC level.
    // Hood removed so the internals stay visible in the cutaway / explode mode.
    const bm = global.KiyoCb.buildBiasMatchDrawer(root, { scale: 0.80 });
    bm.group.position.set(0.700, 1.560, 0.460);
    bm.group.rotation.y = 0.70;
    if (bm.hood) bm.hood.visible = false;
    out.bmDrawer = bm; out.bmHood = bm.hood;
    // shelf bracket carrying the drawer + arm to the chamber wall (tier-2 coil-box level)
    const shelf = K.pbox(root, 0.68, 0.030, 0.36, M.steelDark, 0.700, 1.540, 0.460, { r: 0.008, b: 0.004, part: 'biasMatch' });
    shelf.rotation.y = 0.70;
    K.pbox(root, 0.20, 0.040, 0.10, M.steelDark, 0.520, 1.540, 0.330, { r: 0.008, b: 0.004, ry: 0.70, part: 'biasMatch' });
    // copper RF feed from the Bias Match output down to the ESC shaft under the chamber
    K.tube(root, [[0.950, 1.700, 0.250], [0.880, 1.420, 0.300], [0.640, 1.040, 0.300], [0.280, 0.760, 0.200], [0.000, 0.640, 0.020]], 0.020, M.copper, { segLen: 0.08, part: 'biasMatch' });
    // short coolant IN/OUT stubs from the drawer back into the coil-box wall (no floor legs)
    K.tube(root, [[0.520, 1.640, 0.560], [0.470, 1.680, 0.480], [0.440, 1.720, 0.400]], 0.010, M.clearTube, { segLen: 0.05, radial: 8, part: 'biasMatch' });
    K.tube(root, [[0.560, 1.620, 0.400], [0.500, 1.650, 0.330], [0.450, 1.680, 0.280]], 0.010, M.clearTube, { segLen: 0.05, radial: 8, part: 'biasMatch' });
    // RF generator on the plinth (rated LVBP Apex 1513 face)
    const gen = new THREE.Group(); gen.position.set(-0.70, 0.225, 0.46); gen.rotation.y = 0.42; root.add(gen);
    K.pbox(gen, 0.42, 0.20, 0.50, M.dark, 0, 0, 0, { r: 0.02, b: 0.01, part: 'lvbp' });
    K.decal(gen, K.tex('apexFace'), 0.42, 0.20, 0, 0, 0.252, { part: 'lvbp' });

    out.height = 2.4;
    return out;
  }

  global.KiyoChamber = { build: build };
})(window);
