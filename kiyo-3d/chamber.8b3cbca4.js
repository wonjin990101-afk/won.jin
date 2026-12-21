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

    /* ---------- plinth (v37: grouped so the explode view lowers it with the TMP layer) ---------- */
    const plinthG = new THREE.Group(); plinthG.name = 'ChamberPlinth'; root.add(plinthG); out.plinth = plinthG;
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.12, 0.10, 48), M.greyPanel);
    pl.position.y = 0.05; pl.receiveShadow = true; pl.castShadow = true; plinthG.add(pl);
    K.lathe(plinthG, [[0.001, 0.10], [0.98, 0.10], [0.98, 0.125], [0.001, 0.125]], 48, M.steelDark, 0, 0, 0, { cast: false });
    K.decal(plinthG, K.dynText(V.chip + ' · Kiyo TCP Chamber', { w: 1024, h: 96, color: '#3a3f45', size: 52, weight: '800' }), 0.70, 0.064, -0.330, 0.135, 0.800, { rx: -Math.PI / 2 });

    /* ---------- layer 6 : TMP + APC / TGV (v37 precision cutaway) ----------
       Turbo pump (Edwards STP maglev): cut-open casing → 5-stage radial
       rotor blades (real pitch angle) on a conical hub + shaft, fixed stator
       rings on the casing inner wall, copper maglev bearing / thrust coils,
       bottom drive motor with windings + water-cooling channels in the
       bottom flange + KF40 backing port & terracotta heater-jacket foreline.
       TGV / APC (VAT Series 65.0 pendulum valve): valve seat housing with
       O-ring grooves + movable sealing ring, offset pivot shaft with the
       pendulum swing arm + circular throttle plate in a throttled position,
       side stepper motor actuator with heatsink fins / D-Sub / solenoid. */
    const L6 = new THREE.Group(); root.add(L6); out.layers.tmp = L6;
    const TPH0 = Math.PI * (42 / 180), TPHL = Math.PI * (234 / 180);
    if (!M.vatBody) M.vatBody = new THREE.MeshStandardMaterial({ color: 0x2f3338, roughness: 0.52, metalness: 0.72, roughnessMap: K.tex('brushed'), envMapIntensity: 0.95 });
    if (!M.vatBlack) M.vatBlack = new THREE.MeshStandardMaterial({ color: 0x1b1e21, roughness: 0.46, metalness: 0.55, roughnessMap: K.tex('brushed'), envMapIntensity: 0.9 });
    if (!M.tmpSteel) M.tmpSteel = new THREE.MeshStandardMaterial({ color: 0xd8dad6, roughness: 0.28, metalness: 0.86, roughnessMap: K.tex('brushed'), envMapIntensity: 1.3 });
    if (!M.jacket) M.jacket = new THREE.MeshStandardMaterial({ color: 0xffffff, map: K.tex('heaterJacket'), roughness: 0.86, metalness: 0.02, envMapIntensity: 0.45 });
    if (!M.jacketStrap) M.jacketStrap = new THREE.MeshStandardMaterial({ color: 0x161719, roughness: 0.9, metalness: 0.03, envMapIntensity: 0.3 });
    if (!M.coolBlue) M.coolBlue = new THREE.MeshStandardMaterial({ color: 0x2a6fb8, roughness: 0.45, metalness: 0.08, envMapIntensity: 0.7 });
    if (!M.coolRed) M.coolRed = new THREE.MeshStandardMaterial({ color: 0xb3362b, roughness: 0.45, metalness: 0.08, envMapIntensity: 0.7 });
    if (!M.tmpCoil) M.tmpCoil = new THREE.MeshStandardMaterial({ color: 0xc26b34, roughness: 0.3, metalness: 1.0, envMapIntensity: 1.2 });
    function cY(mesh, dx, dy, dz) { mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize()); return mesh; }

    /* ===== TMP ===== */
    (function () {
      // cut-open casing: outer wall / flanges + inner wall (thickness ~0.026) visible through the window
      const casing = [
        [0.001, 0.100], [0.172, 0.100], [0.172, 0.106], [0.204, 0.108], [0.204, 0.124], [0.188, 0.132],
        [0.188, 0.440], [0.204, 0.448], [0.204, 0.470], [0.172, 0.470], [0.172, 0.452], [0.162, 0.442],
        [0.162, 0.132], [0.001, 0.132]
      ];
      K.lathe(L6, casing, 46, M.steelDark, 0, 0, 0, { phiStart: TPH0, phiLength: TPHL, part: 'tmp' });
      // inlet flange bolt circle (top) — only on the covered arc (cut opening left clean)
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        let aa = a * 180 / Math.PI; if (aa > 180) aa -= 360;   // -180 .. 180
        if (aa > 48 || aa < -186) continue;
        K.bolt(L6, Math.cos(a) * 0.193, 0.4705, Math.sin(a) * 0.193, 0.0062, { axis: 'y', part: 'tmp' });
      }
      // water-cooling channels embedded in the bottom flange (blue supply / red return — section dots at the cut)
      [0.116, 0.121].forEach(function (cy, ci) {
        const arcGeo = new THREE.TorusGeometry(0.194, 0.0068, 8, 46, TPHL);
        const am = new THREE.Mesh(arcGeo, ci ? M.coolRed : M.coolBlue);
        am.position.set(0, cy, 0);
        am.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -(Math.PI * 48 / 180))
          .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2));
        am.castShadow = false; am.userData.part = 'tmp'; L6.add(am);
      });
      // coolant fittings + hoses at the back-right side
      cY(K.cyl(L6, 0.011, 0.011, 0.034, M.brass, 0.212, 0.116, -0.040, { seg: 12, part: 'tmp' }), 0.9, 0, -0.35);
      cY(K.cyl(L6, 0.011, 0.011, 0.034, M.brass, 0.212, 0.122, -0.062, { seg: 12, part: 'tmp' }), 0.9, 0, -0.42);
      K.tube(L6, [[0.224, 0.116, -0.045], [0.27, 0.118, -0.06], [0.34, 0.110, -0.05], [0.42, 0.098, -0.03]], 0.0085, M.coolBlue, { segLen: 0.05, radial: 10, part: 'tmp' });
      K.tube(L6, [[0.224, 0.122, -0.066], [0.272, 0.124, -0.086], [0.342, 0.116, -0.078], [0.42, 0.104, -0.060]], 0.0085, M.coolRed, { segLen: 0.05, radial: 10, part: 'tmp' });

      // central shaft + top spinner + conical rotor hub
      K.cyl(L6, 0.016, 0.016, 0.336, M.steel, 0, 0.296, 0, { seg: 20, part: 'tmp' });
      K.lathe(L6, [[0.001, 0.460], [0.020, 0.460], [0.030, 0.466], [0.024, 0.470], [0.001, 0.471]], 24, M.tmpSteel, 0, 0, 0, { part: 'tmp' });
      K.lathe(L6, [[0.016, 0.200], [0.050, 0.204], [0.057, 0.248], [0.064, 0.288], [0.071, 0.328], [0.078, 0.368], [0.085, 0.408], [0.091, 0.446], [0.016, 0.446]], 36, M.tmpSteel, 0, 0, 0, { part: 'tmp' });

      // 5 rotor blade stages (radial blades on the conical hub, pitched ~19–22° from the disc plane)
      const stY = [0.408, 0.368, 0.328, 0.288, 0.248];
      const stTip = [0.158, 0.156, 0.153, 0.150, 0.146];
      const stN = [38, 38, 34, 30, 28];
      const stBeta = [0.36, 0.35, 0.34, 0.33, 0.32];
      stY.forEach(function (y, si) {
        const rHub = 0.089 - si * 0.007;
        const rTip = stTip[si];
        const len = rTip - rHub - 0.006;
        const rMid = rHub + 0.006 + len / 2;
        // stage hub disc (anchors the blade roots)
        K.cyl(L6, rHub + 0.013, rHub + 0.013, 0.014, M.steelDark, 0, y, 0, { seg: 30, part: 'tmp' });
        const geo = new THREE.BoxGeometry(len, 0.0026, 0.013);
        for (let i = 0; i < stN[si]; i++) {
          const th = (i / stN[si]) * Math.PI * 2 + si * 0.19;
          const m = new THREE.Mesh(geo, M.tmpSteel);
          m.position.set(Math.cos(th) * rMid, y, Math.sin(th) * rMid);
          m.rotation.order = 'YXZ'; m.rotation.y = -th; m.rotation.x = stBeta[si];
          m.castShadow = true; m.userData.part = 'tmp'; L6.add(m);
        }
      });

      // fixed stator rings on the casing inner wall (between the rotor stages) + stiffening rings
      const stStY = [0.428, 0.388, 0.348, 0.308, 0.268];
      stStY.forEach(function (y, si) {
        const rOut = 0.1615, rIn = 0.085;
        const len = rOut - rIn;
        const rMid = rIn + len / 2;
        const N = 30;
        const geo = new THREE.BoxGeometry(len, 0.0024, 0.0125);
        for (let i = 0; i < N; i++) {
          const th = (i / N) * Math.PI * 2 + si * 0.17;
          const m = new THREE.Mesh(geo, M.aluDark);
          m.position.set(Math.cos(th) * rMid, y, Math.sin(th) * rMid);
          m.rotation.order = 'YXZ'; m.rotation.y = -th; m.rotation.x = -(0.40 - si * 0.01);
          m.castShadow = false; m.userData.part = 'tmp'; L6.add(m);
        }
        K.torus(L6, rIn, 0.0038, M.steelDark, 0, y, 0, { rx: Math.PI / 2, seg: 34, tub: 6, part: 'tmp', cast: false });
      });

      // maglev bearing coil packs (copper windings) — upper radial, lower radial, axial thrust
      function coilPack(y, R, tr, coreR0, coreR1, coreH) {
        K.lathe(L6, [[coreR0, y - coreH / 2], [coreR1, y - coreH / 2], [coreR1, y + coreH / 2], [coreR0, y + coreH / 2], [coreR0, y - coreH / 2]], 32, M.aluDark, 0, 0, 0, { part: 'tmp' });
        K.torus(L6, R, tr, M.tmpCoil, 0, y, 0, { rx: Math.PI / 2, seg: 34, tub: 10, part: 'tmp' });
      }
      coilPack(0.452, 0.044, 0.011, 0.026, 0.062, 0.016);          // upper radial bearing
      coilPack(0.438, 0.044, 0.010, 0.026, 0.062, 0.014);
      coilPack(0.206, 0.046, 0.011, 0.028, 0.064, 0.016);          // lower radial bearing
      coilPack(0.192, 0.046, 0.010, 0.028, 0.064, 0.014);
      // axial thrust disc + flat coils
      K.cyl(L6, 0.074, 0.074, 0.010, M.steelDark, 0, 0.177, 0, { seg: 34, part: 'tmp' });
      K.torus(L6, 0.052, 0.0085, M.tmpCoil, 0, 0.188, 0, { rx: Math.PI / 2, seg: 32, tub: 8, part: 'tmp' });
      K.torus(L6, 0.052, 0.0085, M.tmpCoil, 0, 0.165, 0, { rx: Math.PI / 2, seg: 32, tub: 8, part: 'tmp' });
      K.lathe(L6, [[0.030, 0.158], [0.068, 0.158], [0.068, 0.161], [0.030, 0.161], [0.030, 0.158]], 30, M.aluDark, 0, 0, 0, { part: 'tmp' });

      // bottom drive motor: rotor can + partially cut stator with copper windings
      K.cyl(L6, 0.050, 0.050, 0.036, M.tmpSteel, 0, 0.148, 0, { seg: 28, part: 'tmp' });
      K.lathe(L6, [[0.064, 0.130], [0.088, 0.130], [0.088, 0.166], [0.064, 0.166], [0.064, 0.130]], 40, M.aluDark, 0, 0, 0, { phiStart: TPH0 + 0.14, phiLength: TPHL - 0.28, part: 'tmp' });
      for (let i = 0; i < 30; i++) {
        const a = Math.PI * (46 / 180) + (i / 29) * Math.PI * (230 / 180);   // only on the covered arc
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.0055, 0.022, 0.0055), M.tmpCoil);
        m.position.set(Math.cos(a) * 0.0735, 0.148, Math.sin(a) * 0.0735);
        m.rotation.y = -a; m.castShadow = false; m.userData.part = 'tmp'; L6.add(m);
      }
      // motor end bell + shaft cap
      K.torus(L6, 0.030, 0.006, M.steelDark, 0, 0.132, 0, { rx: Math.PI / 2, seg: 26, tub: 8, part: 'tmp' });

      // KF40 backing port (right side) + flexible bellows + terracotta MKS heater jacket foreline stub
      const pf = K.cyl(L6, 0.046, 0.046, 0.018, M.tmpSteel, 0.214, 0.140, -0.072, { seg: 22, part: 'tmp' });
      cY(pf, 0.94, 0, -0.34);
      const bpts = [[0.216, 0.140, -0.072], [0.250, 0.138, -0.078], [0.290, 0.130, -0.080], [0.330, 0.122, -0.078]];
      K.tube(L6, bpts, 0.032, M.steel, { segLen: 0.03, radial: 14, part: 'tmp' });
      for (let i = 0; i < 4; i++) {
        const cg = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.0045, 6, 18), M.steelDark);
        cg.position.set(0.226 + i * 0.028, 0.139 - i * 0.005, -0.074 - i * 0.002);
        cg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0.97, -0.14, -0.10).normalize());
        cg.castShadow = false; cg.userData.part = 'tmp'; L6.add(cg);
      }
      const jpts = [[0.315, 0.126, -0.079], [0.380, 0.116, -0.072], [0.460, 0.108, -0.062], [0.560, 0.104, -0.045]];
      K.tube(L6, jpts, 0.048, M.jacket, { segLen: 0.05, radial: 18, part: 'tmp' });
      [0.360, 0.470].forEach(function (px) {
        K.cyl(L6, 0.0505, 0.0505, 0.022, M.jacketStrap, px, px < 0.4 ? 0.119 : 0.107, px < 0.4 ? -0.074 : -0.058, { seg: 20, rz: Math.PI / 2, open: true, part: 'tmp' });
      });
    })();

    /* ===== TGV / APC (VAT Series 65.0 pendulum throttle gate valve) ===== */
    (function () {
      const CUT = { phiStart: TPH0, phiLength: TPHL };
      // bottom ISO-F flange (mounted on the TMP inlet) — cut on the camera-side sector
      K.lathe(L6, [[0.001, 0.470], [0.204, 0.470], [0.214, 0.474], [0.214, 0.480], [0.202, 0.483], [0.001, 0.483]], 46, M.brushAlu, 0, 0, 0, Object.assign({ part: 'apc' }, CUT));
      // hard-anodised valve body housing — cut open on the camera-side window
      K.lathe(L6, [[0.168, 0.483], [0.198, 0.483], [0.198, 0.548], [0.168, 0.548], [0.168, 0.483]], 46, M.vatBody, 0, 0, 0, Object.assign({ part: 'apc' }, CUT));
      // flared top adapter flange meeting the chamber body (Ø 0.60 at y 0.570) — cut
      K.lathe(L6, [[0.168, 0.548], [0.205, 0.548], [0.300, 0.560], [0.300, 0.570], [0.168, 0.570], [0.168, 0.548]], 48, M.brushAlu, 0, 0, 0, Object.assign({ part: 'apc' }, CUT));
      // adapter flange bolt ring (covered arc only, so the cut sector stays clean)
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        let deg = Math.round(a * 180 / Math.PI); if (deg > 180) deg -= 360;
        if (deg > -84 && deg < 42) continue;
        K.bolt(L6, Math.sin(a) * 0.262, 0.5705, Math.cos(a) * 0.262, 0.0064, { axis: 'y', part: 'apc' });
        K.bolt(L6, Math.sin(a) * 0.207, 0.4770, Math.cos(a) * 0.207, 0.0058, { axis: 'y', part: 'apc' });
      }

      // valve seat housing: stepped annular seat ring with two O-ring grooves (sculpted in the lathe profile)
      const seatProf = [[0.132, 0.536], [0.132, 0.556], [0.139, 0.556], [0.139, 0.549], [0.145, 0.549], [0.145, 0.556],
        [0.153, 0.556], [0.153, 0.549], [0.159, 0.549], [0.159, 0.556], [0.168, 0.556], [0.168, 0.548], [0.168, 0.536], [0.132, 0.536]];
      K.lathe(L6, seatProf, 48, M.alu, 0, 0, 0, { part: 'apc' });
      K.torus(L6, 0.142, 0.0034, M.deep, 0, 0.552, 0, { rx: Math.PI / 2, seg: 40, tub: 6, part: 'apc' });      // inner O-ring in groove
      K.torus(L6, 0.156, 0.0034, M.deep, 0, 0.552, 0, { rx: Math.PI / 2, seg: 40, tub: 6, part: 'apc' });      // outer O-ring in groove
      K.torus(L6, 0.150, 0.0052, M.rubber, 0, 0.539, 0, { rx: Math.PI / 2, seg: 40, tub: 8, part: 'apc' });    // spring-loaded Viton sealing ring
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.39;
        K.cyl(L6, 0.0040, 0.0040, 0.013, M.steel, Math.cos(a) * 0.150, 0.533, Math.sin(a) * 0.150, { seg: 8, part: 'apc' });
      }

      // pendulum swing arm + throttle plate (pivots on the offset shaft at x = +0.175, throttled 0.36 rad)
      const PIVX = 0.175, ARM = 0.175;
      const pend = new THREE.Group(); pend.position.set(PIVX, 0, 0); pend.rotation.y = 0.36; L6.add(pend);
      K.pbox(pend, ARM + 0.022, 0.016, 0.052, M.aluDark, -ARM / 2 - 0.004, 0.520, 0, { r: 0.008, b: 0.004, part: 'apc' });
      K.cyl(pend, 0.026, 0.026, 0.030, M.steelDark, 0, 0.520, 0, { seg: 20, part: 'apc' });
      K.cyl(pend, 0.144, 0.144, 0.012, M.tmpSteel, -ARM, 0.520, 0, { seg: 44, part: 'apc' });
      K.torus(pend, 0.137, 0.0045, M.steelDark, -ARM, 0.5145, 0, { rx: Math.PI / 2, seg: 40, tub: 6, part: 'apc' });
      K.cyl(pend, 0.032, 0.032, 0.022, M.steelDark, -ARM, 0.5275, 0, { seg: 20, part: 'apc' });
      K.bolt(pend, -ARM + 0.10, 0.527, 0.0, 0.006, { axis: 'y', part: 'apc' });
      K.bolt(pend, -ARM - 0.09, 0.527, 0.0, 0.006, { axis: 'y', part: 'apc' });

      // offset pivot shaft + rotary feedthrough boss (inside the housing wall on +X)
      K.cyl(L6, 0.015, 0.015, 0.070, M.steel, PIVX, 0.534, 0, { seg: 18, part: 'apc' });
      K.cyl(L6, 0.030, 0.030, 0.020, M.brushAlu, PIVX, 0.556, 0, { seg: 22, part: 'apc' });
      K.torus(L6, 0.030, 0.0045, M.deep, PIVX, 0.566, 0, { rx: Math.PI / 2, seg: 22, tub: 6, part: 'apc' });
      K.torus(L6, 0.022, 0.0035, M.rubber, PIVX, 0.546, 0, { rx: Math.PI / 2, seg: 20, tub: 6, part: 'apc' });

      // side actuator housing (+X) + vertical stepper motor with heatsink fins
      K.pbox(L6, 0.090, 0.074, 0.140, M.vatBody, 0.232, 0.518, 0, { r: 0.014, b: 0.006, part: 'apc' });
      K.pbox(L6, 0.100, 0.010, 0.148, M.vatBlack, 0.232, 0.559, 0, { r: 0.005, b: 0.002, part: 'apc' });
      K.cyl(L6, 0.044, 0.044, 0.092, M.vatBlack, 0.318, 0.534, 0, { seg: 24, part: 'apc' });
      for (let i = 0; i < 7; i++) {
        K.cyl(L6, 0.058, 0.058, 0.005, M.vatBlack, 0.318, 0.500 + i * 0.011, 0, { seg: 24, part: 'apc' });
      }
      K.cyl(L6, 0.048, 0.048, 0.012, M.lightSteel, 0.318, 0.490, 0, { seg: 22, part: 'apc' });
      K.cyl(L6, 0.034, 0.034, 0.012, M.vatBlack, 0.318, 0.586, 0, { seg: 22, part: 'apc' });
      K.pbox(L6, 0.042, 0.010, 0.024, M.steelDark, 0.318, 0.596, 0.008, { r: 0.003, b: 0.0015, part: 'apc' });
      K.decal(L6, K.tex('vatTag'), 0.058, 0.034, 0.232, 0.520, 0.0715, { part: 'apc' });
      K.decal(L6, K.dynText('VAT', { w: 256, h: 128, color: '#8e9499', weight: '900', size: 108, dy: 6 }), 0.070, 0.035, 0.232, 0.567, 0.0715, { part: 'apc' });
      // opening indicator slot + flag on the actuator block
      K.pbox(L6, 0.020, 0.040, 0.006, M.vatBlack, 0.270, 0.518, 0.0715, { r: 0.003, b: 0.001, part: 'apc' });
      K.pbox(L6, 0.012, 0.010, 0.008, M.yellow, 0.270, 0.528, 0.0745, { r: 0.002, b: 0.001, part: 'apc' });
      // solenoid block + blue air tube
      K.pbox(L6, 0.046, 0.030, 0.036, M.vatBlack, 0.240, 0.562, 0.040, { r: 0.005, b: 0.002, part: 'apc' });
      K.cyl(L6, 0.011, 0.011, 0.030, M.coolBlue, 0.258, 0.560, 0.046, { seg: 12, part: 'apc' });
      K.tube(L6, [[0.256, 0.575, 0.046], [0.275, 0.590, 0.050], [0.305, 0.590, 0.030], [0.318, 0.580, 0.006]], 0.0052, M.coolBlue, { segLen: 0.04, radial: 8, part: 'apc' });
      // cable gland + motor cable down the right side
      const gl = K.cyl(L6, 0.012, 0.012, 0.030, M.steelDark, 0.372, 0.500, 0, { seg: 14, part: 'apc' });
      gl.rotation.z = Math.PI / 2;
      K.tube(L6, [[0.386, 0.500, 0], [0.420, 0.492, 0.020], [0.462, 0.452, 0.060], [0.480, 0.360, 0.100], [0.470, 0.250, 0.110], [0.440, 0.160, 0.090]], 0.0070, M.rubber, { segLen: 0.05, radial: 10, part: 'apc' });
    })();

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
    global.KiyoCb.buildCdaHeater(L0, { x: -0.460, y: 1.790, z: -0.200, side: -1, name: 'CDAHeaterCH', panelSpan: 0.22, coverOff: -0.04, grilleOff: 0.16 });
    // v24: right-side CDA heater cover removed in the cutaway (it floated behind the exposed Bias Match drawer)
    // hot-air plenum ring inside the cutaway + two feed ducts from the heater barrel ports
    K.torus(L0, 0.395, 0.022, M.steelDark, 0, 1.668, 0.000, { rx: Math.PI / 2, seg: 40, tub: 10, part: 'heaters' });
    K.tube(L0, [[-0.440, 1.646, -0.240], [-0.425, 1.652, -0.180], [-0.405, 1.660, -0.070], [-0.395, 1.668, 0.000]], 0.022, M.ductSilver, { segLen: 0.05, radial: 12, part: 'heaters' });
    K.tube(L0, [[0.440, 1.646, -0.240], [0.425, 1.652, -0.180], [0.405, 1.660, -0.070], [0.395, 1.668, 0.000]], 0.022, M.ductSilver, { segLen: 0.05, radial: 12, part: 'heaters' });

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
