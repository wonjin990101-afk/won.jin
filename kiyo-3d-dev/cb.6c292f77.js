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
   Lower frame: VAT pendulum TGV (top flange flush to the Cb ceiling plate) +
         smooth stainless Edwards STP-iXA3306C TMP + foreline / gate valve / manometer / insulated hose
         (no matcher drawer in the lower frame)
   v42: VAT TGV (y 0.770..0.910, Ø 0.46 m) + Edwards STP-iXA3306C TMP rebuilt from the real photo
         (y 0.365..0.770, smooth brushed stainless cylinder Ø 0.42 flange / 0.37 body — no maroon band,
         no cooling fins; neck + conical shoulder + main cylinder + groove + lower ring band + window ring
         + bolted HOT SURFACE skirt + black base + red controller 0.344×0.070×0.338) + rear exhaust
         foreline (KF40 bellows → MKS heater jacket → isolation gate valve → exhaust manifold tee →
         floor drop flange on the right white rail) + pneumatic ROUGHING VALVE bypass line from a
         chamber roughing port under the ceiling (x 0.375, z −0.170) into the tee + KF10 N2 purge line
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
     v34 helpers — brushed stainless hex bolt + washer (dense sheet-metal
     bolt rings of the real 920817 / 920819 Cb stack) and the CAUTION
     TOP HEAVY lifting sticker.
     axis: 'x' | '-x' | 'y' | '-y' | 'z' (default) | '-z'
     ===================================================================== */
  function hexMats() {
    if (!M.hexStainless) M.hexStainless = new THREE.MeshStandardMaterial({ color: 0xbcb9b1, roughness: 0.30, metalness: 0.80, envMapIntensity: 1.25 });
    if (!M.washerSteel) M.washerSteel = new THREE.MeshStandardMaterial({ color: 0x8e8d88, roughness: 0.38, metalness: 0.80, envMapIntensity: 1.15 });
  }
  function hexBolt(parent, x, y, z, r, axis, part) {
    hexMats();
    r = r || 0.0062;
    const ax = axis || 'z';
    const dir = ax.charAt(0) === '-' ? -1 : 1;
    const a = ax.charAt(0) === '-' ? ax.slice(1) : ax;
    const rw = r * 1.58, ww = 0.0032, hw = r * 0.92;
    const o1 = dir * ww * 0.5, o2 = dir * (ww + hw * 0.42);
    if (a === 'x') {
      K.cyl(parent, rw, rw, ww, M.washerSteel, x + o1, y, z, { rz: Math.PI / 2, seg: 12, part: part, cast: false });
      K.bolt(parent, x + o2, y, z, r, { axis: 'x', part: part, mat: M.hexStainless });
    } else if (a === 'y') {
      K.cyl(parent, rw, rw, ww, M.washerSteel, x, y + o1, z, { seg: 12, part: part, cast: false });
      K.bolt(parent, x, y + o2, z, r, { axis: 'y', part: part, mat: M.hexStainless });
    } else {
      K.cyl(parent, rw, rw, ww, M.washerSteel, x, y, z + o1, { rx: Math.PI / 2, seg: 12, part: part, cast: false });
      K.bolt(parent, x, y, z + o2, r, { axis: 'z', part: part, mat: M.hexStainless });
    }
  }
  /* CAUTION / arrow / TOP HEAVY lifting sticker (920818·920819) — 3 decals on a white plate */
  function topHeavyDecal(parent, x, y, z, w, h, opts) {
    opts = opts || {};
    const ry = opts.ry || 0;
    const d = opts.d != null ? opts.d : 0.0012;
    K.decal(parent, K.dynText('', { w: 128, h: 128, bg: '#e6e4dc', border: '#9a9a96', borderW: 4 }), w, h, x, y, z, { ry: ry, part: opts.part });
    K.decal(parent, K.dynText('CAUTION', { w: 256, h: 64, color: '#1b1b1b', size: 48, weight: '900' }), w * 0.86, h * 0.16, x + (ry ? (ry > 0 ? d : -d) : 0), y + h * 0.32, z + (ry ? 0 : d), { ry: ry, part: opts.part });
    K.decal(parent, K.dynText('\u2191', { w: 128, h: 128, color: '#1b1b1b', size: 110, weight: '900' }), w * 0.40, h * 0.40, x + (ry ? (ry > 0 ? d : -d) : 0), y + h * 0.02, z + (ry ? 0 : d), { ry: ry, part: opts.part });
    K.decal(parent, K.dynText('TOP HEAVY', { w: 256, h: 48, color: '#1b1b1b', size: 38, weight: '900' }), w * 0.86, h * 0.14, x + (ry ? (ry > 0 ? d : -d) : 0), y - h * 0.33, z + (ry ? 0 : d), { ry: ry, part: opts.part });
  }

  /* v34 — bright white painted perforated sheet (L4 pedestal + right white chassis, 920817/920819) */
  function whitePerfMat(rx, ry) {
    const key = 'perfWhiteSheet@' + rx + 'x' + ry;
    if (!K.M[key]) K.M[key] = new THREE.MeshStandardMaterial({ color: 0xf7f6f0, map: K.texRep('perfFine', rx, ry), roughness: 0.56, metalness: 0.06, bumpMap: K.texRep('perfBump', rx, ry), bumpScale: 0.004, envMapIntensity: 0.8 });
    return K.M[key];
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
      /* v32 — 920817: the front door matches the narrowed 0.90 m Bias Match box (was 0.986). */
      const DW = 0.840, DH = 0.368, DD = 0.018;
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
      K.decal(hood, K.tex('cautionDoorTop'), 0.164, 0.068, -0.300, 0.237, DF + 0.0008, { part: part });
      // top-centre : orange WARNING label flanked by two yellow triangles
      K.decal(hood, K.tex('warnDoorTop'), 0.172, 0.082, 0.050, 0.237, DF + 0.0008, { part: part });
      // lower-centre : compact yellow CAUTION sticker
      K.decal(hood, K.tex('cautionDoorLow'), 0.128, 0.054, 0.070, 0.087, DF + 0.0008, { part: part });
      // lower-left : white square nameplate / service label
      K.decal(hood, K.tex('bmNameplate'), 0.138, 0.062, -0.292, 0.117, DF + 0.0008, { part: part });

      // ---- vertical bolt column (3~4 points) + bottom bolt row ----
      [0.300, 0.205, 0.110].forEach(function (by) { K.bolt(hood, -0.214, by, DF + 0.0008, 0.0066, { part: part }); });
      [-0.236, -0.138, -0.034, 0.100, 0.244, 0.334].forEach(function (bx) { K.bolt(hood, bx, 0.010, DF + 0.0008, 0.0064, { part: part }); });
      [0.300, 0.010].forEach(function (by) { K.bolt(hood, 0.382, by, DF + 0.0008, 0.0062, { part: part }); });

      // ---- top edge : row of hinge knuckles + top-right hinge bracket ----
      [-0.340, -0.210, -0.080, 0.050, 0.176, 0.306].forEach(function (hx) {
        K.cyl(hood, 0.0105, 0.0105, 0.022, M.steelDark, hx, 0.358, DF - 0.004, { rx: Math.PI / 2, seg: 14, part: part });
      });
      K.pbox(hood, 0.086, 0.022, 0.062, M.steelDark, 0.366, 0.354, DF - 0.030, { r: 0.006, b: 0.003, part: part });
      K.cyl(hood, 0.011, 0.011, 0.072, M.steel, 0.338, 0.360, DF - 0.030, { rz: Math.PI / 2, seg: 14, part: part });

      // ---- bottom-left / bottom-right diagonal fixing brackets ----
      plateXY(hood, [[-0.420, -0.012], [-0.290, -0.012], [-0.290, 0.001], [-0.354, 0.028], [-0.388, 0.034], [-0.420, 0.038]],
        0.016, M.steelDark, DF + 0.009, { part: part, b: 0.003 });
      K.bolt(hood, -0.386, 0.012, DF + 0.0175, 0.0090, { part: part });
      plateXY(hood, [[0.420, -0.012], [0.290, -0.012], [0.290, 0.001], [0.354, 0.028], [0.388, 0.034], [0.420, 0.038]],
        0.016, M.steelDark, DF + 0.009, { part: part, b: 0.003 });
      K.bolt(hood, 0.386, 0.012, DF + 0.0175, 0.0090, { part: part });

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
     CDA heater cover assembly (v33 — real-photo rebuild of the ∪ cover +
     detailed built-in CDA heater core)
     refs: real-heater-cover-left/right.png, 920817 / 920819 webp,
           jinwon-heater-zoom.png, zhc-cda-heater.png, US10600620 fig1/fig7a
     ---------------------------------------------------------------------
     Mounted on the side wall of the tier-2 TCP COIL BOX (behind the Bias
     Match front bay):
       · grey bolted side panel on the coil-box wall
       · hollow grey sheet-metal heater cover with the REAL outline — a ∪:
         FLAT top lid (slight overhang, flat latch tongue on the non-hinge
         side, 5 top screws) and a ROUNDED bottom (straight sides down to
         the sweep centre, then an elliptical bottom).  Vertical hinge
         barrel on the edge next to the perforated grille on the left wall
         (920817) and on the rear edge on the right wall (920819).
       · face labels in one row: centre hot-surface WARNING (orange header)
         + a yellow triangle sticker on either side, plus a vertical
         triangle sticker near the non-hinge edge (920817)
       · square perforated grille on the grey panel in front of the cover
       · INSIDE the ∪ cavity: the built-in CDA heater core —
           stainless barrel (Ø82) along z with machined heat-exchange
           grooves, clamp bands with lugs, end flanges + 8-bolt rings, a
           middle CAGE (longitudinal bars with an outward cut-away window)
           that exposes the helical heating coil wound on a white ceramic
           former; white ceramic saddles + stainless straps + panel
           brackets; ceramic terminal block with brass studs and hex nuts;
           red / white / black high-temp leads threaded with ceramic beads;
           thermostat capsule + TC probe; brass CDA gas fittings on the
           head end; dark reflector liner behind the heater
       · below the cover only a small stainless gland block with two glands
         and thin braided leads sweeping down into the side harness
     The hood is a pivot group (userData.coverPivot) hinged on its vertical
     edge; app.js swings it open when 'CDA 히터 커버' is focused, GEN cover
     is OFF, or in the chamber cutaway.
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
    ensureSideMats();
    if (!M.coilWire) M.coilWire = new THREE.MeshStandardMaterial({ color: 0x94765a, roughness: 0.42, metalness: 0.85, envMapIntensity: 0.95 });
    if (!M.braidLead) M.braidLead = new THREE.MeshStandardMaterial({ color: 0xbfc4c8, roughness: 0.55, metalness: 0.75, roughnessMap: K.tex('brushed'), envMapIntensity: 1.0 });
    if (!M.ceramicWarm) M.ceramicWarm = new THREE.MeshStandardMaterial({ color: 0xd8d2c1, roughness: 0.45, metalness: 0.0, envMapIntensity: 0.7 });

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

    /* ---------- v33: hollow ∪ sheet-metal heater cover (flat top, vertical sides, rounded bottom corners) ---------- */
    const CW = 0.320;                             // width along z
    const TOPY = 0.095;                           // flat top lid (world y 1.885)
    const BOTY = -0.080;                          // lowest point of the bottom sweep (world y 1.710)
    const CDEPTH = 0.105;                         // outer depth from panel face
    const FT = 0.010, SK = 0.010;                 // face / skirt sheet thickness
    const X_BACK = 0.014, X_FRONT = X_BACK + CDEPTH;   // 0.014 .. 0.119
    const hs = -1;                                // hinge on the local −Z edge → left wall: front (+Z) edge by the grille (920817); right wall: rear edge (920819)
    const pivotZ = coverZ + hs * CW / 2;
    const pivotX = X_FRONT - 0.006;
    const hood = new THREE.Group(); hood.name = 'CdaCoverPivot';
    hood.position.set(pivotX, 0, pivotZ);
    root.add(hood);
    const hz = function (z) { return z - pivotZ; };     // root-local z → hood-local z
    const hx = function (x) { return x - pivotX; };     // root-local x → hood-local x

    /* outline in the (z, y) plane (920817 / 920819): flat top, straight vertical sides down to
       y = −0.040, rounded bottom corners (36 × 30 mm) and a shallow bottom sweep to y = −0.080 */
    function uPts(hw, top, ccw) {
      const pts = [], N = 5, cr = 0.036, cry = 0.030, cy = -0.040, belly = 0.010, rxB = hw - cr;
      pts.push([-hw, top]);
      for (let i = 0; i <= N; i++) { const t = Math.PI - (i / N) * (Math.PI / 2); pts.push([-(hw - cr) + cr * Math.cos(t), cy - cry * Math.sin(t)]); }
      for (let i = 1; i < 8; i++) { const t = Math.PI - (i / 8) * Math.PI; pts.push([rxB * Math.cos(t), cy - cry - belly * Math.sin(t)]); }
      for (let i = 0; i <= N; i++) { const t = Math.PI / 2 - (i / N) * (Math.PI / 2); pts.push([(hw - cr) + cr * Math.cos(t), cy - cry * Math.sin(t)]); }
      pts.push([hw, top]);
      if (!ccw) pts.reverse();                     // hole outline runs clockwise
      return pts;
    }

    // outer ∪ face plate (front skin of the cover)
    const dface = new THREE.Mesh(K.plate(K.shapeFromPts(uPts(CW / 2, TOPY, true)), FT, { b: 0.0025, seg: 2 }), M.greyHeater);
    dface.rotation.y = -Math.PI / 2;              // outline (z,y) → local, depth centered
    dface.position.set(hx(X_FRONT - FT / 2), 0, hz(coverZ));
    dface.castShadow = true; dface.userData.part = part; hood.add(dface);

    // perimeter skirt wall (∪ ring; open at the back against the side panel)
    const ringShape = K.shapeFromPts(uPts(CW / 2, TOPY, true));
    ringShape.holes.push(K.shapeFromPts(uPts(CW / 2 - SK, TOPY - SK, false)));
    const skirt = new THREE.Mesh(K.plate(ringShape, CDEPTH - FT, { b: 0.002, seg: 2 }), M.greyHeater);
    skirt.rotation.y = -Math.PI / 2;
    skirt.position.set(hx(X_BACK + (CDEPTH - FT) / 2), 0, hz(coverZ));
    skirt.castShadow = true; skirt.userData.part = part; hood.add(skirt);

    // inner folded lip flange around the opening (gives the open hood sheet-metal thickness / return edge)
    const lipShape = K.shapeFromPts(uPts(CW / 2 - SK + 0.003, TOPY - SK + 0.003, true));
    lipShape.holes.push(K.shapeFromPts(uPts(CW / 2 - SK - 0.003, TOPY - SK - 0.003, false)));
    const lip = new THREE.Mesh(K.plate(lipShape, 0.012, { b: 0.001, seg: 2 }), M.steelDark);
    lip.rotation.y = -Math.PI / 2;
    lip.position.set(hx(X_FRONT - FT - 0.006), 0, hz(coverZ));
    lip.castShadow = false; lip.userData.part = part; hood.add(lip);

    // flat top lid: slight overhang all round + short flat latch tongue on the non-hinge edge (tip bent down, 920817) + top screws
    const lidX0 = X_BACK + 0.002, lidX1 = X_FRONT + 0.006;
    K.pbox(hood, lidX1 - lidX0, 0.007, CW + 0.016, M.greyHeater, hx((lidX0 + lidX1) / 2), TOPY + 0.0035, hz(coverZ), { r: 0.002, b: 0.0015, part: part });
    if (side < 0) {   // v34: the protruding latch tongue is only on the LEFT cover (920817); 920819 right cover has none
      K.pbox(hood, 0.086, 0.006, 0.048, M.greyHeater, hx(X_FRONT - 0.038), TOPY + 0.0026, hz(coverZ - hs * (CW / 2 + 0.014)), { r: 0.0015, b: 0.0012, part: part });
      K.pbox(hood, 0.076, 0.0055, 0.030, M.greyHeater, hx(X_FRONT - 0.038), TOPY - 0.0030, hz(coverZ - hs * (CW / 2 + 0.042)), { r: 0.0012, b: 0.001, part: part, rx: 0.45 });
    }
    if (!lod) {
      [-0.105, -0.052, 0, 0.052, 0.105].forEach(function (dz) {
        K.bolt(hood, hx(0.086), TOPY + 0.0074, hz(coverZ + dz), 0.0046, { axis: 'y', part: part });
      });
    }

    const CF = X_FRONT + 0.0012;                  // cover front face (x)
    // face labels in one row: centre hot-surface WARNING + yellow triangle stickers either side
    K.decal(hood, K.tex('warnHot'), 0.106, 0.057, hx(CF), 0.008, hz(coverZ), { ry: Math.PI / 2, part: part });
    K.decal(hood, K.tex('triSticker'), 0.042, 0.042, hx(CF), 0.008, hz(coverZ - 0.104), { ry: Math.PI / 2, part: part });
    K.decal(hood, K.tex('triSticker'), 0.042, 0.042, hx(CF), 0.008, hz(coverZ + 0.104), { ry: Math.PI / 2, part: part });

    // vertical hinge barrel on the hinge edge + fixed ears on the panel + moving leaves on the hood
    const hY0 = -0.040, hY1 = 0.072;
    K.cyl(root, 0.0112, 0.0112, hY1 - hY0, M.steelDark, pivotX, (hY0 + hY1) / 2, pivotZ, { seg: lod ? 10 : 14, part: part });
    if (!lod) {
      K.cyl(root, 0.0082, 0.0082, 0.010, M.steel, pivotX, hY1 + 0.004, pivotZ, { seg: 10, part: part });
      K.cyl(root, 0.0082, 0.0082, 0.010, M.steel, pivotX, hY0 - 0.004, pivotZ, { seg: 10, part: part });
    }
    K.pbox(root, 0.038, 0.046, 0.014, M.steelDark, 0.030, 0.048, pivotZ, { r: 0.004, b: 0.002, part: part });
    K.pbox(root, 0.038, 0.046, 0.014, M.steelDark, 0.030, -0.016, pivotZ, { r: 0.004, b: 0.002, part: part });
    K.pbox(hood, 0.026, 0.046, 0.010, M.steelDark, hx(X_FRONT - 0.018), 0.048, 0.008, { r: 0.003, b: 0.0015, part: part });
    K.pbox(hood, 0.026, 0.046, 0.010, M.steelDark, hx(X_FRONT - 0.018), -0.016, 0.008, { r: 0.003, b: 0.0015, part: part });
    // hood knuckle sleeves wrapping the hinge barrel (rotate with the cover)
    K.cyl(hood, 0.0128, 0.0128, 0.040, M.steelDark, hx(pivotX), 0.048, 0, { seg: lod ? 10 : 12, part: part });
    K.cyl(hood, 0.0128, 0.0128, 0.040, M.steelDark, hx(pivotX), -0.016, 0, { seg: lod ? 10 : 12, part: part });

    /* =================================================================
       v33: BUILT-IN CDA HEATER CORE inside the ∪ cavity (fixed to the wall)
       ================================================================= */
    const inner = new THREE.Group(); inner.name = 'CdaHeaterCore'; root.add(inner);

    // dark steel reflector liner on the panel behind the heater (depth contrast in the cavity)
    const liner = new THREE.Mesh(K.plate(K.shapeFromPts(uPts(CW / 2 - 0.008, TOPY - 0.008, true)), 0.005, { b: 0.001, seg: 2 }), M.aluDark);
    liner.rotation.y = -Math.PI / 2; liner.position.set(X_BACK + 0.004, 0, coverZ);
    liner.castShadow = false; liner.userData.part = part; inner.add(liner);

    /* =================================================================
       v35: real Lam 853-131420-701 in-line CDA air heater (Watlow Firerod
       2045-6115 cartridge, 208 V 1100 W) — finned aluminium heater block
       with cartridge end, CDA gas ports, thermocouple and high-temp leads
       ================================================================= */
    const BLK = 0.196, BD = 0.056, BH = 0.070;          // block length (z) / depth (x) / height (y)
    const BX = 0.061, BY = 0.000, BZ = coverZ;          // block centre (local)
    const BLX0 = BX - BD / 2, BLX1 = BX + BD / 2;       // 0.033 .. 0.089
    const BLY0 = BY - BH / 2, BLY1 = BY + BH / 2;       // -0.035 .. +0.035
    const Z0 = BZ - BLK / 2, Z1 = BZ + BLK / 2;         // hinge-side / free-side block ends

    // main machined aluminium heater body
    K.pbox(inner, BD, BH, BLK, M.alu, BX, BY, BZ, { r: 0.007, b: 0.0045, part: part });
    // stainless end plates + 4 corner bolts each
    [Z0 - 0.001, Z1 + 0.001].forEach(function (ze, ei) {
      const sg = ei === 0 ? -1 : 1;
      K.pbox(inner, BD + 0.004, BH + 0.004, 0.008, M.steel, BX, BY, ze, { r: 0.0025, b: 0.0015, part: part });
      if (!lod) {
        [-1, 1].forEach(function (sx) {
          [-1, 1].forEach(function (sy) {
            K.bolt(inner, BX + sx * 0.022, BY + sy * 0.027, ze + sg * 0.0046, 0.0036, { axis: 'z', part: part });
          });
        });
      }
    });

    // longitudinal cast fins on the outward (+X) face (central section between the gas ports)
    const bFinLen = 0.126;
    for (let i = 0; i < 6; i++) {
      const fy = BY - 0.026 + i * 0.0104;
      K.pbox(inner, 0.010, 0.0044, bFinLen, M.alu, BLX1 + 0.0040, fy, BZ, { r: 0.0016, b: 0.0012, part: part });
    }

    // two CDA gas ports on the lower outer face near the ends + stainless tubes to panel bulkheads
    const GY = BY - 0.012;
    [BZ - 0.078, BZ + 0.078].forEach(function (zg) {
      K.bolt(inner, BLX1 + 0.0025, GY, zg, 0.0100, { axis: 'x', mat: M.brass, part: part });
      K.cyl(inner, 0.0060, 0.0060, 0.012, M.brass, BLX1 + 0.0085, GY, zg, { rz: Math.PI / 2, seg: lod ? 10 : 14, part: part });
      K.bolt(inner, BLX1 + 0.0150, GY, zg, 0.0080, { axis: 'x', mat: M.brass, part: part });
      if (!lod) {
        K.tube(inner, [
          [BLX1 + 0.0145, GY, zg],
          [BLX1 + 0.0160, GY, zg],
          [BLX1 + 0.0150, GY - 0.012, zg],
          [BLX1 + 0.0040, GY - 0.024, zg],
          [0.034, GY - 0.028, zg],
          [0.026, GY - 0.025, zg]
        ], 0.0032, M.steel, { segLen: 0.03, radial: 8, part: part });
        // brass bulkhead compression fitting + steel locknut seated on the liner / panel
        K.cyl(inner, 0.0070, 0.0070, 0.014, M.brass, 0.024, GY - 0.025, zg, { rz: Math.PI / 2, seg: 12, part: part });
        K.bolt(inner, 0.022, GY - 0.025, zg, 0.0105, { axis: 'x', mat: M.steelDark, part: part });
      }
    });

    // Watlow Firerod cartridge heater at the free (+Z) end: collar, hex nut, ceramic cap, lead boot
    const CX = BX, CY = BY + 0.004;
    K.cyl(inner, 0.0115, 0.0115, 0.012, M.steel, CX, CY, Z1 + 0.011, { rx: Math.PI / 2, seg: lod ? 14 : 24, part: part });
    K.torus(inner, 0.0115, 0.0018, M.steelDark, CX, CY, Z1 + 0.0172, { seg: lod ? 14 : 24, tub: 6, part: part });
    K.bolt(inner, CX, CY, Z1 + 0.0205, 0.0108, { axis: 'z', mat: M.steelDark, part: part });
    K.cyl(inner, 0.0082, 0.0072, 0.012, M.ceramic, CX, CY, Z1 + 0.0285, { rx: Math.PI / 2, seg: lod ? 12 : 18, part: part });
    K.cyl(inner, 0.0046, 0.0046, 0.008, M.steelDark, CX, CY, Z1 + 0.0385, { rx: Math.PI / 2, seg: 12, part: part });
    // second (unused) cartridge bore fitted with a brass hex plug
    K.bolt(inner, CX, BY - 0.0185, Z1 + 0.0095, 0.0082, { axis: 'z', mat: M.brass, part: part });

    // white ceramic terminal block on top of the block (hinge side)
    const ZT = BZ - 0.034, TY = BLY1 + 0.016;
    K.pbox(inner, 0.044, 0.016, 0.038, M.ceramicWarm, BX - 0.002, BLY1 + 0.008, ZT, { r: 0.003, b: 0.0015, part: part });
    K.pbox(inner, 0.036, 0.004, 0.030, M.ceramic, BX - 0.002, BLY1 + 0.0175, ZT, { r: 0.0015, b: 0.001, part: part, cast: false });
    const studX = [BX - 0.016, BX - 0.002, BX + 0.012];
    if (!lod) {
      studX.forEach(function (sx) {
        K.cyl(inner, 0.0032, 0.0032, 0.012, M.brass, sx, TY + 0.006, ZT, { seg: 10, part: part });
        K.cyl(inner, 0.0050, 0.0050, 0.002, M.steel, sx, TY + 0.002, ZT, { seg: 12, part: part, cast: false });
        K.bolt(inner, sx, TY + 0.0115, ZT, 0.0052, { axis: 'y', mat: M.brass, part: part });
      });
    }

    // thermocouple well on top (brass compression fitting + sheathed probe) + white lead to right stud
    const ZTC = BZ + 0.016;
    K.bolt(inner, BX + 0.011, BLY1 + 0.004, ZTC, 0.0062, { axis: 'y', mat: M.brass, part: part });
    K.cyl(inner, 0.0042, 0.0042, 0.012, M.brass, BX + 0.011, BLY1 + 0.012, ZTC, { seg: 12, part: part });
    K.cyl(inner, 0.0026, 0.0026, 0.022, M.steel, BX + 0.011, BLY1 + 0.028, ZTC, { seg: 10, part: part });
    K.bolt(inner, BX + 0.011, BLY1 + 0.0405, ZTC, 0.0040, { axis: 'y', mat: M.brass, part: part });
    if (!lod) {
      K.tube(inner, [
        [BX + 0.011, BLY1 + 0.0425, ZTC],
        [BX + 0.012, BLY1 + 0.040, ZTC - 0.010],
        [BX + 0.013, BLY1 + 0.032, ZTC - 0.022],
        [studX[2], TY + 0.020, ZT + 0.012],
        [studX[2], TY + 0.011, ZT]
      ], 0.0020, M.whiteCable, { segLen: 0.03, radial: 6, part: part });
    }

    // snap-disc thermostat capsule clipped on top near the hinge end + thin lead to terminal
    const ZTH = BZ - 0.064;
    K.cyl(inner, 0.0056, 0.0056, 0.020, M.steel, BX + 0.013, BLY1 + 0.007, ZTH, { rx: Math.PI / 2, seg: lod ? 10 : 14, part: part });
    [-0.006, 0.006].forEach(function (dz) {
      K.torus(inner, 0.0062, 0.0014, M.steelDark, BX + 0.013, BLY1 + 0.007, ZTH + dz, { seg: lod ? 12 : 16, tub: 5, part: part });
    });
    if (!lod) {
      K.tube(inner, [
        [BX + 0.013, BLY1 + 0.012, ZTH + 0.010],
        [BX + 0.020, BLY1 + 0.020, ZTH + 0.022],
        [BX + 0.021, BLY1 + 0.022, ZT - 0.010],
        [studX[2] - 0.004, TY + 0.014, ZT - 0.004]
      ], 0.0012, M.black, { segLen: 0.03, radial: 5, part: part });
    }

    // high-temp cartridge leads (red / black), threaded with ceramic beads, routed to terminal block
    if (!lod) {
      const leadY1 = BLY1 + 0.036, leadY2 = BLY1 + 0.040;
      const redPts = [
        [CX - 0.003, CY, Z1 + 0.043],
        [CX - 0.006, CY + 0.008, Z1 + 0.048],
        [CX - 0.014, CY + 0.022, Z1 + 0.040],
        [CX - 0.019, leadY1, Z1 + 0.020],
        [CX - 0.019, leadY2, BZ + 0.058],
        [CX - 0.017, leadY2, BZ + 0.008],
        [CX - 0.014, TY + 0.020, ZT + 0.012],
        [studX[0], TY + 0.011, ZT]
      ];
      const blkPts = [
        [CX + 0.003, CY, Z1 + 0.043],
        [CX + 0.006, CY + 0.008, Z1 + 0.048],
        [CX + 0.010, CY + 0.024, Z1 + 0.040],
        [CX + 0.004, leadY1, Z1 + 0.020],
        [CX + 0.004, leadY2, BZ + 0.058],
        [CX + 0.004, leadY2, BZ + 0.008],
        [CX + 0.002, TY + 0.020, ZT + 0.012],
        [studX[1], TY + 0.011, ZT]
      ];
      K.tube(inner, redPts, 0.0026, M.redCable, { segLen: 0.03, radial: 7, part: part });
      K.tube(inner, blkPts, 0.0026, M.black, { segLen: 0.03, radial: 7, part: part });
      function beadRun(p0, p1, n, r, len) {
        const a = new THREE.Vector3(p0[0], p0[1], p0[2]), b = new THREE.Vector3(p1[0], p1[1], p1[2]);
        const dir = b.clone().sub(a), L = dir.length(); dir.normalize();
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        const g = new THREE.CylinderGeometry(r, r, len, 10);
        for (let i = 0; i < n; i++) {
          const m = new THREE.Mesh(g, M.ceramic);
          m.position.copy(a).addScaledVector(dir, 0.005 + (n === 1 ? 0 : i / (n - 1)) * (L - 0.010));
          m.quaternion.copy(q); m.castShadow = false; m.userData.part = part;
          inner.add(m);
        }
      }
      beadRun(redPts[0], redPts[1], 2, 0.0038, 0.0075);
      beadRun(redPts[1], redPts[2], 3, 0.0038, 0.0075);
      beadRun(blkPts[0], blkPts[1], 2, 0.0038, 0.0075);
      beadRun(blkPts[1], blkPts[2], 3, 0.0038, 0.0075);
    }

    // bottom mounting feet bolted to the panel / liner
    [-0.070, 0.070].forEach(function (dz) {
      const zs = BZ + dz;
      K.pbox(inner, 0.058, 0.008, 0.024, M.steelDark, 0.049, BLY0 - 0.004, zs, { r: 0.002, b: 0.001, part: part });
      K.pbox(inner, 0.012, 0.028, 0.024, M.steelDark, 0.022, BLY0 - 0.010, zs, { r: 0.002, b: 0.001, part: part });
      if (!lod) {
        K.bolt(inner, 0.021, BLY0 - 0.002, zs + 0.007, 0.0034, { axis: 'x', part: part });
        K.bolt(inner, 0.021, BLY0 - 0.002, zs - 0.007, 0.0034, { axis: 'x', part: part });
      }
    });

    /* ---------- below the cover: small stainless gland block + thin braided leads ---------- */
    const gY = -0.094;
    K.pbox(root, 0.030, 0.026, 0.062, M.steel, 0.040, gY, coverZ, { r: 0.006, b: 0.0025, part: part });
    if (!lod) {
      [-0.016, 0.016].forEach(function (dz) {
        K.cyl(root, 0.0105, 0.0105, 0.006, M.brass, 0.040, gY - 0.014, coverZ + dz, { seg: 12, part: part });
        K.cyl(root, 0.0082, 0.0082, 0.016, M.steel, 0.040, gY - 0.024, coverZ + dz, { seg: 12, part: part });
      });
    }
    const leadZ = coverZ + zf(0.030);
    K.tube(root, [[0.040, gY - 0.032, coverZ - 0.016], [0.044, gY - 0.050, coverZ - 0.014], [0.050, gY - 0.074, coverZ + zf(0.012)], [0.050, gY - 0.104, leadZ - zf(0.006)]], 0.0034, M.braidLead, { segLen: 0.04, radial: 8, part: part });
    K.tube(root, [[0.040, gY - 0.032, coverZ + 0.016], [0.046, gY - 0.050, coverZ + 0.014], [0.054, gY - 0.070, coverZ + zf(0.040)], [0.054, gY - 0.100, leadZ + zf(0.010)]], 0.0030, M.redCable, { segLen: 0.04, radial: 8, part: part });
    K.tube(root, [[0.034, gY - 0.034, coverZ], [0.038, gY - 0.054, coverZ + 0.004], [0.042, gY - 0.080, coverZ + zf(0.024)], [0.044, gY - 0.108, leadZ]], 0.0030, M.whiteCable, { segLen: 0.04, radial: 8, part: part });
    K.pbox(root, 0.018, 0.007, 0.040, M.whiteCable, 0.050, gY - 0.072, coverZ + zf(0.012), { r: 0.002, b: 0.001, part: part, cast: false });

    /* ---------- hinge open/close metadata for app.js ---------- */
    root.userData.isCdaHeater = true;
    root.userData.side = side;
    root.userData.coverPivot = hood;
    root.userData.openAngle = -hs * 3.05;         // ≈ +175° outward swing (the hood folds back flat beside the grille so the ∪ cavity is fully exposed from the front)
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
    /* v31 — real brushed-metal / grey sheet-metal tones (920817 / 920819)
       v34 — 실물 사진 색조에 맞춘 전면 재질 교정: 밝고 약간 따뜻한 뉴트럴 브러시드 스테인리스
       (#b4ac9d~#d6d2c8) + 짙은 회색 분체도장 패널 (#8e9092), 푸른 캐스트 제거·금속 반사 강화 */
    if (!M.brushSteel) M.brushSteel = new THREE.MeshStandardMaterial({ color: 0xe2dfd6, roughness: 0.26, metalness: 0.62, roughnessMap: K.tex('brushed'), envMapIntensity: 1.38 });
    if (!M.brushAlu) M.brushAlu = new THREE.MeshStandardMaterial({ color: 0xcecabe, roughness: 0.30, metalness: 0.58, roughnessMap: K.tex('brushed'), envMapIntensity: 1.25 });
    if (!M.greyMetal) M.greyMetal = new THREE.MeshStandardMaterial({ color: 0x90918d, roughness: 0.42, metalness: 0.46, roughnessMap: K.tex('paintNoise'), bumpMap: K.tex('paintNoise'), bumpScale: 0.0012, envMapIntensity: 0.98 });
    if (!M.lightSteel) M.lightSteel = new THREE.MeshStandardMaterial({ color: 0xe2dfd5, roughness: 0.36, metalness: 0.46, roughnessMap: K.tex('paintNoise'), envMapIntensity: 1.08 });
    if (!M.polishSteel) M.polishSteel = new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.15, metalness: 0.96, envMapIntensity: 1.5 });
    if (!M.chamberSteel) M.chamberSteel = new THREE.MeshStandardMaterial({ color: 0xcfcbc1, roughness: 0.30, metalness: 0.55, roughnessMap: K.tex('brushed'), envMapIntensity: 1.1 });
    if (!M._perfW) M._perfW = {};
  }

  /* ---- tier-1 TCP Match left side inspection panel (920817 top) ----
     v34: full-depth panel on the widened tier-1 box (x -0.53 wall, z -0.483..0.113) with a
     dense stainless hex-bolt ring around the perimeter and the 920817 label layout
     (ATTENTION! centre, WARNING upper-front, ATTENTION interlocked panel, notes). ---- */
  function buildLeftT1Side(t1, lod, paint) {
    const g = new THREE.Group(); g.name = 'LeftSideDetail_T1'; t1.add(g);
    const part = 'tcpMatch';
    const X = -0.530;               // tier-1 left wall (flush with the tier-2 body skin)
    const PX = X - 0.006;           // panel centre (-0.536)
    const SX = PX - 0.0075;         // outer face (-0.5435)
    const PZ = -0.185, PL = 0.596;  // z -0.483 .. 0.113
    K.pbox(g, 0.012, 0.252, PL, M.brushSteel, PX, 2.130, PZ, { r: 0.010, b: 0.004, part: part });
    // seam reveal rectangle
    K.b(g, 0.002, 0.003, PL - 0.046, M.seam, SX - 0.0005, 2.240, PZ, { cast: false, part: part });
    K.b(g, 0.002, 0.003, PL - 0.046, M.seam, SX - 0.0005, 2.018, PZ, { cast: false, part: part });
    K.b(g, 0.002, 0.214, 0.003, M.seam, SX - 0.0005, 2.130, PZ - PL / 2 + 0.024, { cast: false, part: part });
    K.b(g, 0.002, 0.214, 0.003, M.seam, SX - 0.0005, 2.130, PZ + PL / 2 - 0.024, { cast: false, part: part });
    // dense stainless hex-bolt ring (top / bottom rows + corner columns)
    if (!lod) {
      for (let i = 0; i < 7; i++) {
        const bz = -0.455 + i * 0.09;
        hexBolt(g, SX, 2.253, bz, 0.0060, '-x', part);
        hexBolt(g, SX, 2.006, bz, 0.0060, '-x', part);
      }
      [2.20, 2.13, 2.06].forEach(function (by) {
        hexBolt(g, SX, by, -0.470, 0.0060, '-x', part);
        hexBolt(g, SX, by, 0.100, 0.0060, '-x', part);
      });
      // rear-upper service hatch seam + hatch bolts
      K.b(g, 0.002, 0.003, 0.168, M.seam, SX - 0.0005, 2.222, -0.390, { cast: false, part: part });
      K.b(g, 0.002, 0.058, 0.003, M.seam, SX - 0.0005, 2.193, -0.472, { cast: false, part: part });
      K.b(g, 0.002, 0.058, 0.003, M.seam, SX - 0.0005, 2.193, -0.308, { cast: false, part: part });
      [[2.211, -0.452], [2.211, -0.328], [2.174, -0.452], [2.174, -0.328]].forEach(function (b) {
        hexBolt(g, SX, b[0], b[1], 0.0052, '-x', part);
      });
      // mid-panel rivet pair near the front edge
      hexBolt(g, SX, 2.130, 0.060, 0.0052, '-x', part);
      hexBolt(g, SX, 2.060, 0.060, 0.0052, '-x', part);
    }
    const LX = SX - 0.0012;
    // ATTENTION! big notice (centre) + service note
    K.decal(g, K.dynText('ATTENTION!', { w: 640, h: 150, bg: '#f1f0ea', color: '#141414', size: 92, weight: '900', border: '#141414', borderW: 8 }), 0.186, 0.044, LX, 2.152, -0.175, { ry: -Math.PI / 2, part: part });
    K.decal(g, K.dynText('Refer to service manual', { w: 512, h: 96, bg: '#f1f0ea', color: '#333333', size: 38, weight: '600' }), 0.150, 0.028, LX, 2.118, -0.175, { ry: -Math.PI / 2, part: part });
    // WARNING (upper-front) + ATTENTION interlocked panel (yellow)
    K.decal(g, K.tex('warnLabelA'), 0.118, 0.050, LX, 2.228, 0.010, { ry: -Math.PI / 2, part: part });
    K.decal(g, K.dynText('ATTENTION', { w: 512, h: 112, bg: '#f1c21d', color: '#141414', size: 60, weight: '900', border: '#141414', borderW: 8 }), 0.112, 0.030, LX, 2.162, 0.010, { ry: -Math.PI / 2, part: part });
    K.decal(g, K.dynText('INTERLOCKED PANEL', { w: 512, h: 96, bg: '#f1c21d', color: '#141414', size: 40, weight: '800' }), 0.112, 0.022, LX, 2.132, 0.010, { ry: -Math.PI / 2, part: part });
    // notes (lower-left) + caution label
    K.decal(g, K.tex('whiteNote'), 0.112, 0.062, LX, 2.058, -0.330, { ry: -Math.PI / 2, part: part });
    K.decal(g, K.tex('dangerLabelB'), 0.106, 0.046, LX, 2.058, -0.130, { ry: -Math.PI / 2, part: part });
    K.decal(g, K.tex('warnSmallC'), 0.100, 0.036, LX, 2.222, -0.330, { ry: -Math.PI / 2, part: part });
    return g;
  }

  /* ---- tier-1 TCP Match right side inspection panel (920819 top) — v34 ----
     full-depth brushed panel (x +0.53 wall, z -0.483..0.113): WARNING + ATTENTION
     interlocked panel + blank sheet in the rear-centre area (920819), hex-bolt ring;
     the R1 scrubber exhaust flange sits on the front part of this same wall. ---- */
  function buildRightT1Side(t1, lod, paint) {
    const g = new THREE.Group(); g.name = 'RightSideDetail_T1'; t1.add(g);
    const part = 'tcpMatch';
    const X = 0.530;
    const PX = X + 0.006, SX = PX + 0.0075;
    const PZ = -0.185, PL = 0.596;
    K.pbox(g, 0.012, 0.252, PL, M.brushSteel, PX, 2.130, PZ, { r: 0.010, b: 0.004, part: part });
    K.b(g, 0.002, 0.003, PL - 0.046, M.seam, SX + 0.0005, 2.240, PZ, { cast: false, part: part });
    K.b(g, 0.002, 0.003, PL - 0.046, M.seam, SX + 0.0005, 2.018, PZ, { cast: false, part: part });
    K.b(g, 0.002, 0.214, 0.003, M.seam, SX + 0.0005, 2.130, PZ - PL / 2 + 0.024, { cast: false, part: part });
    K.b(g, 0.002, 0.214, 0.003, M.seam, SX + 0.0005, 2.130, PZ + PL / 2 - 0.024, { cast: false, part: part });
    if (!lod) {
      for (let i = 0; i < 7; i++) {
        const bz = -0.455 + i * 0.09;
        hexBolt(g, SX, 2.253, bz, 0.0060, 'x', part);
        hexBolt(g, SX, 2.006, bz, 0.0060, 'x', part);
      }
      [2.20, 2.13, 2.06].forEach(function (by) {
        hexBolt(g, SX, by, -0.470, 0.0060, 'x', part);
        hexBolt(g, SX, by, 0.100, 0.0060, 'x', part);
      });
      [2.20, 2.13, 2.06].forEach(function (by) { hexBolt(g, SX, by, -0.305, 0.0052, 'x', part); });
    }
    const LX = SX + 0.0012;
    K.decal(g, K.tex('warnLabelA'), 0.130, 0.054, LX, 2.222, -0.300, { ry: Math.PI / 2, part: part });
    K.decal(g, K.dynText('ATTENTION', { w: 512, h: 112, bg: '#f1c21d', color: '#141414', size: 60, weight: '900', border: '#141414', borderW: 8 }), 0.112, 0.030, LX, 2.150, -0.300, { ry: Math.PI / 2, part: part });
    K.decal(g, K.dynText('INTERLOCKED PANEL', { w: 512, h: 96, bg: '#f1c21d', color: '#141414', size: 40, weight: '800' }), 0.112, 0.022, LX, 2.120, -0.300, { ry: Math.PI / 2, part: part });
    K.decal(g, K.dynText('', { w: 128, h: 128, bg: '#e9e6de', border: '#b9b7b0', borderW: 4 }), 0.124, 0.110, LX, 2.042, -0.300, { ry: Math.PI / 2, part: part });
    K.decal(g, K.tex('labelStrip'), 0.080, 0.020, LX, 2.040, -0.115, { ry: Math.PI / 2, part: part });
    return g;
  }

  /* ---- v32 LEFT L3 cluster (920817): heater barrel under the C-cover + the whole
     pneumatic / vacuum cluster concentrated on the recess wall behind the L1 front box.
     Mounted on the tier-3 rear-body left wall (x -0.40) inside the open left recess
     (x -0.53..-0.40, z -0.50..0.10, y 0.95..1.53) that opens below the tier-2 grey panel. ---- */
  function buildLeftT2Pneumatics(t2, lod) {
    ensureSideMats();
    const g = new THREE.Group(); g.name = 'LeftSideDetail_T2'; t2.add(g);
    const part = 'cb';
    const WALL = -0.400;            // recessed wall (tier-3 rear body left face)

    /* ---------- v33: NO external heater barrel under the C-cover — the heater sits INSIDE the ∪ cover.
       Only the thin braided leads from the cover gland arrive here and are gathered into the side harness. ---------- */
    if (!M.braidLead) M.braidLead = new THREE.MeshStandardMaterial({ color: 0xbfc4c8, roughness: 0.55, metalness: 0.75, roughnessMap: K.tex('brushed'), envMapIntensity: 1.0 });
    {
      const JX = -0.578, JY = 1.588, JZ = -0.268;
      // stainless cable clamp / junction block where the three gland leads arrive and continue down into the harness
      K.pbox(g, 0.024, 0.030, 0.056, M.steel, JX, JY, JZ, { r: 0.004, b: 0.0015, part: part, cast: !lod });
      if (!lod) K.bolt(g, JX - 0.0125, JY, JZ, 0.0052, { axis: 'x', part: part });
      K.tube(g, [[JX, JY - 0.016, JZ + 0.012], [JX + 0.004, 1.556, JZ + 0.010], [JX + 0.028, 1.520, JZ + 0.018], [-0.520, 1.490, -0.292]], lod ? 0.0075 : 0.0065, M.braidLead, { segLen: 0.045, radial: 8, part: part });
      if (!lod) {
        K.tube(g, [[JX - 0.004, JY - 0.016, JZ - 0.012], [JX - 0.008, 1.548, JZ - 0.014], [JX + 0.018, 1.512, JZ - 0.008], [-0.512, 1.475, -0.300]], 0.0040, M.redCable, { segLen: 0.045, radial: 8, part: part });
      }
    }

    // horizontal stainless tubing + small steel bracket below the heater area (920817)
    K.tube(g, [[-0.445, 1.585, -0.300], [-0.520, 1.580, -0.290], [-0.585, 1.570, -0.250], [-0.615, 1.555, -0.190], [-0.612, 1.545, -0.120], [-0.570, 1.540, -0.080], [-0.520, 1.535, -0.060]], 0.0080, M.steel, { segLen: 0.045, radial: 10, part: part });
    K.tube(g, [[-0.445, 1.560, -0.340], [-0.515, 1.552, -0.360], [-0.575, 1.540, -0.340], [-0.602, 1.520, -0.280], [-0.600, 1.495, -0.210]], 0.0060, M.steel, { segLen: 0.045, radial: 8, part: part });
    K.pbox(g, 0.120, 0.020, 0.045, M.steelDark, -0.520, 1.575, -0.220, { r: 0.005, b: 0.002, part: part });

    /* ---------- recess wall mounting plate ---------- */
    K.pbox(g, 0.012, 0.520, 0.560, M.aluDark, WALL - 0.006, 1.240, -0.205, { r: 0.006, b: 0.002, part: part });
    if (!lod) K.b(g, 0.003, 0.003, 0.520, M.seam, WALL - 0.0125, 1.440, -0.205, { cast: false, part: part });

    if (lod) {
      // cluster LOD — only the readable silhouettes
      K.cyl(g, 0.040, 0.040, 0.030, M.steel, WALL - 0.032, 1.455, -0.185, { rz: Math.PI / 2, seg: 14, part: part });
      K.cyl(g, 0.058, 0.058, 0.032, M.steel, WALL - 0.034, 1.335, -0.095, { rz: Math.PI / 2, seg: 16, part: part });
      K.cyl(g, 0.030, 0.030, 0.026, M.steel, WALL - 0.030, 1.215, -0.030, { rz: Math.PI / 2, seg: 14, part: part });
      K.pbox(g, 0.070, 0.085, 0.105, M.steelDark, WALL - 0.040, 1.475, -0.075, { r: 0.008, b: 0.003, part: part });
      K.pbox(g, 0.066, 0.125, 0.105, M.alu, WALL - 0.038, 1.225, -0.265, { r: 0.010, b: 0.003, part: part });
      K.cyl(g, 0.011, 0.011, 0.560, M.steel, -0.588, 1.230, -0.330, { seg: 10, part: part });
      return g;
    }

    /* ---------- KF-25 small vacuum flange with perforated screen blank (y 1.455, z -0.185) ---------- */
    (function () {
      const y = 1.455, z = -0.185, x0 = WALL - 0.012;
      K.cyl(g, 0.026, 0.026, 0.046, M.steel, x0 - 0.023, y, z, { rz: Math.PI / 2, seg: 20, part: part });
      K.cyl(g, 0.040, 0.040, 0.012, M.steel, x0 - 0.052, y, z, { rz: Math.PI / 2, seg: 24, part: part });
      K.torus(g, 0.0395, 0.0072, M.steelDark, x0 - 0.064, y, z, { ry: Math.PI / 2, seg: 24, tub: 8, part: part });
      K.cyl(g, 0.0295, 0.0295, 0.004, M.aluDark, x0 - 0.0595, y, z, { rz: Math.PI / 2, seg: 22, part: part });
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        K.cyl(g, 0.0052, 0.0052, 0.003, M.deep, x0 - 0.0622, y + Math.sin(a) * 0.019, z + Math.cos(a) * 0.019, { rz: Math.PI / 2, seg: 10, part: part, cast: false });
      }
      K.cyl(g, 0.0055, 0.0055, 0.003, M.deep, x0 - 0.0622, y, z, { rz: Math.PI / 2, seg: 10, part: part, cast: false });
      [45, 135, 225, 315].forEach(function (d) {
        const a = d * Math.PI / 180;
        K.bolt(g, x0 - 0.059, y + Math.sin(a) * 0.030, z + Math.cos(a) * 0.030, 0.0046, { axis: 'x', part: part });
      });
    })();

    /* ---------- KF-50 large vacuum flange (y 1.335, z -0.095) ---------- */
    (function () {
      const y = 1.335, z = -0.095, x0 = WALL - 0.012;
      K.cyl(g, 0.036, 0.036, 0.058, M.steel, x0 - 0.029, y, z, { rz: Math.PI / 2, seg: 22, part: part });
      K.cyl(g, 0.058, 0.058, 0.014, M.steel, x0 - 0.064, y, z, { rz: Math.PI / 2, seg: 26, part: part });
      K.torus(g, 0.057, 0.0090, M.steelDark, x0 - 0.078, y, z, { ry: Math.PI / 2, seg: 26, tub: 9, part: part });
      K.cyl(g, 0.047, 0.047, 0.005, M.alu, x0 - 0.0735, y, z, { rz: Math.PI / 2, seg: 24, part: part });
      K.cyl(g, 0.025, 0.025, 0.008, M.deep, x0 - 0.0765, y, z, { rz: Math.PI / 2, seg: 18, part: part });
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        K.cyl(g, 0.0045, 0.0045, 0.003, M.steelDark, x0 - 0.0772, y + Math.sin(a) * 0.036, z + Math.cos(a) * 0.036, { rz: Math.PI / 2, seg: 9, part: part, cast: false });
      }
      [22, 82, 142, 202, 262, 322].forEach(function (d) {
        const a = d * Math.PI / 180;
        K.bolt(g, x0 - 0.0715, y + Math.sin(a) * 0.051, z + Math.cos(a) * 0.051, 0.0048, { axis: 'x', part: part });
      });
    })();

    /* ---------- copper strap + brass terminal near the wall plate bottom ---------- */
    K.pbox(g, 0.010, 0.085, 0.020, M.copper, WALL - 0.020, 1.300, -0.235, { r: 0.003, b: 0.0015, part: part });
    K.pbox(g, 0.018, 0.022, 0.030, M.brass, WALL - 0.022, 1.350, -0.235, { r: 0.004, b: 0.002, part: part });
    K.bolt(g, WALL - 0.032, 1.350, -0.235, 0.0052, { axis: 'x', part: part, mat: M.steelDark });

    /* ---------- two round pressure gauges ---------- */
    function gauge(y, z, r) {
      K.cyl(g, r + 0.003, r + 0.003, 0.026, M.steel, WALL - 0.030, y, z, { rz: Math.PI / 2, seg: 22, part: part });
      K.torus(g, r + 0.002, 0.0035, M.steelDark, WALL - 0.043, y, z, { ry: Math.PI / 2, seg: 22, tub: 6, part: part });
      K.cyl(g, r, r, 0.004, M.whiteGloss, WALL - 0.044, y, z, { rz: Math.PI / 2, seg: 22, part: part, cast: false });
      K.decal(g, K.tex('manoGauge'), r * 1.86, r * 1.86, WALL - 0.0466, y, z, { ry: -Math.PI / 2, part: part });
      K.cyl(g, 0.0075, 0.0075, 0.028, M.brass, WALL - 0.028, y - r - 0.013, z, { seg: 10, part: part });
    }
    gauge(1.215, -0.030, 0.030);
    gauge(1.130, -0.086, 0.025);

    /* ---------- blue-cap filter regulator (FRL) ---------- */
    (function () {
      const y = 1.090, z = -0.150;
      K.pbox(g, 0.030, 0.085, 0.070, M.steelDark, WALL - 0.022, y + 0.010, z, { r: 0.006, b: 0.002, part: part });
      K.cyl(g, 0.026, 0.026, 0.040, M.alu, WALL - 0.049, y + 0.010, z, { rz: Math.PI / 2, seg: 22, part: part });
      K.cyl(g, 0.028, 0.026, 0.032, M.regBlue, WALL - 0.074, y + 0.010, z, { rz: Math.PI / 2, seg: 24, part: part });
      K.torus(g, 0.028, 0.004, M.steelDark, WALL - 0.061, y + 0.010, z, { ry: Math.PI / 2, seg: 22, tub: 6, part: part });
      K.cyl(g, 0.013, 0.015, 0.016, M.black, WALL - 0.095, y + 0.010, z, { rz: Math.PI / 2, seg: 16, part: part });
      K.cyl(g, 0.019, 0.016, 0.038, M.clearTube, WALL - 0.050, y - 0.038, z, { seg: 18, part: part });
      K.torus(g, 0.020, 0.003, M.regBlue, WALL - 0.050, y - 0.018, z, { rx: Math.PI / 2, seg: 18, tub: 6, part: part });
    })();

    /* ---------- silver-cap secondary regulator / filter ---------- */
    (function () {
      const y = 1.062, z = -0.226;
      K.cyl(g, 0.021, 0.021, 0.030, M.alu, WALL - 0.044, y, z, { rz: Math.PI / 2, seg: 20, part: part });
      K.cyl(g, 0.023, 0.021, 0.028, M.steel, WALL - 0.073, y, z, { rz: Math.PI / 2, seg: 22, part: part });
      K.torus(g, 0.023, 0.0035, M.steelDark, WALL - 0.060, y, z, { ry: Math.PI / 2, seg: 20, tub: 6, part: part });
      K.cyl(g, 0.010, 0.012, 0.014, M.black, WALL - 0.094, y, z, { rz: Math.PI / 2, seg: 14, part: part });
      K.cyl(g, 0.016, 0.013, 0.030, M.clearTube, WALL - 0.044, y - 0.028, z, { seg: 16, part: part });
    })();

    /* ---------- solenoid valve manifold block + coils + push fittings (y 1.475, z -0.075) ---------- */
    (function () {
      const y = 1.475, z = -0.075;
      K.pbox(g, 0.070, 0.085, 0.105, M.steelDark, WALL - 0.047, y, z, { r: 0.008, b: 0.003, part: part });
      K.pbox(g, 0.020, 0.080, 0.098, M.alu, WALL - 0.086, y, z, { r: 0.005, b: 0.002, part: part });
      [-0.032, 0.0, 0.032].forEach(function (cz) {
        K.cyl(g, 0.016, 0.016, 0.034, M.black, WALL - 0.106, y - 0.010, z + cz, { rz: Math.PI / 2, seg: 16, part: part });
        K.cyl(g, 0.0075, 0.0075, 0.010, M.steel, WALL - 0.126, y - 0.010, z + cz, { rz: Math.PI / 2, seg: 12, part: part });
        K.cyl(g, 0.0038, 0.0038, 0.004, M.ledAmber, WALL - 0.101, y + 0.014, z + cz, { rz: Math.PI / 2, seg: 8, part: part, cast: false });
      });
      [-0.015, 0.020].forEach(function (cz) {
        K.cyl(g, 0.0085, 0.0085, 0.026, M.steel, WALL - 0.049, y - 0.055, z + cz, { seg: 12, part: part });
        K.torus(g, 0.0090, 0.0028, M.regBlue, WALL - 0.049, y - 0.067, z + cz, { rx: Math.PI / 2, seg: 14, tub: 5, part: part });
      });
      // secondary pair of small valves to the right of the manifold (photo 920817)
      K.pbox(g, 0.050, 0.058, 0.062, M.steelDark, WALL - 0.038, 1.395, -0.005, { r: 0.006, b: 0.002, part: part });
      [-0.022, 0.014].forEach(function (cz) {
        K.cyl(g, 0.012, 0.012, 0.026, M.black, WALL - 0.076, 1.395, -0.005 + cz, { rz: Math.PI / 2, seg: 14, part: part });
      });
    })();

    /* ---------- square aluminium junction box (rear-lower, y 1.225, z -0.265) ---------- */
    (function () {
      const x = WALL - 0.038, y = 1.225, z = -0.265;
      K.pbox(g, 0.066, 0.125, 0.105, M.alu, x, y, z, { r: 0.010, b: 0.003, part: part });
      K.pbox(g, 0.010, 0.105, 0.085, M.alu, x - 0.035, y, z, { r: 0.006, b: 0.002, part: part });
      K.b(g, 0.002, 0.003, 0.076, M.seam, x - 0.041, y + 0.036, z, { cast: false, part: part });
      [[y + 0.050, z - 0.038], [y + 0.050, z + 0.038], [y - 0.050, z - 0.038], [y - 0.050, z + 0.038]].forEach(function (b) {
        K.bolt(g, x - 0.041, b[0], b[1], 0.0056, { axis: 'x', part: part });
      });
      K.decal(g, K.tex('whiteNote'), 0.056, 0.036, x - 0.0418, y + 0.004, z, { ry: -Math.PI / 2, part: part });
      [-0.022, 0.022].forEach(function (gz) {
        K.cyl(g, 0.012, 0.012, 0.020, M.steelDark, x + 0.010, y - 0.072, z + gz, { seg: 12, part: part });
        K.cyl(g, 0.008, 0.008, 0.012, M.rubber, x + 0.010, y - 0.086, z + gz, { seg: 10, part: part });
      });
    })();

    /* ---------- v34: flexible stainless supply tubes with gentle bends + saddle clips (920817)
       (v33의 뻣뻣한 1 m 직선 스테인리스 막대기 2개를 대체) ---------- */
    const tubeA = [[-0.452, 1.512, -0.300], [-0.505, 1.462, -0.302], [-0.548, 1.392, -0.268], [-0.560, 1.290, -0.236],
      [-0.538, 1.170, -0.208], [-0.498, 1.048, -0.190], [-0.468, 0.972, -0.172]];
    const tubeB = [[-0.442, 1.298, -0.066], [-0.500, 1.262, -0.052], [-0.548, 1.202, -0.030], [-0.564, 1.112, -0.008],
      [-0.540, 1.022, 0.006], [-0.492, 0.964, -0.004]];
    K.tube(g, tubeA, 0.0088, M.steel, { segLen: 0.045, radial: 10, part: part });
    K.tube(g, tubeB, 0.0066, M.steel, { segLen: 0.045, radial: 9, part: part });
    [[-0.552, 1.330, -0.246], [-0.500, 1.060, -0.192]].forEach(function (c) {
      K.pbox(g, 0.026, 0.022, 0.050, M.steelDark, c[0] + 0.010, c[1], c[2] + 0.032, { r: 0.004, b: 0.002, part: part });
      K.bolt(g, c[0] + 0.010, c[1], c[2] + 0.058, 0.0050, { part: part });
    });
    [[-0.556, 1.150, -0.020], [-0.500, 0.985, -0.002]].forEach(function (c) {
      K.pbox(g, 0.024, 0.020, 0.046, M.steelDark, c[0] + 0.008, c[1], c[2] - 0.030, { r: 0.004, b: 0.002, part: part });
    });

    /* ---------- pneumatic tubes + wires looping down from the cluster into the pedestal / harness ---------- */
    K.tube(g, [[-0.440, 1.380, -0.050], [-0.500, 1.330, -0.030], [-0.560, 1.280, -0.010], [-0.585, 1.220, 0.020], [-0.560, 1.140, 0.030], [-0.500, 1.060, 0.020], [-0.470, 0.990, 0.010], [-0.465, 0.940, 0.000]],
      0.0062, M.yellow, { segLen: 0.045, radial: 9, part: part });
    K.tube(g, [[-0.440, 1.360, -0.110], [-0.510, 1.310, -0.100], [-0.570, 1.260, -0.090], [-0.590, 1.190, -0.070], [-0.555, 1.110, -0.060], [-0.500, 1.040, -0.070], [-0.468, 0.985, -0.080], [-0.462, 0.940, -0.090]],
      0.0058, M.orange, { segLen: 0.045, radial: 8, part: part });
    K.tube(g, [[-0.440, 1.330, -0.150], [-0.505, 1.270, -0.145], [-0.560, 1.220, -0.140], [-0.580, 1.150, -0.140], [-0.540, 1.080, -0.150], [-0.490, 1.020, -0.160], [-0.460, 0.960, -0.170]],
      0.0055, M.greyPanel, { segLen: 0.045, radial: 8, part: part });
    K.tube(g, [[-0.440, 1.430, -0.220], [-0.505, 1.380, -0.225], [-0.555, 1.310, -0.235], [-0.560, 1.230, -0.250], [-0.520, 1.150, -0.260], [-0.480, 1.070, -0.270], [-0.460, 0.960, -0.280]],
      0.0050, M.rubber, { segLen: 0.045, radial: 8, part: part });
    K.tube(g, [[-0.440, 1.230, -0.320], [-0.510, 1.190, -0.335], [-0.565, 1.110, -0.345], [-0.585, 1.030, -0.350], [-0.560, 0.980, -0.355]],
      0.0048, M.redCable, { segLen: 0.045, radial: 8, part: part });
    K.tube(g, [[-0.440, 1.470, 0.050], [-0.520, 1.450, 0.030], [-0.575, 1.390, 0.000], [-0.590, 1.300, -0.030], [-0.560, 1.210, -0.050], [-0.505, 1.130, -0.060], [-0.470, 1.020, -0.070]],
      0.0050, M.whiteCable, { segLen: 0.045, radial: 8, part: part });
    // hanging wire / connector sprays from the tier-2 underside into the recess (S / U curves, 920817)
    [
      { r: 0.0075, mat: M.rubber, pts: [[-0.440, 1.530, -0.390], [-0.505, 1.480, -0.420], [-0.560, 1.410, -0.390], [-0.548, 1.330, -0.350], [-0.494, 1.280, -0.390], [-0.500, 1.180, -0.430], [-0.548, 1.090, -0.420], [-0.530, 0.990, -0.380], [-0.470, 0.960, -0.400]] },
      { r: 0.0060, mat: M.greySleeve, pts: [[-0.440, 1.530, -0.360], [-0.500, 1.460, -0.378], [-0.548, 1.380, -0.350], [-0.530, 1.300, -0.372], [-0.486, 1.220, -0.400], [-0.520, 1.120, -0.410], [-0.548, 1.030, -0.370], [-0.500, 0.960, -0.390], [-0.465, 0.940, -0.400]] },
      { r: 0.0050, mat: M.yellow, pts: [[-0.440, 1.510, -0.420], [-0.510, 1.450, -0.450], [-0.560, 1.370, -0.415], [-0.540, 1.290, -0.440], [-0.490, 1.210, -0.460], [-0.530, 1.110, -0.466], [-0.560, 1.020, -0.430], [-0.510, 0.960, -0.450], [-0.478, 0.940, -0.465]] },
      { r: 0.0075, mat: M.rubber, pts: [[-0.440, 1.520, -0.030], [-0.510, 1.480, -0.012], [-0.572, 1.400, 0.020], [-0.560, 1.310, -0.010], [-0.520, 1.230, 0.040], [-0.560, 1.140, 0.030], [-0.580, 1.050, -0.020], [-0.520, 0.980, -0.030], [-0.468, 0.960, -0.010]] },
      { r: 0.0055, mat: M.greySleeve, pts: [[-0.440, 1.515, 0.030], [-0.520, 1.470, 0.058], [-0.588, 1.380, 0.072], [-0.576, 1.290, 0.040], [-0.530, 1.210, 0.086], [-0.566, 1.120, 0.076], [-0.586, 1.030, 0.030], [-0.525, 0.970, 0.030], [-0.478, 0.960, 0.060]] }
    ].forEach(function (w) { K.tube(g, w.pts, w.r, w.mat, { segLen: 0.05, radial: 8, part: part }); });
    // small black connectors at the ends of two hanging cables
    K.pbox(g, 0.030, 0.050, 0.032, M.black, -0.512, 1.170, -0.410, { r: 0.005, b: 0.002, part: part, rz: 0.12 });
    K.pbox(g, 0.024, 0.040, 0.026, M.steelDark, -0.500, 1.210, -0.378, { r: 0.004, b: 0.002, part: part });
    return g;
  }

  /* ---- v32 tier-2/tier-3 right side (920819 R3): tilted sensor housing on a horizontal
     shelf bracket + cable clamps on the grey tier-2 panel, all placed behind the moved
     lift rail. The shelf sits below the grey panel (y ~1.33) with the tilted grey sensor
     box on top of it (y ~1.43) — 920819 shows this cluster under the right C-cover. ---- */
  function buildRightT2Side(t2, lod) {
    ensureSideMats();
    const g = new THREE.Group(); g.name = 'RightSideDetail_T2'; t2.add(g);
    const part = 'sensorUnit';   // v46: right-side instrument cluster split off from the cb body
    const WALL = 0.490;             // tier-3 right face (shelf anchor)

    if (lod) {
      const hgl = new THREE.Group(); hgl.position.set(0.560, 1.425, -0.150); hgl.rotation.z = -0.24; g.add(hgl);
      K.pbox(hgl, 0.110, 0.120, 0.200, M.sensorGrey, 0, 0, 0, { r: 0.014, b: 0.005, part: part });
      K.pbox(g, 0.165, 0.024, 0.440, M.alu, 0.575, 1.335, -0.010, { r: 0.008, b: 0.003, part: part });
      K.pbox(g, 0.012, 0.022, 0.440, M.alu, 0.660, 1.350, -0.010, { r: 0.004, b: 0.002, part: part });
      K.pbox(g, 0.022, 0.150, 0.018, M.steelDark, 0.535, 1.610, 0.050, { r: 0.004, b: 0.002, part: part });
      return g;
    }

    /* tilted rectangular sensor / viewport housing with cooling slits (on the shelf) */
    const hg = new THREE.Group(); hg.name = 'RightSensorHousing';
    hg.position.set(0.560, 1.425, -0.150); hg.rotation.z = -0.24; g.add(hg);
    K.pbox(hg, 0.110, 0.120, 0.200, M.sensorGrey, 0, 0, 0, { r: 0.014, b: 0.005, part: part });
    K.pbox(hg, 0.012, 0.100, 0.172, M.alu, 0.056, 0.002, 0, { r: 0.006, b: 0.002, part: part });
    for (let i = 0; i < 5; i++) {
      K.b(hg, 0.004, 0.0042, 0.120, M.deep, 0.0625, -0.018 - i * 0.009, -0.004, { cast: false, part: part });
    }
    // round connector holes on the top-rear face
    [[0.030, 0.048], [-0.020, 0.048]].forEach(function (p) {
      K.cyl(hg, 0.011, 0.011, 0.010, M.deep, p[0], 0.058, p[1] - 0.012, { rx: Math.PI / 2, seg: 12, part: part, cast: false });
    });
    K.cyl(hg, 0.010, 0.010, 0.024, M.steelDark, 0.070, 0.036, -0.060, { rz: Math.PI / 2, seg: 12, part: part });
    K.cyl(hg, 0.007, 0.007, 0.016, M.rubber, 0.086, 0.036, -0.060, { rz: Math.PI / 2, seg: 10, part: part });
    K.pbox(hg, 0.020, 0.026, 0.030, M.black, -0.004, -0.024, 0.104, { r: 0.004, b: 0.002, part: part });
    [[-0.042, 0.044], [-0.042, -0.040], [0.042, 0.044], [0.042, -0.040]].forEach(function (b) {
      K.bolt(hg, 0.062, b[0], b[1], 0.0054, { axis: 'x', part: part });
    });
    K.decal(hg, K.tex('labelStrip'), 0.078, 0.022, 0.063, 0.036, 0, { ry: Math.PI / 2, part: part });
    // v46: status LED + mode tag under the label strip on the tilted housing face
    K.cyl(hg, 0.0034, 0.0034, 0.004, M.ledAmber, 0.0635, -0.032, 0.048, { rz: Math.PI / 2, seg: 10, part: part, cast: false });
    K.cyl(hg, 0.0034, 0.0034, 0.004, M.ledGreen, 0.0635, -0.032, 0.024, { rz: Math.PI / 2, seg: 10, part: part, cast: false });
    K.decal(hg, K.dynText('SENSOR UNIT', { w: 384, h: 80, bg: '#24292f', color: '#eef2f5', size: 46, weight: '800', border: '#8b939b', borderW: 5 }), 0.064, 0.0135, 0.0636, -0.048, -0.020, { ry: Math.PI / 2, part: part, opaque: true });
    // thin blue pneumatic tube from the housing down to the shelf side
    K.tube(g, [[0.596, 1.470, -0.090], [0.630, 1.420, -0.060], [0.648, 1.360, -0.020], [0.640, 1.310, 0.050], [0.600, 1.280, 0.090]], 0.0046, M.regBlue, { segLen: 0.045, radial: 8, part: part });

    /* horizontal shelf-like aluminium bracket below the sensor housing (y ~1.33) */
    K.pbox(g, 0.165, 0.024, 0.440, M.alu, 0.575, 1.335, -0.010, { r: 0.008, b: 0.003, part: part });
    K.pbox(g, 0.012, 0.022, 0.440, M.alu, 0.660, 1.350, -0.010, { r: 0.004, b: 0.002, part: part });
    // top rectangular inset / slot on the shelf
    K.b(g, 0.066, 0.004, 0.110, M.deep, 0.570, 1.3485, -0.020, { cast: false, part: part });
    K.b(g, 0.078, 0.003, 0.122, M.steelDark, 0.570, 1.3468, -0.020, { cast: false, part: part });
    // triangular gussets below the shelf (to the tier-3 right face)
    plateXY(g, [[0.494, 1.272], [0.648, 1.323], [0.494, 1.323]], 0.012, M.alu, -0.190, { part: part, b: 0.002 });
    plateXY(g, [[0.494, 1.272], [0.648, 1.323], [0.494, 1.323]], 0.012, M.alu, 170 / 1000, { part: part, b: 0.002 });
    [[0.520, -0.200], [0.640, -0.200], [0.520, 0.180], [0.640, 0.180]].forEach(function (b) {
      K.bolt(g, b[0], 1.3485, b[1], 0.0054, { axis: 'y', part: part });
    });

    /* cable clamps + connector bundle on the tier-2 right wall (x 0.53, z ~-0.07, under the C-cover rear edge) */
    K.pbox(g, 0.022, 0.170, 0.018, M.steelDark, 0.537, 1.590, -0.070, { r: 0.004, b: 0.002, part: part });
    [[1.660, -0.070], [1.590, -0.070], [1.535, -0.070]].forEach(function (c, i) {
      K.pbox(g, 0.046, 0.024, 0.036, i === 2 ? M.black : M.steelDark, 0.556, c[0], c[1], { r: 0.005, b: 0.002, part: part });
      K.cyl(g, 0.010, 0.010, 0.018, M.brass, 0.580, c[0], c[1], { rz: Math.PI / 2, seg: 10, part: part });
      K.torus(g, 0.0115, 0.0030, M.steel, 0.582, c[0], c[1], { ry: Math.PI / 2, seg: 14, tub: 5, part: part });
    });
    // v32b: white / grey tubes + black cable hug the wall and sweep BACK behind the
    // shelf rear edge (z -0.30) — they no longer cross in front of the shelf / sensor housing
    K.tube(g, [[0.582, 1.660, -0.070], [0.566, 1.620, -0.075], [0.548, 1.570, -0.090], [0.526, 1.512, -0.140], [0.514, 1.460, -0.230], [0.520, 1.410, -0.290], [0.524, 1.330, -0.305], [0.528, 1.240, -0.300], [0.540, 1.170, -0.280]], 0.0062, M.whiteCable, { segLen: 0.05, radial: 8, part: part });
    K.tube(g, [[0.582, 1.590, -0.070], [0.566, 1.550, -0.080], [0.546, 1.505, -0.100], [0.522, 1.450, -0.165], [0.514, 1.400, -0.250], [0.520, 1.330, -0.300], [0.526, 1.250, -0.310], [0.540, 1.190, -0.290]], 0.0055, M.greyPanel, { segLen: 0.05, radial: 8, part: part });
    K.tube(g, [[0.582, 1.535, -0.070], [0.564, 1.500, -0.082], [0.542, 1.462, -0.108], [0.518, 1.412, -0.175], [0.514, 1.360, -0.260], [0.524, 1.300, -0.305], [0.534, 1.220, -0.305]], 0.0090, M.rubber, { segLen: 0.05, radial: 9, part: part });
    K.pbox(g, 0.050, 0.018, 0.026, M.whiteCable, 0.520, 1.470, -0.240, { r: 0.004, b: 0.002, part: part });
    // warning labels on the grey tier-2 right panel, rear of the right C-cover (920819)
    K.decal(g, K.tex('warnLabelA'), 0.130, 0.054, 0.5358, 1.862, -0.370, { ry: Math.PI / 2, part: part });
    K.decal(g, K.tex('dangerLabelB'), 0.120, 0.054, 0.5358, 1.790, -0.370, { ry: Math.PI / 2, part: part });
    K.decal(g, K.tex('labelStrip'), 0.080, 0.022, 0.5358, 1.700, -0.350, { ry: Math.PI / 2, part: part });
    return g;
  }

  /* ---- v32 tier-3 left side : gauge slot + ticks on the front EMO box left face (x -0.49,
     z 0.10..0.532) — 920817 puts this narrow gauge strip right behind the EMO front box corner. ---- */
  function buildLeftT3Side(t3, lod) {
    const g = new THREE.Group(); g.name = 'LeftSideDetail_T3'; t3.add(g);
    const part = 'cb';
    const X = -0.490;
    const GZ = 0.168;
    if (lod) {
      K.b(g, 0.008, 0.270, 0.026, M.deep, X - 0.0035, 1.160, GZ, { cast: false, part: part });
      return g;
    }
    // vertical gauge slot (rear-lower of the front box left face) with scale ticks + rims
    K.b(g, 0.008, 0.280, 0.026, M.deep, X - 0.0035, 1.160, GZ, { cast: false, part: part });
    K.b(g, 0.004, 0.292, 0.005, M.steelDark, X - 0.0050, 1.160, GZ - 0.0155, { cast: false, part: part });
    K.b(g, 0.004, 0.292, 0.005, M.steelDark, X - 0.0050, 1.160, GZ + 0.0155, { cast: false, part: part });
    K.b(g, 0.004, 0.005, 0.036, M.steelDark, X - 0.0050, 1.303, GZ, { cast: false, part: part });
    K.b(g, 0.004, 0.005, 0.036, M.steelDark, X - 0.0050, 1.017, GZ, { cast: false, part: part });
    for (let i = 0; i < 11; i++) {
      K.b(g, 0.003, 0.0022, i % 3 === 0 ? 0.018 : 0.011, M.whiteGloss, X - 0.0056, 1.030 + i * 0.0275, GZ - 0.026, { cast: false, part: part });
      K.b(g, 0.003, 0.0022, i % 3 === 0 ? 0.018 : 0.011, M.whiteGloss, X - 0.0056, 1.030 + i * 0.0275, GZ + 0.026, { cast: false, part: part });
    }
    K.b(g, 0.008, 0.010, 0.004, M.yellow, X - 0.0090, 1.165, GZ + 0.002, { cast: false, part: part });
    // two small dark service holes beside the slot
    [[1.120, GZ + 0.068], [1.090, GZ + 0.086]].forEach(function (p) {
      K.cyl(g, 0.0065, 0.0065, 0.004, M.deep, X - 0.003, p[0], p[1], { rz: Math.PI / 2, seg: 12, part: part, cast: false });
    });
    // seam + label + bolt rows on the front box left face
    K.b(g, 0.003, 0.540, 0.003, M.seam, X - 0.0014, 1.245, 0.330, { cast: false, part: part });
    K.decal(g, K.tex('labelStrip'), 0.080, 0.020, X - 0.0030, 1.400, 0.240, { ry: -Math.PI / 2, part: part });
    K.decal(g, K.tex('warnSmallC'), 0.100, 0.032, X - 0.0030, 1.452, 0.240, { ry: -Math.PI / 2, part: part });
    [1.492, 0.990].forEach(function (y) {
      [0.130, 0.240, 0.350, 0.460].forEach(function (z) {
        hexBolt(g, X - 0.0008, y, z, 0.0064, '-x', part);
      });
    });
    [1.300, 1.100].forEach(function (y) { hexBolt(g, X - 0.0008, y, 0.330, 0.0060, '-x', part); });
    return g;
  }

  /* ---- v44: distributed MKS Baratron E27H capacitance manometers — the v43 stacked 3-gauge
     manifold bank on the left was wrong. In the real Lam 2300 Kiyo each gauge sits on its own
     port: CM1 on the LEFT chamber (L3 recess-wall KF-50 vacuum port, 920817) · CM2 on the RIGHT
     chamber (R3 tier-3 right wall below the sensor shelf, 920819) · CM3 on the lower FORELINE
     (impulse-line riser beside the TMP, 920815). Each unit = chamber port flange + compact
     isolation valve (knurled knob +Z) + one E27H transducer (Ø 0.080 × 0.098 m, brushed
     stainless, top band label, 15-pin D-Sub + cable) with its own CMx · CHAMBER L / CHAMBER R /
     FORELINE sticker. ---- */
  function curvedLabel(parent, texture, radius, height, thetaC, thetaLen, x, y, z, part, opaque) {
    const geo = new THREE.CylinderGeometry(radius, radius, height, 40, 1, true, thetaC - thetaLen / 2, thetaLen);
    const m = new THREE.Mesh(geo, K.labelMat(texture, { opaque: !!opaque }));
    m.position.set(x, y, z);
    m.castShadow = false; m.receiveShadow = false;
    if (part) m.userData.part = part;
    parent.add(m);
    return m;
  }
  function cmMats() {
    ensureSideMats();
    if (!M.cmKnob) M.cmKnob = new THREE.MeshStandardMaterial({ color: 0x121417, roughness: 0.5, metalness: 0.25, envMapIntensity: 0.7 });
  }
  /* one MKS Baratron E27H transducer, axis vertical, body centre (cx, cy, cz); body Ø 0.080 × 0.098 m.
     opts: idx 1|2|3 · thetaC sticker facing · xDOff D-Sub offset from the axis · ferrule · cable path · lod */
  function buildCmTransducer(g, cx, cy, cz, opts) {
    const part = 'manometers';
    const lod = !!opts.lod, idx = opts.idx, xD = cx + (opts.xDOff || 0);
    const R = 0.040, H = 0.098, top = cy + H / 2;
    cmMats();
    // lower VCR collar + brushed stainless body (Ø 80 × 98 mm)
    K.torus(g, 0.0392, 0.0022, M.steel, cx, cy - 0.0475, cz, { rx: Math.PI / 2, seg: lod ? 18 : 36, tub: 6, part: part });
    K.cyl(g, R, R, H, M.brushSteel, cx, cy, cz, { seg: lod ? 14 : 36, part: part, name: 'CmBody' + idx });
    if (lod) {
      K.cyl(g, 0.0412, 0.0412, 0.018, M.cmKnob, cx, top + 0.009, cz, { seg: 14, part: part });
      return;
    }
    // band-label collar (top 28 mm of the body, slightly proud) + 360° MKS wrap label
    K.cyl(g, 0.0418, 0.0418, 0.028, M.steel, cx, top - 0.014, cz, { seg: 40, part: part });
    curvedLabel(g, K.tex('cmBand' + idx), 0.0422, 0.0245, 0, Math.PI * 2, cx, top - 0.014, cz, part, true);
    // curved equipment sticker with the CM id + location
    curvedLabel(g, K.tex('cm' + idx), 0.0406, 0.054, opts.thetaC || 0, 1.42, cx, cy, cz, part, true);
    // black top cap ring + brushed silver top disc + dark gap ring + at-temperature LEDs
    K.cyl(g, 0.0412, 0.0415, 0.018, M.cmKnob, cx, top + 0.009, cz, { seg: 40, part: part });
    K.cyl(g, 0.0300, 0.0300, 0.003, M.steel, cx, top + 0.0165, cz, { seg: 28, part: part });
    K.torus(g, 0.0355, 0.0042, M.black, cx, top + 0.0185, cz, { rx: Math.PI / 2, seg: 28, tub: 6, part: part });
    K.cyl(g, 0.0022, 0.0022, 0.0016, M.ledGreen, cx - 0.0215, top + 0.0186, cz + 0.013, { seg: 10, part: part, cast: false });
    K.cyl(g, 0.0022, 0.0022, 0.0016, M.ledGreen, cx - 0.0215, top + 0.0186, cz - 0.013, { seg: 10, part: part, cast: false });
    // 15-pin D-Sub on top (flange · D shell · pin insert · jackscrews) + plug hood · strain relief · ferrule
    K.pbox(g, 0.025, 0.003, 0.046, M.steel, xD, top + 0.020, cz, { r: 0.0015, b: 0.0008, part: part });
    K.pbox(g, 0.010, 0.011, 0.031, M.steel, xD, top + 0.0265, cz, { r: 0.002, b: 0.001, part: part });
    K.b(g, 0.0075, 0.004, 0.026, M.deep, xD, top + 0.0308, cz, { cast: false, part: part });
    [cz - 0.0205, cz + 0.0205].forEach(function (jz) { K.cyl(g, 0.0026, 0.0026, 0.012, M.steel, xD, top + 0.027, jz, { seg: 10, part: part }); });
    K.pbox(g, 0.030, 0.022, 0.038, M.black, xD, top + 0.041, cz, { r: 0.006, b: 0.002, part: part });
    K.cyl(g, 0.0072, 0.0086, 0.014, M.black, xD, top + 0.059, cz, { seg: 12, part: part });
    K.cyl(g, 0.0068, 0.0068, 0.012, opts.ferrule || M.regBlue, xD, top + 0.074, cz, { seg: 12, part: part });
    if (opts.cable) K.tube(g, opts.cable, 0.0052, M.rubber, { segLen: 0.05, radial: 8, part: part });
  }
  /* compact isolation valve block with a knurled hand knob on the +Z (front) face */
  function cmValveKnob(g, vx, vy, zFace, part) {
    cmMats();
    K.cyl(g, 0.0100, 0.0100, 0.020, M.steel, vx, vy, zFace + 0.010, { rx: Math.PI / 2, seg: 18, part: part });
    K.cyl(g, 0.0120, 0.0120, 0.008, M.steelDark, vx, vy, zFace + 0.024, { rx: Math.PI / 2, seg: 14, part: part });
    K.cyl(g, 0.0190, 0.0190, 0.014, M.cmKnob, vx, vy, zFace + 0.035, { rx: Math.PI / 2, seg: 26, part: part });
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4 + 0.2;
      K.b(g, 0.0045, 0.0045, 0.016, M.cmKnob, vx + Math.cos(a) * 0.019, vy + Math.sin(a) * 0.019, zFace + 0.035, { cast: false, part: part });
    }
    K.cyl(g, 0.0095, 0.0095, 0.002, M.steel, vx, vy, zFace + 0.0428, { rx: Math.PI / 2, seg: 14, part: part });
    K.pbox(g, 0.0030, 0.013, 0.002, M.whiteCable, vx, vy + 0.004, zFace + 0.0438, { r: 0.0008, b: 0.0004, part: part });
  }

  /* ---- CM1 · LEFT chamber (920817 L3): existing KF-50 recess-wall chamber vacuum port → compact
     elbow adapter (lifted 7 mm above the port axis to clear the orange pneumatic tube that passes
     at x −0.51, y 1.310) → short spool → compact isolation valve (knurled knob facing −X) →
     single E27H standing vertical at x −0.585, z −0.045. All hardware keeps below y 1.54 (the
     left CDA heater ∪-cover underside is at y ≈ 1.545); the gauge top (y 1.53) and its cable run
     flat back to the L3 side harness spine at (−0.576, 1.470, −0.396). Clears the L3 solenoid
     manifold (x ≤ −0.531), the KF-25 flange (z −0.185) and the stainless loop tubes (y ≈ 1.54). ---- */
  function buildCM1Left(t3, lod) {
    cmMats();
    const g = new THREE.Group(); g.name = 'CM1_LeftChamber'; t3.add(g);
    const part = 'manometers';
    const Y = 1.337, Z = -0.094, XC = -0.585, GZ = -0.050, CY = 1.403;
    // compact elbow adapter on the existing KF-50 port face (elbow ball centred (x −0.503, y 1.342))
    K.mesh(new THREE.SphereGeometry(0.0165, 16, 10), M.steel, -0.503, 1.342, Z, { parent: g, part: part });
    if (!lod) K.torus(g, 0.0170, 0.0032, M.steelDark, -0.498, 1.339, Z, { ry: Math.PI / 2, seg: 20, tub: 6, part: part });
    // short stainless spool → valve block
    K.cyl(g, 0.0115, 0.0115, 0.064, M.steel, -0.531, Y, Z, { rz: Math.PI / 2, seg: lod ? 10 : 20, part: part });
    if (!lod) K.torus(g, 0.0135, 0.0028, M.steelDark, -0.545, Y, Z, { ry: Math.PI / 2, seg: 20, tub: 6, part: part });
    // compact isolation valve block bridging the port line (z −0.094) to the gauge axis (z −0.050)
    K.pbox(g, 0.048, 0.040, 0.070, M.steel, XC, 1.322, -0.077, { r: 0.007, b: 0.003, part: part, name: 'CmValve1' });
    if (!lod) {
      K.b(g, 0.044, 0.003, 0.064, M.seam, XC, 1.336, -0.077, { cast: false, part: part });
      K.decal(g, K.dynText('CM1 · ISOLATION', { w: 384, h: 96, bg: '#262b31', color: '#eef2f5', size: 36, weight: '800', border: '#98a1a9', borderW: 6 }), 0.042, 0.0105, XC, 1.322, -0.0414, { part: part, opaque: true });
      // valve bonnet + packing nut + knurled hand knob facing −X (toward the viewer from the left)
      K.cyl(g, 0.0100, 0.0100, 0.020, M.steel, XC - 0.034, 1.322, -0.077, { rz: Math.PI / 2, seg: 18, part: part });
      K.cyl(g, 0.0120, 0.0120, 0.008, M.steelDark, XC - 0.048, 1.322, -0.077, { rz: Math.PI / 2, seg: 14, part: part });
      K.cyl(g, 0.0190, 0.0190, 0.014, M.cmKnob, XC - 0.059, 1.322, -0.077, { rz: Math.PI / 2, seg: 26, part: part });
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4 + 0.2;
        K.b(g, 0.016, 0.0045, 0.0045, M.cmKnob, XC - 0.059, 1.322 + Math.sin(a) * 0.019, -0.077 + Math.cos(a) * 0.019, { cast: false, part: part });
      }
      K.cyl(g, 0.0095, 0.0095, 0.002, M.steel, XC - 0.0668, 1.322, -0.077, { rz: Math.PI / 2, seg: 14, part: part });
      K.pbox(g, 0.002, 0.0030, 0.013, M.whiteCable, XC - 0.0678, 1.326, -0.077, { r: 0.0004, b: 0.0004, part: part });
      // 8 VCR nut + neck up to the gauge base
      K.cyl(g, 0.0165, 0.0165, 0.012, M.polishSteel, XC, 1.348, GZ, { seg: 6, part: part });
      K.cyl(g, 0.0092, 0.0092, 0.006, M.steel, XC, 1.351, GZ, { seg: 16, part: part });
    }
    buildCmTransducer(g, XC, CY, GZ, {
      idx: 1, lod: lod, thetaC: -Math.PI / 4, xDOff: 0.010, ferrule: M.regBlue,
      cable: [[-0.575, 1.533, -0.050], [-0.576, 1.536, -0.075], [-0.578, 1.534, -0.115], [-0.580, 1.524, -0.158], [-0.583, 1.512, -0.207], [-0.586, 1.498, -0.255], [-0.588, 1.484, -0.305], [-0.589, 1.474, -0.350], [-0.588, 1.470, -0.395]]
    });
    if (!lod) {
      // white tie wrap where the CM1 cable joins the L3 side harness spine (y 1.470, z −0.396)
      K.pbox(g, 0.026, 0.010, 0.044, M.whiteCable, -0.583, 1.470, -0.393, { r: 0.004, b: 0.002, part: part, ry: 0.35, rz: 0.15 });
    }
    return g;
  }

  /* ---- CM2 · RIGHT chamber (920819 R3): KF-25 chamber vacuum port flange pad on the tier-3
     right wall below the sensor shelf (x 0.490, y 1.075, z 0.030) → weld boss → spool → compact
     isolation valve (knob +Z) → single E27H standing vertical at x 0.588, z 0.030 just under the
     shelf (shelf underside y 1.323). Clears the shelf gussets (z −0.19 / +0.17), the wall seam
     (z 0.10), the lift rail and the lower right harness (z −0.28); cable curls back to the harness. ---- */
  function buildCM2Right(t3, lod) {
    cmMats();
    const g = new THREE.Group(); g.name = 'CM2_RightChamber'; t3.add(g);
    const part = 'manometers';
    const Y = 1.075, Z = 0.030, XC = 0.588, CY = 1.149;
    // KF-25 chamber vacuum port flange pad on the tier-3 right wall + bore + 4 bolts
    K.cyl(g, 0.036, 0.036, 0.014, M.steel, 0.497, Y, Z, { rz: Math.PI / 2, seg: lod ? 14 : 24, part: part });
    K.torus(g, 0.033, 0.0050, M.steelDark, 0.507, Y, Z, { ry: Math.PI / 2, seg: lod ? 14 : 24, tub: 7, part: part });
    K.cyl(g, 0.024, 0.024, 0.005, M.deep, 0.5045, Y, Z, { rz: Math.PI / 2, seg: 18, part: part });
    if (!lod) [45, 135, 225, 315].forEach(function (d) {
      const a = d * Math.PI / 180;
      K.bolt(g, 0.5045, Y + Math.sin(a) * 0.027, Z + Math.cos(a) * 0.027, 0.0046, { axis: 'x', part: part });
    });
    // weld boss + stainless spool
    K.cyl(g, 0.022, 0.022, 0.010, M.steel, 0.514, Y, Z, { rz: Math.PI / 2, seg: lod ? 12 : 20, part: part });
    K.cyl(g, 0.0115, 0.0115, 0.048, M.steel, 0.541, Y, Z, { rz: Math.PI / 2, seg: lod ? 10 : 20, part: part });
    if (!lod) K.torus(g, 0.0135, 0.0028, M.steelDark, 0.532, Y, Z, { ry: Math.PI / 2, seg: 20, tub: 6, part: part });
    // compact isolation valve block (gauge axis in line with the port)
    K.pbox(g, 0.048, 0.036, 0.050, M.steel, XC, 1.070, Z, { r: 0.007, b: 0.003, part: part, name: 'CmValve2' });
    if (!lod) {
      K.b(g, 0.044, 0.003, 0.044, M.seam, XC, 1.084, Z, { cast: false, part: part });
      K.decal(g, K.dynText('CM2 · ISOLATION', { w: 384, h: 96, bg: '#262b31', color: '#eef2f5', size: 36, weight: '800', border: '#98a1a9', borderW: 6 }), 0.040, 0.0105, XC + 0.0246, 1.070, Z, { ry: Math.PI / 2, part: part, opaque: true });
      cmValveKnob(g, XC, 1.070, 0.055, part);
      // 8 VCR nut + neck up to the gauge base
      K.cyl(g, 0.0165, 0.0165, 0.012, M.polishSteel, XC, 1.094, Z, { seg: 6, part: part });
      K.cyl(g, 0.0092, 0.0092, 0.006, M.steel, XC, 1.097, Z, { seg: 16, part: part });
    }
    buildCmTransducer(g, XC, CY, Z, {
      idx: 2, lod: lod, thetaC: Math.PI / 4, xDOff: -0.010, ferrule: M.yellow,
      cable: [[0.578, 1.279, 0.030], [0.579, 1.300, 0.026], [0.581, 1.305, 0.000], [0.582, 1.288, -0.042], [0.576, 1.258, -0.092], [0.558, 1.224, -0.148], [0.534, 1.190, -0.202], [0.514, 1.155, -0.252], [0.503, 1.122, -0.279]]
    });
    if (!lod) {
      // E27H heater jacket band (45 °C controlled sensor) on the lower transducer barrel
      curvedLabel(g, K.dynText('45°C HEATED · MKS E27H', { w: 1024, h: 128, bg: '#b96e12', color: '#fff4dc', size: 54, weight: '800' }),
        0.0408, 0.015, 0, Math.PI * 2, XC, CY - 0.040, Z, part, true);
      K.torus(g, 0.0408, 0.0020, M.cmKnob, XC, CY - 0.031, Z, { rx: Math.PI / 2, seg: 30, tub: 6, part: part });
      K.pbox(g, 0.030, 0.010, 0.040, M.whiteCable, 0.503, 1.118, -0.280, { r: 0.004, b: 0.002, part: part, ry: -0.3, rz: -0.2 });
    }
    return g;
  }

  /* ---- tier-3 right side : thick black rectangular slot-port bezel near the REAR-upper
     corner (920819: z -0.44..-0.24, y 1.23..1.49) + bolted stainless panel ---- */
  function buildRightT3Side(t3, lod) {
    const g = new THREE.Group(); g.name = 'RightSideDetail_T3'; t3.add(g);
    const part = 'cb';
    const X = 0.490;
    // thick black rectangular slot-port bezel near the rear edge of the tier-3 right face
    const PW = 0.200, PH = 0.260, WY = 1.360, WZ = -0.340;   // width along z, height along y
    K.pbox(g, 0.030, PH + 0.040, PW + 0.040, M.black, X + 0.013, WY, WZ, { r: 0.024, b: 0.010, part: part });
    K.pbox(g, 0.044, PH, PW, M.dark, X + 0.018, WY, WZ, { r: 0.018, b: 0.008, part: part });
    const win = new THREE.Mesh(K.plate(roundRectShape(PW - 0.050, PH - 0.070, 0.022), 0.012, { b: 0.003, seg: 3 }), M.windowDark);
    win.rotation.y = Math.PI / 2; win.position.set(X + 0.041, WY, WZ); win.castShadow = false; win.userData.part = part; g.add(win);
    // thin red inner trim line inside the slot window (920819)
    K.pbox(g, 0.004, 0.008, PW - 0.095, M.red, X + 0.0468, WY + 0.030, WZ, { r: 0.002, b: 0.001, cast: false, part: part });
    if (lod) return g;
    // bolt rows along the top / bottom rim of the tier-3 side shell (v34: stainless hex + washer)
    [1.492, 0.990].forEach(function (y) {
      [-0.455, -0.320, -0.180, -0.040, 0.100, 0.240, 0.380, 0.455].forEach(function (z) {
        if (y < 1.0 && (z === 0.240 || z === 0.380)) return; // breaker box occupies this band
        hexBolt(g, X + 0.0006, y, z, 0.0064, 'x', part);
      });
    });
    // rear-body vertical bolt column near the step (z 0.10)
    [1.44, 1.36, 1.28, 1.20, 1.12, 1.04].forEach(function (y) { hexBolt(g, X + 0.0006, y, -0.470, 0.0060, 'x', part); });
    // panel seam at the rear-body / front-box step (z 0.10) + label near the port
    K.b(g, 0.002, 0.500, 0.003, M.seam, X + 0.0004, 1.250, 0.100, { cast: false, part: part });
    K.decal(g, K.tex('labelStrip'), 0.070, 0.018, X + 0.0012, 1.075, 0.445, { ry: Math.PI / 2, part: part });
    return g;
  }

  /* ---- right lift rail : exposed green interlock PCB on the backplate spine behind the
     guide channel (900819 R4: z ~0.15..0.30, y ~1.76..2.00) ---- */
  function buildRightInterlockPcb(rail, lod) {
    ensureSideMats();
    const g = new THREE.Group(); g.name = 'RightInterlockPCB'; rail.add(g);
    const part = 'interlockPcb';   // v46: lift-safety interlock board is its own control part
    const X = 0.718;
    // brushed-steel mounting bracket bridging the backplate spine to the PCB carrier
    K.pbox(g, 0.014, 0.300, 0.220, M.brushSteel, 0.704, 1.875, 0.225, { r: 0.004, b: 0.002, part: part });
    K.pbox(g, 0.016, 0.280, 0.196, M.aluDark, X, 1.875, 0.228, { r: 0.006, b: 0.003, part: part });
    if (!lod) [[1.775, 0.152], [1.775, 0.304], [1.985, 0.152], [1.985, 0.304]].forEach(function (p) {
      K.cyl(g, 0.0065, 0.0065, 0.030, M.brass, X + 0.014, p[0], p[1], { rz: Math.PI / 2, seg: 10, part: part });
    });
    // green board + PCB texture
    K.pbox(g, 0.010, 0.240, 0.170, M.pcbGreen, X + 0.018, 1.875, 0.228, { r: 0.003, b: 0.0015, part: part });
    K.decal(g, K.tex('pcbTop'), 0.162, 0.230, X + 0.0234, 1.875, 0.228, { ry: Math.PI / 2, part: part });
    // ICs, relays, headers, LEDs (3D relief)
    const BX = X + 0.028;
    if (lod) {
      K.pbox(g, 0.014, 0.044, 0.040, M.black, BX, 1.930, 0.200, { r: 0.002, b: 0.001, part: part });
      K.pbox(g, 0.012, 0.034, 0.052, M.black, BX, 1.860, 0.262, { r: 0.002, b: 0.001, part: part });
      K.pbox(g, 0.024, 0.046, 0.042, M.aluDark, BX + 0.002, 1.945, 0.292, { r: 0.004, b: 0.002, part: part });
      return g;
    }
    K.pbox(g, 0.014, 0.044, 0.040, M.black, BX, 1.930, 0.200, { r: 0.002, b: 0.001, part: part });
    K.b(g, 0.004, 0.040, 0.006, M.steel, BX + 0.007, 1.930, 0.172, { cast: false, part: part });
    K.b(g, 0.004, 0.040, 0.006, M.steel, BX + 0.007, 1.930, 0.228, { cast: false, part: part });
    K.pbox(g, 0.012, 0.034, 0.052, M.black, BX, 1.860, 0.262, { r: 0.002, b: 0.001, part: part });
    K.pbox(g, 0.010, 0.026, 0.026, M.black, BX, 1.820, 0.176, { r: 0.002, b: 0.001, part: part });
    K.pbox(g, 0.024, 0.046, 0.042, M.aluDark, BX + 0.002, 1.945, 0.292, { r: 0.004, b: 0.002, part: part });
    // white multi-pin headers along bottom edge
    [0.160, 0.212, 0.272].forEach(function (hz) {
      K.pbox(g, 0.020, 0.024, 0.038, M.whiteCable, BX, 1.778, hz, { r: 0.003, b: 0.0015, part: part });
      K.b(g, 0.003, 0.006, 0.026, M.deep, BX + 0.0105, 1.778, hz, { cast: false, part: part });
    });
    // rear-edge connectors + status LEDs
    K.pbox(g, 0.018, 0.030, 0.022, M.black, BX, 1.812, 0.300, { r: 0.003, b: 0.0015, part: part });
    K.pbox(g, 0.018, 0.028, 0.022, M.black, BX, 1.925, 0.300, { r: 0.003, b: 0.0015, part: part });
    K.cyl(g, 0.0045, 0.0045, 0.006, M.ledGreen, BX + 0.002, 1.838, 0.286, { rz: Math.PI / 2, seg: 10, part: part, cast: false });
    K.cyl(g, 0.0045, 0.0045, 0.006, M.ledAmber, BX + 0.002, 1.852, 0.268, { rz: Math.PI / 2, seg: 10, part: part, cast: false });
    K.pbox(g, 0.018, 0.018, 0.062, M.teal, BX - 0.002, 1.990, 0.196, { r: 0.003, b: 0.001, part: part });
    [[1.778, 0.156], [1.778, 0.300], [1.972, 0.156], [1.972, 0.300]].forEach(function (p) {
      K.bolt(g, X + 0.024, p[0], p[1], 0.0052, { axis: 'x', part: part });
    });
    // white / blue leads from the board bottom down to the accumulator / carriage
    // v46: bracket tag + wired DIN connector at the bottom edge of the carrier
    K.decal(g, K.dynText('LIFT INTERLOCK', { w: 512, h: 96, bg: '#1d2126', color: '#e8ecef', size: 52, weight: '800', border: '#7d868e', borderW: 5 }), 0.096, 0.0180, 0.7118, 1.730, 0.225, { ry: Math.PI / 2, part: part, opaque: true });
    K.pbox(g, 0.020, 0.026, 0.040, M.steelDark, BX - 0.006, 1.756, 0.300, { r: 0.004, b: 0.0015, part: part });
    K.cyl(g, 0.0060, 0.0060, 0.014, M.ribbonGrey || M.greyPanel, BX - 0.006, 1.738, 0.300, { seg: 10, part: part });
    K.tube(g, [[X + 0.026, 1.756, 0.170], [X + 0.030, 1.720, 0.170], [X + 0.028, 1.680, 0.190], [X + 0.020, 1.640, 0.210], [X + 0.006, 1.600, 0.220]], 0.0048, M.whiteCable, { segLen: 0.05, radial: 8, part: part });
    K.tube(g, [[X + 0.026, 1.756, 0.284], [X + 0.034, 1.710, 0.286], [X + 0.036, 1.660, 0.270], [X + 0.028, 1.610, 0.250], [X + 0.010, 1.570, 0.240]], 0.0045, M.regBlue, { segLen: 0.05, radial: 8, part: part });
    return g;
  }

  /* ---- right lift rail : cylindrical accumulator / pneumatic tank behind the guide channel (R4) ---- */
  function buildRightAccumulator(rail, lod) {
    const g = new THREE.Group(); g.name = 'RightAccumulator'; rail.add(g);
    const part = 'pneumatics';   // v46: pneumatic tank / FRL cluster is its own utility part
    const CX = 0.640, CZ = 0.215;
    K.lathe(g, [[0.001, 1.170], [0.042, 1.170], [0.050, 1.185], [0.053, 1.210], [0.053, 1.420], [0.049, 1.445], [0.038, 1.470], [0.020, 1.492], [0.012, 1.502], [0.001, 1.502]],
      lod ? 16 : 28, M.steel, CX, 0, CZ, { part: part });
    K.cyl(g, 0.057, 0.059, 0.050, M.black, CX, 1.150, CZ, { seg: lod ? 14 : 22, part: part });
    // mounting straps back to the backplate spine (x 0.692..0.708)
    K.pbox(g, 0.050, 0.030, 0.080, M.steelDark, 0.678, 1.250, 0.175, { r: 0.005, b: 0.002, part: part });
    K.pbox(g, 0.050, 0.030, 0.080, M.steelDark, 0.678, 1.390, 0.175, { r: 0.005, b: 0.002, part: part });
    K.pbox(g, 0.050, 0.042, 0.070, M.steelDark, 0.678, 1.152, 0.175, { r: 0.005, b: 0.002, part: part });
    K.cyl(g, 0.011, 0.011, 0.030, M.brass, CX, 1.512, CZ, { seg: 12, part: part });
    if (lod) return g;
    K.torus(g, 0.0545, 0.0040, M.steelDark, CX, 1.250, CZ, { rx: Math.PI / 2, seg: 24, tub: 6, part: part });
    K.torus(g, 0.0545, 0.0040, M.steelDark, CX, 1.390, CZ, { rx: Math.PI / 2, seg: 24, tub: 6, part: part });
    [1.250, 1.390].forEach(function (yy) { K.bolt(g, 0.7006, yy, 0.175, 0.0056, { axis: 'z', part: part }); });
    // top elbow + blue pneumatic tube up to the carriage / PCB leads
    K.tube(g, [[CX, 1.526, CZ], [0.640, 1.548, 0.250], [0.660, 1.560, 0.290], [0.688, 1.575, 0.320], [0.706, 1.592, 0.344]], 0.0048, M.regBlue, { segLen: 0.045, radial: 8, part: part });
    // small pressure gauge facing +X on the backplate beside the tank
    K.cyl(g, 0.024, 0.024, 0.018, M.steel, 0.713, 1.420, 0.260, { rz: Math.PI / 2, seg: 20, part: part });
    K.torus(g, 0.0235, 0.0035, M.steelDark, 0.722, 1.420, 0.260, { ry: Math.PI / 2, seg: 20, tub: 6, part: part });
    K.decal(g, K.tex('manoGauge'), 0.042, 0.042, 0.7235, 1.420, 0.260, { ry: Math.PI / 2, part: part });
    K.cyl(g, 0.0065, 0.0065, 0.026, M.brass, 0.713, 1.394, 0.260, { seg: 10, part: part });
    K.decal(g, K.tex('labelStrip'), 0.056, 0.016, 0.6938, 1.300, CZ, { ry: Math.PI / 2, part: part });
    // v46: compact FRL (filter-regulator + bowl) on the backplate below the tank top + CDA supply tag
    K.pbox(g, 0.026, 0.056, 0.046, M.steelDark, 0.714, 1.318, 0.135, { r: 0.005, b: 0.002, part: part });
    K.cyl(g, 0.018, 0.018, 0.050, M.steel, 0.726, 1.268, 0.135, { seg: 16, part: part });
    K.cyl(g, 0.019, 0.019, 0.009, M.deep, 0.726, 1.291, 0.135, { seg: 16, part: part });
    K.cyl(g, 0.015, 0.015, 0.028, M.regBlue, 0.726, 1.229, 0.135, { seg: 14, part: part });
    K.cyl(g, 0.0060, 0.0060, 0.014, M.brass, 0.742, 1.318, 0.135, { rz: Math.PI / 2, seg: 10, part: part });
    K.tube(g, [[0.742, 1.318, 0.135], [0.752, 1.330, 0.170], [0.744, 1.372, 0.215], [0.726, 1.398, 0.250]], 0.0042, M.regBlue, { segLen: 0.04, radial: 8, part: part });
    K.decal(g, K.dynText('CDA SUPPLY', { w: 384, h: 96, bg: '#1d2126', color: '#e8ecef', size: 46, weight: '800', border: '#7d868e', borderW: 5 }), 0.072, 0.0180, 0.7092, 1.452, 0.135, { ry: Math.PI / 2, part: part, opaque: true });
    return g;
  }

  /* ---- right lift rail : slide carriage + sensor box on the guide channel (y ~1.70) ---- */
  function buildRightCarriage(rail, lod) {
    const g = new THREE.Group(); g.name = 'RightSlideCarriage'; rail.add(g);
    const part = 'liftRail';
    const X = 0.705;                    // guide channel +X face
    K.pbox(g, 0.040, 0.140, 0.150, M.alu, X + 0.020, 1.700, 0.360, { r: 0.010, b: 0.004, part: part });
    if (lod) { K.pbox(g, 0.030, 0.054, 0.050, M.dark, X + 0.044, 1.700, 0.455, { r: 0.005, b: 0.002, part: part }); return g; }
    K.pbox(g, 0.012, 0.100, 0.120, M.steelDark, X + 0.042, 1.700, 0.360, { r: 0.006, b: 0.002, part: part });
    // 4 roller bearings on the carriage (axes along X, riding the channel face)
    [[1.652, 0.318], [1.652, 0.402], [1.748, 0.318], [1.748, 0.402]].forEach(function (p) {
      K.cyl(g, 0.016, 0.016, 0.026, M.rubber, X + 0.050, p[0], p[1], { rz: Math.PI / 2, seg: 16, part: part });
      K.cyl(g, 0.0065, 0.0065, 0.032, M.steel, X + 0.050, p[0], p[1], { rz: Math.PI / 2, seg: 10, part: part });
    });
    [[1.762, 0.312], [1.762, 0.408], [1.638, 0.312], [1.638, 0.408]].forEach(function (p) {
      K.bolt(g, X + 0.050, p[0], p[1], 0.0056, { axis: 'x', part: part });
    });
    // small sensor / limit-switch box with LED + cable
    K.pbox(g, 0.030, 0.054, 0.050, M.dark, X + 0.044, 1.700, 0.455, { r: 0.005, b: 0.002, part: part });
    K.cyl(g, 0.0045, 0.0045, 0.006, M.ledAmber, X + 0.060, 1.716, 0.455, { rz: Math.PI / 2, seg: 8, part: part, cast: false });
    K.cyl(g, 0.0085, 0.0085, 0.016, M.steelDark, X + 0.044, 1.666, 0.455, { seg: 10, part: part });
    K.tube(g, [[X + 0.044, 1.660, 0.455], [X + 0.050, 1.620, 0.440], [X + 0.044, 1.580, 0.420], [X + 0.028, 1.550, 0.400]], 0.0048, M.rubber, { segLen: 0.045, radial: 8, part: part });
    // L-shaped limit switch arm under the carriage
    K.pbox(g, 0.040, 0.010, 0.026, M.steelDark, X + 0.020, 1.610, 0.318, { r: 0.003, b: 0.0015, part: part });
    K.cyl(g, 0.010, 0.010, 0.016, M.steel, X + 0.040, 1.598, 0.318, { rz: Math.PI / 2, seg: 12, part: part });
    return g;
  }

  /* ---- right lower : pneumatic valve / mini cylinder module on the lower lift column top (y ~1.10) ---- */
  function buildRightAcTop(lc, lod) {
    ensureSideMats();
    const g = new THREE.Group(); g.name = 'RightAcTopModule'; lc.add(g);
    const part = 'pneumatics';   // v46: lower-column pneumatic valve manifold / cylinder module
    // top mounting shelf over the lower lift cabinet
    K.pbox(g, 0.080, 0.014, 0.150, M.steelDark, 0.560, 1.098, 0.425, { r: 0.005, b: 0.002, part: part });
    if (lod) {
      K.pbox(g, 0.060, 0.080, 0.090, M.alu, 0.560, 1.146, 0.395, { r: 0.008, b: 0.003, part: part });
      K.cyl(g, 0.023, 0.023, 0.075, M.steel, 0.566, 1.146, 0.470, { rx: Math.PI / 2, seg: 14, part: part });
      return g;
    }
    // valve manifold block + two solenoid coils
    K.pbox(g, 0.060, 0.080, 0.090, M.alu, 0.560, 1.146, 0.395, { r: 0.008, b: 0.003, part: part });
    [0.374, 0.416].forEach(function (cz) {
      K.cyl(g, 0.014, 0.014, 0.030, M.black, 0.560, 1.198, cz, { seg: 16, part: part });
      K.cyl(g, 0.0065, 0.0065, 0.008, M.steel, 0.560, 1.218, cz, { seg: 10, part: part });
      K.cyl(g, 0.0075, 0.0075, 0.018, M.steel, 0.596, 1.133, cz, { rz: Math.PI / 2, seg: 10, part: part });
      K.torus(g, 0.0080, 0.0024, M.regBlue, 0.605, 1.133, cz, { ry: Math.PI / 2, seg: 12, tub: 5, part: part });
    });
    // mini horizontal pneumatic cylinder module
    K.cyl(g, 0.023, 0.023, 0.075, M.steel, 0.566, 1.146, 0.470, { rx: Math.PI / 2, seg: 22, part: part });
    [0.435, 0.505].forEach(function (ez) {
      K.cyl(g, 0.026, 0.026, 0.008, M.steelDark, 0.566, 1.146, ez, { rx: Math.PI / 2, seg: 20, part: part });
    });
    K.cyl(g, 0.009, 0.009, 0.022, M.brass, 0.566, 1.174, 0.446, { seg: 12, part: part });
    K.pbox(g, 0.024, 0.006, 0.060, M.steelDark, 0.560, 1.090, 0.425, { r: 0.003, b: 0.001, part: part });
    K.bolt(g, 0.560, 1.110, 0.360, 0.0056, { axis: 'y', part: part });
    K.bolt(g, 0.560, 1.110, 0.492, 0.0056, { axis: 'y', part: part });
    // small blue / yellow tubes down into the lower harness
    K.tube(g, [[0.601, 1.133, 0.374], [0.606, 1.080, 0.360], [0.606, 1.010, 0.330], [0.590, 0.940, 0.290], [0.560, 0.880, 0.250]], 0.0050, M.regBlue, { segLen: 0.045, radial: 8, part: part });
    K.tube(g, [[0.601, 1.133, 0.416], [0.604, 1.080, 0.410], [0.600, 1.010, 0.380], [0.582, 0.940, 0.340], [0.552, 0.880, 0.300]], 0.0044, M.yellow, { segLen: 0.045, radial: 8, part: part });
    return g;
  }

  /* ---- right side main cable harness bundle (2F→lower right, 920819 R5) ---- */
  function buildRightHarness(low, lod) {
    const g = new THREE.Group(); g.name = 'RightLowerHarness'; low.add(g);
    const part = 'rightHarness';   // v46: right-side cable / hose service bay split off from the cb body
    /* v32 — bulky multi-strand bundle hanging on the tower's right side BEHIND the moved lift
       rail (z -0.45..0.05): leaves the tier-2 right side, bulges out past the tier-3 right face
       (x 0.76) and coils down into the open lower-right chassis. */
    /* v34 — the bundle now leaves the tier-3 right wall BELOW the slanted sensor / aluminium shelf
       (start y 1.10 < 1.15) so the shelf and sensor stay fully exposed (920819), and stays closer
       to the body (max x 0.722 instead of 0.77). */
    const spine = [[0.500, 1.100, -0.280], [0.580, 1.075, -0.260], [0.660, 1.030, -0.200], [0.705, 0.950, -0.130],
      [0.722, 0.850, -0.060], [0.718, 0.740, 0.010], [0.708, 0.630, 0.050], [0.710, 0.520, 0.030],
      [0.712, 0.440, -0.020], [0.690, 0.370, -0.070], [0.640, 0.320, -0.100], [0.560, 0.300, -0.110],
      [0.460, 0.330, -0.110], [0.400, 0.350, -0.120], [0.360, 0.390, -0.140], [0.310, 0.430, -0.155], [0.265, 0.450, -0.172], [0.230, 0.456, -0.186]];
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
      { r: 0.0075, mat: M.greySleeve, off: [-0.015, 0.006, -0.014] },
      { r: 0.0140, mat: M.greySleeve, off: [0.020, 0.018, -0.022] },
      { r: 0.0110, mat: M.rubber, off: [-0.018, -0.016, 0.018] },
      { r: 0.0090, mat: M.greySleeve, off: [0.024, -0.014, 0.008] },
      { r: 0.0125, mat: M.cableBlack || M.rubber, off: [-0.022, 0.020, -0.004] },
      { r: 0.0060, mat: M.whiteCable, off: [0.018, 0.026, 0.016] },
      { r: 0.0055, mat: M.redCable, off: [-0.020, -0.024, -0.020] },
      { r: 0.0080, mat: M.greySleeve, off: [0.006, -0.024, 0.022] },
      { r: 0.0065, mat: M.yellow, off: [-0.012, 0.024, -0.018] }
    ];
    strands.forEach(function (s) {
      K.tube(g, shift(spine, s.off[0], s.off[1], s.off[2]), s.r, s.mat, { segLen: 0.06, radial: lod ? 7 : 9, part: part });
    });
    // bulky grey sleeve bundle + corrugated hose on the outer side of the U (920819 R5)
    if (!lod) {
      const big2 = shift(spine, 0.030, 0.006, -0.030);
      K.tube(g, big2, 0.024, M.greySleeve, { segLen: 0.06, radial: 12, part: part });
      const hose1 = [[0.500, 1.060, -0.180], [0.600, 1.040, -0.160], [0.690, 0.990, -0.100], [0.730, 0.900, -0.030], [0.728, 0.780, 0.030], [0.712, 0.660, 0.050], [0.680, 0.540, 0.010], [0.640, 0.460, -0.050]];
      K.tube(g, hose1, 0.021, M.rubber, { segLen: 0.05, radial: 12, part: part });
      ribs(g, hose1, 0.0235, 0.0040, M.rubber, 13, { seg: 16, part: part });
      const hose2 = [[0.495, 1.120, -0.300], [0.600, 1.090, -0.280], [0.690, 1.030, -0.230], [0.740, 0.940, -0.170], [0.742, 0.820, -0.130], [0.728, 0.700, -0.150], [0.700, 0.600, -0.200]];
      K.tube(g, hose2, 0.017, M.greyPanel, { segLen: 0.05, radial: 12, part: part });
      ribs(g, hose2, 0.0195, 0.0035, M.greyPanel, 11, { seg: 16, part: part });
    }
    // second hanging loop (rear-right, big grey sleeve U) + black corrugated hose
    const loop = [[0.500, 1.020, -0.380], [0.600, 0.990, -0.390], [0.680, 0.930, -0.370], [0.710, 0.820, -0.340], [0.705, 0.710, -0.350], [0.660, 0.610, -0.380], [0.590, 0.560, -0.390], [0.520, 0.590, -0.380], [0.480, 0.660, -0.360]];
    K.tube(g, loop, 0.018, M.greySleeve, { segLen: 0.06, radial: lod ? 7 : 10, part: part });
    if (!lod) {
      // black corrugated hose coil + copper-brown loop at the lower rear (920819 R5)
      const hose = [[0.495, 1.000, -0.430], [0.590, 0.960, -0.445], [0.665, 0.880, -0.440], [0.700, 0.770, -0.425], [0.665, 0.670, -0.430], [0.585, 0.620, -0.440]];
      K.tube(g, hose, 0.022, M.rubber, { segLen: 0.05, radial: 12, part: part });
      ribs(g, hose, 0.0245, 0.0040, M.rubber, 11, { seg: 16, part: part });
      const cop = [[0.620, 0.760, -0.330], [0.680, 0.720, -0.340], [0.705, 0.650, -0.350], [0.690, 0.570, -0.350], [0.640, 0.530, -0.340], [0.590, 0.560, -0.320]];
      K.tube(g, cop, 0.020, M.copperDark, { segLen: 0.05, radial: 12, part: part });
      K.pbox(g, 0.090, 0.130, 0.110, M.steelDark, 0.600, 0.760, -0.360, { r: 0.014, b: 0.006, part: part });
      K.cyl(g, 0.050, 0.050, 0.140, M.steel, 0.672, 0.760, -0.300, { seg: 20, part: part });
      // secondary branches : tier-2 / shelf side down to the same bundle
      K.tube(g, [[0.512, 1.200, -0.300], [0.520, 1.180, -0.280], [0.514, 1.150, -0.280], [0.510, 1.115, -0.282], [0.508, 1.095, -0.280]], 0.0060, M.greySleeve, { segLen: 0.05, radial: 8, part: part });
      K.tube(g, [[0.508, 1.120, -0.292], [0.512, 1.100, -0.288], [0.510, 1.080, -0.284], [0.508, 1.060, -0.282], [0.510, 1.040, -0.282]], 0.0050, M.rubber, { segLen: 0.05, radial: 8, part: part });
      // white cable ties + steel P-clips along the bundle
      [[0.705, 0.950, -0.130], [0.722, 0.850, -0.060], [0.718, 0.740, 0.010], [0.708, 0.630, 0.050],
       [0.710, 0.520, 0.030], [0.690, 0.370, -0.070], [0.560, 0.300, -0.110], [0.400, 0.380, -0.120]].forEach(function (p) {
        K.pbox(g, 0.046, 0.013, 0.046, M.whiteCable, p[0], p[1], p[2], { r: 0.004, b: 0.002, part: part });
      });
      // v46: cable wrap tags on the three front ties (POWER / SENSOR / PNEUM lines of the bundle)
      [[0.722, 0.850, -0.060, 'POWER'], [0.718, 0.740, 0.010, 'SENSOR'], [0.708, 0.630, 0.050, 'PNEUM']].forEach(function (t) {
        K.decal(g, K.dynText(t[3], { w: 256, h: 64, bg: '#eceae3', color: '#15171a', size: 40, weight: '800' }), 0.040, 0.011, t[0] + 0.0236, t[1], t[2], { ry: Math.PI / 2, part: part, opaque: true });
      });
      [[0.950, -0.130], [0.850, -0.060], [0.740, 0.010]].forEach(function (p) {
        K.pbox(g, 0.030, 0.022, 0.032, M.steelDark, 0.724, p[0], p[1], { r: 0.005, b: 0.002, part: part });
        K.bolt(g, 0.724, p[0], p[1], 0.0050, { part: part });
      });
      // black multi-pin connectors on the bundle
      [[0.705, 0.950, -0.130], [0.690, 0.370, -0.070]].forEach(function (p) {
        K.pbox(g, 0.036, 0.064, 0.036, M.black, p[0], p[1], p[2], { r: 0.006, b: 0.003, part: part, rz: 0.35 });
        K.pbox(g, 0.028, 0.016, 0.040, M.steelDark, p[0] - 0.012, p[1] - 0.036, p[2], { r: 0.004, b: 0.002, part: part, rz: 0.35 });
      });
      // thin red tag wire riding the same path
      K.tube(g, [[0.660, 1.030, -0.200], [0.705, 0.950, -0.130], [0.722, 0.850, -0.060], [0.718, 0.740, 0.010], [0.708, 0.630, 0.050]], 0.0032, M.redCable, { segLen: 0.07, radial: 6, part: part });
    }
    return g;
  }

  /* ---- v34 right lower dense bay (920819): under the tier-3 right wall and behind the lift
     rail the real Cb is packed with cable bundles, grey/black corrugated hoses, a valve
     manifold, copper pipe loops and connectors over the white chassis. ---- */
  function buildRightLowerDense(low, lod) {
    ensureSideMats();
    const g = new THREE.Group(); g.name = 'RightLowerDense'; low.add(g);
    const part = 'rightHarness';   // v46: dense right-lower service bay (hoses · copper loops · valve manifold · connectors)
    if (!M.urethane) M.urethane = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.88, metalness: 0.05, envMapIntensity: 0.35 });
    // --- copper pipe loops (two U-loops at the lower rear + one insulated copper-brown loop) ---
    const cop1 = [[0.530, 0.150, -0.400], [0.585, 0.125, -0.390], [0.640, 0.125, -0.365], [0.672, 0.165, -0.335], [0.675, 0.240, -0.320], [0.642, 0.283, -0.312], [0.592, 0.280, -0.325], [0.570, 0.235, -0.340]];
    K.tube(g, cop1, 0.0155, M.copperDark, { segLen: 0.05, radial: lod ? 7 : 11, part: part });
    const cop2 = [[0.545, 0.560, -0.410], [0.605, 0.592, -0.415], [0.665, 0.580, -0.398], [0.696, 0.525, -0.372], [0.688, 0.452, -0.350], [0.635, 0.415, -0.355], [0.585, 0.440, -0.372], [0.566, 0.495, -0.385]];
    K.tube(g, cop2, 0.0135, M.copperDark, { segLen: 0.05, radial: lod ? 7 : 11, part: part });
    // insulated copper-brown service loop arching behind the harness
    const cop3 = [[0.500, 0.840, -0.250], [0.565, 0.815, -0.270], [0.630, 0.775, -0.288], [0.672, 0.700, -0.298], [0.674, 0.610, -0.305], [0.630, 0.535, -0.315], [0.575, 0.495, -0.325]];
    K.tube(g, cop3, 0.019, M.copperDark, { segLen: 0.05, radial: lod ? 7 : 12, part: part });
    // --- big grey corrugated hose arch (920819 centre) ---
    const hoseG = [[0.510, 0.920, -0.100], [0.595, 0.888, -0.105], [0.670, 0.812, -0.112], [0.700, 0.705, -0.120], [0.688, 0.590, -0.132], [0.640, 0.500, -0.150], [0.580, 0.455, -0.168], [0.545, 0.440, -0.190]];
    K.tube(g, hoseG, 0.027, M.greySleeve, { segLen: 0.05, radial: lod ? 8 : 12, part: part });
    if (lod) return g;
    ribs(g, hoseG, 0.0298, 0.0045, M.greySleeve, 22, { seg: 16, part: part });
    // brass unions on the copper loops
    [[0.585, 0.125, -0.390], [0.696, 0.525, -0.372], [0.592, 0.280, -0.325]].forEach(function (p) {
      K.cyl(g, 0.022, 0.022, 0.034, M.brass, p[0], p[1], p[2], { rz: Math.PI / 2, seg: 14, part: part });
    });
    // --- black corrugated hose arch ---
    const hoseB = [[0.505, 0.870, -0.170], [0.580, 0.840, -0.183], [0.650, 0.760, -0.200], [0.690, 0.655, -0.208], [0.672, 0.555, -0.226], [0.620, 0.485, -0.243], [0.555, 0.465, -0.260]];
    K.tube(g, hoseB, 0.022, M.rubber, { segLen: 0.05, radial: 12, part: part });
    ribs(g, hoseB, 0.0245, 0.0042, M.rubber, 20, { seg: 16, part: part });
    // --- multi-strand cable bundles weaving through the bay ---
    function bundle(pts, offs, n) {
      for (let i = 0; i < n; i++) {
        const o = offs[i % offs.length];
        K.tube(g, pts.map(function (p) { return [p[0] + o[0], p[1] + o[1], p[2] + o[2]]; }), o[3], o[4], { segLen: 0.06, radial: 9, part: part });
      }
    }
    const bunA = [[0.500, 0.910, -0.420], [0.580, 0.878, -0.442], [0.650, 0.820, -0.442], [0.695, 0.730, -0.420], [0.702, 0.625, -0.406], [0.670, 0.525, -0.410], [0.605, 0.470, -0.420], [0.535, 0.478, -0.428]];
    bundle(bunA, [
      [0, 0, 0, 0.0140, M.greySleeve], [0.010, 0.006, -0.010, 0.0120, M.cableBlack || M.rubber],
      [-0.008, 0.004, 0.010, 0.0090, M.rubber], [0.004, -0.010, 0.006, 0.0075, M.redCable],
      [-0.004, 0.012, -0.006, 0.0085, M.greySleeve], [0.012, -0.004, 0.008, 0.0068, M.yellow],
      [0.002, 0.002, -0.014, 0.0110, M.rubber]
    ], 7);
    const bunB = [[0.510, 0.690, -0.255], [0.575, 0.663, -0.265], [0.640, 0.600, -0.255], [0.668, 0.512, -0.240], [0.638, 0.425, -0.245], [0.572, 0.380, -0.265], [0.520, 0.380, -0.285]];
    bundle(bunB, [
      [0, 0, 0, 0.0120, M.greySleeve], [0.010, 0.004, -0.008, 0.0095, M.rubber],
      [-0.006, -0.008, 0.008, 0.0070, M.whiteCable], [0.004, 0.010, 0.004, 0.0060, M.rubber],
      [-0.010, 0.004, -0.004, 0.0080, M.greySleeve]
    ], 5);
    const bunC = [[0.510, 0.910, -0.300], [0.580, 0.882, -0.320], [0.645, 0.828, -0.330], [0.680, 0.740, -0.330], [0.668, 0.635, -0.340]];
    bundle(bunC, [
      [0, 0, 0, 0.0130, M.cableBlack || M.rubber], [0.010, 0.004, 0.004, 0.0100, M.greySleeve],
      [-0.008, 0.006, -0.006, 0.0075, M.rubber], [0.004, -0.008, 0.006, 0.0060, M.yellow]
    ], 4);
    // --- valve manifold block (black solenoid coils + brass/blue push fittings) ---
    (function () {
      const mx = 0.600, my = 0.560, mz = -0.210;
      K.pbox(g, 0.050, 0.240, 0.070, M.steelDark, mx, my, mz, { r: 0.008, b: 0.003, part: part });
      K.pbox(g, 0.058, 0.026, 0.078, M.alu, mx + 0.004, my + 0.128, mz, { r: 0.005, b: 0.002, part: part });
      K.pbox(g, 0.058, 0.026, 0.078, M.alu, mx + 0.004, my - 0.128, mz, { r: 0.005, b: 0.002, part: part });
      [-0.080, -0.028, 0.026, 0.080].forEach(function (dy, i) {
        K.cyl(g, 0.019, 0.019, 0.052, M.black, mx + 0.046, my + dy, mz + 0.010, { rz: Math.PI / 2, seg: 16, part: part });
        K.cyl(g, 0.0085, 0.0085, 0.012, M.steel, mx + 0.076, my + dy, mz + 0.010, { rz: Math.PI / 2, seg: 12, part: part });
        K.cyl(g, 0.0042, 0.0042, 0.004, i === 1 ? M.ledGreen : M.ledAmber, mx + 0.040, my + dy + 0.020, mz + 0.030, { rz: Math.PI / 2, seg: 8, part: part, cast: false });
        K.cyl(g, 0.0085, 0.0085, 0.020, M.brass, mx - 0.020, my + dy, mz - 0.050, { rx: Math.PI / 2, seg: 12, part: part });
      });
      [-0.080, 0.026].forEach(function (dy) {
        K.cyl(g, 0.012, 0.012, 0.016, M.regBlue, mx - 0.020, my + dy, mz - 0.068, { rx: Math.PI / 2, seg: 12, part: part });
      });
      K.tube(g, [[mx - 0.020, my - 0.080, mz - 0.070], [mx - 0.050, my - 0.130, mz - 0.100], [mx - 0.080, my - 0.200, mz - 0.130], [mx - 0.070, my - 0.290, mz - 0.150], [mx - 0.030, my - 0.360, mz - 0.170]], 0.0048, M.regBlue, { segLen: 0.045, radial: 8, part: part });
      K.tube(g, [[mx - 0.020, my + 0.026, mz - 0.070], [mx - 0.060, my + 0.070, mz - 0.095], [mx - 0.050, my + 0.140, mz - 0.100], [mx + 0.000, my + 0.190, mz - 0.080], [mx + 0.040, my + 0.200, mz - 0.050]], 0.0048, M.whiteCable, { segLen: 0.045, radial: 8, part: part });
      // secondary small valve block lower-front
      K.pbox(g, 0.044, 0.100, 0.060, M.steelDark, 0.585, 0.300, -0.100, { r: 0.008, b: 0.003, part: part });
      [0.270, 0.330].forEach(function (yy) {
        K.cyl(g, 0.016, 0.016, 0.040, M.black, 0.630, yy, -0.090, { rz: Math.PI / 2, seg: 14, part: part });
        K.cyl(g, 0.0075, 0.0075, 0.012, M.brass, 0.656, yy, -0.090, { rz: Math.PI / 2, seg: 12, part: part });
      });
    })();
    // --- junction boxes + connectors with white labels ---
    K.pbox(g, 0.070, 0.130, 0.110, M.dark, 0.560, 0.790, -0.450, { r: 0.010, b: 0.004, part: part });
    K.decal(g, K.tex('warnSmallC'), 0.090, 0.030, 0.5958, 0.820, -0.450, { ry: Math.PI / 2, part: part });
    K.pbox(g, 0.060, 0.110, 0.090, M.alu, 0.575, 0.300, -0.440, { r: 0.010, b: 0.004, part: part });
    [[0.695, 0.730, -0.420], [0.605, 0.470, -0.420], [0.668, 0.512, -0.240], [0.668, 0.635, -0.340], [0.540, 0.210, -0.400]].forEach(function (p, i) {
      K.pbox(g, 0.034, 0.060, 0.034, M.black, p[0], p[1], p[2], { r: 0.006, b: 0.003, part: part, rz: i % 2 ? 0.3 : -0.25 });
      K.pbox(g, 0.028, 0.014, 0.040, M.steelDark, p[0] - 0.012, p[1] - 0.034, p[2], { r: 0.004, b: 0.002, part: part, rz: i % 2 ? 0.3 : -0.25 });
      K.decal(g, K.tex('labelStrip'), 0.030, 0.044, p[0] + 0.019, p[1] + 0.006, p[2] + 0.020, { ry: Math.PI / 2, part: part });
    });
    // --- white cable ties along the bundles ---
    [[0.650, 0.820, -0.442], [0.702, 0.625, -0.406], [0.605, 0.470, -0.420], [0.640, 0.600, -0.255], [0.638, 0.425, -0.245], [0.680, 0.740, -0.330], [0.670, 0.812, -0.112], [0.688, 0.590, -0.132]].forEach(function (p) {
      K.pbox(g, 0.048, 0.014, 0.048, M.whiteCable, p[0], p[1], p[2], { r: 0.004, b: 0.002, part: part });
    });
    // v34b — irregular thin sub-cable layers around the manifold, chassis edge and base rail, so the
    // white chassis panels no longer read as clean empty walls (Gemini 2nd review)
    [
      [[0.505, 0.640, -0.060], [0.560, 0.600, -0.070], [0.618, 0.560, -0.055], [0.648, 0.500, -0.060], [0.640, 0.420, -0.075], [0.590, 0.360, -0.090], [0.530, 0.330, -0.080]],
      [[0.510, 0.540, -0.330], [0.560, 0.520, -0.320], [0.610, 0.470, -0.300], [0.640, 0.410, -0.310], [0.630, 0.340, -0.330], [0.580, 0.300, -0.345]],
      [[0.520, 0.760, -0.120], [0.575, 0.730, -0.130], [0.625, 0.690, -0.150], [0.650, 0.630, -0.170], [0.640, 0.560, -0.190]],
      [[0.515, 0.400, -0.420], [0.565, 0.380, -0.430], [0.615, 0.330, -0.420], [0.650, 0.270, -0.400], [0.640, 0.210, -0.380], [0.590, 0.175, -0.370]],
      [[0.530, 0.820, -0.360], [0.580, 0.790, -0.370], [0.630, 0.740, -0.380], [0.655, 0.670, -0.385], [0.640, 0.600, -0.390]],
      [[0.520, 0.480, -0.200], [0.570, 0.450, -0.210], [0.615, 0.410, -0.205], [0.640, 0.350, -0.190], [0.630, 0.290, -0.200]]
    ].forEach(function (pts, i) {
      K.tube(g, pts, 0.0058 - (i % 3) * 0.0012, i % 2 ? M.rubber : M.greySleeve, { segLen: 0.05, radial: 7, part: part });
    });
    [[0.618, 0.560, -0.055], [0.640, 0.410, -0.310], [0.625, 0.690, -0.150], [0.650, 0.270, -0.400], [0.615, 0.410, -0.205]].forEach(function (p, i) {
      K.pbox(g, 0.022, 0.036, 0.020, M.black, p[0], p[1], p[2], { r: 0.004, b: 0.002, part: part, rz: i % 2 ? 0.3 : -0.25 });
    });
    [[0.590, 0.360, -0.090], [0.630, 0.340, -0.330], [0.640, 0.560, -0.190], [0.590, 0.175, -0.370]].forEach(function (p) {
      K.pbox(g, 0.030, 0.010, 0.030, M.whiteCable, p[0], p[1], p[2], { r: 0.003, b: 0.0015, part: part });
    });
    // vertical drop cables from the tier-3 underside into the bay (gentle S)
    [
      [[0.520, 0.945, -0.360], [0.560, 0.900, -0.380], [0.585, 0.830, -0.395], [0.590, 0.740, -0.400], [0.575, 0.650, -0.410]],
      [[0.515, 0.945, -0.200], [0.550, 0.900, -0.215], [0.575, 0.830, -0.225], [0.580, 0.740, -0.235], [0.560, 0.660, -0.240]],
      [[0.510, 0.945, -0.120], [0.545, 0.900, -0.130], [0.570, 0.840, -0.140], [0.585, 0.780, -0.140], [0.590, 0.700, -0.130]]
    ].forEach(function (pts, i) { K.tube(g, pts, 0.0085 - i * 0.0012, i === 1 ? M.greySleeve : M.rubber, { segLen: 0.05, radial: 9, part: part }); });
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

  /* ---- v49/v50/v51: GAS BOX — Lam 2300 Kiyo GAS BOX (selectable type: igs16 default / jetstream / cdso)
     Field data (2026-12 research): the real unit is the per-PM "571-033051-00x
     16-Line IGS Gas Box" (Type: Block — Lam GIB code "GIB,4PM,2X8 GAS,BOT INLET",
     ~84-115 kg, 16 gas channels, 2 banks x 8): white painted sheet-metal cabinet,
     16 vertical IGS block sticks (Veriflo 3-port + 2-port block valves, filter,
     pressure transducer, STEC SEC-Z313M MFC), 3 solenoid valve banks (SMC V114),
     control PCB, top exhaust collar, gas panel labels (Lam logo / P/N / barcode /
     yellow caution + INTERLOCKED), 16 facility gas inlets on the top rear strip.
     Position (CB local coords, +Z front, +X right, +Y up):
       · v50: the cabinet is NOT seated on the TCP Match lid. It stands 0.14 m
         above the lid (lid top 2.294 -> cabinet bottom 2.450) on its own open
         bolted riser frame: 4 square-tube posts on base plates (x ±0.44,
         z -0.446 / -0.054), a 4-member cradle channel under the cabinet floor
         and crossed side braces. The gap shows the lid, lift clamps and the two
         feed tubes / three control cables dropping to the lid fittings.
         cabinet 0.98 (X) x 0.60 (Y) x 0.50 (Z): x -0.49..0.49, y 2.450..3.050,
         z -0.50..0.00 — behind the two lift clamps (z 0.03..0.09), inboard of
         the R1 scrubber riser (x 0.579..0.751); rear face flush with the tier-1
         rear plane z -0.50. (All interior/stick Y values below are authored in
         the v49 frame: the cabinet sub-group is translated +DY = +0.14.)
       · front service door on the RIGHT stile, swung open ~100 deg in detail view
         (closed in LOD): outer face Lam logo + "GIB · 16-LINE IGS GAS BOX" +
         P/N 571-033051-003 plate + barcode label + yellow CAUTION / INTERLOCKED;
         inner face gas-line chart, gas-panel control PCB + 2 solenoid banks.
       · interior: 16 sticks at 55 mm pitch (2 banks x 8, bank split at x = 0):
         inlet 3-port valve (red actuator) -> filter -> transducer -> MFC -> outlet
         isolation valve (blue actuator) -> drop tube -> bank collector manifold
         (Al block x2) -> feed tube.
       · outlet -> CB: 2 collector feed tubes cross the cabinet floor through
         bottom glands, drop through the open riser gap and land on 2 brass
         bulkhead fittings on the TCP Match lid (x ±0.22, z 0.060) feeding
         the chamber Center/Edge injectors through the CB stack.
       · right (+X): GAS BOX CTRL junction box on the cabinet side + 3 cables
         dropping through the gap to lid glands. ---- */
  let _gbBarcodeTex = {};
  function gbBarcodeTex(pn, seedIn) {
    pn = pn || '571-033051-003';
    if (_gbBarcodeTex[pn]) return _gbBarcodeTex[pn];
    const c = document.createElement('canvas'); c.width = 512; c.height = 140;
    const x = c.getContext('2d');
    x.fillStyle = '#f7f6f0'; x.fillRect(0, 0, 512, 140);
    let seed = seedIn || 571033051, px = 16;
    while (px < 496) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const bw = 2 + ((seed >> 8) % 5) * 2;
      if ((seed >> 4) & 1) { x.fillStyle = '#121416'; x.fillRect(px, 10, bw, 84); }
      px += bw + 2;
    }
    x.fillStyle = '#121416'; x.font = '700 30px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(pn, 256, 120);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    _gbBarcodeTex[pn] = t;
    return t;
  }

  /* ---- v51: GAS BOX type variants. Envelope (0.98 x 0.60 x 0.50) + riser frame stay identical;
     only the gas-panel stick layout, MFC models, labels, barcode and mainboard ID change.
     · igs16 (default) — Lam 571-033051-003 / -001 / -002 "16-Line IGS Gas Box" (Block type,
       GIB V2, GIB code "GIB,4PM,2X8 GAS,BOT INLET"). 16 lines, 2 banks x 8, 55 mm pitch,
       STEC SEC-Z313M x16. Field data: j316 10533 / 34341 (19242C2 = -003) / 34342 (19242B2
       = -002) / 37533 (-001); PCBs 810-031325-106, 810-802799-112, 810-013872-104;
       transducers 2271Z02PCE5ZZZZFT2/FT3 x16.
     · jetstream — Lam "JETSTREAM GAS BOX Assy 16Lines+1SHB+1TG 571-065780-703" (All-in-1;
       same family listed as -702 / -704 / -705, 571-065780-67140C). 18 channels = LINE01-16
       + SHB + TG, 2 banks x 9, 49 mm pitch. MFC mix D219-SCT x14 + SEC-Z719JX + D517MG x3
       (j316 33407 = -702: D219-SCT x14, SEC-Z719JX, D517MG x3; 33408 = -703 lists D219-SCT
       x14 + D219-VCT); PCB 810-135227-010 / 810-240888-002; gas-box mainboard
       "JETSTREAM GAS BOX MB 810-073479-005". Envelope + door assumed identical to the igs16
       cabinet (no public dimensional drawing; field photos show the same white sheet-metal
       box, vertical gas sticks and bank collectors).
     · cdso — Lam "CDSO IGS Gas Box 853-046893-003" (j316 34343; 2300 Kiyo fitment NOT
       confirmed — reference type). 17 lines, banks 9+8, 52 mm pitch, MFC 14x UFC-8561 +
       3x GF125C, transducers 2271Z02PCE5ZZZZFT2 x17, solenoids V114-5FU-X17 x120 +
       V100-97-11A x4, valves 45800757NC2P x47 / 4580077NC3P x40, PCBs 810-035270-003,
       810-034344-003 x2, 810-802799-115. */
  const GB_TYPES = {
    igs16: {
      label: '16-Line IGS', pn: '571-033051-003', seed: 571033051,
      banks: [8, 8], pitch: 0.055,
      gases: ['O2', 'NF3', 'CF4', 'SF6', 'HBr', 'CH2F2', 'SiCl4', 'SiCl4', 'CHF3', 'Ar', 'N2', 'Cl2', 'O2', 'BCl3', 'CF4', 'Cl2'],
      sccm: ['20', '150', '60', '50', '500', '200', '50', '20', '300', '500', '100', '200', '500', '200', '200', '500'],
      nut: ['teal', 'yellow', 'gndGreen', 'gndGreen', 'red', 'orange', 'red', 'red', 'orange', 'nickel', 'gndGreen', 'yellow', 'teal', 'red', 'nickel', 'yellow'],
      mfc: 'SEC-Z313M',
      title: 'GIB · 16-LINE IGS GAS BOX', titleSize: 60,
      sub: 'GAS BOX · 16 LINE · IGS BLOCK', subSize: 30,
      tail: 'GIB,4PM,2X8 GAS · BOT INLET',
      chart2: 'LINE 01-16 · PM GAS PANEL · 2 BANKS x 8',
      mb: '007 IGS GAS BOX MB · 810-073479-003',
      coT: 'GAS BOX (16-Line IGS 가스 박스)',
      coS: 'Lam 571-033051-003 · GIB V2 (IGS Block) · 16 가스 라인 2×8 뱅크 — Veriflo 3·2포트 블록 밸브 + 필터 + 트랜스듀서 + STEC SEC-Z313M MFC ×16 → 뱅크 콜렉터 → 하단 피드 튜브 2가닥이 지지 프레임(0.14 m 띄움) 사이를 지나 TCP Match 상단 리드로 내려가 챔버 인젝터로 연결 · 상단 공급 스텁 16 + TOP 배기'
    },
    jetstream: {
      label: 'Jetstream All-in-1', pn: '571-065780-703', seed: 571065780,
      banks: [9, 9], pitch: 0.049,
      gases: ['O2', 'NF3', 'CF4', 'SF6', 'HBr', 'CH2F2', 'SiCl4', 'SiCl4', 'CHF3', 'Ar', 'N2', 'Cl2', 'O2', 'BCl3', 'CF4', 'Cl2', 'SHB', 'TG'],
      sccm: ['20', '150', '60', '50', '500', '200', '50', '20', '300', '500', '100', '200', '500', '200', '200', '500', '', ''],
      nut: ['teal', 'yellow', 'gndGreen', 'gndGreen', 'red', 'orange', 'red', 'red', 'orange', 'nickel', 'gndGreen', 'yellow', 'teal', 'red', 'nickel', 'yellow', 'gndGreen', 'nickel'],
      mfc: ['D219-SCT', 'D219-SCT', 'D219-SCT', 'D219-SCT', 'D219-SCT', 'D219-SCT', 'D219-SCT', 'D219-SCT', 'D219-SCT', 'D219-SCT', 'D219-SCT', 'D219-SCT', 'D219-SCT', 'D219-SCT', 'SEC-Z719JX', 'D517MG', 'D517MG', 'D517MG'],
      title: 'JETSTREAM · ALL-IN-1 GAS BOX', titleSize: 52,
      sub: 'GAS BOX · 16 LINES + SHB + TG', subSize: 26,
      tail: 'JETSTREAM GAS BOX · ALL-IN-1',
      chart2: 'LINE 01-16 + SHB + TG · JETSTREAM ALL-IN-1',
      mb: 'JETSTREAM GAS BOX MB · 810-073479-005',
      coT: 'GAS BOX (Jetstream All-in-1 가스 박스)',
      coS: 'Lam 571-065780-703 (All-in-1 16Lines+1SHB+1TG) · 18채널 2×9 뱅크 — LINE01-14 D219-SCT ×14 + LINE15 SEC-Z719JX + LINE16/SHB/TG D517MG ×3 → 뱅크 콜렉터 → 피드 튜브 2가닥 → TCP Match 리드 · 파트 넘버 -702/-704/-705 동일 계열 · 가스박스 메인보드 810-073479-005'
    },
    cdso: {
      label: 'CDSO IGS', pn: '853-046893-003', seed: 853046893,
      banks: [9, 8], pitch: 0.052,
      gases: ['O2', 'NF3', 'CF4', 'SF6', 'HBr', 'CH2F2', 'SiCl4', 'SiCl4', 'CHF3', 'Ar', 'N2', 'Cl2', 'O2', 'BCl3', 'CF4', 'Cl2', 'AUX'],
      sccm: ['20', '150', '60', '50', '500', '200', '50', '20', '300', '500', '100', '200', '500', '200', '200', '500', ''],
      nut: ['teal', 'yellow', 'gndGreen', 'gndGreen', 'red', 'orange', 'red', 'red', 'orange', 'nickel', 'gndGreen', 'yellow', 'teal', 'red', 'nickel', 'yellow', 'gndGreen'],
      mfc: ['UFC-8561', 'UFC-8561', 'UFC-8561', 'UFC-8561', 'UFC-8561', 'UFC-8561', 'UFC-8561', 'UFC-8561', 'UFC-8561', 'UFC-8561', 'UFC-8561', 'UFC-8561', 'UFC-8561', 'UFC-8561', 'GF125C', 'GF125C', 'GF125C'],
      title: 'CDSO · IGS GAS BOX', titleSize: 60,
      sub: 'GAS BOX · 17 LINE · IGS', subSize: 30,
      tail: 'CDSO IGS GAS BOX · 17 LINE',
      chart2: 'LINE 01-17 · 14x UFC-8561 + 3x GF125C',
      mb: 'CDSO IGS GAS BOX MB · 810-035270-003',
      coT: 'GAS BOX (CDSO IGS 가스 박스)',
      coS: 'Lam 853-046893-003 · 17라인 뱅크 9+8 — MFC UFC-8561 ×14 + GF125C ×3 + 트랜스듀서 2271Z02PCE5ZZZZFT2 ×17 · 참고 타입(2300 Kiyo 실장착 미확인) → 뱅크 콜렉터 → 피드 튜브 2가닥 → TCP Match 리드'
    }
  };

  function buildGasBox(t1, lod, gbType) {
    const g = new THREE.Group(); g.name = 'GasBox'; t1.add(g);
    const part = 'gasBox';
    const C = GB_TYPES[gbType] || GB_TYPES.igs16;
    g.userData.gbType = GB_TYPES[gbType] ? gbType : 'igs16';
    ensureSideMats();
    const DY = 0.14;                             // v50: riser height above the TCP Match top lid
    const cab = new THREE.Group(); cab.name = 'GasBoxCabinet'; cab.position.y = DY; g.add(cab);
    const GW = 0.98, GH = 0.60, GBD = 0.50;
    const GBOT = 2.310, GTOP = GBOT + GH;        // 2.310 .. 2.910
    const GCY = GBOT + GH / 2;                   // 2.610
    const GZ0 = -0.50, GZ1 = GZ0 + GBD;          // -0.50 .. 0.00
    const GZC = GZ0 + GBD / 2;                   // -0.25
    const WL = 0.014;                            // sheet-metal wall
    const IX1 = GW / 2 - WL;                     // inner side face +0.476
    const IY0 = GBOT + 0.016, IY1 = GTOP - 0.016;  // interior 2.326 .. 2.894
    const IBZ = GZ0 + WL;                        // interior back face -0.486
    const paintM = M.white;                      // white painted sheet-metal shell
    const ZP = -0.405;                           // gas-stick centre plane
    /* v50: open riser frame — the cabinet is NOT seated on the TCP Match lid.
       It is carried 0.14 m above the lid (lid top 2.294 -> cabinet bottom 2.450)
       on a bolted square-tube frame: 4 base-plate posts, a 4-member cradle under
       the cabinet floor and crossed side braces. The TCP Match lid, its lift
       clamps and the feed tubes / cables stay visible in the open gap. */
    const LID = 2.294, GBW = 2.310 + DY;         // 2.450 world cabinet bottom
    const FPX = [-0.44, 0.44], FPZ = [-0.446, -0.054];
    FPX.forEach(function (x) {
      FPZ.forEach(function (z) {
        K.pbox(g, 0.110, 0.010, 0.110, M.steelDark, x, LID + 0.005, z, { r: 0.003, b: 0.002, part: part });
        [[-0.036, -0.036], [0.036, -0.036], [-0.036, 0.036], [0.036, 0.036]].forEach(function (o) {
          K.bolt(g, x + o[0], LID + 0.010, z + o[1], 0.0054, { axis: 'y', part: part });
        });
        K.pbox(g, 0.046, GBW - 0.030 - (LID + 0.010), 0.046, M.steelDark, x, (LID + 0.010 + GBW - 0.030) / 2, z, { r: 0.005, b: 0.002, part: part });
        K.pbox(g, 0.086, 0.010, 0.086, M.steelDark, x, GBW - 0.035, z, { r: 0.003, b: 0.002, part: part });
      });
      // crossed side braces (X) between the rear and front posts
      [1, -1].forEach(function (s) {
        const dy = 0.102, dz = s * 0.330, len = Math.sqrt(dy * dy + dz * dz);
        K.cyl(g, 0.0065, 0.0065, len, M.steel, x, 2.362, -0.250, { rx: Math.atan2(dz, dy), seg: 10, part: part });
      });
    });
    // cradle channels under the cabinet floor (top face flush with cabinet bottom GBW)
    FPZ.forEach(function (z) {
      K.pbox(g, 0.960, 0.030, 0.048, M.steelDark, 0, GBW - 0.015, z, { r: 0.005, b: 0.002, part: part });
    });
    FPX.forEach(function (x) {
      K.pbox(g, 0.048, 0.030, 0.500, M.steelDark, x, GBW - 0.015, -0.250, { r: 0.005, b: 0.002, part: part });
    });
    // white cabinet shell — back / sides / top / bottom (front open = door opening)
    K.pbox(cab, GW, GH, WL, paintM, 0, GCY, GZ0 + WL / 2, { r: 0.010, b: 0.004, part: part });
    K.pbox(cab, WL, GH, GBD, paintM, -GW / 2 + WL / 2, GCY, GZC, { r: 0.010, b: 0.004, part: part });
    K.pbox(cab, WL, GH, GBD, paintM, GW / 2 - WL / 2, GCY, GZC, { r: 0.010, b: 0.004, part: part });
    K.pbox(cab, GW, WL, GBD, paintM, 0, GTOP - WL / 2, GZC, { r: 0.010, b: 0.004, part: part });
    K.pbox(cab, GW, WL, GBD, paintM, 0, GBOT + WL / 2, GZC, { r: 0.010, b: 0.004, part: part });
    // front frame bars around the door opening (x +-0.462, y 2.338..2.882)
    K.pbox(cab, GW, 0.030, 0.020, paintM, 0, GTOP - 0.015, GZ1 - 0.010, { r: 0.006, b: 0.003, part: part });
    K.pbox(cab, GW, 0.030, 0.020, paintM, 0, GBOT + 0.015, GZ1 - 0.010, { r: 0.006, b: 0.003, part: part });
    K.pbox(cab, 0.032, GH - 0.060, 0.020, paintM, -(GW / 2 - 0.016), GCY, GZ1 - 0.010, { r: 0.006, b: 0.003, part: part });
    K.pbox(cab, 0.032, GH - 0.060, 0.020, paintM, (GW / 2 - 0.016), GCY, GZ1 - 0.010, { r: 0.006, b: 0.003, part: part });
    // shadow seams inside the opening + frame corner bolts
    K.b(cab, 0.924, 0.004, 0.004, M.seam, 0, 2.881, GZ1 - 0.0205, { cast: false, part: part });
    K.b(cab, 0.924, 0.004, 0.004, M.seam, 0, 2.339, GZ1 - 0.0205, { cast: false, part: part });
    // top exhaust gas system collar (rear centre-right) + lifting eyebolts x2
    K.cyl(cab, 0.090, 0.090, 0.012, M.steelDark, 0.20, GTOP + 0.005, -0.235, { seg: lod ? 16 : 28, part: part });
    K.cyl(cab, 0.066, 0.066, 0.085, M.lightSteel, 0.20, GTOP + 0.052, -0.235, { seg: lod ? 16 : 26, part: part });
    K.torus(cab, 0.066, 0.0048, M.steelDark, 0.20, GTOP + 0.094, -0.235, { rx: Math.PI / 2, seg: lod ? 16 : 24, tub: 6, part: part });
    K.cyl(cab, 0.056, 0.056, 0.003, M.deep, 0.20, GTOP + 0.093, -0.235, { seg: 20, part: part, cast: false });
    [-0.43, 0.43].forEach(function (ex) {
      K.cyl(cab, 0.011, 0.012, 0.016, M.steel, ex, GTOP + 0.008, -0.075, { seg: 10, part: part });
      K.torus(cab, 0.020, 0.0062, M.steel, ex, GTOP + 0.032, -0.075, { seg: 16, tub: 8, part: part });
    });
    // right (+X) GAS BOX CTRL junction box + label + 3 cables to lid glands
    const JX = GW / 2 + 0.012;
    K.pbox(cab, 0.024, 0.240, 0.150, M.greyPanel, JX, 2.520, -0.280, { r: 0.005, b: 0.002, part: part });
    K.decal(cab, K.dynText('GAS BOX CTRL', { w: 512, h: 96, bg: '#eceae3', color: '#15171a', size: 46, weight: '800', border: '#8a8f94', borderW: 5 }),
      0.100, 0.0188, JX + 0.0128, 2.605, -0.280, { ry: Math.PI / 2, part: part, opaque: true });
    [[-0.330, M.rubber, 0.0052], [-0.280, M.regBlue, 0.0048], [-0.230, M.rubber, 0.0052]].forEach(function (c) {
      const cz = c[0];
      K.cyl(cab, 0.0080, 0.0080, 0.012, M.steelDark, JX + 0.004, 2.392, cz, { seg: 10, part: part });
      // v50: lid gland + cable dropping through the open riser gap (world coords)
      K.cyl(g, 0.0105, 0.0105, 0.010, M.steelDark, 0.442, 2.300, cz, { seg: 10, part: part });
      K.tube(g, [[JX + 0.004, 2.388 + DY, cz], [0.526, 2.470, cz], [0.527, 2.420, cz], [0.520, 2.372, cz], [0.504, 2.330, cz], [0.474, 2.304, cz], [0.446, 2.301, cz]],
        c[2], c[1], { segLen: 0.045, radial: 8, part: part });
    });
    /* ---------- v50: cabinet-to-lid feed connections through the open riser gap ---------- */
    [-0.22, 0.22].forEach(function (xc) {
      // bottom-panel gland where the feed tube leaves the raised cabinet floor
      K.cyl(g, 0.0210, 0.0210, 0.020, M.steelDark, xc, GBW - 0.006, -0.19, { seg: 14, part: part });
      K.torus(g, 0.0215, 0.0036, M.steel, xc, GBW - 0.017, -0.19, { rx: Math.PI / 2, seg: 16, tub: 6, part: part });
      // outlet feed tube: collector boss -> floor gland -> drop through the gap -> lid bulkhead
      K.tube(g, [[xc, 2.402 + DY, ZP], [xc, 2.384 + DY, ZP + 0.007], [xc, 2.360 + DY, ZP + 0.037], [xc, 2.486, -0.30],
        [xc, 2.474, -0.24], [xc, 2.442, -0.19], [xc, 2.416, -0.13], [xc, 2.398, -0.07], [xc, 2.390, -0.01],
        [xc, 2.372, 0.028], [xc, 2.350, 0.050], [xc, 2.328, 0.058], [xc, 2.315, 0.060], [xc, 2.310, 0.060]],
        0.0130, M.steel, { segLen: 0.05, radial: 12, part: part, tension: 0.35 });
      // brass bulkhead fitting on the TCP Match top lid (chamber injector feed)
      K.cyl(g, 0.0110, 0.0110, 0.022, M.brass, xc, 2.301, 0.060, { seg: 12, part: part });
      K.cyl(g, 0.0180, 0.0180, 0.008, M.brass, xc, 2.298, 0.060, { seg: 12, part: part });
    });
    if (lod) {
      // LOD (cluster / overview): closed white cabinet + door + exhaust + junction
      K.pbox(cab, 0.940, 0.555, 0.020, paintM, 0, GCY, GZ1 + 0.012, { r: 0.010, b: 0.004, part: part });
      K.decal(cab, K.tex('lamLogo'), 0.13, 0.057, -0.30, 2.775, GZ1 + 0.0228, { part: part });
      return g;
    }

    /* ---------- interior gas panel ---------- */
    // grey gas-panel backplate + centre partition + bottom cable raceway cover lip
    K.pbox(cab, 0.904, 0.556, 0.008, M.greyPanel, 0, GCY, IBZ + 0.006, { r: 0.004, b: 0.002, part: part });
    K.pbox(cab, 0.020, 0.556, 0.016, M.alu, 0, GCY, IBZ + 0.018, { r: 0.004, b: 0.002, part: part });
    // front bottom frame label (visible beside the open door)
    K.decal(cab, K.dynText('INTERLOCKED GAS PANEL', { w: 640, h: 96, bg: '#f1c21d', color: '#141414', size: 44, weight: '800' }),
      0.170, 0.0225, -0.30, GBOT + 0.015, GZ1 + 0.0008, { part: part, opaque: true });
    // door interlock switch on the right stile
    K.pbox(cab, 0.016, 0.036, 0.022, M.black, 0.468, 2.470, 0.008, { r: 0.004, b: 0.002, part: part });

    // v51: per-type stick layout — N channels in two banks at the type pitch, symmetric about x = 0
    const P = C.pitch, NCH = C.gases.length;
    const SX = []; for (let i = 0; i < NCH; i++) SX.push((i - (NCH - 1) / 2) * P);
    const STK = C.gases, SCCM = C.sccm;
    const NUTC = C.nut.map(function (n) { return M[n]; });
    // bank descriptors (centre x, width, end-bolt offset) for the collector manifolds
    const GB_BANKS = [];
    (function () {
      let i0 = 0;
      C.banks.forEach(function (nb) {
        const xa = SX[i0], xb = SX[i0 + nb - 1], spread = xb - xa;
        GB_BANKS.push({ x: (xa + xb) / 2, w: spread + 0.050, bdx: spread / 2 + 0.0035 });
        i0 += nb;
      });
    })();
    const MFC_OF = function (i) { return Array.isArray(C.mfc) ? C.mfc[i] : C.mfc; };
    // v51: signal-wire lateral offset — keep clear of the next stick on the tighter 49/52 mm pitches
    const WO = P >= 0.055 ? 0.027 : (P / 2 - 0.0034);
    SX.forEach(function (x, i) {
      // facility gas supply stub on the top panel rear strip (coloured union nut + VCR cap)
      K.cyl(cab, 0.0090, 0.0090, 0.012, M.steelDark, x, GTOP + 0.005, -0.440, { seg: 12, part: part });
      K.cyl(cab, 0.0062, 0.0062, 0.072, M.steel, x, GTOP + 0.044, -0.440, { seg: 10, part: part });
      K.cyl(cab, 0.0105, 0.0105, 0.016, NUTC[i], x, GTOP + 0.066, -0.440, { seg: 12, part: part });
      K.cyl(cab, 0.0075, 0.0075, 0.010, M.steelDark, x, GTOP + 0.080, -0.440, { seg: 10, part: part });
      // inlet drop tube from the top bulkhead into the inlet valve (inside cabinet)
      K.tube(cab, [[x, 2.900, -0.440], [x, 2.884, -0.438], [x, 2.874, -0.426], [x, 2.868, ZP - 0.012]],
        0.0050, M.steel, { segLen: 0.03, radial: 8, part: part, tension: 0.4 });
      // inlet 3-port Veriflo block valve + red pneumatic actuator + 2 bolts
      K.pbox(cab, 0.044, 0.040, 0.060, M.alu, x, 2.864, ZP, { r: 0.006, b: 0.002, part: part });
      K.pbox(cab, 0.026, 0.026, 0.014, M.red, x - 0.005, 2.864, ZP + 0.036, { r: 0.005, b: 0.002, part: part });
      K.bolt(cab, x + 0.014, 2.876, ZP + 0.0295, 0.0046, { part: part });
      K.bolt(cab, x + 0.014, 2.852, ZP + 0.0295, 0.0046, { part: part });
      // filter block (WGSLNFCIL) + nickel cap
      K.pbox(cab, 0.038, 0.036, 0.050, M.steel, x, 2.826, ZP, { r: 0.006, b: 0.002, part: part });
      K.cyl(cab, 0.0125, 0.0125, 0.010, M.nickel, x, 2.826, ZP + 0.028, { rx: Math.PI / 2, seg: 12, part: part });
      // pressure transducer (2271Z02PCE5ZZZZFT3) + teal connector
      K.pbox(cab, 0.034, 0.030, 0.046, M.panelSilver, x, 2.793, ZP, { r: 0.005, b: 0.002, part: part });
      K.pbox(cab, 0.014, 0.018, 0.014, M.teal, x + 0.007, 2.793, ZP + 0.028, { r: 0.003, b: 0.001, part: part });
      // MFC body (STEC SEC-Z313M) + gas tag + flow readout + status LED + connector
      K.pbox(cab, 0.042, 0.106, 0.070, M.panelSilver, x, 2.721, ZP + 0.002, { r: 0.008, b: 0.003, part: part });
      K.decal(cab, K.dynText(STK[i], { w: 256, h: 128, bg: '#f4f1e8', color: '#14171a', size: 70, weight: '800', border: '#a83226', borderW: 8 }),
        0.034, 0.017, x, 2.755, ZP + 0.0380, { part: part, opaque: true });
      K.decal(cab, K.dynText(SCCM[i] ? (SCCM[i] + ' sccm') : 'AUX LINE', { w: 256, h: 64, bg: '#101418', color: '#7de3b0', size: 34, weight: '700' }),
        0.032, 0.008, x, 2.738, ZP + 0.0380, { part: part, opaque: true });
      // v51: MFC model decal (per-type model string, e.g. SEC-Z313M / D219-SCT / UFC-8561)
      K.decal(cab, K.dynText(MFC_OF(i), { w: 384, h: 64, bg: '#1a1f24', color: '#cddbe6', size: 38, weight: '700' }),
        0.034, 0.0057, x, 2.708, ZP + 0.0380, { part: part, opaque: true });
      K.cyl(cab, 0.0032, 0.0032, 0.005, M.ledGreen, x - 0.014, 2.690, ZP + 0.0385, { rx: Math.PI / 2, seg: 8, part: part, cast: false });
      K.pbox(cab, 0.018, 0.010, 0.018, M.black, x, 2.663, ZP + 0.010, { r: 0.003, b: 0.001, part: part });
      // outlet isolation 2-port valve + blue pneumatic actuator + bolt
      K.pbox(cab, 0.044, 0.038, 0.058, M.alu, x, 2.640, ZP, { r: 0.006, b: 0.002, part: part });
      K.pbox(cab, 0.024, 0.022, 0.012, M.regBlue, x + 0.005, 2.640, ZP + 0.034, { r: 0.004, b: 0.002, part: part });
      K.bolt(cab, x - 0.014, 2.640, ZP + 0.0285, 0.0046, { part: part });
      // outlet drop tube -> bank collector + brass fitting
      K.cyl(cab, 0.0046, 0.0046, 0.150, M.steel, x, 2.549, ZP + 0.006, { seg: 8, part: part });
      K.cyl(cab, 0.0082, 0.0082, 0.010, M.brass, x, 2.478, ZP + 0.006, { seg: 8, part: part });
      // teal signal wire from the MFC connector down to the collector harness
      K.tube(cab, [[x + 0.006, 2.660, ZP + 0.022], [x + WO, 2.612, ZP + 0.026], [x + WO, 2.530, ZP + 0.026], [x + WO - 0.003, 2.480, ZP + 0.018]],
        0.0032, M.teal, { segLen: 0.06, radial: 6, part: part });
    });
    // v51: collector manifolds per bank (Al block, 2 banks) + end bolts; outlet bosses stay at x ±0.22 (feed tubes)
    GB_BANKS.forEach(function (bk) {
      K.pbox(cab, bk.w, 0.060, 0.070, M.alu, bk.x, 2.445, ZP, { r: 0.010, b: 0.004, part: part });
      [-bk.bdx, bk.bdx].forEach(function (dx) {
        K.bolt(cab, bk.x + dx, 2.445, ZP + 0.0355, 0.0052, { part: part });
      });
    });
    [-0.22, 0.22].forEach(function (xc) {
      K.cyl(cab, 0.016, 0.016, 0.014, M.brass, xc, 2.408, ZP, { seg: 12, part: part });
    });
    // interior bottom teal harness + right-side solenoid bank (bank 3) + door harness loop
    K.tube(cab, [[-0.44, 2.352, -0.060], [-0.20, 2.348, -0.066], [0.10, 2.348, -0.066], [0.36, 2.352, -0.060], [0.445, 2.380, -0.085]],
      0.0065, M.teal, { segLen: 0.08, radial: 8, part: part, tension: 0.4 });
    K.tube(cab, [[0.445, 2.380, -0.085], [0.452, 2.420, -0.160], [0.443, 2.480, -0.240], [0.432, 2.580, -0.305], [0.432, 2.612, -0.330]],
      0.0055, M.teal, { segLen: 0.07, radial: 8, part: part, tension: 0.4 });
    K.pbox(cab, 0.030, 0.200, 0.050, M.alu, IX1 - 0.020, 2.510, -0.330, { r: 0.006, b: 0.002, part: part });
    [2.440, 2.485, 2.530, 2.575].forEach(function (cy) {
      K.pbox(cab, 0.024, 0.034, 0.040, M.black, IX1 - 0.044, cy, -0.330, { r: 0.005, b: 0.002, part: part });
      K.pbox(cab, 0.014, 0.010, 0.018, M.teal, IX1 - 0.044, cy + 0.021, -0.330, { r: 0.003, b: 0.001, part: part });
    });
    // door hinge barrels + harness loop (world coords)
    [2.420, 2.800].forEach(function (hy) {
      K.cyl(cab, 0.0090, 0.0090, 0.070, M.steelDark, 0.468, hy, 0.010, { seg: 12, part: part });
    });
    K.tube(cab, [[0.436, 2.620, -0.050], [0.456, 2.600, -0.030], [0.463, 2.575, -0.004]], 0.0060, M.teal, { segLen: 0.04, radial: 8, part: part });

    /* ---------- front service door (hinged right, swung open ~100 deg) ---------- */
    const gd = new THREE.Group(); gd.name = 'GasBoxDoor';
    gd.position.set(0.468, GCY, GZ1 + 0.006); gd.rotation.y = 1.72; cab.add(gd);
    K.pbox(gd, 0.940, 0.555, 0.020, paintM, -0.470, 0, 0, { r: 0.010, b: 0.004, part: part });
    // outer face: Lam logo, title, P/N plate, barcode label, yellow caution stickers, handle, latches
    const DOZ = 0.0106;
    K.decal(gd, K.tex('lamLogo'), 0.130, 0.0569, -0.300, 0.168, DOZ, { part: part });
    K.decal(gd, K.dynText(C.title, { w: 1024, h: 128, bg: '#f1f0e9', color: '#101214', size: C.titleSize, weight: '800' }),
      0.360, 0.045, -0.640, 0.165, DOZ, { part: part, opaque: true });
    K.pbox(gd, 0.200, 0.078, 0.004, M.alu, -0.700, 0.068, 0.0112, { r: 0.004, b: 0.002, part: part });
    K.decal(gd, K.dynText(C.pn, { w: 512, h: 96, bg: '#d9d6cc', color: '#111', size: 52, weight: '800', border: '#333', borderW: 4 }),
      0.176, 0.0330, -0.700, 0.084, 0.0134, { part: part, opaque: true });
    K.decal(gd, K.dynText(C.sub, { w: 512, h: 64, bg: '#d9d6cc', color: '#222', size: C.subSize, weight: '700' }),
      0.176, 0.0220, -0.700, 0.051, 0.0134, { part: part, opaque: true });
    K.pbox(gd, 0.135, 0.078, 0.003, M.whiteGloss, -0.380, 0.068, 0.0112, { r: 0.003, b: 0.001, part: part });
    K.decal(gd, gbBarcodeTex(C.pn, C.seed), 0.118, 0.0323, -0.380, 0.074, 0.0128, { part: part, opaque: true });
    K.decal(gd, K.dynText(C.tail, { w: 512, h: 64, bg: '#f7f6f0', color: '#111', size: 28, weight: '700' }),
      0.118, 0.0148, -0.380, 0.044, 0.0128, { part: part, opaque: true });
    K.decal(gd, K.tex('warnSmallC'), 0.090, 0.0295, -0.700, -0.078, DOZ, { part: part });
    K.decal(gd, K.dynText('CAUTION', { w: 512, h: 112, bg: '#f1c21d', color: '#141414', size: 64, weight: '900', border: '#141414', borderW: 8 }),
      0.090, 0.0197, -0.700, -0.108, DOZ, { part: part, opaque: true });
    K.decal(gd, K.dynText('INTERLOCKED', { w: 512, h: 96, bg: '#f1c21d', color: '#141414', size: 46, weight: '800', border: '#141414', borderW: 6 }),
      0.090, 0.0169, -0.700, -0.131, DOZ, { part: part, opaque: true });
    K.decal(gd, K.tex('whiteNote'), 0.100, 0.057, -0.380, -0.085, DOZ, { part: part });
    K.handle(gd, [-0.862, 0.055, DOZ], [-0.862, -0.055, DOZ], [0, 0, 1], 0.030, 0.009, M.steel);
    [0.170, -0.170].forEach(function (ly) {
      K.cyl(gd, 0.0125, 0.0125, 0.014, M.steel, -0.905, ly, 0.014, { rx: Math.PI / 2, seg: 12, part: part });
      K.pbox(gd, 0.030, 0.008, 0.006, M.steelDark, -0.905, ly, 0.023, { r: 0.002, b: 0.001, part: part });
    });
    // inner face (faces the operator when the door is open): chart, PCB, 2 solenoid banks, harness
    const DIZ = -0.0106, RY = Math.PI;
    K.decal(gd, K.dynText('GAS LINE CONFIGURATION', { w: 768, h: 96, bg: '#1d4f9c', color: '#f2f5f8', size: 46, weight: '800' }),
      0.280, 0.035, -0.660, 0.238, DIZ, { ry: RY, part: part, opaque: true });
    K.decal(gd, K.dynText(C.chart2, { w: 1024, h: 96, bg: '#a83226', color: '#f5f1e8', size: 40, weight: '800' }),
      0.280, 0.026, -0.660, 0.203, DIZ, { ry: RY, part: part, opaque: true });
    // v51: gas-box mainboard P/N strip (per-type MB part number)
    K.decal(gd, K.dynText(C.mb, { w: 768, h: 64, bg: '#22262a', color: '#e6e9ec', size: 32, weight: '700' }),
      0.230, 0.0192, -0.660, 0.170, DIZ, { ry: RY, part: part, opaque: true });
    K.pbox(gd, 0.240, 0.150, 0.012, M.pcbGreen, -0.660, 0.075, -0.0170, { r: 0.004, b: 0.002, part: part });
    K.decal(gd, K.tex('pcbTop'), 0.220, 0.130, -0.660, 0.075, -0.0234, { ry: RY, part: part, opaque: true });
    K.pbox(gd, 0.050, 0.050, 0.008, M.dark, -0.735, 0.098, -0.0270, { r: 0.003, b: 0.001, part: part });
    K.pbox(gd, 0.060, 0.060, 0.016, M.alu, -0.590, 0.058, -0.0310, { r: 0.003, b: 0.001, part: part });
    K.pbox(gd, 0.036, 0.014, 0.012, M.whiteCable, -0.680, 0.012, -0.0290, { r: 0.002, b: 0.001, part: part });
    K.cyl(gd, 0.0034, 0.0034, 0.006, M.ledGreen, -0.762, 0.140, -0.0260, { rx: Math.PI / 2, seg: 8, part: part, cast: false });
    [-0.110, -0.185].forEach(function (by) {
      K.pbox(gd, 0.340, 0.042, 0.030, M.alu, -0.680, by, -0.0270, { r: 0.006, b: 0.002, part: part });
      for (let j = 0; j < 8; j++) {
        const bx = -0.680 + (j - 3.5) * 0.040;
        K.pbox(gd, 0.026, 0.034, 0.028, M.black, bx, by, -0.0460, { r: 0.005, b: 0.002, part: part });
        K.pbox(gd, 0.014, 0.010, 0.016, M.teal, bx, by + 0.021, -0.0460, { r: 0.003, b: 0.001, part: part });
      }
      K.tube(gd, [[-0.840, by + 0.032, -0.030], [-0.520, by + 0.032, -0.030]], 0.0040, M.teal, { segLen: 0.08, radial: 6, part: part });
    });
    K.tube(gd, [[-0.885, -0.258, -0.030], [-0.600, -0.262, -0.034], [-0.300, -0.262, -0.034], [-0.060, -0.250, -0.030]], 0.0060, M.teal, { segLen: 0.08, radial: 8, part: part });
    K.tube(gd, [[-0.880, -0.245, -0.022], [-0.600, -0.248, -0.026], [-0.300, -0.248, -0.026], [-0.070, -0.238, -0.024]], 0.0045, M.cableBlack, { segLen: 0.08, radial: 6, part: part });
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
    if (!M.greyHeater) M.greyHeater = new THREE.MeshStandardMaterial({ color: 0x8f918f, roughness: 0.42, metalness: 0.52, roughnessMap: K.tex('paintNoise'), envMapIntensity: 0.98 });
    if (!M.cableBlack) M.cableBlack = new THREE.MeshStandardMaterial({ color: 0x060709, roughness: 1.0, metalness: 0.0, envMapIntensity: 0.22 });
    const g = new THREE.Group();
    g.name = 'CbTower';
    const out = { group: g };

    const TOP = 2.28;
    const TIER = { h1: 0.30, h2: 0.45, h3: 0.58, w1: 1.06, w2: 1.06, w3: 0.98 };
    const T2Y1 = TOP - TIER.h1;                    // 1.98
    const T2Y0 = T2Y1 - TIER.h2;                   // 1.53
    const T3Y1 = T2Y0;                             // 1.53
    const T3Y0 = T3Y1 - TIER.h3;                   // 0.95
    const Y1 = TOP - TIER.h1 / 2;                  // 2.13  TCP Match
    const Y2 = (T2Y0 + T2Y1) / 2;                  // 1.755 TCP Coil box
    const Y3 = (T3Y0 + T3Y1) / 2;                  // 1.24  Cb lower cover
    const Z1F = 0.13;                              // v34 tier-1 front — full-depth box flush with tier-2 rear (z -0.50)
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
       TIER 1 — TCP Match  (y 1.98 .. 2.28, w 1.06, z −0.50 .. 0.13)
       v34 — 실물 920817(좌)·920819(우) 정합: 1단은 2단 위에 작게 얹힌
       상자가 아니라 2단 TCP Coil 본체와 같은 폭(x ±0.53)·같은 뒤쪽 벽면
       (z −0.50)으로 수직 일직선으로 맞물린 풀사이즈 브러시드 스테인리스
       판금 상자다. 앞면(z 0.13)은 2단 Bias Match 상자 뒤(0.16) 바로
       뒤에 서고, 좌·우 옆면은 2단 회색 볼트 패널과 한 평면으로 내려온다.
       둘레의 촘촘한 스테인리스 육각 볼트 링, 좌측 ATTENTION!/WARNING,
       우측 WARNING 라벨, 전면 쿨링 팬·라벨, 상단 리프팅 러그 ×2,
       우측 전면의 은색 L자형 원통 배기구(R1).
       ============================================================ */
    const T1W = TIER.w1, T1H = TIER.h1, T1D = 0.63, T1X = 0;
    const T1ZC = Z1F - T1D / 2;                    // 0.13 − 0.315 = −0.185 → z −0.50 .. 0.13
    const T1Z = Z1F + 0.0155;                      // 0.1455 front door face
    const T1R = T1X + T1W / 2;                     // +0.53 right wall
    const tcp = K.pbox(t1, T1W, T1H, T1D, M.brushSteel, T1X, Y1, T1ZC, { r: 0.020, b: 0.008, part: 'tcpMatch' });
    tcp.name = 'TCPMatch';
    // top lid plate
    K.pbox(t1, T1W - 0.012, 0.016, T1D - 0.012, M.brushSteel, T1X, TOP + 0.006, T1ZC, { r: 0.010, b: 0.004, part: 'tcpMatch' });
    // bottom base flange over the tier-2 top (thin shadow reveal)
    K.pbox(t1, T1W + 0.006, 0.014, T1D + 0.006, M.brushAlu, T1X, 1.986, T1ZC, { r: 0.006, b: 0.003, part: 'tcpMatch' });
    seamZ(t1, T1W - 0.030, 0.004, T1X, 2.006, T1Z + 0.0008, 'tcpMatch');
    // flush brushed front door panel over a seam backing
    K.b(t1, T1W - 0.034, T1H - 0.040, 0.006, M.seam, T1X, Y1, Z1F + 0.0005, { cast: false, part: 'tcpMatch' });
    K.pbox(t1, T1W - 0.052, T1H - 0.060, 0.018, M.brushSteel, T1X, Y1, Z1F + 0.006, { r: 0.010, b: 0.004, part: 'tcpMatch' });
    // bottom rail band
    K.pbox(t1, T1W - 0.020, 0.020, 0.024, M.brushAlu, T1X, 1.994, Z1F + 0.008, { r: 0.006, b: 0.003, part: 'tcpMatch' });
    // front perimeter stainless hex-bolt ring + inner door corner bolts
    if (!lod) {
      for (let i = 0; i < 9; i++) {
        const bx = -0.440 + i * 0.110;
        hexBolt(t1, bx, 2.262, T1Z + 0.0008, 0.0066, 'z', 'tcpMatch');
        hexBolt(t1, bx, 1.996, T1Z + 0.0008, 0.0066, 'z', 'tcpMatch');
      }
      [2.200, 2.130, 2.060].forEach(function (by) {
        hexBolt(t1, -0.490, by, T1Z + 0.0008, 0.0066, 'z', 'tcpMatch');
        hexBolt(t1, 0.490, by, T1Z + 0.0008, 0.0066, 'z', 'tcpMatch');
      });
      [[-0.440, 2.232], [0.440, 2.232], [-0.440, 2.028], [0.440, 2.028]].forEach(function (b) {
        hexBolt(t1, b[0], b[1], T1Z + 0.0008, 0.0060, 'z', 'tcpMatch');
      });
      // horizontal seam + bolt line under the top lid (920817 front face)
      K.b(t1, T1W - 0.056, 0.002, 0.002, M.seam, T1X, 2.246, T1Z + 0.0022, { cast: false, part: 'tcpMatch' });
    }
    // front label cluster (920817 front): CAUTION diamond + ATTENTION interlocked + WARNING + note
    K.decal(t1, K.tex('warnSmallC'), 0.112, 0.056, -0.115, 2.186, T1Z + 0.001, { part: 'tcpMatch' });
    K.decal(t1, K.dynText('ATTENTION', { w: 512, h: 112, bg: '#f1c21d', color: '#141414', size: 60, weight: '900', border: '#141414', borderW: 8 }), 0.108, 0.030, -0.115, 2.128, T1Z + 0.001, { part: 'tcpMatch' });
    K.decal(t1, K.dynText('INTERLOCKED PANEL', { w: 512, h: 96, bg: '#f1c21d', color: '#141414', size: 40, weight: '800' }), 0.108, 0.022, -0.115, 2.100, T1Z + 0.001, { part: 'tcpMatch' });
    K.decal(t1, K.tex('dangerLabelB'), 0.112, 0.050, -0.115, 2.048, T1Z + 0.001, { part: 'tcpMatch' });
    K.decal(t1, K.tex('whiteNote'), 0.094, 0.054, -0.285, 2.040, T1Z + 0.001, { part: 'tcpMatch' });
    K.decal(t1, K.tex('labelStrip'), 0.072, 0.018, 0.020, 2.036, T1Z + 0.001, { part: 'tcpMatch' });
    topHeavyDecal(t1, 0.165, 2.170, T1Z + 0.0012, 0.092, 0.130, { part: 'tcpMatch' });
    // round cooling fan — right-front (920817/920819 x ≈ +0.36)
    roundFan(t1, 0.372, 2.140, T1Z + 0.001, 0.070, 'tcpMatch', lod);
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
    liftClamp(-0.390); liftClamp(0.380);
    /* ---- v30/v34: left + right side bolted inspection panels (920817 / 920819) ---- */
    buildLeftT1Side(t1, lod, paint);
    buildRightT1Side(t1, lod, paint);
    /* ---- v48/v50/v51: GAS BOX on its own riser frame 0.14 m above the TCP Match lid
       (type: opts.gasBoxType = igs16 default | jetstream | cdso — see GB_TYPES) ---- */
    const gbType = GB_TYPES[opts.gasBoxType] ? opts.gasBoxType : 'igs16';
    buildGasBox(t1, lod, gbType);
    out.gasBoxType = gbType;
    /* ---- v32 R1 — silver L-shaped cylindrical scrubber exhaust (920819): round flange pad on the
       tier-1 right wall near the front edge, short stub out +X, 90° elbow, fat vertical pipe
       rising above the TCP Match top with a wider collar at its mouth. (v34: flange Ø ~0.21 m
       at the widened right wall x 0.53, z −0.005, y 2.130 like 920819; pipe r 0.089, top 2.42) ---- */
    /* v46: split out as its own right-side equipment part 'scrubberExhaust' (was tagged tcpMatch)
       + wrapped exhaust stencil band facing the operator front (+Z). */
    (function () {
      const EP = 'scrubberExhaust';
      const FZ = -0.005, FY = 2.130;
      // round flange pad on the right wall (Ø ~0.21) + bolt circle + inner boss
      K.cyl(t1, 0.108, 0.108, 0.022, M.brushSteel, T1R + 0.011, FY, FZ, { rz: Math.PI / 2, seg: lod ? 20 : 36, part: EP });
      K.cyl(t1, 0.086, 0.086, 0.030, M.brushSteel, T1R + 0.028, FY, FZ, { rz: Math.PI / 2, seg: lod ? 16 : 28, part: EP });
      K.torus(t1, 0.094, 0.0055, M.steelDark, T1R + 0.0245, FY, FZ, { ry: Math.PI / 2, seg: lod ? 20 : 32, tub: 6, part: EP });
      if (!lod) [30, 90, 150, 210, 270, 330].forEach(function (deg) {
        const a = deg * Math.PI / 180;
        hexBolt(t1, T1R + 0.0225, FY + Math.sin(a) * 0.100, FZ + Math.cos(a) * 0.100, 0.0056, 'x', EP);
      });
      // horizontal stub out of the wall + rounded elbow + vertical pipe + top collar
      const EX = T1R + 0.135, PR = 0.086;
      K.cyl(t1, PR, PR, 0.140, M.lightSteel, T1R + 0.068, FY, FZ, { rz: Math.PI / 2, seg: lod ? 16 : 26, part: EP });
      K.mesh(new THREE.SphereGeometry(PR + 0.0015, lod ? 14 : 22, lod ? 10 : 14), M.lightSteel, EX, FY, FZ, { parent: t1, cast: true, part: EP });
      K.cyl(t1, PR, PR, 0.235, M.lightSteel, EX, FY + 0.117, FZ, { seg: lod ? 16 : 26, part: EP });
      // wider collar / cuff at the mouth
      K.cyl(t1, 0.104, 0.104, 0.075, M.brushSteel, EX, FY + 0.262, FZ, { seg: lod ? 18 : 28, part: EP });
      K.torus(t1, 0.1035, 0.0050, M.steelDark, EX, FY + 0.225, FZ, { rx: Math.PI / 2, seg: lod ? 18 : 28, tub: 6, part: EP });
      K.cyl(t1, 0.092, 0.092, 0.010, M.steelDark, EX, FY + 0.301, FZ, { seg: lod ? 18 : 28, part: EP });
      // v46: wrapped 'SCRUBBER EXHAUST' stencil band on the vertical pipe (faces +Z front)
      curvedLabel(t1, K.dynText('SCRUBBER EXHAUST', { w: 1024, h: 128, bg: '#d8d2bd', color: '#1a1c1e', size: 64, weight: '800' }),
        PR + 0.0012, 0.032, 0, 1.30, EX, FY + 0.132, FZ, EP, true);
      if (!lod) {
        // seam ring between elbow and pipe + thin support strap back to the right wall
        K.torus(t1, PR + 0.0006, 0.0042, M.steelDark, EX, FY + 0.070, FZ, { rx: Math.PI / 2, seg: 26, tub: 6, part: EP });
        K.pbox(t1, 0.135, 0.024, 0.030, M.steelDark, T1R + 0.068, FY + 0.070, FZ, { r: 0.005, b: 0.002, part: EP });
        // saddle band around the pipe above / below the stencil
        K.torus(t1, PR + 0.0006, 0.0042, M.steelDark, EX, FY + 0.158, FZ, { rx: Math.PI / 2, seg: 26, tub: 6, part: EP });
        K.torus(t1, PR + 0.0006, 0.0042, M.steelDark, EX, FY + 0.104, FZ, { rx: Math.PI / 2, seg: 26, tub: 6, part: EP });
      }
    })();

    /* ============================================================
       TIER 2 — TCP Coil box + front Bias Match + side CDA heaters
       (y 1.53 .. 1.98, w 1.06, body z −0.50 .. 0.10; the front Bias Match box
       z 0.16 .. 0.50 protrudes ahead of the tier-1 TCP Match front z 0.13)
       ============================================================ */
    const up = K.pbox(t2sh, TIER.w2, TIER.h2, 0.600, M.greyMetal, 0, Y2, -0.200, { r: 0.030, b: 0.012, part: 'cb' });
    up.name = 'CbUpper';
    const BAYX = 0.375, BAYY0 = T2Y0 + 0.055, BAYY1 = T2Y1 - 0.095;   // 1.585 .. 1.885
    /* v32 — 920817: the tier-2 front box (Bias Match box) is a NARROWER protruding box
       (0.90 m wide) than the grey metal chamber body behind it (1.06 m), standing on the
       tier-3 front-box top shelf with a dark 6 cm collar gap behind it. */
    const BAYW = 0.90;
    const BAYZ = Z2F, BAYZ0 = 0.16;
    const BAYZc = (BAYZ + BAYZ0) / 2, BAYD = BAYZ - BAYZ0, BAYYC = (BAYY0 + BAYY1) / 2;
    /* ===== v24 — tier-2 front refresh : straight vertical rectangular
       sheet-metal door box (kiyo-cb-clean-tier2-crop.png). Slim full-depth
       border walls around a plain rectangular door panel (the Bias Match
       hood above) — no slanted/trapezoid face, no hose crossing the front. */
    /* v32: dark recessed collar (z 0.10..0.17) behind the narrow white Bias Match box —
       reads as the shadow gap between the chamber body front plane (z 0.10) and the box (z 0.16) */
    K.pbox(t2sh, BAYW - 0.020, TIER.h2 - 0.030, 0.075, M.greyMetal, 0, Y2, 0.132, { r: 0.008, b: 0.004, part: 'cb' });
    // slim vertical border walls (x ±0.418..±0.450) + top / bottom walls
    K.pbox(t2sh, 0.032, TIER.h2, BAYD, M.lightSteel, -(BAYW / 2 - 0.016), Y2, BAYZc, { r: 0.010, b: 0.004, part: 'cb' });
    K.pbox(t2sh, 0.032, TIER.h2, BAYD, M.lightSteel, (BAYW / 2 - 0.016), Y2, BAYZc, { r: 0.010, b: 0.004, part: 'cb' });
    K.pbox(t2sh, BAYW - 0.068, 0.034, BAYD, M.lightSteel, 0, 1.963, BAYZc, { r: 0.012, b: 0.005, part: 'cb' });     // y 1.946..1.980
    K.pbox(t2sh, BAYW - 0.068, 0.036, BAYD, M.lightSteel, 0, 1.548, BAYZc, { r: 0.012, b: 0.005, part: 'cb' });     // y 1.530..1.566
    // flush top cover of the front bay with a small rounded front lip (the step shelf in front of TCP Match)
    K.pbox(t2sh, BAYW + 0.004, 0.016, 0.058, M.lightSteel, 0, 1.978, 0.474, { r: 0.008, b: 0.004, part: 'cb' });
    // dark recess liner inside the bay (visible only when the door is removed)
    K.b(t2sh, BAYW - 0.070, 0.376, 0.004, M.innerDark, 0, 1.756, 0.178, { cast: false, part: 'biasMatch' });
    // thin seam shadows along the top / bottom edges of the front bay
    seamZ(t2sh, BAYW, 0.005, 0, T2Y1 - 0.014, BAYZ + 0.001, 'cb');
    seamZ(t2sh, BAYW, 0.005, 0, T2Y0 + 0.014, BAYZ + 0.001, 'cb');
    // bottom overhanging lip under the door
    K.pbox(t2sh, BAYW + 0.012, 0.026, 0.050, M.lightSteel, 0, 1.522, 0.486, { r: 0.009, b: 0.004, part: 'cb' });
    [-0.360, 0.040, 0.360].forEach(function (x) { K.bolt(t2sh, x, 1.524, 0.513, 0.0068, { part: 'cb' }); });
    /* v31 — grey brushed sheet-metal side skins on the front bay + bolted panel rims (920817/920819) */
    [-1, 1].forEach(function (sd) {
      K.pbox(t2sh, 0.006, 0.442, BAYD - 0.004, M.greyMetal, sd * (BAYW / 2 + 0.0025), Y2, BAYZc, { r: 0.004, b: 0.002, part: 'cb' });
    });
    if (!lod) {
      // v34 — dense stainless hex-bolt rings: tier-2 grey panel perimeter (both sides, on the
      // heater panel outer face) + tier-2 front-box side edge bolts + front top bolt row
      [-0.455, -0.365, -0.275, -0.185, -0.095, -0.005].forEach(function (z) {
        hexBolt(t2sh, 0.5442, 1.944, z, 0.0064, 'x', 'cb');
        hexBolt(t2sh, 0.5442, 1.566, z, 0.0064, 'x', 'cb');
        hexBolt(t2sh, -0.5442, 1.944, z, 0.0064, '-x', 'cb');
        hexBolt(t2sh, -0.5442, 1.566, z, 0.0064, '-x', 'cb');
      });
      [1.915, 1.855, 1.795, 1.735, 1.675, 1.615].forEach(function (y) {
        hexBolt(t2sh, -0.5442, y, -0.478, 0.0064, '-x', 'cb');
        hexBolt(t2sh, -0.5442, y, 0.078, 0.0064, '-x', 'cb');
        hexBolt(t2sh, 0.5442, y, -0.478, 0.0064, 'x', 'cb');
        hexBolt(t2sh, 0.5442, y, 0.088, 0.0064, 'x', 'cb');
      });
      // right side rear bare-wall bolted access panel (z −0.50..−0.30, 920819)
      [1.915, 1.855, 1.795, 1.735, 1.675, 1.615].forEach(function (y) {
        hexBolt(t2sh, 0.5442, y, -0.320, 0.0058, 'x', 'cb');
      });
      [0.19, 0.27, 0.35, 0.43].forEach(function (z) {
        hexBolt(t2sh, BAYW / 2 + 0.0055, 1.918, z, 0.0060, 'x', 'cb');
        hexBolt(t2sh, BAYW / 2 + 0.0055, 1.594, z, 0.0060, 'x', 'cb');
        hexBolt(t2sh, -(BAYW / 2 + 0.0055), 1.918, z, 0.0060, '-x', 'cb');
        hexBolt(t2sh, -(BAYW / 2 + 0.0055), 1.594, z, 0.0060, '-x', 'cb');
      });
      [-0.36, -0.24, -0.12, 0, 0.12, 0.24, 0.36].forEach(function (x) {
        hexBolt(t2sh, x, 1.964, 0.5015, 0.0058, 'z', 'cb');
      });
    }
    // dark shadow-gap gasket frame just behind the door perimeter (reads as a crisp reveal line)
    K.b(t2sh, BAYW - 0.062, 0.014, 0.004, M.seam, 0, 1.944, 0.486, { cast: false, part: 'cb' });
    K.b(t2sh, BAYW - 0.062, 0.014, 0.004, M.seam, 0, 1.568, 0.486, { cast: false, part: 'cb' });
    K.b(t2sh, 0.014, 0.390, 0.004, M.seam, -(BAYW / 2 - 0.036), 1.756, 0.486, { cast: false, part: 'cb' });
    K.b(t2sh, 0.014, 0.390, 0.004, M.seam, (BAYW / 2 - 0.036), 1.756, 0.486, { cast: false, part: 'cb' });
    // aluminium drawer slide runners on the bay side walls (seen when the door is removed)
    [-(BAYW / 2 - 0.052), (BAYW / 2 - 0.052)].forEach(function (x) {
      K.pbox(t2sh, 0.020, 0.030, 0.320, M.alu, x, 1.616, 0.335, { r: 0.004, b: 0.002, part: 'biasMatch' });
      K.pbox(t2sh, 0.012, 0.010, 0.300, M.steelDark, x, 1.636, 0.335, { r: 0.002, b: 0.001, cast: false, part: 'biasMatch' });
    });
    // right side U-shaped handle on a mount plate (right side face, near the front edge)
    K.pbox(t2sh, 0.014, 0.190, 0.066, M.steelDark, BAYW / 2 + 0.004, 1.770, 0.470, { r: 0.006, b: 0.003, part: 'cb' });
    K.handle(t2sh, [BAYW / 2 + 0.013, 1.700, 0.470], [BAYW / 2 + 0.013, 1.840, 0.470], [1, 0, 0], 0.050, 0.0085, M.steel);
    K.bolt(t2sh, BAYW / 2 + 0.0125, 1.686, 0.470, 0.0058, { axis: 'x', part: 'cb' });
    K.bolt(t2sh, BAYW / 2 + 0.0125, 1.854, 0.470, 0.0058, { axis: 'x', part: 'cb' });
    // top-right latch catch on the step edge
    K.pbox(t2sh, 0.072, 0.020, 0.048, M.steelDark, 0.270, 1.986, 0.478, { r: 0.006, b: 0.003, part: 'cb' });
    K.bolt(t2sh, 0.270, 1.996, 0.478, 0.0058, { axis: 'y', part: 'cb' });

    // ---- Bias Match module (Lam 832-038915-101) in the tier-2 front bay ----
    const bmDrawer = buildBiasMatchDrawer(t2, { scale: 1, lod: lod, hoodMat: paint, doorStyle: true });
    bmDrawer.group.position.set(0, BAYY0, 0.30);
    out.bmDrawer = bmDrawer; out.bmHood = bmDrawer.hood;

    /* ---- horizontal cylindrical CDA heaters on BOTH side walls ---- */
    // left: grey panel (z -0.49..0.09) + C-cover centre-rear (z -0.46..-0.14) + perforated grille at the front edge (z 0.00)
    buildCdaHeater(heat, { x: -0.53, y: 1.79, z: -0.20, side: -1, lod: lod, name: 'CDAHeater', panelSpan: 0.29, coverOff: -0.10, grilleOff: 0.20 });
    // right: v32 — C-cover sits on the front-centre of the grey tier-2 panel (z -0.26..0.06) like 920819
    buildCdaHeater(heat, { x: 0.53, y: 1.79, z: -0.10, side: 1, lod: lod, name: 'CDAHeater', panelSpan: 0.20, coverOff: 0.0, grilleOff: null });

    /* ---- v30: real side detail under the CDA heater covers (920817 / 920819) ---- */
    buildLeftT2Pneumatics(t2, lod);
    buildRightT2Side(t2, lod);

    /* ============================================================
       TIER 3 — Cb lower cover (y 0.95 .. 1.53, w 0.98)
       v23 (실물 1000012872 비율): fine micro-perforated panels left &
       right, dark rounded viewing window at centre, red EMO button
       upper-left, Lam logo lower-left, small caution stickers.
       ============================================================ */
    /* v32 — 920817/920819: tier-3 is a NARROWER rear body (x -0.40..0.49) behind z 0.10 plus a WIDER
       front protruding box (EMO box, x ±0.49, z 0.10..0.532). The left-front recess (x -0.53..-0.40,
       z -0.50..0.10) is left OPEN so the L3 pneumatics cluster shows under the tier-2 grey panel. */
    const lo = K.pbox(t3, 0.980, TIER.h3, 0.432, M.brushSteel, 0.000, Y3, 0.316, { r: 0.028, b: 0.012, part: 'cb' });
    lo.name = 'CbLower';
    K.pbox(t3, 0.890, TIER.h3, 0.610, M.brushAlu, 0.045, Y3, -0.205, { r: 0.026, b: 0.012, part: 'cb' });
    K.b(t3, 0.955, 0.560, 0.008, M.seam, 0, Y3, 0.531, { cast: false, part: 'cb' });
    K.pbox(t3, 0.955, 0.560, 0.026, M.brushSteel, 0, Y3, 0.542, { r: 0.012, b: 0.006, part: 'cb' });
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
    // EMO button — upper left (yellow housing + v34 yellow cylindrical guard collar + red mushroom, 920817)
    K.pbox(t3, 0.078, 0.078, 0.024, M.yellow, -0.418, 1.462, Z3 + 0.011, { r: 0.010, b: 0.004, part: 'cb' });
    K.cyl(t3, 0.052, 0.052, 0.044, M.yellow, -0.418, 1.462, Z3 + 0.034, { rx: Math.PI / 2, seg: 26, open: true, part: 'cb' });
    K.torus(t3, 0.050, 0.0055, M.yellow, -0.418, 1.462, Z3 + 0.055, { seg: 26, tub: 8, part: 'cb' });
    K.cyl(t3, 0.050, 0.050, 0.006, M.deep, -0.418, 1.462, Z3 + 0.015, { rx: Math.PI / 2, seg: 24, part: 'cb', cast: false });
    K.cyl(t3, 0.030, 0.030, 0.008, M.steel, -0.418, 1.462, Z3 + 0.030, { rx: Math.PI / 2, seg: 22, part: 'cb' });
    K.cyl(t3, 0.025, 0.025, 0.016, M.red, -0.418, 1.462, Z3 + 0.040, { rx: Math.PI / 2, seg: 22, part: 'cb' });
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
    // v34 — tier-3 front cover stainless hex-bolt ring (top / bottom rows + side columns)
    if (!lod) {
      for (let i = 0; i < 8; i++) {
        const bx = -0.420 + i * 0.120;
        hexBolt(t3, bx, 1.521, Z3 + 0.0006, 0.0062, 'z', 'cb');
        hexBolt(t3, bx, 0.974, Z3 + 0.0006, 0.0062, 'z', 'cb');
      }
      [1.455, 1.385, 1.315, 1.245, 1.175, 1.105, 1.035].forEach(function (by) {
        hexBolt(t3, -0.466, by, Z3 + 0.0006, 0.0062, 'z', 'cb');
        hexBolt(t3, 0.466, by, Z3 + 0.0006, 0.0062, 'z', 'cb');
      });
      [[-0.208, 1.465], [0.092, 1.465], [-0.208, 1.000], [0.092, 1.000], [0.412, 1.465], [0.412, 1.000]].forEach(function (b) {
        hexBolt(t3, b[0], b[1], Z3 + 0.0006, 0.0058, 'z', 'cb');
      });
    }

    /* ---- AC / SSR breaker box — right lower side (tier-3 level) ----
       v46: split out as its own power/control part 'powerBox' (was tagged heaters). */
    (function () {
      const PB = 'powerBox';
      ensureSideMats();
      const SX = 0.49 + 0.036, SY = 1.075, SZ = 0.345;
      K.pbox(t3, 0.070, 0.200, 0.180, M.dark, SX, SY, SZ, { r: 0.010, b: 0.004, part: PB });
      // brushed sub-panel + yellow header + CDA heater tag
      K.pbox(t3, 0.006, 0.176, 0.160, M.greyPanel, SX + 0.035, SY, SZ, { r: 0.003, b: 0.001, part: PB });
      K.decal(t3, K.dynText('SSR BREAKER · 208V 3~', { w: 512, h: 96, bg: '#f0c41d', color: '#141414', size: 40, weight: '900', border: '#141414', borderW: 5 }),
        0.148, 0.018, SX + 0.0386, SY + 0.068, SZ, { ry: Math.PI / 2, part: PB });
      K.decal(t3, K.dynText('CDA HEATER POWER', { w: 512, h: 80, bg: '#202327', color: '#f0c41d', size: 40, weight: '800', border: '#f0c41d', borderW: 4 }),
        0.116, 0.0150, SX + 0.0386, SY + 0.046, SZ, { ry: Math.PI / 2, part: PB, opaque: true });
      // solid-state relay heat sink (rear half): base plate + 6 vertical fins + SSR module
      K.pbox(t3, 0.006, 0.126, 0.066, M.brushAlu, SX + 0.037, SY - 0.010, SZ - 0.040, { r: 0.002, b: 0.001, part: PB });
      for (let i = 0; i < 6; i++) K.pbox(t3, 0.019, 0.120, 0.005, M.alu, SX + 0.047, SY - 0.010, SZ - 0.068 + i * 0.011, { r: 0.0015, b: 0.001, part: PB, cast: false });
      K.pbox(t3, 0.024, 0.052, 0.050, M.greyPanel, SX + 0.065, SY - 0.014, SZ - 0.040, { r: 0.004, b: 0.0015, part: PB });
      K.decal(t3, K.dynText('SSR · 208V', { w: 256, h: 80, bg: '#202327', color: '#eef2f5', size: 34, weight: '800' }),
        0.042, 0.013, SX + 0.0775, SY - 0.004, SZ - 0.040, { ry: Math.PI / 2, part: PB });
      K.cyl(t3, 0.004, 0.004, 0.003, M.ledGreen, SX + 0.078, SY - 0.030, SZ - 0.040, { rz: Math.PI / 2, seg: 10, part: PB, cast: false });
      // 3-pole main breaker (front half): body, 3 ganged blue toggles, tie bar, MAIN tag
      K.pbox(t3, 0.024, 0.090, 0.054, M.black, SX + 0.047, SY - 0.008, SZ + 0.042, { r: 0.004, b: 0.0015, part: PB });
      [-0.016, 0, 0.016].forEach(function (dz) {
        K.pbox(t3, 0.012, 0.028, 0.009, M.regBlue, SX + 0.064, SY + 0.012, SZ + 0.042 + dz, { r: 0.002, b: 0.001, part: PB });
      });
      K.pbox(t3, 0.006, 0.009, 0.046, M.steelDark, SX + 0.071, SY + 0.014, SZ + 0.042, { r: 0.002, b: 0.001, part: PB });
      K.decal(t3, K.dynText('MAIN', { w: 256, h: 72, bg: '#1b1e21', color: '#f0c41d', size: 44, weight: '900' }),
        0.050, 0.012, SX + 0.0596, SY + 0.032, SZ + 0.042, { ry: Math.PI / 2, part: PB });
      // two flexible conduits from the box bottom down to the lower right service bay (power + control)
      K.tube(t3, [[SX + 0.014, SY - 0.095, SZ - 0.02], [SX - 0.004, SY - 0.165, SZ - 0.02], [0.49 - 0.014, SY - 0.255, SZ - 0.03]], 0.008, M.rubber, { segLen: 0.05, radial: 8, part: PB });
      K.tube(t3, [[SX + 0.014, SY - 0.095, SZ + 0.055], [SX + 0.002, SY - 0.150, SZ + 0.075], [0.49 - 0.006, SY - 0.205, SZ + 0.085], [0.49 + 0.030, SY - 0.250, SZ + 0.090]], 0.0062, M.greyPanel, { segLen: 0.045, radial: 8, part: PB });
      [SZ - 0.02, SZ + 0.055].forEach(function (gz) {
        K.cyl(t3, 0.011, 0.011, 0.014, M.steelDark, SX + 0.010, SY - 0.104, gz, { seg: 12, part: PB });
      });
    })();

    /* ---- v34 left side cable harness (920817 L3): the side harness leaves the C-cover
       gland junction in the open left recess and hangs down the recess wall in a natural
       S-curved, tie-wrapped bundle (no stiff straight rods) beside the L4 enclosure to
       the floor frame.  Thick black RF/power cable stays at the rear-left corner. ---- */
    const h3 = new THREE.Group(); h3.name = 'SideHarnessT3'; t3.add(h3);
    (function () {
      // thick black RF / power cable down the rear-left corner (920817)
      const big = [[-0.570, 1.600, -0.420], [-0.578, 1.540, -0.448], [-0.568, 1.450, -0.478], [-0.556, 1.360, -0.502],
        [-0.546, 1.250, -0.514], [-0.542, 1.090, -0.516], [-0.538, 0.920, -0.512], [-0.534, 0.740, -0.506],
        [-0.530, 0.560, -0.496], [-0.526, 0.390, -0.484], [-0.522, 0.240, -0.470], [-0.518, 0.120, -0.452], [-0.514, 0.050, -0.430]];
      K.tube(h3, big, 0.021, M.rubber, { segLen: 0.06, radial: 12, part: 'cb' });
      ribs(h3, big.slice(1, 11), 0.0225, 0.0032, M.rubber, 16, { seg: 14, part: 'cb' });
      // steel clamp bands (with ear bracket) at 3 heights
      [[1.448, -0.560, -0.478], [1.060, -0.542, -0.518], [0.640, -0.532, -0.500]].forEach(function (c) {
        K.torus(h3, 0.0250, 0.0052, M.steelDark, c[1], c[0], c[2], { rx: Math.PI / 2, seg: 18, tub: 6, part: 'cb' });
        K.pbox(h3, 0.020, 0.026, 0.034, M.steelDark, c[1] + 0.021, c[0], c[2] - 0.010, { r: 0.004, b: 0.002, part: 'cb' });
      });

      /* main bundled harness spine — gentle S-curve from the gland junction (1.65) down the
         recess wall beside the L4 enclosure to the base frame (0.085) */
      /* v34 — bundle hangs along the REAR part of the recess (z −0.35..−0.43) so the KF flanges,
         gauges and regulators on the recess wall (z −0.03..−0.27) stay visible from the front-left,
         and its lower end tucks behind the L4 enclosure (z −0.29). */
      const spine = [
        [-0.556, 1.648, -0.262], [-0.578, 1.600, -0.300], [-0.590, 1.535, -0.352], [-0.576, 1.470, -0.396],
        [-0.552, 1.405, -0.420], [-0.538, 1.330, -0.432], [-0.530, 1.240, -0.434], [-0.526, 1.140, -0.428],
        [-0.528, 1.030, -0.415], [-0.536, 0.905, -0.398], [-0.545, 0.780, -0.380], [-0.553, 0.650, -0.368],
        [-0.559, 0.520, -0.360], [-0.563, 0.390, -0.350], [-0.560, 0.255, -0.335], [-0.553, 0.150, -0.315],
        [-0.547, 0.082, -0.290]
      ];
      function shift(pts, dx, dy, dz) { return pts.map(function (p) { return [p[0] + dx, p[1] + dy, p[2] + dz]; }); }
      // bundle strands: varying radius / material / small offset around the spine (natural twist)
      const strands = [
        { r: 0.0140, mat: M.greySleeve, o: [0.000, 0.000, 0.000] },
        { r: 0.0120, mat: M.rubber,     o: [-0.012, 0.004, -0.014] },
        { r: 0.0090, mat: M.greySleeve, o: [0.010, -0.006, 0.012] },
        { r: 0.0085, mat: M.rubber,     o: [-0.004, 0.010, 0.014] },
        { r: 0.0068, mat: M.yellow,     o: [0.008, 0.012, -0.010] },
        { r: 0.0065, mat: M.greySleeve, o: [-0.016, -0.010, 0.006] },
        { r: 0.0060, mat: M.redCable,   o: [0.004, -0.014, -0.012] },
        { r: 0.0075, mat: M.whiteCable, o: [0.014, 0.006, 0.004] },
        { r: 0.0110, mat: M.greySleeve, o: [-0.006, 0.018, -0.004] },
        { r: 0.0048, mat: M.steel,      o: [0.012, -0.016, 0.008] },
        { r: 0.0058, mat: M.braidLead,  o: [-0.010, -0.018, -0.008] }
      ];
      // progressive twist: offset vector rotates slowly along the drop so the bundle reads as wound
      strands.forEach(function (b, i) {
        const pts = spine.map(function (p, k) {
          const a = 0.62 * Math.sin(k * 0.55 + i * 0.9) * 0.35 + i * 0.6;
          const ox = b.o[0] * Math.cos(a) - b.o[2] * Math.sin(a);
          const oz = b.o[0] * Math.sin(a) + b.o[2] * Math.cos(a);
          const wav = Math.sin(k * 0.8 + i * 1.7) * 0.004;
          return [p[0] + ox + wav * 0.4, p[1] + b.o[1], p[2] + oz + wav];
        });
        K.tube(h3, pts, b.r, b.mat, { segLen: 0.055, radial: 9, part: 'cb' });
      });
      // a couple of loose leads peeling off the bundle toward the recess cluster at the top
      K.tube(h3, [[-0.560, 1.640, -0.268], [-0.530, 1.610, -0.236], [-0.488, 1.540, -0.200], [-0.448, 1.450, -0.160], [-0.430, 1.350, -0.130]], 0.0060, M.yellow, { segLen: 0.045, radial: 8, part: 'cb' });
      K.tube(h3, [[-0.565, 1.620, -0.280], [-0.532, 1.590, -0.262], [-0.492, 1.500, -0.224], [-0.452, 1.410, -0.180]], 0.0052, M.redCable, { segLen: 0.045, radial: 8, part: 'cb' });
      // white cable ties wrapped around the bundle at regular drops
      [1.600, 1.470, 1.330, 1.140, 0.905, 0.780, 0.650, 0.390, 0.255].forEach(function (y, i) {
        const k = Math.max(0, Math.min(spine.length - 2, Math.round(i * 1.9 + 0.2)));
        const p = spine[k];
        K.pbox(h3, 0.078, 0.010, 0.060, M.whiteCable, p[0], y, p[2] - 0.002, { r: 0.004, b: 0.002, part: 'cb', rz: (i % 2 ? 0.10 : -0.08) });
      });
      // steel saddle clamps fixing the bundle to the recess wall / pedestal rear edge (with bolts)
      [[1.470, -0.576, -0.396], [1.130, -0.526, -0.428], [0.780, -0.545, -0.380], [0.390, -0.563, -0.350]].forEach(function (c) {
        // steel arm from the bundle back to the recess wall plate (x −0.41)
        K.pbox(h3, 0.150, 0.024, 0.030, M.steelDark, c[1] + 0.082, c[0], c[2], { r: 0.005, b: 0.002, part: 'cb' });
        hexBolt(h3, -0.412, c[0], c[2], 0.0052, '-x', 'cb');
        K.pbox(h3, 0.058, 0.016, 0.050, M.steelDark, c[1], c[0], c[2], { r: 0.004, b: 0.002, part: 'cb' });
      });
    })();

    /* ---- v30: tier-3 left side gauge slot window + micro-perforated panel (920817) ---- */
    buildLeftT3Side(t3, lod);
    /* ---- v44: CM1 (left L3 chamber port) · CM2 (right R3 chamber port) ---- */
    buildCM1Left(t3, lod);
    buildCM2Right(t3, lod);
    /* ---- v31: tier-3 right side dark viewing window + bolted stainless side panel (920819) ---- */
    buildRightT3Side(t3, lod);

    /* ============================================================
       RIGHT LIFT PILLAR  (unchanged from v22 — 2-row slotted rail,
       tier-2 side drive box, lower control boxes)
       ============================================================ */
    /* ============================================================
       v32 RIGHT LIFT RAIL (920819 R2) — moved to the FRONT-RIGHT (+Z) corner.
       The rail now stands beside / just ahead of the Cb front plane (z 0.10..0.68)
       instead of blocking the middle of the right side, so the tier-2 grey panel
       (CDA C-cover R3), the tilted sensor housing + shelf and the tier-3 right face
       behind it (z < 0.10) are fully exposed.
         · guide channel column + 2-row grooves (x 0.615..0.705, z 0.32..0.40)
         · polished square mast in front (x 0.713..0.783, z 0.44..0.51, top 2.47)
         · round stainless tube behind the channel (z 0.268)
         · slim brushed-steel backplate spine (z 0.10..0.30)
         · drive box + vertical polished roller cylinder high up (y 1.89..2.23)
         · white perforated lower lift column (x 0.485..0.725, z 0.10..0.52, y 0.06..1.09)
       ============================================================ */
    const RX = 0.660;
    // slim brushed-steel backplate spine (z 0.10..0.30) behind the column — extended up to y 2.82
    K.pbox(rail, 0.016, 1.970, 0.200, M.brushSteel, 0.700, 1.835, 0.200, { r: 0.006, b: 0.003, part: 'liftRail' });
    // guide channel column (carries the 2-row vertical guide grooves on its +X face) — y 1.10..2.75
    K.pbox(rail, 0.090, 1.650, 0.085, M.brushAlu, RX, 1.925, 0.360, { r: 0.008, b: 0.004, part: 'liftRail' });
    [-0.030, 0.030].forEach(function (dz) {
      K.pbox(rail, 0.010, 1.500, 0.014, M.deep, 0.7082, 1.925, 0.360 + dz, { r: 0.002, b: 0.001, part: 'liftRail', cast: false });
      K.b(rail, 0.006, 1.520, 0.006, M.steel, 0.7095, 1.925, 0.360 + dz - 0.011, { cast: false, part: 'liftRail' });
      K.b(rail, 0.006, 1.520, 0.006, M.steel, 0.7095, 1.925, 0.360 + dz + 0.011, { cast: false, part: 'liftRail' });
    });
    // round stainless tube running behind the channel — y 1.10..2.70
    K.cyl(rail, 0.036, 0.036, 1.600, M.brushSteel, 0.655, 1.900, 0.268, { seg: 20, part: 'liftRail' });
    // polished square mast standing in FRONT of the channel — rises to 2.91 above the tower top (920819)
    K.pbox(rail, 0.070, 1.800, 0.070, M.polishSteel, 0.748, 2.000, 0.475, { r: 0.010, b: 0.006, part: 'liftRail' });
    K.pbox(rail, 0.070, 0.024, 0.070, M.steelDark, 0.748, 2.912, 0.475, { r: 0.006, b: 0.003, part: 'liftRail' });
    K.cyl(rail, 0.012, 0.012, 0.030, M.steel, 0.748, 2.938, 0.475, { seg: 12, part: 'liftRail' });
    // finished slim top cap housing + trim plate + bolts (on the channel top y ~2.78, under the mast tip)
    K.pbox(rail, 0.150, 0.030, 0.240, M.brushSteel, 0.690, 2.775, 0.400, { r: 0.010, b: 0.005, part: 'liftRail' });
    K.pbox(rail, 0.130, 0.045, 0.210, M.lightSteel, 0.690, 2.812, 0.400, { r: 0.012, b: 0.006, part: 'liftRail' });
    K.pbox(rail, 0.140, 0.010, 0.222, M.alu, 0.690, 2.840, 0.400, { r: 0.004, b: 0.002, part: 'liftRail' });
    [-0.040, 0.040].forEach(function (dx) {
      [0.320, 0.480].forEach(function (dz) { K.bolt(rail, 0.690 + dx, 2.846, dz, 0.0056, { axis: 'y', part: 'liftRail' }); });
    });
    // bracket arms tying the rail back to the tower (tier-1 front-right corner + tier-3 front box corner)
    K.pbox(rail, 0.300, 0.060, 0.090, M.alu, 0.560, 2.150, 0.080, { r: 0.006, b: 0.003, part: 'liftRail' });
    K.bolt(rail, 0.670, 2.150, 0.125, 0.0060, { part: 'liftRail' });
    K.bolt(rail, 0.470, 2.150, 0.125, 0.0060, { part: 'liftRail' });
    K.pbox(rail, 0.190, 0.050, 0.050, M.alu, 0.560, 1.130, 0.160, { r: 0.006, b: 0.003, part: 'liftRail' });
    K.bolt(rail, 0.600, 1.130, 0.187, 0.0056, { part: 'liftRail' });
    // guide channel edge bolts
    [1.180, 1.380, 1.580, 1.900, 2.100, 2.300].forEach(function (y) {
      K.bolt(rail, 0.7072, y, 0.326, 0.0052, { axis: 'x', part: 'liftRail' });
      K.bolt(rail, 0.7072, y, 0.394, 0.0052, { axis: 'x', part: 'liftRail' });
    });
    [2.500, 2.640].forEach(function (y) {
      K.bolt(rail, 0.7072, y, 0.326, 0.0052, { axis: 'x', part: 'liftRail' });
      K.bolt(rail, 0.7072, y, 0.394, 0.0052, { axis: 'x', part: 'liftRail' });
    });

    /* ---- lift drive / control box high on the mast (y 1.89..2.23) + vertical polished cylinder ---- */
    const RBX = 0.638, RBY = 2.060, RBZ = 0.530;
    K.pbox(rail, 0.125, 0.340, 0.190, M.lightSteel, RBX, RBY, RBZ, { r: 0.020, b: 0.009, part: 'liftRail' });
    K.pbox(rail, 0.014, 0.300, 0.160, M.greyMetal, 0.705, RBY, RBZ, { r: 0.006, b: 0.003, part: 'liftRail' });
    K.decal(rail, K.tex('warnSmallC'), 0.100, 0.034, 0.7128, RBY + 0.075, RBZ, { ry: Math.PI / 2, part: 'liftRail' });
    K.decal(rail, K.tex('labelStrip'), 0.086, 0.022, 0.7128, RBY - 0.065, RBZ, { ry: Math.PI / 2, part: 'liftRail' });
    [[RBY + 0.130, RBZ - 0.058], [RBY + 0.130, RBZ + 0.058], [RBY - 0.130, RBZ - 0.058], [RBY - 0.130, RBZ + 0.058]].forEach(function (b) {
      K.bolt(rail, 0.7128, b[0], b[1], 0.0058, { axis: 'x', part: 'liftRail' });
    });
    // vertical polished cylinder (roller / motor) in front of the drive box
    K.cyl(rail, 0.040, 0.040, 0.280, M.polishSteel, 0.622, RBY + 0.005, 0.664, { seg: 24, part: 'liftRail' });
    [RBY - 0.132, RBY + 0.142].forEach(function (y) {
      K.cyl(rail, 0.044, 0.044, 0.016, M.steelDark, 0.622, y, 0.664, { seg: 24, part: 'liftRail' });
    });
    [RBY - 0.060, RBY + 0.070].forEach(function (y) {
      K.pbox(rail, 0.070, 0.040, 0.050, M.steelDark, 0.645, y, 0.626, { r: 0.006, b: 0.002, part: 'liftRail' });
    });
    // hose gland fittings on the bottom of the drive box
    [[0.600, 0.50, 0.016], [0.640, 0.49, 0.013], [0.676, 0.50, 0.012]].forEach(function (gl) {
      K.cyl(rail, gl[2], gl[2], 0.036, M.steelDark, gl[0], RBY - 0.188, gl[1], { seg: 14, part: 'liftRail' });
      K.torus(rail, gl[2] + 0.002, 0.0035, M.brass, gl[0], RBY - 0.206, gl[1], { rx: Math.PI / 2, seg: 16, tub: 6, part: 'liftRail' });
    });
    // black / grey / white cables from the drive box down the column to the lower lift cabinet
    (function () {
      const c1 = [[0.600, RBY - 0.205, 0.500], [0.594, 1.820, 0.512], [0.600, 1.640, 0.548], [0.624, 1.440, 0.560], [0.650, 1.260, 0.552], [0.656, 1.130, 0.520], [0.650, 1.070, 0.480]];
      K.tube(rail, c1, 0.013, M.cableBlack, { segLen: 0.06, radial: 12, part: 'liftRail' });
      const c2 = [[0.640, RBY - 0.205, 0.490], [0.636, 1.800, 0.500], [0.648, 1.600, 0.532], [0.672, 1.420, 0.540], [0.692, 1.240, 0.532], [0.692, 1.130, 0.500], [0.680, 1.070, 0.470]];
      K.tube(rail, c2, 0.010, M.greyPanel, { segLen: 0.06, radial: 10, part: 'liftRail' });
      const c3 = [[0.676, RBY - 0.205, 0.500], [0.676, 1.780, 0.530], [0.690, 1.560, 0.560], [0.710, 1.380, 0.552], [0.722, 1.220, 0.530], [0.715, 1.120, 0.500], [0.700, 1.070, 0.475]];
      K.tube(rail, c3, 0.0075, M.whiteCable, { segLen: 0.06, radial: 8, part: 'liftRail' });
      [[1.800, 0.505], [1.560, 0.545], [1.260, 0.550], [1.120, 0.508]].forEach(function (p) {
        K.pbox(rail, 0.062, 0.012, 0.070, M.whiteCable, p[0] === 1.800 ? 0.636 : 0.664, p[0], p[1], { r: 0.004, b: 0.002, part: 'liftRail' });
      });
    })();

    // lower lift column (v32b: two-step white cabinet — wide lower perforated chassis y 0.06..0.86
    // + narrower upper switch box y 0.86..1.06, rounded corners, dark backing behind the perf sheets)
    const lc = new THREE.Group(); rail.add(lc); lc.name = 'LowerLiftColumn';
    const LCX = 0.605, LCZ = 0.310;
    K.pbox(lc, 0.240, 0.800, 0.420, paint, LCX, 0.460, LCZ, { r: 0.026, b: 0.014, part: 'liftRail' });
    K.pbox(lc, 0.210, 0.200, 0.370, paint, LCX + 0.010, 0.960, LCZ, { r: 0.022, b: 0.012, part: 'liftRail' });
    K.pbox(lc, 0.262, 0.030, 0.442, M.brushSteel, LCX, 0.875, LCZ, { r: 0.010, b: 0.005, part: 'liftRail' });
    K.pbox(lc, 0.232, 0.026, 0.392, M.brushSteel, LCX + 0.010, 1.070, LCZ, { r: 0.010, b: 0.005, part: 'liftRail' });
    if (!lod) {
      [[LCX - 0.100, 1.086, LCZ - 0.165], [LCX + 0.120, 1.086, LCZ - 0.165], [LCX - 0.100, 1.086, LCZ + 0.165], [LCX + 0.120, 1.086, LCZ + 0.165]].forEach(function (p) {
        K.bolt(lc, p[0], p[1], p[2], 0.0060, { axis: 'y', part: 'liftRail' });
      });
    }
    // +X (outer) face : warning labels + wide perforated band + lower perforated panel + vent dashes
    const LCF = LCX + 0.1205, LCFU = LCX + 0.010 + 0.1055;
    function lcPerf(w, h, rx, ry, py, pz, faceX) {
      const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.innerDark);
      back.rotation.y = Math.PI / 2; back.position.set(faceX + 0.0005, py, pz); back.castShadow = false; back.userData.part = 'liftRail'; lc.add(back);
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(w, h), K.perfMat('perfFine', rx, ry, 'perfBump'));
      sheet.rotation.y = Math.PI / 2; sheet.position.set(faceX + 0.0022, py, pz); sheet.userData.part = 'liftRail'; lc.add(sheet);
    }
    lcPerf(0.380, 0.110, 4.8, 1.4, 0.660, LCZ, LCF);
    lcPerf(0.350, 0.300, 4.4, 3.6, 0.300, LCZ, LCF);
    K.b(lc, 0.003, 0.003, 0.392, M.steelDark, LCF + 0.0028, 0.718, LCZ, { cast: false, part: 'liftRail' });
    K.b(lc, 0.003, 0.003, 0.392, M.steelDark, LCF + 0.0028, 0.604, LCZ, { cast: false, part: 'liftRail' });
    if (!lod) {
      ensureSideMats();
      K.decal(lc, K.tex('dangerLabelB'), 0.130, 0.050, LCF + 0.0028, 0.838, LCZ - 0.020, { ry: Math.PI / 2, part: 'liftRail' });
      K.decal(lc, K.tex('warnSmallC'), 0.110, 0.036, LCF + 0.0028, 0.790, LCZ - 0.020, { ry: Math.PI / 2, part: 'liftRail' });
      [[0.820, LCZ - 0.170], [0.820, LCZ + 0.170], [0.140, LCZ - 0.170], [0.140, LCZ + 0.170], [0.500, LCZ - 0.170], [0.500, LCZ + 0.170]].forEach(function (b) {
        K.bolt(lc, LCF + 0.0024, b[0], b[1], 0.0060, { axis: 'x', part: 'liftRail' });
      });
      /* ---- Lam 853-002336-002 REV. B AC Enclosure door on the visible upper switch box ----
         v43: rebuilt from the real reseller photos (tesequip "LAM 853-002336-002 B AC Enclosure"
         + "LAM 2300 KIY03X 853-002336-002 AC Enclosure"): plain cream/beige painted door,
         full-width recessed horizontal seam band at mid height (dark slot + light lower lip),
         silver Lam nameplate "853-002336-002 REV. B AC ENCL 1002685-0212", KIYO3X stencil,
         quarter-turn latch (lower right) + 2 hinge blocks, 2 round side connector ports. ---- */
      const AC = 'acEnclosure';   // v46: AC enclosure door assembly is its own power part (was liftRail)
      const AC2X = LCFU, AC2Z = LCZ;
      if (!M.enclBeige) M.enclBeige = new THREE.MeshStandardMaterial({ color: 0xd5cba6, roughness: 0.56, metalness: 0.06, roughnessMap: K.tex('paintNoise'), bumpMap: K.tex('paintNoise'), bumpScale: 0.0006, envMapIntensity: 0.75 });
      // cream painted door panel, slightly proud of the switch box
      K.pbox(lc, 0.010, 0.184, 0.356, M.enclBeige, AC2X + 0.004, 0.960, AC2Z, { r: 0.016, b: 0.006, part: AC });
      const AC2F = AC2X + 0.0092;     // door outer face
      // full-width recessed horizontal seam band (~mid height): dark slot + lower bright lip
      K.b(lc, 0.003, 0.028, 0.330, M.innerDark, AC2F + 0.0004, 0.972, AC2Z, { cast: false, part: AC });
      K.pbox(lc, 0.004, 0.008, 0.334, M.brushSteel, AC2F + 0.0018, 0.954, AC2Z, { r: 0.002, b: 0.001, part: AC, cast: false });
      // KIYO3X stencil above the seam
      K.decal(lc, K.dynText('KIYO3X', { w: 512, h: 128, bg: '#d5cba6', color: '#4b4e50', size: 92, weight: '800' }),
        0.088, 0.022, AC2F + 0.0008, 1.008, AC2Z, { ry: Math.PI / 2, part: AC });
      // silver Lam nameplate (OCR from ref photo: 853-002336-002 REV. B AC ENCL 1002685-0212)
      K.pbox(lc, 0.004, 0.026, 0.236, M.greyPanel, AC2F + 0.0012, 0.902, AC2Z + 0.042, { r: 0.003, b: 0.001, part: AC, cast: false });
      K.decal(lc, K.dynText('853-002336-002  REV. B   AC ENCL   1002685-0212', { w: 1024, h: 112, bg: '#d9d9d2', color: '#15171a', size: 36, weight: '700' }),
        0.226, 0.0247, AC2F + 0.0038, 0.902, AC2Z + 0.042, { ry: Math.PI / 2, part: AC });
      // two circular connector ports lower-left + quarter-turn latch lower-right
      [-0.124, -0.096].forEach(function (dz) {
        K.cyl(lc, 0.0095, 0.0095, 0.006, M.steelDark, AC2F + 0.002, 0.902, AC2Z + dz, { rz: Math.PI / 2, seg: 16, part: AC });
        K.torus(lc, 0.0099, 0.0022, M.steel, AC2F + 0.0046, 0.902, AC2Z + dz, { ry: Math.PI / 2, seg: 16, tub: 5, part: AC });
      });
      // v46: two connector cables drop from the ports and tuck back into the cabinet under the door
      [-0.124, -0.096].forEach(function (dz, i) {
        const zc = AC2Z + dz;
        K.tube(lc, [[AC2F + 0.006, 0.902, zc], [AC2F + 0.015, 0.898, zc], [AC2F + 0.016, 0.878, zc], [AC2F + 0.008, 0.866, zc + 0.002], [AC2F - 0.008, 0.856, zc + 0.004], [AC2X - 0.004, 0.848, zc + 0.004]], 0.0042, i ? M.greyPanel : M.rubber, { segLen: 0.035, radial: 8, part: AC });
      });
      K.cyl(lc, 0.011, 0.011, 0.010, M.steelDark, AC2F + 0.003, 0.892, AC2Z - 0.146, { rz: Math.PI / 2, seg: 16, part: AC });
      K.b(lc, 0.004, 0.014, 0.004, M.deep, AC2F + 0.0086, 0.892, AC2Z - 0.146, { cast: false, part: AC });
      // hinge blocks on the far (+Z) edge
      [0.902, 1.018].forEach(function (hy) {
        K.pbox(lc, 0.012, 0.030, 0.012, M.steelDark, AC2F - 0.0008, hy, AC2Z + 0.176, { r: 0.004, b: 0.002, part: AC });
      });
      // 4 corner screws on the door
      [[0.884, AC2Z - 0.166], [0.884, AC2Z + 0.166], [1.036, AC2Z - 0.166], [1.036, AC2Z + 0.166]].forEach(function (b) {
        K.bolt(lc, AC2F + 0.0006, b[0], b[1], 0.0052, { axis: 'x', part: AC });
      });
    }
    // +Z (front) face : perforated panel + label + bolts (lower box) + slots (upper box)
    (function () {
      const back = new THREE.Mesh(new THREE.PlaneGeometry(0.170, 0.400), M.innerDark);
      back.position.set(LCX, 0.500, LCZ + 0.2108); back.castShadow = false; back.userData.part = 'liftRail'; lc.add(back);
      const lp = new THREE.Mesh(new THREE.PlaneGeometry(0.170, 0.400), K.perfMat('perfFine', 2.2, 4.8, 'perfBump'));
      lp.position.set(LCX, 0.500, LCZ + 0.2122); lp.userData.part = 'liftRail'; lc.add(lp);
      K.decal(lc, K.tex('warnSmallC'), 0.116, 0.036, LCX, 0.790, LCZ + 0.2114, { part: 'liftRail' });
      if (!lod) {
        [[LCX - 0.095, 0.840], [LCX + 0.095, 0.840], [LCX - 0.095, 0.140], [LCX + 0.095, 0.140]].forEach(function (b) {
          K.bolt(lc, b[0], b[1], LCZ + 0.2128, 0.0060, { part: 'liftRail' });
        });
        for (let i = 0; i < 5; i++) K.b(lc, 0.090, 0.008, 0.003, M.deep, LCX + 0.010, 0.910 + i * 0.022, LCZ + 0.1872, { cast: false, part: 'liftRail' });
      }
    })();

    // v34 (920819): white floor base plate + steel caster pad instead of the brown mount
    K.pbox(lc, 0.300, 0.050, 0.460, paint, LCX, 0.028, LCZ, { r: 0.012, b: 0.006, part: 'liftRail' });
    K.pbox(lc, 0.240, 0.012, 0.400, M.steel, LCX, 0.008, LCZ, { r: 0.006, b: 0.003, part: 'liftRail' });
    /* v32 — the whole lift-rail assembly sits FORWARD (+Z) of the Cb front plane like 920819:
       rail z 0.30..0.72 (white lower column z 0.30..0.72, mast z 0.61..0.68), leaving the
       tower right side (z -0.50..0.10) and the front box side fully exposed behind it. */
    rail.position.z = 0.20;

    /* ---- v30: right lift rail / AC enclosure side detail (920819) ---- */
    buildRightInterlockPcb(rail, lod);
    buildRightAccumulator(rail, lod);
    buildRightCarriage(rail, lod);
    buildRightAcTop(lc, lod);
    buildRightHarness(low, lod);
    buildRightLowerDense(low, lod);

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
      /* v34 — full perimeter white caster base frame (920817/920819): both side rails run the full
         depth and the 4 corner casters sit at the frame corners, clearly visible below the chassis. */
      K.pbox(low, 0.110, 0.050, 0.980, paint, -0.445, 0.095, 0.020, { r: 0.010, b: 0.005, part: 'cb' });
      K.pbox(low, 0.110, 0.050, 0.980, paint, 0.470, 0.095, 0.020, { r: 0.010, b: 0.005, part: 'cb' });
      K.pbox(low, 0.980, 0.050, 0.100, paint, 0.030, 0.095, 0.480, { r: 0.010, b: 0.005, part: 'cb' });
      K.pbox(low, 0.980, 0.050, 0.100, paint, 0.030, 0.095, -0.450, { r: 0.010, b: 0.005, part: 'cb' });
      /* v34 (920817/920819): 흰 모서리 블록 + 수평 조절좌 + 스위블 캐스터(짙은 우레탄 바퀴·포크·액슬) */
      if (!M.urethane) M.urethane = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.88, metalness: 0.05, envMapIntensity: 0.35 });
      function swivelCaster(cx, cz, yaw) {
        const cg = new THREE.Group(); cg.position.set(cx, 0, cz); cg.rotation.y = yaw || 0; low.add(cg);
        K.pbox(cg, 0.108, 0.056, 0.108, paint, 0, 0.092, 0, { r: 0.012, b: 0.005, part: 'cb' });
        // leveling threaded foot (silver stud + steel pad)
        K.cyl(cg, 0.0095, 0.0095, 0.046, M.steel, 0.030, 0.040, -0.030, { seg: 12, part: 'cb' });
        K.cyl(cg, 0.021, 0.023, 0.012, M.steelDark, 0.030, 0.009, -0.030, { seg: 16, part: 'cb' });
        // swivel bearing race + fork bridge + cheeks
        K.cyl(cg, 0.036, 0.038, 0.018, M.steel, 0, 0.061, 0.006, { seg: 20, part: 'cb' });
        K.pbox(cg, 0.062, 0.012, 0.060, M.steel, 0, 0.052, 0.042, { r: 0.004, b: 0.002, part: 'cb' });
        [-0.0235, 0.0235].forEach(function (dx) {
          K.pbox(cg, 0.008, 0.052, 0.048, M.steelDark, dx, 0.046, 0.060, { r: 0.004, b: 0.002, part: 'cb' });
          K.bolt(cg, dx + (dx > 0 ? 0.0045 : -0.0045), 0.046, 0.060, 0.0062, { axis: 'x', part: 'cb', mat: M.steel });
        });
        // axle + dark urethane wheel + hub
        K.cyl(cg, 0.0058, 0.0058, 0.060, M.steel, 0, 0.046, 0.060, { rz: Math.PI / 2, seg: 12, part: 'cb' });
        K.cyl(cg, 0.044, 0.044, 0.028, M.urethane, 0, 0.046, 0.060, { rz: Math.PI / 2, seg: 22, part: 'cb' });
        K.cyl(cg, 0.016, 0.016, 0.032, M.steelDark, 0, 0.046, 0.060, { rz: Math.PI / 2, seg: 16, part: 'cb' });
        if (!lod) K.torus(cg, 0.036, 0.004, M.urethane, 0.0145, 0.046, 0.060, { ry: Math.PI / 2, seg: 22, tub: 6, part: 'cb' });
        // white corner gusset + hex bolts tying the block to the rail
        K.pbox(cg, 0.020, 0.040, 0.090, paint, -0.052 * (cx < 0 ? -1 : 1), 0.112, 0, { r: 0.006, b: 0.003, part: 'cb' });
        if (!lod) {
          hexBolt(cg, 0.030, 0.121, 0.030, 0.0056, 'y', 'cb');
          hexBolt(cg, -0.030, 0.121, 0.030, 0.0056, 'y', 'cb');
          hexBolt(cg, 0.030, 0.121, -0.030, 0.0056, 'y', 'cb');
          hexBolt(cg, -0.030, 0.121, -0.030, 0.0056, 'y', 'cb');
        }
      }
      swivelCaster(-0.445, 0.500, 0.35); swivelCaster(0.470, 0.500, -0.45);
      swivelCaster(-0.445, -0.452, 0.55); swivelCaster(0.470, -0.452, -0.20);
    })();
    /* v34 right-lower structure (920819) : white 2-step perforated chassis / switch box
       standing behind the lift rail (lower perforated cabinet + narrower upper switch box
       with warning label), bolted to the steel frame posts — replaces the flat v31 perf plane. */
    (function () {
      const rb = new THREE.Group(); rb.name = 'RightLowerChassis'; low.add(rb);
      // frame posts + rails behind the boxes
      K.pbox(rb, 0.020, 0.860, 0.030, M.steel, 0.470, 0.480, -0.415, { r: 0.004, b: 0.002, part: 'cb' });
      K.pbox(rb, 0.020, 0.860, 0.030, M.steel, 0.470, 0.480, 0.090, { r: 0.004, b: 0.002, part: 'cb' });
      K.pbox(rb, 0.020, 0.034, 0.530, M.steel, 0.470, 0.640, -0.160, { r: 0.004, b: 0.002, part: 'cb' });
      K.pbox(rb, 0.020, 0.034, 0.530, M.steel, 0.470, 0.080, -0.160, { r: 0.004, b: 0.002, part: 'cb' });
      // lower white perforated cabinet (y 0.10..0.64, z -0.45..0.07, outer face x 0.552)
      K.pbox(rb, 0.080, 0.480, 0.520, paint, 0.512, 0.400, -0.190, { r: 0.012, b: 0.005, part: 'cb' });   // y 0.16..0.64 (base rail visible below)
      // upper narrower switch box (y 0.64..0.89, z -0.40..-0.060, outer face x 0.572)
      K.pbox(rb, 0.100, 0.250, 0.340, paint, 0.522, 0.765, -0.230, { r: 0.012, b: 0.005, part: 'cb' });
      // trim plates between the two steps
      K.pbox(rb, 0.096, 0.016, 0.530, M.brushSteel, 0.512, 0.647, -0.190, { r: 0.004, b: 0.002, part: 'cb' });
      K.pbox(rb, 0.110, 0.016, 0.350, M.brushSteel, 0.522, 0.894, -0.230, { r: 0.004, b: 0.002, part: 'cb' });
      if (lod) return;
      // perforated faces on the +X side (dark backing + white perf sheet) — 2 bands lower, 1 band upper
      function perfX(px, w, h, rx, ry, py, pz) {
        const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.innerDark);
        back.rotation.y = Math.PI / 2; back.position.set(px + 0.0006, py, pz); back.castShadow = false; back.userData.part = 'cb'; rb.add(back);
        const sheet = new THREE.Mesh(new THREE.PlaneGeometry(w, h), whitePerfMat(rx, ry));
        sheet.rotation.y = Math.PI / 2; sheet.position.set(px + 0.0022, py, pz); sheet.userData.part = 'cb'; rb.add(sheet);
      }
      perfX(0.552, 0.420, 0.150, 4.2, 1.6, 0.265, -0.190);
      perfX(0.552, 0.420, 0.140, 4.2, 1.5, 0.465, -0.190);
      perfX(0.572, 0.250, 0.120, 2.6, 1.3, 0.730, -0.230);
      // labels + hex bolts on the lower cabinet
      K.decal(rb, K.tex('dangerLabelB'), 0.110, 0.046, 0.5528, 0.585, -0.330, { ry: Math.PI / 2, part: 'cb' });
      K.decal(rb, K.tex('warnSmallC'), 0.100, 0.034, 0.5528, 0.540, -0.330, { ry: Math.PI / 2, part: 'cb' });
      K.decal(rb, K.tex('labelStrip'), 0.078, 0.020, 0.5528, 0.318, -0.120, { ry: Math.PI / 2, part: 'cb' });
      K.decal(rb, K.tex('whiteNote'), 0.100, 0.058, 0.5728, 0.820, -0.290, { ry: Math.PI / 2, part: 'cb' });
      [[0.200, -0.420], [0.200, 0.040], [0.590, -0.420], [0.590, 0.040], [0.370, -0.420], [0.370, 0.040]].forEach(function (p) {
        hexBolt(rb, 0.5526, p[0], p[1], 0.0056, 'x', 'cb');
      });
      [[0.670, -0.380], [0.670, -0.080], [0.870, -0.380], [0.870, -0.080]].forEach(function (p) {
        hexBolt(rb, 0.5726, p[0], p[1], 0.0052, 'x', 'cb');
      });
      // two quarter-turn latches on the switch box + small stainless pull handle
      [0.735, 0.805].forEach(function (y) {
        K.pbox(rb, 0.016, 0.030, 0.022, M.steelDark, 0.576, y, -0.098, { r: 0.004, b: 0.002, part: 'cb' });
        K.b(rb, 0.004, 0.010, 0.016, M.deep, 0.585, y, -0.098, { cast: false, part: 'cb' });
      });
      K.handle(rb, [0.578, 0.700, -0.330], [0.578, 0.700, -0.250], [1, 0, 0], 0.030, 0.0075, M.steel);
      // side AC / junction box under the cabinet front + cable glands
      K.pbox(rb, 0.050, 0.140, 0.100, M.lightSteel, 0.556, 0.520, 0.020, { r: 0.008, b: 0.003, part: 'cb' });
      K.pbox(rb, 0.052, 0.020, 0.104, M.steelDark, 0.558, 0.585, 0.020, { r: 0.004, b: 0.002, part: 'cb' });
      [-0.030, 0.030].forEach(function (dz) {
        K.cyl(rb, 0.011, 0.011, 0.030, M.steelDark, 0.560, 0.435, 0.020 + dz, { seg: 12, part: 'cb' });
      });
      [[0.600, -0.400], [0.600, -0.070]].forEach(function (p) {
        K.cyl(rb, 0.016, 0.016, 0.040, M.steelDark, 0.545, p[0], p[1], { seg: 14, part: 'cb' });
        K.torus(rb, 0.018, 0.0035, M.brass, 0.545, p[0] - 0.022, p[1], { rx: Math.PI / 2, seg: 16, tub: 6, part: 'cb' });
      });
    })();

    /* ---- v31 slim lower-left perforated enclosure (920817) ----
       3단 아래~바닥까지 이어지는 슬림한 미세 타공 수직 인클로저.
       v30의 뚱뚱한 사각 냉장고형 박스(PW 0.196 · PD 0.452)를 폭 0.150 · 깊이 0.270으로
       대폭 줄이고 전면·왼쪽 옆면만 차지하도록 앞-왼쪽 모서리로 옮겨, 그 뒤와 오른쪽으로
       하부 오픈 프레임·TMP·포라인·배선이 드러나게 한다. */
    const ped = new THREE.Group(); low.add(ped); ped.name = 'LowerLeftPedestal';
    /* v32b (920817 L4): lower perforated vertical enclosure (top y ~0.80) at the front-left
       corner — left (-X) face 3 strips (perf | slot/CB labels | perf), front (+Z) face perf +
       vent dashes; dark backing behind every perf panel for crisp hole contrast; stepped top
       cap with 3 push buttons (green / white / black). */
    /* v34 (920817): 흰 타공 인클로저를 바닥 캐스터 프레임(흰 베이스 레일 상면 y 0.12) 위에
       단단히 올려 세우고, 상단 캡이 3단 전면 박스 밑면(y 0.95)에 맞닿도록 높이를 키웠다. */
    const PH = 0.750, PXB = -0.425, PZB = 0.258, PWB = 0.175, PDB = 0.465;
    const PY0 = 0.120, PYC = PY0 + PH / 2, PYT = PY0 + PH;      // 0.12 .. 0.87 (controls top 0.945)
    K.pbox(ped, PWB, PH, PDB, paint, PXB, PYC, PZB, { r: 0.014, b: 0.007, part: 'cb' });
    K.pbox(ped, PWB + 0.016, 0.022, PDB + 0.016, paint, PXB, PYT + 0.012, PZB, { r: 0.008, b: 0.004, part: 'cb' });
    const PXF = PXB - PWB / 2;        // -0.4925 outer left face
    const PZF = PZB + PDB / 2;        //  0.4905 front face
    const PZR = PZB - PDB / 2;        //  0.0255 rear edge
    function perfPanel(parent, w, h, rx, ry, px, py, pz, rotY) {
      // dark backing + white perforated sheet slightly in front of it (along the outward normal)
      const nx = Math.sin(rotY || 0), nz = Math.cos(rotY || 0);
      const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.innerDark);
      back.position.set(px, py, pz); back.rotation.y = rotY || 0; back.castShadow = false; back.userData.part = 'cb'; parent.add(back);
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(w, h), whitePerfMat(rx, ry));
      sheet.position.set(px + nx * 0.0014, py, pz + nz * 0.0014); sheet.rotation.y = rotY || 0;
      sheet.userData.part = 'cb'; parent.add(sheet);
    }

    /* ---- left (-X) face : 3 vertical strips — perf panel | slot + CB labels | perf panel ---- */
    (function () {
      const SZ = PZB - 0.030;
      const H0 = 0.190, H1 = 0.830, HY = (H0 + H1) / 2, HH = H1 - H0;       // perf band height (v34: up to 0.83)
      perfPanel(ped, 0.150, HH, 1.9, 6.4, PXF - 0.0014, HY, PZB - 0.140, -Math.PI / 2);
      perfPanel(ped, 0.150, HH, 1.9, 6.4, PXF - 0.0014, HY, PZB + 0.140, -Math.PI / 2);
      [H0, H1].forEach(function (y) {
        K.b(ped, 0.003, 0.003, PDB - 0.050, M.steelDark, PXF - 0.0018, y, PZB, { cast: false, part: 'cb' });
      });
      [PZR + 0.020, PZB - 0.060, PZB, PZB + 0.060, PZF - 0.020].forEach(function (z) {
        K.b(ped, 0.003, HH + 0.014, 0.003, M.steelDark, PXF - 0.0018, HY, z, { cast: false, part: 'cb' });
      });
      // vertical slot (centre strip) + rim + ticks + pointer (v34: taller slot 0.52 m)
      K.b(ped, 0.008, 0.520, 0.030, M.deep, PXF - 0.0036, 0.520, SZ, { cast: false, part: 'cb' });
      K.b(ped, 0.006, 0.532, 0.004, M.seam, PXF - 0.0032, 0.520, SZ - 0.019, { cast: false, part: 'cb' });
      K.b(ped, 0.006, 0.532, 0.004, M.seam, PXF - 0.0032, 0.520, SZ + 0.019, { cast: false, part: 'cb' });
      for (let i = 0; i < 16; i++) {
        const ty = 0.275 + i * 0.033;
        K.b(ped, 0.0025, 0.0020, i % 4 === 0 ? 0.014 : 0.008, M.whiteGloss, PXF - 0.0042, ty, SZ - 0.034, { cast: false, part: 'cb' });
        K.b(ped, 0.0025, 0.0020, i % 4 === 0 ? 0.014 : 0.008, M.whiteGloss, PXF - 0.0042, ty, SZ + 0.034, { cast: false, part: 'cb' });
      }
      K.b(ped, 0.006, 0.012, 0.008, M.yellow, PXF - 0.0088, 0.550, SZ, { cast: false, part: 'cb' });
      [0.80, 0.73, 0.66, 0.59, 0.52, 0.45, 0.38, 0.31].forEach(function (y) {
        K.decal(ped, K.tex('labelStrip'), 0.040, 0.012, PXF - 0.0022, y, PZB - 0.046, { ry: -Math.PI / 2, part: 'cb' });
      });
      K.decal(ped, K.tex('dangerLabelB'), 0.150, 0.052, PXF - 0.0022, PYT - 0.036, PZB - 0.020, { ry: -Math.PI / 2, part: 'cb' });
      K.decal(ped, K.tex('warnSmallC'), 0.130, 0.036, PXF - 0.0022, PYT - 0.078, PZB - 0.020, { ry: -Math.PI / 2, part: 'cb' });
      K.decal(ped, K.tex('whiteNote'), 0.070, 0.048, PXF - 0.0022, PYT - 0.040, PZB + 0.130, { ry: -Math.PI / 2, part: 'cb' });
      if (!lod) {
        [[0.150, PZR + 0.040], [0.150, PZF - 0.040], [0.810, PZR + 0.040], [0.810, PZF - 0.040], [0.500, PZR + 0.040], [0.500, PZF - 0.040]].forEach(function (b) {
          hexBolt(ped, PXF - 0.002, b[0], b[1], 0.0056, '-x', 'cb');
        });
      }
    })();

    /* ---- front (+Z) face : micro-perforated panel + vent dashes + small gauge slot ---- */
    (function () {
      perfPanel(ped, 0.116, 0.660, 1.4, 7.6, PXB - 0.014, 0.510, PZF + 0.0014, 0);
      K.b(ped, 0.122, 0.003, 0.003, M.steelDark, PXB - 0.014, 0.836, PZF + 0.0018, { cast: false, part: 'cb' });
      K.b(ped, 0.122, 0.003, 0.003, M.steelDark, PXB - 0.014, 0.175, PZF + 0.0018, { cast: false, part: 'cb' });
      K.b(ped, 0.003, 0.690, 0.003, M.steelDark, PXB - 0.074, 0.510, PZF + 0.0018, { cast: false, part: 'cb' });
      K.b(ped, 0.003, 0.690, 0.003, M.steelDark, PXB + 0.046, 0.510, PZF + 0.0018, { cast: false, part: 'cb' });
      K.b(ped, 0.012, 0.440, 0.008, M.deep, PXB + 0.062, 0.510, PZF + 0.0032, { cast: false, part: 'cb' });
      for (let i = 0; i < 12; i++) {
        K.b(ped, 0.016, 0.004, 0.0025, M.deep, PXB + 0.010, 0.200 + i * 0.048, PZF + 0.0022, { cast: false, part: 'cb' });
      }
      K.decal(ped, K.tex('dangerLabelB'), 0.086, 0.040, PXB - 0.010, PYT - 0.034, PZF + 0.0032, { part: 'cb' });
      if (!lod) {
        [[PXB - 0.068, 0.836], [PXB + 0.068, 0.836], [PXB - 0.068, 0.150], [PXB + 0.068, 0.150], [PXB - 0.068, 0.520], [PXB + 0.068, 0.520]].forEach(function (b) {
          hexBolt(ped, b[0], b[1], PZF + 0.002, 0.0056, 'z', 'cb');
        });
      }
    })();

    /* ---- stepped top control cap with 3 push buttons (green / white / black) + connector bracket ---- */
    K.pbox(ped, 0.120, 0.040, 0.150, paint, PXB - 0.010, PYT + 0.040, PZB - 0.090, { r: 0.010, b: 0.004, part: 'cb' });
    K.cyl(ped, 0.019, 0.019, 0.016, M.gndGreen, PXB - 0.040, PYT + 0.066, PZB - 0.130, { seg: 20, part: 'cb' });
    K.torus(ped, 0.0195, 0.0030, M.steelDark, PXB - 0.040, PYT + 0.074, PZB - 0.130, { rx: Math.PI / 2, seg: 20, tub: 5, part: 'cb' });
    K.cyl(ped, 0.019, 0.019, 0.016, M.whiteCable, PXB - 0.040, PYT + 0.066, PZB - 0.088, { seg: 20, part: 'cb' });
    K.torus(ped, 0.0195, 0.0030, M.steelDark, PXB - 0.040, PYT + 0.074, PZB - 0.088, { rx: Math.PI / 2, seg: 20, tub: 5, part: 'cb' });
    K.cyl(ped, 0.014, 0.014, 0.018, M.black, PXB - 0.040, PYT + 0.067, PZB - 0.048, { seg: 16, part: 'cb' });
    K.cyl(ped, 0.018, 0.018, 0.014, M.teal, PXB - 0.002, PYT + 0.065, PZB - 0.150, { seg: 18, part: 'cb' });
    if (!lod) {
      K.pbox(ped, 0.060, 0.040, 0.050, M.greyPanel, PXB - 0.012, PYT + 0.030, PZB - 0.178, { r: 0.008, b: 0.003, part: 'cb' });
      K.cyl(ped, 0.009, 0.009, 0.020, M.steelDark, PXB - 0.034, PYT + 0.030, PZB - 0.150, { rx: Math.PI / 2, seg: 10, part: 'cb' });
    }
    /* v34 (920817): 흰 인클로저가 바닥 캐스터 프레임에 단단히 맞물린다 — 흰 판금 플린스가 흰 베이스
       레일 위에 얹히고, 앞·뒤 모서리 스틸 브래킷과 볼트로 레일·캐스터 프레임과 체결된다. */
    K.pbox(ped, PWB + 0.022, 0.040, PDB + 0.030, paint, PXB, 0.100, PZB, { r: 0.010, b: 0.004, part: 'cb' });
    if (!lod) {
      [[PXB - 0.078, PZF - 0.030], [PXB + 0.078, PZF - 0.030], [PXB - 0.078, PZR + 0.030], [PXB + 0.078, PZR + 0.030]].forEach(function (c) {
        K.pbox(ped, 0.040, 0.070, 0.040, M.steel, c[0], 0.105, c[1], { r: 0.005, b: 0.002, part: 'cb' });
        hexBolt(ped, c[0], 0.126, c[1], 0.0056, 'y', 'cb');
      });
      hexBolt(ped, PXB - 0.094, 0.105, PZB, 0.0056, '-x', 'cb');
      hexBolt(ped, PXB + 0.094, 0.105, PZB, 0.0056, 'x', 'cb');
    }

    /* ---- v30: left lower rear conduit, heavy cable bundle, connectors, green ground wire (920817) ---- */
    buildLeftLowerExtras(low, lod);

    /* ============================================================
       v41 — TMP FULL-HEIGHT BODY + REAR EXHAUST / ROUGHING VALVE BYPASS + KF10 N2 PURGE
         user: "TMP는 어디감 TMP 하고 뒷단에 이그져스트 러핑밸브 등등 만들어줘야지 인터넷에서 자료 조사 ㄱ"
         (Lam 2300 Kiyo + VAT Series 65.3 (65340-JHUH) TGV + Edwards STP-XA3203CV / iXA3306C maglev TMP +
          back-end exhaust/foreline + pneumatic roughing valve + KF10 N2 purge line)
         · VAT Series 65.3 (65340-JHUH) pendulum TGV (y 0.770 .. 0.910, h 0.140, Ø 0.46 m):
             top ISO-F flange 0.892..0.910 (12-bolt ring on the underside rim, flush to the Cb
             ceiling plate y 0.910), bottom ISO-F flange 0.770..0.786 (bolted to the TMP inlet),
             hard-anodised barrel + offset shaft housing 0.786..0.892, VAT logo / opening
             indicator / socket screws centred y 0.839, +X VAT 65.3 CAD-based stepper actuator ACT (footprint 117×165 mm, top 0.902),
             pneumatic lift cylinder + solenoid + blue air tubes on the front-left
         · Edwards STP-iXA3306C maglev TMP (y 0.365 .. 0.770, h 0.405 m, Ø 0.42 flange / 0.37 body) — v42
             rebuilt from the real photo: smooth brushed stainless cylinder (neck r 0.174, conical shoulder
             0.682..0.725, main cylinder r 0.1855 0.571..0.682, groove, lower ring band r 0.1865 0.536..0.566
             with 2 socket screws, window ring r 0.163 0.502..0.536 with 16 oblong windows, bolted skirt
             r 0.162 0.457..0.502 with HOT SURFACE bracket, connector feedthrough, KF40 port y 0.512, KF10 port
             y 0.470), black base plate 0.435..0.457 only; v47: the TMP controller (red housing 0.344 × 0.070 × 0.338
             with the recessed tmpPanel connector panel) is NOT under the pump — it sits under the GEN cart deck,
             water tees on both sides of the TMP base plate
         · (4A) EXHAUST / FORELINE: KF40 exhaust port (32°, y 0.490) → KF40 bellows → silver elbow →
             MKS terracotta heater-jacket vertical pipe (r 0.053, straps + leads + MKS label) →
             lower elbow → horizontal run (y 0.150) heading to the right rail → foreline isolation
             gate valve (VAT-style, pneumatic) → exhaust manifold tee (SS) → floor drop flange on the
             right white base rail (y 0.120) — Exhaust drop to the sub-fab dry roughing pump
         · (4B) ROUGHING VALVE BYPASS: chamber roughing port flange under the ceiling (x 0.432, z −0.200,
             y 0.894..0.910) → SS spool → MKS heater-jacket bypass pipe (r 0.031, 4 straps + leads) →
             pneumatic ROUGHING VALVE (y 0.208..0.316: machined body, silver air cylinder on the front
             face, yellow OPEN/CLOSE position indicator, solenoid + blue air tubes, 'ROUGHING VLV' decal)
             → stainless run (y 0.162) along the right side → exhaust manifold tee (after the isolation
             gate valve / just before the drop flange)
         · KF10 N2 PURGE: KF10 port fitting on the TMP lower-left flank (y 0.470) → small purge valve
             ('N2 PURGE') → thin SS N2 purge line down to a bulkhead fitting on the front white base rail
         · left flank foreline manometer / Baratron cluster (impulse line tapped at the foreline jacket,
             standoff from the TMP black base plate left flank), v47: 5-strand harness runs from the TMP
             controller under the GEN cart deck out through the right-wall boot, along the rail top and up to
             the ceiling (≤0.908), v31 process line tucked into the TMP body (y ~0.706)
       ============================================================ */
    const core = new THREE.Group(); low.add(core); out.core = core;
    const BX = 0.04, BZ = -0.02, TP = 'turbopump';
    /* v37–v41 materials (hard-anodised VAT body / terracotta jacket / coolant hoses) */
    if (!M.vatBody) M.vatBody = new THREE.MeshStandardMaterial({ color: 0x2f3338, roughness: 0.52, metalness: 0.72, roughnessMap: K.tex('brushed'), envMapIntensity: 0.95 });
    if (!M.vatBlack) M.vatBlack = new THREE.MeshStandardMaterial({ color: 0x1b1e21, roughness: 0.46, metalness: 0.55, roughnessMap: K.tex('brushed'), envMapIntensity: 0.9 });
    if (!M.tmpRed) M.tmpRed = new THREE.MeshStandardMaterial({ color: 0x8d221c, roughness: 0.46, metalness: 0.45, roughnessMap: K.tex('paintNoise'), bumpMap: K.tex('paintNoise'), bumpScale: 0.0012, envMapIntensity: 0.9 });
    if (!M.jacket) M.jacket = new THREE.MeshStandardMaterial({ color: 0xffffff, map: K.tex('heaterJacket'), roughness: 0.86, metalness: 0.02, envMapIntensity: 0.45 });
    if (!M.jacketStrap) M.jacketStrap = new THREE.MeshStandardMaterial({ color: 0x161719, roughness: 0.9, metalness: 0.03, envMapIntensity: 0.3 });
    if (!M.coolBlue) M.coolBlue = new THREE.MeshStandardMaterial({ color: 0x2a6fb8, roughness: 0.45, metalness: 0.08, envMapIntensity: 0.7 });
    if (!M.coolRed) M.coolRed = new THREE.MeshStandardMaterial({ color: 0xb3362b, roughness: 0.45, metalness: 0.08, envMapIntensity: 0.7 });
    if (!M.airBlue) M.airBlue = new THREE.MeshStandardMaterial({ color: 0x2a86c8, roughness: 0.4, metalness: 0.05, envMapIntensity: 0.7 });
    if (!M.tmpSteel) M.tmpSteel = new THREE.MeshStandardMaterial({ color: 0xd8dad6, roughness: 0.28, metalness: 0.86, roughnessMap: K.tex('brushed'), envMapIntensity: 1.3 });

    /* orientation helpers (cylinders default along +Y, tori along +Z) */
    function orientY(mesh, dx, dy, dz) { mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize()); return mesh; }
    function orientZ(mesh, dx, dy, dz) { mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(dx, dy, dz).normalize()); return mesh; }

    /* ---- (1) VAT Series 65.3 (65340-JHUH) pendulum throttle gate valve (TGV) y 0.770 .. 0.910 ---- */
    // v41: Ø 0.46 m flanges (r 0.230), height 0.140. Top face y 0.910 bears flush on the Cb ceiling
    // plate underside (STACK_BOT 0.95 - 0.06/2 = 0.910); bottom flange (0.770..0.786) mates the TMP inlet.
    K.lathe(core, [[0.001, 0.892], [0.214, 0.892], [0.230, 0.896], [0.230, 0.906], [0.222, 0.910], [0.001, 0.910]], 44, M.brushAlu, BX, 0, BZ, { part: TP });
    K.lathe(core, [[0.001, 0.770], [0.222, 0.770], [0.230, 0.773], [0.230, 0.783], [0.220, 0.786], [0.001, 0.786]], 44, M.brushAlu, BX, 0, BZ, { part: TP });
    // hard-anodised valve body (barrel 0.786..0.892 + offset shaft housing toward +X)
    K.lathe(core, [[0.200, 0.786], [0.214, 0.794], [0.214, 0.884], [0.200, 0.892]], 44, M.vatBody, BX, 0, BZ, { part: TP });
    K.pbox(core, 0.140, 0.096, 0.270, M.vatBody, BX + 0.190, 0.839, BZ, { r: 0.022, b: 0.008, part: TP });
    K.pbox(core, 0.128, 0.010, 0.250, M.vatBlack, BX + 0.190, 0.884, BZ, { r: 0.006, b: 0.003, part: TP });
    if (!lod) {
      // top flange bolt ring (12) — hex heads on the underside rim of the top flange (all below y 0.910)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.26;
        hexBolt(core, BX + Math.cos(a) * 0.2225, 0.8945, BZ + Math.sin(a) * 0.2225, 0.0052, '-y', TP);
      }
      // body perimeter socket screws (radial, around the barrel waist y 0.839)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.39;
        const bx = BX + Math.cos(a) * 0.2145, bz = BZ + Math.sin(a) * 0.2145;
        orientY(K.cyl(core, 0.0052, 0.0052, 0.006, M.steelDark, bx, 0.839, bz, { seg: 10, part: TP }), Math.cos(a), 0, Math.sin(a));
      }
      // shaft-housing cover screws (housing top face y 0.889)
      [[-0.050, -0.105], [-0.050, 0.105], [0.050, -0.105], [0.050, 0.105]].forEach(function (p) {
        K.bolt(core, BX + 0.190 + p[0], 0.8895, BZ + p[1], 0.0050, { axis: 'y', part: TP });
      });
    }
    // VAT embossed logo on the front of the barrel (centred y 0.839, no distortion)
    K.decal(core, K.dynText('VAT', { w: 256, h: 128, color: '#82888d', weight: '900', size: 108, dy: 6 }), 0.090, 0.045, BX - 0.042, 0.839, BZ + 0.2146, { part: TP });
    // opening indicator (front-right of the body, tangential bezel + yellow pointer + scale) centred y 0.839
    (function () {
      const ang = 0.48, R = 0.2145;
      const ix = BX + Math.sin(ang) * R, iz = BZ + Math.cos(ang) * R;
      K.pbox(core, 0.040, 0.090, 0.014, M.vatBlack, ix, 0.839, iz, { r: 0.005, b: 0.002, ry: ang, part: TP });
      K.decal(core, K.tex('tgvScale'), 0.032, 0.078, ix + Math.sin(ang) * 0.0075, 0.839, iz + Math.cos(ang) * 0.0075, { ry: ang, part: TP });
      if (!lod) K.bolt(core, ix - Math.cos(ang) * 0.012, 0.886, iz + Math.sin(ang) * 0.012, 0.0038, { axis: 'y', part: TP });
    })();
    // offset stepper actuator housing (ACT, +X beside the TGV): v49 — VAT Series 65.3 (65340-JHUH)
    // real CAD (1280174A.stp) ACT: elongated diamond/kite drive housing 110 x 160.5 mm + stacked
    // integrated controller 107 x 140 mm (z 94.5 mm) + top service nub. Footprint 1:1 CAD mm,
    // vertical stack 132 mm (0.878 scale) so top stays at 0.902 <= 0.905 ceiling.
    (function () {
      const ACX = BX + 0.322, ACZ = BZ;   // x 0.3035..0.4205, drive z -0.1025..0.0625, controller z -0.1025..0.0436 (clear of roughing bypass at z=-0.170)
      const SC = 0.001;
      const YD = 0.8058, YT = 0.8102, YC = 0.8906, YT2 = 0.8932, YTOP = 0.9020;
      // VAT 65340-JHUH CAD footprint hulls mapped to Kiyo (u = lateral +X, v = longitudinal +Z), mm
      const DRIVE_PTS = [[21.1,-82.5],[-41.3,-69.3],[-47.4,-64.4],[-55.3,-52.5],[-58.5,-42.7],[-47.1,9.5],[4.2,78.5],[11.5,82.5],[33.3,78.2],[38.6,73.6],[58.5,-13.0],[47.7,-65.3],[42.9,-71.4],[31.0,-79.3]];
      const CTRL_PTS = [[-43.5,-67.9],[-55.3,-52.5],[-58.5,-42.7],[-49.7,2.1],[-45.1,12.8],[0.7,61.8],[6.5,63.0],[34.1,56.7],[38.8,51.0],[58.5,-13.0],[49.5,-60.3],[46.4,-67.5],[31.0,-79.3],[21.1,-82.5],[-36.3,-71.0]];
      function prism(pts, h, mat, yc, o) {
        o = o || {};
        const sh = o.shrink != null ? o.shrink : 0.97;
        const sc = SC * sh;
        const geo = K.plate(K.shapeFromPts(pts.map(function (p) { return [p[0] * sc, p[1] * sc]; })), h, { b: o.b != null ? o.b : 0.003, seg: 2, curveSeg: 2 });
        geo.rotateX(Math.PI / 2);
        geo.computeVertexNormals();
        return K.mesh(geo, mat, ACX, yc, ACZ, { part: TP, parent: core });
      }
      function at(u, v) { return [ACX + u * SC, ACZ + v * SC]; }
      // 1062232 drive housing (0.770 .. 0.8058) + 1062241 top mounting plate (0.8058 .. 0.8102)
      prism(DRIVE_PTS, YD - 0.7700, M.vatBlack, (0.7700 + YD) / 2, { shrink: 0.97, b: 0.004 });
      prism(CTRL_PTS, YT - YD, M.vatBody, (YD + YT) / 2, { shrink: 0.96, b: 0.0015 });
      // 1062214 controller housing (0.8102 .. 0.8906) + 1062830/915758 top cover (0.8906 .. 0.8932)
      prism(CTRL_PTS, YC - YT, M.vatBlack, (YT + YC) / 2, { shrink: 0.97, b: 0.0025 });
      prism(CTRL_PTS, YT2 - YC, M.vatBody, (YC + YT2) / 2, { shrink: 0.975, b: 0.0005 });
      // joining collar to the TGV offset shaft housing (+X face at x = BX + 0.260 = 0.300)
      K.pbox(core, 0.022, 0.060, 0.044, M.vatBody, ACX - 0.064, 0.834, ACZ - 0.035, { r: 0.006, b: 0.003, part: TP });
      // 904475 drive front head (42 x 31 x 29 mm), same position as CAD: in front of the controller nose
      K.pbox(core, 0.042, 0.029, 0.031, M.vatBody, ACX + 0.0189, 0.8203, ACZ + 0.067, { r: 0.009, b: 0.0035, part: TP });
      // top service / vent nub (CAD 915542 + N-6053/N-6171/507510 stack): top = 0.902
      const NP = at(-45.0, -36.4);
      K.pbox(core, 0.018, 0.0022, 0.018, M.steelDark, NP[0], YT2 + 0.0011, NP[1], { r: 0.004, b: 0.001, part: TP });
      K.cyl(core, 0.0075, 0.0075, 0.0066, M.vatBlack, NP[0], YT2 + 0.0022 + 0.0033, NP[1], { seg: 16, part: TP });
      if (!lod) {
        // top cover socket screws (4) + top labels
        [[-32, -46], [30, -46], [-27, 20], [27, 20]].forEach(function (p) {
          const q = at(p[0], p[1]);
          K.bolt(core, q[0], YT2 + 0.0004, q[1], 0.0038, { axis: 'y', part: TP });
        });
        const pAct = at(0, -40), pVat = at(0, 22);
        K.decal(core, K.dynText('ACT', { w: 256, h: 128, bg: '#1b1e21', color: '#f1d24a', weight: '900', size: 92 }), 0.050, 0.025, pAct[0], YT2 + 0.0008, pAct[1], { rx: -Math.PI / 2, part: TP });
        K.decal(core, K.dynText('VAT', { w: 256, h: 128, bg: '#24282d', color: '#c9d0d6', weight: '900', size: 100 }), 0.046, 0.023, pVat[0], YT2 + 0.0008, pVat[1], { rx: -Math.PI / 2, part: TP });
      }
      // controller outer +X flank (CAD hull edge J->I): tangent / outward normal and face helpers
      const CF = { u: 48.65, v: 19.0, tx: -0.29419079, tz: 0.95574671, nx: 0.95574671, nz: 0.29419079 };
      const DF = { u: 48.55, v: 30.3, tx: -0.22395529, tz: 0.97459942, nx: 0.97459942, nz: 0.22395529 };
      function faceW(F, t, off) { return [ACX + F.u * SC + F.tx * t + F.nx * off, ACZ + F.v * SC + F.tz * t + F.nz * off]; }
      const RY_BOX_C = -Math.atan2(CF.nz, CF.nx), RY_DEC_C = Math.atan2(CF.nx, CF.nz);
      function cbox(t, y, w, h, d, mat, off) {
        const q = faceW(CF, t, off);
        return K.pbox(core, w, h, d, mat, q[0], y, q[1], { r: Math.min(0.003, w * 0.3), b: Math.min(0.001, w * 0.15), ry: RY_BOX_C, part: TP });
      }
      // integrated pressure controller I/O panel: POWER/DIO D-Sub15 + SENSOR D-Sub15 + SERVICE USB-B
      cbox(0.012, 0.876, 0.010, 0.014, 0.040, M.steelDark, 0.0035); cbox(0.012, 0.876, 0.003, 0.0075, 0.031, M.deep, 0.0083);
      cbox(0.012, 0.846, 0.010, 0.014, 0.040, M.steelDark, 0.0035); cbox(0.012, 0.846, 0.003, 0.0075, 0.031, M.deep, 0.0083);
      cbox(-0.020, 0.877, 0.008, 0.012, 0.020, M.steelDark, 0.0030); cbox(-0.020, 0.877, 0.0025, 0.0065, 0.013, M.deep, 0.0068);
      const dv = faceW(CF, -0.015, 0.0020);
      K.decal(core, K.tex('vatTag'), 0.035, 0.016, dv[0], 0.826, dv[1], { ry: RY_DEC_C, part: TP });
      // drive outer +X flank: cable gland + armoured ACT control cable (existing route) + 2 socket screws
      const gp0 = faceW(DF, -0.040, 0.008), gp1 = faceW(DF, -0.040, 0.022), gs = faceW(DF, -0.040, 0.029);
      orientY(K.cyl(core, 0.0125, 0.0125, 0.026, M.steelDark, gp0[0], 0.790, gp0[1], { seg: 14, part: TP }), DF.nx, 0, DF.nz);
      orientY(K.cyl(core, 0.0155, 0.0155, 0.012, M.brass, gp1[0], 0.790, gp1[1], { seg: 14, part: TP }), DF.nx, 0, DF.nz);
      [[0.000, 0.792], [0.024, 0.792]].forEach(function (p) {
        const q = faceW(DF, p[0], 0.003);
        orientY(K.cyl(core, 0.0038, 0.0038, 0.006, M.steelDark, q[0], p[1], q[1], { seg: 10, part: TP }), DF.nx, 0, DF.nz);
      });
      K.tube(core, [[gs[0], 0.790, gs[1]], [0.444, 0.752, -0.038], [0.380, 0.706, -0.050], [0.310, 0.648, -0.058], [0.266, 0.594, -0.058], [0.248, 0.500, -0.050], [0.250, 0.400, -0.030], [0.256, 0.300, 0.000], [0.262, 0.250, 0.080], [0.264, 0.185, 0.210], [0.266, 0.145, 0.340], [0.268, 0.127, 0.455], [0.220, 0.126, 0.490], [0.140, 0.126, 0.492], [0.080, 0.128, 0.520], [0.055, 0.155, 0.560], [0.032, 0.186, 0.584]], 0.0060, M.rubber, { segLen: 0.05, radial: 10, part: TP });
    })();
    // pneumatic lift actuator + solenoid block + blue air tubes on the front-left (y ~0.77..0.90)
    (function () {
      const px = BX - 0.172, py = 0.824, pz = BZ + 0.108;
      K.cyl(core, 0.021, 0.021, 0.082, M.tmpSteel, px, py, pz, { seg: 18, part: TP });
      K.cyl(core, 0.025, 0.025, 0.012, M.vatBlack, px, py + 0.047, pz, { seg: 18, part: TP });
      K.cyl(core, 0.025, 0.025, 0.012, M.vatBlack, px, py - 0.047, pz, { seg: 18, part: TP });
      [-1, 1].forEach(function (s) { K.cyl(core, 0.004, 0.004, 0.096, M.steel, px + s * 0.027, py, pz, { seg: 8, part: TP }); });
      K.pbox(core, 0.030, 0.040, 0.024, M.vatBody, px, py, pz - 0.020, { r: 0.005, b: 0.002, part: TP });
      // solenoid manifold block below-left + two blue push-in tubes
      const sx = BX - 0.232, sy = 0.812, sz = BZ + 0.064;
      K.pbox(core, 0.058, 0.084, 0.052, M.vatBlack, sx, sy, sz, { r: 0.008, b: 0.003, part: TP });
      K.cyl(core, 0.013, 0.013, 0.034, M.airBlue, sx - 0.012, sy + 0.057, sz, { seg: 14, part: TP });
      K.cyl(core, 0.013, 0.013, 0.034, M.airBlue, sx + 0.016, sy + 0.056, sz, { seg: 14, part: TP });
      K.tube(core, [[sx + 0.016, sy + 0.074, sz], [sx + 0.024, 0.892, sz + 0.014], [px + 0.020, py + 0.050, pz - 0.002], [px + 0.014, py + 0.048, pz + 0.006]], 0.0052, M.airBlue, { segLen: 0.04, radial: 8, part: TP });
      K.tube(core, [[sx - 0.012, sy + 0.074, sz], [sx - 0.018, 0.892, sz + 0.016], [px - 0.020, py + 0.054, pz - 0.004], [px - 0.014, py + 0.048, pz + 0.004]], 0.0052, M.airBlue, { segLen: 0.04, radial: 8, part: TP });
      // v47: CDA supply tube from the manifold straight up the left flank to the ceiling frame (y 0.905)
      K.tube(core, [[sx - 0.024, sy + 0.010, sz + 0.010], [sx - 0.040, 0.842, sz + 0.014], [-0.246, 0.868, 0.066], [-0.256, 0.892, 0.082], [-0.260, 0.905, 0.090]], 0.0052, M.airBlue, { segLen: 0.05, radial: 8, part: TP });
      if (!lod) {
        K.bolt(core, sx - 0.022, sy + 0.027, sz + 0.0265, 0.0042, { part: TP });
        K.bolt(core, sx + 0.022, sy + 0.027, sz + 0.0265, 0.0042, { part: TP });
        K.decal(core, K.tex('labelStrip'), 0.034, 0.010, sx, sy - 0.020, sz + 0.0265, { part: TP });
      }
    })();

    /* ---- (2) Edwards STP-iXA3306C maglev turbomolecular pump  y 0.365 .. 0.770 ----
       v42: rebuilt from the real Edwards STP-iXA3306C photo (PROVAC sales, v37 research
       edwards_stp_ixa3306c_provac.jpg). The invented maroon double clamp band and the
       7 accordion cooling fins of v37–v41 are GONE. Real exterior = one smooth brushed-
       stainless cylinder:
         inlet ISO-F flange Ø 0.42 (0.752..0.770)
         neck r 0.174 (0.725..0.752) → shallow conical shoulder r 0.1855→0.174 (0.682..0.725)
         main cylinder r 0.1855 (0.571..0.682) + dark circumferential groove (0.564..0.573)
         lower ring band r 0.1865 (0.536..0.566) with two socket cap screws on the right flank
         window ring r 0.163 (0.502..0.536) with 16 oblong recessed windows around
         lower skirt r 0.162 (0.457..0.502): 4-bolt HOT SURFACE label bracket front centre,
           round connector feedthrough left-front (−42°), KF40 exhaust port right (32°, y 0.512),
           KF10 N2 purge port left (y 0.470), bolt rows top/bottom
         black anodised base plate (0.435..0.457) + red integrated controller (0.365..0.435)
           with recessed black connector panel (v42 tmpPanel texture) + water fittings both sides
    */
    if (!M.tmpBrushed) M.tmpBrushed = new THREE.MeshStandardMaterial({ color: 0xeceeee, roughness: 0.22, metalness: 0.95, roughnessMap: K.tex('brushed'), envMapIntensity: 1.8 });

    // inlet ISO-F flange Ø 0.42, y 0.752..0.770 — bolted to the TGV bottom flange (0.770..0.786)
    K.lathe(core, [[0.001, 0.752], [0.202, 0.752], [0.210, 0.755], [0.210, 0.766], [0.202, 0.770], [0.001, 0.770]], 48, M.tmpSteel, BX, 0, BZ, { part: TP });
    if (!lod) {
      // flange pair bolts: hex heads on the TGV bottom flange top (0.786), nuts below the TMP inlet flange (0.752)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.10;
        hexBolt(core, BX + Math.cos(a) * 0.204, 0.7875, BZ + Math.sin(a) * 0.204, 0.0052, 'y', TP);
        K.bolt(core, BX + Math.cos(a) * 0.204, 0.7508, BZ + Math.sin(a) * 0.204, 0.0062, { axis: 'y', part: TP, mat: M.steelDark });
      }
    }
    // neck r 0.174 (0.725..0.752) + shallow conical shoulder up to the main cylinder (0.682..0.725)
    K.lathe(core, [[0.1855, 0.682], [0.1852, 0.686], [0.1838, 0.696], [0.1802, 0.709], [0.1764, 0.721], [0.1745, 0.725], [0.1745, 0.750], [0.1762, 0.752]], 48, M.tmpBrushed, BX, 0, BZ, { part: TP });
    // dark circumferential groove between the main cylinder and the lower ring band
    K.lathe(core, [[0.1790, 0.5640], [0.1790, 0.5730]], 48, M.deep, BX, 0, BZ, { part: TP });
    // main cylinder body r 0.1855 (0.571..0.682) — smooth brushed stainless steel, no bands, no fins
    K.lathe(core, [[0.1828, 0.571], [0.1855, 0.5735], [0.1855, 0.6800], [0.1855, 0.682]], 48, M.tmpBrushed, BX, 0, BZ, { part: TP });
    // lower ring band r 0.1865 (0.536..0.566), slightly proud of the cylinder
    K.lathe(core, [[0.1835, 0.536], [0.1865, 0.5385], [0.1865, 0.5635], [0.1845, 0.566]], 48, M.tmpBrushed, BX, 0, BZ, { part: TP });
    // window ring r 0.163 (0.502..0.536) : step down from the lower ring band
    K.lathe(core, [[0.1605, 0.502], [0.1630, 0.5045], [0.1630, 0.5335], [0.1610, 0.536]], 48, M.tmpBrushed, BX, 0, BZ, { part: TP });
    // lower skirt r 0.162 (0.457..0.502) : motor / sensor housing under the window ring
    K.lathe(core, [[0.1590, 0.457], [0.1620, 0.4595], [0.1620, 0.4995], [0.1600, 0.502]], 48, M.tmpBrushed, BX, 0, BZ, { part: TP });

    /* radial fastener helpers (azimuth measured from +Z toward +X) */
    function tpRad(a) { return { sx: Math.sin(a), sz: Math.cos(a) }; }
    function tpBolt(a, y, R, s, mat) {
      const px = BX + Math.sin(a) * (R + s * 0.25), pz = BZ + Math.cos(a) * (R + s * 0.25);
      orientY(K.cyl(core, s, s * 1.04, s * 0.92, mat || M.steel, px, y, pz, { seg: 6, part: TP }), Math.sin(a), 0, Math.cos(a));
    }
    if (!lod) {
      // 16 oblong recessed windows around the window ring (y 0.519), like the real machined pockets
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + Math.PI / 16;
        const px = BX + Math.sin(a) * 0.1630, pz = BZ + Math.cos(a) * 0.1630;
        K.pbox(core, 0.032, 0.0105, 0.004, M.deep, px, 0.5185, pz, { r: 0.0042, b: 0.0014, ry: a, part: TP });
        // bright machined lip above each pocket
        K.pbox(core, 0.036, 0.0022, 0.005, M.tmpBrushed, px - Math.sin(a) * 0.0008, 0.5268, pz - Math.cos(a) * 0.0008, { r: 0.001, b: 0.0007, ry: a, part: TP });
      }
      // two socket cap screws on the right flank of the lower ring band (photo)
      [58, 80].forEach(function (d) {
        const a = d * Math.PI / 180, R = 0.1865;
        const px = BX + Math.sin(a) * R, pz = BZ + Math.cos(a) * R;
        K.pbox(core, 0.015, 0.024, 0.006, M.tmpBrushed, px + Math.sin(a) * 0.0012, 0.5510, pz + Math.cos(a) * 0.0012, { r: 0.0028, b: 0.0014, ry: a, part: TP });
        orientY(K.cyl(core, 0.0050, 0.0050, 0.005, M.steelDark, px + Math.sin(a) * 0.0042, 0.5510, pz + Math.cos(a) * 0.0042, { seg: 10, part: TP }), Math.sin(a), 0, Math.cos(a));
      });
      // tiny set screw on the left-front of the lower band
      tpBolt(-56 * Math.PI / 180, 0.5505, 0.1865, 0.0042, M.steelDark);
      // bolt rows around the lower skirt (top y 0.4965, bottom y 0.4620) — skip bracket / ports
      [24, 58, 92, 128, 163, -22, -96, -132, -165].forEach(function (d) { tpBolt(d * Math.PI / 180, 0.4965, 0.1620, 0.0050); });
      [14, 44, 74, 104, 134, 164, -14, -44, -96, -134, -164].forEach(function (d) { tpBolt(d * Math.PI / 180, 0.4620, 0.1620, 0.0050); });
    }

    // ROTATION arrow sticker at the bottom front centre of the main cylinder (photo y ≈ 0.580)
    K.decal(core, K.dynText('\u25C0 ROTATION \u25B6', { w: 512, h: 128, bg: '#f2f2ee', color: '#111316', size: 58, weight: '900' }), 0.048, 0.012, BX, 0.5805, BZ + 0.1859, { part: TP });
    // small EDWARDS STP-iXA3306C nameplate on the left-front flank of the main cylinder
    (function () {
      const a = -58 * Math.PI / 180, R = 0.1858;
      K.decal(core, K.tex('tmpNameplate'), 0.086, 0.0403, BX + Math.sin(a) * R, 0.624, BZ + Math.cos(a) * R, { ry: a, part: TP });
    })();

    /* ---- HOT SURFACE warning-label bracket, bolted at the front centre of the lower skirt (photo) ---- */
    (function () {
      const by = 0.4915, bz = BZ + 0.1652;
      K.pbox(core, 0.166, 0.046, 0.005, M.tmpBrushed, BX, by, bz, { r: 0.006, b: 0.002, part: TP });
      K.decal(core, K.tex('tmpHotLabel'), 0.150, 0.0375, BX, by, bz + 0.0031, { part: TP });
      if (!lod) {
        [[-0.074, 0.5095], [0.074, 0.5095], [-0.074, 0.4735], [0.074, 0.4735]].forEach(function (p) {
          K.cyl(core, 0.0058, 0.0058, 0.0022, M.steel, BX + p[0], p[1], bz + 0.0026, { rx: Math.PI / 2, seg: 12, part: TP });
          K.cyl(core, 0.0040, 0.0040, 0.0034, M.steelDark, BX + p[0], p[1], bz + 0.0038, { rx: Math.PI / 2, seg: 10, part: TP });
        });
      }
    })();

    /* ---- round connector feedthrough bracket, left-front of the skirt (−42°) ---- */
    (function () {
      const a = -42 * Math.PI / 180, R = 0.1632, dx = Math.sin(a), dz = Math.cos(a);
      const px = BX + dx * R, pz = BZ + dz * R;
      K.pbox(core, 0.052, 0.040, 0.006, M.tmpSteel, px, 0.499, pz, { r: 0.005, b: 0.002, ry: a, part: TP });
      orientY(K.cyl(core, 0.0125, 0.0125, 0.014, M.steelDark, px + dx * 0.007, 0.4985, pz + dz * 0.007, { seg: 18, part: TP }), dx, 0, dz);
      orientY(K.cyl(core, 0.0085, 0.0085, 0.006, M.deep, px + dx * 0.0125, 0.4985, pz + dz * 0.0125, { seg: 16, part: TP }), dx, 0, dz);
      if (!lod) {
        [-0.019, 0.019].forEach(function (o) {
          const ox = Math.cos(a) * o, oz = -Math.sin(a) * o;
          orientY(K.cyl(core, 0.0040, 0.0040, 0.004, M.steelDark, px + ox + dx * 0.004, 0.499, pz + oz + dz * 0.004, { seg: 8, part: TP }), dx, 0, dz);
        });
      }
    })();

    /* ---- KF40 exhaust / backing port on the REAR flank (150°, y 0.512, rear = -Z) — real KF40 Ø 55 mm flange ---- */
    (function () {
      const ang = 150 * Math.PI / 180, dx = Math.sin(ang), dz = Math.cos(ang), py = 0.512;
      // boss + stub tube from the window ring (r 0.163) out to r 0.198
      orientY(K.cyl(core, 0.030, 0.030, 0.022, M.tmpBrushed, BX + dx * 0.170, py, BZ + dz * 0.170, { seg: 22, part: TP }), dx, 0, dz);
      orientY(K.cyl(core, 0.0235, 0.0235, 0.038, M.tmpBrushed, BX + dx * 0.188, py, BZ + dz * 0.188, { seg: 22, part: TP }), dx, 0, dz);
      // KF40 flange Ø 55 (r 0.028) + bore + KF clamp ring at the outer face (r ≈ 0.210)
      orientY(K.cyl(core, 0.0290, 0.0290, 0.007, M.tmpSteel, BX + dx * 0.2075, py, BZ + dz * 0.2075, { seg: 24, part: TP }), dx, 0, dz);
      orientY(K.cyl(core, 0.0200, 0.0200, 0.008, M.deep, BX + dx * 0.2105, py, BZ + dz * 0.2105, { seg: 20, part: TP }), dx, 0, dz);
      orientZ(K.torus(core, 0.0285, 0.0042, M.steel, BX + dx * 0.2125, py, BZ + dz * 0.2125, { seg: 22, tub: 8, part: TP }), dx, 0, dz);
      if (!lod) {
        // KF wing-nut clamp lug on top of the clamp ring
        K.pbox(core, 0.020, 0.018, 0.024, M.steelDark, BX + dx * 0.2125 + Math.cos(ang) * 0.034, py + 0.026, BZ + dz * 0.2125 - Math.sin(ang) * 0.034, { r: 0.004, b: 0.002, ry: ang, part: TP });
      }
    })();

    // (3) KF10 N2 PURGE port on the TMP lower-left flank (y 0.470) + small purge valve + thin SS N2 purge line
    (function () {
      const py = 0.470, dx = -0.940, dz = 0.342;    // left flank, slightly toward the front (azimuth −70°)
      orientY(K.cyl(core, 0.021, 0.021, 0.016, M.tmpSteel, BX + dx * 0.166, py, BZ + dz * 0.166, { seg: 18, part: TP }), dx, 0, dz);
      orientY(K.cyl(core, 0.014, 0.014, 0.030, M.steel, BX + dx * 0.181, py, BZ + dz * 0.181, { seg: 14, part: TP }), dx, 0, dz);
      orientZ(K.torus(core, 0.021, 0.0055, M.steelDark, BX + dx * 0.192, py, BZ + dz * 0.192, { seg: 18, tub: 8, part: TP }), dx, 0, dz);
      if (!lod) K.pbox(core, 0.016, 0.016, 0.022, M.steelDark, BX + dx * 0.192 + 0.020, py + 0.020, BZ + dz * 0.192, { r: 0.003, b: 0.0015, ry: 0.35, part: TP });
      // thin stainless N2 purge line: port → small purge valve on the lower-left flank → front white base rail bulkhead
      const P0 = [BX + dx * 0.196, py, BZ + dz * 0.196];
      const vx = -0.240, vy = 0.395, vz = 0.075;
      K.tube(core, [P0, [P0[0] - 0.026, 0.456, P0[2] + 0.010], [vx + 0.010, 0.440, vz + 0.004], [vx, 0.420, vz]], 0.0062, M.tmpSteel, { segLen: 0.03, radial: 10, part: 'forelineValves' });
      // small purge valve (miniature solenoid valve block) + coil + manual knob + N2 PURGE label
      K.pbox(core, 0.050, 0.062, 0.044, M.aluDark, vx, vy, vz, { r: 0.007, b: 0.003, part: 'forelineValves' });
      K.cyl(core, 0.016, 0.016, 0.040, M.vatBlack, vx, vy + 0.050, vz, { seg: 16, part: 'forelineValves' });
      K.cyl(core, 0.010, 0.010, 0.012, M.airBlue, vx, vy + 0.074, vz, { seg: 12, part: 'forelineValves' });
      K.cyl(core, 0.014, 0.014, 0.016, M.brass, vx - 0.032, vy + 0.014, vz, { rz: Math.PI / 2, seg: 12, part: 'forelineValves' });
      K.cyl(core, 0.008, 0.008, 0.018, M.tmpSteel, vx + 0.032, vy + 0.014, vz, { rz: Math.PI / 2, seg: 12, part: 'forelineValves' });
      if (!lod) {
        K.bolt(core, vx - 0.016, vy - 0.020, vz + 0.0225, 0.0036, { part: 'forelineValves' });
        K.bolt(core, vx + 0.016, vy - 0.020, vz + 0.0225, 0.0036, { part: 'forelineValves' });
        K.decal(core, K.dynText('N2 PURGE', { w: 384, h: 96, bg: '#20242a', color: '#e8ecef', size: 56, weight: '800' }), 0.044, 0.011, vx, vy + 0.012, vz + 0.0225, { part: 'forelineValves' });
        K.decal(core, K.dynText('KF10', { w: 256, h: 96, bg: '#d8dcdd', color: '#1a1c1e', size: 60, weight: '800' }), 0.030, 0.011, P0[0] - 0.012, 0.444, P0[2] + 0.020, { part: 'forelineValves' });
      }
      // N2 supply line: purge valve bottom → down → along the floor (y 0.136) → bulkhead on the front white rail (z 0.455)
      K.tube(core, [[vx, vy - 0.032, vz], [vx - 0.002, 0.320, vz + 0.004], [vx - 0.004, 0.230, vz + 0.008], [vx - 0.002, 0.160, vz + 0.012], [vx, 0.138, vz + 0.045], [vx, 0.136, 0.230], [vx, 0.136, 0.330], [vx, 0.136, 0.420], [vx, 0.142, 0.452]], 0.0062, M.tmpSteel, { segLen: 0.05, radial: 10, part: TP });
      K.cyl(core, 0.014, 0.014, 0.016, M.brass, vx, 0.128, 0.455, { seg: 16, part: TP });
      K.cyl(core, 0.010, 0.010, 0.020, M.steel, vx, 0.144, 0.455, { seg: 14, part: TP });
      if (!lod) {
        [[vx - 0.002, 0.260, vz + 0.007], [vx, 0.136, 0.290], [vx, 0.136, 0.380]].forEach(function (p) {
          K.pbox(core, 0.020, 0.010, 0.024, M.steelDark, p[0], p[1], p[2], { r: 0.003, b: 0.0015, part: TP });
        });
      }
    })();

    /* ---- v47: black anodised base plate (0.435..0.457) ONLY under the TMP.
       The red TMP controller (0.344 × 0.070 × 0.338 + tmpPanel connector panel) is relocated
       under the GEN cart deck — see the 'TMP controller under GEN cart' block in the GEN section. ---- */
    K.pbox(core, 0.360, 0.022, 0.352, M.vatBlack, BX, 0.446, BZ, { r: 0.020, b: 0.007, part: TP });

    // water cooling: stainless tee blocks on BOTH sides of the black base (photo), left block carries the
    // blue/red coolant hoses rising along the left flank to the ceiling (y 0.902)
    (function () {
      const mx = BX - 0.196, my = 0.446, mz = BZ + 0.030;
      K.pbox(core, 0.056, 0.030, 0.070, M.steel, mx, my, mz, { r: 0.006, b: 0.0025, part: TP });
      // two Swagelok-style elbow fittings on its left face (blue OUT top, red IN bottom) + hoses rising along the left flank
      [[M.coolBlue, +0.016, [[mx - 0.034, my, mz + 0.016], [mx - 0.070, my + 0.008, mz + 0.020], [-0.250, 0.510, 0.082], [-0.276, 0.600, 0.094], [-0.288, 0.720, 0.102], [-0.292, 0.820, 0.110], [-0.290, 0.885, 0.114], [-0.288, 0.902, 0.116]]],
       [M.coolRed, -0.016, [[mx - 0.034, my, mz - 0.016], [mx - 0.070, my - 0.008, mz - 0.020], [-0.246, 0.510, 0.046], [-0.272, 0.600, 0.058], [-0.284, 0.720, 0.066], [-0.288, 0.820, 0.074], [-0.286, 0.885, 0.078], [-0.284, 0.902, 0.080]]]].forEach(function (h) {
        K.cyl(core, 0.013, 0.013, 0.028, M.steel, mx - 0.040, my, mz + h[1], { rz: Math.PI / 2, seg: 14, part: TP });
        K.cyl(core, 0.0155, 0.0155, 0.012, M.brass, mx - 0.056, my, mz + h[1], { rz: Math.PI / 2, seg: 14, part: TP });
        K.tube(core, h[2], 0.0085, h[0], { segLen: 0.05, radial: 10, part: TP });
      });
      if (!lod) {
        K.decal(core, K.dynText('H2O OUT / IN', { w: 512, h: 96, bg: '#d8dcdd', color: '#1a1c1e', size: 52, weight: '800' }), 0.058, 0.012, mx, my + 0.0158, mz, { rx: -Math.PI / 2, part: TP });
        // right-side stainless tee + hex fittings (photo right of the black base)
        const rx = BX + 0.196;
        K.pbox(core, 0.052, 0.030, 0.048, M.steel, rx, my, mz, { r: 0.006, b: 0.0025, part: TP });
        [0.011, -0.013].forEach(function (o) {
          K.cyl(core, 0.0115, 0.0115, 0.034, M.steel, rx + 0.046, my, mz + o, { rz: Math.PI / 2, seg: 6, part: TP });
          K.cyl(core, 0.0085, 0.0085, 0.020, M.brass, rx + 0.070, my, mz + o, { rz: Math.PI / 2, seg: 14, part: TP });
        });
      }
    })();

    /* ---- (4) EXHAUST FORELINE (4A) + ROUGHING VALVE BYPASS LINE (4B) ----
       v45: the foreline now exits the TMP REAR (-Z) backing port (150°), runs down behind the TMP
       through the MKS heater-jacket pipe and a horizontal run, passes the foreline isolation gate
       valve and the EXHAUST manifold tee, and drops out on the REAR white base rail (z -0.450). */
    (function () {
      // horizontal foreline run behind the TMP from the lower jacket elbow toward the rear white base rail:
      //   P0 (0.145, -0.292) → foreline isolation gate valve → exhaust manifold tee TEE (0.360, -0.448)
      const P0x = 0.145, P0z = -0.292, HY = 0.150;
      const TEE = { x: 0.360, y: 0.162, z: -0.448 };
      const Dx = TEE.x - P0x, Dz = TEE.z - P0z;
      const LEN = Math.sqrt(Dx * Dx + Dz * Dz);
      const UX = Dx / LEN, UZ = Dz / LEN;           // (−0.745, 0.667) main-run direction
      const TEE_RY = Math.atan2(-UZ, UX);           // group ry so local +X maps to (UX, 0, UZ)
      const NX = UZ, NZ = -UX, NRY = Math.atan2(NX, NZ);   // front-right perpendicular (buckles)
      function along(s) { return [P0x + UX * s, P0z + UZ * s]; }

      /* ===== (4A) main foreline / exhaust ===== */
      // v42: KF40 flexible bellows (Ø 49, real KF40 scale) from the backing port on the new window ring
      // (32°, y 0.512, flange face r 0.210) down to the jacket elbow
      const bpts = [[0.145, 0.512, -0.202], [0.158, 0.510, -0.228], [0.164, 0.497, -0.252], [0.158, 0.474, -0.272], [0.149, 0.450, -0.283], [0.145, 0.428, -0.288]];
      K.tube(core, bpts, 0.0245, M.steel, { segLen: 0.03, radial: 16, part: TP });
      if (!lod) ringsAt(core, bpts, 0.0275, 0.0042, M.steelDark, [0.10, 0.22, 0.34, 0.46, 0.58, 0.70, 0.82], { part: TP, seg: 20 });
      // silver elbow + collar at the top of the jacket
      K.mesh(new THREE.SphereGeometry(0.047, 20, 14), M.tmpSteel, 0.145, 0.428, -0.288, { parent: core, part: TP });
      K.torus(core, 0.050, 0.006, M.steelDark, 0.145, 0.405, -0.290, { rx: Math.PI / 2, part: TP });
      // terracotta MKS silicone heater jacket vertical pipe (r 0.053) behind the TMP → lower elbow
      const J_V = [[0.145, 0.410, -0.290], [0.145, 0.300, -0.291], [0.145, 0.190, -0.292]];
      K.tube(core, J_V, 0.053, M.jacket, { segLen: 0.035, radial: 18, part: TP });
      K.mesh(new THREE.SphereGeometry(0.0535, 20, 14), M.jacket, 0.145, 0.182, -0.2925, { parent: core, part: TP });
      // horizontal jacket runs (y 0.150) : elbow → gate valve front flange / gate valve rear flange → manifold tee
      const h1 = along(0.010), h0 = along(0.020), h2 = along(0.032), h3 = along(0.178), hs = along(0.192), h4 = along(0.210);
      K.tube(core, [[0.143, 0.152, -0.291], [h1[0], HY + 0.001, h1[1]], [h0[0], HY, h0[1]], [h2[0], HY, h2[1]]], 0.053, M.jacket, { segLen: 0.035, radial: 18, part: TP });
      K.tube(core, [[h3[0], HY, h3[1]], [hs[0], HY, hs[1]], [h4[0], HY, h4[1]]], 0.053, M.jacket, { segLen: 0.035, radial: 18, part: TP });
      // strap clamps around the horizontal jacket (cylinder axis along the run direction)
      function strapH(x, y, z) { const m = K.cyl(core, 0.0565, 0.0565, 0.024, M.jacketStrap, x, y, z, { seg: 22, open: true, part: TP }); orientY(m, UX, 0, UZ); }
      strapH(h0[0], HY, h0[1]); strapH(hs[0], HY, hs[1]);
      if (!lod) {
        [h0, hs].forEach(function (s) {
          const px = s[0] + NX * 0.060, pz = s[1] + NZ * 0.060;
          K.pbox(core, 0.012, 0.030, 0.030, M.jacketStrap, px, HY, pz, { r: 0.004, b: 0.002, ry: NRY, part: TP });
          K.pbox(core, 0.004, 0.014, 0.014, M.steelDark, px + NX * 0.0075, HY, pz + NZ * 0.0075, { r: 0.002, b: 0.001, ry: NRY, part: TP });
        });
      }
      // vertical jacket strap clamps + buckles + white MKS heater label + heater leads
      function strapY(x, y, z) { K.cyl(core, 0.0565, 0.0565, 0.024, M.jacketStrap, x, y, z, { seg: 22, open: true, part: TP }); }
      strapY(0.145, 0.378, -0.290); strapY(0.145, 0.295, -0.290); strapY(0.145, 0.225, -0.290);
      if (!lod) {
        [[0.378, -0.352], [0.295, -0.352], [0.225, -0.352]].forEach(function (s) {
          K.pbox(core, 0.028, 0.028, 0.011, M.jacketStrap, 0.145, s[0], s[1], { r: 0.004, b: 0.002, part: TP });
          K.pbox(core, 0.014, 0.014, 0.006, M.steelDark, 0.145, s[0], s[1] - 0.0065, { r: 0.002, b: 0.001, part: TP });
        });
      }
      K.decal(core, K.tex('heaterLabel'), 0.062, 0.031, 0.145, 0.336, -0.3455, { ry: Math.PI, part: TP });
      [[-0.016, M.redCable], [0.004, M.whiteCable]].forEach(function (l, i) {
        const x0 = 0.145 + l[0] * 0.6;
        K.tube(core, [[x0, 0.378, -0.344], [x0 - 0.012, 0.356, -0.366], [0.132 + l[0], 0.334, -0.376], [0.128 + l[0], 0.306, -0.381]], 0.0042, l[1], { segLen: 0.035, radial: 8, part: TP });
        K.cyl(core, 0.0085, 0.0085, 0.036, M.vatBlack, 0.128 + l[0], 0.286, -0.381, { seg: 12, part: TP });
        K.cyl(core, 0.006, 0.006, 0.014, M.brass, 0.128 + l[0], 0.261, -0.381, { seg: 12, part: TP });
      });

      // foreline isolation gate valve (VAT-style, pneumatic) centred on the horizontal run (s 0.105)
      const gv = along(0.105);
      (function () {
        const vg = new THREE.Group(); vg.position.set(gv[0], HY, gv[1]); vg.rotation.y = TEE_RY; core.add(vg);
        K.pbox(vg, 0.104, 0.098, 0.112, M.aluDark, 0, 0.004, 0, { r: 0.016, b: 0.006, part: 'forelineValves' });
        [-0.062, 0.062].forEach(function (dx) {
          K.cyl(vg, 0.056, 0.056, 0.020, M.brushAlu, dx, 0, 0, { rz: Math.PI / 2, seg: 24, part: 'forelineValves' });
          K.cyl(vg, 0.042, 0.042, 0.024, M.deep, dx, 0, 0, { rz: Math.PI / 2, seg: 18, part: 'forelineValves' });
          if (!lod) [[-0.039, -0.039], [0.039, -0.039], [-0.039, 0.039], [0.039, 0.039]].forEach(function (p) {
            hexBolt(vg, dx + (dx > 0 ? 0.011 : -0.011), p[0], p[1], 0.0046, dx > 0 ? 'x' : '-x', TP);
          });
        });
        K.decal(vg, K.dynText('VAT', { w: 256, h: 128, color: '#c8ccd0', weight: '900', size: 84, dy: 6 }), 0.056, 0.026, 0, 0.012, 0.0568, { part: 'forelineValves' });
        K.decal(vg, K.tex('labelStrip'), 0.050, 0.012, 0, -0.022, 0.0568, { part: 'forelineValves' });
        // pneumatic cylinder actuator on top (local +Y) — v46 enlarged (Ø88 × 112 mm barrel, Ø100 caps)
        K.cyl(vg, 0.052, 0.052, 0.010, M.vatBlack, 0, 0.058, 0, { seg: 22, part: 'forelineValves' });
        K.cyl(vg, 0.044, 0.044, 0.112, M.tmpSteel, 0, 0.119, 0, { seg: 24, part: 'forelineValves' });
        K.cyl(vg, 0.050, 0.050, 0.012, M.vatBlack, 0, 0.176, 0, { seg: 24, part: 'forelineValves' });
        K.cyl(vg, 0.050, 0.050, 0.012, M.vatBlack, 0, 0.066, 0, { seg: 24, part: 'forelineValves' });
        [[-0.043, 0], [0.043, 0], [0, -0.043], [0, 0.043]].forEach(function (o) {
          K.cyl(vg, 0.0032, 0.0032, 0.128, M.steel, o[0], 0.119, o[1], { seg: 8, part: 'forelineValves' });
        });
        K.cyl(vg, 0.012, 0.012, 0.020, M.steel, 0, 0.046, 0, { seg: 14, part: 'forelineValves' });
        // yellow position indicator flag + scale plate on the cylinder side
        K.pbox(vg, 0.010, 0.044, 0.016, M.vatBlack, 0.056, 0.120, 0, { r: 0.003, b: 0.001, part: 'forelineValves' });
        K.pbox(vg, 0.012, 0.012, 0.020, M.yellow, 0.056, 0.136, 0, { r: 0.002, b: 0.001, part: 'forelineValves' });
        // solenoid manifold block + coils + blue air tubes on the +Z side (local +Z, clear of the vertical jacket pipe)
        const sx = 0.010, sy = 0.086, sz = 0.100;
        K.pbox(vg, 0.050, 0.042, 0.050, M.steelDark, sx, sy, sz, { r: 0.006, b: 0.002, part: 'forelineValves' });
        K.cyl(vg, 0.014, 0.014, 0.032, M.airBlue, sx - 0.008, sy + 0.034, sz, { seg: 14, part: 'forelineValves' });
        K.cyl(vg, 0.014, 0.014, 0.032, M.steelDark, sx + 0.012, sy + 0.034, sz, { seg: 14, part: 'forelineValves' });
        K.cyl(vg, 0.007, 0.007, 0.016, M.brass, 0.018, 0.148, 0.052, { rx: Math.PI / 2, seg: 12, part: 'forelineValves' });
        K.cyl(vg, 0.007, 0.007, 0.016, M.brass, -0.018, 0.148, 0.052, { rx: Math.PI / 2, seg: 12, part: 'forelineValves' });
        K.tube(vg, [[0.022, 0.138, 0.100], [0.026, 0.158, 0.084], [0.024, 0.158, 0.066], [0.018, 0.148, 0.052]], 0.0050, M.airBlue, { segLen: 0.035, radial: 8, part: 'forelineValves' });
        K.tube(vg, [[0.002, 0.138, 0.100], [0.000, 0.164, 0.086], [-0.022, 0.160, 0.066], [-0.018, 0.148, 0.052]], 0.0050, M.airBlue, { segLen: 0.035, radial: 8, part: 'forelineValves' });
      })();
      // v47: actuator supply air tube — gate-valve solenoid (rear-right) up behind the TMP to the CDA ceiling frame (y 0.905)
      K.tube(core, [[0.290, 0.260, -0.288], [0.297, 0.310, -0.310], [0.310, 0.380, -0.335], [0.328, 0.460, -0.362], [0.342, 0.560, -0.385], [0.350, 0.680, -0.400], [0.352, 0.800, -0.408], [0.350, 0.870, -0.412], [0.348, 0.905, -0.412]], 0.0050, M.airBlue, { segLen: 0.05, radial: 8, part: 'forelineValves' });

      // exhaust manifold tee (SS machined block) on the front rail axis :
      //   main inlet (toward the main run) + roughing inlet (+X) + down outlet into the drop flange
      K.pbox(core, 0.096, 0.086, 0.090, M.tmpSteel, TEE.x, TEE.y + 0.002, TEE.z, { r: 0.014, b: 0.006, ry: TEE_RY, part: TP });
      // main inlet port flange (faces the main run)
      orientY(K.cyl(core, 0.050, 0.050, 0.016, M.brushAlu, TEE.x - UX * 0.050, TEE.y, TEE.z - UZ * 0.050, { seg: 24, part: TP }), UX, 0, UZ);
      orientZ(K.torus(core, 0.052, 0.006, M.steelDark, TEE.x - UX * 0.058, TEE.y, TEE.z - UZ * 0.058, { seg: 22, tub: 8, part: TP }), UX, 0, UZ);
      // roughing inlet port (+X side) + KF clamp
      K.cyl(core, 0.036, 0.036, 0.016, M.brushAlu, TEE.x + 0.052, TEE.y, TEE.z, { rz: Math.PI / 2, seg: 22, part: TP });
      K.torus(core, 0.037, 0.0055, M.steelDark, TEE.x + 0.060, TEE.y, TEE.z, { ry: Math.PI / 2, seg: 20, tub: 8, part: TP });
      // down outlet into the drop flange
      K.cyl(core, 0.036, 0.036, 0.034, M.tmpSteel, TEE.x, 0.145, TEE.z, { seg: 20, part: TP });
      K.torus(core, 0.039, 0.005, M.steelDark, TEE.x, 0.146, TEE.z, { rx: Math.PI / 2, seg: 22, part: TP });
      // floor drop flange (Exhaust → sub-fab dry roughing pump) on the front white base rail (top y 0.120)
      K.cyl(core, 0.052, 0.052, 0.020, M.brushAlu, TEE.x, 0.130, TEE.z, { seg: 28, part: TP });
      if (!lod) {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + 0.39;
          hexBolt(core, TEE.x + Math.cos(a) * 0.041, 0.1405, TEE.z + Math.sin(a) * 0.041, 0.0046, 'y', TP);
        }
        // label plate on the tee front face
        K.pbox(core, 0.070, 0.020, 0.005, M.lightSteel, TEE.x, TEE.y + 0.002, TEE.z + 0.0465, { r: 0.003, b: 0.001, part: TP });
        K.decal(core, K.dynText('EXHAUST', { w: 384, h: 96, bg: '#e8e8e4', color: '#1a1c1e', size: 56, weight: '800' }), 0.064, 0.016, TEE.x, TEE.y + 0.002, TEE.z + 0.0497, { part: TP });
        // bolts on the tee top
        [[-0.030, -0.030], [0.030, -0.030], [-0.030, 0.030], [0.030, 0.030]].forEach(function (p) {
          K.bolt(core, TEE.x + p[0], TEE.y + 0.0465, TEE.z + p[1], 0.0044, { axis: 'y', part: TP });
        });
      }

      /* ===== (4B) roughing valve bypass line ===== */
      const RX = 0.375, RZ = -0.170, RY = 0.162;
      // chamber roughing port flange under the Cb ceiling plate (y 0.910), behind-right of the stack
      K.lathe(core, [[0.001, 0.892], [0.050, 0.892], [0.060, 0.895], [0.060, 0.906], [0.054, 0.910], [0.001, 0.910]], 40, M.brushAlu, RX, 0, RZ, { part: TP });
      if (!lod) {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + 0.30;
          hexBolt(core, RX + Math.cos(a) * 0.050, 0.892, RZ + Math.sin(a) * 0.050, 0.0050, '-y', TP);
        }
      }
      // short SS spool + KF clamp → MKS terracotta heater-jacket bypass pipe (r 0.031) down to the roughing valve
      K.cyl(core, 0.033, 0.033, 0.026, M.tmpSteel, RX, 0.879, RZ, { seg: 22, part: TP });
      K.torus(core, 0.036, 0.006, M.steel, RX, 0.866, RZ, { rx: Math.PI / 2, seg: 22, tub: 8, part: TP });
      K.tube(core, [[RX, 0.862, RZ], [RX, 0.780, RZ], [RX, 0.680, RZ], [RX, 0.578, RZ]], 0.031, M.jacket, { segLen: 0.04, radial: 16, part: TP });
      [0.800, 0.700, 0.620].forEach(function (y) { K.cyl(core, 0.0335, 0.0335, 0.020, M.jacketStrap, RX, y, RZ, { seg: 20, open: true, part: TP }); });
      if (!lod) {
        [0.800, 0.700, 0.620].forEach(function (y) {
          K.pbox(core, 0.024, 0.024, 0.010, M.jacketStrap, RX, y, RZ + 0.036, { r: 0.003, b: 0.0015, part: TP });
          K.pbox(core, 0.012, 0.012, 0.005, M.steelDark, RX, y, RZ + 0.042, { r: 0.002, b: 0.001, part: TP });
        });
        K.decal(core, K.tex('heaterLabel'), 0.052, 0.026, RX, 0.660, RZ + 0.0325, { part: TP });
        // CHAMBER ROUGHING label plate on the spool front
        K.pbox(core, 0.066, 0.014, 0.004, M.vatBlack, RX, 0.884, RZ + 0.035, { r: 0.002, b: 0.001, part: TP });
        K.decal(core, K.dynText('CHAMBER ROUGHING', { w: 512, h: 80, bg: '#1c1f23', color: '#e8ecef', size: 52, weight: '800' }), 0.062, 0.0097, RX, 0.884, RZ + 0.0372, { part: TP });
      }
      // heater leads (red + white) from the top strap to two connectors on the front side
      [[-0.010, M.redCable], [0.010, M.whiteCable]].forEach(function (l) {
        K.tube(core, [[RX + l[0] * 0.6, 0.800, RZ + 0.030], [RX + l[0], 0.775, RZ + 0.048], [RX + l[0] * 1.4, 0.744, RZ + 0.052], [RX + l[0] * 1.4, 0.716, RZ + 0.052]], 0.0040, l[1], { segLen: 0.035, radial: 8, part: TP });
        K.cyl(core, 0.0080, 0.0080, 0.032, M.vatBlack, RX + l[0] * 1.4, 0.700, RZ + 0.052, { seg: 12, part: TP });
        K.cyl(core, 0.0055, 0.0055, 0.012, M.brass, RX + l[0] * 1.4, 0.678, RZ + 0.052, { seg: 12, part: TP });
      });
      // ---- pneumatic ROUGHING VALVE at y 0.474..0.574 (angle body + front-facing air cylinder) ----
      const VY = 0.520;
      K.cyl(core, 0.044, 0.044, 0.012, M.brushAlu, RX, VY - 0.048, RZ, { seg: 24, part: 'forelineValves' });      // bottom flange
      K.torus(core, 0.046, 0.0055, M.steelDark, RX, VY - 0.042, RZ, { rx: Math.PI / 2, seg: 24, tub: 8, part: 'forelineValves' });
      K.cyl(core, 0.044, 0.044, 0.012, M.brushAlu, RX, VY + 0.048, RZ, { seg: 24, part: 'forelineValves' });      // top bonnet flange
      K.torus(core, 0.034, 0.0055, M.steelDark, RX, VY + 0.056, RZ, { rx: Math.PI / 2, seg: 22, tub: 8, part: 'forelineValves' });
      K.pbox(core, 0.094, 0.084, 0.092, M.aluDark, RX, VY, RZ, { r: 0.012, b: 0.005, part: 'forelineValves' });
      // silver pneumatic actuator cylinder on the front (+Z) face — v46 enlarged (Ø100 × 112 mm barrel, Ø110 caps)
      const AY = VY + 0.004;
      K.pbox(core, 0.170, 0.150, 0.020, M.alu, RX, AY, RZ + 0.052, { r: 0.012, b: 0.004, part: 'forelineValves' });          // mount block
      K.cyl(core, 0.032, 0.032, 0.020, M.steelDark, RX, AY, RZ + 0.065, { rx: Math.PI / 2, seg: 18, part: 'forelineValves' });   // neck / flange boss
      K.cyl(core, 0.050, 0.050, 0.112, M.tmpSteel, RX, AY, RZ + 0.130, { rx: Math.PI / 2, seg: 24, part: 'forelineValves' });      // barrel
      K.cyl(core, 0.055, 0.055, 0.014, M.vatBlack, RX, AY, RZ + 0.070, { rx: Math.PI / 2, seg: 24, part: 'forelineValves' }); // rear cap
      K.cyl(core, 0.055, 0.055, 0.014, M.vatBlack, RX, AY, RZ + 0.190, { rx: Math.PI / 2, seg: 24, part: 'forelineValves' }); // front cap
      [[-0.044, 0], [0.044, 0], [0, -0.044], [0, 0.044]].forEach(function (o) {
        K.cyl(core, 0.0038, 0.0038, 0.128, M.steel, RX + o[0], AY + o[1], RZ + 0.130, { rx: Math.PI / 2, seg: 10, part: 'forelineValves' });
      });
      // yellow OPEN/CLOSE position indicator: black scale plate on the cylinder + yellow pointer
      K.pbox(core, 0.050, 0.014, 0.040, M.vatBlack, RX, AY + 0.050, RZ + 0.130, { r: 0.003, b: 0.001, part: 'forelineValves' });
      K.pbox(core, 0.014, 0.016, 0.012, M.yellow, RX, AY + 0.059, RZ + 0.142, { r: 0.003, b: 0.001, part: 'forelineValves' });
      if (!lod) {
        K.decal(core, K.dynText('OPEN - CLOSE', { w: 384, h: 64, bg: '#1c1f23', color: '#e8ecef', size: 40, weight: '800' }), 0.045, 0.009, RX, AY + 0.0576, RZ + 0.130, { rx: -Math.PI / 2, part: 'forelineValves' });
      }
      // solenoid manifold block on the left (−X) side of the valve body + two coils + blue air tubes
      const SX = RX - 0.074, SY = VY - 0.004, SZ = RZ + 0.012;
      K.pbox(core, 0.050, 0.052, 0.048, M.steelDark, SX, SY, SZ, { r: 0.006, b: 0.002, part: 'forelineValves' });
      K.pbox(core, 0.016, 0.040, 0.040, M.alu, SX + 0.030, SY, SZ, { r: 0.004, b: 0.002, part: 'forelineValves' });
      K.cyl(core, 0.013, 0.013, 0.030, M.airBlue, SX - 0.010, SY + 0.040, SZ, { seg: 14, part: 'forelineValves' });
      K.cyl(core, 0.013, 0.013, 0.030, M.vatBlack, SX + 0.012, SY + 0.040, SZ, { seg: 14, part: 'forelineValves' });
      K.cyl(core, 0.006, 0.006, 0.010, M.yellow, SX - 0.010, SY + 0.059, SZ, { seg: 10, part: 'forelineValves' });
      K.cyl(core, 0.006, 0.006, 0.018, M.brass, RX - 0.066, AY + 0.032, RZ + 0.180, { rz: Math.PI / 2, seg: 10, part: 'forelineValves' });
      K.cyl(core, 0.006, 0.006, 0.018, M.brass, RX - 0.066, AY - 0.032, RZ + 0.180, { rz: Math.PI / 2, seg: 10, part: 'forelineValves' });
      K.tube(core, [[SX + 0.012, SY + 0.056, SZ], [SX + 0.004, 0.606, SZ + 0.032], [RX - 0.102, 0.598, RZ + 0.100], [RX - 0.100, 0.578, RZ + 0.170], [RX - 0.086, AY + 0.040, RZ + 0.184], [RX - 0.078, AY + 0.032, RZ + 0.180]], 0.0050, M.airBlue, { segLen: 0.035, radial: 8, part: 'forelineValves' });
      K.tube(core, [[SX - 0.010, SY + 0.056, SZ], [SX - 0.014, 0.560, SZ + 0.034], [RX - 0.100, 0.500, RZ + 0.130], [RX - 0.098, AY - 0.028, RZ + 0.174], [RX - 0.078, AY - 0.032, RZ + 0.180]], 0.0050, M.airBlue, { segLen: 0.035, radial: 8, part: 'forelineValves' });
      // air supply tube from the solenoid around the rear/right flank of the valve up to the ceiling (y 0.905)
      K.tube(core, [[SX + 0.006, SY + 0.030, SZ - 0.006], [SX + 0.004, 0.600, SZ - 0.010], [RX + 0.010, 0.630, RZ - 0.010], [RX + 0.052, 0.648, RZ - 0.004], [RX + 0.056, 0.700, RZ - 0.006], [RX + 0.050, 0.790, RZ - 0.008], [RX + 0.046, 0.905, RZ - 0.008]], 0.0050, M.airBlue, { segLen: 0.05, radial: 8, part: 'forelineValves' });
      // 'ROUGHING VLV' label plate on the lower front of the body
      K.pbox(core, 0.090, 0.016, 0.004, M.vatBlack, RX, VY - 0.033, RZ + 0.048, { r: 0.003, b: 0.001, part: 'forelineValves' });
      K.decal(core, K.dynText('ROUGHING VLV', { w: 512, h: 96, bg: '#1c1f23', color: '#f2c21c', size: 60, weight: '800' }), 0.084, 0.0158, RX, VY - 0.033, RZ + 0.0502, { part: 'forelineValves' });
      // second 'ROUGHING VLV' tag on the +X cheek of the valve body
      K.pbox(core, 0.086, 0.016, 0.004, M.vatBlack, RX + 0.0485, VY, RZ, { r: 0.003, b: 0.001, ry: Math.PI / 2, part: 'forelineValves' });
      K.decal(core, K.dynText('ROUGHING VLV', { w: 512, h: 96, bg: '#1c1f23', color: '#f2c21c', size: 60, weight: '800' }), 0.080, 0.015, RX + 0.0508, VY, RZ, { ry: Math.PI / 2, part: 'forelineValves' });
      // roughing line below the valve : y 0.466 → vertical SS drop → elbow → y 0.162 run forward along the right side → tee +X branch
      K.tube(core, [[RX, 0.468, RZ], [RX, 0.440, RZ], [RX, 0.360, RZ], [RX, 0.270, RZ], [RX, 0.200, RZ], [RX, 0.174, RZ], [RX + 0.012, RY, RZ - 0.020], [RX + 0.070, RY, RZ - 0.075], [0.468, RY, -0.300], [0.470, RY, -0.380], [0.458, RY, -0.422], [0.442, RY, -0.440], [TEE.x + 0.056, TEE.y, TEE.z]], 0.030, M.tmpSteel, { segLen: 0.04, radial: 16, part: TP });
      K.torus(core, 0.033, 0.0055, M.steelDark, RX, 0.460, RZ, { rx: Math.PI / 2, seg: 22, tub: 8, part: TP });
    })();

    /* ---- (5) v44: CM3 · FORELINE — MKS Baratron E27H heated capacitance manometer on the foreline
       impulse-line riser beside the TMP (920815): tee off the riser below the dial gauge →
       diagonal stub → elbow → standing E27H (Ø 0.080 × 0.098 m, top band, 15-pin D-Sub, v47 cable down
       the left-front flank and under the front base rail to the TMP controller under the GEN cart)
       All tagged part 'manometers' (CM3). ---- */
    (function () {
      const GX = -0.185, GZ = 0.352;
      const CMP = 'manometers';
      const CX = -0.270, CZ = 0.372, CY = 0.375;      // CM3 transducer centre (left-front of the riser)
      // impulse line from the foreline jacket (upstream of the isolation valve) across the lower front to the riser
      K.tube(core, [[0.104, 0.164, -0.294], [0.070, 0.166, -0.322], [0.010, 0.168, -0.336], [-0.060, 0.170, -0.330], [-0.120, 0.172, -0.292], [-0.172, 0.174, -0.220], [-0.202, 0.176, -0.120], [-0.208, 0.178, 0.020], [-0.202, 0.180, 0.160], [-0.192, 0.184, 0.270], [-0.186, 0.198, 0.335], [GX, 0.205, GZ], [GX, 0.250, GZ]], 0.0060, M.tmpSteel, { segLen: 0.05, radial: 8, part: TP });
      // tapping fitting on the foreline jacket (left side of the lower elbow, behind the TMP)
      orientY(K.cyl(core, 0.011, 0.011, 0.030, M.brass, 0.118, 0.160, -0.290, { seg: 12, part: TP }), -0.95, 0, -0.30);
      // riser : hand isolation valve → tee → dial manometer
      K.tube(core, [[GX, 0.240, GZ], [GX, 0.300, GZ], [GX, 0.390, GZ + 0.001], [GX, 0.470, GZ + 0.002], [GX, 0.520, GZ + 0.002]], 0.0095, M.steel, { segLen: 0.05, radial: 10, part: CMP });
      // isolation valve block + black hand knob
      K.pbox(core, 0.054, 0.046, 0.048, M.steelDark, GX, 0.270, GZ, { r: 0.006, b: 0.002, part: CMP });
      K.cyl(core, 0.017, 0.017, 0.022, M.vatBlack, GX, 0.270, GZ + 0.035, { rx: Math.PI / 2, seg: 16, part: CMP });
      K.torus(core, 0.017, 0.004, M.steel, GX, 0.270, GZ + 0.046, { seg: 18, tub: 6, part: CMP });
      // round manometer gauge (steel bezel + manoGauge face), centred y 0.520
      K.cyl(core, 0.056, 0.056, 0.030, M.steelDark, GX, 0.520, GZ, { rx: Math.PI / 2, seg: 26, part: CMP });
      K.torus(core, 0.054, 0.006, M.steel, GX, 0.520, GZ + 0.015, { seg: 26, tub: 8, part: CMP });
      K.decal(core, K.tex('manoGauge'), 0.094, 0.094, GX, 0.520, GZ + 0.0158, { part: CMP });
      K.cyl(core, 0.051, 0.051, 0.003, M.acrylic, GX, 0.520, GZ + 0.0192, { rx: Math.PI / 2, seg: 26, cast: false, part: CMP });
      K.cyl(core, 0.012, 0.012, 0.032, M.brass, GX, 0.520, GZ - 0.022, { rx: Math.PI / 2, seg: 12, part: CMP });
      // tee on the riser (y 0.318) → diagonal stainless stub → elbow → VCR nut → CM3 E27H standing on top
      K.pbox(core, 0.030, 0.030, 0.030, M.steel, GX, 0.318, GZ, { r: 0.005, b: 0.002, part: CMP, name: 'Cm3Tee' });
      K.tube(core, [[GX - 0.010, 0.318, GZ], [GX - 0.040, 0.318, GZ + 0.002], [CX + 0.016, 0.317, CZ - 0.001], [CX, 0.318, CZ]], 0.0078, M.steel, { segLen: 0.04, radial: 10, part: CMP });
      K.mesh(new THREE.SphereGeometry(0.0130, 16, 10), M.steel, CX, 0.318, CZ, { parent: core, part: CMP });
      K.cyl(core, 0.0165, 0.0165, 0.010, M.polishSteel, CX, 0.323, CZ, { seg: 6, part: CMP });
      // CM3 transducer (band label, CM3 · FORELINE sticker, 15-pin D-Sub, v47 cable down the left-front flank
      // and under the GEN cart deck to the TMP controller rear at z 0.766)
      buildCmTransducer(core, CX, CY, CZ, {
        idx: 3, lod: false, thetaC: -0.30, xDOff: 0.010, ferrule: M.gndGreen,
        cable: [[-0.260, 0.504, 0.372], [-0.270, 0.460, 0.386], [-0.278, 0.360, 0.402], [-0.280, 0.250, 0.420], [-0.282, 0.165, 0.448], [-0.282, 0.132, 0.470], [-0.235, 0.126, 0.490], [-0.150, 0.126, 0.492], [-0.050, 0.126, 0.492], [0.020, 0.128, 0.505], [0.052, 0.150, 0.545], [0.036, 0.182, 0.578]]
      });
      // stainless standoff bracket from the TMP black base plate left flank (y 0.446) + U-clamp around the riser
      // (v47: re-anchored to the remaining black base plate after the controller moved under the GEN cart)
      K.pbox(core, 0.016, 0.042, 0.042, M.steelDark, -0.140, 0.446, 0.152, { r: 0.004, b: 0.002, part: CMP });
      K.pbox(core, 0.022, 0.020, 0.205, M.steelDark, -0.163, 0.446, 0.250, { r: 0.004, b: 0.002, ry: -0.14, part: CMP });
      K.torus(core, 0.014, 0.0035, M.steelDark, GX, 0.446, GZ, { rx: Math.PI / 2, seg: 16, tub: 6, part: CMP });
    })();

    /* ---- v31 slim insulated process line behind the lower-left enclosure ---- */
    // v42: the line tucks into the left side of the TMP conical shoulder (y ~0.707, body radius 0.180)
    const pipePts = [[-0.302, 0.930, 0.095], [-0.298, 0.850, 0.100], [-0.290, 0.770, 0.095], [-0.270, 0.730, 0.070],
      [-0.230, 0.712, 0.030], [-0.190, 0.707, 0.000], [-0.134, 0.707, -0.022]];
    K.tube(core, pipePts, 0.034, M.greySleeve, { segLen: 0.045, radial: 14, part: 'pipe' });
    ringsAt(core, pipePts, 0.0355, 0.0038, M.steel, [0.18, 0.52, 0.84], { part: 'pipe', seg: 18 });
    // secondary thinner insulated line behind
    const pipe2 = [[-0.440, 0.900, 0.020], [-0.420, 0.700, 0.060], [-0.380, 0.450, 0.070], [-0.345, 0.210, 0.040]];
    K.tube(core, pipe2, 0.018, M.greySleeve, { segLen: 0.05, radial: 10, part: 'pipe' });
    ringsAt(core, pipe2, 0.0190, 0.0030, M.steel, [0.25, 0.75], { part: 'pipe', seg: 14 });

    /* ---- interior cable bundle of the lower frame ---- */
    // v47b: cables now exit the TMP controller REAR multi-gland plate under the GEN cart deck, run a short
    // tight bundle along the deck underside into a rubber deck boot (x -0.045, z 0.602), pass hidden inside the
    // cart and leave through a wide multi-cable boot on the cart right wall (x 0, y 0.198, z 0.585).
    // From there 4 strands sweep into the CB frame opening, hug the TMP right flank (x ~0.25, clear of the
    // enlarged roughing-valve actuator that starts at x 0.287) and climb to the ceiling right/rear ports.
    // Strand 5 (red) runs along the front rail top to the left frame corner and climbs the left wall to the
    // left-rear ceiling port (no more diagonal floating under the TMP).
    [
      [[-0.254, 0.060, 0.738], [-0.240, 0.060, 0.700], [-0.210, 0.060, 0.670], [-0.160, 0.060, 0.648], [-0.105, 0.060, 0.632], [-0.070, 0.064, 0.620], [-0.052, 0.080, 0.604],
       [0.034, 0.208, 0.600], [0.075, 0.208, 0.570], [0.130, 0.222, 0.520], [0.185, 0.255, 0.465], [0.225, 0.305, 0.410], [0.248, 0.360, 0.355], [0.256, 0.420, 0.285], [0.258, 0.470, 0.215], [0.256, 0.520, 0.140], [0.256, 0.575, 0.060], [0.258, 0.635, -0.020], [0.268, 0.700, -0.100], [0.292, 0.770, -0.170], [0.308, 0.835, -0.245], [0.311, 0.885, -0.298], [0.310, 0.905, -0.310]],
      [[-0.242, 0.058, 0.742], [-0.226, 0.058, 0.705], [-0.195, 0.058, 0.676], [-0.145, 0.058, 0.654], [-0.092, 0.058, 0.638], [-0.060, 0.064, 0.626], [-0.045, 0.080, 0.608],
       [0.036, 0.218, 0.590], [0.078, 0.220, 0.562], [0.132, 0.232, 0.512], [0.186, 0.263, 0.458], [0.224, 0.312, 0.402], [0.245, 0.365, 0.350], [0.252, 0.422, 0.282], [0.253, 0.470, 0.212], [0.251, 0.522, 0.138], [0.251, 0.578, 0.058], [0.252, 0.636, -0.022], [0.262, 0.700, -0.102], [0.284, 0.768, -0.165], [0.294, 0.825, -0.222], [0.296, 0.875, -0.260], [0.296, 0.905, -0.272]],
      [[-0.228, 0.062, 0.738], [-0.212, 0.062, 0.702], [-0.182, 0.062, 0.674], [-0.132, 0.062, 0.652], [-0.080, 0.062, 0.636], [-0.050, 0.066, 0.624], [-0.036, 0.082, 0.606],
       [0.030, 0.198, 0.560], [0.070, 0.198, 0.545], [0.126, 0.216, 0.500], [0.180, 0.250, 0.448], [0.220, 0.300, 0.395], [0.244, 0.356, 0.342], [0.252, 0.414, 0.276], [0.252, 0.462, 0.206], [0.250, 0.514, 0.132], [0.250, 0.570, 0.052], [0.251, 0.630, -0.028], [0.261, 0.694, -0.108], [0.282, 0.762, -0.170], [0.302, 0.825, -0.232], [0.316, 0.870, -0.315], [0.313, 0.893, -0.375], [0.310, 0.905, -0.388]],
      [[-0.214, 0.060, 0.742], [-0.198, 0.060, 0.706], [-0.168, 0.060, 0.678], [-0.118, 0.060, 0.656], [-0.068, 0.060, 0.640], [-0.040, 0.066, 0.628], [-0.028, 0.082, 0.610],
       [0.038, 0.188, 0.612], [0.076, 0.186, 0.582], [0.128, 0.206, 0.530], [0.180, 0.242, 0.474], [0.218, 0.294, 0.420], [0.242, 0.352, 0.365], [0.252, 0.412, 0.295], [0.254, 0.462, 0.215], [0.252, 0.514, 0.140], [0.252, 0.570, 0.060], [0.253, 0.630, -0.018], [0.263, 0.694, -0.098], [0.284, 0.762, -0.160], [0.304, 0.825, -0.225], [0.317, 0.872, -0.310], [0.315, 0.895, -0.378], [0.303, 0.905, -0.393]],
      [[-0.200, 0.064, 0.738], [-0.184, 0.064, 0.702], [-0.154, 0.064, 0.674], [-0.104, 0.064, 0.652], [-0.056, 0.064, 0.636], [-0.030, 0.068, 0.624], [-0.020, 0.082, 0.606],
       [0.028, 0.180, 0.548], [0.012, 0.148, 0.520], [-0.025, 0.128, 0.495], [-0.100, 0.126, 0.492], [-0.200, 0.126, 0.490], [-0.270, 0.126, 0.487], [-0.335, 0.140, 0.460], [-0.365, 0.170, 0.400], [-0.385, 0.205, 0.300], [-0.400, 0.250, 0.160], [-0.405, 0.310, 0.020], [-0.395, 0.390, -0.100], [-0.370, 0.490, -0.195], [-0.345, 0.610, -0.255], [-0.315, 0.740, -0.290], [-0.270, 0.850, -0.304], [-0.235, 0.895, -0.309], [-0.216, 0.905, -0.310]]
    ].forEach(function (pts, i) {
      K.tube(core, pts, i < 2 ? 0.020 : (i === 4 ? 0.014 : 0.016), i === 4 ? M.redCable : (i < 2 ? M.greyPanel : M.rubber),
        { segLen: 0.07, radial: 10, part: TP });
    });
    // black/red loose cables looping inside the frame down to a floor grommet at the lower-left rear corner
    K.tube(core, [[-0.300, 0.860, -0.090], [-0.285, 0.720, -0.070], [-0.250, 0.600, -0.090], [-0.220, 0.520, -0.110], [-0.270, 0.440, -0.130], [-0.300, 0.340, -0.160], [-0.310, 0.230, -0.190], [-0.305, 0.140, -0.220], [-0.295, 0.090, -0.240]], 0.028, M.insulation, { segLen: 0.05, radial: 10, part: 'pipe' });
    K.pbox(core, 0.074, 0.022, 0.054, M.black, -0.295, 0.072, -0.240, { r: 0.008, b: 0.003, part: 'pipe' });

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
    const SHELL_Y0 = DECK_TOP, SHELL_Y1 = 0.620;                 // v35 cart shell (field photo 1000012872)
    const SH = SHELL_Y1 - SHELL_Y0;                              // 0.511
    const SHC = (SHELL_Y0 + SHELL_Y1) / 2;
    const TH = 0.012;                                            // sheet metal 10~15 mm
    const CW = paint;
    const GEN = global.KiyoGen;                                  // v35 shared builders (modules, grilles, hex bolts)
    /* v35b : matte powder-coat paint for the cart shell (higher roughness / bump, lower env) */
    const CWP = CW.clone(); CWP.roughness = 0.86; CWP.metalness = 0.03; CWP.bumpScale = 0.0032; CWP.envMapIntensity = 0.58;

    /* ---- industrial swivel caster (v36 shared heavy-duty caster from gen.js) ---- */
    function addCaster(parent, cx, topY, cz, yaw, opts) {
      return GEN.addCaster(parent, cx, topY, cz, yaw, opts);
    }

    /* ---- mobile cart deck (always visible, floats on the 4 casters) ---- */
    K.pbox(genRoot, (GX1 - GX0) - 0.008, DECK_T, (GZ1 - GZ0) - 0.008, CW, (GX0 + GX1) / 2, DECK_Y, (GZ0 + GZ1) / 2,
      { r: 0.008, b: 0.003, part: 'genCover', name: 'GenCartDeck' });
    K.b(genRoot, (GX1 - GX0) - 0.040, 0.006, (GZ1 - GZ0) - 0.040, M.seam, (GX0 + GX1) / 2, DECK_Y - DECK_T / 2 - 0.002, (GZ0 + GZ1) / 2, { cast: false, part: 'genCover' });
    // 4 swivel casters (bottom of wheel = y 0 → the cart floats 9 cm off the floor)
    addCaster(genRoot, GX0 + 0.068, DECK_Y - DECK_T / 2, GZ1 - 0.080, 0.14, { brake: true, simple: lod });
    addCaster(genRoot, GX1 - 0.068, DECK_Y - DECK_T / 2, GZ1 - 0.080, -0.42, { brake: true, simple: lod });
    addCaster(genRoot, GX0 + 0.068, DECK_Y - DECK_T / 2, GZ0 + 0.080, 0.52, { simple: lod });
    addCaster(genRoot, GX1 - 0.068, DECK_Y - DECK_T / 2, GZ0 + 0.080, -0.20, { simple: lod });

    /* ---- v47: TMP controller under the GEN cart deck (user field info: 'GEN 카트 아래에 있음')
       0.344 × 0.070 × 0.338 red housing (the v42 Edwards box removed from the TMP base) hanging
       under the deck (deck underside y 0.091, box y 0.017..0.087), centred between the casters
       (x -0.34, z 0.935, front panel +Z facing the cart front). All tagged part 'genCover'. ---- */
    (function () {
      const TCX = -0.340, TCY = 0.052, TCZ = 0.935;
      K.pbox(genRoot, 0.344, 0.070, 0.338, M.tmpRed, TCX, TCY, TCZ, { r: 0.018, b: 0.006, part: 'genCover', name: 'TmpController' });
      // v47b: rear multi-gland plate (7 cable glands; harness + TGV + CM3 cables leave toward the deck boot)
      K.pbox(genRoot, 0.150, 0.040, 0.012, M.vatBlack, -0.230, 0.060, TCZ - 0.175, { r: 0.005, b: 0.002, part: 'genCover' });
      [-0.296, -0.276, -0.254, -0.232, -0.212, -0.194, -0.176].forEach(function (gx) {
        K.cyl(genRoot, 0.0060, 0.0060, 0.022, M.steelDark, gx, 0.060, TCZ - 0.187, { rx: Math.PI / 2, seg: 12, part: 'genCover' });
      });
      // rubber pass-through boot in the deck underside (controller cables → hidden cart interior → right-wall boot)
      K.pbox(genRoot, 0.120, 0.030, 0.086, M.black, -0.045, 0.092, 0.602, { r: 0.012, b: 0.005, part: 'genCover', name: 'TmpCableDeckBoot' });
      // wide rubber multi-cable boot on the cart right wall (z 0.585) where the cable bundle leaves the cart into the CB frame
      K.pbox(genRoot, 0.034, 0.080, 0.130, M.black, 0.010, 0.198, 0.585, { r: 0.020, b: 0.008, part: 'genCover', name: 'TmpCableWallBoot' });
      K.pbox(genRoot, 0.012, 0.096, 0.148, M.steelDark, 0.003, 0.198, 0.585, { r: 0.024, b: 0.008, part: 'genCover' });
      // recessed black connector panel strip across the red controller front (v42 tmpPanel texture)
      K.pbox(genRoot, 0.318, 0.0545, 0.006, M.black, TCX, TCY + 0.002, TCZ + 0.1705, { r: 0.005, b: 0.002, part: 'genCover' });
      K.decal(genRoot, K.tex('tmpPanel'), 0.310, 0.0509, TCX, TCY + 0.002, TCZ + 0.1743, { part: 'genCover' });
      // panel coordinate helpers: texture (u,v in 0..1, v from top) → world x,y on the front face
      function pX(u) { return TCX - 0.155 + u * 0.310; }
      function pY(v) { return TCY + 0.02745 - v * 0.0509; }
      const FZ = TCZ + 0.1752;
      // [left panel] main power rocker switch (u 0.088, v 0.50)
      K.pbox(genRoot, 0.032, 0.030, 0.008, M.vatBlack, pX(0.088), pY(0.50), FZ - 0.001, { r: 0.004, b: 0.002, part: 'genCover' });
      K.pbox(genRoot, 0.016, 0.020, 0.006, M.steel, pX(0.088), pY(0.50), FZ + 0.004, { r: 0.002, b: 0.001, part: 'genCover' });
      K.pbox(genRoot, 0.007, 0.014, 0.003, M.dark, pX(0.088), pY(0.50) - 0.005, FZ + 0.0075, { r: 0.001, b: 0.0006, part: 'genCover' });
      // [left panel] AC power inlet (u 0.195, v 0.50) — silver flange + 3-pin socket
      K.pbox(genRoot, 0.032, 0.024, 0.008, M.steelDark, pX(0.195), pY(0.50), FZ - 0.001, { r: 0.005, b: 0.002, part: 'genCover' });
      K.pbox(genRoot, 0.024, 0.017, 0.006, M.deep, pX(0.195), pY(0.50), FZ + 0.0045, { r: 0.003, b: 0.0012, part: 'genCover' });
      [[-0.006, 0.003], [0.006, 0.003], [0, -0.004]].forEach(function (o) {
        K.pbox(genRoot, 0.0028, 0.005, 0.004, M.steel, pX(0.195) + o[0], pY(0.50) + o[1], FZ + 0.0075, { r: 0.0008, b: 0.0004, part: 'genCover' });
      });
      // [left panel] X3 round connector (u 0.313, v 0.49)
      K.cyl(genRoot, 0.012, 0.012, 0.012, M.steelDark, pX(0.313), pY(0.49), FZ + 0.002, { rx: Math.PI / 2, seg: 16, part: 'genCover' });
      K.cyl(genRoot, 0.008, 0.008, 0.008, M.deep, pX(0.313), pY(0.49), FZ + 0.0075, { rx: Math.PI / 2, seg: 14, part: 'genCover' });
      // [right panel] K1 REMOTE 25-pin D-Sub (u 0.576, v 0.39)
      K.pbox(genRoot, 0.056, 0.015, 0.009, M.steelDark, pX(0.576), pY(0.39), FZ, { r: 0.004, b: 0.0018, part: 'genCover' });
      K.pbox(genRoot, 0.043, 0.008, 0.008, M.deep, pX(0.576), pY(0.39), FZ + 0.0038, { r: 0.002, b: 0.001, part: 'genCover' });
      // [right panel] K4 COM2 / K5 COM1 9-pin D-Sub (u 0.532 / 0.664, v 0.67)
      [[0.532], [0.664]].forEach(function (u) {
        K.pbox(genRoot, 0.028, 0.011, 0.007, M.steelDark, pX(u[0]), pY(0.67), FZ - 0.001, { r: 0.003, b: 0.0014, part: 'genCover' });
        K.pbox(genRoot, 0.020, 0.0055, 0.007, M.deep, pX(u[0]), pY(0.67), FZ + 0.0022, { r: 0.0015, b: 0.0008, part: 'genCover' });
      });
      // [right panel] POWER FAILURE DETECTION LEDs (u 0.771 / 0.797 / 0.822, v 0.31)
      [[M.ledGreen, 0.771], [M.ledAmber, 0.797], [M.ledRed, 0.822]].forEach(function (l) {
        K.cyl(genRoot, 0.0045, 0.0045, 0.007, l[0], pX(l[1]), pY(0.31), FZ - 0.0005, { rx: Math.PI / 2, seg: 10, part: 'genCover' });
      });
      // [right panel] E1 STP-LINK (u 0.796, v 0.73) + X4 OPTION key switch (u 0.913, v 0.73)
      K.cyl(genRoot, 0.010, 0.010, 0.012, M.steelDark, pX(0.796), pY(0.73), FZ + 0.002, { rx: Math.PI / 2, seg: 14, part: 'genCover' });
      K.cyl(genRoot, 0.0065, 0.0065, 0.008, M.deep, pX(0.796), pY(0.73), FZ + 0.0075, { rx: Math.PI / 2, seg: 12, part: 'genCover' });
      K.cyl(genRoot, 0.011, 0.011, 0.010, M.lightSteel, pX(0.913), pY(0.73), FZ + 0.002, { rx: Math.PI / 2, seg: 16, part: 'genCover' });
      K.cyl(genRoot, 0.0055, 0.0055, 0.010, M.steelDark, pX(0.913), pY(0.73), FZ + 0.008, { rx: Math.PI / 2, seg: 10, part: 'genCover' });
      if (!lod) {
        // PE earth stud + four panel fixing screws
        K.cyl(genRoot, 0.0055, 0.0055, 0.012, M.brass, TCX - 0.158, TCY - 0.020, FZ + 0.002, { rx: Math.PI / 2, seg: 10, part: 'genCover' });
        [[-0.145, TCY + 0.0215], [0.145, TCY + 0.0215], [-0.145, TCY - 0.0215], [0.145, TCY - 0.0215]].forEach(function (p) {
          K.bolt(genRoot, TCX + p[0], p[1], TCZ + 0.1738, 0.0034, { part: 'genCover' });
        });
      }
    })();

    /* ============================================================
       LVBP — Advanced Energy Apex 1513 (Lam 660-032596-014)
       1.5 kW · 13.56 MHz · 208 V 3Ø — charcoal 3U rack generator
       ============================================================ */
    const lvbp = new THREE.Group(); lvbp.name = 'GEN_LVBP'; genRoot.add(lvbp); out.genLvbp = lvbp;
    const LVW = 0.520, LVH = 0.208, LVD = 0.568;
    const LVX = -0.355, LVY0 = DECK_TOP, LVY1 = LVY0 + LVH, LVZC = 0.600 + LVD / 2, LVFZ = 0.600 + LVD;   // front face z 1.168
    const LVF = LVFZ + 0.012;   // 1.180 panel face
    /* v35: shared AE Apex 1513 module from gen.js — connector panel, LCD status strip +
       membrane buttons, corner hex bolt ring, side cooling fan guards + mounting brackets */
    (function () {
      const mod = GEN.apexModule(lod, 'lvbp'); mod.position.set(LVX, LVY0, LVZC); lvbp.add(mod);
    })();

    /* ---- LVBP leads: RF coax, water IN/OUT hoses, 208 V + control harness ----
       (v35: short drop to the front deck strip → along the right-hand gap between the
        generator and the cart wall → out through the right-wall cable-entry boot at the
        rear-lower corner → Cb lower frame; omitted in cluster LOD towers) */
    if (!lod) (function () {
      const T = [
        [-0.357, 0.143, 1.208], [-0.357, 0.139, 1.228], [-0.357, 0.124, 1.248], [-0.320, 0.122, 1.262],
        [-0.200, 0.122, 1.266], [-0.090, 0.122, 1.254], [-0.052, 0.127, 1.226], [-0.050, 0.150, 1.150],
        [-0.050, 0.168, 1.000], [-0.050, 0.182, 0.840], [-0.050, 0.200, 0.700], [-0.048, 0.230, 0.618],
        [-0.012, 0.280, 0.592], [0.040, 0.300, 0.560], [0.110, 0.292, 0.505], [0.200, 0.268, 0.465],
        [0.300, 0.235, 0.410], [0.365, 0.228, 0.320], [0.420, 0.225, 0.195], [0.450, 0.235, 0.095], [0.462, 0.250, 0.070]
      ];
      function strand(stub, off, from) {
        const pts = stub.slice();
        for (let i = from; i < T.length; i++) { const p = T[i]; pts.push([p[0] + off[0], p[1] + off[1], p[2]]); }
        return pts;
      }
      // RF coax from the N-type output (drops to the deck strip, runs right at deck level)
      const rf = strand([], [0, 0], 0);
      K.tube(lvbp, rf, 0.0135, M.cableBlack, { segLen: 0.05, radial: 14, part: 'lvbp' });
      // water OUT (from the blue left quick-disconnect; blue hose)
      const w1 = strand([[-0.554, 0.152, 1.208], [-0.554, 0.144, 1.226], [-0.552, 0.127, 1.246], [-0.506, 0.123, 1.260]], [0.023, 0.0], 3);
      K.tube(lvbp, w1, 0.0090, M.hoseBlue, { segLen: 0.05, radial: 12, part: 'lvbp' });
      ringsAt(lvbp, w1, 0.0097, 0.0020, M.steelBrite, [0.10, 0.55], { part: 'lvbp', seg: 14 });
      // water IN (from the red right quick-disconnect; red hose)
      const w2 = strand([[-0.167, 0.152, 1.208], [-0.167, 0.144, 1.228], [-0.165, 0.127, 1.248], [-0.142, 0.123, 1.262]], [0.043, 0.0], 4);
      K.tube(lvbp, w2, 0.0090, M.hoseRed, { segLen: 0.05, radial: 12, part: 'lvbp' });
      ringsAt(lvbp, w2, 0.0097, 0.0020, M.steelBrite, [0.10, 0.55], { part: 'lvbp', seg: 14 });
      // 208 V power harness from the 4-pin input (drops straight down beside the fitting)
      // 208 V power harness from the 4-pin input (drops straight down, runs behind the RF/hose bundle)
      const pw = [[-0.532, 0.168, 1.202], [-0.531, 0.144, 1.214], [-0.520, 0.124, 1.224], [-0.400, 0.120, 1.228],
        [-0.250, 0.120, 1.226], [-0.120, 0.124, 1.222], [-0.066, 0.140, 1.200], [-0.050, 0.158, 1.140],
        [-0.050, 0.170, 1.000], [-0.050, 0.184, 0.840], [-0.050, 0.200, 0.700], [-0.048, 0.230, 0.618],
        [-0.012, 0.280, 0.592], [0.040, 0.300, 0.560], [0.110, 0.292, 0.505], [0.200, 0.268, 0.465],
        [0.300, 0.235, 0.410], [0.365, 0.228, 0.320], [0.420, 0.225, 0.195], [0.450, 0.235, 0.095], [0.462, 0.250, 0.070]];
      K.tube(lvbp, pw, 0.0095, M.harnessGrey, { segLen: 0.05, radial: 12, part: 'lvbp' });
      // control cable from the Host 9-pin D-Sub
      const cc = strand([[-0.166, 0.203, 1.192], [-0.156, 0.200, 1.226], [-0.118, 0.178, 1.246], [-0.114, 0.138, 1.260]], [0.062, 0.0], 4);
      K.tube(lvbp, cc, 0.0066, M.cableBlack, { segLen: 0.055, radial: 10, part: 'lvbp' });
      // slim white cable-tie straps around the bundle (front strip + side drop)
      K.pbox(lvbp, 0.116, 0.026, 0.012, M.whiteCable, -0.230, 0.123, 1.266, { r: 0.003, b: 0.001, part: 'lvbp' });
      K.pbox(lvbp, 0.056, 0.056, 0.014, M.whiteCable, -0.050, 0.164, 1.040, { r: 0.004, b: 0.0015, part: 'lvbp' });
      K.pbox(lvbp, 0.056, 0.054, 0.014, M.whiteCable, -0.050, 0.190, 0.760, { r: 0.004, b: 0.0015, part: 'lvbp' });
    })();

    /* ============================================================
       HVBP — Advanced Energy Paramount 3013 (Lam 660-078399-105)
       3 kW · 13.56 MHz · 208 V 3Ø — dark body, bright silver louvre
       front panel (7 rows), top connector deck
       ============================================================ */
    const hvbp = new THREE.Group(); hvbp.name = 'GEN_HVBP'; genRoot.add(hvbp); out.genHvbp = hvbp;
    const HVW = 0.540, HVH = 0.240, HVD = 0.580;
    const HVX = -0.350, HVY0 = DECK_TOP, HVY1 = HVY0 + HVH, HVZC = 0.592 + HVD / 2, HVFZ = 0.592 + HVD;   // front z 1.172, top 0.349
    const HVF = HVFZ + 0.012;   // 1.184
    /* v35: shared AE Paramount 3013 module from gen.js — 7-row louvre front panel, LCD strip +
       buttons, corner hex bolts, side fan guards + brackets */
    (function () {
      const mod = GEN.paramountModule(lod, 'hvbp'); mod.position.set(HVX, HVY0, HVZC); hvbp.add(mod);
    })();

    /* ---- HVBP leads: RF coax + 2 water hoses + 208 V harness + control cable ----
       (v35: over the module top from the connector deck → down the right-hand gap →
        out through the right-wall cable-entry boot at the rear-lower corner;
        omitted in cluster LOD towers) */
    if (!lod) (function () {
      const T = [
        [-0.044, 0.290, 0.680], [-0.044, 0.240, 0.650], [-0.044, 0.205, 0.625], [-0.018, 0.198, 0.598],
        [0.040, 0.205, 0.560], [0.110, 0.210, 0.505], [0.200, 0.225, 0.465], [0.300, 0.260, 0.400],
        [0.370, 0.300, 0.300], [0.410, 0.340, 0.180], [0.435, 0.380, 0.080], [0.448, 0.410, 0.030]
      ];
      function strand(stub, off) {
        const pts = stub.slice();
        T.forEach(function (p) { pts.push([p[0] + off[0], p[1] + off[1], p[2]]); });
        return pts;
      }
      const rf = strand([[-0.360, 0.388, 0.772], [-0.360, 0.412, 0.762], [-0.332, 0.424, 0.744], [-0.260, 0.424, 0.724], [-0.160, 0.408, 0.708], [-0.088, 0.370, 0.696], [-0.046, 0.318, 0.688]], [0, 0]);
      K.tube(hvbp, rf, 0.0140, M.cableBlack, { segLen: 0.05, radial: 14, part: 'hvbp' });
      const w1 = strand([[-0.264, 0.386, 0.772], [-0.264, 0.410, 0.760], [-0.243, 0.420, 0.738], [-0.180, 0.420, 0.718], [-0.090, 0.385, 0.704], [-0.050, 0.320, 0.692]], [0.000, 0.008]);
      K.tube(hvbp, w1, 0.0095, M.hoseBlue, { segLen: 0.05, radial: 12, part: 'hvbp' });
      ringsAt(hvbp, w1, 0.0102, 0.0022, M.steelBrite, [0.14, 0.78], { part: 'hvbp', seg: 14 });
      const w2 = strand([[-0.198, 0.386, 0.772], [-0.198, 0.410, 0.758], [-0.178, 0.418, 0.736], [-0.120, 0.410, 0.714], [-0.050, 0.320, 0.694]], [0.016, 0.004]);
      K.tube(hvbp, w2, 0.0095, M.hoseRed, { segLen: 0.05, radial: 12, part: 'hvbp' });
      ringsAt(hvbp, w2, 0.0102, 0.0022, M.steelBrite, [0.14, 0.78], { part: 'hvbp', seg: 14 });
      const pw = strand([[-0.517, 0.386, 0.770], [-0.516, 0.414, 0.756], [-0.496, 0.428, 0.730], [-0.430, 0.432, 0.712], [-0.330, 0.432, 0.702], [-0.200, 0.420, 0.694], [-0.100, 0.378, 0.690], [-0.058, 0.312, 0.686]], [-0.008, 0.006]);
      K.tube(hvbp, pw, 0.0115, M.greySleeve, { segLen: 0.05, radial: 12, part: 'hvbp' });
      const cc = strand([[-0.508, 0.370, 0.930], [-0.525, 0.394, 0.892], [-0.528, 0.418, 0.820], [-0.512, 0.430, 0.756], [-0.460, 0.430, 0.716], [-0.330, 0.422, 0.700], [-0.200, 0.418, 0.692], [-0.110, 0.376, 0.688], [-0.066, 0.308, 0.684]], [-0.020, -0.004]);
      K.tube(hvbp, cc, 0.0068, M.cableBlack, { segLen: 0.055, radial: 10, part: 'hvbp' });
      // slim white cable-tie straps around the exit bundle
      K.pbox(hvbp, 0.068, 0.034, 0.012, M.whiteCable, -0.300, 0.420, 0.718, { r: 0.004, b: 0.0015, part: 'hvbp' });
      K.pbox(hvbp, 0.054, 0.054, 0.014, M.whiteCable, -0.044, 0.190, 0.700, { r: 0.004, b: 0.0015, part: 'hvbp' });
      K.pbox(hvbp, 0.054, 0.052, 0.014, M.whiteCable, -0.044, 0.198, 0.560, { r: 0.004, b: 0.0015, part: 'hvbp' });
    })();

    /* ---- v36 GEN cover : wheeled sheet-metal cart rebuilt from the field photo
       1000012872 (clean white powder-coated sheet metal, no oversized hardware) :
         · front wall is a true 12 mm sheet with THREE rounded-rectangle cut-outs
           extruded through it; behind each is a deep dark well, a 5-blade fan
           silhouette and a fine honeycomb wire mesh — surrounded by a wide clean
           white sheet border (no grey frames, no bulky bolts)
         · smooth stepped top : shallow sheet pocket at the left with a slim
           fold-down U handle, a soft chamfer ramp up to the front-right +58 mm
           plateau lid with slim latches, slim rear service lid
         · right-wall service door (flush, slim hinges + flush latch), smaller
           perforated bands, slim round cable grommets, compact real-scale labels
       ============================================================ */
    const cover = new THREE.Group(); cover.name = 'GENCover'; genRoot.add(cover); out.cover = cover;
    const FC = (GX0 + GX1) / 2, DZC = (GZ0 + GZ1) / 2;       // -0.34 / 0.93
    const Y1S = SHELL_Y1;
    /* v36 : slightly darker powder-coat shade for pocket floors / inner returns */
    const CWPD = CWP.clone(); CWPD.color = new THREE.Color(0xd3d7db); CWPD.roughness = 0.90; CWPD.envMapIntensity = 0.5;

    /* ---- base skid frame under the deck + corner gussets (slim square tube) ---- */
    K.pbox(genRoot, (GX1 - GX0) - 0.070, 0.024, 0.024, CWP, FC, DECK_Y - DECK_T / 2 - 0.012, GZ0 + 0.100, { r: 0.004, b: 0.0018, part: 'genCover' });
    K.pbox(genRoot, (GX1 - GX0) - 0.070, 0.024, 0.024, CWP, FC, DECK_Y - DECK_T / 2 - 0.012, GZ1 - 0.100, { r: 0.004, b: 0.0018, part: 'genCover' });
    K.pbox(genRoot, 0.024, 0.024, (GZ1 - GZ0) - 0.070, CWP, GX0 + 0.100, DECK_Y - DECK_T / 2 - 0.012, DZC, { r: 0.004, b: 0.0018, part: 'genCover' });
    K.pbox(genRoot, 0.024, 0.024, (GZ1 - GZ0) - 0.070, CWP, GX1 - 0.100, DECK_Y - DECK_T / 2 - 0.012, DZC, { r: 0.004, b: 0.0018, part: 'genCover' });
    [[GX0 + 0.062, GZ0 + 0.070], [GX1 - 0.062, GZ0 + 0.070], [GX0 + 0.062, GZ1 - 0.070], [GX1 - 0.062, GZ1 - 0.070]].forEach(function (p) {
      K.pbox(genRoot, 0.074, 0.006, 0.074, M.steelDark, p[0], DECK_Y - DECK_T / 2 - 0.003, p[1], { r: 0.003, b: 0.0015, part: 'genCover' });
      if (!lod) [[-0.026, -0.026], [0.026, -0.026], [-0.026, 0.026], [0.026, 0.026]].forEach(function (q) {
        GEN.hexBolt(genRoot, p[0] + q[0], DECK_Y - DECK_T / 2 - 0.001, p[1] + q[1], 0.0026, 'y', 'genCover');
      });
    });
    if (!lod) {
      [[GX0 + 0.045, GZ0 + 0.045], [GX1 - 0.045, GZ0 + 0.045], [GX0 + 0.045, GZ1 - 0.045], [GX1 - 0.045, GZ1 - 0.045]].forEach(function (p) {
        GEN.hexBolt(genRoot, p[0], DECK_TOP + 0.0004, p[1], 0.0030, 'y', 'genCover');
      });
      // threaded levelling feet beside the casters (deployed during service)
      [[GX0 + 0.165, GZ0 + 0.150], [GX1 - 0.165, GZ0 + 0.150], [GX0 + 0.165, GZ1 - 0.150], [GX1 - 0.165, GZ1 - 0.150]].forEach(function (p) {
        GEN.levelFoot(genRoot, p[0], DECK_Y - DECK_T / 2, p[1], 'genCover');
      });
    }

    /* ---- interior structural frame + rack rails + trunking (visible with the cover OFF) ---- */
    if (!lod) {
      [[GX0 + 0.024, GZ0 + 0.024], [GX1 - 0.024, GZ0 + 0.024], [GX0 + 0.024, GZ1 - 0.024], [GX1 - 0.024, GZ1 - 0.024]].forEach(function (p) {
        K.pbox(genRoot, 0.018, SH - 0.020, 0.018, M.lightSteel, p[0], SHC, p[1], { r: 0.003, b: 0.0012, part: 'genCover', name: 'GenCartPost' });
        GEN.hexBolt(genRoot, p[0], Y1S - 0.004, p[1], 0.0030, 'y', 'genCover');
        GEN.hexBolt(genRoot, p[0], SHELL_Y0 + 0.004, p[1], 0.0030, 'y', 'genCover');
      });
      // grey deck mat inside the cart (modules sit on it)
      K.pbox(genRoot, (GX1 - GX0) - 0.055, 0.005, (GZ1 - GZ0) - 0.055, M.greyMetal, FC, DECK_TOP + 0.0025, DZC, { r: 0.003, b: 0.0012, part: 'genCover', name: 'GenCartDeckMat' });
      // rack L-rails along both inner sides
      K.pbox(genRoot, 0.016, 0.026, (GZ1 - GZ0) - 0.100, M.alu, GX0 + 0.044, DECK_TOP + 0.016, DZC, { r: 0.003, b: 0.0012, part: 'genCover' });
      K.pbox(genRoot, 0.016, 0.026, (GZ1 - GZ0) - 0.100, M.alu, GX1 - 0.044, DECK_TOP + 0.016, DZC, { r: 0.003, b: 0.0012, part: 'genCover' });
      // grey cable trunking along the inner side walls with white ties
      K.pbox(genRoot, 0.016, 0.022, 0.640, M.greySleeve, GX0 + 0.022, 0.505, DZC, { r: 0.003, b: 0.0012, part: 'genCover' });
      K.pbox(genRoot, 0.016, 0.022, 0.640, M.greySleeve, GX1 - 0.022, 0.505, DZC, { r: 0.003, b: 0.0012, part: 'genCover' });
      [0.700, 0.930, 1.150].forEach(function (tz) {
        K.pbox(genRoot, 0.020, 0.028, 0.008, M.whiteCable, GX0 + 0.022, 0.505, tz, { r: 0.002, b: 0.0008, part: 'genCover' });
        K.pbox(genRoot, 0.020, 0.028, 0.008, M.whiteCable, GX1 - 0.022, 0.505, tz, { r: 0.002, b: 0.0008, part: 'genCover' });
      });
      // copper ground bus bar on the right inner wall
      K.pbox(genRoot, 0.006, 0.020, 0.260, M.copper, GX1 - 0.050, 0.320, 0.860, { r: 0.002, b: 0.0008, part: 'genCover' });
      [-0.085, 0.0, 0.085].forEach(function (dz) { K.bolt(genRoot, GX1 - 0.054, 0.320, 0.860 + dz, 0.0026, { axis: 'x', part: 'genCover', mat: M.brass }); });
    }

    /* ---- shell walls (white 12 mm sheet metal) ---- */
    K.pbox(cover, TH, SH, GZ1 - GZ0, CWP, GX0 + TH / 2, SHC, DZC, { r: 0.003, b: 0.0015, part: 'genCover', name: 'GenCartSideL' });
    K.pbox(cover, TH, SH, GZ1 - GZ0, CWP, GX1 - TH / 2, SHC, DZC, { r: 0.003, b: 0.0015, part: 'genCover', name: 'GenCartSideR' });
    K.pbox(cover, (GX1 - GX0) - TH * 2, SH, TH, CWP, FC, SHC, GZ0 + TH / 2, { r: 0.003, b: 0.0015, part: 'genCover', name: 'GenCartBack' });

    /* ---- front wall : true sheet with 3 rounded-rectangle extruded cut-outs ---- */
    const FWW = (GX1 - GX0) - TH * 2, FXL = GX0 + TH;
    const GY0 = 0.186, GY1 = 0.522;                 // cut-out band
    const ML = 0.072, MR = 0.050, MUL = 0.030;      // white margin left / right / mullions
    const GW3 = (FWW - ML - MR - MUL * 2) / 3;      // 0.158
    const GHH = GY1 - GY0;
    const HRR = 0.024;                              // corner radius
    const HX = [ML, ML + GW3 + MUL, ML + (GW3 + MUL) * 2];
    (function () {
      const sh = new THREE.Shape();
      sh.moveTo(0, 0); sh.lineTo(FWW, 0); sh.lineTo(FWW, SH); sh.lineTo(0, SH); sh.closePath();
      HX.forEach(function (hx) {
        const x0 = hx, x1 = hx + GW3, y0 = GY0 - SHELL_Y0, y1 = GY1 - SHELL_Y0, r = HRR;
        const p = new THREE.Path();
        p.moveTo(x0 + r, y0); p.lineTo(x1 - r, y0); p.quadraticCurveTo(x1, y0, x1, y0 + r);
        p.lineTo(x1, y1 - r); p.quadraticCurveTo(x1, y1, x1 - r, y1);
        p.lineTo(x0 + r, y1); p.quadraticCurveTo(x0, y1, x0, y1 - r);
        p.lineTo(x0, y0 + r); p.quadraticCurveTo(x0, y0, x0 + r, y0); p.closePath();
        sh.holes.push(p);
      });
      const geo = K.plate(sh, TH, { b: 0.002, seg: 2, curveSeg: 12 });
      const fm = new THREE.Mesh(geo, CWP);
      fm.position.set(FXL, SHELL_Y0, GZ1 - TH / 2); fm.castShadow = true; fm.receiveShadow = false;
      fm.userData.part = 'genCover'; fm.name = 'GenCartFrontWall'; cover.add(fm);
    })();
    // behind each cut-out : deep dark well + 5-blade fan silhouette + honeycomb mesh
    const BAY = HX.map(function (hx) { return FXL + hx + GW3 / 2; });
    const GCH = (GY0 + GY1) / 2;
    BAY.forEach(function (bx, bi) {
      // dark well backing (deep inside the cart)
      K.pbox(cover, GW3 + 0.060, GHH + 0.060, 0.006, M.deep, bx, GCH, GZ1 - 0.070, { r: 0.006, b: 0.001, part: 'genCover', cast: false });
      // fan silhouette R ~ 58 mm centred in the cut-out
      const R = 0.056;
      K.cyl(cover, R, R, 0.0012, M.fanBlade, bx, GCH, GZ1 - 0.052, { rx: Math.PI / 2, seg: lod ? 12 : 22, part: 'genCover', cast: false });
      if (!lod) {
        for (let i = 0; i < 5; i++) {
          const g = new THREE.BoxGeometry(R * 1.50, R * 0.30, 0.0012); g.translate(R * 0.50, 0, 0); g.rotateX(0.5);
          const bl = new THREE.Mesh(g, M.fanBlade); bl.position.set(bx, GCH, GZ1 - 0.0508); bl.rotation.z = i * Math.PI * 2 / 5 + bi * 0.35; bl.castShadow = false; bl.userData.part = 'genCover'; cover.add(bl);
        }
        K.cyl(cover, R * 0.24, R * 0.24, 0.002, M.fanBlade, bx, GCH, GZ1 - 0.0498, { rx: Math.PI / 2, seg: 14, part: 'genCover', cast: false });
        K.torus(cover, R * 0.95, 0.0022, M.fanBlade, bx, GCH, GZ1 - 0.0502, { seg: 24, tub: 5, part: 'genCover', cast: false });
      }
      // fine honeycomb wire mesh right behind the front sheet
      GEN.honeycombPlane(cover, bx, GCH, GZ1 - 0.015, GW3 + GW3 * 0.10, GHH * 1.06, 'genCover');
    });

    /* ---- front details : slim lock, slim hinges, one small vent slot, compact labels ---- */
    K.cyl(cover, 0.0070, 0.0070, 0.005, M.steel, GX0 + 0.036, 0.238, GZ1 + 0.0022, { rx: Math.PI / 2, seg: 14, part: 'genCover' });
    K.b(cover, 0.0018, 0.007, 0.0016, M.deep, GX0 + 0.036, 0.238, GZ1 + 0.0050, { cast: false, part: 'genCover' });
    [0.232, 0.486].forEach(function (hy) {
      K.pbox(cover, 0.010, 0.040, 0.005, M.steelDark, GX0 + TH + 0.004, hy, GZ1 + 0.0022, { r: 0.0018, b: 0.0008, part: 'genCover', cast: false });
      K.cyl(cover, 0.0036, 0.0036, 0.044, M.steel, GX0 + 0.0025, hy, GZ1 + 0.0042, { seg: 10, part: 'genCover', cast: false });
    });
    // small service / drainage slot in the lower white skirt
    K.pbox(cover, 0.082, 0.016, 0.004, M.deep, BAY[1] + 0.010, 0.150, GZ1 - 0.0004, { r: 0.007, b: 0.001, part: 'genCover', cast: false });
    // compact real-scale labels on the top strip / skirt
    K.decal(cover, K.tex('warnSmallC'), 0.056, 0.019, GX0 + 0.082, 0.572, GZ1 + 0.0010, { part: 'genCover' });
    K.decal(cover, K.dynText('GEN COVER \u00B7 2300 KIYO E', { w: 640, h: 64, bg: '#22262a', color: '#eef1f4', size: 36, weight: '800', border: '#8b939b', borderW: 4 }), 0.140, 0.014, GX0 + 0.232, 0.572, GZ1 + 0.0010, { part: 'genCover' });
    K.decal(cover, K.tex('lamKiyo'), 0.056, 0.013, GX1 - 0.050, 0.574, GZ1 + 0.0010, { part: 'genCover' });
    K.decal(cover, K.tex('labelStrip'), 0.056, 0.015, GX0 + 0.075, 0.148, GZ1 + 0.0010, { part: 'genCover' });
    K.decal(cover, K.tex('goldLabel'), 0.022, 0.018, GX1 - 0.070, 0.148, GZ1 + 0.0010, { part: 'genCover' });
    if (!lod) {
      // a few tiny flush rivets only (no bulky bolt rings)
      for (let i = 0; i < 8; i++) {
        const bx = GX0 + 0.028 + i * ((GX1 - GX0 - 0.056) / 7);
        GEN.rivet(cover, bx, 0.604, GZ1 + 0.0006, 'z', 'genCover', 0.0016);
        GEN.rivet(cover, bx, 0.126, GZ1 + 0.0006, 'z', 'genCover', 0.0016);
      }
      [0.30, 0.40].forEach(function (by) {
        GEN.rivet(cover, GX0 + 0.020, by, GZ1 + 0.0006, 'z', 'genCover', 0.0016);
        GEN.rivet(cover, GX1 - 0.020, by, GZ1 + 0.0006, 'z', 'genCover', 0.0016);
      });
      // panel seams : thin shadow gaps where the front door meets the shell edge
      K.b(cover, FWW - 0.010, 0.0020, 0.0022, M.seam, FC, GY1 + 0.010, GZ1 + 0.0004, { cast: false, part: 'genCover' });
      K.b(cover, FWW - 0.010, 0.0020, 0.0022, M.seam, FC, 0.150, GZ1 + 0.0004, { cast: false, part: 'genCover' });
    }

    /* ---- left wall (-X) : slim perforated band, small labels, slim grommet ---- */
    (function () {
      const X = GX0;
      const pb = new THREE.Mesh(new THREE.PlaneGeometry(0.250, 0.150), K.perfMat('genPerfHoles', 1.05, 0.64));
      pb.position.set(X - 0.0010, 0.352, DZC - 0.040); pb.rotation.y = -Math.PI / 2; pb.userData.part = 'genCover'; pb.castShadow = false; cover.add(pb);
      K.pbox(cover, 0.004, 0.006, 0.262, CWP, X - 0.0016, 0.352 + 0.078, DZC - 0.040, { r: 0.0015, b: 0.0008, part: 'genCover', cast: false });
      K.pbox(cover, 0.004, 0.006, 0.262, CWP, X - 0.0016, 0.352 - 0.078, DZC - 0.040, { r: 0.0015, b: 0.0008, part: 'genCover', cast: false });
      K.pbox(cover, 0.004, 0.150, 0.006, CWP, X - 0.0016, 0.352, DZC - 0.040 - 0.128, { r: 0.0015, b: 0.0008, part: 'genCover', cast: false });
      K.pbox(cover, 0.004, 0.150, 0.006, CWP, X - 0.0016, 0.352, DZC - 0.040 + 0.128, { r: 0.0015, b: 0.0008, part: 'genCover', cast: false });
      K.decal(cover, K.dynText('GEN COVER \u00B7 2300 KIYO E', { w: 640, h: 72, bg: '#22262a', color: '#eef1f4', size: 38, weight: '800', border: '#8b939b', borderW: 4 }), 0.150, 0.016, X - 0.0012, 0.512, DZC - 0.040, { ry: -Math.PI / 2, part: 'genCover' });
      K.decal(cover, K.tex('warnSmallC'), 0.062, 0.021, X - 0.0012, 0.228, DZC + 0.180, { ry: -Math.PI / 2, part: 'genCover' });
      // slim vertical stiffening rib (flush stamped crease)
      K.pbox(cover, 0.004, SH - 0.090, 0.010, CWP, X - 0.0020, SHC, DZC + 0.250, { r: 0.0015, b: 0.0008, part: 'genCover', cast: false });
      // slim round cable grommet at rear-lower
      K.cyl(cover, 0.016, 0.018, 0.014, M.black, X - 0.004, 0.200, GZ0 + 0.100, { rz: Math.PI / 2, seg: lod ? 10 : 16, part: 'genCover' });
      K.torus(cover, 0.016, 0.0032, M.steelDark, X - 0.010, 0.200, GZ0 + 0.100, { ry: Math.PI / 2, seg: lod ? 12 : 20, tub: 5, part: 'genCover', cast: false });
      if (!lod) {
        [0.130, 0.598].forEach(function (by) {
          [GZ0 + 0.050, DZC, GZ1 - 0.050].forEach(function (bz) { GEN.rivet(cover, X - 0.0004, by, bz, '-x', 'genCover', 0.0016); });
        });
      }
    })();

    /* ---- right wall (+X = 0) : flush service door with slim hinges + flush latch ---- */
    (function () {
      const X = GX1;
      // flush door skin (6 mm proud) with thin shadow gap around
      K.pbox(cover, 0.006, 0.352, 0.400, CWP, X + 0.0022, 0.360, 0.900, { r: 0.004, b: 0.0015, part: 'genCover', name: 'GenCartServiceDoor' });
      K.b(cover, 0.0016, 0.356, 0.003, M.seam, X + 0.0048, 0.360, 0.900 - 0.200, { cast: false, part: 'genCover' });
      K.b(cover, 0.0016, 0.356, 0.003, M.seam, X + 0.0048, 0.360, 0.900 + 0.200, { cast: false, part: 'genCover' });
      K.b(cover, 0.0016, 0.003, 0.400, M.seam, X + 0.0048, 0.360 + 0.178, 0.900, { cast: false, part: 'genCover' });
      K.b(cover, 0.0016, 0.003, 0.400, M.seam, X + 0.0048, 0.360 - 0.178, 0.900, { cast: false, part: 'genCover' });
      // slim hinges (barrel + leaf) on the rear edge of the door
      [0.222, 0.498].forEach(function (hy) {
        K.pbox(cover, 0.0035, 0.036, 0.010, M.steelDark, X + 0.0052, hy, 0.696, { r: 0.0012, b: 0.0006, part: 'genCover', cast: false });
        K.cyl(cover, 0.0034, 0.0034, 0.040, M.steel, X + 0.0068, hy, 0.696, { seg: 10, part: 'genCover', cast: false });
      });
      // flush quarter-turn latch + key slot at the front edge
      K.cyl(cover, 0.0095, 0.0095, 0.0035, M.steelBrite, X + 0.0062, 0.390, 1.078, { rz: Math.PI / 2, seg: 16, part: 'genCover', cast: false });
      K.b(cover, 0.0012, 0.011, 0.0022, M.deep, X + 0.0082, 0.390, 1.078, { cast: false, part: 'genCover' });
      // compact labels
      K.decal(cover, K.tex('warnSmallC'), 0.062, 0.021, X + 0.0054, 0.482, 0.930, { ry: Math.PI / 2, part: 'genCover' });
      K.decal(cover, K.dynText('SERVICE ACCESS \u00B7 2300 KIYO E', { w: 640, h: 64, bg: '#f1f0ea', color: '#1b1e21', size: 34, weight: '800', border: '#555c62', borderW: 4 }), 0.130, 0.013, X + 0.0054, 0.214, 0.900, { ry: Math.PI / 2, part: 'genCover' });
      // small perforated band at rear + slim round cable grommets
      const pb = new THREE.Mesh(new THREE.PlaneGeometry(0.120, 0.220), K.perfMat('genPerfHoles', 0.50, 0.94));
      pb.position.set(X + 0.0010, 0.352, 0.628); pb.rotation.y = Math.PI / 2; pb.userData.part = 'genCover'; pb.castShadow = false; cover.add(pb);
      K.cyl(cover, 0.018, 0.020, 0.016, M.black, X + 0.005, 0.198, 0.585, { rz: Math.PI / 2, seg: lod ? 10 : 16, part: 'genCover' });
      K.torus(cover, 0.018, 0.0034, M.steelDark, X + 0.011, 0.198, 0.585, { ry: Math.PI / 2, seg: lod ? 12 : 20, tub: 5, part: 'genCover', cast: false });
      K.cyl(cover, 0.016, 0.018, 0.014, M.black, X + 0.005, 0.212, 1.190, { rz: Math.PI / 2, seg: lod ? 10 : 16, part: 'genCover' });
      K.torus(cover, 0.016, 0.0032, M.steelDark, X + 0.010, 0.212, 1.190, { ry: Math.PI / 2, seg: lod ? 12 : 20, tub: 5, part: 'genCover', cast: false });
      if (!lod) {
        [0.130, 0.598].forEach(function (by) {
          [GZ0 + 0.050, 0.640, 1.150, GZ1 - 0.050].forEach(function (bz) { GEN.rivet(cover, X + 0.0004, by, bz, 'x', 'genCover', 0.0016); });
        });
        [[0.730, 0.222], [1.070, 0.222], [0.730, 0.510], [1.070, 0.510]].forEach(function (p) {
          GEN.rivet(cover, X + 0.0054, p[1], p[0], 'x', 'genCover', 0.0015);
        });
      }
    })();

    /* ---- back wall (z = GZ0, faces -Z) : slim grommet, small label, rivets ---- */
    (function () {
      const Z = GZ0;
      K.cyl(cover, 0.022, 0.024, 0.016, M.black, FC - 0.18, 0.226, Z - 0.006, { rx: Math.PI / 2, seg: lod ? 10 : 16, part: 'genCover' });
      K.torus(cover, 0.022, 0.0038, M.steelDark, FC - 0.18, 0.226, Z - 0.012, { seg: lod ? 12 : 20, tub: 5, part: 'genCover', cast: false });
      K.decal(cover, K.tex('warnSmallC'), 0.070, 0.024, FC + 0.12, 0.480, Z - 0.0010, { ry: Math.PI, part: 'genCover' });
      if (!lod) {
        for (let i = 0; i < 5; i++) {
          const bx = GX0 + 0.050 + i * ((GX1 - GX0 - 0.100) / 4);
          GEN.rivet(cover, bx, 0.130, Z - 0.0004, '-z', 'genCover', 0.0016);
          GEN.rivet(cover, bx, 0.598, Z - 0.0004, '-z', 'genCover', 0.0016);
        }
      }
    })();

    /* ---- top : smooth stepped powder-coated sheet-metal lid (field photo 1000012872) ----
       left shallow pocket with slim fold-down U handle + chamfer ramp + front-right +58 mm
       plateau lid with slim latches + low rear service lid (+8 mm) */
    const STX0 = -0.432, STX1 = GX1 - 0.012, STZ0 = 0.992, STZ1 = GZ1 - 0.010;
    const STH = 0.058, STY = Y1S + STH / 2;
    const RAMPW = 0.070;
    const PKX0 = GX0 + 0.042, PKX1 = -0.520, PKZ0 = 1.050, PKZ1 = 1.290;
    const PKW = PKX1 - PKX0, PKD = PKZ1 - PKZ0, PKX = (PKX0 + PKX1) / 2, PKZ = (PKZ0 + PKZ1) / 2, PKF = Y1S - 0.020;
    function lidPiece(w, d, x, z) {
      return K.pbox(cover, w, 0.014, d, CWP, x, Y1S - 0.007, z, { r: 0.004, b: 0.0016, part: 'genCover' });
    }
    // main lid pieces around the pocket (rear band / front band / left strip / right strip)
    lidPiece((GX1 - GX0) - 0.006, STZ0 - GZ0 - 0.004, FC, (GZ0 + 0.004 + STZ0) / 2);                    // rear band (to step start)
    lidPiece(STX0 - (GX0 + 0.004), PKZ0 - STZ0, (GX0 + 0.004 + STX0) / 2, (STZ0 + PKZ0) / 2);          // band behind pocket
    lidPiece(STX0 - (GX0 + 0.004), (GZ1 - 0.004) - PKZ1, (GX0 + 0.004 + STX0) / 2, (PKZ1 + GZ1 - 0.004) / 2); // front band
    lidPiece(PKX0 - (GX0 + 0.004), PKD, (GX0 + 0.004 + PKX0) / 2, PKZ);                               // left strip
    lidPiece((STX0 - 0.006) - PKX1, PKD, (PKX1 + STX0 - 0.006) / 2, PKZ);                             // strip between pocket & ramp
    // shallow pocket : white painted floor + thin sheet lip walls (no grey block)
    K.pbox(cover, PKW, 0.005, PKD, CWPD, PKX, PKF, PKZ, { r: 0.003, b: 0.0012, part: 'genCover' });
    K.b(cover, PKW, Y1S - PKF, 0.003, CWPD, PKX, (Y1S + PKF) / 2, PKZ0 - 0.0015, { cast: false, part: 'genCover' });
    K.b(cover, PKW, Y1S - PKF, 0.003, CWPD, PKX, (Y1S + PKF) / 2, PKZ1 + 0.0015, { cast: false, part: 'genCover' });
    K.b(cover, 0.003, Y1S - PKF, PKD, CWPD, PKX0 - 0.0015, (Y1S + PKF) / 2, PKZ, { cast: false, part: 'genCover' });
    K.b(cover, 0.003, Y1S - PKF, PKD, CWPD, PKX1 + 0.0015, (Y1S + PKF) / 2, PKZ, { cast: false, part: 'genCover' });
    // slim fold-down U handle inside the pocket
    K.handle(cover, [PKX - 0.042, PKF + 0.004, PKZ + 0.012], [PKX + 0.042, PKF + 0.004, PKZ + 0.012], [0, 1, 0], 0.016, 0.0058, M.steel);
    // soft chamfer ramp (thin sheet, 39.6°) up to the plateau lid
    (function () {
      const a = Math.atan2(STH, RAMPW), L = Math.hypot(RAMPW, STH) + 0.004;
      K.pbox(cover, L, 0.010, STZ1 - STZ0 - 0.020, CWP, STX0 - RAMPW / 2 + 0.005 * Math.sin(a), Y1S + STH / 2 - 0.005 * Math.cos(a), (STZ0 + STZ1) / 2,
        { rz: a, r: 0.003, b: 0.0015, part: 'genCover', name: 'GenTopStepChamfer' });
    })();
    // raised front-right plateau lid (+58 mm), smoothly rounded corners
    K.pbox(cover, STX1 - STX0, STH, STZ1 - STZ0, CWP, (STX0 + STX1) / 2, STY, (STZ0 + STZ1) / 2, { r: 0.014, b: 0.006, part: 'genCover', name: 'GenTopStep' });
    // thin shadow gap around the plateau base
    K.b(cover, STX1 - STX0 - 0.020, 0.0018, 0.0022, M.seam, (STX0 + STX1) / 2, Y1S + 0.0010, STZ1 + 0.0010, { cast: false, part: 'genCover' });
    K.b(cover, 0.0022, 0.0018, STZ1 - STZ0 - 0.020, M.seam, STX0 - 0.0010, Y1S + 0.0010, (STZ0 + STZ1) / 2, { cast: false, part: 'genCover' });
    // low rear service lid (+8 mm) with rounded corners
    K.pbox(cover, (GX1 - GX0) - 0.016, 0.008, 0.244, CWP, FC, Y1S + 0.004, GZ0 + 0.132, { r: 0.004, b: 0.002, part: 'genCover', name: 'GenTopRearStep' });
    // compact labels on the rear service lid
    K.decal(cover, K.tex('warnSmallC'), 0.062, 0.021, PKX, Y1S + 0.0084, GZ0 + 0.132, { rx: -Math.PI / 2, part: 'genCover' });
    K.decal(cover, K.dynText('GEN COVER \u00B7 2300 KIYO E', { w: 640, h: 64, bg: '#22262a', color: '#eef1f4', size: 36, weight: '800', border: '#8b939b', borderW: 4 }), 0.130, 0.013, PKX, Y1S + 0.0084, GZ0 + 0.190, { rx: -Math.PI / 2, part: 'genCover' });
    // two slim steel draw latches on the plateau front edge
    [STX0 + 0.060, STX1 - 0.060].forEach(function (bx) {
      K.pbox(cover, 0.028, 0.009, 0.004, M.steelBrite, bx, Y1S + 0.022, STZ1 + 0.0022, { r: 0.0015, b: 0.0008, part: 'genCover' });
      K.cyl(cover, 0.0038, 0.0038, 0.026, M.steelBrite, bx, Y1S + 0.012, STZ1 + 0.0042, { rz: Math.PI / 2, seg: 10, part: 'genCover', cast: false });
      K.pbox(cover, 0.012, 0.005, 0.012, M.steelDark, bx, Y1S + 0.004, STZ1 + 0.0030, { r: 0.0015, b: 0.0006, part: 'genCover', cast: false });
    });
    if (!lod) {
      // sparse tiny rivets on the plateau + main lid
      [[STX0 + 0.022, STZ0 + 0.022], [STX1 - 0.022, STZ0 + 0.022], [STX0 + 0.022, STZ1 - 0.022], [STX1 - 0.022, STZ1 - 0.022], [(STX0 + STX1) / 2, STZ0 + 0.022], [(STX0 + STX1) / 2, STZ1 - 0.022]].forEach(function (b) {
        GEN.rivet(cover, b[0], Y1S + STH - 0.0004, b[1], 'y', 'genCover', 0.0017);
      });
      [[GX0 + 0.028, GZ0 + 0.030], [GX1 - 0.028, GZ0 + 0.030], [GX0 + 0.028, GZ0 + 0.236], [GX1 - 0.028, GZ0 + 0.236]].forEach(function (b) {
        GEN.rivet(cover, b[0], Y1S + 0.0084, b[1], 'y', 'genCover', 0.0017);
      });
      [[PKX0 - 0.012, PKZ0 - 0.012], [PKX1 + 0.012, PKZ0 - 0.012], [PKX0 - 0.012, PKZ1 + 0.012], [PKX1 + 0.012, PKZ1 + 0.012]].forEach(function (b) {
        GEN.rivet(cover, b[0], Y1S + 0.0004, b[1], 'y', 'genCover', 0.0017);
      });
    }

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
      K.pbox(t3, 0.850, 0.520, 0.010, M.chamberSteel, 0.045, 1.240, -0.5055, { r: 0.006, b: 0.003, part: 'cb' });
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
      // v32c: the overhead hose/cable bundle above the drive box is removed — 920819 shows only the mast
      // and guide channel rising cleanly above the drive box.
    } else if (!opts.overheadCables) {
      // (cluster LOD: no overhead bundles — keep mesh count low)
    }

    /* ---- callouts ---- */
    if (global.KiyoGen && !out.genFocus) out.genFocus = global.KiyoGen.focusOf(genRoot);
    out.callouts = [
      { p: [-0.40, 3.02, 0.00], t: (GB_TYPES[gbType] || GB_TYPES.igs16).coT, s: (GB_TYPES[gbType] || GB_TYPES.igs16).coS, left: true },
      { p: [-0.36, 2.13, 0.20], t: 'TCP Match', s: '플라즈마용 RF(13.56 MHz) 전기 흐름을 맞추는 장치 · 냉각 팬 내장', left: true },
      { p: [-0.34, 1.46, 0.56], t: 'CB (3-Stack Chamber)', s: 'TCP Match → TCP Coil Box → CB 하부 커버 3층 구조', left: true },
      { p: [-0.66, 1.80, -0.28], t: 'CDA 히터 (내장형)', s: '깨끗한 공기를 데워 보내는 인라인 히터 ×2 · ∪자형 커버 내장', left: true },
      { p: [0.30, 1.74, 0.51], t: 'Bias Match', s: '웨이퍼 쪽 RF 전기 흐름을 맞추는 장치 · VVC 2개 + 황동 인덕터 내장 · Lam 832-038915-101' },
      { p: [0.04, 0.839, 0.22], t: 'TGV + TMP', s: 'VAT 65.3 펜듈럼 TGV(스로틀·아이솔레이션) + 옆(+X) VAT 65.3 CAD 기반 ACT 스텝퍼 액추에이터 + Edwards STP-iXA3306C TMP(3,200 L/s · 27,700 rpm) + KF40 벨로우즈 포라인 · TMP 컨트롤러는 GEN 카트 하부 수납' },
            { p: [0.416, 0.842, -0.001], t: 'ACT (TGV 스텝퍼 액추에이터)', s: 'TGV 옆(+X)에 붙은 VAT 65.3 CAD 기반 스텝퍼 액추에이터 · 다이아몬드형 드라이브(110×160.5 mm) + 일체형 컨트롤러(107×140×94.5 mm) + D-Sub 전원/센서·서비스 포트 · TGV 펜듈럼 개도를 0~100% 제어' },
      { p: [0.230, 0.332, -0.354], t: '포라인 격리 게이트 밸브 (Isolation Gate Valve)', s: 'VAT 스타일 공압 · 바디 104×98×112 mm · TMP 후면(-Z) KF40 포트에서 내려온 포라인에 직결 · 상부 공압 실린더(Ø88×112 mm) + 4타이로드 + 노란 위치 표시기 · TMP ↔ EXHAUST 매니폴드 티 차단' },
      { p: [0.375, 0.545, 0.012], t: '러핑 밸브 (Roughing Valve)', s: '공압 앵글 밸브 ROUGHING VLV · 바디 98×84×92 mm · 전면 실버 공압 실린더 Ø100×112 mm + OPEN-CLOSE 표시기 · 챔버 러핑 포트 → 매니폴드 티(+X) 우회' },
      { p: [-0.240, 0.472, 0.075], t: 'N2 퍼지 밸브 (N2 Purge Valve)', s: 'TMP 좌하단 KF10 포트용 소형 솔레노이드 밸브(50×62×44 mm) · 수동 노브 + N2 PURGE 라벨 · 스테인리스 퍼지 라인' , left: true },
      { p: [-0.600, 1.282, -0.070], t: 'CM1 (좌측 챔버)', s: 'MKS Baratron E27H · 1 Torr · 왼쪽 챔버 압력 센서 · 45°C 가열', left: true },
      { p: [0.600, 1.220, 0.030], t: 'CM2 (우측 챔버)', s: 'MKS Baratron E27H · 10 Torr · 오른쪽 챔버 압력 센서 · 45°C 가열' },
      { p: [0.728, 0.935, 0.510], t: 'AC Enclosure', s: 'Lam 853-002336-002 REV. B AC ENCL 1002685-0212 · 베이지 도어 + 수평 seam + KIYO3X 마킹 + 측면 커넥터 포트 (tesequip 실물 사진 기준)' },
      { p: [0.712, 2.100, 0.735], t: '리프트 레일 (Lift Rail)', s: '우측 앞 모서리 승강 기구 · 가이드 채널 + 폴리시드 사각 마스트(상단 2.91 m) + 구동박스·롤러 + 흰 타공 하부 컬럼' },
      { p: [0.572, 1.445, -0.125], t: '우측 센서 하우징', s: '티어-2/3 우측 벽 알루미늄 선반 위 틸트 센서 박스 · 쿨링 슬릿 · 커넥터 · 파란 공압 튜브' },
      { p: [0.545, 1.080, 0.345], t: 'CDA 히터 SSR 파워 박스', s: 'SSR BREAKER · 208V 3~ · 방열핀 히트싱크 + SSR 모듈 + 3극 MAIN 브레이커 · CDA 히터 전원 공급' },
      { p: [0.700, 2.300, -0.005], t: 'R1 스크러버 배기 덕트', s: '티어-1 우측 벽 원형 플랜지(Ø 216 mm) → 스텁 → 90° 엘보 → 수직 배기관(상단 2.43 m) · 스크러버 연결' },
      { p: [0.735, 0.850, -0.060], t: '우측 하네스 · 배관 베이', s: '티어-3 아래 → 하부 섀시로 내려가는 멀티스트랜드 번들 · 코루게이티드 호스 · 구리 루프 · 밸브 매니폴드' },
      { p: [-0.270, 0.440, 0.372], t: 'CM3 (포라인)', s: 'MKS Baratron E27H · 1000 Torr · 배기관 압력 센서 · 45°C 가열', left: true },
      out.genCallout || { p: [0.0, 0.34, 1.335], t: 'GEN Cover (제너레이터 커버)', s: 'LVBP Apex 1513 / HVBP Paramount 3013 수납·보호·냉각 커버 · 하부에 TMP 컨트롤러' }
    ];

    out.height = TOP;
    return out;
  }

  global.KiyoCb = { build: build, buildBiasMatchDrawer: buildBiasMatchDrawer, buildCdaHeater: buildCdaHeater, gasBoxTypes: GB_TYPES };
})(window);
